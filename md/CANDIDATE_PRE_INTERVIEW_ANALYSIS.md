# CANDIDATE PRE-INTERVIEW ANALYSIS

## 1. PAGE / FLOW OVERVIEW

| Attribute | Detail |
|-----------|--------|
| **Candidate interview entry route** | `/candidate/interviews/{unique_id}` |
| **Invitation URL structure** | `{FRONTEND_URL}/candidate/interviews/{unique_id}` where `unique_id` is the invitation's `unique_id` field |
| **Dynamic parameters** | `unique_id` — the invitation's unique identifier (numeric string) |
| **Frontend files** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/page.tsx` |
| **Main components** | `Interviews` (page component), `InterviewJobHeader`, `InvitationShimmer`, `NotFound` |
| **Supporting components/hooks** | `useGetCandidateInviteJobDetailQuery` (RTK Query), `DOMPurify` |
| **Target user** | Authenticated candidate who received an interview invitation |
| **Authentication required** | **Yes** — JWT Bearer token via `authenticateCandidate` preHandler on all candidate routes |
| **Purpose** | Displays job details, interview instructions, and provides entry point to the device check and interview |
| **How the candidate reaches this flow** | Via an invitation link sent by email (or copied from the candidate dashboard) |
| **Relationship between invitation and interview session** | Invitation (invitations table) is a pre-requisite. An interview session (interview_sessions table) is created when the candidate actually starts the interview on the `/record` page. The invitation is linked to the session via `invitation_id`. |

---

## 2. INVITATION ENTRY FLOW

### Verified Step-by-Step Trace

```
Candidate receives/copies invitation link
↓
Candidate opens `/candidate/interviews/{unique_id}`
    → Frontend: [unique_id]/page.tsx (line 42-48)
    → Resolves unique_id from params (line 43-44)
    → Calls useGetCandidateInviteJobDetailQuery(Number(unique_id)) (line 47)
↓
RTK Query → GET /candidate/job-detail/{inviteUniqueId}
    → services/candidate.ts (line 68-73)
    → HTTP GET with Authorization: Bearer {token}
↓
Fastify route: candidate.routes.js (line 43-47)
    → preHandler: [app.authenticateCandidate] (JWT verification)
    → controller: candidateController.fetchDetail
↓
Controller: candidate.controller.js (line 174-186)
    → Extracts candidate from req.user (JWT-decoded)
    → Extracts inviteUniqueId from req.params
    → Calls app.candidateService.getJobDetail(candidate, inviteUniqueId)
↓
Service: candidate.service.js (line 449-499)
    → SQL SELECT from invitations WHERE i.unique_id = ? AND LOWER(i.email) = LOWER(?)
        (line 450-472)
    → Validates invitation exists (404 if not found, line 474-478)
    → Validates expiry_date not passed (line 482-489)
    → Fetches job detail via app.jobService.getJobById(invitation.company_id, {id: invitation.job_id})
        (line 491-493)
    → Returns { invitationDetail, jobDetail, retakesLeft: [] }
↓
Response returns to frontend
    → jobDetail?.data?.jobDetail (job object)
    → jobDetail?.data?.invitationDetail (invitation object)
↓
Frontend renders landing page
    → "Continue to device check" button links to /candidate/interviews/{unique_id}/device-check
```

### Key Observations

- **Authentication is required** at the `/candidate/job-detail/:inviteUniqueId` endpoint. The candidate must be logged in.
- **Invitation ownership is verified** by matching `LOWER(i.email) = LOWER(candidate.email)` — ensuring the logged-in candidate can only access their own invitations.
- **No separate "invitation validation" endpoint** exists. Validation is done inline within the job-detail fetch.
- **Expiry is checked server-side** (line 482-489 of candidate.service.js).
- **Job active status is NOT checked** in the `getJobDetail` method. It is checked in `getDashboardData` (line 423-425) but not in the invitation detail fetch.

---

## 3. CANDIDATE INTERVIEW LANDING PAGE

File: `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/page.tsx`

### UI Sections

| UI Element | What It Displays | Data Source | User Interaction | Triggers |
|------------|-----------------|-------------|------------------|----------|
| **Header (InterviewJobHeader)** | Company logo/icon, company name, job title, employment type, work mode, experience range, location, expiry date, back button | `jobDetail?.data?.jobDetail` and `jobDetail?.data?.invitationDetail?.expiry_date` | Back button navigates to `/candidate/dashboard` | Navigation |
| **"About this role" section** | Sanitized HTML job description | `job?.description` via DOMPurify | Read-only | None |
| **"No job description found"** | Shown when description is empty | `hasDescription` boolean (line 57-59) | Read-only | None |
| **"Interview details" card** | "AI Interview" type label, company name, expiry date | `invite` object, `companyName` | Read-only | None |
| **"Continue to device check" button** | CTA button with theme color | `themeColor` from `job?.theme?.theme_color` | Click navigates to `/candidate/interviews/{unique_id}/device-check` | Page navigation |
| **Terms & Conditions link** | Link to external terms page | `process.env.NEXT_PUBLIC_WEBSITE_URL + /terms` | Opens in new tab | None |
| **Loading shimmer** | `InvitationShimmer` component | Shown when `isJobDetailLoading === true` | None | None |

### States

| State | How Detected | UI |
|-------|-------------|-----|
| **Loading** | `isJobDetailLoading === true` (line 61) | `InvitationShimmer` component |
| **Loaded (with description)** | `hasDescription === true` | Full job description rendered via `dangerouslySetInnerHTML` |
| **Loaded (no description)** | `hasDescription === false` | `NotFound` component with "No job description found" |
| **Expired invitation** | Server returns 400 "Invitation expired" | **NOT VERIFIED** — The frontend page does not have explicit error handling for API errors. The `useGetCandidateInviteJobDetailQuery` hook would expose an `error` property, but it is not used in the component. |
| **Invalid invitation** | Server returns 404 | **NOT VERIFIED** — Same as above; no explicit error UI handling in the page component. |
| **Already completed** | invitation status = 3 | **NOT VERIFIED** — The `getJobDetail` service does not filter by status. It only checks expiry. A completed interview invitation would still load this page normally. |
| **Already started** | invitation status = 2 | **NOT VERIFIED** — Same as above; no status-based UI differentiation on this page. |

---

## 4. INVITATION VALIDATION

### Backend Validation Trace

**Endpoint**: `GET /candidate/job-detail/:inviteUniqueId`

**File**: `apps/backend/services/candidate.service.js` (lines 449-499)

**Authentication**: `authenticateCandidate` preHandler (JWT Bearer token)

### Validation Steps

| Step | Check | Implementation | Line(s) |
|------|-------|---------------|---------|
| 1 | JWT authentication | `authenticateCandidate` middleware verifies Bearer token, extracts candidate from DB | middleware.js:4-25 |
| 2 | Candidate owns invitation | `WHERE i.unique_id = ? AND LOWER(i.email) = LOWER(?)` | candidate.service.js:468-469 |
| 3 | Invitation exists | `if (rows.length === 0)` → 404 "Invitation not found" | candidate.service.js:474-478 |
| 4 | Expiry date check | `if (invitation.expiry_date && new Date(invitation.expiry_date) < new Date())` → 400 "Invitation expired" | candidate.service.js:482-489 |
| 5 | Job exists | Via `app.jobService.getJobById()` | candidate.service.js:491-493 |

### Exact Backend Query (Invitation Lookup)

```sql
SELECT 
  i.id, 
  i.unique_id, 
  i.job_id, 
  i.company_id, 
  i.first_name, 
  i.last_name, 
  i.email, 
  i.phone_code, 
  i.phone_number, 
  i.status,
  i.expiry_date,
  c.id AS country_id,
  c.name AS country_name,
  c.dial AS country_phone_code
FROM invitations i
LEFT JOIN countries c ON i.phone_code = c.id
WHERE i.unique_id = ?
  AND LOWER(i.email) = LOWER(?)
