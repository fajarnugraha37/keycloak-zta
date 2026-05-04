# UI Wireframes & Layout Structure

This document outlines the structural layout and component composition for the Vite React Router frontend of the Corporate Expense Platform. It bridges the gap between the Sitemap and the API Contracts by defining what data and actions are required on each screen.

The UI adheres strictly to **Mobile-First** design and **Atomic Design** principles.

---

## 1. Global Layout Shell (The App Wrapper)

Applies to all authenticated routes (`/employee/*`, `/manager/*`, `/finance/*`, `/admin/*`).

*   **Mobile View:** Top App Bar (Logo, Hamburger Menu, User Avatar) + Hidden Drawer Navigation.
*   **Desktop View:** Permanent Left Sidebar + Top App Bar.
*   **Global Components:**
    *   `GlobalToast` (Molecule): Handles success/error notifications (Zustand Global State).
    *   `ErrorFallback` (Organism): Intercepts 401/403/500 errors from React Query via React Error Boundaries.

### Navigation Sidebar (Organism: `NavSidebar`)
Renders conditionally based on Keycloak JWT Roles.
*   **Employee Section** (Always visible)
    *   Dashboard
    *   My Expenses
    *   History
*   **Manager Section** (If `role: MANAGER`)
    *   Team Dashboard
    *   Pending Approvals (Badge: Count)
    *   Approval History
*   **Finance Section** (If `role: FINANCE`)
    *   Finance Dashboard
    *   Pending Payouts (Badge: Count)
    *   Payout History
*   **Admin Section** (If `role: SYSTEM_ADMIN`)
    *   System Health
    *   Master Data (Categories, Currencies)
    *   Webhooks & ACLs

---

## 2. Key Page Wireframes

### 2.1. Employee: Create Expense Wizard (`/employee/expenses/new`)
**Type:** Stateful Multi-step Form (Zustand Feature-Scoped Store).

*   **Step 1: General Info (Organism: `ExpenseGeneralForm`)**
    *   Title (Input - Atom)
    *   Department (Dropdown - Molecule, auto-filled from User Profile)
*   **Step 2: Line Items (Organism: `ExpenseLineItemManager`)**
    *   List of Items (Cards)
    *   *Add Item Modal:*
        *   Category (Dropdown fetching from `ExpenseCategory` Reference Table)
        *   Transaction Date (Datepicker)
        *   Amount & Currency (Number Input + Dropdown from `Currency` Reference Table)
        *   Description (Textarea)
        *   Receipt Upload (File Input - Triggers Proxy Stream Upload to MinIO, returns `receipt_url_key`)
*   **Step 3: Review & Submit (Organism: `ExpenseReviewSummary`)**
    *   Read-only summary of Step 1 & 2.
    *   Total Base Amount (Calculated).
    *   `Action`: Submit Button -> Triggers POST to Backend.

### 2.2. Manager: Approval Detail View (`/manager/approvals/[id]`)
**Type:** Detailed Review & Action Screen.

*   **Header (Molecule):** Title, Submitter Name (Data Enrichment), Total Amount, Status Badge.
*   **Main Content (Split View / Tabs):**
    *   **Left Pane: Line Items List (Organism: `ApprovalLineItemList`)**
        *   Iterates through Line Items. 
        *   Shows warning badge if `is_policy_violation` is true.
        *   *Per-Item Actions (Partial Approval):* ✅ Approve | ❌ Reject (Requires Reason Modal).
    *   **Right Pane: Receipt Viewer (Organism: `ReceiptPreviewer`)**
        *   Displays image/pdf. Triggers GET to Backend for Presigned URL redirect.
*   **Footer/Sticky Action Bar (Organism: `ApprovalActionBar`)**
    *   `Action`: Approve All (Fast path)
    *   `Action`: Reject All
    *   `Action`: Submit Partial Approval (If mixed item states).
*   **Drawer: Workflow History & Minutes (Organism: `WorkflowTimeline`)**
    *   Vertical timeline showing audit history (`expense_workflow_history`).
    *   `Action`: Add Minute/Comment (Textarea + Submit).

### 2.3. Finance: Payout List (`/finance/payouts`)
**Type:** Data Grid / Table.

*   **Header Actions:** Filter by Date, Search by ID/Name.
*   **Data Table (Organism: `PayoutDataTable`)**
    *   Columns: ID, Submitter, Department, Approved Amount (Base Currency), Approved Date.
    *   Row Actions: 
        *   `Action`: View Details
        *   `Action`: Process Payout (Manual Trigger -> Transitions status to PROCESSING_PAYMENT).
