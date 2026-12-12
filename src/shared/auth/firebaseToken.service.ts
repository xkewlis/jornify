import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from "jose";
import env from "@/shared/env";
import { CustomError } from "@/shared/errors/custom.error";

// Claves públicas con las que Firebase Authentication firma los ID tokens (jose las cachea y las rota solo).
const FIREBASE_JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const firebaseJwks = createRemoteJWKSet(new URL(FIREBASE_JWKS_URL));

const optionalString = (value: unknown): string | null => typeof value === 'string' && value.length > 0 ? value : null;

/** Usuario de Firebase que viene dentro de un ID token ya verificado. */
export class FirebaseIdentity {
    constructor(
        public uid: string,
        public email: string | null,
        public name: string | null,
        public picture: string | null,
    ){}
}

/**
 * Verifica ID tokens de Firebase Authentication sin firebase-admin:
 * firma RS256, emisor, audiencia (el proyecto), expiración y sujeto.
 */
export class FirebaseTokenService {
    constructor(
        private readonly projectId: string | undefined = env.FIREBASE_PROJECT_ID,
        private readonly keys: JWTVerifyGetKey = firebaseJwks,
    ){}

    async verify(token: string): Promise<FirebaseIdentity> {
        if (!this.projectId) throw CustomError.internalServer('FIREBASE_PROJECT_ID is not configured');

        try {
            const { payload } = await jwtVerify(token, this.keys, {
                issuer: `https://securetoken.google.com/${this.projectId}`,
                audience: this.projectId,
                algorithms: ['RS256'],
            });
            if (!payload.sub) throw new Error('Token without subject');
            if (typeof payload.auth_time === 'number' && payload.auth_time * 1000 > Date.now()) throw new Error('auth_time is in the future');

            return new FirebaseIdentity(payload.sub, optionalString(payload.email), optionalString(payload.name), optionalString(payload.picture));
        } catch {
            throw CustomError.unauthorized('Invalid or expired token');
        }
    }
}
