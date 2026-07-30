import fp from "fastify-plugin";

export default fp(async (app) => {
  app.decorate("authenticateCandidate", async (req, reply) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader?.startsWith("Bearer ")) {
        return reply.code(401).send({ message: "Unauthorized" });
      }

      const token = authHeader.split(" ")[1];
      const decoded = app.jwt.verify(token);

      const candidate = await app.candidateService.getUserById(decoded.id);

      if (!candidate) {
        return reply.code(401).send({ message: "Unauthorized" });
      }

      req.user = candidate;
    } catch {
      return reply.code(401).send({ message: "Unauthorized" });
    }
  });

  app.decorate("authenticateCompany", async (req, reply) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader?.startsWith("Bearer ")) {
        return reply.code(401).send({ message: "Unauthorized" });
      }

      const token = authHeader.split(" ")[1];
      const decoded = app.jwt.verify(token);

      const company = await app.authService.getUserById(decoded.id);

      if (!company) {
        return reply.code(401).send({ message: "Unauthorized" });
      }

      req.user = company;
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
