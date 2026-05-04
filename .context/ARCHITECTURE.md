# System Architecture: Corporate Expense & Reimbursement Platform

This document outlines the software architecture, design principles, and technical stack for the Corporate Expense Platform, built with a strong emphasis on Zero Trust Architecture (ZTA) and enterprise-grade patterns.

## 1. High-Level Architecture Overview

The system is designed as an event-driven, microservices-based application. It follows the principles of Zero Trust, meaning no component inherently trusts another, regardless of network location. Every request must be authenticated and authorized.

### Core Architectural Patterns
*   **Zero Trust Architecture (ZTA):** Identity-based perimeter, explicit verification at the Edge (API Gateway) and Fine-Grained Authorization at the Service level.
*   **Backend-for-Frontend (BFF):** A dedicated lightweight service (Bun + Hono/Elysia) handles OIDC token exchange with Keycloak and manages secure HttpOnly cookies, completely decoupling Auth complexity from the static UI.
*   **Anti-CSRF Protection:** Utilizing the Double Submit Cookie pattern to protect state-mutating requests when using cookie-based authentication.
*   **Event-Driven Architecture (EDA):** Asynchronous communication between services using Apache Kafka to decouple domains and handle high throughput.
*   **Transactional Outbox & CDC:** Ensuring data consistency between local databases and message brokers without distributed transactions (2PC).
*   **Headless Frontend & Atomic Design:** Strict separation of UI rendering (React Router CSR) and business logic on the client-side.
*   **Domain-Driven Design (DDD):** Services are separated by bounded contexts (Expense, Notification).

---

## 2. Technology Stack

### Backend (Microservices)
*   **Language:** Java (JAX-RS)
*   **Framework:** Quarkus (Cloud-native, fast startup, low memory footprint)
*   **Database:** PostgreSQL (1 Instance, Logical separation via schemas per service)
*   **Migrations:** Flyway
*   **Validation:** Hibernate Validator (JSR 380) with Problem Details for HTTP APIs (RFC 7807)

### Frontend & BFF
*   **Runtime:** Bun (TypeScript)
*   **Frontend UI:** Vite React Router (Client Side Rendering - CSR) served purely by NGINX.
*   **BFF Service:** Bun + Hono/ElysiaJS (Handles OIDC and Token-Cookie Translation).
*   **State Management:** Zustand (Global State) + React Query (Server State / Async Ops)
*   **Styling:** Tailwind CSS (Atomic Design Methodology)

### Infrastructure & Middleware
*   **Identity Provider (IdP):** Keycloak (SSOT for Users and Attributes)
*   **Edge/Reverse Proxy:** NGINX
*   **API Gateway (PEP):** Kong
*   **Message Broker:** Apache Kafka
*   **CDC Engine:** Debezium (Kafka Connect)
*   **Object Storage:** MinIO (S3-compatible)
*   **Distributed Cache / Lock:** Valkey (Redis-compatible)
*   **Internal PKI / mTLS:** Smallstep (step-ca)
*   **SMTP Testing:** Mailpit

---

## 3. Security, Authentication & Authorization

### 3.1. Authentication, BFF Pattern & Anti-CSRF
*   Frontend never stores JWTs in LocalStorage. A dedicated Bun BFF service exchanges OAuth codes for tokens with Keycloak.
*   Tokens are stored in `HttpOnly`, `Secure`, `SameSite=Strict` cookies.
*   **CSRF Protection:** The BFF also sets a non-HttpOnly `csrf_token` cookie. The Vite React Router UI reads this and attaches it as an `X-CSRF-Token` header for all state-mutating requests (POST/PUT/DELETE). Kong Gateway (or the BFF) validates that the header matches the cookie before allowing the request to proceed.
*   Kong Gateway intercepts requests, extracts the JWT from the cookie, validates the signature via Keycloak's JWKS, and forwards the JWT as a `Bearer` token to upstream microservices.

