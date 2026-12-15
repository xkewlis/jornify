import { AccentColor, Theme } from "./users.enum";

export default {
    SETTINGS: {
        // Lo que se usa mientras el usuario no cambie nada.
        DEFAULTS: {
            DAILY_GOAL_MINUTES: 480,
            LUNCH_MINUTES: 60,
            TIMEZONE: 'America/Lima',
            THEME: Theme.SYSTEM,
            ACCENT: AccentColor.CORAL,
        },
        DAILY_GOAL_MINUTES: { MIN: 60, MAX: 720 },
        LUNCH_MINUTES: { MIN: 0, MAX: 180 },
    },
}
