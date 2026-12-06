import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The admin lives at /manage on the same origin as the API, so the session cookie just works.
export default defineConfig({
  base: '/manage/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    proxy: {
      '/api': 'http://localhost:4000',
      // Built-in gallery renders are served by the website; the API's server serves them in production.
      '/renders': 'http://localhost:4000',
    },
  },
});
