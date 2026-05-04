import { Link } from "react-router";
import { Button } from "../components/ui/Button";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 overflow-hidden relative">
      {/* Background blobs are handled by global css, but we can add an extra hero-specific glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-accent/20 blur-[120px] rounded-full pointer-events-none" />

      <main className="relative z-10 flex flex-col items-center text-center max-w-3xl mx-auto pt-20">
        <div className="inline-flex items-center rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-sm text-accent-bright mb-8">
          <span className="flex h-2 w-2 rounded-full bg-accent-bright mr-2 animate-pulse" />
          Zero Trust Architecture
        </div>

        <h1 className="text-6xl md:text-8xl font-semibold tracking-[-0.03em] leading-none mb-6">
          <span className="bg-gradient-to-b from-white via-white/95 to-white/70 bg-clip-text text-transparent">
            Corporate
            <br />
            Expense
          </span>
          <br />
          <span className="bg-gradient-to-r from-accent via-indigo-400 to-accent bg-[length:200%_auto] animate-[shimmer_3s_linear_infinite] bg-clip-text text-transparent">
            Platform
          </span>
        </h1>

        <p className="text-xl text-foreground-muted mb-10 max-w-xl leading-relaxed">
          Secure, automated, and policy-driven reimbursement processing for the modern enterprise.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Button asChild size="lg" className="w-full sm:w-auto font-medium">
            <Link to="/auth/login">
              Sign In to Portal
            </Link>
          </Button>
        </div>
      </main>

      {/* Abstract grid element at bottom for visual weight */}
      <div className="absolute bottom-0 w-full h-[40vh] bg-gradient-to-t from-background-deep to-transparent pointer-events-none z-0" />
    </div>
  );
}
