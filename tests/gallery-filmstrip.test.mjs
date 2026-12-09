import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const cssPath = path.join(root, 'public', 'v1', 'gallery.css');
const htmlPath = path.join(root, 'dist', 'v1', 'gallery', 'index.html');

test('gallery.css keeps filmstrip marquee running even under prefers-reduced-motion', () => {
  const css = fs.readFileSync(cssPath, 'utf8');

  assert.match(css, /@keyframes\s+gallery-marquee\s*\{/);
  assert.match(css, /\.gallery-filmstrip__track\s*\{[^}]*animation:\s*gallery-marquee\s+42s\s+linear\s+infinite/);

  const reducedBlock = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*)\}\s*$/);
  assert.ok(reducedBlock, 'prefers-reduced-motion block should exist');

  const block = reducedBlock[1];
  assert.doesNotMatch(block, /\.gallery-filmstrip__track\s*\{[^}]*animation:\s*none/);
  assert.match(
    block,
    /\.gallery-filmstrip__track\s*\{[^}]*animation:\s*gallery-marquee\s+42s\s+linear\s+infinite\s*!important/,
  );
  assert.match(
    block,
    /\.gallery-filmstrip__viewport:hover\s+\.gallery-filmstrip__track[\s\S]*animation-play-state:\s*paused\s*!important/,
  );
});

// Archived: /v1/gallery now uses GalleryJustified (Variant B) instead of the filmstrip default.
// test('built gallery HTML renders duplicated filmstrip frames for seamless loop', () => {
//   const html = fs.readFileSync(htmlPath, 'utf8');
//   const trackMatch = html.match(/<div class="gallery-filmstrip__track"[^>]*>([\s\S]*?)<\/div>/);
//   assert.ok(trackMatch, 'filmstrip track should exist in built HTML');
//
//   const buttons = trackMatch[1].match(/<button\b[^>]*class="gallery-film"[^>]*>/g) || [];
//   assert.ok(buttons.length >= 2 && buttons.length % 2 === 0, 'filmstrip should have an even, non-empty duplicated set of buttons');
//
//   const hiddenButtons = buttons.filter((b) => b.includes('aria-hidden="true"'));
//   assert.equal(hiddenButtons.length, buttons.length / 2, 'second half of filmstrip buttons should be aria-hidden="true"');
// });
