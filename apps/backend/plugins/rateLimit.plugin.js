import fp from "fastify-plugin";
import rateLimit from "@fastify/rate-limit";

async function rateLimitPlugin(app) {
  if (process.env.NODE_ENV === "development") return; // 👈 skip entirely in dev

  await app.register(rateLimit, {
    max: 3,
    timeWindow: "1 minute",
    keyGenerator: (req) => req.user?.id ?? req.ip,
    errorResponseBuilder: (req, context) => ({
      statusCode: 429,
      error: "Too Many Requests",
      message: `Too many requests. Try again in ${context.after}.`,
    }),
  });
}

export default fp(rateLimitPlugin);
