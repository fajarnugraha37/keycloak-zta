import { Link } from "react-router"
import { FilterBar } from "../../../components/ui/FilterBar"
import { PaginationControls } from "../../../components/ui/PaginationControls"
import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"

const mockQueue = [
  { id: "EXP-110", employee: "Sarah Connor", title: "Travel to HQ", amount: "$120.00", date: "2026-04-30", violation: false },
  { id: "EXP-109", employee: "Mike Ross", title: "Client Dinner", amount: "$850.00", date: "2026-05-01", violation: true },
  { id: "EXP-108", employee: "John Doe", title: "Mouse replacement", amount: "$35.00", date: "2026-05-02", violation: false },
]

export default function ApprovalQueueRoute() {
  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">
          Pending Approvals
        </h1>
        <p className="text-foreground-muted">
          Review and authorize expense reports submitted by your team.
        </p>
      </header>
      
      <FilterBar />
      
      <DataGrid>
        <DataGridHeader>
          <DataGridCell isHeader>ID</DataGridCell>
          <DataGridCell isHeader>Employee</DataGridCell>
          <DataGridCell isHeader>Title</DataGridCell>
          <DataGridCell isHeader>Amount</DataGridCell>
          <DataGridCell isHeader>Flags</DataGridCell>
          <DataGridCell isHeader className="text-right">Action</DataGridCell>
        </DataGridHeader>
        <tbody>
          {mockQueue.map((item) => (
            <DataGridRow key={item.id}>
              <DataGridCell className="font-mono text-xs text-foreground-muted">{item.id}</DataGridCell>
              <DataGridCell className="font-medium text-foreground">{item.employee}</DataGridCell>
              <DataGridCell className="text-foreground-muted">{item.title}</DataGridCell>
              <DataGridCell>{item.amount}</DataGridCell>
              <DataGridCell>
                 {item.violation ? <Badge variant="danger">Policy Flag</Badge> : <span className="text-foreground-subtle">-</span>}
              </DataGridCell>
              <DataGridCell className="text-right">
                 <Button asChild variant="secondary" size="sm">
                   <Link to={`/manager/approvals/${item.id}`}>Review</Link>
                 </Button>
              </DataGridCell>
            </DataGridRow>
          ))}
          {mockQueue.length === 0 && (
            <DataGridRow>
              <DataGridCell colSpan={6} className="text-center py-8 text-foreground-muted">
                Queue is empty.
              </DataGridCell>
            </DataGridRow>
          )}
        </tbody>
      </DataGrid>
      
      <PaginationControls />
    </div>
  )
}
