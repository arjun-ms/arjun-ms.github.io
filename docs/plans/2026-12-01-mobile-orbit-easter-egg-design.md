# Mobile Orbit Easter Egg Design

Date: 2026-12-01
Branch: `motions`

## Problem

The desktop `orbit` easter egg only works with a physical keyboard. Mobile users currently get nothing:

- `.motion-hero-stage` is only created when `(hover: hover) and (pointer: fine)` matches.
- `.motion-hero-stage` is hidden below `720px`.
- The trigger is a `keydown` buffer that mobile users cannot reach.

The goal is to let mobile users trigger the same 10-second orb, planetary-ring, and moonlet speed boost by double-tapping the 3D element.

## Decisions

- Trigger: double-tap the 3D element.
- Placement: small top-right orb on mobile.
- Hint: none. It stays a true easter egg.
- Reduced motion: a double-tap temporarily boosts motion for 10 seconds, then restores the user's previous motion state. This intentionally overrides reduced motion for that window, per user decision.
- Desktop keyboard trigger remains unchanged.

## Approaches considered

1. **Shared double-tap detector on the stage (chosen).**
   Detect two quick pointer-down events with a small movement tolerance. Reliable on touch, avoids double-tap zoom, and can share one `triggerOrbit()` function with desktop.

2. **Native `dblclick` event.**
   Less code, but inconsistent on touch and often suppressed by browser double-tap zoom.

3. **Double-tap anywhere on the hero.**
   Easier to hit, but too easy to fire accidentally while scrolling or selecting text.

## Architecture

### `public/motion.js`

- Move `toast()` state and `triggerOrbit()` above the reduced-motion return so both normal and reduced-motion modes can use them.
- Always inject `.motion-hero-stage` into every hero, regardless of hover capability.
- Keep pointer parallax limited to hover-capable devices.
- Add `initOrbitTap()`:
  - listen for `pointerdown` on `.motion-hero-stage`,
  - accept two taps within roughly 300ms,
  - require movement under roughly 32px between taps,
  - call the shared `triggerOrbit()`.
- Add `Enter` / `Space` support on the stage for keyboard accessibility.
- Keep the existing `orbit` keyboard buffer.
- When motion is normally off or reduced:
  - double-tap adds `html.motion-ok`,
  - runs the boost for 10 seconds,
  - then removes `html.motion-ok` and restores the prior state.

### `public/motion.css`

- Replace the mobile `display: none` rule for `.motion-hero-stage` with a small top-right version:
  - roughly 9–10rem visible size,
  - `touch-action: manipulation`,
  - `pointer-events: auto` on the stage,
  - text stays layered above it.
- Keep the visible stage static when motion is off, except during the temporary boost.
- Keep all speed-up rules scoped to `.motion-hero-stage.is-orbiting`.

## Edge cases

- Rapid repeated double-taps restart the 10-second timer instead of stacking timers.
- A drag or long pause cancels the gesture so scrolling does not trigger it.
- Missing stage does not throw.
- Reduced-motion restoration respects both OS preference and the stored `arjun-motion` setting.
- Rings and backdrop keep their normal speeds outside the boost.

## Verification

- Desktop: typing `orbit` still boosts orb/rings/moonlets for 10 seconds.
- Mobile viewport: small top-right orb is visible and tappable.
- Double-tap: boosts for 10 seconds and does not zoom the page.
- Reduced motion: double-tap boosts for 10 seconds, then returns to static state.
- `node --check public/motion.js` passes.
- `pnpm build` passes all 12 pages.
