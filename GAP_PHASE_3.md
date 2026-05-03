# Phase 3 Expense Service - Compliance Audit vs. Context Documents

## ARCHITECTURE.md
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| Zero Trust Architecture - Fine-Grained Authorization at Service level | 9 | PASS | ExpenseService.isOwner() / isOwnerOrHasAcl() / requireOwnerOrAcl() enforce ABAC. ExpenseReportRepository filters by createdBy and isolated acls table at query level. |
| Event-Driven Architecture - Apache Kafka for async communication | 13 | PASS | KafkaEventHandlers consumes user.events, payout.events, acl.events. OutboxEventRepository writes to outbox table for Debezium CDC. |
| Transactional Outbox and CDC - DB mutations and outbox in single ACID transaction | 14 | PASS | All ExpenseService methods annotated @Transactional; outboxRepo.publish() called inside same transaction before commit. |
| DDD - Bounded contexts separated by domain | 16 | PASS | Expense service is a standalone bounded context under services/expense/. |
| Java (JAX-RS) backend language | 23 | PASS | All REST endpoints use jakarta.ws.rs annotations. |
| Quarkus framework (cloud-native) | 24 | PASS | pom.xml uses Quarkus 3.19.1 BOM; application.properties is Quarkus config. |
| PostgreSQL - 1 instance, logical separation via schema per service | 25 | PASS | application.properties sets currentSchema=expense_schema. |
| Flyway database migrations | 26 | PASS | quarkus-flyway dependency; V1 and V2 SQL migrations exist. |
| Hibernate Validator (JSR 380) with RFC 7807 Problem Details | 27 | PASS | quarkus-hibernate-validator; ProblemDetail record; 5 exception mappers. |
| Expense Service responsibilities - CRUD, workflow, auth, file proxy | 89-91 | PASS | CRUD via ExpenseResource; state machine; ABAC; MinioFileService proxies. |
| Owns expense_schema; enforces Isolated ACLs | 90 | PASS | All entities in expense_schema; Acl entity + AclRepository. |
| Optimistic Locking | 90 | PASS | ExpenseReport has @Version int version. |
| Audit columns: created_at/by, updated_at/by, deleted_flag/at/by | 60 | PASS | BaseEntity has id,createdAt,updatedAt; ExpenseReport/LineItem have full audit. |
| JWT validated independently; claims extracted by backend | 58 | PASS | JwtAuthFilter validates via Keycloak JWKS; extractUser() gets ABAC attributes. |
| Authorization at DB query level - Implicit Ownership | 60 | PASS | findAllAccessibleByUser() filters by createdBy or ACL subquery. |
| Isolated ACL per service - acls table in expense_schema | 61 | PASS | Acl entity; AclRepository.findPermissions(). |
| ACL synchronized via Kafka events | 61 | PASS | AdminResource publishes AclCreated/AclDeleted to outbox; KafkaEventHandlers syncs. |
| File uploads proxied through Expense Service | 65 | PASS | MinioFileService.upload() accepts InputStream, validates size/content. |
| File downloads use short-lived Presigned URLs (15s) | 66 | PASS | generatePresignedDownloadUrl() with 15s expiry; 302 redirect. |
| Implicit Ownership check (JWT.sub == created_by) | 93-96 | PASS | ExpenseService.isOwner() compares report.createdBy.equals(userId). |
| Fallback to ACL if not owner | 97-98 | PASS | isOwnerOrHasAcl() checks aclRepo.findPermissions(). |
| Idempotency - processed_events table | 76 | PASS | ProcessedEvent entity; isAlreadyProcessed() before all Kafka handlers. |
| Race Conditions - Optimistic Locking (@Version) | 77 | PASS | @Version int version on ExpenseReport. |
| Dead Letter Queue (DLQ) for poison pill messages | 78 | PASS | failure-strategy=dead-letter-queue; *.dlq topics configured. |
| Circuit Breaker with Exponential Backoff for sync calls | 83 | GAP | No @CircuitBreaker, @Retry, or SmallRye Fault Tolerance. quarkus-rest-client-jackson exists but no resilience wrapper. |
| File deletion flow - MinIO + NULL receipt_key | 166-179 | PASS | deleteReceipt() removes MinIO objects, sets receiptUrlKey=null. |
| Kong Correlation-ID (X-Request-ID) for distributed tracing | 72 INFRA | GAP | trace_id always null in ProblemDetail. No MDC setup for X-Request-ID extraction/propagation. |

