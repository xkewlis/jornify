import { Context } from "hono";
import { GetSettingsUseCase } from "./getSettings.useCase";

export class GetSettingsController {
    private readonly getSettingsUseCase: GetSettingsUseCase = new GetSettingsUseCase();

    public get = async (c: Context) => {
        try {
            return c.json(await this.getSettingsUseCase.execute(c.get('userId')), 200);
        } catch (error) {
            console.error(error);
            return c.json({ error: 'Error getting the settings' }, 500);
        }
    }
}
