# AI Interview Platform — Project Summary

**Prepared for:** Academic Project Report (MCA / B.Tech / M.Tech)
**Date:** 8 February 2026
**Repository:** `ai-interview-platform`
**Scope:** Full-stack AI-powered interview automation system

---

## 1. PROJECT TITLE & OVERVIEW

### 1.1 Project Title
**AI Interview Builder Platform** — An AI-Powered Automated Technical Interview System

### 1.2 Main Purpose
The application is a **web-based platform that automates the entire technical interview process** using artificial intelligence. It replaces the traditional manual, human-conducted interview process with a fully automated, AI-driven conversational interview experience.

The core value proposition is threefold:
1. **Automate question generation** — Instead of a recruiter manually writing questions, the AI generates personalized, context-aware interview questions in real-time based on the specific job posting and the candidate's previous answers.
2. **Automate answer evaluation** — Every candidate answer is evaluated objectively by AI, producing a score (1–10), a quality classification (poor/average/good/excellent), and internal feedback for the hiring team.
3. **Automate candidate assessment** — After the interview, the AI generates a comprehensive hiring report with multi-dimensional scores (technical, communication, relevance, overall), strengths/weaknesses analysis, and a hiring recommendation (strong hire / hire / consider / no hire).

The platform also records the candidate's **camera feed and screen share** throughout the interview, allowing recruiters to review the complete session via video playback alongside the AI-generated evaluation.

### 1.3 Target Users
The system has **two primary user roles**:

| Role | Description | Needs Addressed |
|------|-------------|-----------------|
| **Companies / Recruiters** | Hiring managers, HR teams, recruiters | Create job postings, invite candidates, conduct interviews at scale, receive objective AI evaluations, review candidate performance (AI scores + video recordings), shortlist or reject candidates |
| **Candidates / Interviewees** | Job applicants | Receive interview invitations, complete AI-driven interviews from anywhere (with camera + microphone), answer spoken questions, get a smooth, conversational interview experience |

---

## 2. TECHNOLOGY STACK

### 2.1 Architecture Overview
The project is a **monorepo** managed by **Turborepo** (v2.10.7) with **npm workspaces**, containing two applications:

```
ai-interview-platform/
├── package.json            (root: Turborepo + workspaces config)
├── turbo.json              (build/dev/lint pipeline)
├── apps/
│   ├── backend/            (Fastify REST API server)
│   └── frontend/           (Next.js web application)
└── md/                     (analysis documents)
```

### 2.2 Frontend Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** (App Router) | 16.x | React framework, server-side rendering, routing |
| **React** | 19.x | UI component library |
| **TypeScript** | 6.x | Static typing |
| **Tailwind CSS** | 4.x | Styling / utility-first CSS |
| **Redux Toolkit + RTK Query** | 2.x | State management + API data fetching & caching |
| **NextAuth.js** | 4.x | Authentication (Credentials provider, JWT strategy) |
| **React Hook Form** | 7.x | Form handling & validation |
| **TipTap Editor** | 3.x | Rich text editor (job descriptions) |
| **shadcn/ui** | 4.x | Reusable UI components (button, dialog, badge, tooltip, etc.) |
| **DOMPurify** | 3.x | HTML sanitization |
| **@elevenlabs/react** | 1.x | Real-time speech-to-text (STT) WebSocket |
| **@videojs/react** | 10.x | HLS video streaming player |
| **react-google-recaptcha-v3** | 1.x | Bot protection |
| **react-colorful** | 5.x | Hex color picker (for themes) |
| **idb** | 8.x | IndexedDB (client-side storage) |

