import { Context } from "hono";
import { ContentfulStatusCode } from "hono/utils/http-status";
import { CreatePauseDto } from "./createPause.dto";
import { CreatePauseUseCase } from "./createPause.useCase";
import { CustomError } from "@/shared/errors/custom.error";

export class CreatePauseController {
    private readonly createPauseUseCase: CreatePauseUseCase = new CreatePauseUseCase();

    public create = async (c: Context) => {
        try {
            let requestBody: CreatePauseDto;
            try {
                requestBody = await c.req.json<CreatePauseDto>();
            } catch {
                return c.json({ message: 'Request body must be valid JSON' }, 400);
            }

            const [errors, createPauseDto] = CreatePauseDto.create(requestBody);
            if (!createPauseDto) return c.json({ message: errors }, 400);

            const punches = await this.createPauseUseCase.execute(c.get('userId'), createPauseDto, c.get('timezone'));
            return c.json({ punches }, 201);
        } catch (error) {
            console.error(error);
            if (error instanceof CustomError && error.statusCode < 500) {
                return c.json({ message: error.message }, error.statusCode as ContentfulStatusCode);
            }
            return c.json({ error: 'Error creating pause' }, 500);
        }
    }
}
