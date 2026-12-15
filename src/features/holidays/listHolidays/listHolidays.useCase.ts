import sequelize from "@/database/sequelize";
import { CustomError } from "@/shared/errors/custom.error";
import { HolidaySequelize } from "../database/Holiday";
import { HolidayEntity } from "../entities";
import { UserSettingsSequelize } from "@/features/users/database/UserSettings";
import usersConstant from "@/features/users/users.constant";
import holidaysConstant from "../holidays.constant";
import { FeriadosApiService } from "../services/feriadosApi.service";
import { ListHolidaysDto } from "./listHolidays.dto";

const DAY_MS = 86_400_000;

export class ListHolidaysUseCase {
    private readonly feriados: FeriadosApiService = new FeriadosApiService();

    /**
     * Feriados del año en el país que el usuario eligió en sus ajustes. Sale de la caché si es reciente; si no, se piden a feriados.io y se guardan.
     * Si feriados.io falla, se usa la caché aunque sea vieja; sin caché, el servicio no está disponible.
     */
    async execute(userId: number, dto: ListHolidaysDto): Promise<{ country: string; holidays: HolidayEntity[] }> {
        const settings = await UserSettingsSequelize.findOne({ where: { userId }, attributes: ['country'] });
        const country = settings?.country ?? usersConstant.SETTINGS.DEFAULTS.COUNTRY;
        return { country, holidays: await this.holidaysOf(country, dto.year) };
    }

    private async holidaysOf(country: string, year: number): Promise<HolidayEntity[]> {
        const cached = await HolidaySequelize.findAll({ where: { country, year }, order: [['date', 'ASC']] });
        const fresh = cached.length > 0 && Date.now() - cached[0].fetchedAt.getTime() < holidaysConstant.CACHE_DAYS * DAY_MS;
        if (fresh || (cached.length > 0 && !this.feriados.configured)) return this.toEntities(cached);
        if (!this.feriados.configured) throw CustomError.serviceUnavailable('Holidays are not configured');

        try {
            const holidays = await this.feriados.holidays(country, year);
            await this.replaceCache(country, year, holidays);
            return holidays.sort((a, b) => a.date.localeCompare(b.date));
        } catch (error) {
            console.error(`[holidays] ${error}`);
            if (cached.length > 0) return this.toEntities(cached);
            throw CustomError.serviceUnavailable('Holidays are not available right now');
        }
    }

    private async replaceCache(country: string, year: number, holidays: HolidayEntity[]): Promise<void> {
        const fetchedAt = new Date();
        await sequelize.transaction(async (transaction) => {
            await HolidaySequelize.destroy({ where: { country, year }, transaction });
            await HolidaySequelize.bulkCreate(holidays.map(holiday => ({ country, year, date: holiday.date, name: holiday.name, fetchedAt })), { transaction });
        });
    }

    private toEntities(rows: HolidaySequelize[]): HolidayEntity[] {
        return rows.map(row => new HolidayEntity(row.date, row.name));
    }
}