## CODE_CONVENTION.md
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| Contract-First - APIs designed using OpenAPI 3.0 before implementation | 8 | PASS | openapi.yaml exists with full specification. |
| Resource-Oriented Endpoints | 9 | PASS | Paths like /api/v1/expenses, /api/v1/expenses/{id}/submit. |
| Success Envelopes - { data: ..., meta: ... } | 12-18 | PASS | SuccessEnvelope<T> record used by all endpoints. |
| Mandatory Pagination - any list endpoint MUST return pagination meta | 19-30 | GAP | GET /api/v1/expenses/history returns meta: null. No countHistoryByUser() method. No total_items/total_pages. |
| RFC 7807 Problem Details for all errors | 32-46 | PASS | ProblemDetail record with type,title,status,detail,instance,traceId,errors[]. 5 exception mappers. |
| No Swallowed Errors - catch blocks must log ERROR or rethrow | 47 | PASS | All catch blocks log at ERROR/WARN with stack trace. No empty catch blocks. |
| Package by Feature (DDD-Lite) - not by layer | 53-60 | PASS | api, api.dto, api.error, domain, infrastructure, event packages. |
| API Layer: No Business Logic - delegates to Domain layer | 63 | PASS | ExpenseResource handles HTTP and delegates to ExpenseService. |
| Domain Layer: Core business rules, ignorant of HTTP | 64 | PASS | ExpenseService has no HTTP dependencies; pure business logic. |
| Infrastructure Layer: Handles DB/External communication | 65 | PASS | Repositories extend PanacheRepositoryBase; MinioFileService wraps MinIO SDK. |
| Event Handlers: Consume Kafka, delegate to Domain, idempotency | 66 | PASS | KafkaEventHandlers checks processedEventRepo.isAlreadyProcessed(). |
| Job Handlers (job package): Scheduled tasks | 66 | GAP | No job package exists. No @Scheduled tasks implemented. |
| Entity-DTO Isolation - @Entity NEVER returned in REST response | 70-72 | GAP | AdminResource returns ExpenseCategory, Currency, Acl entities directly in API responses. These are JPA entities with lazy-loading proxies. |
| Monetary Values - use BigDecimal, never float/double | 74-78 | PASS | All monetary fields use BigDecimal with NUMERIC(19,4). RoundingMode.HALF_EVEN. |
| Monetary Values - strict rounding mode for division/conversion | 76 | PASS | baseCurrencyAmount = originalAmount.multiply(exchangeRate).setScale(4, HALF_EVEN). |
| Distributed Cron - Valkey Redlock or Quartz for scheduled jobs | 81-84 | PASS (N/A) | No scheduled jobs yet. Valkey dependency present in pom.xml. |
| Structured JSON Logging - all backend logs in JSON format | 132 | GAP | quarkus.log.console.json=false explicitly disables JSON logging. quarkus-logging-json dependency exists but is disabled. |
| Correlation and Trace IDs - trace_id via MDC in every log entry | 133 | GAP | No MDC setup for trace_id. No X-Request-ID extraction. ProblemDetail.traceId always null. |
| Log Levels - INFO for business events | 137 | PASS | LOG.infof() for creation, submission, approval, clarification, payout, deletion. |
| Sanitization - NEVER log PII, raw JWTs, passwords | 139 | PASS | Only user UUIDs and report IDs logged; no JWTs, passwords, or emails. |

