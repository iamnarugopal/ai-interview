# Company Dashboard — Factual Extraction for Academic Project Report

**Generated:** 8 November 2026
**Methodology:** Every statement verified against actual source code. No assumptions, no invented features.

---

## 1. PAGE OVERVIEW

| Attribute | Value |
|-----------|-------|
| **Page name** | Company Dashboard |
| **Route** | `/company/dashboard` |
| **Frontend file** | `apps/frontend/src/app/(app)/company/dashboard/page.tsx` |
| **Purpose** | Central hub for recruiters to monitor hiring activity — displays aggregate counts for jobs, candidates (invitations), and branding themes, with quick navigation to management pages. |
| **Target user** | Company/Recruiter (employer account holder) |
| **Role/permission required** | `authenticateCompany` — must be logged in as a company user with a valid JWT token. |
| **Layout wrapper** | `(app)/company/layout.tsx` — wraps in `AuthCheckProvider`, `Header`, `Footer`, dark theme container (`bg-[#0b1218]`). |

---

## 2. USER INTERFACE — Visible Sections

The dashboard is a single-section page with a header area and a 3-column card grid. There are no tabs, no filters, no modals, no data tables. Everything is visible on one screen.

### Section 1: Atmosphere/Background Layer
- **What it displays:** Two decorative `<div>` overlays (both `aria-hidden`, `pointer-events-none`):
  1. Radial gradient ellipses (top and bottom-right) with teal/blue tones at low opacity.
  2. A grid-pattern overlay (horizontal and vertical lines every 64px) with a radial mask that fades the grid toward edges.
- **Why it exists:** Visual branding — creates a "command center" aesthetic. No functional purpose.
- **Data displayed:** None. Pure CSS.
- **User action:** None.

### Section 2: Page Header
- **What it displays:**
  - Eyebrow label: `"COMMAND CENTER"` (uppercase, tracked, slate-400).
  - Personalized welcome heading: `"Welcome back, {first_name}"` (or `"Welcome back"` if name unavailable).
  - Subtitle text: `"Monitor hiring activity and move between jobs, candidates, and branding from one surface."`
- **Why it exists:** Orients the user — confirms they are logged in, provides dashboard context.
- **Data displayed:** `firstName` extracted from `useSession()` → `session?.user?.first_name`. This comes from NextAuth session, which stores it from the login API response.
- **User action:** None. Static display.

### Section 3: Metric Card Grid
- **What it displays:** A responsive grid (1 column mobile, 2 columns tablet, 3 columns desktop) of three identical-styled metric cards.
- **Why it exists:** Primary purpose of the page — shows at-a-glance counts and provides quick navigation.
- **Data displayed:** Three numeric counts from `useGetDashboardDataQuery()` — `jobs_count`, `candidates_count`, `themes_count`.
- **User action:** Each card is a `<Link>` component; clicking navigates to the corresponding management page.
- **Navigation targets:**
  - Jobs card → `/company/jobs`
  - Candidates card → `/company/candidates`
  - Themes card → `/company/settings/theme`

Each card has a consistent internal structure (see below).

---

## 3. DASHBOARD METRICS — Detailed Breakdown

### Metric 1: Jobs

| Attribute | Detail |
|-----------|--------|
| **Metric name** | Jobs |
| **Display label** | `"Jobs"` |
| **Index label** | `"01"` |
| **Icon** | `BsBriefcase` (from `react-icons/bs`) |
| **Subtitle** | `"Openings, candidates, and hiring workflows."` |
| **Button text** | `"Manage jobs"` |
| **Navigation target** | `/company/jobs` |
| **What it represents** | Total count of job postings created by this company that have NOT been soft-deleted. |
| **Database table** | `jobs` |
| **SQL operation** | `SELECT COUNT(*) AS count FROM jobs WHERE company_id = ? AND deleted_at IS NULL` |
| **Filtering conditions** | `company_id = [logged-in company ID]` AND `deleted_at IS NULL` |
| **Where calculated** | **Backend** — computed by MySQL `COUNT(*)` in `auth.service.js`, line 334-337. |
| **API endpoint** | `GET /api/auth/dashboard` |
| **Response field** | `jobs_count` |
| **Frontend fallback** | `dashboardData?.data?.jobs_count \|\| 0` |
| **Display format** | Zero-padded to 2 digits via `String(count).padStart(2, "0")` |

### Metric 2: Candidates

