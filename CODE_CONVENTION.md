# Code Conventions & Engineering Standards

This document defines the coding standards, architectural patterns, and engineering conventions for the Corporate Expense Platform. All code contributed to this repository MUST adhere to these guidelines to ensure consistency, maintainability, and production-grade quality.

## 1. API Contracts & Communication

### 1.1. RESTful API Design
*   **Contract-First:** All APIs must be designed using OpenAPI 3.0 specifications before implementation.
*   **Resource-Oriented:** Endpoints must represent resources (e.g., `GET /api/v1/expenses`, `POST /api/v1/expenses/{id}/approve`).

### 1.2. Response Formatting
*   **Success Envelopes:** All successful responses must be wrapped in a standard envelope to allow for future metadata expansion.
    ```json
    {
      "data": { ... }, // Object or Array
      "meta": { ... }  // Optional metadata
    }
    ```
*   **Mandatory Pagination:** ANY endpoint that returns a list of resources MUST implement pagination. Returning unbounded lists (e.g., `SELECT * FROM expenses`) is strictly forbidden. The `meta` object must include pagination details.
    ```json
    {
      "data": [ ... ],
      "meta": {
        "page": 1,
        "limit": 20,
        "total_items": 150,
        "total_pages": 8
      }
    }
    ```

### 1.3. Error Handling (RFC 7807)
*   **Standard Format:** All errors across all services MUST adhere to **RFC 7807 (Problem Details for HTTP APIs)**. Generic `500 Internal Server Error` responses without a trace ID are not allowed.
    ```json
    {
      "type": "https://docs.kc-zta.local/errors/validation-error",
      "title": "Validation Failed",
      "status": 400,
      "detail": "The provided amount exceeds the maximum allowed limit.",
      "instance": "/api/v1/expenses",
      "trace_id": "req-abc-123",
      "errors": [
        { "field": "amount", "message": "Must be less than 5000" }
      ]
    }
    ```
*   **No Swallowed Errors:** Catch blocks must either handle the error, wrap and rethrow it with context, or log it at the `ERROR` level with the stack trace and Correlation ID. Empty catch blocks are prohibited.

## 2. Backend Architecture & Modularity (Java/Quarkus)

To prevent monolithic files or "God classes", the backend must strictly adhere to the following modularity and layering principles.

### 2.1. Package by Feature (Domain-Driven Design Lite)
*   Do **NOT** structure packages by layer (e.g., `com.company.controllers`, `com.company.services`).
*   Structure packages by bounded context/feature.
    *   `com.company.expense.api` (Controllers, DTOs)
    *   `com.company.expense.domain` (Entities, Business Logic/Use Cases)
    *   `com.company.expense.infrastructure` (Repositories, DB Access)
    *   `com.company.expense.event` (Kafka Event Handlers / Producers)
    *   `com.company.expense.job` (Scheduler Job Handlers)

### 2.2. Strict Layering & Responsibilities
*   **API / Controller Layer (`.api`):** Exclusively handles HTTP request parsing, payload validation (JSR 380), and returning HTTP responses. **NO BUSINESS LOGIC ALLOWED.** It delegates immediately to the Domain layer.
*   **Domain / Service Layer (`.domain`):** Contains the core business rules. It must be ignorant of HTTP concepts (no `HttpServletRequest`) and specific database technologies.
*   **Infrastructure Layer (`.infrastructure`):** Handles technical concerns like database communication (Panache/Hibernate), S3 interactions, or REST client calls to other services.
*   **Event Handlers (`.event`):** Responsible for consuming Kafka messages and delegating payloads to the Domain layer, or preparing outgoing events for the Outbox table. Must handle idempotency checks.
*   **Job Handlers (`.job`):** Responsible for scheduled tasks (cron jobs).

### 2.3. Entity and DTO Isolation
*   **Never Leak Entities:** Database Entities (annotated with `@Entity`) MUST NEVER be returned directly in REST API responses or accepted as request payloads.
*   Entities must be mapped to Data Transfer Objects (DTOs) before leaving the API layer. This prevents accidental exposure of sensitive fields (e.g., internal IDs, audit trails) and avoids JSON serialization issues (like lazy-loading exceptions).

### 2.4. Data Types & Financial Computations
*   **Monetary Values:** Never use `float` or `double` for financial data due to floating-point arithmetic rounding errors.
    *   **Database:** Use PostgreSQL `NUMERIC(19, 4)` to handle large values and precise exchange rates.
    *   **Java Backend:** Use `java.math.BigDecimal` for all monetary variables and calculations. Define a strict rounding mode (e.g., `RoundingMode.HALF_EVEN`) when dividing or converting currencies.
    *   **Frontend:** Pass monetary values as `string` or strictly typed decimals in JSON, and use libraries like `currency.js` or `dinero.js` if client-side calculation is absolutely necessary (though calculations should predominantly be server-side).

### 2.5. Scheduler Management (Distributed Cron Jobs)
*   **Problem:** In a microservices environment with multiple instances of the same service (e.g., 3 pods of `Expense Service`), a simple cron job (like `@Scheduled` in Quarkus) will execute 3 times simultaneously, causing race conditions or duplicate processing.
*   **Standard Implementation:**
    *   For lightweight tasks: Use **Distributed Locking via Valkey (Redisson/Redlock)**. The job triggers on all nodes, but the first node to acquire the Valkey lock executes the task, while the others skip it.
    *   For complex/heavy tasks: Use a clustered scheduler extension like **Quarkus Quartz**. Quartz uses the PostgreSQL database to track job states and locks, ensuring that a cron job fires exactly once across the entire cluster.

