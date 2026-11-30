import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { initializeSqliteSchema } from "./init";
import * as schema from "./schema";
import { seedDatabase } from "./seed";

const dbFile = process.env.DATABASE_URL ?? path.join(process.cwd(), "data", "setlist.db");
fs.mkdirSync(path.dirname(dbFile), { recursive: true });

const sqlite = new Database(dbFile);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

initializeSqliteSchema(sqlite);

export const db = drizzle(sqlite, { schema });
export { sqlite };

let seeded = false;
export function ensureSeeded(): void {
  if (seeded) return;
  seedDatabase(db);
  seeded = true;
}
