import fp from "fastify-plugin";
import mysql from "@fastify/mysql";

export default fp(async (app) => {
  await app.register(mysql, {
    promise: true,
    host: app.config.DB_HOST,
    user: app.config.DB_USER,
    password: app.config.DB_PASSWORD,
    database: app.config.DB_NAME,
  });
  app.decorate("withTransaction", async (callback) => {
    const conn = await app.mysql.getConnection();
    try {
      await conn.beginTransaction();
      const result = await callback(conn);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  });
  try {
    await app.mysql.query("SELECT 1");
    app.log.info("✅ DB connected");
  } catch (err) {
    app.log.error("❌ DB connection failed", err);
    process.exit(1);
  }
});
