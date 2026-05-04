import { ErrorFallback } from "../components/ErrorFallback";

export default function BadGatewayRoute() {
  return (
    <ErrorFallback
      code="502"
      title="Bad Gateway"
      description="The API Gateway could not connect to the upstream service. This is usually a temporary infrastructure issue."
    />
  );
}
