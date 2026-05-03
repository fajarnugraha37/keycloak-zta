package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
type Config struct {
	HTTPPort       string
	DBHost         string
	DBPort         string
	DBName         string
	DBUser         string
	DBPassword     string
	DBSchema       string
	KafkaBrokers   string
	ValkeyAddr     string
	HMACSecret     string
	RateLimitMax   int
	RateLimitWindow time.Duration
}

func loadConfig() Config {
	return Config{
		HTTPPort:       envOrDefault("HTTP_PORT", "8083"),
		DBHost:         envOrDefault("DB_HOST", "postgres"),
		DBPort:         envOrDefault("DB_PORT", "5432"),
		DBName:         envOrDefault("DB_NAME", "zta_db"),
		DBUser:         envOrDefault("DB_USER", "zta_user"),
		DBPassword:     envOrDefault("DB_PASSWORD", "zta_pass"),
		DBSchema:       envOrDefault("DB_SCHEMA", "webhook_schema"),
		KafkaBrokers:   envOrDefault("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092"),
		ValkeyAddr:     envOrDefault("VALKEY_ADDR", "valkey:6379"),
		HMACSecret:     envOrDefault("HMAC_SECRET", "dev-secret-change-in-production"),
		RateLimitMax:   100,
		RateLimitWindow: time.Minute,
	}
}

func envOrDefault(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}

// ---------------------------------------------------------------------------
// Domain: Webhook Event
// ---------------------------------------------------------------------------
type WebhookEvent struct {
	ID              string          `json:"id"`
	Provider        string          `json:"provider"`
	Status          string          `json:"status"`
	RawPayload      json.RawMessage `json:"raw_payload"`
	SignatureHeader string          `json:"signature_header"`
	ReceivedAt      time.Time       `json:"received_at"`
}

type HealthResponse struct {
	Status string `json:"status"`
}

// ---------------------------------------------------------------------------
// Application
// ---------------------------------------------------------------------------
type App struct {
	cfg    Config
	db     *pgxpool.Pool
	valkey *redis.Client
}

func main() {
	cfg := loadConfig()

	// PostgreSQL connection pool
	dbURL := fmt.Sprintf("postgres://%s:%s@%s:%s/%s?search_path=%s",
		cfg.DBUser, cfg.DBPassword, cfg.DBHost, cfg.DBPort, cfg.DBName, cfg.DBSchema)
	dbPool, err := pgxpool.New(context.Background(), dbURL)
	if err != nil {
		log.Fatalf("Failed to connect to PostgreSQL: %v", err)
	}
	defer dbPool.Close()

	// Valkey (Redis) client
	valkeyClient := redis.NewClient(&redis.Options{
		Addr: cfg.ValkeyAddr,
	})
	if err := valkeyClient.Ping(context.Background()).Err(); err != nil {
		log.Printf("Warning: Valkey not available: %v", err)
	}

	app := &App{cfg: cfg, db: dbPool, valkey: valkeyClient}

	// HTTP router
	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins: []string{"*"},
		AllowedMethods: []string{"GET", "POST", "OPTIONS"},
		AllowedHeaders: []string{"Content-Type", "X-Signature", "X-Provider"},
	}))

	r.Get("/health", app.handleHealth)
	r.Post("/webhooks/{provider}", app.handleWebhook)

	srv := &http.Server{
		Addr:         ":" + cfg.HTTPPort,
		Handler:      r,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown
	go func() {
		sigCh := make(chan os.Signal, 1)
		signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
		<-sigCh
		log.Println("Shutting down webhook-ingestor...")
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		srv.Shutdown(ctx)
	}()

	log.Printf("Webhook Ingestor listening on :%s", cfg.HTTPPort)
	if err := srv.ListenAndServe(); err != http.ErrServerClosed {
		log.Fatalf("HTTP server error: %v", err)
	}
}

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------
func (a *App) handleHealth(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(HealthResponse{Status: "healthy"})
}

func (a *App) handleWebhook(w http.ResponseWriter, r *http.Request) {
	provider := chi.URLParam(r, "provider")

	// Rate limiting via Valkey
	if a.valkey != nil {
		key := fmt.Sprintf("rate:%s", provider)
		count, err := a.valkey.Incr(r.Context(), key).Result()
		if err == nil && count == 1 {
			a.valkey.Expire(r.Context(), key, a.cfg.RateLimitWindow)
		}
		if count > int64(a.cfg.RateLimitMax) {
			http.Error(w, `{"error":"rate limit exceeded"}`, http.StatusTooManyRequests)
			return
		}
	}

	// Read raw body
	body := r.Body
	defer body.Close()

	var rawPayload json.RawMessage
	decoder := json.NewDecoder(body)
	if err := decoder.Decode(&rawPayload); err != nil {
		http.Error(w, `{"error":"invalid JSON payload"}`, http.StatusBadRequest)
		return
	}

	signatureHeader := r.Header.Get("X-Signature")

	// Validate HMAC signature
	if !a.validateHMAC(provider, rawPayload, signatureHeader) {
		http.Error(w, `{"error":"invalid HMAC signature"}`, http.StatusUnauthorized)
		return
	}

	// Persist webhook event to database
	eventID := r.Header.Get("X-Request-ID")
	if eventID == "" {
		eventID = middleware.GetReqID(r.Context())
	}

	_, err := a.db.Exec(r.Context(),
		`INSERT INTO webhook_schema.webhook_event_log
		 (id, provider, status, raw_payload, signature_header, received_at)
		 VALUES ($1, $2, 'VALIDATED', $3, $4, $5)`,
		eventID, provider, rawPayload, signatureHeader, time.Now(),
	)
	if err != nil {
		log.Printf("Failed to persist webhook: %v", err)
		http.Error(w, `{"error":"internal server error"}`, http.StatusInternalServerError)
		return
	}

	// Insert outbox event for Kafka CDC
	_, err = a.db.Exec(r.Context(),
		`INSERT INTO webhook_schema.outbox_events
		 (aggregate_type, aggregate_id, event_type, payload)
		 VALUES ('Webhook', $1, 'WebhookValidated', $2)`,
		eventID, rawPayload,
	)
	if err != nil {
		log.Printf("Failed to insert outbox event: %v", err)
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusAccepted)
	json.NewEncoder(w).Encode(map[string]string{"status": "accepted", "id": eventID})
}

// ---------------------------------------------------------------------------
// HMAC Validation
// ---------------------------------------------------------------------------
func (a *App) validateHMAC(provider string, payload []byte, signature string) bool {
	if signature == "" {
		return false
	}

	mac := hmac.New(sha256.New, []byte(a.cfg.HMACSecret+provider))
	mac.Write(payload)
	expectedMAC := hex.EncodeToString(mac.Sum(nil))

	return hmac.Equal([]byte(signature), []byte(expectedMAC))
}
