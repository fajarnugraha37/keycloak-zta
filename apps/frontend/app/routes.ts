import {
  type RouteConfig,
  index,
  layout,
  prefix,
  route,
} from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),

  // Phase 2: Public Routes & Auth Logic
  route("auth/login", "features/auth/routes/login.tsx"),
  route("auth/callback", "features/auth/routes/callback.tsx"),

  // Error Fallback Pages (Accessible directly for testing or via Error Boundaries)
  route("403", "features/error/routes/403.tsx"),
  route("404", "features/error/routes/404.tsx", { id: "catchall-404-direct" }),
  route("500", "features/error/routes/500.tsx"),
  route("502", "features/error/routes/502.tsx"),
  route("504", "features/error/routes/504.tsx"),

  // Phase 2: AppShell Protected Layout
  layout("components/layouts/AppShell.tsx", [
    // Dynamic Role-based Dashboard Dispatcher
    route("dashboard", "features/auth/routes/dashboard.tsx"),

    // Phase 3: Employee Workspace
    ...prefix("employee", [
      route("dashboard", "features/employee/routes/dashboard.tsx"),
      route("expenses", "features/expense/routes/list.tsx"),
      route("expenses/new", "features/expense/routes/new.tsx"),
      route("expenses/:id", "features/expense/routes/detail.tsx"),
      route("expenses/:id/edit", "features/expense/routes/edit.tsx"),
      route("history", "features/employee/routes/history.tsx"),
    ]),

    // Phase 4: Manager Workspace
    ...prefix("manager", [
      route("dashboard", "features/manager/routes/dashboard.tsx"),
      route("approvals", "features/manager/routes/list.tsx"),
      route("approvals/:id", "features/manager/routes/detail.tsx"),
      route("history", "features/manager/routes/history.tsx"),
    ]),

    // Phase 5: Finance Workspace
    ...prefix("finance", [
      route("dashboard", "features/finance/routes/dashboard.tsx"),
      route("payouts", "features/finance/routes/list.tsx"),
      route("payouts/:id", "features/finance/routes/detail.tsx"),
      route("history", "features/finance/routes/history.tsx"),
    ]),

    // Phase 6: Administration Workspace
    ...prefix("admin", [
      route("dashboard", "features/admin/routes/dashboard.tsx"),
      route("categories", "features/admin/routes/categories.tsx"),
      route("currencies", "features/admin/routes/currencies.tsx"),
      route("users", "features/admin/routes/users.tsx"),
      route("permissions", "features/admin/routes/permissions.tsx"),
      route("webhooks", "features/admin/routes/webhooks.tsx"),
      route("notifications", "features/admin/routes/notifications.tsx"),
    ]),
  ]),

  // Catch-all route for 404
  route("*", "features/error/routes/404.tsx", { id: "catchall-404" }),
] satisfies RouteConfig;