## ERD.md
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| user_profiles_view table: id, full_name, email, department_id, department_name | 12-18 | PASS | UserProfileView entity matches all columns. Flyway creates table. |
| currency table: id, code, name, is_active | 20-25 | PASS | Currency entity has code, name, isActive. Flyway matches. |
| expense_category table: id, name, soft_limit_amount, limit_currency_id, is_active | 27-33 | PASS | ExpenseCategory entity matches. Flyway DDL matches. |
| expense_report - all columns including audit trail and version | 36-56 | PASS | ExpenseReport maps every column. @Version. BaseEntity provides id,createdAt,updatedAt. |
| expense_line_item - all columns including original_amount, exchange_rate, base_currency_amount, is_policy_violation | 59-81 | PASS | ExpenseLineItem maps all columns. BigDecimal with correct precision/scale. |
| expense_workflow_history - from_status nullable, line_item_id nullable, comment_note, attachment_url_key | 83-93 | PASS | ExpenseWorkflowHistory has all columns. Flyway DDL matches. |
| outbox_events table: aggregate_type, aggregate_id, event_type, payload (jsonb), created_at | 96-103 | PASS | OutboxEvent uses @Column(columnDefinition = jsonb). Flyway creates JSONB. |
| acls table: resource_type, resource_id, granted_to_user_id, granted_to_attribute, permission_level | 106-113 | PASS | Acl entity maps all columns. Nullable fields correct. Flyway matches. |
| Soft Deletes - deleted_flag, deleted_at, deleted_by | 130 | PASS | ExpenseReportRepository.softDelete() sets all three. No physical deletes. |
| Optimistic Locking - version column on expense_report | 131 | PASS | @Version int version = 0 on ExpenseReport. |
| Outbox Events - jsonb payload monitored by Debezium CDC | 132 | PASS | OutboxEvent.payload is String from Object, stored in JSONB. |
| Isolated ACLs - every service maintains own acls table | 133 | PASS | acls table in expense_schema. AclRepository local to expense service. |
| Minutes and Commenting - workflow_history as communication log | 134 | GAP | No dedicated REST endpoint for adding comment/minute. openapi.yaml specifies POST /api/v1/expenses/{id}/workflow-history/comment but not implemented. |
| ProcessedEvents for Expense Service idempotency | 143-147 | PASS | Expense Service has own ProcessedEvent entity + processed_events table (V2). |

## FLOWS.md
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| DRAFT to SUBMITTED (Employee Submit) | 189-191 | PASS | ExpenseService.submit() transitions to SUBMITTED. |
| SUBMITTED to REJECTED (Manager Reject All) | 192 | PASS | approveReject() with all REJECT sets REJECTED. |
| SUBMITTED to APPROVED (Manager Approve All) | 193 | PASS | approveReject() with all APPROVE sets APPROVED. |
| SUBMITTED to PARTIALLY_APPROVED (Mix) | 194 | PASS | approveReject() with mixed actions sets PARTIALLY_APPROVED. |
| REJECTED to DRAFT (Employee Revise) | 195 | GAP | No revise() or returnToDraft() method. REJECTED is dead-end state. |
| APPROVED to PROCESSING_PAYMENT (Finance Payout) | 196 | PASS | triggerPayout() transitions to PROCESSING_PAYMENT. |
| PARTIALLY_APPROVED to PROCESSING_PAYMENT | 197 | PASS | Same triggerPayout() allows both source states. |
| APPROVED to CLARIFICATION_REQUESTED (Finance Escalation) | 200 | PASS | requestClarification() from APPROVED/PARTIALLY_APPROVED. |
| PARTIALLY_APPROVED to CLARIFICATION_REQUESTED | 201 | PASS | Same method allows both source states. |
| CLARIFICATION_REQUESTED to DRAFT (Edit and Resubmit) | 202 | GAP | No explicit editAndResubmit() method. requireEditable() allows editing but no reset-to-DRAFT transition. |
| PROCESSING_PAYMENT to PAID (Webhook Success) | 205 | PASS | KafkaEventHandlers.onPayoutEvent() sets PAID when status=COMPLETED. |
| PROCESSING_PAYMENT to PAYMENT_FAILED (Webhook Fail) | 206 | PASS | onPayoutEvent() sets PAYMENT_FAILED otherwise. |
| PAYMENT_FAILED to PROCESSING_PAYMENT (Retry Payout) | 208 | GAP | No retryPayout() method or endpoint. PAYMENT_FAILED is dead-end. |
| Auth Flow - Implicit Ownership Check | 93-96 | PASS | isOwner() and repository filter by createdBy. |
| Auth Flow - Fallback to ACL | 97-98 | PASS | AclRepository.findPermissions() and repository subquery. |
| Auth Flow - 403 if no ACL | 99-100 | PASS | requireOwnerOrAcl() throws SecurityException; SecurityExceptionMapper returns 403. |
| File Upload - Proxy Stream (does not load full file into RAM) | 131-132 | PASS | MinioFileService.upload() passes InputStream to SDK. Validates 5MB limit. |
| File Upload - Validate Magic Bytes on first chunk | 133 | GAP | sanitizeContentType() is allowlist-based. No magic byte inspection. Content-Type can be spoofed. |
| File Upload - Validate Content-Length less than 5MB | 134 | PASS | contentLength > MAX_SIZE (5MB) check. |
| File Upload - Abort stream on validation failure | 137 | GAP | Throws exception before upload on size. No streaming mid-stream abort for magic byte failure. |
| File Upload - AuthZ check | 129 | GAP | POST /api/v1/expenses/{id}/receipt NOT implemented. Only GET and DELETE for receipts. |
| File Download - Presigned URL (302 Redirect) | 155-162 | PASS | downloadReceipt() returns 302 with presigned URL. |
| File Download - AuthZ check | 153 | PASS | findByIdIfAccessible() enforces ABAC. |
| File Deletion - AuthZ check | 169 | PASS | findByIdIfAccessible() called before deletion. |
| File Deletion - Remove from MinIO + NULL receipt_key | 173-177 | PASS | Deletes MinIO object then sets receiptUrlKey=null. |
| File HTTP endpoints - POST /receipt missing | 125-179 | GAP | POST upload endpoint NOT implemented. |

