# AI Interview Builder — Codebase Analysis for MCA Academic Project Report

**Generated:** 8 November 2026
**Methodology:** All information extracted directly from source code. No assumptions, no invented features.

---

## 1. MONOREPO STRUCTURE

The project uses a **monorepo** managed by **Turborepo** (v2.10.7) with **npm workspaces**.

```
ai-interview-platform/
├── package.json              (root: workspaces config, turbo scripts)
├── turbo.json                (Turborepo pipeline)
├── .env.example
├── apps/
│   ├── backend/              (Fastify API server)
│   └── frontend/             (Next.js app)
```

**Root package.json — key facts:**
- Package name: `ai-interview-platform`
- Workspaces: `["apps/*"]`
- Scripts: `build`, `dev`, `lint`, `format`, `check-types`, `dev:web`
- Uses `turbo` to orchestrate build/dev across backend and frontend
- Node engine requirement: `>=18`
- Package manager: npm 12.0.1

**File:** `turbo.json` — pipeline configuration for `build`, `lint`, `check-types`, `dev` tasks.

---

## 2. FRONTEND APPLICATION STRUCTURE

**Framework:** Next.js (App Router — `src/app` directory)
**Language:** TypeScript
**Styling:** Tailwind CSS v4
**State Management:** Redux Toolkit + RTK Query
**Authentication:** NextAuth.js v4 (Credentials provider, JWT strategy)
**Form Handling:** React Hook Form
**UI Components:** Custom components (`src/components/ui/`) — shadcn/ui pattern
**Package Manager:** npm

### Frontend Directory Layout

```
src/
├── app/
│   ├── layout.tsx                  (root layout)
│   ├── (app)/                      (authenticated routes)
│   │   ├── company/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/
│   │   │   ├── jobs/
│   │   │   ├── candidates/
│   │   │   └── settings/
│   │   └── candidate/
│   │       ├── layout.tsx
│   │       └── dashboard/
│   ├── (auth)/                     (public auth routes)
│   │   ├── company/
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   ├── forgot-password/
│   │   │   ├── reset-password/
│   │   │   └── verify-email/
│   │   └── candidate/
│   │       └── (same structure)
│   ├── (interview)/                (interview-taking routes)
│   │   ├── layout.tsx
│   │   └── candidate/interviews/
│   │       ├── [unique_id]/        (interview landing page)
│   │       │   ├── device-check/
│   │       │   ├── expired/
│   │       │   └── record/         (live interview page)
│   │       └── thank-you/
│   ├── (public)/                   (landing page, terms)
│   │   ├── page.tsx
│   │   └── terms/
│   └── api/auth/[...nextauth]/     (NextAuth route handler)
├── components/
│   ├── common/                     (AuthCheckProvider, footer, header, forms)
│   ├── editor/                     (Rich text editor — TipTap-based)
│   ├── elements/                   (InvitationShimmer, VideoPlayer)
│   ├── templates/frontend/         (Reusable page templates — job, interview)
│   └── ui/                         (button, badge, dialog, input, select, tabs, loader, skeleton, tooltip, etc.)
├── hooks/
│   ├── useCopyToClipboard.ts
│   └── useMediaRecorderCore.ts     (camera/mic stream management)
├── lib/
│   └── auth.ts                     (NextAuth configuration)
├── services/                       (RTK Query API slices)
│   ├── api.ts                      (server-side fetch wrapper)
│   ├── baseRTK.ts                  (RTK Query base API with JWT auth)
│   ├── candidate.ts
│   ├── candidateInterview.ts
│   ├── common.ts
│   ├── company.ts
│   ├── invitation.ts
│   ├── job.ts
│   └── theme.ts
├── store/
│   ├── provider.tsx                (Redux Provider wrapper)
│   ├── store.ts                    (configureStore)
│   └── reducers/common.ts          (form dirty, device selection state)
├── styles/globals.css
├── types/                          (TypeScript type definitions)
└── utils/
    ├── audio-cache.ts
    ├── common.ts
    ├── constant.ts
    ├── formatTime.ts
    └── video.ts
```

### Key Frontend Technical Facts

**Authentication Flow:**
- Uses NextAuth.js with `CredentialsProvider`
- Login endpoint differs by role: `/auth/login` for company, `/candidate/login` for candidate
- JWT tokens stored in NextAuth session
- Token expiry decoded from JWT payload and checked on API calls
- Middleware/proxy handles session expiry — `apps/frontend/src/proxy.ts`

**State Management:**
- Redux Toolkit store with `common` slice (form dirty state, selected video/audio device IDs)
- RTK Query for all API calls with automatic caching and tag invalidation
- Two tag types: `Jobs`, `Invitations`
- JWT token cached for 30 seconds to reduce `getSession()` calls

**API Client Architecture:**
- `serverApi()` — server-side fetch with optional auth header injection (file: `services/api.ts`)
- RTK Query baseApi — client-side with auto Bearer token from NextAuth session (file: `services/baseRTK.ts`)

---

## 3. BACKEND APPLICATION STRUCTURE

**Framework:** Fastify (Node.js)
**Language:** JavaScript (ES modules)
**Database:** MySQL via `@fastify/mysql`
**Package Manager:** npm

### Backend Directory Layout

```
apps/backend/
├── index.js                     (server entry point)
├── package.json
├── controllers/                 (request handlers)
│   ├── auth.controller.js
│   ├── candidate.controller.js
│   ├── candidateInterview.controller.js
│   ├── countries.controller.js
│   ├── index.js
│   ├── invitation.controller.js
│   ├── job.controller.js
│   └── theme.controller.js
├── plugins/                     (Fastify plugins)
│   ├── bcrypt.plugin.js         (password hashing)
│   ├── cloudinary.plugin.js     (file uploads, video processing)
│   ├── cookies.plugin.js
│   ├── cors.plugin.js
│   ├── db.plugin.js             (MySQL connection + transaction helper)
│   ├── env.plugin.js            (env schema validation)
│   ├── jwt.plugin.js            (JWT sign/verify)
│   ├── mailer.plugin.js         (Nodemailer email sending)
│   ├── mediaMerge.plugin.js     (periodic media merge cron)
│   ├── middleware.js            (authenticateCandidate, authenticateCompany, verifyCaptcha)
│   ├── multipart.plugin.js      (file upload handling)
│   ├── rateLimit.plugin.js      (rate limiting)
│   └── responseFormatter.plugin.js
├── routes/
│   ├── auth.routes.js           (/api/auth/*)
│   ├── candidate.routes.js      (/api/candidate/*)
│   ├── candidateInterview.routes.js (/api/candidate/interview/*)
│   ├── countries.routes.js
│   ├── invitation.routes.js     (/api/invitation/*)
│   ├── job.routes.js            (/api/jobs/*)
│   └── theme.routes.js          (/api/themes/*)
├── services/
│   ├── auth.service.js          (company auth business logic)
│   ├── candidate.service.js     (candidate auth + dashboard)
│   ├── candidateInterview.service.js (interview sessions, media, answers)
│   ├── countries.service.js
│   ├── elevenLabs.service.js    (TTS + STT token)
│   ├── gemini.service.js        (AI evaluation + report generation)
│   ├── invitation.service.js    (invitation CRUD, reviews)
│   ├── job.service.js           (job CRUD, questions)
│   └── theme.service.js         (theme/branding CRUD)
├── templates/
│   └── email.templates.js
└── utils/
    ├── helper.utils.js          (retry logic, initial question generator)
    ├── job.utils.js             (unique ID generation, slug)
    └── upload.utils.js
```

**Server Config (file: `index.js`):**
- Port: `process.env.PORT || 5000`
- Body limit: 50 MB
- All routes prefixed with `/api`

---

## 4. DATABASE STRUCTURE

**Database:** MySQL
**Connection:** Via `@fastify/mysql` plugin with connection pooling
**Transaction support:** `app.withTransaction(callback)` decorator (automatic commit/rollback)

### Database Tables (inferred from SQL queries across all service files)

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `companies` | Recruiter/company accounts | id, organization_name, first_name, last_name, email, password, email_verified, email_verification_token, email_verification_expires, phone_number, profile_picture, country_id |
| `company_password_reset_tokens` | Company password reset | email, company_id, password_reset_token, password_reset_expires |
| `candidates` | Candidate accounts | id, first_name, last_name, email, password, email_verified, email_verification_token, email_verification_expires, phone_number, profile_picture, country_id |
| `candidate_password_reset_tokens` | Candidate password reset | email, candidate_id, password_reset_token, password_reset_expires |
| `countries` | Country/dial code reference | id, name, dial |
| `jobs` | Job postings | id, unique_id, slug, company_id, title, description, theme_id, is_active, employment_type, work_mode, experience_min, experience_max, location, openings, deleted_at |
| `job_questions` | Job-specific questions | id, job_id, question, question_explanation, sort |
| `themes` | Branding themes | id, company_id, title, company_name, logo, theme_color, is_default |
| `invitations` | Candidate interview invitations | id, unique_id, job_id, company_id, first_name, last_name, email, phone_code, phone_number, status, expiry_date |
| `invitation_reviews` | Recruiter manual reviews | id, invite_id, rating, review |
| `interview_sessions` | Individual interview sessions | id, unique_id, candidate_id, invitation_id, job_id, company_id, status, duration_seconds, minimum_questions, started_at, ends_at, completed_at, total_questions, total_answered |
| `interview_questions` | Questions generated during interview | id, unique_id, session_id, sequence_no, question_type, question_text, difficulty, ai_action, is_final, tts_public_id, tts_url |
| `interview_answers` | Candidate answers | id, unique_id, session_id, question_id, transcript, answer_duration_seconds, score, quality, ai_feedback |
| `interview_results` | AI-generated interview report | id, session_id, overall_score, technical_score, communication_score, relevance_score, strengths, weaknesses, summary, recommendation, generated_at |
| `interview_media_chunks` | Chunked video uploads | id, session_id, media_type, chunk_index, cloudinary_public_id, cloudinary_secure_url, mime_type, size_bytes, duration_seconds, started_at, ended_at, status |
| `interview_session_media` | Merged media per session | id, session_id, media_type, merge_status, cloudinary_public_id, cloudinary_video_url, cloudinary_optimized_video_url, cloudinary_stream_url, cloudinary_thumbnail_url, duration_seconds, error_message |

