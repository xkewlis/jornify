import { Op } from "sequelize";
import { ManualEntrySequelize } from "../database/ManualEntry";
import { PunchSequelize } from "../database/Punch";
import { ManualEntryEntity, PunchEntity, PunchesDayEntity, PunchesRangeEntity } from "../entities";
import { DayStateService, LocalTimeService } from "../services";
import attendanceConstant from "../attendance.constant";
import { ListPunchesDto } from "./listPunches.dto";
import { CustomError } from "@/shared/errors/custom.error";

export class ListPunchesUseCase {
    private readonly localTime: LocalTimeService = new LocalTimeService();
    private readonly dayState: DayStateService = new DayStateService();

    async execute(userId: number, listPunchesDto: ListPunchesDto): Promise<PunchesRangeEntity> {
        try {
            const today = this.localTime.today();
            const from = this.localTime.day(listPunchesDto.from ?? today);
            const to = this.localTime.day(listPunchesDto.to ?? today);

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
                const date = this.localTime.dateOf(row.punchedAt);
                const punches = punchesByDay.get(date) ?? [];
                punches.push(PunchEntity.fromRow(row, date, this.localTime.timeOf(row.punchedAt)));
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

            return new PunchesRangeEntity(from.date, to.date, attendanceConstant.WORKDAY.TIMEZONE, days);
        } catch (error) {
            throw CustomError.internalServer(`Error listing punches: ${error}`);
        }
    }
}
