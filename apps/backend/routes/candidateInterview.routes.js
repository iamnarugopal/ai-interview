import controllers from "../controllers/index.js";

export default async function candidateInterviewRoutes(app) {
  const { candidateInterviewController } = controllers(app);
  app.post(
    "/:inviteUniqueId/start",
    {
      preHandler: [app.authenticateCandidate],
    },
    candidateInterviewController.startInterview,
  );

  // app.get(
  //   "/session/:sessionUniqueId",
  //   {
  //     preHandler: [app.authenticateCandidate],
  //   },
  //   candidateInterviewController.getSession,
  // );

  app.get(
    "/session/:sessionUniqueId/question/:questionUniqueId/audio",
    {
      preHandler: [app.authenticateCandidate],
    },
    candidateInterviewController.getQuestionAudio,
  );

  app.get(
    "/session/:sessionUniqueId/stt-token",
    {
      preHandler: [app.authenticateCandidate],
    },
    candidateInterviewController.getSTTToken,
  );

  app.post(
    "/session/:sessionUniqueId/answer",
    {
      preHandler: [app.authenticateCandidate],
    },
    candidateInterviewController.submitAnswer,
  );

  app.post(
    "/session/:sessionUniqueId/media/chunk",
    {
      preHandler: [app.authenticateCandidate],
    },
    candidateInterviewController.uploadMediaChunk,
  );

  // app.post(
  //   "/session/:sessionUniqueId/end",
  //   {
  //     preHandler: [app.authenticateCandidate],
  //   },
  //   candidateInterviewController.endInterview,
  // );
}
