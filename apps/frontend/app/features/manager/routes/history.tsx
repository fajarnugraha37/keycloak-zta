import { FilterBar } from "../../../components/ui/FilterBar"
import { PaginationControls } from "../../../components/ui/PaginationControls"
import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"

const mockHistory = [
  { id: "EXP-098", employee: "John Doe", title: "Team Lunch", status: "APPROVED", amount: "$150.00", date: "2026-03-25" },
  { id: "EXP-095", employee: "Sarah Connor", title: "Monitor", status: "REJECTED", amount: "$100.00", date: "2026-03-20" },
]

function getStatusBadge(status: string) {
  switch (status) {
    case 'APPROVED': return <Badge variant="success">Approved</Badge>
    case 'REJECTED': return <Badge variant="danger">Rejected</Badge>
    default: return <Badge variant="outline">{status}</Badge>
  }
}

export default function ManagerHistoryRoute() {
  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">Approval History</h1>
        <p className="text-foreground-muted">Log of all expense reports you have processed.</p>
      </header>
      
      <FilterBar />
      
      <DataGrid>
        <DataGridHeader>
          <DataGridCell isHeader>ID</DataGridCell>
          <DataGridCell isHeader>Employee</DataGridCell>
          <DataGridCell isHeader>Title</DataGridCell>
          <DataGridCell isHeader>Amount</DataGridCell>
          <DataGridCell isHeader>Status</DataGridCell>
          <DataGridCell isHeader>Date Processed</DataGridCell>
        </DataGridHeader>
        <tbody>
          {mockHistory.map(item => (
            <DataGridRow key={item.id}>
              <DataGridCell className="font-mono text-xs text-foreground-muted">{item.id}</DataGridCell>
              <DataGridCell className="font-medium text-foreground">{item.employee}</DataGridCell>
              <DataGridCell className="text-foreground-muted">{item.title}</DataGridCell>
              <DataGridCell>{item.amount}</DataGridCell>
              <DataGridCell>{getStatusBadge(item.status)}</DataGridCell>
              <DataGridCell className="text-foreground-muted">{item.date}</DataGridCell>
            </DataGridRow>
          ))}
        </tbody>
      </DataGrid>
      
      <PaginationControls />
    </div>
  )
}
