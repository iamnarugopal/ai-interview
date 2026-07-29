import fp from "fastify-plugin";
import authService from "./auth.service.js";
import themeService from "./theme.service.js";
import countriesService from "./countries.service.js";
import jobService from "./job.service.js";
import videoService from "./video.service.js";
import invitationService from "./invitation.service.js";
import candidateService from "./candidate.service.js";

export default fp(async (app) => {
  app.decorate("authService", authService(app));
  app.decorate("themeService", themeService(app));
  app.decorate("countriesService", countriesService(app));
  app.decorate("jobService", jobService(app));
  app.decorate("videoService", videoService(app));
  app.decorate("invitationService", invitationService(app));
  app.decorate("candidateService", candidateService(app));
});
