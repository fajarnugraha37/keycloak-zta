# Phase 4: Expense Core Service (Backend)

**Target Audience:** Java Backend Developer / AI Agent
**Goal:** Build the core business logic for the Expense lifecycle using Quarkus.

## Step 4.1: Project Scaffolding
Inside `services/expense/`:
Generate a Quarkus project with the following extensions: `resteasy-reactive-jackson`, `hibernate-orm-panache`, `jdbc-postgresql`, `flyway`, `smallrye-jwt`, `hibernate-validator`.

## Step 4.2: DDD Package Structure
Create the following packages in `src/main/java/com/corporate/expense/`:
*   `.api` (Controllers, DTOs, ExceptionMappers)
*   `.domain` (Entities: `ExpenseReport`, `ExpenseLineItem`, `ExpenseWorkflowHistory`, `UnifiedAcl`. Repositories.)
*   `.infrastructure` (MinIO S3 Client, Kafka Producer for Outbox)

## Step 4.3: Entities & Repositories
Create the Java Entities matching the ERD in `.context/ERD.md`.
*   Ensure `@Version` is added to `ExpenseReport` for Optimistic Locking.
*   Ensure all entities have audit fields.
*   Use Panache Repository pattern.

## Step 4.4: REST API Implementation
Implement the endpoints defined in `.context/openapi.yaml` under the `Expense Core` and `Expense History` tags.
*   **Authorization:** Ensure the `@RolesAllowed` or custom JWT parsing logic is in place to extract the `sub` (User ID) from the JWT injected by Kong.
*   **Data Filtering:** In the Repository layer, ALL `find()` methods must append `WHERE created_by = ? OR id IN (SELECT resource_id FROM acls WHERE granted_to_user_id = ?)` to enforce ZTA.

## Step 4.5: The Outbox Pattern (Critical)
When an expense is approved (or state changes):
1.  Open a `@Transactional` block.
2.  Update the `ExpenseReport` status.
3.  Insert a record into `ExpenseWorkflowHistory`.
4.  Insert a record into `outbox_events` containing the JSON payload of the event (`ExpenseApproved`).
5.  Commit transaction. (Do NOT call Kafka directly).

## Step 4.6: Proxy Stream Upload (MinIO)
Implement `POST /api/v1/expenses/{id}/receipt`.
*   Use `MultipartFormDataInput`.
*   DO NOT load the file into a `byte[]` in memory. Stream the `InputStream` directly to the MinIO S3 client.
*   Validate the first few bytes (Magic Bytes) to ensure it is a PDF or JPEG. Reject if not.

## Definition of Done (DoD)
- All OpenAPI endpoints for Expense are functional.
- API returns `400 Bad Request` in RFC 7807 format for invalid payloads.
- API returns `403 Forbidden` if a user tries to GET an expense they do not own.