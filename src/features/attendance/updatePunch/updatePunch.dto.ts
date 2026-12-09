import attendanceConstant from "../attendance.constant";

export class UpdatePunchDto {
    constructor(
        public time: string,
    ){}

    static create(object: { [key: string]: any }): [string[]?, UpdatePunchDto?] {
        const { time } = object;
        const errors: string[] = [];

        if (time === undefined) errors.push("Time is required");
        else if (typeof time !== 'string' || !attendanceConstant.PUNCH.TIME_REGEX.test(time)) {
            errors.push("Time must have the format HH:mm or HH:mm:ss");
        }

        if (errors.length > 0) return [errors];

        return [undefined, new UpdatePunchDto(time)];
    }
}
