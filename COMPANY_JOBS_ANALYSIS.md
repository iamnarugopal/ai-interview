# Company Jobs Management — Factual Extraction for Academic Project Report

> **Generated**: 8 November 2026
> **Source**: Actual repository source code (apps/frontend, apps/backend)
> **Scope**: /company/jobs page ONLY (excludes edit, invites, interviews, dashboard, settings, auth, candidate pages)

---

## 1. PAGE OVERVIEW

| Attribute | Detail |
|---|---|
| **Page Name** | Company Jobs Management (Jobs Listing) |
| **Route** | `/company/jobs` |
| **Frontend Files** | `apps/frontend/src/app/(app)/company/jobs/page.tsx` (Next.js App Router route) |
| **Main Component** | `apps/frontend/src/app/(app)/company/jobs/JobsPage.tsx` |
| **Purpose** | View, search, create and manage job postings for the authenticated company |
| **Target User** | Authenticated company user (recruiter, employer) |
| **Authentication** | Required — JWT Bearer token via NextAuth session, validated by Fastify `authenticateCompany` middleware |
| **Authorization** | Company-scoped: all queries filter by `company_id` extracted from the authenticated user's JWT |
| **Parent Layout** | `(app)` route group layout (company-side authenticated layout) |

---

## 2. USER INTERFACE — VISIBLE SECTIONS

### 2.1 Page Header
- **Title**: "Jobs" — rendered as an `<h1>` with class `mb-5`
- The header area is wrapped in `<section className="flex min-h-full flex-1 flex-col py-5 lg:py-6">` with a `container` div

### 2.2 Tabs — Active / Inactive
- Two-tab control using Radix UI Tabs primitives via `@/components/ui/tabs`
- **Active tab**: Label displays "Active ({count})" where `{count}` = `jobList?.data?.activeJobsCount`
- **Inactive tab**: Label displays "Inactive ({count})" where `{count}` = `jobList?.data?.inactiveJobsCount`
- Tab switching updates the URL query parameter `?status=active` or `?status=inactive` via `router.push()`
- Tabs are disabled while jobs are loading (`disabled={jobListLoading}`)
- Active tab has a primary-coloured bottom border indicator via `data-[state=active]:border-primary`

### 2.3 Search Bar
- Text input field with placeholder "Search positions here"
- Controlled input with local `searchText` state
- Submit triggers `searchSubmit()` which pushes `?status={jobTabType}&search={searchText}` to the URL
- Validation: if search text is empty on submit, `searchError` is set to true and input is focused
- Error message: "Search is required" (shown with class `form-error`)
- Clear button (× icon) appears when `searchText` is non-empty, resets search and pushes URL without search param
- Search icon button (magnifying glass) triggers form submit

### 2.4 Create Job Button
- Positioned in the top-right area next to the search bar
- Icon: `FaPlus` (from react-icons/fa) + text "Create" (hidden on small screens via `hidden lg:block`)
- Opens the "Create Job" dialog

### 2.5 Job Cards / Job List
- Rendered inside `<TabsContent value="active">` and `<TabsContent value="inactive">`
- Each job rendered via `JobCard` component (`@/components/templates/frontend/job/JobCard`)
- Job cards are displayed in a `flex flex-col gap-3` vertical stack
- See Section 6 for complete JobCard description

### 2.6 Empty State
- When the jobs array exists but has zero length (`jobList?.data?.jobs?.length > 0` is false)
- Renders `<NotFound />` component with default text "Data not found"
- Visual: circle with dashed border, centred `SearchX` icon from lucide-react, message text

### 2.7 Create Job Dialog
- Triggered by "Create Job" button
- Uses `Dialog` from `@/components/ui/dialog`
- Title: "Create Job"
- Form contains a single field:
  - **Label**: "Job Title" (required indicator: red asterisk)
  - **Input**: text type, registered with react-hook-form
  - **Validation**: "Job title is required" (displayed via `form-error` class)
- Submit button: "Create" / "Creating..." (disabled while loading)
- Dialog cannot be dismissed by clicking outside (`onInteractOutside` prevented)
- After successful creation: redirects to `/company/jobs/{unique_id}/edit`

### 2.8 Change Status Confirmation Dialog
- Triggered by the activate/deactivate icon buttons on each JobCard
- Uses `Dialog` from `@/components/ui/dialog`
- Title: "Change Status"
- Description: "Are you sure you want to change status of this job?"
- Two buttons:
  - **Confirm**: Text varies — "Open This Job" / "Opening..." (for inactive→active) with `default` variant OR "Close This Job" / "Closing..." (for active→inactive) with `destructive` variant
  - **Cancel**: "Close" button with `outline` variant
- Dialog cannot be dismissed by clicking outside

---

## 3. JOB LISTING FUNCTIONALITY

### 3.1 Active Jobs Tab
- Fetches jobs where `is_active = 1` AND `deleted_at IS NULL` AND `company_id = current_user.company.id`
- Displays count in tab label: `activeJobsCount` from API response
- Renders job cards in a vertical list

### 3.2 Inactive Jobs Tab
- Fetches jobs where `is_active = 0` AND `deleted_at IS NULL` AND `company_id = current_user.company.id`
- Displays count in tab label: `inactiveJobsCount` from API response
- Each inactive job card shows an "Inactive" badge

### 3.3 Tab Behaviour
- Tab switching changes URL parameter `status` via `router.push()`
- `searchParams` change triggers `useEffect` to update `jobTabType` local state and populate search text
- RTK Query automatically re-fetches when the query argument changes (status/search)

### 3.4 Count Badges
- Active count and Inactive count are fetched via **separate** COUNT queries in the backend
- These counts are **independent of the filtered jobs list** — they always represent the total active/inactive count for the company, even when a search filter is active