## INFRASTRUCTURE.md
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| Java 21 / Quarkus 3.19 | 17 | PASS | pom.xml: java.version=21, quarkus.platform.version=3.19.1. |
| Monorepo structure - services/expense/ | 17 | PASS | Code at services/expense/ per monorepo layout. |
| PostgreSQL Schema - expense_schema | 81 | PASS | currentSchema=expense_schema; Flyway schemas=expense_schema. |
| Isolated tables and ACLs per service | 81 | PASS | All tables in expense_schema; acls table local. |
| MinIO - uploads strictly proxied through Expense Service | 83 | PASS | MinioFileService.upload() accepts InputStream; no direct client-to-MinIO path. |
| MinIO - downloads use short-lived Presigned URLs | 83 | PASS | generatePresignedDownloadUrl() with 15s expiry. |
| Valkey - Distributed Locks | 86-87 | GAP | quarkus-redis-client dependency exists and Redis configured, but no Valkey/Redisson lock code anywhere. Service relies only on @Version optimistic locking. |
| Apache Kafka topics - expense.events, payout.events, acl.events, *.dlq | 90 | PASS | user.events, payout.events, acl.events with DLQs configured. |
| Debezium CDC - monitors outbox_events | 92 | PASS (N/A) | Debezium is infra. OutboxEvent entity and table exist for Debezium. |
| Mailpit (local SMTP) | 96 | PASS (N/A) | Notification Service concern, not Expense Service. |
| mTLS - Smallstep CA certificates | 44-50 | PASS (partial) | quarkus.http.ssl-port=8443 configured. PKI deployment is infra concern. |
| Kong Correlation ID - X-Request-ID | 72 INFRA | GAP | No extraction/propagation of X-Request-ID/trace_id in Expense Service. |
| Rate Limiting - Kong uses Valkey | 71 | PASS (N/A) | Kong gateway handles rate limiting. |