LIMIT 1
```

### NOT VERIFIED in This Flow

- **Job active/inactive status** — Not checked in `getJobDetail`. The job's `is_active` field is not validated.
- **Invitation status filtering** — The query does not filter by `i.status`. Invitations with status 3 (Completed), 4 (Shortlisted), 5 (Rejected), 6 (Expired), 7 (Cancelled) will still return the job detail page, unless the expiry date has passed.
- **Already completed interview** — Not checked on this page.
- **Already started interview** — Not checked on this page.
- **Cancelled/rejected invitation** — Not checked.

---

## 5. INVITATION STATUS HANDLING

### Verified Status Values

From backend code (`candidateInterview.service.js` line 198, `invitation.service.js` line 48, etc.):

| Status | Value | Name | Can Access Landing Page? | Can Start/Resume? | UI Shown (Verified) | API Response |
|--------|-------|------|-------------------------|-------------------|---------------------|-------------|
| 1 | Invited | Yes (if not expired) | Yes (via startInterview) | Normal landing page | Normal job detail |
| 2 | Interview Started | Yes (if not expired) | Yes (resume logic) | Normal landing page | Resume data in startInterview |
| 3 | Interview Completed | **Yes** (no status filter) | No (startInterview returns 400) | Normal landing page | 400 "Interview already completed" |
| 4 | Shortlisted | **Yes** (no status filter) | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** |
| 5 | Rejected | **Yes** (no status filter) | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** |
| 6 | Expired | **Yes** (if expiry date not passed) | No (startInterview checks expiry) | **NOT VERIFIED** | 400 "Interview invitation has expired" |
| 7 | Cancelled | **Yes** (no status filter) | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** |

### Key Finding

The `getJobDetail` service method does **NOT** filter by invitation status. It only checks:
1. Invitation exists
2. Invitation belongs to the candidate (email match)
3. Expiry date has not passed

This means candidates can access the landing page for invitations with any status as long as the expiry date hasn't passed. The actual status enforcement happens only when they attempt to start the interview via `startInterview`.

### In `startInterview` (candidateInterview.service.js lines 170-461):

- Filters by `i.status IN (1, 2)` (line 198) — only Invited and Interview Started
- Checks `job_is_active` (line 214)
- Checks expiry date, auto-updates status to 6 if expired (lines 221-237)
- Checks for existing completed session (line 269-273)

---

## 6. CANDIDATE INFORMATION

| Field | Source | Used For | Displayed? |
|-------|--------|----------|------------|
| `first_name` | `invitations.first_name` (from invitation lookup) | Not directly displayed on landing page; used in initial question text generation (`getInitialQuestion`) | No (on landing page) |
| `last_name` | `invitations.last_name` | Not directly displayed | No |
| `email` | `invitations.email` | Matching candidate to invitation (`LOWER(i.email) = LOWER(?)`) | No |
| `phone_code` | `invitations.phone_code` (joined with `countries`) | Not directly displayed | No |
| `phone_number` | `invitations.phone_number` | Not directly displayed | No |
| `country_name` | `countries.name` (via LEFT JOIN) | Not directly displayed on landing page | No |
| `country_dial` | `countries.dial` | Not directly displayed | No |
| `invitation.id` | `invitations.id` | Used internally | No |
| `invitation.unique_id` | `invitations.unique_id` | URL parameter, API calls | No (implicit in URL) |
| `invitation.job_id` | `invitations.job_id` | Fetching job details | No |
| `invitation.company_id` | `invitations.company_id` | Fetching job/company details | No |
| `invitation.status` | `invitations.status` | Not used on landing page | No |
| `invitation.expiry_date` | `invitations.expiry_date` | Displayed in header and "Interview details" card | **Yes** |
| `job.title` | `jobs.title` (via jobService.getJobById) | Displayed in header | **Yes** |
| `job.description` | `jobs.description` | Displayed in "About this role" section | **Yes** |
| `job.employment_type` | `jobs.employment_type` | Displayed in header meta row | **Yes** |
| `job.work_mode` | `jobs.work_mode` | Displayed in header meta row | **Yes** |
| `job.experience_min/max` | `jobs.experience_min/max` | Displayed in header meta row | **Yes** |
| `job.location` | `jobs.location` | Displayed in header meta row | **Yes** |
| `job.theme.theme_color` | `themes.theme_color` | Button styling | **Yes** (visual) |
| `job.theme.logo` | `themes.logo` | Header logo image | **Yes** |
| `job.theme.company_name` | `themes.company_name` | Company name display | **Yes** |
| `job.company.organization_name` | `companies.organization_name` | Fallback company name | **Yes** (fallback) |

---

## 7. INTERVIEW SESSION INITIALIZATION

### Complete Trace

```
Frontend component: StartInterview (record/components/StartInterview.tsx)
    → onStart prop calls actions.startInterview (line 66)
↓
Hook: useInterviewFlow (record/hooks/useInterviewFlow.ts)
    → startInterview callback (line 243-330)
    → Step 1: beginStarting() — sets startStatus to "starting" (useInterview.ts line 97-105)
    → Step 2: startCamera() — calls getUserMedia with device IDs (useInterview.ts line 62-95)
    → Step 3: screenShare.start() — calls getDisplayMedia (useScreenShare.ts line 56-104)
    → Step 4: createSession() — calls RTK mutation (useInterview.ts line 136-148)
↓
API Service: useCreateInterviewSessionMutation (services/candidateInterview.ts line 13-21)
    → POST /candidate/interview/{inviteId}/start
    → HTTP Method: POST
    → Auth: Bearer token (via baseRTK.ts prepareHeaders)
↓
Fastify Route: candidateInterview.routes.js (line 5-11)
    → app.post("/:inviteUniqueId/start", { preHandler: [app.authenticateCandidate] }, candidateInterviewController.startInterview)
↓
Controller: candidateInterview.controller.js (line 6-18)
    → Extracts candidate from req.user
    → Extracts inviteUniqueId from req.params
    → Calls app.candidateInterviewService.startInterview(candidate, inviteUniqueId)
↓
Service: candidateInterview.service.js (line 170-461)
    → Uses database transaction (connection.beginTransaction)
    → Step 1: Find invitation + job (SQL JOIN, line 177-203)
    → Step 2: Check job active status (line 214-218)
    → Step 3: Check invitation expiry, auto-update to status 6 if expired (line 221-237)
    → Step 4: Check for existing session (line 240-263)
    → Step 5: If existing session → resume logic (line 267-335)
    → Step 6: If no existing session → create new session
        → durationSeconds = 3600 (60 minutes) (line 338)
        → minimumQuestions = 6 (line 339)
        → sessionUniqueId = `INT_${Date.now()}` (line 346)
        → INSERT INTO interview_sessions (line 349-381)
        → UPDATE invitations SET status = 2 (line 383-390)
        → Generate initial question text via getInitialQuestion() (line 394-397)
        → questionUniqueId = `QUE_${Date.now()}` (line 399)
        → INSERT INTO interview_questions (line 402-426)
    → Commit transaction
    → Return { resumed, session, question }
↓
Response: { resumed: false, session: { uniqueId, status, durationSeconds, ... }, question: { uniqueId, sequence, type, text, ... } }
↓
Frontend state:
    → setSession(response.data.session) (useInterview.ts line 143)
    → setCurrentQuestion(response.data.question) (useInterview.ts line 145)
    → markInterviewStarted() (useInterviewFlow.ts line 304)
    → Camera chunk recorder starts (line 301)
    → Screen chunk recorder starts (line 302)
