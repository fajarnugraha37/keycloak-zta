"use client";

import { useExpenseDetail } from "@/features/expense/hooks/useExpenseDetail";
import { useSubmitExpense } from "@/features/expense/hooks/useMutations";
import { AuthGuard } from "@/components/organisms/AuthGuard";
import { NavSidebar } from "@/components/organisms/NavSidebar";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";

export function ExpenseDetailClient({ id }: { id: string }) {
  const { data, isLoading } = useExpenseDetail(id);
  const submitMutation = useSubmitExpense();
  const detail = data?.data as any;

  if (isLoading) return <div className="flex min-h-screen bg-gray-50"><NavSidebar /><main className="flex-1 p-6"><Spinner /></main></div>;
  if (!detail) return <div className="flex min-h-screen bg-gray-50"><NavSidebar /><main className="flex-1 p-6"><p className="text-gray-500">Not found</p></main></div>;

  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-gray-50">
        <NavSidebar />
        <main className="flex-1 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold">{detail.title}</h1>
              <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                <Badge status={detail.status} />
                <span>Total: ${detail.total_base_amount}</span>
                {detail.approved_base_amount > 0 && <span>| Approved: ${detail.approved_base_amount}</span>}
              </div>
            </div>
            {detail.status === "DRAFT" && (
              <Button onClick={() => submitMutation.mutate(id)}>Submit for Approval</Button>
            )}
          </div>
          <div className="bg-white rounded-xl border p-6 mb-4">
            <h2 className="font-semibold mb-4">Line Items</h2>
            {(detail.line_items || []).map((item: any) => (
              <div key={item.id} className="flex items-center justify-between py-3 border-b last:border-0">
                <div>
                  <p className="font-medium">{item.description || item.category_name || item.id.slice(0, 8)}</p>
                  <p className="text-sm text-gray-500">
                    {item.original_amount} {item.original_currency_code} → {item.base_currency_amount} USD
                    {item.is_policy_violation && <span className="text-red-600 ml-2">⚠ Policy violation</span>}
                  </p>
                </div>
                <Badge status={item.status} />
              </div>
            ))}
          </div>
        </main>
      </div>
    </AuthGuard>
  );
}
