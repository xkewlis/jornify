import { afterEach, beforeEach, describe, expect, it, mock, setSystemTime, spyOn } from "bun:test";
import { ManualEntryType } from "@/features/attendance/attendance.enum";
import { ManualEntrySequelize } from "@/features/attendance/database/ManualEntry";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { buildAttendanceApp, buildManualEntryRow, USER_ID, userJsonRequest } from "./attendance.helper";

describe('POST /manual-entries (createManualEntry)', () => {
    beforeEach(() => {
        setSystemTime(new Date('2026-12-11T17:00:00Z'));
    });

    afterEach(() => {
        setSystemTime();
        mock.restore();
    });

    const mockCreate = () => spyOn(ManualEntrySequelize, 'create').mockImplementation(
        (async (values: any) => buildManualEntryRow(values)) as any,
    );

    it('registers a remote day with 8 hours by default', async () => {
        spyOn(ManualEntrySequelize, 'findAll').mockResolvedValue([]);
        spyOn(PunchSequelize, 'count').mockResolvedValue(0 as any);
        const create = mockCreate();

        const res = await buildAttendanceApp().request('/manual-entries', userJsonRequest('POST', { date: '2026-12-09', type: 'REMOTE' }));

        expect(res.status).toBe(201);
        expect(await res.json()).toMatchObject({ date: '2026-12-09', type: 'REMOTE', minutes: 480, from: null, to: null });
        const [values] = create.mock.calls[0] as any[];
        expect(values).toMatchObject({ userId: USER_ID, minutes: 480, startTime: null, endTime: null });
    });

    it('registers a holiday with custom minutes and a trimmed note', async () => {
        spyOn(ManualEntrySequelize, 'findAll').mockResolvedValue([]);
        spyOn(PunchSequelize, 'count').mockResolvedValue(0 as any);
        mockCreate();

        const res = await buildAttendanceApp().request('/manual-entries', userJsonRequest('POST', {
            date: '2026-12-08', type: 'HOLIDAY', minutes: 420, note: '  Inmaculada Concepción ',
        }));

        expect(await res.json()).toMatchObject({ type: 'HOLIDAY', minutes: 420, note: 'Inmaculada Concepción' });
    });

    it('computes the minutes of a medical appointment from its range', async () => {
        spyOn(ManualEntrySequelize, 'findAll').mockResolvedValue([]);
        const count = spyOn(PunchSequelize, 'count');
        mockCreate();

        const res = await buildAttendanceApp().request('/manual-entries', userJsonRequest('POST', {
            date: '2026-12-10', type: 'MEDICAL', from: '09:00', to: '11:30', minutes: 5,
        }));

        expect(res.status).toBe(201);
        expect(await res.json()).toMatchObject({ type: 'MEDICAL', minutes: 150, from: '09:00', to: '11:30' });
        expect(count).not.toHaveBeenCalled();
    });

    it('returns 409 for a remote day that already has punches', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(ManualEntrySequelize, 'findAll').mockResolvedValue([]);
        spyOn(PunchSequelize, 'count').mockResolvedValue(3 as any);
        const create = spyOn(ManualEntrySequelize, 'create');

        const res = await buildAttendanceApp().request('/manual-entries', userJsonRequest('POST', { date: '2026-12-10', type: 'REMOTE' }));

        expect(res.status).toBe(409);
        expect(await res.json()).toEqual({ message: 'The day already has punches' });
        expect(create).not.toHaveBeenCalled();
    });

    it('returns 409 when the day is already a holiday', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(ManualEntrySequelize, 'findAll').mockResolvedValue([buildManualEntryRow({ type: ManualEntryType.HOLIDAY })]);

        const res = await buildAttendanceApp().request('/manual-entries', userJsonRequest('POST', {
            date: '2026-12-07', type: 'MEDICAL', from: '09:00', to: '10:00',
        }));

        expect(res.status).toBe(409);
    });

    it('returns 409 when two medical appointments overlap', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(ManualEntrySequelize, 'findAll').mockResolvedValue([
            buildManualEntryRow({ type: ManualEntryType.MEDICAL, minutes: 60, startTime: '10:00', endTime: '11:00' }),
        ]);

        const overlapping = await buildAttendanceApp().request('/manual-entries', userJsonRequest('POST', {
            date: '2026-12-07', type: 'MEDICAL', from: '10:30', to: '12:00',
        }));

        expect(overlapping.status).toBe(409);
    });

    it('returns 400 for a future date', async () => {
        spyOn(console, 'error').mockImplementation(() => {});

        const res = await buildAttendanceApp().request('/manual-entries', userJsonRequest('POST', { date: '2026-12-12', type: 'REMOTE' }));

        expect(res.status).toBe(400);
    });

    it('returns 400 for invalid input', async () => {
        const app = buildAttendanceApp();

        const badType = await app.request('/manual-entries', userJsonRequest('POST', { date: '2026-12-09', type: 'VACATION' }));
        const badRange = await app.request('/manual-entries', userJsonRequest('POST', { date: '2026-12-09', type: 'MEDICAL', from: '11:00', to: '10:00' }));
        const badMinutes = await app.request('/manual-entries', userJsonRequest('POST', { date: '2026-12-09', type: 'REMOTE', minutes: 900 }));
        const badDate = await app.request('/manual-entries', userJsonRequest('POST', { date: '2026-02-30', type: 'REMOTE' }));

        expect([badType.status, badRange.status, badMinutes.status, badDate.status]).toEqual([400, 400, 400, 400]);
    });
});
