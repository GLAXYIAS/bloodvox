import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Extra dev-server hostnames are supplied per process (e.g. the cloud preview
// domain) so no machine-specific hostname is baked into the repo.
const extraHosts = (process.env.VITE_ALLOWED_HOSTS || '')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

export default defineConfig({
  // Relative asset paths keep the build working from any location: GitHub Pages
  // (/bloodvox/), a plain static server at the domain root, a subfolder, or a
  // URL-rewriting proxy. Absolute paths break in all but the first case.
  base: './',
  server: {
    host: '0.0.0.0',
    port: 3001,
    strictPort: true,
    allowedHosts: extraHosts,
  },
  build: {
    // Transpile optional chaining and other post-ES2017 syntax so the bundle
    // also parses in older browsers.
    target: 'es2017',
    // Match the CSS to those same browsers. Without this the minifier rewrites
    // the four-position fallbacks back into `inset`, which the oldest browsers
    // the game now supports do not understand.
    cssTarget: 'chrome70',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        lab: fileURLToPath(new URL('./ragdoll-lab.html', import.meta.url)),
      },
    },
  },
});
