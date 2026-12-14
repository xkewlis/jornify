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
        if (pairOut) {
            const back = types.findIndex((other, i) => i > index && other === pairOut[1]);
            return back === -1 ? [index] : [index, back];
        }
        if (pairIn) {
            const out = types.findLastIndex((other, i) => i < index && other === pairIn[0]);
            return out === -1 ? [index] : [out, index];
        }
        return [index];
    }

    /** Botones que la app puede mostrar en un estado. */
    private allowedActions(status: DayStatus, hasLunched: boolean): PunchType[] {
        return (Object.keys(TRANSITIONS[status]) as PunchType[])
            .filter(type => !(type === PunchType.LUNCH_OUT && hasLunched));
    }
}
