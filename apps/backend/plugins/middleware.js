import fp from "fastify-plugin";

export default fp(async (app) => {
  // Companies and candidates have separate ID sequences, so the token's role
  // must match before its ID is looked up
  const verifyToken = async (token, role, getUserById, req, reply) => {
    try {
      const decoded = app.jwt.verify(token);

      if (decoded.role !== role) {
        return reply.code(401).send({ message: "Unauthorized" });
      }

      const user = await getUserById(decoded.id);

      if (!user) {
        return reply.code(401).send({ message: "Unauthorized" });
      }

      req.user = user;
    } catch {
      return reply.code(401).send({ message: "Unauthorized" });
    }
  };

  const verifyCandidateToken = (token, req, reply) =>
    verifyToken(
      token,
      "candidate",
      (id) => app.candidateService.getUserById(id),
      req,
      reply,
    );

  const verifyCompanyToken = (token, req, reply) =>
    verifyToken(
      token,
      "company",
      (id) => app.authService.getUserById(id),
      req,
      reply,
    );

  const authenticateBearer = (verify) => async (req, reply) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return reply.code(401).send({ message: "Unauthorized" });
    }

    return verify(authHeader.split(" ")[1], req, reply);
  };

  app.decorate(
    "authenticateCandidate",
    authenticateBearer(verifyCandidateToken),
  );

  // Browsers can't set an Authorization header on a WebSocket, so the token
  // arrives as the subprotocol pair ["bearer", <token>]. Unlike a query
  // string, this keeps it out of request URL logs.
  app.decorate("authenticateCandidateSocket", async (req, reply) => {
    const [scheme, token] = (req.headers["sec-websocket-protocol"] ?? "")
      .split(",")
      .map((value) => value.trim());

    if (scheme !== "bearer" || !token) {
      return reply.code(401).send({ message: "Unauthorized" });
    }

    return verifyCandidateToken(token, req, reply);
  });

  app.decorate("authenticateCompany", authenticateBearer(verifyCompanyToken));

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
