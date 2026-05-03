# Progress Log — Audit Trail

This file is an append-only record of all infrastructure, scaffolding, and implementation work performed on the Corporate Expense & Reimbursement Platform. Do not modify or delete earlier entries.

---

## 2026-05-03 — Phase 1: Infrastructure & Scaffolding

### Scope
Full monorepo initialization following GEMINI.md and all `.context/*.md` documents (ARCHITECTURE.md, INFRASTRUCTURE.md, PRD.md, ERD.md, FLOWS.md, SITEMAP.md, CODE_CONVENTION.md, WIREFRAME.md), with ZTA enforcement, event-driven architecture, and strict layered design.

### 1. Monorepo Directory Structure
Created per `INFRASTRUCTURE.md` section 1 layout:
```
/apps/frontend/        Next.js 15 SSG
/apps/bff/             Bun 1.2 + Hono (OIDC, Cookies, CSRF)
/apps/api-gateway/     Kong declarative configs
/services/expense/     Java 21 / Quarkus 3.19
/services/notification/ Java 21 / Quarkus 3.19
/services/webhook-ingestor/ Go 1.24
/infrastructure/       Docker Compose + all configs
/packages/             Shared ESLint, TS config, Tailwind
```

### 2. Docker Compose (`infrastructure/docker-compose.yml`)
- **15 services** orchestrated across 3 isolated bridge networks:
  - `public_net` — host-exposed (ports 80/443)
  - `dmz_net` — gateways, BFF, IdP, ingestor
  - `internal_net` — microservices, DB, Kafka, MinIO, Valkey, CA
- **Service versions:** All LTS/latest:
  - NGINX 1.27-alpine, Keycloak 26.1, Kong 3.8, Bun 1.2, Java 21/Quarkus 3.19.1, Go 1.24, PostgreSQL 17-alpine, Apache Kafka 3.9.0 (KRaft, no Zookeeper), Debezium Connect 3.0, MinIO latest, Valkey 8-alpine, Mailpit latest
- **Kafka KRaft** configured with `KAFKA_PROCESS_ROLES: broker,controller`, single-node quorum voter, no Zookeeper dependency
- **Health checks** on every long-running service
- **Named volumes** for persistent data (postgres, kafka, minio, valkey, mailpit)

### 3. Infrastructure Configs

| File | Purpose |
|------|---------|
| `infrastructure/nginx/nginx.conf` | Edge proxy: `/` → SSG, `/auth/*` → BFF, `/api/*` → Kong, `/webhooks/*` → Ingestor |
| `infrastructure/kong/kong.yaml` | DB-less PEP: JWT validation, CSRF double-submit (pre-function), rate limiting (Valkey/Redis), correlation-id plugin |
| `infrastructure/keycloak/realm-export.json` | Realm `kc-zta` with roles (EMPLOYEE ≤ MANAGER ≤ FINANCE ≤ FINANCE_ADMIN ≤ SYSTEM_ADMIN), 4 departments as groups with ABAC attributes, 5 seed users (alice/bob/charlie/diana/eve), BFF confidential client with PKCE mappers |
| `infrastructure/postgres/init/01-create-databases.sql` | Creates `keycloak_db` (for Keycloak) and `zta_db` (for app) with dedicated users |
| `infrastructure/postgres/init/02-create-schemas.sql` | Full DDL per ERD.md: `expense_schema` (8 tables + seed data), `notification_schema` (4 tables + seed templates), `webhook_schema` (3 tables) |
| `infrastructure/kafka/init-topics.sh` | Auto-creates 6 domain topics + 5 DLQs + 3 Debezium internal topics |
| `infrastructure/minio/init/create-buckets.sh` | Creates private `receipts` bucket via `mc` client |
| `infrastructure/pki/step-ca/ca.json` | Step CA config for internal mTLS PKI |

### 4. Backend For Frontend (BFF)
- **`apps/bff/src/index.ts`** — Hono server with routes:
  - `GET /auth/login` — OIDC redirect with PKCE (S256), encrypted state/verifier in cookies
  - `GET /auth/callback` — Code exchange, sets HttpOnly `access_token` + `refresh_token` + JS-readable `csrf_token`
  - `POST /auth/refresh` — Silent token refresh
  - `POST /auth/logout` — Session end, cookie clearing
- **`apps/bff/src/lib/keycloak.ts`** — Keycloak client with PKCE generation, AES-256-GCM cookie encryption/decryption, CSRF token generation

### 5. Frontend (Next.js SSG)
- Next.js 15 with `output: "export"` for static site generation
- Tailwind CSS v4, `@tanstack/react-query` v5, `zustand` v5
- Feature-sliced directory structure per `CODE_CONVENTION.md` section 3.1

### 6. Expense Service (Java/Quarkus)
- `pom.xml` — Quarkus 3.19.1 with dependencies: REST Jackson, Hibernate ORM Panache, PostgreSQL driver, Flyway, Hibernate Validator, REST Problem Details, SmallRye Kafka, REST Client, Health, Micrometer Prometheus, JSON Logging, Redis Client, Amazon S3
- `V1__init_expense_schema.sql` — Full Flyway migration matching ERD: currency, expense_category, user_profiles_view, expense_report (with version/optimistic locking), expense_line_item, expense_workflow_history, outbox_events, acls + seed data
- `application.properties` — Configured with env-var overrides, Flyway auto-migrate, Kafka bootstrap, MinIO S3, Valkey Redis

