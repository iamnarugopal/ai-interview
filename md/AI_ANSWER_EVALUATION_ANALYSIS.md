# AI ANSWER EVALUATION AND SCORING MODULE — COMPLETE ANALYSIS

**Analyzed Project:** AI Interview Builder (MCA Academic Project)
**Analysis Date:** August 2026
**Analysis Scope:** AI Answer Evaluation & Scoring module ONLY (Gemini-based)
**Methodology:** Source-code–only analysis; no modifications; no invented functionality

---

## 1. MODULE OVERVIEW

| Property | Value |
|---|---|
| **Module name** | AI Answer Evaluation & Scoring |
| **Purpose** | Evaluate candidate interview answers using Gemini, generate scores/quality/feedback, and produce next interview questions |
| **Target user** | Candidate (system-facing; evaluation is internal) |
| **AI provider** | Google |
| **AI model** | `gemini-3.1-flash-lite` (default; configurable via `GEMINI_MODEL`) |
| **SDK** | `@google/genai` (Google GenAI JavaScript SDK) |
| **Frontend entry points** | `useInterviewFlow.ts` → `submitRecordedAnswer()` → `useSubmitAnswerMutation` |
| **Backend services** | `candidateInterview.service.js` (orchestration), `gemini.service.js` (AI), `helper.utils.js` (retry) |
| **Database tables** | `interview_answers`, `interview_questions`, `interview_sessions`, `interview_results` |
| **Starting point** | Candidate clicks "Submit answer" button in `QuestionCard.tsx` |
| **Ending point** | Next question returned to frontend OR outro returned (interview complete) |

### End-to-End Abstract Flow

```
Candidate Answer
    ↓
Answer Submission (frontend)
    ↓
Answer Validation (backend)
    ↓
Answer Storage (INSERT interview_answers)
    ↓
Interview Context (history query)
    ↓
Gemini Evaluation (prompt → API)
    ↓
Score / Quality / Feedback
    ↓
Database Update (UPDATE interview_answers)
    ↓
Next Question Decision (follow_up / new_topic / outro)
```

---

## 2. ANSWER EVALUATION ARCHITECTURE

### Actual Implemented Architecture

```
Frontend (React/Next.js)
    ↓  RTK Query mutation
POST /candidate/interview/session/:sessionUniqueId/answer
    ↓
Fastify Route (candidateInterview.routes.js:28-34)
    ↓  preHandler: authenticateCandidate
Controller (candidateInterview.controller.js:48-61)
    ↓
Candidate Interview Service (candidateInterview.service.js:560-1055)
    ├── Validate input (questionUniqueId, transcript, durationSeconds)
    ├── Query session + job (lines 586-635)
    ├── Query question (lines 641-670)
    ├── Duplicate check (lines 676-692)
    ├── INSERT interview_answers (lines 698-718) ← BEFORE Gemini
    ├── Calculate remaining time (lines 726-729)
    ├── Query interview history (lines 735-758) ← Q&A only, no scores
    ├── Completion check (lines 764-787)
    └── Gemini evaluation (lines 793-833)
         ↓
Gemini Service (gemini.service.js:13-229)
    ├── Validate input
    ├── Build interview history string
    ├── Construct evaluation prompt
    ├── Call generateWithRetry (helper.utils.js:4-58)
    │    └── ai.models.generateContent()
    │         ↓
    │    Gemini API (gemini-3.1-flash-lite)
    ├── Parse JSON response
    ├── validateGeminiResponse()
    └── Return { evaluation, nextAction, difficulty, nextQuestion }
         ↓
Candidate Interview Service (continued)
    ├── UPDATE interview_answers SET score, quality, ai_feedback
    ├── If shouldFinish → insert outro question, update session
    └── Else → BEGIN TRANSACTION
              ├── INSERT interview_questions (next question)
              ├── UPDATE interview_sessions (counters)
              └── COMMIT
```

---

## 3. ANSWER SUBMISSION FLOW

### Exact Trace

| Step | Location | Details |
|---|---|---|
| 1. Candidate speaks | Browser | ElevenLabs STT captures audio stream |
| 2. Transcript built | `useElevenLabsSTT` | Real-time speech-to-text |
| 3. Candidate clicks Answer | `QuestionCard.tsx` | Calls `onAnswer` → `handleAnswer()` |
| 4. Start recording | `useCandidateRecorder.ts` | `startAnswerRecording()` |
| 5. Click Submit | Same button toggles | `stopAnswerRecording()` → STT stops |
| 6. Final transcript | `useInterviewFlow.ts:404` | `stt.stop()` returns final transcript |
| 7. Callback fires | `useCandidateRecorder.ts:60` | `onSubmitRef.current?.(blob)` → `submitRecordedAnswer()` |
| 8. RTK Query | `candidateInterview.ts:51-63` | `useSubmitAnswerMutation` |
| 9. API call | `POST /candidate/interview/session/:sessionUniqueId/answer` | Body: `{ questionUniqueId, durationSeconds, transcript }` |
| 10. Auth | `middleware.js:4-25` | JWT Bearer token → `authenticateCandidate` |
| 11. Controller | `candidateInterview.controller.js:48-61` | Passes `candidate`, `sessionUniqueId`, `req.body` |
| 12. Service | `candidateInterview.service.js:560` | `submitAnswer()` |

### Request Payload (`SubmitAnswerPayload`)

```typescript
{
  questionUniqueId: string;   // e.g., "QUE_1234567890"
  durationSeconds: number;    // recording duration
  transcript: string;         // full speech-to-text transcript
}
```

---

## 4. ANSWER INPUT

| Field | Type | Required | Source | Purpose |
|---|---|---|---|---|
| `questionUniqueId` | `string` | YES | Frontend (`currentQuestion.uniqueId`) | Identifies which question is being answered |
| `transcript` | `string` | YES | ElevenLabs STT | Candidate's spoken answer as text |
| `durationSeconds` | `number` | YES | `useCandidateRecorder` timer | Answer recording duration in seconds |

**No other fields are submitted.** Recording metadata (blobs, chunks) are handled separately via the `/media/chunk` endpoint.

---

## 5. ANSWER VALIDATION

All validation occurs in `candidateInterview.service.js:560-578` BEFORE Gemini is called.

| # | Validation | Implementation | Failure Response |
|---|---|---|---|
| 1 | `questionUniqueId` required | `if (!questionUniqueId)` line 562 | 400: "Question ID is required" |
| 2 | `transcript` required + non-empty after trim | `if (!transcript?.trim())` line 568 | 400: "Answer transcript is required" |
| 3 | `durationSeconds` must be finite and ≥ 0 | `Number.isFinite(answerDuration) && answerDuration < 0` line 576 | 400: "Invalid answer duration" |
| 4 | Session exists + belongs to candidate | SQL query lines 586-618 | 404: "Interview session not found" |
| 5 | Session not expired | `expireInterviewIfNeeded()` line 629 | 400: "Interview session has expired" |
| 6 | Session status = `in_progress` | `if (session.status !== "in_progress")` line 631 | 400: "Interview is not active" |
| 7 | Question exists + belongs to session | SQL query lines 641-662 | 404: "Interview question not found" |
| 8 | Duplicate answer prevention | SQL query lines 676-685 | 409: "This question has already been answered" |

**No whitespace-only transcript check beyond `.trim()` emptiness.**

---

## 6. ANSWER DATABASE INSERT

The answer is stored **BEFORE** Gemini is called. This is a deliberate design decision.

| Detail | Value |
|---|---|
| **Table** | `interview_answers` |
| **Timing** | Lines 698-718, BEFORE Gemini call at line 796 |
| **Transaction** | NO transaction wrapper at this point |
| **Fields written** | `unique_id`, `session_id`, `question_id`, `transcript`, `answer_duration_seconds` |

| Column | Value Source | Written At | Purpose |
|---|---|---|---|
| `unique_id` | `"ANS_" + Date.now()` (line 698) | INSERT (before Gemini) | Public unique identifier |
| `session_id` | `session.id` (DB primary key) | INSERT (before Gemini) | Foreign key to `interview_sessions` |
| `question_id` | `currentQuestion.id` (DB primary key) | INSERT (before Gemini) | Foreign key to `interview_questions` |
| `transcript` | `transcript.trim()` (user input) | INSERT (before Gemini) | Raw answer text |
| `answer_duration_seconds` | `Math.round(answerDuration)` | INSERT (before Gemini) | Recording length |
| `score` | NULL initially | Not set yet | Will be UPDATED after Gemini |
| `quality` | NULL initially | Not set yet | Will be UPDATED after Gemini |
| `ai_feedback` | NULL initially | Not set yet | Will be UPDATED after Gemini |