### 2.3 Backend Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| **Node.js** | ≥18 | Runtime |
| **Fastify** | 5.x | High-performance web framework |
| **JavaScript (ES Modules)** | — | Backend language |
| **MySQL** | — | Primary relational database (via `@fastify/mysql`) |
| **@fastify/jwt** | 10.x | JWT authentication |
| **bcrypt** | 6.x | Password hashing |
| **@fastify/multipart** | 9.x | File upload handling |
| **@fastify/rate-limit** | 10.x | API rate limiting |
| **@fastify/cors** | 11.x | Cross-origin resource sharing |
| **@fastify/cookie** | 11.x | Cookie parsing |
| **nodemailer** | 9.x | Email sending (verification, password reset) |
| **cloudinary** | 2.x | Image/video storage, streaming, video concatenation |
| **file-type** | 22.x | File format detection |
| **uuid** | 14.x | Unique ID generation |

### 2.4 AI / External Services

| Service | SDK / Method | Purpose | Config Keys |
|---------|-------------|---------|-------------|
| **Google Gemini** | `@google/genai` | AI question generation, answer evaluation, interview report generation | `GEMINI_API_KEY`, `GEMINI_MODEL` |
| **ElevenLabs** | `@elevenlabs/elevenlabs-js` + `@elevenlabs/react` | Text-to-Speech (AI voice asks questions), Speech-to-Text (real-time transcription) | `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` |
| **Cloudinary** | `cloudinary` | Media storage, video optimization, HLS streaming, video concatenation | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Google reCAPTCHA v3** | HTTP API | Bot protection on login/signup | `RECAPTCHA_SECRET_KEY` |
| **Nodemailer** | `nodemailer` | Transactional emails | `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` |

### 2.5 Database / Storage Summary
- **Primary database:** MySQL (relational, SQL)
- **Media storage:** Cloudinary (cloud-based image/video storage)
- **Browser storage:** IndexedDB (client-side caching via `idb`)
- **Session storage:** JWT tokens (stateless, in-memory on client)

---

## 3. MAIN FEATURES LIST

Below is a comprehensive catalog of all implemented features, organized by functional module.

### 3.1 Authentication & User Management
| # | Feature | Description |
|---|---------|-------------|
| 1 | **Company Registration** | Signup with organization name, personal details, email, password, country, phone. Passwords hashed with bcrypt (10 rounds). Duplicate email check. |
| 2 | **Candidate Registration** | Signup with personal details. Duplicate email check across BOTH `candidates` and `companies` tables. On signup, syncs name/phone to any open invitations for that email. |
| 3 | **Email Verification** | Crypto-random 32-byte token generated on signup with 1-hour expiry, sent via email. User must verify before logging in. |
| 4 | **Login (Role-Based)** | Separate login endpoints for company (`/api/auth/login`) and candidate (`/api/candidate/login`). JWT issued with configurable expiry (1 day default, 30 days with "remember me"). reCAPTCHA v3 verification (score > 0.5). |
| 5 | **Forgot / Reset Password** | Token-based password reset flow (1-hour expiry, token stored in DB, deleted after use). |
| 6 | **Change Password** | Authenticated users can change their password (requires old password verification). |
| 7 | **Profile Management** | Update profile fields (name, phone, country, organization name) and upload profile picture (via Cloudinary). |
| 8 | **JWT-Based Authorization** | Two middleware guards: `authenticateCompany` and `authenticateCandidate`. Both verify Bearer tokens and attach user to request. |

### 3.2 Job Management (Recruiter)
| # | Feature | Description |
|---|---------|-------------|
| 9 | **Create Job** | Create a job posting with a title (initially; all other fields set via edit). Duplicate title check within company. Generates a unique 5-digit public ID and a URL slug. |
| 10 | **Edit Job** | Full job editing: title, employment type, work mode, location, openings, experience range, theme assignment, rich-text description (sanitized with DOMPurify). |
| 11 | **Job Question Bank** | Add/edit/delete job-specific questions (upsert on save). A job must have **at least one question** before it can be activated. |
| 12 | **Activate / Deactivate Job** | Toggle job status. Activation is blocked if no questions exist. |
| 13 | **List / Search Jobs** | Tabbed view (Active/Inactive) with counts, search by title, aggregated invitation counts per job (invited, ready for review, shortlisted, closed). |
| 14 | **Soft Delete Job** | Jobs are soft-deleted (`deleted_at` timestamp) rather than physically removed. |