## 3. Frontend Architecture & State Management (Next.js/React)

The frontend must be treated as a distributed system node that operates over an unreliable network.

### 3.1. Structure: Feature-Sliced Atomic Design
*   Do not use flat `components/` and `hooks/` directories globally. Use a **Feature-Sliced** structure to group domain logic together.
    ```text
    src/
    └── features/
        └── expense/
            ├── api/         # Axios/Fetch instances & API definitions
            ├── components/  # Feature-specific UI components
            ├── hooks/       # Headless logic (React Query hooks)
            └── stores/      # Feature-scoped state (Zustand/Context)
    ```
*   **Atomic Design Strictness:** UI primitives (Atoms, Molecules) must live in a shared global `components/` folder and must be 100% pure (dumb) components. They accept props and emit events. They NEVER fetch data.

### 3.2. Headless Logic & Data Fetching
*   **100% Business Logic in Hooks:** Components must be purely declarative. Logic must be extracted into Custom Hooks.
*   **React Query Placement:** `useQuery` and `useMutation` should be wrapped in custom hooks (e.g., `useExpenseList()`). These hooks must ONLY be called at the **Page/Route** level or by **Organism** components. Passing data down via props is preferred over deeply nested API calls to avoid request waterfalls.

### 3.3. Asynchronous State & Error Handling
*   **No Manual Loading States:** Avoid `if (isLoading) return <Spinner />` in every component.
*   **Suspense:** Wrap Organisms or Pages in `React.Suspense` to handle loading states declaratively.
*   **Error Boundaries:** Use `Error Boundary` components to catch API failures (especially `401 Unauthorized` or `403 Forbidden` from the ZTA gateway). This prevents the entire UI from crashing and allows for graceful fallback UIs or redirects to the login page.

### 3.4. State Management Tiers
State must be categorized and managed according to its scope and lifespan. Avoid putting everything into a global store.

1.  **Server State (Async/API Data):**
    *   **Tool:** `React Query` (TanStack Query).
    *   **Rule:** Any data fetched from the backend MUST reside in React Query's cache. Never copy API responses into Zustand or `useState`. Let React Query handle caching, invalidation, and background refetching.
2.  **Global Client State (App-wide):**
    *   **Tool:** `Zustand`.
    *   **Rule:** Use ONLY for state that is truly global and needs to be accessed by vastly separated components (e.g., User Preferences, Theme, Global UI Toasts/Modals, current active Tenant).
3.  **Scope-Based State (Feature/Module Level):**
    *   **Tool:** `React Context` combined with `useReducer` or scoped Zustand stores.
    *   **Rule:** Use for complex state shared among a cluster of related components (e.g., a multi-step Expense Creation Form wizard). This prevents global store bloat and ensures the state is garbage-collected when the feature is unmounted.
4.  **Local Component State:**
    *   **Tool:** `useState` or `useReducer`.
    *   **Rule:** Use for ephemeral UI state (e.g., dropdown open/close, simple text input values). Keep it as close to the UI as possible.

## 4. Logging & Observability Standards

To ensure the system is debuggable in a distributed architecture, strict logging conventions must be followed.

### 4.1. Backend Logging (Java/Quarkus)
*   **Structured Logging:** All logs MUST be output in JSON format (e.g., via `quarkus-logging-json`) to enable efficient parsing and querying in log aggregators (like ELK or Datadog).
*   **Correlation & Trace IDs:** Every log entry MUST include the `trace_id` generated by the API Gateway (or OpenTelemetry). Use MDC (Mapped Diagnostic Context) to inject this into the logging context automatically at the start of a request.
*   **Log Levels:**
    *   `ERROR`: System failures, unexpected exceptions (HTTP 5xx), or database down. Must include the full stack trace.
    *   `WARN`: Retryable errors, fallback triggers, or abnormal client behavior (e.g., repeated HTTP 403 Forbidden attempts).
    *   `INFO`: Significant business events (e.g., "Expense #123 approved by User #456"). Avoid logging every raw HTTP request here if the gateway already provides access logs.
    *   `DEBUG`: Deep technical details for troubleshooting. Strictly disabled in production environments.
*   **Sanitization:** NEVER log sensitive data. This includes PII (Personally Identifiable Information), raw JWTs, passwords, or database credentials.

### 4.2. Frontend & BFF Logging (Next.js/Bun)
*   **No `console.log` in Production:** Standard `console.log` or `console.error` MUST NOT be used directly in the codebase. Use a dedicated logging utility wrapper (e.g., `pino` or a custom logger) that can be silenced, formatted, or redirected based on the `NODE_ENV`.
*   **Client-Side Error Tracking:** Critical UI crashes caught by React `Error Boundary` or unhandled promise rejections MUST be captured and sent to an observability backend (e.g., Sentry) along with the current `trace_id` and user context to prevent silent client-side failures.
*   **BFF Logging:** The Bun BFF service must follow the same structured JSON logging rules as the Java backend. All authentication failures, CSRF rejections, and Keycloak communication errors MUST be explicitly logged at the BFF layer.
