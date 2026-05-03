"use client";

import { useExpenseList } from "@/features/expense/hooks/useExpenseList";
import { useDeleteExpense } from "@/features/expense/hooks/useMutations";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { NavSidebar } from "@/components/organisms/NavSidebar";
import Link from "next/link";

export default function ExpenseListPage() {
  const { data, isLoading } = useExpenseList();
  const deleteMutation = useDeleteExpense();
  const reports = (data?.data as any[]) || [];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <NavSidebar />
      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">My Expenses</h1>
          <Link href="/employee/expenses/new">
            <Button>+ New Expense</Button>
          </Link>
        </div>
        {isLoading ? <Spinner /> : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Title</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Total</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Status</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r: any) => (
                  <tr key={r.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link href={`/employee/expenses/detail?id=${r.id}`} className="text-blue-600 hover:underline font-medium">
                        {r.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-sm">{r.total_base_amount ?? "—"}</td>
                    <td className="px-4 py-3"><Badge status={r.status} /></td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {r.status === "DRAFT" && (
                        <>
                          <Link href={`/employee/expenses/edit?id=${r.id}`}>
                            <Button variant="ghost" className="text-sm px-2 py-1">Edit</Button>
                          </Link>
                          <Button
                            variant="danger"
                            className="text-sm px-2 py-1"
                            onClick={() => deleteMutation.mutate(r.id)}
                          >
                            Delete
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {reports.length === 0 && (
                  <tr><td colSpan={4} className="text-center py-8 text-gray-400">No expenses found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
