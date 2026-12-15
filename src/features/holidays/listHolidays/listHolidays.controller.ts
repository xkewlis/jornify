import { Context } from "hono";
import { ContentfulStatusCode } from "hono/utils/http-status";
import { CustomError } from "@/shared/errors/custom.error";
import { ListHolidaysDto } from "./listHolidays.dto";
import { ListHolidaysUseCase } from "./listHolidays.useCase";

export class ListHolidaysController {
    private readonly listHolidaysUseCase: ListHolidaysUseCase = new ListHolidaysUseCase();

    public list = async (c: Context) => {
        try {
            const [errors, dto] = ListHolidaysDto.create({ year: c.req.query('year') });
            if (errors || !dto) return c.json({ message: errors }, 400);

            const { country, holidays } = await this.listHolidaysUseCase.execute(c.get('userId'), dto);
            return c.json({ year: dto.year, country, holidays }, 200);
        } catch (error) {
            // 503 se informa tal cual: la app lo trata como "sin feriados".
            if (error instanceof CustomError && (error.statusCode < 500 || error.statusCode === 503)) {
                return c.json({ message: error.message }, error.statusCode as ContentfulStatusCode);
            }
            console.error(error);
            return c.json({ error: 'Error listing holidays' }, 500);
        }
    }
}
