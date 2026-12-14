import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { PunchType } from "@/features/attendance/attendance.enum";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { asUser, buildAttendanceApp, buildPunchRow, USER_ID } from "./attendance.helper";

const dayPunches = () => [
    buildPunchRow({ id: 1, uuid: 'in', type: PunchType.IN, punchedAt: new Date('2026-12-08T12:00:00Z') }),
    buildPunchRow({ id: 2, uuid: 'exit-out', type: PunchType.EXIT_OUT, punchedAt: new Date('2026-12-08T14:00:00Z') }),
    buildPunchRow({ id: 3, uuid: 'exit-in', type: PunchType.EXIT_IN, punchedAt: new Date('2026-12-08T14:30:00Z') }),
    buildPunchRow({ id: 4, uuid: 'lunch-out', type: PunchType.LUNCH_OUT, punchedAt: new Date('2026-12-08T17:00:00Z') }),
    buildPunchRow({ id: 5, uuid: 'lunch-in', type: PunchType.LUNCH_IN, punchedAt: new Date('2026-12-08T17:45:00Z') }),
    buildPunchRow({ id: 6, uuid: 'out', type: PunchType.OUT, punchedAt: new Date('2026-12-08T22:00:00Z') }),
];

const deletePunch = async (uuid: string) => {
    const punches = dayPunches();
    spyOn(PunchSequelize, 'findOne').mockResolvedValue(punches.find(punch => punch.uuid === uuid) ?? null);
    spyOn(PunchSequelize, 'findAll').mockResolvedValue(punches);
    const destroy = spyOn(PunchSequelize, 'destroy').mockResolvedValue(1);
    const res = await buildAttendanceApp().request(`/punches/${uuid}`, asUser({ method: 'DELETE' }));
    return { res, destroy };
};

describe('DELETE /punches/:uuid (deletePunch)', () => {
    afterEach(() => mock.restore());

    it('deletes a pause from the middle of the day together with its return', async () => {
        const { res, destroy } = await deletePunch('exit-out');

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ success: true, deleted: ['exit-out', 'exit-in'] });
        expect(destroy).toHaveBeenCalledWith({ where: { userId: USER_ID, id: [2, 3] } });
    });

    it('deletes the whole lunch when deleting its return', async () => {
        const { res } = await deletePunch('lunch-in');

        expect(((await res.json()) as { deleted: string[] }).deleted).toEqual(['lunch-out', 'lunch-in']);
    });

    it('deletes only the final punch, reopening the day', async () => {
        const { res } = await deletePunch('out');

        expect(((await res.json()) as { deleted: string[] }).deleted).toEqual(['out']);
    });

    it('deletes the whole day when deleting the entry', async () => {
        const { res } = await deletePunch('in');

        expect(((await res.json()) as { deleted: string[] }).deleted).toEqual(['in', 'exit-out', 'exit-in', 'lunch-out', 'lunch-in', 'out']);
    });

    it('returns 404 when the punch does not exist', async () => {
        spyOn(PunchSequelize, 'findOne').mockResolvedValue(null);

        const res = await buildAttendanceApp().request('/punches/abc', asUser({ method: 'DELETE' }));

        expect(res.status).toBe(404);
    });
});
