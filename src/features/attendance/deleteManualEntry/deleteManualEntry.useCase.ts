import { ManualEntrySequelize } from "../database/ManualEntry";
import { CustomError } from "@/shared/errors/custom.error";

export class DeleteManualEntryUseCase {
    async execute(userId: number, uuid: string): Promise<boolean> {
        try {
            const row = await ManualEntrySequelize.findOne({ where: { uuid, userId } });
            if (!row) return false;

            await row.destroy();
            return true;
        } catch (error) {
            throw CustomError.internalServer(`Error deleting manual entry: ${error}`);
        }
    }
}
