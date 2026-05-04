# Frontend Implementation Plan: Corporate Expense & Reimbursement Platform

This document breaks down the frontend implementation into small, isolated, and highly actionable phases. It is designed to be executed by AI coding assistants.

**Context Path:**
*   Project: `apps/frontend`
*   Framework: Vite React Router v7, React 19, TypeScript
*   Styling: Tailwind CSS (Linear/Modern theme from `THEME.md`)
*   State: React Query (Server), Zustand (Global Client)
*   Backend: REST API, BFF architecture (HttpOnly cookies + CSRF tokens)

**AI Developer Instructions (Strict Conventions):**
1.  **Do not skip phases.** Implement sequentially.
2.  **Feature-Sliced Architecture:** Group domain logic into `src/features/<domain>/` (containing `api/`, `components/`, `hooks/`, `stores/`). Shared UI primitives go to `src/components/ui/`.
3.  **100% Headless Hooks:** UI components must be declarative. All `useQuery` and `useMutation` logic must reside in custom hooks within the feature directory.
4.  **Suspense & Error Boundaries:** Do not use manual `if (isLoading)` checks in every component. Use `React.Suspense` with `SkeletonLoader` for loading states and `Error Boundaries` for handling API failures (e.g., 401/403).
5.  **State Separation:** Never copy API responses (Server State) into Zustand. Use Zustand ONLY for global client state (e.g., Toasts, active tenant). Use feature-scoped stores for complex flows (like the Expense Wizard).
6.  **Security First.** Ensure `X-CSRF-Token` logic is implemented early.
7.  **No console.log:** Do not use `console.log` in production code. Use a dedicated logger utility.

---

## Phase 1: Foundation & Core Infrastructure
*Goal: Setup the structural foundation, networking layers, and the core design system.*

*   **Task 1.1: Design Tokens & Tailwind Configuration**
    *   Update `tailwind.config.js` (or `app.css`) to match the "Linear / Modern" design system from `.context/THEME.md`.
    *   Add color palettes (e.g., `background-deep: #020203`, `background-base: #050506`, `accent: #5E6AD2`). **Never use pure black (`#000000`).**
    *   Configure typography (Inter/Geist) and explicitly define the **multi-layer shadow formulas** (border highlight + diffuse + accent glow).
    *   Implement CSS keyframes for `float` (8-10s duration) for animated blobs and configure `expo-out` easing (`cubic-bezier(0.16, 1, 0.3, 1)`) for micro-interactions (200-300ms).
*   **Task 1.2: API Client & Logging Utility (ZTA Requirement)**
    *   Create a core API utility (`src/lib/api.ts`) using `fetch` or `axios`.
    *   Create a dedicated logging wrapper (`src/lib/logger.ts`) to replace `console.log`.
    *   Implement the **Double Submit Cookie** pattern for Anti-CSRF: Read the non-HttpOnly `csrf_token` cookie and automatically inject it as the `X-CSRF-Token` header on all state-mutating requests.
    *   Implement a global error interceptor to handle `401` (Unauthorized - redirect to BFF login) and `403` (Forbidden - trigger ZTA block).
*   **Task 1.3: Providers Setup**
    *   Configure `@tanstack/react-query` (`QueryClientProvider`).
    *   Create a basic global Zustand store (`src/stores/useGlobalStore.ts`) for managing UI toasts and current user session metadata.
*   **Task 1.4: Base Atomic Components (UI Primitives & Molecules)**
    *   Build the core UI Atoms in `src/components/ui/`: `Button` (must include multi-layer shadow, scale-[0.98] on active, and gradient shine on hover), `Input`, `Textarea`, `Select`, `Checkbox`, `ToggleSwitch`, `Badge`, `Avatar`, `Spinner` / `SkeletonLoader`, and `Illustration`.
    *   Build shared UI Molecules: `FormField`, `CurrencyInput`, `TimelineItem`, `PaginationControls`, `MetricCard`, `FilterBar`, and `TabsNavigation`.

## Phase 2: Authentication, Layouts, & Routing Security
*Goal: Protect routes and build the main application shell based on role-based access.*