### Entity Relationships

```
companies (1) ─────< (n) jobs
companies (1) ─────< (n) themes
companies (1) ─────< (n) invitations
jobs (1) ─────< (n) job_questions
jobs (1) ─────< (n) invitations
candidates (1) ─────< (n) interview_sessions
invitations (1) ─────< (n) interview_sessions
interview_sessions (1) ─────< (n) interview_questions
interview_questions (1) ─────< (n) interview_answers
interview_sessions (1) ───── (1) interview_results
interview_sessions (1) ─────< (n) interview_media_chunks
interview_sessions (1) ─────< (n) interview_session_media
invitations (1) ───── (1) invitation_reviews
companies ── countries (country_id FK)
candidates ── countries (country_id FK)
```

### Invitation Status Codes

| Code | Status |
|------|--------|
| 1 | Invited (pending) |
| 2 | Interview Started (in progress) |
| 3 | Interview Completed (Ready for Review) |
| 4 | Shortlisted |
| 5 | Rejected |
| 6 | Expired |
| 7 | Cancelled |

### Interview Session Statuses

- `in_progress`
- `completed`
- `expired`

---

## 5. AUTHENTICATION AND AUTHORIZATION

### Authentication Mechanism

- **JWT-based** authentication (Fastify JWT plugin)
- Passwords hashed with **bcrypt** (10 salt rounds)
- Two separate auth namespaces: **Company** and **Candidate**, each with their own login/signup endpoints and database tables

### Auth Middleware (file: `plugins/middleware.js`)

1. **`authenticateCompany`** — Verifies Bearer token, decodes JWT, fetches company from `companies` table by `decoded.id`, attaches to `req.user`
2. **`authenticateCandidate`** — Same flow but queries `candidates` table
3. **`verifyCaptcha`** — Validates reCAPTCHA v3 token via Google API (score > 0.5 required; skipped in development mode)

### Auth Routes (Company — `/api/auth/*`)

| Method | Route | Auth | Handler |
|--------|-------|------|---------|
| POST | `/signup` | verifyCaptcha | authController.signup |
| POST | `/login` | verifyCaptcha | authController.login |
| POST | `/resend-verification` | none | authController.resendVerification |
| GET | `/verify-email` | none | authController.verifyEmail |
| POST | `/forgot-password` | none | authController.forgotPassword |
| POST | `/reset-password` | none | authController.resetPassword |
| POST | `/change-password` | authenticateCompany | authController.changePassword |
| GET | `/me` | authenticateCompany | authController.getProfile |
| PATCH | `/update-profile` | authenticateCompany | authController.updateProfile |
| GET | `/dashboard` | authenticateCompany | authController.getDashboardData |

### Auth Routes (Candidate — `/api/candidate/*`)

Same structure as company auth, but:
- Uses `authenticateCandidate` middleware
- Signup also checks for duplicate emails across BOTH `candidates` and `companies` tables
- Signup/profile update triggers `syncInvitationsFromCandidate()` to keep open invitations in sync

### Email Verification Flow

1. On signup, a crypto-random 32-byte hex token is generated
2. Token stored in `email_verification_token` column with 1-hour expiry
3. Email sent via Nodemailer (mailer plugin)
4. GET `/verify-email?token=...` marks `email_verified = NOW()` and clears token

### Password Reset Flow

1. User requests reset → crypto token generated, stored in `company_password_reset_tokens` or `candidate_password_reset_tokens` table with 1-hour expiry
2. Email sent with reset link
3. User submits new password with token → password updated, token deleted

### Frontend Auth

- NextAuth.js with `CredentialsProvider`
- Role-based login: `credentials.role = "company" | "candidate"`
- JWT stored in NextAuth session token
- Token expiry decoded from JWT base64 payload
- Session strategy: `jwt`
- Custom sign-in page: `/company/login`
- RTK Query `prepareHeaders` injects Bearer token from session (cached for 30s)
- Server-side API calls use `serverApi()` with optional `auth: true` flag

---

## 6. MAIN USER ROLES

### Role 1: Company (Recruiter/Employer)
- **Database table:** `companies`
- **Auth middleware:** `authenticateCompany`
- **Frontend route group:** `(app)/company/*`
- **Capabilities:** Create/manage jobs, invite candidates, review interviews, manage themes, view dashboard

### Role 2: Candidate (Interviewee)
- **Database table:** `candidates`
- **Auth middleware:** `authenticateCandidate`
- **Frontend route groups:** `(app)/candidate/*`, `(interview)/candidate/*`
- **Capabilities:** View invitations, start/take interviews, view interview details, manage profile

---

## 7. ALL FRONTEND ROUTES/PAGES

| # | Route | Group | File |
|---|-------|-------|------|
| 1 | `/` | (public) | `(public)/page.tsx` |
| 2 | `/terms` | (public) | `(public)/terms/page.tsx` |
| 3 | `/company/login` | (auth) | `(auth)/company/login/page.tsx` |
| 4 | `/company/signup` | (auth) | `(auth)/company/signup/page.tsx` |
| 5 | `/company/forgot-password` | (auth) | `(auth)/company/forgot-password/page.tsx` |
| 6 | `/company/reset-password` | (auth) | `(auth)/company/reset-password/page.tsx` |
| 7 | `/company/verify-email` | (auth) | `(auth)/company/verify-email/page.tsx` |
| 8 | `/candidate/login` | (auth) | `(auth)/candidate/login/page.tsx` |
| 9 | `/candidate/signup` | (auth) | `(auth)/candidate/signup/page.tsx` |
| 10 | `/candidate/forgot-password` | (auth) | `(auth)/candidate/forgot-password/page.tsx` |
| 11 | `/candidate/reset-password` | (auth) | `(auth)/candidate/reset-password/page.tsx` |
| 12 | `/candidate/verify-email` | (auth) | `(auth)/candidate/verify-email/page.tsx` |
| 13 | `/company/dashboard` | (app) | `(app)/company/dashboard/page.tsx` |
| 14 | `/company/jobs` | (app) | `(app)/company/jobs/page.tsx` |
| 15 | `/company/jobs/[job_id]/edit` | (app) | `(app)/company/jobs/[job_id]/edit/page.tsx` |
| 16 | `/company/jobs/[job_id]/invites` | (app) | `(app)/company/jobs/[job_id]/invites/page.tsx` |
| 17 | `/company/jobs/[job_id]/interviews/[interview_id]` | (app) | `(app)/company/jobs/[job_id]/interviews/[interview_id]/page.tsx` |
| 18 | `/company/candidates` | (app) | `(app)/company/candidates/page.tsx` |
| 19 | `/company/settings/profile` | (app) | `(app)/company/settings/profile/page.tsx` |
| 20 | `/company/settings/password` | (app) | `(app)/company/settings/password/page.tsx` |
| 21 | `/company/settings/theme` | (app) | `(app)/company/settings/theme/page.tsx` |
| 22 | `/candidate/dashboard` | (app) | `(app)/candidate/dashboard/page.tsx` |
| 23 | `/candidate/interviews/[unique_id]` | (interview) | `(interview)/candidate/interviews/[unique_id]/page.tsx` |
| 24 | `/candidate/interviews/[unique_id]/device-check` | (interview) | `(interview)/candidate/interviews/[unique_id]/device-check/page.tsx` |
| 25 | `/candidate/interviews/[unique_id]/expired` | (interview) | `(interview)/candidate/interviews/[unique_id]/expired/page.tsx` |
| 26 | `/candidate/interviews/[unique_id]/record` | (interview) | `(interview)/candidate/interviews/[unique_id]/record/page.tsx` |
| 27 | `/candidate/interviews/thank-you` | (interview) | `(interview)/candidate/interviews/thank-you/page.tsx` |
| 28 | `/api/auth/[...nextauth]` | (api) | `api/auth/[...nextauth]/route.ts` |

---

## 8. ALL MAJOR BACKEND API MODULES

### Module: Auth (`/api/auth`)
- Company signup, login, email verification, password reset, change-password, get profile, update profile, dashboard stats

### Module: Candidate (`/api/candidate`)
- Candidate signup, login, email verification, password reset, change-password, get profile, update profile, dashboard data, job detail by invitation, decrease-retake (stubbed — always throws error)

