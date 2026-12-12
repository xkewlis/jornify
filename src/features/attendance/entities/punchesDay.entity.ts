import { DayStatus } from "../attendance.enum";
import { ManualEntryEntity } from "./manualEntry.entity";
import { PunchEntity } from "./punch.entity";

export class PunchesDayEntity {
    constructor(
        public date: string,
        public status: DayStatus | null,
        public punches: PunchEntity[],
        public manualEntries: ManualEntryEntity[],
    ){}
}
