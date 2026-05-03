import type { Metadata } from "next";
import { Providers } from "./providers";
import { ErrorFallback } from "@/components/organisms/ErrorFallback";
import { GlobalToast } from "@/components/organisms/GlobalToast";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "Corporate Expense Platform",
  description: "B2B SaaS Corporate Expense & Reimbursement Platform — ZTA",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <ErrorFallback>
            {children}
            <GlobalToast />
          </ErrorFallback>
        </Providers>
      </body>
    </html>
  );
}
