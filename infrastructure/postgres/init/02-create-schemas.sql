-- =============================================================================
-- PostgreSQL Initialization: Application Schemas (zta_db)
-- Database-per-Service pattern via isolated schemas
-- =============================================================================
\connect zta_db

-- ---------------------------------------------------------------------------
-- 1. Expense Management Schema
-- ---------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS expense_schema AUTHORIZATION zta_user;

-- Reference Tables (Master Data)
CREATE TABLE expense_schema.currency (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code          VARCHAR(5)   NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    is_active     BOOLEAN      NOT NULL DEFAULT true,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE expense_schema.expense_category (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name              VARCHAR(100)     NOT NULL,
    soft_limit_amount NUMERIC(19,4),
    limit_currency_id UUID             REFERENCES expense_schema.currency(id),
    is_active         BOOLEAN          NOT NULL DEFAULT true,
    created_at        TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ      NOT NULL DEFAULT now()
);

-- Local Read-Only Replica (CQRS — populated via Kafka events from Keycloak)
CREATE TABLE expense_schema.user_profiles_view (
    id              UUID PRIMARY KEY,
    full_name       VARCHAR(255) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    department_id   UUID,
    department_name VARCHAR(255),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Aggregate Root
CREATE TABLE expense_schema.expense_report (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title                   VARCHAR(255)     NOT NULL,
    status                  VARCHAR(30)      NOT NULL DEFAULT 'DRAFT',
    total_base_amount       NUMERIC(19,4)    NOT NULL DEFAULT 0,
    approved_base_amount    NUMERIC(19,4)    NOT NULL DEFAULT 0,
    base_currency_id        UUID             NOT NULL REFERENCES expense_schema.currency(id),
    current_assignee_id     UUID,
    current_assignee_group_id UUID,
    submitted_at            TIMESTAMPTZ,
    approved_at             TIMESTAMPTZ,
    -- Audit columns
    created_at              TIMESTAMPTZ      NOT NULL DEFAULT now(),
    created_by              UUID             NOT NULL,
    updated_at              TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_by              UUID,
    deleted_flag            BOOLEAN          NOT NULL DEFAULT false,
    deleted_at              TIMESTAMPTZ,
    deleted_by              UUID,
    -- Optimistic locking
    version                 INTEGER          NOT NULL DEFAULT 0
);

-- Child Entity
CREATE TABLE expense_schema.expense_line_item (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_report_id   UUID             NOT NULL REFERENCES expense_schema.expense_report(id) ON DELETE RESTRICT,
    status              VARCHAR(30)      NOT NULL DEFAULT 'PENDING',
    expense_category_id UUID             NOT NULL REFERENCES expense_schema.expense_category(id),
    transaction_date    DATE             NOT NULL,
    description         TEXT,
    -- Multi-currency handling
    original_amount         NUMERIC(19,4) NOT NULL,
    original_currency_id    UUID          NOT NULL REFERENCES expense_schema.currency(id),
    exchange_rate           NUMERIC(19,6),
    base_currency_amount    NUMERIC(19,4) NOT NULL,
    -- File storage
    receipt_url_key     VARCHAR(500),
    -- Policy violation flags
    is_policy_violation BOOLEAN          NOT NULL DEFAULT false,
    violation_reason    TEXT,
    -- Audit columns
    created_at          TIMESTAMPTZ      NOT NULL DEFAULT now(),
    created_by          UUID             NOT NULL,
    updated_at          TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_by          UUID,
    deleted_flag        BOOLEAN          NOT NULL DEFAULT false,
    deleted_at          TIMESTAMPTZ,
    deleted_by          UUID
);

CREATE INDEX idx_line_item_report ON expense_schema.expense_line_item(expense_report_id);

-- Workflow History (Transition Log & Minutes)
CREATE TABLE expense_schema.expense_workflow_history (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_report_id      UUID         NOT NULL REFERENCES expense_schema.expense_report(id) ON DELETE CASCADE,
    expense_line_item_id   UUID         REFERENCES expense_schema.expense_line_item(id),
    from_status            VARCHAR(30),
    to_status              VARCHAR(30)  NOT NULL,
    actor_id               UUID         NOT NULL,
    action_timestamp       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    comment_note           TEXT,
    attachment_url_key     VARCHAR(500)
);

CREATE INDEX idx_workflow_report ON expense_schema.expense_workflow_history(expense_report_id);

-- Transactional Outbox (Debezium CDC)
CREATE TABLE expense_schema.outbox_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type  VARCHAR(100) NOT NULL,
    aggregate_id    UUID         NOT NULL,
    event_type      VARCHAR(100) NOT NULL,
    payload         JSONB        NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Isolated ACLs (Fine-Grained Authorization)
CREATE TABLE expense_schema.acls (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_type        VARCHAR(100) NOT NULL,
    resource_id          UUID         NOT NULL,
    granted_to_user_id   UUID,
    granted_to_attribute VARCHAR(255),
    permission_level     VARCHAR(20)  NOT NULL,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_acls_resource ON expense_schema.acls(resource_type, resource_id);
CREATE INDEX idx_acls_user ON expense_schema.acls(granted_to_user_id);

-- Seed: corporate base currency
INSERT INTO expense_schema.currency (code, name) VALUES ('USD', 'US Dollar'), ('IDR', 'Indonesian Rupiah'), ('EUR', 'Euro'), ('JPY', 'Japanese Yen');
INSERT INTO expense_schema.expense_category (name, soft_limit_amount, limit_currency_id)
VALUES ('Meals', 50, (SELECT id FROM expense_schema.currency WHERE code = 'USD')),
       ('Flights', null, null),
       ('Accommodation', 200, (SELECT id FROM expense_schema.currency WHERE code = 'USD')),
       ('Transportation', 100, (SELECT id FROM expense_schema.currency WHERE code = 'USD')),
       ('Entertainment', 75, (SELECT id FROM expense_schema.currency WHERE code = 'USD')),
       ('Miscellaneous', null, null);

-- ---------------------------------------------------------------------------
-- 2. Notification Service Schema
-- ---------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS notification_schema AUTHORIZATION zta_user;

CREATE TABLE notification_schema.processed_events (
    event_id     UUID PRIMARY KEY,
    topic_name   VARCHAR(200) NOT NULL,
    processed_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE notification_schema.notification_template (
    template_code      VARCHAR(50) PRIMARY KEY,
    subject_template   VARCHAR(500) NOT NULL,
    body_html_template TEXT         NOT NULL,
    is_active          BOOLEAN      NOT NULL DEFAULT true
);

CREATE TABLE notification_schema.notification_log (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_code    VARCHAR(50)  NOT NULL REFERENCES notification_schema.notification_template(template_code),
    recipient_email  VARCHAR(255) NOT NULL,
    recipient_user_id UUID,
    status           VARCHAR(10)  NOT NULL DEFAULT 'SENT',
    error_reason     TEXT,
    sent_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE notification_schema.acls (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_type        VARCHAR(100) NOT NULL,
    resource_id          UUID         NOT NULL,
    granted_to_user_id   UUID,
    granted_to_attribute VARCHAR(255),
    permission_level     VARCHAR(20)  NOT NULL,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Seed: default notification templates
INSERT INTO notification_schema.notification_template (template_code, subject_template, body_html_template)
VALUES ('EXPENSE_SUBMITTED', 'Expense Submitted', '<p>Your expense report has been submitted for approval.</p>'),
       ('EXPENSE_APPROVED', 'Expense Approved', '<p>Your expense report has been approved.</p>'),
       ('EXPENSE_REJECTED', 'Expense Rejected', '<p>Your expense report has been rejected.</p>'),
       ('EXPENSE_PAID', 'Expense Paid', '<p>Your expense has been paid.</p>'),
       ('CLARIFICATION_REQUESTED', 'Clarification Requested', '<p>Additional information is required for your expense report.</p>');

-- ---------------------------------------------------------------------------
-- 3. Webhook Ingestor Schema
-- ---------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS webhook_schema AUTHORIZATION zta_user;

CREATE TABLE webhook_schema.webhook_event_log (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider          VARCHAR(50)   NOT NULL,
    status            VARCHAR(30)   NOT NULL DEFAULT 'RECEIVED',
    raw_payload       JSONB         NOT NULL,
    signature_header  VARCHAR(500),
    error_details     TEXT,
    received_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    processed_at      TIMESTAMPTZ
);

CREATE TABLE webhook_schema.outbox_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type  VARCHAR(100) NOT NULL,
    aggregate_id    UUID         NOT NULL,
    event_type      VARCHAR(100) NOT NULL,
    payload         JSONB        NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE webhook_schema.acls (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_type        VARCHAR(100) NOT NULL,
    resource_id          UUID         NOT NULL,
    granted_to_user_id   UUID,
    granted_to_attribute VARCHAR(255),
    permission_level     VARCHAR(20)  NOT NULL,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);
