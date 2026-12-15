import { Context } from "hono";
import { ContentfulStatusCode } from "hono/utils/http-status";
import { UpdatePunchDto } from "./updatePunch.dto";
import { UpdatePunchUseCase } from "./updatePunch.useCase";
import { CustomError } from "@/shared/errors/custom.error";

export class UpdatePunchController {
    private readonly updatePunchUseCase: UpdatePunchUseCase = new UpdatePunchUseCase();

    public update = async (c: Context) => {
        try {
            const uuid = c.req.param('uuid');
            if (!uuid) return c.json({ message: 'UUID is required' }, 400);

            let requestBody: UpdatePunchDto;
            try {
                requestBody = await c.req.json<UpdatePunchDto>();
            } catch {
                return c.json({ message: 'Request body must be valid JSON' }, 400);
            }

            const [errors, updatePunchDto] = UpdatePunchDto.create(requestBody);
            if (!updatePunchDto) return c.json({ message: errors }, 400);

            const punch = await this.updatePunchUseCase.execute(c.get('userId'), uuid, updatePunchDto, c.get('timezone'));
            if (!punch) return c.json({ message: 'Punch not found.' }, 404);
            return c.json(punch, 200);
        } catch (error) {
            console.error(error);
            if (error instanceof CustomError && error.statusCode < 500) {
                return c.json({ message: error.message }, error.statusCode as ContentfulStatusCode);
            }
            return c.json({ error: 'Error updating punch' }, 500);
        }
    }
}
