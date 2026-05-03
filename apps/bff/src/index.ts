import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  KeycloakClient,
  generateCsrfToken,
  encryptAesGcm,
  decryptAesGcm,
} from "./lib/keycloak";
import type { TokenSet } from "./lib/keycloak";

// ---------------------------------------------------------------------------
// Configuration (from environment, with dev defaults)
// ---------------------------------------------------------------------------
const CONFIG = {
  bffHost: process.env.BFF_HOST || "0.0.0.0",
  bffPort: Number(process.env.BFF_PORT) || 3001,
  keycloakRealmUrl: process.env.KEYCLOAK_REALM_URL || "http://keycloak:8080/realms/kc-zta",
  clientId: process.env.KEYCLOAK_CLIENT_ID || "bff-client",
  clientSecret: process.env.KEYCLOAK_CLIENT_SECRET || "bff-client-secret",
  redirectUriEnv: process.env.REDIRECT_URI || "http://kc-zta.local/auth/callback",
  cookieDomain: process.env.COOKIE_DOMAIN || "kc-zta.local",
  cookieSecure: process.env.NODE_ENV === "production",
  encryptKeyBase64:
    process.env.ENCRYPT_KEY ||
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=", // 32 random bytes in prod
};

// ---------------------------------------------------------------------------
// Cookie constants (ZTA: HttpOnly, Secure, SameSite=Strict)
// ---------------------------------------------------------------------------
const COOKIE_DEFAULTS = {
  domain: CONFIG.cookieDomain,
  path: "/",
  secure: CONFIG.cookieSecure,
  sameSite: "Strict" as const,
};

const ACCESS_TOKEN_COOKIE = "access_token";
const REFRESH_TOKEN_COOKIE = "refresh_token";
const CSRF_TOKEN_COOKIE = "csrf_token";

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
const app = new Hono();
const kc = new KeycloakClient({
  realmUrl: CONFIG.keycloakRealmUrl,
  clientId: CONFIG.clientId,
  clientSecret: CONFIG.clientSecret,
});

app.use("*", cors({ origin: "*", credentials: true }));

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// GET /health
app.get("/health", (c) => c.json({ status: "ok" }));

// GET /auth/login — redirect to Keycloak OIDC authorization endpoint
app.get("/auth/login", (c) => {
  const state = generateCsrfToken();
  const pkce = kc.generatePkceVerifier();

  const redirectUri = CONFIG.redirectUriEnv;
  const authUrl =
    `${CONFIG.keycloakRealmUrl}/protocol/openid-connect/auth` +
    `?response_type=code` +
    `&client_id=${encodeURIComponent(CONFIG.clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&state=${state}` +
    `&code_challenge=${pkce.codeChallenge}` +
    `&code_challenge_method=S256` +
    `&scope=${encodeURIComponent("openid profile email")}`;

  // Store PKCE verifier in encrypted cookie for callback
  const encryptedVerifier = encryptAesGcm(
    pkce.codeVerifier,
    CONFIG.encryptKeyBase64
  );
  c.header(
    "Set-Cookie",
    `pkce_verifier=${encryptedVerifier}; ${cookieString(COOKIE_DEFAULTS, { httpOnly: true, maxAge: 300 })}`
  );
  c.header(
    "Set-Cookie",
    `oauth_state=${state}; ${cookieString(COOKIE_DEFAULTS, { httpOnly: true, maxAge: 300 })}`
  );

  return c.redirect(authUrl);
});

