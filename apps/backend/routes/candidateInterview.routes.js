import controllers from "../controllers/index.js";

const STT_SESSION_CHECK_MS = 5000;

export default async function candidateInterviewRoutes(app) {
  const { candidateInterviewController } = controllers(app);
  app.post(
    "/:inviteUniqueId/start",
    {
      preHandler: [app.authenticateCandidate],
    },
    candidateInterviewController.startInterview,
  );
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
  app.get(
    "/session/:sessionUniqueId/stt",
    {
      websocket: true,
      // Both run before the upgrade, so a rejected request never reaches Cartesia
      preHandler: [
        app.authenticateCandidateSocket,
        candidateInterviewController.validateSTTSession,
      ],
    },
    async (connection, req) => {
      const { sessionUniqueId } = req.params;
      const clientSocket = connection?.socket || connection;

      const cartesiaSocket = app.cartesiaService.createRealtimeSTT();
      const messageQueue = [];
      let isCartesiaOpen = false;

      cartesiaSocket.on("open", () => {
        isCartesiaOpen = true;
        app.log.info({ sessionUniqueId }, "Cartesia STT upstream connected");

        while (messageQueue.length > 0) {
          const queued = messageQueue.shift();
          if (cartesiaSocket.readyState === 1) {
            cartesiaSocket.send(queued);
          }
        }
      });

      // Browser → Cartesia
      clientSocket.on("message", (message) => {
        if (isCartesiaOpen && cartesiaSocket.readyState === 1) {
          cartesiaSocket.send(message);
        } else {
          messageQueue.push(message);
        }
      });

      // Cartesia → Browser
      cartesiaSocket.on("message", (message) => {
        if (clientSocket.readyState === 1) {
          clientSocket.send(message.toString());
        }
      });

      // Also covers an upstream that is still connecting, which would
      // otherwise stay open after the browser has gone
      const closeUpstream = () => {
        if (cartesiaSocket.readyState === 0 || cartesiaSocket.readyState === 1) {
          cartesiaSocket.close();
        }
      };

      // Cut the connection once the interview is completed or its time is up
      const sessionCheck = setInterval(async () => {
        try {
          const isActive = await app.candidateInterviewService.isInterviewActive(
            req.user,
            sessionUniqueId,
          );

          if (!isActive) {
            clearInterval(sessionCheck);
            closeUpstream();
            clientSocket.close(1008, "Interview is not active");
          }
        } catch (error) {
          app.log.error({ error, sessionUniqueId }, "STT session check failed");
        }
      }, STT_SESSION_CHECK_MS);

      cartesiaSocket.on("error", (error) => {
        app.log.error({ error, sessionUniqueId }, "Cartesia STT upstream error");
        if (clientSocket.readyState === 1) {
          clientSocket.close();
        }
      });

      cartesiaSocket.on("close", () => {
        if (clientSocket.readyState === 1) {
          clientSocket.close();
        }
      });

      clientSocket.on("close", () => {
        clearInterval(sessionCheck);
        closeUpstream();
      });

      clientSocket.on("error", (error) => {
        app.log.error({ error, sessionUniqueId }, "Client STT socket error");
        closeUpstream();
      });
    },
  );
  app.post(
    "/session/:sessionUniqueId/answer",
    {
      preHandler: [app.authenticateCandidate],
    },
    candidateInterviewController.submitAnswer,
  );
  app.post(
    "/:sessionUniqueId/complete",
    {
      preHandler: [app.authenticateCandidate],
    },
    candidateInterviewController.completeInterview,
  );
  app.post(
    "/session/:sessionUniqueId/media/chunk",
    {
      preHandler: [app.authenticateCandidate],
    },
    candidateInterviewController.uploadMediaChunk,
  );
}