| Attribute | Detail |
|-----------|--------|
| **Metric name** | Candidates |
| **Display label** | `"Candidates"` |
| **Index label** | `"02"` |
| **Icon** | `BsPeople` (from `react-icons/bs`) |
| **Subtitle** | `"Invites, reviews, and hiring decisions."` |
| **Button text** | `"View candidates"` |
| **Navigation target** | `/company/candidates` |
| **What it represents** | Total count of **invitations** across all non-deleted jobs belonging to this company. Despite the label "Candidates," this metric counts invitation records, NOT unique candidate user records. Each invitation represents one candidate invited to one job. |
| **Database tables** | `invitations` INNER JOIN `jobs` |
| **SQL operation** | `SELECT COUNT(*) AS count FROM invitations i JOIN jobs j ON i.job_id = j.id WHERE i.company_id = ? AND j.deleted_at IS NULL` |
| **Filtering conditions** | `i.company_id = [logged-in company ID]` AND `j.deleted_at IS NULL` (excludes invitations to soft-deleted jobs) |
| **Where calculated** | **Backend** — computed by MySQL `COUNT(*)` with JOIN in `auth.service.js`, lines 342-349. |
| **API endpoint** | `GET /api/auth/dashboard` |
| **Response field** | `candidates_count` |
| **Frontend fallback** | `dashboardData?.data?.candidates_count \|\| 0` |
| **Display format** | Zero-padded to 2 digits via `String(count).padStart(2, "0")` |

### Metric 3: Themes

| Attribute | Detail |
|-----------|--------|
| **Metric name** | Themes |
| **Display label** | `"Themes"` |
| **Index label** | `"03"` |
| **Icon** | `MdOutlineColorLens` (from `react-icons/md`) |
| **Subtitle** | `"Brand identity and candidate experience."` |
| **Button text** | `"Manage themes"` |
| **Navigation target** | `/company/settings/theme` |
| **What it represents** | Total count of branding themes created by this company. Themes are used for customizing job posting/interview page appearance (company name, logo, theme color). |
| **Database table** | `themes` |
| **SQL operation** | `SELECT COUNT(*) AS count FROM themes WHERE company_id = ?` |
| **Filtering conditions** | `company_id = [logged-in company ID]` (no soft-delete filter — themes table has no `deleted_at` column) |
| **Where calculated** | **Backend** — computed by MySQL `COUNT(*)` in `auth.service.js`, lines 338-340. |
| **API endpoint** | `GET /api/auth/dashboard` |
| **Response field** | `themes_count` |
| **Frontend fallback** | `dashboardData?.data?.themes_count \|\| 0` |
| **Display format** | Zero-padded to 2 digits via `String(count).padStart(2, "0")` |

### Execution Pattern

All three SQL queries run in **parallel** via `Promise.all()` (line 332-350 of `auth.service.js`). The results are destructured from the Promise.all return array, assembled into a single response object `{ jobs_count, themes_count, candidates_count }`, and returned to the controller.

---

## 4. API FLOW — Complete Request Trace

