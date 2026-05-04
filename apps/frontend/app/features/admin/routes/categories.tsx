import * as React from "react"
import { FilterBar } from "../../../components/ui/FilterBar"
import { DataGrid, DataGridHeader, DataGridRow, DataGridCell } from "../../../components/ui/DataGrid"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"
import { MasterDataForm } from "../components/MasterDataForm"
import { Plus, Edit2 } from "lucide-react"
import { logger } from "../../../lib/logger"

const mockCategories = [
  { id: "cat-meal", name: "Meals & Entertainment", softLimit: "500", limitCurrency: "USD", isActive: true },
  { id: "cat-travel", name: "Travel & Flight", softLimit: "2000", limitCurrency: "USD", isActive: true },
  { id: "cat-office", name: "Office Supplies", softLimit: "150", limitCurrency: "USD", isActive: false },
]

export default function CategoriesRoute() {
  const [selectedItem, setSelectedItem] = React.useState<any>(null)
  const [isCreating, setIsCreating] = React.useState(false)

  const handleSubmit = (data: any) => {
    // React Query Mutation logic here
    logger.info("Submitting category", data)
    setSelectedItem(null)
    setIsCreating(false)
  }

  return (
    <div className="pb-24 animate-in fade-in duration-600 ease-expo-out">
      <header className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">Expense Categories</h1>
          <p className="text-foreground-muted">Manage categories and their soft limits.</p>
        </div>
        <Button variant="primary" onClick={() => { setIsCreating(true); setSelectedItem(null); }}>
          <Plus size={16} /> Add Category
        </Button>
      </header>
      
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6 items-start">
        <div className="flex flex-col gap-6">
          <FilterBar />
          
          <DataGrid>
            <DataGridHeader>
              <DataGridCell isHeader>Name</DataGridCell>
              <DataGridCell isHeader>Soft Limit</DataGridCell>
              <DataGridCell isHeader>Status</DataGridCell>
              <DataGridCell isHeader className="text-right">Action</DataGridCell>
            </DataGridHeader>
            <tbody>
              {mockCategories.map((item) => (
                <DataGridRow key={item.id} className={selectedItem?.id === item.id ? "bg-white/[0.04]" : ""}>
                  <DataGridCell className="font-medium text-foreground">{item.name}</DataGridCell>
                  <DataGridCell className="text-foreground-muted">{item.softLimit} {item.limitCurrency}</DataGridCell>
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
              title={isCreating ? "New Category" : "Edit Category"}
              initialData={selectedItem}
              isSubmitting={false}
              onSubmit={handleSubmit}
              onCancel={() => { setIsCreating(false); setSelectedItem(null); }}
              fields={[
                { name: 'name', label: 'Category Name', type: 'text', placeholder: 'e.g. Software Subscriptions' },
                { name: 'softLimit', label: 'Soft Limit Amount', type: 'number', placeholder: '0.00' },
                { name: 'limitCurrency', label: 'Limit Currency', type: 'select', options: [{label: 'USD', value: 'USD'}, {label: 'IDR', value: 'IDR'}] },
                { name: 'isActive', label: 'Is Active', type: 'toggle' }
              ]}
            />
          ) : (
            <div className="h-[300px] flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.01] text-foreground-muted p-8 text-center">
              <p className="text-sm">Select a category to edit or create a new one.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
