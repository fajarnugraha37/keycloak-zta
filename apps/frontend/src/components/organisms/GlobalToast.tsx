"use client";

import { useAppStore } from "@/stores/appStore";
import { useEffect } from "react";

export function GlobalToast() {
  const { toast, clearToast } = useAppStore();

  useEffect(() => {
    if (toast) {
      const t = setTimeout(clearToast, 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  if (!toast) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className={`px-4 py-3 rounded-lg shadow-lg text-white ${
        toast.type === "success" ? "bg-green-600" : "bg-red-600"
      }`}>
        {toast.message}
      </div>
    </div>
  );
}
