import fp from "fastify-plugin";
import bcrypt from "bcrypt";

export default fp(async (app) => {
  app.decorate("bcrypt", bcrypt);
});
