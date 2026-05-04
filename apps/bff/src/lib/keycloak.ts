import * as crypto from "node:crypto";
import { logger } from "./logger";
import { tryCatch } from "./common";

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

export interface UserInfo {
  sub: string;
  email?: string;
  name?: string;
  preferred_username?: string;
  email_verified?: boolean;
}

export interface KeycloakClientConfig {
  realmUrl: string;
  externalUrl?: string;
  clientId: string;
  clientSecret: string;
}

export interface PkcePair {
  codeVerifier: string;
  codeChallenge: string;
}

export class KeycloakError extends Error {
  constructor(
    message: string,
    public status: number,
    public detail?: string,
  ) {
    super(message);
    this.name = "KeycloakError";
  }
}

// ---------------------------------------------------------------------------
// Keycloak Client
// ---------------------------------------------------------------------------
export class KeycloakClient {
  private readonly tokenUrl: string;
  private readonly logoutUrl: string;
  private readonly userinfoUrl: string;
  private readonly oidcDiscoveryUrl: string;
  private readonly basicAuth: string;
  private readonly externalHost?: string;
  private readonly externalProto?: string;

  constructor(private config: KeycloakClientConfig) {
    this.tokenUrl = `${config.realmUrl}/protocol/openid-connect/token`;
    this.logoutUrl = `${config.realmUrl}/protocol/openid-connect/logout`;
    this.userinfoUrl = `${config.realmUrl}/protocol/openid-connect/userinfo`;
    this.oidcDiscoveryUrl = `${config.realmUrl}/.well-known/openid-configuration`;
    this.basicAuth = Buffer.from(
      `${config.clientId}:${config.clientSecret}`,
    ).toString("base64");

    if (config.externalUrl) {
      logger.info("[KeycloakClient] externalUrl provided, configuring proxy headers");
      const url = new URL(config.externalUrl);
      this.externalHost = url.host;
      this.externalProto = url.protocol.replace(":", "");
    }
  }

  private getProxyHeaders() {
    const headers: Record<string, string> = {};
    if (this.externalHost) headers["Host"] = this.externalHost;
    if (this.externalProto) headers["X-Forwarded-Proto"] = this.externalProto;
    // We MUST also send X-Forwarded-Port so Keycloak knows it's 443, not 8080.
    if (this.externalProto === 'https') headers["X-Forwarded-Port"] = "443";
    return headers;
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
    codeVerifier: string,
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
        ...this.getProxyHeaders(),
      },
      body,
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new KeycloakError(
        `Token exchange failed`,
        res.status,
        errorText,
      );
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
        ...this.getProxyHeaders(),
      },
      body,
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new KeycloakError(
        `Token refresh failed`,
        res.status,
        errorText,
      );
    }
    return res.json() as Promise<TokenSet>;
  }

  async userinfo(accessToken: string): Promise<UserInfo> {
    const res = await fetch(this.userinfoUrl, {
      headers: { 
        Authorization: `Bearer ${accessToken}`,
        ...this.getProxyHeaders(),
      },
    });
    if (!res.ok) {
      const errorText = await res.text();
      throw new KeycloakError(
        `Userinfo failed`,
        res.status,
        errorText,
      );
    }
    return res.json() as Promise<UserInfo>;
  }

  async logout(token: string): Promise<void> {
    const body = new URLSearchParams({
      refresh_token: token,
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
    });

    await fetch(this.logoutUrl, {
      method: "POST",
      headers: { 
        "Content-Type": "application/x-www-form-urlencoded",
        ...this.getProxyHeaders(),
      },
      body,
    });
  }

  async checkHealth(): Promise<boolean> {
    const [err, ok] = await tryCatch(async () => {
      const res = await fetch(this.oidcDiscoveryUrl, {
        headers: { ...this.getProxyHeaders() },
        signal: AbortSignal.timeout(5000),
      });
      return res.ok;
    });
    if (err) {
      logger.error({ err }, "checkHealth: failed to fetch OIDC discovery document");
      return false;
    }

    return ok!;
  }
}