### 3.5 Search Behaviour
- Search is performed against the `title` column of the `jobs` table
- SQL: `AND title LIKE ?` with parameter `%{search}%`
- Search is combined with the active/inactive status filter
- Clearing search removes the `search` query parameter from URL

### 3.6 Pagination
- **NOT IMPLEMENTED**. The backend service has commented-out pagination parameters (`limit`, `page`) in the filters destructuring. All jobs matching the filter are returned in a single response.

### 3.7 Sorting
- **NOT USER-CONTROLLABLE**. The backend applies `ORDER BY created_at DESC` (newest first). There is no UI for the user to change sort order.

### 3.8 Filtering
- Only two filters are active: **status** (active/inactive) and **search** (title LIKE)
- The commented-out code suggests future plans for filtering by `theme_id`, `date_from`, `date_to` — these are not implemented.

---

## 4. CREATE JOB FUNCTIONALITY

### 4.1 Button/Modal Behaviour
- User clicks "Create" button → `jobCreateModalOpen()` sets `isJobCreateModalOpen = true`
- Dialog opens, job title form is displayed
- On success: form resets, dialog closes, user is redirected to edit page
- On failure: error toast shown, dialog stays open

### 4.2 Form Fields (Frontend)
| Field | Type | Required | Validation |
|---|---|---|---|
| `title` | text | Yes | "Job title is required" |

Only the `title` field is present in the create form. All other job properties (description, employment_type, work_mode, experience, location, openings, theme, questions) are configured later on the Job Edit page.

### 4.3 API Request
- **Endpoint**: `POST /jobs`
- **Body**: `{ title: string }`
- **Auth**: Bearer token (company JWT)
- **RTK Query Hook**: `useCreateJobMutation`

### 4.4 Backend Processing
1. Controller extracts `companyId` from `req.user.id` (set by authenticateCompany middleware)
2. Controller validates `title` is present and non-empty after trimming
3. Service checks for duplicate: `SELECT id FROM jobs WHERE company_id = ? AND title = ? AND deleted_at IS NULL`
4. If duplicate exists → 400 error: "Job with this title already exists"
5. Generates `unique_id` using `generateSafeUniqueID()` (collision-safe unique string)
6. Generates `slug` from title using `generateSlug()`
7. Inserts into database: `INSERT INTO jobs (unique_id, slug, company_id, title, is_active) VALUES (?, ?, ?, ?, 0)`
8. Retrieves the newly created row: `SELECT * FROM jobs WHERE id = ?`
9. Returns the job object with success message

### 4.5 Default Values and Initial Job Status
- `is_active` is set to `0` (inactive) on creation
- All other fields (`description`, `employment_type`, `work_mode`, `experience_min`, `experience_max`, `location`, `openings`, `theme_id`) are left as NULL/default

### 4.6 After Successful Creation
- Frontend displays success toast: `res?.message` ("Job created successfully!")
- User is immediately redirected to `/company/jobs/{unique_id}/edit` to complete the job configuration

---

## 5. JOB STATUS MANAGEMENT

### 5.1 Activate Job (Inactive → Active)
- User clicks the checkmark icon (`MdOutlineCheckCircleOutline`) on an inactive job card
- Opens confirmation dialog with type "open"
- Confirm button shows "Open This Job" / "Opening..." with `default` variant
- Calls `useUpdateJobStatusMutation(job.unique_id)`

### 5.2 Deactivate Job (Active → Inactive)
- User clicks the X-circle icon (`IoMdCloseCircleOutline`) on an active job card
- Opens confirmation dialog with type "close"
- Confirm button shows "Close This Job" / "Closing..." with `destructive` variant
- Calls `useUpdateJobStatusMutation(job.unique_id)`

### 5.3 Backend Processing (updateJobStatus)
1. Retrieves the job by unique_id and company_id
2. **If activating** (job currently inactive):
   - Checks minimum question requirement: `SELECT COUNT(*) as total FROM job_questions WHERE job_id = ?`
   - If `total === 0` → 400 error: "Job must have at least one question before activating"
3. Toggles status: `UPDATE jobs SET is_active = NOT is_active WHERE unique_id = ? AND company_id = ?`
4. Returns updated job with message: "Job activated successfully" or "Job deactivated successfully"

### 5.4 UI Refresh
- After successful status change, the frontend calls `refetch()` to reload the jobs list
- The RTK Query cache is also invalidated via `invalidatesTags: [{ type: "Jobs", id: "LIST" }]`

### 5.5 Success/Error Feedback
- Success: Toast with success message from API
- Error: Toast with `err?.data?.message || err?.message`
- The dialog closes on success, stays open on failure

---

## 6. JOB CARD / JOB INFORMATION

Each `JobCard` component displays the following information (all verified from source):

### 6.1 Job Title
- Rendered as a clickable link (`<Link href={/company/jobs/${jobId}/edit}>`)
- Text: `job.title`
- Truncated with `truncate` class
- Hover: colour transitions to `text-slate-200`

### 6.2 Inactive Badge
- Shown only when `type !== "active"` (i.e., the "inactive" tab)
- Small outlined badge with text "Inactive"
- Styling: `border-white/10 bg-white/5 text-slate-400`

### 6.3 Employment Type
- Displayed if `job.employment_type` is non-null
- Formatted using `EmploymentTypeList`: `full_time` → "Full Time", `part_time` → "Part Time", `contract` → "Contract", `internship` → "Internship", `temporary` → "Temporary", `freelance` → "Freelance"
- Icon: `BsBriefcase`
- If value does not match any list item, the raw value is displayed

### 6.4 Work Mode
- Displayed if `job.work_mode` is non-null
- Formatted using `WorkModeList`: `remote` → "Remote", `hybrid` → "Hybrid", `on_site` → "On-site"
- Icon: `HiOutlineOfficeBuilding`

