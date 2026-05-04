package main

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"github.com/kc-zta/webhook-ingestor/internal/admin"
	"github.com/kc-zta/webhook-ingestor/internal/auth"
	"github.com/kc-zta/webhook-ingestor/internal/config"
	"github.com/kc-zta/webhook-ingestor/internal/health"
	"github.com/kc-zta/webhook-ingestor/internal/hmac"
	"github.com/kc-zta/webhook-ingestor/internal/outbox"
	"github.com/kc-zta/webhook-ingestor/internal/ratelimit"
	"github.com/kc-zta/webhook-ingestor/internal/repository"
	"github.com/kc-zta/webhook-ingestor/internal/webhook"
)

func main() {
	// Structured JSON logging (GEMINI.md:42, CODE 4.1)
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo})))

	cfg := config.Load()

	dbURL := fmt.Sprintf("postgres://%s:%s@%s:%s/%s?search_path=%s",
		cfg.DBUser, cfg.DBPassword, cfg.DBHost, cfg.DBPort, cfg.DBName, cfg.DBSchema)
	dbPool, err := pgxpool.New(context.Background(), dbURL)
	if err != nil {
		slog.Error("postgres connect failed", "error", err)
		os.Exit(1)
	}
	defer dbPool.Close()

	// Run migrations via golang-migrate (framework, not DIY)
	migrator := repository.NewMigrator(dbURL, cfg.DBName, cfg.DBSchema)
	if err := migrator.Run(context.Background()); err != nil {
		slog.Error("migration failed", "error", err)
		os.Exit(1)
	}

	valkeyClient := redis.NewClient(&redis.Options{Addr: cfg.ValkeyAddr})
	if err := valkeyClient.Ping(context.Background()).Err(); err != nil {
		slog.Warn("valkey not available", "error", err)
		valkeyClient = nil
	}

	// Wire dependencies (DI)
	webhookRepo := repository.NewWebhookRepo(dbPool)
	outboxPublisher := outbox.NewPublisher(dbPool)
	hmacValidator := hmac.NewValidator(cfg.ProviderSecrets)
	rateLimiter := ratelimit.NewLimiter(valkeyClient, cfg.RateLimitMax, cfg.RateLimitWindow)

	healthH := health.NewHandler(dbPool, valkeyClient)
	webhookH := webhook.NewHandler(webhookRepo, outboxPublisher, hmacValidator, rateLimiter)
	adminH := admin.NewHandler(webhookRepo, outboxPublisher)

	authMw, err := auth.NewMiddleware(cfg.JWKSUrl)
	if err != nil {
		slog.Error("failed to initialize auth middleware", "error", err)
		os.Exit(1)
	}

	// Router
	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(structuredLogger)
	r.Use(middleware.Recoverer)

	r.Get("/health", healthH.Liveness)
	r.Get("/health/ready", healthH.Readiness)
	r.Post("/webhooks/{provider}", webhookH.Receive)

	r.Group(func(r chi.Router) {
		r.Use(authMw.RequireRole("SYSTEM_ADMIN"))
		r.Get("/admin/webhooks", adminH.ListWebhooks)
		r.Post("/admin/webhooks/{id}/replay", adminH.ReplayWebhook)
	})

	srv := &http.Server{Addr: ":" + cfg.HTTPPort, Handler: r,
		ReadTimeout: 10 * time.Second, WriteTimeout: 30 * time.Second, IdleTimeout: 60 * time.Second}

	go func() {
		sigCh := make(chan os.Signal, 1)
		signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
		<-sigCh
		slog.Info("shutting down")
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		srv.Shutdown(ctx)
	}()

	slog.Info("webhook ingestor started", "port", cfg.HTTPPort)
	if err := srv.ListenAndServe(); err != http.ErrServerClosed {
		slog.Error("server error", "error", err)
	}
}

// structuredLogger replaces chi's plain-text Logger with JSON (CODE 4.2).
func structuredLogger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		traceID := middleware.GetReqID(r.Context())
		ww := middleware.NewWrapResponseWriter(w, r.ProtoMajor)
		next.ServeHTTP(ww, r)
		slog.Info("http", "trace_id", traceID, "method", r.Method,
			"path", r.URL.Path, "status", ww.Status(),
			"duration_ms", time.Since(start).Milliseconds())
	})
}
