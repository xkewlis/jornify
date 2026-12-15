import { Op } from "sequelize";
import { PunchSequelize } from "../database/Punch";
import { PunchEntity } from "../entities";
import { DayStateService, LocalDay, LocalTimeService } from "../services";
import { PunchSource } from "../attendance.enum";
import { UpdatePunchDto } from "./updatePunch.dto";
import { CustomError } from "@/shared/errors/custom.error";

export class UpdatePunchUseCase {
    private readonly dayState: DayStateService = new DayStateService();

    async execute(userId: number, uuid: string, updatePunchDto: UpdatePunchDto, timezone: string): Promise<PunchEntity | null> {
        const localTime = new LocalTimeService(timezone);
        try {
            const row = await PunchSequelize.findOne({ where: { uuid, userId } });
            if (!row) return null;

            const day = localTime.dayOf(row.punchedAt);
            const punchedAt = localTime.at(day.date, updatePunchDto.time);

            if (punchedAt.getTime() > Date.now()) throw CustomError.badRequest("A punch cannot be moved to the future");
            if (punchedAt.getTime() === row.punchedAt.getTime()) return this.toEntity(row, localTime);

            await this.assertValidDay(userId, row, punchedAt, day);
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

    private async assertValidDay(userId: number, row: PunchSequelize, punchedAt: Date, day: LocalDay): Promise<void> {
        const dayPunches = await PunchSequelize.findAll({
            where: { userId, punchedAt: { [Op.gte]: day.start, [Op.lt]: day.end } },
            order: [['punchedAt', 'ASC'], ['id', 'ASC']],
        });

        const types = dayPunches
            .map(punch => ({
                id: punch.id,
                type: punch.type,
                time: punch.id === row.id ? punchedAt.getTime() : punch.punchedAt.getTime(),
            }))
            .sort((a, b) => a.time - b.time || a.id - b.id)
            .map(punch => punch.type);

        const state = this.dayState.replay(types);
        if (state.error) throw CustomError.conflict(`The new time breaks the day sequence: ${state.error}`);
    }

    private toEntity(row: PunchSequelize, localTime: LocalTimeService): PunchEntity {
        return PunchEntity.fromRow(row, localTime.dateOf(row.punchedAt), localTime.timeOf(row.punchedAt));
    }
}