### 6.5 Location
- Displayed if `job.location` is non-null and non-empty after trimming
- Icon: `FiMapPin`

### 6.6 Experience
- Displayed if `experience_min` or `experience_max` is non-null and not NaN
- Formatted as:
  - Both min and max equal: `{min} yrs`
  - Both min and max different: `{min}-{max} yrs`
  - Only min: `{min}+ yrs`
  - Only max: `≤{max} yrs`
- Icon: `MdOutlineWorkOutline`

### 6.7 Openings
- Displayed if `job.openings` is non-null, non-undefined and not NaN
- Formatted as: `{openings} seat` (singular) or `{openings} seats` (plural)
- Icon: `LuUsers`

### 6.8 Invitation/Candidate Summary Counts (4-stat grid)
Four clickable stat boxes, each linking to `/company/jobs/{jobId}/invites?status={status}`:

| Stat | Key in Data | API Link Status | Invitation Statuses Aggregated |
|---|---|---|---|
| **Invited** | `invited_count` | `invited` | Status 1 + Status 2 |
| **Review** | `ready_for_review_count` | `ready_for_review` | Status 3 |
| **Shortlist** | `shortlisted_count` | `shortlisted` | Status 4 |
| **Closed** | `closed_count` | `closed` | Status 5 + Status 6 + Status 7 |

Each stat box displays:
- Count number in monospace font (`font-mono tabular-nums`)
- Short label in uppercase (`text-[9px]`)
- Tooltip with full label on hover
- Hover effect: border and background colour transition

### 6.9 Action Buttons
- **Edit**: Icon button (`FiEdit3`) — links to `/company/jobs/{jobId}/edit`
- **Toggle Status**: 
  - Active job: `IoMdCloseCircleOutline` (red/destructive styling) — deactivate
  - Inactive job: `MdOutlineCheckCircleOutline` — activate
  - Both with Tooltip: "Make Active" / "Make Inactive"

### 6.10 Visual Layout
- Card background: `bg-[#111a22]/90` with border `border-white/8`
- Hover: background transitions to `bg-[#15202a]`, border to `border-white/15`
- Layout: flex column on mobile → flex row on large screens
- Right section (counts + actions) separated by a border: top border on mobile, left border on desktop

---

## 7. API FLOW — COMPLETE REQUEST TRACE

### 7.1 GET Jobs (List Jobs)

```
Frontend Component: JobsPage.tsx
  → RTK Query Hook: useGetJobsQuery({ status, search } | undefined)
    → RTK Query Service: jobApi.endpoints.getJobs (services/job.ts)
      → Base API: baseApi (baseRTK.ts) — adds Authorization header via getAccessToken()
        → HTTP GET: {baseUrl}/jobs?status=active&search=xxx
          → Fastify Route: GET / (routes/job.routes.js:7)
            → PreHandler: authenticateCompany (middleware.js:27)
              - Extracts Bearer token from Authorization header
              - Verifies JWT with app.jwt.verify()
              - Looks up user: app.authService.getUserById(decoded.id)
              - Sets req.user = company (from 'companies' table)
            → Controller: jobController.getJobs (job.controller.js:19)
              - Extracts companyId = req.user.id
              - Extracts { status, search } from req.query
              → Service: jobService.getJobs(companyId, { status, search })
                - Builds query: SELECT * FROM jobs WHERE company_id = ? AND deleted_at IS NULL
                - Appends: AND is_active = 1/0 based on status param
                - Appends: AND title LIKE ? if search param present
                - Orders: ORDER BY created_at DESC
                - Executes 3 parallel queries:
                  1. Main jobs query
                  2. SELECT COUNT(*) for active jobs
                  3. SELECT COUNT(*) for inactive jobs
                - If jobs exist: aggregates invitation counts via:
                  SELECT job_id, status, COUNT(*) FROM invitations
                  WHERE job_id IN (?) GROUP BY job_id, status
                - Maps invitation status codes to count categories:
                  - invited_count: status 1 + 2
                  - ready_for_review_count: status 3
                  - shortlisted_count: status 4
                  - closed_count: status 5 + 6 + 7
                → Returns: { jobs: JobWithInvitationCount[], activeJobsCount, inactiveJobsCount }
        ← Response: { data: { jobs: [...], activeJobsCount: n, inactiveJobsCount: n } }
```

**HTTP Method**: GET
**Endpoint**: `/jobs`
**Query Parameters**: `status` (optional, "active"|"inactive"), `search` (optional, string)
**Authorization**: Bearer token (company JWT)
**Response Structure**:
```json
{
  "data": {
    "jobs": [
      {
        "job": { /* JobProps */ },
        "invited_count": 0,
        "ready_for_review_count": 0,
        "shortlisted_count": 0,
        "closed_count": 0
      }
    ],
    "activeJobsCount": 5,
    "inactiveJobsCount": 2
  }
}
```
**Cache Tags**: Each job tagged as `{ type: "Jobs", id: job.id }`, plus `{ type: "Jobs", id: "LIST" }`

### 7.2 POST Create Job

```
Frontend Component: JobsPage.tsx (onJobSubmit)
  → RTK Query Hook: useCreateJobMutation({ title })
    → RTK Query Service: jobApi.endpoints.createJob (services/job.ts)
      → HTTP POST: {baseUrl}/jobs
        Body: { title: "Job Title" }
        → Fastify Route: POST / (routes/job.routes.js:6)
          → PreHandler: authenticateCompany
          → Controller: jobController.createJob (job.controller.js:3)
            - Validates title is required (non-null, non-empty after trim)
            - 400 if missing: { message: "Title is required" }
            → Service: jobService.createJob(companyId, { title })
              - Checks duplicate: SELECT id FROM jobs WHERE company_id=? AND title=? AND deleted_at IS NULL
              - 400 if duplicate: "Job with this title already exists"
              - Generates unique_id (collision-safe)
              - Generates slug from title
              - INSERT INTO jobs (unique_id, slug, company_id, title, is_active) VALUES (?,?,?,?,0)
              - SELECT * FROM jobs WHERE id = ? (returns created row)
            ← Returns created job object
        ← Response: { data: { unique_id, slug, title }, message: "Job created successfully!" }
```

