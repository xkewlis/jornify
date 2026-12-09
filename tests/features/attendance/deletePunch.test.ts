import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { PunchType } from "@/features/attendance/attendance.enum";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { asUser, buildAttendanceApp, buildPunchRow } from "./attendance.helper";

const dayPunches = () => [
    buildPunchRow({ id: 1, uuid: 'in', type: PunchType.IN, punchedAt: new Date('2026-12-08T12:00:00Z') }),
    buildPunchRow({ id: 2, uuid: 'lunch-out', type: PunchType.LUNCH_OUT, punchedAt: new Date('2026-12-08T17:00:00Z') }),
    buildPunchRow({ id: 3, uuid: 'lunch-in', type: PunchType.LUNCH_IN, punchedAt: new Date('2026-12-08T17:25:00Z') }),
];

describe('DELETE /punches/:uuid (deletePunch)', () => {
    afterEach(() => mock.restore());

    it('deletes the last punch of the day', async () => {
        const punches = dayPunches();
        spyOn(PunchSequelize, 'findOne').mockResolvedValue(punches[2]);
        spyOn(PunchSequelize, 'findAll').mockResolvedValue(punches);

        const res = await buildAttendanceApp().request('/punches/lunch-in', asUser({ method: 'DELETE' }));

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ success: true });
        expect(punches[2].destroy).toHaveBeenCalledTimes(1);
    });

    it('returns 409 when deleting would break the sequence', async () => {
        spyOn(console, 'error').mockImplementation(() => {});
        const punches = dayPunches();
        spyOn(PunchSequelize, 'findOne').mockResolvedValue(punches[1]);
        spyOn(PunchSequelize, 'findAll').mockResolvedValue(punches);

        const res = await buildAttendanceApp().request('/punches/lunch-out', asUser({ method: 'DELETE' }));

        expect(res.status).toBe(409);
        expect(punches[1].destroy).not.toHaveBeenCalled();
    });

    it('returns 404 when the punch does not exist', async () => {
        spyOn(PunchSequelize, 'findOne').mockResolvedValue(null);

        const res = await buildAttendanceApp().request('/punches/abc', asUser({ method: 'DELETE' }));

        expect(res.status).toBe(404);
    });
});
