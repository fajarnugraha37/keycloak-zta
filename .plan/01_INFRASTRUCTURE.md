# Phase 1: Infrastructure & Scaffolding

**Target Audience:** DevOps / Backend Developer / AI Agent
**Goal:** Set up the local development environment using Docker Compose so that all foundational services (Keycloak, Postgres, Kafka, MinIO, Kong) are running.

## Step 1.1: Create the Monorepo Structure
Run the following commands in the root directory to scaffold the workspaces:
```bash
mkdir -p apps/frontend apps/bff apps/api-gateway
mkdir -p services/expense services/notification services/webhook-ingestor
mkdir -p infrastructure/kong infrastructure/keycloak infrastructure/postgres
```

## Step 1.2: Docker Compose Setup
Create `infrastructure/docker-compose.yml`. It MUST include the following services:

1.  **PostgreSQL (version 15+):**
    *   Port: 5432
    *   Volumes: Mount an init script that creates the schemas: `expense_schema`, `notification_schema`, `webhook_schema`, `keycloak_db`.
2.  **Keycloak (version 23+):**
    *   Port: 8080 (Mapped to 8080 locally for admin access).
    *   Database: Point to the PostgreSQL `keycloak_db`.
    *   Volumes: Mount a `realm-export.json` to auto-seed the realm `expense-realm`, roles (`EMPLOYEE`, `MANAGER`, `FINANCE`, `SYSTEM_ADMIN`), and test users.
3.  **Apache Kafka (KRaft mode):**
    *   Port: 9092
    *   Environment: Ensure it runs without Zookeeper (KRaft mode for simplicity).
4.  **MinIO (Object Storage):**
    *   Port: 9000 (API), 9001 (Console).
    *   Command: `server /data --console-address ":9001"`
    *   Buckets: Create a default bucket `receipts`.
5.  **Valkey (Redis Alternative):**
    *   Port: 6379
6.  **Kong API Gateway (DB-less mode):**
    *   Port: 8000 (HTTP Proxy), 8001 (Admin API).
    *   Volumes: Mount `infrastructure/kong/kong.yml`.
7.  **Mailpit:**
    *   Port: 1025 (SMTP), 8025 (Web UI).

## Step 1.3: Gateway Configuration (Kong)
Create `infrastructure/kong/kong.yml`.
*   Define a Service for `bff` pointing to `http://host.docker.internal:3001` (Assuming Bun runs locally on 3001).
*   Define a Service for `expense-service` pointing to `http://host.docker.internal:8081`.
*   Configure the JWT Plugin on the `expense-service` route using the Keycloak JWKS URL.
*   Configure CORS plugin allowing `http://localhost:3000` (Next.js).

## Definition of Done (DoD)
- Running `docker compose -f infrastructure/docker-compose.yml up -d` starts all 7 services without crashing.
- You can access Keycloak on `localhost:8080`, MinIO on `9001`, and Mailpit on `8025`.