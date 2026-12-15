import { randomUUID } from "node:crypto";
import { Op } from "sequelize";
import { ManualEntrySequelize } from "../database/ManualEntry";
import { PunchSequelize } from "../database/Punch";
import { ManualEntryEntity } from "../entities";
import { LocalTimeService } from "../services";
import attendanceConstant from "../attendance.constant";
import { ManualEntryType } from "../attendance.enum";
import { CreateManualEntryDto } from "./createManualEntry.dto";
import { CustomError } from "@/shared/errors/custom.error";

const { FULL_DAY_TYPES } = attendanceConstant.MANUAL_ENTRY;

export class CreateManualEntryUseCase {

    async execute(userId: number, dto: CreateManualEntryDto, timezone: string): Promise<ManualEntryEntity> {
        const localTime = new LocalTimeService(timezone);
        try {
            if (localTime.daysBetween(localTime.today(), dto.date) > 0) {
                throw CustomError.badRequest("A manual entry cannot be registered for a future date");
            }

            const sameDay = await ManualEntrySequelize.findAll({ where: { userId, date: dto.date } });
            if (sameDay.some(entry => FULL_DAY_TYPES.includes(entry.type))) {
                throw CustomError.conflict("The day is already registered as remote work or holiday");
            }

            if (FULL_DAY_TYPES.includes(dto.type)) {
                await this.assertDayWithoutPunches(userId, dto.date, localTime);
                if (sameDay.length > 0) throw CustomError.conflict("The day already has manual entries");
            } else if (dto.type === ManualEntryType.MEDICAL && dto.from && dto.to) {
                const { from, to } = dto;
                const overlaps = sameDay.some(entry =>
                    entry.type === ManualEntryType.MEDICAL && entry.startTime && entry.endTime
                    && from < entry.endTime && entry.startTime < to);
                if (overlaps) throw CustomError.conflict("The appointment overlaps another medical appointment of the day");
            }

            const row = await ManualEntrySequelize.create({
                uuid: randomUUID(),
                userId,
                date: dto.date,
                type: dto.type,
                minutes: dto.minutes,
                startTime: dto.from,
                endTime: dto.to,
                note: dto.note,
            });
            return ManualEntryEntity.fromRow(row);
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error creating manual entry: ${error}`);
        }
    }

    private async assertDayWithoutPunches(userId: number, date: string, localTime: LocalTimeService): Promise<void> {
        const day = localTime.day(date);
        const punches = await PunchSequelize.count({
            where: { userId, punchedAt: { [Op.gte]: day.start, [Op.lt]: day.end } },
        });
        if (punches > 0) throw CustomError.conflict("The day already has punches");
    }
}
