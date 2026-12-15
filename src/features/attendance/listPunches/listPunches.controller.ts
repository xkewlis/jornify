import { Context } from "hono";
import { ListPunchesDto } from "./listPunches.dto";
import { ListPunchesUseCase } from "./listPunches.useCase";

export class ListPunchesController {
    private readonly listPunchesUseCase: ListPunchesUseCase = new ListPunchesUseCase();

    public list = async (c: Context) => {
        try {
            const [errors, listPunchesDto] = ListPunchesDto.create(c.req.query());
            if (!listPunchesDto) return c.json({ message: errors }, 400);

            const result = await this.listPunchesUseCase.execute(c.get('userId'), listPunchesDto, c.get('timezone'));
            return c.json(result, 200);
        } catch (error) {
            console.error(error);
            return c.json({ error: 'Error listing punches' }, 500);
        }
    }
}
