import authController from "./auth.controller.js";
import countriesController from "./countries.controller.js";
import themeController from "./theme.controller.js";
import jobController from "./job.controller.js";
import videoController from "./video.controller.js";
import invitationController from "./invitation.controller.js";
import candidateController from "./candidate.controller.js";
import candidateInterviewController from "./candidateInterview.controller.js";
import testController from "./test.controller.js";

export default function (app) {
  return {
    authController: authController(app),
    countriesController: countriesController(app),
    themeController: themeController(app),
    jobController: jobController(app),
    videoController: videoController(app),
    invitationController: invitationController(app),
    candidateController: candidateController(app),
    candidateInterviewController: candidateInterviewController(app),
    testController: testController(app),
  };
}
