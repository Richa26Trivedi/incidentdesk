import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // In development, /api is forwarded to the Express server.
  server: { proxy: { '/api': 'http://localhost:5050' } },
});
