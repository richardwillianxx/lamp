import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://lampada:lampada@localhost:5432/lampada_test",
      JWT_SECRET: "segredo-de-teste",
    },
    fileParallelism: false,
  },
});
