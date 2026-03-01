import { defineConfig } from 'vite';

export default defineConfig({
  base: '/WebAR-Spatial-Playground/',
  server: {
    port: 3000,
    open: true,
  },
  build: {
    outDir: 'dist',
  },
});
