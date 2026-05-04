import { create } from 'zustand'

export type WizardStep = 1 | 2 | 3

export interface LineItem {
  id: string
  categoryId: string
  date: string
  amount: string
  currencyId: string
  description: string
  receiptUrlKey?: string
}

interface ExpenseWizardState {
  step: WizardStep
  setStep: (step: WizardStep) => void
  
  title: string
  setTitle: (title: string) => void
  
  departmentId: string
  setDepartmentId: (id: string) => void
  
  lineItems: LineItem[]
  addLineItem: (item: Omit<LineItem, 'id'>) => void
  removeLineItem: (id: string) => void
  
  reset: () => void
}

const initialState = {
  step: 1 as WizardStep,
  title: "",
  departmentId: "",
  lineItems: []
}

export const useExpenseWizardStore = create<ExpenseWizardState>((set) => ({
  ...initialState,
  
  setStep: (step) => set({ step }),
  setTitle: (title) => set({ title }),
  setDepartmentId: (departmentId) => set({ departmentId }),
  
  addLineItem: (item) => set((state) => ({
    lineItems: [...state.lineItems, { ...item, id: crypto.randomUUID() }]
  })),
  removeLineItem: (id) => set((state) => ({
    lineItems: state.lineItems.filter(i => i.id !== id)
  })),
  
  reset: () => set(initialState)
}))
