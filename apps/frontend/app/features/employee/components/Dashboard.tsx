import { Link } from "react-router"
import { MetricCard } from "../../../components/ui/MetricCard"
import { Button } from "../../../components/ui/Button"
import { Badge } from "../../../components/ui/Badge"
import { FileText, Clock, XCircle, CheckCircle, Plus } from "lucide-react"

// Mock Data representing Server State (React Query hook replacement for now)
const metrics = {
  drafts: 2,
  pending: 5,
  rejected: 1,
  paid: "$4,250.00"
}

const recentActivity = [
  { id: "EXP-104", title: "Client Dinner - Q3", status: "SUBMITTED", amount: "$320.00", date: "2 hrs ago" },
  { id: "EXP-103", title: "Flight to Tokyo", status: "APPROVED", amount: "$1,200.00", date: "Yesterday" },
  { id: "EXP-102", title: "Office Supplies", status: "REJECTED", amount: "$45.00", date: "3 days ago" },
  { id: "EXP-101", title: "Q2 Software Subs", status: "PAID", amount: "$500.00", date: "Last week" },
]

function getStatusBadge(status: string) {
  switch (status) {
    case 'APPROVED': return <Badge variant="success">Approved</Badge>
    case 'PAID': return <Badge variant="success">Paid</Badge>
    case 'REJECTED': return <Badge variant="danger">Rejected</Badge>
    case 'SUBMITTED': return <Badge variant="warning">Pending</Badge>
    default: return <Badge variant="outline">{status}</Badge>
  }
}

export function DashboardMetricsGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-6 mb-12 auto-rows-[160px]">
      
      {/* Asymmetric Bento Grid Items */}
      <MetricCard
        className="md:col-span-4"
        title="Total Paid (MTD)"
        value={metrics.paid}
        trend="+12% vs last month"
        trendDirection="up"
        icon={<CheckCircle size={20} />}
      />
      
      <MetricCard
        className="md:col-span-2"
        title="Drafts"
        value={metrics.drafts}
        icon={<FileText size={20} />}
      />
      
      <MetricCard
        className="md:col-span-3"
        title="Pending Approval"
        value={metrics.pending}
        trend="Requires your manager's action"
        trendDirection="neutral"
        icon={<Clock size={20} />}
      />
      
      <MetricCard
        className="md:col-span-3"
        title="Rejected"
        value={metrics.rejected}
        trend="Action required"
        trendDirection="down"
        icon={<XCircle size={20} />}
      />

    </div>
  )
}

export function RecentActivityList() {
  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Recent Activity</h2>
        <Button asChild variant="primary" className="shadow-accent-glow">
          <Link to="/employee/expenses/new">
            <Plus size={16} />
            New Expense
          </Link>
        </Button>
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent overflow-hidden">
        <div className="divide-y divide-white/[0.06]">
          {recentActivity.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
              <div className="flex flex-col gap-1">
                <Link to={`/employee/expenses/${item.id}`} className="text-sm font-medium text-foreground hover:text-accent-bright transition-colors">
                  {item.title}
                </Link>
                <span className="text-xs text-foreground-muted">{item.id} • {item.date}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-foreground">{item.amount}</span>
                <div className="w-24 text-right">
                  {getStatusBadge(item.status)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
