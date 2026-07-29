const emailTemplates = {
  verifyEmail: ({ name, verifyUrl }) => ({
    subject: "Verify your email",
    html: `
      <h2>Hi ${name},</h2>
      <p>Click the link below to verify your email. This link expires in 1 hour.</p>
      <a href="${verifyUrl}" style="
        background:#4F46E5;
        color:white;
        padding:10px 20px;
        border-radius:5px;
        text-decoration:none;
      ">Verify Email</a>
      <p>If you didn't request this, ignore this email.</p>
    `,
  }),

  resetPassword: ({ name, resetUrl }) => ({
    subject: "Reset your password",
    html: `
    <h2>Hi ${name},</h2>
    <p>Click the link below to reset your password. This link expires in 1 hour.</p>
    <a href="${resetUrl}" style="
      background:#EF4444;
      color:white;
      padding:10px 20px;
      border-radius:5px;
      text-decoration:none;
    ">Reset Password</a>
    <p>If you didn't request this, ignore this email.</p>
  `,
  }),
};

export default emailTemplates;
