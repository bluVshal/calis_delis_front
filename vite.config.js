import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // In development the API runs on port 4000; in production VITE_API_URL points at it.
  // A fixed port of its own: the API sends visitors back here after payment, so the
  // address mustn't drift to 5174 or 5175 when other Vite projects are running.
  server: { port: 5180, strictPort: true, proxy: { '/api': 'http://localhost:4000' } },
  preview: { port: 5180, strictPort: true, proxy: { '/api': 'http://localhost:4000' } },
})
