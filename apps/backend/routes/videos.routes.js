import controllers from "../controllers/index.js";

export default async function videosRoutes(app) {
  const { videoController } = controllers(app);
  app.post(
    "/",
    { preHandler: [app.authenticateCompany] },
    videoController.uploadVideo,
  );
  app.get("/", { preHandler: [app.authenticateCompany] }, videoController.getVideos);
  app.get(
    "/:id",
    { preHandler: [app.authenticateCompany] },
    videoController.getVideoById,
  );
  app.patch(
    "/:id",
    { preHandler: [app.authenticateCompany] },
    videoController.updateVideo,
  );
  app.delete(
    "/:id",
    { preHandler: [app.authenticateCompany] },
    videoController.deleteVideo,
  );
}
