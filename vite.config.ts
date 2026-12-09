
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  // GitHub Pages repository path
  base: '/Futurefusioninfotech-admin/',

  server: {
    port: 3000,
    host: '0.0.0.0',
  },

  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
