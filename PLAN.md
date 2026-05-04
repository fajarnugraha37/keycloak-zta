# API Integration & Real Data Implementation Plan

This document outlines the phased strategy to replace all mock data in the frontend with real data fetched from the backend microservices (Java Quarkus & Go). It also includes the necessary backend modifications to satisfy the UI's data requirements.

## Phase 1: API Foundation & Contract Audit
*Goal: Establish strict TypeScript interfaces and address missing endpoints in the OpenAPI contract.*

*   **Task 1.1: OpenAPI Contract Updates**
    *   **Dashboard Metrics:** The frontend requires aggregated metrics (e.g., total pending, total paid, spend by department). Currently, `openapi.yaml` lacks metric endpoints.
    *   *Action:* Define `GET /api/v1/metrics/expenses` with role-based query params (`role=EMPLOYEE|MANAGER|FINANCE`) in `openapi.yaml`.
    *   *Action:* Define endpoints for Admin Users (`GET /api/v1/admin/users`) if they don't exist.
*   **Task 1.2: TypeScript DTO Generation**
    *   Create a centralized `types/api.ts` file containing all interfaces mapped exactly to the OpenAPI schemas (e.g., `ExpenseReportDTO`, `PaginationMeta`, `RFC7807Error`).
*   **Task 1.3: Core API Hooks Setup**
    *   Create reusable React Query factory hooks (e.g., `usePaginatedQuery`) that automatically handle the `data` and `meta` envelope from `apiFetch`.

## Phase 2: Master Data & Admin Workspace
*Goal: Connect the reference data tables first, as they are dependencies for creating expenses.*

*   **Task 2.1: Categories API Integration**
    *   **Backend:** Ensure the Quarkus Expense Service implements `GET /api/v1/admin/categories` and `POST /api/v1/admin/categories`.
    *   **Frontend:** Replace `mockCategories` in `/admin/categories` with `useQuery` and `useMutation`.
*   **Task 2.2: Currencies API Integration**
    *   **Backend:** Implement `GET /api/v1/admin/currencies` in the Quarkus backend.
    *   **Frontend:** Replace `mockCurrencies` in `/admin/currencies`.
*   **Task 2.3: Users & System Health**
    *   **Backend:** Create an endpoint or use Keycloak's Admin API to fetch the synced user list.
    *   **Frontend:** Connect `/admin/users` to the API. Update the Admin Dashboard to fetch actual system health statuses (e.g., calling `/auth/health/ready` for BFF/Keycloak health).

## Phase 3: Employee Workspace Integration
*Goal: Enable the core expense submission flow with real database persistence.*

*   **Task 3.1: Expense Creation Wizard**
    *   **Frontend:** Update `ExpenseGeneralForm` and `ExpenseLineItemManager` to fetch `CATEGORIES` and `CURRENCIES` from the backend via React Query.
    *   **Frontend:** Connect the `simulateUpload` function to actually `POST /api/v1/expenses/receipt` (multipart/form-data) using `apiFetch`.
    *   **Frontend:** Connect the final `Submit` button in `ExpenseReviewSummary` to `POST /api/v1/expenses`.
*   **Task 3.2: Expense List & Dashboard**
    *   **Backend:** Ensure `GET /api/v1/expenses` filters correctly for the logged-in employee (`created_by`).
    *   **Frontend:** Replace `mockData` in `ExpenseList.tsx`. Connect `PaginationControls` to the `meta.total_pages` from the API.
    *   **Frontend:** Connect the `EmployeeDashboardRoute` to `GET /api/v1/metrics/expenses?role=EMPLOYEE`.

## Phase 4: Manager Workspace Integration
*Goal: Connect the workflow engine for approvals.*

*   **Task 4.1: Approval Queue & Dashboard**
    *   **Backend:** Implement `GET /api/v1/expenses?status=SUBMITTED` with ABAC (Manager sees only expenses from their department).
    *   **Frontend:** Connect `ApprovalQueueRoute` to the real API. Connect the Manager Dashboard to the metric endpoints.
*   **Task 4.2: Detail View & Receipt Preview**
    *   **Frontend:** Update `ApprovalDetailRoute` to fetch the specific `ExpenseReport`.
    *   **Frontend:** Update `ReceiptPreviewer` to execute `GET /api/v1/expenses/{id}/receipt` using `apiFetch`. Since the API returns a 302 Redirect to MinIO, ensure `apiFetch` handles the redirect correctly or returns the URL for the `<img src={...}>` tag.
*   **Task 4.3: Partial/Full Approval Mutations**
    *   **Frontend:** Connect `ApprovalActionBar` to `POST /api/v1/expenses/{id}/approve`. Pass the `line_item_actions` array containing `APPROVE` or `REJECT` for each item.

## Phase 5: Finance & Webhook Audits
*Goal: Connect disbursements and external event monitoring.*

*   **Task 5.1: Finance Payouts**
    *   **Frontend:** Connect `/finance/payouts` to `GET /api/v1/expenses?status=APPROVED`.
    *   **Frontend:** Connect the "Mark as Paid" button to `POST /api/v1/expenses/{id}/payout`.
    *   **Frontend:** Connect "Seek Clarification" to `POST /api/v1/expenses/{id}/clarify` (sending the clarification note).
*   **Task 5.2: Recharts Integration**
    *   **Frontend:** Connect `ChartWidget` in the Finance Dashboard to the real spend metrics array from the backend.
*   **Task 5.3: Webhook Ingestor Logs**
    *   **Backend:** Ensure the Go Webhook Ingestor service implements `GET /api/v1/admin/webhooks` and `POST /api/v1/admin/webhooks/{id}/replay`.
    *   **Frontend:** Replace `mockWebhooks` with the real data, ensuring the JSON payload viewer works correctly with the real database payload strings.