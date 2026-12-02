import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    middlewareMode: false,
    cors: true,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  },
})
