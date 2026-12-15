import { PunchSequelize } from "../database/Punch";
import { PunchEntity } from "../entities";
import { LocalTimeService } from "../services";
import { PunchSource } from "../attendance.enum";
import { UpdatePunchDto } from "./updatePunch.dto";
import { CustomError } from "@/shared/errors/custom.error";

export class UpdatePunchUseCase {
    async execute(userId: number, uuid: string, updatePunchDto: UpdatePunchDto, timezone: string): Promise<PunchEntity | null> {
        const localTime = new LocalTimeService(timezone);
        try {
            const row = await PunchSequelize.findOne({ where: { uuid, userId } });
            if (!row) return null;

            const day = localTime.dayOf(row.punchedAt);
            const punchedAt = localTime.at(day.date, updatePunchDto.time);

            if (punchedAt.getTime() > Date.now()) throw CustomError.badRequest("A punch cannot be moved to the future");
            if (punchedAt.getTime() === row.punchedAt.getTime()) return this.toEntity(row, localTime);

            const updated = await row.update({
                punchedAt,
                source: PunchSource.EDITED,
                originalPunchedAt: row.originalPunchedAt ?? row.punchedAt,
            });
            return this.toEntity(updated, localTime);
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error updating punch: ${error}`);
        }
    }

    private toEntity(row: PunchSequelize, localTime: LocalTimeService): PunchEntity {
        return PunchEntity.fromRow(row, localTime.dateOf(row.punchedAt), localTime.timeOf(row.punchedAt));
    }
}
