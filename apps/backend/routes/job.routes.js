import controllers from "../controllers/index.js";

export default async function themeRoutes(app) {
  const { jobController } = controllers(app);

  app.post("/", { preHandler: [app.authenticateCompany] }, jobController.createJob);
  app.get("/", { preHandler: [app.authenticateCompany] }, jobController.getJobs);
  app.get(
    "/:uniqueID",
    { preHandler: [app.authenticateCompany] },
    jobController.getJobById,
  );
  app.patch(
    "/:id",
    { preHandler: [app.authenticateCompany] },
    jobController.updateJob,
  );
  app.patch(
    "/:uniqueID/toggle-status",
    { preHandler: [app.authenticateCompany] },
    jobController.updateJobStatus,
  );
  app.delete(
    "/:uniqueID",
    { preHandler: [app.authenticateCompany] },
    jobController.deleteJob,
  );
  app.delete(
    "/tag/:id",
    { preHandler: [app.authenticateCompany] },
    jobController.deleteTagById,
  );
  app.delete(
    "/question/:id",
    { preHandler: [app.authenticateCompany] },
    jobController.deleteQuestionById,
  );
  app.get(
    "/question/:uniqueID",
    { preHandler: [app.authenticateCompany] },
    jobController.getJobQuestionById,
  );
}
