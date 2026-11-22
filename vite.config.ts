import { defineConfig } from 'vitest/config';

// Relative Basis, damit die App unter https://<user>.github.io/<repo>/ ohne Anpassung läuft.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', target: 'es2022', sourcemap: false },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
