import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { PunchType } from "@/features/attendance/attendance.enum";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { asUser, buildAttendanceApp, buildPunchRow, USER_ID } from "./attendance.helper";

const dayPunches = () => [
    buildPunchRow({ id: 1, uuid: 'in', type: PunchType.IN, punchedAt: new Date('2026-12-08T12:00:00Z') }),
    buildPunchRow({ id: 2, uuid: 'exit-out', type: PunchType.EXIT_OUT, punchedAt: new Date('2026-12-08T14:00:00Z') }),
    buildPunchRow({ id: 4, uuid: 'lunch-out', type: PunchType.LUNCH_OUT, punchedAt: new Date('2026-12-08T17:00:00Z') }),
];

const deletePunch = async (uuid: string) => {
    spyOn(PunchSequelize, 'findOne').mockResolvedValue(dayPunches().find(punch => punch.uuid === uuid) ?? null);
    const destroy = spyOn(PunchSequelize, 'destroy').mockResolvedValue(1);
    const res = await buildAttendanceApp().request(`/punches/${uuid}`, asUser({ method: 'DELETE' }));
    return { res, destroy };
};

describe('DELETE /punches/:uuid (deletePunch)', () => {
    afterEach(() => mock.restore());

    it.each(['in', 'exit-out', 'lunch-out'])('deletes only %s, without touching the other punches', async (uuid) => {
        const { res, destroy } = await deletePunch(uuid);
        const id = dayPunches().find(punch => punch.uuid === uuid)?.id;

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ success: true, deleted: [uuid] });
        expect(destroy).toHaveBeenCalledWith({ where: { userId: USER_ID, id: [id] } });
    });

    it('returns 404 when the punch does not exist', async () => {
        const { res, destroy } = await deletePunch('missing');

        expect(res.status).toBe(404);
        expect(destroy).not.toHaveBeenCalled();
    });
});
