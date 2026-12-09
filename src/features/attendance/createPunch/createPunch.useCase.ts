import { randomUUID } from "node:crypto";
import { Op } from "sequelize";
import { PunchSequelize } from "../database/Punch";
import { PunchEntity, PunchRegisteredEntity } from "../entities";
import { DayStateService, LocalTimeService } from "../services";
import { PunchSource } from "../attendance.enum";
import { CreatePunchDto } from "./createPunch.dto";
import { CustomError } from "@/shared/errors/custom.error";

export class CreatePunchUseCase {
    private readonly localTime: LocalTimeService = new LocalTimeService();
    private readonly dayState: DayStateService = new DayStateService();

    async execute(userId: number, createPunchDto: CreatePunchDto): Promise<PunchRegisteredEntity> {
        try {
            const punchedAt = new Date();
            punchedAt.setMilliseconds(0);

            const day = this.localTime.dayOf(punchedAt);
            const todayPunches = await PunchSequelize.findAll({
                where: { userId, punchedAt: { [Op.gte]: day.start, [Op.lt]: day.end } },
                order: [['punchedAt', 'ASC'], ['id', 'ASC']],
            });

            const state = this.dayState.replay([...todayPunches.map(punch => punch.type), createPunchDto.type]);
            if (state.error) throw CustomError.conflict(state.error);

            const row = await PunchSequelize.create({
                uuid: randomUUID(),
                userId,
                type: createPunchDto.type,
                punchedAt,
                source: PunchSource.APP,
                originalPunchedAt: null,
            });

            return new PunchRegisteredEntity(
                PunchEntity.fromRow(row, this.localTime.dateOf(row.punchedAt), this.localTime.timeOf(row.punchedAt)),
                state.status,
                state.allowedActions,
            );
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error creating punch: ${error}`);
        }
    }
}
