import { defineConfig } from "drizzle-kit"

export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/auth-schema.ts", "./src/site-schema.ts"],
  out: "./migrations",
  casing: "snake_case",
  dbCredentials: { url: process.env["DATABASE_URL"] ?? "" },
})
