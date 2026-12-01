# Mobile Orbit Easter Egg Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Let mobile users trigger the existing 10-second orbit speed boost by double-tapping a small 3D orb.

**Architecture:** Refactor the orbit helpers so they run before the reduced-motion return, always create the hero stage, and add a shared pointer-based double-tap detector. On mobile, CSS shows a smaller top-right orb with touch-action set to stop browser zoom; reduced-motion users get a temporary 10-second motion override that is restored afterward.

**Tech Stack:** Astro static site, vanilla CSS, vanilla JavaScript, `browse` MCP for browser verification, `pnpm build`.

---

### Task 1: Move shared orbit helpers above the reduced-motion return

**Files:**
- Modify: `public/motion.js:5-52`
- Remove duplicate: `public/motion.js:387-401`

**Step 1: Add shared state and helpers after `MOTION_KEY`**

Insert this block after `const MOTION_KEY = 'arjun-motion';`:

```js
  let toastEl;
  let toastTimer;
  let orbitTimer = 0;
  let temporaryMotion = false;

  function toast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'motion-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }

    toastEl.textContent = message;
    requestAnimationFrame(() => toastEl.classList.add('is-visible'));
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  }

  function triggerOrbit() {
    const stage = document.querySelector('.hero .motion-hero-stage');
    toast('Orbital systems engaged.');

    if (!html.classList.contains('motion-ok')) {
      temporaryMotion = true;
      html.classList.add('motion-ok');
    }

    if (!stage) return;

    stage.classList.remove('is-orbiting');
    void stage.offsetWidth;
    stage.classList.add('is-orbiting');

    window.clearTimeout(orbitTimer);
    orbitTimer = window.setTimeout(() => {
      stage.classList.remove('is-orbiting');

      if (temporaryMotion) {
        html.classList.remove('motion-ok');
        temporaryMotion = false;
      }
    }, 10000);
  }
```

**Step 2: Delete the old toast block**

Remove the existing `let toastEl;`, `let toastTimer;`, and `function toast(message) { ... }` block from lines 36-52.

**Step 3: Delete the old `triggerOrbit()` block**

Remove the existing `let orbitTimer = 0;` and `function triggerOrbit() { ... }` block from lines 387-401.

**Step 4: Verify syntax**

Run: `node --check public/motion.js`
Expected: no output errors.

**Step 5: Commit**

```bash
git add public/motion.js
git commit -m "refactor(motion): share orbit boost helpers"
```

---

### Task 2: Always create the stage and add double-tap support

**Files:**
- Modify: `public/motion.js:21-32` reduced-motion branch
- Modify: `public/motion.js:109-148` `initHero()`
- Modify: `public/motion.js:521-533` `init()`

**Step 1: Add `ensureHeroStages()` before `initHero()`**

```js
  function ensureHeroStages() {
    document.querySelectorAll('.hero').forEach((hero) => {
      if (hero.dataset.motionHero === 'true') return;
      hero.dataset.motionHero = 'true';

      if (hero.querySelector('.motion-hero-stage')) return;

      const stage = document.createElement('div');
      stage.className = 'motion-hero-stage';
      stage.setAttribute('aria-hidden', 'true');
      stage.innerHTML = [
        '<span class="motion-orbit motion-orbit--a"></span>',
        '<span class="motion-orbit motion-orbit--b"></span>',
        '<span class="motion-orb"></span>',
        '<span class="motion-spark motion-spark--a"></span>',
        '<span class="motion-spark motion-spark--b"></span>',
      ].join('');
      hero.prepend(stage);
    });
  }
```

**Step 2: Add `initOrbitTap()` after `initEasterEgg()`**

```js
  function initOrbitTap() {
    document.querySelectorAll('.motion-hero-stage').forEach((stage) => {
      if (stage.dataset.motionTap === 'true') return;
      stage.dataset.motionTap = 'true';

      stage.removeAttribute('aria-hidden');
      stage.setAttribute('role', 'button');
      stage.setAttribute('tabindex', '0');
      stage.setAttribute('aria-label', 'Trigger orbit animation');

      let lastTap = 0;
      let lastX = 0;
      let lastY = 0;
      let dragged = false;

      stage.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;

        const now = Date.now();
        const withinTime = now - lastTap <= 320;
        const withinDistance =
          Math.hypot(event.clientX - lastX, event.clientY - lastY) <= 32;

        if (withinTime && withinDistance && !dragged) {
          triggerOrbit();
          lastTap = 0;
          dragged = false;
          return;
        }

        lastTap = now;
        lastX = event.clientX;
        lastY = event.clientY;
        dragged = false;
      });

      stage.addEventListener('pointermove', (event) => {
        if (!lastTap) return;

        if (Math.hypot(event.clientX - lastX, event.clientY - lastY) > 32) {
          dragged = true;
        }
      });

      stage.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        triggerOrbit();
      });
    });
  }
```

