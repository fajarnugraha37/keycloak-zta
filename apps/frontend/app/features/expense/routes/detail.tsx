import { useParams, Link } from "react-router"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"
import { WorkflowTimeline } from "../components/WorkflowTimeline"
import { ArrowLeft } from "lucide-react"

export default function ExpenseDetailRoute() {
  const { id } = useParams()

  // Mock data (replace with React Query useExpenseDetail hook)
  const mockExpense = {
    id: id || "EXP-104",
    title: "Client Dinner - Q3",
    department: "Sales & Marketing",
    status: "CLARIFICATION_REQUESTED",
    total: "$320.00",
    items: [
      { id: "i1", category: "Meals & Entertainment", date: "2026-05-04", amount: "USD 320.00", description: "Dinner with Acme Corp." }
    ]
  }

  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out max-w-5xl">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm" className="text-foreground-muted -ml-3">
          <Link to="/employee/expenses">
            <ArrowLeft size={16} className="mr-1" /> Back to Expenses
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-8">
        
        {/* Left Column: Detail Summary */}
        <div className="space-y-8">
          <header>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-foreground mb-2">
                  {mockExpense.title}
                </h1>
                <p className="text-sm font-mono text-foreground-muted">{mockExpense.id} â€¢ {mockExpense.department}</p>
              </div>
              <Badge variant="warning">Clarification Requested</Badge>
            </div>
            
            {mockExpense.status === "CLARIFICATION_REQUESTED" && (
              <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-sm text-yellow-200 mt-4">
                <strong>Action Required:</strong> Your manager has requested clarification on this report. Please review the history timeline below and edit your report if necessary.
                <div className="mt-3">
                  <Button asChild variant="secondary" size="sm">
                    <Link to={`/employee/expenses/${mockExpense.id}/edit`}>Edit Report</Link>
                  </Button>
                </div>
              </div>
            )}
          </header>

          <section className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/[0.06]">
              <h2 className="text-lg font-medium text-foreground">Line Items</h2>
              <span className="text-xl font-semibold tracking-tight text-accent-bright">{mockExpense.total}</span>
            </div>
            
            <div className="divide-y divide-white/[0.06]">
              {mockExpense.items.map(item => (
                <div key={item.id} className="py-4 flex justify-between">
                  <div>
                    <p className="font-medium text-foreground text-sm">{item.description}</p>
                    <p className="text-xs text-foreground-muted mt-1">{item.date} â€¢ {item.category}</p>
                  </div>
                  <div className="text-right font-medium">
                    {item.amount}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Timeline */}
        <div>
          <WorkflowTimeline />
        </div>

      </div>
    </div>
  )
}