**If Gemini fails, the answer remains in the database with NULL score/quality/feedback.** This is explicitly documented in the code comment at line 813-816: "Candidate answer is already safely stored. Do NOT delete it if Gemini fails."

---

## 7. INTERVIEW HISTORY

History is built at lines 735-758 of `candidateInterview.service.js`.

| Context | Included? | Source | Purpose |
|---|---|---|---|
| Previous questions | YES | `interview_questions.question_text` | Show Gemini what was asked |
| Previous answers | YES | `interview_answers.transcript` | Show Gemini what candidate said |
| Previous scores | **NO** | Not queried | — |
| Previous quality | **NO** | Not queried | — |
| Previous feedback | **NO** | Not queried | — |
| Current answer | **NO** (excluded) | `ia.id != ?` on line 748 | Prevent self-evaluation |
| History truncation | **NO** | All rows returned | Full history sent |

**The history query explicitly excludes the current answer** (`ia.id != ?` on line 748) and retrieves only `question_text` + `transcript`. No evaluation metadata (scores, quality, feedback) is included.

### History Query (lines 735-753)

```sql
SELECT
  iq.sequence_no,
  iq.question_text,
  ia.transcript
FROM interview_answers ia
INNER JOIN interview_questions iq ON iq.id = ia.question_id
WHERE ia.session_id = ? AND ia.id != ?
ORDER BY iq.sequence_no ASC
```

---

## 8. GEMINI EVALUATION INTEGRATION

| Configuration | Actual Value | Source |
|---|---|---|
| **Provider** | Google | `@google/genai` SDK |
| **SDK** | `@google/genai` | `apps/backend/package.json` and import line 1 |
| **Model** | `gemini-3.1-flash-lite` | `.env.example` line 27 |
| **Model config key** | `GEMINI_MODEL` | `plugins/env.plugin.js:22` |
| **API key** | `GEMINI_API_KEY` env var | `plugins/env.plugin.js:21` |
| **Initialization** | `new GoogleGenAI({ apiKey })` | `gemini.service.js:5-7` |
| **Request method** | `ai.models.generateContent(options)` | `helper.utils.js:14` |
| **Generation config** | `{ temperature: 0.4, responseMimeType: "application/json" }` | `gemini.service.js:191-193` |
| **Temperature** | `0.4` | Line 191 |
| **Response MIME type** | `application/json` | Line 192 |
| **Token limits** | NOT CONFIGURED | No `maxOutputTokens` set |
| **Safety settings** | NOT CONFIGURED | No safetySettings passed |
| **Retry logic** | `generateWithRetry()` with max 3 retries | `gemini.service.js:184-197` |

---

## 9. EVALUATION PROMPT

The prompt is constructed at `gemini.service.js:47-182`.

| Prompt Component | Purpose | Dynamic? | Source |
|---|---|---|---|
| System role | "AI technical interviewer conducting a professional job interview" | Static | Hardcoded |
| Job Title | Context for evaluation relevance | Yes | `session.job_title` from DB |
| Job Description | Full job requirements | Yes | `session.job_description` from DB |
| Experience Range | Expected experience level | Yes | `job.experience_min` / `job.experience_max` |
| Interview History | Previous Q&A pairs | Yes | `interviewHistory` string built from DB |
| Current Question | The question being evaluated | Yes | `currentQuestion.question_text` |
| Candidate Answer | The answer to evaluate | Yes | `transcript.trim()` |
| Remaining Time | Time left in interview | Yes | `remainingSeconds` (calculated) |
| Evaluation Rules | Criteria, scoring, quality, difficulty | Static | Hardcoded |
| Response Format | JSON schema | Static | Hardcoded |

### Concise Prompt Representation

```
System: You are an AI technical interviewer conducting a professional job interview.

CONTEXT PROVIDED:
- Job Title: {title}
- Job Description: {description}
- Experience Required: {min} - {max} years
- Previous Interview History: {Q1 + A1, Q2 + A2, ...}
- Current Question: {question_text}
- Candidate Answer: {transcript}
- Remaining Seconds: {remainingSeconds}

TASKS:
1. Evaluate the candidate's latest answer
2. Decide follow_up or new_topic
3. Generate exactly ONE next question
4. Adjust difficulty based on performance

EVALUATION CRITERIA: correctness, relevance, technical depth, clarity,
practical understanding, communication quality

SCORING: 1 to 10
QUALITY: "poor" | "average" | "good" | "excellent"
NEXT_ACTION: "follow_up" | "new_topic"
DIFFICULTY: "easy" | "medium" | "hard"

OUTPUT: Valid JSON only (no markdown, no code blocks)
```

---

## 10. EVALUATION INPUT CONTEXT

| Context | Included? | Source |
|---|---|---|
| Job title | **YES** | `session.job_title` |
| Job description | **YES** | `session.job_description` (full text) |
| Experience range | **YES** | `session.experience_min`, `session.experience_max` |
| Current question | **YES** | `currentQuestion.question_text` |
| Candidate answer | **YES** | `transcript.trim()` |
| Previous questions | **YES** | `interviewHistory[].question` |
| Previous answers | **YES** | `interviewHistory[].answer` |
| Previous scores | **NO** | NOT included in history query |
| Previous AI feedback | **NO** | NOT included in history query |
| Remaining interview time | **YES** | `remainingSeconds` |
| Candidate profile (name, etc.) | **NO** | NOT included |
| Question sequence numbers | **NO** | NOT included (only text) |
| Question difficulty | **NO** | NOT included in history |

---

## 11. EVALUATION CRITERIA

All criteria are defined in the prompt at `gemini.service.js:105-112`.

| Criterion | Used? | Description | Score Contribution |
|---|---|---|---|
| correctness | YES | Accuracy of the candidate's answer | Part of composite 1-10 score |
| relevance | YES | How relevant the answer is to the question | Part of composite 1-10 score |
| technical depth | YES | Depth of technical knowledge demonstrated | Part of composite 1-10 score |
| clarity | YES | How clearly the answer is expressed | Part of composite 1-10 score |
| practical understanding | YES | Real-world application understanding | Part of composite 1-10 score |
| communication quality | YES | Overall communication effectiveness | Part of composite 1-10 score |

**These are prompt-level instructions only.** There is no per-criterion scoring in the response schema. Gemini returns a single composite score.

---

## 12. SCORE GENERATION

| Property | Actual Implementation |
|---|---|
| **Score range** | 1 to 10 |
| **Data type** | Number (validated via `Number.isFinite`) |
| **Minimum** | 1 (validated at line 346) |
| **Maximum** | 10 (validated at line 346) |
| **Integer or decimal** | NOT enforced — any Number.isFinite value 1-10 accepted |
| **Who generates** | Gemini (AI-generated) |
| **Backend calculation** | NONE — used as-is |
| **Normalization** | NONE |
| **Validation** | `Number.isFinite(score) && score >= 1 && score <= 10` (line 346) |

---

## 13. QUALITY CLASSIFICATION

| Quality | Meaning | Verified? |
|---|---|---|
| `"poor"` | Weak/unsatisfactory answer | Code line 119 |
| `"average"` | Acceptable but not strong | Code line 120 |
| `"good"` | Solid answer | Code line 121 |
| `"excellent"` | Outstanding answer | Code line 122 |

- **Who determines:** Gemini (AI-generated)
- **Backend validation:** `allowedQuality.includes(result.evaluation.quality)` (line 350-354)
- **Database storage:** `interview_answers.quality` column
- **Frontend usage:** NOT surfaced to candidate; used only in company-side results

---

## 14. AI FEEDBACK

| Property | Value |
|---|---|
| **Field name** | `evaluation.feedback` |
| **Description in prompt** | "Short internal evaluation of the candidate's answer" (line 176) |
| **Purpose** | Internal evaluation notes for the hiring team |
| **Shown to candidate?** | **NO** — prompt states "Do not reveal scores or evaluation details to the candidate" (line 59) |
| **Stored in DB?** | **YES** — `interview_answers.ai_feedback` |
| **Shown to company?** | YES — accessible via results page (not analyzed deeply) |
| **Used for future AI generation?** | **NO** — feedback is NOT included in interview history query |

### Distinction

- **Candidate-facing feedback:** NONE. Candidate never sees evaluation.
- **Internal evaluation feedback:** Short text stored in `interview_answers.ai_feedback`. Used later in `generateInterviewResult()` for the final hiring report.

---

## 15. GEMINI RESPONSE FORMAT

The exact expected JSON structure (from prompt lines 172-181):

