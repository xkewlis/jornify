import { Context } from "hono";
import { ContentfulStatusCode } from "hono/utils/http-status";
import { CreateManualEntryDto } from "./createManualEntry.dto";
import { CreateManualEntryUseCase } from "./createManualEntry.useCase";
import { CustomError } from "@/shared/errors/custom.error";

export class CreateManualEntryController {
    private readonly createManualEntryUseCase: CreateManualEntryUseCase = new CreateManualEntryUseCase();

    public create = async (c: Context) => {
        try {
            let requestBody: { [key: string]: any };
            try {
                requestBody = await c.req.json();
            } catch {
                return c.json({ message: 'Request body must be valid JSON' }, 400);
            }

            const [errors, createManualEntryDto] = CreateManualEntryDto.create(requestBody);
            if (!createManualEntryDto) return c.json({ message: errors }, 400);

            const result = await this.createManualEntryUseCase.execute(c.get('userId'), createManualEntryDto, c.get('timezone'));
            return c.json(result, 201);
        } catch (error) {
            console.error(error);
            if (error instanceof CustomError && error.statusCode < 500) {
                return c.json({ message: error.message }, error.statusCode as ContentfulStatusCode);
            }
            return c.json({ error: 'Error creating manual entry' }, 500);
        }
    }
}
