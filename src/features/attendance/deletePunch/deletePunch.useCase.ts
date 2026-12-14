import { Op } from "sequelize";
import { PunchSequelize } from "../database/Punch";
import { DayStateService, LocalTimeService } from "../services";
import { CustomError } from "@/shared/errors/custom.error";

export class DeletePunchUseCase {
    private readonly localTime: LocalTimeService = new LocalTimeService();
    private readonly dayState: DayStateService = new DayStateService();

    async execute(userId: number, uuid: string): Promise<string[] | null> {
        try {
            const row = await PunchSequelize.findOne({ where: { uuid, userId } });
            if (!row) return null;

            const day = this.localTime.dayOf(row.punchedAt);
            const dayPunches = await PunchSequelize.findAll({
                where: { userId, punchedAt: { [Op.gte]: day.start, [Op.lt]: day.end } },
                order: [['punchedAt', 'ASC'], ['id', 'ASC']],
            });

            const types = dayPunches.map(punch => punch.type);
            const index = dayPunches.findIndex(punch => punch.id === row.id);
            const removed = new Set(this.dayState.removalSet(types, index));

            const state = this.dayState.replay(types.filter((_, i) => !removed.has(i)));
            if (state.error) throw CustomError.conflict(`Deleting this punch breaks the day sequence: ${state.error}`);

            const rows = dayPunches.filter((_, i) => removed.has(i));
            await PunchSequelize.destroy({ where: { userId, id: rows.map(punch => punch.id) } });
            return rows.map(punch => punch.uuid);
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error deleting punch: ${error}`);
        }
    }
}
