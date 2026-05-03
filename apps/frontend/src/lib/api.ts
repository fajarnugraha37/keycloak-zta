import { getCsrfToken } from "./csrf";

const BASE = "/api/v1";

interface ApiError {
  type: string;
  title: string;
  status: number;
  detail: string;
  trace_id: string;
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public status: number,
    public traceId: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function handleResponse(res: Response) {
  if (!res.ok) {
    let body: ApiError | null = null;
    try { body = await res.json(); } catch { /* ignore */ }
    throw new ApiRequestError(
      body?.detail || `HTTP ${res.status}`,
      res.status,
      body?.trace_id || "unknown",
    );
  }
  if (res.status === 204) return { data: null };
  return res.json();
}

export async function apiGet<T = unknown>(path: string, params?: Record<string, string>): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const url = params ? `${BASE}${path}?${new URLSearchParams(params)}` : `${BASE}${path}`;
  const res = await fetch(url, { credentials: "include" });
  return handleResponse(res);
}

export async function apiPost<T = unknown>(path: string, body?: unknown): Promise<{ data: T }> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": getCsrfToken(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return handleResponse(res);
}

export async function apiPut<T = unknown>(path: string, body: unknown): Promise<{ data: T }> {
  const res = await fetch(`${BASE}${path}`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": getCsrfToken(),
    },
    body: JSON.stringify(body),
  });
  return handleResponse(res);
}

export async function apiDelete(path: string): Promise<void> {
  await fetch(`${BASE}${path}`, {
    method: "DELETE",
    credentials: "include",
    headers: { "X-CSRF-Token": getCsrfToken() },
  });
}