### 3.3 Candidate Invitation & Management (Recruiter)
| # | Feature | Description |
|---|---------|-------------|
| 15 | **Invite Candidate** | Create an invitation for a candidate with name, email, phone. Verifies job is active. Prevents duplicate active invitations for same job+email. Invitation expires after 7 days. |
| 16 | **Email Auto-Lookup** | When the recruiter types a candidate email, the system looks up existing candidate profiles and auto-fills the name/phone fields. |
| 17 | **Invitation Lifecycle** | Status pipeline: **Invited (1) → Interview Started (2) → Completed/Ready for Review (3) → Shortlisted (4) / Rejected (5) / Expired (6) / Cancelled (7)**. |
| 18 | **Invite Link Copy** | Recruiters can copy a unique invitation link to share with candidates. |
| 19 | **Job-Specific Candidate List** | Tabbed list of candidates for a specific job, filterable by status, with search. |
| 20 | **Cross-Job Candidates View** | Unified view of all candidates across all jobs, filterable by status, with ability to add candidates to any active job. |
| 21 | **Status Change Actions** | Recruiters can move candidates through the pipeline: move to review, shortlist, reject, cancel, move back to review. |
| 22 | **Manual Review** | Recruiters can add a manual rating (1–5 stars) and written review for each candidate, complementing the AI evaluation. |

### 3.4 AI Interview Engine (Core Feature)
| # | Feature | Description |
|---|---------|-------------|
| 23 | **Session Management** | When a candidate starts an interview, a session is created (1-hour duration). Sessions can be **resumed** if the candidate refreshes or reconnects. |
| 24 | **Conversational Introduction** | The AI opens with a personalized introduction question including the candidate's name and job title. |
| 25 | **AI Question Generation (Gemini)** | After each answer, Gemini analyzes the response and generates the **next question**. It can either follow up on the current topic or move to a new relevant skill. Difficulty adapts to performance (easy/medium/hard). |
| 26 | **AI Answer Evaluation (Gemini)** | Each answer is scored 1–10 and classified as poor/average/good/excellent, with internal feedback for the recruiter (not revealed to candidate). |
| 27 | **AI Voice (ElevenLabs TTS)** | Questions are converted to natural-sounding speech and played to the candidate. |
| 28 | **Real-Time Speech-to-Text (ElevenLabs STT)** | The candidate's spoken answers are transcribed in real-time using ElevenLabs realtime scribe WebSocket. |
| 29 | **Interview Completion Report** | On completion, Gemini generates a full report: overall/technical/communication/relevance scores (0–10), strengths, weaknesses, summary, and recommendation (strong_hire / hire / consider / no_hire). |
| 30 | **Time-Based Interview** | Interviews run for 1 hour (production) and end when the timer expires. (Dev mode caps at 3 questions for testing.) |
| 31 | **Outro Message** | When the interview ends (time expired or manual end), the AI plays a closing outro message. |
| 32 | **Session Expiry Handling** | Abandoned in-progress sessions are automatically marked expired when revisited past their end time. |

### 3.5 Media & Recording (Core Feature)
| # | Feature | Description |
|---|---------|-------------|
| 33 | **Camera + Screen Dual Recording** | The candidate's camera feed and screen share are recorded simultaneously as separate tracks. |
| 34 | **Chunked Upload** | Recordings are captured in 10-second WebM chunks and uploaded to Cloudinary in real-time (with retry logic, deduplication, and upload locking). |
| 35 | **Video Concatenation** | After the interview, all camera chunks are merged into one video and all screen chunks into another (Cloudinary multi-pass splicing). |
| 36 | **HLS Streaming Playback** | Recruiters can stream the recorded camera and screen videos via HLS with auto-generated thumbnails. |
| 37 | **Device Management** | Candidates can select camera/microphone devices, test microphone levels (Web Audio API), and switch devices. |
| 38 | **Screen Share** | Candidates share their screen during the interview (required to start). |

