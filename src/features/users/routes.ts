import { Hono } from "hono";
import { requireAuth } from "@/shared/auth/auth.middleware";
import { GetMeController } from "./getMe/getMe.controller";
import { GetSettingsController } from "./getSettings/getSettings.controller";
import { UpdateSettingsController } from "./updateSettings/updateSettings.controller";

export class UserRoutes {
    public get routes(): Hono {
        const routes = new Hono();
        routes.use('*', requireAuth);

        routes.get('/me', new GetMeController().get);
        routes.get('/me/settings', new GetSettingsController().get);
        routes.patch('/me/settings', new UpdateSettingsController().update);
        return routes;
    }
}
