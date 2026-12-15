import { Hono } from "hono";
import { requireAuth } from "@/shared/auth/auth.middleware";
import { ListHolidaysController } from "./listHolidays/listHolidays.controller";

export class HolidayRoutes {
    public get routes(): Hono {
        const routes = new Hono();
        routes.use('*', requireAuth);

        routes.get('/', new ListHolidaysController().list);
        return routes;
    }
}
