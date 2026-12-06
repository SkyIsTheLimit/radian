import { defineConfig } from 'vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { redact } from '@tanstack/redact/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  ssr: { noExternal: true },
  plugins: [
    tailwindcss(),
    tanstackStart({
      router: {
        routesDirectory: './app/routes',
      },
    }),
    viteReact(),
    redact(),
  ],
})

export default config