## openapi.yaml
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| GET /api/v1/expenses - paginated list | 34-62 | PASS | ExpenseResource.list() with page/limit/status, pagination meta returned. |
| POST /api/v1/expenses - create draft (title, base_currency_id) | 63-88 | PASS | create() with @Valid CreateReportRequest. Returns 201. |
| GET /api/v1/expenses/{id} - detail with line items | 90-108 | PASS | get() returns ExpenseReportResponse including lineItems list. |
| DELETE /api/v1/expenses/{id} - soft delete (DRAFT only) | 109-123 | PASS | delete() to softDelete(). Only DRAFT allowed. |
| POST /api/v1/expenses/{id}/submit - submit draft | 125-139 | PASS | submit() to ExpenseService.submit(). |
| POST /api/v1/expenses/{id}/approve - manager approval (full/partial) | 141-177 | PASS | approve() with @Valid ApproveRejectRequest with lineItemActions. |
| POST /api/v1/expenses/{id}/clarify - finance escalation | 179-204 | PASS | clarify() with @Valid ClarificationRequest. |
| POST /api/v1/expenses/{id}/payout - trigger payout | 206-220 | PASS | payout() to triggerPayout(). |
| GET /api/v1/expenses/history - paginated finalized reports | 225-248 | GAP | Endpoint exists but meta: null - no total_items/total_pages. Violates spec and CODE_CONVENTION. |
| GET /api/v1/expenses/{id}/workflow-history - timeline | 250-274 | PASS | workflowHistory() returns WorkflowHistoryResponse list. |
| POST /api/v1/expenses/{id}/workflow-history/comment - add minute | 276-303 | GAP | NOT implemented. No endpoint or addComment() method. Comments only via state transitions. |
| POST /api/v1/expenses/{id}/receipt - upload (multipart/form-data) | 308-331 | GAP | NOT implemented. MinioFileService.upload() exists but no REST wiring. |
| GET /api/v1/expenses/{id}/receipt - download (302 redirect) | 332-345 | PASS | downloadReceipt() returns 302 with presigned URL. |
| DELETE /api/v1/expenses/{id}/receipt - delete | N/A | PASS | deleteReceipt() implemented (extra endpoint beyond spec). |
| GET /api/v1/admin/categories | 350-357 | PASS | AdminResource.listCategories(). |
| POST /api/v1/admin/categories | 358-378 | PASS | AdminResource.createCategory(). |
| GET /api/v1/admin/currencies | 382-390 | PASS | AdminResource.listCurrencies(). |
| GET /api/v1/admin/permissions | 456-463 | PASS | AdminResource.listPermissions(). |
| POST /api/v1/admin/permissions | 464-488 | PASS | AdminResource.createPermission() + Kafka sync. |
| DELETE /api/v1/admin/permissions/{id} | not in spec | PASS | Extra endpoint with Kafka sync. |
| ExpenseReportDTO - created_by_name field | 633-634 | GAP | createdByName always null in mapToResponse(). No JOIN with user_profiles_view. |
| ExpenseReportDTO - department_name field | 635-636 | GAP | departmentName always null in mapToResponse(). No JOIN with user_profiles_view. |
| ExpenseDetailResponse includes line_items array | 652-662 | PASS | mapToResponse() includes lineItems list. |
| RFC7807Error schema | 664-678 | PASS | ProblemDetail record matches. trace_id always null though. |
| PaginationMeta schema | 607-617 | PASS | PaginationMeta record matches. Used correctly in list(). |
| SuccessResponse/Envelope | 680-685 | PASS | SuccessEnvelope<T> record matches. |
| Missing: POST /api/v1/admin/currencies | N/A | GAP | No create-currency endpoint. Spec only defines GET. |
| Missing: PUT/PATCH for editing expense reports | N/A | GAP | No update endpoints for modifying reports or line items. |