```

### Session Creation vs Resume

| Scenario | When | How Detected |
|----------|------|-------------|
| **New session created** | First time starting interview | `existingSessions[0]` is undefined (line 265) |
| **Existing session reused** | Interview was previously started (status 2) | `existingSessions[0]` exists with status !== "completed" (line 268) |

### Session Details

| Attribute | Value | Source |
|-----------|-------|--------|
| `unique_id` | `INT_{timestamp}` | `Date.now()` (line 346) |
| `candidate_id` | From JWT user | `candidate.id` |
| `invitation_id` | From invitation lookup | `invitation.invitation_id` |
| `job_id` | From invitation | `invitation.job_id` |
| `company_id` | From invitation | `invitation.company_id` |
| `status` | `'in_progress'` | Hardcoded (line 373) |
| `duration_seconds` | `3600` (60 min) | Hardcoded (line 338) |
| `minimum_questions` | `6` | Hardcoded (line 339) |
| `started_at` | `new Date()` | Current timestamp |
| `ends_at` | `startedAt + 3600 * 1000` | Calculated (line 343) |
| `total_questions` | `1` | Initial count (line 378) |
| `total_answered` | `0` | Initial count (line 379) |

---

## 8. INTERVIEW SESSION DATABASE

### Tables Actually Used in This Flow

| Table | Purpose | Important Columns | Relationship |
|-------|---------|-------------------|-------------|
| `invitations` | Stores interview invitations | `id`, `unique_id`, `job_id`, `company_id`, `first_name`, `last_name`, `email`, `phone_code`, `phone_number`, `status`, `expiry_date` | FK: `job_id` → `jobs.id`, FK: `company_id` → `companies.id` |
| `jobs` | Stores job postings | `id`, `unique_id`, `slug`, `company_id`, `title`, `description`, `is_active`, `deleted_at`, `theme_id`, `employment_type`, `work_mode`, `experience_min`, `experience_max`, `location`, `openings` | FK: `company_id` → `companies.id`, FK: `theme_id` → `themes.id` |
| `candidates` | Stores candidate accounts | `id`, `first_name`, `last_name`, `email`, `email_verified`, `phone_number`, `password`, `profile_picture`, `country_id` | FK: `country_id` → `countries.id` |
| `countries` | Stores country codes/dials | `id`, `name`, `dial` | Referenced by `invitations.phone_code`, `candidates.country_id` |
| `companies` | Stores company accounts | `id`, `first_name`, `last_name`, `organization_name`, `email` | Referenced by `jobs.company_id`, `invitations.company_id` |
| `themes` | Stores branding themes | `id`, `company_id`, `theme_color`, `logo`, `company_name` | Referenced by `jobs.theme_id` |
| `interview_sessions` | Stores interview sessions | `id`, `unique_id`, `candidate_id`, `invitation_id`, `job_id`, `company_id`, `status`, `duration_seconds`, `minimum_questions`, `started_at`, `ends_at`, `completed_at`, `total_questions`, `total_answered` | FK: `candidate_id` → `candidates.id`, FK: `invitation_id` → `invitations.id`, FK: `job_id` → `jobs.id`, FK: `company_id` → `companies.id` |
| `interview_questions` | Stores interview questions | `id`, `unique_id`, `session_id`, `sequence_no`, `question_type`, `question_text`, `difficulty`, `ai_action`, `is_final`, `tts_public_id`, `tts_url` | FK: `session_id` → `interview_sessions.id` |
| `interview_answers` | Stores candidate answers | `id`, `unique_id`, `session_id`, `question_id`, `transcript`, `answer_duration_seconds`, `score`, `quality`, `ai_feedback` | FK: `session_id` → `interview_sessions.id`, FK: `question_id` → `interview_questions.id` |
| `interview_media_chunks` | Stores uploaded media chunks | `id`, `session_id`, `media_type`, `chunk_index`, `cloudinary_public_id`, `cloudinary_secure_url`, `mime_type`, `size_bytes`, `duration_seconds`, `started_at`, `ended_at`, `status` | FK: `session_id` → `interview_sessions.id` |
| `interview_session_media` | Stores merged media metadata | `id`, `session_id`, `media_type`, `merge_status`, `cloudinary_public_id`, `cloudinary_video_url`, `cloudinary_optimized_video_url`, `cloudinary_stream_url`, `cloudinary_thumbnail_url`, `duration_seconds`, `error_message` | FK: `session_id` → `interview_sessions.id` |

**Note**: `interview_answers`, `interview_media_chunks`, and `interview_session_media` are accessed during the actual interview execution (question answering, media upload), but the schema definitions are relevant to understanding the full data model. In the pre-interview flow, only `interview_sessions` and `interview_questions` are written to (during session creation).

---

## 9. DEVICE / PERMISSION CHECKS

### Complete Implementation

**File**: `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/device-check/page.tsx`

### Permission States

```typescript
type PermissionStatus = "idle" | "requesting" | "granted" | "denied";
```

### Camera Permission Flow

1. **Initial state** (`"idle"`): Shows permission request card with "Allow camera & microphone" button
2. **Requesting** (`"requesting"`): Shows spinner with "Waiting for browser permission..."
3. **Granted** (`"granted"`): Shows device check form with camera preview, device selectors, mic level meter
4. **Denied** (`"denied"`): Shows error with specific message and "Try again" button

### Media Stream Implementation

**Hook**: `useMediaRecorderCore` (`apps/frontend/src/hooks/useMediaRecorderCore.ts`)

```typescript
// getStream() function (line 277-411)
const stream = await navigator.mediaDevices.getUserMedia({
  video: videoDeviceId ? { deviceId: { exact: videoDeviceId } } : true,
  audio: audioDeviceId ? { 
    deviceId: { exact: audioDeviceId },
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  } : {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  },
});
```

### Error Handling in getStream()

| DOMException Name | Error Message | Line |
|-------------------|---------------|------|
| `NotAllowedError` | "Camera or microphone permission was blocked. Please allow access and try again." | 377-381 |
| `NotFoundError` | "No camera or microphone was found." | 383-384 |
| `NotReadableError` | "Your camera or microphone is being used by another application." | 387-390 |
| `OverconstrainedError` | "The selected camera or microphone is no longer available." | 393-396 |
| `SecurityError` | "Camera and microphone require a secure connection." | 399-400 |
| Default | "Unable to access your camera and microphone." | 404 |

### Device Enumeration

```typescript
// getDevices() function (useMediaRecorderCore.ts line 78-102)
const allDevices = await navigator.mediaDevices.enumerateDevices();
const videoInputs = allDevices.filter(device => device.kind === "videoinput");
const audioInputs = allDevices.filter(device => device.kind === "audioinput");
```

### Microphone Level Detection

```typescript
// startMicAnalysis() function (useMediaRecorderCore.ts line 132-216)
// Uses Web Audio API: AudioContext → createMediaStreamSource → AnalyserNode
// Monitors frequency data via requestAnimationFrame
// Sets isMicVerified = true when level > 5
```

### Internet Connectivity Check

```typescript
// checkInternet() function (device-check/page.tsx line 151-181)
// Fetches GET {NEXT_PUBLIC_API_URL}/health
// Timeout: 5 seconds (AbortController)
// Also listens to window 'online'/'offline' events
```

---

## 10. PRE-INTERVIEW DEVICE VALIDATION

| Check | Implemented? | Source | Failure Behaviour |
|-------|-------------|--------|-------------------|
| **Camera available** | **Yes** | `hasCamera` check (device-check/page.tsx line 226-228): checks stream video tracks for `readyState === "live" && enabled` | "Camera unavailable" message in red |
| **Microphone available** | **Yes** | `hasMicrophone` check (line 230-232): checks stream audio tracks | "Microphone unavailable" message in red |
| **Camera permission granted** | **Yes** | `permissionStatus === "granted"` + `!!stream` (line 234) | Shows "Device permission required" with error |
| **Microphone permission granted** | **Yes** | Same as camera (combined permission) | Same as above |
| **Microphone working (sound detected)** | **Yes** | `isMicVerified` from `useMediaRecorderCore` (line 241) | "Speak to test your microphone..." prompt |
| **Internet connection** | **Yes** | `internetStatus === "online"` (line 242) | "Offline" message with "Check again" button |
| **Screen sharing available** | **NOT CHECKED in device-check** | Screen sharing is checked later in the record page flow (useScreenShare.ts) | **NOT APPLICABLE** to device-check page |
| **Browser compatibility** | **Partially** | `useMediaRecorderCore` checks for `navigator.mediaDevices?.enumerateDevices` and `navigator.mediaDevices?.getUserMedia` | "Media devices are not supported" or "Camera and microphone are not supported" |
| **Media stream creation** | **Yes** | Via `getUserMedia()` call in `getStream()` | Error state with specific message |
| **Video track availability** | **Yes** | `hasCamera` check | Prevents continuing |
| **Audio track availability** | **Yes** | `hasMicrophone` check | Prevents continuing |

---

## 11. INTERVIEW START BLOCKING LOGIC

### Verified Decision Flow

```
Candidate clicks "Continue to interview" on device-check page
        ↓
# Device Check Page (device-check/page.tsx)
canStart = hasCamera && hasMicrophone && !!selectedVideo && !!selectedAudio && isMicVerified && internetStatus === "online"
        ↓ (if true)
dispatch(setDevices({videoDeviceId, audioDeviceId})) → Redux store
cleanup() → stops device-check stream
router.push(`/candidate/interviews/{unique_id}/record`)
        ↓
# Record Page (record/page.tsx)
StartInterview component shown
Candidate clicks "Start interview"
        ↓
# useInterviewFlow.startInterview() (useInterviewFlow.ts line 243)
Step 1: beginStarting() → checks startStatus !== "starting" && !== "started"
        ↓ (if passes)
Step 2: startCamera() → navigator.mediaDevices.getUserMedia({video, audio})
        ↓ (if fails → failStart() → toast error, setStartStatus("error"))
Step 3: screenShare.start() → navigator.mediaDevices.getDisplayMedia({video, audio: false})
        ↓ (if fails → failStart() with "Screen sharing is required.")
Step 4: createSession() → POST /candidate/interview/{inviteUniqueId}/start
        ↓
# Backend: candidateInterviewService.startInterview()
Step 5: Check invitation exists (status IN (1,2))
        ↓ (if fails → 404 "Interview invitation not found")
Step 6: Check job is active (job_is_active)
        ↓ (if fails → 400 "This job is no longer active")
Step 7: Check invitation expiry
        ↓ (if expired → auto-update status to 6, 400 "Interview invitation has expired")
Step 8: Check existing session
        ↓ (if completed → 400 "Interview already completed")
        ↓ (if in_progress → resume, return existing session + last question)
Step 9: Create new session (INSERT) + initial question
        ↓ (if fails → rollback transaction, throw error)
Step 10: Return session + question
        ↓
# Frontend
Step 11: cameraChunkRecorder.start(cameraStream, sessionUniqueId)
Step 12: screenChunkRecorder.start(screenStream, sessionUniqueId)
Step 13: markInterviewStarted() → setStartStatus("started")
        ↓
