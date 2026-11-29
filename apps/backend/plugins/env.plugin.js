import fp from "fastify-plugin";
import fastifyEnv from "@fastify/env";

export default fp(async (app) => {
  const schema = {
    type: "object",
    required: ["DB_HOST"],
    properties: {
      DB_NAME: { type: "string" },
      DB_HOST: { type: "string" },
      DB_USER: { type: "string" },
      DB_PASSWORD: { type: "string" },
      JWT_SECRET: { type: "string" },
      RECAPTCHA_SECRET_KEY: { type: "string" },
      MAIL_USER: { type: "string" },
      MAIL_PASS: { type: "string" },
      FRONTEND_URL: { type: "string" },
      CLOUDINARY_CLOUD_NAME: { type: "string" },
      CLOUDINARY_API_KEY: { type: "string" },
      CLOUDINARY_API_SECRET: { type: "string" },
      GEMINI_API_KEY: { type: "string" },
      GEMINI_MODEL: { type: "string" },
      ELEVENLABS_API_KEY: { type: "string" },
      ELEVENLABS_VOICE_ID: { type: "string" },
      CARTESIA_API_KEY: { type: "string" },
      CARTESIA_VOICE_ID: { type: "string" },
      CARTESIA_MODEL: { type: "string", default: "sonic-3" },
      VOICE_PROVIDER: { type: "string", default: "cartesia" },
      TTS_PROVIDER: { type: "string", default: "cartesia" },
    },
  };
  await app.register(fastifyEnv, {
    dotenv: true,
    schema,
    confKey: "config",
  });
});
