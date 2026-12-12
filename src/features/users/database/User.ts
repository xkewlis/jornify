import { DataTypes, Model } from "sequelize";
import sequelize from "@/database/sequelize";

interface UserRow {
    id: number;
    uuid: string;
    firebaseUid: string;
    email: string | null;
    name: string | null;
    photoUrl: string | null;
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date | null;
}

export class UserSequelize extends Model<UserRow, Omit<UserRow, 'id'>> {
    declare id: number;
    declare uuid: string;
    declare firebaseUid: string;
    declare email: string | null;
    declare name: string | null;
    declare photoUrl: string | null;
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
    declare readonly deletedAt: Date | null;
}

UserSequelize.init({
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
        autoIncrement: true,
    },
    uuid: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    },
    firebaseUid: {
        type: DataTypes.STRING(128),
        allowNull: false,
        unique: true,
    },
    email: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    photoUrl: {
        type: DataTypes.STRING(1024),
        allowNull: true,
    },
}, {
    sequelize,
    timestamps: true,
    tableName: "users",
    underscored: true,
    paranoid: true,
});
