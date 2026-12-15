import { UserSettingsSequelize } from "../database/UserSettings";
import usersConstant from "../users.constant";
import { AccentColor, Theme } from "../users.enum";

const { DEFAULTS } = usersConstant.SETTINGS;

export class UserSettingsEntity {
    constructor(
        public dailyGoalMinutes: number,
        public lunchMinutes: number,
        public timezone: string,
        public theme: Theme,
        public accent: AccentColor,
        public country: string,
    ){}

    static fromRow(row: UserSettingsSequelize | null): UserSettingsEntity {
        if (!row) return new UserSettingsEntity(DEFAULTS.DAILY_GOAL_MINUTES, DEFAULTS.LUNCH_MINUTES, DEFAULTS.TIMEZONE, DEFAULTS.THEME, DEFAULTS.ACCENT, DEFAULTS.COUNTRY);
        return new UserSettingsEntity(row.dailyGoalMinutes, row.lunchMinutes, row.timezone, row.theme, row.accent, row.country);
    }
}
