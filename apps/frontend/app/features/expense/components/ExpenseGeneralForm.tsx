import * as React from "react"
import { useExpenseWizardStore } from "../stores/useExpenseWizardStore"
import { FormField } from "../../../components/ui/FormField"
import { Input } from "../../../components/ui/Input"
import { Button } from "../../../components/ui/Button"
import { useGlobalStore } from "../../../stores/useGlobalStore"

// Temporary mock data. Real app will fetch via React Query
const DEPARTMENTS = [
  { id: "dept-sales", name: "Sales & Marketing" },
  { id: "dept-eng", name: "Engineering" },
  { id: "dept-hr", name: "Human Resources" },
]

export function ExpenseGeneralForm() {
  const { title, setTitle, departmentId, setDepartmentId, setStep } = useExpenseWizardStore()
  const user = useGlobalStore(state => state.user)

  // Auto-fill department if user session has it and it's not set
  React.useEffect(() => {
    if (user?.department_id && !departmentId) {
      setDepartmentId(user.department_id)
    }
  }, [user, departmentId, setDepartmentId])

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !departmentId) return
    setStep(2)
  }

  return (
    <form onSubmit={handleNext} className="animate-in fade-in duration-500 ease-expo-out space-y-6 max-w-2xl">
      <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent p-6 shadow-card">
        <h2 className="text-xl font-semibold tracking-tight text-foreground mb-6">General Information</h2>
        
        <div className="space-y-5">
          <FormField label="Report Title" required>
            <Input 
              placeholder="e.g. Client Meetings Q3" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
            />
          </FormField>
          
          <FormField label="Department" required>
            <select
              className="flex h-10 w-full rounded-lg border border-white/10 bg-[#0F0F12] px-3 py-2 text-sm text-gray-100 ring-offset-background-base focus-visible:outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 transition-all duration-300"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              required
            >
              <option value="" disabled>Select a department</option>
              {DEPARTMENTS.map(dept => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </FormField>
        </div>
      </div>
      
      <div className="flex justify-end">
        <Button type="submit" disabled={!title.trim() || !departmentId}>
          Next: Add Line Items
        </Button>
      </div>
    </form>
  )
}
