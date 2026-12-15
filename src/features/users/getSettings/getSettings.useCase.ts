import { UserSettingsSequelize } from "../database/UserSettings";
import { UserSettingsEntity } from "../entities";
import { CustomError } from "@/shared/errors/custom.error";

export class GetSettingsUseCase {
    /** Ajustes guardados o, si nunca los cambió, los de por defecto. */
    async execute(userId: number): Promise<UserSettingsEntity> {
        try {
            return UserSettingsEntity.fromRow(await UserSettingsSequelize.findOne({ where: { userId } }));
        } catch (error) {
            throw CustomError.internalServer(`Error getting the settings: ${error}`);
        }
    }
}
