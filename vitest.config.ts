import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      passWithNoTests: true,
      coverage: {
        provider: 'v8',
        include: ['src/lib/**/*.ts'],
        exclude: ['**/*.test.ts'],
        thresholds: { lines: 90, branches: 90 },
      },
    },
  }),
);
