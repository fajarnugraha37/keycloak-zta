import { Link } from "react-router"
import { MetricCard } from "../../../components/ui/MetricCard"
import { Button } from "../../../components/ui/Button"
import { Server, Users, Bell, Webhook, ArrowRight, ShieldCheck } from "lucide-react"

export function AdminMetricsGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8 auto-rows-[160px]">
      <MetricCard
        title="Active Users"
        value={1240}
        trend="Synced via Keycloak"
        trendDirection="neutral"
        icon={<Users size={20} />}
      />
      <MetricCard
        title="Webhooks / 24h"
        value={89}
        trend="1 Error Detected"
        trendDirection="down"
        icon={<Webhook size={20} className="text-red-400" />}
      />
      <MetricCard
        title="Mails Sent / 24h"
        value={412}
        trend="99.9% Delivery"
        trendDirection="up"
        icon={<Bell size={20} />}
      />
      <MetricCard
        title="System Status"
        value="100%"
        trend="All Services Online"
        trendDirection="up"
        icon={<Server size={20} className="text-green-400" />}
      />
    </div>
  )
}

export function SystemIntegrationsList() {
  const integrations = [
    { title: "Keycloak User Sync", status: "Healthy", lastRun: "10 mins ago", path: "/admin/users" },
    { title: "Payment Provider Webhooks", status: "1 Error", lastRun: "2 hrs ago", path: "/admin/webhooks", isError: true },
    { title: "SMTP Email Gateway", status: "Healthy", lastRun: "Just now", path: "/admin/notifications" },
    { title: "ACL Consistency Check", status: "Healthy", lastRun: "1 day ago", path: "/admin/permissions" },
  ]

  return (
    <section className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6">
      <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between bg-white/[0.02]">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">Integration Status</h3>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {integrations.map((item, idx) => (
            <div key={idx} className="p-4 px-6 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
              <div className="flex flex-col gap-1">
                <span className="font-medium text-foreground">{item.title}</span>
                <span className="text-xs text-foreground-muted">Last sync: {item.lastRun}</span>
              </div>
              <div className="flex items-center gap-6">
                {item.isError ? (
                  <span className="text-sm font-medium text-red-400">{item.status}</span>
                ) : (
                  <span className="text-sm font-medium text-green-400">{item.status}</span>
                )}
                <Button asChild variant="secondary" size="sm" className="h-8">
                   <Link to={item.path}>Manage</Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-[#0a0a0c] p-6 shadow-card flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">Quick Actions</h3>
        </div>
        
        <div className="flex flex-col gap-3">
          <Button asChild variant="primary" className="w-full justify-start group text-left px-4">
            <Link to="/admin/categories">
               <ShieldCheck size={16} className="mr-3 text-accent-bright" />
               Expense Categories
               <ArrowRight size={14} className="ml-auto opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </Link>
          </Button>
          <Button asChild variant="primary" className="w-full justify-start group text-left px-4">
            <Link to="/admin/currencies">
               <span className="mr-3 text-accent-bright font-serif font-bold w-4 text-center">$</span>
               Currencies
               <ArrowRight size={14} className="ml-auto opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
