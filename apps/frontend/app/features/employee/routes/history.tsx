import { FilterBar } from "../../../components/ui/FilterBar"
import { PaginationControls } from "../../../components/ui/PaginationControls"
import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"

const mockHistory = [
  { id: "EXP-099", title: "Monthly Subs", status: "PAID", amount: "$50.00", date: "2026-04-01" },
  { id: "EXP-098", title: "Team Lunch", status: "APPROVED", amount: "$150.00", date: "2026-03-25" },
]

export default function EmployeeHistoryRoute() {
  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">History</h1>
        <p className="text-foreground-muted">Past approved and paid expenses.</p>
      </header>
      
      <FilterBar />
      
      <DataGrid>
        <DataGridHeader>
          <DataGridCell isHeader>ID</DataGridCell>
          <DataGridCell isHeader>Title</DataGridCell>
          <DataGridCell isHeader>Date</DataGridCell>
          <DataGridCell isHeader>Amount</DataGridCell>
          <DataGridCell isHeader>Status</DataGridCell>
        </DataGridHeader>
        <tbody>
          {mockHistory.map(item => (
            <DataGridRow key={item.id}>
              <DataGridCell className="font-mono text-xs text-foreground-muted">{item.id}</DataGridCell>
              <DataGridCell className="font-medium text-foreground">{item.title}</DataGridCell>
              <DataGridCell className="text-foreground-muted">{item.date}</DataGridCell>
              <DataGridCell>{item.amount}</DataGridCell>
              <DataGridCell>
                 <Badge variant="success">{item.status}</Badge>
              </DataGridCell>
            </DataGridRow>
          ))}
        </tbody>
      </DataGrid>
      
      <PaginationControls />
    </div>
  )
}
