import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { logger } from "./logger";

// ---------------------------------------------------------------------------
// RFC 7807 Problem Details for HTTP APIs
// ---------------------------------------------------------------------------
export interface ProblemDetail {
  type: string;
  title: string;
  status: ContentfulStatusCode;
  detail: string;
  instance: string;
  trace_id: string;
  errors?: Array<{ field: string; message: string }>;
}

const ERROR_TYPE_BASE = "https://docs.kc-zta.local/errors";

function traceId(c: Context): string {
  const h = c.req.header("X-Request-ID") || c.req.header("X-Correlation-ID");
  return h || crypto.randomUUID();
}

export function validationError(
  c: Context,
  detail: string,
  errors?: Array<{ field: string; message: string }>,
): Response {
  return problem(c, {
    type: `${ERROR_TYPE_BASE}/validation-error`,
    title: "Validation Failed",
    status: 400,
    detail,
    errors,
  });
}

export function unauthorizedError(c: Context, detail: string): Response {
  logger.warn({ trace_id: traceId(c) }, `Unauthorized: ${detail}`);
  return problem(c, {
    type: `${ERROR_TYPE_BASE}/unauthorized`,
    title: "Unauthorized",
    status: 401,
    detail,
  });
}

export function csrfError(c: Context): Response {
  return problem(c, {
    type: `${ERROR_TYPE_BASE}/csrf-validation-failed`,
    title: "CSRF Validation Failed",
    status: 403,
    detail: "X-CSRF-Token header must match csrf_token cookie for state-mutating requests.",
  });
}

export function oidcError(c: Context, detail: string): Response {
  return problem(c, {
    type: `${ERROR_TYPE_BASE}/oidc-error`,
    title: "OIDC Error",
    status: 400,
    detail,
  });
}

export function internalError(c: Context, detail: string, err?: unknown): Response {
  const tid = traceId(c);
  logger.error({ trace_id: tid, err }, detail);
  return problem(c, {
    type: `${ERROR_TYPE_BASE}/internal-error`,
    title: "Internal Server Error",
    status: 500,
    detail,
  });
}

export function serviceUnavailableError(c: Context, detail: string): Response {
  return problem(c, {
    type: `${ERROR_TYPE_BASE}/service-unavailable`,
    title: "Service Unavailable",
    status: 503,
    detail,
  });
}

function problem(
  c: Context,
  p: Omit<ProblemDetail, "instance" | "trace_id"> & {
    errors?: Array<{ field: string; message: string }>;
  },
): Response {
  const body: ProblemDetail = {
    ...p,
    instance: c.req.path,
    trace_id: traceId(c),
  };
  if (p.errors) body.errors = p.errors;
  return c.json(body, p.status);
}
