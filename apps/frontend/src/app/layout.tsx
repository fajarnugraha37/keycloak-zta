import type { Metadata } from "next";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "Corporate Expense Platform",
  description: "B2B SaaS Corporate Expense & Reimbursement Platform — Zero Trust Architecture",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
