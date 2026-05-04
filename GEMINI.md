# Gemini Project Instructions for Corporate Expense Platform

This file contains workspace-specific context and instructions for AI agents working on this repository. It must be strictly followed to ensure adherence to our Zero Trust Architecture (ZTA) and enterprise-grade engineering standards.

## 1. Project Context & Documentation Index

The platform is a B2B SaaS application handling corporate expenses, structured as a microservices architecture. 

Before modifying code, you MUST refer to the authoritative documentation stored in the `.context/` directory:
*   `ARCHITECTURE.md` - High-level system design, ZTA boundaries, and Event-Driven Architecture details.
*   `INFRASTRUCTURE.md` - Deployment topology, networking (mTLS), and infrastructure components (Kong, Kafka, Valkey).
*   `FLOWS.md` - Mermaid sequence diagrams for critical paths (Auth/BFF, ACL, Proxy File Upload).
*   `PRD.md` - Product Requirements Document detailing Domain-Driven Design (DDD) entities and state machines.
*   `ERD.md` - Relational database schema visualizing isolated service schemas and the Outbox pattern.
*   `SITEMAP.md` - Access Control Matrix mapping React Router (CSR) routes to Keycloak roles/attributes.
*   `WIREFRAME.md` - UI structural layout based on Atomic Design principles.
*   `openapi.yaml` - The absolute source of truth for all API contracts.

## 2. Core Architectural Mandates

### 2.1. Zero Trust & Security
*   **No Implicit Trust:** Services communicate via mTLS. Keycloak handles Identity (SSOT), but Authorization (ABAC) is strictly enforced locally by each service (via isolated `acls` tables).
*   **BFF & Anti-CSRF:** The Frontend (Vite React Router CSR) never touches JWTs. The Bun BFF handles OIDC and provides `HttpOnly` cookies. All state-mutating requests MUST include an `X-CSRF-Token` header.
*   **Secure File Storage:** Never allow direct client uploads to MinIO. Uploads MUST be proxy-streamed through the Java backend for malware/size validation. Downloads use short-lived Presigned URLs.

### 2.2. Event-Driven Reliability
*   **Transactional Outbox:** To prevent Dual-Write issues, database updates and Kafka event publishing MUST be handled via the Outbox pattern (using Debezium CDC). Never call Kafka producers directly from synchronous Java methods.
*   **Idempotency:** All Kafka consumers (e.g., Notification Service) MUST be idempotent, validating against a `processed_events` table before execution.
*   **Concurrency:** Use Optimistic Locking (`@Version` in Java) for database mutations. Use Distributed Locks (Valkey) for scheduled tasks.

### 2.3. Tech Stack Restrictions
*   **Backend:** Java (Quarkus/JAX-RS) and PostgreSQL `NUMERIC(19,4)` for monetary values (paired with `java.math.BigDecimal`).
*   **Frontend:** Bun (Runtime), Vite React Router (CSR), Tailwind, Zustand (Global state only), React Query (Server state).
*   **Gateway:** Kong API Gateway (Rate Limiting, JWT Validation).

## 3. Coding Conventions

*   **Strict Layering:** Follow Package-by-Feature (DDD-Lite). Controllers (`.api`) handle HTTP mapping, Services (`.domain`) handle business rules, and Repositories (`.infrastructure`) handle DB/External calls. **No business logic in controllers.**
*   **DTO Isolation:** Database Entities (`@Entity`) MUST NEVER be returned directly via API responses.
*   **Error Handling:** All APIs MUST return errors in the **RFC 7807 Problem Details** JSON format. Swallowing errors is strictly prohibited.
*   **Headless Frontend:** UI Components (Atoms, Molecules) must be 100% pure and declarative. All fetching logic (`useQuery`) MUST reside in custom hooks.
*   **Logging:** All backend logs must be structured JSON, sanitized (no PII/JWTs), and include a Correlation ID (`trace_id`) via MDC. Frontend `console.log` is prohibited in production.

## 4. Operational Instructions for AI Agents
*   **API-First Approach:** Always refer to `.context/openapi.yaml` before implementing a backend controller or frontend fetch hook. If the contract is missing, update the YAML first.
*   **No Unverified Changes:** Do not introduce "quick hacks". If a bug arises (e.g., a race condition), fix it architecturally (e.g., add Optimistic Locking) rather than circumventing the problem.
*   **Documentation Sync:** If you alter a business rule or add a new endpoint, you MUST update the relevant `.context/*.md` file to keep the documentation synchronized with the code.