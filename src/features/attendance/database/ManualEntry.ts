import { DataTypes, Model } from "sequelize";
import sequelize from "@/database/sequelize";
import attendanceConstant from "../attendance.constant";
import { ManualEntryType } from "../attendance.enum";

interface ManualEntryRow {
    id: number;
    uuid: string;
    userId: number;
    date: string;
    type: ManualEntryType;
    minutes: number;
    startTime: string | null;
    endTime: string | null;
    note: string | null;
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date | null;
}

export class ManualEntrySequelize extends Model<ManualEntryRow, Omit<ManualEntryRow, 'id'>> {
    declare id: number;
    declare uuid: string;
    declare userId: number;
    declare date: string;
    declare type: ManualEntryType;
    declare minutes: number;
    declare startTime: string | null;
    declare endTime: string | null;
    declare note: string | null;
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
    declare readonly deletedAt: Date | null;
}

ManualEntrySequelize.init({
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
    date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
    },
    type: {
        type: DataTypes.ENUM(...Object.values(ManualEntryType)),
        allowNull: false,
    },
    minutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    startTime: {
        type: DataTypes.STRING(5),
        allowNull: true,
    },
    endTime: {
        type: DataTypes.STRING(5),
        allowNull: true,
    },
    note: {
        type: DataTypes.STRING(attendanceConstant.MANUAL_ENTRY.NOTE_MAX_LENGTH),
        allowNull: true,
    },
}, {
    sequelize,
    timestamps: true,
    tableName: "manual_entries",
    underscored: true,
    paranoid: true,
    indexes: [
        { name: 'manual_entries_user_date_idx', fields: ['user_id', 'date'] },
    ],
});
