# Product Requirements Document (PRD) & Domain Model

## 1. Product 

### 1.1. Overview

The Corporate Expense & Reimbursement Platform is a B2B SaaS application designed to streamline the process of submitting, reviewing, and paying out employee expenses. It is built on a Zero Trust Architecture (ZTA) to ensure strict data security and compliance.

### 1.2. Problem Statement

Corporate expense reporting is currently slow, lacks granular approval controls, and is vulnerable to security risks such as unauthorized access and CSRF attacks. Finance teams lack visibility and secure, automated ways to handle payouts and audit webhooks from payment providers. The system needs to be scalable, secure (Zero Trust Architecture), and maintain data consistency across distributed microservices.

### 1.3. Solution

A comprehensive, B2B SaaS Corporate Expense & Reimbursement Platform built on a Zero Trust Architecture (ZTA). It utilizes a microservices approach with a dedicated BFF for secure authentication (HttpOnly cookies + CSRF protection), an API Gateway (Kong) for policy enforcement, and domain-specific services for Expenses, Notifications, and Webhook ingestion. The system supports multi-currency, granular line-item partial approvals, and ensures data consistency using the Transactional Outbox pattern via Kafka and Debezium.


## 2. User Stories

1. As an Employee, I want to log into the platform securely, so that my session is protected from XSS and CSRF attacks.
2. As an Employee, I want to see a dashboard of my expenses, so that I know the status of my reimbursements.
3. As an Employee, I want to create a new expense report with multiple line items, so that I can group related expenses for a single business trip.
4. As an Employee, I want to select categories and currencies for each line item, so that my expenses are accurately categorized and calculated in base currency.
5. As an Employee, I want to upload receipt files for my expenses securely, so that I have proof of purchase without risking malware uploads.
6. As an Employee, I want to submit a draft expense report, so that my manager can review it.
7. As an Employee, I want to view the history and comments on my expense reports, so that I understand why an item was rejected or needs clarification.
8. As an Employee, I want to edit a draft or clarification-requested expense report, so that I can fix errors identified by my manager or finance.
9. As a Manager, I want to see a dashboard of pending approvals for my team, so that I can manage my approval workload.
10. As a Manager, I want to review the details and receipts of an expense report, so that I can verify its legitimacy.
11. As a Manager, I want to see if any line items violate company policy (soft limits), so that I can make informed approval decisions.
12. As a Manager, I want to approve or reject an entire expense report, so that I can quickly process straightforward submissions.
13. As a Manager, I want to approve or reject individual line items (partial approval), so that valid expenses can be paid out while invalid ones are held back.
14. As a Manager, I want to add comments/minutes when taking an action, so that the employee knows the reason for my decision.
15. As a Finance user, I want to see a dashboard of approved expenses awaiting payout, so that I can process disbursements.
16. As a Finance user, I want to manually trigger the payout process for an approved expense, so that funds are securely disbursed via our payment provider.
17. As a Finance user, I want to transition a report to "Clarification Requested" and add a note, so that issues found during final review can be addressed by the employee.
18. As a Finance user, I want the system to handle payment provider webhooks asynchronously, so that payouts are tracked reliably even under high load.
19. As a Finance user, I want to retry failed payouts, so that technical or bank errors can be resolved.
20. As a System Admin, I want to manage expense categories and soft limits, so that the system reflects current company policies.
21. As a System Admin, I want to manage supported currencies, so that employees can submit expenses in various denominations.
22. As a System Admin, I want to view a read-only list of users synced from the IdP, so that I can verify data consistency.
23. As a System Admin, I want to manage manual explicit ACLs, so that I can grant exceptional access when needed.
24. As a System Admin, I want to view webhook audit logs and manually replay failed webhooks, so that system integrations remain robust.
25. As a System Admin, I want to manage email notification templates and view dispatch logs, so that communication remains reliable.


## 3. Implementation Decisions

- **Zero Trust Architecture (ZTA):** Enforced at network (mTLS via Smallstep CA) and application layers.
- **Frontend & BFF:** Vite React Router (CSR) for the declarative UI using Atomic Design and headless logic (custom hooks). Bun/Hono BFF service handles Keycloak OIDC flows, issuing HttpOnly cookies and implementing Double Submit Cookie CSRF protection.
- **Gateway:** Kong API Gateway handles JWT signature validation, rate limiting (Valkey), and routing.
- **Microservices:** Built with Java Quarkus (Expense Core, Notification) for robust domain logic and Go/Rust/Node (Webhook Ingestor) for high-performance edge ingestion.
- **Data Isolation:** PostgreSQL databases with isolated schemas per service (Database-per-Service pattern). No shared ACL tables; each service maintains its own `acls` synchronized via Kafka if needed.
- **Event-Driven Consistency:** Apache Kafka and Debezium CDC for Transactional Outbox pattern to prevent dual-write issues between DB and message broker. Dead Letter Queues (DLQ) for resilience.
- **Secure Storage:** MinIO for S3-compatible file storage. Uploads are proxy-streamed via the Backend to validate magic bytes and size limits. Downloads utilize short-lived Presigned URLs to prevent memory spikes.
- **Authorization:** Attribute-Based Access Control (ABAC) implemented via isolated `acls` tables and implicit ownership checks executed directly within SQL queries.
- **Domain Modeling:** Hierarchical Aggregate Root (`ExpenseReport` -> `ExpenseLineItem`). Status transitions tracked in an append-only `expense_workflow_history` table serving as an audit log and communication channel (minutes).

