import { describe, expect, it } from "bun:test";
import { DayStatus, PunchType } from "@/features/attendance/attendance.enum";
import { DayStateService } from "@/features/attendance/services";

const { IN, LUNCH_OUT, LUNCH_IN, EXIT_OUT, EXIT_IN, OUT } = PunchType;

describe('DayStateService', () => {
    const service = new DayStateService();

    it('starts as NOT_STARTED and only allows IN', () => {
        const state = service.replay([]);

        expect(state.error).toBeNull();
        expect(state.status).toBe(DayStatus.NOT_STARTED);
        expect(state.allowedActions).toEqual([IN]);
    });

    it('accepts a full day with lunch and several exits', () => {
        const state = service.replay([IN, EXIT_OUT, EXIT_IN, LUNCH_OUT, LUNCH_IN, EXIT_OUT, EXIT_IN, OUT]);

        expect(state.error).toBeNull();
        expect(state.status).toBe(DayStatus.FINISHED);
        expect(state.hasLunched).toBe(true);
        expect(state.allowedActions).toEqual([]);
    });

    it('reports the status in the middle of the day', () => {
        expect(service.replay([IN, LUNCH_OUT]).status).toBe(DayStatus.ON_LUNCH);
        expect(service.replay([IN, EXIT_OUT]).status).toBe(DayStatus.OUT_OF_OFFICE);
    });

    it('allows lunch, exits and leaving while working', () => {
        expect(service.replay([IN]).allowedActions).toEqual([LUNCH_OUT, EXIT_OUT, OUT]);
    });

    it('hides lunch once it was taken', () => {
        expect(service.replay([IN, LUNCH_OUT, LUNCH_IN]).allowedActions).toEqual([EXIT_OUT, OUT]);
    });

    it('rejects a second lunch', () => {
        const state = service.replay([IN, LUNCH_OUT, LUNCH_IN, LUNCH_OUT]);

        expect(state.errorIndex).toBe(3);
        expect(state.error).toBe('Lunch was already registered today');
    });

    it('rejects leaving the day while out of the office', () => {
        const state = service.replay([IN, EXIT_OUT, OUT]);

        expect(state.errorIndex).toBe(2);
        expect(state.error).toBe('Cannot register OUT while status is OUT_OF_OFFICE');
    });

    it('rejects anything after the day is finished', () => {
        expect(service.replay([IN, OUT, IN]).errorIndex).toBe(2);
    });

    it('rejects returning from lunch without leaving for lunch', () => {
        expect(service.replay([IN, LUNCH_IN]).errorIndex).toBe(1);
    });
});

describe('DayStateService.removalSet with a duplicated return', () => {
    const service = new DayStateService();
    // Dos "Volver del almuerzo" por un doble toque: el segundo no cierra ninguna pausa.
    const types = [PunchType.IN, PunchType.LUNCH_OUT, PunchType.LUNCH_IN, PunchType.LUNCH_IN];

    it('deletes only the extra return, which repairs the day', () => {
        expect(service.removalSet(types, 3)).toEqual([3]);
        expect(service.replay([PunchType.IN, PunchType.LUNCH_OUT, PunchType.LUNCH_IN]).error).toBeNull();
    });

    it('still pairs the real return with its lunch', () => {
        expect(service.removalSet(types, 2)).toEqual([1, 2]);
        expect(service.removalSet(types, 1)).toEqual([1, 2]);
    });
});