```json
{
  "evaluation": {
    "score": 8,
    "quality": "good",
    "feedback": "Short internal evaluation of the candidate's answer."
  },
  "nextAction": "follow_up",
  "difficulty": "medium",
  "nextQuestion": "The next interview question."
}
```

| Field | Type | Required | Purpose |
|---|---|---|---|
| `evaluation` | object | YES | Container for evaluation data |
| `evaluation.score` | number (1-10) | YES | Composite answer score |
| `evaluation.quality` | enum string | YES | Quality classification |
| `evaluation.feedback` | string | YES | Internal evaluation note |
| `nextAction` | enum string | YES | "follow_up" or "new_topic" |
| `difficulty` | enum string | YES | "easy", "medium", or "hard" |
| `nextQuestion` | string (non-empty) | YES | The next interview question text |

---

## 16. RESPONSE PARSING

```
Gemini Response
    ↓
response.text (line 199)
    ↓
null check (line 201: "Gemini returned an empty response")
    ↓
JSON.parse(text) (line 208)
    ↓
Catch parse error → "Invalid response received from Gemini" (line 218)
    ↓
validateGeminiResponse(result)
    ├── Check result is object (line 336)
    ├── Check result.evaluation exists (line 340)
    ├── Check score is finite 1-10 (line 344-348)
    ├── Check quality in allowed list (line 350-354)
    ├── Check nextAction in allowed list (line 356-359)
    ├── Check difficulty in allowed list (line 362-365)
    └── Check nextQuestion is non-empty string (line 368-370)
    ↓
Return result object
```

**No code fence removal. No regex parsing. Direct `JSON.parse()` only.** The prompt instructs Gemini to return ONLY valid JSON without markdown. If Gemini includes code fences, parsing will fail.

---

## 17. EVALUATION VALIDATION

| Field | Validation | Failure Behaviour |
|---|---|---|
| `result` (overall) | Must be non-null object | Error: "Invalid Gemini response" |
| `result.evaluation` | Must exist | Error: "Gemini evaluation is missing" |
| `evaluation.score` | `Number.isFinite(score) && score >= 1 && score <= 10` | Error: "Invalid Gemini evaluation score" |
| `evaluation.quality` | Must be one of: "poor", "average", "good", "excellent" | Error: "Invalid Gemini evaluation quality" |
| `nextAction` | Must be one of: "follow_up", "new_topic" | Error: "Invalid Gemini next action" |
| `difficulty` | Must be one of: "easy", "medium", "hard" | Error: "Invalid Gemini difficulty" |
| `nextQuestion` | Must be non-empty string after trim | Error: "Gemini next question is missing" |
| `evaluation.feedback` | **NOT VALIDATED** | No check for feedback field existence |

**Notable gap:** `evaluation.feedback` is never validated. Gemini could return an empty/missing feedback without error.

---

## 18. ANSWER EVALUATION FAILURE HANDLING

| Failure | Actual Behaviour | Recovery |
|---|---|---|
| Gemini unavailable | Error thrown → caught at line 812 | 503 returned to frontend: "Your answer was saved, but we could not generate the next question. Please try again." Answer persists in DB unevaluated |
| Gemini timeout | Handled by `generateWithRetry` retry logic | Up to 3 retries with exponential backoff |
| API error (non-retryable) | Error thrown directly | 503 to frontend; answer saved |
| Rate limit (429) | Retried up to 3 times | If all retries fail → 503 |
| Invalid JSON from Gemini | `JSON.parse` error → "Invalid response received from Gemini" | 503; answer saved |
| Missing score | `validateGeminiResponse` throws | 503; answer saved |
| Invalid score (out of range) | `validateGeminiResponse` throws | 503; answer saved |
| Missing feedback | **NOT CAUGHT** — no validation | Feedback may be NULL in DB |
| Missing next question | `validateGeminiResponse` throws | 503; answer saved |
| Invalid quality | `validateGeminiResponse` throws | 503; answer saved |
| Database failure after evaluation | Not explicitly handled | Would propagate as 500 |

**There is NO fallback/default score mechanism.** If Gemini fails at any point after answer INSERT, the frontend receives a 503 error. The answer remains stored with NULL score/quality/feedback.

---

## 19. RETRY MECHANISM

**Function:** `generateWithRetry()` in `apps/backend/utils/helper.utils.js:4-58`

```
Attempt 1
    ↓
ai.models.generateContent(options)
    ↓
SUCCESS → return response
FAILURE → check status code
    ↓
Retryable? (429, 500, 502, 503, 504)
    ├── NO → throw error immediately
    └── YES → check attempt count
         ├── attempt < maxRetries → wait, retry
         └── attempt === maxRetries → throw error

Wait time: 1000ms × 2^attempt
    Attempt 0: 1000ms → Attempt 1
    Attempt 1: 2000ms → Attempt 2
    Attempt 2: 4000ms → Attempt 3
    Attempt 3: throw error (maxRetries=3 means up to 4 total attempts)
```

| Property | Value |
|---|---|
| **Max retries** | 3 (4 total attempts: 0 + 3 retries) |
| **Retryable codes** | 429, 500, 502, 503, 504 |
| **Backoff** | Exponential: `1000 * 2^attempt` ms |
| **Used by** | Both `evaluateAnswer()` and `generateInterviewResult()` |

**Note:** `maxRetries = 3` means the loop runs for `attempt = 0, 1, 2, 3` — giving 4 total attempts.

---

## 20. ANSWER UPDATE FLOW

After Gemini returns successfully, the answer record is updated:

```
Gemini Result
    ↓
aiResult.evaluation.score     → score column
aiResult.evaluation.quality   → quality column
aiResult.evaluation.feedback  → ai_feedback column
    ↓
UPDATE interview_answers
SET score = ?, quality = ?, ai_feedback = ?
WHERE id = ?                   (line 839-854)
    ↓
No transaction wrapper
    ↓
Proceed to next question or outro
```

**SQL (lines 839-847):**
```sql
UPDATE interview_answers
SET score = ?, quality = ?, ai_feedback = ?
WHERE id = ?
```

This UPDATE is **NOT inside a transaction.** Only the next-question INSERT + session UPDATE use a transaction (lines 962-1017).

---

## 21. INTERVIEW_ANSWERS DATABASE TABLE

Inferred from all INSERT/UPDATE/SELECT statements across the codebase:

| Column | Type (inferred) | Purpose | Written When |
|---|---|---|---|
| `id` | INT AUTO_INCREMENT | Primary key | INSERT (auto) |
| `unique_id` | VARCHAR | Public identifier (ANS_...) | INSERT (before Gemini) |
| `session_id` | INT FK | Links to interview_sessions | INSERT (before Gemini) |
| `question_id` | INT FK | Links to interview_questions | INSERT (before Gemini) |
| `transcript` | TEXT | Candidate's answer text | INSERT (before Gemini) |
| `answer_duration_seconds` | INT | Recording duration | INSERT (before Gemini) |
| `score` | DECIMAL/NUMBER | Gemini evaluation score (1-10) | UPDATE (after Gemini) |
| `quality` | VARCHAR/ENUM | Quality classification | UPDATE (after Gemini) |
| `ai_feedback` | TEXT | Gemini internal evaluation | UPDATE (after Gemini) |
| `created_at` | TIMESTAMP (auto) | Record creation time | INSERT (auto) |
| `updated_at` | TIMESTAMP (auto) | Record update time | Auto on UPDATE |

**NOTE:** Table schema was inferred from SQL statements only. No migration/SQL schema file was found in the repository.

---

## 22. ANSWER ID GENERATION

| Identifier | Example | Generation Method | Purpose |
|---|---|---|---|
| Database ID (`id`) | `1, 2, 3...` | MySQL AUTO_INCREMENT | Internal primary key |
| Public unique ID (`unique_id`) | `ANS_1756982400000` | `"ANS_" + Date.now()` (line 698) | External identifier used in API responses |
| Uniqueness | Not guaranteed by DB constraint | Timestamp-based only | Frontend receives `answer.uniqueId` in response |

---

## 23. EVALUATION TRANSACTION FLOW

### Operations and Their Transaction Status

