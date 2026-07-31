import fp from "fastify-plugin";

export default fp(async (app) => {
  // Global Success Formatter
  app.addHook("onSend", async (req, reply, payload) => {
    try {
      // Don't modify empty responses
      if (payload === undefined || payload === null) {
        return payload;
      }

      // ==========================================
      // Skip binary/file/media responses
      // ==========================================

      if (Buffer.isBuffer(payload)) {
        return payload;
      }

      const contentType = reply.getHeader("content-type");

      if (
        typeof contentType === "string" &&
        !contentType.includes("application/json")
      ) {
        return payload;
      }

      // ==========================================
      // JSON formatter
      // ==========================================

      const parsed =
        typeof payload === "string"
          ? JSON.parse(payload)
          : payload;

      // Already formatted
      if (parsed?.success !== undefined) {
        return JSON.stringify(parsed);
      }

      // Error response
      if (
        reply.statusCode < 200 ||
        reply.statusCode >= 300
      ) {
        return JSON.stringify({
          success: false,
          message:
            parsed?.message ||
            "Something went wrong",
        });
      }

      // Response containing data
      if (parsed?.data !== undefined) {
        return JSON.stringify({
          success: true,
          message:
            parsed?.message || "Success",
          data: parsed.data,
        });
      }

      // Generic success
      return JSON.stringify({
        success: true,
        message:
          parsed?.message || "Success",
      });
    } catch (err) {
      // If payload isn't JSON, don't touch it
      return payload;
    }
  });

  // Global Error Handler
  app.setErrorHandler((err, req, reply) => {
    const statusCode =
      err.statusCode || 500;

    reply.code(statusCode).send({
      success: false,
      message:
        err.message ||
        "Internal Server Error",
    });
  });
});