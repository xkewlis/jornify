import { beforeAll, describe, expect, it } from "bun:test";
import { createLocalJWKSet, exportJWK, generateKeyPair, type JWTVerifyGetKey, SignJWT } from "jose";
import { FirebaseTokenService } from "@/shared/auth/firebaseToken.service";

const PROJECT_ID = 'jornify-test';
const KID = 'test-key';

describe('FirebaseTokenService', () => {
    let privateKey: CryptoKey;
    let keys: JWTVerifyGetKey;

    beforeAll(async () => {
        const pair = await generateKeyPair('RS256');
        privateKey = pair.privateKey;
        keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: KID, alg: 'RS256' }] });
    });

    const sign = (claims: Record<string, unknown> = {}, options: { issuer?: string; audience?: string; expiresIn?: string } = {}) =>
        new SignJWT({ email: 'andrea@example.com', name: 'Andrea', ...claims })
            .setProtectedHeader({ alg: 'RS256', kid: KID })
            .setSubject('firebase-uid-1')
            .setIssuer(options.issuer ?? `https://securetoken.google.com/${PROJECT_ID}`)
            .setAudience(options.audience ?? PROJECT_ID)
            .setIssuedAt()
            .setExpirationTime(options.expiresIn ?? '1h')
            .sign(privateKey);

    it('returns the identity of a valid token', async () => {
        const identity = await new FirebaseTokenService(PROJECT_ID, keys).verify(await sign());

        expect(identity).toEqual({ uid: 'firebase-uid-1', email: 'andrea@example.com', name: 'Andrea', picture: null });
    });

    it('rejects tokens of another project or issuer', async () => {
        const service = new FirebaseTokenService(PROJECT_ID, keys);

        await expect(service.verify(await sign({}, { audience: 'other-project' }))).rejects.toMatchObject({ statusCode: 401 });
        await expect(service.verify(await sign({}, { issuer: 'https://evil.example.com' }))).rejects.toMatchObject({ statusCode: 401 });
    });

    it('rejects expired or malformed tokens', async () => {
        const service = new FirebaseTokenService(PROJECT_ID, keys);

        await expect(service.verify(await sign({}, { expiresIn: '-1m' }))).rejects.toMatchObject({ statusCode: 401 });
        await expect(service.verify('not-a-jwt')).rejects.toMatchObject({ statusCode: 401 });
    });

    it('fails with 500 when the project is not configured', async () => {
        await expect(new FirebaseTokenService('', keys).verify(await sign())).rejects.toMatchObject({ statusCode: 500 });
    });
});
