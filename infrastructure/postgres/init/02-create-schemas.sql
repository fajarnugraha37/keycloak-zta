-- =============================================================================
-- PostgreSQL Initialization: Application Schemas (zta_db)
-- Flyway manages table creation — this only creates empty schemas + seed data
-- =============================================================================
\connect zta_db

-- Flyway handles all table DDL via V1__init_expense_schema.sql, V2__add_processed_events.sql
-- This file only creates the schema containers with correct ownership
CREATE SCHEMA IF NOT EXISTS expense_schema AUTHORIZATION zta_user;
CREATE SCHEMA IF NOT EXISTS notification_schema AUTHORIZATION zta_user;
CREATE SCHEMA IF NOT EXISTS webhook_schema AUTHORIZATION zta_user;

-- Seed data for reference tables (Flyway will handle DDL, we seed after)
-- Currency and category seeds are also in V1 migration; keeping them here for PostgreSQL init
INSERT INTO expense_schema.currency (code, name) VALUES
    ('USD', 'US Dollar'), ('IDR', 'Indonesian Rupiah'), ('EUR', 'Euro'), ('JPY', 'Japanese Yen')
ON CONFLICT (code) DO NOTHING;

INSERT INTO expense_schema.expense_category (name, soft_limit_amount, limit_currency_id)
VALUES
    ('Meals', 50, (SELECT id FROM expense_schema.currency WHERE code = 'USD')),
    ('Flights', null, null),
    ('Accommodation', 200, (SELECT id FROM expense_schema.currency WHERE code = 'USD')),
    ('Transportation', 100, (SELECT id FROM expense_schema.currency WHERE code = 'USD')),
    ('Entertainment', 75, (SELECT id FROM expense_schema.currency WHERE code = 'USD')),
    ('Miscellaneous', null, null)
ON CONFLICT DO NOTHING;

-- Notification service seeds
INSERT INTO notification_schema.notification_template (template_code, subject_template, body_html_template)
VALUES ('EXPENSE_SUBMITTED', 'Expense Submitted', '<p>Your expense report has been submitted for approval.</p>'),
       ('EXPENSE_APPROVED', 'Expense Approved', '<p>Your expense report has been approved.</p>'),
       ('EXPENSE_REJECTED', 'Expense Rejected', '<p>Your expense report has been rejected.</p>'),
       ('EXPENSE_PAID', 'Expense Paid', '<p>Your expense has been paid.</p>'),
       ('CLARIFICATION_REQUESTED', 'Clarification Requested', '<p>Additional information is required for your expense report.</p>')
ON CONFLICT (template_code) DO NOTHING;
