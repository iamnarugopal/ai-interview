import controllers from "../controllers/index.js";

export default async function testRoutes(app) {
  const { testController } = controllers(app);

  app.post(
    "/tts",
    { preHandler: [app.authenticateCandidate] },
    testController.testTTS,
  );

  app.post(
    "/stt",
    { preHandler: [app.authenticateCandidate] },
    testController.testSTT,
  );

  app.get(
    "/stt-realtime-token",
    {
      preHandler: [app.authenticateCandidate],
    },
    testController.getRealtimeSTTToken,
  );
  
  app.post(
    "/gemini",
    { preHandler: [app.authenticateCandidate] },
    testController.testGemini,
  );
}
