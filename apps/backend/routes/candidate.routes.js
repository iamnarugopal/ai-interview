import controllers from "../controllers/index.js";

export default async function candidateRoutes(app) {
  const { candidateController } = controllers(app);
  app.get("/job-detail/:inviteUniqueId", candidateController.fetchDetail);
  app.post("/save-attempt", candidateController.saveAttempt);
  app.post("/decrease-retake", candidateController.decreaseRetake);
}