```
BEGIN (no explicit transaction)           ← NO TRANSACTION
    ↓
1. Session query                           ← Outside transaction
2. Question query                          ← Outside transaction
3. Duplicate answer check                  ← Outside transaction
4. INSERT interview_answers                ← OUTSIDE TRANSACTION (auto-commit)
    ↓
5. History query                           ← Outside transaction
6. Completion check                        ← Outside transaction
7. Gemini evaluation (external API call)   ← OUTSIDE TRANSACTION
    ↓
8. UPDATE interview_answers (score/etc.)   ← OUTSIDE TRANSACTION (auto-commit)
    ↓
IF interview should finish:
    9. INSERT interview_questions (outro)  ← OUTSIDE TRANSACTION
    10. UPDATE interview_sessions          ← OUTSIDE TRANSACTION
    ↓
ELSE (interview continues):
    BEGIN TRANSACTION (line 965)           ← TRANSACTION STARTS
    9. INSERT interview_questions (next)   ← Inside transaction
    10. UPDATE interview_sessions          ← Inside transaction
    COMMIT (line 1011)                     ← TRANSACTION ENDS
```

### Critical Observation

The answer INSERT (step 4) and answer UPDATE (step 8) are **NOT inside a transaction**. This means:

1. If the process crashes after step 4, an unevaluated answer remains.
2. If the process crashes after step 8 but before step 9, the answer is fully evaluated but no next question exists.
3. Only the next-question INSERT + session counter UPDATE are atomic together.

---

## 24. EVALUATION VS NEXT QUESTION GENERATION

Gemini simultaneously evaluates the answer AND generates the next question in a single API call.

| Evaluation Output | Used For Next Question? | Actual Behaviour |
|---|---|---|
| `evaluation.score` | Indirectly (via difficulty) | Score influences difficulty; difficulty stored on next question |
| `evaluation.quality` | Indirectly (via difficulty) | Quality influences difficulty in prompt logic |
| `evaluation.feedback` | **NO** | Stored only; not used for next question |
| `nextAction` | **YES** | Stored as `ai_action` on `interview_questions`; controls follow_up vs new_topic |
| `difficulty` | **YES** | Stored on next `interview_questions.difficulty` |
| `nextQuestion` | **YES** | Directly becomes the next question text |

**The same Gemini call produces both evaluation + next question.** There is no separate "evaluate then generate" pipeline.

---

## 25. ADAPTIVE DIFFICULTY

Difficulty is determined by Gemini based on the prompt instructions at lines 134-138:

```
Difficulty rules:
- Weak or incomplete answer → easy
- Reasonable answer → medium
- Strong and detailed answer → hard
```

| Difficulty | Trigger (per prompt) | Storage |
|---|---|---|
| `"easy"` | Weak/incomplete answer | `interview_questions.difficulty` |
| `"medium"` | Reasonable answer | `interview_questions.difficulty` |
| `"hard"` | Strong/detailed answer | `interview_questions.difficulty` |

**The system IS adaptive** because:
- Difficulty is chosen by Gemini based on the candidate's performance
- Difficulty is stored on each question
- Difficulty is passed back into subsequent Gemini calls via the prompt instructions

**However**, the difficulty of *previous* questions is NOT sent to Gemini in the interview history. So while the current difficulty adjusts based on the current answer, Gemini does NOT see the difficulty trend over time.

---

## 26. FOLLOW-UP DECISION

```
Answer
    ↓
Gemini evaluates
    ↓
nextAction
├── "follow_up"
│      ↓
│   "If the candidate mentioned something interesting that
│    deserves deeper exploration"
│   → Related question stored with ai_action = "follow_up"
│
└── "new_topic"
       ↓
    "Otherwise move to another relevant skill/topic"
    → New question stored with ai_action = "new_topic"
```

| Property | Value |
|---|---|
| **Who decides** | Gemini (AI) |
| **Trigger** | Candidate mentions something "interesting that deserves deeper exploration" (line 142-143) |
| **Validation** | Must be "follow_up" or "new_topic" (line 356-359) |
| **Storage** | `interview_questions.ai_action` column |
| **Effect** | Stored as metadata; forwarded to Gemini in the prompt context for next evaluation |

The `ai_action` is stored but NOT currently passed back to Gemini in subsequent history queries. Its future use seems intended for analytic/reporting purposes.

---

## 27. QUESTION DIFFICULTY STORAGE

| Property | Value |
|---|---|
| **Source** | Gemini (AI-generated) |
| **Allowed values** | `"easy"`, `"medium"`, `"hard"` |
| **Initial question value** | `null` (line 422 in startInterview) |
| **Generated question value** | `aiResult.difficulty` (line 988) |
| **AI-generated?** | YES |
| **Affects future prompts?** | Stored on questions but NOT passed in history to future Gemini calls |

---

## 28. ANSWER QUALITY → QUESTION GENERATION

**Quality values ("poor", "average", "good", "excellent") are currently stored as evaluation metadata and are NOT directly passed as a separate input to the next AI call.**

Quality affects next question generation **indirectly** through the prompt's difficulty rules (Gemini uses quality internally to decide difficulty within the same evaluation call). However, the quality of *previous* answers is not sent back to Gemini — previous quality is not queried in the history SQL.

---

## 29. AI FEEDBACK → QUESTION GENERATION

**`ai_feedback` is NOT included in future Gemini prompts.** The interview history query (`candidateInterview.service.js:735-753`) selects only `question_text` and `transcript`. No `ai_feedback` column is queried.

The feedback is:
- Stored in `interview_answers.ai_feedback`
- Used in `generateInterviewResult()` for the final report
- NOT used for ongoing question generation

---

## 30. ANSWER SCORE → QUESTION GENERATION

**Score is INDIRECTLY used** via the difficulty mechanism within the same Gemini evaluation call. However, **previous scores are NOT sent to Gemini** in subsequent evaluation calls.

Classification: **Indirectly used (same call) / Stored only (between calls).**

- Within a single evaluation call: Score + quality → difficulty → next question
- Between calls: Previous scores are NOT queried, NOT included in history

---

## 31. EVALUATION HISTORY

**Gemini does NOT see previous evaluation information.**

The interview history sent to Gemini contains ONLY:
- Previous question text
- Previous answer text

It does NOT include:
- Previous scores
- Previous quality classifications
- Previous AI feedback
- Previous difficulty levels
- Previous nextAction values

This is confirmed by the history query at lines 735-753 which selects only `iq.question_text` and `ia.transcript`.

---

## 32. COMPLETION DECISION

The completion check happens **BEFORE** Gemini evaluation in code flow, but **AFTER** answer storage.

### Flow Order:
1. Answer INSERT (line 700)
2. Calculate remaining time (line 726-729)
3. Get interview history (line 735)
4. **Completion check** (line 764-787)
5. **Gemini evaluation** (line 793-833) ← Always called regardless of completion
6. Answer UPDATE with scores (line 839-854)
7. If shouldFinish → outro (line 860-948)
8. Else → next question (line 954-1054)

| Condition | Evaluation Called? | Result |
|---|---|---|
| Time expired (`remainingSeconds <= 0`) | YES | Answer evaluated, then outro question |
| Dev: 3 questions reached | YES | Answer evaluated, then outro question |
| Production: time NOT expired | YES | Answer evaluated, then next question |
| `minimum_questions` (6) | **NOT ENFORCED** in production | Per code comment: "Production: purely time-boxed" |

### Dev Mode Logic (lines 768-787):
```javascript
const isDev = process.env.NODE_ENV !== "production";
const DEV_MAX_QUESTIONS = 3;
const shouldFinish = isDev
  ? answeredAfterThis >= DEV_MAX_QUESTIONS || timeExpired
  : timeExpired;
```

---

## 33. OUTRO EVALUATION RELATIONSHIP

```
Final Candidate Answer
    ↓
Answer Validation
    ↓
Answer Storage (INSERT interview_answers)
    ↓
Completion Decision (shouldFinish = true)
    ↓
Gemini Evaluation ← STILL CALLED for final answer
    ↓
Score/Quality/Feedback stored ← YES, final answer IS evaluated
    ↓
Outro Question (static text, not Gemini-generated)
    ↓
Interview Completion
```

**The final answer IS evaluated by Gemini.** The completion check detects that the interview should end, but Gemini is still called to evaluate the final answer. Only the next-question generation is skipped — the static outro message is used instead.

### Outro Text (lines 861-866):
```
"Thank you, ${firstName}. You've completed your interview.
We'll process your responses and the hiring team will
get back to you regarding the next steps. Have a great day."
```

---

## 34. SCORE PERSISTENCE

| Storage Location | Purpose |
|---|---|
| `interview_answers.score` | Per-answer score (1-10) |
| `interview_results.overall_score` | Overall interview score (from `generateInterviewResult()`) |
| `interview_results.technical_score` | Technical dimension score |
| `interview_results.communication_score` | Communication dimension score |
| `interview_results.relevance_score` | Relevance dimension score |

Scores are:
- **Per-answer** stored in `interview_answers`
- **Aggregated** only in `generateInterviewResult()` via a separate Gemini call
- **NOT averaged/summed/normalized** by backend code
- No session-level aggregate is calculated by the backend

