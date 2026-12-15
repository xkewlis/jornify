import { Op } from "sequelize";
import { PunchSequelize } from "../database/Punch";
import { LocalTimeService, UserLockService } from "../services";
import { DeleteDayPunchesDto } from "./deleteDayPunches.dto";
import { CustomError } from "@/shared/errors/custom.error";

export class DeleteDayPunchesUseCase {
    private readonly userLock: UserLockService = new UserLockService();

    /** Borra todas las marcaciones de un día; los registros manuales (remoto, feriado…) se quedan. */
    async execute(userId: number, dto: DeleteDayPunchesDto, timezone: string): Promise<string[]> {
        const localTime = new LocalTimeService(timezone);
        try {
            return await this.userLock.run(userId, async (transaction) => {
                const day = localTime.day(dto.date);
                const where = { userId, punchedAt: { [Op.gte]: day.start, [Op.lt]: day.end } };
                const rows = await PunchSequelize.findAll({ where, attributes: ['id', 'uuid'], transaction });
                if (rows.length === 0) return [];

                await PunchSequelize.destroy({ where: { userId, id: rows.map(row => row.id) }, transaction });
                return rows.map(row => row.uuid);
            });
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error deleting the punches of the day: ${error}`);
        }
    }
}