**Step 3: Simplify `initHero()`**

Replace lines 109-148 with:

```js
  function initHero() {
    document.querySelectorAll('.hero h1').forEach(splitWords);
    ensureHeroStages();

    if (!supportsHover) return;

    document.querySelectorAll('.hero').forEach((hero) => {
      const stage = hero.querySelector('.motion-hero-stage');
      if (!stage) return;

      hero.addEventListener('pointermove', (event) => {
        const rect = hero.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        stage.style.setProperty('--hero-x', `${(-x * 18).toFixed(2)}px`);
        stage.style.setProperty('--hero-y', `${(-y * 14).toFixed(2)}px`);
      });

      hero.addEventListener('pointerleave', () => {
        stage.style.setProperty('--hero-x', '0px');
        stage.style.setProperty('--hero-y', '0px');
      });
    });
  }
```

**Step 4: Mount the tap handler in reduced mode**

Replace the reduced branch block at lines 21-32 with:

```js
  if (reduced) {
    html.classList.add('motion-reduced');

    const mountReduced = () => {
      installToggle(false);
      ensureHeroStages();
      initOrbitTap();
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mountReduced, { once: true });
    } else {
      mountReduced();
    }

    return;
  }
```

**Step 5: Mount the tap handler in normal mode**

In `init()`, add `initOrbitTap();` directly after `initHero();`.

**Step 6: Verify syntax**

Run: `node --check public/motion.js`
Expected: no output errors.

**Step 7: Commit**

```bash
git add public/motion.js
git commit -m "feat(motion): add double-tap orbit trigger for mobile"
```

---

### Task 3: Show a small tappable orb on mobile

**Files:**
- Modify: `public/motion.css:171-174`
- Modify: `public/motion.css:325-329`

**Step 1: Hide the desktop reduced-motion stage**

Add this after the `.hero > *:not(.motion-hero-stage)` rule:

```css
html.motion-reduced:not(.motion-ok) .motion-hero-stage {
  display: none;
}
```

**Step 2: Replace the mobile hide rule**

Replace this:

```css
@media (max-width: 720px) {
  .motion-hero-stage {
    display: none;
  }
}
```

With:

```css
@media (max-width: 720px) {
  html.motion-reduced:not(.motion-ok) .motion-hero-stage {
    display: block;
  }

  .motion-hero-stage {
    display: block;
    top: -0.75rem;
    right: -0.5rem;
    z-index: 2;
    width: 15rem;
    height: 15rem;
    scale: 0.62;
    transform-origin: top right;
    opacity: 0.82;
    pointer-events: auto;
    touch-action: manipulation;
  }
}
```

**Step 3: Verify build**

Run: `pnpm build`
Expected: `12 page(s) built` and `Complete!`.

**Step 4: Commit**

```bash
git add public/motion.css
git commit -m "feat(motion): show tappable mobile orbit stage"
```

---

### Task 4: Verify desktop and mobile behavior

**Files:** none (verification only)

**Step 1: Desktop keyboard trigger**

Use `browse.emulate({ viewport: "reset", reducedMotion: "no-preference" })`, open `http://127.0.0.1:4321/`, set `localStorage.setItem('arjun-motion','on')`, reload, click `.hero h1`, type `orbit`, and check computed durations.

Expected:
- orb `1.1s`
- ring A `1.8s`
- ring B `2.4s`
- sparks `1.4s`

After waiting 10.3s, expected:
- orb `7s`
- ring A `18s`
- ring B `26s`
- sparks `5s`

**Step 2: Mobile double-tap**

Use:

```js
tools.browse.emulate({
  tab,
  viewport: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  touch: true,
  reducedMotion: "no-preference",
})
```

Reload, then dispatch two `pointerdown` events on `.motion-hero-stage` within 320ms. Expected:
- stage has `is-orbiting`,
- durations match the desktop boost values,
- `window.scrollY` is unchanged,
- no double-tap zoom occurs.

**Step 3: Reduced-motion mobile override**

Use `tools.browse.emulate({ tab, reducedMotion: "reduce" })`, remove `arjun-motion`, reload, confirm `html.motion-reduced` and a visible mobile stage. Double-tap and confirm:
- `html.motion-ok` is added,
- boost durations apply.

After 10.3s confirm:
- `html.motion-ok` is removed,
- `html.motion-reduced` remains,
- animation durations return to `0.001ms` (static).

**Step 4: Static checks**

Run: `node --check public/motion.js; pnpm build`
Expected: both pass.

**Step 5: Commit verification note if needed**

No code commit unless a fix was required. If a fix was required, commit it with the appropriate `fix(motion):` message.
