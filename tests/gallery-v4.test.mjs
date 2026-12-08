import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const protoPath = path.join(root, 'src', 'components', 'v1', 'GalleryV4Prototype.astro');
const builtHtmlPath = path.join(root, 'dist', 'v1', 'gallery-v4', 'index.html');

test('readImageDimensions returns EXIF-oriented natural dimensions for JPEG and WebP gallery photos', async () => {
  const { readImageDimensions } = await import('../src/components/v1/imageDimensions.ts');

  const cases = [
    { file: 'public/gallery/DSC_0303.JPG', width: 4000, height: 6016 },
    { file: 'public/gallery/IMG_6864.JPG', width: 3456, height: 5184 },
    { file: 'public/gallery/LRM_EXPORT_20181109_115447.jpg', width: 4032, height: 1960 },
    { file: 'public/gallery/extracted/instagram/ig_04.webp', width: 1440, height: 1800 },
    { file: 'public/gallery/extracted/linkedin/li_04.jpg', width: 800, height: 1422 },
  ];

  for (const expected of cases) {
    const dims = readImageDimensions(path.join(root, expected.file));
    assert.deepEqual(
      { width: dims.width, height: dims.height },
      { width: expected.width, height: expected.height },
      `${expected.file} dimensions should match browser-rendered natural size`,
    );
  }
});

test('GalleryV4Prototype preserves vertical scroll reveal even under prefers-reduced-motion', () => {
  const src = fs.readFileSync(protoPath, 'utf8');

  // Script must not dump .is-visible on all plates when reduceMotion is true
  assert.doesNotMatch(src, /if\s*\(\s*reduceMotion\s*\|\|\s*!\('IntersectionObserver' in window\)/);

  // Scoped CSS must not disable .collage-plate reveal transitions under prefers-reduced-motion
  const reducedMatch = src.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\s*\}/);
  if (reducedMatch) {
    assert.doesNotMatch(reducedMatch[1], /\.collage-plate[\s\S]*?opacity:\s*1\s*!important/);
    assert.doesNotMatch(reducedMatch[1], /\.collage-plate[\s\S]*?transition:\s*none\s*!important/);
  }
});

test('built gallery-v4 HTML gives every plate its exact orientation-corrected aspect ratio with no forced crops', async () => {
  const { readImageDimensions } = await import('../src/components/v1/imageDimensions.ts');
  const html = fs.readFileSync(builtHtmlPath, 'utf8');

  const plateMatches = [...html.matchAll(/<figure\b[^>]*class="[^"]*collage-plate[^"]*"[^>]*style="([^"]*)"[^>]*>[\s\S]*?<img\b[^>]*src="([^"]+)"/g)];
  assert.ok(plateMatches.length >= 250, `expected all 3 variant panels of plates in built HTML, got ${plateMatches.length}`);

  for (const [, styleAttr, imgSrc] of plateMatches) {
    const arMatch = styleAttr.match(/aspect-ratio:\s*(\d+)\s*\/\s*(\d+)/);
    assert.ok(arMatch, `plate for ${imgSrc} should declare exact integer width / height aspect-ratio, got style="${styleAttr}"`);

    const dims = readImageDimensions(path.join(root, 'public', imgSrc));
    assert.equal(Number(arMatch[1]), dims.width, `width mismatch for ${imgSrc}`);
    assert.equal(Number(arMatch[2]), dims.height, `height mismatch for ${imgSrc}`);
  }
});
