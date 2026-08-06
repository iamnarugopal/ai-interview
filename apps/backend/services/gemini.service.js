import { GoogleGenAI } from "@google/genai";
import { generateWithRetry } from "../utils/helper.utils.js";

export default function geminiService(app) {
  const ai = new GoogleGenAI({
    apiKey: app.config.GEMINI_API_KEY,
  });

  const service = {
    /**
     * Evaluate candidate answer and generate the next interview question.
     */
    evaluateAnswer: async ({
      job,
      question,
      answer,
      previousQuestions = [],
      remainingSeconds = null,
    }) => {
      if (!question?.trim()) {
        const error = new Error("Question is required");
        error.statusCode = 400;
        throw error;
      }

      if (!answer?.trim()) {
        const error = new Error("Candidate answer is required");
        error.statusCode = 400;
        throw error;
      }

      try {
        const interviewHistory = previousQuestions.length
          ? previousQuestions
              .map(
                (item, index) => `
Question ${index + 1}:
${item.question}

Candidate Answer:
${item.answer}
`,
              )
              .join("\n")
          : "No previous interview questions.";

        const prompt = `
You are an AI technical interviewer conducting a professional job interview.

Your job is to:

1. Evaluate the candidate's latest answer.
2. Decide whether to ask a follow-up question or move to another topic.
3. Generate exactly ONE next interview question.
4. Adjust difficulty based on the candidate's performance.
5. Avoid repeating questions already asked.
6. Keep the interview relevant to the job.
7. Ask natural, conversational interview questions.
8. Do not reveal scores or evaluation details to the candidate.

--------------------------------
JOB INFORMATION
--------------------------------

Job Title:
${job?.title || "Not provided"}

Job Description:
${job?.description || "Not provided"}

Experience Required:
${job?.experience_min ?? "Not provided"} - ${
          job?.experience_max ?? "Not provided"
        } years

Job Tags / Skills:
${formatSkills(job?.job_tags)}

--------------------------------
PREVIOUS INTERVIEW HISTORY
--------------------------------

${interviewHistory}

--------------------------------
CURRENT QUESTION
--------------------------------

${question}

--------------------------------
CANDIDATE ANSWER
--------------------------------

${answer}

--------------------------------
INTERVIEW TIME
--------------------------------

Remaining Seconds:
${remainingSeconds ?? "Not provided"}

--------------------------------
EVALUATION RULES
--------------------------------

Evaluate the candidate's answer based on:

- correctness
- relevance
- technical depth
- clarity
- practical understanding
- communication quality

Score the answer from 1 to 10.

quality must be one of:

"poor"
"average"
"good"
"excellent"

nextAction must be one of:

"follow_up"
"new_topic"

difficulty must be one of:

"easy"
"medium"
"hard"

Difficulty rules:

- Weak or incomplete answer → easy
- Reasonable answer → medium
- Strong and detailed answer → hard

Question selection rules:

If the candidate mentioned something interesting that deserves deeper exploration,
use:

"follow_up"

Otherwise move to another relevant skill/topic using:

"new_topic"

The next question should:

- be concise
- contain only one main question
- be suitable for a spoken interview
- not repeat an earlier question
- be related to the candidate's previous response or the job requirements
- avoid unnecessarily long explanations before the question

--------------------------------
RESPONSE FORMAT
--------------------------------

Return ONLY valid JSON.

Do not use markdown.
Do not use code blocks.
Do not include any text before or after the JSON.

Use exactly this structure:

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
`;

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
          3,
        );

        const text = response.text;

        if (!text) {
          throw new Error("Gemini returned an empty response");
        }

        let result;

        try {
          result = JSON.parse(text);
        } catch (error) {
          app.log.error(
            {
              response: text,
              error,
            },
            "Failed to parse Gemini response",
          );

          throw new Error("Invalid response received from Gemini");
        }

        validateGeminiResponse(result);

        return result;
      } catch (error) {
        app.log.error(error, "Gemini interview evaluation error");

        throw error;
      }
    },

    generateInterviewResult: async ({ job, interviewHistory }) => {
      try {
        const prompt = `
You are a senior technical interviewer.

The interview has finished.

Analyze the candidate's complete interview performance and return a hiring report.

--------------------------------
JOB
--------------------------------

Title:
${job.title}

Description:
${job.description}

Required Skills:
${formatSkills(job.job_tags)}

Experience:
${job.experience_min} - ${job.experience_max} years

--------------------------------
INTERVIEW
--------------------------------

${interviewHistory
  .map(
    (item, index) => `
Question ${index + 1}
${item.question}

Candidate Answer:
${item.answer}

Answer Score:
${item.score}/10

Answer Quality:
${item.quality}
`,
  )
  .join("\n")}

--------------------------------
RETURN ONLY JSON

{
  "overall_score":8.5,
  "technical_score":8,
  "communication_score":8,
  "relevance_score":9,
  "strengths":"Short paragraph",
  "weaknesses":"Short paragraph",
  "summary":"Short paragraph",
  "recommendation":"hire"
}

Recommendation must be exactly one of:

strong_hire
hire
consider
no_hire
`;

        const response = await generateWithRetry(
          ai,
          {
            model: app.config.GEMINI_MODEL,
            contents: prompt,
            config: {
              temperature: 0.2,
              responseMimeType: "application/json",
            },
          },
          app,
          3,
        );

        const text = response.text;

        if (!text) {
          throw new Error("Gemini returned an empty response");
        }

        const result = JSON.parse(text);

        validateInterviewResult(result);

        return result;
      } catch (error) {
        app.log.error(error, "Interview report generation failed");
        throw error;
      }
    },
  };

  return service;
}

