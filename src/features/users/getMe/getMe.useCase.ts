import { UserSequelize } from "../database/User";
import { UserEntity } from "../entities";
import { CustomError } from "@/shared/errors/custom.error";

export class GetMeUseCase {
    async execute(userId: number): Promise<UserEntity | null> {
        try {
            const row = await UserSequelize.findByPk(userId);
            return row ? UserEntity.fromRow(row) : null;
        } catch (error) {
            throw CustomError.internalServer(`Error getting the user: ${error}`);
        }
    }
}
