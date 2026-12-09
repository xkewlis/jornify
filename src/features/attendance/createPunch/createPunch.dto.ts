import { PunchType } from "../attendance.enum";

export class CreatePunchDto {
    constructor(
        public type: PunchType,
    ){}
    static create(object: { [key: string]: any }): [string[]?, CreatePunchDto?] {
        const { type } = object;
        const errors: string[] = [];

        if (!type) errors.push("Type is required");
        else if (!Object.values(PunchType).includes(type)) errors.push(`Type must be one of: ${Object.values(PunchType).join(', ')}`);

        if (errors.length > 0) return [errors];

        return [undefined, new CreatePunchDto(type)];
    }
}
