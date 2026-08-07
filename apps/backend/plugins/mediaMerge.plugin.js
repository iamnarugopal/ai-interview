import fp from "fastify-plugin";

const POLL_INTERVAL_MS = 60_000;
const BATCH_LIMIT = 5;

export default fp(async (app) => {
  let timer = null;
  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;

    try {
      const count =
        await app.candidateInterviewService.processPendingMediaMerges(
          BATCH_LIMIT,
        );

      if (count > 0) {
        app.log.info({ count }, "Processed pending interview media merges");
      }
    } catch (error) {
      app.log.error({ err: error }, "Media merge poller failed");
    } finally {
      running = false;
    }
  };

  app.addHook("onReady", async () => {
    // Catch anything left pending after a restart
    void tick();
    timer = setInterval(() => {
      void tick();
    }, POLL_INTERVAL_MS);

    if (typeof timer.unref === "function") {
      timer.unref();
    }
  });

  app.addHook("onClose", async () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  });
});
