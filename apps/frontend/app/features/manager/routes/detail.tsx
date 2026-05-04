import * as React from "react"
import { useParams, Link, useNavigate } from "react-router"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"
import { ApprovalLineItemList } from "../components/ApprovalLineItemList"
import { ReceiptPreviewer } from "../components/ReceiptPreviewer"
import { ApprovalActionBar } from "../components/ApprovalActionBar"
import { ArrowLeft } from "lucide-react"
import { useGlobalStore } from "../../../stores/useGlobalStore"

// Mock data (replace with React Query)
const mockExpense = {
  id: "EXP-109",
  employee: "Mike Ross",
  title: "Client Dinner & Taxi",
  department: "Sales & Marketing",
  status: "SUBMITTED",
  total: "$850.00",
  items: [
    { id: "i1", category: "Meals", date: "2026-05-01", amount: "$800.00", description: "Steakhouse with Wayne Corp.", isPolicyViolation: true, violationReason: "Exceeds $500 limit for Meals.", receiptUrlKey: "url-1" },
    { id: "i2", category: "Travel", date: "2026-05-01", amount: "$50.00", description: "Taxi to hotel", isPolicyViolation: false, receiptUrlKey: "url-2" }
  ]
}

export default function ManagerApprovalDetailRoute() {
  const { id } = useParams()
  const navigate = useNavigate()
  const addToast = useGlobalStore(state => state.addToast)
  
  const [activeReceiptKey, setActiveReceiptKey] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [hasPartialDecisions, setHasPartialDecisions] = React.useState(false)

  // In real app, this would be derived from the ApprovalLineItemList state via a callback
  // Here we mock the detection of partial approvals for the Action Bar UI.
  const handleMockPartialDetection = () => {
    setHasPartialDecisions(!hasPartialDecisions)
  }

  const handleAction = (actionName: string) => {
    setIsSubmitting(true)
    setTimeout(() => {
      setIsSubmitting(false)
      addToast({ type: "success", title: "Action Successful", message: `Expense report has been ${actionName}.` })
      navigate("/manager/approvals")
    }, 1000)
  }

  return (
    <div className="pb-32 animate-in fade-in duration-600 ease-expo-out max-w-7xl mx-auto">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm" className="text-foreground-muted -ml-3">
          <Link to="/manager/approvals">
            <ArrowLeft size={16} className="mr-1" /> Back to Queue
          </Link>
        </Button>
      </div>

      {/* Header Molecule */}
      <header className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-8 pb-6 border-b border-white/[0.06]">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground mb-2">
            {mockExpense.title}
          </h1>
          <p className="text-sm text-foreground-muted">
            Submitted by <strong className="text-foreground">{mockExpense.employee}</strong> â€¢ {mockExpense.department}
          </p>
        </div>
        <div className="flex flex-col md:items-end gap-2">
          <span className="text-3xl font-semibold tracking-tight text-accent-bright">{mockExpense.total}</span>
          <Badge variant="warning">Pending Approval</Badge>
        </div>
      </header>

      {/* Split Pane Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-8">
        
        {/* Left Pane: Line Items & Validation */}
        <div>
          <div className="flex items-center justify-between mb-4">
             <span className="text-xs text-foreground-muted uppercase tracking-widest">For Demo:</span>
             <Button variant="ghost" size="sm" onClick={handleMockPartialDetection}>Toggle Mixed Decision State</Button>
          </div>
          <ApprovalLineItemList 
            items={mockExpense.items} 
            activeReceiptKey={activeReceiptKey}
            onSelectReceipt={(key) => setActiveReceiptKey(key === activeReceiptKey ? null : key)}
          />
        </div>

        {/* Right Pane: Secure Receipt Viewer */}
        <div className="sticky top-24 h-[calc(100vh-200px)]">
          <ReceiptPreviewer receiptUrlKey={activeReceiptKey} />
        </div>

      </div>

      <ApprovalActionBar 
        isSubmitting={isSubmitting}
        hasPartialDecisions={hasPartialDecisions}
        onApproveAll={() => handleAction("Approved")}
        onRejectAll={() => handleAction("Rejected")}
        onPartialSubmit={() => handleAction("Partially Approved")}
      />
    </div>
  )
}
