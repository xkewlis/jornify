import { PunchSequelize } from "../database/Punch";
import { PunchSource, PunchType } from "../attendance.enum";

export class PunchEntity {
    constructor(
        public uuid: string,
        public type: PunchType,
        public punchedAt: Date,
        public date: string,
        public time: string,
        public source: PunchSource,
        public originalPunchedAt: Date | null,
    ){}

    static fromRow(row: PunchSequelize, date: string, time: string): PunchEntity {
        return new PunchEntity(
            row.uuid,
            row.type,
            row.punchedAt,
            date,
            time,
            row.source,
            row.originalPunchedAt,
        );
    }
}
