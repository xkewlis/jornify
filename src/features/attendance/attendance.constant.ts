import { ManualEntryType, PauseType, PunchType } from "./attendance.enum";

export default {
    WORKDAY: {
        WORKDAYS: [1, 2, 3, 4, 5],
        EXPECTED_MINUTES: 480,
        LUNCH_MAX_MINUTES: 60,
        TIMEZONE: 'America/Lima',
    },
    PAUSE: {
        TIME_REGEX: /^([01]\d|2[0-3]):[0-5]\d$/,
        // Marcación de salida y de regreso de cada tipo de pausa.
        PUNCHES: {
            [PauseType.LUNCH]: [PunchType.LUNCH_OUT, PunchType.LUNCH_IN],
            [PauseType.EXIT]: [PunchType.EXIT_OUT, PunchType.EXIT_IN],
        },
    },
    PUNCH: {
        TIME_REGEX: /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
    },
    RANGE: {
        DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
        MAX_DAYS: 62,
    },
    MANUAL_ENTRY: {
        // Remoto y feriado cubren el día entero: uno por día y solo en días sin fichajes.
        FULL_DAY_TYPES: [ManualEntryType.REMOTE, ManualEntryType.HOLIDAY],
        DEFAULT_MINUTES: 480,
        MAX_MINUTES: 720,
        NOTE_MAX_LENGTH: 120,
        TIME_REGEX: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
}
