-- =============================================================================
-- PostgreSQL Initialization: Application Schemas (zta_db)
-- Flyway manages table creation — this only creates empty schemas + seed data
-- =============================================================================
\connect zta_db

-- Flyway handles all DDL for expense_schema and notification_schema via migrations.
-- Webhook schema DDL is in 03-create-webhook-schema.sql (Go service, no Flyway).
CREATE SCHEMA IF NOT EXISTS expense_schema AUTHORIZATION zta_user;
CREATE SCHEMA IF NOT EXISTS notification_schema AUTHORIZATION zta_user;
CREATE SCHEMA IF NOT EXISTS webhook_schema AUTHORIZATION zta_user;

-- Seed data is managed by Flyway V1 migrations in each service.
-- DO NOT insert seed data here — tables do not exist yet at init time.
