# Application Sitemap & Access Control Matrix

This document defines the Vite React Router frontend route structure, the purpose of each page, and the Minimum Viable Access (Role/Attribute) required to view them. It follows a **Role-Prefixed Workspace** strategy to cleanly separate daily employee tasks from managerial and administrative duties.

## 1. Public / Unauthenticated Routes

| Route Path | Description | Required Auth / Attribute |
| :--- | :--- | :--- |
| `/` | Landing page / Corporate portal. | Public (None) |
| `/auth/login` | Redirects to Keycloak OIDC flow via BFF. | Public (None) |
| `/auth/callback`| OIDC Callback handler (sets HttpOnly cookies). | Public (None) |
| `/403` | Generic Access Denied / Forbidden page. | Public (None) |
| `/404` | Not Found page. | Public (None) |
| `/500` | Internal Server Error page. | Public (None) |
| `/502` | Bad Gateway page (e.g., when Kong cannot reach backend). | Public (None) |
| `/504` | Gateway Timeout page. | Public (None) |

---

## 2. Employee Workspace (Personal Expenses)

This workspace is for users managing their own expenses. Every authenticated user, regardless of their higher-level roles, has access to this workspace.

| Route Path | Description | Required Auth / Attribute |
| :--- | :--- | :--- |
| `/employee/dashboard` | Summary of own expenses (Total Drafts, Pending, Rejected, Paid). | `Authenticated User` |
| `/employee/expenses` | List/Table view of own expenses. Filterable by status. | `Authenticated User` |
| `/employee/expenses/new` | Multi-step form to create a new `ExpenseReport` and upload receipts. | `Authenticated User` |
| `/employee/expenses/[id]` | Detailed view of a specific expense report. | `Owner` of the Expense ID (ABAC) |
| `/employee/expenses/[id]/edit` | Edit line items. **Only accessible if status is DRAFT or CLARIFICATION_REQUESTED**. | `Owner` of the Expense ID (ABAC) |
| `/employee/history` | Historical log of all finalized or closed expenses. | `Authenticated User` |

---

## 3. Manager Workspace (Team Approvals)

This workspace is exclusively for users who have subordinates or are designated as department approvers.

| Route Path | Description | Required Auth / Attribute |
| :--- | :--- | :--- |
| `/manager/dashboard` | Overview of pending approvals and team expense metrics. | Role: `MANAGER` |
| `/manager/approvals` | List of `ExpenseReports` awaiting approval from their department/team. | Role: `MANAGER` |
| `/manager/approvals/[id]` | View expense details, receipts, and perform actions (Approve All, Reject All, or Partial Line-Item Approval). | Role: `MANAGER` AND matches `department_id` or ACL |
| `/manager/history` | Historical log of previously approved or rejected expenses. | Role: `MANAGER` |

---

## 4. Finance Workspace (Payouts & Clarifications)

This workspace is for the Finance team to process approved expenses and handle payouts.

| Route Path | Description | Required Auth / Attribute |
| :--- | :--- | :--- |
| `/finance/dashboard` | Financial metrics, pending payouts, recent failures. | Role: `FINANCE` |
| `/finance/payouts` | List of `APPROVED` or `PARTIALLY_APPROVED` reports ready for disbursement. | Role: `FINANCE` |
| `/finance/payouts/[id]` | Detailed view to trigger manual payout or return the report to `CLARIFICATION_REQUESTED`. | Role: `FINANCE` |
| `/finance/history` | Historical log of all `PAID` or `PAYMENT_FAILED` transactions. | Role: `FINANCE` |

---

## 5. Administration Workspace (Master Data & Audit)

This workspace is for system administrators or finance admins to manage reference tables and audit webhook operations.

| Route Path | Description | Required Auth / Attribute |
| :--- | :--- | :--- |
| `/admin/dashboard` | System health overview, sync status, and recent audit logs. | Role: `SYSTEM_ADMIN` or `FINANCE_ADMIN` |
| `/admin/categories` | CRUD for `ExpenseCategory` (Set limits, activate/deactivate). | Role: `SYSTEM_ADMIN` or `FINANCE_ADMIN` |
| `/admin/currencies` | View and manage supported `Currency` types and rates. | Role: `SYSTEM_ADMIN` or `FINANCE_ADMIN` |
| `/admin/users` | View synchronized user data and assigned attributes/roles (Read-only view of Keycloak data). | Role: `SYSTEM_ADMIN` |
| `/admin/permissions` | Interface to view and manually map explicit `acls` exceptions across services. | Role: `SYSTEM_ADMIN` |
| `/admin/notifications`| Manage `notification_template` (Email templates) and view `notification_log` (dispatch history). | Role: `SYSTEM_ADMIN` |
| `/admin/webhooks` | Audit table showing the `webhook_event_log` from external payment providers. Includes manual "Replay" action for errors. | Role: `SYSTEM_ADMIN` |

---

## UI/UX Security Conventions

1.  **Sidebar Navigation:** The sidebar menu items (Employee, Manager, Finance, Admin) are dynamically rendered based on the claims extracted from the BFF/Keycloak JWT. If a user does not have the `FINANCE` role, the "Finance Workspace" link will not exist in the DOM.
2.  **Hard Navigation Protection:** If a user manually types `/finance/payouts` into the browser URL and they lack the role, the React Router Guards will intercept the request and render the `/404` or `/403` page.
3.  **Data Fetching Guards:** Even if a user bypasses the UI routing, all React Query fetches will inherently fail with a `403 Forbidden` from the API Gateway or Backend service, triggering an Error Boundary that logs the attempt and shows an error state.tempt and shows an error state.