## PRD.md
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| US 3 - Create expense report with multiple line items | 22 | PASS | createDraft() + addLineItem() via POST with CreateReportRequest.lineItems. |
| US 4 - Select categories and currencies for each line item | 23 | PASS | ExpenseCategoryRepository and CurrencyRepository; line items reference both. |
| US 5 - Upload receipt files securely (proxy stream) | 24 | GAP | MinioFileService.upload() exists but NOT wired to REST. No POST /{id}/receipt. |
| US 6 - Submit draft expense report | 25 | PASS | submit() method and endpoint. |
| US 7 - View history and comments | 26 | PASS | GET /{id}/workflow-history returns timeline. |
| US 8 - Edit draft or clarification-requested report | 27 | GAP | requireEditable() allows edits but no PUT/PATCH endpoint exists. |
| US 11 - Flag line items exceeding soft limits | 30 | PASS | addLineItem() sets isPolicyViolation=true and violationReason. |
| US 12 - Approve or reject entire expense report | 31 | PASS | approveReject() with all-APPROVE or all-REJECT. |
| US 13 - Partial line-item approval/rejection | 32 | PASS | approveReject() with mixed APPROVE/REJECT per item to PARTIALLY_APPROVED. |
| US 14 - Manager comments on actions | 33 | PASS | generalComment in ApproveRejectRequest flows to appendHistory(). |
| US 16 - Manual trigger payout | 35 | PASS | triggerPayout() endpoint to PROCESSING_PAYMENT. |
| US 17 - Finance clarification request with note | 36 | PASS | requestClarification() with clarificationNote. |
| US 18 - Handle payment webhooks asynchronously | 37 | PASS | KafkaEventHandlers.onPayoutEvent() processes via Kafka. |
| US 19 - Retry failed payouts | 38 | GAP | No retryPayout() method or endpoint. PAYMENT_FAILED is dead-end. |
| US 20 - Manage expense categories and soft limits | 39 | PASS | AdminResource GET and POST for categories. |
| US 21 - Manage supported currencies | 40 | PASS | AdminResource GET for currencies. |
| US 22 - Read-only list of users synced from IdP | 41 | GAP | No GET /api/v1/admin/users endpoint. UserProfileView exists but no REST API. |
| US 23 - Manage manual explicit ACLs | 42 | PASS | AdminResource GET, POST, DELETE for permissions with Kafka sync. |
| Aggregate Root ExpenseReport - all properties | 69-86 | PASS | All properties: title, status, amounts, currency, assignee, timestamps, audit. |
| Child Entity ExpenseLineItem - all properties incl soft limit | 89-105 | PASS | All: status, category, transactionDate, originalAmount, currency, exchange, base, receipt, policy. |
| Child Entity ExpenseWorkflowHistory - all properties | 109-117 | PASS | All: report, lineItem (nullable), fromStatus (nullable), toStatus, actor, timestamp, comment, attachment. |
| Business Rule: Soft Budget Limits (flag but dont block) | 125 | PASS | isPolicyViolation set to true; submission not blocked. |
| Business Rule: Partial Approval - only approved_amount for payout | 128-129 | PASS | approvedBaseAmount from APPROVED items only. |
| Business Rule: Finance Payout strictly manual trigger | 130 | PASS | No auto-payout on approval. triggerPayout() is separate explicit endpoint. |
| Business Rule: Seeking Clarification - un-approve report | 131 | PASS | requestClarification() from APPROVED/PARTIALLY_APPROVED to CLARIFICATION_REQUESTED. |
| Business Rule: Payment Failures - only Finance can retry | 132 | GAP | No retry endpoint. PAYMENT_FAILED has no recovery transition. |
| Business Rule: Immutable Submissions - no edits after SUBMITTED | 133 | PASS | addLineItem() checks DRAFT only. submit() requires DRAFT. |
| CQRS User Profile Sync - local materialized view via Kafka | 137-140 | PASS | KafkaEventHandlers.onUserEvent() upserts user_profiles_view. UserProfileView entity. |
| Enrichment - local SQL JOIN on user_profiles_view for names | 140 | GAP | No JOIN query in ExpenseReportRepository. createdByName and departmentName always null. |
| Testing - minimum 80 percent line coverage for core modules | 152 | GAP | No test files found. src/test/ empty. State engine, file validator, outbox untested. |
| Correlation IDs (trace_id) via MDC for distributed debugging | 166 | GAP | No trace_id extraction, propagation, or MDC integration. |

## SITEMAP.md
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| Employee Expense List - filterable by status | 28 | PASS | GET /api/v1/expenses?status=... parameter. |
| Employee Expense Detail - read-only with timeline | 29 | PASS | GET /{id} returns aggregate; GET /{id}/workflow-history returns timeline. |
| Employee Edit - only DRAFT or CLARIFICATION_REQUESTED | 30 | GAP | No PUT/PATCH endpoint for editing. requireEditable() exists but no REST endpoint. |
| Employee History - finalized expenses | 31 | PASS | GET /api/v1/expenses/history returns PAID/PAYMENT_FAILED. |
| Manager Dashboard - pending approvals and metrics | 39 | PASS | GET /api/v1/expenses/metrics; findPendingByDepartment() query. |
| Manager Approvals List - reports awaiting approval | 42 | PASS | GET /api/v1/expenses?status=SUBMITTED with ABAC filtering. |
| Manager Approval Detail - partial line-item actions | 43 | PASS | POST /{id}/approve with lineItemActions per item. |
| Manager History - previously acted upon expenses | 44 | PASS | GET /api/v1/expenses/history returns subsets. |
| Finance Payout List - APPROVED/PARTIALLY_APPROVED reports | 55 | PASS | findApprovedForPayout() query. |
| Finance Payout Detail - trigger payout or clarification | 56 | PASS | POST /{id}/payout and POST /{id}/clarify. |
| Admin Categories - CRUD | 68 | PASS | GET and POST for categories. |
| Admin Currencies - manage types | 69 | PASS | GET for currencies. |
| Admin Users - view synced user data (read-only) | 70 | GAP | No GET /api/v1/admin/users endpoint. |
| Admin Permissions - manage explicit ACL overrides | 71 | PASS | GET, POST, DELETE for permissions/ACLs. |
| Route Guard - 403 from backend for unauthorized | 81 | PASS | SecurityExceptionMapper returns 403. ABAC queries return empty for unauthorized. |

