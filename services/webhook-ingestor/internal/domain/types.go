package domain

import (
	"encoding/json"
	"time"
)

type Lifecycle string

const (
	StatusReceived       Lifecycle = "RECEIVED"
	StatusValidated      Lifecycle = "VALIDATED"
	StatusProcessedToKFK Lifecycle = "PROCESSED_TO_KAFKA"
	StatusError          Lifecycle = "ERROR"
)

type Event struct {
	ID              string          `json:"id"`
	Provider        string          `json:"provider"`
	Status          Lifecycle       `json:"status"`
	RawPayload      json.RawMessage `json:"raw_payload"`
	SignatureHeader string          `json:"signature_header"`
	ErrorDetails    *string         `json:"error_details,omitempty"`
	ReceivedAt      time.Time       `json:"received_at"`
	ProcessedAt     *time.Time      `json:"processed_at,omitempty"`
}

type AuditEntry struct {
	ID              string          `json:"id"`
	Provider        string          `json:"provider"`
	Status          Lifecycle       `json:"status"`
	RawPayload      json.RawMessage `json:"raw_payload"`
	SignatureHeader string          `json:"signature_header,omitempty"`
	ErrorDetails    *string         `json:"error_details,omitempty"`
	ReceivedAt      time.Time       `json:"received_at"`
	ProcessedAt     *time.Time      `json:"processed_at,omitempty"`
}

type PaginatedAudit struct {
	Data []AuditEntry   `json:"data"`
	Meta PaginationMeta `json:"meta"`
}

type PaginationMeta struct {
	Page       int   `json:"page"`
	Limit      int   `json:"limit"`
	TotalItems int64 `json:"total_items"`
	TotalPages int   `json:"total_pages"`
}

type ErrorResponse struct {
	Type     string `json:"type"`
	Title    string `json:"title"`
	Status   int    `json:"status"`
	Detail   string `json:"detail"`
	Instance string `json:"instance"`
	TraceID  string `json:"trace_id"`
}
