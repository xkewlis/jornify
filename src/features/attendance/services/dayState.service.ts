import { DayStatus, PunchType } from "../attendance.enum";

// Qué marcación nueva se puede registrar en cada estado. LUNCH_OUT solo se permite una vez al día.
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

// En qué estado deja cada marcación, sin importar las anteriores.
const STATUS_AFTER: Record<PunchType, DayStatus> = {
    [PunchType.IN]: DayStatus.WORKING,
    [PunchType.LUNCH_OUT]: DayStatus.ON_LUNCH,
    [PunchType.LUNCH_IN]: DayStatus.WORKING,
    [PunchType.EXIT_OUT]: DayStatus.OUT_OF_OFFICE,
    [PunchType.EXIT_IN]: DayStatus.WORKING,
    [PunchType.OUT]: DayStatus.FINISHED,
};

/** Estado de un día a partir de sus marcaciones. */
export class DayState {
    constructor(
        public status: DayStatus,
        public hasLunched: boolean,
        public allowedActions: PunchType[],
    ){}
}

/**
 * Estado del día a partir de sus marcaciones.
 *
 * Es tolerante: cada marcación vale por sí sola (una entrada abre trabajo, una salida a almorzar abre almuerzo…),
 * así que borrar o mover una no invalida ni arrastra a las demás. Solo las marcaciones nuevas siguen el orden.
 */
export class DayStateService {
    /** Estado final de las marcaciones en orden cronológico: lo marca la última. */
    replay(types: PunchType[]): DayState {
        const last = types.at(-1);
        const status = last ? STATUS_AFTER[last] : DayStatus.NOT_STARTED;
        const hasLunched = types.includes(PunchType.LUNCH_OUT);
        return new DayState(status, hasLunched, this.allowedActions(status, hasLunched));
    }

    /** Por qué no se puede registrar `type` después de `types`, o null si se puede. */
    rejectReason(types: PunchType[], type: PunchType): string | null {
        const { status, hasLunched } = this.replay(types);
        if (type === PunchType.LUNCH_OUT && hasLunched) return 'Lunch was already registered today';
        if (!TRANSITIONS[status][type]) return `Cannot register ${type} while status is ${status}`;
        return null;
    }

    /** Botones que la app puede mostrar en un estado. */
    private allowedActions(status: DayStatus, hasLunched: boolean): PunchType[] {
        return (Object.keys(TRANSITIONS[status]) as PunchType[])
            .filter(type => !(type === PunchType.LUNCH_OUT && hasLunched));
    }
}