Interview screen shown (AIInterviewer, QuestionCard, CandidateCamera, InterviewTimer)
```

### Blocking Conditions Summary

| Condition | Checked Where | Blocks? |
|-----------|--------------|---------|
| Camera permission missing | device-check page: `canStart` check | **Yes** — button disabled |
| Microphone permission missing | device-check page: `canStart` check | **Yes** — button disabled |
| Mic not verified (no sound) | device-check page: `isMicVerified` check | **Yes** — button disabled |
| Internet offline | device-check page: `internetStatus` check | **Yes** — button disabled |
| No video device selected | device-check page: `selectedVideo` check | **Yes** — button disabled |
| No audio device selected | device-check page: `selectedAudio` check | **Yes** — button disabled |
| Camera unavailable at record time | useInterviewFlow: `startCamera()` failure | **Yes** — failStart(), toast error |
| Screen share denied | useInterviewFlow: `screenShare.start()` failure | **Yes** — failStart(), "Screen sharing is required." |
| Screen share not full monitor | useScreenShare: `displaySurface !== "monitor"` | **Yes** — "Please share your entire screen." |
| Invitation not found | Backend: startInterview | **Yes** — 404 error |
| Invitation expired | Backend: startInterview | **Yes** — 400 error, auto-update status |
| Job inactive | Backend: startInterview | **Yes** — 400 error |
| Interview already completed | Backend: startInterview | **Yes** — 400 error |
| Session creation failure | Backend: startInterview | **Yes** — transaction rollback |

---

## 12. CAMERA / MICROPHONE STREAM

### Stream Creation (Device Check)

**Hook**: `useMediaRecorderCore` (`apps/frontend/src/hooks/useMediaRecorderCore.ts`)

- `getStream()` (line 277): Creates MediaStream via `navigator.mediaDevices.getUserMedia()`
- Stores stream in `streamRef` (useRef) and `stream` (useState)
- `setVideoDevice()` (line 417): Switches camera by re-calling `getStream()` with new deviceId
- `setAudioDevice()` (line 439): Switches microphone similarly
- `cleanup()` (line 609): Stops all tracks, cancels recording, stops mic analysis

### Stream Creation (Record Page)

**Hook**: `useInterview` (`apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterview.ts`)

- `startCamera()` (line 62): Creates new MediaStream with specific device IDs from Redux
- Stores stream in `cameraStreamRef` (useRef)
- `stopStreams()` (line 50): Stops all tracks, nulls refs
- Camera preview via `cameraVideoRef` (useRef<HTMLVideoElement>)

### Stream Cleanup

| Location | Cleanup Method | Trigger |
|----------|---------------|---------|
| device-check page | `cleanup()` from useMediaRecorderCore | On form submit (line 289) |
| device-check page | `useEffect` return in useMediaRecorderCore | Component unmount |
| useInterview hook | `stopStreams()` | On interview end, error, or unmount (line 230-233) |
| useInterviewFlow | `endInterview()` | On manual end, screen share stop, or unmount (line 530-543) |
| useScreenShare | `stop()`, useEffect cleanup | Component unmount, manual stop |

### Track Handling

- Video tracks: `stream.getVideoTracks()` — checked for `readyState === "live"` and `enabled`
- Audio tracks: `stream.getAudioTracks()` — checked for `readyState === "live"` and `enabled`
- Track stopping: `track.stop()` called on each track during cleanup
- `video.srcObject = null` set on camera video element

---

## 13. SCREEN SHARING

### IMPLEMENTED

**File**: `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useScreenShare.ts`

### Implementation Details

```typescript
// start() function (line 56-104)
const mediaStream = await navigator.mediaDevices.getDisplayMedia({
  video: { frameRate: 15 },
  audio: false,
});
```

### Screen Share Checks

| Check | Implementation | Line |
|-------|---------------|------|
| `getDisplayMedia()` | Yes | 61 |
| Video track existence | `mediaStream.getVideoTracks()[0]` — throws if missing | 70-74 |
| Full screen enforcement | Checks `displaySurface !== "monitor"` — throws "Please share your entire screen" | 79-85 |
| Track ended handler | `videoTrack.onended` → calls `onEnded` callback | 87-95 |
| User cancellation | Browser dialog cancel → `getDisplayMedia()` rejects with `NotAllowedError` | Handled in useInterviewFlow (lines 269-279) |
| Stream cleanup | `stop()` function stops all tracks | 33-49 |
| Recovery on track end | `onEnded` callback triggers `endInterview({complete: false, navigate: false})` | useInterviewFlow.ts lines 55-63 |

### Screen Share Flow

1. Candidate clicks "Start interview" on record page
2. `startCamera()` called first (getUserMedia)
3. `screenShare.start()` called second (getDisplayMedia)
4. If screen share fails → cleanup, failStart(), toast error
5. Screen stream passed to `screenChunkRecorder.start()`
6. Screen share stop triggers via `onEnded` → interview ends

---

## 14. PERMISSION UI

| Permission | Initial State | Granted | Denied | UI Action |
|------------|--------------|---------|--------|-----------|
| **Camera & Microphone** | Card with icons, "Camera and microphone access required", "Allow camera & microphone" button | Camera preview, device selectors, mic level meter, status indicators | Error card with specific message, "Try again" button | Click "Allow camera & microphone" → `requestPermission()` → `getStream()` |
| **Microphone test** | "Speak to test your microphone..." with spinner | "Microphone working" with green check | "Microphone unavailable" in red | Speak into mic → `isMicVerified` becomes true |
| **Internet** | "Checking..." with spinner | "Connected" with green check | "Offline" in red with "Check again" button | Auto-checked on mount + event listeners |
| **Screen sharing** | **NOT ON DEVICE CHECK PAGE** — handled on record page | N/A (no preview) | Error toast: "Screen sharing is required." | Browser native dialog appears on record page |

### UI Components

**Device Check Page** (`device-check/page.tsx`):

1. **Idle State** (lines 331-363):
   - Camera + Microphone icons
   - "Camera and microphone access required" heading
   - "We need access to your camera and microphone for the interview." description
   - "Allow camera & microphone" button with theme color

2. **Requesting State** (lines 367-376):
   - Spinning loader
   - "Waiting for browser permission..." text

3. **Denied State** (lines 380-408):
   - Red exclamation icon
   - "Device permission required" heading
   - Specific error message from `useMediaRecorderCore`
   - "Try again" button (disabled during retry, shows spinner)

4. **Granted State** (lines 412-629):
   - Camera preview (video element, mirrored)
   - Camera device selector dropdown
   - Microphone device selector dropdown
   - Mic level meter bar
   - Internet connection status indicator
   - "Continue to interview" button (disabled until all checks pass)

---

## 15. CUSTOM HOOKS

| Hook | File | Responsibility | State | Side Effects |
|------|------|---------------|-------|-------------|
| `useMediaRecorderCore` | `apps/frontend/src/hooks/useMediaRecorderCore.ts` | Camera/mic stream management, device enumeration, mic level analysis, MediaRecorder | `stream`, `devices`, `selectedVideoDevice`, `selectedAudioDevice`, `isRecording`, `micLevel`, `isMicVerified`, `error` | `getUserMedia()`, `enumerateDevices()`, Web Audio API, `devicechange` event listener |
| `useInterview` | `record/hooks/useInterview.ts` | Interview session lifecycle, camera stream, session creation, timer | `startStatus`, `session`, `currentQuestion`, `elapsedSeconds`, `outro`, `pendingCompletion` | `getUserMedia()`, RTK mutation (createInterviewSession), interval timer |
| `useInterviewFlow` | `record/hooks/useInterviewFlow.ts` | Orchestrates all interview sub-hooks, coordinates start/end flow | `isEnding` | Composes useInterview, useScreenShare, useQuestionAudio, useCandidateRecorder, useElevenLabsSTT, useInterviewChunkRecorder |
| `useScreenShare` | `record/hooks/useScreenShare.ts` | Screen sharing via getDisplayMedia | `stream`, `isSharing` | `getDisplayMedia()`, track `onended` listener |
| `useCandidateRecorder` | `record/hooks/useCandidateRecorder.ts` | Answer audio recording (wraps useMediaRecorderCore) | `status`, `recordingTime` | `startRecording()`, `stopRecording()`, interval timer |
| `useInterviewChunkRecorder` | `record/hooks/useInterviewChunkRecorder/useInterviewChunkRecorder.ts` | Continuous chunked recording of camera/screen with upload | `isRecording`, `isUploading`, `uploadedChunks`, `pendingUploads` | `MediaRecorder` with timeslice, chunk upload via RTK mutation |
| `useQuestionAudio` | `record/hooks/useQuestionAudio.ts` | TTS audio playback for questions | `isAISpeaking`, `isAudioLoading`, `canAnswer` | Audio element events, RTK mutation (getQuestionAudio) |
| `useElevenLabsSTT` | `record/hooks/useElevenLabsSTT.ts` | Speech-to-text via ElevenLabs | `transcript`, `partialTranscript`, `isListening` | WebSocket connection to ElevenLabs |

---

## 16. STATE MANAGEMENT

| State | Type | Purpose | Updated By |
|-------|------|---------|------------|
| `videoDeviceId` | Redux (`common` slice) | Stores selected video device ID across pages | `setDevices()` action in device-check page |
| `audioDeviceId` | Redux (`common` slice) | Stores selected audio device ID across pages | `setDevices()` action in device-check page |
| `permissionStatus` | React `useState` (device-check) | Tracks camera/mic permission state | `requestPermission()`, `useEffect` on error |
| `internetStatus` | React `useState` (device-check) | Tracks internet connectivity | `checkInternet()`, online/offline events |
| `stream` | React `useState` (useMediaRecorderCore) | Current MediaStream | `getStream()`, `cleanup()` |
| `devices` | React `useState` (useMediaRecorderCore) | Available media devices | `getDevices()`, `devicechange` event |
| `micLevel` | React `useState` (useMediaRecorderCore) | Microphone volume level (0-100) | `startMicAnalysis()` rAF loop |
| `isMicVerified` | React `useState` (useMediaRecorderCore) | Whether mic has detected sound | `startMicAnalysis()` when level > 5 |
| `error` | React `useState` (useMediaRecorderCore) | Last media error message | `getStream()` catch block |
| `startStatus` | React `useState` (useInterview) | Interview start state machine | `beginStarting()`, `markInterviewStarted()`, `failStart()`, `stopInterview()` |
| `session` | React `useState` (useInterview) | Current interview session data | `createSession()` |
| `currentQuestion` | React `useState` (useInterview) | Current interview question | `createSession()`, `setCurrentQuestion()` |
| `elapsedSeconds` | React `useState` (useInterview) | Interview elapsed time | `setInterval` timer (1s) |
| `cameraStreamRef` | React `useRef` (useInterview) | Camera MediaStream reference | `startCamera()` |
| `cameraVideoRef` | React `useRef` (useInterview) | Video element reference | `handleVideoRef` callback |
| `isEnding` | React `useState` (useInterviewFlow) | Whether interview is ending | `endInterview()` |
| `jobDetail` (RTK Query cache) | RTK Query | Job + invitation detail from API | `useGetCandidateInviteJobDetailQuery` |
| `isLoading` (RTK Query) | RTK Query | Loading state for API calls | Automatic from RTK Query |

**No local storage or session storage usage detected in the pre-interview flow.**

---

## 17. API ENDPOINT REFERENCE

| Method | Endpoint | Purpose | Auth | Request | Response |
|--------|----------|---------|------|---------|----------|
| `GET` | `/candidate/job-detail/:inviteUniqueId` | Fetch invitation + job details for landing page | JWT (candidate) | URL param: `inviteUniqueId` | `{ data: { invitationDetail, jobDetail, retakesLeft } }` |
| `POST` | `/candidate/interview/:inviteUniqueId/start` | Create or resume interview session | JWT (candidate) | URL param: `inviteUniqueId` | `{ data: { resumed, session, question } }` |
| `GET` | `/health` | Health check for internet connectivity test | None | None | `200 OK` |

**Additional endpoints used during actual interview (not pre-interview):**

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/candidate/interview/session/:sessionUniqueId/question/:questionUniqueId/audio` | Get TTS audio for question |
| `GET` | `/candidate/interview/session/:sessionUniqueId/stt-token` | Get STT token |
| `POST` | `/candidate/interview/session/:sessionUniqueId/answer` | Submit answer |
| `POST` | `/candidate/interview/:sessionUniqueId/complete` | Complete interview |
| `POST` | `/candidate/interview/session/:sessionUniqueId/media/chunk` | Upload media chunk |

