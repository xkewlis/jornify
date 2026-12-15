import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { Hono } from "hono";
import sequelize from "@/database/sequelize";
import { HolidaySequelize } from "@/features/holidays/database/Holiday";
import { HolidayRoutes } from "@/features/holidays/routes";
import { UserSettingsSequelize } from "@/features/users/database/UserSettings";
import { AuthService, AuthUser } from "@/shared/auth/auth.service";
import envs from "@/shared/env";

const app = () => {
    spyOn(AuthService.prototype, 'authenticate').mockResolvedValue(new AuthUser(7, 'America/Lima'));
    return new Hono().route('/', new HolidayRoutes().routes);
};
const get = (year: string | number) => app().request(`/?year=${year}`, { headers: { authorization: 'Bearer test-token' } });

const row = (date: string, name: string, fetchedAt: Date) =>
    ({ country: 'PE', year: 2026, date, name, fetchedAt }) as unknown as HolidaySequelize;

const feriadosResponse = (status: number, body: unknown) =>
    spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }) as never);

describe('GET /holidays (listHolidays)', () => {
    beforeEach(() => {
        envs.FERIADOS_API_KEY = 'frd_test';
        spyOn(console, 'error').mockImplementation(() => {});
        spyOn(UserSettingsSequelize, 'findOne').mockResolvedValue({ country: 'PE' } as UserSettingsSequelize);
        spyOn(sequelize, 'transaction').mockImplementation((async (work: (t: unknown) => Promise<unknown>) => work(undefined)) as never);
    });
    afterEach(() => {
        envs.FERIADOS_API_KEY = undefined;
        mock.restore();
    });

    it('serves a recent cache without calling feriados.io', async () => {
        spyOn(HolidaySequelize, 'findAll').mockResolvedValue([row('2026-12-08', 'Inmaculada Concepción', new Date())]);
        const fetch = spyOn(globalThis, 'fetch');

        const res = await get(2026);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ year: 2026, country: 'PE', holidays: [{ date: '2026-12-08', name: 'Inmaculada Concepción' }] });
        expect(fetch).not.toHaveBeenCalled();
    });

    it('fetches the year from feriados.io with the key and replaces the cache', async () => {
        spyOn(HolidaySequelize, 'findAll').mockResolvedValue([]);
        const destroy = spyOn(HolidaySequelize, 'destroy').mockResolvedValue(0);
        const bulkCreate = spyOn(HolidaySequelize, 'bulkCreate').mockResolvedValue([]);
        const fetch = feriadosResponse(200, {
            success: true,
            data: [{ date: '2026-12-25', name: 'Navidad', type: 'national' }, { date: '2026-12-08', name: 'Inmaculada Concepción' }],
            meta: { country: 'PE', year: 2026, total: 2 },
        });

        const res = await get(2026);

        expect(res.status).toBe(200);
        expect(((await res.json()) as { holidays: { date: string }[] }).holidays.map(holiday => holiday.date)).toEqual(['2026-12-08', '2026-12-25']);
        const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://api.feriados.io/v1/PE/holidays/2026');
        expect((init.headers as Record<string, string>).authorization).toBe('Bearer frd_test');
        expect(destroy).toHaveBeenCalledWith(expect.objectContaining({ where: { country: 'PE', year: 2026 } }));
        expect(bulkCreate.mock.calls[0]?.[0]).toHaveLength(2);
    });

    it('falls back to an old cache when feriados.io fails', async () => {
        spyOn(HolidaySequelize, 'findAll').mockResolvedValue([row('2026-12-08', 'Inmaculada Concepción', new Date('2026-01-01'))]);
        feriadosResponse(429, { success: false, error: { code: 'RATE_LIMIT_EXCEEDED' } });

        const res = await get(2026);

        expect(res.status).toBe(200);
        expect(((await res.json()) as { holidays: unknown[] }).holidays).toHaveLength(1);
    });

    it('returns 503 without a key and without cache', async () => {
        envs.FERIADOS_API_KEY = undefined;
        spyOn(HolidaySequelize, 'findAll').mockResolvedValue([]);

        const res = await get(2026);

        expect(res.status).toBe(503);
    });

    it('uses the country of the user, Ecuador by default', async () => {
        spyOn(UserSettingsSequelize, 'findOne').mockResolvedValue(null);
        const findAll = spyOn(HolidaySequelize, 'findAll').mockResolvedValue([row('2026-12-25', 'Navidad', new Date())]);

        const res = await get(2026);

        expect(((await res.json()) as { country: string }).country).toBe('EC');
        expect(findAll.mock.calls[0]?.[0]).toMatchObject({ where: { country: 'EC', year: 2026 } });
    });

    it('returns 400 for an invalid year', async () => {
        expect((await get('abc')).status).toBe(400);
        expect((await get(1800)).status).toBe(400);
    });
});