## 4. Domain-Driven Design (DDD) Model

### 4.1. Bounded Context: Expense Management

This context manages the core lifecycle of expense submissions and approvals.

#### Aggregate Root: `ExpenseReport`
An `ExpenseReport` represents a logical grouping of expenses (e.g., "Business Trip to Tokyo - May 2026"). It acts as the Aggregate Root.

**Properties:**
*   `id`: UUID
*   `title`: String (e.g., "Client Meeting Q2")
*   `status`: Enum (DRAFT, SUBMITTED, CLARIFICATION_REQUESTED, PARTIALLY_APPROVED, APPROVED, REJECTED, PROCESSING_PAYMENT, PARTIALLY_PAID, PAYMENT_FAILED, PAID)
*   `total_base_amount`: Monetary Value (Sum of all line items converted to the corporate base currency)
*   `approved_base_amount`: Monetary Value
*   `base_currency_id`: UUID (Reference to Corporate Base Currency)
*   `current_assignee_id`: UUID (Nullable - The specific user currently responsible for the next action)
*   `current_assignee_group_id`: UUID (Nullable - The department or role group queue, e.g., 'Finance Team')
*   `submitted_at`: Timestamp
*   `approved_at`: Timestamp
*   **Audit Columns (Mandatory):**
    *   `created_at`: Timestamp
    *   `created_by`: User ID (Owner)
    *   `updated_at`: Timestamp
    *   `updated_by`: User ID
    *   `deleted_flag`: Boolean
    *   `deleted_at`: Timestamp
    *   `deleted_by`: User ID

#### Child Entity: `ExpenseLineItem`
Represents a single transaction within a report.
*   `id`: UUID
*   `expense_report_id`: UUID (FK)
*   `status`: Enum (PENDING, CLARIFICATION_REQUESTED, APPROVED, REJECTED)
*   `expense_category_id`: UUID (Reference to an external `ExpenseCategory` table, allowing dynamic category management by Finance)
*   `transaction_date`: Date
*   `description`: String
*   **Currency & Multi-Currency Handling:**
    *   `original_amount`: Monetary Value
    *   `original_currency_id`: UUID (Reference to `Currency` table)
    *   `exchange_rate`: Decimal (Rate applied on the transaction date)
    *   `base_currency_amount`: Monetary Value (Calculated: `original_amount * exchange_rate`)
*   `receipt_url_key`: String (MinIO object reference)
*   `is_policy_violation`: Boolean (Flagged if it exceeds soft limits)
*   `violation_reason`: String
*   **Audit Columns (Mandatory):**
    *   `created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_flag`, `deleted_at`, `deleted_by`

#### Child Entity: `ExpenseWorkflowHistory` (Transition Log & Minutes)
An append-only log tracking every state change, ensuring compliance and providing a mechanism for communication (minutes/comments) between actors during transitions.
*   `id`: UUID
*   `expense_report_id`: UUID (FK)
*   `expense_line_item_id`: UUID (Nullable - if the comment is specific to one line item)
*   `from_status`: Enum (Nullable)
*   `to_status`: Enum
*   `actor_id`: User ID (Who performed the action)
*   `action_timestamp`: Timestamp
*   `comment_note`: Text (Minutes/clarification details provided by the actor)
*   `attachment_url_key`: String (Nullable - MinIO reference for supplementary documents proving clarification)

### 4.2. Reference Tables (Master Data)
To ensure flexibility without hardcoding, the following entities are managed as reference tables (not Enums):
*   **`ExpenseCategory`**: Managed by Finance (e.g., "Meals", "Flights"). Includes configurable properties like `soft_limit_amount`.
*   **`Currency`**: ISO currency codes and active configurations.

