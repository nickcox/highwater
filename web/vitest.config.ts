import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  resolve: { conditions: ['browser'] },
  test: {
    environment: 'jsdom',
    // The visually hidden prefixes in CallOverview need their CSS for accessible names.
    css: { include: [/CallOverview\.svelte/] },
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.ts'],
    testTimeout: 10000,
  },
});
