# System Architecture: Corporate Expense & Reimbursement Platform

This document outlines the software architecture, design principles, and technical stack for the Corporate Expense Platform, built with a strong emphasis on Zero Trust Architecture (ZTA) and enterprise-grade patterns.

## 1. High-Level Architecture Overview

The system is designed as an event-driven, microservices-based application. It follows the principles of Zero Trust, meaning no component inherently trusts another, regardless of network location. Every request must be authenticated and authorized.

### Core Architectural Patterns
*   **Zero Trust Architecture (ZTA):** Identity-based perimeter, explicit verification at the Edge (API Gateway) and Fine-Grained Authorization at the Service level.
*   **Event-Driven Architecture (EDA):** Asynchronous communication between services using Apache Kafka to decouple domains and handle high throughput.
*   **Transactional Outbox & CDC:** Ensuring data consistency between local databases and message brokers without distributed transactions (2PC).
*   **Headless Frontend & Atomic Design:** Strict separation of UI rendering and business logic on the client-side.
*   **Domain-Driven Design (DDD):** Services are separated by bounded contexts (Expense, Notification).

---

## 2. Technology Stack

### Backend (Microservices)
*   **Language:** Java (JAX-RS)
*   **Framework:** Quarkus (Cloud-native, fast startup, low memory footprint)
*   **Database:** PostgreSQL (1 Instance, Logical separation via schemas per service)
*   **Migrations:** Flyway
*   **Validation:** Hibernate Validator (JSR 380) with Problem Details for HTTP APIs (RFC 7807)

### Frontend
*   **Runtime:** Bun (TypeScript)
*   **Framework:** Next.js (Static Site Generation - SSG)
*   **State Management:** Zustand (Global State) + React Query (Server State / Async Ops)
*   **Styling:** Tailwind CSS (Atomic Design Methodology)
*   **Hosting:** NGINX

### Infrastructure & Middleware (See `INFRASTRUCTURE.md` for details)
*   **Identity Provider (IdP):** Keycloak
*   **Edge/Reverse Proxy:** NGINX
*   **API Gateway (PEP):** Kong
*   **Message Broker:** Apache Kafka
*   **CDC Engine:** Debezium (Kafka Connect)
*   **Object Storage:** MinIO (S3-compatible)
*   **Distributed Cache / Lock:** Valkey (Redis-compatible)
*   **Internal PKI / mTLS:** Smallstep (step-ca)

---

## 3. Component Boundaries (Bounded Contexts)

### 3.1. Frontend Application
A purely declarative UI. All business logic is encapsulated within Custom Hooks. It handles token lifecycle management, silent refreshes via Keycloak, and direct file uploads to MinIO via Presigned URLs to bypass backend memory spikes.

### 3.2. Expense Service (Core Domain)
Manages the lifecycle of expense reports.
*   **Responsibilities:** CRUD for expenses, workflow state transitions, fine-grained authorization (checking data ownership against JWT claims).
*   **Data:** Owns the `expense_schema` in PostgreSQL.
*   **Outbox:** Writes domain events (e.g., `ExpenseSubmitted`, `ExpenseApproved`) to an `outbox_events` table within the same ACID transaction.

### 3.3. Notification Service
Handles asynchronous communication with users.
*   **Responsibilities:** Listening to Kafka events and sending emails/push notifications.
*   **Data:** Owns the `notification_schema` (for tracking sent notifications/templates).

### 3.4. Webhook Ingestor
A specialized, lightweight boundary service living in the DMZ.
*   **Language Idea:** Go/Rust (for sub-millisecond latency and high concurrency).
*   **Responsibilities:** Receives unauthenticated HTTP POST requests from external Payment Providers, validates HMAC signatures, applies rate limiting (via Valkey), and pushes the raw event to Kafka. It never executes business logic.

---

## 4. Zero Trust & Security Flow

```mermaid
sequenceDiagram
    autonumber
    actor Employee
    participant Frontend
    participant Keycloak
    participant Kong as Kong (Gateway / PEP)
    participant Expense as Expense Service (PDP/PEP)
    participant MinIO as MinIO (S3)
    participant DB as PostgreSQL

    Employee->>Frontend: Login
    Frontend->>Keycloak: Authenticate (OIDC)
    Keycloak-->>Frontend: JWT (Access & Refresh Tokens)

    Note over Frontend, DB: Scenario: Create Expense & Upload Receipt

    Frontend->>Kong: POST /api/expenses/upload-url (Bearer JWT)
    Kong->>Kong: Validate JWT Signature & Expiry (JWKS)
    Kong->>Expense: Forward Request
    Expense->>MinIO: Request Presigned URL (PUT)
    MinIO-->>Expense: URL (valid 5 mins)
    Expense-->>Kong: Return URL
    Kong-->>Frontend: Return URL

    Frontend->>MinIO: PUT Binary File (Direct Upload)
    MinIO-->>Frontend: 200 OK

    Frontend->>Kong: POST /api/expenses (JSON Payload + MinIO Key)
    Kong->>Kong: Validate JWT
    Kong->>Expense: Forward Payload
    Expense->>Expense: Extract Claims (User ID, Role)
    Expense->>DB: INSERT INTO expenses (Validation & Commit)
    DB-->>Expense: Success
    Expense-->>Frontend: 201 Created
```

---

## 5. Event-Driven Flow (Outbox & CDC)

To prevent the Dual-Write problem (failing to publish to Kafka after a successful DB commit), the system uses the Transactional Outbox pattern with Debezium.

```mermaid
sequenceDiagram
    autonumber
    participant Expense as Expense Service
    participant DB as PostgreSQL (Expense Schema)
    participant Debezium
    participant Kafka as Kafka Broker
    participant Notification as Notification Service

    Note over Expense, Kafka: Scenario: Manager Approves Expense
    
    Expense->>DB: BEGIN Transaction
    Expense->>DB: UPDATE expenses SET status='APPROVED'
    Expense->>DB: INSERT INTO outbox_events (type, payload)
    DB-->>Expense: COMMIT Transaction
    
    Note over Debezium, Kafka: Asynchronous CDC Process
    Debezium->>DB: Read Write-Ahead Log (WAL)
    Debezium->>Kafka: Publish Event to topic `expense.events`
    
    Kafka-->>Notification: Consume Event
    Notification->>Notification: Send Email to Employee
```

---

## 6. Domain State Machine (Expense Lifecycle)

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create
    DRAFT --> SUBMITTED : Submit (Employee)
    SUBMITTED --> REJECTED : Reject (Manager)
    SUBMITTED --> APPROVED : Approve (Manager)
    REJECTED --> DRAFT : Revise (Employee)
    APPROVED --> PROCESSING_PAYMENT : Payout (Finance)
    PROCESSING_PAYMENT --> PAID : Webhook Success (System)
    PROCESSING_PAYMENT --> PAYMENT_FAILED : Webhook Fail (System)
    PAID --> [*]
    PAYMENT_FAILED --> PROCESSING_PAYMENT : Retry Payout (Finance)
```

## 7. Development Guidelines
*   **Modular Code:** Packages must reflect domain concepts (e.g., `com.company.expense.domain`, `com.company.expense.infrastructure`). Avoid God classes.
*   **Error Handling:** Exceptions must be mapped globally to RFC 7807 Problem Details. No generic `500 Internal Server Error` without tracing context.
*   **Validation:** Payload validation at the controller boundary. Do not rely on database constraints as the primary validation layer.
