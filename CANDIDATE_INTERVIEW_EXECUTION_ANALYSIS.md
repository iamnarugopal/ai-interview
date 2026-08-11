# CANDIDATE INTERVIEW EXECUTION ANALYSIS

> **Analysis Scope**: Actual Interview Execution module only — from "Start Interview" click on the record page through interview completion and navigation to the thank-you page.
>
> **Excluded Modules** (documented separately): Candidate invitation management, candidate landing page, device/permission check page, camera/screen recording implementation details, Cloudinary media processing, AI answer evaluation/scoring, company-side interview result/report pages.

---

## 1. MODULE OVERVIEW

| Attribute | Value |
|---|---|
| **Module Name** | Candidate Interview Execution |
| **Route** | `/candidate/interviews/[unique_id]/record` |
| **Frontend Entry File** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/page.tsx` |
| **Main Page Component** | `Record` (default export) |
| **Primary Orchestration Hook** | `useInterviewFlow` — `record/hooks/useInterviewFlow.ts` |
| **Core State Hook** | `useInterview` — `record/hooks/useInterview.ts` |
| **Target User** | Candidate (authenticated via JWT) |
| **Purpose** | Conduct an AI-driven, real-time video/audio interview session with dynamic question generation, TTS audio playback, speech-to-text transcription, and session persistence |

### Module Boundary

```
                  PRE-INTERVIEW (not analyzed here)
                  - Invitation landing page
                  - Device/permission check page
                         │
                         ▼
  ╔══════════════════════════════════════════════════════════╗
  ║              ACTUAL INTERVIEW EXECUTION                  ║
  ║              (this analysis)                             ║
  ║                                                          ║
  ║  Start Interview → Session Create/Resume → Question      ║
  ║  Display → TTS Audio → Candidate Answers → Submit        ║
  ║  → AI Generates Next Question → ... → Outro → Complete   ║
  ╚══════════════════════════════════════════════════════════╝
                         │
                         ▼
                  POST-INTERVIEW (not analyzed in depth)
                  - Thank-you page
                  - AI evaluation (only surface interaction noted)
                  - Company result/report pages
```

### Entity Relationships

```
invitations (1) ──────< (1..*) interview_sessions
     │                          │
     │                          │
     ▼                          ▼
  candidate              interview_questions (1..*)
  job                        │
  company                    │
                             ▼
                       interview_answers (1..*)
```

---

## 2. ACTUAL INTERVIEW ROUTE

### Route Definition

| Attribute | Value |
|---|---|
| **Next.js Route** | `/candidate/interviews/[unique_id]/record` |
| **Dynamic Parameter** | `unique_id` — the invitation's `unique_id` (numeric string) |
| **Page Component** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/page.tsx` (line 31) |
| **Layout** | `apps/frontend/src/app/(interview)/layout.tsx` — dark theme wrapper with portal root |

### Route Navigation

```
/candidate/interviews/[unique_id]          ← Candidate landing/invite detail page
        │
        ▼
/candidate/interviews/[unique_id]/device-check  ← Device/permission check
        │
        ▼ (on form submit, line 302-303 of device-check/page.tsx)
/candidate/interviews/[unique_id]/record   ← ACTUAL INTERVIEW EXECUTION
        │
        ▼ (on completion or manual end)
/candidate/interviews/thank-you            ← Post-interview thank-you
```

### Authentication

- **Method**: JWT Bearer token (candidate JWT)
- **Middleware**: `authenticateCandidate` — `apps/backend/plugins/middleware.js` (lines 4-25)
- **How obtained**: Candidate authenticates via the `(auth)/candidate` route; JWT stored client-side
- **Verification**: Token verified via `@fastify/jwt`; candidate resolved by ID from `candidateService.getUserById(decoded.id)`
- **Direct navigation**: If a candidate directly navigates to the record URL without a valid JWT, the API calls will fail with 401 and the UI will show error states

### Authentication Enforcement

Every interview API endpoint has `preHandler: [app.authenticateCandidate]` — `apps/backend/routes/candidateInterview.routes.js` (lines 7-48). The middleware:
1. Checks `Authorization: Bearer <token>` header (line 8)
2. Verifies the JWT signature using `app.jwt.verify(token)` (line 13)
3. Looks up candidate in database by `decoded.id` (line 15)
4. Attaches candidate to `req.user` (line 21)
5. Returns 401 if any step fails (lines 9, 18, 23)

---

## 3. COMPLETE INTERVIEW USER FLOW

All steps below are verified from source code.

```
Candidate navigates to /candidate/interviews/[unique_id]/record
        │
        ▼
[1] Record page loads
        │
        ├─ useGetCandidateInviteJobDetailQuery fetches job+invite info (record/page.tsx:36-37)
        ├─ useInterviewFlow hook initializes all sub-hooks (record/page.tsx:39-43)
        │
        ▼
[2] "Start Interview" button displayed
        │  (StartInterview component, record/components/StartInterview.tsx)
        │  (shown when interview.interviewStarted === false, record/page.tsx:90-96)
        │
        ▼ (candidate clicks "Start Interview")
[3] Camera initialization
        │  useInterviewFlow.startInterview() (useInterviewFlow.ts:243-330)
        │  ├─ beginStarting() → set status to "starting" (useInterview.ts:97-105)
        │  ├─ startCamera() → getUserMedia with selected device IDs (useInterview.ts:62-95)
        │  └─ screenShare.start() → getDisplayMedia (useInterviewFlow.ts:262-282)
        │
        ▼
[4] Interview Session Creation / Resume
        │  createSession() (useInterview.ts:136-148)
        │  ├─ RTK Query: createInterviewSession(uniqueId) → POST /candidate/interview/:inviteUniqueId/start
        │  ├─ Backend: startInterview() in candidateInterview.service.js (lines 170-461)
        │  │   ├─ Lookup invitation + job (lines 177-203)
        │  │   ├─ Validate job active, invitation not expired (lines 214-237)
        │  │   ├─ Check for existing session (lines 240-263)
        │  │   ├─ NEW: Create session + initial question (lines 338-426) OR
        │  │   └─ RESUME: Return existing session + last question (lines 268-334)
        │  ├─ setSession(response.data.session) — useInterview.ts:143
        │  └─ setCurrentQuestion(response.data.question) — useInterview.ts:145
        │
        ▼
[5] Chunk recorders start
        │  cameraChunkRecorder.start(cameraStream, sessionUniqueId)
        │  screenChunkRecorder.start(screenStream, sessionUniqueId)
        │  (useInterviewFlow.ts:298-304)
        │
        ▼
[6] markInterviewStarted()
        │  startStatus → "started" (useInterview.ts:198-200)
        │  Camera video element binds to stream (useInterview.ts:150-166)
        │  Timer starts counting from session.startedAt (useInterview.ts:168-196)
        │
        ▼
[7] Auto-play current question audio
        │  useEffect in useInterviewFlow.ts (lines 215-235)
        │  Triggers when: interviewStarted && session.uniqueId && currentQuestion.uniqueId
        │  playCurrentQuestion() → useQuestionAudio.playQuestion() (useQuestionAudio.ts:61-130)
        │  ├─ Check audio cache (IndexedDB)
        │  ├─ If not cached: GET /candidate/interview/session/:sessionUniqueId/question/:questionUniqueId/audio
        │  ├─ Backend: getQuestionAudio() → elevenLabsService.textToSpeech()
        │  ├─ Cache blob locally
        │  └─ audio.play()
        │
        ▼
[8] Question displayed on screen
        │  QuestionCard component (record/components/QuestionCard.tsx)
        │  Shows: question text, question number, guidance text
        │  AIInterviewer shows "AI is speaking" animation (AIInterviewer.tsx)
        │
        ▼
[9] TTS audio plays
        │  canAnswer = false (useQuestionAudio.ts:143)
        │  "Answer now" button disabled (QuestionCard.tsx:97-99 checks canAnswer)
        │  When audio ends → canAnswer = true (useQuestionAudio.ts:149)
        │
        ▼
[10] Candidate clicks "Answer now"
         │  handleAnswer() (useInterviewFlow.ts:399-428)
         │  ├─ stt.start() → ElevenLabs real-time STT begins
         │  ├─ startAnswerRecording() → audio MediaRecorder starts (useCandidateRecorder.ts:37-63)
         │  └─ Recording indicator shows; live transcript appears
         │
         ▼
[11] Candidate clicks "Submit answer" (stops recording)
         │  handleAnswer() called again (recordingStatus === "recording", line 403)
         │  ├─ stt.stop() → final transcript captured
         │  ├─ stopAnswerRecording() → MediaRecorder stopped
         │  └─ submitRecordedAnswer() callback fires (useInterviewFlow.ts:418-419)
         │
         ▼
[12] Answer submission to backend
         │  submitRecordedAnswer() (useInterviewFlow.ts:332-390)
         │  ├─ submitAnswer() RTK mutation → POST /candidate/interview/session/:sessionUniqueId/answer
         │  ├─ Backend: submitAnswer() in candidateInterview.service.js (lines 560-1054)
         │  │   ├─ Validate session, question, no duplicate answer (lines 586-692)
         │  │   ├─ INSERT interview_answers (lines 698-718)
         │  │   ├─ Gemini evaluates answer (line 796)
         │  │   ├─ UPDATE interview_answers with score/quality/feedback (lines 839-854)
         │  │   ├─ Check if interview should finish (line 764-787)
         │  │   ├─ IF finishing: create outro question, return completed:true (lines 860-947)
         │  │   └─ ELSE: generate next question via Gemini, INSERT interview_questions (lines 954-1054)
         │  └─ Response: { completed, session, question, outro, answer }
         │
         ▼
[13] Frontend handles response
         │  IF data.completed === true: (useInterviewFlow.ts:359-367)
         │  ├─ setCurrentQuestion(data.question) — the outro
         │  └─ completeInterview(data.outro.text) — pendingCompletion = true, outro set
         │
         │  ELSE (next question): (useInterviewFlow.ts:369-374)
         │  ├─ setSession(data.session)
         │  ├─ setCurrentQuestion(data.question)
         │  ├─ resetRecording()
         │  └─ stt.reset()
         │
         ▼
[14] If not completed: auto-play next question (return to step 7)
         │  useEffect detects currentQuestion.uniqueId change (useInterviewFlow.ts:215-235)
         │
         ▼
[15] If completed: outro audio plays, then auto-complete
         │  Outro question is type="outro" (service.js line 892)
         │  QuestionCard shows "Closing" instead of "Question N" (QuestionCard.tsx:42)
         │  When outro audio ends (useQuestionAudio.onAudioEnded):
         │  ├─ Check: pendingCompletion && type === "outro" && session.uniqueId (useInterviewFlow.ts:68-71)
         │  ├─ Stop chunk recorders (useInterviewFlow.ts:83-86)
         │  ├─ Stop screen share (line 88)
         │  ├─ Stop camera streams (line 89)
         │  ├─ completeInterviewApi() → POST /candidate/interview/:sessionUniqueId/complete (line 91-93)
         │  ├─ finishInterview() — startStatus → "completed" (line 98)
         │  └─ router.replace("/candidate/interviews/thank-you") (line 100)
         │
         ▼
[16] Thank-you page displayed
         │  /candidate/interviews/thank-you/page.tsx
         │  "Interview completed" message with "Go to dashboard" link
```

---

## 4. START INTERVIEW FLOW

### Exact Trace

**UI Component**: `StartInterview` — `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/StartInterview.tsx`

**Click Handler**: `onStart` prop → `actions.startInterview` from `useInterviewFlow`

**Hook/function called**: `startInterview` callback in `useInterviewFlow.ts` (lines 243-330)

### Flow Diagram

```
StartInterview.tsx (line 66: onClick={onStart})
        │
        ▼
useInterviewFlow.startInterview() (line 243-330)
        │
        ├── 1. beginStarting()
        │      useInterview.ts:97-105
        │      Guards: status !== "starting" && status !== "started"
        │      setStartStatus("starting")
        │      Returns true on success, false if already starting/started
        │
        ├── 2. startCamera()
        │      useInterview.ts:62-95
        │      navigator.mediaDevices.enumerateDevices()
        │      navigator.mediaDevices.getUserMedia({
        │        video: { deviceId: videoDeviceId } | true,
        │        audio: { deviceId: audioDeviceId } | true
        │      })
        │      cameraStreamRef.current = stream
        │      Returns stream
        │
        ├── 3. screenShare.start()
        │      useScreenShare hook (separate hook)
        │      navigator.mediaDevices.getDisplayMedia()
        │      Returns screenStream
        │
        ├── 4. createSession()
        │      useInterview.ts:136-148
        │      RTK Query: useCreateInterviewSessionMutation
        │      POST /candidate/interview/:inviteUniqueId/start
        │      →
        │      Backend: candidateInterviewService.startInterview()
        │      ├─ Find invitation + job (JOIN invitations, jobs)
        │      ├─ Validate: invitation exists, job active, not expired
        │      ├─ Check existing session
        │      ├─ NEW: INSERT interview_sessions, INSERT interview_questions (intro)
        │      ├─ RESUME: return existing session + last question
        │      ├─ UPDATE invitations status to 2 (accepted)
        │      └─ Returns { resumed, session, question }
        │
        ├── 5. Start chunk recorders
        │      cameraChunkRecorder.start(cameraStream, sessionUniqueId)
        │      screenChunkRecorder.start(screenStream, sessionUniqueId)
        │
        └── 6. markInterviewStarted()
               useInterview.ts:198-200
               setStartStatus("started")
               → Triggers:
                 - Camera video element binds stream (useEffect lines 150-166)
                 - Timer starts counting (useEffect lines 168-196)
                 - Auto-play question effect fires (useEffect in useInterviewFlow.ts:215-235)
```

### State Changes During Start

| State | Before Start | During Start | After Success | After Failure |
|---|---|---|---|---|
| `startStatus` | `"idle"` | `"starting"` | `"started"` | `"error"` |
| `cameraStreamRef.current` | `null` | `null` | MediaStream | `null` (stopped) |
| `session` | `null` | `null` | Session object | `null` |
| `currentQuestion` | `null` | `null` | Question object | `null` |
| UI: StartInterview | Visible | Button shows "Starting interview..." spinner | Hidden | Shows error message |
| UI: Interview screen | Hidden | Hidden | Visible (main grid) | Hidden |

---

## 5. INTERVIEW SESSION INITIALIZATION

### Backend: `startInterview` Service Method

**File**: `apps/backend/services/candidateInterview.service.js`, lines 170-461

### Full Flow (New Session)

```
1. Get MySQL connection (line 171)
2. BEGIN TRANSACTION (line 174)

3. Lookup invitation + job (lines 177-203)
   SELECT i.id, i.unique_id, i.job_id, i.company_id, i.email,
          i.status, i.expiry_date, j.title, j.is_active
   FROM invitations i
   INNER JOIN jobs j ON j.id = i.job_id
   WHERE i.unique_id = ?
     AND LOWER(i.email) = LOWER(?)
     AND i.status IN (1, 2)
   LIMIT 1

4. Validate invitation exists (line 207-211) → 404

5. Check job is active (line 214-218) → 400 "This job is no longer active"

6. Check expiry date (lines 221-237)
   If expired: UPDATE invitations SET status = 6; → 400 "expired"

7. Check existing session (lines 240-263)
   SELECT id, unique_id, status, duration_seconds, minimum_questions,
          started_at, ends_at, completed_at, total_questions, total_answered
   FROM interview_sessions
   WHERE invitation_id = ? AND candidate_id = ?
   ORDER BY id DESC LIMIT 1

8. IF existing session found → RESUME path (lines 268-334)
   (see Section 6)

9. NEW SESSION CONFIGURATION (lines 338-339)
   durationSeconds = 60 * 60 (1 hour)
   minimumQuestions = 6

10. Generate IDs (lines 341-346)
    startedAt = new Date()
    endsAt = startedAt + durationSeconds * 1000
    sessionUniqueId = `INT_${Date.now()}`

11. INSERT interview_sessions (lines 349-381)
    Fields: unique_id, candidate_id, invitation_id, job_id, company_id,
            status='in_progress', duration_seconds=3600, minimum_questions=6,
            started_at=now, ends_at=now+1h, total_questions=1, total_answered=0

12. UPDATE invitations status = 2 (accepted) (lines 383-390)

13. Generate initial question (line 394-397)
    getInitialQuestion(candidate, jobTitle) → helper.utils.js:60-67
    Template: "Hi {name}, welcome to your interview for the {jobTitle}
              position. It's great to have you here. To get started,
              could you briefly introduce yourself and tell me about
              your professional experience that's most relevant to this role?"

14. questionUniqueId = `QUE_${Date.now()}` (line 399)

15. INSERT interview_questions (lines 402-426)
    type = "introduction", difficulty = null, ai_action = "initial", is_final = 0, sequence_no = 1

16. COMMIT (line 429)

17. Return response { resumed: false, session: {...}, question: {...} } (lines 432-454)
```

