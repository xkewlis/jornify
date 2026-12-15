import { UserSettingsSequelize } from "../database/UserSettings";
import { UserSettingsEntity } from "../entities";
import { UpdateSettingsDto } from "./updateSettings.dto";
import { CustomError } from "@/shared/errors/custom.error";

export class UpdateSettingsUseCase {
    async execute(userId: number, dto: UpdateSettingsDto): Promise<UserSettingsEntity> {
        try {
            const changes = Object.fromEntries(Object.entries(dto).filter(([, value]) => value !== undefined));
            const [row, created] = await UserSettingsSequelize.findOrCreate({ where: { userId }, defaults: { userId, ...changes } as never });
            return UserSettingsEntity.fromRow(created ? row : await row.update(changes));
        } catch (error) {
            throw CustomError.internalServer(`Error updating the settings: ${error}`);
        }
    }
}
