import { readFileSync } from "node:fs";
import path from "node:path";
import { newDb } from "pg-mem";

export function createTestPool() {
  const db = newDb();
  const schema = readFileSync(path.resolve(process.cwd(), "db/schema.sql"), "utf-8");
  db.public.none(schema);

  const { Pool } = db.adapters.createPg();
  return new Pool();
}
