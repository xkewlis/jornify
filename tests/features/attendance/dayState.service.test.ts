import { describe, expect, it } from "bun:test";
import { DayStatus, PunchType } from "@/features/attendance/attendance.enum";
import { DayStateService } from "@/features/attendance/services";

const { IN, LUNCH_OUT, LUNCH_IN, EXIT_OUT, EXIT_IN, OUT } = PunchType;

describe('DayStateService.replay', () => {
    const service = new DayStateService();

    it('starts as NOT_STARTED and only allows IN', () => {
        const state = service.replay([]);
        expect(state.status).toBe(DayStatus.NOT_STARTED);
        expect(state.allowedActions).toEqual([IN]);
    });

    it('follows a full day with lunch and exits', () => {
        expect(service.replay([IN, EXIT_OUT, EXIT_IN, LUNCH_OUT, LUNCH_IN, OUT]).status).toBe(DayStatus.FINISHED);
        expect(service.replay([IN, LUNCH_OUT]).status).toBe(DayStatus.ON_LUNCH);
        expect(service.replay([IN, EXIT_OUT]).status).toBe(DayStatus.OUT_OF_OFFICE);
    });

    it('allows lunch, exits and leaving while working, and hides lunch once taken', () => {
        expect(service.replay([IN]).allowedActions).toEqual([LUNCH_OUT, EXIT_OUT, OUT]);
        expect(service.replay([IN, LUNCH_OUT, LUNCH_IN]).allowedActions).toEqual([EXIT_OUT, OUT]);
    });

    // Lo que queda después de borrar una marcación suelta: cada una vale por sí sola.
    it('stays usable when punches were deleted on their own', () => {
        expect(service.replay([LUNCH_OUT, LUNCH_IN, OUT]).status).toBe(DayStatus.FINISHED);
        expect(service.replay([IN, EXIT_IN]).status).toBe(DayStatus.WORKING);
        expect(service.replay([IN, EXIT_OUT, OUT]).status).toBe(DayStatus.FINISHED);
        expect(service.replay([IN, LUNCH_IN, LUNCH_IN]).status).toBe(DayStatus.WORKING);
    });
});

describe('DayStateService.rejectReason', () => {
    const service = new DayStateService();

    it('accepts the next punch of the sequence', () => {
        expect(service.rejectReason([], IN)).toBeNull();
        expect(service.rejectReason([IN, LUNCH_OUT], LUNCH_IN)).toBeNull();
    });

    it('rejects a punch that does not follow the current status', () => {
        expect(service.rejectReason([IN, EXIT_OUT], OUT)).toBe('Cannot register OUT while status is OUT_OF_OFFICE');
        expect(service.rejectReason([IN, OUT], IN)).toBe('Cannot register IN while status is FINISHED');
        expect(service.rejectReason([IN], LUNCH_IN)).toBe('Cannot register LUNCH_IN while status is WORKING');
    });

    it('rejects a second lunch', () => {
        expect(service.rejectReason([IN, LUNCH_OUT, LUNCH_IN], LUNCH_OUT)).toBe('Lunch was already registered today');
    });
});