---

## 18. DATABASE QUERY REFERENCE

### 1. Invitation Lookup (Landing Page)

**File**: `candidate.service.js` lines 450-471

```sql
SELECT 
  i.id, i.unique_id, i.job_id, i.company_id, 
  i.first_name, i.last_name, i.email, 
  i.phone_code, i.phone_number, i.status, i.expiry_date,
  c.id AS country_id, c.name AS country_name, c.dial AS country_phone_code
FROM invitations i
LEFT JOIN countries c ON i.phone_code = c.id
WHERE i.unique_id = ? AND LOWER(i.email) = LOWER(?)
LIMIT 1
```

### 2. Job Detail Lookup

**File**: `job.service.js` lines 84-113

```sql
SELECT * FROM jobs
WHERE company_id = ? AND deleted_at IS NULL AND id = ?
```

### 3. Invitation + Job Check (Start Interview)

**File**: `candidateInterview.service.js` lines 177-203

```sql
SELECT
  i.id AS invitation_id, i.unique_id AS invitation_unique_id,
  i.job_id, i.company_id, i.email AS invitation_email,
  i.status AS invitation_status, i.expiry_date,
  j.title AS job_title, j.is_active AS job_is_active
FROM invitations i
INNER JOIN jobs j ON j.id = i.job_id
WHERE i.unique_id = ? AND LOWER(i.email) = LOWER(?) AND i.status IN (1, 2)
LIMIT 1
```

### 4. Existing Session Lookup

**File**: `candidateInterview.service.js` lines 240-263

```sql
SELECT id, unique_id, status, duration_seconds, minimum_questions,
       started_at, ends_at, completed_at, total_questions, total_answered
FROM interview_sessions
WHERE invitation_id = ? AND candidate_id = ?
ORDER BY id DESC
LIMIT 1
```

### 5. Expiry Auto-Update (Invitation)

**File**: `candidateInterview.service.js` lines 225-231

```sql
UPDATE invitations SET status = 6 WHERE id = ?
```

### 6. Session Creation

**File**: `candidateInterview.service.js` lines 349-381

```sql
INSERT INTO interview_sessions (
  unique_id, candidate_id, invitation_id, job_id, company_id,
  status, duration_seconds, minimum_questions,
  started_at, ends_at, total_questions, total_answered
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
```

### 7. Invitation Status Update (to "Interview Started")

**File**: `candidateInterview.service.js` lines 383-390

```sql
UPDATE invitations SET status = ? WHERE id = ?
-- status = 2 (Interview Started)
```

### 8. Initial Question Insert

**File**: `candidateInterview.service.js` lines 402-426

```sql
INSERT INTO interview_questions (
  unique_id, session_id, sequence_no, question_type,
  question_text, difficulty, ai_action, is_final
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?)
```

### 9. Resume Question Lookup

**File**: `candidateInterview.service.js` lines 277-297

```sql
SELECT id, unique_id, sequence_no, question_type, question_text,
       difficulty, ai_action, is_final
FROM interview_questions
WHERE session_id = ?
ORDER BY sequence_no DESC
LIMIT 1
```

---

## 19. INTERVIEW SESSION STATUS

### Verified Session Status Values

From source code (`candidateInterview.service.js`):

| Status | Meaning | Where Defined | UI Behaviour | Transition Trigger | Next Possible State |
|--------|---------|--------------|-------------|-------------------|---------------------|
| `"in_progress"` | Interview is active | Set on session creation (line 373) and returned on resume (line 315) | Interview UI shown (AIInterviewer, QuestionCard, etc.) | `startInterview()` creates session or resumes existing | `"completed"` or `"expired"` |
| `"completed"` | Interview finished | Set in `completeInterview()` (line 1185) | Redirected to thank-you page | `completeInterview()` API call | (terminal) |
| `"expired"` | Interview time ran out | Set in `expireInterviewIfNeeded()` (line 1619) | Error "Interview session has expired" | Timer check: `ends_at <= now` | (terminal for session) |

### Session State Machine

```
                startInterview()
                     ↓
              [in_progress]
               ↙         ↘
    completeInterview()   expireInterviewIfNeeded()
         ↓                      ↓
    [completed]            [expired]
```

---

## 20. RESUME INTERVIEW LOGIC

### IMPLEMENTED

**File**: `apps/backend/services/candidateInterview.service.js` lines 267-335

### Resume Flow

1. Candidate navigates to `/candidate/interviews/{unique_id}/record`
2. Clicks "Start interview"
3. `useInterviewFlow.startInterview()` → `createSession()` → `POST /candidate/interview/{inviteUniqueId}/start`
4. Backend checks for existing session (line 240-263)
5. If existing session found with status `"in_progress"`:
   - Calls `expireInterviewIfNeeded()` to check if time has expired (line 275)
   - If expired → throws error, session is not resumed
   - If not expired → fetches the last question (lines 277-297)
   - Calculates `remainingSeconds` (line 303-306)
   - Returns `{ resumed: true, session, question }` (lines 310-334)
6. If existing session has status `"completed"`:
   - Returns 400 "Interview already completed" (lines 269-273)

### What is Restored

| Data | Restored? | Source |
|------|-----------|--------|
| Session unique ID | Yes | `existingSession.unique_id` |
| Session status | Yes | `existingSession.status` |
| Duration settings | Yes | `existingSession.duration_seconds` |
| Remaining time | Yes | Calculated from `ends_at - now` |
| Started at | Yes | `existingSession.started_at` |
| Ends at | Yes | `existingSession.ends_at` |
| Total questions count | Yes | `existingSession.total_questions` |
| Total answered count | Yes | `existingSession.total_answered` |
| Current question | Yes | Last question by `sequence_no DESC` |
| Media state | **NOT VERIFIED** | Media chunks are uploaded progressively; no resume of in-progress uploads |
| Camera stream | No (re-created via `startCamera()`) | Fresh `getUserMedia()` call |
| Screen share | No (re-requested via `screenShare.start()`) | Fresh `getDisplayMedia()` call |

### Resume Limitations

- Media chunks that were partially uploaded before interruption are not re-uploaded. The chunk upload system uses `alreadyUploaded` deduplication (line 1572-1580 in `uploadMediaChunk`), so completed chunks are safe.
- The camera and screen streams are re-created from scratch, not restored from the previous session.

---

## 21. ERROR HANDLING

### Error Behaviors

