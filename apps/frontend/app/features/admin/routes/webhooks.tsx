import * as React from "react"
import { FilterBar } from "../../../components/ui/FilterBar"
import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"
import { RefreshCw, Code2 } from "lucide-react"

const mockWebhooks = [
  { id: "WH-1020", provider: "Stripe", event: "payout.failed", status: "ERROR", receivedAt: "10 mins ago" },
  { id: "WH-1019", provider: "Stripe", event: "payout.paid", status: "PROCESSED", receivedAt: "2 hrs ago" },
  { id: "WH-1018", provider: "Adyen", event: "transfer.success", status: "PROCESSED", receivedAt: "5 hrs ago" },
]

export default function WebhooksRoute() {
  const [expandedRow, setExpandedRow] = React.useState<string | null>("WH-1020")

  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">Webhook Audit Log</h1>
        <p className="text-foreground-muted">Monitor and replay asynchronous events from external payment providers.</p>
      </header>
      
      <FilterBar />
      
      <DataGrid>
        <DataGridHeader>
          <DataGridCell isHeader>Event ID</DataGridCell>
          <DataGridCell isHeader>Provider</DataGridCell>
          <DataGridCell isHeader>Event Type</DataGridCell>
          <DataGridCell isHeader>Received At</DataGridCell>
          <DataGridCell isHeader>Status</DataGridCell>
          <DataGridCell isHeader className="text-right">Actions</DataGridCell>
        </DataGridHeader>
        <tbody>
          {mockWebhooks.map(hook => (
            <React.Fragment key={hook.id}>
              <DataGridRow className={expandedRow === hook.id ? "bg-white/[0.02] border-b-0" : ""}>
                <DataGridCell className="font-mono text-xs text-foreground-muted">{hook.id}</DataGridCell>
                <DataGridCell className="font-medium text-foreground">{hook.provider}</DataGridCell>
                <DataGridCell className="font-mono text-xs">{hook.event}</DataGridCell>
                <DataGridCell className="text-foreground-muted">{hook.receivedAt}</DataGridCell>
                <DataGridCell>
                   {hook.status === "ERROR" ? <Badge variant="danger">Error</Badge> : <Badge variant="success">Processed</Badge>}
                </DataGridCell>
                <DataGridCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    {hook.status === "ERROR" && (
                      <Button variant="secondary" size="sm" className="h-8">
                        <RefreshCw size={14} className="mr-1" /> Replay
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-foreground-muted" onClick={() => setExpandedRow(expandedRow === hook.id ? null : hook.id)}>
                      <Code2 size={16} />
                    </Button>
                  </div>
                </DataGridCell>
              </DataGridRow>
              
              {/* Expandable Payload Row */}
              {expandedRow === hook.id && (
                <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                  <td colSpan={6} className="p-0">
                    <div className="px-6 pb-6 pt-2 animate-in slide-in-from-top-2 duration-200">
                      <div className="rounded-lg bg-[#050506] border border-white/10 p-4 font-mono text-xs text-foreground-subtle overflow-x-auto shadow-inner-highlight">
                        {hook.status === "ERROR" && (
                          <div className="mb-4 pb-4 border-b border-white/10">
                            <span className="text-red-400 font-bold block mb-1">Error Details:</span>
                            Failed to acquire optimistic lock during Expense Status transition. Idempotency key verified.
                          </div>
                        )}
                        <span className="text-accent-bright font-bold block mb-2">Raw JSON Payload:</span>
                        <pre>
{`{
  "id": "evt_3M1x",
  "object": "event",
  "api_version": "2022-11-15",
  "created": 1677612345,
  "data": {
    "object": {
      "id": "po_1M1x",
      "object": "payout",
      "amount": 345000,
      "currency": "usd",
      "metadata": {
        "expense_id": "EXP-115"
      },
      "status": "${hook.event.includes('failed') ? 'failed' : 'paid'}"
    }
  },
  "type": "${hook.event}"
}`}
                        </pre>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </DataGrid>
    </div>
  )
}
