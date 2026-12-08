import path from "path";
import { defineProject } from "vitest/config";

export default defineProject({
  esbuild: { jsx: "automatic" },
  // The tests do not need Tailwind. The PostCSS config of the app runs it,
  // and it looks for its config in the working directory, the root of the
  // repo. It does not find it there, and it warns about the empty content.
  css: { postcss: { plugins: [] } },
  test: {
    include: ["test/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
    fileParallelism: false,
    maxWorkers: 1,
  },
  resolve: {
    alias: {
      "~": path.resolve(__dirname, "src"),
    },
  },
});