### Module: Jobs (`/api/jobs`)
- Create job (title only, all other fields set later via update)
- List jobs (with filters: status active/inactive, search)
- Get job by ID (or unique_id)
- Update job (all fields including questions upsert)
- Toggle job active/inactive status
- Delete job (soft delete — sets `deleted_at`)
- Delete question by ID
- Get job questions by unique_id

### Module: Invitations (`/api/invitation`)
- Create invitation (with duplicate check, active invitation check, expiry old invitations)
- Lookup candidate by email (returns existing candidate profile)
- List invitations for a job (by status)
- List company candidates (across all jobs, by status)
- Delete invitation
- Update invitation status
- Save/update review (rating 1-5, review text)
- Get attempt detail (invite, review, session, Q&A, media, results)

### Module: Candidate Interview (`/api/candidate/interview`)
- Start interview (creates session, generates initial question)
- Get question audio (TTS via ElevenLabs)
- Get STT token (ElevenLabs realtime scribe token)
- Submit answer (saves answer, calls Gemini for evaluation + next question, returns next question or outro)
- Complete interview (generates final Gemini report, saves results, triggers media merge)
- Upload media chunk (camera/screen WebM chunks to Cloudinary)

### Module: Themes (`/api/themes`)
- CRUD for themes (title, logo upload, theme_color, company_name, is_default)
- Logo/file upload handled via multipart

### Module: Countries (`/api/countries`)
- List countries with id, name, dial code

---

## 9. AI-RELATED FUNCTIONALITY

### 9.1 Google Gemini AI (file: `services/gemini.service.js`)

**Integration:** `@google/genai` SDK (GoogleGenAI class)
**Model:** Configured via `GEMINI_MODEL` env variable
**API Key:** `GEMINI_API_KEY` env variable

**Two main functions:**

#### A. `evaluateAnswer()` — Real-time Interview Evaluation

**Inputs:**
- Job details (title, description, experience_min, experience_max)
- Current question text
- Candidate's answer transcript
- Previous Q&A history
- Remaining interview time in seconds

**What Gemini does:**
1. Evaluates the candidate's answer on: correctness, relevance, technical depth, clarity, practical understanding, communication quality
2. Scores the answer from 1 to 10
3. Assigns quality: `poor`, `average`, `good`, or `excellent`
4. Decides next action: `follow_up` (drill deeper) or `new_topic` (move on)
5. Sets difficulty: `easy`, `medium`, or `hard` (based on candidate performance)
6. Generates the next interview question
7. Returns structured JSON

**Prompt strategy:**
- Acts as "AI technical interviewer conducting a professional job interview"
- Is given full job context, interview history, and current Q&A
- Instructed to avoid repeating questions, keep questions conversational, not reveal scores
- Temperature: 0.4
- Response format: `application/json`

**Validation (function: `validateGeminiResponse()`):**
- Validates score range (1-10)
- Validates quality enum
- Validates nextAction enum
- Validates difficulty enum
- Validates nextQuestion is non-empty string

#### B. `generateInterviewResult()` — Final Interview Report

**Called when:** Interview is completed (all questions answered or time expired)

**Inputs:**
- Job details
- Complete interview history (all Q&A pairs with scores and qualities)

**What Gemini generates:**
- `overall_score` (0-10)
- `technical_score` (0-10)
- `communication_score` (0-10)
- `relevance_score` (0-10)
- `strengths` (text paragraph)
- `weaknesses` (text paragraph)
- `summary` (text paragraph)
- `recommendation`: one of `strong_hire`, `hire`, `consider`, `no_hire`

**Temperature:** 0.2
**Response format:** `application/json`

**Retry Logic (function: `generateWithRetry()`):**
- Up to 3 retries on Gemini API errors
- Only retries on status codes: 429, 500, 502, 503, 504
- Exponential backoff: 1s, 2s, 4s delays

### 9.2 ElevenLabs AI (file: `services/elevenLabs.service.js`)

**Integration:** `@elevenlabs/elevenlabs-js` SDK

**Two functions:**

#### A. `textToSpeech()` — AI Voice for Questions

- Converts interview question text to MP3 audio
- Model: `eleven_flash_v2_5`
- Voice: configured via `ELEVENLABS_VOICE_ID` env variable
- Output format: `mp3_44100_128`
- Returns audio buffer

#### B. `createRealtimeSTTToken()` — Speech-to-Text Token

- Creates a single-use token for ElevenLabs realtime scribe (STT)
- Used by the frontend for real-time speech recognition during the interview

### 9.3 AI Interview Flow

1. **Start:** Gemini is NOT called — a hardcoded introductory question is generated based on candidate name and job title (function: `getInitialQuestion()`)
2. **Per question cycle:** Candidate speaks → ElevenLabs STT transcribes → transcript sent to Gemini → Gemini evaluates AND generates next question → next question converted to speech via ElevenLabs TTS → candidate hears it
3. **Interview completion:** All Q&A sent to Gemini → generates comprehensive report with scores, strengths, weaknesses, recommendation
4. **Dev mode special behavior:** Interview caps at 3 questions (hardcoded `DEV_MAX_QUESTIONS = 3`) for testing. Production relies purely on time-based completion.

---

## 10. INTERVIEW WORKFLOW

### Complete Interview Lifecycle

```
1. RECRUITER creates a job
2. RECRUITER invites candidate (creates invitation with expiry)
3. CANDIDATE receives invitation (status=1)
4. CANDIDATE views job detail page
5. CANDIDATE does device check (camera + microphone)
6. CANDIDATE starts interview → session created (status=in_progress, invitation→status=2)
7. AI asks introduction question (TTS)
8. LOOP: Candidate records answer (STT) → Gemini evaluates → generates next question → TTS
9. Interview ends (time expires OR manual "End interview")
10. Gemini generates final report (scores, strengths, weaknesses, recommendation)
11. Interview session → status=completed, invitation→status=3 (Ready for Review)
12. Media chunks merged asynchronously into final video
13. RECRUITER reviews: sees Q&A, AI scores, camera/screen recordings, manual review form
14. RECRUITER takes action: shortlist (status=4) or reject (status=5)
```

### Interview Session Configuration

- **Duration:** 1 hour (hardcoded: `60 * 60` seconds)
- **Minimum questions:** 6 (defined but enforcement varies between dev/prod)
- **Production behavior:** Time-boxed — interview ends when timer expires, however many questions answered
- **Dev behavior:** Capped at 3 questions OR time expiry (whichever first)

### Resume Functionality

- If a candidate's session has `in_progress` status, navigating back to the interview resumes where they left off
- Returns current question, elapsed time, remaining time

---

## 11. CANDIDATE WORKFLOW

### Candidate Dashboard (`/candidate/dashboard`)

**What it actually does based on code:**
- Displays a list of active job invitations for the logged-in candidate
- Each card shows the job title and invitation status
- Filters out expired invitations (client-side check against `expiry_date`)
- Filters out jobs that are no longer active (`is_active !== 1`)
- Shows "resume" option for in-progress sessions
- Handles auto-expiry of abandoned in-progress sessions
- Shows a "No job invitations found" empty state
- Fetched via `useCandidateGetDashboardDataQuery()` → `GET /api/candidate/dashboard`

### Interview Landing Page (`/candidate/interviews/[unique_id]`)

**What it actually shows:**
- Job description (sanitized HTML via DOMPurify)
- Interview details sidebar: interview type ("AI Interview"), company name, expiry date
- "Continue to device check" button
- Terms & Conditions link

### Device Check Page (`/candidate/interviews/[unique_id]/device-check`)

- Camera and microphone selection/preview
- Mic level detection
- Device permission prompts

### Interview Record Page (`/candidate/interviews/[unique_id]/record`)

**UI layout (from code):**
- Header with interview job info + "End interview" button
- Main area: AI Interviewer visualization (animated), QuestionCard with transcript display
- Sidebar: CandidateCamera (video preview), InterviewTimer, info text
- Hidden audio element for TTS playback
- StartInterview overlay (before recording begins)

**Technical flow (from `useInterviewFlow.ts`):**
1. `startInterview()`:
   - Gets camera stream via `useMediaRecorderCore`
   - Gets screen share stream via `useScreenShare`
   - Creates interview session via API
   - Starts camera chunk recorder (10s intervals)
   - Starts screen chunk recorder (10s intervals, 800kbps bitrate)
2. On each question: audio plays via TTS → candidate answers → STT transcribes → submit answer → next question plays
3. Answer flow: toggle recording start/stop, STT captures transcript, on stop → submit answer API
4. When outro plays: stops chunk recorders, completes interview API, navigates to thank-you page
5. Manual end: stops all streams, completes session, navigates to thank-you

### Thank You Page (`/candidate/interviews/thank-you`)

- Confirmation screen after interview completion

---

## 12. RECRUITER/ADMIN WORKFLOW

### Company Dashboard (`/company/dashboard`)

**What it actually shows:**
- 3 metric cards:
  1. **Jobs count** — total jobs (not soft-deleted)
  2. **Candidates count** — total invitations across all jobs
  3. **Themes count** — total branding themes
- Each card links to respective management page
- Personalized welcome message with first name
- Fetched via `useGetDashboardDataQuery()` → `GET /api/auth/dashboard`

### Jobs Management (`/company/jobs`)

