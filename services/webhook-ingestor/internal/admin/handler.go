package admin

import (
	"log/slog"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/kc-zta/webhook-ingestor/internal/domain"
	"github.com/kc-zta/webhook-ingestor/internal/outbox"
	"github.com/kc-zta/webhook-ingestor/internal/repository"
	"github.com/kc-zta/webhook-ingestor/internal/shared"
	"strconv"
)

type Handler struct {
	repo   *repository.WebhookRepo
	outbox *outbox.Publisher
}

func NewHandler(repo *repository.WebhookRepo, outbox *outbox.Publisher) *Handler {
	return &Handler{repo: repo, outbox: outbox}
}

func (h *Handler) ListWebhooks(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if page < 1 { page = 1 }
	if limit < 1 { limit = 20 }
	status := r.URL.Query().Get("status")

	entries, total, err := h.repo.List(r.Context(), page, limit, status)
	if err != nil {
		slog.Error("audit list failed", "trace_id", middleware.GetReqID(r.Context()), "error", err)
		shared.WriteError(w, r, 500, "Internal Error", "")
		return
	}

	totalPages := int((total + int64(limit) - 1) / int64(limit))
	shared.WriteJSON(w, 200, domain.PaginatedAudit{
		Data: entries,
		Meta: domain.PaginationMeta{Page: page, Limit: limit, TotalItems: total, TotalPages: totalPages},
	})
}

func (h *Handler) ReplayWebhook(w http.ResponseWriter, r *http.Request) {
	traceID := middleware.GetReqID(r.Context())
	id := chi.URLParam(r, "id")

	_, provider, currentStatus, err := h.repo.FindByID(r.Context(), id)
	if err != nil {
		shared.WriteError(w, r, 404, "Not Found", "Webhook not found: "+id)
		return
	}
	if currentStatus != string(domain.StatusError) {
		shared.WriteError(w, r, 409, "Conflict", "Only ERROR status webhooks can be replayed")
		return
	}

	tx, err := h.repo.BeginTx(r.Context())
	if err != nil {
		slog.Error("failed to begin transaction", "trace_id", traceID, "error", err)
		shared.WriteError(w, r, 500, "Internal Error", "")
		return
	}
	defer tx.Rollback(r.Context())

	if err := h.outbox.PublishTx(r.Context(), tx, id, "WebhookReplayed", provider, true); err != nil {
		slog.Error("replay failed", "trace_id", traceID, "id", id, "error", err)
		shared.WriteError(w, r, 500, "Internal Error", "")
		return
	}

	h.repo.UpdateStatusTx(r.Context(), tx, id, domain.StatusProcessedToKFK, nil)

	if err := tx.Commit(r.Context()); err != nil {
		slog.Error("failed to commit transaction", "trace_id", traceID, "error", err)
		shared.WriteError(w, r, 500, "Internal Error", "")
		return
	}

	slog.Info("webhook replayed", "trace_id", traceID, "id", id, "provider", provider)
	shared.WriteJSON(w, 200, map[string]string{"status": "replayed", "id": id})
}
