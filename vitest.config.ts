import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(process.cwd()) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    clearMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      include: [
        "lib/**/*.{ts,tsx}",
        "utils/**/*.{ts,tsx}",
        "store/**/*.{ts,tsx}",
        "components/FeedbackState.tsx",
        "components/DensityToggle.tsx",
        "components/KeyboardShortcuts.tsx",
        "components/ThemeToggle.tsx",
        "components/PasswordInput.tsx",
        "components/SearchInput.tsx",
        "components/Avatar.tsx",
        "components/ToastMessage.tsx",
      ],
      exclude: ["**/*.d.ts", "lib/swagger.ts", "store/providers.tsx", "store/store.ts", "store/store.tsx", "store/hooks.ts", "store/authusers/types.ts"],
      thresholds: {
        lines: 90,
        functions: 90,
        statements: 90,
        branches: 80,
      },
    },
  },
});
