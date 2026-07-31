import authRoutes from "./auth.routes.js";
import themeRoutes from "./theme.routes.js";
import countriesRoutes from "./countries.routes.js";
import jobRoutes from "./job.routes.js";
import videosRoutes from "./videos.routes.js";
import invitationRoutes from "./invitation.routes.js";
import candidateRoutes from "./candidate.routes.js";
import candidateInterviewRoutes from "./candidateInterview.routes.js";
import testRoutes from "./test.routes.js";

export default async function (app) {
  app.register(authRoutes, { prefix: "/auth" });
  app.register(themeRoutes, { prefix: "/themes" });
  app.register(countriesRoutes, { prefix: "/countries" });
  app.register(jobRoutes, { prefix: "/jobs" });
  app.register(videosRoutes, { prefix: "/videos" });
  app.register(invitationRoutes, { prefix: "/invitation" });
  app.register(candidateRoutes, { prefix: "/candidate" });
  app.register(candidateInterviewRoutes, { prefix: "/candidate/interview" });
  app.register(testRoutes, { prefix: "/test" });
}
