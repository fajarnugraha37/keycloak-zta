package shared

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"

	"github.com/kc-zta/webhook-ingestor/internal/domain"
)

func WriteJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func WriteError(w http.ResponseWriter, r *http.Request, status int, title, detail string) {
	WriteJSON(w, status, domain.ErrorResponse{
		Type:     fmt.Sprintf("https://docs.kc-zta.local/errors/%s", strings.ToLower(strings.ReplaceAll(title, " ", "-"))),
		Title:    title,
		Status:   status,
		Detail:   detail,
		Instance: r.URL.Path,
	})
}
