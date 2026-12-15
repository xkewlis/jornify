import type { Transaction } from "sequelize";
import sequelize from "@/database/sequelize";
import { UserSequelize } from "@/features/users/database/User";

/**
 * Serializa las escrituras de marcaciones de un usuario. Sin esto, dos toques seguidos leen el mismo
 * estado del día a la vez y los dos fichan (p. ej. dos "Volver del almuerzo").
 * Bloquea la fila del usuario hasta el fin de la transacción: el segundo pedido espera y ve el primero.
 */
export class UserLockService {
    run<T>(userId: number, work: (transaction: Transaction) => Promise<T>): Promise<T> {
        return sequelize.transaction(async (transaction) => {
            await UserSequelize.findByPk(userId, { attributes: ['id'], lock: transaction.LOCK.UPDATE, transaction });
            return work(transaction);
        });
    }
}
