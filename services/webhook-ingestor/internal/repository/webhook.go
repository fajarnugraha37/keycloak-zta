package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/kc-zta/webhook-ingestor/internal/domain"
)

type WebhookRepo struct{ db *pgxpool.Pool }

func NewWebhookRepo(db *pgxpool.Pool) *WebhookRepo { return &WebhookRepo{db: db} }

func (r *WebhookRepo) BeginTx(ctx context.Context) (pgx.Tx, error) {
	return r.db.Begin(ctx)
}

func (r *WebhookRepo) Insert(ctx context.Context, id, provider string, status domain.Lifecycle,
	payload []byte, signature string) error {
	_, err := r.db.Exec(ctx,
		`INSERT INTO webhook_schema.webhook_event_log
		 (id, provider, status, raw_payload, signature_header, received_at)
		 VALUES ($1, $2, $3, $4, $5, $6)`,
		id, provider, string(status), payload, signature, time.Now())
	return err
}

func (r *WebhookRepo) UpdateStatus(ctx context.Context, id string, status domain.Lifecycle, errDetail *string) {
	now := time.Now()
	if errDetail != nil {
		r.db.Exec(ctx,
			`UPDATE webhook_schema.webhook_event_log SET status=$1, error_details=$2, processed_at=$3 WHERE id=$4`,
			string(status), *errDetail, now, id)
	} else {
		r.db.Exec(ctx,
			`UPDATE webhook_schema.webhook_event_log SET status=$1, processed_at=$2 WHERE id=$3`,
			string(status), now, id)
	}
}

func (r *WebhookRepo) UpdateStatusTx(ctx context.Context, tx pgx.Tx, id string, status domain.Lifecycle, errDetail *string) {
	now := time.Now()
	if errDetail != nil {
		tx.Exec(ctx,
			`UPDATE webhook_schema.webhook_event_log SET status=$1, error_details=$2, processed_at=$3 WHERE id=$4`,
			string(status), *errDetail, now, id)
	} else {
		tx.Exec(ctx,
			`UPDATE webhook_schema.webhook_event_log SET status=$1, processed_at=$2 WHERE id=$3`,
			string(status), now, id)
	}
}

func (r *WebhookRepo) FindByID(ctx context.Context, id string) ([]byte, string, string, error) {
	var payload []byte
	var provider, status string
	err := r.db.QueryRow(ctx,
		`SELECT raw_payload, provider, status FROM webhook_schema.webhook_event_log WHERE id=$1`, id,
	).Scan(&payload, &provider, &status)
	return payload, provider, status, err
}

func (r *WebhookRepo) List(ctx context.Context, page, limit int, status string) ([]domain.AuditEntry, int64, error) {
	offset := (page - 1) * limit
	var total int64
	countSQL := `SELECT COUNT(*) FROM webhook_schema.webhook_event_log`
	if status != "" {
		countSQL += ` WHERE status = $1`
		r.db.QueryRow(ctx, countSQL, status).Scan(&total)
	} else {
		r.db.QueryRow(ctx, countSQL).Scan(&total)
	}

	query := `SELECT id, provider, status, raw_payload, signature_header, error_details, received_at, processed_at
		 FROM webhook_schema.webhook_event_log`
	var args []interface{}
	if status != "" {
		query += ` WHERE status = $1`
		args = append(args, status)
	}
	query += ` ORDER BY received_at DESC LIMIT $` + fmt.Sprintf("%d", len(args)+1) +
		` OFFSET $` + fmt.Sprintf("%d", len(args)+2)
	args = append(args, limit, offset)

	rows, err := r.db.Query(ctx, query, args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var entries []domain.AuditEntry
	for rows.Next() {
		var e domain.AuditEntry
		rows.Scan(&e.ID, &e.Provider, &e.Status, &e.RawPayload, &e.SignatureHeader,
			&e.ErrorDetails, &e.ReceivedAt, &e.ProcessedAt)
		entries = append(entries, e)
	}
	if entries == nil {
		entries = []domain.AuditEntry{}
	}
	return entries, total, nil
}
