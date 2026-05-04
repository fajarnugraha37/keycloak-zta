import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSession, logoutUser } from "../api/auth";
import { useGlobalStore } from "../../../stores/useGlobalStore";
import { logger } from "../../../lib/logger";
import { apiFetch } from "../../../lib/api";

export function useSession() {
  const setUser = useGlobalStore((state) => state.setUser);
  
  return useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const user = await fetchSession();
      setUser(user);
      return user;
    },
    // Session fetching should not endlessly retry if 401
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function useBackgroundRefresh() {
  return useQuery({
    queryKey: ["auth_refresh"],
    queryFn: async () => {
      // Call refresh explicitly. apiFetch automatically handles the CSRF token.
      const res = await apiFetch<{ data: { refreshed: boolean } }>("/auth/refresh", { method: "POST" });
      return res.data;
    },
    // Run every 1 minute (Access token expires in 5 minutes)
    refetchInterval: 1 * 60 * 1000, 
    refetchIntervalInBackground: true, // Continue refreshing even if tab is not focused
    retry: false, // Don't infinitely retry if it fails (let the 401 interceptor handle logout)
  });
}

export function useLogout() {
  const setUser = useGlobalStore((state) => state.setUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutUser,
    onSuccess: (data) => {
      // Clear local state
      setUser(null);
      queryClient.clear();
      
      // Clear Keycloak browser session
      if (data && data.redirect_url) {
        window.location.href = data.redirect_url;
      } else {
        window.location.href = "/auth/login";
      }
    },
    onError: (err) => {
      logger.error("Logout failed", { error: String(err) });
      
      // Fallback: forcefully clear local state and redirect to login
      setUser(null);
      queryClient.clear();
      window.location.href = "/auth/login";
    }
  });
}
