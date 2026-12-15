import { Context } from "hono";
import { ContentfulStatusCode } from "hono/utils/http-status";
import { DeleteDayPunchesDto } from "./deleteDayPunches.dto";
import { DeleteDayPunchesUseCase } from "./deleteDayPunches.useCase";
import { CustomError } from "@/shared/errors/custom.error";

export class DeleteDayPunchesController {
    private readonly deleteDayPunchesUseCase: DeleteDayPunchesUseCase = new DeleteDayPunchesUseCase();

    public delete = async (c: Context) => {
        try {
            const [errors, dto] = DeleteDayPunchesDto.create({ date: c.req.param('date') });
            if (errors || !dto) return c.json({ message: errors }, 400);

            const deleted = await this.deleteDayPunchesUseCase.execute(c.get('userId'), dto, c.get('timezone'));
            return c.json({ success: true, deleted }, 200);
        } catch (error) {
            console.error(error);
            if (error instanceof CustomError && error.statusCode < 500) {
                return c.json({ message: error.message }, error.statusCode as ContentfulStatusCode);
            }
            return c.json({ error: 'Error deleting the punches of the day' }, 500);
        }
    }
}
