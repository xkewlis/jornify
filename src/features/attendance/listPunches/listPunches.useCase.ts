import { Op } from "sequelize";
import { ManualEntrySequelize } from "../database/ManualEntry";
import { PunchSequelize } from "../database/Punch";
import { ManualEntryEntity, PunchEntity, PunchesDayEntity, PunchesRangeEntity } from "../entities";
import { DayStateService, LocalTimeService } from "../services";
import { ListPunchesDto } from "./listPunches.dto";
import { CustomError } from "@/shared/errors/custom.error";

export class ListPunchesUseCase {
    private readonly dayState: DayStateService = new DayStateService();

    async execute(userId: number, listPunchesDto: ListPunchesDto, timezone: string): Promise<PunchesRangeEntity> {
        const localTime = new LocalTimeService(timezone);
        try {
            const today = localTime.today();
            const from = localTime.day(listPunchesDto.from ?? today);
            const to = localTime.day(listPunchesDto.to ?? today);

            const [rows, manualRows] = await Promise.all([
                PunchSequelize.findAll({
                    where: { userId, punchedAt: { [Op.gte]: from.start, [Op.lt]: to.end } },
                    order: [['punchedAt', 'ASC'], ['id', 'ASC']],
                }),
                ManualEntrySequelize.findAll({
                    where: { userId, date: { [Op.between]: [from.date, to.date] } },
                    order: [['date', 'ASC'], ['startTime', 'ASC'], ['id', 'ASC']],
                }),
            ]);

            const punchesByDay = new Map<string, PunchEntity[]>();
            for (const row of rows) {
                const date = localTime.dateOf(row.punchedAt);
                const punches = punchesByDay.get(date) ?? [];
                punches.push(PunchEntity.fromRow(row, date, localTime.timeOf(row.punchedAt)));
                punchesByDay.set(date, punches);
            }

            const manualByDay = new Map<string, ManualEntryEntity[]>();
            for (const row of manualRows) {
                const entries = manualByDay.get(row.date) ?? [];
                entries.push(ManualEntryEntity.fromRow(row));
                manualByDay.set(row.date, entries);
            }

            const dates = [...new Set([...punchesByDay.keys(), ...manualByDay.keys()])].sort();
            const days = dates.map(date => {
                const punches = punchesByDay.get(date) ?? [];
                const state = this.dayState.replay(punches.map(punch => punch.type));
                return new PunchesDayEntity(date, state.error ? null : state.status, punches, manualByDay.get(date) ?? []);
            });

            return new PunchesRangeEntity(from.date, to.date, timezone, days);
        } catch (error) {
            throw CustomError.internalServer(`Error listing punches: ${error}`);
        }
    }
}
