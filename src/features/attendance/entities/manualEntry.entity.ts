import { ManualEntrySequelize } from "../database/ManualEntry";
import { ManualEntryType } from "../attendance.enum";

export class ManualEntryEntity {
    constructor(
        public uuid: string,
        public date: string,
        public type: ManualEntryType,
        public minutes: number,
        public from: string | null,
        public to: string | null,
        public note: string | null,
    ){}

    static fromRow(row: ManualEntrySequelize): ManualEntryEntity {
        return new ManualEntryEntity(row.uuid, row.date, row.type, row.minutes, row.startTime, row.endTime, row.note);
    }
}
