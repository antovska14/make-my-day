import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseConnectionString } from "./connection-string";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set");
}

const pool = new Pool({
  connectionString: databaseConnectionString(url),
  max: Number(process.env.DATABASE_POOL_MAX ?? 5),
});
attachDatabasePool(pool);

export const db = drizzle(pool, { schema });
