import { Hono } from "hono";
import { AttendanceRoutes } from "@/features/attendance/routes";
import { ProductRoutes } from "@/features/products/routes";
import { UserRoutes } from "@/features/users/routes";

export class V1Routes {
    public get routes(): Hono {
        const routes = new Hono();
        routes.route("/products", new ProductRoutes().routes);
        routes.route("/attendance", new AttendanceRoutes().routes);
        routes.route("/users", new UserRoutes().routes);
        return routes;
    }
}
