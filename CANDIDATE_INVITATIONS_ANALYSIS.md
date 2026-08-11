# CANDIDATE INVITATIONS / MANAGE CANDIDATES — COMPREHENSIVE ANALYSIS

> **AI Interview Builder — MCA Academic Project Report**
> Analysis based on verified source code only. No functionality is assumed or invented.

---

## 1. PAGE OVERVIEW

| Attribute | Detail |
|---|---|
| **Page name** | Job Invites (Manage Candidates for a specific job) |
| **Route** | `/company/jobs/[job_id]/invites` |
| **Dynamic route parameters** | `job_id` — the `unique_id` (string) of the job |
| **Frontend files** | `apps/frontend/src/app/(app)/company/jobs/[job_id]/invites/page.tsx` (wrapper with Suspense), `apps/frontend/src/app/(app)/company/jobs/[job_id]/invites/JobInvitePage.tsx` (main component) |
| **Main components** | `JobInvitePage` (default export from `JobInvitePage.tsx`) |
| **Supporting components** | `CandidateCard` (`apps/frontend/src/components/templates/frontend/job/CandidateCard.tsx`), `InviteCandidateForm` (`apps/frontend/src/components/templates/frontend/job/InviteCandidateForm.tsx`), `Loader`, `Tabs`, `Dialog`, `Button`, `Input`, `Badge`, `Tooltip` |
| **Target user** | Authenticated company user (employer/recruiter) |
| **Authentication requirement** | Yes — NextAuth session with JWT access token, verified by `authenticateCompany` Fastify middleware |
| **Authorization / company ownership** | All backend queries filter by `company_id` extracted from the JWT token (`req.user.id`). The company can only see and manage invitations belonging to their own company. |
| **Purpose** | View, invite, search, filter, and manage candidates for a specific job. Track invitation statuses and take actions (shortlist, reject, cancel, move to review). |
| **How the user reaches this page from the Jobs page** | On the Jobs page (`/company/jobs`), each `JobCard` displays four invitation-count badges (Invited, Review, Shortlist, Closed). Clicking any badge navigates to `/company/jobs/{job_unique_id}/invites?status={status}`. |

### Additional Related Page: Company-Wide Candidates

| Attribute | Detail |
|---|---|
| **Page name** | Candidates (all candidates across all jobs) |
| **Route** | `/company/candidates` |
| **Frontend files** | `apps/frontend/src/app/(app)/company/candidates/page.tsx`, `apps/frontend/src/app/(app)/company/candidates/CandidatesPage.tsx` |
| **Purpose** | View and manage all candidates across all jobs for the company. Includes a job-select dropdown in the invite form. |

---

## 2. COMPLETE USER INTERFACE

### 2.1 Page Header

- **Job title**: Displayed as `<h1>` — `{jobData?.data?.title || "Job invites"}`. Fetched via `useGetJobByIdQuery(params?.job_id)`.
- **Edit button**: A small outline button with a pen icon (`<FaPen />`) linking to `/company/jobs/{job_id}/edit`.
- **Subtitle**: "Invite candidates, track interview status, and take action." in `text-slate-400`.
- **Count display**: Right-aligned mono text showing `{filteredInvitations.length} shown`.

### 2.2 Tabs / Status Filters

Four tabs implemented as Radix UI Tabs:

| Tab | Value | Status IDs | Label in UI |
|---|---|---|---|
| Invited | `invited` | `1,2` | Invited (N) |
| Ready for Review | `ready_for_review` | `3` | Ready for Review (N) |
| Shortlisted | `shortlisted` | `4` | Shortlisted (N) |
| Closed | `closed` | `5,6,7` | Closed (N) |

- Each tab shows a count badge from the API response (`invitedCount`, `readyForReviewCount`, `shortlistedCount`, `closedCount`).
- Tab change updates the URL query parameter `?status={tabValue}` via `router.push()`.
- The active tab is determined from `searchParams.get("status")`, defaulting to `"invited"`.

### 2.3 Search

- **Input field**: Text input with placeholder "Search candidates".
- **Implementation**: Client-side filtering on the already-fetched invitation list. The search matches against `first_name`, `last_name`, `email`, `phone_number`, `country_dial` joined as a single lowercase string.
- **URL query parameter**: `?search={query}`.
- **Search submit**: Form `onSubmit` updates the URL with `router.replace()`.
- **Clear button**: Appears when `searchText` is non-empty; clears the search parameter from the URL.

### 2.4 Invite Candidate Button / Form