| Error Scenario | Frontend Handling | Backend Response | UI Message |
|---------------|-------------------|-----------------|------------|
| **Invalid invitation (404)** | No explicit UI handling in landing page component | 404 "Invitation not found" | **NOT VERIFIED** — would likely show blank/error state |
| **Expired invitation** | No explicit UI handling in landing page | 400 "Invitation expired" (from `getJobDetail`) | **NOT VERIFIED** |
| **Expired invitation (start)** | Handled via `failStart()` in `useInterviewFlow` | 400 "Interview invitation has expired" | Toast: "Interview invitation has expired" |
| **Cancelled invitation** | **NOT VERIFIED** — no status filter on landing page | Would fail at `startInterview` (status IN (1,2) filter) | **NOT VERIFIED** |
| **Completed interview** | **NOT VERIFIED** — landing page loads normally | 400 "Interview already completed" (from `startInterview`) | Toast: "Interview already completed" |
| **API failure (general)** | **NOT VERIFIED** — no error state in landing page component | Varies | **NOT VERIFIED** |
| **Camera denied** | `permissionStatus = "denied"`, error card shown | N/A (client-side) | "Camera or microphone permission was blocked..." |
| **Microphone denied** | Same as camera (combined permission) | N/A (client-side) | Same as camera |
| **Screen share denied** | `failStart()` with NotAllowedError | N/A (client-side) | Toast: "Screen sharing is required." |
| **Screen share not full monitor** | `failStart()` | N/A (client-side) | Toast: "Please share your entire screen." |
| **Device unavailable** | `permissionStatus = "denied"`, specific error message | N/A (client-side) | "No camera or microphone was found." |
| **Session creation failure** | `failStart()` | Transaction rollback, 400/500 | Toast: error message from API |
| **Browser unsupported** | `startCamera()` throws "Camera and microphone are not supported" | N/A (client-side) | Toast: "Camera and microphone are not supported" |
| **Microphone no sound** | `isMicVerified = false`, button disabled | N/A (client-side) | "Speak into your microphone to complete the device check." |

### Toast Notifications

The `failStart()` function in `useInterview.ts` (lines 107-134) uses `react-toastify` for error notifications:

```typescript
if (fallbackMessage) {
  toast.error(fallbackMessage);
} else if (apiError?.name === "NotAllowedError") {
  toast.error("Camera and microphone permission is required.");
} else if (apiError?.message) {
  toast.error(apiError.message);
} else if (apiError?.data?.message) {
  toast.error(apiError.data.message);
} else {
  toast.error("Unable to start interview.");
}
```

---

## 22. LOADING STATES

| Loading State | Where | UI |
|--------------|-------|-----|
| **Initial invitation loading** | Landing page (`page.tsx` line 61-68) | `InvitationShimmer` component (skeleton) |
| **Job detail loading on record page** | Record page (`record/page.tsx` line 49-55) | Full-page spinner with `FaSpinner` |
| **Interview ending** | Record page (`record/page.tsx` line 49-55) | Full-page spinner (same as loading) |
| **Permission requesting** | Device check page (lines 367-376) | Spinner with "Waiting for browser permission..." |
| **Permission retry** | Device check page (lines 395-405) | Button shows spinner + "Checking..." |
| **Start interview loading** | StartInterview component (lines 76-86) | Button shows spinner + "Starting interview..." |
| **Start interview button disabled** | Device check page (lines 600-615) | Button grayed out, disabled |
| **Internet checking** | Device check page (lines 564-566) | Spinner in connection status area |
| **Mic verification pending** | Device check page (lines 538-541) | "Speak to test your microphone..." with spinner |

---

## 23. SECURITY

### IMPLEMENTED

| Security Measure | Implementation | Details |
|-----------------|---------------|---------|
| **JWT authentication** | `authenticateCandidate` middleware | Verifies Bearer token, decodes JWT, looks up candidate by ID (middleware.js:4-25) |
| **Invitation ownership** | Email matching | `LOWER(i.email) = LOWER(candidate.email)` (candidate.service.js:469) |
| **Session ownership** | Candidate ID matching | `AND ins.candidate_id = ?` in all session queries |
| **API authorization** | JWT on all candidate routes | All `/candidate/*` routes require `authenticateCandidate` preHandler |
| **SQL parameterization** | Parameterized queries | All queries use `?` placeholders with value arrays |
| **Expiry enforcement** | Server-side date comparison | `new Date(invitation.expiry_date) <= new Date()` (candidateInterview.service.js:222-223) |
| **Input validation** | Server-side | `questionUniqueId` required, `transcript` required and trimmed, `durationSeconds` validated as finite non-negative number |
| **Duplicate answer prevention** | Server-side check | `SELECT id FROM interview_answers WHERE session_id = ? AND question_id = ?` (candidateInterview.service.js:676-685) |
| **Transaction safety** | MySQL transactions | Session creation, answer submission, and interview completion all use `beginTransaction`/`commit`/`rollback` |
| **Invitation status gating** | Status filter on start | `AND i.status IN (1, 2)` — only invited/started can create sessions |

### NOT IMPLEMENTED / NOT VERIFIED

| Security Concern | Status | Notes |
|-----------------|--------|-------|
| **Invitation unique ID complexity** | Weak | `unique_id` is generated by `generateSafeUniqueID()` which appears to produce numeric IDs. The `startInterview` endpoint uses the invitation `unique_id` directly as a URL parameter. |
| **Replay/reuse protection** | **NOT VERIFIED** | No explicit rate limiting on the start interview endpoint beyond general rate limiting |
| **Session hijacking** | **NOT VERIFIED** | Session unique ID is `INT_{timestamp}` — predictable |
| **CSRF protection** | **NOT VERIFIED** | No CSRF tokens observed |
| **CORS configuration** | Present | `cors.plugin.js` exists but specific configuration not reviewed |

---

## 24. RESPONSIVE DESIGN

### Tailwind/CSS Implementation

The UI uses Tailwind CSS with responsive utilities:

| Element | Mobile | Tablet | Desktop |
|---------|--------|--------|---------|
| **Layout** | `grid gap-8` | `lg:grid-cols-[1fr_360px]` (landing page) | Same as tablet |
| **Device check layout** | `grid gap-8` | `lg:grid-cols-2` | Same as tablet |
| **Record page layout** | `grid gap-6` | `lg:grid-cols-[1fr_360px]` | Same as tablet |
| **Header** | `flex-col gap-4` | `sm:flex-row sm:items-center sm:justify-between` | Same as tablet |
| **Video preview** | Full width | Half width (in 2-col grid) | Same |
| **Permission cards** | `max-w-md` (centered) | Same | Same |
| **Start button** | `w-full` | `w-full` | `w-full` |
| **Camera preview aspect ratio** | `aspect-video` | Same | Same |
| **Container** | `container` (responsive padding) | Same | Same |

### Specific Responsive Classes

- `lg:grid-cols-[1fr_360px]` — sidebar layout on large screens
- `lg:grid-cols-2` — two-column layout for device check
- `sm:flex-row` — horizontal header on small+
- `sm:p-6` — increased padding on small+
- `min-h-svh` — full viewport height minimum
- `max-w-md` — constrained width for permission cards

---

## 25. COMPLETE PRE-INTERVIEW USER WORKFLOW

### Verified Step-by-Step

```
1. Candidate receives invitation email or accesses via dashboard
        ↓
2. Candidate opens /candidate/interviews/{unique_id}
        ↓
3. Frontend calls GET /candidate/job-detail/{inviteUniqueId}
        ↓
4. Backend validates:
   - JWT authentication (candidate logged in)
   - Invitation exists and belongs to this candidate (email match)
   - Invitation has not expired
        ↓
5. Landing page renders:
   - Company logo/name, job title
   - Job description (if available)
   - Interview details (type, company, expiry)
   - "Continue to device check" button
   - Terms & Conditions link
        ↓
6. Candidate clicks "Continue to device check"
        ↓
7. Device check page loads (/candidate/interviews/{unique_id}/device-check)
   - Fetches job detail again (for header)
   - Shows permission request card
        ↓
8. Candidate clicks "Allow camera & microphone"
        ↓
9. Browser permission dialog appears
        ↓
10a. PERMISSION GRANTED:
   - Camera preview shows
   - Device selectors populate
   - Microphone level meter activates
   - Internet connection check runs
   - "Continue to interview" button enables when all checks pass
        ↓
10b. PERMISSION DENIED:
   - Error card with specific message
   - "Try again" button
        ↓
11. Candidate selects camera/mic devices (if multiple)
12. Candidate speaks to verify mic (level meter shows activity)
13. Internet check passes (green "Connected")
14. "Continue to interview" button becomes enabled
        ↓
15. Candidate clicks "Continue to interview"
   - Selected device IDs stored in Redux
   - Device check stream stopped/cleaned up
   - Navigates to /candidate/interviews/{unique_id}/record
        ↓
16. Record page loads
   - StartInterview component shown
   - "Ready to start your interview?" card
   - Interview instructions displayed
        ↓
17. Candidate clicks "Start interview"
        ↓
18. useInterviewFlow.startInterview():
   a. beginStarting() → status = "starting"
   b. startCamera() → getUserMedia with specific device IDs
   c. screenShare.start() → getDisplayMedia (full screen required)
   d. createSession() → POST /candidate/interview/{inviteUniqueId}/start
        ↓
19. Backend startInterview():
   a. Find invitation (status IN (1,2))
   b. Check job active
   c. Check expiry → auto-update status if expired
   d. Check existing session
      - If completed → 400 error
      - If in_progress → resume with last question
      - If none → create new session + initial question
   e. INSERT interview_sessions (1 hour duration, 6 minimum questions)
   f. UPDATE invitations SET status = 2
   g. INSERT interview_questions (introduction type)
   h. Return { resumed, session, question }
        ↓
20. Frontend processes response:
   a. Camera chunk recorder starts
   b. Screen chunk recorder starts
   c. markInterviewStarted() → status = "started"
   d. Interview UI renders (AIInterviewer, QuestionCard, Camera, Timer)
        ↓
21. INTERVIEW BEGINS
   - First question audio plays automatically
   - Candidate camera shown in sidebar
   - Timer starts counting
```

