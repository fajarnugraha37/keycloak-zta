## Problem Statement

Corporate expense reporting is currently slow, lacks granular approval controls, and is vulnerable to security risks such as unauthorized access and CSRF attacks. Finance teams lack visibility and secure, automated ways to handle payouts and audit webhooks from payment providers. The system needs to be scalable, secure (Zero Trust Architecture), and maintain data consistency across distributed microservices.

## Solution

A comprehensive, B2B SaaS Corporate Expense & Reimbursement Platform built on a Zero Trust Architecture (ZTA). It utilizes a microservices approach with a dedicated BFF for secure authentication (HttpOnly cookies + CSRF protection), an API Gateway (Kong) for policy enforcement, and domain-specific services for Expenses, Notifications, and Webhook ingestion. The system supports multi-currency, granular line-item partial approvals, and ensures data consistency using the Transactional Outbox pattern via Kafka and Debezium.

## User Stories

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

## Implementation Decisions

- **Zero Trust Architecture (ZTA):** Enforced at network (mTLS via Smallstep CA) and application layers.
- **Frontend & BFF:** Next.js (SSG) for the declarative UI using Atomic Design and headless logic (custom hooks). Bun/Hono BFF service handles Keycloak OIDC flows, issuing HttpOnly cookies and implementing Double Submit Cookie CSRF protection.
- **Gateway:** Kong API Gateway handles JWT signature validation, rate limiting (Valkey), and routing.
- **Microservices:** Built with Java Quarkus (Expense Core, Notification) for robust domain logic and Go/Rust/Node (Webhook Ingestor) for high-performance edge ingestion.
- **Data Isolation:** PostgreSQL databases with isolated schemas per service (Database-per-Service pattern). No shared ACL tables; each service maintains its own `acls` synchronized via Kafka if needed.
- **Event-Driven Consistency:** Apache Kafka and Debezium CDC for Transactional Outbox pattern to prevent dual-write issues between DB and message broker. Dead Letter Queues (DLQ) for resilience.
- **Secure Storage:** MinIO for S3-compatible file storage. Uploads are proxy-streamed via the Backend to validate magic bytes and size limits. Downloads utilize short-lived Presigned URLs to prevent memory spikes.
- **Authorization:** Attribute-Based Access Control (ABAC) implemented via isolated `acls` tables and implicit ownership checks executed directly within SQL queries.
- **Domain Modeling:** Hierarchical Aggregate Root (`ExpenseReport` -> `ExpenseLineItem`). Status transitions tracked in an append-only `expense_workflow_history` table serving as an audit log and communication channel (minutes).

## Testing Decisions

- A good test in this project validates external behavior and business outcomes (e.g., specific state transitions and event emissions) rather than mocking internal private methods.
- **Target Coverage:** A minimum of 80% line coverage is strictly required for the selected core modules.
- **Expense Core Service:** Deep unit tests for the State Transition Engine (validating complex rules like partial approvals, budget limit flags, and immutability rules). Unit tests for the File Validator Stream (testing chunk inspection). Integration tests for Repository and Outbox generation.
- **Webhook Ingestor Module:** Exhaustive unit testing of the HMAC Validator pure functions against various mocked payload/signature combinations. Integration testing of Valkey rate-limiting logic and outbox event persistence.
- **Frontend Application Module:** Unit tests focused on headless custom hooks (business logic/data fetching via React Query) using React Testing Library. Components tested for pure declarative rendering based on props, avoiding UI test brittleness.

## Out of Scope

- Advanced OCR or AI-based automated receipt scanning and data extraction.
- Direct integration with enterprise accounting software (e.g., SAP, Xero) for general ledger posting.
- Handling or routing of physical (paper) receipts.
- Payroll tax calculations and localized deductions.

## Further Notes

- The system heavily relies on correlation IDs (`trace_id`) injected by Kong and tracked via MDC in logs for distributed debugging across microservices.
- API contracts are strictly defined and locked in an OpenAPI 3.0 specification (`openapi.yaml`), guiding parallel frontend and backend development.