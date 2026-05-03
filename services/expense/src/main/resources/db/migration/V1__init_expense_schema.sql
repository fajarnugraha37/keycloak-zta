-- =============================================================================
-- Expense Service — Flyway Initial Migration (V1)
-- Creates all tables per ERD.md expense_schema
-- =============================================================================

-- Reference Tables
CREATE TABLE IF NOT EXISTS currency (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code          VARCHAR(5)   NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    is_active     BOOLEAN      NOT NULL DEFAULT true,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS expense_category (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name              VARCHAR(100)     NOT NULL,
    soft_limit_amount NUMERIC(19,4),
    limit_currency_id UUID             REFERENCES currency(id),
    is_active         BOOLEAN          NOT NULL DEFAULT true,
    created_at        TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ      NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_profiles_view (
    id              UUID PRIMARY KEY,
    full_name       VARCHAR(255) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    department_id   UUID,
    department_name VARCHAR(255),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS expense_report (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title                   VARCHAR(255)     NOT NULL,
    status                  VARCHAR(30)      NOT NULL DEFAULT 'DRAFT',
    total_base_amount       NUMERIC(19,4)    NOT NULL DEFAULT 0,
    approved_base_amount    NUMERIC(19,4)    NOT NULL DEFAULT 0,
    base_currency_id        UUID             NOT NULL REFERENCES currency(id),
    current_assignee_id     UUID,
    current_assignee_group_id UUID,
    submitted_at            TIMESTAMPTZ,
    approved_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ      NOT NULL DEFAULT now(),
    created_by              UUID             NOT NULL,
    updated_at              TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_by              UUID,
    deleted_flag            BOOLEAN          NOT NULL DEFAULT false,
    deleted_at              TIMESTAMPTZ,
    deleted_by              UUID,
    version                 INTEGER          NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS expense_line_item (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_report_id   UUID             NOT NULL REFERENCES expense_report(id) ON DELETE RESTRICT,
    status              VARCHAR(30)      NOT NULL DEFAULT 'PENDING',
    expense_category_id UUID             NOT NULL REFERENCES expense_category(id),
    transaction_date    DATE             NOT NULL,
    description         TEXT,
    original_amount         NUMERIC(19,4) NOT NULL,
    original_currency_id    UUID          NOT NULL REFERENCES currency(id),
    exchange_rate           NUMERIC(19,6),
    base_currency_amount    NUMERIC(19,4) NOT NULL,
    receipt_url_key     VARCHAR(500),
    is_policy_violation BOOLEAN          NOT NULL DEFAULT false,
    violation_reason    TEXT,
    created_at          TIMESTAMPTZ      NOT NULL DEFAULT now(),
    created_by          UUID             NOT NULL,
    updated_at          TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_by          UUID,
    deleted_flag        BOOLEAN          NOT NULL DEFAULT false,
    deleted_at          TIMESTAMPTZ,
    deleted_by          UUID
);

CREATE INDEX IF NOT EXISTS idx_line_item_report ON expense_line_item(expense_report_id);

CREATE TABLE IF NOT EXISTS expense_workflow_history (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_report_id      UUID         NOT NULL REFERENCES expense_report(id) ON DELETE CASCADE,
    expense_line_item_id   UUID         REFERENCES expense_line_item(id),
    from_status            VARCHAR(30),
    to_status              VARCHAR(30)  NOT NULL,
    actor_id               UUID         NOT NULL,
    action_timestamp       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    comment_note           TEXT,
    attachment_url_key     VARCHAR(500)
);

CREATE INDEX IF NOT EXISTS idx_workflow_report ON expense_workflow_history(expense_report_id);

CREATE TABLE IF NOT EXISTS outbox_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type  VARCHAR(100) NOT NULL,
    aggregate_id    UUID         NOT NULL,
    event_type      VARCHAR(100) NOT NULL,
    payload         JSONB        NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS acls (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_type        VARCHAR(100) NOT NULL,
    resource_id          UUID         NOT NULL,
    granted_to_user_id   UUID,
    granted_to_attribute VARCHAR(255),
    permission_level     VARCHAR(20)  NOT NULL,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Seed data
INSERT INTO currency (code, name) VALUES
    ('USD', 'US Dollar'),
    ('IDR', 'Indonesian Rupiah'),
    ('EUR', 'Euro'),
    ('JPY', 'Japanese Yen')
ON CONFLICT (code) DO NOTHING;

INSERT INTO expense_category (name, soft_limit_amount, limit_currency_id)
VALUES
    ('Meals', 50, (SELECT id FROM currency WHERE code = 'USD')),
    ('Flights', null, null),
    ('Accommodation', 200, (SELECT id FROM currency WHERE code = 'USD')),
    ('Transportation', 100, (SELECT id FROM currency WHERE code = 'USD')),
    ('Entertainment', 75, (SELECT id FROM currency WHERE code = 'USD')),
    ('Miscellaneous', null, null)
ON CONFLICT DO NOTHING;
