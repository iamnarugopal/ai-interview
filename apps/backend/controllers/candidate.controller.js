import emailTemplates from "../templates/email.templates.js";
import { getPublicId, validateFile } from "../utils/upload.utils.js";

export default function candidateController(app) {
  return {
    signup: async (req, reply) => {
      const {
        token,
        email: userEmail,
        first_name,
      } = await app.candidateService.signup(req.body);

      const verifyUrl = `${app.config.FRONTEND_URL}/candidate/verify-email?token=${token}`;
      const template = emailTemplates.verifyEmail({
        name: first_name,
        verifyUrl,
      });

      await app.mailer.sendMail({
        to: userEmail,
        subject: template.subject,
        html: template.html,
      });

      return reply.send({
        message: "Account created! Please verify your email.",
      });
    },
    login: async (req, reply) => {
      const { email, password, remember } = req.body;
      const user = await app.candidateService.login(email, password);

      if (!user) {
        return reply.code(401).send({
          message: "Invalid credentials",
        });
      }
      const isRemember = remember === true || remember === "true";
      const expiresIn = isRemember ? "30d" : "1d";

      const token = app.jwt.sign({ id: user.id }, { expiresIn });
      return reply.send({
        data: {
          ...user,
          token,
        },
      });
    },
    resendVerification: async (req, reply) => {
      const { email } = req.body;

      const {
        token,
        email: userEmail,
        first_name,
      } = await app.candidateService.resendVerificationToken(email);

      const verifyUrl = `${app.config.FRONTEND_URL}/candidate/verify-email?token=${token}`;

      const template = emailTemplates.verifyEmail({
        name: first_name,
        verifyUrl,
      });

      await app.mailer.sendMail({
        to: userEmail,
        subject: template.subject,
        html: template.html,
      });

      return reply.send({ message: "Verification email sent" });
    },
    verifyEmail: async (req, reply) => {
      const { token } = req.query;
      await app.candidateService.verifyEmail(token);
      return reply.send({ message: "Email verified successfully" });
    },
    forgotPassword: async (req, reply) => {
      const { email } = req.body;

      const { token, first_name } =
        await app.candidateService.forgotPassword(email);

      const resetUrl = `${app.config.FRONTEND_URL}/candidate/reset-password?token=${token}`;

      const template = emailTemplates.resetPassword({
        name: first_name,
        resetUrl,
      });

      await app.mailer.sendMail({
        to: email,
        subject: template.subject,
        html: template.html,
      });

      return reply.send({ message: "Password reset email sent" });
    },
    resetPassword: async (req, reply) => {
      const { token, password } = req.body;

      await app.candidateService.resetPassword(token, password);

      return reply.send({ message: "Password reset successfully" });
    },
    changePassword: async (req, reply) => {
      const userId = req.user.id;
      const { old_password, new_password } = req.body;
      await app.candidateService.changePassword(
        userId,
        old_password,
        new_password,
      );
      return reply.send({ message: "Password changed successfully" });
    },
    getProfile: async (req, reply) => {
      return reply.send({ data: req.user });
    },
    updateProfile: async (req, reply) => {
      const userId = req.user.id;
      const parts = req.parts();

      const fields = {};
      let fileBuffer = null;
      let fileName = null;

      // ✅ Step 1 - collect all parts
      for await (const part of parts) {
        if (part.file) {
          const chunks = [];
          for await (const chunk of part.file) chunks.push(chunk);
          fileBuffer = Buffer.concat(chunks);
          fileName = part.filename;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      // ✅ Step 2 - validate file if provided
      if (fileBuffer) {
        validateFile(fileName, fileBuffer, "image");
      }

      // ✅ Step 3 - delete old picture and upload new one
      let profilePictureUrl = null;
      if (fileBuffer) {
        if (req.user.profile_picture) {
          const publicId = getPublicId(req.user.profile_picture);
          await app.cloudinary.destroy(publicId);
        }
        const result = await app.cloudinary.upload(
          fileBuffer,
          "companies-profile-pictures",
          {
            resource_type: "image", // ← explicit, not "auto"
            eager_thumb: true,
          },
        );
        profilePictureUrl = result.optimized_url;
      }
      // ✅ Step 4 - update profile
      const user = await app.candidateService.updateProfile(userId, {
        ...fields,
        ...(profilePictureUrl && { profile_picture: profilePictureUrl }),
      });

      return reply.send({ data: user });
    },
    getDashboardData: async (req, reply) => {
      const candidate = req.user;
      const data = await app.candidateService.getDashboardData(candidate);
      return reply.send({ data });
    },
    fetchDetail: async (req, reply) => {
      const candidate = req.user;
      const { inviteUniqueId } = req.params;
      console.log(inviteUniqueId);
      
      const data = await app.candidateService.getJobDetail(
        candidate,
        inviteUniqueId,
      );
      return reply.send({
        data: data,
      });
    },
    saveAttempt: async (req, reply) => {
      const candidate = req.user;
      const parts = req.parts();
      let fileBuffer = null;
      let fileName = null;
      const fields = {};

      for await (const part of parts) {
        if (part.file) {
          const chunks = [];
          for await (const chunk of part.file) chunks.push(chunk);
          fileBuffer = Buffer.concat(chunks);
          fileName = part.filename;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      const data = await app.candidateService.saveAttempt({
        fileBuffer,
        fileName,
        invite_id: fields.invite_id,
        question_id: fields.question_id,
        question_video_id: fields.question_video_id,
        question: fields.question,
        question_explanation: fields.question_explanation,
      });

      return reply.send({
        data,
        message: "Attempt saved successfully",
      });
    },
    decreaseRetake: async (req, reply) => {
      const candidate = req.user;
      const { invite_id, question_id } = req.body;
      const data = await app.candidateService.decreaseRetake({
        invite_id,
        question_id,
      });

      return reply.send({
        data,
        message: "Retake decrease successfully",
      });
    },
  };
}