**HTTP Method**: POST
**Endpoint**: `/jobs`
**Request Body**: `{ title: string }`
**Authorization**: Bearer token (company JWT)
**Cache Invalidation**: `[{ type: "Jobs", id: "LIST" }]` — invalidates the jobs list cache
**Response**: `ApiResponse<CreateJobResponse>` with `success`, `message`, `data: { unique_id, slug, title }`

### 7.3 PATCH Toggle Job Status

```
Frontend Component: JobsPage.tsx (changeStatus)
  → RTK Query Hook: useUpdateJobStatusMutation(job.unique_id)
    → RTK Query Service: jobApi.endpoints.updateJobStatus (services/job.ts)
      → HTTP PATCH: {baseUrl}/jobs/{unique_id}/toggle-status
        Body: (none — empty)
        → Fastify Route: PATCH /:unique_id/toggle-status (routes/job.routes.js:18)
          → PreHandler: authenticateCompany
          → Controller: jobController.updateJobStatus (job.controller.js:45)
            - Extracts unique_id from params
            - Extracts companyId from req.user.id
            → Service: jobService.updateJobStatus(companyId, unique_id)
              - Retrieves job via getJobById (company-scoped)
              - If activating (is_active = 0):
                - SELECT COUNT(*) FROM job_questions WHERE job_id = ?
                - 400 if count=0: "Job must have at least one question before activating"
              - UPDATE jobs SET is_active = NOT is_active WHERE unique_id=? AND company_id=?
              - Retrieves updated job with formatJob()
            ← Returns updated job
        ← Response: { message: "Job activated successfully" | "Job deactivated successfully" }
```

**HTTP Method**: PATCH
**Endpoint**: `/jobs/:unique_id/toggle-status`
**Request Body**: None
**Authorization**: Bearer token (company JWT)
**Cache Invalidation**: `[{ type: "Jobs", id: "LIST" }]` — invalidates the jobs list cache
**Response**: `ApiResponse<JobProps>` with success message

---

## 8. DATABASE INTERACTION

### 8.1 Tables Used

| Table | Purpose on This Page |
|---|---|
| `jobs` | Core job data storage |
| `job_questions` | Checked during activation to enforce minimum question requirement |
| `invitations` | Aggregated for candidate count statistics per job |
| `companies` | Looked up by `formatJob()` to attach company info; also in auth middleware |
| `themes` | Looked up by `formatJob()` to attach theme info (not used on this page) |

### 8.2 Jobs Table — Columns Referenced

| Column | Used In |
|---|---|
| `id` | Primary key, used in invitation JOIN |
| `unique_id` | Frontend routing, API param, toggle-status |
| `slug` | Generated during create, stored |
| `company_id` | Ownership filter in ALL queries |
| `title` | Display, search, duplicate check |
| `description` | Stored in table (not displayed on this page) |
| `is_active` | Toggle status, tab filtering |
| `employment_type` | Displayed on job card |
| `work_mode` | Displayed on job card |
| `experience_min` | Displayed on job card |
| `experience_max` | Displayed on job card |
| `location` | Displayed on job card |
| `openings` | Displayed on job card |
| `theme_id` | Stored (not displayed on this page) |
| `deleted_at` | Soft-delete filter (WHERE deleted_at IS NULL) |
| `created_at` | ORDER BY created_at DESC |

### 8.3 SQL Queries — Exact or Equivalent from Source

#### 8.3.1 Get Jobs (Main Query)
```sql
SELECT *
FROM jobs
WHERE company_id = ?
  AND deleted_at IS NULL
  AND is_active = ?       -- only if status filter is active/inactive
  AND title LIKE ?         -- only if search param present
ORDER BY created_at DESC
```

#### 8.3.2 Active Jobs Count
```sql
SELECT COUNT(*) AS count
FROM jobs
WHERE company_id = ?
  AND is_active = 1
  AND deleted_at IS NULL
```

#### 8.3.3 Inactive Jobs Count
```sql
SELECT COUNT(*) AS count
FROM jobs
WHERE company_id = ?
  AND is_active = 0
  AND deleted_at IS NULL
```

#### 8.3.4 Invitation Aggregation
```sql
SELECT
  job_id,
  status,
  COUNT(*) AS count
FROM invitations
WHERE job_id IN (?)
GROUP BY job_id, status
```

#### 8.3.5 Create Job — Duplicate Check
```sql
SELECT id FROM jobs
WHERE company_id = ?
  AND title = ?
  AND deleted_at IS NULL
```

#### 8.3.6 Create Job — Insert
```sql
INSERT INTO jobs (unique_id, slug, company_id, title, is_active)
VALUES (?, ?, ?, ?, 0)
```

#### 8.3.7 Create Job — Retrieve Created
```sql
SELECT * FROM jobs WHERE id = ?
```

#### 8.3.8 Update Job Status — Get Job
```sql
SELECT * FROM jobs
WHERE company_id = ?
  AND deleted_at IS NULL
  AND unique_id = ?
```

#### 8.3.9 Update Job Status — Question Count Check (only when activating)
```sql
SELECT COUNT(*) as total
FROM job_questions
WHERE job_id = ?
```

#### 8.3.10 Update Job Status — Toggle
```sql
UPDATE jobs
SET is_active = NOT is_active
WHERE unique_id = ? AND company_id = ?
```