// GET /auth/callback — handle OIDC callback, exchange code for tokens
app.get("/auth/callback", async (c) => {
  const code = c.req.query("code");
  const state = c.req.query("state");
  const error = c.req.query("error");

  if (error) {
    return c.json({ error: `OIDC error: ${error}` }, 400);
  }

  if (!code) {
    return c.json({ error: "Missing authorization code" }, 400);
  }

  // Validate state (mitigate CSRF in OAuth flow)
  const savedState = extractCookie(c, "oauth_state");
  if (!savedState || savedState !== state) {
    return c.json({ error: "Invalid OAuth state" }, 400);
  }

  // Retrieve PKCE verifier
  const encryptedVerifier = extractCookie(c, "pkce_verifier");
  let codeVerifier: string | null = null;
  try {
    codeVerifier = decryptAesGcm(encryptedVerifier, CONFIG.encryptKeyBase64);
  } catch {
    return c.json({ error: "Invalid PKCE state" }, 400);
  }

  // Exchange code for tokens
  let tokens: TokenSet;
  try {
    tokens = await kc.exchangeCode(code, CONFIG.redirectUriEnv, codeVerifier);
  } catch (err) {
    console.error("Token exchange failed:", err);
    return c.json({ error: "Token exchange failed" }, 500);
  }

  // Set HttpOnly cookies
  c.header(
    "Set-Cookie",
    `${ACCESS_TOKEN_COOKIE}=${tokens.access_token}; ${cookieString(COOKIE_DEFAULTS, { httpOnly: true, maxAge: 300 })}`
  );
  if (tokens.refresh_token) {
    c.header(
      "Set-Cookie",
      `${REFRESH_TOKEN_COOKIE}=${tokens.refresh_token}; ${cookieString(COOKIE_DEFAULTS, { httpOnly: true, maxAge: 86400 })}`
    );
  }

  // CSRF token (readable by JS for double-submit pattern)
  const csrfToken = generateCsrfToken();
  c.header(
    "Set-Cookie",
    `${CSRF_TOKEN_COOKIE}=${csrfToken}; ${cookieString(COOKIE_DEFAULTS, { httpOnly: false, maxAge: 86400 })}`
  );

  // Clear PKCE/state cookies
  c.header(
    "Set-Cookie",
    `pkce_verifier=; ${cookieString(COOKIE_DEFAULTS, { httpOnly: true, maxAge: 0 })}`
  );
  c.header(
    "Set-Cookie",
    `oauth_state=; ${cookieString(COOKIE_DEFAULTS, { httpOnly: true, maxAge: 0 })}`
  );

  return c.redirect("/employee/dashboard");
});

// POST /auth/refresh — silent token refresh
app.post("/auth/refresh", async (c) => {
  const refreshToken = extractCookie(c, REFRESH_TOKEN_COOKIE);
  if (!refreshToken) {
    return c.json({ error: "No refresh token" }, 401);
  }

  try {
    const tokens = await kc.refreshToken(refreshToken);
    c.header(
      "Set-Cookie",
      `${ACCESS_TOKEN_COOKIE}=${tokens.access_token}; ${cookieString(COOKIE_DEFAULTS, { httpOnly: true, maxAge: 300 })}`
    );
    if (tokens.refresh_token) {
      c.header(
        "Set-Cookie",
        `${REFRESH_TOKEN_COOKIE}=${tokens.refresh_token}; ${cookieString(COOKIE_DEFAULTS, { httpOnly: true, maxAge: 86400 })}`
      );
    }
    return c.json({ ok: true });
  } catch {
    return c.json({ error: "Refresh token expired" }, 401);
  }
});

// POST /auth/logout — end session, clear cookies
app.post("/auth/logout", async (c) => {
  const refreshToken = extractCookie(c, REFRESH_TOKEN_COOKIE);

  // Attempt to revoke at Keycloak (best-effort)
  if (refreshToken) {
    try {
      await kc.revokeToken(refreshToken);
    } catch {
      // ignore — we clear cookies regardless
    }
  }

  // Clear all cookies
  for (const name of [
    ACCESS_TOKEN_COOKIE,
    REFRESH_TOKEN_COOKIE,
    CSRF_TOKEN_COOKIE,
  ]) {
    c.header(
      "Set-Cookie",
      `${name}=; ${cookieString(COOKIE_DEFAULTS, { httpOnly: true, maxAge: 0 })}`
    );
  }
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
interface CookieOpts {
  httpOnly: boolean;
  maxAge: number;
}

function cookieString(
  defaults: typeof COOKIE_DEFAULTS,
  opts: CookieOpts
): string {
  const parts = [
    `Domain=${defaults.domain}`,
    `Path=${defaults.path}`,
    `SameSite=${defaults.sameSite}`,
    `Max-Age=${opts.maxAge}`,
  ];
  if (defaults.secure) parts.push("Secure");
  if (opts.httpOnly) parts.push("HttpOnly");
  return parts.join("; ");
}

function extractCookie(c: ReturnType<typeof import("hono").Context>, name: string): string {
  const cookie = (c.req.raw as Request).headers.get("Cookie") || "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? match[1] : "";
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
export default {
  port: CONFIG.bffPort,
  hostname: CONFIG.bffHost,
  fetch: app.fetch,
};
