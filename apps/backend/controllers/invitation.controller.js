export default function invitationController(app) {
  return {
    createInvitation: async (req, reply) => {
      const companyId = Number(req.user.id);

      let { job_id, first_name, last_name, email, phone_code, phone_number } =
        req.body;

      const missingFields = [];

      if (!job_id) missingFields.push("Job");
      if (!email?.trim()) missingFields.push("Email");

      if (missingFields.length) {
        return reply.code(400).send({
          success: false,
          message: `${missingFields.join(", ")} ${
            missingFields.length > 1 ? "are" : "is"
          } required`,
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      // If candidate account exists, force invite details from account
      const lookup =
        await app.invitationService.lookupCandidateByEmail(normalizedEmail);

      if (lookup.exists && lookup.candidate) {
        first_name = lookup.candidate.first_name;
        last_name = lookup.candidate.last_name;
        phone_code = lookup.candidate.phone_code;
        phone_number = lookup.candidate.phone_number;
      }

      const detailMissing = [];
      if (!first_name?.trim()) detailMissing.push("First Name");
      if (!last_name?.trim()) detailMissing.push("Last Name");
      if (!phone_code) detailMissing.push("Phone Code");
      if (!phone_number?.trim()) detailMissing.push("Phone Number");

      if (detailMissing.length) {
        return reply.code(400).send({
          success: false,
          message: `${detailMissing.join(", ")} ${
            detailMissing.length > 1 ? "are" : "is"
          } required`,
        });
      }

      await app.invitationService.createInvitation(companyId, {
        job_id: Number(job_id),
        first_name: first_name.trim(),
        last_name: last_name.trim(),
        email: normalizedEmail,
        phone_code,
        phone_number: phone_number.trim(),
      });

      return reply.code(201).send({
        success: true,
        message: "Invitation sent successfully!",
        data: {
          candidate_exists: lookup.exists,
        },
      });
    },
    lookupCandidateByEmail: async (req, reply) => {
      const { email } = req.query;
      const data = await app.invitationService.lookupCandidateByEmail(email);
      return reply.send({
        data,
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
    getCompanyCandidates: async (req, reply) => {
      const companyId = req.user.id;
      const { status } = req.query;
      const data = await app.invitationService.getCompanyCandidates(
        companyId,
        status,
      );
      return reply.send({
        data,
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
        3: "Candidate moved to review successfully",
        4: "Candidate shortlisted successfully",
        5: "Candidate rejected successfully",
        7: "Invitation cancelled successfully",
      };

      return reply.send({
        data: {
          status,
        },
        message: message[status] || "Status updated successfully",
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
