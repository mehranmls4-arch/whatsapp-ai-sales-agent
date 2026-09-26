import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

declare global {
  var __novahomePgPool: Pool | undefined;
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and configure it.");
}

// Reuse the pool across hot-reloads in dev to avoid exhausting connections.
const pool =
  global.__novahomePgPool ??
  new Pool({
    connectionString,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  global.__novahomePgPool = pool;
}

export const db = drizzle(pool, { schema });
export type Db = typeof db;
