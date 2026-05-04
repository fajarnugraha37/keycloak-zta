import { Link } from "react-router"
import { MetricCard } from "../../../components/ui/MetricCard"
import { Button } from "../../../components/ui/Button"
import { Badge } from "../../../components/ui/Badge"
import { Clock, AlertTriangle, ArrowRight, DollarSign } from "lucide-react"

// Mock Data
const metrics = {
  pendingCount: 12,
  pendingAmount: "$5,430.00",
  budgetUsed: "78%",
  violations: 3
}

const quickApprovals = [
  { id: "EXP-110", employee: "Sarah Connor", amount: "$120.00", date: "4 days ago", hasViolation: false },
  { id: "EXP-109", employee: "Mike Ross", amount: "$850.00", date: "3 days ago", hasViolation: true },
  { id: "EXP-108", employee: "John Doe", amount: "$35.00", date: "2 days ago", hasViolation: false },
]

export function ManagerMetricsGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-6 mb-12 auto-rows-[160px]">
      <MetricCard
        className="md:col-span-3"
        title="Pending Approvals"
        value={metrics.pendingCount}
        trend={`${metrics.pendingAmount} total value`}
        trendDirection="neutral"
        icon={<Clock size={20} />}
      />
      <MetricCard
        className="md:col-span-3"
        title="Budget Utilized (MTD)"
        value={metrics.budgetUsed}
        trend="Within normal range"
        trendDirection="up"
        icon={<DollarSign size={20} />}
      />
      <MetricCard
        className="md:col-span-6"
        title="Policy Violations"
        value={metrics.violations}
        trend="Requires careful review"
        trendDirection="down"
        icon={<AlertTriangle size={20} />}
      />
    </div>
  )
}

export function QuickApproveList() {
  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Action Required (Oldest)</h2>
        <Button asChild variant="ghost" className="text-foreground-muted">
          <Link to="/manager/approvals">
            View All Queue <ArrowRight size={16} className="ml-1" />
          </Link>
        </Button>
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent overflow-hidden">
        <div className="divide-y divide-white/[0.06]">
          {quickApprovals.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">{item.employee}</span>
                  {item.hasViolation && <Badge variant="danger" className="text-[10px] px-1.5 py-0">Violation</Badge>}
                </div>
                <span className="text-xs text-foreground-muted">{item.id} • Submitted {item.date}</span>
              </div>
              <div className="flex items-center gap-6">
                <span className="text-sm font-medium text-foreground">{item.amount}</span>
                <Button asChild variant="secondary" size="sm">
                   <Link to={`/manager/approvals/${item.id}`}>Review</Link>
                </Button>
              </div>
            </div>
          ))}
          {quickApprovals.length === 0 && (
             <div className="p-8 text-center text-foreground-muted">No pending approvals!</div>
          )}
        </div>
      </div>
    </section>
  )
}
