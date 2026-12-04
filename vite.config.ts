import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { redact } from "@tanstack/redact/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  ssr: { noExternal: true },
  plugins: [
    tailwindcss(),
    tanstackStart({
      router: {
        routesDirectory: "./app/routes",
      },
    }),
    react(),
    redact(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
})
