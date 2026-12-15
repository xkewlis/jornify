import { UserSettingsSequelize } from "../database/UserSettings";
import usersConstant from "../users.constant";
import { Theme } from "../users.enum";

const { DEFAULTS } = usersConstant.SETTINGS;

export class UserSettingsEntity {
    constructor(
        public dailyGoalMinutes: number,
        public lunchMinutes: number,
        public timezone: string,
        public theme: Theme,
    ){}

    static fromRow(row: UserSettingsSequelize | null): UserSettingsEntity {
        if (!row) return new UserSettingsEntity(DEFAULTS.DAILY_GOAL_MINUTES, DEFAULTS.LUNCH_MINUTES, DEFAULTS.TIMEZONE, DEFAULTS.THEME);
        return new UserSettingsEntity(row.dailyGoalMinutes, row.lunchMinutes, row.timezone, row.theme);
    }
}