**Implemented features:**
- Tabbed view: Active / Inactive jobs (with count badges)
- Search by job title
- Create new job (modal with title input only — creates with `is_active=0`)
- List jobs with invitation summary counts (invited, ready for review, shortlisted, closed)
- Toggle job status (activate/deactivate) with confirmation dialog
- Activation validation: job must have at least 1 question before activating
- Navigation to edit page after creation

### Job Edit Page (`/company/jobs/[job_id]/edit`)

**Form fields (from code):**
- Job Title (required)
- Employment Type (select from enum)
- Work Mode (select from enum)
- Location
- Openings (required)
- Experience Min / Max
- Branding Color And Logo (theme select)
- Description (rich text editor — TipTap)
- Form dirty detection with beforeunload/popstate warnings

**Submitted data validation:**
- Description sanitized via DOMPurify (allowed tags: p, br, strong, b, em, i, u, ul, ol, li, blockquote, pre, code, h1-h3, a; allowed attributes: href, target, rel)

**API call:** `PATCH /api/jobs/:id` — updates job fields + upserts questions

### Candidate Invites (`/company/jobs/[job_id]/invites`)

**Implemented features:**
- Tabbed view: Invited, Ready for Review, Shortlisted, Closed (with counts)
- Search candidates by name/email/phone
- Invite candidate form (first_name, last_name, email, phone_code, phone_number)
- Email auto-lookup: entering email fetches existing candidate profile to auto-fill
- Invite link copy button on candidate cards
- Cancel invitation (triggers delete)
- Status change actions on non-invited tabs: move to review, shortlist, reject
- Visibility toggle: invite form hidden when candidates exist; toggle button to show/hide

### Company Candidates (`/company/candidates`)

**Implemented features:**
- Tabbed view across all jobs: All, Invited, Ready for Review, Shortlisted, Closed
- Search across all candidate fields (name, email, phone, job title, status)
- "Add candidate" modal (with job selector dropdown, email lookup, all candidate fields)
- Status change actions: move to review, shortlist, reject, cancel
- Candidate cards show job title association

### Interview Review Page (`/company/jobs/[job_id]/interviews/[interview_id]`)

**Implemented features:**
- Back navigation to candidates list
- Candidate info card: name, email, status badge, answered/total count
- AI Score card: overall, technical, communication, relevance scores (with recommendation badge)
- Strengths, weaknesses, summary paragraphs
- Media panels: Camera stream and Display (screen) stream
- Media status handling: pending, processing, ready, failed (with error messages)
- VideoPlayer component with HLS streaming support
- Q&A list: each question with sequence number, difficulty badge, score badge, quality badge, question text, candidate answer transcript, AI feedback
- Review form card (rating 1-5 + text review, separate component)
- Status actions: move to review (from shortlisted), shortlist (from review), reject, move back to review (from rejected)

### Settings Pages

**Profile (`/company/settings/profile`):**
- Edit company profile: first_name, last_name, organization_name, phone_number, country (select), profile_picture (upload)
- Uses FormData for submission (multipart for image upload)

**Password (`/company/settings/password`):**
- Change password form: old_password, new_password

**Theme (`/company/settings/theme`):**
- List all themes with logo, name, company name, color swatch
- Create/edit theme modal: theme name, custom company name, logo upload, theme color (hex color picker), is_default toggle
- Delete theme with confirmation dialog
- Edit functionality: pre-fills form from existing theme data

---

## 13. MEDIA/AUDIO/VIDEO FUNCTIONALITY

### Camera and Microphone Management

**Hook:** `useMediaRecorderCore.ts`

**Implemented capabilities:**
- Enumerate video and audio input devices
- Get user media stream with specific device selection
- Device switching (camera, microphone) without full page reload
- Microphone level analysis via Web Audio API (AnalyserNode, frequency analysis)
- Mic verification (level > 5 threshold)
- Error handling for all common getUserMedia errors (NotAllowedError, NotFoundError, NotReadableError, OverconstrainedError, SecurityError)
- MediaRecorder with configurable MIME type detection (WebM VP9/VP8 preferred)
- Recording modes: video and audio
- Timeslice-based chunk emission (configurable interval)
- `requestData()` for manual chunk capture during recording
- Cleanup: stop all tracks, disconnect audio context, cancel animation frames

### Screen Sharing

**Hook:** `useScreenShare` (file: `record/hooks/useScreenShare.ts`)

**Implemented capabilities:**
- `getDisplayMedia()` for screen capture
- Fallback error messages when screen share denied
- Auto-cleanup on track ended

### Interview Chunk Recording

**Hook:** `useInterviewChunkRecorder`

**Implemented capabilities:**
- Records camera and screen as separate tracks simultaneously
- Chunks every 10 seconds (`chunkDuration: 10000`)
- Uploads each chunk via `POST /api/candidate/interview/session/:sessionUniqueId/media/chunk`
- Two recorders: camera (default bitrate) and screen (800kbps video bitrate)
- Deduplication: returns existing chunk if already uploaded (by chunk_index)
- Upload state tracking (isUploading)

### ElevenLabs STT (Speech-to-Text)

**Hook:** `useElevenLabsSTT`

**Implemented capabilities:**
- Fetches STT token from `GET /api/candidate/interview/session/:sessionUniqueId/stt-token`
- Uses ElevenLabs realtime scribe WebSocket
- Exposes: transcript, partialTranscript, isListening state
- Start/stop/reset controls

### Question Audio Playback (TTS)

**Hook:** `useQuestionAudio`

**Implemented capabilities:**
- Fetches audio from `GET /api/candidate/interview/session/:sessionUniqueId/question/:questionUniqueId/audio`
- Returns audio as blob → object URL
- Play/pause with state tracking: isAISpeaking, isAudioLoading, canAnswer
- Event handlers: loadstart, canplay, play, ended, error

### Cloudinary Video Storage

**File:** `plugins/cloudinary.plugin.js`

**Implemented capabilities:**
- Upload buffer to Cloudinary with auto-detection of format (file-type)
- Video upload with resource_type: "video"
- Image optimization (quality: auto, fetch_format: auto) for non-SVG
- Video optimization (H.264/AAC re-encode to MP4)
- HLS streaming URL generation (`streaming_profile: auto`, format: m3u8)
- Thumbnail generation for videos (400x225, start_offset: auto)
- SVG handling (no optimization, direct serve)
- Video concatenation: multi-pass batch merging (15 chunks per batch) with intermediate uploads
- Cleanup of intermediate assets after final merge
- Destroy/delete assets

### Media Merge Pipeline

**File:** `candidateInterview.service.js` (merge functions)

**Flow:**
1. Interview completes → `scheduleInterviewMediaMerge()` enqueues merge via `setImmediate`
2. `enqueueInterviewMediaMerge()` inserts rows into `interview_session_media` (camera + screen, status=pending)
3. `mergeInterviewMedia()` processes each media type
4. `mergeSessionMediaType()`: claims row (sets processing), fetches chunks ordered by chunk_index, calls `cloudinary.concatenateVideos()`, updates row with final URLs, cleans up individual chunks
5. `processPendingMediaMerges()`: periodic retry for failed/stuck merges (15-minute timeout for processing status)

**Pending merge retry strategy:** Also exists as standalone `mediaMerge.plugin.js` for periodic processing.

---

## 14. DATABASE ENTITIES AND RELATIONSHIPS

See Section 4 above for full table inventory and relationship diagram.

### Key Relationship Details

- **Soft delete pattern:** Jobs use `deleted_at` column (set to NOW() on delete), not actual row deletion
- **Unique ID pattern:** Jobs, invitations, interview sessions, questions, answers all use separate `unique_id` columns (string-based, not auto-increment) for external/public-facing identifiers
- **Slug generation:** Jobs have auto-generated slugs from title
- **Invitation lifecycle:** Status codes 1→2→3→(4|5|6|7) with transitions managed through invitation status updates
- **Interview session lifecycle:** in_progress → completed | expired

---

## 15. EXTERNAL SERVICES/APIs

| Service | Purpose | Integration Method | Config Keys |
|---------|---------|-------------------|-------------|
| **Google Gemini** | AI interview evaluation + report generation | `@google/genai` SDK | `GEMINI_API_KEY`, `GEMINI_MODEL` |
| **ElevenLabs** | Text-to-Speech (question audio) + Speech-to-Text token | `@elevenlabs/elevenlabs-js` SDK | `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` |
| **Cloudinary** | Video/image upload, storage, streaming, concatenation | `cloudinary` npm package (v2) | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Google reCAPTCHA v3** | Bot protection on login/signup | HTTP POST to `google.com/recaptcha/api/siteverify` | `RECAPTCHA_SECRET_KEY` (backend), `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` (frontend) |
| **MySQL** | Primary database | `@fastify/mysql` | `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` |
| **Nodemailer** | Email sending (verification, password reset) | `nodemailer` via mailer plugin | `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` |

---

## 16. IMPORTANT VALIDATIONS AND PERMISSION CHECKS

### Backend Validations

**Auth:**
- Company signup: duplicate email check → "Company already exists" (400)
- Candidate signup: duplicate email check across BOTH candidates AND companies tables → "Email is already registered" (400)
- Login: email verified check → "Email not verified" (403)
- Password comparison via bcrypt

