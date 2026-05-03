"use client";

import { useCategories } from "@/features/admin/hooks/useCategories";
import { NavSidebar } from "@/components/organisms/NavSidebar";
import { Spinner } from "@/components/atoms/Spinner";

export default function AdminCategoriesPage() {
  const { data, isLoading } = useCategories();
  const categories = (data?.data as any[]) || [];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <NavSidebar />
      <main className="flex-1 p-6">
        <h1 className="text-2xl font-bold mb-6">Expense Categories</h1>
        {isLoading ? <Spinner /> : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Name</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Soft Limit</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">Active</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c: any) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-sm">{c.soft_limit_amount ?? "—"}</td>
                    <td className="px-4 py-3 text-sm">{c.is_active ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
