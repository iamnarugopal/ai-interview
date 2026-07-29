import fp from "fastify-plugin";
import nodemailer from "nodemailer";

export default fp(async (app) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: app.config.MAIL_USER,
      pass: app.config.MAIL_PASS,
    },
  });

  app.decorate("mailer", {
    sendMail: async ({ to, subject, html, ...options }) => {
      return transporter.sendMail({
        from: app.config.MAIL_FROM,
        to,
        subject,
        html,
        ...options,
      });
    },
  });
});