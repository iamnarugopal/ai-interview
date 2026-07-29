export default function countriesController(app) {
  return {
    getCountries: async (req, reply) => {
      const data = await app.countriesService.fetchCountries();
      return reply.send({ data });
    },
    getCountry: async (req, reply) => {
      const { id } = req.params;
      const data = await app.countriesService.fetchCountryById(id);
      if (!data) {
        return reply.status(404).send({ message: "Country not found" });
      }
      return reply.send({ data });
    },
  };
}
