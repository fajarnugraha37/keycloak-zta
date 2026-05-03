# Master Development Plan: Corporate Expense Platform

## Purpose
This document serves as the master index for the development of the Corporate Expense Platform. If you are a Junior Developer or an AI Code Assistant, you **MUST read and strictly follow** the instructions in this directory before writing any code.

**DO NOT ASSUME ANYTHING.** If it is not in the plan, refer back to the `.context/` directory (PRD, Architecture, OpenAPI, ERD) to understand the requirements.

## Directory Structure Strategy (Monorepo)
Before starting, ensure the root directory has the following structure (we will build this out in the subsequent steps):
```text
/
├── apps/
│   ├── frontend/         # Next.js Application
│   ├── bff/              # Bun BFF Service
│   └── api-gateway/      # Kong Configs
├── services/
│   ├── expense/          # Java Quarkus
│   ├── notification/     # Java Quarkus
│   └── webhook-ingestor/ # Go / Rust
├── infrastructure/       # docker-compose.yml & configs
├── .context/             # Master Blueprints (READ ONLY)
└── .plan/                # You are here
```

## Development Phases
You must execute the development in the exact order specified below. Do not jump to the Frontend before the Database is ready.

*   [Phase 1: Infrastructure & Scaffolding](./01_INFRASTRUCTURE.md)
*   [Phase 2: Database Schema & Migrations](./02_DATABASE.md)
*   [Phase 3: BFF & Authentication](./03_BFF_AUTH.md)
*   [Phase 4: Expense Core Service (Backend)](./04_EXPENSE_CORE.md)
*   [Phase 5: Notification & Webhook Services](./05_WORKERS.md)
*   [Phase 6: Frontend UI & Integration](./06_FRONTEND.md)
*   [Phase 7: Implementation Checklist](./07_CHECKLIST.md)

## Universal Engineering Rules (Zero Tolerance)
1.  **No `console.log` in Production code.** Use proper logging libraries.
2.  **No Swallowed Exceptions.** Every `catch` block must handle the error or log it with a Trace ID.
3.  **Strict Typing.** Use strict TypeScript `tsconfig.json`. No `any` types allowed.
4.  **Monetary Values.** Use `NUMERIC(19,4)` in SQL and `BigDecimal` in Java. NEVER use `Float` or `Double`.
5.  **No Shared Schemas.** Do not use Cross-Schema foreign keys. Services interact via API or Kafka.
6.  **RFC 7807 Errors.** Every API error response must match the RFC 7807 format defined in `.context/openapi.yaml`.