*   **Task 2.1: Public Routes & Auth Logic**
    *   Build the public Landing Page (`/`). Implement **scroll-linked parallax** for the Hero content and use **gradient typography** for the main headlines.
    *   Implement the `/auth/login` redirect logic (shows empty state/spinner).
    *   Implement the `/auth/callback` handler (handles BFF redirect after OIDC, no UI needed, just routing).
*   **Task 2.2: Global AppShell Layout**
    *   Build the **Multi-layer background system** globally: stack the base radial gradient, SVG noise texture (`opacity: 0.015`), grid overlay (`opacity: 0.02`), and 3-4 large `blur-[150px]` animated gradient blobs floating in the background.
    *   Build the `GlobalToast` molecule for Zustand notifications.
    *   Build the `AppShell` component containing the `NavSidebar` and Top App Bar. Ensure mobile menu utilizes semi-transparent backdrops (`backdrop-blur-xl`) and smooth slide-down animations.
*   **Task 2.3: Protected Routes & Guards**
    *   Configure React Router to wrap protected routes inside the `AppShell`.
    *   Implement route guards: block access to `/manager/*`, `/finance/*`, and `/admin/*`.
*   **Task 2.4: Error Fallback Pages**
    *   Build the `ErrorBoundary` wrapper and `ErrorFallback` organism to intercept React Query errors.
    *   Implement `/403`, `/404`, `/500`, `/502`, and `/504` pages using the minimalist centered layout and `Illustration` atoms.

## Phase 3: Employee Workspace (Core Expense Operations)
*Goal: Enable employees to submit and track their own expenses.*

*   **Task 3.1: Employee Dashboard (`src/features/employee/`)**
    *   Route: `/employee/dashboard`
    *   Build `DashboardMetricsGrid` utilizing **Asymmetric Bento Grids** (avoid uniform sizing; use mix of col-span-2/3/4).
    *   Build "Recent Activity" list.
    *   Add Floating Action Button (FAB) for "New Expense".
*   **Task 3.2: Expense List View (`src/features/expense/`)**
    *   Route: `/employee/expenses`
    *   Build the `DataGrid` organism showing expenses. Apply the **mouse-tracking spotlight effect** (300px radial gradient glow that follows the cursor).
    *   Wrap data fetching in `React.Suspense`. Add row actions (Edit, View Details, Delete for drafts).
*   **Task 3.3: Create Expense Wizard (Step 1 - General Info)**
    *   Route: `/employee/expenses/new`
    *   Setup the feature-scoped Zustand store for the wizard (`src/features/expense/stores/`).
    *   Build `ExpenseGeneralForm` organism: Title (Input) and Department (Select, auto-filled).
*   **Task 3.4: Create Expense Wizard (Step 2 - Line Items)**
    *   Implement the `ExpenseLineItemManager` organism (list of item cards).
    *   Build the "Add Item" modal utilizing `CurrencyInput`.
    *   Implement Receipt Upload logic: Ensure File Input triggers a POST to the backend (which **proxy streams** to MinIO, never direct upload from browser) and retrieves the `receipt_url_key`.
*   **Task 3.5: Create Expense Wizard (Step 3 - Review & Submit)**
    *   Build the `ExpenseReviewSummary` organism (read-only calculation of total base amount).
    *   Implement the final `submit` mutation (via custom hook) to the backend.
*   **Task 3.6: Expense Detail & Edit View**
    *   Route: `/employee/expenses/[id]` (Read-only view).
    *   Build the `WorkflowTimeline` organism utilizing `TimelineItem` molecules.
    *   Route: `/employee/expenses/[id]/edit` (Edit line items, only accessible if DRAFT or CLARIFICATION_REQUESTED).
*   **Task 3.7: Employee History**
    *   Route: `/employee/history`
    *   Build the historical log `DataGrid` (filtered to APPROVED/PAID/closed).

## Phase 4: Manager Workspace (Team Approvals)
*Goal: Enable managers to review and act upon submitted expenses.*

*   **Task 4.1: Manager Dashboard (`src/features/manager/`)**
    *   Route: `/manager/dashboard`
    *   Build `DashboardMetricsGrid` (Pending counts, budget vs spend).
    *   Build "Quick Approve List" (top 5 oldest pending).
