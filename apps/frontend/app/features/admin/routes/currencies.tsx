import * as React from "react"
import { FilterBar } from "../../../components/ui/FilterBar"
import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"
import { MasterDataForm } from "../components/MasterDataForm"
import { Plus, Edit2 } from "lucide-react"
import { logger } from "../../../lib/logger"

const mockCurrencies = [
  { id: "USD", name: "US Dollar", baseExchangeRate: "1.0000", isActive: true },
  { id: "IDR", name: "Indonesian Rupiah", baseExchangeRate: "15500.0000", isActive: true },
  { id: "EUR", name: "Euro", baseExchangeRate: "0.9200", isActive: true },
]

export default function CurrenciesRoute() {
  const [selectedItem, setSelectedItem] = React.useState<any>(null)
  const [isCreating, setIsCreating] = React.useState(false)

  const handleSubmit = (data: any) => {
    // React Query Mutation logic here
    logger.info("Submitting currency", data)
    setSelectedItem(null)
    setIsCreating(false)
  }

  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out">
      <header className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">Supported Currencies</h1>
          <p className="text-foreground-muted">Manage currencies and base exchange rates for reporting.</p>
        </div>
        <Button variant="primary" onClick={() => { setIsCreating(true); setSelectedItem(null); }}>
          <Plus size={16} /> Add Currency
        </Button>
      </header>
      
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6 items-start">
        <div className="flex flex-col gap-6">
          <FilterBar />
          
          <DataGrid>
            <DataGridHeader>
              <DataGridCell isHeader>Code</DataGridCell>
              <DataGridCell isHeader>Name</DataGridCell>
              <DataGridCell isHeader>Base Exchange Rate</DataGridCell>
              <DataGridCell isHeader>Status</DataGridCell>
              <DataGridCell isHeader className="text-right">Action</DataGridCell>
            </DataGridHeader>
            <tbody>
              {mockCurrencies.map((item) => (
                <DataGridRow key={item.id} className={selectedItem?.id === item.id ? "bg-white/[0.04]" : ""}>
                  <DataGridCell className="font-bold text-foreground">{item.id}</DataGridCell>
                  <DataGridCell className="font-medium text-foreground">{item.name}</DataGridCell>
                  <DataGridCell className="font-mono text-sm text-foreground-muted">{item.baseExchangeRate}</DataGridCell>
                  <DataGridCell>
                    {item.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="outline">Inactive</Badge>}
                  </DataGridCell>
                  <DataGridCell className="text-right">
                     <Button variant="ghost" size="icon" onClick={() => { setSelectedItem(item); setIsCreating(false); }} className="text-foreground-muted hover:text-accent-bright">
                       <Edit2 size={16} />
                     </Button>
                  </DataGridCell>
                </DataGridRow>
              ))}
            </tbody>
          </DataGrid>
        </div>

        {/* Right Pane Form */}
        <div className="sticky top-24">
          {(isCreating || selectedItem) ? (
            <MasterDataForm 
              key={selectedItem?.id || 'new'}
              title={isCreating ? "New Currency" : "Edit Currency"}
              initialData={selectedItem}
              isSubmitting={false}
              onSubmit={handleSubmit}
              onCancel={() => { setIsCreating(false); setSelectedItem(null); }}
              fields={[
                { name: 'id', label: 'Currency Code (e.g. GBP)', type: 'text' },
                { name: 'name', label: 'Currency Name', type: 'text' },
                { name: 'baseExchangeRate', label: 'Exchange Rate to Base (USD)', type: 'text', placeholder: '1.0000' },
                { name: 'isActive', label: 'Is Active', type: 'toggle' }
              ]}
            />
          ) : (
            <div className="h-[300px] flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.01] text-foreground-muted p-8 text-center">
              <p className="text-sm">Select a currency to edit or create a new one.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
