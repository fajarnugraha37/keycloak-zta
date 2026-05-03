# Product Requirements Document (PRD) & Domain Model

## 1. Product Overview
The Corporate Expense & Reimbursement Platform is a B2B SaaS application designed to streamline the process of submitting, reviewing, and paying out employee expenses. It is built on a Zero Trust Architecture (ZTA) to ensure strict data security and compliance.

## 2. Domain-Driven Design (DDD) Model

### 2.1. Bounded Context: Expense Management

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

### 2.2. Reference Tables (Master Data)
To ensure flexibility without hardcoding, the following entities are managed as reference tables (not Enums):
*   **`ExpenseCategory`**: Managed by Finance (e.g., "Meals", "Flights"). Includes configurable properties like `soft_limit_amount`.
*   **`Currency`**: ISO currency codes and active configurations.

### 2.3. Business Rules & Policies
*   **Soft Budget Limits:** The system enforces "Soft Limits" on expense categories (e.g., Meals max $50/day). If a line item exceeds this limit, the system does not block the submission. Instead, it flags the `ExpenseLineItem` with `is_policy_violation = true` and records the reason. The Manager retains the final authority to approve or reject the flagged item.
*   **Partial Approval (Line-Item Level Approval):** Managers have the granularity to approve or reject individual `ExpenseLineItem`s rather than the entire report. 
    *   If all items are approved, the `ExpenseReport` status becomes `APPROVED`.
    *   If some items are approved and some are rejected, the `ExpenseReport` status becomes `PARTIALLY_APPROVED`.
    *   Only the `approved_amount` will be sent to the Finance department for payout. The employee must create a new report for rejected items if they wish to dispute or fix them; they cannot alter a report that has already reached a finalized state.
*   **Finance Payout (Manual Trigger):** Payouts to the payment gateway are strictly triggered manually by a Finance actor. The system does not automatically disburse funds upon Manager approval. This ensures cash flow management and compliance.
*   **Seeking Clarification (Finance Escalation):** Before or during the payout process, if Finance identifies an issue (e.g., missing receipts, incorrect bank details), they can halt the process and transition the report to `CLARIFICATION_REQUESTED`, attaching a `clarification_note`. The report is essentially "un-approved" and sent back down the chain. The employee must revise the specific items and re-submit, prompting a new round of Manager approval.
*   **Payment Failures:** If the external Payment Provider rejects the transfer (e.g., invalid bank account), the system transitions the report to `PAYMENT_FAILED`. At this stage, the report is locked from Employee/Manager edits. Only Finance can intervene (e.g., update the bank details in the external system) and trigger a manual Retry.
*   **Immutable Submissions:** Once an `ExpenseReport` transitions from `DRAFT` to `SUBMITTED`, the employee can no longer add, edit, or delete `LineItems`.

### 2.4. Master Data Management & Data Enrichment (CQRS/Event Sourcing)
To prevent the N+1 query problem and cross-service synchronous latency when displaying user names and department names in the UI, the Expense Service uses a **Read-Only Local Replica** pattern.
*   **Source of Truth:** Keycloak remains the SSOT for User Identity and Attributes.
*   **Event Propagation:** Keycloak (via an event listener SPI or external sync job) publishes domain events to Kafka whenever a user is created, updated, or deleted (e.g., `UserUpdatedEvent`).
*   **Local Materialized Views:** The Expense Service consumes these events and updates local, read-only tables (e.g., `user_profiles_view` containing `user_id`, `full_name`, `department_id`, `department_name`).
*   **Querying:** When returning a list of `ExpenseReports`, the backend performs a local SQL `JOIN` with the `user_profiles_view` to enrich the response with human-readable names. It NEVER synchronously calls Keycloak to fetch user profiles.

### 2.5. Webhook Ingestion & Auditing
The Webhook Ingestor Service is fully stateful. To ensure traceability of payment status callbacks from external providers (like Stripe or corporate banks):
*   **Audit Trail:** Every incoming webhook is persisted in the `webhook_schema` database with its raw JSON payload and signature.
*   **Lifecycle Tracking:** The ingestor tracks the status of each webhook (`RECEIVED`, `VALIDATED`, `PROCESSED_TO_KAFKA`, `ERROR`).
*   **Replayability:** If the downstream Kafka cluster is down, or the HMAC validation fails due to a configuration error, the raw payload remains securely stored in the DB, allowing Finance operations to replay the webhook manually once the issue is resolved.