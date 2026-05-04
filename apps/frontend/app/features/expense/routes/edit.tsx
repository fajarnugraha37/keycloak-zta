import * as React from "react"
import { useParams, Link } from "react-router"
import { ArrowLeft } from "lucide-react"
import { Button } from "../../../components/ui/Button"

// In a real ZTA app, this route checks if the expense is DRAFT or CLARIFICATION_REQUESTED.
// If it's SUBMITTED or APPROVED, it redirects to /403 or the detail page.
export default function ExpenseEditRoute() {
  const { id } = useParams()
  
  return (
    <div className="pb-24 animate-in fade-in duration-500 ease-expo-out">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm" className="text-foreground-muted -ml-3">
          <Link to={`/employee/expenses/${id}`}>
            <ArrowLeft size={16} className="mr-1" /> Back to Detail
          </Link>
        </Button>
      </div>
      <h1 className="text-3xl font-semibold tracking-tight text-foreground mb-6">Edit Expense {id}</h1>
      
      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6">
         <p className="text-foreground-muted">
           Editing logic goes here. In the full implementation, this component fetches the existing `ExpenseReport` via React Query, populates the `useExpenseWizardStore`, and renders the `ExpenseLineItemManager`.
         </p>
      </div>
    </div>
  )
}
