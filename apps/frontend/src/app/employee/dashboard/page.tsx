import { NavSidebar } from "@/components/organisms/NavSidebar";
import { MetricCard } from "@/components/molecules/MetricCard";

export default function EmployeeDashboard() {
  // Data would come from useExpenseList and count by status
  return (
    <div className="flex min-h-screen bg-gray-50">
      <NavSidebar />
      <main className="flex-1 p-6">
        <h1 className="text-2xl font-bold mb-6">Employee Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard title="Drafts" value="—" />
          <MetricCard title="Pending Approval" value="—" />
          <MetricCard title="Rejected" value="—" />
          <MetricCard title="Paid This Month" value="—" />
        </div>
      </main>
    </div>
  );
}