### 3.6 Recruiter Review Dashboard
| # | Feature | Description |
|---|---------|-------------|
| 39 | **Company Dashboard** | Overview metrics: total jobs, total candidates, total themes. Clickable cards navigate to each module. |
| 40 | **Interview Review Page** | Complete candidate review: candidate info, AI scorecard (overall/technical/communication/relevance + recommendation badge), strengths/weaknesses/summary, camera + screen video playback, per-question Q&A transcript with AI feedback and scores, manual review form, status actions. |
| 41 | **Candidate Dashboard (Recruiter)** | Tabbed cross-job candidate list with status counts and search. |

### 3.7 Candidate Experience
| # | Feature | Description |
|---|---------|-------------|
| 42 | **Candidate Dashboard** | Shows all active interview invitations, with resume option for in-progress sessions. Auto-expires abandoned sessions. |
| 43 | **Interview Landing Page** | Job description (sanitized HTML), interview details (type, company, expiry), theme-aware branding. |
| 44 | **Device Check Page** | Camera/mic preview and selection before the interview begins. |
| 45 | **Live Interview Page** | AI interviewer avatar, question card with live transcript, answer recording controls, interview timer, candidate camera preview, end-interview button. |
| 46 | **Thank-You Page** | Confirmation screen after interview completion. |

### 3.8 Branding & Customization
| # | Feature | Description |
|---|---------|-------------|
| 47 | **Theme Management (CRUD)** | Create/edit/delete branding themes with logo upload, custom company name, hex color picker, and default theme toggle. |
| 48 | **Theme Assignment** | Jobs can be assigned a theme; the interview pages reflect the company's branding (colors, logo). |

### 3.9 Security & Platform Features
| # | Feature | Description |
|---|---------|-------------|
| 49 | **reCAPTCHA v3** | Bot protection on all auth endpoints (login/signup). |
| 50 | **Rate Limiting** | API rate limiting plugin registered. |
| 51 | **Email Notifications** | Verification emails and password reset emails via Nodemailer with HTML templates. |
| 52 | **Unsaved Changes Guard** | Frontend warns users before leaving a page with unsaved form changes (beforeunload + popstate). |

---

## 4. SYSTEM ARCHITECTURE & WORKFLOW

### 4.1 High-Level Architecture

```
┌─────────────────────────────┐         ┌─────────────────────────────┐
│         FRONTEND            │         │           BACKEND           │
│       (Next.js App)         │  REST   │         (Fastify App)       │
│                             │  /JSON  │                             │
│  ┌───────────────────────┐  │ ──────► │  ┌───────────────────────┐  │
│  │  UI Components        │  │         │  │  Routes (Controllers) │  │
│  │  (React + Tailwind)   │  │         │  └───────────┬───────────┘  │
│  ├───────────────────────┤  │         │              │              │
│  │  Redux Toolkit / RTK  │  │         │  ┌───────────▼───────────┐  │
│  │  Query (API client)   │  │         │  │   Services (Logic)    │  │
│  ├───────────────────────┤  │         │  └───┬────────┬─────┬────┘  │
│  │  NextAuth (JWT)       │  │         │      │        │     │       │
│  ├───────────────────────┤  │         │  ┌───▼──┐ ┌───▼──┐ ┌▼─────┐│
│  │  MediaRecorder API    │  │         │  │MySQL │ │Gemini│ │Eleven││
│  │  (camera/screen)      │  │         │  │  DB  │ │  AI  │ │Labs  ││
│  ├───────────────────────┤  │         │  └──────┘ └──────┘ └──────┘│
│  │  ElevenLabs STT       │  │  WebSock│  ┌───────────────────────┐  │
│  │  (realtime scribe)    │  │  et     │  │    Cloudinary         │  │
│  │  Video.js (HLS)       │  │         │  │  (media storage)      │  │
│  └───────────────────────┘  │         │  └───────────────────────┘  │
└─────────────────────────────┘         └─────────────────────────────┘
```

