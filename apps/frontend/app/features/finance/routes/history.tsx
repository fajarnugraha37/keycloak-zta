import { FilterBar } from "../../../components/ui/FilterBar"
import { PaginationControls } from "../../../components/ui/PaginationControls"
import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"

const mockHistory = [
  { id: "EXP-098", employee: "John Doe", amount: "$150.00", status: "PAID", dateProcessed: "2026-03-26", ref: "WEBHOOK_778" },
  { id: "EXP-090", employee: "Sarah Connor", amount: "$3,200.00", status: "PAYMENT_FAILED", dateProcessed: "2026-03-20", ref: "WEBHOOK_702" },
]

export default function FinanceHistoryRoute() {
  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">Disbursement Ledger</h1>
        <p className="text-foreground-muted">Historical record of all paid and failed transactions.</p>
      </header>
      
      <FilterBar />
      
      <DataGrid>
        <DataGridHeader>
          <DataGridCell isHeader>ID</DataGridCell>
          <DataGridCell isHeader>Employee</DataGridCell>
          <DataGridCell isHeader>Amount</DataGridCell>
          <DataGridCell isHeader>Status</DataGridCell>
          <DataGridCell isHeader>Date Processed</DataGridCell>
          <DataGridCell isHeader>Payment Ref</DataGridCell>
        </DataGridHeader>
        <tbody>
          {mockHistory.map(item => (
            <DataGridRow key={item.id}>
              <DataGridCell className="font-mono text-xs text-foreground-muted">{item.id}</DataGridCell>
              <DataGridCell className="font-medium text-foreground">{item.employee}</DataGridCell>
              <DataGridCell>{item.amount}</DataGridCell>
              <DataGridCell>
                {item.status === "PAID" ? <Badge variant="success">Paid</Badge> : <Badge variant="danger">Failed</Badge>}
              </DataGridCell>
              <DataGridCell className="text-foreground-muted">{item.dateProcessed}</DataGridCell>
              <DataGridCell className="font-mono text-xs text-foreground-subtle">{item.ref}</DataGridCell>
            </DataGridRow>
          ))}
        </tbody>
      </DataGrid>
      
      <PaginationControls />
    </div>
  )
}
