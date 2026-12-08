import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const cssPath = path.join(root, 'public', 'v1', 'gallery.css');

test('gallery-ring-stage has no unwanted box chrome and uses GPU transform parallax', () => {
  const css = fs.readFileSync(cssPath, 'utf8');
  const stageMatch = css.match(/\.gallery-ring-stage\s*\{([^}]*)\}/);
  assert.ok(stageMatch, '.gallery-ring-stage rule should exist');

  const stageBody = stageMatch[1];
  assert.doesNotMatch(stageBody, /\bborder\s*:/);
  assert.doesNotMatch(stageBody, /\bborder-radius\s*:/);
  assert.doesNotMatch(stageBody, /\bbackground\s*:/);
  assert.doesNotMatch(stageBody, /\boverflow\s*:\s*hidden\b/);

  const imgMatch = css.match(/\.gallery-ring__item\s+img\s*\{([^}]*)\}/);
  assert.ok(imgMatch, '.gallery-ring__item img rule should exist');
  assert.match(imgMatch[1], /will-change\s*:\s*transform/);
});

test('ringMath provides frame-rate-independent damping, inertia, front index, and centered parallax', async () => {
  const {
    stepRingAngle,
    decayVelocity,
    frontRingIndex,
    parallaxTranslateX,
  } = await import('../src/components/v1/ringMath.ts');

  // Frame-rate independence: two 16ms steps match one 32ms step
  const s1 = stepRingAngle(0, 100, 16);
  const s2 = stepRingAngle(s1, 100, 16);
  const single32 = stepRingAngle(0, 100, 32);
  assert.ok(Math.abs(s2 - single32) < 1e-6, `expected ${s2} ≈ ${single32}`);

  // Velocity decays smoothly toward 0
  const v1 = decayVelocity(1.5, 16);
  const v2 = decayVelocity(v1, 16);
  assert.ok(v1 > 0 && v1 < 1.5);
  assert.ok(v2 > 0 && v2 < v1);

  // Front index maps negative and positive rotations cleanly for 10 items (step = 36deg)
  assert.equal(frontRingIndex(0, 10), 0);
  assert.equal(frontRingIndex(-36, 10), 1);
  assert.equal(frontRingIndex(36, 10), 9);
  assert.equal(frontRingIndex(-360, 10), 0);

  // Parallax is 0 when card is dead center, symmetric on left/right
  assert.equal(parallaxTranslateX(0, 10, 0), 0);
  assert.equal(parallaxTranslateX(1, 10, -36), 0);
  const leftShift = parallaxTranslateX(0, 10, 36);
  const rightShift = parallaxTranslateX(0, 10, -36);
  assert.ok(Math.abs(leftShift + rightShift) < 1e-6);
  assert.ok(Math.abs(leftShift) > 0);
});
