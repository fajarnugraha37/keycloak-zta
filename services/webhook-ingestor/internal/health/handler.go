package health

import (
	"fmt"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/kc-zta/webhook-ingestor/internal/shared"
	"github.com/redis/go-redis/v9"
)

type Handler struct {
	db     *pgxpool.Pool
	valkey *redis.Client
}

func NewHandler(db *pgxpool.Pool, valkey *redis.Client) *Handler {
	return &Handler{db: db, valkey: valkey}
}

func (h *Handler) Liveness(w http.ResponseWriter, r *http.Request) {
	shared.WriteJSON(w, 200, map[string]string{"status": "healthy"})
}

func (h *Handler) Readiness(w http.ResponseWriter, r *http.Request) {
	dbOk := h.db.Ping(r.Context()) == nil
	valkeyOk := true
	if h.valkey != nil {
		valkeyOk = h.valkey.Ping(r.Context()).Err() == nil
	}
	if !dbOk || !valkeyOk {
		shared.WriteError(w, r, 503, "Service Unavailable", fmt.Sprintf("db=%v valkey=%v", dbOk, valkeyOk))
		return
	}
	shared.WriteJSON(w, 200, map[string]interface{}{"status": "ready", "db": true, "valkey": true})
}
