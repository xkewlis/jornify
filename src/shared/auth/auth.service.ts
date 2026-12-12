import { randomUUID } from "node:crypto";
import { UserSequelize } from "@/database/models";
import { FirebaseTokenService } from "./firebaseToken.service";

/** Convierte un ID token de Firebase en el id interno del usuario; lo crea la primera vez que entra. */
export class AuthService {
    private readonly firebaseToken: FirebaseTokenService = new FirebaseTokenService();

    async authenticate(token: string): Promise<number> {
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

        return user.id;
    }
}