*   **Task 4.2: Approval Queue Table**
    *   Route: `/manager/approvals`
    *   Build the list view `DataGrid` of expenses waiting for manager approval.
*   **Task 4.3: Approval Detail View (Split Pane)**
    *   Route: `/manager/approvals/[id]`
    *   Build header molecule (Title, Submitter, Total, Badge).
    *   Build `ApprovalLineItemList` organism (Left pane) with policy violation warnings.
    *   Build `ReceiptPreviewer` organism (Right pane) that fetches the receipt endpoint which returns a **302 Redirect to a short-lived MinIO Presigned URL** to render the PDF/Image securely.
*   **Task 4.4: Approval Actions**
    *   Build the `ApprovalActionBar` organism (sticky footer).
    *   Implement mutations (via custom hooks) for "Approve All" and "Reject All" (with required reason modal).
    *   Implement "Partial Approval" logic in `ApprovalLineItemList`.
*   **Task 4.5: Manager History**
    *   Route: `/manager/history`
    *   Build the `DataGrid` of previously approved/rejected expenses.

## Phase 5: Finance Workspace (Disbursements & Audits)
*Goal: Enable finance teams to process payouts and handle escalations.*

*   **Task 5.1: Finance Dashboard (`src/features/finance/`)**
    *   Route: `/finance/dashboard`
    *   Build `DashboardMetricsGrid` (Funds awaiting, Failed payouts).
    *   Build `ChartWidget` organism (Bar/Pie charts using Recharts for spend by department).
*   **Task 5.2: Payouts Queue Table**
    *   Route: `/finance/payouts`
    *   Build the `PayoutDataTable` organism (ID, Submitter, Dept, Amount, Date).
*   **Task 5.3: Payout Detail & Action View**
    *   Route: `/finance/payouts/[id]`
    *   Implement the "Mark as Paid" action mutation.
    *   Implement the "Seek Clarification" modal/mutation (transitions to CLARIFICATION_REQUESTED).
*   **Task 5.4: Finance History Ledger**
    *   Route: `/finance/history`
    *   Build the master ledger `DataGrid` (PAID or PAYMENT_FAILED).

## Phase 6: Administration Workspace (Master Data)
*Goal: Enable system administrators to manage reference data and monitor integrations.*

*   **Task 6.1: Admin Dashboard (`src/features/admin/`)**
    *   Route: `/admin/dashboard`
    *   Overview of system health and sync statuses.
*   **Task 6.2: Master Data Management (Categories & Currencies)**
    *   Route: `/admin/categories` and `/admin/currencies`
    *   Build `MasterDataForm` organism for CRUD operations.
*   **Task 6.3: Users & Permissions**
    *   Route: `/admin/users` (Read-only `DataGrid` of Keycloak data).
    *   Route: `/admin/permissions` (Management grid for explicit ACL exceptions).
*   **Task 6.4: System Integrations (Webhooks & Notifications)**
    *   Route: `/admin/webhooks`
    *   Build `WebhookAuditTable` organism (expandable rows for JSON payload viewing) and Replay action.
    *   Route: `/admin/notifications` (Tabs for Templates editor and Dispatch Log `DataGrid`).

## Phase 7: Polish, QA & Observability
*Goal: Finalize the application, ensure strict adherence to ZTA and UI constraints, and prepare for production.*

*   **Task 7.1: UI/UX Refinement**
    *   Audit Z-indexes for modals and overlays.
    *   Ensure all animations use the defined expo-out easing and maintain 60fps.
    *   Verify responsive behavior on mobile (Hamburger menus, stacked grids).
*   **Task 7.2: Suspense & Fallbacks Audit**
    *   Ensure all lazy-loaded chunks and React Query hooks are properly wrapped in `Suspense` with appropriate `SkeletonLoader` components to prevent layout thrashing. Verify `Error Boundaries` catch all backend errors.
*   **Task 7.3: Observability Cleanup**
    *   Ensure NO `console.log` statements remain.
    *   Ensure the logging utility (`src/lib/logger.ts`) correctly formats frontend errors and captures the `trace_id` (if applicable) for Sentry/Datadog integration.
