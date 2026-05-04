package webhook

import (
	"encoding/json"
	"log/slog"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/google/uuid"
	"github.com/kc-zta/webhook-ingestor/internal/domain"
	"github.com/kc-zta/webhook-ingestor/internal/hmac"
	"github.com/kc-zta/webhook-ingestor/internal/outbox"
	"github.com/kc-zta/webhook-ingestor/internal/ratelimit"
	"github.com/kc-zta/webhook-ingestor/internal/repository"
	"github.com/kc-zta/webhook-ingestor/internal/shared"
)

type Handler struct {
	repo    *repository.WebhookRepo
	outbox  *outbox.Publisher
	hmac    *hmac.Validator
	limiter *ratelimit.Limiter
}

func NewHandler(repo *repository.WebhookRepo, outbox *outbox.Publisher,
	hmac *hmac.Validator, limiter *ratelimit.Limiter) *Handler {
	return &Handler{repo: repo, outbox: outbox, hmac: hmac, limiter: limiter}
}

func (h *Handler) Receive(w http.ResponseWriter, r *http.Request) {
	provider := chi.URLParam(r, "provider")
	traceID := middleware.GetReqID(r.Context())
	clientIP := r.RemoteAddr

	allowed, err := h.limiter.Allow(r.Context(), provider, clientIP)
	if err != nil {
		slog.Error("ratelimit check failed", "trace_id", traceID, "error", err)
	}
	if !allowed {
		slog.Warn("rate limit exceeded", "trace_id", traceID, "provider", provider, "ip", clientIP)
		shared.WriteError(w, r, 429, "Rate Limit Exceeded", "")
		return
	}

	var rawPayload json.RawMessage
	if err := json.NewDecoder(r.Body).Decode(&rawPayload); err != nil {
		shared.WriteError(w, r, 400, "Invalid JSON Payload", err.Error())
		return
	}
	r.Body.Close()

	signature := r.Header.Get("X-Signature")
	eventID := r.Header.Get("X-Request-ID")
	if eventID == "" { eventID = uuid.New().String() }

	if err := h.repo.Insert(r.Context(), eventID, provider, domain.StatusReceived,
		rawPayload, signature); err != nil {
		slog.Error("failed to persist webhook", "trace_id", traceID, "provider", provider, "error", err)
		shared.WriteError(w, r, 500, "Internal Server Error", "")
		return
	}

	if !h.hmac.Validate(provider, rawPayload, signature) {
		errDetail := "HMAC signature validation failed"
		h.repo.UpdateStatus(r.Context(), eventID, domain.StatusError, &errDetail)
		slog.Warn("invalid HMAC signature", "trace_id", traceID, "provider", provider)
		shared.WriteError(w, r, 401, "Invalid HMAC Signature", errDetail)
		return
	}

	tx, err := h.repo.BeginTx(r.Context())
	if err != nil {
		slog.Error("failed to begin transaction", "trace_id", traceID, "error", err)
		shared.WriteError(w, r, 500, "Internal Server Error", "")
		return
	}
	defer tx.Rollback(r.Context())

	h.repo.UpdateStatusTx(r.Context(), tx, eventID, domain.StatusValidated, nil)

	if err := h.outbox.PublishTx(r.Context(), tx, eventID, "WebhookValidated", provider, false); err != nil {
		slog.Error("outbox publish failed", "trace_id", traceID, "error", err)
		errDetail := "Outbox publish failed"
		h.repo.UpdateStatus(r.Context(), eventID, domain.StatusError, &errDetail)
		shared.WriteError(w, r, 500, "Internal Server Error", "")
		return
	}
	
	h.repo.UpdateStatusTx(r.Context(), tx, eventID, domain.StatusProcessedToKFK, nil)
	
	if err := tx.Commit(r.Context()); err != nil {
		slog.Error("failed to commit transaction", "trace_id", traceID, "error", err)
		shared.WriteError(w, r, 500, "Internal Server Error", "")
		return
	}

	slog.Info("webhook processed", "trace_id", traceID, "provider", provider, "status", domain.StatusProcessedToKFK)
	shared.WriteJSON(w, 202, map[string]string{"status": "accepted", "id": eventID})
}
