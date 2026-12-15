import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { Hono } from "hono";
import { UserSettingsSequelize } from "@/features/users/database/UserSettings";
import { UserRoutes } from "@/features/users/routes";
import { AuthService, AuthUser } from "@/shared/auth/auth.service";

const buildUsersApp = (): Hono => {
    spyOn(AuthService.prototype, 'authenticate').mockResolvedValue(new AuthUser(7, 'America/Lima'));
    return new Hono().route('/', new UserRoutes().routes);
};

const request = (method: string, body?: unknown): RequestInit => ({
    method,
    headers: { authorization: 'Bearer test-token', 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

const settingsRow = (overrides = {}) => {
    const attributes = { id: 1, userId: 7, dailyGoalMinutes: 480, lunchMinutes: 60, timezone: 'America/Lima', theme: 'SYSTEM', accent: 'CORAL', country: 'EC', ...overrides };
    return { ...attributes, update: mock(async (changes: object) => ({ ...attributes, ...changes })) } as unknown as UserSettingsSequelize;
};

describe('GET /users/me/settings (getSettings)', () => {
    afterEach(() => mock.restore());

    it('returns the defaults when the user never changed anything', async () => {
        spyOn(UserSettingsSequelize, 'findOne').mockResolvedValue(null);

        const res = await buildUsersApp().request('/me/settings', request('GET'));

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ dailyGoalMinutes: 480, lunchMinutes: 60, timezone: 'America/Lima', theme: 'SYSTEM', accent: 'CORAL', country: 'EC' });
    });
});

describe('PATCH /users/me/settings (updateSettings)', () => {
    afterEach(() => mock.restore());

    it('updates only the fields sent', async () => {
        const row = settingsRow();
        spyOn(UserSettingsSequelize, 'findOrCreate').mockResolvedValue([row, false]);

        const res = await buildUsersApp().request('/me/settings', request('PATCH', { dailyGoalMinutes: 540, theme: 'DARK' }));

        expect(res.status).toBe(200);
        expect(row.update).toHaveBeenCalledWith({ dailyGoalMinutes: 540, theme: 'DARK' });
        expect(await res.json()).toEqual({ dailyGoalMinutes: 540, lunchMinutes: 60, timezone: 'America/Lima', theme: 'DARK', accent: 'CORAL', country: 'EC' });
    });

    it('creates the settings the first time', async () => {
        const findOrCreate = spyOn(UserSettingsSequelize, 'findOrCreate').mockResolvedValue([settingsRow({ timezone: 'Europe/Madrid' }), true]);

        const res = await buildUsersApp().request('/me/settings', request('PATCH', { timezone: 'Europe/Madrid' }));

        expect(res.status).toBe(200);
        expect(findOrCreate).toHaveBeenCalledWith({ where: { userId: 7 }, defaults: { userId: 7, timezone: 'Europe/Madrid' } });
        expect(((await res.json()) as { timezone: string }).timezone).toBe('Europe/Madrid');
    });

    it('validates every field', async () => {
        const res = await buildUsersApp().request('/me/settings', request('PATCH', { dailyGoalMinutes: 30, lunchMinutes: 500, timezone: 'Mars/Base', theme: 'BLUE', accent: 'GOLD', country: 'XX' }));

        expect(res.status).toBe(400);
        expect(((await res.json()) as { message: string[] }).message).toHaveLength(6);
    });

    it('rejects an empty change', async () => {
        const res = await buildUsersApp().request('/me/settings', request('PATCH', {}));

        expect(res.status).toBe(400);
    });
});

describe('PATCH /users/me/settings accent', () => {
    afterEach(() => mock.restore());

    it('saves the accent color', async () => {
        const row = settingsRow();
        spyOn(UserSettingsSequelize, 'findOrCreate').mockResolvedValue([row, false]);

        const res = await buildUsersApp().request('/me/settings', request('PATCH', { accent: 'VIOLET' }));

        expect(res.status).toBe(200);
        expect(row.update).toHaveBeenCalledWith({ accent: 'VIOLET' });
        expect(((await res.json()) as { accent: string }).accent).toBe('VIOLET');
    });
});
