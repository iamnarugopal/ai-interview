import { getInitialQuestion } from "../utils/helper.utils.js";
import { generateSafeUniqueID } from "../utils/job.utils.js";
import { validateFile } from "../utils/upload.utils.js";
import crypto from "crypto";

const persistInterviewMediaChunk = async ({
  app,
  session,
  sessionUniqueId,
  mediaType,
  chunkIndex,
  durationSeconds,
  startedAt,
  normalizedMimeType,
  buffer,
}) => {
  const folder = [
    "interviews",
    `company_${session.company_id}`,
    `job_${session.job_id}`,
    `session_${session.unique_id}`,
    mediaType,
  ].join("/");

  const publicId = `${mediaType}_chunk_${String(chunkIndex).padStart(5, "0")}`;

  const uploaded = await app.cloudinary.upload(buffer, folder, {
    resource_type: "video",
    public_id: publicId,
    overwrite: false,
    eager_thumb: false,
  });

  try {
    const [result] = await app.mysql.query(
      `
  INSERT INTO interview_media_chunks (
    session_id,
    media_type,
    chunk_index,
    cloudinary_public_id,
    cloudinary_secure_url,
    mime_type,
    size_bytes,
    duration_seconds,
    started_at,
    ended_at,
    status
  )

  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
      [
        session.id,
        mediaType,
        chunkIndex,
        uploaded.public_id,
        uploaded.url,
        normalizedMimeType,
        uploaded.size || buffer.length,
        durationSeconds,
        startedAt ? new Date(startedAt) : null,
        startedAt
          ? new Date(new Date(startedAt).getTime() + durationSeconds * 1000)
          : null,
        "uploaded",
      ],
    );

    app.log.info(
      {
        sessionUniqueId,
        mediaType,
        chunkIndex,
        chunkId: result.insertId,
      },
      "Interview media chunk stored",
    );

    return {
      id: result.insertId,
      mediaType,
      chunkIndex,
      durationSeconds,
      url: uploaded.url,
      size: uploaded.size || buffer.length,
      format: uploaded.format,
      alreadyUploaded: false,
    };
  } catch (error) {
    try {
      await app.cloudinary.destroy(uploaded.public_id, "video");
    } catch (cleanupError) {
      app.log.error(
        cleanupError,
        "Failed to delete orphaned interview chunk",
      );
    }

    throw error;
  }
};

const cleanupMergedMediaChunks = async ({
  app,
  sessionId,
  mediaType,
  chunks,
  keepPublicId,
}) => {
  const publicIds = [
    ...new Set(
      chunks
        .map((chunk) => chunk.cloudinary_public_id)
        .filter((id) => id && id !== keepPublicId),
    ),
  ];

  if (publicIds.length) {
    const results = await Promise.allSettled(
      publicIds.map((id) => app.cloudinary.destroy(id, "video")),
    );

    const failed = results.filter((result) => result.status === "rejected");
    if (failed.length) {
      app.log.warn(
        {
          sessionId,
          mediaType,
          failedCount: failed.length,
          total: publicIds.length,
        },
        "Some interview media chunks failed Cloudinary cleanup",
      );
    }
  }

  await app.mysql.query(
    `
DELETE FROM interview_media_chunks
WHERE session_id = ?
  AND media_type = ?
  AND status = 'uploaded'
`,
    [sessionId, mediaType],
  );

  app.log.info(
    {
      sessionId,
      mediaType,
      deletedChunkCount: chunks.length,
      destroyedCloudinaryAssets: publicIds.length,
    },
    "Interview media chunks cleaned up after merge",
  );
};

const buildSessionMediaFolder = (session, mediaType) =>
  [
    "interviews",
    `company_${session.company_id}`,
    `job_${session.job_id}`,
    `session_${session.unique_id}`,
    mediaType,
  ].join("/");

export default function candidateInterviewService(app) {
  const validateInterviewSession = async (candidate, sessionUniqueId) => {
    const [rows] = await app.mysql.query(
      `
      SELECT
        id,
        unique_id,
        invitation_id,
        status,
        ends_at
      FROM interview_sessions
      WHERE unique_id = ?
        AND candidate_id = ?
      LIMIT 1
    `,
      [sessionUniqueId, candidate.id],
    );

    const session = rows[0];

    if (!session) {
      const error = new Error("Interview session not found");
      error.statusCode = 404;
      throw error;
    }

    await service.expireInterviewIfNeeded(session);

    if (session.status !== "in_progress") {
      const error = new Error("Interview is not active");
      error.statusCode = 400;
      throw error;
    }

    return session;
  };
  const service = {
    startInterview: async (candidate, inviteUniqueId) => {
      const connection = await app.mysql.getConnection();
      const now = new Date();
      try {
        await connection.beginTransaction();

        // 1. Find invitation + job
        const [rows] = await connection.query(
          `
          SELECT
            i.id AS invitation_id,
            i.unique_id AS invitation_unique_id,
            i.job_id,
            i.company_id,
            i.email AS invitation_email,
            i.status AS invitation_status,
            i.expiry_date,

            j.title AS job_title,
            j.is_active AS job_is_active

          FROM invitations i

          INNER JOIN jobs j
            ON j.id = i.job_id

          WHERE i.unique_id = ?
            AND LOWER(i.email) = LOWER(?)
            AND i.status IN (1, 2)

          LIMIT 1
          `,
          [inviteUniqueId, candidate.email],
        );

        const invitation = rows[0];

        if (!invitation) {
          const error = new Error("Interview invitation not found");
          error.statusCode = 404;
          throw error;
        }

        // 2. Check job status
        if (!invitation.job_is_active) {
          const error = new Error("This job is no longer active");
          error.statusCode = 400;
          throw error;
        }

        // 3. Check invitation expiry
        if (
          invitation.expiry_date &&
          new Date(invitation.expiry_date) <= new Date()
        ) {
          await connection.query(
            `
    UPDATE invitations
    SET status = 6
    WHERE id = ?
    `,
            [invitation.invitation_id],
          );

          const error = new Error("Interview invitation has expired");
          error.statusCode = 400;
          throw error;
        }

        // 4. Check existing session
        const [existingSessions] = await connection.query(
          `
          SELECT
            id,
            unique_id,
            status,
            duration_seconds,
            minimum_questions,
            started_at,
            ends_at,
            completed_at,
            total_questions,
            total_answered

          FROM interview_sessions

          WHERE invitation_id = ?
            AND candidate_id = ?

          ORDER BY id DESC
          LIMIT 1
          `,
          [invitation.invitation_id, candidate.id],
        );

        const existingSession = existingSessions[0];

        // 5. Resume existing session
        if (existingSession) {
          if (existingSession.status === "completed") {
            const error = new Error("Interview already completed");
            error.statusCode = 400;
            throw error;
          }

          await service.expireInterviewIfNeeded(existingSession);

          const [questions] = await connection.query(
            `
            SELECT
              id,
              unique_id,
              sequence_no,
              question_type,
              question_text,
              difficulty,
              ai_action,
              is_final

            FROM interview_questions

            WHERE session_id = ?

            ORDER BY sequence_no DESC
            LIMIT 1
            `,
            [existingSession.id],
          );

          const question = questions[0] || null;

          const endsAt = new Date(existingSession.ends_at).getTime();

          const remainingSeconds = Math.max(
            0,
            Math.floor((endsAt - now) / 1000),
          );

          await connection.commit();

          return {
            resumed: true,

            session: {
              uniqueId: existingSession.unique_id,
              status: existingSession.status,
              durationSeconds: existingSession.duration_seconds,
              remainingSeconds,
              startedAt: existingSession.started_at,
              endsAt: existingSession.ends_at,
              totalQuestions: existingSession.total_questions,
              totalAnswered: existingSession.total_answered,
            },

            question: question
              ? {
                uniqueId: question.unique_id,
                sequence: question.sequence_no,
                type: question.question_type,
                text: question.question_text,
                difficulty: question.difficulty,
                isFinal: Boolean(question.is_final),
              }
              : null,
          };
        }

        // 6. Interview configuration
        const durationSeconds = 60 * 60; // 1 hour
        const minimumQuestions = 6;

        const startedAt = new Date();

        const endsAt = new Date(startedAt.getTime() + durationSeconds * 1000);

        // Replace these later with your existing unique ID helper
        const sessionUniqueId = `INT_${Date.now()}`;

        // 7. Create interview session
        const [sessionResult] = await connection.query(
          `
          INSERT INTO interview_sessions (
            unique_id,
            candidate_id,
            invitation_id,
            job_id,
            company_id,
            status,
            duration_seconds,
            minimum_questions,
            started_at,
            ends_at,
            total_questions,
            total_answered
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          [
            sessionUniqueId,
            candidate.id,
            invitation.invitation_id,
            invitation.job_id,
            invitation.company_id,
            "in_progress",
            durationSeconds,
            minimumQuestions,
            startedAt,
            endsAt,
            1,
            0,
          ],
        );

        await connection.query(
          `
            UPDATE invitations
            SET status = ?
            WHERE id = ?
            `,
          [2, invitation.invitation_id],
        );

        const sessionId = sessionResult.insertId;

        const questionText = getInitialQuestion(
          candidate,
          invitation.job_title,
        );

        const questionUniqueId = `QUE_${Date.now()}`;

        // 9. Save initial question
        await connection.query(
          `
          INSERT INTO interview_questions (
            unique_id,
            session_id,
            sequence_no,
            question_type,
            question_text,
            difficulty,
            ai_action,
            is_final
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `,
          [
            questionUniqueId,
            sessionId,
            1,
            "introduction",
            questionText,
            null,
            "initial",
            0,
          ],
        );

        // Everything succeeded
        await connection.commit();

        // 10. Return frontend data
        return {
          resumed: false,

          session: {
            uniqueId: sessionUniqueId,
            status: "in_progress",
            durationSeconds,
            remainingSeconds: durationSeconds,
            startedAt,
            endsAt,
            totalQuestions: 1,
            totalAnswered: 0,
          },

          question: {
            uniqueId: questionUniqueId,
            sequence: 1,
            type: "introduction",
            text: questionText,
            difficulty: null,
            isFinal: false,
          },
        };
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },
    getQuestionAudio: async (candidate, sessionUniqueId, questionUniqueId) => {
      const [rows] = await app.mysql.query(
        `
    SELECT
      iq.id AS question_id,
      iq.unique_id AS question_unique_id,
      iq.question_text,
      iq.question_type,
      iq.is_final,

      ins.id AS session_id,
      ins.unique_id AS session_unique_id,
      ins.status AS session_status,
      ins.ends_at,
      ins.invitation_id

    FROM interview_questions iq

    INNER JOIN interview_sessions ins
      ON ins.id = iq.session_id

    WHERE ins.unique_id = ?
      AND iq.unique_id = ?
      AND ins.candidate_id = ?

    LIMIT 1
    `,
        [sessionUniqueId, questionUniqueId, candidate.id],
      );

      const question = rows[0];

      if (!question) {
        const error = new Error("Interview question not found");
        error.statusCode = 404;
        throw error;
      }

      const isOutro =
        question.question_type === "outro" || Boolean(question.is_final);

      // Expire session if needed (only for regular questions, not outro)
      if (!isOutro && question.session_status === "in_progress") {
        await service.expireInterviewIfNeeded({
          id: question.session_id,
          invitation_id: question.invitation_id,
          status: question.session_status,
          ends_at: question.ends_at,
        });
      }

      // Only completed or in-progress sessions are allowed (and outro is always allowed)
      if (
        !isOutro &&
        question.session_status !== "in_progress" &&
        question.session_status !== "completed"
      ) {
        const error = new Error("Interview is not active");
        error.statusCode = 400;
        throw error;
      }

      // -------------------------------------------------------------------------
      // Voice / TTS Provider Switch (Toggle between "cartesia" and "elevenlabs")
      // -------------------------------------------------------------------------
      // Switch via env (TTS_PROVIDER / VOICE_PROVIDER) or change activeProvider below:
      const activeProvider = (
        app.config.TTS_PROVIDER ||
        app.config.VOICE_PROVIDER ||
        "cartesia"
      ).toLowerCase();

      if (activeProvider === "elevenlabs") {
        return app.elevenLabsService.textToSpeech(question.question_text);
      }
      return app.cartesiaService.textToSpeech(question.question_text);

      // Manual switch:
      // return app.elevenLabsService.textToSpeech(question.question_text);
      // return app.cartesiaService.textToSpeech(question.question_text);
    },
    getSTTToken: async (candidate, sessionUniqueId) => {
      await validateInterviewSession(candidate, sessionUniqueId);
      return app.elevenLabsService.createRealtimeSTTToken();
    },
    validateSTTSession: async (candidate, sessionUniqueId) => {
      await validateInterviewSession(candidate, sessionUniqueId);
    },
    // Read-only, so polling it never changes the session's status
    isInterviewActive: async (candidate, sessionUniqueId) => {
      const [rows] = await app.mysql.query(
        `
      SELECT status, ends_at
      FROM interview_sessions
      WHERE unique_id = ?
        AND candidate_id = ?
      LIMIT 1
    `,
        [sessionUniqueId, candidate.id],
      );

      const session = rows[0];

      if (!session || session.status !== "in_progress") {
        return false;
      }

      return !session.ends_at || new Date(session.ends_at) > new Date();
    },
    submitAnswer: async (candidate, sessionUniqueId, body) => {
      const { questionUniqueId, transcript, durationSeconds } = body || {};
      if (!questionUniqueId) {
        const error = new Error("Question ID is required");
        error.statusCode = 400;
        throw error;
      }

      if (!transcript?.trim()) {
        const error = new Error("Answer transcript is required");
        error.statusCode = 400;
        throw error;
      }

      const answerDuration = Number(durationSeconds);

      if (!Number.isFinite(answerDuration) || answerDuration < 0) {
        const error = new Error("Invalid answer duration");
        error.statusCode = 400;
        throw error;
      }

      // --------------------------------------------------
      // 2. Find session + job
      // --------------------------------------------------

      const [sessionRows] = await app.mysql.query(
        `
    SELECT
      ins.id,
      ins.unique_id,
      ins.candidate_id,
      ins.invitation_id,
      ins.job_id,
      ins.company_id,
      ins.status,
      ins.duration_seconds,
      ins.minimum_questions,
      ins.started_at,
      ins.ends_at,
      ins.total_questions,
      ins.total_answered,

      j.title AS job_title,
      j.description AS job_description,
      j.experience_min,
      j.experience_max

    FROM interview_sessions ins

    INNER JOIN jobs j
      ON j.id = ins.job_id

    WHERE ins.unique_id = ?
      AND ins.candidate_id = ?

    LIMIT 1
    `,
        [sessionUniqueId, candidate.id],
      );

      const session = sessionRows[0];

      if (!session) {
        const error = new Error("Interview session not found");
        error.statusCode = 404;
        throw error;
      }

      await service.expireInterviewIfNeeded(session);

      if (session.status !== "in_progress") {
        const error = new Error("Interview is not active");
        error.statusCode = 400;
        throw error;
      }

      // --------------------------------------------------
      // 3. Find submitted question
      // --------------------------------------------------

      const [questionRows] = await app.mysql.query(
        `
    SELECT
      id,
      unique_id,
      session_id,
      sequence_no,
      question_type,
      question_text,
      difficulty,
      ai_action,
      is_final

    FROM interview_questions

    WHERE unique_id = ?
      AND session_id = ?

    LIMIT 1
    `,
        [questionUniqueId, session.id],
      );

      const currentQuestion = questionRows[0];

      if (!currentQuestion) {
        const error = new Error("Interview question not found");
        error.statusCode = 404;
        throw error;
      }

      // --------------------------------------------------
      // 4. Prevent duplicate answer submission
      // --------------------------------------------------

      const [existingAnswers] = await app.mysql.query(
        `
    SELECT id
    FROM interview_answers
    WHERE session_id = ?
      AND question_id = ?
    LIMIT 1
    `,
        [session.id, currentQuestion.id],
      );

      if (existingAnswers.length) {
        const error = new Error("This question has already been answered");

        error.statusCode = 409;
        throw error;
      }

      // --------------------------------------------------
      // 5. Save answer BEFORE calling Gemini
      // --------------------------------------------------

      const answerUniqueId = `ANS_${Date.now()}`;

      const [answerResult] = await app.mysql.query(
        `
    INSERT INTO interview_answers (
      unique_id,
      session_id,
      question_id,
      transcript,
      answer_duration_seconds
    )
    VALUES (?, ?, ?, ?, ?)
    `,
        [
          answerUniqueId,
          session.id,
          currentQuestion.id,
          transcript.trim(),
          Math.round(answerDuration),
        ],
      );

      const answerId = answerResult.insertId;

      // --------------------------------------------------
      // 6. Calculate remaining interview time
      // --------------------------------------------------

      const now = Date.now();
      const endsAt = new Date(session.ends_at).getTime();

      const remainingSeconds = Math.max(0, Math.floor((endsAt - now) / 1000));

      // --------------------------------------------------
      // 7. Get previous interview Q&A
      // --------------------------------------------------

      const [historyRows] = await app.mysql.query(
        `
    SELECT
      iq.sequence_no,
      iq.question_text,
      ia.transcript

    FROM interview_answers ia

    INNER JOIN interview_questions iq
      ON iq.id = ia.question_id

    WHERE ia.session_id = ?
      AND ia.id != ?

    ORDER BY iq.sequence_no ASC
    `,
        [session.id, answerId],
      );

      const interviewHistory = historyRows.map((item) => ({
        question: item.question_text,
        answer: item.transcript,
      }));

      // --------------------------------------------------
      // 8. Check whether interview should finish
      // --------------------------------------------------

      const answeredAfterThis = Number(session.total_answered || 0) + 1;
      const timeExpired = remainingSeconds <= 0;
      const isDev = process.env.NODE_ENV !== "production";
      const DEV_MAX_QUESTIONS = 3;
      const targetQuestions = Number(
        session.minimum_questions || (isDev ? DEV_MAX_QUESTIONS : 5),
      );

      const shouldFinish =
        answeredAfterThis >= targetQuestions || timeExpired;

      // --------------------------------------------------
      // 9. Gemini evaluation
      // --------------------------------------------------

      let aiResult;

      try {
        aiResult = await app.geminiService.evaluateAnswer({
          job: {
            title: session.job_title,
            description: session.job_description,
            experience_min: session.experience_min,
            experience_max: session.experience_max,
          },

          question: currentQuestion.question_text,

          answer: transcript.trim(),

          previousQuestions: interviewHistory,

          remainingSeconds,
        });
      } catch (error) {
        /**
         * Candidate answer is already safely stored.
         * Do NOT delete it if Gemini fails.
         */
        app.log.error(
          {
            error,
            sessionUniqueId,
            questionUniqueId,
            answerId,
          },
          "Gemini failed after candidate answer was saved",
        );

        const geminiError = new Error(
          "Your answer was saved, but we could not generate the next question. Please try again.",
        );

        geminiError.statusCode = 503;
        throw geminiError;
      }

      // --------------------------------------------------
      // 10. Save Gemini evaluation
      // --------------------------------------------------

      await app.mysql.query(
        `
UPDATE interview_answers
SET
  score = ?,
  quality = ?,
  ai_feedback = ?
WHERE id = ?
`,
        [
          aiResult.evaluation.score,
          aiResult.evaluation.quality,
          aiResult.evaluation.feedback,
          answerId,
        ],
      );

      // --------------------------------------------------
      // 11. If finished, don't generate another question
      // --------------------------------------------------

      if (shouldFinish) {
        const outroText =
          `Thank you, ${candidate.first_name || "there"}. ` +
          `You've completed your interview. ` +
          `We'll process your responses and the hiring team will ` +
          `get back to you regarding the next steps. ` +
          `Have a great day.`;

        const outroUniqueId = `QUE_${Date.now()}`;
        const outroSequence = Number(currentQuestion.sequence_no) + 1;
        const updatedTotalQuestions =
          Number(session.total_questions || 0) + 1;

        // Save outro as a real question row so the existing
        // getQuestionAudio flow can TTS it exactly like any other
        // question — no separate audio endpoint needed.
        await app.mysql.query(
          `
      INSERT INTO interview_questions (
        unique_id,
        session_id,
        sequence_no,
        question_type,
        question_text,
        difficulty,
        ai_action,
        is_final
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
          [
            outroUniqueId,
            session.id,
            outroSequence,
            "outro",
            outroText,
            null,
            "outro",
            1,
          ],
        );

        await app.mysql.query(
          `
      UPDATE interview_sessions
      SET
        total_questions = total_questions + 1,
        total_answered = ?
      WHERE id = ?
      `,
          [answeredAfterThis, session.id],
        );

        return {
          completed: true,

          session: {
            uniqueId: session.unique_id,
            status: "completed",

            durationSeconds: session.duration_seconds,
            remainingSeconds: 0,

            startedAt: session.started_at,
            endsAt: session.ends_at,

            totalAnswered: answeredAfterThis,
            totalQuestions: updatedTotalQuestions,
          },

          answer: {
            uniqueId: answerUniqueId,
          },

          outro: {
            uniqueId: outroUniqueId,
            text: outroText,
          },

          // Also surfaced as `question` so the frontend's existing
          // "play audio for currentQuestion" effect fires without
          // needing a separate code path for the outro.
          question: {
            uniqueId: outroUniqueId,
            sequence: outroSequence,
            type: "outro",
            text: outroText,
            difficulty: null,
            isFinal: true,
          },
        };
      }

      // --------------------------------------------------
      // 12. Generate next question IDs / sequence
      // --------------------------------------------------

      const nextSequence = Number(currentQuestion.sequence_no) + 1;

      const nextQuestionUniqueId = `QUE_${Date.now()}`;

      // --------------------------------------------------
      // 13. Save Gemini-generated question
      // --------------------------------------------------

      const connection = await app.mysql.getConnection();

      try {
        await connection.beginTransaction();

        await connection.query(
          `
      INSERT INTO interview_questions (
        unique_id,
        session_id,
        sequence_no,
        question_type,
        question_text,
        difficulty,
        ai_action,
        is_final
      )

      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
          [
            nextQuestionUniqueId,
            session.id,
            nextSequence,
            "technical",
            aiResult.nextQuestion.trim(),
            aiResult.difficulty,
            aiResult.nextAction,
            0,
          ],
        );

        // ------------------------------------------------
        // 14. Update session counters
        // ------------------------------------------------

        await connection.query(
          `
      UPDATE interview_sessions

      SET
        total_answered = total_answered + 1,
        total_questions = total_questions + 1

      WHERE id = ?
      `,
          [session.id],
        );

        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }

      // --------------------------------------------------
      // 15. Return ONLY candidate-safe data
      // --------------------------------------------------

      return {
        completed: false,

        session: {
          uniqueId: session.unique_id,
          status: "in_progress",

          durationSeconds: session.duration_seconds,
          remainingSeconds,

          startedAt: session.started_at,
          endsAt: session.ends_at,

          totalAnswered: answeredAfterThis,
          totalQuestions: Number(session.total_questions || 0) + 1,
        },

        question: {
          uniqueId: nextQuestionUniqueId,
          sequence: nextSequence,
          type: "technical",
          text: aiResult.nextQuestion.trim(),
          difficulty: aiResult.difficulty,
          isFinal: false,
        },

        answer: {
          uniqueId: answerUniqueId,
        },

        outro: null,
      };
    },
    completeInterview: async (candidate, sessionUniqueId) => {
      const [rows] = await app.mysql.query(
        `
SELECT
  ins.id,
  ins.unique_id,
  ins.invitation_id,
  ins.candidate_id,
  ins.company_id,
  ins.job_id,
  ins.status,
  ins.ends_at,

  j.title,
  j.description,
  j.experience_min,
  j.experience_max

FROM interview_sessions ins

INNER JOIN jobs j
ON j.id = ins.job_id

WHERE ins.unique_id = ?
AND ins.candidate_id = ?

LIMIT 1
`,
        [sessionUniqueId, candidate.id],
      );

      const session = rows[0];

      if (!session) {
        const error = new Error("Interview session not found");
        error.statusCode = 404;
        throw error;
      }

      if (session.status === "completed") {
        service.scheduleInterviewMediaMerge(session.id);
        return true;
      }

      if (!["in_progress", "expired"].includes(session.status)) {
        const error = new Error("Interview cannot be completed");
        error.statusCode = 400;
        throw error;
      }

      const [historyRows] = await app.mysql.query(
        `
SELECT
  iq.sequence_no,
  iq.question_text,
  ia.transcript,
  ia.score,
  ia.quality

FROM interview_questions iq

INNER JOIN interview_answers ia
  ON ia.question_id = iq.id

WHERE iq.session_id = ?

ORDER BY iq.sequence_no ASC
`,
        [session.id],
      );

      const report = await app.geminiService.generateInterviewResult({
        job: {
          title: session.title,
          description: session.description,
          experience_min: session.experience_min,
          experience_max: session.experience_max,
        },

        interviewHistory: historyRows.map((item) => ({
          question: item.question_text,
          answer: item.transcript,
          score: item.score,
          quality: item.quality,
        })),
      });

      app.log.info(report);

      const connection = await app.mysql.getConnection();

      try {
        await connection.beginTransaction();

        // Save interview report
        await connection.query(
          `
    INSERT INTO interview_results (
      session_id,
      overall_score,
      technical_score,
      communication_score,
      relevance_score,
      strengths,
      weaknesses,
      summary,
      recommendation,
      generated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    `,
          [
            session.id,
            report.overall_score,
            report.technical_score,
            report.communication_score,
            report.relevance_score,
            report.strengths,
            report.weaknesses,
            report.summary,
            report.recommendation,
          ],
        );

        // Update interview session
        await connection.query(
          `
    UPDATE interview_sessions
    SET
      status = 'completed',
      completed_at = NOW()
    WHERE id = ?
    `,
          [session.id],
        );

        // Update invitation
        await connection.query(
          `
    UPDATE invitations
    SET status = 3
    WHERE id = ?
    `,
          [session.invitation_id],
        );

        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }

      // Enqueue + merge in background — candidate can close the browser
      service.scheduleInterviewMediaMerge(session.id);

      return true;
    },

    enqueueInterviewMediaMerge: async (sessionId) => {
      await app.mysql.query(
        `
INSERT IGNORE INTO interview_session_media (session_id, media_type, merge_status)
VALUES (?, 'camera', 'pending'), (?, 'screen', 'pending')
`,
        [sessionId, sessionId],
      );
    },

    scheduleInterviewMediaMerge: (sessionId) => {
      setImmediate(() => {
        service
          .enqueueInterviewMediaMerge(sessionId)
          .then(() => service.mergeInterviewMedia(sessionId))
          .catch((err) => {
            app.log.error(
              { err, sessionId },
              "Failed to schedule interview media merge",
            );
          });
      });
    },

    mergeInterviewMedia: async (sessionId) => {
      const [sessionRows] = await app.mysql.query(
        `
SELECT id, unique_id, company_id, job_id
FROM interview_sessions
WHERE id = ?
LIMIT 1
`,
        [sessionId],
      );

      const session = sessionRows[0];

      if (!session) {
        app.log.warn({ sessionId }, "Cannot merge media — session not found");
        return;
      }

      const [mediaRows] = await app.mysql.query(
        `
SELECT id, media_type, merge_status
FROM interview_session_media
WHERE session_id = ?
  AND merge_status IN ('pending', 'failed', 'processing')
`,
        [sessionId],
      );

      for (const media of mediaRows) {
        await service.mergeSessionMediaType(session, media);
      }
    },

    mergeSessionMediaType: async (session, media) => {
      const [claim] = await app.mysql.query(
        `
UPDATE interview_session_media
SET merge_status = 'processing', error_message = NULL
WHERE id = ?
  AND merge_status IN ('pending', 'failed', 'processing')
`,
        [media.id],
      );

      if (!claim.affectedRows) {
        return;
      }

      try {
        const [chunks] = await app.mysql.query(
          `
SELECT cloudinary_public_id, duration_seconds
FROM interview_media_chunks
WHERE session_id = ?
  AND media_type = ?
  AND status = 'uploaded'
ORDER BY chunk_index ASC
`,
          [session.id, media.media_type],
        );

        if (!chunks.length) {
          await app.mysql.query(
            `
UPDATE interview_session_media
SET
  merge_status = 'ready',
  cloudinary_public_id = NULL,
  cloudinary_video_url = NULL,
  cloudinary_optimized_video_url = NULL,
  cloudinary_stream_url = NULL,
  cloudinary_thumbnail_url = NULL,
  duration_seconds = NULL,
  error_message = NULL
WHERE id = ?
`,
            [media.id],
          );

          app.log.info(
            {
              sessionId: session.id,
              mediaType: media.media_type,
            },
            "No chunks to merge — marked ready",
          );
          return;
        }

        const folder = buildSessionMediaFolder(session, media.media_type);
        const publicIds = chunks.map((chunk) => chunk.cloudinary_public_id);

        const merged = await app.cloudinary.concatenateVideos(
          publicIds,
          folder,
          {
            public_id: `${media.media_type}_final`,
            eager_thumb: true,
            width: 1280,
            height: 720,
          },
        );

        const durationSeconds =
          merged.duration ??
          chunks.reduce(
            (sum, chunk) => sum + (Number(chunk.duration_seconds) || 0),
            0,
          );

        await app.mysql.query(
          `
UPDATE interview_session_media
SET
  merge_status = 'ready',
  cloudinary_public_id = ?,
  cloudinary_video_url = ?,
  cloudinary_optimized_video_url = ?,
  cloudinary_stream_url = ?,
  cloudinary_thumbnail_url = ?,
  duration_seconds = ?,
  error_message = NULL
WHERE id = ?
`,
          [
            merged.public_id,
            merged.url,
            merged.optimized_url,
            merged.stream_url,
            merged.thumbnail_url,
            durationSeconds,
            media.id,
          ],
        );

        app.log.info(
          {
            sessionId: session.id,
            mediaType: media.media_type,
            publicId: merged.public_id,
            chunkCount: chunks.length,
          },
          "Interview media merged successfully",
        );

        try {
          await cleanupMergedMediaChunks({
            app,
            sessionId: session.id,
            mediaType: media.media_type,
            chunks,
            keepPublicId: merged.public_id,
          });
        } catch (cleanupError) {
          // Merged video is already saved — don't fail the merge for cleanup issues
          app.log.error(
            {
              err: cleanupError,
              sessionId: session.id,
              mediaType: media.media_type,
            },
            "Failed to clean up interview media chunks after merge",
          );
        }
      } catch (error) {
        await app.mysql.query(
          `
UPDATE interview_session_media
SET merge_status = 'failed', error_message = ?
WHERE id = ?
`,
          [error.message?.slice(0, 2000) || "Merge failed", media.id],
        );

        app.log.error(
          {
            err: error,
            sessionId: session.id,
            mediaType: media.media_type,
          },
          "Interview media merge failed",
        );
      }
    },

    processPendingMediaMerges: async (limit = 5) => {
      const [rows] = await app.mysql.query(
        `
SELECT DISTINCT session_id
FROM interview_session_media
WHERE merge_status IN ('pending', 'failed')
   OR (
     merge_status = 'processing'
     AND updated_at < NOW() - INTERVAL 15 MINUTE
   )
ORDER BY updated_at ASC
LIMIT ?
`,
        [limit],
      );

      for (const row of rows) {
        try {
          await service.mergeInterviewMedia(row.session_id);
        } catch (error) {
          app.log.error(
            { err: error, sessionId: row.session_id },
            "Pending media merge retry failed",
          );
        }
      }

      return rows.length;
    },

    uploadMediaChunk: async (candidate, sessionUniqueId, payload) => {
      const { fields, file } = payload;

      const mediaType = fields.mediaType;

      const chunkIndex = Number(fields.chunkIndex);

      const durationSeconds = Number(fields.duration);

      const startedAt = fields.startedAt || null;

      if (!["camera", "screen"].includes(mediaType)) {
        const error = new Error("Invalid media type");
        error.statusCode = 400;
        throw error;
      }

      if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
        const error = new Error("Invalid chunk index");
        error.statusCode = 400;
        throw error;
      }

      if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
        const error = new Error("Invalid chunk duration");
        error.statusCode = 400;
        throw error;
      }

      const allowedMimeTypes = [
        "video/webm",
        "video/mp4",
        "video/x-matroska",
        "application/octet-stream",
      ];

      const normalizedMimeType =
        file.mimetype ||
        (file.filename?.endsWith(".webm") ? "video/webm" : null);

      if (!normalizedMimeType || !allowedMimeTypes.includes(normalizedMimeType)) {
        const error = new Error("Unsupported media format");

        error.statusCode = 400;
        throw error;
      }

      const buffer = file.buffer;

      if (!buffer?.length) {
        const error = new Error("Media chunk is empty");

        error.statusCode = 400;
        throw error;
      }

      const [sessionRows] = await app.mysql.query(
        `
    SELECT
      id,
      unique_id,
      candidate_id,
      company_id,
      job_id,
      status,
      ends_at

    FROM interview_sessions

    WHERE unique_id = ?
      AND candidate_id = ?

    LIMIT 1
    `,
        [sessionUniqueId, candidate.id],
      );

      const session = sessionRows[0];

      if (!session) {
        const error = new Error("Interview session not found");

        error.statusCode = 404;
        throw error;
      }

      if (
        !["in_progress", "completed"].includes(session.status) ||
        (session.status === "in_progress" &&
          new Date(session.ends_at) <= new Date())
      ) {
        const error = new Error("Interview session does not accept media");
        error.statusCode = 400;
        throw error;
      }

      const [existingRows] = await app.mysql.query(
        `
  SELECT
    id,
    cloudinary_public_id,
    cloudinary_secure_url,
    duration_seconds

  FROM interview_media_chunks

  WHERE session_id = ?
    AND media_type = ?
    AND chunk_index = ?

  LIMIT 1
  `,
        [session.id, mediaType, chunkIndex],
      );

      const existingChunk = existingRows[0];

      if (existingChunk) {
        return {
          mediaType,
          chunkIndex,
          durationSeconds: existingChunk.duration_seconds,
          url: existingChunk.cloudinary_secure_url,
          alreadyUploaded: true,
        };
      }

      const persistedChunk = await persistInterviewMediaChunk({
        app,
        session,
        sessionUniqueId,
        mediaType,
        chunkIndex,
        durationSeconds,
        startedAt,
        normalizedMimeType,
        buffer,
      });

      return persistedChunk;
    },
    expireInterviewIfNeeded: async (session) => {
      if (session.status !== "in_progress") {
        return;
      }

      if (!session.ends_at) {
        return;
      }

      const endsAt = new Date(session.ends_at);

      if (Number.isNaN(endsAt.getTime()) || endsAt > new Date()) {
        return;
      }

      const connection = await app.mysql.getConnection();

      try {
        await connection.beginTransaction();

        await connection.query(
          `
      UPDATE interview_sessions
      SET status = 'expired'
      WHERE id = ?
      `,
          [session.id],
        );

        await connection.query(
          `
      UPDATE invitations
      SET status = 6
      WHERE id = ?
      `,
          [session.invitation_id],
        );

        await connection.commit();

        const error = new Error("Interview session has expired");
        error.statusCode = 400;
        throw error;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },
  };
  return service;
}
