# AI Question Generation Module — Complete Analysis

**Project:** AI Interview Builder  
**Module:** AI Interview Question Generation  
**Analysis Date:** 8/11/2026  
**Source:** Actual repository source code (commit `5b32991`)  
**Scope:** Interview session creation → question generation → question storage → frontend delivery → TTS playback

---

## 1. MODULE OVERVIEW

| Attribute | Value |
|---|---|
| **Module name** | AI Interview Question Generation |
| **Purpose** | Dynamically generate interview questions using Google Gemini, evaluate candidate answers, and manage the complete question lifecycle |
| **Target user** | Candidates taking AI-powered job interviews |
| **AI provider/model** | Google Gemini (model configurable via `GEMINI_MODEL` env var) |
| **SDK** | `@google/genai` v2.15.0 |
| **Frontend entry points** | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/page.tsx` |
| **Backend services** | `candidateInterview.service.js`, `gemini.service.js`, `elevenLabs.service.js` |
| **Main utilities/helpers** | `helper.utils.js` (retry logic, initial question template), `job.utils.js` (ID generation) |
| **Database tables** | `interview_sessions`, `interview_questions`, `interview_answers`, `interview_results` |
| **Starting point** | Candidate clicks "Continue to device check" → starts interview → `POST /api/candidate/interview/:inviteUniqueId/start` |
| **Ending point** | Outro question played → interview completed → `POST /api/candidate/interview/:sessionUniqueId/complete` |

### High-Level Flow

```
Interview Session Creation
        ↓
Initial Question (Template-based, NOT AI-generated)
        ↓
Candidate Answer Submission
        ↓
Answer Context + Interview History
        ↓
AI Prompt Construction
        ↓
Gemini API Call (evaluateAnswer)
        ↓
Generated Question + Evaluation
        ↓
Validation / Parsing
        ↓
INSERT into interview_questions
        ↓
API Response to Frontend
        ↓
TTS Playback (ElevenLabs)
        ↓
Candidate Hears/Reads Question
        ↓
Candidate Answers
        ↓
(Repeat cycle until completion)
```

---

## 2. AI QUESTION GENERATION ARCHITECTURE

### Actual Implementation

```
┌─────────────────────────────────────────┐
│  FRONTEND (Next.js + RTK Query)         │
│  record/page.tsx                        │
│  ├─ useInterviewFlow.ts                 │
│  │  ├─ useInterview.ts                  │
│  │  │  └─ createInterviewSession()      │
│  │  ├─ useQuestionAudio.ts              │
│  │  │  └─ getQuestionAudio()            │
│  │  └─ submitRecordedAnswer()           │
│  │     └─ submitAnswer() RTK mutation   │
│  └─ QuestionCard.tsx                    │
└──────────────────┬──────────────────────┘
                   │ HTTP (Bearer JWT)
                   ▼
