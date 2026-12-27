import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
    // Evita conflito quando houver testes de integração usando o mesmo banco de teste
    fileParallelism: false,
  },
});
