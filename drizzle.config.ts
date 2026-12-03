import { defineConfig } from "drizzle-kit";

// For Supabase Pro ($25/mo):
// - Runtime app uses DATABASE_URL (Supavisor Transaction Pooler :6543 or Session :5432)
// - Schema push / migrations prefer DIRECT_DATABASE_URL (Session Pooler :5432 or Direct :5432)
const migrationUrl =
  process.env.DIRECT_DATABASE_URL ||
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/ajinkya_tours";

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: migrationUrl,
  },
  strict: true,
  verbose: true,
});
