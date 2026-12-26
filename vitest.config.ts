import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['{engine,web}/test/**/*.test.ts', 'packages/*/test/**/*.test.ts'] } });
