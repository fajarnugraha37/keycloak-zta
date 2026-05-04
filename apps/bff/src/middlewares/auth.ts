import type { Context, Next } from "hono";
import { config } from "../config";
import { csrfError } from "../lib/errors";
import { logger } from "../lib/logger";

export const CSRF_TOKEN_COOKIE = "csrf_token";
export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";

export interface CookieOpts {
  httpOnly: boolean;
  maxAge: number;
}

export function cookieString(opts: CookieOpts): string {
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

export function getCookie(c: Context, name: string): string {
  const header = (c.req.raw as Request).headers.get("Cookie") || "";
  const match = header.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? match[1] : "";
}

export function setCookie(
  c: Context,
  name: string,
  value: string,
  opts: CookieOpts,
) {
  c.res.headers.append("Set-Cookie", `${name}=${value}; ${cookieString(opts)}`);
}

export function requireCsrf(c: Context): Response | null {
  const headerToken = c.req.header("X-CSRF-Token");
  const cookieToken = getCookie(c, CSRF_TOKEN_COOKIE);
  if (!headerToken || !cookieToken || headerToken !== cookieToken) {
    logger.warn({ trace_id: c.get("trace_id") }, "CSRF token validation failed");
    return csrfError(c);
  }
  return null;
}

export const traceIdMiddleware = async (c: Context, next: Next) => {
  const traceId = c.req.header("X-Request-ID") || crypto.randomUUID();
  c.header("X-Request-ID", traceId);
  c.set("trace_id", traceId);
  await next();
};