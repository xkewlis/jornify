import { afterEach, beforeEach, describe, expect, it, mock, setSystemTime, spyOn } from "bun:test";
import { Hono } from "hono";
import { AttendanceRoutes } from "@/features/attendance/routes";
import { AuthService, AuthUser } from "@/shared/auth/auth.service";
import { PunchType } from "@/features/attendance/attendance.enum";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { buildAttendanceApp, buildPunchRow, stubUserLock, USER_ID, userJsonRequest } from "./attendance.helper";

// 2026-12-08 18:00 en Lima.
const NOW = new Date('2026-12-08T23:00:00Z');

const workingDay = () => [
    buildPunchRow({ id: 1, uuid: 'in', type: PunchType.IN, punchedAt: new Date('2026-12-08T13:00:00Z') }),
];

describe('POST /pauses (createPause)', () => {
    beforeEach(() => setSystemTime(NOW));
    afterEach(() => {
        setSystemTime();
        mock.restore();
    });

    it('inserts a past temporary exit inside the work period', async () => {
        spyOn(PunchSequelize, 'findAll').mockResolvedValue(workingDay());
        const bulkCreate = spyOn(PunchSequelize, 'bulkCreate').mockImplementation(async (rows) => rows.map((row, i) => buildPunchRow({ id: 10 + i, ...row })) as never);

        const res = await buildAttendanceApp().request('/pauses', userJsonRequest('POST', { type: 'EXIT', from: '10:00', to: '10:40' }));

        expect(res.status).toBe(201);
        const created = bulkCreate.mock.calls[0]?.[0] as { type: PunchType; userId: number; punchedAt: Date }[];
        expect(created.map(row => [row.type, row.userId, row.punchedAt.toISOString()])).toEqual([
            [PunchType.EXIT_OUT, USER_ID, '2026-12-08T15:00:00.000Z'],
            [PunchType.EXIT_IN, USER_ID, '2026-12-08T15:40:00.000Z'],
        ]);
        expect(((await res.json()) as { punches: { time: string }[] }).punches.map((punch: { time: string }) => punch.time)).toEqual(['10:00:00', '10:40:00']);
    });

    it('rejects a pause before the entry', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(PunchSequelize, 'findAll').mockResolvedValue(workingDay());

        const res = await buildAttendanceApp().request('/pauses', userJsonRequest('POST', { type: 'LUNCH', from: '07:00', to: '07:30' }));

        expect(res.status).toBe(409);
    });

    it('rejects a second lunch', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([
            ...workingDay(),
            buildPunchRow({ id: 2, type: PunchType.LUNCH_OUT, punchedAt: new Date('2026-12-08T17:00:00Z') }),
            buildPunchRow({ id: 3, type: PunchType.LUNCH_IN, punchedAt: new Date('2026-12-08T17:30:00Z') }),
        ]);

        const res = await buildAttendanceApp().request('/pauses', userJsonRequest('POST', { type: 'LUNCH', from: '14:00', to: '14:30' }));

        expect(res.status).toBe(409);
    });

    it('rejects a pause that covers an existing punch', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([
            ...workingDay(),
            buildPunchRow({ id: 2, type: PunchType.EXIT_OUT, punchedAt: new Date('2026-12-08T19:10:00Z') }),
        ]);

        const res = await buildAttendanceApp().request('/pauses', userJsonRequest('POST', { type: 'LUNCH', from: '14:00', to: '14:30' }));

        expect(res.status).toBe(409);
    });

    it('rejects a pause that ends in the future', async () => {
        spyOn(console, 'error').mockImplementation(() => {});

        const res = await buildAttendanceApp().request('/pauses', userJsonRequest('POST', { type: 'EXIT', from: '17:30', to: '18:30' }));

        expect(res.status).toBe(400);
    });

    it('validates the body', async () => {
        const res = await buildAttendanceApp().request('/pauses', userJsonRequest('POST', { type: 'NAP', from: '10:00', to: '09:00' }));

        expect(res.status).toBe(400);
        expect(((await res.json()) as { message: string[] }).message).toEqual(['Type must be one of: LUNCH, EXIT', 'To must be after from']);
    });
});

describe('POST /pauses with the user time zone', () => {
    afterEach(() => {
        setSystemTime();
        mock.restore();
    });

    it('reads the times in the time zone of the user', async () => {
        setSystemTime(NOW);
        spyOn(AuthService.prototype, 'authenticate').mockResolvedValue(new AuthUser(USER_ID, 'Europe/Madrid'));
        stubUserLock();
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([
            buildPunchRow({ id: 1, type: PunchType.IN, punchedAt: new Date('2026-12-08T08:00:00Z') }),
        ]);
        const bulkCreate = spyOn(PunchSequelize, 'bulkCreate').mockImplementation(async (rows) => rows.map((row, i) => buildPunchRow({ id: 10 + i, ...row })) as never);
        const app = new Hono().route('/', new AttendanceRoutes().routes);

        const res = await app.request('/pauses', userJsonRequest('POST', { type: 'EXIT', from: '10:00', to: '10:30', date: '2026-12-08' }));

        expect(res.status).toBe(201);
        const created = bulkCreate.mock.calls[0]?.[0] as { punchedAt: Date }[];
        // 10:00 en Madrid (UTC+1) = 09:00 UTC.
        expect(created[0]?.punchedAt.toISOString()).toBe('2026-12-08T09:00:00.000Z');
    });
});