### Session Fields Initial Values (New Session)

| Field | Initial Value | Source | Purpose |
|---|---|---|---|
| `unique_id` | `INT_{timestamp}` | `generateSafeUniqueID` (line 346) | Public-facing session identifier |
| `candidate_id` | candidate.id | JWT-decoded user | Owner of session |
| `invitation_id` | invitation.invitation_id | DB lookup | Links to invitation |
| `job_id` | invitation.job_id | DB lookup | Job context |
| `company_id` | invitation.company_id | DB lookup | Company context |
| `status` | `"in_progress"` | Hardcoded (line 373) | Session state |
| `duration_seconds` | `3600` (60 * 60) | Hardcoded constant (line 338) | 1-hour timebox |
| `minimum_questions` | `6` | Hardcoded constant (line 339) | Minimum question guard (dev only) |
| `started_at` | `new Date()` | System time (line 341) | Interview start timestamp |
| `ends_at` | `startedAt + 3600*1000` | Computed (line 343) | Hard deadline |
| `total_questions` | `1` | Hardcoded (line 378) | Initial question counted |
| `total_answered` | `0` | Hardcoded (line 379) | No answers yet |

### Note on `minimum_questions`

The value `minimumQuestions = 6` is defined in the service (line 339) and stored in the session row. However, **in production, the interview is purely time-boxed** — it ends when `timeExpired` (remainingSeconds <= 0). The minimum question count is only enforced in development mode alongside a DEV_MAX_QUESTIONS hard cap of 3 (see service.js lines 770-787).

---

## 6. NEW SESSION VS RESUMED SESSION

### New Interview Path

```
Invitation + No Existing Session
        │
        ▼
INSERT interview_sessions
  status = "in_progress", duration_seconds = 3600
        │
        ▼
INSERT interview_questions
  type = "introduction", ai_action = "initial", sequence_no = 1
        │
        ▼
UPDATE invitations SET status = 2 (accepted)
        │
        ▼
Return { resumed: false, session, question }
        │
        ▼
Frontend: setSession(session), setCurrentQuestion(question)
        │
        ▼
Start interview UI with intro question
```

### Resume Interview Path

```
Invitation + Existing Session Found
        │
        ▼
Check session.status (line 269):
  IF "completed" → 400 "Interview already completed"
  ELSE → continue resume
        │
        ▼
expireInterviewIfNeeded(existingSession) (line 275)
  Checks if ends_at > now; if expired → UPDATE status to "expired", throw 400
        │
        ▼
SELECT interview_questions
  WHERE session_id = ? ORDER BY sequence_no DESC LIMIT 1
  (gets the last/most-recent question) (lines 277-297)
        │
        ▼
Calculate remainingSeconds:
  Math.max(0, Math.floor((endsAt - now) / 1000)) (lines 301-306)
        │
        ▼
COMMIT (line 308)
        │
        ▼
Return {
  resumed: true,
  session: { uniqueId, status, durationSeconds, remainingSeconds,
             startedAt, endsAt, totalQuestions, totalAnswered },
  question: { uniqueId, sequence, type, text, difficulty, isFinal }
}
        │
        ▼
Frontend: setSession(session), setCurrentQuestion(question)
  startStatus → "started"
  Auto-play question audio for the recovered question
```

### Resume Scenario Summary

| Scenario | Detection | Backend Behaviour | Frontend Behaviour |
|---|---|---|---|
| No existing session | `existingSessions` empty | Creates new session + intro question | Full new interview flow |
| In-progress session found | `status === "in_progress"` AND not expired | Returns session + last question; does NOT create new rows | Resumes at last question; restores timer |
| Expired in-progress session | `expireInterviewIfNeeded` triggers | UPDATE status to "expired"; UPDATE invitation to 6; throws 400 | Toast error; cannot resume |
| Completed session found | `status === "completed"` | Throws 400 "already completed" | Error shown; cannot resume |
| Session expired during playback | Checked on each API call | `expireInterviewIfNeeded` updates status | 400 error returned |

### Resume QUESTION recovery details

