import { DataTypes, Model } from "sequelize";
import sequelize from "@/database/sequelize";
import { PunchSource, PunchType } from "../attendance.enum";

interface PunchRow {
    id: number;
    uuid: string;
    userId: number;
    type: PunchType;
    punchedAt: Date;
    source: PunchSource;
    originalPunchedAt: Date | null;
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date | null;
}

export class PunchSequelize extends Model<PunchRow, Omit<PunchRow, 'id'>> {
    declare id: number;
    declare uuid: string;
    declare userId: number;
    declare type: PunchType;
    declare punchedAt: Date;
    declare source: PunchSource;
    declare originalPunchedAt: Date | null;
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
    declare readonly deletedAt: Date | null;
}

PunchSequelize.init({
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
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    type: {
        type: DataTypes.ENUM(...Object.values(PunchType)),
        allowNull: false,
    },
    punchedAt: {
        type: DataTypes.DATE,
        allowNull: false,
    },
    source: {
        type: DataTypes.ENUM(...Object.values(PunchSource)),
        allowNull: false,
        defaultValue: PunchSource.APP,
    },
    originalPunchedAt: {
        type: DataTypes.DATE,
        allowNull: true,
    },
}, {
    sequelize,
    timestamps: true,
    tableName: "punches",
    underscored: true,
    paranoid: true,
    indexes: [
        { name: 'punches_user_punched_at_idx', fields: ['user_id', 'punched_at'] },
    ],
});
