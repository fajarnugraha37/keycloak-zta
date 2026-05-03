const statusColors: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  SUBMITTED: "bg-yellow-100 text-yellow-800",
  APPROVED: "bg-green-100 text-green-800",
  PARTIALLY_APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-800",
  CLARIFICATION_REQUESTED: "bg-orange-100 text-orange-800",
  PROCESSING_PAYMENT: "bg-blue-100 text-blue-800",
  PAID: "bg-emerald-100 text-emerald-800",
  PAYMENT_FAILED: "bg-red-200 text-red-900",
  PENDING: "bg-gray-100 text-gray-600",
  ERROR: "bg-red-100 text-red-800",
  VALIDATED: "bg-blue-100 text-blue-800",
  RECEIVED: "bg-purple-100 text-purple-800",
  PROCESSED_TO_KAFKA: "bg-green-100 text-green-700",
};

export function Badge({ status }: { status: string }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColors[status] || "bg-gray-100"}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}
