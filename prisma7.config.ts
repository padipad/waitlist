import { config as loadEnv } from "dotenv";
import { defineConfig } from "prisma/config";

// Next.js convention first, then plain .env as a fallback.
loadEnv({ path: ".env.local", quiet: true });
loadEnv({ quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Direct (non-pooled) Neon connection for CLI schema work and migrations.
  // The placeholder only lets `prisma generate` run in CI before secrets exist.
  datasource: {
    url:
      process.env.DIRECT_URL ??
      process.env.DATABASE_URL ??
      "postgresql://placeholder:placeholder@localhost:5432/placeholder",
  },
});
