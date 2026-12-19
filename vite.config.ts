import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { servicoLocal } from "./servico";

export default defineConfig({
  plugins: [react(), servicoLocal()],
  // O Tauri abre sempre esta porta. É também a que guarda os livros no navegador.
  server: { port: 5173, strictPort: true, watch: { ignored: ["**/src-tauri/**"] } },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
