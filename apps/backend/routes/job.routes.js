import controllers from "../controllers/index.js";

export default async function jobRoutes(app) {
  const { jobController } = controllers(app);

  app.post("/", { preHandler: [app.authenticateCompany] }, jobController.createJob);
  app.get("/", { preHandler: [app.authenticateCompany] }, jobController.getJobs);
  app.get(
    "/:unique_id",
    { preHandler: [app.authenticateCompany] },
    jobController.getJobById,
  );
  app.patch(
    "/:id",
    { preHandler: [app.authenticateCompany] },
    jobController.updateJob,
  );
  app.patch(
    "/:unique_id/toggle-status",
    { preHandler: [app.authenticateCompany] },
    jobController.updateJobStatus,
  );
  app.delete(
    "/:unique_id",
    { preHandler: [app.authenticateCompany] },
    jobController.deleteJob,
  );
  app.delete(
    "/question/:id",
    { preHandler: [app.authenticateCompany] },
    jobController.deleteQuestionById,
  );
  app.get(
    "/question/:unique_id",
    { preHandler: [app.authenticateCompany] },
    jobController.getJobQuestionById,
  );
}
