"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

interface NavItem { href: string; label: string; badge?: number }
interface Section { heading: string; items: NavItem[] }

export function NavSidebar() {
  const pathname = usePathname();

  const sections: Section[] = [
    { heading: "Employee", items: [
      { href: "/employee/dashboard", label: "Dashboard" },
      { href: "/employee/expenses", label: "My Expenses" },
      { href: "/employee/history", label: "History" },
    ]},
  ];

  // Role-based sections would be here using useAppStore or cookie parsing
  // Manager: /manager/dashboard, /manager/approvals, /manager/history
  // Finance: /finance/dashboard, /finance/payouts, /finance/history
  // Admin: /admin/dashboard, /admin/categories, /admin/currencies, etc.

  return (
    <aside className="w-64 min-h-screen bg-gray-900 text-white p-4 hidden lg:block">
      <h1 className="text-lg font-bold mb-6">KC-ZTA Platform</h1>
      {sections.map((s) => (
        <div key={s.heading} className="mb-4">
          <h2 className="text-xs uppercase text-gray-400 font-semibold mb-2">{s.heading}</h2>
          {s.items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`block px-3 py-2 rounded-lg text-sm mb-1 transition-colors ${
                pathname.startsWith(item.href) ? "bg-blue-600 text-white" : "hover:bg-gray-800 text-gray-300"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      ))}
    </aside>
  );
}
