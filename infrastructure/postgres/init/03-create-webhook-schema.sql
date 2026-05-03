-- =============================================================================
-- Webhook Ingestor Schema (Go service — no Flyway, managed via Postgres init)
-- Tables per ERD.md webhook_schema
-- =============================================================================
\connect zta_db

-- Webhook Audit & Lifecycle Tracking
CREATE TABLE IF NOT EXISTS webhook_schema.webhook_event_log (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider          VARCHAR(50)   NOT NULL,
    status            VARCHAR(30)   NOT NULL DEFAULT 'RECEIVED',
    raw_payload       JSONB         NOT NULL,
    signature_header  VARCHAR(500),
    error_details     TEXT,
    received_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    processed_at      TIMESTAMPTZ
);

-- Transactional Outbox (Debezium CDC → Kafka)
CREATE TABLE IF NOT EXISTS webhook_schema.outbox_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type  VARCHAR(100) NOT NULL,
    aggregate_id    UUID         NOT NULL,
    event_type      VARCHAR(100) NOT NULL,
    payload         JSONB        NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Isolated Authorization (per ARCHITECTURE.md:61)
CREATE TABLE IF NOT EXISTS webhook_schema.acls (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_type        VARCHAR(100) NOT NULL,
    resource_id          UUID         NOT NULL,
    granted_to_user_id   UUID,
    granted_to_attribute VARCHAR(255),
    permission_level     VARCHAR(20)  NOT NULL,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);
