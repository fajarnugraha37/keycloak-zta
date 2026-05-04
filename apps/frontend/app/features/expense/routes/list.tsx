import { ExpenseList } from "../components/ExpenseList";

export default function EmployeeExpenseListRoute() {
  return (
    <div className="pb-24">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">
            My Expenses
          </h1>
          <p className="text-foreground-muted">
            Manage your submitted and draft expense reports.
          </p>
        </div>
      </header>

      {/* In a real app with React Query:
        <React.Suspense fallback={<DataGridSkeleton />}>
          <ExpenseList />
        </React.Suspense>
      */}
      <ExpenseList />
    </div>
  );
}
