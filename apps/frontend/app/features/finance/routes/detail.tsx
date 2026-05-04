import * as React from "react"
import { useParams, Link, useNavigate } from "react-router"
import { Badge } from "../../../components/ui/Badge"
import { Button } from "../../../components/ui/Button"
import { Textarea } from "../../../components/ui/Textarea"
import { ArrowLeft, CheckCircle2, MessageSquareWarning } from "lucide-react"
import { useGlobalStore } from "../../../stores/useGlobalStore"

// Mock data (replace with React Query)
const mockExpense = {
  id: "EXP-115",
  employee: "John Doe",
  department: "Engineering",
  bankDetails: "**** **** 1234 (Chase Bank)",
  status: "APPROVED",
  total: "$3,450.00",
}

export default function PayoutDetailRoute() {
  const { id } = useParams()
  const navigate = useNavigate()
  const addToast = useGlobalStore(state => state.addToast)
  
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [showClarification, setShowClarification] = React.useState(false)
  const [clarificationNote, setClarificationNote] = React.useState("")

  const handleMarkAsPaid = () => {
    setIsSubmitting(true)
    // ZTA: Mutates status via BFF proxy, relies on X-CSRF-Token
    setTimeout(() => {
      setIsSubmitting(false)
      addToast({ type: "success", title: "Payment Processed", message: `Expense ${id} marked as PAID.` })
      navigate("/finance/payouts")
    }, 1500)
  }

  const handleSeekClarification = (e: React.FormEvent) => {
    e.preventDefault()
    if (!clarificationNote.trim()) return
    setIsSubmitting(true)
    setTimeout(() => {
      setIsSubmitting(false)
      addToast({ type: "warning", title: "Clarification Requested", message: `Expense ${id} returned to employee.` })
      navigate("/finance/payouts")
    }, 1500)
  }

  return (
    <div className="pb-32 animate-in fade-in duration-600 ease-expo-out max-w-4xl mx-auto">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm" className="text-foreground-muted -ml-3">
          <Link to="/finance/payouts">
            <ArrowLeft size={16} className="mr-1" /> Back to Queue
          </Link>
        </Button>
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-8 shadow-card mb-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-8 pb-6 border-b border-white/[0.06]">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground mb-2">
              Payout Review
            </h1>
            <p className="text-sm text-foreground-muted">
              ID: <strong className="font-mono text-foreground">{id}</strong> â€¢ Submitted by <strong className="text-foreground">{mockExpense.employee}</strong>
            </p>
          </div>
          <div className="flex flex-col md:items-end gap-2">
            <span className="text-4xl font-semibold tracking-tight text-accent-bright">{mockExpense.total}</span>
            <Badge variant="success">Approved</Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-sm font-medium text-foreground-muted tracking-widest uppercase mb-4">Payee Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-foreground-muted">Department:</span>
                <span className="font-medium text-foreground">{mockExpense.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Bank Account:</span>
                <span className="font-mono text-foreground">{mockExpense.bankDetails}</span>
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-medium text-foreground-muted tracking-widest uppercase mb-4">Compliance Check</h3>
            <div className="space-y-2">
               <div className="flex items-center gap-2 text-sm text-green-400">
                 <CheckCircle2 size={16} /> Manager Approved
               </div>
               <div className="flex items-center gap-2 text-sm text-green-400">
                 <CheckCircle2 size={16} /> Receipts Verified
               </div>
            </div>
          </div>
        </div>
      </div>

      {showClarification ? (
        <form onSubmit={handleSeekClarification} className="rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-6 animate-in slide-in-from-bottom-4 duration-300">
          <h3 className="text-lg font-medium text-yellow-200 mb-4 flex items-center gap-2">
            <MessageSquareWarning size={20} /> Request Clarification
          </h3>
          <p className="text-sm text-yellow-200/70 mb-4">
            This will halt the payout process and return the report to the employee. Please provide a clear reason.
          </p>
          <Textarea 
            value={clarificationNote}
            onChange={e => setClarificationNote(e.target.value)}
            placeholder="e.g., The receipt for the client dinner is illegible..."
            className="mb-4 bg-[#050506]"
            required
            autoFocus
          />
          <div className="flex justify-end gap-3">
             <Button type="button" variant="ghost" onClick={() => setShowClarification(false)} disabled={isSubmitting}>Cancel</Button>
             <Button type="submit" variant="danger" disabled={isSubmitting || !clarificationNote.trim()}>Return to Employee</Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col sm:flex-row justify-end gap-4">
           <Button variant="secondary" onClick={() => setShowClarification(true)} disabled={isSubmitting}>
             Seek Clarification
           </Button>
           <Button variant="primary" onClick={handleMarkAsPaid} disabled={isSubmitting} className="bg-green-600 hover:bg-green-500 shadow-[0_0_20px_rgba(22,163,74,0.3)]">
             <CheckCircle2 size={16} className="mr-2" /> Mark as Paid
           </Button>
        </div>
      )}

    </div>
  )
}
