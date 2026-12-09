import attendanceConstant from "../attendance.constant";
import { LocalTimeService } from "../services";

const localTime = new LocalTimeService();

export class ListPunchesDto {
    constructor(
        public from?: string,
        public to?: string,
    ){}

    static create(object: { [key: string]: any }): [string[]?, ListPunchesDto?] {
        const { from, to } = object;
        const errors: string[] = [];

        if (from !== undefined && !localTime.isValidDate(from)) errors.push("from must be a valid date with the format YYYY-MM-DD");
        if (to !== undefined && !localTime.isValidDate(to)) errors.push("to must be a valid date with the format YYYY-MM-DD");

        if (errors.length === 0 && from !== undefined && to !== undefined) {
            const days = localTime.daysBetween(from, to);
            if (days < 0) errors.push("from must be before or equal to to");
            else if (days >= attendanceConstant.RANGE.MAX_DAYS) errors.push(`The range cannot be longer than ${attendanceConstant.RANGE.MAX_DAYS} days`);
        }

        if (errors.length > 0) return [errors];

        return [undefined, new ListPunchesDto(from ?? to, to ?? from)];
    }
}
