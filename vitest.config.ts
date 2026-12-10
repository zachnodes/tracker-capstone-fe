// Test setup for Vitest. Kept separate from vite.config.ts so tests don't run the
// TanStack Router plugin (which rewrites routeTree.gen.ts) or Tailwind.
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom", // a pretend browser, so components can render without a real one
    setupFiles: ["./src/app/tests/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    env: {
      VITE_API_URL: "http://api.test", // fake API address; fetch is mocked in the tests
    },
    css: false,
  },
});
