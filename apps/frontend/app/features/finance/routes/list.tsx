import { Link } from "react-router"
import { FilterBar } from "../../../components/ui/FilterBar"
import { PaginationControls } from "../../../components/ui/PaginationControls"
import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"

const mockPayouts = [
  { id: "EXP-115", submitter: "John Doe", dept: "Engineering", amount: "$3,450.00", approvedDate: "2026-05-04", status: "APPROVED" },
  { id: "EXP-112", submitter: "Sarah Connor", dept: "Sales", amount: "$1,200.00", approvedDate: "2026-05-03", status: "PARTIALLY_APPROVED" },
  { id: "EXP-100", submitter: "Mike Ross", dept: "Marketing", amount: "$8,500.00", approvedDate: "2026-05-01", status: "PAYMENT_FAILED" },
]

export default function PayoutQueueRoute() {
  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">
          Pending Payouts
        </h1>
        <p className="text-foreground-muted">
          Expense reports that have passed managerial approval and are ready for disbursement.
        </p>
      </header>
      
      <FilterBar />
      
      <DataGrid>
        <DataGridHeader>
          <DataGridCell isHeader>ID</DataGridCell>
          <DataGridCell isHeader>Submitter</DataGridCell>
          <DataGridCell isHeader>Department</DataGridCell>
          <DataGridCell isHeader>Base Amount</DataGridCell>
          <DataGridCell isHeader>Status</DataGridCell>
          <DataGridCell isHeader className="text-right">Action</DataGridCell>
        </DataGridHeader>
        <tbody>
          {mockPayouts.map((item) => (
            <DataGridRow key={item.id}>
              <DataGridCell className="font-mono text-xs text-foreground-muted">{item.id}</DataGridCell>
              <DataGridCell className="font-medium text-foreground">{item.submitter}</DataGridCell>
              <DataGridCell className="text-foreground-muted">{item.dept}</DataGridCell>
              <DataGridCell className="font-medium">{item.amount}</DataGridCell>
              <DataGridCell>
                 {item.status === "PAYMENT_FAILED" ? (
                   <Badge variant="danger">Failed</Badge>
                 ) : item.status === "PARTIALLY_APPROVED" ? (
                   <Badge variant="warning">Partial</Badge>
                 ) : (
                   <Badge variant="success">Approved</Badge>
                 )}
              </DataGridCell>
              <DataGridCell className="text-right">
                 <Button asChild variant={item.status === "PAYMENT_FAILED" ? "danger" : "secondary"} size="sm">
                   <Link to={`/finance/payouts/${item.id}`}>
                     {item.status === "PAYMENT_FAILED" ? "Review Error" : "Process"}
                   </Link>
                 </Button>
              </DataGridCell>
            </DataGridRow>
          ))}
        </tbody>
      </DataGrid>
      
      <PaginationControls />
    </div>
  )
}
