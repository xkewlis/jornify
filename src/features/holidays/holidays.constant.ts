export default {
    API_URL: 'https://api.feriados.io/v1',
    // Los feriados de un año casi no cambian: se piden a feriados.io como mucho una vez cada 7 días por país y año.
    // El plan gratuito tiene 1.000 pedidos al mes.
    CACHE_DAYS: 7,
    REQUEST_TIMEOUT_MS: 8_000,
    YEAR: { MIN: 2000, MAX: 2100 },
}