- **Button**: Visible only on the "Invited" tab when `hasInvitedCandidates` is true. Toggles between "Invite" (with `<FaPlus />`) and "Hide form" (with `<FaTimes />`).
- **Invite form**: Always shown when there are no invited candidates (`!hasInvitedCandidates`). Otherwise toggled by the button.
- **Form fields** (in grid layout):
  - Email (required, validated with regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`)
  - First Name (required, disabled if existing candidate found)
  - Last Name (required, disabled if existing candidate found)
  - Phone Code (required, ReactSelect dropdown of country codes from `useGetCountriesQuery`)
  - Phone Number (required, validated with regex `/^[0-9]{6,15}$/`)
- **Email lookup**: On blur of the email field, calls `useLazyLookupCandidateByEmailQuery` to check if a candidate account exists. If found, auto-fills name and phone fields and disables them. Shows a tooltip with lookup status message.
- **Submit**: Calls `onInviteSubmit` → `createInvitation` mutation.
- **Form reset**: `inviteFormKey` is incremented after successful submission to force React to re-mount the form component with fresh state.

### 2.5 Candidate Cards

Each invitation is rendered as a `CandidateCard` component. The card displays:

- **Candidate name**: `{first_name} {last_name}`. If the candidate has completed the interview (status 3 or 4), the name is a link to `/company/jobs/{jobId}/interviews/{unique_id}`.
- **Status badge**: Colored badge with status label (see Section 4).
- **Email**: With mail icon.
- **Phone**: With phone icon, formatted as `+{country_dial} {phone_number}`.
- **Invited date**: Formatted as DD Mon YYYY.
- **Last updated date**: Formatted as DD Mon YYYY.
- **Invite link** (only on "Invited" tab, status 1 or 2, not expired): Copyable URL `{NEXT_PUBLIC_WEBSITE_URL}/candidate/interviews/{unique_id}`. Clicking copies to clipboard with a toast notification.
- **Action buttons** (varies by status):
  - Status 1 or 2 (Invited/Interview Started), not expired: Cancel button (trash icon) → opens delete confirmation dialog.
  - Status 3 (Interview Completed): Shortlist button (award icon), Reject button (ban icon).
  - Status 4 (Shortlisted): Move back to review button (arrow back icon), Reject button.
  - Status 5, 6, 7 (Closed): No action buttons.
- **Expired state**: If status is 1 or 2 and `expiry_date` is in the past, the card is visually muted (reduced opacity) and the badge shows "Expired" (status 6).

### 2.6 Empty State

When `filteredInvitations.length === 0`:
- On the "Invited" tab with the invite form visible: nothing is shown (the form is the content).
- On the "Invited" tab without the form: `<EmptyState />` component renders a dashed-border box with "No candidates found" and "Try another status filter or clear your search."
- On other tabs: Same `<EmptyState />` component.

### 2.7 Loading State

- When `isInvitationListLoading` is true: A full `<Loader />` component is displayed instead of the tab content.

### 2.8 Modals / Dialogs

**Cancel Invitation Dialog** (`isDeleteModalOpen`):
- Title: "Cancel Invitation"
- Description: "Are you sure you want to cancel this invitation for {name}?"
- Shows candidate name and email.
- Buttons: "Cancel invite" (destructive, with loading state "Cancelling...") and "Close".
- On confirm: Calls `deleteInvitation` mutation, refetches invitations, shows success toast.

**Status Change Dialog** (`isStatusModalOpen`):
- Title varies: "Move To Review Candidate", "Shortlist Candidate", or "Reject Candidate".
- Description: Confirmation message.
- Shows candidate name and email.
- Buttons: Action button (with loading state) and "Close".
- On confirm: Calls `updateInvitationStatus` mutation with the appropriate status code (3, 4, or 5).

### 2.9 Toast Notifications

Uses `react-toastify`:
- Success: Green toast with `res.message` from API.
- Error: Red toast with error message from API or fallback "Something went wrong!".

### 2.10 Responsive / Mobile Behaviour

- The header section stacks vertically on small screens (`flex-col`) and horizontally on `sm:` breakpoint and above.
- The tabs list is horizontally scrollable (`overflow-auto`) on all screen sizes.
- The search + invite button area stacks vertically on mobile, side-by-side on `sm:` and above.
- The invite form uses a CSS grid: 1 column on mobile, 2 columns on `sm:`, 3 on `lg:`, 6 on `xl:`.
- Candidate cards use `flex-col` on mobile and `xl:flex-row` on extra-large screens.

---

## 3. CANDIDATE INVITATION WORKFLOW

### 3.1 How a Company Invites a Candidate

1. Company user navigates to `/company/jobs/{job_id}/invites`.
2. If no invited candidates exist, the invite form is automatically displayed.
3. If invited candidates exist, the user clicks "Invite" button to show the form.
4. User enters the candidate's **email**.
5. On blur of the email field, the system performs an **email lookup** via `GET /invitation/lookup-candidate?email={email}`:
   - If a candidate account exists with that email, the form auto-fills first name, last name, phone code, and phone number from the candidate's profile. These fields become disabled (read-only).
   - If no candidate account exists, the user must manually fill in all fields.
6. User fills in remaining required fields (or verifies auto-filled data).
7. User clicks "Invite candidate" (or presses Enter).
8. Frontend calls `POST /invitation` with the payload.

### 3.2 Candidate Information Required

| Field | Required | Validation |
|---|---|---|
| `job_id` | Yes (auto-set from URL param) | Must be a valid, active job belonging to the company |
| `email` | Yes | Must match email regex, normalized to lowercase |
| `first_name` | Yes | Required string (auto-filled if candidate exists) |
| `last_name` | Yes | Required string (auto-filled if candidate exists) |
| `phone_code` | Yes | Numeric country code (auto-filled if candidate exists) |
| `phone_number` | Yes | 6-15 digits (auto-filled if candidate exists) |

### 3.3 Invitation Creation (Backend)

1. **Job verification**: Checks that the job exists, belongs to the company, is active (`is_active = 1`), and is not soft-deleted.
2. **Expire old invitations**: Any invitation for this job with status 1 (Invited) and `expiry_date <= NOW()` is set to status 6 (Expired).
3. **Duplicate check**: Checks if an active invitation (status 1, 2, 3, or 4) already exists for this job + email combination. If so, returns 400 error.
4. **Unique ID generation**: Generates a 5-digit unique ID via `generateSafeUniqueID()`.
5. **Expiry date**: Set to 7 days from creation (`new Date() + 7 days`).
6. **Insert**: Creates the invitation with status = 1 (Invited).
7. **Response**: Returns 201 with `{ success: true, message: "Invitation sent successfully!" }`.

### 3.4 After Invitation Is Sent

- The invitation appears in the "Invited" tab with status "Invited" (1).
- The invite link (`{WEBSITE_URL}/candidate/interviews/{unique_id}`) is displayed on the candidate card.
- The company user can copy this link and share it with the candidate via external means (email, messaging, etc.).

### 3.5 Email / Notification Functionality

**NOT IMPLEMENTED / NOT VERIFIED**: The backend `email.templates.js` only contains templates for `verifyEmail` and `resetPassword`. There is **no email template for invitation notifications**. The `mailer.plugin.js` exists but is not invoked during invitation creation. The system relies on the company user manually copying and sharing the invite link.

### 3.6 Expiration / Deadline Handling

- Each invitation is created with an `expiry_date` set to **7 days** from creation.
- When a new invitation is created, the backend automatically expires old invitations (status 1 → status 6) where `expiry_date <= NOW()`.
- On the frontend, `CandidateCard` checks if `expiry_date` is in the past for status 1 or 2 invitations and displays them as "Expired" (badge shows status 6) with muted styling.
- There is **no cron job or scheduled task** for expiration — it happens opportunistically when new invitations are created for the same job.

---

## 4. INVITATION STATUS SYSTEM

### 4.1 Status Values (Verified from Source Code)

| Numeric Value | Label | Defined In | UI Badge Color |
|---|---|---|---|
| 1 | Invited | `CandidateCard.tsx` line 27, `STATUS_LABELS` | Sky blue (`border-sky-500/30 bg-sky-500/10 text-sky-300`) |
| 2 | Interview Started | `CandidateCard.tsx` line 28 | Violet (`border-violet-500/30 bg-violet-500/10 text-violet-300`) |
| 3 | Interview Completed | `CandidateCard.tsx` line 29 | Amber (`border-amber-500/30 bg-amber-500/10 text-amber-300`) |
| 4 | Shortlisted | `CandidateCard.tsx` line 30 | Emerald (`border-emerald-500/30 bg-emerald-500/10 text-emerald-300`) |
| 5 | Rejected | `CandidateCard.tsx` line 31 | Rose (`border-rose-500/30 bg-rose-500/10 text-rose-300`) |
| 6 | Expired | `CandidateCard.tsx` line 32 | Orange (`border-orange-500/30 bg-orange-500/10 text-orange-300`) |
| 7 | Cancelled | `CandidateCard.tsx` line 33 | Muted grey (`border-white/10 bg-white/5 text-slate-400`) |

**Source**: `apps/frontend/src/components/templates/frontend/job/CandidateCard.tsx`, lines 17-44.

### 4.2 Status Groupings (Tab Mapping)

| Tab | Statuses Included | Source |
|---|---|---|
| Invited | 1, 2 | `JobInvitePage.tsx` line 42: `invited: "1,2"` |
| Ready for Review | 3 | `JobInvitePage.tsx` line 43: `ready_for_review: "3"` |
| Shortlisted | 4 | `JobInvitePage.tsx` line 44: `shortlisted: "4"` |
| Closed | 5, 6, 7 | `JobInvitePage.tsx` line 45: `closed: "5,6,7"` |

### 4.3 Status Meanings and Transitions

| Status | Meaning | How Entered | Can Transition To |
|---|---|---|---|
| 1 — Invited | Invitation created, candidate has not started interview | Created via `POST /invitation` (status hardcoded to 1 in INSERT) | 2 (Interview Started), 6 (Expired), 7 (Cancelled) |
| 2 — Interview Started | Candidate has begun the interview | **NOT IMPLEMENTED / NOT VERIFIED** — No backend code sets status to 2. Likely set by candidate interview flow (outside scope). | 3 (Completed), 6 (Expired), 7 (Cancelled) |
| 3 — Interview Completed | Candidate finished the interview, ready for company review | **NOT IMPLEMENTED / NOT VERIFIED** — No backend code in invitation service sets status to 3. Likely set by candidate interview flow. | 4 (Shortlisted), 5 (Rejected) |
| 4 — Shortlisted | Company has shortlisted the candidate | Company manually sets via `PATCH /invitation/update-status/{id}` with `{ status: 4 }` | 3 (Move back to review), 5 (Rejected) |
| 5 — Rejected | Company has rejected the candidate | Company manually sets via `PATCH /invitation/update-status/{id}` with `{ status: 5 }` | 3 (Move back to review — from interview detail page only) |
| 6 — Expired | Invitation passed its 7-day expiry without being acted upon | Backend auto-sets during new invitation creation: `UPDATE invitations SET status = 6 WHERE job_id = ? AND status = 1 AND expiry_date <= NOW()` | Terminal (no further transitions in UI) |
| 7 — Cancelled | Company cancelled the invitation | Company deletes via `DELETE /invitation/{id}` (hard delete, not status change). Also settable via `PATCH /invitation/update-status/{id}` with `{ status: 7 }` from Candidates page. | Terminal (no further transitions in UI) |

**Important note**: The `DELETE /invitation/{id}` endpoint performs a **hard delete** (DELETE FROM invitations), not a status change to 7. However, the Candidates page (`CandidatesPage.tsx`) uses `updateInvitationStatus` with status 7 for cancellation. The JobInvitePage uses `deleteInvitation` (hard delete) for cancellation. This is an **inconsistency** between the two pages.

### 4.4 Terminal Statuses

Statuses 5 (Rejected), 6 (Expired), and 7 (Cancelled) are considered "terminal" — the `isTerminalStatus()` function in `CandidateCard.tsx` (line 60-61) returns true for these. However, status 5 (Rejected) can be moved back to status 3 (Ready for Review) from the interview detail page, making it not truly terminal in all contexts.

---

## 5. SEARCH, FILTERING AND SORTING

### 5.1 Search

| Attribute | Detail |
|---|---|
| **Search field** | Single text input, placeholder "Search candidates" |
| **Implementation** | **Client-side filtering** on the already-fetched invitation array |
| **Search scope** | `first_name`, `last_name`, `email`, `phone_number`, `country_dial` (plus `job_title` and status label on Candidates page) |
| **Matching** | Case-insensitive substring match (`haystack.includes(query)`) |
| **URL parameter** | `?search={query}` |
| **Trigger** | Form submit (Enter key or click search icon) |

### 5.2 Status Filtering

| Attribute | Detail |
|---|---|
| **Implementation** | **Server-side** — status IDs are passed as comma-separated query parameter to the API |
| **URL parameter** | `?status={tabValue}` where tabValue is one of: `invited`, `ready_for_review`, `shortlisted`, `closed` |
| **API parameter** | `?status=1,2` (for invited), `?status=3` (for ready_for_review), etc. |
| **Backend handling** | `status.split(",").map(Number).filter(Boolean)` converts to array, used in SQL `WHERE i.status IN (?, ?, ...)` |

### 5.3 Sorting

- **Server-side**: `ORDER BY i.updated_at DESC` — most recently updated invitations appear first.
- **No client-side sorting**: The UI does not provide sort controls.

### 5.4 Pagination

**NOT IMPLEMENTED**: There is no pagination in the frontend or backend for the invitations list. All matching invitations are returned in a single response.

### 5.5 Database Query Conditions (from `invitation.service.js`)

```sql
-- getInvitations query (lines 198-211)
SELECT i.*, c.name AS country_name, c.dial AS country_dial
FROM invitations i
JOIN jobs j ON i.job_id = j.id
LEFT JOIN countries c ON i.phone_code = c.id
WHERE i.company_id = ?
  AND j.unique_id = ?
  AND i.status IN (?, ?, ...)
ORDER BY i.updated_at DESC
```

```sql
-- Count query (lines 213-224)
SELECT
  SUM(CASE WHEN i.status IN (1,2) THEN 1 ELSE 0 END) AS invitedCount,
  SUM(CASE WHEN i.status = 3 THEN 1 ELSE 0 END) AS readyForReviewCount,
  SUM(CASE WHEN i.status = 4 THEN 1 ELSE 0 END) AS shortlistedCount,
  SUM(CASE WHEN i.status IN (5,6,7) THEN 1 ELSE 0 END) AS closedCount
FROM invitations i
JOIN jobs j ON i.job_id = j.id
WHERE i.company_id = ?
  AND j.unique_id = ?
```

---

## 6. CANDIDATE DATA DISPLAY

### 6.1 Fields Shown on Candidate Card

| Field | Source | UI Display | Purpose |
|---|---|---|---|
| First Name + Last Name | `invitations.first_name`, `invitations.last_name` | `<h6>` heading, linked if interview available | Identify the candidate |
| Email | `invitations.email` | With mail icon | Contact information |
| Phone | `invitations.phone_number` + `invitations.country_dial` | Formatted as `+{dial} {number}`, with phone icon | Contact information |
| Status Badge | `invitations.status` | Colored badge with label | Current invitation/interview status |
| Invited Date | `invitations.created_at` | "Invited: DD Mon YYYY" | When invitation was sent |
| Last Updated | `invitations.updated_at` | "Last updated: DD Mon YYYY" | When status last changed |
| Invite Link | `invitations.unique_id` | Copyable URL (only for status 1, 2, not expired) | Link to share with candidate |
| Job Title | `invitations.job_title` (JOIN from jobs table) | With briefcase icon, linked to job edit (only on Candidates page) | Which job this invitation is for |

### 6.2 Fields in Invitation Type Definition

From `apps/frontend/src/types/invitation.ts`, lines 10-28:

```typescript
export interface Invitation {
  id: number;
  unique_id: string;
  job_id: number;
  company_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_code: number;
  phone_number: string;
  status: number;
  expiry_date: string;
  created_at: string;
  updated_at: string;
  country_name: string;
  country_dial: string;
  job_title?: string;
  job_unique_id?: string;
}
```

---

## 7. INVITATION CREATION API FLOW

### 7.1 End-to-End Request Trace

```
Frontend Component: JobInvitePage.tsx (onInviteSubmit, line 156)
  ↓
RTK Query Hook: useCreateInvitationMutation() (from invitationApi)
  ↓
API Service: apps/frontend/src/services/invitation.ts, line 15-22
  ↓
HTTP Method + Endpoint: POST /invitation
  ↓
Fastify Route: apps/backend/routes/invitation.routes.js, line 6-10
  preHandler: [app.authenticateCompany]
  handler: invitationController.createInvitation
  ↓
Authentication Middleware: apps/backend/plugins/middleware.js, line 27-48
  - Extracts Bearer token from Authorization header
  - Verifies JWT with app.jwt.verify(token)
  - Looks up company via app.authService.getUserById(decoded.id)
  - Sets req.user = company (contains company id, name, email, etc.)
  ↓
Controller: apps/backend/controllers/invitation.controller.js, line 3-67
  - Extracts companyId = Number(req.user.id)
  - Destructures job_id, first_name, last_name, email, phone_code, phone_number from req.body
  - Validates required fields (job_id, email)
  - Normalizes email to lowercase
  - Calls lookupCandidateByEmail to check if candidate account exists
  - If candidate exists, overrides name/phone fields with candidate's profile data
  - Validates detail fields (first_name, last_name, phone_code, phone_number)
  - Calls app.invitationService.createInvitation(companyId, {...})
  ↓
Service: apps/backend/services/invitation.service.js, line 4-106
  - Opens database transaction (app.withTransaction)
  - Verifies job: SELECT id FROM jobs WHERE id = ? AND company_id = ? AND is_active = 1 AND deleted_at IS NULL
  - Expires old invitations: UPDATE invitations SET status = 6 WHERE job_id = ? AND status = 1 AND expiry_date <= NOW()
  - Checks duplicate: SELECT id FROM invitations WHERE job_id = ? AND LOWER(email) = LOWER(?) AND status IN (1,2,3,4)
  - Generates unique_id via generateSafeUniqueID()
  - Sets expiry_date = NOW() + 7 days
  - INSERT INTO invitations (unique_id, job_id, company_id, first_name, last_name, email, phone_code, phone_number, status, expiry_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  - Commits transaction
  ↓
Response: 201 Created
  {
    success: true,
    message: "Invitation sent successfully!",
    data: { candidate_exists: true/false }
  }
  ↓
Frontend Update:
  - inviteFormKey incremented (resets form)
  - setIsInviteFormOpen(false) (hides form if it was toggled)
  - refetchInvitations() (refetches the invitation list)
  - toast.success(res.message)
```

### 7.2 Request/Response Details

| Attribute | Detail |
|---|---|
| **HTTP Method** | POST |
| **Endpoint** | `/invitation` |
| **Request Body** | `{ job_id: number, first_name: string, last_name: string, email: string, phone_code: number, phone_number: string }` |
| **Authentication** | Bearer JWT token in Authorization header |
| **Success Response** | `201 Created` — `{ success: true, message: "Invitation sent successfully!", data: { candidate_exists: boolean } }` |
| **Error Responses** | `400 Bad Request` — Missing fields, duplicate invitation, invalid job; `401 Unauthorized` — Invalid/missing token; `404 Not Found` — Job not found |
| **Cache Invalidation** | `invalidatesTags: [{ type: "Invitations", id: "LIST" }]` — causes all invitation queries to refetch |

---

## 8. CANDIDATE / INVITATION DATABASE INTERACTION

### 8.1 Tables Used

#### Table: `invitations`

| Column | Type (inferred) | Purpose |
|---|---|---|
| `id` | INT (PK, auto-increment) | Primary key |
| `unique_id` | VARCHAR | 5-digit unique identifier for invite link |
| `job_id` | INT (FK → jobs.id) | Associated job |
| `company_id` | INT (FK → companies.id) | Owning company (multi-tenant isolation) |
| `first_name` | VARCHAR | Candidate first name |
| `last_name` | VARCHAR | Candidate last name |
| `email` | VARCHAR | Candidate email |
| `phone_code` | INT (FK → countries.id) | Country phone code |
| `phone_number` | VARCHAR | Phone number |
| `status` | TINYINT | Invitation status (1-7) |
| `expiry_date` | DATETIME | Invitation expiry (created_at + 7 days) |
| `created_at` | DATETIME | Creation timestamp |
| `updated_at` | DATETIME | Last update timestamp |

#### Table: `jobs`

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `unique_id` | Unique job identifier (used in URLs) |
| `company_id` | Owning company |
| `title` | Job title |
| `is_active` | Whether job is active (1/0) |
| `deleted_at` | Soft delete timestamp |

#### Table: `countries`

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `name` | Country name |
| `dial` | Country dial code |

#### Table: `candidates`

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `first_name` | Candidate first name |
| `last_name` | Candidate last name |
| `email` | Candidate email |
| `phone_number` | Candidate phone |
| `country_id` | FK to countries |

#### Table: `invitation_reviews`

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `invite_id` | FK to invitations.id |
| `rating` | Numeric rating (1-5) |
| `review` | Text review |
| `created_at` | Creation timestamp |
| `updated_at` | Last update timestamp |

#### Table: `interview_sessions`

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `unique_id` | Unique session identifier |
| `invitation_id` | FK to invitations.id |
| `status` | Session status |
| `duration_seconds` | Session duration |
| `minimum_questions` | Min questions configured |
| `total_questions` | Total questions asked |
| `total_answered` | Total questions answered |
| `started_at` | Session start time |
| `ends_at` | Session end time |
| `completed_at` | Session completion time |

#### Table: `interview_questions`

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `unique_id` | Unique question identifier |
| `session_id` | FK to interview_sessions.id |
| `sequence_no` | Question order |
| `question_type` | Type of question |
| `question_text` | The question text |
| `difficulty` | Difficulty level |

#### Table: `interview_answers`

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `unique_id` | Unique answer identifier |
| `question_id` | FK to interview_questions.id |
| `session_id` | FK to interview_sessions.id |
| `transcript` | Answer transcript |
| `score` | AI score |
| `quality` | Answer quality |
| `ai_feedback` | AI feedback text |
| `answer_duration_seconds` | Answer duration |

#### Table: `interview_session_media`

| Column | Purpose |
|---|---|
| `session_id` | FK to interview_sessions.id |
| `media_type` | 'camera' or 'screen' |
| `merge_status` | 'pending', 'processing', 'ready', 'failed' |
| `cloudinary_video_url` | Video URL |
| `cloudinary_optimized_video_url` | Optimized video URL |
| `cloudinary_stream_url` | Streaming URL |
| `cloudinary_thumbnail_url` | Thumbnail URL |
| `duration_seconds` | Media duration |
| `error_message` | Error details |

#### Table: `interview_results`

| Column | Purpose |
|---|---|
| `id` | Primary key |
| `session_id` | FK to interview_sessions.id |
| `overall_score` | Overall AI score |
| `technical_score` | Technical score |
| `communication_score` | Communication score |
| `relevance_score` | Relevance score |
| `strengths` | Identified strengths |
| `weaknesses` | Identified weaknesses |
| `summary` | AI-generated summary |
| `recommendation` | 'strong_hire', 'hire', 'consider', 'no_hire' |
| `generated_at` | When AI evaluation was generated |

### 8.2 SQL Queries (Verified from Source Code)

#### SELECT — Get Invitations by Job and Status
```sql
-- invitation.service.js lines 198-211
SELECT i.*, c.name AS country_name, c.dial AS country_dial
FROM invitations i
JOIN jobs j ON i.job_id = j.id
LEFT JOIN countries c ON i.phone_code = c.id
WHERE i.company_id = ?
  AND j.unique_id = ?
  AND i.status IN (?, ?, ...)
ORDER BY i.updated_at DESC
```

#### SELECT — Get Invitation Counts by Status Group
```sql
-- invitation.service.js lines 213-224
SELECT
  SUM(CASE WHEN i.status IN (1,2) THEN 1 ELSE 0 END) AS invitedCount,
  SUM(CASE WHEN i.status = 3 THEN 1 ELSE 0 END) AS readyForReviewCount,
  SUM(CASE WHEN i.status = 4 THEN 1 ELSE 0 END) AS shortlistedCount,
  SUM(CASE WHEN i.status IN (5,6,7) THEN 1 ELSE 0 END) AS closedCount
FROM invitations i
JOIN jobs j ON i.job_id = j.id
WHERE i.company_id = ?
  AND j.unique_id = ?
```

#### SELECT — Verify Job Ownership
```sql
-- invitation.service.js lines 10-21
SELECT id
FROM jobs
WHERE id = ?
  AND company_id = ?
  AND is_active = 1
  AND deleted_at IS NULL
LIMIT 1
```

#### UPDATE — Expire Old Invitations
```sql
-- invitation.service.js lines 30-39
UPDATE invitations
SET status = 6
WHERE job_id = ?
  AND status = 1
  AND expiry_date <= NOW()
```

#### SELECT — Check Duplicate Active Invitation
```sql
-- invitation.service.js lines 42-52
SELECT id
FROM invitations
WHERE job_id = ?
  AND LOWER(email) = LOWER(?)
  AND status IN (1,2,3,4)
LIMIT 1
```

#### INSERT — Create Invitation
```sql
-- invitation.service.js lines 74-102
INSERT INTO invitations (
  unique_id, job_id, company_id, first_name, last_name,
  email, phone_code, phone_number, status, expiry_date
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
```

#### SELECT — Lookup Candidate by Email
```sql
-- invitation.service.js lines 122-137
SELECT
  u.id, u.first_name, u.last_name, u.email,
  u.phone_number, u.country_id,
  c.name AS country_name, c.dial AS country_dial
FROM candidates u
LEFT JOIN countries c ON u.country_id = c.id
WHERE LOWER(u.email) = ?
LIMIT 1
```

#### UPDATE — Sync Invitation Details from Candidate Profile
```sql
-- invitation.service.js lines 175-191
UPDATE invitations
SET
  first_name = COALESCE(?, first_name),
  last_name = COALESCE(?, last_name),
  phone_code = COALESCE(?, phone_code),
  phone_number = COALESCE(?, phone_number)
WHERE LOWER(email) = ?
  AND status IN (1, 2, 3, 4)
```

#### DELETE — Delete Invitation
```sql
-- invitation.service.js lines 300-303
DELETE FROM invitations WHERE id = ? AND company_id = ?
```

#### UPDATE — Update Invitation Status
```sql
-- invitation.service.js lines 325-330
UPDATE invitations
SET status = ?
WHERE id = ? AND company_id = ?
```

#### SELECT — Get Company Candidates (All Jobs)
```sql
-- invitation.service.js lines 248-263
SELECT
  i.*, c.name AS country_name, c.dial AS country_dial,
  j.title AS job_title, j.unique_id AS job_unique_id
FROM invitations i
JOIN jobs j ON i.job_id = j.id
LEFT JOIN countries c ON i.phone_code = c.id
WHERE i.company_id = ?
  AND j.deleted_at IS NULL
  AND i.status IN (?, ?, ...)
ORDER BY i.updated_at DESC
```

---

## 9. INVITATION STATUS TRANSITIONS

### 9.1 Verified Transition Diagram

```
                    ┌──────────────────────────────┐
                    │   Company creates invitation   │
                    │   POST /invitation             │
                    │   (status hardcoded to 1)      │
                    └──────────────┬─────────────────┘
                                   ↓
                         ┌─────────────────┐
                         │  1 — INVITED     │
                         │  (expiry: +7d)   │
                         └────┬───┬────┬────┘
                              │   │    │
              ┌───────────────┘   │    └──────────────────┐
              ↓                   ↓                       ↓
    ┌─────────────────┐  ┌──────────────┐    ┌───────────────────┐
    │ 2 — INTERVIEW    │  │ 6 — EXPIRED  │    │ 7 — CANCELLED     │
    │     STARTED      │  │ (auto:       │    │ (DELETE /invitation│
    │ (set by candidate│  │  expiry_date │    │  /{id} OR PATCH    │
    │  interview flow) │  │  <= NOW())   │    │  status=7)         │
    └────────┬─────────┘  └──────────────┘    └───────────────────┘
             ↓
    ┌─────────────────┐
    │ 3 — INTERVIEW    │
    │     COMPLETED    │
    │ (set by candidate│
    │  interview flow) │
    └────┬───────┬─────┘
         │       │
         ↓       ↓
  ┌──────────┐  ┌──────────────┐
  │ 4 —      │  │ 5 — REJECTED │
  │ SHORTLIST│  │ (company     │
  │ (company │  │  action)     │
  │  action) │  └──────┬───────┘
  └────┬─────┘         │
       │               │
       │    ┌──────────┘
       ↓    ↓
  ┌────────────────────┐
  │ Back to 3 — REVIEW │
  │ (company action    │
  │  from interview    │
  │  detail page)      │
  └────────────────────┘
```

### 9.2 Transition Details

| Transition | Trigger | Backend Operation | Controller Message |
|---|---|---|---|
| None → 1 | Company invites candidate | `POST /invitation` → INSERT with status=1 | "Invitation sent successfully!" |
| 1 → 6 | New invitation created for same job, old one expired | `UPDATE SET status = 6 WHERE expiry_date <= NOW()` | (automatic, no message) |
| 1 → 7 | Company cancels | `DELETE /invitation/{id}` (hard delete) or `PATCH /invitation/update-status/{id}` with status=7 | "Invitation deleted successfully!" or "Invitation cancelled successfully" |
| 1 → 2 | Candidate starts interview | **NOT IN INVITATION SERVICE** — likely set by candidate interview controller | N/A |
| 2 → 3 | Candidate completes interview | **NOT IN INVITATION SERVICE** — likely set by candidate interview controller | N/A |
| 3 → 4 | Company shortlists | `PATCH /invitation/update-status/{id}` with status=4 | "Candidate shortlisted successfully" |
| 3 → 5 | Company rejects | `PATCH /invitation/update-status/{id}` with status=5 | "Candidate rejected successfully" |
| 4 → 3 | Company moves back to review | `PATCH /invitation/update-status/{id}` with status=3 | "Candidate moved to review successfully" |
| 5 → 3 | Company moves back to review (from interview detail) | `PATCH /invitation/update-status/{id}` with status=3 | "Candidate moved to review successfully" |

**Note**: Status 2 (Interview Started) and the transition from 1→2 and 2→3 are **NOT implemented in the invitation service**. These transitions are likely handled by the candidate interview controller (`candidateInterview.controller.js`), which is outside the scope of this analysis.

---

## 10. AUTHENTICATION AND AUTHORIZATION

### 10.1 Authentication Flow

1. **Frontend**: NextAuth.js session management. The `baseRTK.ts` service retrieves the JWT access token from the NextAuth session via `getSession()` and attaches it as `Authorization: Bearer {token}` header to all API requests.
2. **Token caching**: The access token is cached in memory for 30 seconds (`AUTH_CACHE_TTL_MS = 30_000`) to avoid repeated `getSession()` calls.
3. **Backend middleware** (`authenticateCompany` in `apps/backend/plugins/middleware.js`, lines 27-48):
   - Checks for `Authorization` header starting with `Bearer `.
   - Verifies JWT with `app.jwt.verify(token)`.
   - Looks up company via `app.authService.getUserById(decoded.id)`.
   - Sets `req.user = company` (contains `id`, `organization_name`, `first_name`, `last_name`, `email`, etc.).
   - Returns 401 if any step fails.

### 10.2 Authorization / Multi-Tenant Isolation

- **Company ID extraction**: `const companyId = Number(req.user.id)` or `req.user.id` in every controller method.
- **All database queries filter by `company_id`**: Every SELECT, INSERT, UPDATE, and DELETE on invitations includes `WHERE company_id = ?` or sets `company_id` in INSERT.
- **Job ownership verification**: Before creating an invitation, the service verifies the job belongs to the company: `SELECT id FROM jobs WHERE id = ? AND company_id = ? AND is_active = 1 AND deleted_at IS NULL`.
- **Invitation ownership**: Status updates and deletions verify invitation ownership: `SELECT id FROM invitations WHERE id = ? AND company_id = ?`.
- **Candidate lookup**: The candidate lookup (`lookupCandidateByEmail`) does NOT filter by company — it searches the global `candidates` table. This is intentional: it checks if a candidate account exists anywhere in the system to auto-fill their profile data.

### 10.3 Security Mechanisms

| Mechanism | Implemented? | Details |
|---|---|---|
| JWT authentication | Yes | `app.jwt.verify(token)` in middleware |
| Company-scoped data isolation | Yes | All queries include `company_id` filter |
| Parameterized SQL (SQL injection prevention) | Yes | All queries use `?` placeholders with parameter arrays |
| Job ownership check before invite | Yes | Verifies job belongs to company and is active |
| Duplicate invitation prevention | Yes | Checks for existing active invitation for same job+email |
| Rate limiting | **NOT VERIFIED** — `rateLimit.plugin.js` exists but is not referenced in invitation routes |
| Email verification for invitations | **NOT IMPLEMENTED** — No email is sent during invitation creation |

---

## 11. VALIDATION AND SECURITY

### 11.1 Frontend Validation

| Field | Rule | Error Message | Source |
|---|---|---|---|
| Email | Required | "Email is required" | `InviteCandidateForm.tsx` line 221 |
| Email | Regex: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | "Enter a valid email" | `InviteCandidateForm.tsx` lines 222-224 |
| First Name | Required | "First name is required" | `InviteCandidateForm.tsx` line 253 |
| Last Name | Required | "Last name is required" | `InviteCandidateForm.tsx` line 269 |
| Phone Code | Required | "Phone code is required" | `InviteCandidateForm.tsx` line 284 |
| Phone Number | Required | "Phone number is required" | `InviteCandidateForm.tsx` line 309 |
| Phone Number | Regex: `/^[0-9]{6,15}$/` | "Enter valid phone number only" | `InviteCandidateForm.tsx` lines 310-313 |
| Job (Candidates page) | Required | "Job is required" | `InviteCandidateForm.tsx` line 176 |

### 11.2 Backend Validation

| Check | Implementation | Error Response |
|---|---|---|
| Job ID required | Controller checks `!job_id` | 400: "Job is required" |
| Email required | Controller checks `!email?.trim()` | 400: "Email is required" |
| Detail fields required | Controller checks first_name, last_name, phone_code, phone_number | 400: "{fields} are/is required" |
| Job existence + ownership | Service: `SELECT id FROM jobs WHERE id = ? AND company_id = ? AND is_active = 1 AND deleted_at IS NULL` | 404: "Job not found." |
| Duplicate active invitation | Service: `SELECT id FROM invitations WHERE job_id = ? AND LOWER(email) = LOWER(?) AND status IN (1,2,3,4)` | 400: "An active invitation already exists for this candidate." |
| Candidate lookup email format | Service: regex validation on email | 400: "Enter a valid email address" |
| Invitation ownership (delete) | Service: `SELECT id FROM invitations WHERE id = ? AND company_id = ?` | 404: "Invitation not found" |
| Invitation ownership (status update) | Service: `SELECT id FROM invitations WHERE id = ? AND company_id = ?` | 400: "Invitation not found" |
| Status update requires id + status | Service: checks `!id && !status` | 400: "Invitation Id and status is required" |

### 11.3 IMPLEMENTED

- Required field validation (frontend + backend)
- Email format validation (frontend + backend)
- Duplicate invitation prevention (backend)
- Job ownership verification (backend)
- Invitation ownership verification (backend)
- Parameterized SQL queries (backend)
- JWT authentication on all routes (backend)
- Multi-tenant data isolation via company_id (backend)

### 11.4 NOT IMPLEMENTED / NOT VERIFIED

- Rate limiting on invitation endpoints
- Email notification to candidates upon invitation
- Invitation token/link expiration enforcement via scheduled job (only opportunistic on new invite creation)
- CAPTCHA on invitation creation
- Input sanitization beyond parameterized queries
- Candidate email verification before invitation

---

## 12. RTK QUERY / STATE MANAGEMENT

### 12.1 API Service Definition

**File**: `apps/frontend/src/services/invitation.ts`

The `invitationApi` is injected into the `baseApi` from `baseRTK.ts`. Tag type: `"Invitations"`.

### 12.2 Query Hooks

| Hook | Endpoint | Purpose | providesTags |
|---|---|---|---|
| `useGetInvitationsQuery` | `GET /invitation?job_id=&status=` | Fetch invitations for a specific job with status filter | Each invitation by `id` + `{ type: "Invitations", id: "LIST" }` |
| `useGetCompanyCandidatesQuery` | `GET /invitation/candidates?status=` | Fetch all candidates across all jobs | Each invitation by `id` + `{ type: "Invitations", id: "LIST" }` |
| `useLookupCandidateByEmailQuery` | `GET /invitation/lookup-candidate?email=` | Check if candidate account exists | No tags (transient lookup) |
| `useLazyLookupCandidateByEmailQuery` | Same as above | Lazy version, triggered manually on email blur | No tags |
| `useGetAttemptDetailQuery` | `GET /invitation/attempt-detail/{job_unique_id}/{invite_unique_id}` | Fetch full interview attempt details | `{ type: "Invitations", id: "attempt-{job}-{invite}" }` |

### 12.3 Mutation Hooks

| Hook | Endpoint | Purpose | invalidatesTags |
|---|---|---|---|
| `useCreateInvitationMutation` | `POST /invitation` | Create new invitation | `[{ type: "Invitations", id: "LIST" }]` |
| `useDeleteInitationMutation` | `DELETE /invitation/{id}` | Delete invitation | `[{ type: "Invitations", id: "LIST" }]` |
| `useUpdateInitationStatusMutation` | `PATCH /invitation/update-status/{id}` | Update invitation status | `[{ type: "Invitations", id: "LIST" }]` |
| `useSaveReviewMutation` | `PATCH /invitation/save-review` | Save/update review | Manual cache update via `updateQueryData` on `getAttemptDetail` |

### 12.4 Local React State (JobInvitePage)

| State Variable | Type | Purpose |
|---|---|---|
| `searchText` | `string` | Controlled input for search field |
| `isInviteFormOpen` | `boolean` | Toggle invite form visibility |
| `isStatusModalOpen` | `string` | Which status action modal is open ("ready_for_review", "shortlisted", "rejected", or "") |
| `isDeleteModalOpen` | `boolean` | Delete confirmation modal visibility |
| `selectedCandidate` | `Invitation \| null` | Currently selected candidate for modal actions |
| `inviteFormKey` | `number` | Key to force re-mount of InviteCandidateForm after submission |

### 12.5 Refetch Behaviour

- After `createInvitation`: Explicit `refetchInvitations()` is called.
- After `deleteInvitation`: Explicit `refetchInvitations()` is called.
- After `updateInvitationStatus`: Explicit `refetchInvitations()` is called.
- Cache invalidation via `invalidatesTags: [{ type: "Invitations", id: "LIST" }]` also triggers automatic refetch.

### 12.6 Optimistic Updates

**NOT IMPLEMENTED**: No optimistic updates are used. All mutations wait for server response before updating the UI.

---

## 13. LOADING, ERROR AND EMPTY STATES

### 13.1 Loading States

| Scenario | UI Behaviour | Source |
|---|---|---|
| Initial page load (Suspense) | Full-page `<Loader isFull={true} />` | `page.tsx` line 7 |
| Invitation list loading | `<Loader />` component replaces tab content | `JobInvitePage.tsx` line 358 |
| Invitation submission | Button text changes to "Inviting..." and button is disabled | `JobInvitePage.tsx` line 376, `InviteCandidateForm.tsx` line 349 |
| Delete invitation | Button text changes to "Cancelling..." and button is disabled | `JobInvitePage.tsx` line 457 |
| Status update | Button text changes to "Reviewing...", "Shortlisting...", "Rejecting...", or "Updating..." | `JobInvitePage.tsx` lines 517-531 |
| Email lookup | Text "Checking email..." appears below form fields | `InviteCandidateForm.tsx` line 328 |
| Candidates page fetching | List opacity reduced to 60% (`opacity-60`) | `CandidatesPage.tsx` line 358 |

### 13.2 Error States

| Scenario | UI Behaviour |
|---|---|
| API error on create invitation | Red toast with `err?.data?.message \|\| err?.message \|\| err \|\| "Something went wrong!"` |
| API error on delete | Same pattern |
| API error on status update | Same pattern |
| Job ID missing | Toast: "Job id is missing" |
| Invitation ID missing | Toast: "ID not found" or "Invitation id is required" |
| Interview detail not found | Error page with message and "Back to candidates" link |

### 13.3 Empty States

| Scenario | UI Behaviour |
|---|---|
| No invited candidates + form visible | Form is shown, no empty state message |
| No invited candidates + form hidden | `<EmptyState />`: "No candidates found" / "Try another status filter or clear your search." |
| No candidates on other tabs | `<EmptyState />`: Same message |
| No candidates on Candidates page | Empty state with "Add candidate" button |

### 13.4 Success States

| Scenario | UI Behaviour |
|---|---|
| Invitation created | Green toast: `res.message` (e.g., "Invitation sent successfully!"), form resets, list refetches |
| Invitation deleted | Green toast: `res.message`, modal closes, list refetches |
| Status updated | Green toast: `res.message` (e.g., "Candidate shortlisted successfully"), modal closes, list refetches |
| Invite link copied | Green toast: "Copied" |

---

## 14. RESPONSIVE DESIGN

### 14.1 Breakpoint Analysis (Tailwind Classes)

| Breakpoint | Behaviour |
|---|---|
| **Mobile (default)** | Header stacks vertically (`flex-col`), tabs scroll horizontally, search + button stack vertically, candidate cards single column, invite form single column |
| **sm: (640px+)** | Header side-by-side (`sm:flex-row`), search + button side-by-side (`sm:flex-row`), invite form 2-column grid (`sm:grid-cols-2`) |
| **lg: (1024px+)** | Tabs and search row side-by-side (`lg:flex-row`), invite form 3-column grid (`lg:grid-cols-3`) |
| **xl: (1280px+)** | Candidate card content side-by-side (`xl:flex-row`), invite form 6-column grid (`xl:grid-cols-6`) |

### 14.2 Specific Responsive Behaviours

- **Tabs list**: `overflow-auto` with `grow` and `justify-start` — horizontally scrollable on all screens.
- **Search input**: `w-full lg:max-w-sm` — full width on mobile, constrained on desktop.
- **"Invite" button text**: Icon only on mobile, icon + text on desktop (implicit via the button content).
- **Candidate card**: Stacks vertically on mobile/tablet, side-by-side (info left, actions right) on `xl:`.
- **Invite form grid**: 1 col → 2 col (sm) → 3 col (lg) → 6 col (xl).
- **Interview detail page**: Media panels side-by-side on `lg:`, tabbed on mobile.

---

## 15. COMPLETE USER WORKFLOW

### 15.1 Verified Workflow

```
1. Company user logs in
   ↓
2. Lands on Company Dashboard (/company/dashboard)
   ↓
3. Navigates to Jobs page (/company/jobs)
   ↓
4. Views list of active/inactive jobs as JobCards
   - Each JobCard shows 4 invitation count badges:
     Invited | Review | Shortlist | Closed
   ↓
5. Clicks a count badge on a JobCard
   → Navigates to /company/jobs/{job_unique_id}/invites?status={status}
   ↓
6. Job Invites Page loads
   - Fetches job details via GET /job/{job_id}
   - Fetches invitations via GET /invitation?job_id={job_unique_id}&status={status_ids}
   - Displays job title, edit button, tab bar with counts
   ↓
7. User can:
   a) Switch tabs to filter by status (URL updates)
   b) Search candidates (client-side filter, URL updates)
   c) Invite a new candidate (if on "Invited" tab)
   d) View candidate details and copy invite link
   e) Cancel an invitation (status 1 or 2)
   f) Shortlist, reject, or move to review (status 3 or 4)
   ↓
