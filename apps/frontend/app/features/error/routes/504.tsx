import { ErrorFallback } from "../components/ErrorFallback";

export default function GatewayTimeoutRoute() {
  return (
    <ErrorFallback
      code="504"
      title="Gateway Timeout"
      description="The upstream service took too long to respond. The system might be under heavy load."
    />
  );
}
