import controllers from "../controllers/index.js";

export default async function invitationRoutes(app) {
  const { invitationController } = controllers(app);

  app.post(
    "/",
    { preHandler: [app.authenticateCompany] },
    invitationController.createInvitation,
  );
  app.get(
    "/lookup-candidate",
    { preHandler: [app.authenticateCompany] },
    invitationController.lookupCandidateByEmail,
  );
  app.get(
    "/",
    { preHandler: [app.authenticateCompany] },
    invitationController.getInvitations,
  );
  app.get(
    "/candidates",
    { preHandler: [app.authenticateCompany] },
    invitationController.getCompanyCandidates,
  );
  app.delete(
    "/:id",
    { preHandler: [app.authenticateCompany] },
    invitationController.deleteInvitation,
  );
  app.patch(
    "/update-status/:id",
    { preHandler: [app.authenticateCompany] },
    invitationController.updateInvitationStatus,
  );
  app.patch(
    "/save-review",
    { preHandler: [app.authenticateCompany] },
    invitationController.saveReview,
  );
  app.get(
    "/attempt-detail/:job_unique_id/:invite_unique_id",
    { preHandler: [app.authenticateCompany] },
    invitationController.getAttemptDetail,
  );
}
