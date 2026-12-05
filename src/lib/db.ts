import "server-only";
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { seedIfEmpty } from "./seed";
import { syncComplianceTodos } from "./todos";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
let pool: pg.Pool | undefined;
let local: Promise<PGlite> | undefined;
let ready: Promise<void> | undefined;

/** Low-level query — does not run seed/sync. Used by bootstrap + public `sql`. */
export async function queryRaw<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await pool.query(text, params)).rows as T[];
  }
  local ??= startLocal().catch((error: unknown) => {
    local = undefined;
    throw error;
  });
  return (await (await local).query<T>(text, params)).rows;
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await ensureReady();
  return queryRaw<T>(text, params);
}

async function ensureReady(): Promise<void> {
  ready ??= (async () => {
    if (databaseUrl === "") {
      await queryRaw("select 1");
    }
    await seedIfEmpty(queryRaw);
    await syncComplianceTodos(queryRaw);
  })().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  await ready;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}

export type QueryFn = typeof queryRaw;
