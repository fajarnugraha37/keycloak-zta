"use client";

import { usePayoutList } from "@/features/payout/hooks/usePayoutList";
import { useTriggerPayout } from "@/features/expense/hooks/useMutations";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { NavSidebar } from "@/components/organisms/NavSidebar";
import Link from "next/link";

export default function FinancePayoutsPage() {
  const { data, isLoading } = usePayoutList();
  const payoutMutation = useTriggerPayout();
  const reports = (data?.data as any[]) || [];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <NavSidebar />
      <main className="flex-1 p-6">
        <h1 className="text-2xl font-bold mb-6">Pending Payouts</h1>
        {isLoading ? <Spinner /> : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Title</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Approved</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Status</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r: any) => (
                  <tr key={r.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link href={`/finance/payouts/${r.id}`} className="text-blue-600 hover:underline font-medium">{r.title}</Link>
                    </td>
                    <td className="px-4 py-3 text-sm">${r.approved_base_amount}</td>
                    <td className="px-4 py-3"><Badge status={r.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <Button className="text-sm px-2 py-1"
                        onClick={() => payoutMutation.mutate(r.id)}>
                        Process Payout
                      </Button>
                    </td>
                  </tr>
                ))}
                {reports.length === 0 && (
                  <tr><td colSpan={4} className="text-center py-8 text-gray-400">No pending payouts</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
