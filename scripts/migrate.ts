import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { databaseConnectionString } from "@/db/connection-string";

async function main() {
  // Preview deploys share the production database, so only production deploys change its schema.
  if (process.env.VERCEL_ENV === "preview") {
    console.log("Skipping migrations on a preview deploy");
    return;
  }

  // Neon's pooled connection is for app traffic; migrations use the direct one when it is set.
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  const pool = new Pool({ connectionString: databaseConnectionString(url), max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
    console.log("Database migrations applied");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
