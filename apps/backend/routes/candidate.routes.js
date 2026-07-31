import controllers from "../controllers/index.js";

export default async function candidateRoutes(app) {
  const { candidateController } = controllers(app);
  app.post(
    "/signup",
    {
      preHandler: [app.verifyCaptcha],
    },
    candidateController.signup,
  );
  app.post(
    "/login",
    {
      preHandler: [app.verifyCaptcha],
    },
    candidateController.login,
  );
  app.post("/resend-verification", candidateController.resendVerification);
  app.get("/verify-email", candidateController.verifyEmail);
  app.post("/forgot-password", candidateController.forgotPassword);
  app.post("/reset-password", candidateController.resetPassword);
  app.post(
    "/change-password",
    { preHandler: [app.authenticateCandidate] },
    candidateController.changePassword,
  );
  app.get(
    "/me",
    { preHandler: [app.authenticateCandidate] },
    candidateController.getProfile,
  );
  app.patch(
    "/update-profile",
    { preHandler: [app.authenticateCandidate] },
    candidateController.updateProfile,
  );
  app.get(
    "/dashboard",
    { preHandler: [app.authenticateCandidate] },
    candidateController.getDashboardData,
  );

  app.get(
    "/job-detail/:inviteUniqueId",
    { preHandler: [app.authenticateCandidate] },
    candidateController.fetchDetail,
  );
  app.post(
    "/save-attempt",
    { preHandler: [app.authenticateCandidate] },
    candidateController.saveAttempt,
  );
  app.post(
    "/decrease-retake",
    { preHandler: [app.authenticateCandidate] },
    candidateController.decreaseRetake,
  );
}
