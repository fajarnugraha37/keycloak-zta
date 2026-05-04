import { logger } from './logger';
import { useGlobalStore } from '../stores/useGlobalStore';

export class ApiError extends Error {
  status: number;
  data: any;
  traceId?: string;

  constructor(status: number, message: string, data: any) {
    super(message);
    this.status = status;
    this.data = data;
    this.traceId = data?.trace_id;
  }
}

/**
 * Extracts the CSRF token from the non-HttpOnly cookie set by the BFF.
 */
function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null; // SSR safety
  const match = document.cookie.match(/(^|;)\s*csrf_token\s*=\s*([^;]+)/);
  return match ? decodeURIComponent(match[2]) : null;
}

/**
 * Core API Client.
 * Automatically injects X-CSRF-Token and intercepts 401/403/5xx.
 */
let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

async function attemptRefresh(): Promise<boolean> {
  if (isRefreshing && refreshPromise) return refreshPromise;
  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const csrf = getCsrfToken();
      const headers = new Headers();
      if (csrf) headers.set('X-CSRF-Token', csrf);
      const res = await fetch('/auth/refresh', { method: 'POST', headers });
      return res.ok;
    } catch {
      return false;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  
  if (!options.body || typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  const method = options.method?.toUpperCase() || 'GET';
  
  // Anti-CSRF: Double Submit Cookie pattern
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    const csrf = getCsrfToken();
    if (csrf) {
      headers.set('X-CSRF-Token', csrf);
    } else {
      logger.warn('State mutating request attempted without csrf_token cookie', { endpoint, method });
    }
  }

  try {
    let response = await fetch(endpoint, {
      ...options,
      headers
    });

    // 401 Unauthorized -> attempt refresh
    if (response.status === 401 && endpoint !== '/auth/refresh') {
      logger.warn('401 Unauthorized, attempting token refresh', { endpoint });
      const refreshed = await attemptRefresh();
      
      if (refreshed) {
        // Re-inject CSRF token in case it was rotated
        if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
           const newCsrf = getCsrfToken();
           if (newCsrf) headers.set('X-CSRF-Token', newCsrf);
        }
        response = await fetch(endpoint, { ...options, headers });
      }

      if (response.status === 401) {
        logger.warn('401 Unauthorized after refresh, clearing session and redirecting to login', { endpoint });
        if (typeof window !== 'undefined') {
          useGlobalStore.getState().setUser(null);
          window.location.href = '/auth/login';
        }
        throw new ApiError(401, 'Unauthorized', null);
      }
    }

    // 403 Forbidden -> ZTA Block
    if (response.status === 403) {
      logger.warn('403 Forbidden ZTA Block', { endpoint });
      throw new ApiError(403, 'Forbidden', null);
    }

    if (!response.ok) {
      // If the background refresh itself fails with 401, kick the user out immediately.
      if (response.status === 401 && endpoint === '/auth/refresh') {
        logger.warn('Background refresh failed with 401, kicking user to login');
        if (typeof window !== 'undefined') {
          useGlobalStore.getState().setUser(null);
          window.location.href = '/auth/login';
        }
      }

      const errorData = await response.json().catch(() => null);
      throw new ApiError(response.status, errorData?.title || `API Error ${response.status}`, errorData);
    }

    if (response.status === 204) {
      return null as T;
    }

    return await response.json();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    logger.error('API request failed network/parsing', { endpoint, error: String(error) });
    throw error;
  }
}