*   **Pagination (Molecule):** Standard Next/Prev, Page size.

### 2.4. Finance: Payout Detail & Clarification (`/finance/payouts/[id]`)
**Type:** Review & Disbursement Screen.

*   **Header:** Expense Summary & Bank Details (Fetched securely).
*   **Action Bar:**
    *   `Action`: Mark as Paid (Simulates successful manual payout if no webhook is used, or triggers integration).
    *   `Action`: Seek Clarification (Escalation)
        *   Opens Modal: Requires `clarification_note`. Transitions state back down to `CLARIFICATION_REQUESTED`.

### 2.5. Admin: Webhook Audit (`/admin/webhooks`)
**Type:** Read-Only Log with Recovery Actions.

*   **Data Table (Organism: `WebhookAuditTable`)**
    *   Columns: ID, Provider, Status (RECEIVED, VALIDATED, PROCESSED, ERROR), Received At.
    *   Expandable Row: Shows `raw_payload` (JSON Tree viewer) and `error_details`.
*   **Row Actions:**
    *   `Action`: Replay Webhook (Only available if Status is ERROR).

### 2.6. Public & Error Pages (`/`, `/auth/login`, `/403`, `/404`, `/500`, `/502`, `/504`)
**Type:** Static & Authentication Entry.

*   **Landing Page (`/`):**
    *   Hero Section (Organism): Corporate branding, value proposition.
    *   `Action`: "Sign In to Portal" -> Redirects to `/auth/login`.
*   **Auth Login (`/auth/login`):**
    *   Empty visual state (often just a loading spinner) that immediately redirects the browser to Keycloak's OIDC endpoint via the BFF.
*   **Error Pages (`/403`, `/404`, `/500`, `/502`, `/504`):**
    *   **Layout:** Minimalist centered layout (No Sidebar).
    *   **Content (Molecule):** Status Code (Huge Text), Friendly Error Message, and an illustration/icon.
    *   `Action`: "Return to Dashboard" button.
    *   *Specifics:* `403` highlights authorization failure (ZTA block). `502/504` highlights infrastructure connectivity issues (Gateway to Backend).

### 2.7. Employee Pages
*   **Dashboard (`/employee/dashboard`):**
    *   **Widgets (Molecules):** Total Drafts, Total Pending Approval, Total Rejected, Total Paid (Current Month).
    *   **Recent Activity (Organism):** Mini-list of the 5 most recently updated expenses.
    *   `Action`: Floating Action Button (FAB) "New Expense".
*   **Expense List (`/employee/expenses`):**
    *   **Data Table (Organism):** Columns: Title, Date, Total Amount, Status (Draft, Submitted, Clarification Requested). Filterable by active states.
    *   **Row Actions:** Edit (if Draft/Clarification), View Details, Delete (if Draft).
*   **Expense Detail (`/employee/expenses/[id]`):**
    *   Read-only view of the submitted expense. Similar layout to Manager Approval View (Section 2.2) but without Approval actions. Includes the `WorkflowTimeline` to view Manager/Finance comments.
*   **History (`/employee/history`):**
    *   **Data Table:** Filtered to show only `APPROVED`, `PAID`, or definitively closed expenses for record-keeping.

### 2.8. Manager Pages
*   **Dashboard (`/manager/dashboard`):**
    *   **Widgets:** Pending Approvals Count, Total Amount Pending, Department Spending MTD vs Budget.
    *   **Quick Approve List:** Top 5 oldest pending requests requiring immediate attention.
*   **History (`/manager/history`):**
    *   **Data Table:** Log of all expenses this specific manager has previously acted upon (Approved/Rejected), useful for audit and performance reviews.

### 2.9. Finance Pages
*   **Dashboard (`/finance/dashboard`):**
    *   **Widgets:** Total Funds Awaiting Payout, Failed Payouts (Alert Red), Processed MTD.
    *   **Charts (Organism):** Spend by Department (Bar/Pie chart fetched via aggregated API).
*   **History (`/finance/history`):**
    *   **Data Table:** Master ledger of all `PAID` transactions with references to Webhook success logs.

### 2.10. Administration Pages
*   **Master Data - Categories (`/admin/categories`) & Currencies (`/admin/currencies`):**
    *   **Layout:** Split view (List on left, Create/Edit Form on right) or Table with Inline Edit.
    *   **Fields (Categories):** Name, Soft Limit Amount, Limit Currency, Is Active toggle.
    *   **Fields (Currencies):** Code, Name, Base Exchange Rate, Is Active.
