import { PunchesDayEntity } from "./punchesDay.entity";

export class PunchesRangeEntity {
    constructor(
        public from: string,
        public to: string,
        public timezone: string,
        public days: PunchesDayEntity[],
    ){}
}
