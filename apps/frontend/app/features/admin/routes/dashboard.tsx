import { AdminMetricsGrid, SystemIntegrationsList } from "../components/Dashboard";

export default function AdminDashboardRoute() {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-600 ease-expo-out pb-24">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">
          System Administration
        </h1>
        <p className="text-foreground-muted">
          Manage master data, integrations, and monitor Zero Trust Architecture components.
        </p>
      </header>

      <AdminMetricsGrid />
      <SystemIntegrationsList />
    </div>
  );
}
