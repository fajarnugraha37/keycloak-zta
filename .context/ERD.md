# Entity Relationship Diagram (ERD)

This document visualizes the relational database schema for the Corporate Expense Platform. The schema strictly follows Domain-Driven Design (DDD) principles and incorporates our Event-Driven Architecture (EDA) patterns such as the Transactional Outbox.

## 1. Core Domain Schema (`expense_schema`) & Shared ACLs

The following diagram illustrates the tables belonging to the Expense Service, including the Local Replica views (CQRS) and the Transactional Outbox table.

```mermaid
erDiagram
    %% Master Data (Read-Only Replicas from Kafka Events)
    user_profiles_view {
        uuid id PK
        string full_name
        string email
        uuid department_id
        string department_name
    }
    
    currency {
        uuid id PK
        string code "e.g., USD, IDR"
        string name
        boolean is_active
    }

    expense_category {
        uuid id PK
        string name "e.g., Meals, Flight"
        numeric(19,4) soft_limit_amount
        uuid limit_currency_id FK
        boolean is_active
    }

    %% Aggregate Root
    expense_report {
        uuid id PK
        string title
        string status "Enum"
        numeric(19,4) total_base_amount
        numeric(19,4) approved_base_amount
        uuid base_currency_id FK "currency.id"
        uuid current_assignee_id FK "user_profiles_view.id (Nullable)"
        uuid current_assignee_group_id "Nullable"
        timestamp submitted_at
        timestamp approved_at
        %% Audit
        timestamp created_at
        uuid created_by FK "user_profiles_view.id"
        timestamp updated_at
        uuid updated_by
        boolean deleted_flag
        timestamp deleted_at
        uuid deleted_by
        integer version "Optimistic Locking"
    }

    %% Child Entities
    expense_line_item {
        uuid id PK
        uuid expense_report_id FK
        string status "Enum"
        uuid expense_category_id FK
        date transaction_date
        string description
        numeric(19,4) original_amount
        uuid original_currency_id FK "currency.id"
        numeric(19,4) exchange_rate
        numeric(19,4) base_currency_amount
        string receipt_url_key
        boolean is_policy_violation
        string violation_reason
        %% Audit
        timestamp created_at
        uuid created_by
        timestamp updated_at
        uuid updated_by
        boolean deleted_flag
        timestamp deleted_at
        uuid deleted_by
    }

    expense_workflow_history {
        uuid id PK
        uuid expense_report_id FK
        uuid expense_line_item_id FK "Nullable"
        string from_status "Enum, Nullable"
        string to_status "Enum"
        uuid actor_id FK "user_profiles_view.id"
        timestamp action_timestamp
        text comment_note "Nullable"
        string attachment_url_key "Nullable"
    }

    %% Infrastructure (Outbox Pattern)
    outbox_events {
        uuid id PK
        string aggregate_type "e.g., ExpenseReport"
        string aggregate_id
        string event_type "e.g., ExpenseApproved"
        jsonb payload
        timestamp created_at
    }

    %% Isolated Authorization Schema (Local to this DB)
    acls {
        uuid id PK
        string resource_type "e.g., ExpenseReport"
        uuid resource_id
        string granted_to_user_id "UUID, Nullable"
        string granted_to_attribute "String, Nullable (e.g., ROLE_FINANCE)"
        string permission_level "READ, WRITE, APPROVE"
    }

    %% Relationships
    expense_report ||--|{ expense_line_item : "contains"
    expense_report ||--|{ expense_workflow_history : "tracks"
    expense_line_item ||--o| expense_workflow_history : "has specific log"
    
    currency ||--o{ expense_report : "base currency"
    currency ||--o{ expense_line_item : "original currency"
    expense_category ||--o{ expense_line_item : "categorizes"
    
    user_profiles_view ||--o{ expense_report : "created by / assigned to"
    user_profiles_view ||--o{ expense_workflow_history : "acted by"
```

