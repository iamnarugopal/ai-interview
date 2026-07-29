import { v4 as uuidv4 } from "uuid";

export const generateSlug = (title) => {
  return title
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
};

export const generateSafeUniqueID = async (db, table, column, length = 5) => {
  let uniqueID;
  let exists = true;

  while (exists) {
    const min = Math.pow(10, length - 1); // 5 digits → 10000
    const max = Math.pow(10, length) - 1; // 5 digits → 99999
    const random = Math.floor(min + Math.random() * (max - min + 1));

    uniqueID = random.toString();
    const [rows] = await db.query(
      `SELECT 1 FROM ${table} WHERE ${column} = ? LIMIT 1`,
      [uniqueID],
    );
    exists = rows.length > 0;
  }

  return uniqueID;
};
