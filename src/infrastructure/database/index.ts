import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function withDatabase<T>(query: (db: DatabaseSync) => T): T {
  const directory =
    process.env["PLANNER_DATA_DIR"] || join(process.cwd(), ".data");
  mkdirSync(directory, { recursive: true });
  const db = new DatabaseSync(join(directory, "planner.sqlite"));
  try {
    db.exec(`PRAGMA busy_timeout=3000;
      CREATE TABLE IF NOT EXISTS plans (
      id INTEGER PRIMARY KEY,
      minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 480),
      blocks INTEGER NOT NULL CHECK(blocks BETWEEN 1 AND 20)
      ) STRICT;`);
    return query(db);
  } finally {
    db.close();
  }
}
