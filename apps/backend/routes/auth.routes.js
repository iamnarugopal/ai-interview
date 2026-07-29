import controllers from "../controllers/index.js";

export default async function authRoutes(app) {
  const { authController } = controllers(app);
  app.post(
    "/signup",
    {
      preHandler: [app.verifyCaptcha],
    },
    authController.signup,
  );
  app.post(
    "/login",
    {
      preHandler: [app.verifyCaptcha],
    },
    authController.login,
  );
  app.post("/resend-verification", authController.resendVerification);
  app.get("/verify-email", authController.verifyEmail);
  app.post("/forgot-password", authController.forgotPassword);
  app.post("/reset-password", authController.resetPassword);
  app.post(
    "/change-password",
    { preHandler: [app.authenticate] },
    authController.changePassword,
  );
  app.get("/me", { preHandler: [app.authenticate] }, authController.getProfile);
  app.patch(
    "/update-profile",
    { preHandler: [app.authenticate] },
    authController.updateProfile,
  );
  app.get(
    "/dashboard",
    { preHandler: [app.authenticate] },
    authController.getDashboardData,
  );
}
