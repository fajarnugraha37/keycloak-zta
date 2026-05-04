# System Infrastructure & Deployment Topology

This document outlines the infrastructure components, networking, security configurations, and deployment strategies for the Corporate Expense Platform.

## 1. Local Deployment Strategy

For development and portfolio demonstration purposes, the entire infrastructure is managed via Docker Compose. The topology mimics a production environment, complete with DMZ, internal networks, and strict routing rules.

### Monorepo Structure Layout
```text
keycloak-zta/
├── apps/
│   ├── frontend/          # Vite React Router CSR (Bun runtime)
│   ├── bff/               # Bun + Hono BFF (OIDC, Cookie, CSRF)
│   └── api-gateway/       # Kong declarative config (kong.yaml)
├── services/
│   ├── expense/           # Java 21 / Quarkus 3.19
│   ├── notification/      # Java 21 / Quarkus 3.19
│   └── webhook-ingestor/  # Go 1.24 or lightweight alternative
├── infrastructure/
│   ├── docker-compose.yml
│   ├── nginx/
│   │   └── nginx.conf
│   ├── pki/
│   │   └── step-ca/       # Step CA configs & cert generation scripts
│   ├── flyway/            # Standalone migration SQL (if not embedded)
│   ├── keycloak/          # Realm export JSON (pre-seeded)
│   ├── kafka/             # Topic init scripts
│   └── postgres/          # Init SQL (create schemas, default tables)
├── packages/              # Shared TS utils, ESLint, Tailwind config
└── .context/              # (existing docs)
```

---

## 2. Network Topology & mTLS

The architecture enforces Zero Trust at the network layer. Components are placed in isolated Docker networks.

*   **`public_net`**: Exposed to the host machine (Ports 80/443).
*   **`dmz_net`**: For external-facing gateways and ingestors.
*   **`internal_net`**: Strictly internal; no direct access from the host.

### mTLS & Public Key Infrastructure (PKI)
To achieve End-to-End SSL and mTLS between services, we utilize **Smallstep (`step-ca`)** as an internal Certificate Authority (CA).

1.  **Bootstrapping:** `step-ca` container starts first and generates a root certificate.
2.  **Provisioning:** During startup, NGINX, Kong, and Quarkus services use `step cli` or ACME protocol to request short-lived leaf certificates (e.g., valid for 24 hours).
3.  **Trust Store:** All internal services mount the CA's root certificate to their trust stores, allowing them to mutually authenticate each other (mTLS).
4.  **Rotation:** A sidecar container or cron task renews certificates automatically before expiry.

---

## 3. Component Details

### 3.1. Edge Proxy (NGINX)
*   **Role:** Public entry point, TLS Termination (using local domain `*.kc-zta.local`), serving static assets, and routing.
*   **Routing:**
    *   `/` -> Serves Vite CSR static files.
    *   `/auth/*` or `/bff/*` -> Forwards to Bun BFF Service.
    *   `/api/*` -> Forwards to Kong API Gateway.

### 3.2. BFF Service (Bun)
*   **Role:** Token handler, OIDC integration. Exchanges code for JWT, stores in HttpOnly Cookie, generates CSRF tokens.

### 3.3. API Gateway (Kong)
*   **Role:** Policy Enforcement Point (PEP), Rate Limiting, Anti-CSRF Check, Cookie-to-Bearer Token translation.
*   **Config:** Declarative configuration (DB-less mode) using `kong.yaml`.
*   **Plugins:**
    *   `jwt`: Validates Keycloak tokens.
    *   `rate-limiting`: Uses Valkey.
    *   `correlation-id`: Generates a `X-Request-ID` for distributed tracing.

### 3.4. Identity Provider (Keycloak)
*   **Role:** Single Source of Truth (SSOT) for Users and ABAC attributes.
*   **Setup:** Pre-seeded via Realm Export JSON during container startup.

### 3.5. Databases & Storage
*   **PostgreSQL:**
    *   Single instance.
    *   Databases/Schemas: `keycloak_db`, `expense_schema`, `notification_schema`, `webhook_schema`. Every service maintains its own isolated tables (including its own ACLs), strictly avoiding shared schemas.
