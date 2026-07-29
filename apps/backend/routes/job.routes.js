import controllers from "../controllers/index.js";

export default async function themeRoutes(app) {
  const { jobController } = controllers(app);

  app.post("/", { preHandler: [app.authenticate] }, jobController.createJob);
  app.get("/", { preHandler: [app.authenticate] }, jobController.getJobs);
  app.get(
    "/:uniqueID",
    { preHandler: [app.authenticate] },
    jobController.getJobById,
  );
  app.patch(
    "/:id",
    { preHandler: [app.authenticate] },
    jobController.updateJob,
  );
  app.patch(
    "/:uniqueID/toggle-status",
    { preHandler: [app.authenticate] },
    jobController.updateJobStatus,
  );
  app.delete(
    "/:uniqueID",
    { preHandler: [app.authenticate] },
    jobController.deleteJob,
  );
  app.delete(
    "/tag/:id",
    { preHandler: [app.authenticate] },
    jobController.deleteTagById,
  );
  app.delete(
    "/question/:id",
    { preHandler: [app.authenticate] },
    jobController.deleteQuestionById,
  );
  app.get(
    "/question/:uniqueID",
    { preHandler: [app.authenticate] },
    jobController.getJobQuestionById,
  );
}
