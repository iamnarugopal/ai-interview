import controllers from "../controllers/index.js";

export default async function (app) {
  const { countriesController } = controllers(app);
  app.get(
    "/",
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "1 minute",
          keyGenerator: (req) => req.ip,
        },
      },
    },
    countriesController.getCountries,
  );
  app.get(
    "/:id",
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "1 minute",
          keyGenerator: (req) => req.ip,
        },
      },
    },
    countriesController.getCountry,
  );
}
