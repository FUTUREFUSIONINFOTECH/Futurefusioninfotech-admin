import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],

  base: command === 'serve' ? '/' : './',

  server: {
    port: 3000,
    host: '0.0.0.0',
  },

  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
}));