8. Invite a candidate:
   - Click "Invite" button (or form auto-shown if no candidates)
   - Enter email → system looks up existing candidate account
   - Fill/verify name, phone code, phone number
   - Submit → POST /invitation
   - Success: form resets, list refreshes, toast shown
   ↓
9. Candidate receives invite link (shared externally by company)
   ↓
10. Candidate clicks link → starts interview (outside scope)
   ↓
11. Candidate completes interview → status changes to 3 (outside scope)
   ↓
12. Company user sees candidate in "Ready for Review" tab
   ↓
13. Company user clicks candidate name → Interview Detail page
    - Views camera/display recordings
    - Views Q&A with AI scores and feedback
    - Views AI evaluation (overall score, recommendation, strengths, weaknesses)
    - Can submit/update manual review (rating + text)
    - Can shortlist or reject candidate
   ↓
14. Shortlisted candidates appear in "Shortlisted" tab
   ↓
15. Rejected/Expired/Cancelled candidates appear in "Closed" tab
```

### 15.2 Alternative Entry: Company-Wide Candidates Page

```
1. Company user navigates to /company/candidates
   ↓
2. Views all candidates across all jobs
   - Same tab structure (All, Invited, Ready for Review, Shortlisted, Closed)
   - Candidate cards show job title with link to job edit
   - "Add candidate" button opens modal with job selector + invite form
   ↓
