import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useGlobalStore } from "../../../stores/useGlobalStore";
import { Spinner } from "../../../components/ui/Spinner";
import { logger } from "../../../lib/logger";

export default function CallbackRoute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setUser = useGlobalStore((state) => state.setUser);

  useEffect(() => {
    // In a real application, the BFF handles the code exchange and sets the HttpOnly cookies.
    // The frontend just needs to fetch the user profile/claims to populate the global store,
    // then redirect to the dashboard.
    
    const initializeSession = async () => {
      try {
        logger.info("OIDC callback received, fetching user session");
        
        // Mocking user fetch from BFF: GET /api/v1/auth/me
        // Assume the BFF returns the user claims stored in the JWT
        const mockUser = {
          sub: "user-123",
          email: "employee@company.local",
          full_name: "John Doe",
          department_id: "dept-sales",
          roles: ["EMPLOYEE", "MANAGER"], // Example roles
        };
        
        setUser(mockUser);
        logger.info("Session established successfully", { user: mockUser.sub });
        
        // Redirect to default workspace based on roles
        if (mockUser.roles.includes("MANAGER")) {
           navigate("/manager/dashboard", { replace: true });
        } else {
           navigate("/employee/dashboard", { replace: true });
        }
      } catch (error) {
        logger.error("Failed to initialize session after callback", { error: String(error) });
        navigate("/auth/login", { replace: true });
      }
    };

    initializeSession();
  }, [navigate, setUser]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center gap-6">
        <Spinner size="lg" />
        <h1 className="text-xl font-medium text-foreground">
          Authenticating...
        </h1>
        <p className="text-sm text-foreground-muted">
          Verifying credentials and establishing Zero Trust session.
        </p>
      </div>
    </main>
  );
}
