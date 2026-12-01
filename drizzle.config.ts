import { defineConfig } from "drizzle-kit";
export default defineConfig({
  schema: "./api/schema.ts",
  out: "./migrations",
  dialect: "sqlite",
});
