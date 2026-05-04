import { useEffect } from "react";
import { useNavigate } from "react-router";
import { Spinner } from "../../../components/ui/Spinner";
import { logger } from "../../../lib/logger";

export default function LoginRoute() {
  const navigate = useNavigate();

  useEffect(() => {
    logger.info("Initiating BFF OIDC login flow");
    // Simulate BFF redirect logic
    // In a real ZTA app, the BFF handles Keycloak integration.
    // We redirect the browser to the BFF's endpoint:
    window.location.href = "http://localhost:3000/auth/login"; // Adjust port based on BFF config
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center gap-6">
        <Spinner size="lg" />
        <h1 className="text-xl font-medium text-foreground">
          Redirecting to Secure Portal...
        </h1>
        <p className="text-sm text-foreground-muted">
          Please wait while we establish a secure session.
        </p>
      </div>
    </main>
  );
}
