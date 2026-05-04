import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { config } from "./config";
import { logger } from "./lib/logger";
import { decodeJwt } from "jose";
import Redis from "ioredis";
import {
  KeycloakClient,
  KeycloakError,
  generateCsrfToken,
  encryptAesGcm,
  decryptAesGcm,
} from "./lib/keycloak";
import type { TokenSet } from "./lib/keycloak";
import { ok } from "./lib/response";
import {
  validationError,
  unauthorizedError,
  internalError,
  serviceUnavailableError,
  csrfError,
  oidcError,
} from "./lib/errors";

// ---------------------------------------------------------------------------
// Variables (Hono typed context)
// ---------------------------------------------------------------------------
type Variables = {
  trace_id: string;
};

// ---------------------------------------------------------------------------
// Valkey (Redis) Client
// ---------------------------------------------------------------------------
const redis = new Redis(config.REDIS_URL);
redis.on("error", (err) => logger.error({ err }, "Redis connection error"));

// ---------------------------------------------------------------------------
// Cookie helpers
// ---------------------------------------------------------------------------
const ACCESS_TOKEN_COOKIE = "access_token";
const REFRESH_TOKEN_COOKIE = "refresh_token";
const CSRF_TOKEN_COOKIE = "csrf_token";

interface CookieOpts {
  httpOnly: boolean;
  maxAge: number;
}

function cookieString(opts: CookieOpts): string {
  const parts = [
    `Domain=${config.COOKIE_DOMAIN}`,
    `Path=/`,
    `SameSite=Lax`,
    `Max-Age=${opts.maxAge}`,
  ];
  if (config.COOKIE_SECURE) parts.push("Secure");
  if (opts.httpOnly) parts.push("HttpOnly");
  return parts.join("; ");
}

function getCookie(c: Context, name: string): string {
  const header = (c.req.raw as Request).headers.get("Cookie") || "";
  const match = header.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? match[1] : "";
}

function setCookie(
  c: Context,
  name: string,
  value: string,
  opts: CookieOpts,
) {
  c.res.headers.append("Set-Cookie", `${name}=${value}; ${cookieString(opts)}`);
}

