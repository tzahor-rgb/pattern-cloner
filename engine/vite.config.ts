import { defineConfig } from 'vite';

/** One plain JavaScript file for Node.js, for the desktop version. */
export default defineConfig({
  root: import.meta.dirname,
  publicDir: false,
  build: { target: 'node18', minify: false, lib: { entry: 'src/index.ts', formats: ['cjs'], fileName: () => 'pattern-cloner-engine.cjs' } },
});