*   **MinIO (S3 Compatible):**
    *   Stores uploaded receipts. 100% private bucket. Uploads are strictly proxied and streamed through the Expense Service for malware/size validation. Downloads use short-lived Presigned URLs.
*   **Valkey (Redis Compatible):**
    *   Rate limiting data for Kong and Webhook Ingestor.
    *   Distributed Locks (Redlock) for Java backends to prevent concurrent mutations.

### 3.6. Event Streaming (Kafka & Debezium)
*   **Apache Kafka (KRaft):**
    *   Topics: `expense.events`, `payout.events`, `acl.events` (for syncing permissions), `*.dlq` (Dead Letter Queues).
*   **Kafka Connect (Debezium):**
    *   Connects to PostgreSQL, monitoring the `outbox_events` tables across all schemas (Expense, Webhook).

### 3.7. Mail Services
*   **Mailpit:** 
    *   Role: Local SMTP server and web interface for testing email dispatches from the Notification Service without sending real emails.

---

## 4. Infrastructure Diagram

```mermaid
graph TD
    %% External Entities
    Client[Browser / SPA]
    Bank[Payment Provider Webhook]

    %% Edge Layer
    subgraph Edge Layer [Public Facing: *.kc-zta.local]
        Nginx[NGINX Edge Proxy\nSSL Termination]
    end

    %% DMZ Layer
    subgraph DMZ Layer [API Gateway, Auth & Ingress]
        BFF[Bun BFF Service\nOIDC & Cookies]
        Kong[Kong API Gateway\nJWT Auth, CSRF & Rate Limit]
        Keycloak[Keycloak IdP\nABAC Attributes]
        Ingestor[Webhook Ingestor\nHMAC Validation & Audit]
    end

    %% Internal Core Layer
    subgraph Internal Core [Microservices - mTLS Encrypted]
        Expense[Expense Service\nJava/Quarkus]
        Notification[Notification Service\nJava/Quarkus]
        CA[Smallstep CA\nmTLS Management]
    end

    %% Data & Middleware Layer
    subgraph Data & Middleware [State, Eventing & Testing]
        DB[(PostgreSQL\nSchemas: Expense, Notification, Webhook)]
        Valkey[(Valkey/Redis\nLocks & Rate Limits)]
        MinIO[(MinIO S3\nReceipts)]
        Kafka[Apache Kafka\nEvent Bus & DLQ]
        Debezium[Debezium CDC\nKafka Connect]
        Mailpit[Mailpit\nLocal SMTP Test]
    end

    %% Flow Routing
    Client -- "HTTPS" --> Nginx
    Nginx -- "/" --> Ract Router Static[Static CSR Files]
    Nginx -- "/auth" --> BFF
    BFF -- "OIDC" --> Keycloak
    Nginx -- "/api" --> Kong
    
    Bank -- "POST /webhooks" --> Nginx
    Nginx -- "/webhooks" --> Ingestor

    %% Internal Routing
    Kong -- "mTLS (Bearer JWT)" --> Expense
    
    %% Webhook Operations
    Ingestor -- "Write Audit & Outbox" --> DB
    Ingestor -- "Rate Limits" --> Valkey

    %% Service Operations
    Expense -- "Read/Write" --> DB
    Expense -- "Proxy Stream Upload" --> MinIO
    Client -- "Download (Redirect)" --> MinIO
    Expense -- "Distributed Lock" --> Valkey
    Kong -- "Rate Limits" --> Valkey

    %% Event Driven CDC Flow
    DB -- "WAL Stream" --> Debezium
    Debezium -- "Publish Events" --> Kafka
    Kafka -- "Consume Events" --> Notification
    Kafka -- "Consume Events" --> Expense
    Notification -- "Read Idempotency" --> DB
    Notification -- "Send Email" --> Mailpit

    %% CA Management
    CA -. "Issue Certs" .-> Kong
    CA -. "Issue Certs" .-> Expense
    CA -. "Issue Certs" .-> Notification
```