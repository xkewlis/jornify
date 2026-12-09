import { Hono } from "hono";
import { mock } from "bun:test";
import { AttendanceRoutes } from "@/features/attendance/routes";
import { PunchSource, PunchType } from "@/features/attendance/attendance.enum";
import { PunchSequelize } from "@/features/attendance/database/Punch";

const now = new Date('2026-01-01T00:00:00.000Z');

export const USER_ID = 7;

export const buildAttendanceApp = (): Hono => new Hono().route('/', new AttendanceRoutes().routes);

export const asUser = (init: RequestInit = {}, userId: number = USER_ID): RequestInit => ({
    ...init,
    headers: { 'x-user-id': String(userId), ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers },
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
