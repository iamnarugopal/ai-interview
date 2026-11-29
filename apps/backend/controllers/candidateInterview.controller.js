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
    getCartesiaSTT: async (req, reply) => {
      const candidate = req.user;
      const { sessionUniqueId } = req.params;

      const data = await app.candidateInterviewService.getCartesiaSTT(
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
    completeInterview: async (req, reply) => {
      try {
        const candidate = req.user;

        const { sessionUniqueId } = req.params;

        await app.candidateInterviewService.completeInterview(
          candidate,
          sessionUniqueId,
        );

        return reply.send({
          success: true,
          message: "Interview completed successfully.",
        });
      } catch (error) {
        throw error;
      }
    },
    uploadMediaChunk: async (req, reply) => {
      const candidate = req.user;
      const { sessionUniqueId } = req.params;

      try {
        const fields = {};
        let uploadFile = null;

        for await (const part of req.parts()) {
          if (part.type === "file") {
            if (part.fieldname !== "file") {
              continue;
            }

            uploadFile = {
              buffer: await part.toBuffer(),
              mimetype: part.mimetype,
              filename: part.filename,
            };
          } else {
            fields[part.fieldname] = part.value;
          }
        }

        if (!uploadFile?.buffer?.length) {
          const error = new Error("Media chunk is required");

          error.statusCode = 400;
          throw error;
        }

        const data = await app.candidateInterviewService.uploadMediaChunk(
          candidate,
          sessionUniqueId,
          {
            fields,
            file: uploadFile,
          },
        );

        return reply.code(201).send({
          message: "Media chunk uploaded successfully",
          data,
        });
      } catch (error) {
        app.log.error(
          {
            err: error,
            sessionUniqueId,
          },
          "Media chunk upload request failed",
        );

        throw error;
      }
    },
  };
}
