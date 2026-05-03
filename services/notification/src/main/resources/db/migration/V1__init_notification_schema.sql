-- =============================================================================
-- Notification Service — Flyway Initial Migration (V1)
-- =============================================================================

CREATE TABLE IF NOT EXISTS processed_events (
    event_id     UUID PRIMARY KEY,
    topic_name   VARCHAR(200) NOT NULL,
    processed_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notification_template (
    template_code      VARCHAR(50) PRIMARY KEY,
    subject_template   VARCHAR(500) NOT NULL,
    body_html_template TEXT         NOT NULL,
    is_active          BOOLEAN      NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS notification_log (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_code    VARCHAR(50)  NOT NULL REFERENCES notification_template(template_code),
    recipient_email  VARCHAR(255) NOT NULL,
    recipient_user_id UUID,
    status           VARCHAR(10)  NOT NULL DEFAULT 'SENT',
    error_reason     TEXT,
    sent_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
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

-- Seed notification templates
INSERT INTO notification_template (template_code, subject_template, body_html_template) VALUES
    ('EXPENSE_SUBMITTED', 'Expense Submitted', '<p>Your expense report has been submitted for approval.</p>'),
    ('EXPENSE_APPROVED', 'Expense Approved', '<p>Your expense report has been approved.</p>'),
    ('EXPENSE_REJECTED', 'Expense Rejected', '<p>Your expense report has been rejected.</p>'),
    ('EXPENSE_PAID', 'Expense Paid', '<p>Your expense has been paid.</p>'),
    ('CLARIFICATION_REQUESTED', 'Clarification Requested', '<p>Additional information is required for your expense report.</p>')
ON CONFLICT (template_code) DO NOTHING;