#### 8.3.11 Company Lookup (in formatJob)
```sql
SELECT id, first_name, last_name, organization_name, email
FROM companies
WHERE id = ?
LIMIT 1
```

### 8.4 Key Data Protections
- **Soft delete**: Jobs are never hard-deleted on this page. The `deleted_at` column is used for soft deletion; all queries filter `WHERE deleted_at IS NULL`
- **Company ownership**: Every query includes `WHERE company_id = ?` to enforce multi-tenant data isolation
- **No JOINs** in main jobs query — invitation counts are fetched separately and merged in application code
- **No transactions** used for create or toggle-status (only used in `updateJob` for the edit page)

---

## 9. AUTHENTICATION AND AUTHORIZATION

### 9.1 Authentication Flow
1. Frontend uses **NextAuth.js** session management
2. `baseRTK.ts` `getAccessToken()` retrieves the access token from the NextAuth session
3. The token is attached as `Authorization: Bearer {token}` header on every API request
4. Token is cached in-memory for 30 seconds to reduce `getSession()` calls

### 9.2 Backend Authentication (authenticateCompany Middleware)
1. Extracts `Authorization` header
2. Validates it starts with `Bearer ` — returns 401 if not
3. Extracts token string
4. Verifies JWT using `app.jwt.verify(token)` (fastify-jwt)
5. Looks up user in `companies` table: `app.authService.getUserById(decoded.id)`
6. If user not found → 401
7. Sets `req.user = company` (company object with id, organization_name, first_name, last_name, email, phone_number, country)
8. Any exception → 401