---

## 26. FIGURE / SCREENSHOT RECOMMENDATIONS

| Figure | Screenshot | Feature Demonstrated | Academic Value |
|--------|-----------|---------------------|----------------|
| 1 | Candidate invitation landing page (full) | Job description, interview details card, "Continue to device check" button | Shows pre-interview information architecture |
| 2 | InterviewJobHeader component | Company branding, job metadata, expiry date, back navigation | Demonstrates reusable UI component with theme integration |
| 3 | Device check — permission request state | "Allow camera & microphone" prompt | Shows user-facing permission request flow |
| 4 | Device check — browser permission dialog | Native browser getUserMedia prompt | Demonstrates Web API integration |
| 5 | Device check — granted state | Camera preview, device selectors, mic level meter, internet status | Shows complete device validation UI |
| 6 | Device check — permission denied state | Error message with specific reason, "Try again" button | Shows error handling and recovery |
| 7 | Device check — microphone level meter | Visual audio level indicator | Demonstrates Web Audio API integration |
| 8 | Device check — internet offline state | "Offline" indicator with "Check again" button | Shows connectivity validation |
| 9 | Start interview screen | "Ready to start your interview?" card with instructions | Shows pre-interview readiness confirmation |
| 10 | Start interview — loading state | "Starting interview..." button with spinner | Shows async operation feedback |
| 11 | Start interview — error state | "Unable to start the interview" error message | Shows error handling |
| 12 | Screen share browser dialog | getDisplayMedia native prompt | Demonstrates screen sharing API integration |
| 13 | Expired invitation page | "Deadline passed" static page | Shows expired state handling |
| 14 | Interview active UI | AIInterviewer, QuestionCard, CandidateCamera, Timer | Shows the post-initialization interview interface |
| 15 | Thank you page | "Interview completed" confirmation | Shows post-interview flow |

---

## 27. REPORT-WORTHY TECHNICAL POINTS

### Chapter 1 — Introduction
- The system implements a multi-stage pre-interview validation pipeline: invitation verification → device capability check → permission acquisition → session initialization
- Uses browser-native Media APIs (getUserMedia, getDisplayMedia, Web Audio API) for hardware validation
- Separates concerns between invitation management (pre-requisite) and interview session management (execution)

### Chapter 2 — Existing System / Literature Review
- Integration of WebRTC-adjacent browser APIs (getUserMedia, getDisplayMedia) for interview proctoring
- Use of RTK Query for API state management and caching in Next.js
- Fastify-based backend with plugin architecture for modularity
- Chunked media upload with Cloudinary for interview recording

### Chapter 3 — Methodology
- **Three-phase pre-interview workflow**: Invitation validation → Device/permission check → Session initialization
- **State machine pattern** for interview start: `idle → starting → started | error`
- **Transaction-based session creation** ensuring atomicity of session + invitation status update
- **Redux for cross-page device ID persistence** between device-check and record pages
- **Web Audio API AnalyserNode** for microphone verification without server round-trip

### Chapter 4 — Implementation / Results
- **Fastify plugin system**: Authentication middleware, database connection, JWT, file upload
- **RTK Query code splitting**: `candidate.ts`, `candidateInterview.ts`, `invitation.ts` service files
- **Custom React hooks**: `useMediaRecorderCore`, `useInterview`, `useInterviewFlow`, `useScreenShare`, `useInterviewChunkRecorder`
- **MySQL parameterized queries** for all database operations
- **Cloudinary integration** for media chunk storage and video merging

### Chapter 5 — Findings & Conclusion
- The system successfully validates hardware readiness before allowing interview start
- Browser permission management is handled with clear user feedback at each state
- Session resume logic allows interrupted interviews to continue from the last question
- The invitation validation is incomplete on the landing page (no status filtering), relying on the start endpoint for enforcement

### Chapter 6 — Recommendations
- Add invitation status filtering on the landing page to prevent access to completed/cancelled invitations
- Implement explicit error UI states on the landing page for API failures
- Add CSRF protection for API endpoints
- Consider more secure session unique ID generation (currently uses `INT_{timestamp}`)
- Add explicit browser compatibility checks before requesting media devices

### Chapter 7 — Limitations
- See Section 28 below

---

## 28. LIMITATIONS

### Verified from Source Code

1. **No invitation status filtering on landing page**: The `getJobDetail` query does not filter by `i.status`. Candidates can view the landing page for invitations with any status (completed, shortlisted, rejected, cancelled) as long as the expiry date hasn't passed.

2. **No explicit error UI on landing page**: The `Interviews` component does not use the `error` property from `useGetCandidateInviteJobDetailQuery`. API failures would result in a blank or broken UI state.

3. **Predictable session unique ID**: Session unique IDs use the format `INT_{Date.now()}` which is predictable and could potentially be enumerated.

4. **Hardcoded interview duration**: The interview duration is hardcoded to 3600 seconds (60 minutes) in `candidateInterview.service.js` line 338. There is no per-job or per-invitation configuration.

5. **Hardcoded minimum questions**: The minimum questions value is hardcoded to 6 (line 339).

6. **No resume of media uploads**: If a candidate's browser crashes mid-interview, in-progress media chunk uploads are lost. The system only resumes the question state, not the media state.

7. **No device change detection during interview**: If a camera/microphone is unplugged during the interview, there is no automatic recovery mechanism.

8. **Screen sharing mandatory**: The system requires full-screen sharing (`displaySurface === "monitor"`) to start the interview. There is no fallback or alternative flow.

9. **No explicit browser compatibility matrix**: While the code checks for API availability, there's no upfront compatibility check or unsupported browser message.

10. **No bandwidth check**: Only a basic internet connectivity check (health endpoint ping) is performed. No bandwidth or latency measurement.

11. **Redux device ID defaults**: The Redux store has hardcoded default device IDs (lines 10-13 of `common.ts`), which appear to be specific device identifiers from a development environment. These would not match any production user's devices.

---

## 29. VERIFIED FEATURES

1. **Invitation validation via unique ID** — `GET /candidate/job-detail/:inviteUniqueId` with JWT auth and email matching
2. **Job detail display** — Company logo, job title, description, employment type, work mode, experience, location, expiry date
3. **HTML sanitization** — Job description sanitized via DOMPurify before rendering
4. **Loading skeleton** — `InvitationShimmer` component during API loading
5. **Device enumeration** — `navigator.mediaDevices.enumerateDevices()` for camera and microphone listing
6. **Camera stream acquisition** — `navigator.mediaDevices.getUserMedia()` with exact device ID constraints
7. **Camera preview** — Video element with mirrored transform (`scaleX(-1)`)
8. **Device selection** — Dropdown selectors for camera and microphone with live switching
9. **Microphone level detection** — Web Audio API `AnalyserNode` with `requestAnimationFrame` polling
10. **Microphone verification** — `isMicVerified` state set when audio level exceeds threshold (5)
11. **Internet connectivity check** — Health endpoint ping with 5-second timeout
12. **Online/offline event listeners** — `window.addEventListener("online"/"offline")`
13. **Permission error handling** — Specific error messages for NotAllowedError, NotFoundError, NotReadableError, OverconstrainedError, SecurityError
14. **Permission retry** — "Try again" button on denied state
15. **Device change detection** — `devicechange` event listener for plug/unplug
16. **Start blocking logic** — `canStart` computed property requiring camera, microphone, mic verified, internet online
17. **Redux device ID persistence** — Selected device IDs stored in Redux for cross-page transfer
18. **Stream cleanup on navigation** — `cleanup()` called before navigating to record page
19. **Screen sharing** — `navigator.mediaDevices.getDisplayMedia()` with full-screen enforcement
20. **Interview session creation** — Transaction-based INSERT with atomic invitation status update
21. **Interview session resume** — Existing session lookup with expiry check and last question restoration
22. **Session expiry handling** — Auto-update of invitation status to 6 (Expired) when session time runs out
23. **Interview timer** — Client-side elapsed time counter with 1-second interval
24. **Chunked media recording** — `MediaRecorder` with configurable timeslice for camera and screen
25. **Chunked media upload** — `POST /candidate/interview/session/:id/media/chunk` with deduplication
26. **Expired invitation page** — Static "Deadline passed" page at `/candidate/interviews/{unique_id}/expired`
27. **Thank you page** — Post-interview confirmation at `/candidate/interviews/thank-you`
28. **Terms & Conditions link** — External link to terms page on landing page
29. **Theme-based branding** — Company theme color and logo applied to UI elements
30. **JWT-based authentication** — `authenticateCandidate` middleware on all candidate routes
31. **Parameterized SQL queries** — All database queries use `?` placeholders
32. **Database transactions** — Session creation, answer submission, and interview completion use transactions
33. **Stream lifecycle management** — Proper track stopping and cleanup on component unmount and navigation
34. **Interview end flow** — Manual end via "End interview" button, automatic via screen share stop, and cleanup on unmount

