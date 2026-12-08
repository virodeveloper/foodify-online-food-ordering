import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    testTimeout: 30_000,
    // The first integration run downloads a MongoDB binary for the in-memory server.
    hookTimeout: 180_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.js"],
      exclude: ["src/seed/seedData.js"],
      reporter: ["text", "html"],
      reportsDirectory: "coverage",
    },
  },
});