---

## 35. OVERALL INTERVIEW SCORE

**An overall score DOES exist** but is calculated by a **separate Gemini call** (`generateInterviewResult()`) — NOT by backend aggregation.

The `generateInterviewResult()` function (`gemini.service.js:231-326`):
- Takes the complete interview history (questions + answers + scores + quality)
- Sends it to Gemini with a different prompt
- Returns: `overall_score`, `technical_score`, `communication_score`, `relevance_score`
- These are stored in `interview_results` table

**No backend calculation of overall score exists.** No averaging, summing, or weighting of per-answer scores. The overall score is entirely AI-generated.

---

## 36. QUALITY AGGREGATION

**No quality aggregation is implemented.** Quality values ("poor", "average", "good", "excellent") are stored per-answer but:
- No counts are calculated
- No overall quality is determined
- No quality summary is generated by the backend
- Quality is passed to `generateInterviewResult()` as part of the interview history for Gemini to consider

---

## 37. AI RESULT GENERATION

`generateInterviewResult()` in `gemini.service.js:231-326`

| Property | Value |
|---|---|
| **When it runs** | After interview completes (`completeInterview()` in `candidateInterview.service.js:1056`) |
| **Input data** | Full interview history: questions, answers, scores, quality |
| **Gemini prompt** | "Senior technical interviewer" role; hiring report format |
| **Output** | `{ overall_score, technical_score, communication_score, relevance_score, strengths, weaknesses, summary, recommendation }` |
| **Recommendation values** | `"strong_hire"`, `"hire"`, `"consider"`, `"no_hire"` |
| **Storage** | `interview_results` table |
| **Relation to per-answer scores** | Per-answer scores are sent as context; Gemini synthesizes them |

---

## 38. ANSWER EVALUATION API

| Method | Endpoint | Purpose | Request | Response | Auth |
|---|---|---|---|---|---|
| POST | `/candidate/interview/session/:sessionUniqueId/answer` | Submit answer + trigger evaluation | `{ questionUniqueId, transcript, durationSeconds }` | `{ data: { completed, session, question, outro, answer } }` | Candidate JWT |

This is the **only** API endpoint that triggers answer evaluation.

---

## 39. BACKEND ARCHITECTURE (File Paths)

```
Route:
  apps/backend/routes/candidateInterview.routes.js:28-34
    ↓
Authentication:
  apps/backend/plugins/middleware.js:4-25 (authenticateCandidate)
    ↓
Controller:
  apps/backend/controllers/candidateInterview.controller.js:48-61
  Function: submitAnswer(req, reply)
    ↓
Service (Orchestration):
  apps/backend/services/candidateInterview.service.js:560-1055
  Function: submitAnswer(candidate, sessionUniqueId, body)
    ↓
Gemini Service:
  apps/backend/services/gemini.service.js:13-229
  Function: evaluateAnswer({ job, question, answer, previousQuestions, remainingSeconds })
    ↓
Retry Helper:
  apps/backend/utils/helper.utils.js:4-58
  Function: generateWithRetry(ai, options, app, maxRetries)
    ↓
Gemini API:
  @google/genai SDK → ai.models.generateContent()
    ↓
Database:
  MySQL via app.mysql.query() (Fastify MySQL plugin)
```

---

## 40. FRONTEND ANSWER FLOW

```
Question displayed (QuestionCard.tsx)
    ↓
Candidate clicks "Answer now" button
    ↓
handleAnswer() (useInterviewFlow.ts:399-428)
    ├── stt.reset() + stt.start()  → ElevenLabs STT begins
    └── startAnswerRecording()     → useCandidateRecorder
         ↓
    Recording state active (QuestionCard shows recording UI)
         ↓
Candidate clicks "Submit answer"
    ↓
handleAnswer() again (recordingStatus === "recording")
    ├── stt.stop()                 → final transcript
    ├── stopAnswerRecording()
    └── onSubmit callback fires → submitRecordedAnswer()
         ↓
    submitRecordedAnswer() (useInterviewFlow.ts:332-390)
    ├── Build payload: { questionUniqueId, durationSeconds, transcript }
    ├── submitAnswer() RTK mutation
    └── .unwrap() response
         ↓
    Response handling:
    ├── data.completed === true
    │   ├── setCurrentQuestion(data.question)
    │   └── interview.completeInterview(data.outro.text)
    └── data.completed === false
        ├── interview.setSession(data.session)
        └── setCurrentQuestion(data.question)
         ↓
    Auto-play next question audio (useEffect line 215-235)
```

| Component | Hook/Function | Role |
|---|---|---|
| `QuestionCard.tsx` | UI component | Display question, recording state, submit button |
| `useInterviewFlow.ts` | Orchestration hook | `handleAnswer()`, `submitRecordedAnswer()` |
| `useInterview.ts` | State management | Session, question, camera state |
| `useCandidateRecorder.ts` | Recording hook | `startAnswerRecording()`, `stopAnswerRecording()` |
| `useElevenLabsSTT.ts` | STT hook | Speech-to-text transcription |
| `useQuestionAudio.ts` | Audio playback | TTS playback, auto-play next question |
| `candidateInterview.ts` | RTK Query | `useSubmitAnswerMutation` |

---

## 41. LOADING / ERROR UI

From `QuestionCard.tsx` (actual implementation):

| State | UI Behaviour |
|---|---|
| **Submit button - submitting** | Shows spinner + "Submitting..." text. Button disabled. |
| **Submit button - loading audio** | Shows spinner + "Preparing..." text. Button disabled. |
| **Submit button - AI speaking** | Shows volume icon + "Listen to question". Button disabled. |
| **Submit button - recording** | Shows pulsing red dot + "Submit answer". |
| **Submit button - ready** | Shows microphone icon + "Answer now". |
| **Recording active** | Red border indicator + "Recording..." + timer |
| **Live transcript** | Displayed in card below recording indicator |
| **Error handling** | `submitRecordedAnswer` catch block (line 377): logs to console, resets recording + STT. **No toast notification for submit failure.** |
| **Interview start error** | `failStart()` shows `toast.error()` with message |

---

## 42. ANSWER DUPLICATION PREVENTION

| Mechanism | Actual Implementation |
|---|---|
| **Database query check** | `SELECT id FROM interview_answers WHERE session_id = ? AND question_id = ? LIMIT 1` (lines 676-685) |
| **Unique constraint** | NOT VERIFIED — no schema file found |
| **Session state check** | Session must be `in_progress` (line 631) |
| **Frontend guard** | Button disabled when `isSubmittingAnswer === true` (line 98) |
| **API response** | 409 Conflict: "This question has already been answered" (line 688-692) |

---

## 43. SECURITY

| Control | Implementation |
|---|---|
| **Candidate JWT** | `authenticateCandidate` middleware verifies Bearer token (middleware.js:4-25) |
| **Session ownership** | Session query includes `candidate_id = ?` filter (line 614) |
| **Question ownership** | Question query includes `session_id = ?` filter (line 658) |
| **Answer ownership** | Duplicate check scoped to session (line 680) |
| **Input validation** | All three fields validated before processing (lines 562-580) |
| **Gemini API key** | Stored in server env, used server-side only (gemini.service.js:6) |
| **Prompt data exposure** | Candidate never sees evaluation data (prompt instruction line 59) |
| **SQL parameterization** | All queries use `?` placeholders (no string interpolation) |

---

## 44. DATA PRIVACY

| Data | Sent to Gemini? | Source | Purpose |
|---|---|---|---|
| Candidate name | **NO** | Not included in prompt | — |
| Candidate email | **NO** | Not included | — |
| Transcript | **YES** | User speech-to-text | Answer to evaluate |
| Job description | **YES** (full text) | `session.job_description` | Context for evaluation relevance |
| Job title | **YES** | `session.job_title` | Context |
| Experience range | **YES** | `session.experience_min/max` | Context for evaluation level |
| Previous answers | **YES** (all) | `interview_answers.transcript` | Interview history context |
| Previous questions | **YES** (all) | `interview_questions.question_text` | Interview history context |
| Previous scores | **NO** | Not queried | — |
| Previous feedback | **NO** | Not queried | — |

---

## 45. PERFORMANCE

### IMPLEMENTED Characteristics

- **Gemini API latency:** Single synchronous API call per answer (blocks response)
- **Database writes:** 2-4 writes per answer (INSERT answer, UPDATE answer, optionally INSERT question + UPDATE session)
- **Interview history query:** Single JOIN query, no pagination, grows linearly
- **Prompt size:** Grows with interview length (full job description + full history each call)
- **Retry:** Up to 4 total attempts with exponential backoff (1s, 2s, 4s)
- **Processing:** Entirely sequential — no parallelism
- **Transaction duration:** Only covers next-question INSERT + session UPDATE
- **Gemini calls per answer:** Exactly 1

