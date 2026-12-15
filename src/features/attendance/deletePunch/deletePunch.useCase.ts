import { PunchSequelize } from "../database/Punch";
import { CustomError } from "@/shared/errors/custom.error";

export class DeletePunchUseCase {
    /**
     * Borra solo esa marcación. El día se recalcula con las que quedan (ver DayStateService):
     * borrar la entrada, una salida o un regreso no arrastra a las demás.
     */
    async execute(userId: number, uuid: string): Promise<string[] | null> {
        try {
            const row = await PunchSequelize.findOne({ where: { uuid, userId } });
            if (!row) return null;

            await PunchSequelize.destroy({ where: { userId, id: [row.id] } });
            return [row.uuid];
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error deleting punch: ${error}`);
        }
    }
}
