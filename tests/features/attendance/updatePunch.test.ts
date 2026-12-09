import { afterEach, beforeEach, describe, expect, it, mock, setSystemTime, spyOn } from "bun:test";
import { PunchType } from "@/features/attendance/attendance.enum";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { buildAttendanceApp, buildPunchRow, userJsonRequest } from "./attendance.helper";

const dayPunches = () => [
    buildPunchRow({ id: 1, uuid: 'in', type: PunchType.IN, punchedAt: new Date('2026-12-08T12:00:00Z') }),
    buildPunchRow({ id: 2, uuid: 'lunch-out', type: PunchType.LUNCH_OUT, punchedAt: new Date('2026-12-08T17:00:00Z') }),
    buildPunchRow({ id: 3, uuid: 'lunch-in', type: PunchType.LUNCH_IN, punchedAt: new Date('2026-12-08T17:25:00Z') }),
];

describe('PATCH /punches/:uuid (updatePunch)', () => {
    beforeEach(() => {
        setSystemTime(new Date('2026-12-08T20:00:00Z'));
    });

    afterEach(() => {
        setSystemTime();
        mock.restore();
    });

    it('corrects the time within the same day and keeps the original one', async () => {
        const [, , lunchIn] = dayPunches();
        spyOn(PunchSequelize, 'findOne').mockResolvedValue(lunchIn);
        spyOn(PunchSequelize, 'findAll').mockResolvedValue(dayPunches());

        const res = await buildAttendanceApp().request('/punches/lunch-in', userJsonRequest('PATCH', { time: '12:20' }));

        expect(res.status).toBe(200);
        expect(await res.json()).toMatchObject({
            time: '12:20:00',
            source: 'EDITED',
            originalPunchedAt: '2026-12-08T17:25:00.000Z',
        });
        expect(lunchIn.update).toHaveBeenCalledWith({
            punchedAt: new Date('2026-12-08T17:20:00Z'),
            source: 'EDITED',
            originalPunchedAt: new Date('2026-12-08T17:25:00Z'),
        });
    });

    it('returns 409 when the new time breaks the order of the day', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        const [, , lunchIn] = dayPunches();
        spyOn(PunchSequelize, 'findOne').mockResolvedValue(lunchIn);
        spyOn(PunchSequelize, 'findAll').mockResolvedValue(dayPunches());

        const res = await buildAttendanceApp().request('/punches/lunch-in', userJsonRequest('PATCH', { time: '11:00' }));

        expect(res.status).toBe(409);
        expect(lunchIn.update).not.toHaveBeenCalled();
    });

    it('returns 400 when moving a punch to the future', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(PunchSequelize, 'findOne').mockResolvedValue(dayPunches()[2]);

        const res = await buildAttendanceApp().request('/punches/lunch-in', userJsonRequest('PATCH', { time: '16:00' }));

        expect(res.status).toBe(400);
    });

    it('does nothing when the time does not change', async () => {
        const [inPunch] = dayPunches();
        spyOn(PunchSequelize, 'findOne').mockResolvedValue(inPunch);

        const res = await buildAttendanceApp().request('/punches/in', userJsonRequest('PATCH', { time: '07:00' }));

        expect(res.status).toBe(200);
        expect(await res.json()).toMatchObject({ source: 'APP', time: '07:00:00' });
        expect(inPunch.update).not.toHaveBeenCalled();
    });

    it('returns 404 when the punch is missing or belongs to another user', async () => {
        const findOne = spyOn(PunchSequelize, 'findOne').mockResolvedValue(null);

        const res = await buildAttendanceApp().request('/punches/abc', userJsonRequest('PATCH', { time: '08:00' }));

        expect(res.status).toBe(404);
        const [options] = findOne.mock.calls[0] as any[];
        expect(options.where).toEqual({ uuid: 'abc', userId: 7 });
    });

    it('returns 400 for a missing or invalid time', async () => {
        const app = buildAttendanceApp();

        const missing = await app.request('/punches/abc', userJsonRequest('PATCH', {}));
        const invalid = await app.request('/punches/abc', userJsonRequest('PATCH', { time: '25:00' }));

        expect(await missing.json()).toEqual({ message: ['Time is required'] });
        expect(invalid.status).toBe(400);
    });
});
