"use client";

import { useApprovalList } from "@/features/approval/hooks/useApprovalList";
import { useApproveExpense } from "@/features/expense/hooks/useMutations";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { NavSidebar } from "@/components/organisms/NavSidebar";
import Link from "next/link";

export default function ManagerApprovalsPage() {
  const { data, isLoading } = useApprovalList();
  const approveMutation = useApproveExpense();
  const reports = (data?.data as any[]) || [];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <NavSidebar />
      <main className="flex-1 p-6">
        <h1 className="text-2xl font-bold mb-6">Pending Approvals</h1>
        {isLoading ? <Spinner /> : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Title</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Amount</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Status</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r: any) => (
                  <tr key={r.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link href={`/manager/approvals/${r.id}`} className="text-blue-600 hover:underline font-medium">{r.title}</Link>
                    </td>
                    <td className="px-4 py-3 text-sm">${r.total_base_amount}</td>
                    <td className="px-4 py-3"><Badge status={r.status} /></td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Button variant="primary" className="text-sm px-2 py-1"
                        onClick={() => approveMutation.mutate({ id: r.id, actions: (r.line_items || []).map((li: any) => ({ line_item_id: li.id, action: "APPROVED" })) })}>
                        Approve All
                      </Button>
                    </td>
                  </tr>
                ))}
                {reports.length === 0 && (
                  <tr><td colSpan={4} className="text-center py-8 text-gray-400">No pending approvals</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