**Jobs:**
- Create: duplicate title check within company → "Job with this title already exists" (400)
- Activate: must have at least 1 question → "Job must have at least one question before activating" (400)
- Update: ownership check (company_id match)
- Delete: ownership check

**Invitations:**
- Create: verifies job belongs to company and is active (400/404)
- Create: checks for existing active invitation for same job+email → "An active invitation already exists" (400)
- Create: expires old invitations (status=1 with past expiry → status=6)
- Delete: ownership check (company_id + id)
- Status update: ownership check

**Interview:**
- Start: invitation ownership (candidate email + invitation unique_id), invitation status (must be 1 or 2)
- Start: job must be active
- Start: invitation not expired (auto-expires if past expiry_date)
- Start: prevents duplicate sessions — resumes existing or rejects if already completed
- Submit answer: session ownership (candidate_id), session must be in_progress
- Submit answer: prevents duplicate answers (409 Conflict)
- Submit answer: validates questionUniqueId, transcript (non-empty), durationSeconds (finite, >= 0)
- Media upload: mediaType must be 'camera' or 'screen', chunkIndex integer >= 0, duration > 0
- Media upload: MIME type whitelist (video/webm, video/mp4, video/x-matroska, application/octet-stream)
- Media upload: session must be in_progress or completed, and not expired

**Themes:**
- Create: duplicate title check within company → "Theme title already exists" (400)
- Update: ownership check

**Reviews:**
- Rating: must be number, 1-5 range
- All fields required (invite_id, rating, review)

**General:**
- reCAPTCHA v3 score threshold: > 0.5 (skipped in development)
- Rate limiting (via `rateLimit.plugin.js`)
- JWT expiry verification in middleware

### Frontend Validations

- Job creation: title required
- Job edit: title required, employment_type required, work_mode required, openings required, theme_id required
- Theme creation: title required, theme_color required (hex validation), is_default required
- Login: email + password required (handled by NextAuth)
- Form dirty detection with navigation warnings (beforeunload, popstate)

---

## PAGE INVENTORY

---

### PAGE: Landing Page
- **ROUTE:** `/`
- **PURPOSE:** Public landing page for the AI Interview platform
- **USER ROLE:** Public (unauthenticated)
- **MAIN FEATURES:** Marketing page
- **UI SECTIONS:** Landing content with landing.css styling
- **USER ACTIONS:** Navigate to login/signup
- **API ENDPOINTS USED:** None (static)
- **DATABASE DATA USED:** None
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** None
- **PERMISSIONS:** None
- **IMPORTANT COMPONENTS:** None identified
- **IMPORTANT HOOKS:** None
- **IMPORTANT STATE MANAGEMENT:** None
- **USER FLOW:** Visitor → Landing page → Login/Signup
- **DEPENDENCIES:** `landing.css`
- **NOTABLE TECHNICAL IMPLEMENTATION:** Static public route outside auth

---

### PAGE: Terms & Conditions
- **ROUTE:** `/terms`
- **PURPOSE:** Display terms and conditions
- **USER ROLE:** Public
- **MAIN FEATURES:** Static legal page
- **UI SECTIONS:** Terms text
- **USER ACTIONS:** Read only
- **API ENDPOINTS USED:** None
- **DATABASE DATA USED:** None
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** None
- **PERMISSIONS:** None
- **IMPORTANT COMPONENTS:** None
- **IMPORTANT HOOKS:** None
- **IMPORTANT STATE MANAGEMENT:** None
- **USER FLOW:** Any → Terms page (referenced from interview pages)
- **DEPENDENCIES:** None
- **NOTABLE TECHNICAL IMPLEMENTATION:** Referenced in interview flow as "Terms & Conditions" link

---

### PAGE: Company Login
- **ROUTE:** `/company/login`
- **PURPOSE:** Authenticate company/recruiter users
- **USER ROLE:** Public (Company)
- **MAIN FEATURES:** Email/password login form with reCAPTCHA, "Remember me" option
- **UI SECTIONS:** Login form
- **USER ACTIONS:** Submit credentials, navigate to signup, forgot password
- **API ENDPOINTS USED:** `POST /api/auth/login` (via NextAuth credentials provider)
- **DATABASE DATA USED:** `companies` table (email, password, email_verified)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Email required, password required, reCAPTCHA token required
- **PERMISSIONS:** None (public)
- **IMPORTANT COMPONENTS:** NextAuth signIn form
- **IMPORTANT HOOKS:** None custom
- **IMPORTANT STATE MANAGEMENT:** NextAuth session
- **USER FLOW:** Company user → Login → Dashboard (on success)
- **DEPENDENCIES:** NextAuth.js, Google reCAPTCHA
- **NOTABLE TECHNICAL IMPLEMENTATION:** Custom NextAuth CredentialsProvider with role-based endpoint routing

---

### PAGE: Company Signup
- **ROUTE:** `/company/signup`
- **PURPOSE:** Register new company account
- **USER ROLE:** Public
- **MAIN FEATURES:** Signup form with organization details
- **UI SECTIONS:** Signup form (organization_name, first_name, last_name, email, password, country, phone_number)
- **USER ACTIONS:** Submit registration
- **API ENDPOINTS USED:** `POST /api/auth/signup` (via RTK Query `useSignupMutation`)
- **DATABASE DATA USED:** `companies` (INSERT), `countries` (read for dropdown)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** reCAPTCHA token, duplicate email check (backend)
- **PERMISSIONS:** None (public)
- **IMPORTANT COMPONENTS:** React Hook Form, Country select
- **IMPORTANT HOOKS:** `useSignupMutation`
- **IMPORTANT STATE MANAGEMENT:** RTK Query mutation
- **USER FLOW:** Visitor → Signup → Verify email → Login
- **DEPENDENCIES:** react-hook-form, reCAPTCHA
- **NOTABLE TECHNICAL IMPLEMENTATION:** Email verification token generation with 1-hour expiry

---

### PAGE: Company Forgot Password / Reset Password / Verify Email
- **ROUTES:** `/company/forgot-password`, `/company/reset-password`, `/company/verify-email`
- **PURPOSE:** Standard auth recovery flows
- **USER ROLE:** Public
- **MAIN FEATURES:** Email input for forgot password, token-based reset, email verification via token
- **UI SECTIONS:** Form for each flow
- **USER ACTIONS:** Request reset, submit new password with token, verify email via link
- **API ENDPOINTS USED:** `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/verify-email`
- **DATABASE DATA USED:** `companies` (email_verification_token, password), `company_password_reset_tokens`
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Token expiry check (1 hour), token validity
- **PERMISSIONS:** None (public)
- **IMPORTANT COMPONENTS:** Form components
- **IMPORTANT HOOKS:** `useForgotPasswordMutation`, `useResetPasswordMutation`, `useResendVerificationMutation`
- **IMPORTANT STATE MANAGEMENT:** RTK Query mutations
- **USER FLOW:** Forgot password → Email with link → Reset password → Login; or Signup → Verify email → Login
- **DEPENDENCIES:** Nodemailer (backend)
- **NOTABLE TECHNICAL IMPLEMENTATION:** Crypto-random 32-byte hex tokens, 1-hour expiry, token cleanup after use

---

### PAGE: Candidate Login
- **ROUTE:** `/candidate/login`
- **PURPOSE:** Authenticate candidate users
- **USER ROLE:** Public (Candidate)
- **MAIN FEATURES:** Email/password login with reCAPTCHA
- **UI SECTIONS:** Login form
- **USER ACTIONS:** Submit credentials
- **API ENDPOINTS USED:** `POST /api/candidate/login` (via NextAuth)
- **DATABASE DATA USED:** `candidates` table
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** reCAPTCHA, email verified check
- **PERMISSIONS:** None (public)
- **IMPORTANT COMPONENTS:** NextAuth signIn
- **NOTABLE TECHNICAL IMPLEMENTATION:** Same NextAuth provider, role-based endpoint selection

---

### PAGE: Candidate Signup
- **ROUTE:** `/candidate/signup`
- **PURPOSE:** Register new candidate account
- **USER ROLE:** Public
- **MAIN FEATURES:** Signup form (first_name, last_name, email, password, country, phone_number)
- **USER ACTIONS:** Submit registration
- **API ENDPOINTS USED:** `POST /api/candidate/signup`
- **DATABASE DATA USED:** `candidates` (INSERT), checks `companies` for duplicate email too
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Duplicate email across both candidates AND companies
- **PERMISSIONS:** None (public)
- **IMPORTANT HOOKS:** `useCandidateSignupMutation`
- **NOTABLE TECHNICAL IMPLEMENTATION:** On signup, syncs name/phone to open invitations via `syncInvitationsFromCandidate()`

---

### PAGE: Candidate Forgot Password / Reset Password / Verify Email
- **ROUTES:** `/candidate/forgot-password`, `/candidate/reset-password`, `/candidate/verify-email`
- **PURPOSE:** Auth recovery for candidates
- **Same structure as company equivalents but using `/api/candidate/*` endpoints and `candidates` table**

---

