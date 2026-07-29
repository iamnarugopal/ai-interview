import controllers from "../controllers/index.js";

export default async function themeRoutes(app) {
  const { videoController } = controllers(app);
  app.post(
    "/",
    { preHandler: [app.authenticate] },
    videoController.uploadVideo,
  );
  app.get("/", { preHandler: [app.authenticate] }, videoController.getVideos);
  app.get(
    "/:id",
    { preHandler: [app.authenticate] },
    videoController.getVideoById,
  );
  app.patch(
    "/:id",
    { preHandler: [app.authenticate] },
    videoController.updateVideo,
  );
  app.delete(
    "/:id",
    { preHandler: [app.authenticate] },
    videoController.deleteVideo,
  );
}
