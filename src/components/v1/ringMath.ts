/** Normalize an angle in degrees to [-180, 180). */
export function wrapSignedDeg(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

/** Frame-rate-independent exponential smoothing toward target rotation. */
export function stepRingAngle(current: number, target: number, dtMs: number, stiffness = 10): number {
  const dt = Math.max(0, dtMs) / 1000;
  return target + (current - target) * Math.exp(-stiffness * dt);
}

/** Frame-rate-independent angular velocity decay for drag inertia. */
export function decayVelocity(velocity: number, dtMs: number, friction = 5.5): number {
  const dt = Math.max(0, dtMs) / 1000;
  return velocity * Math.exp(-friction * dt);
}

/** Index [0, count - 1] of the card closest to facing the viewer. */
export function frontRingIndex(rot: number, count: number): number {
  if (count <= 0) return 0;
  const step = 360 / count;
  const raw = Math.round(-rot / step);
  return ((raw % count) + count) % count;
}

/** GPU translateX percentage for inner image parallax, centered at 0 when facing front. */
export function parallaxTranslateX(index: number, count: number, rot: number, maxShift = 9): number {
  if (count <= 0) return 0;
  const step = 360 / count;
  const rel = wrapSignedDeg(rot + index * step);
  return (rel / 180) * maxShift;
}