### PAGE: Company Dashboard
- **ROUTE:** `/company/dashboard`
- **PURPOSE:** Overview of company's hiring metrics
- **USER ROLE:** Company (authenticated)
- **MAIN FEATURES:** Displays 3 metric cards: total jobs count, total candidates count, total themes count
- **UI SECTIONS:** Header with personalized welcome, 3 grid cards with counts and navigation links
- **USER ACTIONS:** Click card → navigate to Jobs/Candidates/Themes management
- **API ENDPOINTS USED:** `GET /api/auth/dashboard`
- **DATABASE DATA USED:** `jobs` (COUNT where deleted_at IS NULL), `themes` (COUNT), `invitations JOIN jobs` (COUNT)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Auth required
- **PERMISSIONS:** `authenticateCompany` middleware
- **IMPORTANT COMPONENTS:** Link cards with icons
- **IMPORTANT HOOKS:** `useGetDashboardDataQuery`, `useSession`
- **IMPORTANT STATE MANAGEMENT:** RTK Query
- **USER FLOW:** Login → Dashboard → Navigate to sub-modules
- **DEPENDENCIES:** react-icons (BsBriefcase, BsPeople, MdOutlineColorLens), lucide-react
- **NOTABLE TECHNICAL IMPLEMENTATION:** Dark theme with radial gradient atmosphere, CSS grid cards, animated hover states

---

### PAGE: Jobs Management
- **ROUTE:** `/company/jobs`
- **PURPOSE:** List, create, and manage job postings
- **USER ROLE:** Company (authenticated)
- **MAIN FEATURES:** Tabbed list (Active/Inactive with counts), search by title, create job modal, toggle job status
- **UI SECTIONS:** Tabs bar, search form, create button, job cards list, create dialog, status change confirmation dialog
- **USER ACTIONS:** Switch tabs (active/inactive), search jobs, open create modal, submit new job (title only), toggle job status (activate/deactivate), navigate to job edit page
- **API ENDPOINTS USED:** `GET /api/jobs?status=&search=`, `POST /api/jobs`, `PATCH /api/jobs/:unique_id/toggle-status`
- **DATABASE DATA USED:** `jobs` (SELECT with filters, INSERT, UPDATE is_active), `invitations` (aggregated counts per job)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Job title required (frontend), duplicate title check (backend), activation requires at least 1 question (backend)
- **PERMISSIONS:** `authenticateCompany` — all job operations scoped to `company_id`
- **IMPORTANT COMPONENTS:** JobCard, Tabs, Dialog, Button, Input
- **IMPORTANT HOOKS:** `useGetJobsQuery`, `useCreateJobMutation`, `useUpdateJobStatusMutation`, `useForm`
- **IMPORTANT STATE MANAGEMENT:** RTK Query with "Jobs" tag invalidation
- **USER FLOW:** Dashboard → Jobs → Create → Edit job details → Activate → Invite candidates
- **DEPENDENCIES:** react-hook-form, react-icons, react-toastify
- **NOTABLE TECHNICAL IMPLEMENTATION:** URL-based tab/search state management, RTK Query auto-refetch on mutation invalidation

---

### PAGE: Job Edit
- **ROUTE:** `/company/jobs/[job_id]/edit`
- **PURPOSE:** Edit complete job details including description and questions
- **USER ROLE:** Company (authenticated)
- **MAIN FEATURES:** Full job edit form with all fields, rich text description editor, theme selection, form dirty detection
- **UI SECTIONS:** "Job Info" card (title, employment type, work mode, location, openings, experience range, theme selector, rich text editor), "Manage Candidates" link button, Save button
- **USER ACTIONS:** Edit all job fields, select theme, write formatted description, save
- **API ENDPOINTS USED:** `GET /api/jobs/:unique_id`, `PATCH /api/jobs/:id`, `GET /api/themes`
- **DATABASE DATA USED:** `jobs` (SELECT, UPDATE), `job_questions` (upsert), `themes` (SELECT for dropdown)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Title required, employment_type required, work_mode required, openings required, DOMPurify HTML sanitization on description
- **PERMISSIONS:** `authenticateCompany`
- **IMPORTANT COMPONENTS:** Editor (TipTap-based rich text editor), Controller (react-hook-form), Select, FormProvider
- **IMPORTANT HOOKS:** `useGetJobByIdQuery`, `useUpdateJobMutation`, `useGetThemesQuery`, `useForm` with Controller
- **IMPORTANT STATE MANAGEMENT:** Redux `isFormDirty` state, beforeunload/popstate navigation guards
- **USER FLOW:** Jobs list → Click job → Edit page → Modify fields → Save → View invites
- **DEPENDENCIES:** TipTap editor, DOMPurify, react-hook-form
- **NOTABLE TECHNICAL IMPLEMENTATION:** Unsaved changes protection with beforeunload event + popstate interception, DOMPurify HTML sanitization with whitelist

---

### PAGE: Job Invites (Candidate Management per Job)
- **ROUTE:** `/company/jobs/[job_id]/invites`
- **PURPOSE:** Manage candidates invited to a specific job
- **USER ROLE:** Company (authenticated)
- **MAIN FEATURES:** Tabbed candidate list by status, invite form, email auto-lookup, status change actions, delete invitation
- **UI SECTIONS:** Job title header with edit link, tabs (Invited/Ready for Review/Shortlisted/Closed with counts), search bar, invite form (toggleable), candidate cards with invite link copy, status change dialog, delete confirmation dialog
- **USER ACTIONS:** Invite candidates, search, copy invite link, change status (move to review, shortlist, reject), cancel invitation, navigate to interview review
- **API ENDPOINTS USED:** `GET /api/invitation?job_id=&status=`, `POST /api/invitation`, `PATCH /api/invitation/update-status/:id`, `DELETE /api/invitation/:id`, `GET /api/invitation/lookup-candidate?email=`
- **DATABASE DATA USED:** `invitations`, `jobs`, `countries`, `candidates` (lookup)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Job must belong to company and be active, no duplicate active invitations for same job+email
- **PERMISSIONS:** `authenticateCompany` — all invitation operations scoped to `company_id`
- **IMPORTANT COMPONENTS:** CandidateCard, InviteCandidateForm, Tabs, Dialog
- **IMPORTANT HOOKS:** `useGetInvitationsQuery`, `useCreateInvitationMutation`, `useUpdateInitationStatusMutation`, `useDeleteInitationMutation`, `useLazyLookupCandidateByEmailQuery`
- **IMPORTANT STATE MANAGEMENT:** RTK Query "Invitations" tag invalidation, URL-based tab/search state
- **USER FLOW:** Job edit → Manage Candidates → Invite tab → Invite candidate → Candidate receives email
- **DEPENDENCIES:** react-toastify, react-icons
- **NOTABLE TECHNICAL IMPLEMENTATION:** Email auto-lookup (fetches existing candidate by email to pre-fill form), smart visibility toggle (invite form hidden when candidates exist to prevent clutter)

---

### PAGE: Interview Review (Recruiter View)
- **ROUTE:** `/company/jobs/[job_id]/interviews/[interview_id]`
- **PURPOSE:** Review candidate's complete interview performance
- **USER ROLE:** Company (authenticated)
- **MAIN FEATURES:** Candidate info, AI scorecard (overall/technical/communication/relevance scores + recommendation), AI summary/strengths/weaknesses, camera + screen video playback, Q&A transcript list with AI feedback per answer, manual review form, status actions
- **UI SECTIONS:** Back navigation, candidate card (name, email, status badge, answered/total count, status action buttons), ScoreCard, ReviewFormCard, MediaPanel (camera + display with HLS streaming), Q&A accordion list (question text, difficulty badge, score badge, quality badge, candidate answer, AI feedback)
- **USER ACTIONS:** Play interview recordings, read AI scores and feedback, submit manual review (rating 1-5 + text), change candidate status (shortlist, reject, move to review, move back to review from rejected)
- **API ENDPOINTS USED:** `GET /api/invitation/attempt-detail/:job_unique_id/:invite_unique_id`, `PATCH /api/invitation/save-review`, `PATCH /api/invitation/update-status/:id`
- **DATABASE DATA USED:** `invitations`, `invitation_reviews`, `interview_sessions`, `interview_questions`, `interview_answers`, `interview_results`, `interview_session_media`, `jobs`, `countries`
- **AI FUNCTIONALITY:** Gemini-generated scores (overall, technical, communication, relevance), strengths, weaknesses, summary, recommendation (strong_hire/hire/consider/no_hire), per-question AI feedback and score
- **VALIDATIONS:** invite_id, rating (1-5), review text required for review submission
- **PERMISSIONS:** `authenticateCompany` — all data scoped to `company_id`
- **IMPORTANT COMPONENTS:** VideoPlayer, ReviewFormCard, Badge, Tabs (mobile media toggle), Tooltip
- **IMPORTANT HOOKS:** `useGetAttemptDetailQuery`, `useUpdateInitationStatusMutation`, `useSaveReviewMutation`
- **IMPORTANT STATE MANAGEMENT:** RTK Query, optimistic cache update for review
- **USER FLOW:** Candidates list → Click candidate → Interview review page → Review AI scores + recordings → Submit manual review → Take action (shortlist/reject)
- **DEPENDENCIES:** react-icons, lucide-react, react-toastify
- **NOTABLE TECHNICAL IMPLEMENTATION:** HLS video streaming via Cloudinary, dual media panels (camera + screen), AI recommendation badge with color coding, RTK Query cache update on review save (updates draft without refetch)

---

