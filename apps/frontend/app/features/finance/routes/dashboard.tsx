import { FinanceMetricsGrid, FinanceDashboardContent } from "../components/Dashboard";

export default function FinanceDashboardRoute() {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-600 ease-expo-out pb-24">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">
          Finance Dashboard
        </h1>
        <p className="text-foreground-muted">
          Manage corporate disbursements, review spending, and audit payment webhooks.
        </p>
      </header>

      <FinanceMetricsGrid />
      <FinanceDashboardContent />
    </div>
  );
}