**Key architectural patterns:**
- **Monorepo:** Frontend and backend share a single repository with Turborepo orchestration.
- **REST API:** Backend exposes a versioned REST API under `/api` prefix.
- **JWT Stateless Auth:** Frontend uses NextAuth (JWT session) → Bearer token → backend middleware verifies.
- **Service Layer:** Backend separates concerns into controllers (HTTP), services (business logic), and plugins (infrastructure).
- **AI Integration:** Backend services wrap Google Gemini and ElevenLabs; frontend additionally uses ElevenLabs STT directly via WebSocket.
- **Media Pipeline:** Chunked upload → Cloudinary storage → post-interview concatenation → HLS streaming.

### 4.2 Data Flow (User Input → Backend → Database → Response)

**Recruiter Flow (Job Creation → Invitation):**
1. Recruiter fills the job creation/edit form (React Hook Form).
2. Form data is serialized and sent as JSON to `POST /api/jobs` / `PATCH /api/jobs/:id`.
3. Backend controller parses the request, validates the authenticated user via `authenticateCompany`.
4. Service layer validates business rules (duplicate title, ownership), and writes to `jobs` + `job_questions` tables using a **transaction** (auto commit/rollback).
5. Response returns the created/updated job to the frontend.

**Candidate Flow (Interview):**
1. Candidate clicks "Start Interview" on the record page.
2. Frontend calls `POST /api/candidate/interview/:inviteId/start`.
3. Backend validates invitation ownership + status + expiry, creates a session row in `interview_sessions`, generates the initial question row in `interview_questions`, and updates invitation status to 2.
4. Frontend fetches question audio via `GET .../question/:id/audio` → backend calls ElevenLabs TTS → returns MP3 blob.
5. Candidate answers via mic → frontend streams audio to ElevenLabs STT (WebSocket) → gets transcript.
6. Frontend submits transcript via `POST .../session/:id/answer`.
7. Backend saves the answer to `interview_answers`, calls **Gemini** to evaluate + generate next question, saves evaluation + next question, updates session counters.
8. Response returns the next question → backend TTS converts it to speech → cycle repeats.
9. On completion, backend calls **Gemini** to generate the full report → saves to `interview_results` → triggers media merge (Cloudinary concatenation) → returns success.

### 4.3 Step-by-Step User Session Workflow

**Recruiter (Company):**
```
Signup → Verify Email → Login → Company Dashboard
  → Create Job → Edit Job Details (add questions) → Activate Job
  → Invite Candidates (per job or cross-job)
  → Candidate completes interview
  → Review Interview (AI scores + video + Q&A)
  → Add Manual Review → Shortlist / Reject
```

**Candidate:**
```
Signup → Verify Email → Login → Candidate Dashboard
  → View Job Invitation → Interview Landing Page
  → Device Check (camera + mic) → Start Interview
  → Introduction Question (AI voice)
  → Answer Cycle (listen → speak → transcribe → next question)
  → Interview Ends (timer/manual) → Thank You Page
```

---

## 5. DATABASE SCHEMA / DATA STRUCTURE

**Database:** MySQL (relational)
**Connection:** `@fastify/mysql` with connection pooling and transaction support (`app.withTransaction`)

### 5.1 Entity-Relationship Overview