## 2. Table Design Notes

*   **Soft Deletes:** Represented by the `deleted_flag`, `deleted_at`, and `deleted_by` columns. Records are never physically deleted from the main tables to preserve referential integrity and audit trails.
*   **Optimistic Locking:** The `expense_report` table includes a `version` column. Any update operation must include the expected version. If the database version is higher, it throws a concurrent modification exception.
*   **Outbox Events:** The `outbox_events` table is monitored by Debezium CDC. It uses a `jsonb` payload for the event data.
*   **Isolated ACLs (`acls`):** Every service maintains its own Access Control List table within its specific schema (e.g., `expense_schema.acls`). This strict isolation prevents cross-schema dependencies. Permissions are synchronized globally (if needed) via Kafka events.
*   **Minutes & Commenting:** The `expense_workflow_history` table doubles as a communication log. Users can add "Minutes" or comments by inserting a row with identical `from_status` and `to_status` values, populating the `comment_note` and `attachment_url_key` fields.

## 3. Notification Service Schema (`notification_schema`)

This schema is exclusively owned by the Notification Service. It tracks idempotency (to prevent sending the same email twice due to Kafka retries) and logs the dispatch history.

```mermaid
erDiagram
    %% Idempotency Key (To handle Kafka duplicate messages safely)
    processed_events {
        uuid event_id PK "UUID from Kafka Message"
        string topic_name
        timestamp processed_at
    }

    %% Email Templates
    notification_template {
        string template_code PK "e.g., EXPENSE_APPROVED"
        string subject_template
        text body_html_template
        boolean is_active
    }

    %% Dispatch History
    notification_log {
        uuid id PK
        string template_code FK
        string recipient_email
        uuid recipient_user_id "Nullable"
        string status "Enum: SENT, FAILED"
        text error_reason "Nullable"
        timestamp sent_at
    }

    %% Isolated Authorization Schema
    acls {
        uuid id PK
        string resource_type "e.g., NotificationTemplate"
        uuid resource_id
        string granted_to_user_id "UUID, Nullable"
        string granted_to_attribute "String, Nullable"
        string permission_level "READ, WRITE"
    }

    notification_template ||--o{ notification_log : "formats"
    processed_events ||--o{ notification_log : "triggers (logical)"
```

## 4. Webhook Ingestor Schema (`webhook_schema`)

This schema tracks incoming webhooks from external providers (like Stripe or corporate banks). It records the raw payloads for auditing and manual replays, and tracks the lifecycle of the webhook. Utilizes **Valkey (Redis)** for distributed Rate Limiting (e.g., Leaky Bucket algorithm) and pushes raw events directly to Kafka.

```mermaid
erDiagram
    %% Webhook Audit & Tracking
    webhook_event_log {
        uuid id PK
        string provider "e.g., STRIPE, BANK"
        string status "Enum: RECEIVED, VALIDATED, PROCESSED_TO_KAFKA, ERROR"
        jsonb raw_payload
        string signature_header
        text error_details "Nullable"
        timestamp received_at
        timestamp processed_at "Nullable"
    }

    %% Infrastructure (Outbox Pattern)
    outbox_events {
        uuid id PK
        string aggregate_type "e.g., Webhook"
        string aggregate_id
        string event_type "e.g., PayoutCompleted"
        jsonb payload
        timestamp created_at
    }

    %% Isolated Authorization Schema
    acls {
        uuid id PK
        string resource_type "e.g., WebhookAudit"
        uuid resource_id
        string granted_to_user_id "UUID, Nullable"
        string granted_to_attribute "String, Nullable (e.g., ROLE_FINANCE)"
        string permission_level "READ"
    }
```

## 5. Other Services (Stateless)
*   **BFF Service (Bun):** 100% Stateless. Does not have a database. Relies entirely on Keycloak for OIDC logic and HTTP cookies for session storage.