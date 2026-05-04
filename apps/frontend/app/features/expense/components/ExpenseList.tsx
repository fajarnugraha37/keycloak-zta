import { Link } from "react-router"
import { FilterBar } from "../../../components/ui/FilterBar"
import { PaginationControls } from "../../../components/ui/PaginationControls"
import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"
import { Eye, Edit2, Trash2 } from "lucide-react"

const mockData = [
  { id: "EXP-104", title: "Client Dinner - Q3", status: "SUBMITTED", amount: "$320.00", date: "2026-05-04" },
  { id: "EXP-103", title: "Flight to Tokyo", status: "APPROVED", amount: "$1,200.00", date: "2026-05-03" },
  { id: "EXP-102", title: "Office Supplies", status: "REJECTED", amount: "$45.00", date: "2026-05-01" },
  { id: "EXP-101", title: "Q2 Software Subs", status: "DRAFT", amount: "$500.00", date: "2026-04-28" },
]

function getStatusBadge(status: string) {
  switch (status) {
    case 'APPROVED': return <Badge variant="success">Approved</Badge>
    case 'PAID': return <Badge variant="success">Paid</Badge>
    case 'REJECTED': return <Badge variant="danger">Rejected</Badge>
    case 'SUBMITTED': return <Badge variant="warning">Pending</Badge>
    case 'DRAFT': return <Badge variant="default">Draft</Badge>
    default: return <Badge variant="outline">{status}</Badge>
  }
}

export function ExpenseList() {
  return (
    <div className="w-full animate-in fade-in duration-600 ease-expo-out">
      <FilterBar />
      
      <DataGrid>
        <DataGridHeader>
          <DataGridCell isHeader>ID</DataGridCell>
          <DataGridCell isHeader>Title</DataGridCell>
          <DataGridCell isHeader>Date</DataGridCell>
          <DataGridCell isHeader>Amount</DataGridCell>
          <DataGridCell isHeader>Status</DataGridCell>
          <DataGridCell isHeader className="text-right">Actions</DataGridCell>
        </DataGridHeader>
        <tbody>
          {mockData.map((item) => (
            <DataGridRow key={item.id}>
              <DataGridCell className="font-mono text-xs text-foreground-muted">{item.id}</DataGridCell>
              <DataGridCell className="font-medium text-foreground">{item.title}</DataGridCell>
              <DataGridCell className="text-foreground-muted">{item.date}</DataGridCell>
              <DataGridCell>{item.amount}</DataGridCell>
              <DataGridCell>{getStatusBadge(item.status)}</DataGridCell>
              <DataGridCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  {item.status === "DRAFT" && (
                    <>
                      <Button asChild variant="ghost" size="icon" className="h-8 w-8 text-foreground-muted hover:text-accent-bright">
                        <Link to={`/employee/expenses/${item.id}/edit`}>
                          <Edit2 size={14} />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-foreground-muted hover:text-red-400">
                        <Trash2 size={14} />
                      </Button>
                    </>
                  )}
                  <Button asChild variant="secondary" size="sm" className="h-8 text-xs">
                    <Link to={`/employee/expenses/${item.id}`}>
                      <Eye size={14} className="mr-1" /> View
                    </Link>
                  </Button>
                </div>
              </DataGridCell>
            </DataGridRow>
          ))}
        </tbody>
      </DataGrid>
      
      <PaginationControls />
    </div>
  )
}
