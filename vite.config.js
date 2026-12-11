import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  cacheDir: 'node_modules/.vite',
  envDir: fileURLToPath(new URL('.', import.meta.url)),
  server: {
    host: '0.0.0.0',
    fs: {
      allow: ['./user-driver', './admin', './node_modules'].map((path) => fileURLToPath(new URL(path, import.meta.url))),
    },
    proxy: {
      // This target is reached by the Vite server on the development PC, not by the browser.
      '/api': 'http://127.0.0.1:8000',
    },
  },
  preview: {
    host: '0.0.0.0',
  },
});
