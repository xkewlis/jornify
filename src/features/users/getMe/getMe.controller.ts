import { Context } from "hono";
import { GetMeUseCase } from "./getMe.useCase";

export class GetMeController {
    private readonly getMeUseCase: GetMeUseCase = new GetMeUseCase();

    public get = async (c: Context) => {
        try {
            const user = await this.getMeUseCase.execute(c.get('userId'));
            if (!user) return c.json({ message: 'User not found.' }, 404);
            return c.json(user, 200);
        } catch (error) {
            console.error(error);
            return c.json({ error: 'Error getting the user' }, 500);
        }
    }
}