```
companies (1) ─────< (n) jobs                companies (1) ─────< (n) themes
companies (1) ─────< (n) invitations          jobs (1) ─────< (n) job_questions
jobs (1) ─────< (n) invitations               candidates (1) ─────< (n) interview_sessions
invitations (1) ─────< (n) interview_sessions
interview_sessions (1) ─────< (n) interview_questions
interview_questions (1) ───── (1) interview_answers
interview_sessions (1) ───── (1) interview_results
interview_sessions (1) ─────< (n) interview_media_chunks
interview_sessions (1) ─────< (n) interview_session_media
invitations (1) ───── (1) invitation_reviews
companies ── countries (country_id FK)
candidates ── countries (country_id FK)
```

### 5.2 Table Definitions

#### `companies` — Recruiter/Company Accounts
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | Auto-increment |
| `organization_name` | VARCHAR | Company name |
| `first_name`, `last_name` | VARCHAR | Contact person |
| `email` | VARCHAR (UNIQUE) | Login email |
| `password` | VARCHAR | bcrypt hash (10 rounds) |
| `email_verified` | DATETIME | NULL until verified |
| `email_verification_token` | VARCHAR | 64-char hex token |
| `email_verification_expires` | DATETIME | 1-hour expiry |
| `phone_number` | VARCHAR | |
| `profile_picture` | VARCHAR | Cloudinary URL |
| `country_id` | INT (FK) | → `countries.id` |

#### `candidates` — Candidate Accounts
Mirrors `companies` structure but for job applicants. Includes same verification fields. Note: on signup, duplicates are checked across **both** `candidates` and `companies` tables.

#### `company_password_reset_tokens` / `candidate_password_reset_tokens`
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `email` | VARCHAR | Requesting email |
| `company_id` / `candidate_id` | INT (FK) | → respective user table |
| `password_reset_token` | VARCHAR | 64-char hex token |
| `password_reset_expires` | DATETIME | 1-hour expiry |

#### `countries` — Reference Data
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `name` | VARCHAR | Country name |
| `dial` | VARCHAR | Phone dial code |

#### `jobs` — Job Postings
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `unique_id` | VARCHAR (UNIQUE) | 5-digit public-facing ID |
| `slug` | VARCHAR | Generated from title |
| `company_id` | INT (FK) | → `companies.id` |
| `title` | VARCHAR | Job title |
| `description` | TEXT | Rich-text HTML (sanitized) |
| `theme_id` | INT (FK) | → `themes.id` (branding) |
| `is_active` | TINYINT | 0/1 |
| `employment_type` | VARCHAR | Full-time, part-time, contract, etc. |
| `work_mode` | VARCHAR | Remote, hybrid, on-site |
| `experience_min`, `experience_max` | INT | Experience range |
| `location` | VARCHAR | |
| `openings` | INT | Number of openings |
| `deleted_at` | DATETIME | Soft delete flag |

#### `job_questions` — Job-Specific Question Bank
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `job_id` | INT (FK) | → `jobs.id` |
| `question` | TEXT | Question text |
| `question_explanation` | TEXT | Explanation/answer guide |
| `sort` | INT | Ordering |

#### `themes` — Branding Themes
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `company_id` | INT (FK) | → `companies.id` |
| `title` | VARCHAR | Theme name |
| `company_name` | VARCHAR | Custom display name |
| `logo` | VARCHAR | Cloudinary URL |
| `theme_color` | VARCHAR | Hex color |
| `is_default` | TINYINT | 0/1 (only one default per company) |

#### `invitations` — Candidate Interview Invitations
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `unique_id` | VARCHAR (UNIQUE) | 5-digit public ID |
| `job_id` | INT (FK) | → `jobs.id` |
| `company_id` | INT (FK) | → `companies.id` |
| `first_name`, `last_name` | VARCHAR | Candidate name |
| `email` | VARCHAR | Candidate email |
| `phone_code` | INT (FK) | → `countries.id` |
| `phone_number` | VARCHAR | |
| `status` | TINYINT | 1=Invited, 2=Started, 3=Completed, 4=Shortlisted, 5=Rejected, 6=Expired, 7=Cancelled |
| `expiry_date` | DATETIME | 7 days from creation |

