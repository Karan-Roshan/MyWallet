import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // reachable from phones/laptops on the same Wi-Fi
    // Forward /api calls to the local mail server (`cd functions && npm run mail`).
    // Using the Firebase emulator instead? Set VITE_API_PROXY to its URL, e.g.
    // http://127.0.0.1:5001/<project-id>/asia-south1/api
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY || 'http://127.0.0.1:8787',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
      },
    },
  },
});