3. Can perform same status actions (shortlist, reject, cancel)
```

---

## 16. API ENDPOINT REFERENCE

| Method | Endpoint | Purpose | Auth | Request | Response |
|---|---|---|---|---|---|
| POST | `/invitation` | Create invitation | Bearer JWT (company) | Body: `{ job_id, first_name, last_name, email, phone_code, phone_number }` | `201`: `{ success, message, data: { candidate_exists } }` |
| GET | `/invitation/lookup-candidate` | Check if candidate account exists by email | Bearer JWT (company) | Query: `?email=` | `200`: `{ data: { exists, candidate } }` |
| GET | `/invitation` | Get invitations for a job | Bearer JWT (company) | Query: `?job_id=&status=` | `200`: `{ data: { invitations, invitedCount, readyForReviewCount, shortlistedCount, closedCount } }` |
| GET | `/invitation/candidates` | Get all company candidates | Bearer JWT (company) | Query: `?status=` (optional) | `200`: `{ data: { invitations, allCount, invitedCount, readyForReviewCount, shortlistedCount, closedCount } }` |
| DELETE | `/invitation/{id}` | Delete invitation (hard delete) | Bearer JWT (company) | Path: `id` | `200`: `{ message: "Invitation deleted successfully!" }` |
| PATCH | `/invitation/update-status/{id}` | Update invitation status | Bearer JWT (company) | Path: `id`, Body: `{ status }` | `200`: `{ data: { status }, message }` |
| PATCH | `/invitation/save-review` | Save/update manual review | Bearer JWT (company) | Body: `{ invite_id, rating, review }` | `200`: `{ message, data: review }` |
| GET | `/invitation/attempt-detail/{job_unique_id}/{invite_unique_id}` | Get full interview attempt detail | Bearer JWT (company) | Path params | `200`: `{ data: { inviteDetail, reviewDetail, session, qa, media, result } }` |

---

## 17. DATABASE QUERY REFERENCE

### 17.1 Important SQL Queries

**1. Create Invitation (Transaction)**
```sql
-- Verify job ownership
SELECT id FROM jobs WHERE id = ? AND company_id = ? AND is_active = 1 AND deleted_at IS NULL LIMIT 1

