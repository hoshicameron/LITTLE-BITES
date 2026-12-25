import { defineConfig } from 'vite';

export default defineConfig({
  server: { host: '0.0.0.0', port: 12000, strictPort: false },
  preview: { host: '0.0.0.0', port: 12000 },
  build: { target: 'es2020', chunkSizeWarningLimit: 1600 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
