import { DataTypes } from "sequelize";
import sequelize from "@/database/sequelize";
import type { Migration } from "@/shared";
import { CustomError } from "@/shared/errors/custom.error";
import usersConstant from "../../users.constant";

const TABLE_NAME = 'user_settings';
const COLUMN_NAME = 'country';

// user_settings ya existe en producción y sync() no la altera: la columna nueva se agrega aquí.
// Idempotente: en una base nueva sync() ya crea la columna y esto no hace nada.
export default class AddCountryToUserSettings implements Migration {
    public async up(): Promise<void> {
        try {
            if (await this.columnExists()) {
                console.log(`[migration] ${TABLE_NAME}.${COLUMN_NAME} already exists, nothing to do`);
                return;
            }

            await sequelize.getQueryInterface().addColumn(TABLE_NAME, COLUMN_NAME, {
                type: DataTypes.STRING(2),
                allowNull: false,
                defaultValue: usersConstant.SETTINGS.DEFAULTS.COUNTRY,
            });
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error adding ${TABLE_NAME}.${COLUMN_NAME}: ${error}`);
        }
    }

    public async down(): Promise<void> {
        try {
            if (!(await this.columnExists())) {
                console.log(`[migration] ${TABLE_NAME}.${COLUMN_NAME} does not exist, nothing to do`);
                return;
            }

            await sequelize.getQueryInterface().removeColumn(TABLE_NAME, COLUMN_NAME);
        } catch (error) {
            if (error instanceof CustomError) throw error;
            throw CustomError.internalServer(`Error removing ${TABLE_NAME}.${COLUMN_NAME}: ${error}`);
        }
    }

    private async columnExists(): Promise<boolean> {
        const columns = await sequelize.getQueryInterface().describeTable(TABLE_NAME);
        return COLUMN_NAME in columns;
    }
}