/**
 * Convert job tags into prompt-friendly text.
 */
function formatSkills(jobTags) {
  if (!jobTags) {
    return "Not provided";
  }

  if (Array.isArray(jobTags)) {
    if (!jobTags.length) {
      return "Not provided";
    }

    return jobTags
      .map((tag) => {
        if (typeof tag === "string") {
          return tag;
        }

        return tag?.name || tag?.title || tag?.label || "";
      })
      .filter(Boolean)
      .join(", ");
  }

  if (typeof jobTags === "string") {
    return jobTags;
  }

  return "Not provided";
}

/**
 * Make sure Gemini returned the structure our backend expects.
 */
function validateGeminiResponse(result) {
  if (!result || typeof result !== "object") {
    throw new Error("Invalid Gemini response");
  }

  if (!result.evaluation) {
    throw new Error("Gemini evaluation is missing");
  }

  const score = Number(result.evaluation.score);

  if (!Number.isFinite(score) || score < 1 || score > 10) {
    throw new Error("Invalid Gemini evaluation score");
  }

  const allowedQuality = ["poor", "average", "good", "excellent"];

  if (!allowedQuality.includes(result.evaluation.quality)) {
    throw new Error("Invalid Gemini evaluation quality");
  }

  const allowedActions = ["follow_up", "new_topic"];

  if (!allowedActions.includes(result.nextAction)) {
    throw new Error("Invalid Gemini next action");
  }

  const allowedDifficulty = ["easy", "medium", "hard"];

  if (!allowedDifficulty.includes(result.difficulty)) {
    throw new Error("Invalid Gemini difficulty");
  }

  if (typeof result.nextQuestion !== "string" || !result.nextQuestion.trim()) {
    throw new Error("Gemini next question is missing");
  }
}

function validateInterviewResult(result) {
  if (!result || typeof result !== "object") {
    throw new Error("Invalid interview report");
  }

  const scores = [
    "overall_score",
    "technical_score",
    "communication_score",
    "relevance_score",
  ];

  for (const key of scores) {
    const value = Number(result[key]);

    if (!Number.isFinite(value) || value < 0 || value > 10) {
      throw new Error(`Invalid ${key}`);
    }
  }

  const recommendations = ["strong_hire", "hire", "consider", "no_hire"];

  if (!recommendations.includes(result.recommendation)) {
    throw new Error("Invalid recommendation");
  }

  if (!result.summary?.trim()) {
    throw new Error("Summary is missing");
  }

  if (!result.strengths?.trim()) {
    throw new Error("Strengths are missing");
  }

  if (!result.weaknesses?.trim()) {
    throw new Error("Weaknesses are missing");
  }
}
