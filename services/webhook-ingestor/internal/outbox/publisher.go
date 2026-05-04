package outbox

import (
	"context"
	"encoding/json"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Publisher struct{ db *pgxpool.Pool }

func NewPublisher(db *pgxpool.Pool) *Publisher { return &Publisher{db: db} }

// Publish inserts an outbox event — Debezium CDC picks it up and forwards to Kafka.
// Never calls Kafka directly (GEMINI.md:2.2, ARCHITECTURE.md:99).
func (p *Publisher) Publish(ctx context.Context, aggregateID, eventType, provider string, replay bool) error {
	payload, _ := json.Marshal(map[string]interface{}{
		"eventId":  aggregateID,
		"provider": provider,
		"replay":   replay,
	})
	_, err := p.db.Exec(ctx,
		`INSERT INTO webhook_schema.outbox_events
		 (aggregate_type, aggregate_id, event_type, payload)
		 VALUES ('Webhook', $1, $2, $3)`,
		aggregateID, eventType, string(payload))
	return err
}

func (p *Publisher) PublishTx(ctx context.Context, tx pgx.Tx, aggregateID, eventType, provider string, replay bool) error {
	payload, _ := json.Marshal(map[string]interface{}{
		"eventId":  aggregateID,
		"provider": provider,
		"replay":   replay,
	})
	_, err := tx.Exec(ctx,
		`INSERT INTO webhook_schema.outbox_events
		 (aggregate_type, aggregate_id, event_type, payload)
		 VALUES ('Webhook', $1, $2, $3)`,
		aggregateID, eventType, string(payload))
	return err
}
