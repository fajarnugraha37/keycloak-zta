# Phase 3: BFF & Authentication Service

**Target Audience:** Frontend/Backend Developer / AI Agent
**Goal:** Build the Backend-for-Frontend (BFF) service using Bun and Hono to handle Keycloak OIDC login and issue secure HttpOnly cookies.

## Step 3.1: Project Initialization
Inside `apps/bff/`:
```bash
bun init
bun add hono @hono/oauth-providers
```

## Step 3.2: OIDC Configuration
Create the authentication routes defined in `.context/openapi.yaml` (under the `BFF` tag).
*   **`GET /auth/login`**: Redirect the user to the Keycloak Authorization URL.
*   **`GET /auth/callback`**: Exchange the authorization code for an Access Token and Refresh Token from Keycloak.

## Step 3.3: Cookie & CSRF Management
Once tokens are received in the callback, the BFF must do the following:
1.  Set `access_token` cookie: `HttpOnly=true`, `Secure=true`, `SameSite=Strict`.
2.  Set `refresh_token` cookie: `HttpOnly=true`, `Secure=true`, `SameSite=Strict`.
3.  Generate a random CSRF token (e.g., UUID).
4.  Set `csrf_token` cookie: `HttpOnly=false` (Must be readable by Next.js JS), `Secure=true`, `SameSite=Strict`.

## Step 3.4: Token Refresh & Logout
*   **`POST /auth/refresh`**: Read the `refresh_token` cookie, call Keycloak's token endpoint to get a new access token, and update the cookies.
*   **`POST /auth/logout`**: Call Keycloak's logout endpoint and clear all 3 local cookies.

## Definition of Done (DoD)
- Navigating to `http://localhost:8000/auth/login` (via Kong) redirects to Keycloak.
- After logging in, the browser has 3 cookies (`access_token`, `refresh_token`, `csrf_token`) and is redirected back to the frontend dashboard.