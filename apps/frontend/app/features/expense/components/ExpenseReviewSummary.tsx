import * as React from "react"
import { useNavigate } from "react-router"
import { useExpenseWizardStore } from "../stores/useExpenseWizardStore"
import { useGlobalStore } from "../../../stores/useGlobalStore"
import { Button } from "../../../components/ui/Button"
import { Spinner } from "../../../components/ui/Spinner"

export function ExpenseReviewSummary() {
  const navigate = useNavigate()
  const { title, departmentId, lineItems, setStep, reset } = useExpenseWizardStore()
  const addToast = useGlobalStore(state => state.addToast)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // In a real app, this calculation handles multi-currency conversion to Base Currency using backend rates.
  const calculateTotalBase = () => {
    return lineItems.reduce((acc, item) => acc + parseFloat(item.amount || "0"), 0).toFixed(2)
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    
    // Simulate Backend Submission Mutation
    // ZTA: Request includes X-CSRF-Token automatically via api.ts
    setTimeout(() => {
      setIsSubmitting(false)
      addToast({ type: "success", title: "Expense Submitted", message: "Your report has been sent for approval." })
      reset()
      navigate("/employee/expenses")
    }, 1500)
  }

  return (
    <div className="animate-in fade-in duration-500 ease-expo-out space-y-6 max-w-2xl">
      <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-8 shadow-card">
        <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/[0.06]">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground mb-1">{title}</h2>
            <p className="text-sm text-foreground-muted">Department: {departmentId}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-foreground-muted mb-1">Total (Base USD)</p>
            <p className="text-3xl font-semibold tracking-tight text-accent-bright">${calculateTotalBase()}</p>
          </div>
        </div>

        <div className="space-y-4 mb-8">
          <h3 className="text-sm font-medium text-foreground-muted tracking-widest uppercase">Included Items ({lineItems.length})</h3>
          <div className="divide-y divide-white/[0.06]">
            {lineItems.map(item => (
              <div key={item.id} className="py-3 flex justify-between">
                <div>
                  <p className="font-medium text-foreground text-sm">{item.description || "No description"}</p>
                  <p className="text-xs text-foreground-muted mt-1">{item.date} • {item.categoryId}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{item.currencyId} {item.amount}</p>
                  {item.receiptUrlKey && <p className="text-xs text-green-400 mt-1">Receipt ✓</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-between">
        <Button variant="ghost" onClick={() => setStep(2)} disabled={isSubmitting}>Back</Button>
        <Button onClick={handleSubmit} disabled={isSubmitting} className="min-w-[140px]">
          {isSubmitting ? <Spinner size="sm" className="text-white" /> : "Submit Report"}
        </Button>
      </div>
    </div>
  )
}
