import { randomUUID } from "node:crypto";
import { Op } from "sequelize";
import attendanceConstant from "../attendance.constant";
import { PunchSource } from "../attendance.enum";
import { PunchSequelize } from "../database/Punch";
import { PunchEntity } from "../entities";
import { DayStateService, LocalTimeService, UserLockService } from "../services";
import { CreatePauseDto } from "./createPause.dto";
import { CustomError } from "@/shared/errors/custom.error";

export class CreatePauseUseCase {
    private readonly dayState: DayStateService = new DayStateService();
    private readonly userLock: UserLockService = new UserLockService();

    /** Inserta la salida y el regreso de una pausa pasada, siempre dentro de un tramo de trabajo del día. */
    async execute(userId: number, dto: CreatePauseDto, timezone: string): Promise<PunchEntity[]> {
        const localTime = new LocalTimeService(timezone);
        const date = dto.date ?? localTime.today();
        try {
            const [outType, inType] = attendanceConstant.PAUSE.PUNCHES[dto.type];
            const outAt = localTime.at(date, dto.from);
            const inAt = localTime.at(date, dto.to);
            if (inAt.getTime() > Date.now()) throw CustomError.badRequest('A pause cannot end in the future');

            return await this.userLock.run(userId, async (transaction) => {
                const day = localTime.day(date);
                const dayPunches = await PunchSequelize.findAll({
                    where: { userId, punchedAt: { [Op.gte]: day.start, [Op.lt]: day.end } },
                    order: [['punchedAt', 'ASC'], ['id', 'ASC']],
                    transaction,
                });

                const types = [
                    ...dayPunches.map(punch => ({ type: punch.type, time: punch.punchedAt.getTime() })),
                    { type: outType, time: outAt.getTime() },
                    { type: inType, time: inAt.getTime() },
                ]
                    // Ante la misma hora, lo existente va primero: la pausa empieza después de lo ya marcado.
                    .map((punch, order) => ({ ...punch, order }))
                    .sort((a, b) => a.time - b.time || a.order - b.order)
                    .map(punch => punch.type);

                const state = this.dayState.replay(types);
                if (state.error) throw CustomError.conflict(`The pause does not fit in a work period of the day: ${state.error}`);

                const rows = await PunchSequelize.bulkCreate([
                    { uuid: randomUUID(), userId, type: outType, punchedAt: outAt, source: PunchSource.APP, originalPunchedAt: null },
                    { uuid: randomUUID(), userId, type: inType, punchedAt: inAt, source: PunchSource.APP, originalPunchedAt: null },
                ], { transaction });
                return rows.map(row => PunchEntity.fromRow(row, localTime.dateOf(row.punchedAt), localTime.timeOf(row.punchedAt)));
            });
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error creating pause: ${error}`);
        }
    }
}
