export default function candidateController(app) {
  return {
    fetchDetail: async (req, reply) => {
      const { inviteUniqueId } = req.params;
      const data = await app.candidateService.getJobDetail(inviteUniqueId);
      return reply.send({
        data: data,
      });
    },
    saveAttempt: async (req, reply) => {
      const parts = req.parts();
      let fileBuffer = null;
      let fileName = null;
      const fields = {};

      for await (const part of parts) {
        if (part.file) {
          const chunks = [];
          for await (const chunk of part.file) chunks.push(chunk);
          fileBuffer = Buffer.concat(chunks);
          fileName = part.filename;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      const data = await app.candidateService.saveAttempt({
        fileBuffer,
        fileName,
        invite_id: fields.invite_id,
        question_id: fields.question_id,
        question_video_id: fields.question_video_id,
        question: fields.question,
        question_explanation: fields.question_explanation,
      });

      return reply.send({
        data,
        message: "Attempt saved successfully",
      });
    },
    decreaseRetake: async (req, reply) => {
      const { invite_id, question_id } = req.body;
      const data = await app.candidateService.decreaseRetake({ invite_id, question_id });

      return reply.send({
        data,
        message: "Retake decrease successfully",
      });
    },
  };
}
