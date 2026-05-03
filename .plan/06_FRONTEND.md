# Phase 6: Frontend UI & Integration

**Target Audience:** Frontend Developer / AI Agent
**Goal:** Build the Next.js frontend following Atomic Design and Headless Logic principles.

## Step 6.1: Next.js Setup
Inside `apps/frontend/`:
```bash
bun create next-app . --typescript --tailwind --eslint --app
bun add zustand @tanstack/react-query axios
```

## Step 6.2: Feature-Sliced Atomic Design Structure
Create the following strict folder structure:
```text
src/
├── components/          # Global Atoms and Molecules (Pure UI)
├── features/            # Feature-Sliced Domains
│   ├── expense/         # Everything related to Expense
│   │   ├── api/         # Axios calls and React Query hooks
│   │   ├── components/  # Expense-specific Organisms
│   │   └── stores/      # Zustand scoped stores (if needed)
│   ├── admin/
│   └── auth/
└── app/                 # Next.js App Router (Pages)
```

## Step 6.3: CSRF & Axios Interceptor
In `src/lib/api.ts`, create an Axios instance configured to handle the Double Submit Cookie pattern:
1.  Set `withCredentials: true` so cookies are sent to Kong.
2.  Add a request interceptor: Read the `csrf_token` cookie (using `document.cookie`).
3.  Inject it into the headers: `config.headers['X-CSRF-Token'] = token`.

## Step 6.4: React Query Error Boundaries
Create a global `ErrorFallback` component. Wrap your Main Layout in an `<ErrorBoundary>`.
If an Axios call returns a `401` or `403` (from the ZTA Gateway), the Error Boundary should catch it and render a friendly "Access Denied" or redirect to `/auth/login`.

## Step 6.5: Implement Wireframes
Translate `.context/WIREFRAME.md` into React Components.
*   **No Logic in UI:** A component like `ExpenseGeneralForm` should not call `axios.post`. It should accept an `onSubmit` prop, or call a hook like `const { mutate } = useSubmitExpense()`.
*   **Role-Based Routing:** In `src/app/layout.tsx` (or a sidebar component), decode the JWT payload (from a `/api/v1/users/me` endpoint or pass it down from BFF) to conditionally render the Manager, Finance, and Admin sidebar links.

## Definition of Done (DoD)
- The UI matches the Wireframe document.
- An Employee can log in, create a multi-step expense, and upload a file.
- State-mutating requests succeed because the CSRF token is correctly attached.
- Network Tab shows no N+1 query requests for master data enrichment.