import { ErrorFallback } from "../components/ErrorFallback";

export default function NotFoundRoute() {
  return (
    <ErrorFallback
      code="404"
      title="Page Not Found"
      description="The page you are looking for doesn't exist or has been moved."
    />
  );
}
