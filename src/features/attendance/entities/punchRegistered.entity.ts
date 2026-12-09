import { DayStatus, PunchType } from "../attendance.enum";
import { PunchEntity } from "./punch.entity";

export class PunchRegisteredEntity {
    constructor(
        public punch: PunchEntity,
        public status: DayStatus,
        public allowedActions: PunchType[],
    ){}
}
