import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { servicoLocal } from "./servico";

export default defineConfig({
  plugins: [react(), servicoLocal()],
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
