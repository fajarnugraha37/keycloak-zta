"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export interface ExpenseDetail {
  id: string; title: string; status: string;
  total_base_amount: number; approved_base_amount: number;
  base_currency_code?: string;
  line_items: LineItem[];
  workflow_history: WorkflowEntry[];
}

export interface LineItem {
  id: string; status: string; description?: string;
  original_amount: number; original_currency_code?: string;
  base_currency_amount: number; category_name?: string;
  transaction_date?: string; receipt_url_key?: string;
  is_policy_violation: boolean; violation_reason?: string;
}

export interface WorkflowEntry {
  id: string; from_status?: string; to_status: string;
  actor_id: string; action_timestamp: string; comment_note?: string;
}

export function useExpenseDetail(id: string) {
  return useQuery({
    queryKey: ["expenses", id],
    queryFn: () => apiGet<ExpenseDetail>(`/expenses/${id}`),
    enabled: !!id,
  });
}
