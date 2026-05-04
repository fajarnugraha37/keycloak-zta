import { logger } from './logger';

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
    const response = await fetch(endpoint, {
      ...options,
      headers
    });

    // 401 Unauthorized -> redirect to BFF login
    if (response.status === 401) {
      logger.warn('401 Unauthorized, redirecting to BFF logic', { endpoint });
      if (typeof window !== 'undefined') {
        window.location.href = '/auth/login';
      }
      throw new ApiError(401, 'Unauthorized', null);
    }

    // 403 Forbidden -> ZTA Block
    if (response.status === 403) {
      logger.warn('403 Forbidden ZTA Block', { endpoint });
      throw new ApiError(403, 'Forbidden', null);
    }

    if (!response.ok) {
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
