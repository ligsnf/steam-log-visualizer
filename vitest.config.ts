import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@src': path.resolve(__dirname, 'web/src'),
      '@charts': path.resolve(__dirname, 'web/src/charts'),
      '@aggregations': path.resolve(__dirname, 'web/src/aggregations'),
      '@workers': path.resolve(__dirname, 'web/src/workers'),
      '@utils': path.resolve(__dirname, 'web/src/utils'),
      '@state': path.resolve(__dirname, 'web/src/state'),
      '@i18n': path.resolve(__dirname, 'web/src/i18n'),
      '@types': path.resolve(__dirname, 'web/src/types'),
    },
  },
  test: {
    include: ['tests/**/*.{test,spec}.ts'],
    globals: true,
    environment: 'jsdom',
    root: '.',
  },
});
