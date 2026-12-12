import { Hono } from "hono";
import { requireAuth } from "@/shared/auth/auth.middleware";
import { GetMeController } from "./getMe/getMe.controller";

export class UserRoutes {
    public get routes(): Hono {
        const routes = new Hono();
        routes.use('*', requireAuth);

        routes.get('/me', new GetMeController().get);
        return routes;
    }
}