### 4.3. Business Rules & Policies
*   **Soft Budget Limits:** The system enforces "Soft Limits" on expense categories (e.g., Meals max $50/day). If a line item exceeds this limit, the system does not block the submission. Instead, it flags the `ExpenseLineItem` with `is_policy_violation = true` and records the reason. The Manager retains the final authority to approve or reject the flagged item.
*   **Partial Approval (Line-Item Level Approval):** Managers have the granularity to approve or reject individual `ExpenseLineItem`s rather than the entire report. 
    *   If all items are approved, the `ExpenseReport` status becomes `APPROVED`.
    *   If some items are approved and some are rejected, the `ExpenseReport` status becomes `PARTIALLY_APPROVED`.
    *   Only the `approved_amount` will be sent to the Finance department for payout. The employee must create a new report for rejected items if they wish to dispute or fix them; they cannot alter a report that has already reached a finalized state.
*   **Finance Payout (Manual Trigger):** Payouts to the payment gateway are strictly triggered manually by a Finance actor. The system does not automatically disburse funds upon Manager approval. This ensures cash flow management and compliance.
*   **Seeking Clarification (Finance Escalation):** Before or during the payout process, if Finance identifies an issue (e.g., missing receipts, incorrect bank details), they can halt the process and transition the report to `CLARIFICATION_REQUESTED`, attaching a `clarification_note`. The report is essentially "un-approved" and sent back down the chain. The employee must revise the specific items and re-submit, prompting a new round of Manager approval.
*   **Payment Failures:** If the external Payment Provider rejects the transfer (e.g., invalid bank account), the system transitions the report to `PAYMENT_FAILED`. At this stage, the report is locked from Employee/Manager edits. Only Finance can intervene (e.g., update the bank details in the external system) and trigger a manual Retry.
*   **Immutable Submissions:** Once an `ExpenseReport` transitions from `DRAFT` to `SUBMITTED`, the employee can no longer add, edit, or delete `LineItems`.

### 4.4. Master Data Management & Data Enrichment (CQRS/Event Sourcing)
To prevent the N+1 query problem and cross-service synchronous latency when displaying user names and department names in the UI, the Expense Service uses a **Read-Only Local Replica** pattern.
*   **Source of Truth:** Keycloak remains the SSOT for User Identity and Attributes.
*   **Event Propagation:** Keycloak (via an event listener SPI or external sync job) publishes domain events to Kafka whenever a user is created, updated, or deleted (e.g., `UserUpdatedEvent`).
*   **Local Materialized Views:** The Expense Service consumes these events and updates local, read-only tables (e.g., `user_profiles_view` containing `user_id`, `full_name`, `department_id`, `department_name`).
*   **Querying:** When returning a list of `ExpenseReports`, the backend performs a local SQL `JOIN` with the `user_profiles_view` to enrich the response with human-readable names. It NEVER synchronously calls Keycloak to fetch user profiles.

### 4.5. Webhook Ingestion & Auditing
The Webhook Ingestor Service is fully stateful. To ensure traceability of payment status callbacks from external providers (like Stripe or corporate banks):
*   **Audit Trail:** Every incoming webhook is persisted in the `webhook_schema` database with its raw JSON payload and signature.
*   **Lifecycle Tracking:** The ingestor tracks the status of each webhook (`RECEIVED`, `VALIDATED`, `PROCESSED_TO_KAFKA`, `ERROR`).
*   **Replayability:** If the downstream Kafka cluster is down, or the HMAC validation fails due to a configuration error, the raw payload remains securely stored in the DB, allowing Finance operations to replay the webhook manually once the issue is resolved.


## 5. Testing Decisions

- A good test in this project validates external behavior and business outcomes (e.g., specific state transitions and event emissions) rather than mocking internal private methods.
- **Target Coverage:** A minimum of 80% line coverage is strictly required for the selected core modules.
- **Expense Core Service:** Deep unit tests for the State Transition Engine (validating complex rules like partial approvals, budget limit flags, and immutability rules). Unit tests for the File Validator Stream (testing chunk inspection). Integration tests for Repository and Outbox generation.
- **Webhook Ingestor Module:** Exhaustive unit testing of the HMAC Validator pure functions against various mocked payload/signature combinations. Integration testing of Valkey rate-limiting logic and outbox event persistence.
- **Frontend Application Module:** Unit tests focused on headless custom hooks (business logic/data fetching via React Query) using React Testing Library. Components tested for pure declarative rendering based on props, avoiding UI test brittleness.

## 6. Out of Scope

- Advanced OCR or AI-based automated receipt scanning and data extraction.
- Direct integration with enterprise accounting software (e.g., SAP, Xero) for general ledger posting.
- Handling or routing of physical (paper) receipts.
- Payroll tax calculations and localized deductions.

## 7. Further Notes

- The system heavily relies on correlation IDs (`trace_id`) injected by Kong and tracked via MDC in logs for distributed debugging across microservices.
- API contracts are strictly defined and locked in an OpenAPI 3.0 specification (`openapi.yaml`), guiding parallel frontend and backend development.