```
FRONTEND (React/Next.js)
│
├── File: apps/frontend/src/app/(app)/company/dashboard/page.tsx
│   Component: Dashboard (line 9-127)
│   Hook call: useGetDashboardDataQuery() (line 10)
│   Session hook: useSession() (line 11) — gets first_name for welcome message
│
↓
│
├── File: apps/frontend/src/services/company.ts
│   Endpoint definition: getDashboardData (lines 55-57)
│   Type: builder.query<ApiResponse<DashboardDataResponse>, void>
│   URL: "/auth/dashboard"
│   Method: GET (default for query)
│
↓
│
├── File: apps/frontend/src/services/baseRTK.ts
│   Base URL: process.env.NEXT_PUBLIC_API_BASEPATH
│   prepareHeaders (lines 27-44):
│     - Calls getAccessToken() (lines 9-21)
│     - Caches JWT for 30 seconds (AUTH_CACHE_TTL_MS = 30_000)
│     - getAccessToken() calls getSession() from next-auth/react
│     - Extracts session.user.accessToken
│     - Injects: Authorization: Bearer <accessToken>
│   Full request: GET {NEXT_PUBLIC_API_BASEPATH}/auth/dashboard
│     with Authorization: Bearer <jwt_token>
│
↓
│
├── File: apps/backend/routes/auth.routes.js (lines 34-38)
│   Route: GET /dashboard
│   Pre-handler: [app.authenticateCompany]
│   Handler: authController.getDashboardData
│
↓
│
├── File: apps/backend/plugins/middleware.js (lines 27-48)
│   Function: authenticateCompany
│   Logic:
│     1. Reads Authorization header (must start with "Bearer ")
│     2. Splits token from header
│     3. app.jwt.verify(token) — uses @fastify/jwt with JWT_SECRET
│     4. app.authService.getUserById(decoded.id) — fetches company from DB
│     5. If null → 401 Unauthorized
│     6. Attaches company object to req.user
│   JWT plugin: apps/backend/plugins/jwt.plugin.js
│     - Registers @fastify/jwt with app.config.JWT_SECRET
│
↓
│
├── File: apps/backend/controllers/auth.controller.js (lines 164-168)
│   Function: getDashboardData
│   Logic:
│     1. Extracts companyId = req.user.id
│     2. Calls app.authService.getDashboardData(companyId)
│     3. Returns reply.send({ data })
│
↓
│
├── File: apps/backend/services/auth.service.js (lines 330-361)
│   Function: getDashboardData(companyId)
│   Logic:
│     1. Promise.all([
│          mysql.query("SELECT COUNT(*) AS count FROM jobs WHERE company_id = ? AND deleted_at IS NULL", [companyId]),
│          mysql.query("SELECT COUNT(*) AS count FROM themes WHERE company_id = ?", [companyId]),
│          mysql.query("SELECT COUNT(*) AS count FROM invitations i JOIN jobs j ON i.job_id = j.id WHERE i.company_id = ? AND j.deleted_at IS NULL", [companyId])
│        ])
│     2. Destructures results: [[jobsResult], [themesResult], [candidatesResult]]
│     3. Returns { jobs_count: jobsResult[0]?.count || 0, themes_count: ..., candidates_count: ... }
│
↓
│
├── Database: MySQL
│   Tables accessed: jobs, themes, invitations
│   All queries parameterized with companyId
│   COUNT(*) aggregation on each
│
↓
│
├── Response JSON shape:
│   {
│     "data": {
│       "jobs_count": <number>,
│       "themes_count": <number>,
│       "candidates_count": <number>
│     }
│   }
│
↓
│
├── RTK Query receives response
│   Automatically stored in Redux store under api slice
│   Component re-renders with dashboardData
│
↓
│
└── Frontend rendering:
    - dashboardData?.data?.jobs_count → 01. Jobs card
    - dashboardData?.data?.candidates_count → 02. Candidates card
    - dashboardData?.data?.themes_count → 03. Themes card
    - session?.user?.first_name → "Welcome back, {name}"
```

---

## 5. DATABASE

### Tables Involved

| Table | Columns Referenced | Role in Dashboard |
|-------|-------------------|-------------------|
| `jobs` | `id`, `company_id`, `deleted_at` | Counted for jobs metric. `company_id` = owner; `deleted_at IS NULL` = not soft-deleted. |
| `themes` | `id`, `company_id` | Counted for themes metric. `company_id` = owner. No soft-delete on this table. |
| `invitations` | `id`, `job_id`, `company_id` | Counted for candidates metric. JOINs with `jobs` to exclude invitations to deleted jobs. |
| `companies` | `id`, `first_name`, `email`, etc. | NOT directly queried for dashboard data. The company ID is obtained from the authenticated `req.user` object (which was fetched during middleware authentication). The `first_name` displayed on the dashboard comes from the NextAuth session (populated at login), not from the dashboard API. |

### SQL Queries (Exact, from source code)

**Jobs count (line 334-337):**
```sql
SELECT COUNT(*) AS count
FROM jobs
WHERE company_id = ?
  AND deleted_at IS NULL
```

**Themes count (line 338-340):**
```sql
SELECT COUNT(*) AS count
FROM themes
WHERE company_id = ?
```

**Candidates count (line 342-349):**
```sql
SELECT COUNT(*) AS count
FROM invitations i
JOIN jobs j ON i.job_id = j.id
WHERE i.company_id = ?
  AND j.deleted_at IS NULL
```

### Relationships

```
companies (1) ────< (n) jobs
companies (1) ────< (n) themes
companies (1) ────< (n) invitations
jobs (1) ────< (n) invitations
```

The dashboard counts:
- `jobs`: Direct count from `jobs` table scoped to company.
- `themes`: Direct count from `themes` table scoped to company.
- `candidates_count`: Count of `invitations` JOINed with `jobs` — effectively counts how many invitation records exist for this company's non-deleted jobs.

### Aggregations

All three metrics use `COUNT(*)` — simple row counting. No SUM, AVG, GROUP BY, or complex aggregations.

### Filtering Conditions

- **Company scoping:** All three queries filter by `company_id = ?` using the logged-in company's ID.
- **Soft-delete awareness:** Jobs query and candidates (invitations) query both exclude `deleted_at IS NULL`. Themes has no soft-delete column.
- **No status filtering:** The candidates count includes ALL invitation statuses (invited, in-progress, completed, shortlisted, rejected, expired, cancelled). It is not limited to "active" candidates.
- **No date range filtering:** All counts are lifetime totals for the company.

---

## 6. AUTHENTICATION AND SECURITY

### How the Dashboard Verifies the Logged-In Company

