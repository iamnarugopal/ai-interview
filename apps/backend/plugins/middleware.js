import fp from "fastify-plugin";

export default fp(async (app) => {
  app.decorate("authenticate", async (req, reply) => {
    try {
      const authHeader = req.headers?.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return reply.code(401).send({ message: "Unauthorized" });
      }
      const token = authHeader.split(" ")[1];
      const decoded = app.jwt.verify(token);

      const user = await app.authService.getUserById(decoded.id);

      if (!user) {
        return reply.code(401).send({ message: "Unauthorized" });
      }

      req.user = user;
    } catch {
      return reply.code(401).send({ message: "Unauthorized" });
    }
  });

  app.decorate("verifyCaptcha", async (req, reply) => {
    if (process.env.NODE_ENV === "development") {
      return true;
    }
    try {
      const { recaptcha_token } = req.body;
      if (!recaptcha_token) {
        return reply.code(400).send({
          message: "reCaptcha token missing",
        });
      }
      await app.authService.verifyRecaptcha(recaptcha_token);
    } catch (err) {
      return reply.code(400).send({
        message: err.message || "reCaptcha verification failed",
      });
    }
  });
});