// ---------------------------------------------------------------------------
// CSRF Validation helper
// ---------------------------------------------------------------------------
function requireCsrf(c: Context): Response | null {
  const headerToken = c.req.header("X-CSRF-Token");
  const cookieToken = getCookie(c, CSRF_TOKEN_COOKIE);
  if (!headerToken || !cookieToken || headerToken !== cookieToken) {
    return csrfError(c);
  }
  return null;
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
const app = new Hono<{ Variables: Variables }>();
const kc = new KeycloakClient({
  realmUrl: config.KEYCLOAK_REALM_URL,
  clientId: config.KEYCLOAK_CLIENT_ID,
  clientSecret: config.KEYCLOAK_CLIENT_SECRET,
});

// Trace ID middleware
app.use("*", async (c, next) => {
  const traceId =
    c.req.header("X-Request-ID") || crypto.randomUUID();
  c.header("X-Request-ID", traceId);
  c.set("trace_id", traceId);
  await next();
});

app.use("*", cors({ origin: config.FRONTEND_URL, credentials: true }));

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// GET /health — basic liveness
app.get("/health", (c) =>
  ok(c, { status: "ok" }),
);

// GET /auth/health/ready — readiness (checks Keycloak connectivity)
app.get("/auth/health/ready", async (c) => {
  const reachable = await kc.checkHealth();
  if (!reachable) {
    return serviceUnavailableError(c, "Keycloak OIDC discovery endpoint unreachable");
  }
  return ok(c, { status: "ready", keycloak_reachable: true });
});

// GET /auth/login — redirect to Keycloak OIDC authorization endpoint
app.get("/auth/login", (c) => {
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

  const encryptedVerifier = encryptAesGcm(
    pkce.codeVerifier,
    config.ENCRYPT_KEY,
  );
  setCookie(c, "pkce_verifier", encryptedVerifier, { httpOnly: true, maxAge: 300 });
  setCookie(c, "oauth_state", state, { httpOnly: true, maxAge: 300 });

  logger.info({ trace_id: c.get("trace_id") }, "auth/login: redirecting to Keycloak");
  return c.redirect(authUrl, 302);
});

// GET /auth/callback — handle OIDC callback, exchange code for tokens
app.get("/auth/callback", async (c) => {
  const traceId = c.get("trace_id");
  const code = c.req.query("code");
  const state = c.req.query("state");
  const error = c.req.query("error");

  if (error) {
    logger.warn({ trace_id: traceId, error }, "auth/callback: OIDC provider returned error");
    return oidcError(c, `OIDC provider error: ${error}`);
  }

  if (!code) {
    return validationError(c, "Missing authorization code", [
      { field: "code", message: "Required query parameter" },
    ]);
  }

  const savedState = getCookie(c, "oauth_state");
  if (!savedState || savedState !== state) {
    return oidcError(c, "Invalid OAuth state parameter — possible CSRF attack");
  }

  const encryptedVerifier = getCookie(c, "pkce_verifier");
  let codeVerifier: string;
  try {
    codeVerifier = decryptAesGcm(encryptedVerifier, config.ENCRYPT_KEY);
  } catch (e) {
    logger.error({ trace_id: traceId, err: e }, "auth/callback: failed to decrypt PKCE verifier");
    return oidcError(c, "Invalid PKCE state — session may have expired");
  }

  let tokens: TokenSet;
  try {
    tokens = await kc.exchangeCode(code, config.REDIRECT_URI, codeVerifier);
  } catch (err) {
    if (err instanceof KeycloakError) {
      logger.error(
        { trace_id: traceId, err: err },
        "auth/callback: token exchange failed",
      );
    } else {
      logger.error({ trace_id: traceId, err }, "auth/callback: unexpected error during token exchange");
    }
    return internalError(c, "Token exchange with identity provider failed");
  }

  // Set HttpOnly cookies (never log token values)
  setCookie(c, ACCESS_TOKEN_COOKIE, tokens.access_token, { httpOnly: true, maxAge: 300 });
  if (tokens.refresh_token) {
    setCookie(c, REFRESH_TOKEN_COOKIE, tokens.refresh_token, { httpOnly: true, maxAge: 86400 });
  }

  // CSRF token (readable by JS for double-submit pattern)
  const csrfToken = generateCsrfToken();
  setCookie(c, CSRF_TOKEN_COOKIE, csrfToken, { httpOnly: false, maxAge: 86400 });

  // Clear PKCE/state cookies
  setCookie(c, "pkce_verifier", "", { httpOnly: true, maxAge: 0 });
  setCookie(c, "oauth_state", "", { httpOnly: true, maxAge: 0 });

  logger.info({ trace_id: traceId }, "auth/callback: login successful, redirecting to dashboard");
  return c.redirect("/employee/dashboard", 302);
});

// POST /auth/refresh — silent token refresh (CSRF-protected)
app.post("/auth/refresh", async (c) => {
  const traceId = c.get("trace_id");

  // CSRF validation for state-mutating endpoint
  const csrfCheck = requireCsrf(c);
  if (csrfCheck) return csrfCheck;

  const refreshToken = getCookie(c, REFRESH_TOKEN_COOKIE);
  if (!refreshToken) {
    return unauthorizedError(c, "No refresh token in session");
  }

  try {
    const tokens = await kc.refreshToken(refreshToken);
    setCookie(c, ACCESS_TOKEN_COOKIE, tokens.access_token, { httpOnly: true, maxAge: 300 });
    if (tokens.refresh_token) {
      setCookie(c, REFRESH_TOKEN_COOKIE, tokens.refresh_token, { httpOnly: true, maxAge: 86400 });
    }
    logger.info({ trace_id: traceId }, "auth/refresh: token refreshed successfully");
    return ok(c, { refreshed: true });
  } catch (err) {
    if (err instanceof KeycloakError) {
      logger.warn(
        { trace_id: traceId, keycloak_status: err.status },
        "auth/refresh: token refresh rejected by Keycloak",
      );
    } else {
      logger.error({ trace_id: traceId, err }, "auth/refresh: unexpected error");
    }
    return unauthorizedError(c, "Refresh token expired or revoked — please log in again");
  }
});

// GET /auth/me — Return current user claims
app.get("/auth/me", async (c) => {
  const token = getCookie(c, ACCESS_TOKEN_COOKIE);
  if (!token) {
    return unauthorizedError(c, "No active session");
  }
  
  try {
    // 1. Decode locally just to get the 'sub' for the cache key
    const claims = decodeJwt(token);
    const sub = claims.sub;
    
    if (!sub) throw new Error("Invalid token: missing sub");
    
    const cacheKey = `kc-zta:userinfo:${sub}`;
    
    // 2. Check Valkey (Redis) cache
    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      logger.info({ trace_id: c.get("trace_id"), sub }, "auth/me: Cache HIT from Valkey");
      return ok(c, JSON.parse(cachedData));
    }
    
    logger.info({ trace_id: c.get("trace_id"), sub }, "auth/me: Cache MISS, fetching from Keycloak userinfo");
    
    // 3. Fetch from Keycloak UserInfo endpoint
    const userInfo: any = await kc.userinfo(token);
    
    // Transform Keycloak claims to UserSession structure
    // We try to grab roles from realm_access if available, or fallback to the local JWT claims
    // if the userinfo endpoint isn't mapped to return roles.
    const realmAccess = userInfo.realm_access || claims.realm_access;
    const roles = (realmAccess as any)?.roles || [];
    
    const user = {
      sub: userInfo.sub,
      email: userInfo.email,
      full_name: userInfo.name || userInfo.preferred_username,
      department_id: userInfo.department_id || claims.department_id || "dept-sales",
      roles: roles.map((r: string) => r.toUpperCase()), 
    };

    // 4. Cache the result in Valkey for 5 minutes (300 seconds)
    await redis.setex(cacheKey, 300, JSON.stringify(user));

    return ok(c, user);
  } catch (err) {
    logger.error({ trace_id: c.get("trace_id"), err }, "auth/me: error fetching user info");
    return unauthorizedError(c, "Invalid session token or upstream error");
  }
});

// POST /auth/logout — end session, clear cookies (CSRF-protected)
app.post("/auth/logout", async (c) => {
  const traceId = c.get("trace_id");

  // CSRF validation for state-mutating endpoint
  const csrfCheck = requireCsrf(c);
  if (csrfCheck) return csrfCheck;

  const refreshToken = getCookie(c, REFRESH_TOKEN_COOKIE);

  // Best-effort Keycloak logout
  if (refreshToken) {
    try {
      await kc.logout(refreshToken);
    } catch (e) {
      logger.error({ trace_id: traceId, err: e }, "auth/logout: Keycloak logout request failed");
    }
  }

  // Clear all cookies
  for (const name of [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, CSRF_TOKEN_COOKIE]) {
    setCookie(c, name, "", { httpOnly: true, maxAge: 0 });
  }

  logger.info({ trace_id: traceId }, "auth/logout: session ended, cookies cleared");
  return ok(c, { logged_out: true });
});

Bun.serve({
  port: config.BFF_PORT,
  hostname: config.BFF_HOST,
  fetch: app.fetch,
});
logger.info(`BFF listening on http://${config.BFF_HOST}:${config.BFF_PORT}`);