The dashboard API endpoint (`GET /api/auth/dashboard`) is protected by a chain of authentication mechanisms:

**Step 1: JWT Token Extraction (Frontend → Backend)**
- **File:** `apps/frontend/src/services/baseRTK.ts`, function `getAccessToken()` (lines 9-21)
- The frontend RTK Query `prepareHeaders` calls `getAccessToken()` before every API request.
- `getAccessToken()` calls `getSession()` from NextAuth.js to retrieve the current session.
- The JWT access token is extracted from `session.user.accessToken`.
- The token is cached for 30 seconds (`AUTH_CACHE_TTL_MS = 30_000`) to avoid repeated `getSession()` calls.
- The token is injected as: `Authorization: Bearer <token>`

**Step 2: Fastify authenticateCompany Middleware**
- **File:** `apps/backend/plugins/middleware.js`, function `authenticateCompany` (lines 27-48)
- Registered via `app.decorate("authenticateCompany", ...)`.
- Steps:
  1. Checks `Authorization` header exists and starts with `"Bearer "`.
  2. Extracts token: `authHeader.split(" ")[1]`.
  3. Verifies JWT: `app.jwt.verify(token)` — uses `@fastify/jwt` with the secret from `app.config.JWT_SECRET`.
  4. Decodes the payload to get `decoded.id` (the company's database ID).
  5. Fetches the company from database: `app.authService.getUserById(decoded.id)`.
  6. If company is null (deleted account, invalid token) → returns `401 Unauthorized`.
  7. On success, attaches the company object to `req.user`.

**Step 3: Route Registration**
- **File:** `apps/backend/routes/auth.routes.js` (lines 34-38)
- Route declared with: `app.get("/dashboard", { preHandler: [app.authenticateCompany] }, authController.getDashboardData)`
- The `preHandler` array ensures `authenticateCompany` runs BEFORE the controller handler.

**Step 4: Controller-Level Security**
- **File:** `apps/backend/controllers/auth.controller.js` (line 165)
- `const companyId = req.user.id;`
- The `companyId` is obtained from the already-authenticated `req.user` object. The controller never accepts `companyId` from request parameters, query strings, or request body. This prevents horizontal privilege escalation.

**Step 5: Service-Level Data Isolation**
- **File:** `apps/backend/services/auth.service.js` (lines 330-361)
- All three SQL queries use parameterized `companyId` as a WHERE clause.
- Every count is scoped to the authenticated company only.
- It is impossible for Company A to see Company B's dashboard data.

### JWT Plugin Configuration
- **File:** `apps/backend/plugins/jwt.plugin.js`
- Uses `@fastify/jwt` with `app.config.JWT_SECRET` as the signing/verification secret.
- Tokens are generated at login in `auth.controller.js` (line 41): `app.jwt.sign({ id: user.id }, { expiresIn })`.
- Expiry: 1 day by default, 30 days if "Remember me" is checked.

### How company_id is Obtained

The `company_id` never appears in the URL, query parameters, or request body for dashboard requests. It is:
1. Embedded in the JWT payload as `{ id: <company_id> }` at login.
2. Extracted by `app.jwt.verify()` in the middleware.
3. Used to fetch the full company object via `getUserById()`.
4. Passed through `req.user.id` to the controller.
5. Forwarded as a function argument to the service.
6. Used as a parameterized value in SQL WHERE clauses.

### How Data is Restricted to the Logged-In Company

Every database query includes `WHERE company_id = ?` with the authenticated company's ID. There is no mechanism to request data for another company. The dashboard API has no query parameters — navigating to `/api/auth/dashboard?company_id=X` would not change the result because the controller ignores query parameters and uses only `req.user.id`.

---

## 7. FRONTEND IMPLEMENTATION

### React Components

**Main component:** `Dashboard` (default export, file: `apps/frontend/src/app/(app)/company/dashboard/page.tsx`, lines 9-127)
- This is a client component (`"use client"` directive on line 1).
- It is the only component in this file. No child components are extracted — all JSX is inline.

**Layout wrapper (parent):**
- File: `apps/frontend/src/app/(app)/company/layout.tsx`
- Wraps the dashboard in: `AuthCheckProvider` → `Header` → `<main>` → `Footer`.
- The `AuthCheckProvider` ensures the user is authenticated before rendering child content.
- The layout applies `dark` class and `bg-[#0b1218]` background.

### Next.js Functionality

- **App Router** (`src/app` directory).
- Route group: `(app)` — indicates authenticated routes.
- The dashboard page is at `(app)/company/dashboard/page.tsx`, making the route `/company/dashboard`.
- The page is a **client component** (`"use client"`), as it uses React hooks (`useGetDashboardDataQuery`, `useSession`).
- No server-side rendering for dashboard data — all data fetched client-side via RTK Query.
- No `generateMetadata` or `generateStaticParams` — purely dynamic client-rendered page.

### RTK Query Hooks

**Hook:** `useGetDashboardDataQuery()`
- **Defined in:** `apps/frontend/src/services/company.ts`, line 55-57.
- **Type:** `builder.query<ApiResponse<DashboardDataResponse>, void>`
- **Endpoint:** `GET /auth/dashboard`
- **No parameters** — the query takes `void` (no arguments).
- **Auto-fetch behavior:** RTK Query automatically triggers the fetch when the component mounts. It handles caching, background refetching, and state management.
- The hook returns: `{ data, error, isLoading, isFetching, isSuccess, isError, ... }` (standard RTK Query return).

### Redux Usage

- The dashboard data is **not** stored in a custom Redux slice. It is managed entirely by RTK Query's built-in cache.
- RTK Query stores the API response under its auto-generated reducer path (`api` — defined in `baseRTK.ts` line 24 as `reducerPath: "api"`).
- The `store.ts` file configures the Redux store with the `api` reducer.
- **No manual dispatch** is used for dashboard data — the query hook handles everything.
- **No tag invalidation** is configured for the dashboard query. The dashboard data is fetched once on mount and cached. It is not automatically invalidated when jobs, invitations, or themes are modified. (The defined tag types in `baseRTK.ts` are `"Jobs"` and `"Invitations"` only.)

### Loading States

**No explicit loading state** is implemented in the dashboard component. The code uses:
- `dashboardData?.data?.jobs_count || 0` — if data is undefined during loading, the fallback displays `0`.
- RTK Query provides `isLoading` and `isFetching` but the component does not check these properties.
- During initial load, all three metric cards display `"00"` (zero padded).
- There is no skeleton loader, spinner, or loading indicator specific to this dashboard page.

### Error States

**No explicit error state** is implemented. If the API call fails:
- `dashboardData` would be undefined (or contain error info).
- The fallback `|| 0` would display zeros for all counts.
- The welcome message would show `"Welcome back"` without a name.
- There is no error banner, error message, or retry button in the dashboard UI.

### Empty States

**No explicit empty state** is rendered. If all counts are zero:
- Each card displays `"00"` for the count.
- This is the intended behavior for a new company with no jobs, candidates, or themes.
- There is no "Get started" prompt or onboarding guidance.

### Navigation

**Three navigation links:**
1. Jobs card (`<Link href="/company/jobs">`) — navigates to Jobs management page.
2. Candidates card (`<Link href="/company/candidates">`) — navigates to Company Candidates page.
3. Themes card (`<Link href="/company/settings/theme">`) — navigates to Theme settings page.

All navigation uses Next.js `<Link>` components (client-side routing, no full page reload). The entire card surface is clickable.

### Responsive Behavior

- **Grid layout:** `grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3`
  - Mobile (default): 1 column
  - Tablet (`md` breakpoint): 2 columns
  - Desktop (`xl` breakpoint): 3 columns
- **Container:** `container` class for max-width and auto-centering.
- **Padding:** `py-10 lg:py-14` — vertical padding increases on large screens.
- **Header text:** `text-[clamp(1.85rem,4vw,2.75rem)]` — fluid typography scaling between 1.85rem and 2.75rem.
- **Card padding:** `p-6 lg:p-7` — slightly larger padding on large screens.
- **Gap:** `gap-4 xl:gap-5` — gap increases on extra-large screens.

### Animations and Visual Behavior

**Hover effects on each card:**
1. **Border glow:** Top border gradient (via pseudo-element with `inset-x-0 top-0 h-px bg-linear-to-r`) — opacity changes from 60% → 100% on hover.
2. **Background glow:** Circular gradient (`bg-[radial-gradient(circle,rgba(100,140,160,0.14),transparent_70%)]`) in top-right corner — opacity 0% → 100% on hover.
3. **Card lift:** `hover:-translate-y-0.5` — card moves up 2px.
4. **Border color:** Border changes from `white/8` → `white/15` on hover.
5. **Background color:** Card background changes from `bg-[#111a22]/80` → `bg-[#15202a]` on hover.
6. **Icon container border:** Changes from `white/10` → `white/15` on hover.
7. **Arrow icon:** `hover:translate-x-0.5` — arrow shifts right 2px on hover.
8. **Text colors:** Subtle lightening of text colors on hover (slate-300 → slate-100, etc.).
9. **Transition timing:** `duration-300` on most transitions, `duration-500` on the radial glow.

**No other animations:**
- No entrance animations (fade-in, slide-up) on page load.
- No number count-up animation — counts display as static zero-padded numbers.
- No auto-refresh or polling of dashboard data.

---

## 8. DATA FLOW — MySQL to Dashboard UI

```
1. MySQL Database
   ├── companies table → stores recruiter accounts
   ├── jobs table → stores job postings (with company_id FK, deleted_at for soft delete)
   ├── themes table → stores branding themes (with company_id FK)
   └── invitations table → stores candidate invitations (with company_id FK, job_id FK)
   
2. Backend Service (auth.service.js)
   ├── Receives companyId from controller (obtained from authenticated req.user)
   ├── Executes 3 COUNT(*) queries IN PARALLEL via Promise.all()
   ├── Each query filters by company_id to isolate data
   ├── Aggregates results into { jobs_count, themes_count, candidates_count }
   └── Returns object to controller

3. Backend Controller (auth.controller.js)
   ├── getDashboardData() method
   ├── Extracts companyId from req.user.id (NOT from request params)
   ├── Calls service method
   └── Sends JSON response { data: { jobs_count, themes_count, candidates_count } }

4. HTTP Response
   ├── Status: 200 OK (or 401 if unauthenticated)
   ├── Content-Type: application/json
   └── Body: { "data": { "jobs_count": N, "themes_count": N, "candidates_count": N } }

5. RTK Query (frontend)
   ├── baseRTK.ts: Injects JWT Bearer token into Authorization header
   ├── company.ts: useGetDashboardDataQuery() hook auto-fetches on mount
   ├── Response cached in Redux store under 'api' reducer path
   └── Returns { data } to the React component

6. React Component (page.tsx)
   ├── useGetDashboardDataQuery() → extracts dashboardData
   ├── useSession() → extracts session.user.first_name
   ├── Maps dashboardData.data to the three cards array
   ├── Each card renders: icon, index label, title, count (zero-padded), subtitle, button text
   └── Cards wrapped in <Link> components for navigation
```

---

## 9. FIGURE/SCREENSHOT RECOMMENDATIONS

Based on the actual implementation, the following screenshots can be captured:

### Screenshot 1: Full Company Dashboard Page
- **What to capture:** The entire page from header to footer, including the "COMMAND CENTER" label, welcome message, subtitle, and all three metric cards in a row.
- **Why:** Shows the complete dashboard layout, visual design, and dark theme atmosphere.
- **Viewport:** Desktop width (1920px or similar) to show all 3 cards side-by-side.

### Screenshot 2: Welcome Header with Personalized Greeting
- **What to capture:** Close-up of the header section showing the "COMMAND CENTER" eyebrow label and "Welcome back, [First Name]" heading.
- **Why:** Demonstrates personalized user experience — the first name is extracted from the authenticated session.

### Screenshot 3: Jobs Metric Card (Card 01)
- **What to capture:** Close-up of just the first card showing the Jobs icon, "01" index, "JOBS" label, count number, subtitle, and "Manage jobs" button with arrow.
- **Why:** Shows the design language of individual metric cards.

### Screenshot 4: Candidates Metric Card (Card 02)
- **What to capture:** Close-up of the second card showing the People icon, "02" index, "CANDIDATES" label, count, subtitle, and "View candidates" button.
- **Why:** Shows the invitation count displayed as "candidates" metric.

### Screenshot 5: Themes Metric Card (Card 03)
- **What to capture:** Close-up of the third card showing the Color Lens icon, "03" index, "THEMES" label, count, subtitle, and "Manage themes" button.
- **Why:** Shows the branding/themes card details.

### Screenshot 6: Hover State on a Card
- **What to capture:** One card with mouse hover, showing the lift effect, glow, and color transitions.
- **Why:** Demonstrates interactive visual feedback.

### Screenshot 7: Mobile/Responsive View
- **What to capture:** The dashboard at mobile viewport width (~375px) showing cards stacked in a single column.
- **Why:** Documents responsive design implementation.

### Screenshot 8: Dashboard with Zero Counts (New Account State)
- **What to capture:** Dashboard showing "00" for all three metrics — the state a new company sees before creating any jobs.
- **Why:** Documents the default/empty state behavior.

---

## 10. REPORT-WORTHY TECHNICAL POINTS

### For Chapter 1 — Introduction

1. **Centralized Recruiter Hub:** The Company Dashboard serves as the primary entry point for recruiters after login, providing immediate access to all three core entities (Jobs, Candidates, Themes) from a single surface with one-click navigation to each management area.

2. **Role-Based Access Pattern:** The dashboard is scoped to the `company` role only, accessed via `/company/dashboard` route protected by the `authenticateCompany` middleware. Candidates have their own separate dashboard at `/candidate/dashboard`, demonstrating clear role separation in the application architecture.

### For Chapter 3 — Methodology

3. **Parallel Database Query Execution:** The dashboard aggregates data from three independent MySQL tables (`jobs`, `themes`, `invitations`) using `Promise.all()` for concurrent execution rather than sequential queries. This reduces response time by executing all three COUNT queries simultaneously.

4. **Soft-Delete Aware Counting:** The jobs count and candidates count explicitly filter with `deleted_at IS NULL`, ensuring that soft-deleted jobs (where `deleted_at` is set to a timestamp rather than the row being physically removed) are excluded from dashboard metrics. This demonstrates the system's use of the soft-delete pattern for data integrity.

5. **JWT-Based Stateless Authentication:** Authentication uses JSON Web Tokens signed with `@fastify/jwt`. The token is generated at login with configurable expiry (1 day default, 30 days with "Remember me"), embedded with the company ID, verified on every authenticated request via Fastify preHandler middleware, and never exposes the company ID in URLs or request bodies.

6. **Data Isolation Through Parameterized Queries:** Every dashboard metric query uses parameterized SQL (`WHERE company_id = ?`) with the company ID extracted from the verified JWT payload. This ensures complete data isolation between different company accounts without relying on application-level filtering.

7. **NextAuth.js Integration with RTK Query:** The frontend authentication token flow uses NextAuth.js session management integrated with RTK Query's `prepareHeaders`. The JWT access token is cached for 30 seconds to balance performance with token freshness, avoiding repeated `getSession()` calls during rapid successive API requests.

8. **Separation of Concerns — Backend Architecture:** The dashboard endpoint follows a strict layered architecture: Route definition (`auth.routes.js`) → Middleware (`plugins/middleware.js`) → Controller (`auth.controller.js`) → Service (`auth.service.js`) → Database (`MySQL via @fastify/mysql`). Each layer has a single responsibility.

### For Chapter 4 — Data Analysis and Results

9. **Candidate Metric is Actually an Invitation Count:** Despite the UI label "Candidates," the `candidates_count` metric counts rows from the `invitations` table JOINed with `jobs`, not unique candidate records from the `candidates` table. This means a candidate invited to multiple jobs is counted multiple times. The count represents "total invitations sent across all active jobs" rather than "unique candidates."

10. **Dashboard Metrics Are Lifetime Aggregates:** All three counts are cumulative lifetime totals with no date-range filtering. The dashboard does not show trends, period-over-period comparisons, or time-bounded metrics (e.g., "this month's hires").

### For Chapter 5 — Findings and Conclusion

11. **No Loading or Error State Handling in UI:** The dashboard component does not implement `isLoading` or `isError` state checks from RTK Query. During loading, all metrics display `"00"` via the `|| 0` fallback. On API failure, the dashboard silently shows zeros. This represents an area for UX improvement.

12. **Responsive Design Using Tailwind CSS Grid:** The dashboard implements a responsive 1→2→3 column grid using Tailwind's breakpoint system (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`) combined with fluid typography (`text-[clamp(1.85rem,4vw,2.75rem)]`), providing an adaptive layout across mobile, tablet, and desktop viewports.

13. **Client-Side Rendering with RTK Query Caching:** The dashboard is a `"use client"` component with all data fetching handled client-side via RTK Query. RTK Query provides automatic caching, but the dashboard query is not tagged for cache invalidation — meaning stale data may persist until a manual page refresh or navigation away and back.

14. **Hover-Based Visual Feedback Without JavaScript:** All card hover effects (lift, glow, color transitions) are implemented purely in Tailwind CSS using `group-hover:` and `transition-*` utility classes, requiring no JavaScript event handlers or state management for the interactive visual behavior.

15. **Monorepo Architecture with Shared Frontend/Backend Separation:** The project uses Turborepo to manage the frontend (Next.js) and backend (Fastify) as separate workspaces under `apps/`, with the dashboard representing a cross-cutting feature that demonstrates the full-stack integration: Next.js App Router → RTK Query → Fastify route with middleware → MySQL queries.

---

## 11. VERIFIED ACADEMIC DESCRIPTION

## Company Dashboard

### Purpose

The Company Dashboard is the primary landing page for authenticated recruiter (company) users of the AI Interview Builder platform. It serves as a centralized command center that provides at-a-glance visibility into the recruiter's hiring activity through three key metrics: total job postings, total candidate invitations, and total branding themes. The dashboard aggregates data from the MySQL database and presents it in a visually structured card-based layout, with each card serving as a navigation entry point to the corresponding management module.

### User Interface

The dashboard presents a single-page layout with a dark-themed visual design (`bg-[#0b1218]`). The page header displays an uppercase "COMMAND CENTER" eyebrow label, followed by a personalized welcome greeting that addresses the recruiter by first name (extracted from the authenticated NextAuth session). A subtitle describes the dashboard's purpose. Below the header, a responsive CSS grid renders three metric cards. On mobile devices, cards stack in a single column; on tablets, two columns; on desktop, all three cards appear side-by-side. Each card displays an identifying icon (briefcase for jobs, people for candidates, color lens for themes), an index number ("01", "02", "03"), the metric label in uppercase, the numeric count zero-padded to two digits, a descriptive subtitle, and a call-to-action button with an arrow icon. The entire card surface is a clickable link. Hover interactions include a subtle card lift, border glow, background radial gradient, and color transitions — all implemented through Tailwind CSS utility classes without JavaScript.

### Functional Features

The dashboard provides three navigable metric cards. The Jobs card (index "01") displays the count of non-soft-deleted job postings and links to `/company/jobs` for job management. The Candidates card (index "02") displays the count of candidate invitations across all non-deleted jobs and links to `/company/candidates` for candidate management. The Themes card (index "03") displays the count of branding themes and links to `/company/settings/theme` for theme management. No filtering, searching, or data manipulation is available on the dashboard itself — it functions purely as a read-only overview with navigation.

### API/Data Flow

The dashboard data is fetched via a single API call: `GET /api/auth/dashboard`. The request originates from the frontend React component using the RTK Query hook `useGetDashboardDataQuery()`. The RTK Query `prepareHeaders` function retrieves the JWT access token from the NextAuth session (cached for 30 seconds) and injects it as an `Authorization: Bearer` header. The Fastify backend route (`/dashboard` under `auth.routes.js`) applies the `authenticateCompany` preHandler middleware, which verifies the JWT using `@fastify/jwt`, decodes the company ID, fetches the company record from the `companies` table, and attaches it to `req.user`. The controller extracts `companyId` from `req.user.id` and calls the service layer. The service executes three parameterized `SELECT COUNT(*)` queries in parallel via `Promise.all()` — one each against the `jobs`, `themes`, and `invitations` (JOINed with `jobs`) tables, all filtered by `company_id`. The aggregated counts are returned as a JSON response and rendered by the React component.

### Database Interaction

Three MySQL tables are queried: `jobs` (for the jobs count, excluding rows where `deleted_at IS NOT NULL`), `themes` (for the themes count), and `invitations` JOINed with `jobs` (for the candidates count, excluding invitations linked to soft-deleted jobs). All queries use parameterized conditions (`WHERE company_id = ?`) with the authenticated company's ID to enforce data isolation. The candidates count operates on the `invitations` table rather than the `candidates` table, meaning it counts invitation records rather than unique candidate users.

### Authentication and Security

Access to the dashboard requires company-level authentication. The JWT access token is generated at login with a configurable expiry and contains the company's database ID in its payload. The `authenticateCompany` middleware validates the token on every request, retrieves the corresponding company record, and rejects unauthorized requests with a 401 status. The company ID is never exposed in URLs, query parameters, or request bodies — it flows exclusively through the verified JWT payload and the server-side `req.user` object. Data isolation is enforced at the database query level through parameterized WHERE clauses, ensuring each company can only access its own metrics.

### Technical Implementation

The frontend is built with Next.js App Router as a client component, using TypeScript, Tailwind CSS v4 for styling, and Redux Toolkit Query for API state management. The `Dashboard` component is wrapped in an `AuthCheckProvider` and a shared company layout with header and footer. The backend uses Fastify with `@fastify/jwt` for authentication, `@fastify/mysql` for database connectivity, and a layered architecture (routes → middleware → controllers → services). The project follows a monorepo structure managed by Turborepo with npm workspaces, separating the frontend and backend into distinct applications under `apps/`.

---

## SOURCE CODE REFERENCE INDEX

| Component | File Path | Lines |
|-----------|-----------|-------|
| Dashboard page component | `apps/frontend/src/app/(app)/company/dashboard/page.tsx` | 1-127 |
| Company layout | `apps/frontend/src/app/(app)/company/layout.tsx` | 1-23 |
| RTK Query — company API | `apps/frontend/src/services/company.ts` | 1-69 |
| RTK Query — base API | `apps/frontend/src/services/baseRTK.ts` | 1-49 |
| TypeScript types — company | `apps/frontend/src/types/company.ts` | 1-26 |
| Backend auth routes | `apps/backend/routes/auth.routes.js` | 1-39 |
| Backend auth controller | `apps/backend/controllers/auth.controller.js` | 1-170 |
| Backend auth service | `apps/backend/services/auth.service.js` | 1-364 |
| Backend middleware | `apps/backend/plugins/middleware.js` | 1-68 |
| Backend JWT plugin | `apps/backend/plugins/jwt.plugin.js` | 1-8 |