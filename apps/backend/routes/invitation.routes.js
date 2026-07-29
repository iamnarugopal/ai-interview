import controllers from "../controllers/index.js";

export default async function invitationRoutes(app) {
  const { invitationController } = controllers(app);

  app.post(
    "/",
    { preHandler: [app.authenticate] },
    invitationController.createInvitation,
  );
  app.get(
    "/",
    { preHandler: [app.authenticate] },
    invitationController.getInvitations,
  );
  app.delete(
    "/:id",
    { preHandler: [app.authenticate] },
    invitationController.deleteInvitation,
  );
  app.patch(
    "/update-status/:id",
    { preHandler: [app.authenticate] },
    invitationController.updateInvitationStatus,
  );
  app.patch(
    "/save-review",
    { preHandler: [app.authenticate] },
    invitationController.saveReview,
  );
  app.get(
    "/attempt-detail/:job_unique_id/:invite_unique_id",
    { preHandler: [app.authenticate] },
    invitationController.getAttemptDetail,
  );
}
