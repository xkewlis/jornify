import { afterEach, beforeEach, describe, expect, it, mock, setSystemTime, spyOn } from "bun:test";
import { PunchType } from "@/features/attendance/attendance.enum";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { asUser, buildAttendanceApp, buildPunchRow } from "./attendance.helper";

describe('GET /punches (listPunches)', () => {
    beforeEach(() => {
        setSystemTime(new Date('2026-12-08T17:00:00Z'));
    });

    afterEach(() => {
        setSystemTime();
        mock.restore();
    });

    it('groups the punches by local day with the status of each day', async () => {
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([
            buildPunchRow({ id: 1, type: PunchType.IN, punchedAt: new Date('2026-12-07T12:00:00Z') }),
            buildPunchRow({ id: 2, type: PunchType.OUT, punchedAt: new Date('2026-12-07T21:30:00Z') }),
            buildPunchRow({ id: 3, type: PunchType.IN, punchedAt: new Date('2026-12-08T12:05:00Z') }),
            buildPunchRow({ id: 4, type: PunchType.LUNCH_OUT, punchedAt: new Date('2026-12-08T17:00:00Z') }),
        ]);

        const res = await buildAttendanceApp().request('/punches?from=2026-12-07&to=2026-12-08', asUser());

        expect(res.status).toBe(200);
        const body: any = await res.json();
        expect(body).toMatchObject({ from: '2026-12-07', to: '2026-12-08', timezone: 'America/Lima' });
        expect(body.days.map((day: any) => [day.date, day.status, day.punches.length])).toEqual([
            ['2026-12-07', 'FINISHED', 2],
            ['2026-12-08', 'ON_LUNCH', 2],
        ]);
        expect(body.days[0].punches[1]).toMatchObject({ type: 'OUT', time: '16:30:00' });
    });

    it('lists today when no range is given', async () => {
        const findAll = spyOn(PunchSequelize, 'findAll').mockResolvedValue([]);

        const res = await buildAttendanceApp().request('/punches', asUser());

        expect(await res.json()).toMatchObject({ from: '2026-12-08', to: '2026-12-08', days: [] });
        const [options] = findAll.mock.calls[0] as any[];
        const range = Object.getOwnPropertySymbols(options.where.punchedAt).map(symbol => options.where.punchedAt[symbol].toISOString());
        expect(range).toEqual(['2026-12-08T05:00:00.000Z', '2026-12-09T05:00:00.000Z']);
    });

    it('returns 400 for an invalid or too long range', async () => {
        const app = buildAttendanceApp();

        const reversed = await app.request('/punches?from=2026-12-08&to=2026-12-01', asUser());
        const tooLong = await app.request('/punches?from=2026-01-01&to=2026-12-31', asUser());
        const invalid = await app.request('/punches?from=2026-02-30', asUser());

        expect(reversed.status).toBe(400);
        expect(tooLong.status).toBe(400);
        expect(invalid.status).toBe(400);
    });

    it('returns 401 without the x-user-id header', async () => {
        const res = await buildAttendanceApp().request('/punches');

        expect(res.status).toBe(401);
    });

    it('returns 401 when x-user-id is not a positive integer', async () => {
        const res = await buildAttendanceApp().request('/punches', { headers: { 'x-user-id': 'abc' } });

        expect(res.status).toBe(401);
    });
});
