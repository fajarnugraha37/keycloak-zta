import * as crypto from "node:crypto";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface TokenSet {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  id_token?: string;
}

export interface KeycloakClientConfig {
  realmUrl: string;
  clientId: string;
  clientSecret: string;
}

export interface PkcePair {
  codeVerifier: string;
  codeChallenge: string;
}

// ---------------------------------------------------------------------------
// Keycloak Client
// ---------------------------------------------------------------------------
export class KeycloakClient {
  private readonly tokenUrl: string;
  private readonly revokeUrl: string;
  private readonly basicAuth: string;

  constructor(private config: KeycloakClientConfig) {
    this.tokenUrl = `${config.realmUrl}/protocol/openid-connect/token`;
    this.revokeUrl = `${config.realmUrl}/protocol/openid-connect/logout`;
    this.basicAuth = Buffer.from(
      `${config.clientId}:${config.clientSecret}`
    ).toString("base64");
  }

  generatePkceVerifier(): PkcePair {
    const codeVerifier = crypto.randomBytes(32).toString("base64url");
    const hash = crypto.createHash("sha256").update(codeVerifier).digest();
    const codeChallenge = hash.toString("base64url");
    return { codeVerifier, codeChallenge };
  }

  async exchangeCode(
    code: string,
    redirectUri: string,
    codeVerifier: string
  ): Promise<TokenSet> {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: this.config.clientId,
      code_verifier: codeVerifier,
    });

    const res = await fetch(this.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${this.basicAuth}`,
      },
      body,
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Token exchange failed (${res.status}): ${errorText}`);
    }

    return res.json() as Promise<TokenSet>;
  }

  async refreshToken(refreshToken: string): Promise<TokenSet> {
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
    });

    const res = await fetch(this.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });

    if (!res.ok) throw new Error(`Token refresh failed (${res.status})`);
    return res.json() as Promise<TokenSet>;
  }

  async revokeToken(token: string): Promise<void> {
    const body = new URLSearchParams({
      token,
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
    });

    await fetch(this.revokeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
  }
}

// ---------------------------------------------------------------------------
// Crypto Utilities
// ---------------------------------------------------------------------------
export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function encryptAesGcm(plaintext: string, keyBase64: string): string {
  const key = Buffer.from(keyBase64, "base64");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv, {
    authTagLength: 16,
  });
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  const combined = Buffer.concat([iv, encrypted, authTag]);
  return combined.toString("base64url");
}

export function decryptAesGcm(ciphertext: string, keyBase64: string): string {
  const key = Buffer.from(keyBase64, "base64");
  const combined = Buffer.from(ciphertext, "base64url");
  const iv = combined.subarray(0, 12);
  const authTag = combined.subarray(combined.length - 16);
  const encrypted = combined.subarray(12, combined.length - 16);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv, {
    authTagLength: 16,
  });
  decipher.setAuthTag(authTag);
  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString("utf8");
}