#### `invitation_reviews` — Recruiter Manual Reviews
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `invite_id` | INT (FK) | → `invitations.id` |
| `rating` | INT | 1–5 |
| `review` | TEXT | Written feedback |

#### `interview_sessions` — Interview Session Instances
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `unique_id` | VARCHAR (UNIQUE) | e.g., `INT_<timestamp>` |
| `candidate_id` | INT (FK) | → `candidates.id` |
| `invitation_id` | INT (FK) | → `invitations.id` |
| `job_id` | INT (FK) | → `jobs.id` |
| `company_id` | INT (FK) | → `companies.id` |
| `status` | VARCHAR | `in_progress` / `completed` / `expired` |
| `duration_seconds` | INT | 3600 (1 hour) |
| `minimum_questions` | INT | 6 |
| `started_at` | DATETIME | |
| `ends_at` | DATETIME | |
| `completed_at` | DATETIME | NULL until complete |
| `total_questions` | INT | Counter |
| `total_answered` | INT | Counter |

#### `interview_questions` — Questions Generated During Interview
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `unique_id` | VARCHAR (UNIQUE) | e.g., `QUE_<timestamp>` |
| `session_id` | INT (FK) | → `interview_sessions.id` |
| `sequence_no` | INT | Order in interview |
| `question_type` | VARCHAR | `introduction` / `technical` / `outro` |
| `question_text` | TEXT | The question |
| `difficulty` | VARCHAR | `easy` / `medium` / `hard` |
| `ai_action` | VARCHAR | `initial` / `follow_up` / `new_topic` / `outro` |
| `is_final` | TINYINT | 1 for outro |
| `tts_public_id` | VARCHAR | Cloudinary audio ID (optional) |
| `tts_url` | VARCHAR | Cloudinary audio URL (optional) |

#### `interview_answers` — Candidate Answers + AI Evaluation
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `unique_id` | VARCHAR (UNIQUE) | e.g., `ANS_<timestamp>` |
| `session_id` | INT (FK) | → `interview_sessions.id` |
| `question_id` | INT (FK) | → `interview_questions.id` |
| `transcript` | TEXT | STT-transcribed answer |
| `answer_duration_seconds` | INT | Time spent answering |
| `score` | INT | AI score 1–10 |
| `quality` | VARCHAR | `poor` / `average` / `good` / `excellent` |
| `ai_feedback` | TEXT | Internal Gemini feedback |

#### `interview_results` — AI-Generated Interview Report
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `session_id` | INT (FK) | → `interview_sessions.id` |
| `overall_score` | DECIMAL | 0–10 |
| `technical_score` | DECIMAL | 0–10 |
| `communication_score` | DECIMAL | 0–10 |
| `relevance_score` | DECIMAL | 0–10 |
| `strengths` | TEXT | AI analysis |
| `weaknesses` | TEXT | AI analysis |
| `summary` | TEXT | AI summary |
| `recommendation` | VARCHAR | `strong_hire` / `hire` / `consider` / `no_hire` |
| `generated_at` | DATETIME | |

#### `interview_media_chunks` — Raw Recorded Video Chunks
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `session_id` | INT (FK) | → `interview_sessions.id` |
| `media_type` | VARCHAR | `camera` / `screen` |
| `chunk_index` | INT | Sequential |
| `cloudinary_public_id` | VARCHAR | Asset ID |
| `cloudinary_secure_url` | VARCHAR | Asset URL |
| `mime_type` | VARCHAR | e.g., `video/webm` |
| `size_bytes` | INT | |
| `duration_seconds` | INT | |
| `started_at`, `ended_at` | DATETIME | Chunk timing |
| `status` | VARCHAR | `uploaded` |

