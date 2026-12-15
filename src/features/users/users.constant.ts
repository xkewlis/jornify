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
            COUNTRY: 'EC',
        },
        DAILY_GOAL_MINUTES: { MIN: 60, MAX: 720 },
        LUNCH_MINUTES: { MIN: 0, MAX: 180 },
        // Países de los feriados: los que cubre feriados.io (código ISO 3166-1 alfa-2).
        COUNTRIES: ['AR', 'BO', 'CL', 'CO', 'CR', 'EC', 'MX', 'PA', 'PE', 'PY', 'UY'],
    },
}