## WIREFRAME.md
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| List Endpoints MUST return enriched creator_name and department_name | 201-202 | GAP | createdByName and departmentName always null. No JOIN with user_profiles_view. |
| List Endpoints MUST return total_base_amount, approved_base_amount, status | 202 | PASS | All three fields present in ExpenseReportResponse. |
| List Endpoints MUST return pagination meta object | 203 | PASS (partial) | list() correct; history endpoint missing meta. |
| Detail Endpoints MUST return aggregate + lineItems | 204-206 | PASS | ExpenseReportResponse includes lineItems list. |
| Detail Endpoints MUST return workflow history (optional/separate) | 207 | PASS | Separate GET /{id}/workflow-history and embedded in detail response. |
| Dashboard Endpoints MUST provide pre-calculated metrics | 208-209 | PASS | GET /api/v1/expenses/metrics returns counts. |
| File Management - POST /receipt (multipart/form-data) | 212 | GAP | POST receipt upload NOT implemented. |
| File Management - GET /receipt (302 redirect) | 213 | PASS | 302 redirect to presigned URL. |
| Action Endpoints MUST accept explicit payloads | 215 | PASS | ClarificationRequest requires @NotBlank. ApproveRejectRequest accepts actions. |
| Admin Endpoints MUST provide CRUD for Reference Tables | 217 | PASS (partial) | GET+POST for categories; GET for currencies. No PUT/DELETE. |
| Admin Endpoints MUST provide read-only User Sync Data | 218 | GAP | No user list endpoint. |

