import emailTemplates from "../templates/email.templates.js";
import { getPublicId, validateFile } from "../utils/upload.utils.js";

export default function candidateInterviewController(app) {
  return {
    startInterview: async (req, reply) => {
      const candidate = req.user;
      const { inviteUniqueId } = req.params;

      const data = await app.candidateInterviewService.startInterview(
        candidate,
        inviteUniqueId,
      );

      return reply.send({
        data,
      });
    },
    getQuestionAudio: async (req, reply) => {
      const candidate = req.user;

      const { sessionUniqueId, questionUniqueId } = req.params;

      const audio = await app.candidateInterviewService.getQuestionAudio(
        candidate,
        sessionUniqueId,
        questionUniqueId,
      );

      return reply
        .type("audio/mpeg")
        .header("Content-Disposition", "inline")
        .send(audio);
    },
    getSTTToken: async (req, reply) => {
      const candidate = req.user;
      const { sessionUniqueId } = req.params;

      const data = await app.candidateInterviewService.getSTTToken(
        candidate,
        sessionUniqueId,
      );

      return reply.send({
        data,
      });
    },
    submitAnswer: async (req, reply) => {
      const candidate = req.user;
      const { sessionUniqueId } = req.params;

      const data = await app.candidateInterviewService.submitAnswer(
        candidate,
        sessionUniqueId,
        req.body,
      );

      return reply.send({
        data,
      });
    },
    uploadMediaChunk: async (req, reply) => {
      const candidate = req.user;
      const { sessionUniqueId } = req.params;

      const file = await req.file();

      if (!file) {
        const error = new Error("Media chunk is required");

        error.statusCode = 400;
        throw error;
      }

      const data = await app.candidateInterviewService.uploadMediaChunk(
        candidate,
        sessionUniqueId,
        file,
      );

      return reply.code(201).send({
        message: "Media chunk uploaded successfully",
        data,
      });
    },
  };
}