### PAGE: Company Candidates (All Candidates)
- **ROUTE:** `/company/candidates`
- **PURPOSE:** Cross-job view of all candidates for the company
- **USER ROLE:** Company (authenticated)
- **MAIN FEATURES:** Unified view of all candidates across all jobs, tabbed by status (All/Invited/Ready for Review/Shortlisted/Closed), search, add candidate modal with job selector
- **UI SECTIONS:** Title, tabs with counts, search bar, add candidate button, candidate cards (with job title display), invite modal, status change dialogs
- **USER ACTIONS:** Filter by status, search, add candidate to any active job, change status, cancel invitation
- **API ENDPOINTS USED:** `GET /api/invitation/candidates?status=`, `GET /api/jobs?status=active`, `POST /api/invitation`, `PATCH /api/invitation/update-status/:id`
- **DATABASE DATA USED:** `invitations` (across all jobs), `jobs` (for dropdown + display), `countries`
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Same as job-level invites
- **PERMISSIONS:** `authenticateCompany`
- **IMPORTANT COMPONENTS:** CandidateCard (with showJobTitle prop), InviteCandidateForm (with showJobSelect prop)
- **IMPORTANT HOOKS:** `useGetCompanyCandidatesQuery`, `useGetJobsQuery`
- **IMPORTANT STATE MANAGEMENT:** RTK Query
- **USER FLOW:** Dashboard → Candidates → Filter/search → View candidates across jobs
- **NOTABLE TECHNICAL IMPLEMENTATION:** Multi-job aggregation with status counts, client-side search filtering across multiple fields

---

### PAGE: Company Settings - Profile
- **ROUTE:** `/company/settings/profile`
- **PURPOSE:** Edit company profile information
- **USER ROLE:** Company (authenticated)
- **MAIN FEATURES:** Edit first_name, last_name, organization_name, phone_number, country, profile_picture upload
- **UI SECTIONS:** SideMenu (Settings navigation), profile edit form
- **USER ACTIONS:** Update profile fields, upload profile picture, save
- **API ENDPOINTS USED:** `PATCH /api/auth/update-profile` (multipart FormData)
- **DATABASE DATA USED:** `companies` (UPDATE), `countries` (for dropdown)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Allowed fields whitelist (backend)
- **PERMISSIONS:** `authenticateCompany`
- **IMPORTANT COMPONENTS:** SideMenu, Input, Select
- **IMPORTANT HOOKS:** `useUpdateProfileMutation`
- **USER FLOW:** Settings → Profile → Edit → Save
- **NOTABLE TECHNICAL IMPLEMENTATION:** Profile picture upload via FormData/multipart

---

### PAGE: Company Settings - Password
- **ROUTE:** `/company/settings/password`
- **PURPOSE:** Change account password
- **USER ROLE:** Company (authenticated)
- **MAIN FEATURES:** Change password form (old_password, new_password)
- **UI SECTIONS:** SideMenu, password form
- **USER ACTIONS:** Submit password change
- **API ENDPOINTS USED:** `POST /api/auth/change-password`
- **DATABASE DATA USED:** `companies` (password update)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Old password must match (bcrypt compare), password hashing
- **PERMISSIONS:** `authenticateCompany`
- **IMPORTANT COMPONENTS:** SideMenu, Input
- **IMPORTANT HOOKS:** `useChangePasswordMutation`
- **USER FLOW:** Settings → Password → Enter old + new → Save
- **NOTABLE TECHNICAL IMPLEMENTATION:** bcrypt password verification before update

---

### PAGE: Company Settings - Theme (Custom Branding)
- **ROUTE:** `/company/settings/theme`
- **PURPOSE:** Manage branding themes for interview pages
- **USER ROLE:** Company (authenticated)
- **MAIN FEATURES:** CRUD for themes with name, logo upload, hex color picker, custom company name, default theme toggle
- **UI SECTIONS:** Theme list cards (logo, name, company name, color swatch, default badge, edit/delete buttons), create/edit modal (theme name, custom company name, logo upload, hex color picker with color panel, is_default select), delete confirmation dialog
- **USER ACTIONS:** Create theme, edit theme, delete theme, set as default, upload logo, pick color
- **API ENDPOINTS USED:** `GET /api/themes`, `POST /api/themes`, `PATCH /api/themes/:id`, `DELETE /api/themes/:id`
- **DATABASE DATA USED:** `themes` (CRUD)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Theme name required, hex color validation (isValidHex utility), is_default required, unique title within company
- **PERMISSIONS:** `authenticateCompany`
- **IMPORTANT COMPONENTS:** HexColorPicker (react-colorful), ReactSelect, Image (next/image), Badge
- **IMPORTANT HOOKS:** `useGetThemesQuery`, `useCreateThemeMutation`, `useUpdateThemeMutation`, `useDeleteThemeMutation`, `useForm` with Controller
- **USER FLOW:** Settings → Theme → Create/Edit/Delete themes → Assign themes to jobs
- **DEPENDENCIES:** react-colorful, react-select, react-icons
- **NOTABLE TECHNICAL IMPLEMENTATION:** Hex color picker with click-outside-to-close, FormData multipart for logo upload, is_default = 1 unflags other defaults

---

### PAGE: Candidate Dashboard
- **ROUTE:** `/candidate/dashboard`
- **PURPOSE:** Show candidate's active interview invitations
- **USER ROLE:** Candidate (authenticated)
- **MAIN FEATURES:** Lists active job invitations, shows in-progress sessions with resume option, handles expired sessions
- **UI SECTIONS:** Header with welcome message, job invitation cards list, empty state
- **USER ACTIONS:** View job details, resume in-progress interview, start new interview
- **API ENDPOINTS USED:** `GET /api/candidate/dashboard`
- **DATABASE DATA USED:** `invitations` (JOIN interview_sessions for latest session), `jobs`
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Filters: invitation status=1 (pending) with expiry > NOW, OR status=2 with in_progress session; only active jobs (is_active=1)
- **PERMISSIONS:** `authenticateCandidate`
- **IMPORTANT COMPONENTS:** InterviewCard, Skeleton (loading state), NotFound (empty state)
- **IMPORTANT HOOKS:** `useCandidateGetDashboardDataQuery`, `useSession`
- **USER FLOW:** Login → Dashboard → Click job → Interview landing page
- **NOTABLE TECHNICAL IMPLEMENTATION:** Auto-expiry of in-progress sessions during data fetch, client-side filtering of expired invitations, resume session support

---

