import { fileURLToPath } from 'node:url';
import { defineConfig, searchForWorkspaceRoot } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { themeHtml } from './scripts/theme-html.js';
export default defineConfig({
  define: { 'import.meta.env.HIGHWATER_STANDALONE': true },
  plugins: [themeHtml(), svelte()],
  server: {
    fs: {
      allow: [
        searchForWorkspaceRoot(fileURLToPath(new URL('.', import.meta.url))),
        fileURLToPath(new URL('../data/kind-labels.json', import.meta.url)),
      ],
    },
  },
});
