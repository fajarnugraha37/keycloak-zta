# Phase 2: Database Schema & Migrations

**Target Audience:** Database Admin / Backend Developer / AI Agent
**Goal:** Create the exact relational schema defined in `.context/ERD.md` using Flyway migration scripts.

## Step 2.1: Schema Initialization
Inside `infrastructure/postgres/init.sql` (mounted to `/docker-entrypoint-initdb.d/` in docker-compose), ensure the databases and schemas are created:
```sql
CREATE DATABASE expensedb;
\c expensedb;
CREATE SCHEMA expense_schema;
CREATE SCHEMA notification_schema;
CREATE SCHEMA webhook_schema;
```

## Step 2.2: Expense Service Migrations (Flyway)
Inside `services/expense/src/main/resources/db/migration/`, create `V1.0.0__init_expense_schema.sql`.

**STRICT RULES FOR THIS SCRIPT:**
1.  All tables must be prefixed with the schema: `CREATE TABLE expense_schema.expense_report (...)`.
2.  Use `UUID` for all IDs. `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`.
3.  Use `NUMERIC(19,4)` for all monetary fields (`original_amount`, `exchange_rate`, etc.).
4.  Add Audit Columns to ALL domain tables: `created_at TIMESTAMP DEFAULT NOW()`, `created_by UUID`, `updated_at TIMESTAMP`, `updated_by UUID`, `deleted_flag BOOLEAN DEFAULT FALSE`, `deleted_at TIMESTAMP`, `deleted_by UUID`.
5.  Implement the Outbox Table: `CREATE TABLE expense_schema.outbox_events (id UUID PRIMARY KEY, aggregate_type VARCHAR, aggregate_id VARCHAR, event_type VARCHAR, payload JSONB, created_at TIMESTAMP DEFAULT NOW());`
6.  Implement the Isolated ACL Table: `CREATE TABLE expense_schema.acls (id UUID PRIMARY KEY, resource_type VARCHAR, resource_id UUID, granted_to_user_id UUID, granted_to_attribute VARCHAR, permission_level VARCHAR);`

*Reference `.context/ERD.md` for the exact columns required for `user_profiles_view`, `currency`, `expense_category`, `expense_report`, `expense_line_item`, and `expense_workflow_history`.*

## Step 2.3: Notification Service Migrations
Inside `services/notification/src/main/resources/db/migration/`, create `V1.0.0__init_notification_schema.sql`.
*   Create tables: `processed_events`, `notification_template`, `notification_log`, and `acls`.
*   Prefix all with `notification_schema.`.

## Step 2.4: Webhook Ingestor Migrations
If using Go/Rust, place migrations in `services/webhook-ingestor/migrations/V1__init.sql`.
*   Create tables: `webhook_event_log`, `outbox_events`, `acls`.
*   Prefix all with `webhook_schema.`.

## Definition of Done (DoD)
- Connecting to the PostgreSQL container via DBeaver/DataGrip shows all 3 schemas populated with the correct tables, foreign keys, and `NUMERIC(19,4)` data types.