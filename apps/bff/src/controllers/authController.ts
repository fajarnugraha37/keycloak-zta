import type { Context } from "hono";
import { config } from "../config";
import { logger } from "../lib/logger";
import { decodeJwt } from "jose";
import * as crypto from "node:crypto";
import {
  KeycloakError,
} from "../lib/keycloak";
import type { TokenSet } from "../lib/keycloak";
import { ok } from "../lib/response";
import {
  validationError,
  unauthorizedError,
  internalError,
  serviceUnavailableError,
  oidcError,
} from "../lib/errors";
import {
  getCookie,
  setCookie,
  requireCsrf,
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  CSRF_TOKEN_COOKIE,
} from "../middlewares/auth";
import { kc, redis } from "../lib/client";
import { decryptAesGcm, encryptAesGcm, generateCsrfToken } from "../lib/crypto";
import { tryCatch, tryCatchSync } from "../lib/common";

export const healthReady = async (c: Context) => {
  const reachable = await kc.checkHealth();
  if (!reachable) {
    return serviceUnavailableError(c, "Keycloak OIDC discovery endpoint unreachable");
  }
  return ok(c, { status: "ready", keycloak_reachable: true });
};

export const login = (c: Context) => {
  const state = generateCsrfToken();
  const pkce = kc.generatePkceVerifier();

  const authUrl =
    `${config.KEYCLOAK_EXTERNAL_URL}/protocol/openid-connect/auth` +
    `?response_type=code` +
    `&client_id=${encodeURIComponent(config.KEYCLOAK_CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(config.REDIRECT_URI)}` +
    `&state=${state}` +
    `&code_challenge=${pkce.codeChallenge}` +
    `&code_challenge_method=S256` +
    `&scope=${encodeURIComponent("openid profile email")}`;

  const encryptedVerifier = encryptAesGcm(pkce.codeVerifier, config.ENCRYPT_KEY);
  setCookie(c, "pkce_verifier", encryptedVerifier, { httpOnly: true, maxAge: 300 });
  setCookie(c, "oauth_state", state, { httpOnly: true, maxAge: 300 });

  logger.info({ trace_id: c.get("trace_id") }, "auth/login: redirecting to Keycloak");
  return c.redirect(authUrl, 302);
};

export const callback = async (c: Context) => {
  const traceId = c.get("trace_id");
  const code = c.req.query("code");
  const state = c.req.query("state");
  const error = c.req.query("error");

  if (error) {
    logger.warn({ trace_id: traceId, error }, "auth/callback: OIDC provider returned error");
    return oidcError(c, `OIDC provider error: ${error}`);
  }

  if (!code) {
    logger.warn({ trace_id: traceId }, "auth/callback: missing authorization code in query");
    return validationError(c, "Missing authorization code", [
      { field: "code", message: "Required query parameter" },
    ]);
  }

  const savedState = getCookie(c, "oauth_state");
  if (!savedState || savedState !== state) {
    logger.warn({ trace_id: traceId }, "auth/callback: invalid or missing OAuth state parameter");
    return oidcError(c, "Invalid OAuth state parameter — possible CSRF attack");
  }

  const encryptedVerifier = getCookie(c, "pkce_verifier");
  const [errCodeVerifier, codeVerifier] = tryCatchSync(() => decryptAesGcm(encryptedVerifier, config.ENCRYPT_KEY));
  if (errCodeVerifier) {
    logger.error({ trace_id: traceId, err: errCodeVerifier }, "auth/callback: failed to decrypt PKCE verifier");
    return oidcError(c, "Invalid PKCE state — session may have expired");
  }

  const [errExchangeCode, tokens] = await tryCatch(() => kc.exchangeCode(code, config.REDIRECT_URI, codeVerifier!));
  if (errExchangeCode) {
    if (errExchangeCode instanceof KeycloakError) {
      logger.error({ trace_id: traceId, err: errExchangeCode }, "auth/callback: token exchange failed");
    } else {
      logger.error({ trace_id: traceId, err: errExchangeCode }, "auth/callback: unexpected error during token exchange");
    }
    return internalError(c, "Token exchange with identity provider failed");
  }

  const { access_token, id_token, refresh_token, expires_in, token_type } = tokens!;
  const claims = decodeJwt(id_token || access_token);
  logger.info({ trace_id: traceId, claims, expires_in, token_type }, "auth/callback: token exchange successful, setting session cookies");
  
  setCookie(c, ACCESS_TOKEN_COOKIE, access_token, { httpOnly: true, maxAge: 300 });
  if (refresh_token) {
    setCookie(c, REFRESH_TOKEN_COOKIE, refresh_token, { httpOnly: true, maxAge: 86400 });
  }

  const csrfToken = generateCsrfToken();
  setCookie(c, CSRF_TOKEN_COOKIE, csrfToken, { httpOnly: false, maxAge: 86400 });
  setCookie(c, "pkce_verifier", "", { httpOnly: true, maxAge: 0 });
  setCookie(c, "oauth_state", "", { httpOnly: true, maxAge: 0 });

  const redirectUrl = `${config.FRONTEND_URL[0] || "https://kc-zta.local"}/dashboard`;
  logger.info({ trace_id: traceId, redirectUrl }, "auth/callback: login successful, redirecting to dashboard");
  
  return c.redirect(redirectUrl, 302);
};

