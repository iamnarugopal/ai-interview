export default function themeController(app) {
  return {
    createJob: async (req, reply) => {
      const companyId = req.user.id;
      const { title } = req.body;

      if (!title || !title.trim()) {
        return reply.code(400).send({ message: "Title is required" });
      }

      const job = await app.jobService.createJob(companyId, { title });

      return reply.code(201).send({
        data: {
          id: job.id,
          uniqueID: job.uniqueID,
          slug: job.slug,
          title: job.title,
        },
        message: "Job created successfully!",
      });
    },
    getJobs: async (req, reply) => {
      const companyId = req.user.id;
      const { status, search } = req.query;
      const jobs = await app.jobService.getJobs(companyId, { status, search });
      return reply.send({
        data: jobs,
      });
    },
    getJobById: async (req, reply) => {
      const { uniqueID } = req.params;
      const companyId = req.user.id;
      const job = await app.jobService.getJobById(companyId, { uniqueID });
      return reply.send({
        data: job,
      });
    },
    updateJob: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      const body = req.body;
      const job = await app.jobService.updateJob(companyId, id, body);
      return reply.send({
        data: job,
        message: "Job updated successfully!",
      });
    },
    updateJobStatus: async (req, reply) => {
      const { uniqueID } = req.params;
      const companyId = req.user.id;
      const job = await app.jobService.updateJobStatus(companyId, uniqueID);
      return reply.send({
        data: job,
        message: job.is_active == 1
          ? "Job activated successfully"
          : "Job deactivated successfully",
      });
    },
    deleteJob: async (req, reply) => {
      const { uniqueID } = req.params;
      const companyId = req.user.id;
      await app.jobService.deleteJob(companyId, uniqueID);
      return reply.send({
        message: "Job deleted successfully!",
      });
    },
    deleteTagById: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      await app.jobService.deleteTagById(companyId, id);
      return reply.send({
        message: "Tag deleted successfully!",
      });
    },
    deleteQuestionById: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      await app.jobService.deleteQuestionById(companyId, id);
      return reply.send({
        message: "Question deleted successfully!",
      });
    },
    getJobQuestionById: async (req, reply) => {
      const { uniqueID } = req.params;
      const companyId = req.user.id;
      const questions = await app.jobService.getJobQuestions(
        companyId,
        uniqueID,
      );
      return reply.send({
        data: questions,
      });
    },
  };
}
