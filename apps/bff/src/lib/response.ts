import type { Context } from "hono";

// ---------------------------------------------------------------------------
// Success Envelope per CODE_CONVENTION 1.2
// All 2xx responses MUST be wrapped: { data, meta? }
// ---------------------------------------------------------------------------
export interface SuccessEnvelope<T = unknown> {
  data: T;
  meta?: Record<string, unknown>;
}

export function ok<T>(c: Context, data: T, meta?: Record<string, unknown>): Response {
  const body: SuccessEnvelope<T> = { data };
  if (meta) body.meta = meta;
  return c.json(body, 200);
}

export function created<T>(c: Context, data: T): Response {
  return c.json({ data } satisfies SuccessEnvelope<T>, 201);
}

export function noContent(c: Context): Response {
  return c.body(null, 204);
}
