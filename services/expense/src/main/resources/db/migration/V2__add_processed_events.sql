-- =============================================================================
-- Expense Service — Flyway Migration V2: Idempotency & Kafka Consumers
-- =============================================================================

CREATE TABLE IF NOT EXISTS processed_events (
    event_id     UUID PRIMARY KEY,
    topic_name   VARCHAR(200) NOT NULL,
    processed_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
