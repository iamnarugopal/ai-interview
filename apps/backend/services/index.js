import fp from "fastify-plugin";
import authService from "./auth.service.js";
import themeService from "./theme.service.js";
import countriesService from "./countries.service.js";
import jobService from "./job.service.js";
import videoService from "./video.service.js";
import invitationService from "./invitation.service.js";
import candidateService from "./candidate.service.js";
import candidateInterviewService from "./candidateInterview.service.js";
import elevenLabsService from "./elevenLabs.service.js";
import geminiService from "./gemini.service.js";
import testService from "./test.service.js";

export default fp(async (app) => {
  app.decorate("authService", authService(app));
  app.decorate("themeService", themeService(app));
  app.decorate("countriesService", countriesService(app));
  app.decorate("jobService", jobService(app));
  app.decorate("videoService", videoService(app));
  app.decorate("invitationService", invitationService(app));
  app.decorate("candidateService", candidateService(app));
  app.decorate("candidateInterviewService", candidateInterviewService(app));
  app.decorate("elevenLabsService", elevenLabsService(app));
  app.decorate("geminiService", geminiService(app));
  app.decorate("testService", testService(app));
});
