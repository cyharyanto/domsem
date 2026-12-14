import { defineConfig } from "vitest/config";

// Curriculum and tooling tests. Site tests run against a build: see apps/web.
export default defineConfig({
  test: { include: ["packages/*/test/**/*.test.ts", "tooling/*/test/**/*.test.ts"] },
});
