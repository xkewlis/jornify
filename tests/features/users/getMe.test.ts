import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { Hono } from "hono";
import { UserRoutes } from "@/features/users/routes";
import { UserSequelize } from "@/features/users/database/User";
import { AuthService, AuthUser } from "@/shared/auth/auth.service";

const buildUsersApp = (): Hono => {
    spyOn(AuthService.prototype, 'authenticate').mockResolvedValue(new AuthUser(7, 'America/Lima'));
    return new Hono().route('/', new UserRoutes().routes);
};

const auth = { headers: { authorization: 'Bearer test-token' } };

describe('GET /users/me (getMe)', () => {
    afterEach(() => {
        mock.restore();
    });

    it('returns the profile of the authenticated user', async () => {
        const findByPk = spyOn(UserSequelize, 'findByPk').mockResolvedValue({
            id: 7, uuid: 'u-1', firebaseUid: 'fb-1', email: 'andrea@example.com', name: 'Andrea', photoUrl: null,
            createdAt: new Date('2026-12-01T00:00:00Z'),
        } as any);

        const res = await buildUsersApp().request('/me', auth);

        expect(res.status).toBe(200);
        expect(await res.json()).toMatchObject({ uuid: 'u-1', email: 'andrea@example.com', name: 'Andrea' });
        expect(findByPk).toHaveBeenCalledWith(7);
        expect(JSON.stringify(await (await buildUsersApp().request('/me', auth)).json())).not.toContain('fb-1');
    });

    it('returns 401 without a token', async () => {
        const res = await buildUsersApp().request('/me');

        expect(res.status).toBe(401);
    });
});
