import * as React from "react"
import { useExpenseWizardStore } from "../stores/useExpenseWizardStore"
import { ExpenseGeneralForm } from "../components/ExpenseGeneralForm"
import { ExpenseLineItemManager } from "../components/ExpenseLineItemManager"
import { ExpenseReviewSummary } from "../components/ExpenseReviewSummary"
import { cn } from "../../../lib/utils"

function Stepper() {
  const step = useExpenseWizardStore(state => state.step)
  
  return (
    <div className="flex items-center gap-4 mb-12">
      <div className={cn("flex items-center justify-center w-8 h-8 rounded-full border text-sm font-medium transition-colors duration-300", step >= 1 ? "border-accent bg-accent/20 text-accent-bright" : "border-white/10 text-foreground-muted")}>1</div>
      <div className={cn("h-px w-12 transition-colors duration-300", step >= 2 ? "bg-accent/50" : "bg-white/10")} />
      <div className={cn("flex items-center justify-center w-8 h-8 rounded-full border text-sm font-medium transition-colors duration-300", step >= 2 ? "border-accent bg-accent/20 text-accent-bright" : "border-white/10 text-foreground-muted")}>2</div>
      <div className={cn("h-px w-12 transition-colors duration-300", step >= 3 ? "bg-accent/50" : "bg-white/10")} />
      <div className={cn("flex items-center justify-center w-8 h-8 rounded-full border text-sm font-medium transition-colors duration-300", step >= 3 ? "border-accent bg-accent/20 text-accent-bright" : "border-white/10 text-foreground-muted")}>3</div>
    </div>
  )
}

export default function NewExpenseRoute() {
  const step = useExpenseWizardStore(state => state.step)
  const reset = useExpenseWizardStore(state => state.reset)

  React.useEffect(() => {
    return () => reset() // cleanup wizard on unmount
  }, [reset])

  return (
    <div className="pb-24">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground mb-2">
          New Expense Report
        </h1>
        <p className="text-foreground-muted">
          Fill out the details below to submit a new reimbursement request.
        </p>
      </header>

      <Stepper />

      {step === 1 && <ExpenseGeneralForm />}
      {step === 2 && <ExpenseLineItemManager />}
      {step === 3 && <ExpenseReviewSummary />}
    </div>
  )
}
