import { ManagerMetricsGrid, QuickApproveList } from "../components/Dashboard";

export default function ManagerDashboardRoute() {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-600 ease-expo-out pb-24">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">
          Team Dashboard
        </h1>
        <p className="text-foreground-muted">
          Overview of your department's spending and pending approval requests.
        </p>
      </header>

      <ManagerMetricsGrid />
      <QuickApproveList />
    </div>
  );
}