### PAGE: Interview Landing (Candidate)
- **ROUTE:** `/candidate/interviews/[unique_id]`
- **PURPOSE:** Show job description and interview details before starting
- **USER ROLE:** Candidate (authenticated)
- **MAIN FEATURES:** Job description (sanitized HTML), interview details sidebar (type, company, expiry), "Continue to device check" button
- **UI SECTIONS:** InterviewJobHeader, "About this role" card (HTML description), "Interview details" card (type, company, expiry, CTA button, terms link)
- **USER ACTIONS:** View job details, navigate to device check, go back to dashboard
- **API ENDPOINTS USED:** `GET /api/candidate/job-detail/:inviteUniqueId`
- **DATABASE DATA USED:** `invitations`, `jobs`, `themes`, `countries`, `companies`
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Invitation ownership (email match), invitation not expired
- **PERMISSIONS:** `authenticateCandidate`
- **IMPORTANT COMPONENTS:** InterviewJobHeader, InvitationShimmer (loading), NotFound (empty description)
- **IMPORTANT HOOKS:** `useGetCandidateInviteJobDetailQuery`
- **USER FLOW:** Dashboard → Click job → Interview landing → Device check
- **DEPENDENCIES:** DOMPurify (sanitize job description HTML)
- **NOTABLE TECHNICAL IMPLEMENTATION:** Theme-aware button color (from job's theme_color), DOMPurify HTML sanitization

---

### PAGE: Device Check
- **ROUTE:** `/candidate/interviews/[unique_id]/device-check`
- **PURPOSE:** Verify camera and microphone before interview
- **USER ROLE:** Candidate (authenticated)
- **MAIN FEATURES:** Camera preview, microphone test with level meter, device selection
- **UI SECTIONS:** Camera preview, mic level indicator, device selectors
- **USER ACTIONS:** Select camera/mic, test microphone, proceed to interview
- **API ENDPOINTS USED:** None (local)
- **DATABASE DATA USED:** None (local)
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** Mic level detection (threshold > 5)
- **PERMISSIONS:** Browser media permissions
- **IMPORTANT COMPONENTS:** Device selectors, mic level visualizer
- **IMPORTANT HOOKS:** `useMediaRecorderCore` (getDevices, getStream, setVideoDevice, setAudioDevice, micLevel, isMicVerified)
- **USER FLOW:** Interview landing → Device check → Proceed → Interview record
- **NOTABLE TECHNICAL IMPLEMENTATION:** Web Audio API AnalyserNode for real-time mic level detection, device enumeration and switching

---

### PAGE: Interview Record (Live Interview)
- **ROUTE:** `/candidate/interviews/[unique_id]/record`
- **PURPOSE:** Conduct the actual AI-powered interview
- **USER ROLE:** Candidate (authenticated)
- **MAIN FEATURES:** AI interviewer with TTS audio, camera + screen recording, real-time STT transcription, question/answer cycle, timer, manual end
- **UI SECTIONS:** Header (job info + End Interview button), main area (AIInterviewer visualization + QuestionCard with transcript + answer controls), sidebar (CandidateCamera video preview, InterviewTimer, info text), StartInterview overlay (before starting), HiddenAudio element (TTS playback)
- **USER ACTIONS:** Start interview, listen to AI questions, speak answers (STT transcribes), click to start/stop recording, end interview manually, auto-navigate on completion
- **API ENDPOINTS USED:** `POST /api/candidate/interview/:inviteUniqueId/start`, `GET /api/candidate/interview/session/:sessionUniqueId/question/:questionUniqueId/audio`, `GET /api/candidate/interview/session/:sessionUniqueId/stt-token`, `POST /api/candidate/interview/session/:sessionUniqueId/answer`, `POST /api/candidate/interview/:sessionUniqueId/complete`, `POST /api/candidate/interview/session/:sessionUniqueId/media/chunk`
- **DATABASE DATA USED:** `interview_sessions`, `interview_questions`, `interview_answers`, `interview_media_chunks`, `invitations`, `jobs`
- **AI FUNCTIONALITY:** Gemini evaluates each answer + generates next question, ElevenLabs TTS for question audio, ElevenLabs STT for real-time transcription, Gemini generates final report on completion
- **VALIDATIONS:** Session ownership (candidate_id), session status checks (in_progress), duplicate answer prevention (409), media type/chunk validation, MIME type whitelist
- **PERMISSIONS:** `authenticateCandidate`
- **IMPORTANT COMPONENTS:** AIInterviewer, QuestionCard, CandidateCamera, InterviewTimer, StartInterview, HiddenAudio
- **IMPORTANT HOOKS:** `useInterviewFlow` (orchestrator), `useInterview`, `useQuestionAudio`, `useCandidateRecorder`, `useElevenLabsSTT`, `useInterviewChunkRecorder`, `useScreenShare`, `useMediaRecorderCore`
- **IMPORTANT STATE MANAGEMENT:** Redux (selectedDevices selector), local React state for interview flow
- **USER FLOW:** Device check → Start interview → AI asks introduction → Answer cycle → Timer expires or manual end → Thank you page
- **DEPENDENCIES:** ElevenLabs STT WebSocket, MediaRecorder API, getDisplayMedia API, Web Audio API
- **NOTABLE TECHNICAL IMPLEMENTATION:** 
  - Dual recording (camera + screen) as 10-second WebM chunks uploaded in real-time
  - ElevenLabs realtime scribe WebSocket integration
  - AI question audio fetched as blob → object URL playback
  - Session resume functionality (if candidate refreshes/reconnects)
  - Outro detection triggers auto-completion
  - Dev mode: capped at 3 questions; Production: time-based only
  - Chunk deduplication on re-upload

---

### PAGE: Interview Expired
- **ROUTE:** `/candidate/interviews/[unique_id]/expired`
- **PURPOSE:** Show expired interview message
- **USER ROLE:** Candidate (authenticated)
- **MAIN FEATURES:** Expiration notice
- **UI SECTIONS:** Expired message
- **USER ACTIONS:** Navigate back to dashboard
- **API ENDPOINTS USED:** None
- **DATABASE DATA USED:** None
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** None
- **PERMISSIONS:** None
- **NOTABLE TECHNICAL IMPLEMENTATION:** Simple informational page

---

### PAGE: Thank You
- **ROUTE:** `/candidate/interviews/thank-you`
- **PURPOSE:** Post-interview confirmation screen
- **USER ROLE:** Candidate (authenticated)
- **MAIN FEATURES:** Confirmation that interview was completed successfully
- **UI SECTIONS:** Thank you message
- **USER ACTIONS:** Navigate away
- **API ENDPOINTS USED:** None
- **DATABASE DATA USED:** None
- **AI FUNCTIONALITY:** None
- **VALIDATIONS:** None
- **PERMISSIONS:** None
- **NOTABLE TECHNICAL IMPLEMENTATION:** Final destination after interview completion

---

## GROUPED FUNCTIONAL MODULES

### Module 1: Authentication
- Company Login, Signup, Forgot/Reset Password, Verify Email
- Candidate Login, Signup, Forgot/Reset Password, Verify Email

### Module 2: Dashboard
- Company Dashboard (metrics: jobs, candidates, themes)
- Candidate Dashboard (active invitations with resume support)

### Module 3: Job Management
- Jobs list (active/inactive, search, create)
- Job edit (all fields, description editor, theme assignment)
- Job status toggle (activate/deactivate)
- Question management (upsert on job save)

### Module 4: Candidate Management (Invitations)
- Job-specific invites (invite, list, search, status change, cancel)
- Cross-job candidates view (all candidates with job association)
- Email auto-lookup for existing candidates

### Module 5: AI Interview
- Interview start/session creation
- AI question generation (Gemini)
- AI voice (ElevenLabs TTS)
- Real-time transcription (ElevenLabs STT)
- Answer submission and evaluation
- Dynamic question flow (follow-up vs new topic, difficulty adaptation)

### Module 6: Interview Evaluation
- AI answer evaluation (per-question score, quality, feedback)
- AI interview report (overall, technical, communication, relevance scores)
- AI strengths/weaknesses/summary/recommendation
- Manual recruiter review (rating + text)

### Module 7: Media/Recording
- Camera and screen recording (chunked WebM upload)
- HLS video streaming playback
- Video concatenation and merging (Cloudinary)
- Device management (camera/mic selection, testing)

### Module 8: Profile/Settings
- Company profile edit (with picture upload)
- Password change
- Theme/branding management (CRUD with logo upload, color picker)

### Module 9: Public
- Landing page
- Terms & Conditions

---

## INFORMATION FOR REPORT CHAPTERS

### Chapter 1: Introduction (Project Background)
- **Project name:** AI Interview Builder Platform
- **Type:** Web-based AI-powered interview automation system
- **Target users:** Recruiters/companies and job candidates
- **Problem it solves:** Automates technical interview process using AI, reduces recruiter time, provides objective evaluation
- **Key technologies:** Next.js, Fastify, MySQL, Google Gemini AI, ElevenLabs AI, Cloudinary
- **Architecture:** Monorepo with separate frontend and backend apps

### Chapter 3: Objectives and Methodology
- **Primary objective:** Build an AI-powered interview platform that automates question generation, answer evaluation, and candidate assessment
- **Methodology:** Agile development (inferred from monorepo structure and iterative feature implementation)
- **Development approach:** Full-stack JavaScript/TypeScript, REST API, JWT authentication, RTK Query for state management
- **AI integration:** Prompt engineering for Gemini (structured JSON responses, validation), ElevenLabs TTS + STT for voice interaction
- **Media handling:** Chunked upload strategy for reliability, Cloudinary for video processing and streaming
- **Security:** bcrypt password hashing, JWT tokens, reCAPTCHA v3, email verification, soft delete pattern

### Chapter 4: Data Analysis, Results and Interpretation
- **Database design:** 16 tables with normalized structure
- **Key entities:** Companies, Candidates, Jobs, Invitations, Interview Sessions, Questions, Answers, Results, Media
- **Invitation lifecycle:** 7 status codes with defined transitions
- **Interview scoring:** Multi-dimensional AI evaluation (technical, communication, relevance, overall 0-10)
- **AI recommendation levels:** strong_hire, hire, consider, no_hire
- **Media storage strategy:** Chunked upload → Cloudinary → post-interview merge → HLS streaming
- **State management pattern:** RTK Query with cache invalidation, server-side fetch with auth

### Chapter 5: Findings and Conclusion
- **Implemented successfully:** Full auth (both roles), job CRUD, invitation workflow, AI interview cycle, AI evaluation, video recording/playback, theme branding, manual reviews
- **Partially implemented:** `decreaseRetake` — always throws "Retakes are not configured" error
- **Dev vs Production behavior differences:** Question cap (3 in dev, unlimited in prod), reCAPTCHA skipped in dev
- **Hardcoded values:** Interview duration (1 hour), minimum questions (6), media chunk interval (10s), JWT auth cache (30s)

### Recommendations
- **Retake functionality:** Currently stubbed — needs implementation
- **Question bank integration:** The system generates all questions via AI dynamically; could consider adding pre-defined question bank support
- **Analytics dashboard:** Current dashboard shows only counts — could benefit from trend charts, pass/fail rates, time-to-hire metrics
- **Email notification system:** Nodemailer is configured but the full email template sending pipeline should be verified end-to-end
- **Mobile responsiveness:** Review pages use responsive grid; interview record page uses fixed layout that may need mobile optimization
- **Rate limiting:** Plugin is registered but specific limits per endpoint should be configured

### Limitations
- **Single AI model dependency:** Gemini is the only evaluation AI — no fallback
- **ElevenLabs dependency:** Both TTS and STT depend on ElevenLabs; no offline or alternative provider
- **No multi-language support:** Questions and evaluation are English-only
- **Time-boxed interviews only:** No question-count-based completion in production (only timer-based)
- **No video analytics:** Recordings are stored but no automated analysis of video (eye contact, body language, etc.)
- **No bulk operations:** Candidates must be invited one at a time
- **No export functionality:** Interview reports cannot be exported as PDF
- **Retake feature not implemented:** Decrease retake count always throws an error
- **No scheduling system:** Interviews start immediately upon candidate action; no scheduled interview slots