export enum PunchType {
    IN = 'IN',
    LUNCH_OUT = 'LUNCH_OUT',
    LUNCH_IN = 'LUNCH_IN',
    EXIT_OUT = 'EXIT_OUT',
    EXIT_IN = 'EXIT_IN',
    OUT = 'OUT',
}

export enum PunchSource {
    APP = 'APP',
    EDITED = 'EDITED',
}

export enum DayStatus {
    NOT_STARTED = 'NOT_STARTED',
    WORKING = 'WORKING',
    ON_LUNCH = 'ON_LUNCH',
    OUT_OF_OFFICE = 'OUT_OF_OFFICE',
    FINISHED = 'FINISHED',
}

/** Pausa registrada después de ocurrida: almuerzo o salida temporal. */
export enum PauseType {
    LUNCH = 'LUNCH',
    EXIT = 'EXIT',
}

/** Registro hecho a mano para un día sin fichajes (remoto, feriado) o para el tiempo de una cita médica. */
export enum ManualEntryType {
    REMOTE = 'REMOTE',
    HOLIDAY = 'HOLIDAY',
    MEDICAL = 'MEDICAL',
}
