import usersConstant from "../users.constant";
import { AccentColor, Theme } from "../users.enum";

const { DAILY_GOAL_MINUTES, LUNCH_MINUTES, COUNTRIES } = usersConstant.SETTINGS;

const isTimezone = (value: unknown): value is string => {
    if (typeof value !== 'string' || value.length === 0 || value.length > 64) return false;
    try {
        new Intl.DateTimeFormat('en-US', { timeZone: value });
        return true;
    } catch {
        return false;
    }
};

const inRange = (value: unknown, { MIN, MAX }: { MIN: number; MAX: number }): value is number =>
    Number.isInteger(value) && (value as number) >= MIN && (value as number) <= MAX;

/** Cambio parcial de ajustes: solo se tocan los campos enviados. */
export class UpdateSettingsDto {
    constructor(
        public dailyGoalMinutes?: number,
        public lunchMinutes?: number,
        public timezone?: string,
        public theme?: Theme,
        public accent?: AccentColor,
        public country?: string,
    ){}

    static create(object: { [key: string]: any }): [string[]?, UpdateSettingsDto?] {
        const { dailyGoalMinutes, lunchMinutes, timezone, theme, accent, country } = object;
        const errors: string[] = [];

        if (dailyGoalMinutes !== undefined && !inRange(dailyGoalMinutes, DAILY_GOAL_MINUTES)) {
            errors.push(`dailyGoalMinutes must be an integer between ${DAILY_GOAL_MINUTES.MIN} and ${DAILY_GOAL_MINUTES.MAX}`);
        }
        if (lunchMinutes !== undefined && !inRange(lunchMinutes, LUNCH_MINUTES)) {
            errors.push(`lunchMinutes must be an integer between ${LUNCH_MINUTES.MIN} and ${LUNCH_MINUTES.MAX}`);
        }
        if (timezone !== undefined && !isTimezone(timezone)) errors.push('timezone must be a valid IANA time zone');
        if (theme !== undefined && !Object.values(Theme).includes(theme)) errors.push(`theme must be one of: ${Object.values(Theme).join(', ')}`);
        if (accent !== undefined && !Object.values(AccentColor).includes(accent)) errors.push(`accent must be one of: ${Object.values(AccentColor).join(', ')}`);
        if (country !== undefined && !COUNTRIES.includes(country)) errors.push(`country must be one of: ${COUNTRIES.join(', ')}`);
        if ([dailyGoalMinutes, lunchMinutes, timezone, theme, accent, country].every(value => value === undefined)) errors.push('Send at least one setting to update');

        if (errors.length > 0) return [errors];
        return [undefined, new UpdateSettingsDto(dailyGoalMinutes, lunchMinutes, timezone, theme, accent, country)];
    }
}
