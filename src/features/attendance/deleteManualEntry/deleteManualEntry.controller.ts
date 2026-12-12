import { Context } from "hono";
import { DeleteManualEntryUseCase } from "./deleteManualEntry.useCase";

export class DeleteManualEntryController {
    private readonly deleteManualEntryUseCase: DeleteManualEntryUseCase = new DeleteManualEntryUseCase();

    public delete = async (c: Context) => {
        try {
            const uuid = c.req.param('uuid');
            if (!uuid) return c.json({ message: 'UUID is required' }, 400);

            const deleted = await this.deleteManualEntryUseCase.execute(c.get('userId'), uuid);
            if (!deleted) return c.json({ message: 'Manual entry not found.' }, 404);
            return c.json({ success: true }, 200);
        } catch (error) {
            console.error(error);
            return c.json({ error: 'Error deleting manual entry' }, 500);
        }
    }
}