#### `interview_session_media` — Merged Media Per Session
| Column | Type | Notes |
|--------|------|-------|
| `id` | INT (PK) | |
| `session_id` | INT (FK) | → `interview_sessions.id` |
| `media_type` | VARCHAR | `camera` / `screen` |
| `merge_status` | VARCHAR | `pending` / `processing` / `ready` / `failed` |
| `cloudinary_public_id` | VARCHAR | |
| `cloudinary_video_url` | VARCHAR | Raw video |
| `cloudinary_optimized_video_url` | VARCHAR | H.264 optimized |
| `cloudinary_stream_url` | VARCHAR | HLS .m3u8 |
| `cloudinary_thumbnail_url` | VARCHAR | Poster frame |
| `duration_seconds` | INT | Merged duration |
| `error_message` | TEXT | On failure |

### 5.3 Invitation Status Codes (Business Enum)

| Code | Status | Meaning |
|------|--------|---------|
| 1 | Invited | Awaiting candidate action |
| 2 | Interview Started | Candidate is in an in-progress session |
| 3 | Completed / Ready for Review | Interview done, awaiting recruiter review |
| 4 | Shortlisted | Recruiter selected candidate |
| 5 | Rejected | Recruiter rejected candidate |
| 6 | Expired | Invitation/session expired |
| 7 | Cancelled | Recruiter cancelled |

### 5.4 Interview Session Statuses
- `in_progress` — Active session
- `completed` — Interview finished, report generated
- `expired` — Session timed out (abandoned)

---

## 6. KEY AI PROMPT & DATA STRUCTURES

### 6.1 Gemini `evaluateAnswer()` — Per-Answer Evaluation
**Input:** Job details + current question + candidate answer + interview history + remaining time  
**Output (JSON):**
```json
{
  "evaluation": { "score": 8, "quality": "good", "feedback": "..." },
  "nextAction": "follow_up",
  "difficulty": "medium",
  "nextQuestion": "The next interview question."
}
```

### 6.2 Gemini `generateInterviewResult()` — Final Report
**Input:** Job details + full interview history (Q&A with scores)  
**Output (JSON):**
```json
{
  "overall_score": 8.5,
  "technical_score": 8,
  "communication_score": 8,
  "relevance_score": 9,
  "strengths": "...",
  "weaknesses": "...",
  "summary": "...",
  "recommendation": "hire"
}
```

---

## 7. SECURITY MEASURES

| Measure | Implementation |
|---------|----------------|
| **Password Security** | bcrypt hashing (10 salt rounds) |
| **Authentication** | JWT tokens (1-day default, 30-day remember-me) |
| **Authorization** | Role-based middleware (`authenticateCompany`, `authenticateCandidate`) |
| **Bot Protection** | Google reCAPTCHA v3 (score > 0.5; skipped in dev) |
| **Rate Limiting** | Fastify rate-limit plugin |
| **Email Verification** | Mandatory before login |
| **Token Expiry** | Verification & reset tokens expire after 1 hour |
| **HTML Sanitization** | DOMPurify with tag/attribute whitelist on rich-text |
| **Soft Delete** | Jobs use `deleted_at` to preserve data integrity |
| **Duplicate Prevention** | Duplicate answer submission blocked (409), duplicate invitations blocked |
| **Ownership Scoping** | All queries scoped by `company_id` / `candidate_id` |

---

## 8. LIMITATIONS & FUTURE SCOPE

**Current Limitations:**
- Single AI model dependency (Gemini only — no fallback)
- English-only question generation and evaluation
- Time-boxed interviews only (no question-count-based completion in production)
- Retake feature stubbed (always throws "Retakes are not configured")
- No scheduled interview slots (interviews start immediately)
- No bulk candidate invitations
- No PDF export of interview reports

**Recommended Future Enhancements:**
- Implement candidate retake functionality
- Add question bank integration alongside AI-generated questions
- Add analytics dashboard (trends, pass/fail rates, time-to-hire)
- Multi-language AI support
- Video analytics (eye contact, body language analysis)
- Bulk operations and CSV import/export
- PDF report export
- Interview scheduling system