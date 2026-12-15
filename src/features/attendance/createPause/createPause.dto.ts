import attendanceConstant from "../attendance.constant";
import { PauseType } from "../attendance.enum";
import { LocalTimeService } from "../services";

const localTime = new LocalTimeService();

/** Pausa que se registra después: almuerzo o salida temporal entre `from` y `to` (HH:mm). */
export class CreatePauseDto {
    constructor(
        /** Sin fecha, la pausa es de hoy en la zona horaria del usuario (se resuelve en el use case). */
        public date: string | undefined,
        public type: PauseType,
        public from: string,
        public to: string,
    ){}

    static create(object: { [key: string]: any }): [string[]?, CreatePauseDto?] {
        const { date, type, from, to } = object;
        const errors: string[] = [];
        const { TIME_REGEX } = attendanceConstant.PAUSE;

        if (date !== undefined && !localTime.isValidDate(date)) errors.push('Date must be a valid date (YYYY-MM-DD)');
        if (!type) errors.push('Type is required');
        else if (!Object.values(PauseType).includes(type)) errors.push(`Type must be one of: ${Object.values(PauseType).join(', ')}`);
        if (typeof from !== 'string' || !TIME_REGEX.test(from)) errors.push('From must be a time (HH:mm)');
        if (typeof to !== 'string' || !TIME_REGEX.test(to)) errors.push('To must be a time (HH:mm)');
        else if (typeof from === 'string' && TIME_REGEX.test(from) && to <= from) errors.push('To must be after from');

        if (errors.length > 0) return [errors];
        return [undefined, new CreatePauseDto(date, type, from, to)];
    }
}
