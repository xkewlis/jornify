import { describe, expect, it } from "bun:test";
import { LocalTimeService } from "@/features/attendance/services";

describe('LocalTimeService', () => {
    const lima = new LocalTimeService('America/Lima');

    it('groups an instant by the local date, not the UTC date', () => {
        expect(lima.dateOf(new Date('2026-12-09T02:00:00Z'))).toBe('2026-12-08');
        expect(new LocalTimeService('UTC').dateOf(new Date('2026-12-09T02:00:00Z'))).toBe('2026-12-09');
    });

    it('returns the UTC bounds of the local day', () => {
        const day = lima.day('2026-12-08');

        expect(day.start.toISOString()).toBe('2026-12-08T05:00:00.000Z');
        expect(day.end.toISOString()).toBe('2026-12-09T05:00:00.000Z');
    });

    it('crosses months and years for the end of the day', () => {
        expect(lima.day('2026-12-31').end.toISOString()).toBe('2027-01-01T05:00:00.000Z');
    });

    it('converts a local time to UTC', () => {
        expect(lima.at('2026-12-08', '12:25').toISOString()).toBe('2026-12-08T17:25:00.000Z');
        expect(lima.at('2026-12-08', '07:00:30').toISOString()).toBe('2026-12-08T12:00:30.000Z');
    });

    it('handles daylight saving time zones', () => {
        const madrid = new LocalTimeService('Europe/Madrid');

        expect(madrid.at('2026-01-15', '08:00').toISOString()).toBe('2026-01-15T07:00:00.000Z');
        expect(madrid.at('2026-07-15', '08:00').toISOString()).toBe('2026-07-15T06:00:00.000Z');
    });

    it('formats the local time', () => {
        expect(lima.timeOf(new Date('2026-12-08T17:25:09Z'))).toBe('12:25:09');
    });

    it('validates dates', () => {
        expect(lima.isValidDate('2026-02-29')).toBe(false);
        expect(lima.isValidDate('2028-02-29')).toBe(true);
        expect(lima.isValidDate('2026-1-01')).toBe(false);
    });

    it('counts the days between two dates', () => {
        expect(lima.daysBetween('2026-12-01', '2026-12-31')).toBe(30);
        expect(lima.daysBetween('2026-12-08', '2026-12-08')).toBe(0);
    });
});
