import attendanceConstant from "../attendance.constant";
import { ManualEntryType } from "../attendance.enum";
import { LocalTimeService } from "../services";

const localTime = new LocalTimeService();
const { MANUAL_ENTRY } = attendanceConstant;

const toMinutes = (time: string): number => {
    const [hour, minute] = time.split(':').map(Number);
    return hour * 60 + minute;
};

export class CreateManualEntryDto {
    constructor(
        public date: string,
        public type: ManualEntryType,
        public minutes: number,
        public from: string | null,
        public to: string | null,
        public note: string | null,
    ){}

    static create(object: { [key: string]: any }): [string[]?, CreateManualEntryDto?] {
        const { date, type, minutes, from, to, note } = object;
        const errors: string[] = [];

        if (!localTime.isValidDate(date)) errors.push("date must be a valid date with the format YYYY-MM-DD");

        if (!type) errors.push("Type is required");
        else if (!Object.values(ManualEntryType).includes(type)) errors.push(`Type must be one of: ${Object.values(ManualEntryType).join(', ')}`);

        let totalMinutes: number = MANUAL_ENTRY.DEFAULT_MINUTES;
        if (type === ManualEntryType.MEDICAL) {
            const validFrom = typeof from === 'string' && MANUAL_ENTRY.TIME_REGEX.test(from);
            const validTo = typeof to === 'string' && MANUAL_ENTRY.TIME_REGEX.test(to);
            if (!validFrom) errors.push("from is required with the format HH:mm");
            if (!validTo) errors.push("to is required with the format HH:mm");
            if (validFrom && validTo) {
                totalMinutes = toMinutes(to) - toMinutes(from);
                if (totalMinutes <= 0) errors.push("to must be after from");
            }
        } else if (minutes !== undefined) {
            if (!Number.isInteger(minutes) || minutes < 1 || minutes > MANUAL_ENTRY.MAX_MINUTES) {
                errors.push(`minutes must be an integer between 1 and ${MANUAL_ENTRY.MAX_MINUTES}`);
            } else {
                totalMinutes = minutes;
            }
        }

        if (note !== undefined && note !== null) {
            if (typeof note !== 'string') errors.push("note must be a string");
            else if (note.trim().length > MANUAL_ENTRY.NOTE_MAX_LENGTH) errors.push(`note cannot be longer than ${MANUAL_ENTRY.NOTE_MAX_LENGTH} characters`);
        }

        if (errors.length > 0) return [errors];

        const isMedical = type === ManualEntryType.MEDICAL;
        const cleanNote = typeof note === 'string' && note.trim().length > 0 ? note.trim() : null;
        return [undefined, new CreateManualEntryDto(date, type, totalMinutes, isMedical ? from : null, isMedical ? to : null, cleanNote)];
    }
}
