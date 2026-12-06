import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Live totals, gallery and pledges come from the Express API (backend/, port 4000).
    proxy: { '/api': 'http://localhost:4000' },
  },
})
