import { MiddlewareHandler } from "hono";
import { ContentfulStatusCode } from "hono/utils/http-status";
import { CustomError } from "@/shared/errors/custom.error";
import { AuthService } from "./auth.service";

const BEARER_REGEX = /^Bearer\s+(\S+)$/i;
const authService = new AuthService();

/**
 * Exige `Authorization: Bearer <Firebase ID token>` y deja en el contexto el id del usuario (`c.get('userId')`)
 * y su zona horaria (`c.get('timezone')`).
 */
export const requireAuth: MiddlewareHandler = async (c, next) => {
    const token = c.req.header('authorization')?.match(BEARER_REGEX)?.[1];
    if (!token) return c.json({ message: 'Authorization header with a Bearer token is required' }, 401);

    try {
        const user = await authService.authenticate(token);
        c.set('userId', user.id);
        c.set('timezone', user.timezone);
    } catch (error) {
        if (error instanceof CustomError && error.statusCode < 500) {
            return c.json({ message: error.message }, error.statusCode as ContentfulStatusCode);
        }
        console.error(error);
        return c.json({ error: 'Error authenticating the request' }, 500);
    }

    await next();
};
