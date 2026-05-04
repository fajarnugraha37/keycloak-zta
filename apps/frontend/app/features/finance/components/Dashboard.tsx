import { Link } from "react-router"
import { MetricCard } from "../../../components/ui/MetricCard"
import { ChartWidget } from "../components/ChartWidget"
import { Button } from "../../../components/ui/Button"
import { Banknote, AlertCircle, ArrowRight, TrendingUp } from "lucide-react"

// Mock Data
const metrics = {
  awaitingPayout: "$24,500.00",
  failedPayouts: 2,
  processedMtd: "$142,000.00"
}

const spendByDepartmentData = [
  { department: "Sales", spend: 45000 },
  { department: "Engineering", spend: 32000 },
  { department: "Marketing", spend: 28000 },
  { department: "HR & Ops", spend: 12000 },
  { department: "Exec", spend: 25000 },
]

export function FinanceMetricsGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-6 mb-8 auto-rows-[160px]">
      <MetricCard
        className="md:col-span-2"
        title="Awaiting Payout"
        value={metrics.awaitingPayout}
        trend="Requires processing"
        trendDirection="neutral"
        icon={<Banknote size={20} />}
      />
      <MetricCard
        className="md:col-span-2"
        title="Failed Payouts"
        value={metrics.failedPayouts}
        trend="Webhook errors detected"
        trendDirection={metrics.failedPayouts > 0 ? "down" : "neutral"}
        icon={<AlertCircle size={20} className={metrics.failedPayouts > 0 ? "text-red-400" : ""} />}
      />
      <MetricCard
        className="md:col-span-2"
        title="Processed (MTD)"
        value={metrics.processedMtd}
        trend="Total disbursements"
        trendDirection="up"
        icon={<TrendingUp size={20} />}
      />
    </div>
  )
}

export function FinanceDashboardContent() {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6">
      <ChartWidget 
        title="Spend by Department" 
        subtitle="Current Month to Date (Base Currency)"
        data={spendByDepartmentData} 
        dataKey="spend" 
        nameKey="department" 
      />

      <div className="rounded-2xl border border-white/[0.06] bg-[#0a0a0c] p-6 shadow-card flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">Action Center</h3>
        </div>
        
        <div className="flex flex-col gap-3 flex-1 justify-center">
          <Button asChild variant="primary" className="w-full justify-between group">
            <Link to="/finance/payouts">
               Process Payouts 
               <ArrowRight size={16} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </Link>
          </Button>
          <Button asChild variant="secondary" className="w-full justify-between">
            <Link to="/admin/webhooks">
               Audit Failed Webhooks
               <ArrowRight size={16} className="opacity-50" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