┌─────────────────────────────────────────┐
│  FASTIFY BACKEND                        │
│  routes/candidateInterview.routes.js    │
│  ├─ POST /:inviteUniqueId/start         │
│  ├─ GET /session/:id/question/:qid/audio│
│  └─ POST /session/:id/answer            │
│                                         │
│  controllers/candidateInterview.controller.js
│  ├─ startInterview()                    │
│  ├─ getQuestionAudio()                  │
│  └─ submitAnswer()                      │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│  CANDIDATE INTERVIEW SERVICE            │
│  services/candidateInterview.service.js │
│  ├─ startInterview()                    │
│  │  ├─ Creates session                  │
│  │  ├─ getInitialQuestion() [TEMPLATE]  │
│  │  └─ INSERT interview_questions       │
│  ├─ submitAnswer()                      │
│  │  ├─ Validates session/question       │
│  │  ├─ INSERT interview_answers         │
│  │  ├─ Builds interview history         │
│  │  ├─ Checks completion conditions     │
│  │  ├─ Calls geminiService.evaluateAnswer()
│  │  ├─ UPDATE interview_answers (score) │
│  │  ├─ INSERT next question OR outro    │
│  │  └─ UPDATE interview_sessions        │
│  └─ getQuestionAudio()                  │
│     └─ Calls elevenLabsService.TTS()    │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│  GEMINI SERVICE                         │
│  services/gemini.service.js             │
│  ├─ evaluateAnswer()                    │
│  │  ├─ Constructs prompt                │
│  │  ├─ Calls Gemini via generateWithRetry│
│  │  ├─ JSON.parse(response.text)        │
│  │  ├─ validateGeminiResponse()         │
│  │  └─ Returns {evaluation, nextAction, │
│  │      difficulty, nextQuestion}       │
│  └─ generateInterviewResult()           │
│     └─ Final report generation          │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│  GOOGLE GEMINI API                      │
│  @google/genai v2.15.0                  │
│  Model: app.config.GEMINI_MODEL         │
│  Temperature: 0.4 (questions)           │
│  responseMimeType: "application/json"   │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│  MYSQL DATABASE                         │
│  interview_questions                    │
│  interview_answers                      │
│  interview_sessions                     │
│  interview_results                      │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│  ELEVENLABS TTS                         │
│  services/elevenLabs.service.js         │
│  Model: eleven_flash_v2_5               │
│  Output: mp3_44100_128                  │
│  Caching: IndexedDB (dev only)          │
└─────────────────────────────────────────┘
```

---

## 3. INITIAL QUESTION GENERATION

### Analysis

The initial question is **NOT AI-generated**. It is produced from a **fixed JavaScript template**.

| Attribute | Value |
|---|---|
| **When it happens** | During `startInterview()`, after session creation |
| **Function name** | `getInitialQuestion()` |
| **File path** | `apps/backend/utils/helper.utils.js` (lines 60–68) |
| **Candidate information used** | `candidate.first_name` (falls back to "there") |
| **Job information used** | `jobTitle` (from invitation JOIN) |
| **Is Gemini called?** | **NO** |
| **Is it template-based?** | **YES** — pure string interpolation |
| **Exact question type** | `"introduction"` |
| **Sequence number** | `1` |
| **Difficulty** | `null` |
| **ai_action** | `"initial"` |
| **is_final** | `0` (false) |
| **Database INSERT** | Yes, inside the same transaction as session creation |

### Template Source Code

```javascript
// apps/backend/utils/helper.utils.js, lines 60-68
export const getInitialQuestion = (candidate, jobTitle) => {
  const firstName = candidate.first_name || "there";
  return (
    `Hi ${firstName}, welcome to your interview for the ` +
    `${jobTitle} position. It's great to have you here. ` +
    `To get started, could you briefly introduce yourself and tell me ` +
    `about your professional experience that's most relevant to this role?`
  );
};
```

### Database INSERT (in `startInterview()`)

```javascript
// apps/backend/services/candidateInterview.service.js, lines 401-426
await connection.query(
  `INSERT INTO interview_questions (
    unique_id, session_id, sequence_no, question_type,
    question_text, difficulty, ai_action, is_final
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  [
    questionUniqueId,    // "QUE_{timestamp}"
    sessionId,           // auto-increment ID
    1,                   // sequence_no = 1
    "introduction",      // question_type
    questionText,        // template output
    null,                // difficulty = null
    "initial",           // ai_action
    0,                   // is_final = false
  ],
);
```

---

## 4. INITIAL QUESTION FLOW

### Sequence Diagram

```
Candidate                Frontend                   Backend                    MySQL
   │                        │                          │                          │
   │  Click "Start"         │                          │                          │
   │───────────────────────>│                          │                          │
   │                        │                          │                          │
   │                        │  POST /start             │                          │
   │                        │─────────────────────────>│                          │
   │                        │                          │                          │
   │                        │                          │  BEGIN TRANSACTION        │
   │                        │                          │─────────────────────────>│
   │                        │                          │                          │
   │                        │                          │  SELECT invitation + job │
   │                        │                          │─────────────────────────>│
   │                        │                          │<─────────────────────────│
   │                        │                          │                          │
   │                        │                          │  Check existing session   │
   │                        │                          │─────────────────────────>│
   │                        │                          │<─────────────────────────│
   │                        │                          │  (none found — new)       │
   │                        │                          │                          │
   │                        │                          │  INSERT interview_sessions│
   │                        │                          │─────────────────────────>│
   │                        │                          │<── sessionId              │
   │                        │                          │                          │
   │                        │                          │  getInitialQuestion()     │
   │                        │                          │  (template, no AI)        │
   │                        │                          │                          │
   │                        │                          │  INSERT interview_questions│
   │                        │                          │  (type=introduction,      │
   │                        │                          │   seq=1, difficulty=null) │
   │                        │                          │─────────────────────────>│
   │                        │                          │<── questionId             │
   │                        │                          │                          │
   │                        │                          │  UPDATE invitations       │
   │                        │                          │─────────────────────────>│
   │                        │                          │                          │
   │                        │                          │  COMMIT                   │
   │                        │                          │─────────────────────────>│
   │                        │                          │                          │
   │                        │  {session, question}     │                          │
   │                        │<─────────────────────────│                          │
   │                        │                          │                          │
   │  setCurrentQuestion()  │                          │                          │
   │<───────────────────────│                          │                          │
   │                        │                          │                          │
   │  useEffect →           │                          │                          │
   │  playCurrentQuestion() │                          │                          │
   │───────────────────────>│                          │                          │
   │                        │                          │                          │
   │                        │  GET /question/audio     │                          │
   │                        │─────────────────────────>│                          │
   │                        │                          │  ElevenLabs TTS           │
   │                        │                          │──────────────────────>   │
   │                        │                          │<── audio/mpeg buffer      │
   │                        │<── audio blob            │                          │
   │                        │                          │                          │
   │  Hears question        │                          │                          │
   │<───────────────────────│                          │                          │
```

---

## 5. NEXT QUESTION GENERATION

### Complete Trace: Answer Submission → Next Question

**Function:** `submitAnswer()` in `apps/backend/services/candidateInterview.service.js` (lines 560–1054)

#### Step-by-step:

1. **Validate input** (lines 562–580): `questionUniqueId`, `transcript`, `durationSeconds` required
2. **Find session + job** (lines 586–635): JOIN `interview_sessions` with `jobs`, verify candidate ownership, check session is `in_progress`
3. **Find current question** (lines 641–670): Verify question belongs to session
4. **Prevent duplicate answer** (lines 676–692): Check `interview_answers` for existing answer to same question
5. **Save answer** (lines 698–720): INSERT into `interview_answers` BEFORE calling Gemini
6. **Calculate remaining time** (lines 726–729): `endsAt - now`
7. **Get interview history** (lines 735–758): All previous Q&A pairs, excluding current answer
8. **Check completion** (lines 764–787): Dev: 3-question cap OR time expired; Prod: time expired only
9. **Call Gemini** (lines 793–833): `app.geminiService.evaluateAnswer()` with job, question, answer, history, remaining time
10. **Save evaluation** (lines 839–854): UPDATE `interview_answers` with score, quality, feedback
11. **If finished** (lines 860–948): Generate outro question (template-based, NOT AI), INSERT, return
12. **If continuing** (lines 954–1054): Generate next question IDs, INSERT AI-generated question, UPDATE session counters, return

### Data Collected for AI

| Data | Included? | Source |
|---|---|---|
| Previous questions | YES | `interviewHistory` array from DB |
| Previous answers | YES | `interviewHistory` array from DB |
| Candidate profile | NO (only via previous answers) | — |
| Job description | YES | `session.job_description` |
| Job title | YES | `session.job_title` |
| Experience required | YES | `session.experience_min`, `session.experience_max` |
| Interview duration | NO (remaining seconds only) | — |
| Current question | YES | `currentQuestion.question_text` |
| Current answer transcript | YES | `transcript.trim()` |
| Previous evaluation | NO | Scores/feedback NOT sent to Gemini for next question |
| Question count | NO | — |
| Remaining time | YES | `remainingSeconds` |

### Flow Diagram

```
Candidate Answer Transcript
        │
        ▼
submitAnswer() validates session, question, prevents duplicates
        │
        ▼
INSERT interview_answers (answer saved BEFORE AI call)
        │
        ▼
Build interviewHistory[] from DB:
  [{question, answer}, {question, answer}, ...]
        │
        ▼
Check completion:
  - Dev: answeredAfterThis >= 3 OR timeExpired
  - Prod: timeExpired only
        │
        ▼
┌─ If NOT finished ─────────────────────────────┐
│                                                │
│  Call geminiService.evaluateAnswer({           │
│    job: {title, description, exp_min, exp_max},│
│    question: currentQuestion.question_text,    │
│    answer: transcript,                         │
│    previousQuestions: interviewHistory,        │
│    remainingSeconds                            │
│  })                                            │
│        │                                       │
│        ▼                                       │
│  Gemini returns: {                             │
│    evaluation: {score, quality, feedback},     │
│    nextAction: "follow_up" | "new_topic",      │
│    difficulty: "easy" | "medium" | "hard",     │
│    nextQuestion: "..."                         │
│  }                                             │
│        │                                       │
│        ▼                                       │
│  UPDATE interview_answers (score, quality,     │
│    ai_feedback)                                │
│        │                                       │
│        ▼                                       │
│  BEGIN TRANSACTION                             │
│  INSERT interview_questions (                  │
│    type="technical",                           │
│    text=aiResult.nextQuestion,                 │
│    difficulty=aiResult.difficulty,             │
│    ai_action=aiResult.nextAction,              │
│    is_final=0                                  │
│  )                                             │
│  UPDATE interview_sessions                     │
│    (total_answered++, total_questions++)       │
│  COMMIT                                        │
│        │                                       │
│        ▼                                       │
│  Return {question, session, answer, outro:null}│
│                                                │
└────────────────────────────────────────────────┘
        │
        ▼
┌─ If finished ──────────────────────────────────┐
│                                                │
│  Generate outro text (template, NOT AI)        │
│  INSERT interview_questions (                  │
│    type="outro", is_final=1, ai_action="outro" │
│  )                                             │
│  UPDATE interview_sessions (total_answered)    │
│  Return {completed:true, question, outro}      │
│                                                │
└────────────────────────────────────────────────┘
```

---

## 6. GEMINI / LLM INTEGRATION

| Configuration | Actual Value | Source |
|---|---|---|
| **Provider** | Google | `@google/genai` package |
| **SDK/Library** | `@google/genai` v2.15.0 | `apps/backend/package.json` line 22 |
| **Model name** | `app.config.GEMINI_MODEL` (env var) | `apps/backend/services/gemini.service.js` line 187 |
| **API key env var** | `GEMINI_API_KEY` | `.env.example` line 2, `env.plugin.js` line 21 |
| **Model env var** | `GEMINI_MODEL` | `env.plugin.js` line 22 |
| **API initialization** | `new GoogleGenAI({ apiKey: app.config.GEMINI_API_KEY })` | `gemini.service.js` lines 5–7 |
| **Request method** | `ai.models.generateContent(options)` | `helper.utils.js` line 14 |
| **Response method** | `response.text` | `gemini.service.js` line 199 |
| **Generation config** | `{ temperature, responseMimeType }` | `gemini.service.js` lines 190–193 |
| **Temperature (questions)** | `0.4` | `gemini.service.js` line 191 |
| **Temperature (report)** | `0.2` | `gemini.service.js` line 303 |
| **Token limits** | NOT CONFIGURED | — |
| **Safety settings** | NOT CONFIGURED | — |
| **Response MIME type** | `"application/json"` | `gemini.service.js` line 192 |
| **Structured output** | Via prompt instruction + JSON parsing | Prompt says "Return ONLY valid JSON" |
| **Retry logic** | Yes — `generateWithRetry()` with exponential backoff | `helper.utils.js` lines 4–58 |
| **Max retries** | 3 | `gemini.service.js` line 196 |
| **Retryable statuses** | 429, 500, 502, 503, 504 | `helper.utils.js` lines 20–26 |
| **Backoff strategy** | `1000 * 2^attempt` ms | `helper.utils.js` line 42 |

---

## 7. AI PROMPT ARCHITECTURE

### Prompt Location

`apps/backend/services/gemini.service.js`, lines 47–182 (inside `evaluateAnswer()`)

### Prompt Structure

| Prompt Component | Purpose | Dynamic? |
|---|---|---|
| **System role** | "You are an AI technical interviewer conducting a professional job interview" | No |
| **Job information** | Job title, description, experience range | Yes — from DB |
| **Previous interview history** | All previous Q&A pairs | Yes — from DB |
| **Current question** | The question just answered | Yes — from current state |
| **Candidate answer** | Transcript of latest answer | Yes — from request |
| **Interview time** | Remaining seconds | Yes — calculated |
| **Evaluation rules** | Scoring criteria, quality levels, difficulty rules | No |
| **Question selection rules** | follow_up vs new_topic logic | No |
| **Response format** | Exact JSON schema specification | No |

### Concise Prompt Representation

```
SYSTEM: You are an AI technical interviewer conducting a professional job interview.

TASKS:
1. Evaluate the candidate's latest answer
2. Decide follow_up or new_topic
3. Generate exactly ONE next interview question
4. Adjust difficulty based on performance
5. Avoid repeating questions
6. Keep interview relevant to the job
7. Ask natural, conversational questions
8. Do not reveal scores to the candidate

INPUT SECTIONS:
- JOB INFORMATION: title, description, experience_min - experience_max years
- PREVIOUS INTERVIEW HISTORY: (Question N, Candidate Answer N) for all previous
- CURRENT QUESTION: (text)
- CANDIDATE ANSWER: (transcript)
- INTERVIEW TIME: Remaining Seconds

EVALUATION RULES:
- Score 1-10 on: correctness, relevance, technical depth, clarity,
  practical understanding, communication quality
- quality: "poor" | "average" | "good" | "excellent"
- nextAction: "follow_up" | "new_topic"
- difficulty: "easy" | "medium" | "hard"
- Weak answer → easy, Reasonable → medium, Strong → hard
- Interesting point → follow_up, otherwise → new_topic

QUESTION RULES:
- Concise, single question, suitable for spoken interview
- Related to previous response or job requirements
- No long explanations before the question

OUTPUT: Return ONLY valid JSON. No markdown. No code blocks.
{
  "evaluation": {
    "score": 8,
    "quality": "good",
    "feedback": "Short internal evaluation."
  },
  "nextAction": "follow_up",
  "difficulty": "medium",
  "nextQuestion": "The next interview question."
}
```

---

## 8. QUESTION GENERATION CONTEXT

| Context | Included? | Source | Purpose |
|---|---|---|---|
| Candidate name | NO | — | Not sent to Gemini |
| Candidate experience | NO (indirectly via job exp) | — | Not sent separately |
| Job title | YES | `session.job_title` | Context for relevant questions |
| Job description | YES | `session.job_description` | Full job context |
| Employment type | NO | — | Not in schema |
| Work mode | NO | — | Not in schema |
| Required skills | NO (only via job description) | — | Embedded in description text |
| Previous questions | YES | `interviewHistory[].question` | Avoid repetition, context |
| Previous answers | YES | `interviewHistory[].answer` | Performance assessment |
| Answer transcript | YES | Current `transcript` | Evaluate + generate next |
| Answer score | NO | — | Not sent to Gemini for next question |
| Answer quality | NO | — | Not sent to Gemini for next question |
| AI feedback | NO | — | Not sent to Gemini for next question |
| Question sequence | NO | — | Not explicitly sent |
| Difficulty | NO (Gemini decides) | — | Gemini outputs difficulty |
| Remaining interview time | YES | `remainingSeconds` | Time-aware questioning |

**Key finding:** Previous evaluation scores, quality ratings, and AI feedback are NOT fed back into Gemini for subsequent question generation. Gemini only receives raw Q&A text history, not the scores it previously assigned.

---

## 9. QUESTION GENERATION PROMPT FLOW

### Step-by-step with actual source code

**Step 1: Candidate Answer arrives**
```javascript
// candidateInterview.service.js line 560
submitAnswer: async (candidate, sessionUniqueId, body) => {
  const { questionUniqueId, transcript, durationSeconds } = body || {};
```

**Step 2: Interview Context built**
```javascript
// candidateInterview.service.js lines 735-758
const [historyRows] = await app.mysql.query(
  `SELECT iq.sequence_no, iq.question_text, ia.transcript
   FROM interview_answers ia
   INNER JOIN interview_questions iq ON iq.id = ia.question_id
   WHERE ia.session_id = ? AND ia.id != ?
   ORDER BY iq.sequence_no ASC`,
  [session.id, answerId],
);
const interviewHistory = historyRows.map((item) => ({
  question: item.question_text,
  answer: item.transcript,
}));
```

**Step 3: Prompt Construction**
```javascript
// gemini.service.js lines 33-182
const interviewHistory = previousQuestions.length
  ? previousQuestions.map((item, index) => `
Question ${index + 1}:
${item.question}

Candidate Answer:
${item.answer}
`).join("\n")
  : "No previous interview questions.";

const prompt = `
You are an AI technical interviewer...
JOB INFORMATION: ${job.title}...
PREVIOUS INTERVIEW HISTORY: ${interviewHistory}
CURRENT QUESTION: ${question}
CANDIDATE ANSWER: ${answer}
INTERVIEW TIME: Remaining Seconds: ${remainingSeconds}
...EVALUATION RULES...RESPONSE FORMAT...`;
```

**Step 4: Gemini Request**
```javascript
// gemini.service.js lines 184-197
const response = await generateWithRetry(
  ai,
  {
    model: app.config.GEMINI_MODEL,
    contents: prompt,
    config: {
      temperature: 0.4,
      responseMimeType: "application/json",
    },
  },
  app,
  3,  // maxRetries
);
```

**Step 5: Gemini Response**
```javascript
// gemini.service.js line 199
const text = response.text;
```

**Step 6: Response Parsing**
```javascript
// gemini.service.js lines 207-219
try {
  result = JSON.parse(text);
} catch (error) {
  app.log.error({ response: text, error }, "Failed to parse Gemini response");
  throw new Error("Invalid response received from Gemini");
}
```

**Step 7: Validation**
```javascript
// gemini.service.js lines 221, 335-371
validateGeminiResponse(result);
// Checks: object exists, evaluation present, score 1-10,
// quality in [poor,average,good,excellent],
// nextAction in [follow_up,new_topic],
// difficulty in [easy,medium,hard],
// nextQuestion is non-empty string
```

**Step 8: Question Object returned**
```javascript
// gemini.service.js line 223
return result;
// { evaluation: {score, quality, feedback}, nextAction, difficulty, nextQuestion }
```

---

## 10. QUESTION RESPONSE FORMAT

### Actual Expected Gemini Response Schema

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

### Field Specification

| Field | Type | Required | Purpose |
|---|---|---|---|
| `evaluation` | object | YES | Contains score, quality, feedback |
| `evaluation.score` | number (1–10) | YES | Answer quality score |
| `evaluation.quality` | string (enum) | YES | "poor" \| "average" \| "good" \| "excellent" |
| `evaluation.feedback` | string | YES | Internal evaluation notes (not shown to candidate) |
| `nextAction` | string (enum) | YES | "follow_up" \| "new_topic" |
| `difficulty` | string (enum) | YES | "easy" \| "medium" \| "hard" |
| `nextQuestion` | string (non-empty) | YES | The actual interview question text |

### Validation Rules (from `validateGeminiResponse()`)

- `result` must be a non-null object
- `result.evaluation` must exist
- `result.evaluation.score` must be a finite number between 1 and 10
- `result.evaluation.quality` must be one of: `"poor"`, `"average"`, `"good"`, `"excellent"`
- `result.nextAction` must be one of: `"follow_up"`, `"new_topic"`
- `result.difficulty` must be one of: `"easy"`, `"medium"`, `"hard"`
- `result.nextQuestion` must be a non-empty string

---

## 11. RESPONSE PARSING

### Trace

```
Gemini Response
        │
        ▼
response.text (raw string)
        │
        ▼
JSON.parse(text)
        │
        ├─ Success → result object
        │
        └─ Failure → Error("Invalid response received from Gemini")
        │
        ▼
validateGeminiResponse(result)
        │
        ├─ Checks object type
        ├─ Checks evaluation exists
        ├─ Validates score (finite, 1-10)
        ├─ Validates quality (enum)
        ├─ Validates nextAction (enum)
        ├─ Validates difficulty (enum)
        └─ Validates nextQuestion (non-empty string)
        │
        ▼
Return validated result
```

### Parsing Details

| Aspect | Implementation |
|---|---|
| **JSON.parse** | YES — direct `JSON.parse(text)` |
| **Markdown code fence removal** | NOT IMPLEMENTED — prompt instructs "Do not use markdown. Do not use code blocks." |
| **Regex extraction** | NOT IMPLEMENTED |
| **Schema validation** | Custom `validateGeminiResponse()` function |
| **Zod/Joi/custom validation** | Custom (manual checks) |
| **Default values** | NOT IMPLEMENTED — throws on any invalid field |
| **Missing fields** | Throws specific error (e.g., "Gemini evaluation is missing") |
| **Invalid JSON handling** | Caught by try/catch, logged, throws "Invalid response received from Gemini" |
| **Empty response handling** | Checked: `if (!text) throw new Error("Gemini returned an empty response")` |

---

## 12. AI FAILURE HANDLING

| Failure | Actual Behaviour | Recovery |
|---|---|---|
| **Gemini request fails** | `generateWithRetry` retries up to 3 times with exponential backoff | Retry on 429/5xx; throw on non-retryable or max retries |
| **API timeout** | Handled by SDK; treated as retryable if status is 5xx | Retry logic |
| **Invalid response (not JSON)** | `JSON.parse` throws → caught → logged → "Invalid response received from Gemini" | Error returned to frontend (503) |
| **Invalid JSON (wrong schema)** | `validateGeminiResponse` throws specific error | Error returned to frontend (503) |
| **Missing question** | `validateGeminiResponse` checks `nextQuestion` is non-empty string | Error returned to frontend (503) |
| **Empty question** | Same as missing — `!result.nextQuestion.trim()` check | Error returned to frontend (503) |
| **Rate limit (429)** | Retryable — `generateWithRetry` retries with backoff | Up to 3 retries |
| **Network error** | Caught by try/catch in `generateWithRetry` | Retry if status matches retryable list |
| **API key error** | NOT retryable (not in retryable status list) | Immediate throw |
| **Model error** | Depends on HTTP status | Retry if 5xx, throw otherwise |
| **Gemini fails after answer saved** | Answer is preserved in DB; error returned to frontend with message "Your answer was saved, but we could not generate the next question. Please try again." | Frontend can retry submission |

### Critical Design Decision

The answer is INSERTed into `interview_answers` **BEFORE** calling Gemini (line 698–718). If Gemini fails, the answer is NOT deleted. The error message explicitly tells the candidate their answer was saved. This is a deliberate durability choice.

---

## 13. QUESTION TYPES

### IMPLEMENTED (Verified in Source Code)

| Type | Value | Purpose | Generation Method |
|---|---|---|---|
| **introduction** | `"introduction"` | Initial icebreaker question | **Template** (`getInitialQuestion()`) |
| **technical** | `"technical"` | All AI-generated questions (hardcoded) | **Gemini AI** |
| **outro** | `"outro"` | Closing/farewell message | **Template** (hardcoded string in `submitAnswer()`) |

### NOT VERIFIED / NOT IMPLEMENTED

| Type | Status |
|---|---|
| **behavioural** | NOT IMPLEMENTED — all AI questions are stored as `"technical"` regardless of content |
| **situational** | NOT IMPLEMENTED |
| **follow_up** | NOT IMPLEMENTED as a distinct question type — `ai_action` tracks this but `question_type` is always `"technical"` |

### Critical Finding

In `submitAnswer()` line 986, the question type is **hardcoded** to `"technical"` for ALL AI-generated questions:

```javascript
// candidateInterview.service.js line 986
"technical",  // ← HARDCODED, not from Gemini response
```

The `ai_action` field (`"follow_up"` or `"new_topic"`) is stored separately but the `question_type` column is always `"technical"`. This means the database schema supports multiple question types, but the current implementation only uses three: `introduction`, `technical`, and `outro`.

---

## 14. QUESTION DIFFICULTY

### Implementation

| Attribute | Value |
|---|---|
| **Allowed values** | `"easy"`, `"medium"`, `"hard"` |
| **Initial difficulty** | `null` (for introduction question) |
| **How next difficulty is selected** | **Gemini decides** based on answer quality |
| **Does Gemini decide difficulty?** | **YES** — part of the prompt instructions |
| **Does difficulty depend on previous answer?** | **YES** — prompt says: "Weak → easy, Reasonable → medium, Strong → hard" |
| **Does difficulty change dynamically?** | **YES** — each Gemini call outputs a new difficulty |

### Difficulty Rules (from prompt)

```
Difficulty rules:
- Weak or incomplete answer → easy
- Reasonable answer → medium
- Strong and detailed answer → hard
```

### Storage

```javascript
// candidateInterview.service.js line 988
aiResult.difficulty,  // stored directly from Gemini output
```

---

## 15. ADAPTIVE QUESTIONING

### Classification: **PARTIALLY ADAPTIVE**

The system is **partially adaptive** because:

**What IS adaptive:**
- Gemini receives all previous Q&A pairs as context
- Gemini receives the current answer transcript
- Gemini adjusts difficulty based on answer quality
- Gemini decides between `follow_up` and `new_topic` based on answer content
- Gemini is instructed to "be related to the candidate's previous response"

**What is NOT adaptive:**
- Previous evaluation scores are NOT sent to Gemini
- Previous quality ratings are NOT sent to Gemini
- Previous AI feedback is NOT sent to Gemini
- The system does not maintain a skill/knowledge model of the candidate
- Question type is always hardcoded to `"technical"` regardless of context

**Verdict:** The system uses interview history for context-aware question generation but does not implement a full adaptive testing model with scored progression tracking fed back to the AI.

---

## 16. FOLLOW-UP QUESTION GENERATION

### IMPLEMENTED

Follow-up questions ARE implemented through the `nextAction` mechanism:

| Attribute | Value |
|---|---|
| **Trigger** | Gemini outputs `nextAction: "follow_up"` when candidate mentions "something interesting that deserves deeper exploration" |
| **Prompt logic** | "If the candidate mentioned something interesting that deserves deeper exploration, use: follow_up" |
| **Previous answer context** | YES — the entire answer transcript is sent |
| **Question type** | Stored as `"technical"` (hardcoded) |
| **AI action** | Stored as `"follow_up"` in `ai_action` column |
| **Database storage** | `ai_action` column in `interview_questions` |
| **Frontend display** | NOT differentiated — all questions display the same way regardless of `ai_action` |

### Limitation

The frontend does NOT visually distinguish follow-up questions from new-topic questions. The `ai_action` field is stored but not surfaced in the UI. The `QuestionCard` component only checks `question.type === "outro"` for special rendering.

---

## 17. QUESTION SEQUENCING

### Implementation

| Attribute | Value |
|---|---|
| **sequence_no** | Integer, starts at 1, increments by 1 for each question |
| **Question ID** | Auto-increment `id` (internal) + `unique_id` (public, format `QUE_{timestamp}`) |
| **Session ID** | `session_id` foreign key |
| **Ordering query** | `ORDER BY sequence_no ASC` (for history), `ORDER BY sequence_no DESC LIMIT 1` (for resume) |
| **Next-question determination** | `nextSequence = currentQuestion.sequence_no + 1` |
| **Duplicate prevention** | No explicit mechanism beyond sequence numbering |

### Sequence Flow

```
Question 1: sequence_no=1, type="introduction", ai_action="initial"
    ↓
Question 2: sequence_no=2, type="technical", ai_action="follow_up"|"new_topic"
    ↓
Question 3: sequence_no=3, type="technical", ai_action="follow_up"|"new_topic"
    ↓
... (continues until completion condition)
    ↓
Question N: sequence_no=N, type="outro", ai_action="outro", is_final=1
```

---

## 18. QUESTION ID GENERATION

| Identifier | Example | Purpose |
|---|---|---|
| **Internal ID** | Auto-increment integer (e.g., `42`) | Primary key, foreign key references |
| **Public unique ID** | `QUE_1765432123456` | Frontend reference, API parameter |
| **Generation method** | `QUE_${Date.now()}` | Timestamp-based unique string |
| **Uniqueness strategy** | Timestamp (millisecond precision) — no collision check | Assumed unique within same millisecond |
| **Session unique ID** | `INT_${Date.now()}` | Same pattern for sessions |
| **Answer unique ID** | `ANS_${Date.now()}` | Same pattern for answers |

### Source Code

```javascript
// candidateInterview.service.js line 399
const questionUniqueId = `QUE_${Date.now()}`;

// line 346
const sessionUniqueId = `INT_${Date.now()}`;

// line 698
const answerUniqueId = `ANS_${Date.now()}`;
```

---

## 19. QUESTION DATABASE TABLE

### `interview_questions` — Verified Columns

| Column | Type (Inferred) | Purpose | Written When |
|---|---|---|---|
| `id` | INT AUTO_INCREMENT | Primary key | INSERT |
| `unique_id` | VARCHAR | Public identifier (`QUE_{timestamp}`) | INSERT |
| `session_id` | INT | Foreign key to `interview_sessions.id` | INSERT |
| `sequence_no` | INT | Question order (1, 2, 3...) | INSERT |
| `question_type` | VARCHAR | `"introduction"`, `"technical"`, `"outro"` | INSERT |
| `question_text` | TEXT | The actual question text | INSERT |
| `difficulty` | VARCHAR NULL | `"easy"`, `"medium"`, `"hard"`, or NULL | INSERT |
| `ai_action` | VARCHAR | `"initial"`, `"follow_up"`, `"new_topic"`, `"outro"` | INSERT |
| `is_final` | TINYINT/BOOLEAN | 0 = normal, 1 = final/outro | INSERT |
| `tts_public_id` | VARCHAR NULL | Cloudinary public ID for TTS audio | NOT VERIFIED (column referenced in `getQuestionAudio` query but never written in question generation flow) |
| `tts_url` | VARCHAR NULL | Cloudinary URL for TTS audio | NOT VERIFIED (same as above) |
| `created_at` | TIMESTAMP | Row creation time | Auto |
| `updated_at` | TIMESTAMP | Row update time | Auto |

**Note:** `tts_public_id` and `tts_url` columns exist in the schema (they appear in the SELECT query at `candidateInterview.service.js` lines 469–470) but are **never written** in the question generation flow. TTS is generated on-demand via ElevenLabs and cached only in the frontend's IndexedDB, not in MySQL.

---

## 20. QUESTION INSERT FLOW

### Initial Question Insert

```
startInterview()
  └─ BEGIN TRANSACTION
       ├─ INSERT interview_sessions
       ├─ getInitialQuestion() → template string
       ├─ INSERT interview_questions (type="introduction")
       ├─ UPDATE invitations
       └─ COMMIT
```

**Inside transaction:** YES — part of session creation transaction

### AI-Generated Question Insert

```
submitAnswer()
  ├─ INSERT interview_answers (outside transaction)
  ├─ Gemini API call (outside transaction)
  ├─ UPDATE interview_answers with scores (outside transaction)
  └─ BEGIN TRANSACTION
       ├─ INSERT interview_questions (type="technical")
       ├─ UPDATE interview_sessions (counters)
       └─ COMMIT
```

**Inside transaction:** YES — question insert + session update are atomic

### Outro Question Insert

```
submitAnswer() → completion branch
  ├─ INSERT interview_questions (type="outro") — OUTSIDE transaction
  └─ UPDATE interview_sessions (total_answered) — OUTSIDE transaction
```

**Inside transaction:** NO — outro insert and session update are separate queries without a transaction wrapper. This is a potential inconsistency risk.

---

## 21. QUESTION UPDATE FLOW

### UPDATE Operations on `interview_questions`

**No UPDATE operations found on `interview_questions` after insertion.**

All columns are set at INSERT time and never modified. The `tts_public_id` and `tts_url` columns exist but are never populated by the question generation flow.

---

## 22. QUESTION RETRIEVAL

| Query | Purpose | Ordering |
|---|---|---|
| `SELECT ... FROM interview_questions WHERE unique_id = ? AND session_id = ? LIMIT 1` | Find current question for answer submission | N/A (single row) |
| `SELECT ... FROM interview_questions WHERE session_id = ? ORDER BY sequence_no DESC LIMIT 1` | Get last question for resume | `sequence_no DESC` |
| `SELECT ... FROM interview_answers ia INNER JOIN interview_questions iq ON iq.id = ia.question_id WHERE ia.session_id = ? AND ia.id != ? ORDER BY iq.sequence_no ASC` | Get interview history for AI context | `sequence_no ASC` |
| `SELECT ... FROM interview_questions iq INNER JOIN interview_sessions ins ON ins.id = iq.session_id WHERE ins.unique_id = ? AND iq.unique_id = ? AND ins.candidate_id = ? LIMIT 1` | Get question for audio generation | N/A (single row) |
| `SELECT ... FROM interview_questions iq INNER JOIN interview_answers ia ON ia.question_id = iq.id WHERE iq.session_id = ? ORDER BY iq.sequence_no ASC` | Get full history for final report | `sequence_no ASC` |

---

## 23. RESUME INTERVIEW QUESTION HANDLING

### Trace

```
Existing Session Found (status = "in_progress")
        │
        ▼
expireInterviewIfNeeded() — check if session expired
        │
        ▼
SELECT FROM interview_questions
WHERE session_id = ?
ORDER BY sequence_no DESC
LIMIT 1
        │
        ▼
Return last question (most recent by sequence_no)
        │
        ▼
Calculate remainingSeconds from ends_at
        │
        ▼
Return { resumed: true, session, question }
        │
        ▼
Frontend: setCurrentQuestion(data.question)
        │
        ▼
useEffect triggers playCurrentQuestion()
        │
        ▼
TTS generated on-demand (not cached in DB)
```

### Key Details

- **Query:** `ORDER BY sequence_no DESC LIMIT 1` — returns the most recent question
- **Answer status:** NOT checked — the system does not verify whether the last question was already answered before resuming
- **Question audio:** Generated fresh via ElevenLabs on each play request (cached only in frontend IndexedDB in dev mode)
- **Session expiry:** Checked via `expireInterviewIfNeeded()` before returning the question

---

## 24. QUESTION COMPLETION LOGIC

| Condition | Effect |
|---|---|
| **Time expired** (`remainingSeconds <= 0`) | Interview finishes — outro generated |
| **Dev question cap** (`answeredAfterThis >= DEV_MAX_QUESTIONS` where `DEV_MAX_QUESTIONS = 3`) | Interview finishes (development only) |
| **Production time expiry** (`timeExpired` only) | Interview finishes — no question count limit in production |
| **minimum_questions** | Set to 6 at session creation but **NOT ENFORCED** in completion logic |

### Completion Decision Code

```javascript
// candidateInterview.service.js lines 764-787
const isDev = process.env.NODE_ENV !== "production";
const DEV_MAX_QUESTIONS = 3;

const shouldFinish = isDev
  ? answeredAfterThis >= DEV_MAX_QUESTIONS || timeExpired
  : timeExpired;
```

**Critical finding:** The `minimum_questions` field (set to 6) is stored in the database but is **never checked** in the completion logic. In production, the interview runs purely on time — there is no minimum question enforcement.

---

## 25. TIME-BASED QUESTION GENERATION

### Relationship

| Aspect | Implementation |
|---|---|
| **Session duration** | Hardcoded to `60 * 60` seconds (1 hour) at session creation |
| **remainingSeconds** | Calculated as `max(0, floor((endsAt - now) / 1000))` |
| **Sent to Gemini?** | **YES** — passed as `remainingSeconds` in the prompt |
| **Gemini uses it?** | Prompt includes "INTERVIEW TIME: Remaining Seconds: {value}" — Gemini can use this to pace questions |
| **Final question trigger** | When `remainingSeconds <= 0` (or dev cap reached) |
| **Outro** | Generated as template, not by Gemini |

### Time Flow

```
Session created: durationSeconds = 3600, endsAt = now + 3600s
        │
        ▼
Each answer: remainingSeconds = max(0, endsAt - now)
        │
        ▼
remainingSeconds sent to Gemini in prompt
        │
        ▼
When remainingSeconds <= 0: shouldFinish = true
        │
        ▼
Outro generated (template), interview completes
```

---

## 26. DEVELOPMENT VS PRODUCTION LOGIC

| Aspect | Development | Production |
|---|---|---|
| **NODE_ENV check** | `process.env.NODE_ENV !== "production"` | `process.env.NODE_ENV === "production"` |
| **Question limit** | `DEV_MAX_QUESTIONS = 3` (hard cap) | No question count limit |
| **Completion condition** | `answeredAfterThis >= 3 OR timeExpired` | `timeExpired` only |
| **Audio caching** | IndexedDB cache enabled (`isDev` check in `audio-cache.ts`) | IndexedDB cache disabled |
| **reCaptcha** | Bypassed in development (`middleware.js` line 51) | Enforced |
| **Mock AI responses** | NOT IMPLEMENTED | N/A |

### Source Code

```javascript
// candidateInterview.service.js lines 769-787
const isDev = process.env.NODE_ENV !== "production";
const DEV_MAX_QUESTIONS = 3;
const shouldFinish = isDev
  ? answeredAfterThis >= DEV_MAX_QUESTIONS || timeExpired
  : timeExpired;
```

```typescript
// audio-cache.ts line 10
const isDev = process.env.NODE_ENV === "development";
// Only enables IndexedDB caching in development
```

---

## 27. OUTRO QUESTION

### Analysis

| Attribute | Value |
|---|---|
| **Trigger** | `shouldFinish === true` in `submitAnswer()` |
| **Generation method** | **Template** — hardcoded string, NOT AI-generated |
| **question_type** | `"outro"` |
| **Question text** | `"Thank you, {first_name}. You've completed your interview. We'll process your responses and the hiring team will get back to you regarding the next steps. Have a great day."` |
| **Sequence** | `currentQuestion.sequence_no + 1` |
| **is_final** | `1` (true) |
| **ai_action** | `"outro"` |
| **TTS** | Generated via same `getQuestionAudio` flow |
| **Completion trigger** | After outro audio ends → `onAudioEnded` callback → `completeInterviewApi()` → redirect to thank-you page |

### Outro Source Code

```javascript
// candidateInterview.service.js lines 861-867
const outroText =
  `Thank you, ${candidate.first_name || "there"}. ` +
  `You've completed your interview. ` +
  `We'll process your responses and the hiring team will ` +
  `get back to you regarding the next steps. ` +
  `Have a great day.`;
```

### Outro Flow

```
Final Answer Submitted
        │
        ▼
shouldFinish = true
        │
        ▼
Generate outro text (template)
        │
        ▼
INSERT interview_questions (type="outro", is_final=1)
        │
        ▼
UPDATE interview_sessions (total_answered)
        │
        ▼
Return { completed: true, question: outro, outro: { text } }
        │
        ▼
Frontend: setCurrentQuestion(outro)
        │
        ▼
useEffect → playCurrentQuestion() → TTS
        │
        ▼
onAudioEnded: question.type === "outro" → wait 1s
        │
        ▼
completeInterviewApi() → generateInterviewResult() via Gemini
        │
        ▼
Redirect to /candidate/interviews/thank-you
```

---

## 28. TTS RELATIONSHIP

### Question → TTS Flow

```
Generated Question stored in interview_questions
        │
        ▼
Frontend receives question in API response
        │
        ▼
useEffect triggers playCurrentQuestion(sessionUniqueId, questionUniqueId)
        │
        ▼
useQuestionAudio.playQuestion()
        │
        ├─ Check IndexedDB cache (dev only)
        │   └─ Cache hit → play from blob URL
        │
        └─ Cache miss → GET /api/candidate/interview/session/:sid/question/:qid/audio
              │
              ▼
        getQuestionAudio() in candidateInterview.service.js
              │
              ▼
        elevenLabsService.textToSpeech(question.question_text)
              │
              ▼
        ElevenLabs API: eleven_flash_v2_5, mp3_44100_128
              │
              ▼
        Return audio/mpeg buffer
              │
              ▼
        Frontend: create blob URL, cache in IndexedDB (dev), play
```

### Key Points

| Aspect | Implementation |
|---|---|
| **TTS generated when question created?** | NO — generated on-demand when audio requested |
| **TTS generated when audio requested?** | YES — each `getQuestionAudio` call triggers fresh TTS |
| **TTS URL stored in interview_questions?** | NO — `tts_url` and `tts_public_id` columns exist but are never written |
| **Audio cached?** | YES — in frontend IndexedDB, but ONLY in development mode |
| **Same question causes repeated TTS?** | In production: YES (no caching). In development: NO (IndexedDB cache) |

---

## 29. AI QUESTION → FRONTEND FLOW

### Trace

```
Backend: INSERT interview_questions → return in API response
        │
        ▼
API Response: { data: { question: { uniqueId, sequence, type, text, difficulty, isFinal } } }
        │
        ▼
RTK Query: submitAnswer mutation → unwrap → response.data
        │
        ▼
useInterviewFlow.submitRecordedAnswer():
  if (data.completed) {
    setCurrentQuestion(data.question);  // outro
    interview.completeInterview(data.outro?.text);
  } else {
    interview.setSession(data.session);
    setCurrentQuestion(data.question);  // next question
  }
        │
        ▼
useInterview.setCurrentQuestion() → React setState
        │
        ▼
useEffect in useInterviewFlow:
  if (interviewStarted && session?.uniqueId && currentQuestion?.uniqueId) {
    playCurrentQuestion(session.uniqueId, currentQuestion.uniqueId);
  }
        │
        ▼
QuestionCard receives question prop → renders question.text
        │
        ▼
HiddenAudio element plays TTS audio
        │
        ▼
Candidate sees question text + hears spoken question
```

### Exact Files/Functions

| Step | File | Function |
|---|---|---|
| API response | `candidateInterview.service.js` | `submitAnswer()` return statement |
| RTK mutation | `candidateInterview.ts` | `useSubmitAnswerMutation` |
| Response handling | `useInterviewFlow.ts` | `submitRecordedAnswer()` |
| State update | `useInterview.ts` | `setCurrentQuestion()` |
| Audio trigger | `useInterviewFlow.ts` | `useEffect` (lines 215–235) |
| Audio playback | `useQuestionAudio.ts` | `playCurrentQuestion()` |
| UI render | `QuestionCard.tsx` | Component render |
| Audio element | `record/page.tsx` | `HiddenAudio` component |

---

## 30. QUESTION UI

### QuestionCard Behaviour

| State | Display |
|---|---|
| **Normal question** | Shows "Question {sequence}", question text, guidance text |
| **Outro question** | Shows "Closing" instead of question number, different guidance |
| **AI speaking** | Guidance: "Listen carefully to the complete question." Button shows "Listen to question" (disabled) |
| **Audio loading** | Guidance: "The AI is preparing your question." Button shows spinner + "Preparing..." |
| **Ready to answer** | Guidance: "You can start answering whenever you're ready." Button shows "Answer now" |
| **Recording** | Red pulsing "Recording..." indicator with timer, live transcript display, button shows "Submit answer" |
| **Submitting** | Transcript display, button shows spinner + "Submitting..." |
| **Outro state** | No answer button, guidance: "Please listen to the closing message. You'll be redirected shortly." |

### Source: `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/QuestionCard.tsx`

---

## 31. AI QUESTION GENERATION API

| Method | Endpoint | Purpose | Request | Response | Authentication |
|---|---|---|---|---|---|
| POST | `/api/candidate/interview/:inviteUniqueId/start` | Create session + initial question | None (params only) | `{ data: { resumed, session, question } }` | Bearer JWT (candidate) |
| POST | `/api/candidate/interview/session/:sessionUniqueId/answer` | Submit answer + get next question | `{ questionUniqueId, transcript, durationSeconds }` | `{ data: { completed, session, question, outro, answer } }` | Bearer JWT (candidate) |
| GET | `/api/candidate/interview/session/:sessionUniqueId/question/:questionUniqueId/audio` | Get TTS audio for question | None | `audio/mpeg` binary | Bearer JWT (candidate) |
| POST | `/api/candidate/interview/:sessionUniqueId/complete` | Complete interview + generate report | None | `{ success: true }` | Bearer JWT (candidate) |

---

## 32. BACKEND ARCHITECTURE

### Per-API Trace

#### POST /start
```
Route: POST /api/candidate/interview/:inviteUniqueId/start
  ↓
Authentication: app.authenticateCandidate (JWT verify → candidate lookup)
  ↓
Controller: candidateInterviewController.startInterview(req, reply)
  ↓
Service: app.candidateInterviewService.startInterview(candidate, inviteUniqueId)
  ↓
  ├─ BEGIN TRANSACTION
  ├─ SELECT invitation + job
  ├─ Check existing session (resume logic)
  ├─ INSERT interview_sessions
  ├─ getInitialQuestion(candidate, jobTitle) → TEMPLATE
  ├─ INSERT interview_questions
  ├─ UPDATE invitations
  └─ COMMIT
  ↓
Response: { data: { resumed, session, question } }
```

#### POST /answer
```
Route: POST /api/candidate/interview/session/:sessionUniqueId/answer
  ↓
Authentication: app.authenticateCandidate
  ↓
Controller: candidateInterviewController.submitAnswer(req, reply)
  ↓
Service: app.candidateInterviewService.submitAnswer(candidate, sessionUniqueId, body)
  ↓
  ├─ Validate input
  ├─ SELECT session + job
  ├─ SELECT current question
  ├─ Check duplicate answer
  ├─ INSERT interview_answers
  ├─ Calculate remaining time
  ├─ SELECT interview history
  ├─ Check completion conditions
  ├─ app.geminiService.evaluateAnswer({job, question, answer, previousQuestions, remainingSeconds})
  │   ├─ Construct prompt
  │   ├─ generateWithRetry(ai, {model, contents: prompt, config: {temperature:0.4, responseMimeType:"application/json"}}, app, 3)
  │   ├─ JSON.parse(response.text)
  │   ├─ validateGeminiResponse(result)
  │   └─ Return {evaluation, nextAction, difficulty, nextQuestion}
  ├─ UPDATE interview_answers (score, quality, feedback)
  ├─ If shouldFinish:
  │   ├─ Generate outro text (template)
  │   ├─ INSERT interview_questions (type="outro")
  │   └─ UPDATE interview_sessions
  └─ Else:
      ├─ BEGIN TRANSACTION
      ├─ INSERT interview_questions (type="technical")
      ├─ UPDATE interview_sessions
      └─ COMMIT
  ↓
Response: { data: { completed, session, question, outro, answer } }
```

---

## 33. AI SERVICE / HELPER FILES

| File | Function | Responsibility |
|---|---|---|
| `apps/backend/services/gemini.service.js` | `evaluateAnswer()` | Construct prompt, call Gemini, parse/validate response, return evaluation + next question |
| `apps/backend/services/gemini.service.js` | `generateInterviewResult()` | Generate final hiring report from complete interview history |
| `apps/backend/services/gemini.service.js` | `validateGeminiResponse()` | Validate Gemini JSON response structure and field values |
| `apps/backend/services/gemini.service.js` | `validateInterviewResult()` | Validate final report JSON structure |
| `apps/backend/utils/helper.utils.js` | `generateWithRetry()` | Retry wrapper for Gemini API calls with exponential backoff |
| `apps/backend/utils/helper.utils.js` | `getInitialQuestion()` | Generate template-based introduction question |
| `apps/backend/utils/helper.utils.js` | `sleep()` | Promise-based delay for retry backoff |
| `apps/backend/utils/job.utils.js` | `generateSafeUniqueID()` | Generate collision-free numeric unique IDs (not used for questions) |
| `apps/backend/services/candidateInterview.service.js` | `startInterview()` | Session creation + initial question generation + persistence |
| `apps/backend/services/candidateInterview.service.js` | `submitAnswer()` | Answer persistence + Gemini call + next question generation + completion logic |
| `apps/backend/services/candidateInterview.service.js` | `getQuestionAudio()` | Fetch question + generate TTS via ElevenLabs |
| `apps/backend/services/candidateInterview.service.js` | `completeInterview()` | Finalize interview + generate AI report |
| `apps/backend/services/candidateInterview.service.js` | `expireInterviewIfNeeded()` | Check and expire timed-out sessions |
| `apps/backend/services/elevenLabs.service.js` | `textToSpeech()` | Convert question text to MP3 audio |
| `apps/backend/controllers/candidateInterview.controller.js` | `startInterview()` | HTTP handler for session creation |
| `apps/backend/controllers/candidateInterview.controller.js` | `submitAnswer()` | HTTP handler for answer submission |
| `apps/backend/controllers/candidateInterview.controller.js` | `getQuestionAudio()` | HTTP handler for TTS audio streaming |
| `apps/backend/controllers/candidateInterview.controller.js` | `completeInterview()` | HTTP handler for interview completion |
| `apps/frontend/src/services/candidateInterview.ts` | RTK Query endpoints | API client for all interview operations |
| `apps/frontend/src/app/(interview)/.../hooks/useInterview.ts` | `useInterview()` | Interview state management, session creation |
| `apps/frontend/src/app/(interview)/.../hooks/useInterviewFlow.ts` | `useInterviewFlow()` | Orchestrates interview, audio, recording, answer submission |
| `apps/frontend/src/app/(interview)/.../hooks/useQuestionAudio.ts` | `useQuestionAudio()` | TTS audio fetching, caching, playback control |
| `apps/frontend/src/app/(interview)/.../components/QuestionCard.tsx` | `QuestionCard` | Question display UI with state-aware rendering |
| `apps/frontend/src/utils/audio-cache.ts` | `getCachedAudio()`, `saveCachedAudio()` | IndexedDB audio caching (dev only) |
| `apps/frontend/src/types/candidate-interview.ts` | Type definitions | `InterviewQuestion`, `SubmitAnswerResponse`, etc. |

---

## 34. DATABASE TRANSACTIONS

### Transaction Boundaries

**Transaction 1: Session Creation + Initial Question**
```
BEGIN TRANSACTION
  ├─ INSERT interview_sessions
  ├─ INSERT interview_questions (initial)
  ├─ UPDATE invitations
  └─ COMMIT
```
All three operations are atomic. If any fails, all roll back.

**Transaction 2: AI Question Generation + Session Update**
```
(Outside transaction)
  ├─ INSERT interview_answers
  ├─ Gemini API call
  └─ UPDATE interview_answers (scores)

BEGIN TRANSACTION
  ├─ INSERT interview_questions (AI-generated)
  ├─ UPDATE interview_sessions (total_answered++, total_questions++)
  └─ COMMIT
```
Question insert and session counter update are atomic. Answer insert and Gemini call are outside the transaction.

**Transaction 3: Outro Question (NO TRANSACTION)**
```
(No transaction wrapper)
  ├─ INSERT interview_questions (outro)
  └─ UPDATE interview_sessions (total_answered)
```
**Risk:** If the UPDATE fails after the INSERT succeeds, the outro question exists but the session counter is inconsistent.

**Transaction 4: Interview Completion**
```
BEGIN TRANSACTION
  ├─ INSERT interview_results
  ├─ UPDATE interview_sessions (status='completed')
  ├─ UPDATE invitations (status=3)
  └─ COMMIT
```

**Transaction 5: Session Expiry**
```
BEGIN TRANSACTION
  ├─ UPDATE interview_sessions (status='expired')
  ├─ UPDATE invitations (status=6)
  └─ COMMIT
```

---

## 35. QUESTION DUPLICATION

### Prevention Mechanisms

| Mechanism | Implemented? | Details |
|---|---|---|
| **Previous question comparison** | NO | No programmatic comparison of generated questions against history |
| **Database constraint** | NO | No UNIQUE constraint on question_text |
| **Prompt instruction** | YES | Prompt says "Avoid repeating questions already asked" — relies entirely on Gemini |
| **Question hash** | NO | No content hashing |
| **Sequence numbering** | YES | Sequential `sequence_no` prevents ordering duplicates |
| **Answer duplicate prevention** | YES | `interview_answers` checked before allowing re-submission of same question |

**Verdict:** Duplicate question prevention relies **entirely on the Gemini prompt instruction**. There is no application-level or database-level enforcement. If Gemini generates a semantically similar question, it will be stored as a new question.

---

## 36. AI CONTEXT WINDOW

| Context | Sent to AI? | Notes |
|---|---|---|
| Only previous answer | NO | Full history sent |
| Current question + answer | YES | Always included |
| All previous questions | YES | Full Q&A history via `interviewHistory` array |
| All previous answers | YES | Full Q&A history via `interviewHistory` array |
| Full interview history | YES | Every previous Q&A pair since session start |
| Job description every time | YES | Full job description sent with every Gemini call |
| Previous scores/feedback | NO | Evaluation data not fed back to Gemini |

### Context Growth

The prompt grows linearly with each Q&A pair. For a 1-hour interview with ~20 questions, the prompt includes:
- Job description (static, ~500-2000 chars)
- 20 Q&A pairs (growing with each submission)
- Current question + answer
- Prompt instructions (static, ~1500 chars)

This could reach significant token counts in long interviews. No truncation or summarization is implemented.

---

## 37. AI COST / TOKEN CONSIDERATIONS

### IMPLEMENTED

| Aspect | Detail |
|---|---|
| **Gemini calls per interview** | N+1 (N answer evaluations + 1 final report) |
| **Prompt includes full job description** | Yes, every time |
| **Prompt includes full interview history** | Yes, growing with each question |
| **TTS calls per interview** | N+1 (one per question, including intro and outro) |
| **Temperature** | 0.4 for questions, 0.2 for report |

### POTENTIAL OPTIMIZATION (Not Implemented)

| Optimization | Status |
|---|---|
| Summarize interview history | NOT IMPLEMENTED |
| Cache job description embedding | NOT IMPLEMENTED |
| Truncate older Q&A pairs | NOT IMPLEMENTED |
| Batch multiple operations in one Gemini call | NOT IMPLEMENTED |
| Cache TTS audio in backend | NOT IMPLEMENTED (frontend IndexedDB cache is dev-only) |
| Token counting/limiting | NOT IMPLEMENTED |

---

## 38. PERFORMANCE

### IMPLEMENTED Techniques

| Technique | Implementation |
|---|---|
| **Asynchronous AI calls** | YES — `async/await` throughout, non-blocking |
| **Database transactions** | YES — for question insert + session update |
| **Cached TTS** | PARTIAL — IndexedDB cache in frontend, but dev-only |
| **Question persistence** | YES — all questions stored in MySQL |
| **API response reuse** | NO — each answer submission triggers fresh Gemini call |
| **Parallel processing** | NO — sequential: answer save → Gemini → question save |
| **Retry with backoff** | YES — `generateWithRetry()` for Gemini calls |
| **Connection pooling** | YES — Fastify MySQL plugin with promise pool |

### NOT IMPLEMENTED

- Question pre-generation
- Response streaming from Gemini
- Gemini request caching for identical contexts
- Batch question generation
- WebSocket push for questions (uses polling-style HTTP request/response)

---

## 39. SECURITY

### Verified Controls

| Control | Implementation |
|---|---|
| **Candidate authentication** | JWT Bearer token verified via `authenticateCandidate` middleware |
| **Session ownership** | All queries include `candidate_id` check |
| **Job ownership** | Indirect — session is tied to invitation which is tied to job |
| **API authorization** | Every endpoint uses `preHandler: [app.authenticateCandidate]` |
| **Input validation** | `transcript` required + trimmed, `durationSeconds` validated as finite number, `questionUniqueId` required |
| **Prompt data exposure** | Candidate answers sent to Gemini — no PII redaction |
| **Environment variable usage** | `GEMINI_API_KEY`, `GEMINI_MODEL` via `@fastify/env` schema validation |
| **API key protection** | Server-side only, never exposed to frontend |
| **Score/feedback hidden** | Prompt explicitly instructs "Do not reveal scores or evaluation details to the candidate" |
| **Answer durability** | Answer saved BEFORE Gemini call — not lost on AI failure |

---

## 40. ERROR / EDGE CASES

| Edge Case | Actual Handling |
|---|---|
| **Candidate submits empty answer** | Rejected: `if (!transcript?.trim())` → 400 error |
| **Candidate submits very short answer** | Accepted — no minimum length check; Gemini evaluates quality |
| **Gemini unavailable** | Retry 3x with backoff; if all fail → 503 "Your answer was saved, but we could not generate the next question" |
| **Invalid generated question** | `validateGeminiResponse()` throws → 503 error |
| **Session expires during generation** | Not checked during Gemini call; `expireInterviewIfNeeded()` only called at start of `submitAnswer()` |
| **Duplicate answer** | Checked: `SELECT id FROM interview_answers WHERE session_id = ? AND question_id = ?` → 409 Conflict |
| **Question generation timeout** | No explicit timeout configured on Gemini SDK call |
| **Candidate refresh** | Resume logic: finds existing session, returns last question by `sequence_no DESC LIMIT 1` |
| **Candidate resumes** | Session restored with last question; TTS regenerated on-demand |
| **Database failure** | Transaction rollback for question insert + session update |
| **Gemini returns non-JSON** | `JSON.parse` fails → caught → logged → 503 error |
| **Gemini returns empty response** | Checked: `if (!text) throw new Error("Gemini returned an empty response")` |
| **Concurrent answer submission** | No locking mechanism; duplicate check prevents double-insert of same question answer |

---

## 41. AI QUESTION GENERATION DATA FLOW

### Final Verified Diagram

```
Candidate
   │
   ▼
Answer Transcript (speech-to-text via ElevenLabs STT)
   │
   ▼
Answer Submission API (POST /api/candidate/interview/session/:id/answer)
   │
   ▼
Interview Service (candidateInterview.service.js → submitAnswer)
   │
   ├─ Validate session ownership, question existence, no duplicate
   ├─ INSERT answer into interview_answers
   │
   ▼
Interview Context Built:
   ├─ Job: {title, description, experience_min, experience_max}
   ├─ Current question text
   ├─ Current answer transcript
   ├─ Previous Q&A history (all pairs)
   └─ Remaining interview seconds
   │
   ▼
Prompt Builder (gemini.service.js → evaluateAnswer)
   │
   ▼
Gemini API (ai.models.generateContent)
   │  Model: GEMINI_MODEL env var
   │  Temperature: 0.4
   │  responseMimeType: application/json
   │  Retry: 3x with exponential backoff
   │
   ▼
Generated Response:
   {
     evaluation: {score, quality, feedback},
     nextAction: "follow_up" | "new_topic",
     difficulty: "easy" | "medium" | "hard",
     nextQuestion: "..."
   }
   │
   ▼
Parser / Validator (JSON.parse → validateGeminiResponse)
   │
   ▼
UPDATE interview_answers (score, quality, ai_feedback)
   │
   ▼
If NOT finished:
   BEGIN TRANSACTION
     INSERT interview_questions (type="technical", text, difficulty, ai_action)
     UPDATE interview_sessions (counters)
   COMMIT
   │
If finished:
   INSERT interview_questions (type="outro", is_final=1) [NO TRANSACTION]
   UPDATE interview_sessions
   │
   ▼
API Response → {completed, session, question, outro, answer}
   │
   ▼
Frontend (useInterviewFlow → submitRecordedAnswer)
   ├─ setCurrentQuestion(data.question)
   └─ useEffect → playCurrentQuestion()
   │
   ▼
TTS (ElevenLabs → audio/mpeg → IndexedDB cache in dev)
   │
   ▼
Candidate hears/sees next question
   │
   ▼
(Repeat cycle)
```

---

## 42. QUESTION GENERATION STATE MACHINE

```
START
  │
  ▼
INITIAL QUESTION (template, type="introduction", seq=1)
  │
  ▼
WAIT FOR ANSWER (candidate listens, then records)
  │
  ▼
SUBMIT ANSWER (POST /answer)
  │
  ├─ Validate + save answer
  ├─ Check completion conditions
  │
  ├─ [NOT FINISHED] ──────────────────────────┐
  │                                            │
  │  GENERATE NEXT QUESTION (Gemini)           │
  │    │                                       │
  │    ▼                                       │
  │  STORE QUESTION (INSERT, type="technical") │
  │    │                                       │
  │    ▼                                       │
  │  PLAY QUESTION (TTS)                       │
  │    │                                       │
  │    ▼                                       │
  │  WAIT FOR ANSWER ──────────────────────────┘
  │
  └─ [FINISHED] ───────────────────────────────┐
                                               │
     GENERATE OUTRO (template, type="outro")    │
       │                                        │
       ▼                                        │
     STORE OUTRO (INSERT, is_final=1)           │
       │                                        │
       ▼                                        │
     PLAY OUTRO (TTS)                           │
       │                                        │
       ▼                                        │
     ON AUDIO ENDED                             │
       │                                        │
       ▼                                        │
     COMPLETE INTERVIEW (POST /complete)        │
       │                                        │
       ▼                                        │
     GENERATE REPORT (Gemini)                   │
       │                                        │
       ▼                                        │
     STORE REPORT (INSERT interview_results)    │
       │                                        │
       ▼                                        │
     UPDATE SESSION (status="completed")        │
       │                                        │
       ▼                                        │
     REDIRECT TO THANK-YOU                      │
       │                                        │
       ▼                                        │
     COMPLETE
```

---

## 43. QUESTION / ANSWER RELATIONSHIP

### Entity Relationships

```
interview_sessions (1)
       │
       ├── (1:N) ── interview_questions (N)
       │                │
       │                └── (1:1) ── interview_answers (0..1)
       │
       └── (1:1) ── interview_results (0..1)
```

### Key Relationships

| Relationship | Detail |
|---|---|
| `interview_questions.session_id` → `interview_sessions.id` | Each question belongs to one session |
| `interview_answers.question_id` → `interview_questions.id` | Each answer references one question |
| `interview_answers.session_id` → `interview_sessions.id` | Each answer belongs to one session |
| `interview_questions.sequence_no` | Orders questions within a session (1, 2, 3...) |
| `interview_questions.unique_id` | Public identifier used in API calls (format: `QUE_{timestamp}`) |
| `interview_answers.unique_id` | Public identifier (format: `ANS_{timestamp}`) |

### Query Pattern

To get full interview history with Q&A pairs:
```sql
SELECT iq.sequence_no, iq.question_text, ia.transcript
FROM interview_answers ia
INNER JOIN interview_questions iq ON iq.id = ia.question_id
WHERE ia.session_id = ?
ORDER BY iq.sequence_no ASC
```

---

## 44. AI GENERATION VS STATIC GENERATION

| Question | Generation Method | AI Used? | Dynamic? |
|---|---|---|---|
| **Initial (introduction)** | Template (`getInitialQuestion()`) | NO | Partially — candidate name and job title interpolated |
| **Next question (all subsequent)** | Gemini AI (`evaluateAnswer()`) | YES | YES — based on job, history, answer quality |
| **Follow-up** | Gemini AI (via `nextAction: "follow_up"`) | YES | YES — based on interesting points in answer |
| **Outro (closing)** | Template (hardcoded string) | NO | Partially — candidate first name interpolated |

### Academic Significance

This hybrid approach is notable:
1. **Template questions** bookend the interview (intro + outro) for reliability
2. **AI-generated questions** form the core assessment, providing dynamic, context-aware questioning
3. The system does not risk AI hallucination on the critical first impression or the closing message
4. All substantive assessment questions are AI-generated, making each interview unique

---

## 45. VERIFIED AI FEATURES

1. **LLM-based dynamic question generation** — Source: `gemini.service.js` `evaluateAnswer()`. Uses Google Gemini to generate context-aware interview questions based on job requirements and candidate responses.

2. **Prompt engineering with structured output** — Source: `gemini.service.js` lines 47–182. Comprehensive prompt with system role, evaluation criteria, difficulty rules, and strict JSON output format.

3. **Context-aware questioning** — Source: `gemini.service.js` lines 33–45. Full interview history (all previous Q&A pairs) sent to Gemini for contextual question generation.

4. **Adaptive difficulty** — Source: `gemini.service.js` lines 134–138. Gemini adjusts difficulty (easy/medium/hard) based on candidate answer quality.

5. **Follow-up question branching** — Source: `gemini.service.js` lines 140–149. Gemini decides between `follow_up` (deeper exploration) and `new_topic` (move to another skill area).

6. **Structured AI output validation** — Source: `gemini.service.js` lines 335–371. Custom `validateGeminiResponse()` function validates all fields, types, and enum values.

7. **Retry logic with exponential backoff** — Source: `helper.utils.js` lines 4–58. `generateWithRetry()` handles transient API failures with configurable retries.

8. **Answer durability over AI availability** — Source: `candidateInterview.service.js` lines 698–718. Answer saved BEFORE Gemini call; not lost if AI fails.

9. **AI evaluation storage** — Source: `candidateInterview.service.js` lines 839–854. Gemini's score, quality rating, and feedback persisted in `interview_answers`.

10. **Session-aware generation** — Source: `candidateInterview.service.js` lines 726–729. Remaining interview time passed to Gemini for time-aware question pacing.

11. **AI + database transactional consistency** — Source: `candidateInterview.service.js` lines 962–1017. Question insert and session counter update wrapped in transaction.

12. **TTS integration for question delivery** — Source: `elevenLabs.service.js`. AI-generated questions converted to speech for spoken interview experience.

13. **Development/production mode separation** — Source: `candidateInterview.service.js` lines 769–787. Dev mode caps at 3 questions for testing; production is purely time-boxed.

14. **Duplicate answer prevention** — Source: `candidateInterview.service.js` lines 676–692. Database check prevents re-submission of answer to same question.

15. **Session resume with question restoration** — Source: `candidateInterview.service.js` lines 268–334. Interrupted interviews resume from last question.

---

## 46. NOT IMPLEMENTED / NOT VERIFIED

| Feature | Status |
|---|---|
| Advanced adaptive difficulty (score-based progression model) | NOT IMPLEMENTED — previous scores not fed back to AI |
| Full interview-history reasoning with scores | NOT IMPLEMENTED — only raw Q&A text sent, not evaluations |
| Duplicate semantic question detection | NOT IMPLEMENTED — relies solely on Gemini prompt instruction |
| AI-generated follow-up branching with distinct question types | NOT IMPLEMENTED — all AI questions stored as type "technical" |
| Multi-model fallback (e.g., fallback to Claude if Gemini fails) | NOT IMPLEMENTED |
| Question pre-generation / caching | NOT IMPLEMENTED |
| Token counting or context window management | NOT IMPLEMENTED |
| Backend TTS caching (tts_url column unused) | NOT IMPLEMENTED — columns exist but never written |
| Minimum question enforcement in production | NOT IMPLEMENTED — `minimum_questions` stored but never checked |
| Real-time question streaming via WebSocket | NOT IMPLEMENTED — uses HTTP request/response |
| Candidate profile data sent to AI | NOT IMPLEMENTED — only job data and Q&A history |
| Question type diversity (behavioural, situational) | NOT IMPLEMENTED — all AI questions hardcoded as "technical" |
| Outro question AI generation | NOT IMPLEMENTED — outro is hardcoded template |
| Initial question AI generation | NOT IMPLEMENTED — introduction is hardcoded template |

---

## 47. BUGS / INCONSISTENCIES

| Issue | Source | Impact | Severity |
|---|---|---|---|
| **Outro insert lacks transaction** | `candidateInterview.service.js` lines 874–908 | If session UPDATE fails after outro INSERT, question exists but session counters are inconsistent | Medium |
| **question_type always "technical"** | `candidateInterview.service.js` line 986 | `ai_action` tracks follow_up vs new_topic, but `question_type` column is not semantically accurate | Low |
| **tts_url/tts_public_id never written** | `candidateInterview.service.js` — columns queried but never populated | Dead columns in schema; TTS regenerated on every request in production | Low |
| **minimum_questions never enforced** | `candidateInterview.service.js` line 339 vs lines 764–787 | Field stored as 6 but completion logic ignores it in production | Medium |
| **No timeout on Gemini call** | `gemini.service.js` line 184 | Long-running AI call could block answer submission indefinitely | Medium |
| **Session expiry not checked during Gemini call** | `candidateInterview.service.js` — `expireInterviewIfNeeded` only at start | Session could expire while waiting for Gemini response | Low |
| **Timestamp-based IDs could collide** | `candidateInterview.service.js` lines 346, 399, 698 | `Date.now()` could produce same value if called in same millisecond | Very Low |
| **Dev question cap hardcoded** | `candidateInterview.service.js` line 773 | `DEV_MAX_QUESTIONS = 3` is inline magic number, not configurable | Low |

---

## 48. REPORT-WORTHY TECHNICAL POINTS

For an MCA academic report, the following verified technical points are significant:

1. **LLM-based dynamic question generation** — Integration of Google Gemini for real-time, context-aware interview question generation, demonstrating practical application of large language models in assessment systems.

2. **Prompt engineering** — Well-structured prompt design with system role definition, evaluation criteria, difficulty rules, question selection logic, and strict JSON output formatting — a complete case study in production prompt engineering.

3. **Context-aware questioning** — The system maintains full interview history and feeds it to the AI model, enabling questions that build on previous responses — demonstrating stateful AI interaction patterns.

4. **Structured AI output with validation** — Custom validation layer ensures AI-generated content meets application requirements before database persistence — a critical pattern for LLM integration.

5. **Hybrid question generation** — Strategic use of templates for introduction/outro (reliability) combined with AI for assessment questions (adaptability) — a pragmatic architectural decision.

6. **Answer durability pattern** — Candidate answers persisted before AI processing, ensuring data is never lost if the AI service fails — important for user trust.

7. **Retry logic with exponential backoff** — Robust handling of transient AI service failures with configurable retry policies.

8. **Transactional consistency** — Question insertion and session state updates wrapped in database transactions for data integrity.

9. **TTS integration** — AI-generated text questions converted to speech via ElevenLabs, creating a natural spoken interview experience.

10. **Session state machine** — Well-defined interview lifecycle with states (in_progress, expired, completed) and resume capability.

11. **Development/production mode separation** — Environment-aware logic that caps questions in development for testing while allowing time-boxed production interviews.

12. **Adaptive difficulty** — AI adjusts question difficulty based on candidate performance, demonstrating basic adaptive testing principles.

---

## 49. PERFORMANCE & SCALABILITY ANALYSIS

### IMPLEMENTED

| Aspect | Detail |
|---|---|
| **Async I/O** | All Gemini calls and database operations are async |
| **Connection pooling** | MySQL connection pool via `@fastify/mysql` |
| **Retry with backoff** | Reduces impact of transient Gemini failures |
| **Database transactions** | Atomic operations for data consistency |

### POTENTIAL IMPROVEMENT

| Concern | Detail |
|---|---|
| **Gemini API dependency** | Every question requires a synchronous Gemini call; API outage blocks all interviews |
| **Number of AI calls per interview** | N+1 calls (N evaluations + 1 report); 20-question interview = 21 Gemini calls |
| **Prompt size growth** | Full history sent each time; 20 Q&A pairs could reach significant token counts |
| **Database growth** | Each interview generates N questions + N answers + 1 report; linear growth per interview |
| **Concurrent interviews** | Each active interview consumes a Gemini API slot; rate limits may apply |
| **API latency** | Gemini response time adds to each question cycle; candidate waits for AI |
| **TTS dependency** | ElevenLabs call per question; no backend caching in production |
| **No horizontal scaling** | Session state in MySQL; no distributed caching layer |

---

## 50. LIMITATIONS

1. **Single AI provider dependency** — System depends entirely on Google Gemini; no fallback to alternative models.

2. **No semantic duplicate detection** — Relies on Gemini prompt instruction to avoid repeating questions; no programmatic enforcement.

3. **Question type not utilized** — Database schema supports multiple question types but implementation hardcodes all AI questions as "technical".

4. **Previous evaluations not leveraged** — AI scores and feedback are stored but not fed back into subsequent question generation, limiting true adaptivity.

5. **No token/cost management** — No token counting, context window monitoring, or cost optimization.

6. **Production TTS not cached** — Every question playback triggers a fresh ElevenLabs API call in production.

7. **Outro insert not transactional** — Potential inconsistency between outro question and session state.

8. **Minimum questions not enforced** — The `minimum_questions` field is stored but never used in completion logic.

9. **No question pre-generation** — Each question generated synchronously after answer submission; candidate waits for AI.

10. **Timestamp-based IDs** — `Date.now()` for unique IDs could theoretically collide under high concurrency.

---

## 51. FIGURE / SCREENSHOT RECOMMENDATIONS

| Figure | Screenshot | Academic Value |
|---|---|---|
| 1 | Interview question screen (QuestionCard with question text) | Shows AI-generated question delivery |
| 2 | AI speaking state (audio playing indicator) | Demonstrates TTS integration |
| 3 | Candidate recording state (transcript + timer) | Shows interactive answer collection |
| 4 | Next generated question after answer | Demonstrates dynamic question generation cycle |
| 5 | Interview completion/outro screen | Shows interview lifecycle completion |
| 6 | System architecture diagram (Section 2) | Overall AI integration architecture |
| 7 | Question generation flow diagram (Section 9) | Prompt → Gemini → Response → Storage flow |
| 8 | State machine diagram (Section 42) | Interview lifecycle states |
| 9 | Database ER diagram (Section 43) | Question/answer/session relationships |
| 10 | Data flow diagram (Section 41) | End-to-end data flow |

---

## 52. SOURCE CODE REFERENCE INDEX

### FRONTEND

| Component / Service | File Path | Function | Responsibility |
|---|---|---|---|
| useInterviewFlow | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterviewFlow.ts` | `useInterviewFlow()` | Orchestrates interview, audio, recording, answer submission |
| useInterview | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useInterview.ts` | `useInterview()` | Session creation, question state, camera, timer |
| useQuestionAudio | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/hooks/useQuestionAudio.ts` | `useQuestionAudio()` | TTS fetching, caching, playback control |
| QuestionCard | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/components/QuestionCard.tsx` | `QuestionCard` | Question display with state-aware UI |
| Record Page | `apps/frontend/src/app/(interview)/candidate/interviews/[unique_id]/record/page.tsx` | `Record` | Main interview page composition |
| API Service | `apps/frontend/src/services/candidateInterview.ts` | RTK Query endpoints | API client for all interview operations |
| Types | `apps/frontend/src/types/candidate-interview.ts` | Type definitions | `InterviewQuestion`, `SubmitAnswerResponse`, etc. |
| Audio Cache | `apps/frontend/src/utils/audio-cache.ts` | `getCachedAudio()`, `saveCachedAudio()` | IndexedDB audio caching (dev only) |

### BACKEND

| Component / Service | File Path | Function | Responsibility |
|---|---|---|---|
| Candidate Interview Routes | `apps/backend/routes/candidateInterview.routes.js` | Route definitions | API endpoint registration with auth middleware |
| Candidate Interview Controller | `apps/backend/controllers/candidateInterview.controller.js` | `startInterview()`, `submitAnswer()`, `getQuestionAudio()`, `completeInterview()` | HTTP request handling |
| Candidate Interview Service | `apps/backend/services/candidateInterview.service.js` | `startInterview()`, `submitAnswer()`, `getQuestionAudio()`, `completeInterview()`, `expireInterviewIfNeeded()` | Core business logic |
| Gemini Service | `apps/backend/services/gemini.service.js` | `evaluateAnswer()`, `generateInterviewResult()`, `validateGeminiResponse()`, `validateInterviewResult()` | AI integration |
| ElevenLabs Service | `apps/backend/services/elevenLabs.service.js` | `textToSpeech()`, `createRealtimeSTTToken()` | TTS and STT integration |
| Helper Utils | `apps/backend/utils/helper.utils.js` | `generateWithRetry()`, `getInitialQuestion()`, `sleep()` | Retry logic, initial question template |
| Job Utils | `apps/backend/utils/job.utils.js` | `generateSafeUniqueID()` | ID generation utility |
| Env Plugin | `apps/backend/plugins/env.plugin.js` | Environment schema | `GEMINI_API_KEY`, `GEMINI_MODEL` validation |
| DB Plugin | `apps/backend/plugins/db.plugin.js` | MySQL connection | Database connection pool + transaction helper |
| Middleware | `apps/backend/plugins/middleware.js` | `authenticateCandidate` | JWT authentication for all interview endpoints |
| Services Index | `apps/backend/services/index.js` | Service registration | Decorates Fastify app with all services |

---

## 53. VERIFIED ACADEMIC DESCRIPTION

### AI Question Generation Module — Technical Description

The AI Interview Builder implements a hybrid question generation system for conducting automated job interviews. The module combines template-based questions for interview bookends (introduction and closing) with Google Gemini-powered dynamic question generation for the core assessment phase.

**Initial Question Production:** When a candidate starts an interview, the system creates an interview session record and generates the first question using a JavaScript template function (`getInitialQuestion()`). This template interpolates the candidate's first name and the job title into a predefined introduction prompt. No AI is involved in this step. The question is stored in the `interview_questions` table with `question_type = "introduction"`, `sequence_no = 1`, and `ai_action = "initial"`.

**Answer-Triggered Question Generation:** After the candidate submits an answer (captured via ElevenLabs speech-to-text), the `submitAnswer()` service method executes a multi-step pipeline:

1. The answer transcript is persisted to `interview_answers` before any AI processing, ensuring data durability.
2. The complete interview history is assembled — all previous question-answer pairs are retrieved from the database, ordered by sequence number.
3. Completion conditions are evaluated: in development mode, the interview ends after 3 answered questions or when time expires; in production, only time expiry triggers completion.
4. If continuing, the Gemini service's `evaluateAnswer()` method is invoked.

**Gemini Integration:** The system uses the `@google/genai` SDK (v2.15.0) to communicate with Google's Gemini model. The model identifier is configured via the `GEMINI_MODEL` environment variable. API calls are wrapped in a `generateWithRetry()` utility that implements exponential backoff (base delay 1000ms, doubling each attempt, maximum 3 retries) for retryable HTTP status codes (429, 500, 502, 503, 504).

**Prompt Construction:** The prompt is a comprehensive text block containing:
- System role definition ("AI technical interviewer conducting a professional job interview")
- Job context (title, description, experience range)
- Complete previous interview history (all Q&A pairs)
- The current question and candidate's answer
- Remaining interview time in seconds
- Evaluation criteria (correctness, relevance, technical depth, clarity, practical understanding, communication quality)
- Difficulty adjustment rules (weak answer → easy, reasonable → medium, strong → hard)
- Question selection logic (follow_up for deeper exploration, new_topic for moving to another skill)
- Strict JSON output format specification

The model is configured with temperature 0.4 and `responseMimeType: "application/json"` to encourage structured output.

**Response Validation:** The Gemini response is parsed via `JSON.parse()` and validated through a custom `validateGeminiResponse()` function that checks: object type, presence of evaluation object, score range (1-10), quality enum (poor/average/good/excellent), nextAction enum (follow_up/new_topic), difficulty enum (easy/medium/hard), and non-empty nextQuestion string. Any validation failure throws an error, which propagates to the frontend as a 503 status with a user-friendly message.

**Question Storage:** Validated AI-generated questions are inserted into `interview_questions` with `question_type = "technical"` (hardcoded), the AI-generated question text, the AI-determined difficulty, and the AI-determined action (`follow_up` or `new_topic`). This insert is wrapped in a database transaction along with the session counter update (`total_answered++`, `total_questions++`), ensuring atomicity.

**Question Delivery:** The new question is returned in the API response. The frontend's `useInterviewFlow` hook updates the `currentQuestion` state, which triggers a `useEffect` that calls `playCurrentQuestion()`. This invokes the ElevenLabs text-to-speech API (`eleven_flash_v2_5` model, MP3 output) to convert the question text to audio. In development mode, the audio blob is cached in IndexedDB for reuse. The `QuestionCard` component renders the question text alongside state-aware UI controls (listening, recording, submitting states).

**Session State Control:** The interview lifecycle is managed through session status values (`in_progress`, `expired`, `completed`). Completion is determined by time expiry in production, or a 3-question cap in development. When the interview finishes, a template-based outro question is generated and stored. After the outro audio plays, the `completeInterview()` method is called, which invokes Gemini's `generateInterviewResult()` to produce a final hiring report with overall scores, strengths, weaknesses, and a recommendation.

---

## 54. FINAL END-TO-END SEQUENCE DIAGRAM

```
Candidate    Frontend       Fastify        Interview      AI/Gemini      MySQL         TTS
   │            │              │            Service         │              │            │
   │            │              │              │              │              │            │
   │  Start     │              │              │              │              │            │
   │───────────>│              │              │              │              │            │
   │            │              │              │              │              │            │
   │            │ POST /start  │              │              │              │            │
   │            │─────────────>│              │              │              │            │
   │            │              │ startInterview()            │              │            │
   │            │              │─────────────>│              │              │            │
   │            │              │              │ BEGIN TRANSACTION           │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ INSERT session              │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ getInitialQuestion() [TEMPLATE]         │
   │            │              │              │ INSERT question (intro)     │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ COMMIT                      │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │<────── {session, question}  │            │
   │            │<────── {data}│              │              │              │            │
   │            │              │              │              │              │            │
   │  setCurrentQuestion()     │              │              │              │            │
   │<───────────│              │              │              │              │            │
   │            │              │              │              │              │            │
   │            │ GET /audio   │              │              │              │            │
   │            │─────────────>│              │              │              │            │
   │            │              │ getQuestionAudio()         │              │            │
   │            │              │─────────────>│              │              │            │
   │            │              │              │ SELECT question             │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │              │              │ textToSpeech()
   │            │              │              │──────────────────────────────────────────>│
   │            │              │              │<──────────────────────────────────── audio│
   │            │<── audio/mpeg│              │              │              │            │
   │            │              │              │              │              │            │
   │  Hears Q1  │              │              │              │              │            │
   │<───────────│              │              │              │              │            │
   │            │              │              │              │              │            │
   │  Answers   │              │              │              │              │            │
   │───────────>│              │              │              │              │            │
   │            │              │              │              │              │            │
   │            │ POST /answer │              │              │              │            │
   │            │─────────────>│              │              │              │            │
   │            │              │ submitAnswer()              │              │            │
   │            │              │─────────────>│              │              │            │
   │            │              │              │ Validate session+question   │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ INSERT answer               │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ SELECT history              │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ Check completion            │            │
   │            │              │              │              │              │            │
   │            │              │              │ evaluateAnswer({job, Q, A, history, time})│
   │            │              │              │─────────────>│              │            │
   │            │              │              │              │ generateContent(prompt)    │
   │            │              │              │              │─────────────>│ (Gemini API)│
   │            │              │              │              │<── {eval, nextQ}           │
   │            │              │              │<── result    │              │            │
   │            │              │              │              │              │            │
   │            │              │              │ UPDATE answer (score)       │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │              │              │            │
   │            │              │              │ BEGIN TRANSACTION           │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ INSERT question (technical) │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ UPDATE session counters     │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ COMMIT                      │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │              │              │            │
   │            │<── {question}│              │              │              │            │
   │            │              │              │              │              │            │
   │  setCurrentQuestion(Q2)   │              │              │              │            │
   │<───────────│              │              │              │              │            │
   │            │              │              │              │              │            │
   │            │ GET /audio   │              │              │              │            │
   │            │─────────────>│              │              │              │ textToSpeech()
   │            │              │              │──────────────────────────────────────────>│
   │            │<── audio/mpeg│              │              │              │            │
   │            │              │              │              │              │            │
   │  Hears Q2  │              │              │              │              │            │
   │<───────────│              │              │              │              │            │
   │            │              │              │              │              │            │
   │  ... (repeat cycle for Q2, Q3, ... QN)  │              │              │            │
   │            │              │              │              │              │            │
   │  Answers QN│              │              │              │              │            │
   │───────────>│              │              │              │              │            │
   │            │ POST /answer │              │              │              │            │
   │            │─────────────>│              │              │              │            │
   │            │              │ submitAnswer()              │              │            │
   │            │              │─────────────>│              │              │            │
   │            │              │              │ shouldFinish = true         │            │
   │            │              │              │ Generate outro (TEMPLATE)   │            │
   │            │              │              │ INSERT question (outro)     │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ UPDATE session              │            │
   │            │              │              │─────────────────────────────>│            │
   │            │<── {completed:true, outro}  │              │              │            │
   │            │              │              │              │              │            │
   │  setCurrentQuestion(outro)│              │              │              │            │
   │<───────────│              │              │              │              │            │
   │            │              │              │              │              │            │
   │            │ GET /audio   │              │              │              │ textToSpeech()
   │            │─────────────>│              │              │──────────────────────────>│
   │            │<── audio/mpeg│              │              │              │            │
   │            │              │              │              │              │            │
   │  Hears outro              │              │              │              │            │
   │<───────────│              │              │              │              │            │
   │            │              │              │              │              │            │
   │            │ onAudioEnded │              │              │              │            │
   │            │ (type=outro) │              │              │              │            │
   │            │              │              │              │              │            │
   │            │ POST /complete│             │              │              │            │
   │            │─────────────>│              │              │              │            │
   │            │              │ completeInterview()         │              │            │
   │            │              │─────────────>│              │              │            │
   │            │              │              │ SELECT full history         │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ generateInterviewResult()   │            │
   │            │              │              │─────────────>│              │            │
   │            │              │              │              │ generateContent(prompt)    │
   │            │              │              │              │─────────────>│ (Gemini API)│
   │            │              │              │              │<── report    │            │
   │            │              │              │<── report    │              │            │
   │            │              │              │              │              │            │
   │            │              │              │ BEGIN TRANSACTION           │            │
   │            │              │              │─────────────────────────────>│            │
   │            │              │              │ INSERT interview_results    │            │
   │            │              │              │ UPDATE session (completed)  │            │
   │            │              │              │ UPDATE invitation           │            │
   │            │              │              │ COMMIT                      │            │
   │            │              │              │─────────────────────────────>│            │
   │            │<── {success} │              │              │              │            │
   │            │              │              │              │              │            │
   │  Redirect to thank-you    │              │              │              │            │
   │<───────────│              │              │              │              │            │
```

---

**END OF ANALYSIS**

*Document generated from actual repository source code. No functionality was invented. All claims are traceable to specific files and line numbers in the codebase.*