### POTENTIAL IMPROVEMENT (Not Implemented)

- History could be truncated to last N exchanges
- Job description could be summarized rather than sent in full each time
- No request deduplication beyond the duplicate answer check
- No timeout configured for Gemini API calls

---

## 46. TOKEN / COST CONSIDERATIONS

| Factor | Implementation Detail |
|---|---|
| **Full job description sent each call?** | YES — included in every evaluation prompt |
| **Full interview history sent each call?** | YES — all previous Q&A included (no truncation) |
| **Gemini calls per answer** | 1 (evaluateAnswer) |
| **Additional Gemini calls** | 1 (generateInterviewResult at completion) |
| **Retry calls** | Up to 3 additional calls per failure |
| **Prompt growth** | Linear — each Q&A pair adds ~200-500 tokens |
| **Token limits configured?** | **NO** — no `maxOutputTokens` set |
| **Model** | `gemini-3.1-flash-lite` (cost-optimized flash model) |

---

## 47. AI EVALUATION STATE MACHINE

```
ANSWER SUBMITTED (frontend → POST /answer)
       ↓
VALIDATE INPUT (questionUniqueId, transcript, durationSeconds)
       ↓
FIND SESSION + JOB (ownership + status check)
       ↓
FIND QUESTION (ownership check)
       ↓
DUPLICATE CHECK (one answer per question)
       ↓
STORE ANSWER (INSERT interview_answers — score/quality NULL)
       ↓
CALCULATE REMAINING TIME
       ↓
FETCH INTERVIEW HISTORY (Q&A only, excluding current answer)
       ↓
CHECK COMPLETION (shouldFinish = time expired OR dev max reached)
       ↓
GEMINI EVALUATION (always called)
       ↓
PARSE RESPONSE (JSON.parse + validateGeminiResponse)
       ↓
UPDATE ANSWER (SET score, quality, ai_feedback)
       ↓
┌─────────────────────────┐
│ shouldFinish?           │
└─────────┬───────────────┘
      YES │ NO
          │
          ├────────────────────────┐
          ↓                        ↓
    INSERT OUTRO QUESTION     INSERT NEXT QUESTION
    (static text)             (Gemini-generated)
          │                        │
          ↓                        ↓
    UPDATE SESSION             UPDATE SESSION
    (total_answered)           (total_answered++, total_questions++)
          │                        │
          ↓                        ↓
    RETURN { completed: true }  RETURN { completed: false,
          │                           question: nextQuestion }
          ↓
    Frontend plays outro audio
          ↓
    Auto-calls completeInterview API
```

---

## 48. END-TO-END DATA FLOW (Verified)

```
Candidate speaks → ElevenLabs STT → Transcript
    ↓
useInterviewFlow.submitRecordedAnswer()
    ↓
RTK Query: POST /candidate/interview/session/:id/answer
    ↓
Fastify: authenticateCandidate middleware (JWT verification)
    ↓
Controller: candidateInterviewController.submitAnswer()
    ↓
Service: candidateInterviewService.submitAnswer()
    ├── Validate body fields
    ├── Query interview_sessions + jobs (ownership + status)
    ├── Query interview_questions (ownership)
    ├── Duplicate check (interview_answers)
    ├── INSERT interview_answers (transcript + duration, no scores)
    ├── Calculate remaining time
    ├── Query interview history (questions + answers, no scores)
    ├── Check completion condition
    ├── Call geminiService.evaluateAnswer()
    │   ├── Build prompt (job + history + current Q&A + rules)
    │   ├── generateWithRetry(ai, options, app, 3)
    │   │   └── ai.models.generateContent() → Gemini API
    │   ├── JSON.parse(response.text)
    │   └── validateGeminiResponse(result)
    ├── UPDATE interview_answers SET score, quality, ai_feedback
    ├── IF shouldFinish:
    │   ├── INSERT interview_questions (outro, static text)
    │   └── UPDATE interview_sessions.total_answered
    └── ELSE:
        ├── BEGIN TRANSACTION
        ├── INSERT interview_questions (next question, difficulty, ai_action)
        ├── UPDATE interview_sessions (total_answered++, total_questions++)
        └── COMMIT
    ↓
Return to frontend: { completed, session, question, outro, answer }
    ↓
Frontend: setCurrentQuestion() → auto-play audio
```

---

## 49. AI EVALUATION VS STATIC LOGIC

| Feature | AI-Based | Backend-Based | Static |
|---|---|---|---|
| Answer score (1-10) | ✅ Gemini | — | — |
| Answer quality (poor/average/good/excellent) | ✅ Gemini | — | — |
| Answer feedback | ✅ Gemini | — | — |
| Follow-up decision (follow_up/new_topic) | ✅ Gemini | — | — |
| Difficulty selection (easy/medium/hard) | ✅ Gemini | — | — |
| Next question text | ✅ Gemini | — | — |
| Completion decision (time/limit) | — | ✅ Backend (time + dev limit) | — |
| Outro text | — | — | ✅ Static string |
| Initial question | — | — | ✅ Static string (`getInitialQuestion`) |
| Duplicate prevention | — | ✅ Backend (DB query) | — |
| Session expiry | — | ✅ Backend (time check) | — |
| Overall interview score | ✅ Gemini | — | — |
| Interview recommendation | ✅ Gemini | — | — |

---

## 50. VERIFIED AI FEATURES

1. **Answer scoring (1-10)**
   - Source: `gemini.service.js:114` (prompt), `gemini.service.js:344-348` (validation)
   - Function: `evaluateAnswer()`
   - Implementation: Gemini generates score based on 6 evaluation criteria; backend validates range
   - Academic significance: LLM-based automated subjective answer scoring

2. **Quality classification**
   - Source: `gemini.service.js:116-122` (prompt), `gemini.service.js:350-354` (validation)
   - Function: `evaluateAnswer()`
   - Implementation: Gemini classifies answer as poor/average/good/excellent
   - Academic significance: Multi-class AI classification of answer quality

3. **AI feedback generation**
   - Source: `gemini.service.js:176` (prompt schema)
   - Function: `evaluateAnswer()`
   - Implementation: Gemini produces internal evaluation text for hiring team
   - Academic significance: LLM-generated natural language feedback

4. **Follow-up question decision**
   - Source: `gemini.service.js:123-126, 141-149` (prompt)
   - Function: `evaluateAnswer()`
   - Implementation: Gemini decides whether to follow up on interesting points or move to new topic
   - Academic significance: AI-driven interview flow control

5. **Adaptive difficulty selection**
   - Source: `gemini.service.js:128-138` (prompt rules)
   - Function: `evaluateAnswer()`
   - Implementation: Gemini adjusts difficulty (easy/medium/hard) based on answer quality
   - Academic significance: Performance-adaptive testing methodology

6. **Next question generation**
   - Source: `gemini.service.js:151-158` (prompt rules), `gemini.service.js:180` (schema)
   - Function: `evaluateAnswer()`
   - Implementation: Gemini generates contextual next interview question
   - Academic significance: AI-powered dynamic question generation

7. **Interview result generation**
   - Source: `gemini.service.js:231-326`
   - Function: `generateInterviewResult()`
   - Implementation: Separate Gemini call synthesizes complete interview into hiring report
   - Academic significance: LLM-based multi-dimensional performance assessment

8. **Structured AI output with validation**
   - Source: `gemini.service.js:164-181` (prompt), `gemini.service.js:335-371` (validation)
   - Function: `validateGeminiResponse()`
   - Implementation: Enforces JSON schema with field-level validation after AI response
   - Academic significance: Reliable structured output extraction from LLMs

9. **Context-aware evaluation**
   - Source: `gemini.service.js:62-99` (prompt context)
   - Function: `evaluateAnswer()`
   - Implementation: Job description, experience range, interview history all provided as context
   - Academic significance: Contextual AI evaluation using domain-specific parameters

10. **Retry mechanism with exponential backoff**
    - Source: `helper.utils.js:4-58`
    - Function: `generateWithRetry()`
    - Implementation: Up to 3 retries for transient failures (429, 5xx) with 2^n * 1000ms delay
    - Academic significance: Resilient AI API integration pattern

11. **AI + Relational Database integration**
    - Source: `candidateInterview.service.js` (full submitAnswer flow)
    - Function: `submitAnswer()`
    - Implementation: Answer stored before AI call; AI results UPDATE existing row; next question INSERT in transaction
    - Academic significance: Practical hybrid AI-database architecture

