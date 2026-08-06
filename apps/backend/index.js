import Fastify from "fastify";
import plugins from "./plugins/index.js";
import routes from "./routes/index.js";

const app = Fastify({
  logger: true,
  bodyLimit: 50 * 1024 * 1024,
});

app.get("/", async () => {
  return { message: "Hello World" };
});

const start = async () => {
  try {
    await app.register(plugins);
    await app.register(routes, { prefix: "/api" });
    await app.listen({
      port: Number(process.env.PORT) || 5000,
      host: "0.0.0.0",
    });
    app.log.info(`🚀 Server running`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
