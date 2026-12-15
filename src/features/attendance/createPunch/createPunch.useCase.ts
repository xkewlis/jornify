import { randomUUID } from "node:crypto";
import { Op } from "sequelize";
import { PunchSequelize } from "../database/Punch";
import { PunchEntity, PunchRegisteredEntity } from "../entities";
import { DayStateService, LocalTimeService, UserLockService } from "../services";
import { PunchSource } from "../attendance.enum";
import { CreatePunchDto } from "./createPunch.dto";
import { CustomError } from "@/shared/errors/custom.error";

export class CreatePunchUseCase {
    private readonly dayState: DayStateService = new DayStateService();
    private readonly userLock: UserLockService = new UserLockService();

    async execute(userId: number, createPunchDto: CreatePunchDto, timezone: string): Promise<PunchRegisteredEntity> {
        const localTime = new LocalTimeService(timezone);
        try {
            return await this.userLock.run(userId, async (transaction) => {
                const punchedAt = new Date();
                punchedAt.setMilliseconds(0);

                const day = localTime.dayOf(punchedAt);
                const todayPunches = await PunchSequelize.findAll({
                    where: { userId, punchedAt: { [Op.gte]: day.start, [Op.lt]: day.end } },
                    order: [['punchedAt', 'ASC'], ['id', 'ASC']],
                    transaction,
                });

                const types = todayPunches.map(punch => punch.type);
                const reason = this.dayState.rejectReason(types, createPunchDto.type);
                if (reason) throw CustomError.conflict(reason);
                const state = this.dayState.replay([...types, createPunchDto.type]);

                const row = await PunchSequelize.create({
                    uuid: randomUUID(),
                    userId,
                    type: createPunchDto.type,
                    punchedAt,
                    source: PunchSource.APP,
                    originalPunchedAt: null,
                }, { transaction });

                return new PunchRegisteredEntity(
                    PunchEntity.fromRow(row, localTime.dateOf(row.punchedAt), localTime.timeOf(row.punchedAt)),
                    state.status,
                    state.allowedActions,
                );
            });
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error creating punch: ${error}`);
        }
    }
}
