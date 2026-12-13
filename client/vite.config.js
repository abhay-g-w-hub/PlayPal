import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development (npm run dev), calls to /api are forwarded to the Express server.
// In Docker, Nginx does the same job (see nginx.conf).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: { '/api': 'http://localhost:5000' },
  },
});
