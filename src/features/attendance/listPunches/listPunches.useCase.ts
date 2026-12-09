import { Op } from "sequelize";
import { PunchSequelize } from "../database/Punch";
import { PunchEntity, PunchesDayEntity, PunchesRangeEntity } from "../entities";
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

            const rows = await PunchSequelize.findAll({
                where: { userId, punchedAt: { [Op.gte]: from.start, [Op.lt]: to.end } },
                order: [['punchedAt', 'ASC'], ['id', 'ASC']],
            });

            const byDay = new Map<string, PunchEntity[]>();
            for (const row of rows) {
                const date = this.localTime.dateOf(row.punchedAt);
                const punches = byDay.get(date) ?? [];
                punches.push(PunchEntity.fromRow(row, date, this.localTime.timeOf(row.punchedAt)));
                byDay.set(date, punches);
            }

            const days = [...byDay.entries()].map(([date, punches]) => {
                const state = this.dayState.replay(punches.map(punch => punch.type));
                return new PunchesDayEntity(date, state.error ? null : state.status, punches);
            });

            return new PunchesRangeEntity(from.date, to.date, attendanceConstant.WORKDAY.TIMEZONE, days);
        } catch (error) {
            throw CustomError.internalServer(`Error listing punches: ${error}`);
        }
    }
}