-- Expire old invitations
UPDATE invitations SET status = 6 WHERE job_id = ? AND status = 1 AND expiry_date <= NOW()

-- Check duplicate
SELECT id FROM invitations WHERE job_id = ? AND LOWER(email) = LOWER(?) AND status IN (1,2,3,4) LIMIT 1

-- Insert
INSERT INTO invitations (unique_id, job_id, company_id, first_name, last_name, email, phone_code, phone_number, status, expiry_date)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
```

**2. Get Invitations with Counts**
```sql
SELECT i.*, c.name AS country_name, c.dial AS country_dial
FROM invitations i
JOIN jobs j ON i.job_id = j.id
LEFT JOIN countries c ON i.phone_code = c.id
WHERE i.company_id = ? AND j.unique_id = ? AND i.status IN (?, ?, ...)
ORDER BY i.updated_at DESC

SELECT
  SUM(CASE WHEN i.status IN (1,2) THEN 1 ELSE 0 END) AS invitedCount,
  SUM(CASE WHEN i.status = 3 THEN 1 ELSE 0 END) AS readyForReviewCount,
  SUM(CASE WHEN i.status = 4 THEN 1 ELSE 0 END) AS shortlistedCount,
  SUM(CASE WHEN i.status IN (5,6,7) THEN 1 ELSE 0 END) AS closedCount