### 7. Notification Service (Java/Quarkus)
- `pom.xml` — Quarkus 3.19.1 with dependencies: Hibernate ORM Panache, PostgreSQL, Flyway, Kafka, Mailer, Qute templating, Health, JSON Logging
- `V1__init_notification_schema.sql` — processed_events (idempotency), notification_template, notification_log, acls + 5 seed templates
- `application.properties` — Mailpit SMTP, Kafka consumer, Flyway auto-migrate

### 8. Webhook Ingestor (Go)
- `go.mod` — Go 1.24 with chi router, pgx (PostgreSQL), go-redis (Valkey)
- `main.go` — HTTP server with HMAC-SHA256 validation, Valkey rate limiting (Leaky Bucket), webhook persistence to `webhook_schema.webhook_event_log` + outbox insertion

### 9. Shared Packages
- `@kc-zta/eslint-config` — Flat config with TypeScript ESLint + React hooks
- `@kc-zta/tsconfig` — Base config (ES2022, bundler module) + Next.js preset

### 10. .gitignore
Covers node_modules, dist, build, out, .next, Java target/*, Go binaries, infrastructure certs/keys/secrets, environment files, IDE files, OS files.

### 11. Version Summary
| Component | Version |
|-----------|---------|
| PostgreSQL | 17-alpine |
| Keycloak | 26.1 (LTS) |
| Apache Kafka | 3.9.0 (KRaft) |
| Kong | 3.8 |
| Debezium Connect | 3.0 |
| MinIO | latest |
| Valkey | 8-alpine |
| NGINX | 1.27-alpine |
| Mailpit | latest |
| Bun | 1.2 |
| Next.js | 15.2 |
| Quarkus | 3.19.1 |
| Java | 21 (LTS) |
| Go | 1.24 |

### Status
All scaffolding files written. Ready for `docker compose up` once individual service source code is implemented. Infrastructure configs are complete; service implementations (controllers, services, repositories, event handlers) remain as the next phase.

---

## 2026-05-03 — Subdomain Admin Exposure

### Scope
Expose admin/management UIs for all infrastructure services via `*.kc-zta.local` subdomains routed through NGINX, for development convenience.

### Changes

#### Docker Compose (18 services)
- **Added 3 admin UI services:**
  1. **pgAdmin** (`dpage/pgadmin4:latest`) — web-based PostgreSQL admin at `postgres.kc-zta.local`, pre-configured with server connection via `pgadmin-servers.json`
  2. **Kafka UI** (`provectuslabs/kafka-ui:latest`) — web-based Kafka browser at `kafka.kc-zta.local`, connected to `kafka:9092`
  3. **RedisInsight** (`redis/redisinsight:latest`) — web-based Valkey/Redis admin at `valkey.kc-zta.local`
- **Network updates:** Added `dmz_net` to MinIO and Mailpit so NGINX can proxy their web UIs
- **New volume:** `pgadmin-data` for persistent pgAdmin state
- **New file:** `infrastructure/postgres/pgadmin-servers.json` — pre-configured connection to PostgreSQL

#### NGINX Config — Subdomain Routing
The NGINX configuration now contains 8 explicit `server` blocks for subdomain-based routing:

| Subdomain | Proxied To | Service | Port |
|-----------|-----------|---------|------|
| `kc-zta.local` | Main app + API routing | BFF, Kong, Ingestor | — |
| `keycloak.kc-zta.local` | Keycloak Admin Console | keycloak | 8080 |
| `postgres.kc-zta.local` | pgAdmin Web UI | pgadmin | 80 |
| `minio.kc-zta.local` | MinIO Console | minio | 9001 |
| `kafka.kc-zta.local` | Kafka UI | kafka-ui | 8080 |
| `kong.kc-zta.local` | Kong Admin API | kong | 8001 |
| `valkey.kc-zta.local` | RedisInsight | redisinsight | 5540 |
| `mailpit.kc-zta.local` | Mailpit Web UI | mailpit | 8025 |

All subdomains require entries in `hosts` file (`C:\Windows\System32\drivers\etc\hosts` or `/etc/hosts`) pointing `*.kc-zta.local` to `127.0.0.1`.

#### Admin Default Credentials
| Service | URL | Username | Password |
|---------|-----|----------|----------|
| Keycloak | keycloak.kc-zta.local | `admin` | `admin` |
| pgAdmin | postgres.kc-zta.local | `admin@kc-zta.local` | `admin` |
| MinIO | minio.kc-zta.local | `minioadmin` | `minioadmin` |
| Kafka UI | kafka.kc-zta.local | (no auth) | (no auth) |
| Kong Admin | kong.kc-zta.local | (no auth) | (no auth) |
| RedisInsight | valkey.kc-zta.local | (no auth) | (no auth) |
| Mailpit | mailpit.kc-zta.local | (no auth) | (no auth) |
