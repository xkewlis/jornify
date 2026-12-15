import { randomUUID } from "node:crypto";
import { UserSequelize, UserSettingsSequelize } from "@/database/models";
import usersConstant from "@/features/users/users.constant";
import { FirebaseTokenService } from "./firebaseToken.service";

/** Usuario autenticado de la petición: su id interno y la zona horaria con la que se calculan sus días. */
export class AuthUser {
    constructor(
        public id: number,
        public timezone: string,
    ){}
}

/** Convierte un ID token de Firebase en el usuario interno; lo crea la primera vez que entra. */
export class AuthService {
    private readonly firebaseToken: FirebaseTokenService = new FirebaseTokenService();

    async authenticate(token: string): Promise<AuthUser> {
        const identity = await this.firebaseToken.verify(token);

        const [user] = await UserSequelize.findOrCreate({
            where: { firebaseUid: identity.uid },
            defaults: {
                uuid: randomUUID(),
                firebaseUid: identity.uid,
                email: identity.email,
                name: identity.name,
                photoUrl: identity.picture,
            },
        });
        const settings = await UserSettingsSequelize.findOne({ where: { userId: user.id }, attributes: ['timezone'] });

        return new AuthUser(user.id, settings?.timezone ?? usersConstant.SETTINGS.DEFAULTS.TIMEZONE);
    }
}
