"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCreateExpense } from "@/features/expense/hooks/useMutations";
import { useCurrencies } from "@/features/admin/hooks/useCategories";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { NavSidebar } from "@/components/organisms/NavSidebar";

export default function NewExpensePage() {
  const router = useRouter();
  const createMutation = useCreateExpense();
  const { data: currenciesData } = useCurrencies();
  const currencies = (currenciesData?.data as any[]) || [];

  const [title, setTitle] = useState("");
  const [currencyId, setCurrencyId] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !currencyId) return;
    const result = await createMutation.mutateAsync({ title, base_currency_id: currencyId });
    router.push(`/employee/expenses/${(result.data as any).id}`);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <NavSidebar />
      <main className="flex-1 p-6 max-w-2xl">
        <h1 className="text-2xl font-bold mb-6">New Expense Report</h1>
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border p-6 space-y-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Business Trip Q2" required />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Base Currency</label>
            <select
              value={currencyId}
              onChange={(e) => setCurrencyId(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg"
              required
            >
              <option value="">Select currency</option>
              {currencies.map((c: any) => (
                <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
              ))}
            </select>
          </div>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? "Creating..." : "Create Draft"}
          </Button>
        </form>
      </main>
    </div>
  );
}
