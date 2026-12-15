import envs from "@/shared/env";
import holidaysConstant from "../holidays.constant";
import { HolidayEntity } from "../entities";

interface FeriadosResponse {
    success: boolean;
    data?: { date?: unknown; name?: unknown }[];
    error?: { code?: string; message?: string };
}

/** Cliente de feriados.io. La clave va solo en el backend: el plan prohíbe compartirla. */
export class FeriadosApiService {
    get configured(): boolean {
        return !!envs.FERIADOS_API_KEY;
    }

    async holidays(country: string, year: number): Promise<HolidayEntity[]> {
        const response = await fetch(`${holidaysConstant.API_URL}/${country}/holidays/${year}`, {
            headers: { authorization: `Bearer ${envs.FERIADOS_API_KEY}`, accept: 'application/json' },
            signal: AbortSignal.timeout(holidaysConstant.REQUEST_TIMEOUT_MS),
        });
        const body = await response.json().catch(() => null) as FeriadosResponse | null;
        if (!response.ok || !body?.success || !Array.isArray(body.data)) {
            throw new Error(`feriados.io ${response.status}: ${body?.error?.code ?? 'unexpected response'}`);
        }
        return body.data
            .filter((item): item is { date: string; name: string } => typeof item.date === 'string' && typeof item.name === 'string')
            .map(item => new HolidayEntity(item.date, item.name));
    }
}