### 3.2. Authorization (ABAC & Fine-Grained AuthZ)
*   **Attribute-Based Access Control (ABAC):** Keycloak is the Single Source of Truth (SSOT) for users and attributes (e.g., department, clearance level). Roles are treated as just another attribute.
*   **Domain-Level Enforcement:** Backend services validate the JWT independently and extract claims. Authorization is enforced at the database query level:
    1.  **Implicit Ownership:** Data is filtered by the `created_by` audit column (e.g., `SELECT * FROM expenses WHERE created_by = :userId`). (Audit columns mandated: `created_at/by`, `updated_at/by`, `deleted_flag/at/by`).
    2.  **Explicit Isolated ACL:** Each service maintains its own Access Control List table (e.g., `expense_schema.acls`) to track fine-grained permissions across domains (e.g., `resource_type`, `resource_id`, `user_id_or_attribute`, `permission_level`). This adheres to strict microservice isolation, avoiding the anti-pattern of shared database schemas. If global permission changes occur, they are synchronized via Kafka events.
    3.  **Future Consideration (Postgres RLS):** Potential future implementation of PostgreSQL Row-Level Security (RLS) via session variables to enforce policies natively at the database engine level.

### 3.3. File Storage Security (MinIO)
*   **Upload (Proxy & Stream):** To prevent malicious file uploads (malware, large files) and orphaned objects, file uploads are **not** done directly from the browser to MinIO. Instead, they are proxied through the `Expense Service` which streams the bytes asynchronously to MinIO while performing on-the-fly validation (MIME type, size).
*   **Download (Presigned URL):** To prevent memory spikes on the backend during mass downloads, the `Expense Service` issues short-lived (e.g., 15 seconds) read-only Presigned URLs for authorized requests and redirects the client to download directly from MinIO.

---

## 4. Service-to-Service Communication

### 4.1. Asynchronous Communication (Default)
*   **Mechanism:** Apache Kafka.
*   **Use Case:** Cross-domain side-effects (e.g., Expense Approved -> Send Notification, ACL Synchronization).
*   **Consistency:** Guaranteed via the **Transactional Outbox Pattern** with Debezium CDC. Database mutations and outbox event insertions occur in a single ACID transaction.
*   **Idempotency:** Kafka guarantees at-least-once delivery. Consumers MUST be idempotent by storing an `idempotency_key` (or event ID) in a `processed_events` table within their local schema.
*   **Race Conditions:** Handled using **Optimistic Locking** (e.g., `@Version` annotation in Hibernate). Concurrent mutations will throw an `OptimisticLockException`, prompting a retry.
*   **Resilience (DLQ):** Poison pill messages or events failing after maximum retries are routed to a **Dead Letter Queue (DLQ)** topic for manual inspection or automated replay.

### 4.2. Synchronous Communication
*   **Mechanism:** HTTP REST or gRPC over mTLS.
*   **Use Case:** ONLY for real-time data aggregation or synchronous validation where immediate consistency is required.
*   **Resilience:** All synchronous calls must be wrapped in a **Circuit Breaker** with **Exponential Backoff Retries**.

---

## 5. Component Boundaries (Bounded Contexts)

### 5.1. Expense Service (Core Domain)
*   **Responsibilities:** CRUD for expenses, workflow state transitions, fine-grained authorization, and acting as a proxy gatekeeper for file streams.
*   **Data:** Owns the `expense_schema` in PostgreSQL. Enforces Isolated ACLs and Optimistic Locking.

### 5.2. Notification Service
*   **Responsibilities:** Consuming Kafka events and dispatching emails via Mailpit. Implements idempotency to prevent duplicate emails.
*   **Data:** Owns the `notification_schema`.

### 5.3. Webhook Ingestor
*   **Responsibilities:** DMZ service receiving unauthenticated POST requests from external Payment Providers. Validates HMAC signatures, applies Valkey rate limiting.
*   **Data:** Owns the `webhook_schema`. It persists incoming webhook payloads and tracks their processing lifecycle (`RECEIVED`, `PROCESSED`, `ERROR`) to provide a comprehensive audit trail and enable manual replays in case of downstream failures. It then publishes validated events to Kafka via the Outbox pattern.

---

## 6. Zero Trust & Security Flows

To keep this document concise, the detailed sequence diagrams for the critical technical flows have been extracted into a separate document.

Please refer to **[`FLOWS.md`](./FLOWS.md)** for the detailed Mermaid sequence diagrams covering:
1.  **Authentication & Session Management:** Login, Silent Token Refresh, and Logout flows via the Bun BFF.
2.  **Fine-Grained Authorization:** How Kong enforces CSRF and JWT signatures, and how the Expense Service evaluates Implicit Ownership vs. Unified ACLs at the database level.
3.  **Secure File Management:** Proxy Streaming uploads for malware prevention, short-lived Presigned URL Redirects for safe downloads, and secure deletion..