The resume query (`SELECT ... ORDER BY sequence_no DESC LIMIT 1`) retrieves the **last** question by sequence number. This means:
- If the candidate answered question 3 and was on question 4, they resume at question 4
- If the candidate was on question 1 (hadn't answered yet), they resume at question 1
- The frontend auto-plays the question audio for the recovered question via the `useEffect` in `useInterviewFlow.ts:215-235`

---

## 7. INTERVIEW SESSION STATUS

### All Verified Session Status Values

| Status | Meaning | Defined In | When Assigned | Changed By | Next Valid States |
|---|---|---|---|---|---|
| `"in_progress"` | Interview is actively ongoing | `service.js` line 373 (INSERT), line 315 (resume return) | Session creation or resume | `startInterview`, `completeInterview`, `expireInterviewIfNeeded` | `"completed"`, `"expired"` |
| `"completed"` | Interview finished normally | `service.js` line 915 (submitAnswer outro), line 1185 (completeInterview) | Outro question flow or manual complete API | `submitAnswer` (outro branch), `completeInterview` | None (terminal) |
| `"expired"` | Interview time exceeded | `service.js` line 1619 (expireInterviewIfNeeded) | When `ends_at < now` during any API check | `expireInterviewIfNeeded` | `"completed"` (via completeInterview API) |

### Invitation Status vs Session Status

| Invitation Status (numeric) | Meaning | Related Session Status |
|---|---|---|
| 1 | Sent/pending | (no session yet) |
| 2 | Accepted/in-progress | `"in_progress"` |
| 3 | Completed | `"completed"` |
| 6 | Expired | `"expired"` |

### Status Transition Points

- `"in_progress"` → `"expired"`: `expireInterviewIfNeeded()` (service.js lines 1596-1645), called before every API operation
- `"in_progress"` → `"completed"`:
  - `submitAnswer` when `shouldFinish === true` (outro branch, line 860-947) — DOES NOT actually UPDATE session status to "completed" here; the status is changed in `completeInterview` API call
  - `completeInterview` API: `UPDATE interview_sessions SET status = 'completed', completed_at = NOW()` (service.js lines 1182-1189)
- `"expired"` → `"completed"`: `completeInterview` API allows both `"in_progress"` and `"expired"` sessions (service.js line 1100)

---

## 8. INVITATION ↔ SESSION RELATIONSHIP

### Entity Relationship Diagram

```
invitations
  ├── id (PK)
  ├── unique_id (public-facing, used in route)
  ├── job_id (FK → jobs)
  ├── company_id (FK → companies)
  ├── candidate_id
  ├── email
  ├── status (1=sent, 2=accepted, 3=completed, 6=expired)
  └── expiry_date
        │
        │ 1:many (one invitation can have multiple sessions
        │         if candidate retries; in practice ORDER BY id DESC LIMIT 1)
        │
        ▼
interview_sessions
  ├── id (PK)
  ├── unique_id (public-facing, e.g. "INT_1734567890123")
  ├── candidate_id
  ├── invitation_id (FK → invitations.id)
  ├── job_id (FK → jobs.id)
  ├── company_id (FK → companies.id)
  ├── status ("in_progress", "completed", "expired")
  ├── duration_seconds
  ├── minimum_questions
  ├── total_questions
  ├── total_answered
  ├── started_at
  ├── ends_at
  └── completed_at
        │
        │ 1:many
        │
        ▼
interview_questions
  ├── id (PK)
  ├── unique_id (public-facing, e.g. "QUE_1734567890123")
  ├── session_id (FK → interview_sessions.id)
  ├── sequence_no
  ├── question_type ("introduction", "technical", "outro")
  ├── question_text
  ├── difficulty (null, "easy", "medium", "hard")
  ├── ai_action ("initial", "continue", "outro", etc.)
  ├── is_final (0 or 1)
  ├── tts_public_id (Cloudinary public ID for TTS audio)
  └── tts_url (Cloudinary URL for TTS audio)
        │
        │ 1:many
        │
        ▼
interview_answers
  ├── id (PK)
  ├── unique_id (public-facing, e.g. "ANS_1734567890123")
  ├── session_id (FK → interview_sessions.id)
  ├── question_id (FK → interview_questions.id)
  ├── transcript
  ├── answer_duration_seconds
  ├── score (populated by Gemini AFTER submission)
  ├── quality (populated by Gemini AFTER submission)
  └── ai_feedback (populated by Gemini AFTER submission)
```

### Key Identifiers Used Across the System

- **`unique_id`** (invitation): Used in the Next.js route as `[unique_id]` — this is the invitation's public identifier
- **`sessionUniqueId`**: `interview_sessions.unique_id` — used in all interview API calls (e.g., `INT_1734567890123`)
- **`questionUniqueId`**: `interview_questions.unique_id` — used in answer submission and audio retrieval
- **`invitation_id`**: Internal database integer FK linking session to invitation
- **`candidate_id`**: Internal database integer; the candidate is resolved from JWT on every API call

---

## 9. INTERVIEW QUESTION SYSTEM

### Question Source

Questions are generated by **Google Gemini AI** during `submitAnswer`. The **initial question** is a hardcoded template string.

### Question Generation Flow

```
INITIAL QUESTION (first question only):
  getInitialQuestion(candidate, jobTitle) — helper.utils.js:60-67
  Template-based, NOT AI-generated
  Type: "introduction"
  ai_action: "initial"
  Difficulty: null

SUBSEQUENT QUESTIONS (all after the first):
  Generated by Gemini during submitAnswer() processing
  Input to Gemini: { job, question, answer, previousQuestions, remainingSeconds }
  Output from Gemini:
    - aiResult.evaluation: { score, quality, feedback }
    - aiResult.nextQuestion: string
    - aiResult.difficulty: "easy" | "medium" | "hard"
    - aiResult.nextAction: string
  Stored with type: "technical" (hardcoded, service.js line 986)

OUTRO QUESTION (final):
  Hardcoded template when shouldFinish === true
  Type: "outro"
  ai_action: "outro"
  is_final: 1
```

### Question Database Table

**Table**: `interview_questions`

| Field | Type/Purpose |
|---|---|
| `id` | Auto-increment PK |
| `unique_id` | Public identifier, format `QUE_{timestamp}` |
| `session_id` | FK to interview_sessions.id |
| `sequence_no` | 1-based ordering within session |
| `question_type` | `"introduction"`, `"technical"`, `"outro"` |
| `question_text` | The actual question/statement text |
| `difficulty` | `null`, `"easy"`, `"medium"`, `"hard"` |
| `ai_action` | `"initial"`, `"continue"`, `"outro"`, or Gemini-returned action |
| `is_final` | 0 or 1 |
| `tts_public_id` | Cloudinary public ID for TTS audio (populated async?) |
| `tts_url` | Cloudinary URL for TTS audio (NOT explicitly set in interview execution code) |

### Question Generation Characteristics

| Characteristic | Verified? | Details |
|---|---|---|
| Predefined | Partially | First question is a template; rest are AI-generated |
| Generated dynamically | Yes | Gemini generates next question based on answer |
| Generated using AI | Yes | `app.geminiService.evaluateAnswer()` called during submitAnswer |
| Generated based on previous answers | Yes | Previous Q&A history passed as `interviewHistory` to Gemini |
| Generated based on difficulty | Yes | Gemini determines difficulty; stored in question row |
| Generated based on candidate performance | Yes | Gemini evaluates answer (score, quality) and generates next question accordingly |

---

## 10. INITIAL QUESTION FLOW

```
Candidate clicks "Start Interview"
        │
        ▼
Backend: startInterview() service method
        │
        ▼
getInitialQuestion(candidate, jobTitle)
  File: apps/backend/utils/helper.utils.js, lines 60-67
        │
        ├── Inputs:
        │     candidate.first_name || "there"
        │     jobTitle (from invitation's joined job row)
        │
        ├── Template:
        │     "Hi {firstName}, welcome to your interview for the
        │      {jobTitle} position. It's great to have you here.
        │      To get started, could you briefly introduce yourself
        │      and tell me about your professional experience that's
        │      most relevant to this role?"
        │
        └── Returns: string (NO AI call for initial question)
        │
        ▼
questionUniqueId = `QUE_${Date.now()}`
        │
        ▼
INSERT INTO interview_questions (
  unique_id   = questionUniqueId,
  session_id   = sessionId,
  sequence_no  = 1,
  question_type = "introduction",
  question_text = questionText,
  difficulty   = null,
  ai_action    = "initial",
  is_final     = 0
)
        │
        ▼
API response includes:
  {
    resumed: false,
    session: { uniqueId, status: "in_progress", ... },
    question: {
      uniqueId: questionUniqueId,
      sequence: 1,
      type: "introduction",
      text: questionText,
      difficulty: null,
      isFinal: false
    }
  }
        │
        ▼
Frontend:
  setSession(response.data.session)
  setCurrentQuestion(response.data.question)
  → useEffect triggers auto-play of question audio
  → TTS request: GET /candidate/interview/session/{sUId}/question/{qUId}/audio
```

---

## 11. QUESTION DISPLAY UI

### Record Page Component Tree (Verified)

```
Record (page.tsx)
├── HiddenAudio
│     (Hidden <audio> element for TTS playback)
│
├── InterviewJobHeader
│     Job title, company info, back button (when !interviewStarted)
│     "End interview" button (when interviewStarted)
│
├── [Conditional] StartInterview
│     "Ready to start your interview?" card with Start button
│     (shown when !interview.interviewStarted)
│
└── [Conditional] Main Interview Grid (shown when interviewStarted)
    ├── Left Section (interview_questions area)
    │   ├── Header bar
    │   │   └── "AI Interview" badge with pulsing dot
    │   │
    │   └── Content area (2-col grid: AIInterviewer + QuestionCard)
    │       ├── AIInterviewer
    │       │     Avatar, status text, speaking animation bars
    │       │
    │       └── QuestionCard
    │             Question number/type label
    │             Question text
    │             Guidance text (context-dependent)
    │             Recording indicator (when recording)
    │             Live transcript display
    │             Answer/Submit button
    │
    └── Right Sidebar
        ├── CandidateCamera
        │     Video preview with "Live" badge, REC indicator
        │
        ├── InterviewTimer
        │     "Interview time" card with elapsed time
        │
        └── Info card
              "Keep your camera and microphone enabled..."
```

### Component Details

| Component | File | Data Source | Purpose | Key Interaction |
|---|---|---|---|---|
| `HiddenAudio` | `record/components/HiddenAudio.tsx` | `audioRef` from `useQuestionAudio` | Hidden `<audio>` element for TTS playback | Receives audio events (loadstart, canplay, play, ended, error) |
| `StartInterview` | `record/components/StartInterview.tsx` | Props: `loading`, `error`, `onStart`, `themeColor` | Pre-interview start card | `onClick={onStart}` → triggers full start flow |
| `AIInterviewer` | `record/components/AIInterviewer.tsx` | Props: `isLoading`, `isSpeaking`, `canAnswer`, `isOutro` | Visual AI avatar with status | Pure display; animates when AI is speaking |
| `QuestionCard` | `record/components/QuestionCard.tsx` | Props: `question`, audio/recording states, `onAnswer` | Question display + answer controls | "Answer now" / "Submit answer" button; shows transcript |
| `CandidateCamera` | `record/components/CandidateCamera.tsx` | `videoRef` (camera stream) | Camera preview with recording indicator | Pure display; video auto-plays |
| `InterviewTimer` | `record/components/InterviewTimer.tsx` | Props: `elapsed` (formatted time string) | Elapsed time display | Pure display; updates every second |

### QuestionCard States

| State | Condition | Button Text | Button State |
|---|---|---|---|
| Audio loading | `isAudioLoading === true` | "Preparing..." with spinner | Disabled |
| AI speaking | `isAISpeaking === true` | "Listen to question" | Disabled |
| Ready to answer | `canAnswer === true && !isRecording` | "Answer now" | Enabled |
| Recording | `isRecording === true` | "Submit answer" (with pulsing dot) | Enabled |
| Submitting | `isSubmittingAnswer === true` | "Submitting..." with spinner | Disabled |
| Outro | `question.type === "outro"` | (no button rendered) | N/A |

---

## 12. QUESTION STATE MANAGEMENT

### State Location and Types

| State | Type | Location | Purpose | Updated By |
|---|---|---|---|---|
| `startStatus` | `"idle" \| "starting" \| "started" \| "completed" \| "error"` | `useInterview` hook (useState) | Overall interview lifecycle state | `beginStarting`, `markInterviewStarted`, `failStart`, `finishInterview`, `stopInterview` |
| `session` | `CreateInterviewSessionResponse["session"] \| null` | `useInterview` hook (useState) | Current session data | `createSession`, `setSession`, `stopInterview` |
| `currentQuestion` | `InterviewQuestion \| null` | `useInterview` hook (useState) | Currently active question | `createSession`, `setCurrentQuestion`, `stopInterview` |
| `elapsedSeconds` | `number` | `useInterview` hook (useState) | Seconds since interview start | `setInterval` timer (useEffect, lines 168-196) |
| `pendingCompletion` | `boolean` | `useInterview` hook (useState) | Flag: outro playing, waiting to complete | `completeInterview` |
| `outro` | `string \| null` | `useInterview` hook (useState) | Outro text | `completeInterview` |
| `isAISpeaking` | `boolean` | `useQuestionAudio` hook (useState) | TTS is actively playing | Audio `handlePlay` / `handleEnded` / `handleError` |
| `isAudioLoading` | `boolean` | `useQuestionAudio` hook (useState) | TTS is loading | `handleLoadStart` / `handleCanPlay` / `handleError` |
| `canAnswer` | `boolean` | `useQuestionAudio` hook (useState) | Candidate can click Answer | Audio `handleEnded`, `handleError`; reset on next question |
| `recordingStatus` | CandidateStatus | `useCandidateRecorder` hook (useState) | `"idle"`, `"recording"`, `"submitting"` | `startAnswerRecording`, `stopAnswerRecording`, `reset` |
| `recordingTime` | `number` | `useCandidateRecorder` hook (useState) | Seconds recording | `setInterval` during recording |
| `cameraStreamRef` | `RefObject<MediaStream \| null>` | `useInterview` hook (useRef) | WebRTC media stream | `startCamera`, `stopStreams` |
| `cameraVideoRef` | `RefObject<HTMLVideoElement \| null>` | `useInterview` hook (useRef) | Video element for preview | (bound via useEffect) |

### State Architecture

```
useInterviewFlow (orchestrator)
├── useInterview (session, question, timer, camera, lifecycle)
│   ├── useState: startStatus
│   ├── useState: session
│   ├── useState: currentQuestion
│   ├── useState: elapsedSeconds
│   ├── useState: outro, pendingCompletion
│   ├── useRef: cameraVideoRef, cameraStreamRef
│   └── useCallback: beginStarting, startCamera, createSession,
│                    failStart, markInterviewStarted, stopInterview,
│                    completeInterview, finishInterview
│
├── useQuestionAudio (TTS playback)
│   ├── useState: isAISpeaking, isAudioLoading, canAnswer
│   ├── useRef: audioRef, audioUrlRef
│   └── useCallback: playQuestion, stopAudio, playCurrentQuestion
│
├── useCandidateRecorder (answer audio recording)
│   ├── useState: status, recordingTime
│   └── useCallback: startAnswerRecording, stopAnswerRecording, reset
│
├── useElevenLabsSTT (speech-to-text)
│   ├── useState: transcript, partialTranscript, isListening
│   └── Methods: start, stop, reset
│
├── useScreenShare (screen capture)
├── useInterviewChunkRecorder (×2: camera + screen chunk uploaders)
└── RTK Query mutations: useCreateInterviewSessionMutation,
     useSubmitAnswerMutation, useCompleteInterviewMutation
```

---

## 13. QUESTION LIFECYCLE

```
QUESTION CREATED (backend)
├── Initial: getInitialQuestion() template
├── Subsequent: Gemini generates based on answer + history
└── Outro: hardcoded template when shouldFinish === true

        │
        ▼
QUESTION STORED IN DB
  INSERT INTO interview_questions (unique_id, session_id, sequence_no,
    question_type, question_text, difficulty, ai_action, is_final)

        │
        ▼
QUESTION RETURNED TO FRONTEND
  API response includes question object:
  { uniqueId, sequence, type, text, difficulty, isFinal }

        │
        ▼
QUESTION DISPLAYED
  QuestionCard renders question.text
  AIInterviewer shows "AI is speaking"

        │
        ▼
QUESTION AUDIO PLAYED (TTS)
  useQuestionAudio.playCurrentQuestion()
  GET /candidate/interview/session/:sUId/question/:qUId/audio
  Backend: elevenLabsService.textToSpeech(question_text)
  Returns audio/mpeg blob

        │
        ▼
CANDIDATE ANSWERS
  canAnswer becomes true after audio ends
  Candidate clicks "Answer now"
  STT starts transcribing
  Answer recording begins

        │
        ▼
ANSWER SUBMITTED
  Candidate clicks "Submit answer"
  transcript captured from STT
  POST /candidate/interview/session/:sUId/answer

        │
        ▼
ANSWER STORED + EVALUATED
  Backend submitAnswer():
  1. INSERT interview_answers (transcript, duration)
  2. Gemini evaluates answer (score, quality, feedback)
  3. UPDATE interview_answers SET score, quality, ai_feedback

        │
        ▼
NEXT QUESTION DECISION
  IF shouldFinish:
    → Create outro question (type: "outro", is_final: 1)
    → Return { completed: true, question: outro, outro: { text } }
  ELSE:
    → Gemini generates next question
    → INSERT interview_questions (type: "technical")
    → UPDATE interview_sessions SET total_answered++, total_questions++
    → Return { completed: false, session, question }

        │
        ▼
FRONTEND TRANSITIONS
  IF completed:
    → setCurrentQuestion(outro)
    → completeInterview(outroText)
    → Wait for outro audio to finish
    → completeInterviewApi()
    → router.replace("/candidate/interviews/thank-you")
  ELSE:
    → setCurrentQuestion(nextQuestion)
    → Auto-play triggers for new question
    → Repeat cycle
```

---

## 14. ANSWER SUBMISSION FLOW

### Complete Trace

```
FRONTEND
───────
1. Candidate clicks "Submit answer" button
     File: QuestionCard.tsx, line 101: onClick={onAnswer}
     onAnswer = actions.handleAnswer from useInterviewFlow

2. handleAnswer() callback
     File: useInterviewFlow.ts, lines 399-428
     
     Since recordingStatus === "recording":
     ├── stt.stop() → final transcript captured (line 404)
     ├── finalTranscriptRef.current = finalTranscript (line 407)
     └── stopAnswerRecording() → MediaRecorder stops (line 408)
     
     stopAnswerRecording callback fires → submitRecordedAnswer()

3. submitRecordedAnswer()
     File: useInterviewFlow.ts, lines 332-390
     
     Payload: {
       questionUniqueId: activeQuestion.uniqueId,
       durationSeconds: recordingTime,
       transcript: finalTranscriptRef.current
     }
     
     RTK Query mutation:
     submitAnswer({ sessionUniqueId, body: payload }).unwrap()

        │
        ▼
API
───
POST /candidate/interview/session/:sessionUniqueId/answer
  File: apps/backend/routes/candidateInterview.routes.js, line 29
  Auth: preHandler: [app.authenticateCandidate]

        │
        ▼
BACKEND
───────
Controller: candidateInterviewController.submitAnswer()
  File: apps/backend/controllers/candidateInterview.controller.js, lines 48-61
  Calls: app.candidateInterviewService.submitAnswer(candidate, sessionUniqueId, req.body)

Service: candidateInterviewService.submitAnswer()
  File: apps/backend/services/candidateInterview.service.js, lines 560-1054

  1. Validate inputs (lines 562-580)
     - questionUniqueId required
     - transcript.trim() required
     - durationSeconds must be finite non-negative number

  2. Find session + job (lines 586-619)
     SELECT ins.*, j.title, j.description, j.experience_min, j.experience_max
     FROM interview_sessions ins
     INNER JOIN jobs j ON j.id = ins.job_id
     WHERE ins.unique_id = ? AND ins.candidate_id = ?

  3. Validate session (lines 623-635)
     - Session must exist → 404
     - expireInterviewIfNeeded check
     - status must be "in_progress" → 400

  4. Find submitted question (lines 641-670)
     SELECT * FROM interview_questions
     WHERE unique_id = ? AND session_id = ?

  5. Prevent duplicate answer (lines 676-692)
     SELECT id FROM interview_answers
     WHERE session_id = ? AND question_id = ?
     If exists → 409 "already answered"

  6. SAVE ANSWER (lines 698-718)
     INSERT INTO interview_answers (
       unique_id,          -- ANS_{timestamp}
       session_id,         -- FK
       question_id,        -- FK
       transcript,         -- trimmed candidate transcript
       answer_duration_seconds  -- rounded duration
     )

  7. Calculate remaining time (lines 726-729)
     remainingSeconds = Math.max(0, (endsAt - now) / 1000)

  8. Get interview history (lines 735-758)
     SELECT iq.sequence_no, iq.question_text, ia.transcript
     FROM interview_answers ia
     INNER JOIN interview_questions iq ON iq.id = ia.question_id
     WHERE ia.session_id = ? AND ia.id != ?
     ORDER BY iq.sequence_no ASC

  9. Check shouldFinish (lines 764-787)
     answeredAfterThis = total_answered + 1
     timeExpired = remainingSeconds <= 0
     
     isDev ? (answeredAfterThis >= 3 || timeExpired) : timeExpired

  10. GEMINI EVALUATION (lines 795-833)
      aiResult = await app.geminiService.evaluateAnswer({
        job: { title, description, experience_min, experience_max },
        question: currentQuestion.question_text,
        answer: transcript.trim(),
        previousQuestions: interviewHistory,
        remainingSeconds
      })
      
      On failure → 503 "Your answer was saved, but we could not
      generate the next question. Please try again."
      (Answer is NOT deleted on Gemini failure)

  11. SAVE EVALUATION (lines 839-854)
      UPDATE interview_answers
      SET score = aiResult.evaluation.score,
          quality = aiResult.evaluation.quality,
          ai_feedback = aiResult.evaluation.feedback
      WHERE id = ?

        │
        ▼
COMPLETION BRANCH (if shouldFinish)
──────────────────────────────────
  12a. Create outro question (lines 862-898)
       INSERT INTO interview_questions (
         unique_id, session_id, sequence_no, question_type,
         question_text, difficulty, ai_action, is_final
       )
       VALUES (outroUniqueId, session.id, outroSequence,
               "outro", outroText, null, "outro", 1)

  12b. Update session (lines 900-908)
       UPDATE interview_sessions
       SET total_answered = answeredAfterThis
       WHERE id = ?

  12c. Return { completed: true, session, answer, outro, question }

        │
        ▼
NEXT QUESTION BRANCH (if NOT shouldFinish)
─────────────────────────────────────────
  13a. Generate next question IDs (lines 954-956)
       nextSequence = currentQuestion.sequence_no + 1
       nextQuestionUniqueId = `QUE_${Date.now()}`

  13b. BEGIN TRANSACTION (line 965)

  13c. INSERT next question (lines 968-992)
       INSERT INTO interview_questions (
         unique_id, session_id, sequence_no, question_type,
         question_text, difficulty, ai_action, is_final
       )
       VALUES (nextQuestionUniqueId, session.id, nextSequence,
               "technical", aiResult.nextQuestion.trim(),
               aiResult.difficulty, aiResult.nextAction, 0)

  13d. UPDATE session counters (lines 998-1008)
       UPDATE interview_sessions
       SET total_answered = total_answered + 1,
           total_questions = total_questions + 1
       WHERE id = ?

  13e. COMMIT (line 1011)

  13f. Return { completed: false, session, question, answer, outro: null }

        │
        ▼
FRONTEND RESPONSE HANDLING
──────────────────────────
4. Back in submitRecordedAnswer() — useInterviewFlow.ts:332-390

   IF data.completed === true:
     setCurrentQuestion(data.question)   // outro question
     interview.completeInterview(data.outro.text)  // pendingCompletion = true
     return
   
   ELSE:
     interview.setSession(data.session)
     setCurrentQuestion(data.question)   // next question
     resetRecording()
     stt.reset()
     
   → useEffect detects currentQuestion.uniqueId change
   → Auto-play new question audio
```

---

## 15. ANSWER DATABASE STORAGE

### Table: `interview_answers`

| Field | Type/Format | Written During Interview | Written Later |
|---|---|---|---|
| `id` | Auto-increment PK | ✅ (auto) | |
| `unique_id` | `ANS_{timestamp}` | ✅ (line 698-700) | |
| `session_id` | FK → interview_sessions.id | ✅ (line 712) | |
| `question_id` | FK → interview_questions.id | ✅ (line 713) | |
| `transcript` | TEXT (trimmed) | ✅ (line 714) | |
| `answer_duration_seconds` | INT (rounded) | ✅ (line 715) | |
| `score` | DECIMAL? (from Gemini) | | ✅ (line 843, AI evaluation) |
| `quality` | VARCHAR? (from Gemini) | | ✅ (line 844) |
| `ai_feedback` | TEXT (from Gemini) | | ✅ (line 845) |
| `created_at` | TIMESTAMP | ✅ (auto) | |
| `updated_at` | TIMESTAMP | ✅ (auto) | |

### Fields Written ONLY During Interview Execution
- `unique_id`
- `session_id`
- `question_id`
- `transcript`
- `answer_duration_seconds`

### Fields Populated by AI Evaluation (Gemini)
- `score` — numerical score from AI
- `quality` — quality rating from AI
- `ai_feedback` — textual feedback from AI

**Critical Note**: The answer is INSERTed BEFORE Gemini evaluation (service.js lines 698-718). If Gemini fails, the answer is NOT rolled back — it remains stored with NULL score/quality/feedback (service.js lines 812-832).

---

## 16. NEXT QUESTION LOGIC

### Exact Determination

The next question is determined during `submitAnswer()` processing:

```
Current answer saved → Gemini evaluates → Gemini generates next question

The next question:
- Source: app.geminiService.evaluateAnswer() output
- Stored in: aiResult.nextQuestion (string)
- Sequence: currentQuestion.sequence_no + 1
- ID: `QUE_${Date.now()}`
- Type: Always "technical" (hardcoded, service.js line 986)
- Difficulty: aiResult.difficulty (from Gemini)
- ai_action: aiResult.nextAction (from Gemini)
- is_final: Always 0 (except outro which is 1)
```

### Characteristics

| Feature | Verified? | Evidence |
|---|---|---|
| Preloaded before current answer | No | Generated AFTER answer submission and Gemini evaluation |
| Generated after answer | Yes | service.js:796 — Gemini called during submitAnswer |
| Generated by AI | Yes | service.js:796 — `app.geminiService.evaluateAnswer()` |
| Retrieved from database | No | Generated fresh each time, then INSERTed |
| Determined by fixed sequence | No | AI-determined based on conversation context |
| Based on previous answers | Yes | `interviewHistory` passed to Gemini (service.js:808) |
| Based on remaining time | Yes | `remainingSeconds` passed to Gemini (service.js:810) |
| Based on job context | Yes | `job` object passed to Gemini (service.js:797-802) |

---

## 17. ADAPTIVE INTERVIEW LOGIC

### Verified Adaptive Features

| Adaptive Feature | Implemented? | Evidence | Behaviour |
|---|---|---|---|
| Difficulty adaptation | ✅ Yes | service.js:983: `aiResult.difficulty` from Gemini stored in question | Questions can be easy/medium/hard based on AI assessment |
| Question content adaptation | ✅ Yes | service.js:987: `aiResult.nextQuestion` — AI-generated text based on answer | Each question is contextually generated |
| Follow-up questions | ✅ Yes | service.js:808: `previousQuestions` Q&A history sent to Gemini | AI can reference previous answers |
| Topic adaptation | ✅ Yes | Gemini receives full job description + history | AI can steer questions based on role requirements |
| Dynamic question count | ✅ Yes | Interview ends when time expires (prod) or dev limit reached | Not a fixed N questions |
| Performance-based difficulty | ✅ Yes | service.js:983: difficulty stored per question from AI evaluation | AI adjusts difficulty based on answer quality |

### NOT Adaptive

| Feature | Evidence |
|---|---|
| Predefined question bank | No predefined bank exists; all questions (except intro/outro) are AI-generated |
| Fixed difficulty curve | No; difficulty is determined dynamically by Gemini per answer |

---

## 18. QUESTION TYPES

All question types verified in source code:

| Question Type | Source Evidence | Purpose | UI Behaviour | Backend Behaviour |
|---|---|---|---|---|
| `"introduction"` | service.js:420 (INSERT), helper.utils.js:60-67 (generation) | First question — candidate introduction | "Question 1" label | Template-based, not AI; ai_action="initial" |
| `"technical"` | service.js:986 (INSERT for next questions) | All subsequent AI-generated questions | "Question N" label | Generated by Gemini; all follow-ups use this type |
| `"outro"` | service.js:892 (INSERT for closing) | Closing message when interview ends | "Closing" label; no answer button | Template-based; is_final=1; ai_action="outro" |

**Other types NOT found**: `"behavioural"`, `"coding"`, `"situational"`, `"follow-up"`, `"final"` — these are NOT used in the actual codebase despite the AI *potentially* generating questions with those characteristics. The database `question_type` is always one of the three listed above.

---

## 19. TEXT-TO-SPEECH / QUESTION AUDIO

### TTS Architecture

```
FRONTEND
────────
useQuestionAudio hook (record/hooks/useQuestionAudio.ts)
  ├── On new question: playCurrentQuestion(sessionUniqueId, questionUniqueId)
  │   ├── Check IndexedDB cache for questionUniqueId (line 83)
  │   ├── If cached: createObjectURL from cached blob (line 88)
  │   └── If not cached:
  │       ├── RTK Query: getQuestionAudio({ sessionUniqueId, questionUniqueId })
  │       ├── GET /candidate/interview/session/:sUId/question/:qUId/audio
  │       ├── Response: audio/mpeg blob → createObjectURL
  │       └── Cache blob in IndexedDB (line 103)
  │
  └── Audio element events:
      ├── loadstart → setIsAudioLoading(true)
      ├── canplay → setIsAudioLoading(false)
      ├── play → setIsAISpeaking(true), setCanAnswer(false)
      ├── ended → setIsAISpeaking(false), setCanAnswer(true), onAudioEnded?.()
      └── error → setIsAISpeaking(false), setCanAnswer(true), toast error

BACKEND
───────
GET /candidate/interview/session/:sessionUniqueId/question/:questionUniqueId/audio
  Controller: candidateInterviewController.getQuestionAudio (controller.js:19-33)
  Service: candidateInterviewService.getQuestionAudio (service.js:462-521)
  
  1. SELECT iq.*, ins.* FROM interview_questions iq
     INNER JOIN interview_sessions ins ON ins.id = iq.session_id
     WHERE ins.unique_id = ? AND iq.unique_id = ? AND ins.candidate_id = ?
  
  2. Verify session is active (in_progress or completed)
  
  3. Return: app.elevenLabsService.textToSpeech(question.question_text)
     → Returns raw audio/mpeg buffer
```

### TTS Characteristics

| Feature | Status |
|---|---|
| TTS Service | ElevenLabs (`app.elevenLabsService.textToSpeech()`) |
| Audio format | audio/mpeg |
| Client-side caching | Yes — IndexedDB via `audio-cache` utility |
| Auto-play | Yes — useEffect in useInterviewFlow.ts:215-235 triggers on new question |
| Replay | NOT IMPLEMENTED in UI (audio plays once per question lifecycle) |
| Loading state | Yes — `isAudioLoading` disables Answer button; AIInterviewer shows spinner |
| Browser autoplay restrictions | Handled via `audio.play().catch()`; on error falls back to text-only |
| Failure handling | Toast: "Unable to play question audio. Please read the question and continue." |

### Audio Generation vs Candidate Recording

| Aspect | Question Audio (TTS) | Candidate Answer Recording |
|---|---|---|
| Direction | AI → Candidate | Candidate → System |
| Service | ElevenLabs TTS | Browser MediaRecorder API + ElevenLabs STT |
| Stored as | Not stored in DB for interview execution; generated on-the-fly | Uploaded as media chunks to Cloudinary |
| Caching | IndexedDB client-side | Not cached |
| Endpoint | GET `/audio` | POST `/answer` (transcript), POST `/media/chunk` (recording) |

---

## 20. INTERVIEW TIMER

### Timer Implementation

**Frontend Timer**:
- File: `useInterview.ts`, lines 168-196
- Source: `session.startedAt` — the `started_at` timestamp from the database
- Calculation: `Math.floor((Date.now() - started.getTime()) / 1000)` — elapsed seconds since interview start
- Update frequency: Every 1 second via `window.setInterval`
- Display: `formatTime(elapsedSeconds)` rendered in `InterviewTimer` component

**Backend Time Enforcement**:
- `session.ends_at` = `started_at + duration_seconds * 1000` (3600 seconds = 1 hour)
- Checked on every API call via `expireInterviewIfNeeded()` (service.js lines 1596-1645)
- When expired: `UPDATE interview_sessions SET status = 'expired'` AND `UPDATE invitations SET status = 6`

### Timer Characteristics

| Timer Component | Source | Duration | Enforcement |
|---|---|---|---|
| Frontend elapsed timer | `session.startedAt` | Counts UP from start (elapsed) | Display only; no auto-end on frontend |
| Backend expiration | `session.ends_at` | 1 hour from start | Server-enforced; checked per API call |
| Frontend expiration warning | NOT IMPLEMENTED | N/A | No warning state in UI when approaching end |
| Automatic timeout | Backend only | When `ends_at <= now` | Server throws 400 "expired" on next API call |

### Timer Zero Behaviour

When the frontend timer detects `Date.now() >= end.getTime()` (useInterview.ts:183-185), it logs "Interview expired" to console but **does NOT automatically end the interview on the frontend**. The backend will reject the next API call with the expired session error.

---

## 21. MINIMUM QUESTION LOGIC

### Verified Implementation

```javascript
// service.js line 339
const minimumQuestions = 6;

// Stored in interview_sessions row at creation (line 374)
// BUT: only enforced in DEV mode via DEV_MAX_QUESTIONS hard cap

// service.js lines 770-787
const answeredAfterThis = Number(session.total_answered || 0) + 1;
const timeExpired = remainingSeconds <= 0;
const isDev = process.env.NODE_ENV !== "production";
const DEV_MAX_QUESTIONS = 3;

const shouldFinish = isDev
  ? answeredAfterThis >= DEV_MAX_QUESTIONS || timeExpired
  : timeExpired;  // PRODUCTION: purely time-boxed
```

### Analysis

| Attribute | Value |
|---|---|
| `minimum_questions` stored value | 6 |
| Where checked in production | **NOWHERE** — production is purely time-boxed |
| Where checked in development | `answeredAfterThis >= DEV_MAX_QUESTIONS` (3 questions) |
| Can candidate end before minimum? | Yes — "End Interview" button always available |
| Does final question depend on minimum? | No — only on `timeExpired` (prod) or dev cap |
| Backend enforcement of minimum? | **NOT ENFORCED** — `shouldFinish` ignores `minimum_questions` |
| Frontend enforcement of minimum? | No frontend enforcement |

**Key Finding**: The `minimum_questions = 6` value is stored in the database but is **never used** to gate interview completion. Production interviews are purely time-boxed (1 hour). Development mode has a hard cap of 3 questions for testing convenience.

---

## 22. INTERVIEW COMPLETION LOGIC

### Normal Completion (Outro Path)

```
Final Answer Submitted (shouldFinish === true)
        │
        ▼
Backend: submitAnswer() outro branch (service.js lines 860-947)
  1. Generate outro text (hardcoded template)
  2. INSERT interview_questions (type="outro", is_final=1)
  3. UPDATE interview_sessions SET total_answered = ?
     (NOTE: does NOT set status to "completed" here)
  4. Return { completed: true, session, question (outro), outro: {...} }
        │
        ▼
Frontend: submitRecordedAnswer() (useInterviewFlow.ts:359-367)
  1. setCurrentQuestion(data.question) — the outro
  2. interview.completeInterview(data.outro.text) — pendingCompletion = true
        │
        ▼
Outro audio plays
  TTS for outro text via useQuestionAudio
        │
        ▼
Outro audio ends → onAudioEnded callback (useInterviewFlow.ts:67-101)
  1. Check: pendingCompletion && type === "outro" && session.uniqueId
  2. Stop camera chunk recorder
  3. Stop screen chunk recorder
  4. Stop screen share
  5. Stop camera streams
  6. completeInterviewApi({ sessionUniqueId }).unwrap()
     → POST /candidate/interview/:sessionUniqueId/complete
        │
        ▼
     Backend: completeInterview() (service.js lines 1056-1213)
       ├── Verify session exists, candidate owns it
       ├── If already completed: schedule media merge, return true
       ├── Validate status is "in_progress" or "expired"
       ├── Generate interview result via Gemini (generateInterviewResult)
       ├── BEGIN TRANSACTION
       ├── INSERT interview_results (overall_score, technical_score,
       │     communication_score, relevance_score, strengths,
       │     weaknesses, summary, recommendation)
       ├── UPDATE interview_sessions SET status='completed', completed_at=NOW()
       ├── UPDATE invitations SET status=3
       ├── COMMIT
       └── scheduleInterviewMediaMerge(session.id) — background
        │
        ▼
  7. interview.finishInterview() — startStatus → "completed"
  8. router.replace("/candidate/interviews/thank-you")
        │
        ▼
Thank-you page displayed
  /candidate/interviews/thank-you/page.tsx
```

### Completion State Summary

| Component | Completion Action |
|---|---|
| `interview_sessions.status` | Updated to `"completed"` by `completeInterview` API |
| `interview_sessions.completed_at` | Set to `NOW()` by `completeInterview` API |
| `invitations.status` | Updated to `3` (completed) by `completeInterview` API |
| `interview_results` row | INSERTed by `completeInterview` API |
| Camera/screen streams | Stopped by frontend before API call |
| Media chunks | Merged in background via `scheduleInterviewMediaMerge` |
| Candidate browser | Redirected to thank-you page |

---

## 23. MANUAL END INTERVIEW

### Implementation

**Button**: `InterviewJobHeader` actions prop — record/page.tsx, lines 74-87

```tsx
// record/page.tsx lines 74-87
actions={
  interview.interviewStarted ? (
    <Button
      type="button"
      variant="destructive"
      onClick={() => {
        void actions.endInterview();
      }}
    >
      <FaPhoneSlash />
      End interview
    </Button>
  ) : undefined
}
```

**Handler**: `endInterview` callback in `useInterviewFlow.ts` (lines 466-526)

```typescript
const endInterview = useCallback(async ({
  complete = true,     // default: call complete API
  navigate = true,     // default: redirect to thank-you
} = {}) => {
  if (endingRef.current) return;  // guard against double-call
  
  endingRef.current = true;
  setIsEnding(true);
  
  // Stop everything
  stopAudioRef.current();
  resetRecordingRef.current();
  cleanupRef.current();
  await sttStopRef.current();
  sttResetRef.current();
  
  // Stop chunk recorders
  await Promise.all([
    cameraChunkRecorder.stop(),
    screenChunkRecorder.stop(),
  ]);
  
  screenShareRef.current.stop();
  stopInterviewRef.current();
  
  // Optionally call complete API
  if (complete && sessionUniqueId) {
    await completeInterviewApi({ sessionUniqueId }).unwrap();
  }
  
  if (navigate) {
    router.replace("/candidate/interviews/thank-you");
  }
}, [completeInterviewApi, router]);
```

### End Interview Characteristics

| Feature | Status |
|---|---|
| Confirmation dialog | **NOT IMPLEMENTED** — ends immediately on click |
| Minimum question restriction | **NOT ENFORCED** — candidate can end at any time |
| Session update | Yes — calls `completeInterviewApi` by default |
| Invitation update | Yes — via backend `completeInterview` |
| Media cleanup | Yes — stops all recorders, streams, screen share |
| Navigation | Yes — redirects to thank-you page |

---

## 24. AUTO-COMPLETION / TIMEOUT

| Trigger | Automatic Completion? | Behaviour | Source |
|---|---|---|---|
| Timer reaches zero | **No (frontend)** | Console.log only "Interview expired" | useInterview.ts:183-185 |
| Timer reaches zero | **Yes (backend, on next API call)** | `expireInterviewIfNeeded` → status="expired", invitation=6, throws 400 | service.js:1596-1645 |
| Browser closes | **No** | Session remains "in_progress" in DB; candidate can resume later | Resume logic in startInterview |
| Candidate disconnects | **No** | Same as browser close | — |
| Camera stops | **No (application level)** | No detection of camera track ending (except screen share) | useInterviewFlow.ts:54-64 (screen share only) |
| Screen sharing stops | **Yes (partial)** | `useScreenShare.onEnded` callback: toast error + `endInterview({ complete: false, navigate: false })` — stops recording but does NOT complete session | useInterviewFlow.ts:54-64 |
| Session expires (server) | **Yes** | Any API call triggers `expireInterviewIfNeeded` → 400 error | service.js:1596-1645 |
| Network connection fails | **No** | API calls fail; no auto-completion | — |

---

## 25. NETWORK FAILURE HANDLING

### Verified Behaviour

| Scenario | Behaviour | Source |
|---|---|---|
| API failure during startInterview | `failStart(error)` called; status → "error"; toast with error message | useInterviewFlow.ts:288-296 |
| API failure during submitAnswer | `catch` block: `resetRecording()`, `stt.reset()`; error logged to console; candidate can retry | useInterviewFlow.ts:377-381 |
| API failure during completeInterview | Error logged to console; interview stops regardless | useInterviewFlow.ts:512-514 |
| TTS audio fetch failure | Toast: "Unable to play question audio. Please read the question and continue."; `canAnswer` set to true | useQuestionAudio.ts:115-127 |
| RTK Query caching | Standard RTK Query behaviour (cache tags not explicitly set on interview endpoints) | candidateInterview.ts |
| Retry logic | **NOT IMPLEMENTED** at frontend level for interview APIs | — |
| State preservation during failure | Session state preserved in React state; question preserved; candidate can resume via browser refresh | useInterview.ts state management |
| Browser offline handling | **NOT IMPLEMENTED** (no `navigator.onLine` checks in interview execution) | — |

---

## 26. BROWSER REFRESH / TAB CLOSE

### Verified Behaviour

| Action | Behaviour |
|---|---|
| Refresh page during interview | Page reloads; `useInterviewFlow` reinitializes; `startInterview()` is NOT auto-called; candidate sees "Start Interview" button again; clicking it triggers **RESUME** path |
| Close tab during interview | Session remains "in_progress" in DB; media chunks already uploaded remain; on return, clicking "Start Interview" resumes the session |
| Open interview URL again later | Backend `startInterview` detects existing session → returns `{ resumed: true, session, question }` with the last question |
| Navigate backward (browser back) | If to device-check page: can navigate forward to record again; if leaving interview entirely: session persists for resume |
| Open another tab | No cross-tab synchronization; two tabs would result in separate resume attempts (idempotent but potential confusion) |

### Resume Details

The resume path (service.js lines 268-334):
1. Finds existing session by `invitation_id + candidate_id`
2. If status is "completed" → 400 error
3. Calls `expireInterviewIfNeeded` to check time
4. Retrieves last question by `ORDER BY sequence_no DESC LIMIT 1`
5. Returns session + question WITHOUT creating new rows
6. Frontend treats it like a fresh session but with `resumed: true`

---

## 27. INTERVIEW STATE MACHINE

### Verified State Machine

States are derived from frontend `startStatus` and backend `interview_sessions.status`.

```
                    ┌─────────────────────────────────┐
                    │           IDLE                    │
                    │  (frontend: startStatus="idle")   │
                    │  (backend: no session)            │
                    └──────────────┬───────────────────┘
                                   │ Candidate clicks "Start Interview"
                                   │ beginStarting() called
                                   ▼
                    ┌─────────────────────────────────┐
                    │          STARTING                 │
                    │  (frontend: startStatus="starting")│
                    │  (backend: no session yet)        │
                    └──────────────┬───────────────────┘
                                   │
                    ┌──────────────┼──────────────┐
                    │ (success)    │              │ (failure)
                    ▼              │              ▼
        ┌──────────────────┐      │    ┌──────────────────┐
        │ SESSION_CREATED   │      │    │      ERROR        │
        │ (frontend: status │      │    │ (startStatus=     │
        │  ="started")      │      │    │  "error")         │
        │ (backend: status= │      │    │ toast displayed   │
        │  "in_progress")   │      │    │ can retry         │
        └────────┬──────────┘      │    └──────────────────┘
                 │                 │
                 ▼                 │
        ┌──────────────────┐      │
        │ QUESTION_ACTIVE   │      │
        │ audio playing or  │      │
        │ ready to answer   │      │
        └────────┬──────────┘      │
                 │                 │
                 ▼                 │
        ┌──────────────────┐      │
        │   ANSWERING       │      │
        │ STT recording     │      │
        │ answer recording  │      │
        └────────┬──────────┘      │
                 │                 │
                 ▼                 │
        ┌──────────────────┐      │
        │   SUBMITTING      │      │
        │ API call to       │      │
        │ submit answer     │      │
        └────────┬──────────┘      │
                 │                 │
      ┌──────────┼──────────┐     │
      │ (next q) │          │     │
      ▼          │          ▼     │
┌──────────┐    │    ┌──────────────┐
│NEXT_     │    │    │  COMPLETING   │
│QUESTION  │    │    │ (outro audio  │
│(back to  │    │    │  playing)     │
│QUESTION_ │    │    │ (pendingComp- │
│ACTIVE)   │    │    │  letion=true) │
└──────────┘    │    └──────┬────────┘
                │           │ outro audio ends
                │           ▼
                │    ┌──────────────┐
                │    │  COMPLETED    │
                │    │ (frontend:    │
                │    │  startStatus= │
                │    │  "completed") │
                │    │ (backend:     │
                │    │  status=      │
                │    │  "completed") │
                │    └──────┬────────┘
                │           │ router.replace
                │           ▼
                │    ┌──────────────┐
                │    │  THANK_YOU    │
                │    │  (new page)   │
                │    └──────────────┘
                │
                │ (manual end)
                ▼
        ┌──────────────┐
        │   ENDING      │
        │ (isEnding=    │
        │  true)        │
        │ stop streams, │
        │ recorders,    │
        │ API complete  │
        └──────┬────────┘
               │
               ▼
        ┌──────────────┐
        │  COMPLETED /  │
        │  THANK_YOU    │
        └──────────────┘
```

### Transition Triggers

| From | To | Trigger |
|---|---|---|
| IDLE | STARTING | `beginStarting()` |
| STARTING | SESSION_CREATED | `createSession()` + `markInterviewStarted()` |
| STARTING | ERROR | `failStart(error)` on camera/screen/session failure |
| ERROR | STARTING | Candidate clicks "Start Interview" again |
| SESSION_CREATED | QUESTION_ACTIVE | `setCurrentQuestion(question)` + auto-play effect |
| QUESTION_ACTIVE | ANSWERING | `handleAnswer()` when `canAnswer === true` |
| ANSWERING | SUBMITTING | `handleAnswer()` when `recordingStatus === "recording"` |
| SUBMITTING | NEXT_QUESTION | API response `completed === false` |
| SUBMITTING | COMPLETING | API response `completed === true` |
| COMPLETING | COMPLETED | Outro audio `onEnded` → `completeInterviewApi()` + `finishInterview()` |
| QUESTION_ACTIVE | ENDING | "End interview" button click |
| ANSWERING | ENDING | "End interview" button click |
| ENDING | THANK_YOU | `router.replace("/candidate/interviews/thank-you")` |

---

## 28. FRONTEND COMPONENT ARCHITECTURE

### Verified Component Tree

```
(interview)/layout.tsx
└── InterviewLayout (dark theme wrapper)
    └── [unique_id]/record/page.tsx — Record (default export)
        ├── HiddenAudio
        │     <audio> element with event handlers
        │
        ├── InterviewJobHeader (shared template)
        │     Job title, company badge, expiry date
        │     Back link to device-check (when !interviewStarted)
        │     "End interview" destructive button (when interviewStarted)
        │
        ├── [conditional] StartInterview (when !interviewStarted)
        │     "Ready to start your interview?" card
        │     "Start interview" button with loading/error states
        │
        └── [conditional] <main> grid (when interviewStarted)
            ├── Left Section
            │   ├── Header bar ("AI Interview" badge + pulsing dot)
            │   └── Content grid (2 cols)
            │       ├── AIInterviewer
            │       │     Avatar circle with microphone icon
            │       │     Status text
            │       │     Speaking animation (8-bar pulse)
            │       │
            │       └── QuestionCard
            │             Question label (number or "Closing")
            │             Question text <h2>
            │             Guidance <p> (context-dependent)
            │             Recording indicator (when recording)
            │             Live transcript display
            │             Answer/Submit button
            │
            └── Right Sidebar
                ├── CandidateCamera
                │     "Your camera" header with Live badge
                │     <video> element (mirrored)
                │     REC indicator overlay (when recording)
                │     Microphone status footer
                │
                ├── InterviewTimer
                │     "Interview time" header
                │     Elapsed time display (mono font, large)
                │
                └── Info card
                      Camera/mic reminder text
```

### Component Detail Table

| Component | File | Responsibility | Key Props | Internal State |
|---|---|---|---|---|
| `Record` | `record/page.tsx` | Page container, orchestrates all hooks | `params: { unique_id }` | None directly (delegates to hooks) |
| `HiddenAudio` | `record/components/HiddenAudio.tsx` | Hidden `<audio>` for TTS | `audioRef`, event handlers | None |
| `InterviewJobHeader` | `components/templates/frontend/interview/InterviewJobHeader.tsx` | Job/company info header | `job`, `expiryDate`, `backHref`, `showBack`, `showDetails`, `actions` | None |
| `StartInterview` | `record/components/StartInterview.tsx` | Pre-interview start card | `themeColor`, `loading`, `error`, `onStart` | None (React.memo) |
| `AIInterviewer` | `record/components/AIInterviewer.tsx` | AI avatar + status display | `isLoading`, `isSpeaking`, `canAnswer`, `isOutro` | None (React.memo) |
| `QuestionCard` | `record/components/QuestionCard.tsx` | Question display + answer controls | `question`, `isAISpeaking`, `isAudioLoading`, `canAnswer`, `isRecording`, `recordingTime`, `onAnswer`, `isSubmittingAnswer`, `transcript`, `partialTranscript` | None (controlled component) |
| `CandidateCamera` | `record/components/CandidateCamera.tsx` | Camera preview | `videoRef`, `isRecording`, `micActive` | None (React.memo) |
| `InterviewTimer` | `record/components/InterviewTimer.tsx` | Elapsed time display | `elapsed` (formatted string) | None (React.memo) |

---

## 29. CUSTOM HOOK ARCHITECTURE

### Interview Execution Hooks

| Hook | File | Responsibility | Inputs | Outputs | Side Effects |
|---|---|---|---|---|---|
| `useInterviewFlow` | `record/hooks/useInterviewFlow.ts` | **Orchestrator** — wires together all sub-hooks, defines start/answer/end flows | `{ uniqueId, videoDeviceId, audioDeviceId }` | `{ interview, audio, recorder, actions, stt }` | Creates RTK mutations, wires all sub-hook callbacks |
| `useInterview` | `record/hooks/useInterview.ts` | Core state: session, question, timer, camera stream, lifecycle | `{ uniqueId, videoDeviceId, audioDeviceId }` | `{ startStatus, session, currentQuestion, elapsedSeconds, cameraVideoRef, cameraStreamRef, beginStarting, startCamera, createSession, failStart, markInterviewStarted, stopInterview, completeInterview, finishInterview, ... }` | Timer interval, camera stream binding, cleanup |
| `useQuestionAudio` | `record/hooks/useQuestionAudio.ts` | TTS audio playback with caching | `{ onAudioEnded }` | `{ audioRef, isAISpeaking, isAudioLoading, canAnswer, playCurrentQuestion, stopAudio, event handlers }` | IndexedDB audio caching, audio element lifecycle |
| `useCandidateRecorder` | `record/hooks/useCandidateRecorder.ts` | Candidate answer audio recording via MediaRecorder | `{ streamRef }` | `{ status, recordingTime, startAnswerRecording, stopAnswerRecording, reset, cleanup }` | Recording interval, MediaRecorder lifecycle |
| `useElevenLabsSTT` | `record/hooks/useElevenLabsSTT.ts` | Real-time speech-to-text via ElevenLabs | `{ sessionUniqueId, streamRef }` | `{ transcript, partialTranscript, isListening, start, stop, reset }` | WebSocket connection to ElevenLabs STT |
| `useScreenShare` | `record/hooks/useScreenShare.ts` | Screen capture via getDisplayMedia | `{ onEnded }` | `{ start, stop }` | Screen sharing stream management |
| `useInterviewChunkRecorder` | `record/hooks/useInterviewChunkRecorder/` | Periodic media chunk recording + upload | `{ sessionUniqueId, mediaType, chunkDuration, videoBitsPerSecond }` | `{ start, stop, isUploading }` | MediaRecorder chunked recording, Cloudinary upload via RTK |

### Hook Dependency Graph

```
Record Page
    │
    ├── useGetCandidateInviteJobDetailQuery (RTK Query — job/invite info)
    │
    └── useInterviewFlow
        │
        ├── useInterview ────────────── useCreateInterviewSessionMutation
        │
        ├── useQuestionAudio ────────── useGetQuestionAudioMutation
        │
        ├── useCandidateRecorder ────── useMediaRecorderCore
        │
        ├── useElevenLabsSTT ────────── useGetSttTokenMutation
        │
        ├── useScreenShare
        │
        ├── useInterviewChunkRecorder ─ useUploadMediaChunkMutation (×2)
        │
        ├── useSubmitAnswerMutation
        │
        └── useCompleteInterviewMutation
```

---

## 30. API ENDPOINT REFERENCE

### Interview Execution API Endpoints

| # | Method | Endpoint | Purpose | Auth | Request | Response |
|---|---|---|---|---|---|---|
| 1 | POST | `/candidate/interview/:inviteUniqueId/start` | Start/resume interview session | `authenticateCandidate` | (none, inviteId in URL) | `{ data: { resumed: boolean, session: InterviewSession, question: InterviewQuestion } }` |
| 2 | GET | `/candidate/interview/session/:sessionUniqueId/question/:questionUniqueId/audio` | Get TTS audio for question | `authenticateCandidate` | (params in URL) | `audio/mpeg` binary |
| 3 | GET | `/candidate/interview/session/:sessionUniqueId/stt-token` | Get ElevenLabs STT token | `authenticateCandidate` | (param in URL) | `{ data: { token: string } }` |
| 4 | POST | `/candidate/interview/session/:sessionUniqueId/answer` | Submit answer + get next question/outro | `authenticateCandidate` | `{ questionUniqueId, durationSeconds, transcript }` | `{ data: { completed, session, question, outro, answer } }` |
| 5 | POST | `/candidate/interview/:sessionUniqueId/complete` | Complete interview (manual or auto) | `authenticateCandidate` | (param in URL) | `{ success: true, message: "..." }` |
| 6 | POST | `/candidate/interview/session/:sessionUniqueId/media/chunk` | Upload media recording chunk | `authenticateCandidate` | FormData: `{ mediaType, chunkIndex, duration, startedAt, file }` | `{ data: MediaChunkResponse }` |

### Detailed Request/Response Schemas

#### 1. POST /start → Response
```typescript
{
  data: {
    resumed: boolean;
    session: {
      uniqueId: string;        // "INT_1734567890123"
      status: "in_progress";
      durationSeconds: number; // 3600
      remainingSeconds: number;
      startedAt: string;       // ISO datetime
      endsAt: string;          // ISO datetime
      totalQuestions: number;
      totalAnswered: number;
    };
    question: {
      uniqueId: string;        // "QUE_1734567890123"
      sequence: number;
      type: "introduction" | "technical" | "outro";
      text: string;
      difficulty: "easy" | "medium" | "hard" | null;
      isFinal: boolean;
    } | null;
  }
}
```

#### 4. POST /answer → Request
```typescript
{
  questionUniqueId: string;
  durationSeconds: number;
  transcript: string;
}
```

#### 4. POST /answer → Response (next question)
```typescript
{
  data: {
    completed: false;
    session: InterviewSession; // updated counters
    question: InterviewQuestion; // next question
    answer: { uniqueId: string };
    outro: null;
  }
}
```

#### 4. POST /answer → Response (completed)
```typescript
{
  data: {
    completed: true;
    session: InterviewSession;
    question: InterviewQuestion; // outro question
    answer: { uniqueId: string };
    outro: { text: string };
  }
}
```

---

## 31. BACKEND ARCHITECTURE

### Full Trace: Start Interview API

```
POST /candidate/interview/:inviteUniqueId/start
        │
        ▼
Route: apps/backend/routes/candidateInterview.routes.js:5-11
  app.post("/:inviteUniqueId/start", {
    preHandler: [app.authenticateCandidate]
  }, candidateInterviewController.startInterview)
        │
        ▼
Middleware: authenticateCandidate (plugins/middleware.js:4-25)
  ├── Verify Bearer token header
  ├── app.jwt.verify(token) → decoded { id }
  ├── app.candidateService.getUserById(decoded.id)
  ├── req.user = candidate
  └── OR: 401 Unauthorized
        │
        ▼
Controller: candidateInterviewController.startInterview (controller.js:6-18)
  const candidate = req.user;
  const { inviteUniqueId } = req.params;
  const data = await app.candidateInterviewService.startInterview(candidate, inviteUniqueId);
  return reply.send({ data });
        │
        ▼
Service: candidateInterviewService.startInterview (service.js:170-461)
  ├── Get MySQL connection
  ├── BEGIN TRANSACTION
  ├── SELECT invitation + job (JOIN)
  ├── Validate: exists, job active, not expired
  ├── SELECT existing session (by invitation_id + candidate_id)
  ├── IF existing:
  │   ├── Check status (completed → error)
  │   ├── expireInterviewIfNeeded check
  │   ├── SELECT last question
  │   ├── COMMIT
  │   └── Return { resumed: true, session, question }
  ├── ELSE (new):
  │   ├── Generate sessionUniqueId
  │   ├── INSERT interview_sessions
  │   ├── UPDATE invitations status=2
  │   ├── getInitialQuestion(candidate, jobTitle)
  │   ├── INSERT interview_questions
  │   ├── COMMIT
  │   └── Return { resumed: false, session, question }
  └── On error: ROLLBACK
        │
        ▼
MySQL (via mysql2 connection pool)
  Tables: invitations, jobs, interview_sessions, interview_questions
        │
        ▼
Response to Frontend
  { data: CreateInterviewSessionResponse }
```

### Full Trace: Submit Answer API

```
POST /candidate/interview/session/:sessionUniqueId/answer
        │
        ▼
Route: candidateInterview.routes.js:28-34
  preHandler: [authenticateCandidate]
  → candidateInterviewController.submitAnswer
        │
        ▼
Controller: candidateInterviewController.submitAnswer (controller.js:48-61)
  → app.candidateInterviewService.submitAnswer(candidate, sessionUniqueId, req.body)
        │
        ▼
Service: candidateInterviewService.submitAnswer (service.js:560-1054)
  ├── Validate inputs (questionUniqueId, transcript, duration)
  ├── SELECT session + job (JOIN)
  ├── expireInterviewIfNeeded check
  ├── SELECT question (verify ownership)
  ├── SELECT existing answer (duplicate check → 409)
  ├── INSERT interview_answers (transcript, duration)
  ├── Calculate remainingSeconds
  ├── SELECT interview history (all prior Q&A)
  ├── Determine shouldFinish (dev: 3 questions OR timeExpired; prod: timeExpired only)
  ├── GEMINI: evaluateAnswer({ job, question, answer, history, remainingSeconds })
  ├── UPDATE interview_answers SET score, quality, ai_feedback
  ├── IF shouldFinish:
  │   ├── Generate outro text (template)
  │   ├── INSERT interview_questions (type="outro", is_final=1)
  │   ├── UPDATE interview_sessions SET total_answered
  │   └── Return { completed: true, session, question (outro), outro }
  ├── ELSE:
  │   ├── BEGIN TRANSACTION
  │   ├── INSERT interview_questions (type="technical", AI-generated text)
  │   ├── UPDATE interview_sessions SET total_answered++, total_questions++
  │   ├── COMMIT
  │   └── Return { completed: false, session, question (next), answer }
  └── On error: ROLLBACK
```

---

## 32. DATABASE OPERATIONS

### All Database Operations During Interview Execution

| # | Operation | Table | Query Purpose | Trigger |
|---|---|---|---|---|
| 1 | SELECT | `invitations` + `jobs` (JOIN) | Find invitation, verify job active | `startInterview` |
| 2 | SELECT | `interview_sessions` | Check for existing session | `startInterview` |
| 3 | INSERT | `interview_sessions` | Create new session | `startInterview` (new session path) |
| 4 | UPDATE | `invitations` | Set status=2 (accepted) | `startInterview` (new session path) |
| 5 | INSERT | `interview_questions` | Create initial/intro question | `startInterview` (new session path) |
| 6 | SELECT | `interview_questions` | Get last question for resume | `startInterview` (resume path) |
| 7 | SELECT | `interview_questions` + `interview_sessions` (JOIN) | Get question for TTS audio | `getQuestionAudio` |
| 8 | SELECT | `interview_sessions` | Get session for STT token | `getSTTToken` |
| 9 | SELECT | `interview_sessions` + `jobs` (JOIN) | Find session + job context | `submitAnswer` |
| 10 | SELECT | `interview_questions` | Find question being answered | `submitAnswer` |
| 11 | SELECT | `interview_answers` | Duplicate answer check | `submitAnswer` |
| 12 | INSERT | `interview_answers` | Save answer transcript + duration | `submitAnswer` |
| 13 | SELECT | `interview_answers` + `interview_questions` (JOIN) | Get Q&A history for Gemini | `submitAnswer` |
| 14 | UPDATE | `interview_answers` | Save AI evaluation (score, quality, feedback) | `submitAnswer` |
| 15 | INSERT | `interview_questions` | Save outro question | `submitAnswer` (completion branch) |
| 16 | UPDATE | `interview_sessions` | Update total_answered counter | `submitAnswer` (completion branch) |
| 17 | INSERT | `interview_questions` | Save next AI-generated question | `submitAnswer` (next question branch) |
| 18 | UPDATE | `interview_sessions` | Increment total_answered, total_questions | `submitAnswer` (next question branch) |
| 19 | SELECT | `interview_sessions` + `jobs` (JOIN) | Find session for completion | `completeInterview` |
| 20 | SELECT | `interview_questions` + `interview_answers` (JOIN) | Get full Q&A history for report generation | `completeInterview` |
| 21 | INSERT | `interview_results` | Save AI-generated interview report | `completeInterview` |
| 22 | UPDATE | `interview_sessions` | Set status='completed', completed_at=NOW() | `completeInterview` |
| 23 | UPDATE | `invitations` | Set status=3 (completed) | `completeInterview` |
| 24 | INSERT | `interview_media_chunks` | Store camera/screen chunk metadata | `uploadMediaChunk` |
| 25 | SELECT | `interview_media_chunks` | Check for existing chunk (dedup) | `uploadMediaChunk` |
| 26 | UPDATE | `interview_sessions` | Set status='expired' | `expireInterviewIfNeeded` |
| 27 | UPDATE | `invitations` | Set status=6 (expired) | `expireInterviewIfNeeded` |

---

## 33. TRANSACTION MANAGEMENT

### Transaction Usage in Interview Execution

| Operation | Transaction? | Code Location |
|---|---|---|
| `startInterview` (new session) | ✅ Yes | service.js:171-460 — BEGIN at 174, COMMIT at 429, ROLLBACK at 456 |
| `startInterview` (resume) | ✅ Yes | service.js:171-460 — BEGIN at 174, COMMIT at 308 |
| `submitAnswer` (next question) | ✅ Yes | service.js:962-1017 — BEGIN at 965, COMMIT at 1011, ROLLBACK at 1013 |
| `submitAnswer` (completion/outro) | ❌ No explicit transaction | Individual queries without transaction wrapper |
| `completeInterview` | ✅ Yes | service.js:1145-1208 — BEGIN at 1148, COMMIT at 1202, ROLLBACK at 1204 |
| `expireInterviewIfNeeded` | ✅ Yes | service.js:1611-1644 — BEGIN at 1614, COMMIT at 1634, ROLLBACK at 1640 |
| `uploadMediaChunk` | ❌ No transaction | Single INSERT + Cloudinary upload |

### Transaction Boundaries

**startInterview (new)** groups these operations:
1. INSERT interview_sessions
2. UPDATE invitations (status=2)
3. INSERT interview_questions (initial)
→ All committed together or all rolled back

**startInterview (resume)** begins a transaction but only performs reads — no writes are done during resume.

**submitAnswer (next question)** groups:
1. INSERT interview_questions (next)
2. UPDATE interview_sessions (counters)
→ Answer INSERT happens BEFORE the transaction (outside it)

**completeInterview** groups:
1. INSERT interview_results
2. UPDATE interview_sessions (status='completed', completed_at)
3. UPDATE invitations (status=3)
→ These must all succeed or all fail

**Why transactions matter**: The session counters (`total_questions`, `total_answered`) must stay consistent with the actual question rows. If the question INSERT succeeds but the counter UPDATE fails, the UI would show incorrect progress.

---

## 34. AUTHENTICATION & AUTHORIZATION

### IMPLEMENTED

| Control | Implementation | Source |
|---|---|---|
| JWT Authentication | Bearer token verified on every API call | `middleware.js:4-25` — `authenticateCandidate` |
| Candidate Identity | JWT decoded → `candidateService.getUserById(decoded.id)` → `req.user = candidate` | `middleware.js:15-21` |
| Invitation Ownership | `startInterview` query: `WHERE i.unique_id = ? AND LOWER(i.email) = LOWER(?)` — matches invitation email to candidate email | `service.js:196-198` |
| Session Ownership | All session queries: `WHERE ins.unique_id = ? AND ins.candidate_id = ?` | `service.js:483-485, 534, 614-616, 1080, 1525` |
| Question Ownership | `WHERE iq.unique_id = ? AND iq.session_id = ?` — question must belong to session, session must belong to candidate | `service.js:647-658` |
| Input Validation | `questionUniqueId` required; `transcript.trim()` required; `durationSeconds` must be finite non-negative | `service.js:562-580` |
| SQL Parameterization | All queries use `?` placeholders (mysql2 prepared statements) | Throughout service.js |

### NOT IMPLEMENTED / NOT VERIFIED

| Control | Status |
|---|---|
| Rate limiting on interview APIs | NOT VERIFIED (rate-limit plugin exists but not confirmed on these routes) |
| Session hijacking detection | NOT IMPLEMENTED |
| Cross-session access prevention | Implemented via `candidate_id` check on every query |
| ID manipulation protection | Implemented via unique_id lookup + ownership verification |

---

## 35. SECURITY

### Verified Security Controls

| Control | Implemented? | Details |
|---|---|---|
| JWT Authentication | ✅ | `authenticateCandidate` middleware on ALL interview routes |
| Candidate ownership checks | ✅ | Every DB query includes `candidate_id` verification |
| Invitation validation | ✅ | Email match + status check + expiry check |
| Session ownership | ✅ | `candidate_id` filter on session queries |
| Input validation | ✅ | Required fields, type checks, range validation |
| SQL parameterization | ✅ | All queries use `?` placeholders (no string concatenation) |
| Authorization | ✅ | Candidate can only access own invitation/session data |
| Unique ID generation | ✅ | `INT_{Date.now()}`, `QUE_{Date.now()}`, `ANS_{Date.now()}` |
| Duplicate session prevention | Partial | `ORDER BY id DESC LIMIT 1` on existing session lookup; no UNIQUE constraint |
| Duplicate answer prevention | ✅ | Check for existing answer before INSERT; 409 conflict response |
| Expiration enforcement | ✅ | `expireInterviewIfNeeded` called before every API operation |

### Verified Gaps

| Gap | Details |
|---|---|
| Session ID predictability | `INT_{Date.now()}` is timestamp-based and sequential — a determined attacker could enumerate session IDs, but ownership check mitigates |
| No CAPTCHA on interview start | Login/registration may have CAPTCHA, but interview APIs do not |
| Chunk upload without size limits | `uploadMediaChunk` validates mime type but no max file size check in controller |

---

## 36. ERROR HANDLING

### Verified Error Handling

| Error | Backend Response | Frontend Behaviour | Recovery |
|---|---|---|---|
| Invitation not found | 404 "Interview invitation not found" | (handled in startInterview flow — `failStart` with toast) | Candidate cannot proceed |
| Invitation expired | 400 "Interview invitation has expired"; invitation status→6 | Toast error in `failStart` | Candidate cannot proceed |
| Job inactive | 400 "This job is no longer active" | Toast error in `failStart` | Candidate cannot proceed |
| Interview already completed | 400 "Interview already completed" | Toast error in `failStart` | Candidate cannot proceed |
| Session not found (answer/complete) | 404 "Interview session not found" | Console.error; state preserved | Varies by context |
| Session expired (during API call) | 400 "Interview session has expired"; status→expired | API error response | Candidate sees error; cannot continue |
| Session not active | 400 "Interview is not active" | API error response | — |
| Question not found | 404 "Interview question not found" | API error response | — |
| Duplicate answer | 409 "This question has already been answered" | API error response | Prevents double-submit |
| Gemini evaluation failure | 503 "Your answer was saved, but we could not generate the next question" | Console.error; `resetRecording()` + `stt.reset()` | Answer saved; candidate can retry |
| Camera permission denied | `NotAllowedError` → toast "Camera and microphone permission is required." | `startStatus = "error"` | Candidate sees error UI with retry option |
| Screen share denied | `NotAllowedError` → toast "Screen sharing is required." | `startStatus = "error"` | Candidate sees error UI |
| Session creation failure | Generic error → `failStart(error)` | `startStatus = "error"` | Candidate sees error UI |
| Answer submission failure | API error → `resetRecording()` + `stt.reset()` | Console.error; reset to idle state | Candidate can try answering again |
| Audio playback failure | Toast: "Unable to play question audio..." | `canAnswer = true` | Candidate reads question text and answers manually |
| Network error (general) | RTK Query handles HTTP errors | Depends on context; no retry logic | Browser-native error handling |
| Timer expiration (frontend) | Console.log "Interview expired" | No UI change until next API call | Backend rejects next request |
| Screen share stopped | `useScreenShare.onEnded` → toast + auto-end without completion | `endInterview({ complete: false, navigate: false })` | Interview stops; no auto-redirect |

---

## 37. LOADING STATES

| State | Visual Indicator | Code Location |
|---|---|---|
| Starting interview | `StartInterview` button: "Starting interview..." with spinner | `StartInterview.tsx:76-81` — `loading` prop |
| Job detail loading (initial page load) | Full-screen spinner overlay | `record/page.tsx:49-55` — `isJobDetailLoading` check |
| Interview ending (cleanup) | Full-screen spinner overlay | `record/page.tsx:49-55` — `interview.isEnding` check |
| Creating session | Button spinner + "Starting interview..." | `StartInterview.tsx` (loading during start API call) |
| Loading question audio | QuestionCard button: "Preparing..." with spinner | `QuestionCard.tsx:108-112` — `isAudioLoading` check |
| AI speaking | QuestionCard button: "Listen to question" (disabled) | `QuestionCard.tsx:113-117` — `isAISpeaking` check |
| Submitting answer | QuestionCard button: "Submitting..." with spinner | `QuestionCard.tsx:103-108` — `isSubmittingAnswer` check |
| Camera uploading | Not displayed in main UI | `recorder.cameraUploading` available in state but not rendered |
| Screen uploading | Not displayed in main UI | `recorder.screenUploading` available in state but not rendered |
| Resuming interview | Same as "Starting interview" (no distinct resume UI) | Uses same start flow |

---

## 38. RECORDING / MEDIA INTERACTION

### Integration Points with Interview Execution

This section documents only where recording interacts with the interview execution flow — not the recording implementation itself.

```
Interview session created
        │  session.uniqueId becomes available
        │
        ▼
Camera chunk recorder starts
  File: useInterviewFlow.ts:301
  cameraChunkRecorder.start(cameraStream, sessionUniqueId)
  Chunk duration: 10 seconds (useInterviewFlow.ts:117)
  Uploads to: POST /candidate/interview/session/:sUId/media/chunk (mediaType="camera")
        │
        ▼
Screen chunk recorder starts
  File: useInterviewFlow.ts:302
  screenChunkRecorder.start(screenStream, sessionUniqueId)
  Chunk duration: 10 seconds (useInterviewFlow.ts:119)
  Uploads to: POST /candidate/interview/session/:sUId/media/chunk (mediaType="screen")
        │
        ▼
Question/Answer lifecycle continues
  (recorders run independently in background)
        │
        ▼
Recording stops on completion:
  Outro path: useInterviewFlow.ts:83-86
    cameraChunkRecorder.stop()
    screenChunkRecorder.stop()
  
  Manual end path: useInterviewFlow.ts:496-499
    Promise.all([cameraChunkRecorder.stop(), screenChunkRecorder.stop()])
  
  Component unmount: useInterviewFlow.ts:531-533
    (cleanup effect)
        │
        ▼
Media merge scheduled (completeInterview API)
  service.js:1211 — scheduleInterviewMediaMerge(session.id)
  Background: enqueue → merge chunks → Cloudinary concatenation
```

### Recording State (during interview execution)

| State | Source | Used In Interview UI? |
|---|---|---|
| `recorder.recordingStatus` | `useCandidateRecorder` | Yes — QuestionCard recording indicator (page.tsx:127) |
| `recorder.recordingTime` | `useCandidateRecorder` | Yes — QuestionCard recording timer (page.tsx:128) |
| `recorder.isSubmittingAnswer` | RTK Query `isLoading` | Yes — QuestionCard button disabled state (page.tsx:129) |
| `recorder.cameraUploading` | `useInterviewChunkRecorder` | Available but NOT displayed in UI |
| `recorder.screenUploading` | `useInterviewChunkRecorder` | Available but NOT displayed in UI |

---

## 39. AI INTERACTION

### AI Participation During Interview Execution

| AI Feature | Called During Interview? | API/Service | Input | Output |
|---|---|---|---|---|
| Question generation (initial) | ❌ No | N/A | N/A | Template-based, not AI |
| Question generation (subsequent) | ✅ Yes | `app.geminiService.evaluateAnswer()` | `{ job, question, answer, previousQuestions, remainingSeconds }` | `{ evaluation: { score, quality, feedback }, nextQuestion, difficulty, nextAction }` |
| Answer evaluation | ✅ Yes | Same as above | Same | Same |
| Transcript processing | ❌ No (during interview) | ElevenLabs STT (not Gemini) | Audio stream | Text transcript |
| AI feedback (per answer) | ✅ Yes | Gemini via `evaluateAnswer` | (see above) | `ai_feedback` stored in interview_answers |
| Interview result generation | ❌ No (post-interview) | `app.geminiService.generateInterviewResult()` called in `completeInterview` | Full Q&A history | Overall report (scores, strengths, weaknesses) |
| Outro text generation | ❌ No | Template-based | `candidate.first_name` | Hardcoded outro message |
| Adaptive difficulty | ✅ Yes | Gemini determines `difficulty` per question | Answer quality context | `"easy"`, `"medium"`, `"hard"` |

### Key Distinction

**During Interview Execution**: Gemini is called for **each answer submission** to:
1. Evaluate the candidate's answer (score, quality, feedback)
2. Generate the next question based on context

**Post-Interview**: Gemini is called separately during `completeInterview` to generate the overall interview report.

This means AI is actively involved in the interview flow itself — it's not just post-hoc evaluation.

---

## 40. COMPLETE TECHNICAL FLOW

### Verified Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    CANDIDATE BROWSER                         │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           Next.js (App Router)                         │   │
│  │                                                        │   │
│  │  /candidate/interviews/[unique_id]/record/page.tsx     │   │
│  │         │                                              │   │
│  │         ├── useGetCandidateInviteJobDetailQuery        │   │
│  │         │   (RTK Query → GET candidate job details)    │   │
│  │         │                                              │   │
│  │         └── useInterviewFlow (orchestrator hook)       │   │
│  │              │                                         │   │
│  │              ├── useInterview                          │   │
│  │              │   ├── useState: startStatus             │   │
│  │              │   ├── useState: session                 │   │
│  │              │   ├── useState: currentQuestion         │   │
│  │              │   ├── useState: elapsedSeconds          │   │
│  │              │   ├── useRef: cameraVideoRef            │   │
│  │              │   ├── useRef: cameraStreamRef           │   │
│  │              │   └── RTK: createInterviewSession       │   │
│  │              │                                         │   │
│  │              ├── useQuestionAudio                      │   │
│  │              │   ├── useState: isAISpeaking            │   │
│  │              │   ├── useState: isAudioLoading          │   │
│  │              │   ├── useState: canAnswer               │   │
│  │              │   ├── useRef: audioRef                  │   │
│  │              │   └── RTK: getQuestionAudio             │   │
│  │              │        + IndexedDB cache                │   │
│  │              │                                         │   │
│  │              ├── useCandidateRecorder                  │   │
│  │              │   ├── useState: status, recordingTime   │   │
│  │              │   └── useMediaRecorderCore              │   │
│  │              │                                         │   │
│  │              ├── useElevenLabsSTT                      │   │
│  │              │   └── RTK: getSttToken                  │   │
│  │              │                                         │   │
│  │              ├── useScreenShare                        │   │
│  │              ├── useInterviewChunkRecorder (×2)        │   │
│  │              │   └── RTK: uploadMediaChunk             │   │
│  │              │                                         │   │
│  │              ├── RTK: useSubmitAnswerMutation          │   │
│  │              └── RTK: useCompleteInterviewMutation     │   │
│  │                                                        │   │
│  │  Components:                                           │   │
│  │  ┌──────────┐ ┌──────────┐ ┌───────────┐              │   │
│  │  │StartInter│ │Question  │ │AIIntervwr │ ...          │   │
│  │  │view      │ │Card      │ │           │              │   │
│  │  └──────────┘ └──────────┘ └───────────┘              │   │
│  └──────────────────────────────────────────────────────┘   │
│                           │ HTTP (fetch)                     │
└───────────────────────────┼─────────────────────────────────┘
                            │
                ┌───────────┴───────────┐
                │   HTTP Authorization   │
                │   Bearer <JWT>         │
                └───────────┬───────────┘
                            │
┌───────────────────────────┼─────────────────────────────────┐
│                    FASTIFY API SERVER                        │
│                                                              │
│  Routes: /candidate/interview/*                              │
│  ┌─────────────────────────────────────────────┐            │
│  │ authenticateCandidate (preHandler)           │            │
│  │  → JWT verify → candidate lookup → req.user │            │
│  └──────────────────┬──────────────────────────┘            │
│                     │                                        │
│  ┌──────────────────┴──────────────────────────┐            │
│  │   candidateInterviewController               │            │
│  │                                              │            │
│  │   startInterview()                           │            │
│  │   getQuestionAudio()                         │            │
│  │   getSTTToken()                              │            │
│  │   submitAnswer()                             │            │
│  │   completeInterview()                        │            │
│  │   uploadMediaChunk()                         │            │
│  └──────────────────┬──────────────────────────┘            │
│                     │                                        │
│  ┌──────────────────┴──────────────────────────┐            │
│  │   candidateInterviewService                  │            │
│  │                                              │            │
│  │   startInterview()                           │            │
│  │     ├─ Validate invitation, job, expiry     │            │
│  │     ├─ Check existing session (resume/new)  │            │
│  │     ├─ TRANSACTION: INSERT session,         │            │
│  │     │   INSERT question, UPDATE invitation   │            │
│  │     └─ Return { resumed, session, question }│            │
│  │                                              │            │
│  │   submitAnswer()                             │            │
│  │     ├─ Validate inputs + session ownership  │            │
│  │     ├─ INSERT interview_answers             │            │
│  │     ├─ Gemini: evaluateAnswer()             │            │
│  │     ├─ UPDATE interview_answers (eval)      │            │
│  │     ├─ IF shouldFinish:                     │            │
│  │     │   INSERT outro question               │            │
│  │     │   Return { completed: true }          │            │
│  │     └─ ELSE:                                │            │
│  │         ├─ TRANSACTION: INSERT next q,      │            │
│  │         │   UPDATE session counters          │            │
│  │         └─ Return { completed: false }      │            │
│  │                                              │            │
│  │   completeInterview()                        │            │
│  │     ├─ Gemini: generateInterviewResult()    │            │
│  │     ├─ TRANSACTION: INSERT results,         │            │
│  │     │   UPDATE session, UPDATE invitation    │            │
│  │     └─ scheduleInterviewMediaMerge()        │            │
│  └──────────────────┬──────────────────────────┘            │
│                     │                                        │
│  ┌──────────────────┴──────────────────────────┐            │
│  │   External Services                          │            │
│  │   ├─ geminiService (Google Gemini AI)        │            │
│  │   ├─ elevenLabsService (TTS + STT)           │            │
│  │   └─ cloudinary (media upload/merge)         │            │
│  └──────────────────┬──────────────────────────┘            │
└─────────────────────┼───────────────────────────────────────┘
                      │
┌─────────────────────┼───────────────────────────────────────┐
│                     │           MYSQL                        │
│  ┌──────────────────┴──────────────────────────┐            │
│  │   Tables:                                     │            │
│  │   ├─ invitations                              │            │
│  │   ├─ jobs                                     │            │
│  │   ├─ interview_sessions                       │            │
│  │   ├─ interview_questions                      │            │
│  │   ├─ interview_answers                        │            │
│  │   ├─ interview_results                        │            │
│  │   ├─ interview_media_chunks                   │            │
│  │   └─ interview_session_media                  │            │
│  └───────────────────────────────────────────────┘            │
└──────────────────────────────────────────────────────────────┘
```

---

## 41. INTERVIEW EXECUTION DATA FLOW

```
invitations
  ├── id: 42
  ├── unique_id: "abc123"
  ├── job_id: 10
  ├── candidate_id: 7
  ├── email: "candidate@example.com"
  ├── status: 1 (sent) → 2 (accepted) → 3 (completed)
  └── expiry_date: 2026-08-20
        │
        │ (1:1 via candidate_id + invitation_id)
        ▼
Candidate (from JWT)
  ├── id: 7
  ├── email: "candidate@example.com"
  └── first_name: "John"
        │
        │ (1:1 for active interview)
        ▼
interview_sessions
  ├── id: 15 (internal PK)
  ├── unique_id: "INT_1734567890123"
  ├── candidate_id: 7
  ├── invitation_id: 42
  ├── job_id: 10
  ├── company_id: 5
  ├── status: "in_progress" → "completed"
  ├── duration_seconds: 3600
  ├── minimum_questions: 6
  ├── total_questions: 1 → 2 → 3 → ...
  ├── total_answered: 0 → 1 → 2 → ...
  ├── started_at: 2026-08-11T10:00:00Z
  ├── ends_at: 2026-08-11T11:00:00Z
  └── completed_at: 2026-08-11T10:15:00Z
        │
        │ (1:many)
        ▼
interview_questions
  ├── Q1: unique_id="QUE_1734567890123", sequence=1,
  │        type="introduction", text="Hi John, welcome...",
  │        difficulty=null, ai_action="initial", is_final=0
  │
  ├── Q2: unique_id="QUE_1734567890456", sequence=2,
  │        type="technical", text="Tell me about your experience...",
  │        difficulty="medium", ai_action="continue", is_final=0
  │
  ├── Q3: unique_id="QUE_1734567890789", sequence=3,
  │        type="technical", text="How would you handle...",
  │        difficulty="hard", ai_action="probe", is_final=0
  │
  ├── ... potentially more questions ...
  │
  └── QN: unique_id="QUE_1734567890999", sequence=N,
           type="outro", text="Thank you, John...",
           difficulty=null, ai_action="outro", is_final=1
        │
        │ (1:1 per question)
        ▼
interview_answers
  ├── A1: unique_id="ANS_1734567890345", question_id=Q1.id,
  │        transcript="I have 5 years of experience...",
  │        answer_duration_seconds=45,
  │        score=85, quality="good", ai_feedback="Strong intro..."
  │
  ├── A2: unique_id="ANS_1734567890678", question_id=Q2.id,
  │        transcript="In my previous role...",
  │        answer_duration_seconds=62,
  │        score=78, quality="average", ai_feedback="..."
  │
  └── A3: unique_id="ANS_1734567890901", question_id=Q3.id,
           transcript="I would approach this by...",
           answer_duration_seconds=55,
           score=92, quality="excellent", ai_feedback="..."
```

### Entity Relationships via Actual Fields

```
invitations.id  ←──  interview_sessions.invitation_id
invitations.job_id  ←──  interview_sessions.job_id
invitations.company_id  ←──  interview_sessions.company_id

candidate.id  ←──  interview_sessions.candidate_id

interview_sessions.id  ←──  interview_questions.session_id
interview_sessions.id  ←──  interview_answers.session_id

interview_questions.id  ←──  interview_answers.question_id
```

---

## 42. FIGURE / SCREENSHOT RECOMMENDATIONS

| Figure # | Screenshot | Feature Demonstrated | Academic Value |
|---|---|---|---|
| 1 | Start Interview screen | StartInterview component with "Ready to start your interview?" card | Shows pre-interview UI state |
| 2 | Active interview — intro question | Full interview screen with AI avatar, question card, camera preview, timer | Shows complete interview UI layout |
| 3 | Question card — AI speaking state | "Listen to question" button disabled, audio waveform animation | Demonstrates TTS integration and button state management |
| 4 | Question card — ready to answer | "Answer now" button enabled | Shows state transition from listening to answering |
| 5 | Question card — recording state | Recording indicator with pulsing dot, live transcript, timer | Shows answer recording UI |
| 6 | Question card — submitting state | "Submitting..." spinner | Shows API interaction loading state |
| 7 | Candidate camera preview | Camera feed with "Live" badge and REC indicator | Shows WebRTC camera integration |
| 8 | Interview timer | Elapsed time display | Shows timer implementation |
| 9 | AI Interviewer avatar — speaking | Animated avatar with voice bars | Shows visual feedback during TTS playback |
| 10 | Interview completion / outro | "Closing" label instead of question number | Shows outro question state |
| 11 | Thank-you page | "Interview completed" confirmation page | Shows post-interview navigation |
| 12 | End interview button | Destructive button in header | Shows manual termination option |
| 13 | Error state (example) | Permission denied or API failure toast/UI | Shows error handling |

---

## 43. REPORT-WORTHY TECHNICAL POINTS

### Chapter 1 — Introduction
- Real-time AI-driven interview system replacing traditional scheduled interviews
- Browser-based solution requiring only a webcam, microphone, and internet connection
- Automated question generation adapts to candidate responses
- Session persistence enables resume after connection loss

### Chapter 2 — Existing System / Literature Review
- Traditional interview platforms require human interviewers; this system automates the interviewer
- Integration of TTS (ElevenLabs) for question delivery and STT for answer transcription
- Use of Google Gemini AI for real-time answer evaluation and dynamic question generation
- Chunked media recording enables fault-tolerant interview capture

### Chapter 3 — Methodology
- Client-server architecture: Next.js (React) frontend + Fastify (Node.js) backend + MySQL
- JWT-based candidate authentication with per-request ownership verification
- Database transactions ensure session/question/answer consistency
- AI-driven adaptive interview: Gemini evaluates each answer and generates context-aware follow-up questions
- Time-boxed interview model (1-hour duration) enforced server-side

### Chapter 4 — Implementation / Results
- Modular hook architecture: `useInterview` (state), `useQuestionAudio` (TTS), `useCandidateRecorder` (recording), `useElevenLabsSTT` (transcription), `useInterviewFlow` (orchestration)
- RTK Query for API state management with caching
- Session resume capability: candidate can refresh/reconnect and continue from last question
- Media chunk upload (10-second intervals) with Cloudinary storage and post-interview merge
- Full state machine with explicit transitions: IDLE → STARTING → SESSION_CREATED → QUESTION_ACTIVE → ANSWERING → SUBMITTING → COMPLETED

### Chapter 5 — Findings & Conclusion
- AI-driven interviews can effectively replace structured human interviews for initial screening
- Browser-based WebRTC enables high-quality video/audio capture without native apps
- Server-side time enforcement prevents interview abuse
- Session persistence improves candidate experience by allowing recovery from interruptions

### Chapter 6 — Recommendations
- Add visual warning when interview time is approaching expiration
- Implement confirmation dialog before "End Interview"
- Add offline detection and graceful degradation
- Implement retry logic for failed API calls during interview
- Add cross-tab synchronization to prevent duplicate sessions

### Chapter 7 — Limitations
- Fixed 1-hour duration (not configurable per job)
- No manual time extension capability
- Minimum question count not enforced in production
- No browser offline support
- Session ID uses timestamp (predictable, though ownership checks mitigate)
- Screen share is mandatory — no option to interview without it
- Frontend timer is display-only; expiration enforced only on next API call

---

## 44. PERFORMANCE CONSIDERATIONS

### Verified Performance Techniques

| Technique | Implemented? | Evidence |
|---|---|---|
| RTK Query caching | ✅ Yes | Standard RTK Query caching; used for all API calls |
| React.memo on components | ✅ Yes | `StartInterview` (line 99), `AIInterviewer` (line 76), `CandidateCamera` (line 63), `InterviewTimer` (line 33) — all wrapped in `React.memo` |
| useCallback for handlers | ✅ Yes | Extensive use throughout all hooks (e.g., `startInterview`, `handleAnswer`, `endInterview`) |
| useRef for stable references | ✅ Yes | `cameraStreamRef`, `cameraVideoRef`, `audioRef`, `endingRef`, `finalTranscriptRef`, etc. |
| IndexedDB audio caching | ✅ Yes | Question audio blobs cached in IndexedDB via `audio-cache` utility (useQuestionAudio.ts:83-106) |
| Media chunk deduplication | ✅ Yes | `uploadMediaChunk` checks for existing chunk before re-uploading (service.js:1551-1580) |
| Database transactions | ✅ Yes | Used to batch related writes (session + question inserts, session + invitation updates) |

### NOT IMPLEMENTED / NOT OBSERVED

| Technique | Status |
|---|---|
| useMemo for computed values | NOT OBSERVED in interview execution hooks |
| API response caching headers | NOT OBSERVED on interview endpoints |
| Request debouncing/throttling | NOT OBSERVED |
| Progressive data loading | NOT OBSERVED |
| Code splitting for interview components | NOT OBSERVED (all bundled together) |

---

## 45. LIMITATIONS

### Verified Limitations

| # | Limitation | Source/Evidence | Impact |
|---|---|---|---|
| 1 | Hardcoded 1-hour interview duration | service.js:338: `const durationSeconds = 60 * 60;` | Not configurable per job; all interviews have same length |
| 2 | Minimum questions not enforced in production | service.js:785-787: prod uses only `timeExpired` for shouldFinish | Interview can technically end with 1 question if candidate stalls until timeout |
| 3 | Hardcoded dev question cap (3) | service.js:773: `const DEV_MAX_QUESTIONS = 3;` | Cannot test long interviews in development |
| 4 | No pre-generation of questions | Each question generated synchronously after answer evaluation | Latency between answer submission and next question |
| 5 | No client-side auto-expiry | useInterview.ts:183-185: only `console.log` when timer expires | Browser doesn't proactively end interview; waits for next API call |
| 6 | Screen sharing is mandatory | useInterviewFlow.ts:276-278: "Screen sharing is required." | No fallback for candidates who decline screen share |
| 7 | Single-session lookup uses `LIMIT 1` | service.js:260: `ORDER BY id DESC LIMIT 1` | If multiple sessions exist for same invitation+candidate, only latest is considered |
| 8 | No confirmation before "End Interview" | useInterviewFlow.ts:466: ends immediately, no dialog | Accidental clicks immediately terminate interview |
| 9 | State lives only in React memory | No persistence of in-progress answer if browser crashes mid-recording | Unsaved answer lost if crash occurs before submit |
| 10 | Question type always "technical" for AI-generated questions | service.js:986: `"technical"` hardcoded | All follow-up questions have same type regardless of actual content |
| 11 | No progressive web app / offline support | No service worker for interview | Interview requires constant internet |
| 12 | Timer is one-directional (elapsed only) | useInterview.ts:174: `Math.floor((Date.now() - started) / 1000)` | No countdown/remaining time display |
| 13 | `minimum_questions` stored but unused | service.js:339, 374: stored in DB but never gates completion | Field exists but has no functional purpose in production |

---

## 46. VERIFIED FEATURES

### Confirmed Implemented Features

1. **JWT-authenticated interview start** — `plugins/middleware.js:4-25`: Every API call verifies candidate identity via JWT Bearer token.

2. **Invitation validation** — `service.js:177-237`: Validates invitation exists, matches candidate email, checks job active status, checks expiry date.

3. **New session creation with transaction** — `service.js:338-461`: Creates `interview_sessions` row, `interview_questions` row (intro), updates `invitations` status — all within a database transaction.

4. **Session resume capability** — `service.js:268-334`: Detects existing in-progress session, returns last question, recovers remaining time.

5. **Template-based initial question** — `helper.utils.js:60-67`: Generates personalized introduction question using candidate name and job title.

6. **AI-powered question generation** — `service.js:795-833`: Gemini evaluates each answer and generates the next question with context awareness.

7. **TTS audio playback with caching** — `useQuestionAudio.ts:61-130`: ElevenLabs text-to-speech with IndexedDB client-side audio caching.

8. **Real-time speech-to-text transcription** — `useElevenLabsSTT.ts`: ElevenLabs STT with WebSocket connection for live transcription.

9. **Answer recording** — `useCandidateRecorder.ts:37-63`: Browser MediaRecorder API for audio-only answer capture.

10. **Answer submission with duplicate prevention** — `service.js:676-692`: Checks for existing answer before INSERT; returns 409 on duplicate.

11. **AI answer evaluation** — `service.js:839-854`: Gemini scores and provides feedback for each answer, stored in `interview_answers`.

12. **Dynamic next question insertion** — `service.js:962-1017`: Gemini-generated question INSERTed with session counter updates in a transaction.

13. **Outro/closing message flow** — `service.js:860-947`: Generates outro question when interview should finish; frontend plays audio then auto-completes.

14. **Interview completion with report generation** — `service.js:1056-1213`: Gemini generates full interview report; session and invitation statuses updated; results stored.

15. **Manual "End Interview"** — `useInterviewFlow.ts:466-526`: Candidate can end interview at any time; stops all streams and recorders; optionally calls complete API.

16. **Camera stream management** — `useInterview.ts:62-95`: getUserMedia with selected device IDs; stream cleanup on unmount.

17. **Screen share capture** — `useScreenShare.ts`: getDisplayMedia for screen recording; handles user cancellation.

18. **Chunked media upload** — `useInterviewChunkRecorder`: 10-second chunks uploaded to server; deduplication on backend.

19. **Server-side time enforcement** — `service.js:1596-1645`: `expireInterviewIfNeeded` checks and updates session status on every API call.

20. **Database transaction for session creation** — `service.js:171-460`: BEGIN/COMMIT/ROLLBACK for atomic session + question creation.

21. **Database transaction for next question** — `service.js:962-1017`: Atomic INSERT question + UPDATE session counters.

22. **Database transaction for completion** — `service.js:1145-1208`: Atomic INSERT results + UPDATE session + UPDATE invitation.

23. **Candidate ownership verification** — All DB queries include `candidate_id = ?` filter to prevent cross-candidate access.

24. **Elapsed time tracking** — `useInterview.ts:168-196`: 1-second interval timer calculating elapsed seconds from `session.startedAt`.

25. **RTK Query API integration** — `services/candidateInterview.ts`: 6 endpoints for interview session management.

26. **Question audio auto-play** — `useInterviewFlow.ts:215-235`: useEffect triggers audio playback when new question is set.

27. **Component memoization** — `React.memo` on `StartInterview`, `AIInterviewer`, `CandidateCamera`, `InterviewTimer`.

28. **Screen share stop detection** — `useInterviewFlow.ts:54-64`: Detects when user stops screen sharing and triggers cleanup.

29. **Loading/error/empty states** — All components handle loading (spinners), error (toast + messages), and empty states.

30. **Responsive interview layout** — `record/page.tsx:99`: CSS Grid with `lg:grid-cols-[1fr_360px]` for main + sidebar layout.

---

## 47. NOT IMPLEMENTED / NOT VERIFIED

### Features Absent from Interview Execution Module

1. **Confirmation dialog before "End Interview"** — Button immediately triggers end flow without user confirmation.

2. **Interview pause/resume** — No pause functionality; interview must be ended or continues.

3. **Countdown/remaining time display** — Only elapsed time is shown; no visual countdown to session expiry.

4. **Visual time-expiration warning** — No UI warning when approaching the 1-hour limit.

5. **Offline support / PWA** — No service worker; interview requires constant internet connection.

6. **Question replay** — Questions play once via TTS; no replay button in UI.

7. **Text-only mode (no audio)** — No toggle for candidates who prefer reading questions without TTS.

8. **Adjustable interview duration** — Duration is hardcoded to 1 hour, not configurable per job or invitation.

9. **Cross-tab synchronization** — No mechanism to prevent or handle duplicate session tabs.

10. **Auto-save of in-progress answer** — If browser crashes mid-answer, transcript is lost (only saved on submit).

11. **Network retry for failed API calls** — No automatic retry; errors are caught but candidate must manually retry.

12. **Interview progress bar** — No visual progress indicator (e.g., "Question 3 of ~N").

13. **Microphone level indicator during interview** — Mic level shown on device-check page but not during actual interview.

14. **Camera disable option during interview** — Camera always required; no option to proceed with audio only.

15. **Question type variety** — All AI-generated questions are type "technical" regardless of content.

16. **Skip question** — No way to skip a question without answering.

17. **Answer edit before submit** — Transcript is submitted as-is; no review/edit step.

18. **Interview scheduling** — No integration with calendar/scheduling; interview starts immediately.

19. **Practice/test interview mode** — No sandbox or practice mode for candidates.

20. **Accessibility features** — No ARIA labels, keyboard navigation, or screen-reader optimizations observed.

---

## 48. BUGS / INCONSISTENCIES

| # | Issue | Source | Impact | Severity |
|---|---|---|---|---|
| 1 | `minimum_questions` stored but never enforced in production | service.js:339 vs 785-787 | Field exists in DB but has no functional purpose; may confuse future developers | Low |
| 2 | `shouldFinish` in production ignores minimum questions entirely | service.js:785-787: `const shouldFinish = isDev ? ... : timeExpired` | Interview can end after 1 question if time expires; contradicts stored config intent | Medium |
| 3 | submitAnswer completion branch lacks explicit transaction | service.js:860-947: outro insert + session update not wrapped in BEGIN/COMMIT | If session update fails after outro insert, orphaned outro row could exist | Medium |
| 4 | Frontend timer doesn't auto-end interview on expiry | useInterview.ts:183-185: only `console.log` | Candidate can keep answering past expiration until next API call rejects | Low |
| 5 | Resume path opens a transaction but does no writes | service.js:174 (BEGIN) + 308 (COMMIT) with only reads in between | Unnecessary transaction overhead on resume | Low |
| 6 | Session ID generation uses `Date.now()` which is predictable | service.js:346: `INT_${Date.now()}` | Potential enumeration; mitigated by candidate ownership checks | Low |
| 7 | `interview.scheduleInterviewMediaMerge` runs on `setImmediate` even if `completeInterview` was called for already-completed session | service.js:1096-1097 + 1211 | Could schedule duplicate merge jobs | Low |
| 8 | No cleanup of orphaned interview_questions if session creation rolls back | service.js:456: ROLLBACK handles session + question + invitation, but all are in transaction so it's atomic | No actual bug; transactions correctly protect consistency | None |

---

## 49. VERIFIED ACADEMIC DESCRIPTION

### Actual Interview Execution Module

The Actual Interview Execution module constitutes the core real-time interaction component of the AI Interview Builder system. This module manages the complete lifecycle of an AI-conducted interview session, from initiation through question delivery, candidate response capture, and session completion.

The candidate enters the interview execution flow via the Record Page (`/candidate/interviews/[unique_id]/record`), a Next.js App Router page rendered within a dark-themed interview layout. The invitation's unique identifier, passed as a dynamic route parameter, serves as the primary key for session initialization. Prior to accessing the interview, the candidate must have completed device and permission verification on the preceding Device Check page, which stores selected camera and microphone device identifiers in the Redux store.

Upon clicking the "Start Interview" button, the system executes a sequential initialization pipeline orchestrated by the `useInterviewFlow` custom hook. This pipeline first requests camera access via the `getUserMedia` Web API with the candidate's previously selected device identifiers, then initiates screen capture via `getDisplayMedia`. Following successful media acquisition, the frontend invokes the `POST /candidate/interview/:inviteUniqueId/start` API endpoint, which triggers the backend session initialization service.

The backend `startInterview` service method performs several validation and creation steps within a MySQL database transaction. It retrieves the invitation record joined with the associated job posting, verifying that the invitation exists, the candidate's email matches the invitation record, the job remains active, and the invitation has not expired. The service then checks for an existing incomplete session. If no prior session exists, the system creates a new `interview_sessions` row with a status of "in_progress", a fixed duration of 3,600 seconds (one hour), and a candidate-specific unique identifier. The invitation status is updated to "accepted" (status code 2). An initial introduction question is generated using a template-based function that personalizes the greeting with the candidate's name and the job title, and this question is inserted into the `interview_questions` table with a sequence number of 1 and a question type of "introduction". If a prior incomplete session is detected, the system follows a resume path, returning the existing session data and the most recently active question without creating new database records.

Following successful session creation or resumption, the frontend transitions to the active interview interface. This interface presents a two-column layout: a primary area containing an AI interviewer avatar alongside the question display card, and a sidebar containing the candidate's camera preview, an elapsed-time timer, and informational text. The AI avatar provides visual feedback with animated voice bars when the AI is speaking. The question card displays the current question text, contextual guidance, and an action button whose label and enabled state change dynamically throughout the question lifecycle.

Question audio delivery is handled by the `useQuestionAudio` hook, which automatically fetches Text-to-Speech audio from the ElevenLabs service via the backend's `getQuestionAudio` endpoint. Audio blobs are cached client-side in IndexedDB for efficient replay. During audio playback, the answer button is disabled and displays "Listen to question." Upon audio completion, the button becomes enabled with the label "Answer now," signaling the candidate to begin their response.

The candidate's answer flow involves concurrent speech-to-text transcription and audio recording. The `useElevenLabsSTT` hook establishes a WebSocket connection to ElevenLabs for real-time transcription, displaying both final and partial transcripts in the question card. Simultaneously, the `useCandidateRecorder` hook captures audio via the browser's MediaRecorder API. When the candidate clicks "Submit answer," the final transcript is captured, and the answer data—comprising the question identifier, transcript text, and recording duration—is submitted to the `POST /candidate/interview/session/:sessionUniqueId/answer` endpoint.

The backend answer submission service performs a sequence of operations: it validates the input, verifies session ownership and active status, checks for duplicate answer submissions, and inserts the answer record into the `interview_answers` table. The service then invokes Google Gemini AI to evaluate the answer and generate the next interview question. The AI receives the job context, the current question, the candidate's answer, the complete interview history of prior questions and answers, and the remaining session time. The evaluation results—comprising a numerical score, quality rating, and textual feedback—are stored in the answer record. If the interview should continue, the AI-generated next question is inserted into the `interview_questions` table within a database transaction that also atomically updates the session's question and answer counters.

Interview completion is triggered when the session time expires (in production) or when a development-mode question cap is reached. In the completion path, the backend generates a closing "outro" message as a special question type, which the frontend plays as TTS audio. Upon the outro audio's conclusion, the frontend invokes the complete interview API, which triggers the backend to generate a comprehensive interview report via Gemini, insert the results into the `interview_results` table, update the session status to "completed" with a completion timestamp, update the invitation status to "completed," and schedule background media chunk merging. The candidate is then redirected to a thank-you confirmation page.

Throughout the interview, camera and screen recordings are captured in ten-second chunks and uploaded to Cloudinary storage. The interview timer displays elapsed time since session start, computed client-side at one-second intervals from the session's start timestamp. Server-side time enforcement occurs on every API call through an expiration check that automatically transitions expired sessions to an "expired" state. The complete system architecture ensures session persistence, allowing candidates to resume interrupted interviews by returning to the interview URL and restarting the session initialization flow.

---

## 50. SOURCE CODE REFERENCE INDEX

### Frontend

| Component / Service | File Path | Relevant Lines | Responsibility |
|---|---|---|---|
| Record Page | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/page.tsx` | 1-160 | Main interview execution page; renders all components; wires hooks |
| Interview Layout | `apps/frontend/src/app/(interview)/layout.tsx` | 1-16 | Dark theme wrapper with portal root |
| StartInterview | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/StartInterview.tsx` | 1-99 | Pre-interview start card with button |
| AIInterviewer | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/AIInterviewer.tsx` | 1-76 | AI avatar display with speaking animation |
| QuestionCard | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/QuestionCard.tsx` | 1-136 | Question display, transcript, answer/submit button |
| CandidateCamera | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/CandidateCamera.tsx` | 1-63 | Camera preview with recording indicators |
| InterviewTimer | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/InterviewTimer.tsx` | 1-33 | Elapsed time display |
| HiddenAudio | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/HiddenAudio.tsx` | — | Hidden `<audio>` element for TTS |
| useInterviewFlow | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterviewFlow.ts` | 1-620 | **Orchestrator hook**: wires all sub-hooks, defines start/answer/end flows |
| useInterview | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterview.ts` | 1-278 | Core state: session, question, timer, camera, lifecycle methods |
| useQuestionAudio | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useQuestionAudio.ts` | 1-203 | TTS playback with IndexedDB caching |
| useCandidateRecorder | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useCandidateRecorder.ts` | 1-117 | Answer audio recording via MediaRecorder |
| useElevenLabsSTT | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useElevenLabsSTT.ts` | — | Real-time STT via ElevenLabs |
| useScreenShare | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useScreenShare.ts` | — | Screen capture via getDisplayMedia |
| useInterviewChunkRecorder | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterviewChunkRecorder/` | — | Chunked media recording with Cloudinary upload |
| candidateInterview API | `apps/frontend/src/services/candidateInterview.ts` | 1-125 | RTK Query endpoints: createSession, getQuestionAudio, getSttToken, submitAnswer, completeInterview, uploadMediaChunk |
| Interview Types | `apps/frontend/src/types/candidate-interview.ts` | 1-69 | TypeScript interfaces: InterviewSession, InterviewQuestion, SubmitAnswerPayload, etc. |
| Thank-you Page | `apps/frontend/src/app/(interview)/candidate/interviews/thank-you/page.tsx` | 1-38 | Post-interview confirmation page |
| Device Check Page | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/device-check/page.tsx` | 1-635 | Pre-interview device verification page |

### Backend

| Component / Service | File Path | Relevant Lines | Responsibility |
|---|---|---|---|
| Interview Routes | `apps/backend/routes/candidateInterview.routes.js` | 1-49 | Fastify route definitions: start, audio, STT, answer, complete, media chunk |
| Route Prefix Registration | `apps/backend/routes/index.js` | 16 | `prefix: "/candidate/interview"` |
| Interview Controller | `apps/backend/controllers/candidateInterview.controller.js` | 1-138 | Request handling; delegates to service |
| Interview Service | `apps/backend/services/candidateInterview.service.js` | 1-1648 | **Core business logic**: startInterview, submitAnswer, completeInterview, media, expiry |
| — startInterview | `apps/backend/services/candidateInterview.service.js` | 170-461 | Session creation/resume with transaction |
| — getQuestionAudio | `apps/backend/services/candidateInterview.service.js` | 462-521 | TTS audio retrieval + session validation |
| — getSTTToken | `apps/backend/services/candidateInterview.service.js` | 522-558 | ElevenLabs STT token generation |
| — submitAnswer | `apps/backend/services/candidateInterview.service.js` | 560-1054 | Answer storage, AI evaluation, next question generation |
| — completeInterview | `apps/backend/services/candidateInterview.service.js` | 1056-1213 | Report generation, status updates, media merge scheduling |
| — uploadMediaChunk | `apps/backend/services/candidateInterview.service.js` | 1455-1595 | Media chunk validation + Cloudinary upload + DB insert |
| — expireInterviewIfNeeded | `apps/backend/services/candidateInterview.service.js` | 1596-1645 | Time-based session expiry with transaction |
| — mergeInterviewMedia | `apps/backend/services/candidateInterview.service.js` | 1240-1452 | Cloudinary media chunk concatenation |
| Helper Utils | `apps/backend/utils/helper.utils.js` | 60-67 | `getInitialQuestion()` — template-based intro question |
| Auth Middleware | `apps/backend/plugins/middleware.js` | 4-25 | `authenticateCandidate` — JWT verification + candidate lookup |
| JWT Plugin | `apps/backend/plugins/jwt.plugin.js` | 1-8 | `@fastify/jwt` registration |

### Database Tables (Referenced)

| Table | Purpose |
|---|---|
| `invitations` | Candidate invitation records |
| `jobs` | Job posting details |
| `interview_sessions` | Interview session state and configuration |
| `interview_questions` | Question bank for each session |
| `interview_answers` | Candidate answers and AI evaluations |
| `interview_results` | AI-generated overall interview reports |
| `interview_media_chunks` | Individual recording chunk metadata |
| `interview_session_media` | Merged media tracking |