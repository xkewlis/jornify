import { DayStatus, PunchType } from "../attendance.enum";

// Qué marcación lleva de un estado al siguiente. LUNCH_OUT solo se permite una vez al día.
const TRANSITIONS: Record<DayStatus, Partial<Record<PunchType, DayStatus>>> = {
    [DayStatus.NOT_STARTED]: { [PunchType.IN]: DayStatus.WORKING },
    [DayStatus.WORKING]: {
        [PunchType.LUNCH_OUT]: DayStatus.ON_LUNCH,
        [PunchType.EXIT_OUT]: DayStatus.OUT_OF_OFFICE,
        [PunchType.OUT]: DayStatus.FINISHED,
    },
    [DayStatus.ON_LUNCH]: { [PunchType.LUNCH_IN]: DayStatus.WORKING },
    [DayStatus.OUT_OF_OFFICE]: { [PunchType.EXIT_IN]: DayStatus.WORKING },
    [DayStatus.FINISHED]: {},
};

const PAUSE_PAIRS: [PunchType, PunchType][] = [
    [PunchType.LUNCH_OUT, PunchType.LUNCH_IN],
    [PunchType.EXIT_OUT, PunchType.EXIT_IN],
];

/** Resultado de recorrer las marcaciones de un día. */
export class DayState {
    constructor(
        public status: DayStatus,
        public hasLunched: boolean,
        public allowedActions: PunchType[],
        public error: string | null,
        public errorIndex: number | null,
    ){}
}

/**
 * Máquina de estados de las marcaciones de un día.
 */
export class DayStateService {
    /** Recorre los tipos de marcación en orden cronológico y devuelve el estado final o el error. */
    replay(types: PunchType[]): DayState {
        let status = DayStatus.NOT_STARTED;
        let hasLunched = false;

        for (const [index, type] of types.entries()) {
            if (type === PunchType.LUNCH_OUT && hasLunched) {
                return new DayState(status, hasLunched, [], 'Lunch was already registered today', index);
            }

            const next: DayStatus | undefined = TRANSITIONS[status][type];
            if (!next) {
                return new DayState(status, hasLunched, [], `Cannot register ${type} while status is ${status}`, index);
            }

            if (type === PunchType.LUNCH_IN) hasLunched = true;
            status = next;
        }

        return new DayState(status, hasLunched, this.allowedActions(status, hasLunched), null, null);
    }

    removalSet(types: PunchType[], index: number): number[] {
        const type = types[index];
        const pairOut = PAUSE_PAIRS.find(([out]) => out === type);
        const pairIn = PAUSE_PAIRS.find(([, back]) => back === type);

        if (type === PunchType.IN) return types.map((_, i) => i);
        if (pairOut || pairIn) {
            const partner = this.pausePartner(types, index);
            return partner === null ? [index] : [index, partner].sort((a, b) => a - b);
        }
        return [index];
    }

    /**
     * Índice de la otra mitad de una pausa: la salida abierta que cierra un regreso, o el regreso que cierra
     * una salida. Un regreso sin salida abierta (p. ej. uno duplicado) no tiene pareja.
     */
    private pausePartner(types: PunchType[], index: number): number | null {
        const open = new Map<PunchType, number>();
        const partners = new Map<number, number>();
        for (const [i, type] of types.entries()) {
            const out = PAUSE_PAIRS.find(([pauseOut]) => pauseOut === type);
            const back = PAUSE_PAIRS.find(([, pauseIn]) => pauseIn === type);
            if (out) open.set(out[0], i);
            if (back && open.has(back[0])) {
                const start = open.get(back[0]) as number;
                partners.set(start, i).set(i, start);
                open.delete(back[0]);
            }
        }
        return partners.get(index) ?? null;
    }

    /** Botones que la app puede mostrar en un estado. */
    private allowedActions(status: DayStatus, hasLunched: boolean): PunchType[] {
        return (Object.keys(TRANSITIONS[status]) as PunchType[])
            .filter(type => !(type === PunchType.LUNCH_OUT && hasLunched));
    }
}
