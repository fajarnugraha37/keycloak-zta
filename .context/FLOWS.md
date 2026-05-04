# System Flows & Sequence Diagrams

This document contains detailed Mermaid sequence diagrams illustrating the critical technical flows of the Corporate Expense Platform, including Authentication, Authorization, and File Management.

---

## 1. Authentication & Session Management Flow

This flow demonstrates the Backend-for-Frontend (BFF) pattern handling OIDC interactions with Keycloak, managing secure cookies, and implementing CSRF protection.

```mermaid
sequenceDiagram
    autonumber
    actor Employee
    participant Browser as Vite React Router UI (Browser)
    participant BFF as Bun BFF Service (/auth)
    participant Keycloak as Keycloak (IdP)

    %% LOGIN FLOW
    rect rgb(240, 248, 255)
        Note over Employee, Keycloak: 1. LOGIN FLOW
        Employee->>Browser: Click Login
        Browser->>BFF: GET /auth/login
        BFF->>Browser: Redirect to Keycloak Auth URL
        Browser->>Keycloak: User enters credentials
        Keycloak->>Browser: Redirect back with Auth Code
        Browser->>BFF: GET /auth/callback?code=xxx
        BFF->>Keycloak: Exchange Code for Tokens (Client ID + Secret)
        Keycloak-->>BFF: Access Token & Refresh Token (JWT)
        BFF-->>Browser: 302 Redirect to Dashboard<br/>+ Set-Cookie: access_token (HttpOnly, Secure)<br/>+ Set-Cookie: refresh_token (HttpOnly, Secure)<br/>+ Set-Cookie: csrf_token (JS Readable)
    end

    %% SILENT TOKEN REFRESH
    rect rgb(240, 255, 240)
        Note over Employee, Keycloak: 2. SILENT TOKEN REFRESH FLOW
        Browser->>Browser: Detects Access Token nearing expiry
        Browser->>BFF: POST /auth/refresh (Sends refresh_token cookie)
        BFF->>Keycloak: Grant Type: refresh_token
        alt Refresh Token Valid
            Keycloak-->>BFF: New Access & Refresh Tokens
            BFF-->>Browser: 200 OK<br/>+ Set-Cookie: New access_token<br/>+ Set-Cookie: New refresh_token
        else Refresh Token Expired/Revoked
            Keycloak-->>BFF: 401 Unauthorized
            BFF-->>Browser: 401 Unauthorized (Force Re-login)
        end
    end

    %% LOGOUT FLOW
    rect rgb(255, 240, 240)
        Note over Employee, Keycloak: 3. LOGOUT FLOW
        Employee->>Browser: Click Logout
        Browser->>BFF: POST /auth/logout
        BFF->>Keycloak: End Session (Revoke Tokens)
        BFF-->>Browser: 200 OK<br/>+ Clear access_token cookie<br/>+ Clear refresh_token cookie<br/>+ Clear csrf_token cookie
    end
```

---

## 2. Fine-Grained Authorization Flow (ABAC & ACL)

This flow illustrates how Kong validates the CSRF token and JWT signature, and how the Expense Service enforces data-level authorization using Implicit Ownership and Unified ACLs.

```mermaid
sequenceDiagram
    autonumber
    participant Browser as Vite React Router UI
    participant Kong as Kong API Gateway
    participant Expense as Expense Service
    participant DB as PostgreSQL

    Browser->>Kong: GET /api/expenses/123<br/>Cookies: access_token, csrf_token<br/>Header: X-CSRF-Token
    
    %% EDGE PEP VALIDATION
    Kong->>Kong: Validate X-CSRF-Token Header == csrf_token Cookie
    alt CSRF Mismatch
        Kong-->>Browser: 403 Forbidden (CSRF Alert)
    end
    
    Kong->>Kong: Extract JWT from access_token Cookie
    Kong->>Kong: Validate JWT Signature via Keycloak JWKS
    alt Invalid/Expired Signature
        Kong-->>Browser: 401 Unauthorized
    end
    
    Kong->>Expense: Forward Request<br/>Header: Authorization: Bearer <JWT>

    %% DOMAIN PDP/PEP VALIDATION
    Expense->>Expense: Extract Claims (sub: userId, roles, department)
    Expense->>DB: SELECT * FROM expenses WHERE id = 123
    DB-->>Expense: Expense Record (created_by: userA, status: SUBMITTED)
    
    alt Implicit Ownership Check
        Expense->>Expense: Check if jwt.sub == expense.created_by
        Note over Expense: If Match -> Authorized (Owner)
    else Fallback to Unified ACL
        Expense->>DB: SELECT permission FROM unified_acls <br/>WHERE resource_id=123 AND user_id=jwt.sub
        DB-->>Expense: ACL Result
        alt No ACL Record found
            Expense-->>Kong: 403 Forbidden (Not Owner, No ACL)
            Kong-->>Browser: 403 Forbidden
        end
    end

    Expense-->>Kong: 200 OK (Expense Data)
    Kong-->>Browser: 200 OK
```

