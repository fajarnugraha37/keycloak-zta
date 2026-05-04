import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"
import { FilterBar } from "../../../components/ui/FilterBar"

const mockUsers = [
  { id: "usr-1", name: "John Doe", email: "john@corp.com", department: "Engineering", role: "EMPLOYEE", status: "SYNCED" },
  { id: "usr-2", name: "Jane Smith", email: "jane@corp.com", department: "Sales", role: "MANAGER", status: "SYNCED" },
  { id: "usr-3", name: "Alice Bob", email: "alice@corp.com", department: "Finance", role: "FINANCE", status: "SYNCED" },
]

export default function UsersRoute() {
  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">Users Directory</h1>
        <p className="text-foreground-muted">Read-only view of users synchronized from Keycloak (IdP).</p>
      </header>
      
      <FilterBar />
      
      <DataGrid>
        <DataGridHeader>
          <DataGridCell isHeader>Name</DataGridCell>
          <DataGridCell isHeader>Email</DataGridCell>
          <DataGridCell isHeader>Department</DataGridCell>
          <DataGridCell isHeader>Primary Role</DataGridCell>
          <DataGridCell isHeader>Sync Status</DataGridCell>
        </DataGridHeader>
        <tbody>
          {mockUsers.map(user => (
            <DataGridRow key={user.id}>
              <DataGridCell className="font-medium text-foreground">{user.name}</DataGridCell>
              <DataGridCell className="text-foreground-muted">{user.email}</DataGridCell>
              <DataGridCell>{user.department}</DataGridCell>
              <DataGridCell>
                <Badge variant={user.role === 'EMPLOYEE' ? 'default' : 'outline'}>{user.role}</Badge>
              </DataGridCell>
              <DataGridCell>
                 <Badge variant="success" className="bg-green-500/10 text-green-400 border-green-500/20">{user.status}</Badge>
              </DataGridCell>
            </DataGridRow>
          ))}
        </tbody>
      </DataGrid>
      <div className="mt-4 flex justify-end">
        <p className="text-xs text-foreground-subtle italic">To modify users, please use the Keycloak Admin Console.</p>
      </div>
    </div>
  )
}
