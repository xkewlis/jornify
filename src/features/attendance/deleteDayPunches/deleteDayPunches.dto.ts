import { LocalTimeService } from "../services";

const localTime = new LocalTimeService();

/** Día (YYYY-MM-DD, zona horaria del usuario) cuyas marcaciones se borran. */
export class DeleteDayPunchesDto {
    constructor(
        public date: string,
    ){}

    static create(object: { [key: string]: any }): [string[]?, DeleteDayPunchesDto?] {
        const { date } = object;
        if (!localTime.isValidDate(date)) return [['Date must be a valid date (YYYY-MM-DD)']];
        return [undefined, new DeleteDayPunchesDto(date)];
    }
}