---

## 3. Secure File Management Flow (MinIO)

This flow details the Proxy Stream Upload (to prevent malware/memory spikes), the Presigned URL Redirect for secure downloads, and the deletion process.

```mermaid
sequenceDiagram
    autonumber
    participant Browser as Vite React Router UI
    participant Kong as Kong Gateway
    participant Expense as Expense Service
    participant MinIO as MinIO (S3)
    participant DB as PostgreSQL

    %% PROXY STREAM UPLOAD
    rect rgb(240, 248, 255)
        Note over Browser, DB: 1. SECURE UPLOAD FLOW (PROXY STREAMING)
        Browser->>Kong: POST /api/expenses/123/receipt (Multipart File)<br/>Headers: CSRF & Cookies
        Kong->>Expense: Forward Request
        Expense->>Expense: AuthZ Check (Can user edit expense 123?)
        
        Note over Expense, MinIO: Expense Service acts as a pipe, <br/>it does NOT load 10MB into Java RAM.
        Expense->>MinIO: Start async byte stream (PUT)
        Expense->>Expense: Intercept first chunk:<br/>Validate Magic Bytes (e.g., %PDF)
        Expense->>Expense: Validate total Content-Length < 5MB
        
        alt Validation Fails (Malware / Too Large)
            Expense->>MinIO: Abort Stream
            Expense-->>Kong: 400 Bad Request
        end
        
        MinIO-->>Expense: 200 OK (Upload Complete)
        Expense->>DB: UPDATE expenses SET receipt_key = 'uuid.pdf'
        Expense-->>Kong: 200 OK
        Kong-->>Browser: 200 OK
    end

    %% PRESIGNED DOWNLOAD
    rect rgb(240, 255, 240)
        Note over Browser, DB: 2. SECURE DOWNLOAD FLOW (REDIRECT)
        Browser->>Kong: GET /api/expenses/123/receipt
        Kong->>Expense: Forward Request
        Expense->>DB: Fetch receipt_key for Expense 123
        Expense->>Expense: AuthZ Check (Can user view expense 123?)
        
        Expense->>MinIO: Generate Presigned URL (GET, Expiry: 15s)
        MinIO-->>Expense: URL (https://minio.../uuid.pdf?signature=...)
        
        Expense-->>Kong: 302 Found (Location: Presigned URL)
        Kong-->>Browser: 302 Found
        Note over Browser, MinIO: Browser follows redirect natively
        Browser->>MinIO: GET https://minio.../uuid.pdf?signature=...
        MinIO-->>Browser: 200 OK (File Bytes)
    end

    %% FILE DELETION
    rect rgb(255, 240, 240)
        Note over Browser, DB: 3. FILE DELETION FLOW
        Browser->>Kong: DELETE /api/expenses/123/receipt
        Kong->>Expense: Forward Request
        Expense->>Expense: AuthZ Check (Can user edit expense 123?)
        Expense->>DB: SELECT receipt_key FROM expenses WHERE id = 123
        
        Expense->>MinIO: DELETE Object (receipt_key)
        MinIO-->>Expense: 204 No Content
        
        Expense->>DB: UPDATE expenses SET receipt_key = NULL
        Expense-->>Kong: 204 No Content
        Kong-->>Browser: 204 No Content
    end
```

---

## 4. Domain State Machine (Expense Lifecycle)

This diagram illustrates the lifecycle of an `ExpenseReport` from creation to final payout, including partial approvals and finance escalation.

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create
    DRAFT --> SUBMITTED : Submit (Employee)
    SUBMITTED --> REJECTED : Reject All (Manager)
    SUBMITTED --> APPROVED : Approve All (Manager)
    SUBMITTED --> PARTIALLY_APPROVED : Approve Some, Reject Some
    REJECTED --> DRAFT : Revise (Employee)
    APPROVED --> PROCESSING_PAYMENT : Payout (Finance)
    PARTIALLY_APPROVED --> PROCESSING_PAYMENT : Payout (Finance)
    
    %% Finance Clarification Flow
    APPROVED --> CLARIFICATION_REQUESTED : Seek Clarification (Finance)
    PARTIALLY_APPROVED --> CLARIFICATION_REQUESTED : Seek Clarification (Finance)
    CLARIFICATION_REQUESTED --> DRAFT : Edit & Resubmit (Employee)

    %% Payment Flow
    PROCESSING_PAYMENT --> PAID : Webhook Success (System)
    PROCESSING_PAYMENT --> PAYMENT_FAILED : Webhook Fail (System)
    PAID --> [*]
    PAYMENT_FAILED --> PROCESSING_PAYMENT : Retry Payout (Finance)
```