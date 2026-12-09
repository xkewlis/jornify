import attendanceConstant from "../attendance.constant";

const pad = (value: number): string => String(value).padStart(2, '0');

const toUtcMidnight = (date: string): number => {
    const [year, month, day] = date.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
};

/** Día calendario local con sus límites en UTC: [start, end). */
export class LocalDay {
    constructor(
        public date: string,
        public start: Date,
        public end: Date,
    ){}
}

/**
 * Conversión entre UTC (como se guardan las marcaciones) y la hora local del trabajador.
 */
export class LocalTimeService {
    private readonly formatter: Intl.DateTimeFormat;

    constructor(timezone: string = attendanceConstant.WORKDAY.TIMEZONE) {
        this.formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            hourCycle: 'h23',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    }

    /** "YYYY-MM-DD" local de un instante. */
    dateOf(instant: Date): string {
        const p = this.parts(instant);
        return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
    }

    /** "HH:mm:ss" local de un instante. */
    timeOf(instant: Date): string {
        const p = this.parts(instant);
        return `${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`;
    }

    today(): string {
        return this.dateOf(new Date());
    }

    /** Día local con sus límites en UTC: [start, end). */
    day(date: string): LocalDay {
        return new LocalDay(date, this.at(date, '00:00'), this.at(this.nextDate(date), '00:00'));
    }

    /** Día local al que pertenece un instante. */
    dayOf(instant: Date): LocalDay {
        return this.day(this.dateOf(instant));
    }

    /** Instante UTC de una fecha y hora locales ("HH:mm" o "HH:mm:ss"). */
    at(date: string, time: string): Date {
        const [year, month, day] = date.split('-').map(Number);
        const [hour, minute, second = 0] = time.split(':').map(Number);
        const guess = Date.UTC(year, month - 1, day, hour, minute, second);
        // Dos pasadas para cubrir los días con cambio de horario.
        let result = guess - this.offsetMs(new Date(guess));
        const correctedOffset = this.offsetMs(new Date(result));
        if (guess - correctedOffset !== result) result = guess - correctedOffset;
        return new Date(result);
    }

    isValidDate(value: unknown): value is string {
        if (typeof value !== 'string' || !attendanceConstant.RANGE.DATE_REGEX.test(value)) return false;
        const [year, month, day] = value.split('-').map(Number);
        const date = new Date(Date.UTC(year, month - 1, day));
        return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
    }

    /** Días entre dos fechas "YYYY-MM-DD" (to - from). */
    daysBetween(from: string, to: string): number {
        return Math.round((toUtcMidnight(to) - toUtcMidnight(from)) / 86_400_000);
    }

    private nextDate(date: string): string {
        const next = new Date(toUtcMidnight(date) + 86_400_000);
        return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
    }

    private parts(instant: Date) {
        const parts = Object.fromEntries(this.formatter.formatToParts(instant).map(part => [part.type, part.value]));
        return {
            year: Number(parts.year),
            month: Number(parts.month),
            day: Number(parts.day),
            hour: Number(parts.hour),
            minute: Number(parts.minute),
            second: Number(parts.second),
        };
    }

    // Diferencia (ms) entre la hora local y UTC en ese instante.
    private offsetMs(instant: Date): number {
        const p = this.parts(instant);
        const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
        return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
    }
}
