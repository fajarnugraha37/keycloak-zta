import { apiFetch } from "../../../lib/api";
import type { UserSession } from "../../../stores/useGlobalStore";

/**
 * Validates the session with the BFF and returns user claims.
 * Uses apiFetch to take advantage of the /auth/refresh 401 interceptor logic.
 */
export const fetchSession = async (): Promise<UserSession> => {
  const res = await apiFetch<any>("/auth/me");
  // Handle standard envelope if it exists
  return res.data || res;
};

/**
 * Revokes the session in the BFF and gets the Keycloak logout redirect URL.
 */
export const logoutUser = async (): Promise<{ redirect_url: string }> => {
  const res = await apiFetch<{ data: { redirect_url: string } }>("/auth/logout", { 
    method: "POST" 
  });
  return res.data || (res as any);
};
