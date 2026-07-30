import controllers from "../controllers/index.js";

export default async function themeRoutes(app) {
  const { themeController } = controllers(app);

  app.post(
    "/",
    { preHandler: [app.authenticateCompany] },
    themeController.createTheme,
  );
  app.get("/", { preHandler: [app.authenticateCompany] }, themeController.getThemes);
  app.get("/:id", { preHandler: [app.authenticateCompany] }, themeController.getTheme);
  app.patch(
    "/:id",
    { preHandler: [app.authenticateCompany] },
    themeController.updateTheme,
  );
  app.delete(
    "/:id",
    { preHandler: [app.authenticateCompany] },
    themeController.deleteTheme,
  );
}
