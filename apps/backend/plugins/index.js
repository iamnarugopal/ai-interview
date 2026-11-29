import fp from "fastify-plugin";
import corsPlugin from "./cors.plugin.js";
import envPlugin from "./env.plugin.js";
import dbPlugin from "./db.plugin.js";
import multipartPlugin from "./multipart.plugin.js";
import bcryptPlugin from "./bcrypt.plugin.js";
import cookiesPlugin from "./cookies.plugin.js";
import jwtPlugin from "./jwt.plugin.js";
import middlewarePlugin from "./middleware.js";
import servicesPlugin from "../services/index.js";
import responseFormatterPlugin from "./responseFormatter.plugin.js";
import mailerPlugin from "./mailer.plugin.js";
import cloudinaryPlugin from "./cloudinary.plugin.js";
import rateLimitPlugin from "./rateLimit.plugin.js";
import mediaMergePlugin from "./mediaMerge.plugin.js";
import websocketPlugin from "./websocket.plugin.js";

async function plugins(app) {
  await app.register(envPlugin);
  await app.register(corsPlugin);
  await app.register(websocketPlugin);
  await app.register(rateLimitPlugin);
  await app.register(cookiesPlugin);
  await app.register(dbPlugin);
  await app.register(jwtPlugin);
  await app.register(bcryptPlugin);
  await app.register(servicesPlugin);
  await app.register(multipartPlugin);
  await app.register(middlewarePlugin);
  await app.register(responseFormatterPlugin);
  await app.register(mailerPlugin);
  await app.register(cloudinaryPlugin);
  await app.register(mediaMergePlugin);
}

export default fp(plugins);