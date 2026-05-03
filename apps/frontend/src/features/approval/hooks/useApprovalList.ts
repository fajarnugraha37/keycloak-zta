"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export function useApprovalList() {
  return useQuery({
    queryKey: ["approvals"],
    queryFn: () => apiGet("/expenses", { status: "SUBMITTED" }),
  });
}
