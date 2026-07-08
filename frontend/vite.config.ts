import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    fs: { allow: ['..'] }, // allow importing shared/ types from the monorepo root
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
