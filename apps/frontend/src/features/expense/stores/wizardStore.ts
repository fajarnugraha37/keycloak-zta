"use client";

import { create } from "zustand";

interface LineItemDraft {
  tempId: string;
  categoryId: string;
  transactionDate: string;
  originalAmount: string;
  originalCurrencyId: string;
  exchangeRate: string;
  description: string;
}

interface WizardState {
  // Step tracking
  step: 1 | 2 | 3;
  nextStep: () => void;
  prevStep: () => void;

  // Step 1: General info
  title: string;
  baseCurrencyId: string;
  setTitle: (v: string) => void;
  setBaseCurrencyId: (v: string) => void;

  // Step 2: Line items (scope-based — CODE 3.4 tier 3)
  lineItems: LineItemDraft[];
  addLineItem: (item: LineItemDraft) => void;
  updateLineItem: (tempId: string, updates: Partial<LineItemDraft>) => void;
  removeLineItem: (tempId: string) => void;
  clearLineItems: () => void;

  // Step 3: Review
  isSubmitting: boolean;
  setIsSubmitting: (v: boolean) => void;
}

export const useWizardStore = create<WizardState>((set) => ({
  step: 1,
  nextStep: () => set((s) => ({ step: Math.min(3, s.step + 1) as WizardState["step"] })),
  prevStep: () => set((s) => ({ step: Math.max(1, s.step - 1) as WizardState["step"] })),

  title: "",
  baseCurrencyId: "",
  setTitle: (v) => set({ title: v }),
  setBaseCurrencyId: (v) => set({ baseCurrencyId: v }),

  lineItems: [],
  addLineItem: (item) => set((s) => ({ lineItems: [...s.lineItems, item] })),
  updateLineItem: (tempId, updates) =>
    set((s) => ({
      lineItems: s.lineItems.map((li) => (li.tempId === tempId ? { ...li, ...updates } : li)),
    })),
  removeLineItem: (tempId) =>
    set((s) => ({ lineItems: s.lineItems.filter((li) => li.tempId !== tempId) })),
  clearLineItems: () => set({ lineItems: [] }),

  isSubmitting: false,
  setIsSubmitting: (v) => set({ isSubmitting: v }),
}));
