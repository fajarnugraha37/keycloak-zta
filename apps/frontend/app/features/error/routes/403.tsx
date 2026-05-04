import { ErrorFallback } from "../components/ErrorFallback";

export default function ForbiddenRoute() {
  return (
    <ErrorFallback
      code="403"
      title="Access Denied"
      description="You do not have the required permissions to view this workspace. Please contact your system administrator if you believe this is an error."
    />
  );
}
