import controllers from "../controllers/index.js";

export default async function themeRoutes(app) {
  const { themeController } = controllers(app);

  app.post(
    "/",
    { preHandler: [app.authenticate] },
    themeController.createTheme,
  );
  app.get("/", { preHandler: [app.authenticate] }, themeController.getThemes);
  app.get("/:id", { preHandler: [app.authenticate] }, themeController.getTheme);
  app.patch(
    "/:id",
    { preHandler: [app.authenticate] },
    themeController.updateTheme,
  );
  app.delete(
    "/:id",
    { preHandler: [app.authenticate] },
    themeController.deleteTheme,
  );
}
