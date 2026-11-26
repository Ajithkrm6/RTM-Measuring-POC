import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    middlewareMode: false,
    cors: true,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  },
})
