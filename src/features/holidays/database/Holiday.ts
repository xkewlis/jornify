import { DataTypes, Model } from "sequelize";
import sequelize from "@/database/sequelize";

interface HolidayRow {
    id: number;
    country: string;
    year: number;
    date: string;
    name: string;
    fetchedAt: Date;
}

/** Caché local de los feriados de feriados.io, por país y año. */
export class HolidaySequelize extends Model<HolidayRow, Omit<HolidayRow, 'id'>> {
    declare id: number;
    declare country: string;
    declare year: number;
    declare date: string;
    declare name: string;
    declare fetchedAt: Date;
}

HolidaySequelize.init({
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
        autoIncrement: true,
    },
    country: {
        type: DataTypes.STRING(2),
        allowNull: false,
    },
    year: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
    },
    name: {
        type: DataTypes.STRING(160),
        allowNull: false,
    },
    fetchedAt: {
        type: DataTypes.DATE,
        allowNull: false,
    },
}, {
    sequelize,
    tableName: 'holidays',
    underscored: true,
    timestamps: false,
    indexes: [{ name: 'holidays_country_year_idx', fields: ['country', 'year'] }],
});
