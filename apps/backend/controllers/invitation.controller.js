export default function invitationController(app) {
  return {
    createInvitation: async (req, reply) => {
      const companyId = Number(req.user.id);

      const { job_id, first_name, last_name, email, phone_code, phone_number } =
        req.body;

      const missingFields = [];

      if (!job_id) missingFields.push("Job");
      if (!first_name?.trim()) missingFields.push("First Name");
      if (!last_name?.trim()) missingFields.push("Last Name");
      if (!email?.trim()) missingFields.push("Email");
      if (!phone_code) missingFields.push("Phone Code");
      if (!phone_number?.trim()) missingFields.push("Phone Number");

      if (missingFields.length) {
        return reply.code(400).send({
          success: false,
          message: `${missingFields.join(", ")} ${
            missingFields.length > 1 ? "are" : "is"
          } required`,
        });
      }

      await app.invitationService.createInvitation(companyId, {
        job_id: Number(job_id),
        first_name: first_name.trim(),
        last_name: last_name.trim(),
        email: email.trim().toLowerCase(),
        phone_code,
        phone_number: phone_number.trim(),
      });

      return reply.code(201).send({
        success: true,
        message: "Invitation sent successfully!",
      });
    },
    getInvitations: async (req, reply) => {
      const companyId = req.user.id;
      const { job_id, status } = req.query;
      const jobs = await app.invitationService.getInvitations(
        companyId,
        job_id,
        status,
      );
      return reply.send({
        data: jobs,
      });
    },
    deleteInvitation: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      await app.invitationService.deleteInvitation(companyId, id);
      return reply.send({
        message: "Invitation deleted successfully!",
      });
    },
    updateInvitationStatus: async (req, reply) => {
      const { id } = req.params;
      const companyId = req.user.id;
      const { status } = req.body;

      await app.invitationService.updateInvitationStatus(companyId, {
        id,
        status,
      });

      const message = {
        1: "Candidate invited successfully",
        2: "Candidate evaluate successfully",
        3: "Candidate shortlisted successfully",
        4: "Candidate discarded successfully",
      };

      return reply.send({
        data: {
          status,
        },
        message: message[status],
      });
    },
    saveReview: async (req, reply) => {
      const companyId = req.user.id;
      const { invite_id, rating, review } = req.body;
      const data = await app.invitationService.saveReview(companyId, {
        invite_id,
        rating,
        review,
      });
      return reply.send(data);
    },
    getAttemptDetail: async (req, reply) => {
      const companyId = req.user.id;
      const { job_unique_id, invite_unique_id } = req.params;
      const data = await app.invitationService.getAttemptDetail(companyId, {
        job_unique_id,
        invite_unique_id,
      });
      return reply.send({
        data,
      });
    },
  };
}
