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
        if (cartesiaSocket.readyState === 1) {
          cartesiaSocket.close();
        }
      });

      clientSocket.on("error", (error) => {
        app.log.error({ error, sessionUniqueId }, "Client STT socket error");
        if (cartesiaSocket.readyState === 1) {
          cartesiaSocket.close();
        }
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
