import fp from "fastify-plugin";

export default fp(async (app) => {
  // ✅ Global Success Formatter
  app.addHook("onSend", async (req, reply, payload) => {
    try {
      // Skip if no payload
      if (!payload) return payload;

      // Handle string payload
      const parsed =
        typeof payload === "string" ? JSON.parse(payload) : payload;

      // If already formatted, skip
      if (parsed?.success !== undefined) return JSON.stringify(parsed);

      if (reply.statusCode < 200 || reply.statusCode >= 300) {
        return JSON.stringify({
          success: false,
          message: parsed?.message || "Something went wrong",
        });
      }

      if (parsed?.data !== undefined) {
        return JSON.stringify({
          success: true,
          message: parsed?.message || "Success",
          data: parsed.data,
        });
      }

      return JSON.stringify({
        success: true,
        message: parsed?.message || "Success",
      });
      
    } catch (err) {
      return payload;
    }
  });

  // ❌ Global Error Handler
  app.setErrorHandler((err, req, reply) => {
    const statusCode = err.statusCode || 500;
    reply.code(statusCode).send({
      success: false,
      message: err.message || "Internal Server Error",
    });
  });
});
