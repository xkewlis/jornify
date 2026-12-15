import { Hono } from "hono";
import { mock, spyOn } from "bun:test";
import { AttendanceRoutes } from "@/features/attendance/routes";
import { ManualEntryType, PunchSource, PunchType } from "@/features/attendance/attendance.enum";
import { ManualEntrySequelize } from "@/features/attendance/database/ManualEntry";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { UserLockService } from "@/features/attendance/services";
import { AuthService, AuthUser } from "@/shared/auth/auth.service";

const now = new Date('2026-01-01T00:00:00.000Z');

export const USER_ID = 7;
export const TIMEZONE = 'America/Lima';

/** App del feature con la autenticación resuelta: cualquier Bearer token es el usuario USER_ID. */
export const buildAttendanceApp = (): Hono => {
    spyOn(AuthService.prototype, 'authenticate').mockResolvedValue(new AuthUser(USER_ID, TIMEZONE));
    stubUserLock();
    return new Hono().route('/', new AttendanceRoutes().routes);
};

export const asUser = (init: RequestInit = {}): RequestInit => ({
    ...init,
    headers: { authorization: 'Bearer test-token', ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers },
});

export const userJsonRequest = (method: string, body: unknown): RequestInit =>
    asUser({ method, body: JSON.stringify(body) });

export const buildPunchRow = (overrides: Partial<PunchSequelize> = {}): PunchSequelize => {
    const attributes = {
        id: 1,
        uuid: '11111111-1111-1111-1111-111111111111',
        userId: USER_ID,
        type: PunchType.IN,
        punchedAt: new Date('2026-12-08T12:00:00.000Z'),
        source: PunchSource.APP,
        originalPunchedAt: null,
        createdAt: now,
        updatedAt: now,
        ...overrides,
    };
    return {
        ...attributes,
        update: mock(async (values: Partial<PunchSequelize>) => buildPunchRow({ ...attributes, ...values })),
        destroy: mock(async () => {}),
    } as unknown as PunchSequelize;
};

export const buildManualEntryRow = (overrides: Partial<ManualEntrySequelize> = {}): ManualEntrySequelize => {
    const attributes = {
        id: 1,
        uuid: '22222222-2222-2222-2222-222222222222',
        userId: USER_ID,
        date: '2026-12-07',
        type: ManualEntryType.REMOTE,
        minutes: 480,
        startTime: null,
        endTime: null,
        note: null,
        createdAt: now,
        updatedAt: now,
        ...overrides,
    };
    return {
        ...attributes,
        destroy: mock(async () => {}),
    } as unknown as ManualEntrySequelize;
};

/** Sin base de datos en los tests: el bloqueo por usuario solo ejecuta el trabajo. */
export const stubUserLock = () =>
    spyOn(UserLockService.prototype, 'run').mockImplementation(async (_userId, work) => work(undefined as never));
