import { associations } from "@/database/associations";
import MigrationSeederExec from "@/database/seeders/exec/migration.seeder.exec";
import { HolidaySequelize, ManualEntrySequelize, MigrationSequelize, ProductSequelize, PunchSequelize, UserSequelize, UserSettingsSequelize } from "./models";

export const DbService = async (): Promise<void> => {
    associations();

    // sync() solo crea las tablas que no existen: nunca altera una existente.
    await ProductSequelize.sync();
    await UserSequelize.sync();
    await UserSettingsSequelize.sync();
    await PunchSequelize.sync();
    await ManualEntrySequelize.sync();
    await HolidaySequelize.sync();
    await MigrationSequelize.sync();

    // El servidor solo se levanta cuando todas las migraciones terminan correctamente.
    const migrationSeederExec = new MigrationSeederExec();
    await migrationSeederExec.up();
    await migrationSeederExec.execute();
};