FROM invitations i
JOIN jobs j ON i.job_id = j.id
WHERE i.company_id = ? AND j.unique_id = ?
```

**3. Lookup Candidate by Email**
```sql
SELECT u.id, u.first_name, u.last_name, u.email, u.phone_number, u.country_id,
       c.name AS country_name, c.dial AS country_dial
FROM candidates u
LEFT JOIN countries c ON u.country_id = c.id
WHERE LOWER(u.email) = ?
LIMIT 1
```

**4. Delete Invitation**
```sql
SELECT id FROM invitations WHERE id = ? AND company_id = ?
DELETE FROM invitations WHERE id = ? AND company_id = ?
```

**5. Update Invitation Status**
```sql
SELECT id FROM invitations WHERE id = ? AND company_id = ?
UPDATE invitations SET status = ? WHERE id = ? AND company_id = ?
```

**6. Get Attempt Detail (Interview Review)**
```sql
-- Invitation detail
SELECT i.*, c.name AS country_name, c.dial AS country_dial, j.title AS job_title, j.unique_id AS job_unique_id
FROM invitations i
INNER JOIN jobs j ON j.id = i.job_id
LEFT JOIN countries c ON c.id = i.phone_code
WHERE i.company_id = ? AND i.unique_id = ? AND j.unique_id = ?
LIMIT 1

