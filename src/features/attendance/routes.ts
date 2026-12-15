import { Hono } from "hono";
import { requireAuth } from "@/shared/auth/auth.middleware";
import { CreateManualEntryController } from "./createManualEntry/createManualEntry.controller";
import { CreatePauseController } from "./createPause/createPause.controller";
import { CreatePunchController } from "./createPunch/createPunch.controller";
import { DeleteDayPunchesController } from "./deleteDayPunches/deleteDayPunches.controller";
import { DeleteManualEntryController } from "./deleteManualEntry/deleteManualEntry.controller";
import { DeletePunchController } from "./deletePunch/deletePunch.controller";
import { ListPunchesController } from "./listPunches/listPunches.controller";
import { UpdatePunchController } from "./updatePunch/updatePunch.controller";

export class AttendanceRoutes {
    public get routes(): Hono {
        const routes = new Hono();
        routes.use('*', requireAuth);

        routes.get('/punches', new ListPunchesController().list);
        routes.post('/punches', new CreatePunchController().create);
        routes.patch('/punches/:uuid', new UpdatePunchController().update);
        routes.delete('/punches/:uuid', new DeletePunchController().delete);
        routes.delete('/days/:date/punches', new DeleteDayPunchesController().delete);

        routes.post('/pauses', new CreatePauseController().create);

        routes.post('/manual-entries', new CreateManualEntryController().create);
        routes.delete('/manual-entries/:uuid', new DeleteManualEntryController().delete);
        return routes;
    }
}
