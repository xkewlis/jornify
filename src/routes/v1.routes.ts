import { Hono } from "hono";
import { AttendanceRoutes } from "@/features/attendance/routes";
import { HolidayRoutes } from "@/features/holidays/routes";
import { ProductRoutes } from "@/features/products/routes";
import { UserRoutes } from "@/features/users/routes";

export class V1Routes {
    public get routes(): Hono {
        const routes = new Hono();
        routes.route("/products", new ProductRoutes().routes);
        routes.route("/attendance", new AttendanceRoutes().routes);
        routes.route("/users", new UserRoutes().routes);
        routes.route("/holidays", new HolidayRoutes().routes);
        return routes;
    }
}