---

## 30. NOT IMPLEMENTED / NOT VERIFIED

1. **Invitation status UI on landing page** — No differentiation between invitation statuses (invited, started, completed, etc.)
2. **Error UI on landing page** — No explicit error state handling for API failures
3. **Completed interview detection on landing page** — No check for already-completed interviews
4. **Cancelled/rejected invitation handling on landing page** — No status filter or UI for these states
5. **Bandwidth/latency check** — Only basic connectivity check, no speed measurement
6. **Browser compatibility pre-check** — No upfront browser support validation
7. **CSRF protection** — Not observed in the reviewed code
8. **Rate limiting on start interview** — Not specifically verified
9. **Media upload resume** — No mechanism to resume partial chunk uploads after browser crash
10. **Device hot-swap recovery during interview** — No automatic recovery if camera/mic disconnected
11. **Screen share alternative** — No fallback if screen sharing is unavailable
12. **Per-job interview duration configuration** — Duration is hardcoded, not configurable per job
13. **Per-job minimum questions configuration** — Minimum questions is hardcoded to 6
14. **Multi-language support** — No i18n observed
15. **Accessibility features** — ARIA labels or screen reader support not specifically verified
16. **Offline interview support** — No offline/PWA capabilities
17. **Interview pause/resume** — No explicit pause functionality, only end/resume
18. **Retake system** — `decreaseRetake` service method always throws "Retakes are not configured" (candidate.service.js line 506-508)

---

## 31. VERIFIED ACADEMIC DESCRIPTION

### Candidate Pre-Interview Module

The Candidate Pre-Interview module implements a multi-stage validation pipeline that prepares authenticated candidates for AI-conducted video interviews. The system enforces a sequential progression through three distinct phases: invitation verification, device capability assessment, and interview session initialization.

**Invitation Verification Phase**: Upon accessing the interview invitation URL (`/candidate/interviews/{unique_id}`), the system authenticates the candidate via JSON Web Token (JWT) and validates invitation ownership by cross-referencing the candidate's email address with the invitation record. The backend retrieves the associated job posting details, including company branding, job description, employment metadata, and invitation expiry information. The job description is sanitized using DOMPurify before client-side rendering to prevent cross-site scripting (XSS) vulnerabilities.

**Device Capability Assessment Phase**: The device check page (`/candidate/interviews/{unique_id}/device-check`) implements a comprehensive hardware validation system using browser-native Web APIs. The system requests camera and microphone access via the MediaDevices API (`getUserMedia`), enumerates available input devices (`enumerateDevices`), and provides a live camera preview. Microphone functionality is verified through the Web Audio API, where an `AnalyserNode` processes the audio stream to detect sound levels above a threshold, confirming operational status. Internet connectivity is validated through a health-check endpoint ping with a configurable timeout. The system employs a permission state machine (`idle → requesting → granted → denied`) with specific error handling for each DOMException type (NotAllowedError, NotFoundError, NotReadableError, OverconstrainedError, SecurityError). Device selection is persisted across page transitions using Redux state management.

**Interview Session Initialization Phase**: The record page (`/candidate/interviews/{unique_id}/record`) orchestrates the final preparation steps before the interview begins. The system requests screen sharing via the Screen Capture API (`getDisplayMedia`) with enforcement of full-monitor sharing. Upon candidate confirmation, the frontend invokes the session creation endpoint, which executes a database transaction on the backend. The transaction atomically: (1) validates the invitation status (restricted to states 1 and 2), (2) verifies the job is active, (3) checks for expiry and auto-updates the invitation status if expired, (4) checks for an existing in-progress session to support resume functionality, (5) creates a new interview session record if none exists, (6) updates the invitation status to "Interview Started" (status 2), and (7) generates an initial introduction question. The session is configured with a 60-minute duration and a minimum of 6 questions. Concurrently, the frontend initializes chunked media recording using the MediaRecorder API, which captures both camera and screen streams in configurable timeslice intervals and uploads chunks to Cloudinary storage via dedicated API endpoints.

The module demonstrates a separation of concerns between invitation management (pre-requisite validation) and interview session management (execution context), with the actual interview question-answer loop and AI evaluation occurring in a subsequent phase.

---

## 32. SOURCE CODE REFERENCE INDEX

| Component / Service | File Path | Relevant Lines | Responsibility |
|---------------------|-----------|---------------|----------------|
| **Landing Page** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/page.tsx` | 1-155 | Candidate invitation landing page with job details |
| **Landing Page CSS** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/style.css` | 1-31 | Rich text description styling |
| **Device Check Page** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/device-check/page.tsx` | 1-635 | Camera, microphone, internet validation UI |
| **Record Page** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/page.tsx` | 1-160 | Interview start/execution page |
| **Expired Page** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/expired/page.tsx` | 1-48 | Static "deadline passed" page |
| **Thank You Page** | `apps/frontend/src/app/(interview)/candidate/interviews/thank-you/page.tsx` | 1-38 | Post-interview completion page |
| **Interview Layout** | `apps/frontend/src/app/(interview)/layout.tsx` | 1-16 | Dark theme layout wrapper |
| **InterviewJobHeader** | `apps/frontend/src/components/templates/frontend/interview/InterviewJobHeader.tsx` | 1-187 | Reusable interview header with job info and branding |
| **InvitationShimmer** | `apps/frontend/src/components/elements/InvitationShimmer.tsx` | — | Loading skeleton for invitation page |
| **StartInterview** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/StartInterview.tsx` | 1-99 | Pre-interview start confirmation card |
| **useMediaRecorderCore** | `apps/frontend/src/hooks/useMediaRecorderCore.ts` | 1-697 | Camera/mic stream, device enum, mic analysis, MediaRecorder |
| **useInterview** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterview.ts` | 1-278 | Interview session state, camera stream, timer |
| **useInterviewFlow** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterviewFlow.ts` | 1-620 | Orchestrates all interview sub-hooks, start/end flow |
| **useScreenShare** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useScreenShare.ts` | 1-126 | Screen sharing via getDisplayMedia |
| **useCandidateRecorder** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useCandidateRecorder.ts` | 1-117 | Answer audio recording wrapper |
| **useInterviewChunkRecorder** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterviewChunkRecorder/useInterviewChunkRecorder.ts` | 1-505 | Continuous chunked recording with upload |
| **candidate API service** | `apps/frontend/src/services/candidate.ts` | 1-100 | RTK Query for candidate endpoints |
| **candidateInterview API service** | `apps/frontend/src/services/candidateInterview.ts` | 1-125 | RTK Query for interview endpoints |
| **invitation API service** | `apps/frontend/src/services/invitation.ts` | 1-154 | RTK Query for invitation endpoints |
| **baseRTK** | `apps/frontend/src/services/baseRTK.ts` | 1-49 | RTK Query base configuration with JWT auth |
| **Redux common slice** | `apps/frontend/src/store/reducers/common.ts` | 1-48 | Device ID persistence in Redux |
| **candidate types** | `apps/frontend/src/types/candidate.ts` | 1-69 | TypeScript types for candidate data |
| **candidate-interview types** | `apps/frontend/src/types/candidate-interview.ts` | 1-69 | TypeScript types for interview session/question/answer |
| **invitation types** | `apps/frontend/src/types/invitation.ts` | 1-183 | TypeScript types for invitations |
| **job types** | `apps/frontend/src/types/job.ts` | 1-93 | TypeScript types for jobs |
| **candidate routes** | `apps/backend/routes/candidate.routes.js` | 1-53 | Fastify route definitions for candidate endpoints |
| **candidateInterview routes** | `apps/backend/routes/candidateInterview.routes.js` | 1-49 | Fastify route definitions for interview endpoints |
| **route index** | `apps/backend/routes/index.js` | 1-17 | Route registration with prefixes |
| **candidate controller** | `apps/backend/controllers/candidate.controller.js` | 1-201 | Request handlers for candidate endpoints |
| **candidateInterview controller** | `apps/backend/controllers/candidateInterview.controller.js` | 1-138 | Request handlers for interview endpoints |
| **candidate service** | `apps/backend/services/candidate.service.js` | 1-512 | Business logic for candidate operations |
| **candidateInterview service** | `apps/backend/services/candidateInterview.service.js` | 1-1648 | Business logic for interview sessions, questions, answers, media |
| **invitation service** | `apps/backend/services/invitation.service.js` | 1-610 | Business logic for invitations |
| **job service** | `apps/backend/services/job.service.js` | 1-440 | Business logic for jobs |
| **middleware** | `apps/backend/plugins/middleware.js` | 1-68 | JWT authentication middleware (authenticateCandidate, authenticateCompany) |
| **helper utils** | `apps/backend/utils/helper.utils.js` | 1-68 | getInitialQuestion() — generates introduction question text |