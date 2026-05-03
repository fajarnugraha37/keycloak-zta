"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiPost, apiDelete } from "@/lib/api";

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { title: string; base_currency_id: string }) =>
      apiPost("/expenses", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useSubmitExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPost(`/expenses/${id}/submit`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/expenses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useApproveExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, actions, comment }: {
      id: string;
      actions: { line_item_id: string; action: string; reject_reason?: string }[];
      comment?: string;
    }) => apiPost(`/expenses/${id}/approve`, { line_item_actions: actions, general_comment: comment }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useClarifyExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      apiPost(`/expenses/${id}/clarify`, { clarification_note: note }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useTriggerPayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPost(`/expenses/${id}/payout`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}