-- Review
SELECT * FROM invitation_reviews WHERE invite_id = ? LIMIT 1

-- Session
SELECT id, unique_id, status, duration_seconds, minimum_questions, total_questions, total_answered, started_at, ends_at, completed_at, created_at, updated_at
FROM interview_sessions WHERE invitation_id = ? ORDER BY id DESC LIMIT 1

-- Q&A
SELECT iq.id AS question_id, iq.unique_id AS question_unique_id, iq.sequence_no, iq.question_type, iq.question_text, iq.difficulty,
       ia.id AS answer_id, ia.unique_id AS answer_unique_id, ia.transcript AS answer_transcript, ia.score AS answer_score,
       ia.quality AS answer_quality, ia.ai_feedback, ia.answer_duration_seconds
FROM interview_questions iq
LEFT JOIN interview_answers ia ON ia.question_id = iq.id AND ia.session_id = iq.session_id
WHERE iq.session_id = ? AND (iq.question_type IS NULL OR iq.question_type <> 'outro')
ORDER BY iq.sequence_no ASC

-- Media
SELECT media_type, merge_status, cloudinary_public_id, cloudinary_video_url, cloudinary_optimized_video_url, cloudinary_stream_url, cloudinary_thumbnail_url, duration_seconds, error_message, updated_at
FROM interview_session_media WHERE session_id = ?

