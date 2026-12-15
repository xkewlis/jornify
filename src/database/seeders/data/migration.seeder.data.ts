import type { MigrationSeederData } from "@/shared";
import AddNameIndexToProducts from "@/features/products/database/migrations/addNameIndexToProducts.migration";
import ProductSeederExec from "@/features/products/database/seeders/exec/product.seeder.exec";
import AddAccentToUserSettings from "@/features/users/database/migrations/addAccentToUserSettings.migration";
import AddCountryToUserSettings from "@/features/users/database/migrations/addCountryToUserSettings.migration";

// Registro de migraciones y seeders de datos. Cada feature guarda sus clases en
// features/<feature>/database/migrations y features/<feature>/database/seeders/exec, y se registran aquí
// en el orden en que deben ejecutarse. Cada una corre una sola vez (tabla migrations).
const migrationSeederData = [
    {
        name: 'AddNameIndexToProducts',
        abbreviation: 'ANIP',
        migration: AddNameIndexToProducts,
    },
    {
        name: 'ProductSeeder',
        abbreviation: 'PRDS',
        migration: ProductSeederExec,
    },
    {
        name: 'AddAccentToUserSettings',
        abbreviation: 'AAUS',
        migration: AddAccentToUserSettings,
    },
    {
        name: 'AddCountryToUserSettings',
        abbreviation: 'ACUS',
        migration: AddCountryToUserSettings,
    },
] satisfies MigrationSeederData[];

export default migrationSeederData;
