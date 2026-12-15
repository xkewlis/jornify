import holidaysConstant from "../holidays.constant";

const { YEAR } = holidaysConstant;

export class ListHolidaysDto {
    constructor(
        public year: number,
    ){}

    static create(object: { [key: string]: any }): [string[]?, ListHolidaysDto?] {
        const year = Number(object.year);
        if (!Number.isInteger(year) || year < YEAR.MIN || year > YEAR.MAX) return [[`Year must be an integer between ${YEAR.MIN} and ${YEAR.MAX}`]];
        return [undefined, new ListHolidaysDto(year)];
    }
}