-- Results
SELECT id, session_id, overall_score, technical_score, communication_score, relevance_score, strengths, weaknesses, summary, recommendation, generated_at, created_at, updated_at
FROM interview_results WHERE session_id = ? ORDER BY id DESC LIMIT 1
```

---

## 18. FIGURE / SCREENSHOT RECOMMENDATIONS

| Figure | Screenshot | Feature Demonstrated | Academic Value |
|---|---|---|---|
| Fig 1 | Job Invites page — "Invited" tab with candidate cards | Candidate listing with status badges, invite links, action buttons | Shows the primary data display interface |
| Fig 2 | Job Invites page — "Ready for Review" tab | Status filtering via tabs | Demonstrates the status-based workflow management |
| Fig 3 | Job Invites page — "Shortlisted" tab | Shortlisted candidates with different action buttons | Shows status-specific actions |
| Fig 4 | Job Invites page — "Closed" tab | Terminal state candidates (Rejected/Expired/Cancelled) | Demonstrates the complete lifecycle |
| Fig 5 | Invite Candidate form (expanded) | Form with email lookup, auto-filled fields, validation | Shows the invitation creation UI and email lookup feature |
| Fig 6 | Invite Candidate form — validation errors | Required field validation messages | Demonstrates frontend validation |
| Fig 7 | Status change confirmation dialog | "Move To Review" / "Shortlist" / "Reject" modal | Shows the confirmation pattern for destructive/reversible actions |
| Fig 8 | Cancel invitation confirmation dialog | Delete confirmation with candidate details | Shows the cancellation workflow |
| Fig 9 | Empty state | "No candidates found" message | Demonstrates handling of edge cases |
| Fig 10 | Loading state | Loader component during data fetch | Shows loading state handling |
| Fig 11 | Candidate card with expired status | Muted card with "Expired" badge | Demonstrates expiry handling |
| Fig 12 | Candidate card with invite link copied | "Copied" badge on invite link | Shows the invite link sharing mechanism |
| Fig 13 | Search functionality | Filtered candidate list after search | Demonstrates client-side search |
| Fig 14 | Mobile responsive view | Stacked layout on small screen | Shows responsive design implementation |
| Fig 15 | Company Candidates page | All candidates across jobs with job title | Shows the cross-job candidate management view |
| Fig 16 | Interview Detail page | Q&A with AI scores, media recordings, review form | Shows the complete interview evaluation interface |
| Fig 17 | Jobs page with invitation count badges | JobCard showing Invited/Review/Shortlist/Closed counts | Shows the entry point to the Manage Candidates feature |

---

## 19. REPORT-WORTHY TECHNICAL POINTS

### Chapter 1 — Introduction
- The AI Interview Builder is a web-based platform that enables companies to create job postings, invite candidates, and conduct AI-powered interviews.
- The Candidate Invitations feature serves as the bridge between job creation and candidate interview execution.
- Companies can manage the complete candidate lifecycle from invitation through shortlisting.

### Chapter 2 — Review of Literature / Existing System
- Traditional recruitment systems require manual coordination of interview scheduling and candidate communication.
- Existing applicant tracking systems (ATS) often lack integrated AI interview capabilities.
- This system combines invitation management with AI-powered interview evaluation in a single platform.

### Chapter 3 — Research Objectives & Methodology
- **Objective**: Design and implement a candidate invitation management system with status tracking, multi-tenant data isolation, and integration with an AI interview pipeline.
- **Methodology**: The system follows a client-server architecture with React/Next.js frontend, Fastify backend, and MySQL database.
- **Development approach**: Component-based UI with RTK Query for state management, RESTful API design, and transactional database operations.

### Chapter 4 — Implementation / Data Analysis / Results

**Architecture**:
- Frontend: Next.js 15 with React 19, TypeScript, Tailwind CSS, Radix UI primitives, React Hook Form, RTK Query
- Backend: Fastify (Node.js), JWT authentication, MySQL with mysql2, transactional operations
- State Management: Redux Toolkit Query with tag-based cache invalidation
- Authentication: NextAuth.js with JWT access tokens

**Key Implementation Details**:
1. **Multi-tenant data isolation**: Every database query filters by `company_id` extracted from the JWT token, ensuring companies can only access their own data.
2. **Invitation lifecycle**: 7 distinct statuses (1-7) track the candidate journey from invitation through interview completion to final disposition.
3. **Transactional invitation creation**: The `createInvitation` service method uses a database transaction to atomically verify job ownership, expire old invitations, check for duplicates, and insert the new invitation.
4. **Email lookup integration**: The system checks if a candidate already has an account and auto-fills their profile data, reducing data entry and ensuring consistency.
5. **Unique ID generation**: A collision-safe 5-digit unique ID generator (`generateSafeUniqueID`) ensures each invitation has a unique, shareable identifier.
6. **Client-side search with server-side status filtering**: Search is performed client-side on the fetched dataset for responsiveness, while status filtering is server-side for efficiency.
7. **Tag-based cache invalidation**: RTK Query's `providesTags` and `invalidatesTags` ensure the UI stays consistent after mutations without manual refetch orchestration.

### Chapter 5 — Findings & Conclusion
- The system successfully implements a complete candidate invitation management workflow.
- Status-based tab filtering provides an intuitive way to manage candidates at different stages.
- The integration between invitation management and AI interview evaluation creates a seamless recruitment pipeline.
- Multi-tenant isolation ensures data security between different companies.
- The system lacks automated email notifications, requiring manual sharing of invite links.

### Chapter 6 — Recommendations
- Implement automated email notifications upon invitation creation.
- Add pagination for large candidate lists.
- Implement server-side search for better performance with large datasets.
- Add bulk actions (e.g., bulk invite, bulk status change).
- Implement a scheduled job for invitation expiry rather than opportunistic expiration.
- Add audit logging for status changes.
- Implement rate limiting on invitation endpoints.

### Chapter 7 — Limitations
- No automated email notification to candidates (verified — no email template exists for invitations).
- No pagination (verified — all records returned in single response).
- Client-side search may not scale well with very large datasets.
- Invitation expiry is only processed opportunistically (when new invitations are created), not via a scheduled job.
- No bulk operations for managing multiple candidates simultaneously.
- Hard delete vs. status change inconsistency between JobInvitePage (hard delete) and CandidatesPage (status change to 7).

---

## 20. LIMITATIONS

The following limitations are verified from source code analysis:

1. **No automated email notifications**: The `email.templates.js` file only contains `verifyEmail` and `resetPassword` templates. No invitation email template exists. The `mailer.plugin.js` is not invoked during invitation creation. Companies must manually copy and share the invite link.

2. **No pagination**: The `getInvitations` and `getCompanyCandidates` service methods return all matching records without LIMIT/OFFSET. The frontend has no pagination controls.

3. **Client-side search**: Search filtering happens on the already-fetched dataset using `Array.filter()`. For companies with thousands of candidates, this could become a performance bottleneck.

4. **Opportunistic expiry**: Invitation expiry (status 1 → 6) only happens when a new invitation is created for the same job. There is no cron job, scheduled task, or background process to expire invitations. An invitation could remain in status 1 past its expiry date indefinitely if no new invitations are created.

5. **Inconsistent cancellation behaviour**: `JobInvitePage` uses `deleteInvitation` (hard DELETE from database), while `CandidatesPage` uses `updateInvitationStatus` with status 7 (soft status change). This inconsistency means cancelled invitations from the job-specific page are permanently removed, while those from the company-wide page remain in the database with status 7.

6. **No bulk operations**: The UI does not support selecting multiple candidates for bulk status changes, bulk invites, or bulk cancellations.

7. **No audit trail**: Status changes are not logged. The `updated_at` timestamp is updated, but there is no record of who made the change or what the previous status was.

8. **No rate limiting on invitation endpoints**: The `rateLimit.plugin.js` exists but is not applied to invitation routes.

9. **Status 2 (Interview Started) not managed by invitation service**: The transition from status 1 to 2 and 2 to 3 is not handled in the invitation service. This is presumably managed by the candidate interview controller, creating a separation of concerns but also a dependency on external code for complete lifecycle management.

---

## 21. VERIFIED FEATURES

The following features are definitively implemented and verified from source code:

1. Invitation creation with candidate details (first name, last name, email, phone code, phone number)
2. Job-specific invitation listing with status-based tab filtering (Invited, Ready for Review, Shortlisted, Closed)
3. Company-wide candidate listing across all jobs
4. Client-side text search across candidate name, email, and phone
5. Server-side status filtering via comma-separated status IDs
6. Email lookup to auto-fill candidate profile data from existing accounts
7. Duplicate invitation prevention (same job + email with active status)
8. Automatic expiry of old invitations during new invitation creation
9. 7-day invitation expiry period
10. Invitation status management (move to review, shortlist, reject)
11. Invitation cancellation (hard delete from job page, status change from candidates page)
12. Copy-to-clipboard for invite links
13. Candidate card with status badge, contact info, dates, and contextual action buttons
14. Status change confirmation dialogs
15. Delete confirmation dialog
16. Toast notifications for success and error states
17. Loading states (spinner, button text changes, opacity reduction)
18. Empty states with helpful messages
19. Responsive design (mobile, tablet, desktop)
20. JWT authentication on all API endpoints
21. Multi-tenant data isolation (all queries scoped to company_id)
22. Job ownership verification before invitation creation
23. Parameterized SQL queries (SQL injection prevention)
24. RTK Query with tag-based cache invalidation
25. Interview attempt detail view (Q&A, media recordings, AI scores, manual review)
26. Manual review submission (rating 1-5 + text review)
27. Navigation from JobCard invitation counts to filtered invitation list
28. Navigation from candidate card to interview detail page
29. Expired invitation visual indication (muted card, "Expired" badge)
30. Form reset after successful invitation submission

---

## 22. NOT IMPLEMENTED / NOT VERIFIED

The following functionality does not exist or cannot be verified from the source code:

1. Automated email notification to candidates upon invitation
2. Pagination for invitation/candidate lists
3. Server-side search
4. Bulk candidate operations (bulk invite, bulk status change)
5. Scheduled/background job for invitation expiry
6. Rate limiting on invitation API endpoints
7. Audit logging for status changes
8. Invitation resend functionality
9. Candidate CSV/Excel export
10. Sorting options beyond `updated_at DESC`
11. Advanced filters (by date range, by job, by score)
12. Candidate comparison view
13. Interview scheduling/calendar integration
14. In-app candidate notification system
15. Invitation template customization
16. Candidate notes or internal comments (beyond the single review field)
17. Status 2 (Interview Started) management within the invitation service
18. Webhook or event-driven notifications for status changes
19. Candidate self-scheduling
20. Multi-language invitation support

---

## 23. VERIFIED ACADEMIC DESCRIPTION

The Candidate Invitations feature of the AI Interview Builder platform provides a comprehensive interface for companies to manage the complete lifecycle of candidate engagement, from initial invitation through final disposition. The system is implemented as a single-page application using Next.js 15 with React 19, communicating with a Fastify-based RESTful API backend connected to a MySQL database.

The feature is accessible via two primary routes: a job-specific view at `/company/jobs/[job_id]/invites` and a company-wide view at `/company/candidates`. Both interfaces present candidates organized into four status-based tabs: Invited (statuses 1-2), Ready for Review (status 3), Shortlisted (status 4), and Closed (statuses 5-7). Each tab displays a count of candidates in that category, retrieved through aggregate SQL queries.

The invitation creation process incorporates an email lookup mechanism that queries the candidates table to determine whether the invitee already has an account in the system. When a match is found, the candidate's profile data (name, phone code, phone number) is automatically populated into the invitation form, ensuring data consistency between the invitation and the candidate's account. The backend enforces duplicate prevention by checking for existing active invitations (statuses 1-4) for the same job and email combination before creating a new record.

The system implements a seven-state invitation lifecycle model. Status 1 (Invited) is set upon creation, with an automatic seven-day expiry period. Status transitions to 2 (Interview Started) and 3 (Interview Completed) are managed by the candidate interview subsystem. Company users can manually transition candidates from status 3 to 4 (Shortlisted) or 5 (Rejected), and from status 4 back to 3 or to 5. Status 6 (Expired) is set automatically when a new invitation is created for the same job and existing invitations have passed their expiry date. Status 7 (Cancelled) is set when a company cancels an invitation.

Data isolation between companies is enforced at the database query level, with every SELECT, INSERT, UPDATE, and DELETE operation filtering by the `company_id` extracted from the JWT authentication token. The backend uses parameterized SQL queries exclusively, preventing SQL injection attacks. All API endpoints are protected by JWT-based authentication middleware that verifies the token and resolves the company identity before allowing access to invitation resources.

The frontend employs RTK Query for API state management, utilizing tag-based cache invalidation to ensure UI consistency after mutations. Client-side search filters the displayed candidate list by matching against name, email, and phone fields, while server-side status filtering reduces data transfer for non-active tabs. The user interface is built with Tailwind CSS and implements responsive design patterns that adapt the layout from single-column mobile views to multi-column desktop layouts.

The feature integrates with the broader AI Interview platform through the interview attempt detail view, which presents AI-evaluated question-and-answer sessions, video recordings of camera and screen streams, AI-generated scores across multiple dimensions (overall, technical, communication, relevance), and AI-generated recommendations (Strong Hire, Hire, Consider, No Hire). Company users can supplement the AI evaluation with manual reviews consisting of a 1-5 rating and textual feedback.

---

## 24. SOURCE CODE REFERENCE INDEX

| Component | File Path | Relevant Lines | Purpose |
|---|---|---|---|
| JobInvitePage (main) | `apps/frontend/src/app/(app)/company/jobs/[job_id]/invites/JobInvitePage.tsx` | 1-559 | Main invitations page component for a specific job |
| InvitePage wrapper | `apps/frontend/src/app/(app)/company/jobs/[job_id]/invites/page.tsx` | 1-13 | Next.js page with Suspense boundary |
| CandidatesPage | `apps/frontend/src/app/(app)/company/candidates/CandidatesPage.tsx` | 1-493 | Company-wide candidates page |
| CandidateCard | `apps/frontend/src/components/templates/frontend/job/CandidateCard.tsx` | 1-296 | Reusable candidate/invitation card component |
| InviteCandidateForm | `apps/frontend/src/components/templates/frontend/job/InviteCandidateForm.tsx` | 1-362 | Invitation creation form with email lookup |
| JobCard | `apps/frontend/src/components/templates/frontend/job/JobCard.tsx` | 1-206 | Job card with invitation count badges linking to invites |
| JobsPage | `apps/frontend/src/app/(app)/company/jobs/JobsPage.tsx` | 1-374 | Jobs listing page (entry point to invites) |
| Interview Detail | `apps/frontend/src/app/(app)/company/jobs/[job_id]/interviews/[interview_id]/page.tsx` | 1-620 | Interview attempt detail with Q&A, media, scores |
| Invitation API Service | `apps/frontend/src/services/invitation.ts` | 1-154 | RTK Query API definitions for all invitation endpoints |
| Invitation Types | `apps/frontend/src/types/invitation.ts` | 1-183 | TypeScript type definitions for invitations |
| Base RTK API | `apps/frontend/src/services/baseRTK.ts` | 1-49 | Base RTK Query configuration with JWT auth |
| useCopyToClipboard | `apps/frontend/src/hooks/useCopyToClipboard.ts` | 1-23 | Hook for copying invite links to clipboard |
| Company Layout | `apps/frontend/src/app/(app)/company/layout.tsx` | 1-23 | Layout with AuthCheckProvider |
| Invitation Routes | `apps/backend/routes/invitation.routes.js` | 1-46 | Fastify route definitions for all invitation endpoints |
| Invitation Controller | `apps/backend/controllers/invitation.controller.js` | 1-152 | Request handling, validation, response formatting |
| Invitation Service | `apps/backend/services/invitation.service.js` | 1-610 | Business logic, all database queries, transaction management |
| Auth Middleware | `apps/backend/plugins/middleware.js` | 1-68 | JWT authentication middleware (authenticateCompany) |
| Auth Service | `apps/backend/services/auth.service.js` | 1-364 | Company user lookup, getUserById |
| Database Plugin | `apps/backend/plugins/db.plugin.js` | 1-33 | MySQL connection and transaction support |
| Email Templates | `apps/backend/templates/email.templates.js` | 1-35 | Email templates (no invitation template exists) |
| Job Utils | `apps/backend/utils/job.utils.js` | 1-29 | generateSafeUniqueID for invitation unique IDs |