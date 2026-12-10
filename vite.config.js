import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  cacheDir: 'node_modules/.vite',
  envDir: fileURLToPath(new URL('.', import.meta.url)),
  server: {
    fs: {
      allow: ['./user-driver', './admin', './node_modules'].map((path) => fileURLToPath(new URL(path, import.meta.url))),
    },
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
});
