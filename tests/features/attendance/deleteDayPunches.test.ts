import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { Op } from "sequelize";
import { PunchType } from "@/features/attendance/attendance.enum";
import { PunchSequelize } from "@/features/attendance/database/Punch";
import { asUser, buildAttendanceApp, buildPunchRow, USER_ID } from "./attendance.helper";

describe('DELETE /days/:date/punches (deleteDayPunches)', () => {
    afterEach(() => mock.restore());

    it('deletes every punch of the local day and returns their uuids', async () => {
        const findAll = spyOn(PunchSequelize, 'findAll').mockResolvedValue([
            buildPunchRow({ id: 1, uuid: 'in', type: PunchType.IN }),
            buildPunchRow({ id: 2, uuid: 'out', type: PunchType.OUT }),
        ]);
        const destroy = spyOn(PunchSequelize, 'destroy').mockResolvedValue(2);

        const res = await buildAttendanceApp().request('/days/2026-12-08/punches', asUser({ method: 'DELETE' }));

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ success: true, deleted: ['in', 'out'] });
        // Día local de Lima: 2026-12-08 00:00 (-05:00) = 05:00Z.
        const options = findAll.mock.calls[0]?.[0] as { where: { punchedAt: { [Op.gte]: Date; [Op.lt]: Date } } };
        expect(options.where.punchedAt[Op.gte].toISOString()).toBe('2026-12-08T05:00:00.000Z');
        expect(options.where.punchedAt[Op.lt].toISOString()).toBe('2026-12-09T05:00:00.000Z');
        expect(destroy).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: USER_ID, id: [1, 2] } }));
    });

    it('does nothing on a day without punches', async () => {
        spyOn(PunchSequelize, 'findAll').mockResolvedValue([]);
        const destroy = spyOn(PunchSequelize, 'destroy');

        const res = await buildAttendanceApp().request('/days/2026-12-08/punches', asUser({ method: 'DELETE' }));

        expect(await res.json()).toEqual({ success: true, deleted: [] });
        expect(destroy).not.toHaveBeenCalled();
    });

    it('returns 400 for an invalid date', async () => {
        const res = await buildAttendanceApp().request('/days/2026-02-30/punches', asUser({ method: 'DELETE' }));

        expect(res.status).toBe(400);
    });
});
