# Master Implementation Checklist

**Target Audience:** Project Manager / Lead Developer / AI Agent
**Goal:** Track the execution progress of all development phases for the Corporate Expense Platform.

## Phase 1: Infrastructure & Scaffolding
- [ ] 1.1 Scaffold Monorepo root directory structure (`apps/`, `services/`, `infrastructure/`).
- [ ] 1.2 Create `infrastructure/docker-compose.yml` with PostgreSQL (15+).
- [ ] 1.3 Add Keycloak (23+) to Docker Compose with `realm-export.json`.
- [ ] 1.4 Add Apache Kafka (KRaft mode) to Docker Compose.
- [ ] 1.5 Add MinIO to Docker Compose with default `receipts` bucket.
- [ ] 1.6 Add Valkey (Redis) to Docker Compose.
- [ ] 1.7 Add Kong API Gateway to Docker Compose.
- [ ] 1.8 Add Mailpit to Docker Compose.
- [ ] 1.9 Configure Kong (`kong.yml`) routing for BFF and Expense Service, including JWT plugin and CORS.
- [ ] 1.10 Verify all services run successfully via `docker compose up -d`.

## Phase 2: Database Schema & Migrations
- [ ] 2.1 Create `infrastructure/postgres/init.sql` to initialize `expense_schema`, `notification_schema`, and `webhook_schema`.
- [ ] 2.2 Create Flyway migration script `V1.0.0__init_expense_schema.sql` for Expense Service.
- [ ] 2.3 Define `expense_report`, `expense_line_item`, `expense_workflow_history` with `NUMERIC(19,4)` and audit columns.
- [ ] 2.4 Define `outbox_events` and isolated `acls` table in `expense_schema`.
- [ ] 2.5 Create Flyway migration script `V1.0.0__init_notification_schema.sql` (Templates, Logs, Processed Events, ACLs).
- [ ] 2.6 Create migration script `V1.0.0__init_webhook_schema.sql` for Webhook Ingestor (Logs, Outbox, ACLs).
- [ ] 2.7 Verify schema creation in DBeaver/DataGrip.

## Phase 3: BFF & Authentication Service
- [ ] 3.1 Initialize Bun + Hono project in `apps/bff`.
- [ ] 3.2 Implement `GET /auth/login` redirecting to Keycloak OIDC.
- [ ] 3.3 Implement `GET /auth/callback` to exchange code for tokens.
- [ ] 3.4 Implement HttpOnly cookie generation for `access_token` and `refresh_token`.
- [ ] 3.5 Implement `csrf_token` generation and non-HttpOnly cookie mapping.
- [ ] 3.6 Implement `POST /auth/refresh` for silent token refresh.
- [ ] 3.7 Implement `POST /auth/logout` to revoke tokens and clear cookies.

## Phase 4: Expense Core Service (Backend)
- [ ] 4.1 Scaffold Quarkus project in `services/expense/` with required extensions (Panache, RESTEasy, Flyway, JWT, Validator).
- [ ] 4.2 Establish DDD package structure (`api`, `domain`, `infrastructure`).
- [ ] 4.3 Create Java Entities mapping to the ERD with `@Version` for Optimistic Locking.
- [ ] 4.4 Implement REST Controllers aligning strictly with `.context/openapi.yaml`.
- [ ] 4.5 Implement Repository layer with mandatory ZTA ownership/ACL filtering (`WHERE created_by = ? OR ...`).
- [ ] 4.6 Implement the Transactional Outbox logic for Expense state transitions (Approved/Clarification).
- [ ] 4.7 Implement `POST /api/v1/expenses/{id}/receipt` utilizing Proxy Stream to MinIO and Magic Byte validation.
- [ ] 4.8 Implement `GET /api/v1/expenses/{id}/receipt` generating MinIO Presigned URLs.
- [ ] 4.9 Ensure all API exceptions are formatted as RFC 7807 Problem Details.

## Phase 5: Notification & Webhook Services
- [ ] 5.1 Initialize Go/Rust project in `services/webhook-ingestor/`.
- [ ] 5.2 Implement HMAC Signature validation and Valkey-based Rate Limiting for incoming webhooks.
- [ ] 5.3 Implement database transaction inserting raw payload to `webhook_event_log` and `outbox_events`.
- [ ] 5.4 Initialize Kafka Connect / Debezium to stream outbox events from Postgres to Kafka.
- [ ] 5.5 Implement Quarkus Kafka Consumer in `services/notification/`.
- [ ] 5.6 Implement Idempotency check against `processed_events` table.
- [ ] 5.7 Implement Qute template rendering and Mailpit SMTP dispatch.
- [ ] 5.8 Configure Dead Letter Queue (DLQ) routing for failing notification events.

## Phase 6: Frontend UI & Integration
- [ ] 6.1 Scaffold Next.js (App Router) project in `apps/frontend/` with Tailwind, Zustand, and React Query.
- [ ] 6.2 Establish Feature-Sliced Atomic Design directory structure (`src/features/...`).
- [ ] 6.3 Configure Axios instance with `withCredentials: true` and a Request Interceptor to attach `X-CSRF-Token` header.
- [ ] 6.4 Implement global React Error Boundary to catch 401/403 HTTP errors and redirect to `/auth/login`.
- [ ] 6.5 Implement Role-Based rendering logic for the Navigation Sidebar based on JWT claims.
- [ ] 6.6 Build Employee Workspace components (Dashboard, Create Wizard, History).
- [ ] 6.7 Build Manager Workspace components (Dashboard, Approvals List, Detail/Action view).
- [ ] 6.8 Build Finance Workspace components (Dashboard, Payout trigger view).
- [ ] 6.9 Build Admin Workspace components (Master Data CRUD, Webhook logs).
- [ ] 6.10 Ensure all API interactions reside in Headless Custom Hooks (`useQuery`/`useMutation`).