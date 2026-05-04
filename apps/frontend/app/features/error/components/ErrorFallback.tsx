import { Link } from "react-router";
import { Button } from "../../../components/ui/Button";

interface ErrorFallbackProps {
  code: string;
  title: string;
  description: string;
}

function Illustration({ code }: { code: string }) {
  // Simple abstract geometric SVG illustration representing the error
  return (
    <svg
      className="mb-8 h-48 w-48 text-accent/20"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      {code === "403" && (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1}
          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
        />
      )}
      {code === "404" && (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1}
          d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      )}
      {code.startsWith("5") && (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1}
          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      )}
    </svg>
  );
}

export function ErrorFallback({ code, title, description }: ErrorFallbackProps) {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center text-center px-4">
      <div className="relative">
        <div className="absolute inset-0 blur-[100px] bg-accent/10 rounded-full" />
        <Illustration code={code} />
      </div>
      
      <h1 className="text-8xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-white/95 to-white/70 mb-4">
        {code}
      </h1>
      
      <h2 className="text-2xl font-semibold tracking-tight text-foreground mb-2">
        {title}
      </h2>
      
      <p className="text-foreground-muted max-w-md mx-auto mb-8 leading-relaxed">
        {description}
      </p>
      
      <Button asChild size="lg">
        <Link to="/">
          Return to Dashboard
        </Link>
      </Button>
    </div>
  );
}
