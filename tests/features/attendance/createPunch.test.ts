import { afterEach, beforeEach, describe, expect, it, mock, setSystemTime, spyOn } from "bun:test";
import { PunchType } from "@/features/attendance/attendance.enum";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { UserLockService } from "@/features/attendance/services";
import { buildAttendanceApp, buildPunchRow, USER_ID, userJsonRequest } from "./attendance.helper";

const NOW = new Date('2026-12-08T17:25:40.123Z');

describe('POST /punches (createPunch)', () => {
    beforeEach(() => {
        setSystemTime(NOW);
    });

    afterEach(() => {
        setSystemTime();
        mock.restore();
    });

    const mockCreate = () => spyOn(PunchSequelize, 'create').mockImplementation(
        (async (values: any) => buildPunchRow(values)) as any,
    );

    it('registers the arrival with the server time and returns the next actions', async () => {
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([]);
        const create = mockCreate();

        const res = await buildAttendanceApp().request('/punches', userJsonRequest('POST', { type: 'IN' }));

        expect(res.status).toBe(201);
        const body: any = await res.json();
        expect(body.status).toBe('WORKING');
        expect(body.allowedActions).toEqual(['LUNCH_OUT', 'EXIT_OUT', 'OUT']);
        expect(body.punch).toMatchObject({ type: 'IN', date: '2026-12-08', time: '12:25:40', source: 'APP' });

        const [values] = create.mock.calls[0] as any[];
        expect(values.userId).toBe(USER_ID);
        expect(values.punchedAt.toISOString()).toBe('2026-12-08T17:25:40.000Z');
    });

    it('ignores any time sent by the client', async () => {
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([]);
        const create = mockCreate();

        await buildAttendanceApp().request('/punches', userJsonRequest('POST', { type: 'IN', punchedAt: '2026-12-08T10:00:00Z' }));

        const [values] = create.mock.calls[0] as any[];
        expect(values.punchedAt.toISOString()).toBe('2026-12-08T17:25:40.000Z');
    });

    it('only looks at the punches of the local day', async () => {
        const findAll = spyOn(PunchSequelize, 'findAll').mockResolvedValue([]);
        mockCreate();

        await buildAttendanceApp().request('/punches', userJsonRequest('POST', { type: 'IN' }));

        const [options] = findAll.mock.calls[0] as any[];
        const range = Object.getOwnPropertySymbols(options.where.punchedAt).map(symbol => options.where.punchedAt[symbol].toISOString());
        expect(range).toEqual(['2026-12-08T05:00:00.000Z', '2026-12-09T05:00:00.000Z']);
        expect(options.where.userId).toBe(USER_ID);
    });

    it('does not offer lunch again after returning from lunch', async () => {
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([
            buildPunchRow({ id: 1, type: PunchType.IN }),
            buildPunchRow({ id: 2, type: PunchType.LUNCH_OUT }),
        ]);
        mockCreate();

        const res = await buildAttendanceApp().request('/punches', userJsonRequest('POST', { type: 'LUNCH_IN' }));

        expect(((await res.json()) as any).allowedActions).toEqual(['EXIT_OUT', 'OUT']);
    });

    it('returns 409 when the punch does not follow the sequence', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([
            buildPunchRow({ id: 1, type: PunchType.IN }),
            buildPunchRow({ id: 2, type: PunchType.EXIT_OUT }),
        ]);
        const create = spyOn(PunchSequelize, 'create');

        const res = await buildAttendanceApp().request('/punches', userJsonRequest('POST', { type: 'OUT' }));

        expect(res.status).toBe(409);
        expect(await res.json()).toEqual({ message: 'Cannot register OUT while status is OUT_OF_OFFICE' });
        expect(create).not.toHaveBeenCalled();
    });

    it('registers an office exit with only the type', async () => {
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([buildPunchRow({ type: PunchType.IN })]);
        const create = mockCreate();

        const res = await buildAttendanceApp().request('/punches', userJsonRequest('POST', { type: 'EXIT_OUT' }));

        expect(res.status).toBe(201);
        expect(((await res.json()) as any).status).toBe('OUT_OF_OFFICE');
        expect(create).toHaveBeenCalledWith(expect.objectContaining({ type: 'EXIT_OUT' }), expect.anything());
    });

    it('returns 400 for an unknown type', async () => {
        const res = await buildAttendanceApp().request('/punches', userJsonRequest('POST', { type: 'NAP' }));

        expect(res.status).toBe(400);
    });

    it('returns 500 without leaking internal details', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(PunchSequelize, 'findAll').mockRejectedValue(new Error('secret db detail'));

        const res = await buildAttendanceApp().request('/punches', userJsonRequest('POST', { type: 'IN' }));

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Error creating punch' });
    });
});

describe('POST /punches serialized per user', () => {
    afterEach(() => mock.restore());

    it('reads and writes inside the lock of the user, so a double tap cannot punch twice', async () => {
        const app = buildAttendanceApp();
        const lock = spyOn(UserLockService.prototype, 'run');
        const findAll = spyOn(PunchSequelize, 'findAll').mockResolvedValue([]);
        spyOn(PunchSequelize, 'create').mockImplementation((async (values: any) => buildPunchRow(values)) as any);

        const res = await app.request('/punches', userJsonRequest('POST', { type: 'IN' }));

        expect(res.status).toBe(201);
        expect(lock.mock.calls[0]?.[0]).toBe(USER_ID);
        expect(findAll.mock.calls[0]?.[0]).toHaveProperty('transaction');
    });
});
