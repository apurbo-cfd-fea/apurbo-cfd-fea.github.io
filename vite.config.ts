import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { portfolio } from './src/data/portfolioData.ts';

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Fills the page title and description in index.html from portfolioData.ts. */
const siteMeta = (): Plugin => ({
  name: 'site-meta',
  transformIndexHtml: (html) =>
    html
      .replaceAll('%SITE_TITLE%', escapeHtml(portfolio.site.title))
      .replaceAll('%SITE_DESCRIPTION%', escapeHtml(portfolio.site.description)),
});

export default defineConfig({
  // Relative base: the same build works at https://<user>.github.io/<any-repo>/,
  // at https://<user>.github.io/, and on a custom domain. Safe here because the
  // site is a single page with no client-side routes.
  base: './',
  plugins: [react(), tailwindcss(), siteMeta()],
  build: {
    rolldownOptions: {
      output: {
        // Libraries in their own file: browsers keep it cached when only the content changes.
        codeSplitting: { groups: [{ name: 'vendor', test: /node_modules/ }] },
      },
    },
  },
});
