import type { Config } from "@react-router/dev/config";

export default {
  // Config options...
  // Server-side render by default, to enable SPA mode set this to `false`
  ssr: false,
  async prerender() {
    return [
      "/",
      "auth/login",
      "auth/callback",
      "403",
      "404",
      "500",
      "502",
      "504",
      "dashboard",
      "employee/dashboard",
      "employee/expenses",
      // "employee/expenses/:id",
      // "employee/expenses/:id/edit",
      "employee/expenses/new",
      "employee/history",
      "manager/dashboard",
      "manager/approvals",
      // "manager/approvals/:id",
      "manager/history",
      "finance/dashboard",
      "finance/payouts",
      // "finance/payouts/:id",
      "finance/history",
      "admin/dashboard",
      "admin/categories",
      "admin/currencies",
      "admin/users",
      "admin/permissions",
      "admin/webhooks",
      "admin/notifications",
    ];
  },
} satisfies Config;
