import { Hono, MiddlewareHandler } from "hono";
import attendanceConstant from "./attendance.constant";
import { CreatePunchController } from "./createPunch/createPunch.controller";
import { DeletePunchController } from "./deletePunch/deletePunch.controller";
import { ListPunchesController } from "./listPunches/listPunches.controller";
import { UpdatePunchController } from "./updatePunch/updatePunch.controller";

const requireUserId: MiddlewareHandler = async (c, next) => {
    const header = c.req.header(attendanceConstant.USER_ID_HEADER);
    const userId = Number(header);
    if (!header || !Number.isInteger(userId) || userId < 1) {
        return c.json({ message: `Header ${attendanceConstant.USER_ID_HEADER} must be a positive integer` }, 401);
    }
    c.set('userId', userId);
    await next();
};

export class AttendanceRoutes {
    public get routes(): Hono {
        const routes = new Hono();
        routes.use('*', requireUserId);

        routes.get('/punches', new ListPunchesController().list);
        routes.post('/punches', new CreatePunchController().create);
        routes.patch('/punches/:uuid', new UpdatePunchController().update);
        routes.delete('/punches/:uuid', new DeletePunchController().delete);
        return routes;
    }
}
