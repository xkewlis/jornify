import { Context } from "hono";
import { ContentfulStatusCode } from "hono/utils/http-status";
import { DeletePunchUseCase } from "./deletePunch.useCase";
import { CustomError } from "@/shared/errors/custom.error";

export class DeletePunchController {
    private readonly deletePunchUseCase: DeletePunchUseCase = new DeletePunchUseCase();

    public delete = async (c: Context) => {
        try {
            const uuid = c.req.param('uuid');
            if (!uuid) return c.json({ message: 'UUID is required' }, 400);

            const deleted = await this.deletePunchUseCase.execute(c.get('userId'), uuid, c.get('timezone'));
            if (!deleted) return c.json({ message: 'Punch not found.' }, 404);
            return c.json({ success: true, deleted }, 200);
        } catch (error) {
            console.error(error);
            if (error instanceof CustomError && error.statusCode < 500) {
                return c.json({ message: error.message }, error.statusCode as ContentfulStatusCode);
            }
            return c.json({ error: 'Error deleting punch' }, 500);
        }
    }
}
