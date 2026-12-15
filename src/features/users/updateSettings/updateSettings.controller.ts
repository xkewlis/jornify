import { Context } from "hono";
import { UpdateSettingsDto } from "./updateSettings.dto";
import { UpdateSettingsUseCase } from "./updateSettings.useCase";

export class UpdateSettingsController {
    private readonly updateSettingsUseCase: UpdateSettingsUseCase = new UpdateSettingsUseCase();

    public update = async (c: Context) => {
        try {
            let requestBody: UpdateSettingsDto;
            try {
                requestBody = await c.req.json<UpdateSettingsDto>();
            } catch {
                return c.json({ message: 'Request body must be valid JSON' }, 400);
            }

            const [errors, updateSettingsDto] = UpdateSettingsDto.create(requestBody);
            if (!updateSettingsDto) return c.json({ message: errors }, 400);

            return c.json(await this.updateSettingsUseCase.execute(c.get('userId'), updateSettingsDto), 200);
        } catch (error) {
            console.error(error);
            return c.json({ error: 'Error updating the settings' }, 500);
        }
    }
}
