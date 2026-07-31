export default function testController(app) {
  return {
    testTTS: async (req, reply) => {
      try {
        const candidate = req.user;
        const body = req.body;

        const audioBuffer = await app.testService.testTTS(candidate, body);

        return reply
          .type("audio/mpeg")
          .header("Content-Disposition", 'inline; filename="speech.mp3"')
          .send(audioBuffer);
      } catch (error) {
        app.log.error(error);

        return reply.code(500).send({
          success: false,
          message: "Failed to generate speech",
        });
      }
    },
    testSTT: async (req, reply) => {
      try {
        const candidate = req.user;
        const file = await req.file();

        if (!file) {
          return reply.code(400).send({
            message: "Audio/video file is required",
          });
        }

        const data = await app.testService.testSTT(candidate, file);

        return reply.send({
          data,
        });
      } catch (error) {
        app.log.error(error);

        return reply.code(500).send({
          success: false,
          message: "Failed to generate speech",
        });
      }
    },
    getRealtimeSTTToken: async (req, reply) => {
      const candidate = req.user;

      const data = await app.testService.getRealtimeSTTToken(candidate);

      return reply.send({
        data,
      });
    },

    testGemini: async (req, reply) => {
      const candidate = req.user;
      const body = req.body;

      const data = await app.testService.testGemini(candidate, body);

      return reply.send({
        data,
      });
    },
  };
}
