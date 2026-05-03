# Phase 5: Notification & Webhook Services (Workers)

**Target Audience:** Backend Developer / AI Agent
**Goal:** Implement the asynchronous event consumers and the DMZ webhook ingestor.

## Step 5.1: Webhook Ingestor (Go or Rust)
Inside `services/webhook-ingestor/`:
1.  **Framework:** Use a lightweight framework (e.g., Gin/Fiber for Go, Axum for Rust).
2.  **Rate Limiting:** Connect to Valkey (Redis). Implement a sliding window rate limiter (e.g., max 100 requests per IP per minute).
3.  **HMAC Validation:** For `POST /webhooks/{provider}`, read the raw body bytes, compute the SHA256 HMAC using the provider's secret, and compare it to the `X-Signature` header.
4.  **Persistence:** If valid, insert into `webhook_schema.webhook_event_log` and `webhook_schema.outbox_events` in a single transaction. Return `200 OK` immediately.

## Step 5.2: Notification Service (Java/Quarkus)
Inside `services/notification/`:
1.  **Kafka Consumer:** Use SmallRye Reactive Messaging to consume from the `expense.events` topic.
2.  **Idempotency Check:** Before sending an email, attempt to insert the Kafka message ID into `notification_schema.processed_events`.
    *   If it violates a Unique Constraint, it means it's a duplicate. Ignore the message and `ack()`.
3.  **Template Engine:** Use Quarkus Qute to render the email body based on `notification_schema.notification_template`.
4.  **Mailpit Integration:** Use the Quarkus Mailer extension to send the email via SMTP to the Mailpit container.
5.  **Logging:** Record the result (SENT/FAILED) in `notification_log`.

## Step 5.3: Dead Letter Queue (DLQ)
In the Notification Service, configure the Kafka consumer to route messages to `expense.events.dlq` if processing fails consecutively (e.g., 3 retries due to Mailpit being down).

## Definition of Done (DoD)
- Firing a simulated Stripe Webhook (with valid HMAC) results in a DB insert in less than 50ms.
- Approving an Expense in the Core Service triggers an email visible in the Mailpit UI (`http://localhost:8025`).