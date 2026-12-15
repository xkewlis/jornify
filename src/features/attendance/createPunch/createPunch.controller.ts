import { Context } from "hono";
import { ContentfulStatusCode } from "hono/utils/http-status";
import { CreatePunchDto } from "./createPunch.dto";
import { CreatePunchUseCase } from "./createPunch.useCase";
import { CustomError } from "@/shared/errors/custom.error";

export class CreatePunchController {
    private readonly createPunchUseCase: CreatePunchUseCase = new CreatePunchUseCase();

    public create = async (c: Context) => {
        try {
            let requestBody: CreatePunchDto;
            try {
                requestBody = await c.req.json<CreatePunchDto>();
            } catch {
                return c.json({ message: 'Request body must be valid JSON' }, 400);
            }

            const [errors, createPunchDto] = CreatePunchDto.create(requestBody);
            if (!createPunchDto) return c.json({ message: errors }, 400);

            const result = await this.createPunchUseCase.execute(c.get('userId'), createPunchDto, c.get('timezone'));
            return c.json(result, 201);
        } catch (error) {
            console.error(error);
            if (error instanceof CustomError && error.statusCode < 500) {
                return c.json({ message: error.message }, error.statusCode as ContentfulStatusCode);
            }
            return c.json({ error: 'Error creating punch' }, 500);
        }
    }
}
