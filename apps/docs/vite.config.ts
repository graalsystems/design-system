// SPDX-License-Identifier: Apache-2.0
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// The showcase is private and never published: a plain single-page build, served by `vite preview`
// for the Playwright suite.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `sonner` is a dependency of @graal/react, which does not re-export `toast`: the showcase reaches the very
  // same copy (same real path, so one module instance) instead of declaring a second dependency.
  resolve: {
    alias: { sonner: fileURLToPath(new URL('../../packages/react/node_modules/sonner', import.meta.url)) },
  },
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
  build: { chunkSizeWarningLimit: 4000 },
});
