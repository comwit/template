import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(
        new URL("./tests/server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // 테스트는 실제 API 경로를 본다. 견본은 sample-course 테스트가 직접 부른다.
    env: { NEXT_PUBLIC_COURSE_MODE: "live" },
    testTimeout: 15000,
    fileParallelism: false,
    restoreMocks: true,
  },
});
