// Builds bloodvox-standalone.html: one HTML file with every script and style
// inlined, so the game runs from a double-click with no server, no network
// requests, no iframes and no CDN. Useful where GitHub Pages or a network is
// blocked, and as a portable copy of the game.
//
// Run with: npm run build:standalone

import { build } from 'vite';
import { readFile, writeFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import baseConfig from '../vite.config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Outside the project so a stray build never lands in the dev server's watch
// path and never survives a failed run.
const outDir = path.join(os.tmpdir(), 'bloodvox-standalone-build');
const outputFile = path.join(root, 'bloodvox-standalone.html');

function escapeScript(js) {
  // Inside a classic <script> element any literal "</script" would end the
  // script early. Escaping the slash is equivalent JavaScript in strings and
  // regular expressions, which is the only place that text can legally occur.
  return js.replace(/<\/script/gi, '<\\/script');
}

function escapeStyle(css) {
  return css.replace(/<\/style/gi, '<\\/style');
}

// Splice by index rather than String.replace: bundled JavaScript contains $&
// and $' sequences that String.replace would treat as replacement patterns.
function replaceOnce(haystack, needle, replacement) {
  const at = haystack.indexOf(needle);
  if (at === -1) throw new Error(`Could not find tag to replace: ${needle}`);
  return haystack.slice(0, at) + replacement + haystack.slice(at + needle.length);
}

async function inlineAssets(html) {
  let out = html;

  // Module preloads have nothing left to preload once everything is inline.
  out = out.replace(/[ \t]*<link\b[^>]*rel=["']modulepreload["'][^>]*>\s*/gi, '');

  // <link rel="stylesheet" href="..."> -> <style>
  const styleLinks = [...out.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)];
  for (const match of styleLinks) {
    const tag = match[0];
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
    if (!href) throw new Error(`Stylesheet tag has no href: ${tag}`);
    const cssPath = path.join(outDir, href.replace(/^\.?\//, ''));
    const css = await readFile(cssPath, 'utf8');
    out = replaceOnce(out, tag, `<style>\n${escapeStyle(css)}\n</style>`);
  }

  // <script src="..."> -> classic inline <script>
  // Vite places the entry script in <head> and relies on module scripts being
  // deferred. A classic inline script is not deferred: it would run before the
  // page body exists, so the game would find no <canvas> and never start.
  // Remove it from the head and append it at the end of the body instead, after
  // the inline boot/diagnostics script that must run first.
  const scripts = [...out.matchAll(/<script\b[^>]*src=["'][^"']+["'][^>]*>\s*<\/script>/gi)];
  if (scripts.length === 0) throw new Error('No script tags found to inline');
  const inlineScripts = [];
  for (const match of scripts) {
    const tag = match[0];
    const src = tag.match(/src=["']([^"']+)["']/i)?.[1];
    if (!src) throw new Error(`Script tag has no src: ${tag}`);
    const jsPath = path.join(outDir, src.replace(/^\.?\//, ''));
    const js = await readFile(jsPath, 'utf8');
    out = replaceOnce(out, tag, '');
    inlineScripts.push(`<script>\n${escapeScript(js)}\n</script>`);
  }

  const bodyEnd = out.lastIndexOf('</body>');
  if (bodyEnd === -1) throw new Error('Page has no </body> to append the game bundle');
  out = out.slice(0, bodyEnd) + inlineScripts.join('\n') + '\n' + out.slice(bodyEnd);

  const bootAt = out.indexOf('__bloodvoxAttachGL');
  const gameAt = out.lastIndexOf('<script>');
  if (bootAt === -1 || gameAt < bootAt) {
    throw new Error('The game bundle must be placed after the boot diagnostics script');
  }

  return out;
}

function assertSelfContained(html) {
  const problems = [];
  if (/<iframe\b/i.test(html)) problems.push('contains an <iframe>');
  if (/<(script|link|img|audio|video|source|embed|object)\b[^>]*\b(src|href)=["'](https?:)?\/\//i.test(html)) {
    problems.push('references an absolute http(s) URL');
  }
  if (/<(script|link|img|audio|video|source|embed|object)\b[^>]*\b(src|href)=["'](?![#?]|data:)[^"']+["']/i.test(html)) {
    problems.push('references a separate file');
  }
  if (/<link\b[^>]*rel=["'](stylesheet|modulepreload|preload)["']/i.test(html)) {
    problems.push('still links an external stylesheet or preload');
  }
  if (/<script\b[^>]*\bsrc=/i.test(html)) problems.push('still loads a script file');
  if (problems.length) throw new Error(`standalone build is not self-contained: ${problems.join(', ')}`);
}

try {
  await build({
    ...baseConfig,
    root,
    configFile: false,
    logLevel: 'warn',
    build: {
      ...baseConfig.build,
      outDir,
      emptyOutDir: true,
      cssCodeSplit: false,
      assetsInlineLimit: 100_000_000,
      modulePreload: false,
      // One deliberately large chunk: a size warning here would be noise.
      chunkSizeWarningLimit: 4000,
      rollupOptions: {
        ...baseConfig.build.rollupOptions,
        input: path.join(root, 'index.html'),
        // Unlike the normal build this must be one classic script, so it is
        // emitted as an IIFE with every dynamic import folded in.
        output: {
          format: 'iife',
          inlineDynamicImports: true,
          entryFileNames: 'app.js',
          assetFileNames: 'app.[ext]',
        },
      },
    },
  });

  const builtHtml = await readFile(path.join(outDir, 'index.html'), 'utf8');
  const standalone = await inlineAssets(builtHtml);
  assertSelfContained(standalone);

  await writeFile(outputFile, standalone, 'utf8');
  const { size } = await stat(outputFile);
  const js = await readFile(path.join(outDir, 'app.js'), 'utf8');

  console.log(`bloodvox-standalone.html  ${(size / 1024 / 1024).toFixed(2)} MiB (js ${(js.length / 1024).toFixed(0)} KiB inlined)`);
  console.log('self-contained: no iframes, no CDN, no external files');
} finally {
  await rm(outDir, { recursive: true, force: true });
}