*   **Users (`/admin/users`):**
    *   **Data Table:** View-only list synced from Keycloak. Columns: Name, Email, Department, Roles.
    *   *Note:* No edit actions here; redirects to Keycloak Admin Console if edits are needed.
*   **Permissions/ACLs (`/admin/permissions`):**
    *   **Management Grid:** Interface to create manual explicit ACL overrides (e.g., Granting temporary read access to an auditor).
*   **Notifications (`/admin/notifications`):**
    *   **Tabs:** "Templates" (Rich text/HTML editor for email templates) & "Dispatch Log" (Table showing sent/failed emails and error reasons).

---

## 3. UI Component Mapping (Atomic Design)

### Atoms (Primitives)
*   `Button` (Variants: Primary, Secondary, Danger, Ghost)
*   `Input`, `Textarea`, `Select`, `Checkbox`, `ToggleSwitch`
*   `Badge` (Status colors: Green=Paid, Yellow=Pending, Red=Rejected/Error)
*   `Avatar` (User initials/image)
*   `Spinner` / `SkeletonLoader` (For React.Suspense fallbacks)
*   `Illustration` (SVG assets for 403, 404, 500, Empty States)

### Molecules (Functional Groups)
*   `FormField` (Label + Input + Error Message)
*   `CurrencyInput` (Amount Input + Currency Select coupled)
*   `TimelineItem` (Dot + Line + Timestamp + Actor + Comment)
*   `PaginationControls`
*   `MetricCard` (Title, Large Number, Trend Indicator e.g., "+5% vs last month")
*   `FilterBar` (Search input + Status Dropdown + Date Range Picker)
*   `TabsNavigation` (Client-side route tab switching)

### Organisms (Smart/Connected Sections)
*   `ExpenseLineItemManager` (Contains state for draft items before submission)
*   `WorkflowTimeline` (Fetches and displays history, handles comment submission)
*   `ReceiptPreviewer` (Handles secure fetching via presigned URLs and rendering PDF/Image)
*   `DataGrid` (Generic table handling sorting, filtering, and pagination from API meta objects)
*   `DashboardMetricsGrid` (Aggregates multiple `MetricCard`s and fetches summary endpoints)
*   `ChartWidget` (Bar/Pie charts using libraries like Recharts, fed by aggregated API data)
*   `WebhookAuditTable` (Specialized DataGrid with expandable rows for raw JSON payload viewing)
*   `MasterDataForm` (Reusable CRUD form for Categories and Currencies)

---

## 4. API Data Requirements (Bridging to OpenAPI)

To support the above wireframes across different workspaces, our APIs must adhere to the following data shapes and endpoints:

*   **List Endpoints (e.g., `/api/v1/expenses`) MUST return:**
    *   Enriched `creator_name` and `department_name` (No N+1 calls from the frontend).
    *   `total_base_amount`, `approved_base_amount`, and `status`.
    *   Pagination `meta` object (RFC 7807 for errors).
*   **Detail Endpoints (e.g., `GET /api/v1/expenses/{id}`) MUST return:**
    *   The `ExpenseReport` aggregate.
    *   Array of `ExpenseLineItem` objects.
    *   (Optional/Separate Call) Array of `ExpenseWorkflowHistory` for the timeline.
*   **Dashboard & Aggregation Endpoints MUST provide:**
    *   Pre-calculated metrics to prevent frontend heavy lifting (e.g., `GET /api/v1/metrics/expenses?role=manager&range=mtd`).
    *   Return formats suitable for charts (e.g., `[{ category: 'Meals', total: 500 }, ...]`).
*   **File Management Endpoints MUST provide:**
    *   `POST /api/v1/expenses/{id}/receipt` (Accepts `multipart/form-data`, returns `receipt_url_key`).
    *   `GET /api/v1/expenses/{id}/receipt` (Returns HTTP 302 Redirect to a short-lived MinIO Presigned URL).
*   **Action Endpoints MUST accept:**
    *   Explicit payloads for state transitions (e.g., `POST /api/v1/expenses/{id}/clarify` requiring a `note` field).
*   **Admin Endpoints MUST provide:**
    *   CRUD operations for Reference Tables (`/api/v1/admin/categories`, `/api/v1/admin/currencies`).
    *   Read-only views for Webhook Logs (`GET /api/v1/admin/webhooks`) and User Sync Data (`GET /api/v1/admin/users`).