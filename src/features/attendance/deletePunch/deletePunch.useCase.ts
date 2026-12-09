import { Op } from "sequelize";
import { PunchSequelize } from "../database/Punch";
import { DayStateService, LocalTimeService } from "../services";
import { CustomError } from "@/shared/errors/custom.error";

export class DeletePunchUseCase {
    private readonly localTime: LocalTimeService = new LocalTimeService();
    private readonly dayState: DayStateService = new DayStateService();

    async execute(userId: number, uuid: string): Promise<boolean> {
        try {
            const row = await PunchSequelize.findOne({ where: { uuid, userId } });
            if (!row) return false;

            const day = this.localTime.dayOf(row.punchedAt);
            const dayPunches = await PunchSequelize.findAll({
                where: { userId, punchedAt: { [Op.gte]: day.start, [Op.lt]: day.end } },
                order: [['punchedAt', 'ASC'], ['id', 'ASC']],
            });

            const state = this.dayState.replay(dayPunches.filter(punch => punch.id !== row.id).map(punch => punch.type));
            if (state.error) {
                throw CustomError.conflict(`Deleting this punch breaks the day sequence: ${state.error}. Delete the later punches first`);
            }

            await row.destroy();
            return true;
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error deleting punch: ${error}`);
        }
    }
}
