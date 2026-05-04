import { ErrorFallback } from "../components/ErrorFallback";

export default function InternalServerRoute() {
  return (
    <ErrorFallback
      code="500"
      title="Internal Server Error"
      description="An unexpected error occurred on our end. Our team has been notified. Please try again later."
    />
  );
}
