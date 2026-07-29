export default function countriesService(app) {
  return {
    async fetchCountries() {
      const [rows] = await app.mysql.query("SELECT * FROM countries");
      return rows;
    },
    async fetchCountryById(id) {
      const [rows] = await app.mysql.query(
        "SELECT * FROM countries WHERE id = ?",
        [id],
      );
      return rows[0] || null;
    },
  };
}
