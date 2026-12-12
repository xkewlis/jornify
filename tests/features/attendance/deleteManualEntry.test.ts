import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { ManualEntrySequelize } from "@/features/attendance/database/ManualEntry";
import { asUser, buildAttendanceApp, buildManualEntryRow, USER_ID } from "./attendance.helper";

const UUID = '22222222-2222-2222-2222-222222222222';

describe('DELETE /manual-entries/:uuid (deleteManualEntry)', () => {
    afterEach(() => {
        mock.restore();
    });

    it('deletes an entry of the user', async () => {
        const row = buildManualEntryRow();
        const findOne = spyOn(ManualEntrySequelize, 'findOne').mockResolvedValue(row);

        const res = await buildAttendanceApp().request(`/manual-entries/${UUID}`, asUser({ method: 'DELETE' }));

        expect(res.status).toBe(200);
        expect(row.destroy).toHaveBeenCalled();
        const [options] = findOne.mock.calls[0] as any[];
        expect(options.where).toEqual({ uuid: UUID, userId: USER_ID });
    });

    it('returns 404 when the entry does not exist', async () => {
        spyOn(ManualEntrySequelize, 'findOne').mockResolvedValue(null);

        const res = await buildAttendanceApp().request(`/manual-entries/${UUID}`, asUser({ method: 'DELETE' }));

        expect(res.status).toBe(404);
    });
});