### 9.3 Authorization (Ownership Checks)
- The `companyId` is extracted exclusively from `req.user.id` (the authenticated company's ID)
- Every database query includes `WHERE company_id = ?` using this value
- This ensures Company A can **never** access Company B's jobs, invitations, or any related data
- There is no role-based access control (RBAC) beyond the company ownership check — all authenticated company users have full access to their company's jobs

---

## 10. VALIDATIONS AND SECURITY

### 10.1 Frontend Validations

| Field | Validation | Implementation |
|---|---|---|
| Job Title (create) | Required | react-hook-form `required: "Job title is required"` |
| Search Text | Required on submit | Local state `searchError` checked before pushing URL |

### 10.2 Backend Validations

| Validation | Location | Error Response |
|---|---|---|
| Title is required (non-null, non-empty after trim) | Controller `createJob` | 400: `{ message: "Title is required" }` |
| Duplicate title for same company | Service `createJob` | 400: `{ message: "Job with this title already exists" }` |
| Job must have at least one question before activating | Service `updateJobStatus` | 400: `{ message: "Job must have at least one question before activating" }` |
| Job must belong to company | All queries (WHERE company_id = ?) | 404: `{ message: "Job not found" }` |

### 10.3 Authorization / Security Checks
- JWT token verification on every request (authenticateCompany middleware)
- Company ID from token, not from client request body — prevents ID spoofing
- All queries scoped to `company_id`
- Soft delete filtering (`deleted_at IS NULL`) prevents accessing deleted records
- Dialog outside-click prevention (`onInteractOutside` prevented) ensures intentional user action
- No direct user input used in SQL (parameterised queries prevent SQL injection)

### 10.4 Data Integrity Protections
- `unique_id` generated using `generateSafeUniqueID()` which checks for collisions before returning
- Slug generated server-side
- Job status toggled using `NOT is_active` (atomic toggle) rather than setting an explicit value
- The `is_active` field is always set to `0` (inactive) on creation, requiring explicit activation after questions are added

---

## 11. RTK QUERY / STATE MANAGEMENT

### 11.1 Query Hooks Used on This Page

| Hook | Source | Usage |
|---|---|---|
| `useGetJobsQuery` | `services/job.ts` | Fetch job list with optional status/search filters |
| `useCreateJobMutation` | `services/job.ts` | Create new job with title |
| `useUpdateJobStatusMutation` | `services/job.ts` | Toggle job active/inactive status |

### 11.2 Cache Behaviour

- **Tag Types**: `["Jobs", "Invitations"]` defined in `baseRTK.ts`
- **getJobs providesTags**: Each job tagged individually (`{ type: "Jobs", id: job.id }`) + list tag (`{ type: "Jobs", id: "LIST" }`)
- **createJob invalidatesTags**: `[{ type: "Jobs", id: "LIST" }]` — causes full list refetch
- **updateJobStatus invalidatesTags**: `[{ type: "Jobs", id: "LIST" }]` — causes full list refetch
- Additionally, `JobsPage.tsx` manually calls `refetch()` after status change

### 11.3 URL / Query Parameter State
- `status` query parameter: controls active/inactive tab (default "active")
- `search` query parameter: filters jobs by title
- Both are read via `useSearchParams()` from Next.js navigation
- Tab change and search update the URL via `router.push()`
- `useEffect` syncs URL params back to local state (`jobTabType`, `searchText`)

### 11.4 Local React State

| State Variable | Type | Purpose |
|---|---|---|
| `searchText` | `string` | Controlled value of search input |
| `searchError` | `boolean` | Flag for empty search validation |
| `jobTabType` | `string` | Current tab value ("active"/"inactive") |
| `isJobCreateModalOpen` | `boolean` | Create job dialog visibility |
| `isJobStatusChangeModalOpen` | `boolean` | Status change confirmation dialog visibility |
| `selectedJob` | `{ job: JobProps\|null, type: string }` | Job being toggled + action type ("open"/"close") |

---

## 12. LOADING, ERROR AND EMPTY STATES

### 12.1 Loading State
- **Initial page load**: `<Suspense fallback={<Loader isFull={true} />}>` wraps the entire page — shows a full-screen overlay loader with an SVG spinner and "Loading..." text
- **Jobs list loading**: When `jobListLoading` is true, a `<Loader />` component (non-full variant) is shown inside the tabs container. Tabs are disabled during loading (`disabled={jobListLoading}`)
- **Create job loading**: Submit button text changes to "Creating..." and button is disabled (`disabled={createJobLoading}`)
- **Status change loading**: Confirm button text changes to "Opening..." or "Closing..." and button is disabled (`disabled={isUpdateJobStatusLoading}`)

### 12.2 Error State
- **Create job error**: `catch (err)` shows `toast.error(err.message)` — displays the error message from the API (e.g., "Job with this title already exists") or a generic message
- **Status change error**: `catch (err)` shows `toast.error(err?.data?.message || err?.message)` — displays API error or generic message. Dialog stays open so user can retry.
- **Jobs fetch error**: Handled by RTK Query internally — the `isError` flag from `useGetJobsQuery` is **NOT explicitly handled** in the component. If the query fails, `jobList` will be undefined and the component will show the empty state (`<NotFound />`).

### 12.3 Empty State
- When `jobList?.data?.jobs` is empty or has zero length, `<NotFound />` is rendered
- Default message: "Data not found"
- Visual: Double circle border (outer solid, inner dashed), centred `SearchX` icon from lucide-react
- This is the same for both active and inactive tabs

### 12.4 Mutation Success State
- **Create job**: Success toast with server message, auto-redirect to edit page
- **Status change**: Success toast with server message ("Job activated successfully" / "Job deactivated successfully"), dialog closes

### 12.5 Mutation Error State
- Error toast displayed with error message
- Dialog remains open (user can retry or cancel)

---

## 13. RESPONSIVE DESIGN AND UI INTERACTIONS

### 13.1 Layout Breakpoints (from Tailwind Classes)

| Breakpoint | Layout Behaviour |
|---|---|
| **Mobile** (default) | Header + controls stacked vertically (`flex-col`). Create button shows icon only (text hidden). Job cards: details stacked, counts in 4-column grid, actions at bottom-right |
| **sm** (≥640px) | Tab/controls flex row possible. Job card details inline. Counts + actions in row |
| **lg** (≥1024px) | Header padding increases (`py-6`). "Create" text visible on button. Job card: left info + right stats side-by-side with left border separator |

### 13.2 Tailwind Responsive Classes Used
- `py-5 lg:py-6` — section vertical padding
- `flex-col sm:flex-row` — header controls direction
- `hidden lg:block` — "Create" text visibility
- `flex-col lg:flex-row lg:items-center` — job card layout
- `border-t lg:border-t-0 lg:border-l` — job card right-section separator
- `hidden sm:block` — vertical separator between counts and action buttons
- `sm:max-w-125` — dialog width
- `md:min-w-60` — search input minimum width

### 13.3 Hover Effects (from JobCard)
- Card: `transition-[border-color,background-color] duration-300 hover:border-white/15 hover:bg-[#15202a]`
- Title link: `hover:text-slate-200`
- Stat boxes: `hover:border-white/15 hover:bg-white/4`
- Tab triggers: `hover:text-primary`

### 13.4 Dialog Behaviour
- Create Job dialog: `onInteractOutside` prevented (cannot dismiss by clicking backdrop)
- Change Status dialog: `onInteractOutside` prevented
- Both dialogs use Radix UI Dialog primitives

### 13.5 Tab Interaction
- Clicking a tab updates the URL query parameter (no client-side state-only switching)
- Tabs disabled while loading
- Active tab styled with primary colour bottom border

### 13.6 Search Interaction
- Submit on form submission (Enter key or search icon click)
- Clear button (×) visible only when text is non-empty
- Clear resets search text and URL
- Validation error shown inline below search input

### 13.7 Animation
- No explicit animation libraries used on this page beyond CSS transitions on hover states
- Toast notifications use react-toastify which has built-in animations

---

## 14. USER WORKFLOW

### 14.1 Complete Verified Workflow

```
1. Company user logs in
       ↓
2. Lands on Dashboard (/company/dashboard)
       ↓
3. Navigates to Jobs page (/company/jobs)
       ↓
4. Views list of jobs (default: Active tab)
       ↓
5. [Optional] Switches to Inactive tab to view inactive jobs
       ↓
6. [Optional] Searches jobs by title
       ↓
7. [Branch A] Creates a new job:
   a. Clicks "Create" button
   b. Enters job title in modal
   c. Submits → Job created (status: inactive, is_active=0)
   d. Auto-redirected to /company/jobs/{unique_id}/edit
   e. Configures description, employment type, work mode, experience, location, openings, theme
   f. Adds interview questions (minimum 1 required)
   g. [Can return to jobs list]
       ↓
8. [Branch B] Activates an inactive job:
   a. Clicks checkmark icon on inactive job card
   b. Confirms in dialog "Open This Job"
   c. System validates: at least 1 question exists
   d. Job becomes active (is_active=1)
       ↓
9. [Branch C] Deactivates an active job:
   a. Clicks X-circle icon on active job card
   b. Confirms in dialog "Close This Job"
   c. Job becomes inactive (is_active=0)
       ↓
10. [Branch D] Views invitation stats:
    a. Clicks any count stat on job card
    b. Navigates to /company/jobs/{jobId}/invites?status={status}
       (Invites page — NOT in scope of this analysis)
       ↓
11. [Branch E] Edits a job:
    a. Clicks job title or edit icon
    b. Navigates to /company/jobs/{jobId}/edit
       (Edit page — NOT in scope of this analysis)
```

---

## 15. FIGURE / SCREENSHOT RECOMMENDATIONS

| Figure # | Screenshot Description | Feature Demonstrated | Academic Value |
|---|---|---|---|
| Fig 1 | Full Jobs page — Active tab with multiple job cards | Complete page layout, active jobs listing, invitation stat counts, action buttons | Shows primary interface of the job management module |
| Fig 2 | Jobs page — Inactive tab with job card showing "Inactive" badge | Inactive job state, badge display, tab switching | Demonstrates job lifecycle states |
| Fig 3 | Create Job dialog with form validation error ("Job title is required") | Form validation, modal design | Shows frontend validation implementation |
| Fig 4 | Create Job success — toast notification visible | Success feedback mechanism | Demonstrates user feedback patterns |
| Fig 5 | Change Status confirmation dialog (activate) | Confirmation dialog for destructive actions | Shows UX pattern for irreversible actions |
| Fig 6 | Change Status confirmation dialog (deactivate) with destructive styling | Destructive action confirmation, visual differentiation | Demonstrates action-type-appropriate UI design |
| Fig 7 | Search functionality — search bar with text and results filtered | Search/filter feature | Shows data filtering capability |
| Fig 8 | Empty state — "Data not found" display | Empty state handling | Demonstrates edge case UI handling |
| Fig 9 | Loading state — Loader component | Loading state during API fetch | Shows async state management |

---

## 16. REPORT-WORTHY TECHNICAL POINTS

### 16.1 Chapter 1 — Introduction
- The Company Jobs Management module is the core recruiter-facing interface in the AI Interview platform
- It follows a **two-step job creation pattern**: lightweight creation (title only) followed by detailed configuration
- Jobs have a binary lifecycle state: **active** (visible to candidates/receiving invitations) and **inactive** (draft/hidden)
- This design separates the concern of "job existence" from "job publication readiness"

### 16.2 Chapter 3 — Research Objectives and Methodology
- The platform uses **Next.js App Router** with React Server Components for the page shell and client components for interactive features
- State management uses **RTK Query** for server-state caching and automatic cache invalidation
- Backend uses **Fastify** (Node.js) with a plugin-based architecture for middleware, JWT, and database
- Data isolation is enforced at the database query level through **mandatory company_id filtering**
- The system implements **optimistic cache invalidation** using RTK Query tags — mutations automatically invalidate the list cache

### 16.3 Chapter 4 — Data Analysis, Results and Interpretation
- Job invitation statistics are computed server-side through **SQL aggregation** (GROUP BY on status) rather than client-side computation
- The backend performs **three parallel database queries** (jobs list, active count, inactive count) using `Promise.all` for performance
- Invitation status codes are **mapped to four display categories** through a server-side switch statement, creating a simplified view of the 7-state invitation lifecycle
- The search functionality is a simple **LIKE-based text search** on job titles only
- The activation gate (minimum 1 question) is enforced as a **business rule validation** in the service layer, not a database constraint

### 16.4 Chapter 5 — Findings and Conclusion
- The two-step job creation process reduces initial friction for recruiters while ensuring completeness before publication
- The dual-count display (separate COUNT queries for active/inactive) provides accurate tab counts even when search filters are active
- The soft-delete pattern ensures **data recoverability** and **referential integrity** — deleted jobs maintain their invitation records
- The absence of pagination is a notable limitation for companies with large numbers of job postings
- The system successfully implements **multi-tenant data isolation** through consistent server-side ownership filtering

### 16.5 Recommendations
- Implement **pagination** for the jobs list to handle scale (the backend has commented-out pagination code ready to activate)
- Add **sorting controls** (by date, title, status) to give users more control over the job list view
- Add **additional filters** (by employment type, work mode, location) using the already-existing database columns
- Implement **loading skeletons** instead of a generic loader for better perceived performance
- Add **explicit error state UI** for when the jobs API fails (currently falls through to empty state)
- Consider **bulk actions** (activate/deactivate multiple jobs) for power users

### 16.6 Limitations
- No pagination — all jobs are loaded at once
- No user-configurable sorting
- No advanced filtering beyond status and title search
- Error state for API failures is not explicitly handled in the UI (shows empty state instead of error message)
- No delete job functionality exposed on this page (exists in backend but not wired to UI)
- Search is limited to job title only (not description or other fields)
- The create-job form accepts only a title; all other fields must be configured on a separate page

---

## 17. VERIFIED ACADEMIC DESCRIPTION

The Company Jobs Management page serves as the central hub for recruiters and employers to oversee their job postings within the AI Interview platform. Accessible via the route `/company/jobs`, this page requires authentication through a JSON Web Token (JWT)-based system, where the company's identity is verified by the Fastify backend middleware before any data is served.

The user interface is organized around a tabbed navigation system that separates jobs into "Active" and "Inactive" categories. Each tab displays a real-time count of jobs in that state, derived from dedicated database count queries. A search bar positioned adjacent to the tabs allows recruiters to filter jobs by title using SQL LIKE pattern matching. A prominent "Create" button opens a modal dialog for initiating new job postings.

Job information is presented through a card-based layout. Each job card displays the job title as a navigable link to the detailed edit page, along with metadata fields including employment type (Full Time, Part Time, Contract, Internship, Temporary, Freelance), work mode (Remote, Hybrid, On-site), location, experience range, and number of openings. A distinctive four-statistic summary grid shows aggregated invitation counts categorised as Invited, Ready for Review, Shortlisted, and Closed — each stat box linking to the filtered invitations view for that job.

The job creation process follows an intentional two-phase design. The initial creation requires only a job title, which persists the job with an inactive status (`is_active = 0`). Upon successful creation, the user is immediately redirected to the job edit page where comprehensive configuration — including description, employment details, theme selection, and interview questions — can be completed. This design minimises initial friction while enforcing completeness before publication.

Job activation is governed by a critical business rule: a job must contain at least one interview question before it can be activated. This validation is executed at the service layer during the status toggle operation. The activation and deactivation of jobs are performed through a dedicated toggle endpoint that atomically inverts the `is_active` boolean field, protected by a confirmation dialog on the frontend to prevent accidental status changes.

All data access is scoped to the authenticated company through mandatory `company_id` filtering in every database query. The backend implements soft deletion (`deleted_at` timestamp) rather than physical deletion, preserving referential integrity with related invitation records. The system uses parameterised SQL queries throughout, preventing SQL injection vulnerabilities.

The technical implementation leverages Next.js App Router with client-side interactivity, RTK Query for server-state management with automatic cache invalidation on mutations, react-hook-form for form validation, and Fastify on the backend with a modular plugin architecture. The invitation statistics are computed through SQL aggregation (GROUP BY on invitation status) and mapped to simplified categories server-side, reducing client-side processing and network payload.

---

## 18. SOURCE CODE REFERENCE INDEX

| Component | File Path | Relevant Lines | Purpose |
|---|---|---|---|
| Jobs Main Page (Server) | `apps/frontend/src/app/(app)/company/jobs/page.tsx` | 1–13 | Next.js route entry point, Suspense wrapper |
| Jobs Page (Client) | `apps/frontend/src/app/(app)/company/jobs/JobsPage.tsx` | 1–374 | Core page component: tabs, search, create, status toggle |
| Job Card | `apps/frontend/src/components/templates/frontend/job/JobCard.tsx` | 1–206 | Individual job display card with stats and actions |
| RTK Query — Job API | `apps/frontend/src/services/job.ts` | 1–84 | API endpoint definitions, hooks, cache tags |
| Base RTK API | `apps/frontend/src/services/baseRTK.ts` | 1–49 | Base query setup, auth header injection, tag types |
| Job Types | `apps/frontend/src/types/job.ts` | 1–93 | TypeScript interfaces: JobProps, JobWithInvitationCountProps, JobResponse, etc. |
| Common Types | `apps/frontend/src/types/common.ts` | 245–271 | ApiResponse generic type |
| Company Types | `apps/frontend/src/types/company.ts` | 1–26 | Company interface |
| Theme Types | `apps/frontend/src/types/theme.ts` | 1–9 | ThemeProps interface |
| Constants | `apps/frontend/src/utils/constant.ts` | 1–34 | EmploymentTypeList, WorkModeList, InvitationStatus |
| Loader | `apps/frontend/src/components/ui/loader.tsx` | 1–62 | Loading spinner component (full + inline variants) |
| Not Found | `apps/frontend/src/components/ui/not-found.tsx` | 1–33 | Empty state component |
| Job Routes (Backend) | `apps/backend/routes/job.routes.js` | 1–38 | Fastify route definitions for /jobs |
| Routes Index | `apps/backend/routes/index.js` | 1–17 | Route registration with /jobs prefix |
| Job Controller | `apps/backend/controllers/job.controller.js` | 1–85 | Request handlers: createJob, getJobs, updateJobStatus |
| Job Service | `apps/backend/services/job.service.js` | 1–440 | Business logic, SQL queries, validation, invitation aggregation |
| Auth Service | `apps/backend/services/auth.service.js` | 96–100 | getUserById (used by auth middleware) |
| Auth Middleware | `apps/backend/plugins/middleware.js` | 27–48 | authenticateCompany — JWT verification + user lookup |

---

## VERIFIED FEATURES

The following features are **definitively implemented** and verified from source code:

1. **Tab-based job listing** — Active and Inactive tabs with real-time counts
2. **Search by job title** — LIKE-based search with URL query parameter persistence
3. **Create job** — Title-only creation via modal dialog with form validation
4. **Duplicate title detection** — Backend check prevents same company from creating jobs with identical titles
5. **Auto-redirect to edit page** — After job creation, user is sent to detailed edit page
6. **Job activation with minimum question check** — Job cannot be activated without at least one interview question
7. **Job deactivation** — Active jobs can be made inactive
8. **Confirmation dialog for status changes** — Separate dialog with contextual button styling (default for activate, destructive for deactivate)
9. **Invitation statistics per job** — Four stat categories (Invited, Ready for Review, Shortlisted, Closed) with clickable links to filtered invites
10. **Job metadata display** — Employment type, work mode, location, experience range, openings
11. **Soft delete enforcement** — All queries filter `WHERE deleted_at IS NULL`
12. **Multi-tenant data isolation** — All queries scoped to `company_id`
13. **JWT authentication** — Bearer token verified on every API request
14. **RTK Query caching** — Tag-based cache invalidation on create and status toggle
15. **URL-based state management** — Status and search filters stored in URL query parameters
16. **Loading states** — Full-screen loader (Suspense fallback), inline loader (jobs loading), button text changes (mutations)
17. **Empty state** — "Data not found" display when no jobs match
18. **Toast notifications** — Success and error feedback via react-toastify

## NOT IMPLEMENTED / NOT VERIFIED

The following features are **not implemented** or **cannot be verified** from the source code:

1. **Pagination** — Commented out in backend service; all jobs returned in one response
2. **Sorting by user selection** — Only `ORDER BY created_at DESC` is hardcoded
3. **Advanced filtering** — No filter by employment type, work mode, location, date range, or theme (commented out in code)
4. **Delete job from this page** — Delete endpoint exists in backend but no UI control on the jobs list page
5. **Bulk actions** — No multi-select or bulk status change
6. **Job duplication/cloning** — No clone functionality
7. **Export jobs list** — No export to CSV/Excel
8. **Job view count / analytics** — No view statistics on job cards
9. **Drag-and-drop reordering** — No custom ordering
10. **Inline editing** — No inline edit capability; all edits redirect to separate edit page
11. **Job expiry dates** — Jobs do not have an expiry/auto-close mechanism
12. **Explicit error state UI for failed API calls** — Falls through to empty state display