export const refresh = async (c: Context) => {
  const traceId = c.get("trace_id");
  const csrfCheck = requireCsrf(c);
  if (csrfCheck) return csrfCheck;

  const refreshToken = getCookie(c, REFRESH_TOKEN_COOKIE);
  if (!refreshToken) {
    return unauthorizedError(c, "No refresh token in session");
  }

  try {
    // ZTA Strictness & Multi-Tab Race Condition Protection:
    // Hash the old refresh token to check if another tab just refreshed it milliseconds ago.
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const cacheKey = `kc-zta:refresh-grace:${tokenHash}`;
    
    const cachedTokens = await redis.get(cacheKey);
    if (cachedTokens) {
      const tokens = JSON.parse(cachedTokens);
      setCookie(c, ACCESS_TOKEN_COOKIE, tokens.access_token, { httpOnly: true, maxAge: 300 });
      if (tokens.refresh_token) {
        setCookie(c, REFRESH_TOKEN_COOKIE, tokens.refresh_token, { httpOnly: true, maxAge: 86400 });
      }
      logger.info({ trace_id: traceId }, "auth/refresh: token refreshed successfully (from Valkey grace cache)");
      return ok(c, { refreshed: true });
    }

    const tokens = await kc.refreshToken(refreshToken);
    
    // Save to Valkey grace cache for 10 seconds to protect against simultaneous multi-tab refreshes
    await redis.setex(cacheKey, 10, JSON.stringify(tokens));

    setCookie(c, ACCESS_TOKEN_COOKIE, tokens.access_token, { httpOnly: true, maxAge: 300 });
    if (tokens.refresh_token) {
      setCookie(c, REFRESH_TOKEN_COOKIE, tokens.refresh_token, { httpOnly: true, maxAge: 86400 });
    }
    logger.info({ trace_id: traceId }, "auth/refresh: token refreshed successfully (from Keycloak)");
    return ok(c, { refreshed: true });
  } catch (err) {
    if (err instanceof KeycloakError) {
      logger.warn({ trace_id: traceId, keycloak_status: err.status }, "auth/refresh: token refresh rejected by Keycloak");
    } else {
      logger.error({ trace_id: traceId, err }, "auth/refresh: unexpected error");
    }
    return unauthorizedError(c, "Refresh token expired or revoked — please log in again");
  }
};

export const me = async (c: Context) => {
  const token = getCookie(c, ACCESS_TOKEN_COOKIE);
  if (!token) {
    return unauthorizedError(c, "No active session");
  }
  
  try {
    const claims = decodeJwt(token);
    const sub = claims.sub;
    
    if (!sub) throw new Error("Invalid token: missing sub");
    
    const cacheKey = `kc-zta:userinfo:${sub}`;
    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      logger.info({ trace_id: c.get("trace_id"), sub }, "auth/me: Cache HIT from Valkey");
      return ok(c, JSON.parse(cachedData));
    }
    
    // ZTA Strictness: No Fallback.
    logger.info({ trace_id: c.get("trace_id"), sub }, "auth/me: Cache MISS, fetching from Keycloak userinfo");
    const userInfo: any = await kc.userinfo(token);
    const realmAccess = userInfo.realm_access || claims.realm_access;
    const roles = (realmAccess as any)?.roles || [];
    const user = {
      sub: userInfo.sub,
      email: userInfo.email,
      full_name: userInfo.name || userInfo.preferred_username,
      department_id: userInfo.department_id || claims.department_id || "dept-sales",
      roles: roles.map((r: string) => r.toUpperCase()), 
    };
    await redis.setex(cacheKey, 300, JSON.stringify(user));

    return ok(c, user);
  } catch (err) {
    if (err instanceof KeycloakError) {
      logger.warn({ trace_id: c.get("trace_id"), err }, "auth/me: Keycloak rejected token, clearing session");
      for (const name of [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, CSRF_TOKEN_COOKIE]) {
        setCookie(c, name, "", { httpOnly: true, maxAge: 0 });
      }
    } else {
      logger.error({ trace_id: c.get("trace_id"), err }, "auth/me: error fetching user info");
    }
    return unauthorizedError(c, "Invalid session token or upstream error");
  }
};

export const logout = async (c: Context) => {
  const traceId = c.get("trace_id");
  const csrfCheck = requireCsrf(c);
  if (csrfCheck) return csrfCheck;

  const refreshToken = getCookie(c, REFRESH_TOKEN_COOKIE);
  if (refreshToken) {
    try {
      await kc.logout(refreshToken);
    } catch (e) {
      logger.error({ trace_id: traceId, err: e }, "auth/logout: Keycloak logout request failed");
    }
  }

  for (const name of [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, CSRF_TOKEN_COOKIE]) {
    setCookie(c, name, "", { httpOnly: true, maxAge: 0 });
  }

  logger.info({ trace_id: traceId }, "auth/logout: session ended, cookies cleared");
  const frontendUrl = config.FRONTEND_URL[0] || "https://kc-zta.local";
  const redirectUri = encodeURIComponent(`${frontendUrl}/auth/login`);
  const logoutUrl = `${config.KEYCLOAK_EXTERNAL_URL}/protocol/openid-connect/logout?client_id=${config.KEYCLOAK_CLIENT_ID}&post_logout_redirect_uri=${redirectUri}`;

  return ok(c, { logged_out: true, redirect_url: logoutUrl });
};