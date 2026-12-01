import { build } from 'esbuild';
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';

mkdirSync('dist/extension', { recursive: true });

// 1. Extension content script
await build({
  entryPoints: ['src/content.ts'],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  outfile: 'dist/extension/content.js',
});
copyFileSync('extension/manifest.json', 'dist/extension/manifest.json');

// 2. Bookmarklet (minified, inline: resa3 may block external scripts)
await build({
  entryPoints: ['src/content.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  outfile: 'dist/bookmarklet.js',
});
const code = readFileSync('dist/bookmarklet.js', 'utf8').trim();
// The web app prepends `window.__YR_PROFILE__={...};` before this code.
writeFileSync('dist/bookmarklet.txt', 'javascript:' + encodeURIComponent(code));
console.log('helper built: dist/extension, dist/bookmarklet.txt');
