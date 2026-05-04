import * as React from "react"
import { useExpenseWizardStore } from "../stores/useExpenseWizardStore"
import { Button } from "../../../components/ui/Button"
import { FormField } from "../../../components/ui/FormField"
import { Input } from "../../../components/ui/Input"
import { Textarea } from "../../../components/ui/Textarea"
import { Plus, Trash2, UploadCloud } from "lucide-react"

// Mock Reference Data
const CATEGORIES = [
  { id: "cat-meal", name: "Meals & Entertainment" },
  { id: "cat-travel", name: "Travel & Flight" },
  { id: "cat-hotel", name: "Accommodation" },
  { id: "cat-supplies", name: "Office Supplies" },
]

const CURRENCIES = [
  { id: "USD", name: "USD - US Dollar" },
  { id: "IDR", name: "IDR - Indonesian Rupiah" },
  { id: "EUR", name: "EUR - Euro" },
]

export function ExpenseLineItemManager() {
  const { lineItems, addLineItem, removeLineItem, setStep } = useExpenseWizardStore()
  const [showModal, setShowModal] = React.useState(false)

  // Local Form State for Modal
  const [categoryId, setCategoryId] = React.useState("")
  const [date, setDate] = React.useState("")
  const [amount, setAmount] = React.useState("")
  const [currencyId, setCurrencyId] = React.useState("USD")
  const [description, setDescription] = React.useState("")
  const [isUploading, setIsUploading] = React.useState(false)
  const [receiptUrlKey, setReceiptUrlKey] = React.useState("")

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (!categoryId || !date || !amount || !currencyId) return
    
    addLineItem({ categoryId, date, amount, currencyId, description, receiptUrlKey })
    
    // Reset Form
    setCategoryId("")
    setDate("")
    setAmount("")
    setDescription("")
    setReceiptUrlKey("")
    setShowModal(false)
  }

  const simulateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return
    setIsUploading(true)
    // ZTA Requirement: In real app, this file is POSTed to the backend
    // where it is proxy-streamed to MinIO. The backend returns a receipt_url_key.
    setTimeout(() => {
      setReceiptUrlKey(`receipt-${crypto.randomUUID()}.pdf`)
      setIsUploading(false)
    }, 1500)
  }

  return (
    <div className="animate-in fade-in duration-500 ease-expo-out space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Line Items</h2>
          <p className="text-sm text-foreground-muted">Add all receipts related to this report.</p>
        </div>
        <Button variant="secondary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Add Item
        </Button>
      </div>

      {lineItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.02] p-12 text-center flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full bg-white/[0.05] flex items-center justify-center text-foreground-muted">
            <FileIcon />
          </div>
          <p className="text-foreground-muted">No items added yet. Click "Add Item" to start.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {lineItems.map(item => (
            <div key={item.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 group hover:bg-white/[0.05] transition-colors">
              <div className="flex flex-col gap-1">
                <span className="font-medium text-foreground">{CATEGORIES.find(c => c.id === item.categoryId)?.name}</span>
                <span className="text-sm text-foreground-muted">{item.date} • {item.description}</span>
                {item.receiptUrlKey && <span className="text-xs text-accent-bright">Receipt Attached</span>}
              </div>
              <div className="flex items-center gap-6">
                <span className="text-lg font-semibold tracking-tight">{item.currencyId} {item.amount}</span>
                <Button variant="ghost" size="icon" onClick={() => removeLineItem(item.id)} className="text-foreground-muted hover:text-red-400 opacity-0 group-hover:opacity-100">
                  <Trash2 size={16} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-between pt-6 border-t border-white/[0.06]">
        <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
        <Button variant="primary" onClick={() => setStep(3)} disabled={lineItems.length === 0}>
          Review & Submit
        </Button>
      </div>

      {/* Basic Modal implementation (in real app, use Dialog from Radix/Headless UI) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl border border-white/[0.1] bg-[#050506] p-6 shadow-2xl">
            <h3 className="text-lg font-semibold mb-6">Add Line Item</h3>
            <form onSubmit={handleAddItem} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Category" required>
                  <select className="flex h-10 w-full rounded-lg border border-white/10 bg-[#0F0F12] px-3 py-2 text-sm text-gray-100" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
                    <option value="" disabled>Select category</option>
                    {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </FormField>
                <FormField label="Date" required>
                  <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                </FormField>
              </div>

              {/* CurrencyInput Molecule substitute */}
              <div className="grid grid-cols-[1fr_2fr] gap-4">
                <FormField label="Currency" required>
                   <select className="flex h-10 w-full rounded-lg border border-white/10 bg-[#0F0F12] px-3 py-2 text-sm text-gray-100" value={currencyId} onChange={(e) => setCurrencyId(e.target.value)} required>
                    {CURRENCIES.map(c => <option key={c.id} value={c.id}>{c.id}</option>)}
                  </select>
                </FormField>
                <FormField label="Amount" required>
                  <Input type="number" step="0.01" min="0" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                </FormField>
              </div>

              <FormField label="Description">
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Business context..." className="min-h-[60px]" />
              </FormField>

              <FormField label="Receipt (Secure Proxy Upload)">
                <div className="flex items-center gap-4">
                  <Input type="file" className="flex-1" onChange={simulateUpload} disabled={isUploading} accept="image/*,application/pdf" />
                  {isUploading && <span className="text-sm text-accent animate-pulse">Uploading securely...</span>}
                  {!isUploading && receiptUrlKey && <span className="text-sm text-green-400">Uploaded</span>}
                </div>
                <span className="text-xs text-foreground-muted mt-1">Files are streamed via backend to MinIO to prevent malware.</span>
              </FormField>

              <div className="flex justify-end gap-3 pt-6">
                <Button type="button" variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" disabled={isUploading}>Add Item</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function FileIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
  )
}
