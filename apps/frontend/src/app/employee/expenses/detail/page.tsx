"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ExpenseDetailClient } from "./ExpenseDetailClient";

export default function ExpenseDetailPage() {
  return (
    <Suspense fallback={null}>
      <DetailContent />
    </Suspense>
  );
}

function DetailContent() {
  const params = useSearchParams();
  const id = params.get("id");
  if (!id) return <p className="p-8 text-gray-500">Missing expense ID</p>;
  return <ExpenseDetailClient id={id} />;
}
