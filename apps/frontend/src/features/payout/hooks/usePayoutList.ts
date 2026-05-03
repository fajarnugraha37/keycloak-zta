"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export function usePayoutList() {
  return useQuery({
    queryKey: ["payouts"],
    queryFn: () => apiGet("/expenses", { status: "APPROVED,PARTIALLY_APPROVED" }),
  });
}
