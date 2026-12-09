export default {
    USER_ID_HEADER: 'x-user-id',
    WORKDAY: {
        WORKDAYS: [1, 2, 3, 4, 5],
        EXPECTED_MINUTES: 480,
        LUNCH_MAX_MINUTES: 60,
        TIMEZONE: 'America/Lima',
    },
    PUNCH: {
        TIME_REGEX: /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
    },
    RANGE: {
        DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
        MAX_DAYS: 62,
    },
}