---

## 51. NOT IMPLEMENTED / NOT VERIFIED

The following features have been explicitly checked and found **NOT implemented**:

| Feature | Status |
|---|---|
| Multi-model fallback (e.g., fallback to another model if Gemini fails) | NOT IMPLEMENTED |
| Human override of AI score | NOT IMPLEMENTED |
| Confidence score for AI evaluation | NOT IMPLEMENTED |
| Semantic plagiarism detection | NOT IMPLEMENTED |
| Emotion detection from voice/answer | NOT IMPLEMENTED |
| Voice sentiment analysis | NOT IMPLEMENTED |
| External code execution for technical answers | NOT IMPLEMENTED |
| Automated cheating detection | NOT IMPLEMENTED |
| Per-criterion scoring (correctness, clarity, etc. as separate scores) | NOT IMPLEMENTED (single composite score only) |
| Backend score normalization/aggregation | NOT IMPLEMENTED (only per-answer storage) |
| Answer history truncation (full history always sent) | NOT IMPLEMENTED |
| Token limit configuration for Gemini | NOT IMPLEMENTED (no maxOutputTokens) |
| Safety settings for Gemini | NOT IMPLEMENTED (no safetySettings) |
| Evaluation feedback validation (feedback field can be missing) | NOT IMPLEMENTED |
| Transaction wrapping for answer INSERT + evaluation UPDATE | NOT IMPLEMENTED (only next-question ops are transactional) |
| Previous evaluation data in interview history | NOT IMPLEMENTED (only Q&A text sent) |
| Minimum questions enforcement in production | NOT IMPLEMENTED (purely time-based) |
| Candidate-facing evaluation display | NOT IMPLEMENTED (deliberately hidden) |

---

## 52. BUGS / INCONSISTENCIES

| # | Issue | Source | Impact | Severity |
|---|---|---|---|---|
| 1 | **No transaction around answer INSERT + evaluation UPDATE** | `candidateInterview.service.js:700-854` | If process crashes between answer INSERT and evaluation UPDATE, orphaned unevaluated answer remains. If it crashes between evaluation UPDATE and next-question INSERT, evaluated answer has no next question. | Medium |
| 2 | **`evaluation.feedback` never validated** | `gemini.service.js:335-371` | `validateGeminiResponse()` checks score, quality, nextAction, difficulty, nextQuestion — but NOT feedback. Missing/invalid feedback passes silently, stored as NULL. | Low |
| 3 | **Score not constrained to integer** | `gemini.service.js:344-348` | Validation uses `Number.isFinite(score)` only. Gemini could return 7.5 and it would be stored and used. Prompt says 1-10 but doesn't specify integer. | Low |
| 4 | **Previous difficulty not sent to Gemini** | `candidateInterview.service.js:735-758` | History query doesn't include `iq.difficulty`. Gemini can't see difficulty trend, reducing adaptive capability. | Medium |
| 5 | **Previous ai_action not sent to Gemini** | `candidateInterview.service.js:735-758` | History query doesn't include `iq.ai_action`. Gemini doesn't know if previous questions were follow-ups or new topics. | Low |
| 6 | **Gemini completion decision ordering** | `candidateInterview.service.js:764-833` | Completion check happens before Gemini call, but Gemini is always called. The final answer IS evaluated which is correct, but the code could be restructured to make the intent clearer. The `shouldFinish` flag is computed before Gemini but only used after. | Low (cosmetic) |
| 7 | **No code fence removal in JSON parsing** | `gemini.service.js:208` | Direct `JSON.parse(text)`. Despite prompt instruction to return "ONLY valid JSON" without markdown, a single backtick from Gemini would cause parse failure. | Medium |
| 8 | **`evaluation.feedback` type not validated** | `gemini.service.js:335-371` | No check that feedback is a string. Object/null/undefined would be stored as-is. | Low |
| 9 | **Race condition possible on duplicate answer** | `candidateInterview.service.js:676-692` | Duplicate check uses SELECT then INSERT (not atomic). Two concurrent requests could both pass the check. No UNIQUE constraint verified at DB level. | Low-Medium |
| 10 | **`generateWithRetry` off-by-one** | `helper.utils.js:12` | Loop runs `attempt <= maxRetries` with `maxRetries=3`, giving 4 attempts (0,1,2,3). This may be intentional but worth noting — it means up to 4 API calls, not 3. | Low |

---

## 53. ACADEMIC SIGNIFICANCE

This module demonstrates the following MCA-level technical concepts:

| Concept | Implementation |
|---|---|
| **Large Language Model (LLM) Integration** | Google Gemini 3.1 Flash Lite via `@google/genai` SDK for automated interview evaluation |
| **Prompt Engineering** | Structured prompt with role definition, context injection, evaluation criteria, scoring rules, difficulty rules, and strict output formatting |
| **Automated Answer Evaluation** | AI-based scoring (1-10) using 6 evaluation criteria without human intervention |
| **Structured AI Output** | JSON response format with `responseMimeType: "application/json"` and post-response schema validation |
| **Context-Aware Evaluation** | Dynamic prompt construction with job description, experience range, full interview history, and remaining time |
| **Dynamic Difficulty Adjustment** | Performance-based difficulty selection (easy/medium/hard) influencing subsequent question complexity |
| **Adaptive Interviewing** | AI decides follow_up vs new_topic based on candidate response quality, creating personalized interview paths |
| **AI-Generated Feedback** | Natural language evaluation notes for hiring team review |
| **AI + Relational Database Architecture** | Hybrid system: MySQL for structured data, Gemini for unstructured evaluation; answer stored before AI call with UPDATE pattern |
| **API-Based AI Architecture** | Clean separation: Fastify routes → service layer → Gemini service → Google API |
| **Error Handling & Retry Mechanisms** | Exponential backoff retry with configurable attempts and retryable status code filtering |
| **Multi-Stage AI Pipeline** | Two distinct Gemini calls: per-answer evaluation + final interview result synthesis |
| **Candidate Data Privacy** | Deliberate design: evaluation scores/feedback never sent to candidate; JWT authentication; server-side API key |

---

## 54. FIGURE / SCREENSHOT RECOMMENDATIONS

| Figure | Screenshot / Diagram | Academic Value |
|---|---|---|
| 1 | Candidate answer screen with recording indicator | Demonstrates answer collection UI and live transcript |
| 2 | Submit answer button state transitions (Answer now → Recording → Submitting → Next question) | Illustrates the submission lifecycle |
| 3 | Database `interview_answers` record showing score/quality/feedback columns | Shows evaluation persistence in relational DB |
| 4 | Gemini evaluation prompt structure (diagram) | Illustrates prompt engineering with context injection |
| 5 | Gemini response JSON example | Demonstrates structured AI output format |
| 6 | Sequence diagram (Section 57) | Complete end-to-end interaction between all components |
| 7 | State machine diagram (Section 47) | AI evaluation flow with decision branches |
| 8 | Architecture diagram (Section 2) | Layered architecture: Frontend → API → Services → AI → Database |
| 9 | `interview_answers` table schema (inferred) | Data model for evaluation persistence |
| 10 | Retry mechanism flow chart | Exponential backoff implementation |
| 11 | Adaptive difficulty flow | Score → Quality → Difficulty → Next question cycle |
| 12 | Company result page (overall score + recommendation) | Final AI-generated hiring report output |

---

## 55. SOURCE CODE REFERENCE INDEX

### Backend

| Component / Service | File Path | Function | Responsibility |
|---|---|---|---|
| Gemini Service | `apps/backend/services/gemini.service.js` | `evaluateAnswer()` | Build prompt, call Gemini, parse + validate response |
| Gemini Service | `apps/backend/services/gemini.service.js` | `generateInterviewResult()` | Generate final hiring report |
| Gemini Service | `apps/backend/services/gemini.service.js:335-371` | `validateGeminiResponse()` | Post-response schema validation |
| Gemini Service | `apps/backend/services/gemini.service.js:373-409` | `validateInterviewResult()` | Final report validation |
| Candidate Interview Service | `apps/backend/services/candidateInterview.service.js:560-1055` | `submitAnswer()` | Full orchestration: validation → storage → Gemini → update → next question |
| Candidate Interview Service | `apps/backend/services/candidateInterview.service.js:1056-1214` | `completeInterview()` | Final completion + result generation |
| Helper Utilities | `apps/backend/utils/helper.utils.js:4-58` | `generateWithRetry()` | Gemini API retry with exponential backoff |
| Helper Utilities | `apps/backend/utils/helper.utils.js:60-68` | `getInitialQuestion()` | Static initial question generator |
| Interview Routes | `apps/backend/routes/candidateInterview.routes.js:28-34` | Route definition | POST `/session/:sessionUniqueId/answer` |
| Interview Controller | `apps/backend/controllers/candidateInterview.controller.js:48-61` | `submitAnswer()` | Request handler, delegates to service |
| Auth Middleware | `apps/backend/plugins/middleware.js:4-25` | `authenticateCandidate` | JWT verification for candidate |
| Env Config | `apps/backend/plugins/env.plugin.js:21-22` | Schema definition | `GEMINI_API_KEY`, `GEMINI_MODEL` |

