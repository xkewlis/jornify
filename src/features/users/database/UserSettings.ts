import { DataTypes, Model } from "sequelize";
import sequelize from "@/database/sequelize";
import usersConstant from "../users.constant";
import { AccentColor, Theme } from "../users.enum";

const { DEFAULTS } = usersConstant.SETTINGS;

interface UserSettingsRow {
    id: number;
    userId: number;
    dailyGoalMinutes: number;
    lunchMinutes: number;
    timezone: string;
    theme: Theme;
    accent: AccentColor;
    country: string;
    createdAt?: Date;
    updatedAt?: Date;
}

/** Ajustes personales: tabla aparte para no alterar `users` (sync() solo crea tablas nuevas). */
export class UserSettingsSequelize extends Model<UserSettingsRow, Omit<UserSettingsRow, 'id'>> {
    declare id: number;
    declare userId: number;
    declare dailyGoalMinutes: number;
    declare lunchMinutes: number;
    declare timezone: string;
    declare theme: Theme;
    declare accent: AccentColor;
    declare country: string;
    declare readonly createdAt: Date;
    declare readonly updatedAt: Date;
}

UserSettingsSequelize.init({
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
        autoIncrement: true,
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
    },
    dailyGoalMinutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: DEFAULTS.DAILY_GOAL_MINUTES,
    },
    lunchMinutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: DEFAULTS.LUNCH_MINUTES,
    },
    timezone: {
        type: DataTypes.STRING(64),
        allowNull: false,
        defaultValue: DEFAULTS.TIMEZONE,
    },
    // STRING y no ENUM: agregar un valor no obliga a alterar la tabla.
    theme: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: DEFAULTS.THEME,
    },
    // Columna agregada después del primer deploy: en bases existentes la crea AddAccentToUserSettings.
    accent: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: DEFAULTS.ACCENT,
    },
    // País de los feriados. En bases existentes la crea AddCountryToUserSettings.
    country: {
        type: DataTypes.STRING(2),
        allowNull: false,
        defaultValue: DEFAULTS.COUNTRY,
    },
}, {
    sequelize,
    tableName: 'user_settings',
    underscored: true,
});
