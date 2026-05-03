"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export interface ExpenseReport {
  id: string; title: string; status: string;
  total_base_amount: number; approved_base_amount: number;
  submitted_at?: string; approved_at?: string;
}

export function useExpenseList(status?: string) {
  return useQuery({
    queryKey: ["expenses", status],
    queryFn: () => apiGet<ExpenseReport[]>("/expenses", status ? { status } : undefined),
  });
}