### Frontend

| Component / Hook | File Path | Function | Responsibility |
|---|---|---|---|
| Interview Flow Hook | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterviewFlow.ts` | `handleAnswer()` | Answer button handler (start/stop recording + submit) |
| Interview Flow Hook | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterviewFlow.ts:332-390` | `submitRecordedAnswer()` | Build payload, call API, handle response |
| Interview Hook | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterview.ts` | `useInterview()` | Session + question state management |
| Candidate Recorder | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useCandidateRecorder.ts` | `startAnswerRecording()`, `stopAnswerRecording()` | Audio recording lifecycle |
| Question Card | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/QuestionCard.tsx` | UI Component | Display question, recording state, submit button |
| RTK Query Service | `apps/frontend/src/services/candidateInterview.ts:51-63` | `submitAnswer` mutation | API call definition |
| Types | `apps/frontend/src/types/candidate-interview.ts:41-58` | `SubmitAnswerPayload`, `SubmitAnswerResponse` | TypeScript interfaces |

---

## 56. VERIFIED ACADEMIC DESCRIPTION

The AI Answer Evaluation and Scoring module implements an automated interview assessment system using Google's Gemini 3.1 Flash Lite large language model. When a candidate completes a spoken answer during an interview, the system captures the speech-to-text transcript via ElevenLabs STT and submits it to the backend through a RESTful POST endpoint (`/candidate/interview/session/:sessionUniqueId/answer`).

The backend, built on Fastify (Node.js), performs multi-layer validation before processing: it verifies the candidate's JWT authentication, confirms session ownership and active status, validates the question belongs to the session, and prevents duplicate answer submissions. Upon validation, the candidate's answer transcript and recording duration are immediately persisted to the `interview_answers` table. This design ensures no answer data is lost even if the AI evaluation subsequently fails.

The system then constructs a comprehensive evaluation context for Gemini, including the full job description, required experience range, complete interview history (all previous question-answer pairs, excluding the current answer), remaining interview time, and the current question-answer pair. The evaluation prompt instructs Gemini to act as a technical interviewer and assess the answer across six criteria: correctness, relevance, technical depth, clarity, practical understanding, and communication quality.

Gemini returns a structured JSON response containing a composite score (1-10), quality classification (poor/average/good/excellent), internal evaluation feedback, a next-action decision (follow_up or new_topic), a difficulty level (easy/medium/hard), and the text of the next interview question. This response undergoes rigorous post-processing validation: each field is checked for type correctness, range constraints, and enum membership before being accepted.

The evaluation results (score, quality, feedback) are written back to the `interview_answers` record via an UPDATE statement. If the interview should conclude (based on time expiration in production, or a development question limit), a static outro message is generated. Otherwise, the Gemini-generated next question is inserted into `interview_questions` along with its difficulty and action type, and session counters are updated — all within a database transaction for atomicity.

The module incorporates a resilient retry mechanism with exponential backoff (1s, 2s, 4s) for transient Gemini API failures (HTTP 429, 500, 502, 503, 504), making up to 4 total attempts. A separate Gemini call (`generateInterviewResult`) synthesizes the complete interview history — including per-answer scores and quality ratings — into a final hiring report with multi-dimensional scoring and a recommendation (strong_hire/hire/consider/no_hire).

Notably, evaluation data (scores, feedback, quality) is deliberately never exposed to the candidate; it is stored solely for hiring team review. The system demonstrates a practical hybrid architecture combining traditional relational database operations with LLM-powered unstructured evaluation, implementing prompt engineering, structured output parsing, and resilient API integration patterns relevant to modern AI-augmented applications.

---

## 57. FINAL END-TO-END SEQUENCE DIAGRAM

```
Candidate     Frontend         Fastify        Interview      Gemini         Gemini      MySQL
  │              │               │            Service        Service         API         │
  │              │               │               │              │             │          │
  │──Speaks────→│               │               │              │             │          │
  │              │──STT────────→│               │              │             │          │
  │              │(transcript)  │               │              │             │          │
  │              │               │               │              │             │          │
  │──Click─────→│               │               │              │             │          │
  │  Submit     │               │               │              │             │          │
  │              │──POST /answer→│               │              │             │          │
  │              │  {qId,trans, │               │              │             │          │
  │              │   duration}  │               │              │             │          │
  │              │               │──JWT verify──→│              │             │          │
  │              │               │               │              │             │          │
  │              │               │──submitAnswer()→             │             │          │
  │              │               │               │──validate──→│             │          │
  │              │               │               │              │             │          │
  │              │               │               │──SELECT──────┼─────────────┼─────────→│
  │              │               │               │  session+job │             │          │
  │              │               │               │←───────────────────────────┤          │
  │              │               │               │              │             │          │
  │              │               │               │──SELECT──────┼─────────────┼─────────→│
  │              │               │               │  question    │             │          │
  │              │               │               │←───────────────────────────┤          │
  │              │               │               │              │             │          │
  │              │               │               │──SELECT──────┼─────────────┼─────────→│
  │              │               │               │  duplicate   │             │          │
  │              │               │               │←────0 rows───┤             │          │
  │              │               │               │              │             │          │
  │              │               │               │──INSERT──────┼─────────────┼─────────→│
  │              │               │               │  interview_  │             │          │
  │              │               │               │  answers     │             │          │
  │              │               │               │←──answerId───┤             │          │
  │              │               │               │              │             │          │
  │              │               │               │──SELECT──────┼─────────────┼─────────→│
  │              │               │               │  history     │             │          │
  │              │               │               │←──Q&A list───┤             │          │
  │              │               │               │              │             │          │
  │              │               │               │──evaluateAnswer()→         │          │
  │              │               │               │              │──build      │          │
  │              │               │               │              │  prompt────→│          │
  │              │               │               │              │             │          │
  │              │               │               │              │──generate──→│          │
  │              │               │               │              │  Content()  │          │
  │              │               │               │              │             │          │
  │              │               │               │              │←──JSON──────┤          │
  │              │               │               │              │  response   │          │
  │              │               │               │              │             │          │
  │              │               │               │              │──validate──→│          │
  │              │               │               │              │  + parse    │          │
  │              │               │               │              │             │          │
  │              │               │               │←──{eval,───────────────────┤          │
  │              │               │               │   nextQ,                   │          │
  │              │               │               │   difficulty,              │          │
  │              │               │               │   nextAction}              │          │
  │              │               │               │              │             │          │
  │              │               │               │──UPDATE──────┼─────────────┼─────────→│
  │              │               │               │  interview_  │             │          │
  │              │               │               │  answers     │             │          │
  │              │               │               │  SET score,  │             │          │
  │              │               │               │  quality,    │             │          │
  │              │               │               │  feedback    │             │          │
  │              │               │               │←──OK─────────┤             │          │
  │              │               │               │              │             │          │
  │              │               │               │──[if !shouldFinish]────────┼─────────→│
  │              │               │               │  BEGIN TRANSACTION         │          │
  │              │               │               │  INSERT interview_questions │          │
  │              │               │               │  UPDATE interview_sessions  │          │
  │              │               │               │  COMMIT                    │          │
  │              │               │               │              │             │          │
  │              │               │               │──[if shouldFinish]─────────┼─────────→│
  │              │               │               │  INSERT outro question     │          │
  │              │               │               │  UPDATE session            │          │
  │              │               │               │              │             │          │
  │              │               │←──response────┤              │             │          │
  │              │←──JSON────────┤               │              │             │          │
  │              │  {completed,  │               │              │             │          │
  │              │   session,    │               │              │             │          │
  │              │   question,   │               │              │             │          │
  │              │   outro,      │               │              │             │          │
  │              │   answer}     │               │              │             │          │
  │              │               │               │              │             │          │
  │──Next──────→│               │               │              │             │          │
  │  Question   │               │               │              │             │          │
  │  Displayed  │               │               │              │             │          │
```

---

*End of Analysis — AI Answer Evaluation and Scoring Module*