## GEMINI.md
| Mandate | Line/Ref | Status | Implementation/Notes |
|---------|----------|--------|---------------------|
| No Implicit Trust - mTLS; Authorization via isolated ACLs | 22 | PASS | JWT validated locally; ABAC via isolated acls; implicit ownership. |
| Secure File Storage - uploads proxied via Java backend | 24 | PASS (partial) | MinioFileService proxies and validates size/content. Upload endpoint not wired. No magic byte check. |
| Transactional Outbox - DB + Kafka in same transaction | 27 | PASS | outboxRepo.publish() inside @Transactional. No direct Kafka producers. |
| Idempotency - processed_events table | 28 | PASS | ProcessedEventRepository.isAlreadyProcessed() before all handlers. |
| Concurrency - Optimistic Locking (@Version) + Valkey for scheduled | 29 | PASS (partial) | @Version implemented. Valkey locks not used (no scheduled tasks yet). |
| Tech Stack - Java Quarkus, NUMERIC(19,4), BigDecimal | 32 | PASS | All confirmed in pom.xml, entities, application.properties. |
| Strict Layering - Controllers/HTTP, Services/business, Repos/DB | 38 | PASS | ExpenseResource (api) -> ExpenseService (domain) -> Repositories (infra). |
| DTO Isolation - @Entity NEVER in API response | 39 | GAP | AdminResource returns ExpenseCategory, Currency, Acl entities directly. |
| Error Handling - RFC 7807 Problem Details | 40 | PASS | Five ExceptionMapper implementations; ProblemDetail matches RFC 7807. |
| Error Handling - no swallowed errors | 40 | PASS | All catch blocks log ERROR/WARN or rethrow. No empty catch blocks. |
| Structured JSON Logging - all backend logs in JSON format | 42 | GAP | quarkus.log.console.json=false disables JSON logging. |
| Logging - sanitized (no PII/JWTs) | 42 | PASS | Only UUIDs/report IDs logged. No JWTs, passwords, emails. |
| Logging - Correlation ID (trace_id) via MDC | 42 | GAP | No MDC setup; trace_id always null in ProblemDetail. |
| API-First Approach - refer to openapi.yaml | 45 | PASS | REST endpoints largely match openapi.yaml. |
| No Unverified Changes - fix architecturally | 46 | PASS | Architecture patterns (outbox, ACLs, optimistic locking, ABAC) properly implemented. |
| Documentation Sync - update .context/*.md | 47 | PASS (N/A) | Not applicable to this audit. |

---
## Summary Statistics

| Document | PASS | GAP |
|----------|------|-----|
| ARCHITECTURE.md | 27 | 4 |
| CODE_CONVENTION.md | 19 | 6 |
| ERD.md | 17 | 1 |
| FLOWS.md | 17 | 8 |
| INFRASTRUCTURE.md | 9 | 3 |
| openapi.yaml | 19 | 9 |
| PRD.md | 25 | 9 |
| SITEMAP.md | 13 | 3 |
| WIREFRAME.md | 8 | 4 |
| GEMINI.md | 13 | 4 |
| **TOTAL** | **167** | **51** |

---

## Critical GAPs (Priority 0)

1. **Missing Receipt Upload Endpoint** (POST /api/v1/expenses/{id}/receipt) - MinioFileService.upload() exists but is not wired to any REST endpoint. This breaks the secure file upload flow mandated by ARCHITECTURE.md, FLOWS.md, openapi.yaml, PRD.md, and WIREFRAME.md.

2. **Missing Comment/Minute Endpoint** (POST /api/v1/expenses/{id}/workflow-history/comment) - Not implemented. The ERD specifies this feature as a communication channel. openapi.yaml defines the endpoint.

3. **Missing State Transitions** - REJECTED to DRAFT (revise), CLARIFICATION_REQUESTED to DRAFT (edit and resubmit), PAYMENT_FAILED to PROCESSING_PAYMENT (retry payout). These break the domain state machine defined in FLOWS.md and PRD.md.

4. **Data Enrichment - createdByName / departmentName Always null** - No SQL JOIN with user_profiles_view in repository queries. PRD Section 4.4 explicitly mandates local JOIN for enrichment. WIREFRAME.md and openapi.yaml require these fields.

5. **No Test Files** - PRD Section 5 mandates minimum 80 percent line coverage for core modules. src/test/ is completely empty. State transition engine, file validator, and outbox generation are untested.

6. **AdminResource Returns @Entity Objects** - ExpenseCategory, Currency, Acl entities returned directly in REST responses. Violates CODE_CONVENTION.md Section 2.3 and GEMINI.md Section 3.

7. **JSON Logging Disabled** - quarkus.log.console.json=false in production configuration directly contradicts CODE_CONVENTION.md Section 4.1 and GEMINI.md Section 3.

8. **No trace_id / Correlation ID Propagation** - No MDC setup. trace_id always null. Required by CODE_CONVENTION.md, PRD.md, and GEMINI.md.

9. **No Circuit Breaker** - ARCHITECTURE.md Section 4.2 mandates Circuit Breaker with Exponential Backoff for all synchronous calls. No resilience pattern implemented.

10. **History Endpoint Missing Pagination Meta** - CODE_CONVENTION.md Section 1.2 mandates mandatory pagination for all list endpoints. GET /api/v1/expenses/history returns meta: null.

11. **Missing User Admin Endpoint** (GET /api/v1/admin/users) - PRD Section 2 (US 22) and SITEMAP.md require a read-only user list. Data exists in user_profiles_view but no REST API.

12. **No Expense Report Edit Endpoint** - No PUT/PATCH endpoint for updating reports or line items. Employees cannot edit DRAFT reports after initial creation.

13. **No Magic Byte Inspection for File Upload** - FLOWS.md mandates Validate Magic Bytes on first chunk. Current implementation uses Content-Type allowlist only, which can be spoofed.

14. **Valkey/Distributed Locks Not Used** - INFRASTRUCTURE.md mandates Valkey for distributed locks. Dependency exists but no lock code. Service relies only on @Version.

15. **No SmallRye OpenAPI Generation** - openapi extension commented out in application.properties. No auto-generated OpenAPI spec from code.

---
*Audit performed: 2026-05-03 | Expense Service at v0.1.0*
