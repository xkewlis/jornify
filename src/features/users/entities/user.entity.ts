import { UserSequelize } from "../database/User";

export class UserEntity {
    constructor(
        public uuid: string,
        public email: string | null,
        public name: string | null,
        public photoUrl: string | null,
        public createdAt: Date,
    ){}

    static fromRow(row: UserSequelize): UserEntity {
        return new UserEntity(row.uuid, row.email, row.name, row.photoUrl, row.createdAt);
    }
}
