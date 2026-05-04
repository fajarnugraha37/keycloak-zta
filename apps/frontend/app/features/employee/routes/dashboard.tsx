import { DashboardMetricsGrid, RecentActivityList } from "../components/Dashboard";

export default function EmployeeDashboardRoute() {
  // In a real app, we would wrap this in a React.Suspense and fetch data using a React Query hook here.
  // const { data } = useEmployeeDashboardMetrics();

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-600 ease-expo-out pb-24">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">
          Dashboard
        </h1>
        <p className="text-foreground-muted">
          Welcome back. Here is the status of your expenses.
        </p>
      </header>

      <DashboardMetricsGrid />
      <RecentActivityList />
    </div>
  );
}
