// Motion layer - Arjun M S portfolio
// Progressive enhancement: adds depth, scroll reveals, tilt, magnetic controls,
// page-leave transitions, and small rewards. No dependencies.
(() => {
  const html = document.documentElement;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const MOTION_KEY = 'arjun-motion';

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
    if (!stage) return;

    toast('Orbital systems engaged.');

    if (!html.classList.contains('motion-ok')) {
      temporaryMotion = true;
      html.classList.add('motion-ok');
    }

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

  const storedPreference = () => {
    try {
      return window.localStorage.getItem(MOTION_KEY);
    } catch {
      return null;
    }
  };

  const override = storedPreference();
  const reduced = override === 'on' ? false : override === 'off' ? true : prefersReduced.matches;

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

  html.classList.add('motion-ok');



  function initProgress() {
    const bar = document.getElementById('motion-progress');
    if (!bar) return;

    let ticking = false;

    const update = () => {
      ticking = false;
      const top = window.scrollY || document.documentElement.scrollTop || 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, top / max)) : 0;
      bar.style.setProperty('--scroll-progress', progress.toFixed(4));
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  function splitWords(heading) {
    if (!heading || heading.dataset.motionSplit === 'true') return;

    const words = heading.textContent.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;

    heading.textContent = '';

    words.forEach((word, index) => {
      const outer = document.createElement('span');
      outer.className = 'motion-word';

      const inner = document.createElement('span');
      inner.className = 'motion-word-inner';
      inner.textContent = word;
      inner.style.setProperty('--motion-word-delay', `${90 + index * 95}ms`);

      outer.appendChild(inner);
      heading.appendChild(outer);

      if (index < words.length - 1) heading.appendChild(document.createTextNode(' '));
    });

    heading.dataset.motionSplit = 'true';

    requestAnimationFrame(() => {
      requestAnimationFrame(() => heading.classList.add('motion-in'));
    });
  }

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

  function initReveal() {
    const revealSelector = [
      '.page-title',
      '.blog-header-container',
      '.project-card',
      '.blog-card',
      '.selected-writing',
      '.newsletter',
      '.archive-section',
      '.blog-detail-container > header',
      '.blog-detail-container > div:last-of-type',
      '.about-profile-header',
      '.about-bio',
      '.about-section',
      '.about-resume-command-wrap',
      '.referral-card',
    ].join(',');

    const lineSelector = '.scribble-line, .about-divider';
    const tiltSelector = '.project-card, .blog-card, .referral-card';

    const targets = new Set(document.querySelectorAll(revealSelector));
    const lines = new Set(document.querySelectorAll(lineSelector));
    const tilts = new Set(document.querySelectorAll(tiltSelector));

    tilts.forEach((element) => element.classList.add('motion-tilt'));

    const delayed = new Map();

    const register = (element, isLine) => {
      if (!element || element.dataset.motionReveal === 'true') return;
      element.dataset.motionReveal = 'true';
      element.classList.add('motion-reveal');
      if (isLine) element.classList.add('motion-line');

      const parent = element.parentElement || document.body;
      const list = delayed.get(parent) || [];
      list.push(element);
      delayed.set(parent, list);
    };

    targets.forEach((element) => register(element, false));
    lines.forEach((element) => register(element, true));

    delayed.forEach((elements) => {
      elements.forEach((element, index) => {
        element.style.setProperty('--motion-delay', `${Math.min(index, 5) * 65}ms`);
      });
    });

    const all = [...targets, ...lines];

    if (!('IntersectionObserver' in window)) {
      all.forEach((element) => element.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    all.forEach((element) => observer.observe(element));
  }

  function initTilt() {
    if (!supportsHover) return;

    document.querySelectorAll('.motion-tilt').forEach((element) => {
      if (element.dataset.motionTilt === 'true') return;
      element.dataset.motionTilt = 'true';

      let frame = 0;
      let nextX = 0;
      let nextY = 0;
      let nextMx = 50;
      let nextMy = 50;

      const apply = () => {
        frame = 0;
        element.style.setProperty('--tilt-x', `${nextX.toFixed(2)}deg`);
        element.style.setProperty('--tilt-y', `${nextY.toFixed(2)}deg`);
        element.style.setProperty('--motion-mx', `${nextMx.toFixed(1)}%`);
        element.style.setProperty('--motion-my', `${nextMy.toFixed(1)}%`);
      };

      element.addEventListener('pointerenter', () => {
        element.style.willChange = 'transform';
      });

      element.addEventListener('pointermove', (event) => {
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;

        nextX = (0.5 - py) * 7;
        nextY = (px - 0.5) * 8;
        nextMx = px * 100;
        nextMy = py * 100;

        if (!frame) frame = requestAnimationFrame(apply);
      });

      element.addEventListener('pointerleave', () => {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        nextX = 0;
        nextY = 0;
        element.style.setProperty('--tilt-x', '0deg');
        element.style.setProperty('--tilt-y', '0deg');
        element.style.willChange = '';
      });
    });
  }

  function initMagnetic() {
    if (!supportsHover) return;

    document.querySelectorAll('.btn, .about-resume-command').forEach((element) => {
      if (element.dataset.motionMagnetic === 'true') return;
      element.dataset.motionMagnetic = 'true';

      element.addEventListener('pointermove', (event) => {
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;

        element.style.setProperty('--motion-mag-x', `${(x * 8).toFixed(2)}px`);
        element.style.setProperty('--motion-mag-y', `${(y * 5).toFixed(2)}px`);
      });

      element.addEventListener('pointerleave', () => {
        element.style.setProperty('--motion-mag-x', '0px');
        element.style.setProperty('--motion-mag-y', '0px');
      });
    });
  }

  function initPageLeave() {
    if (document.body.dataset.motionLeave === 'true') return;
    document.body.dataset.motionLeave = 'true';

    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link) return;
      if (link.hasAttribute('download') || link.hasAttribute('data-motion-ignore')) return;
      if (link.target && link.target !== '_self') return;

      const href = link.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      if (href.startsWith('javascript:')) return;

      let url;
      try {
        url = new URL(link.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      event.preventDefault();
      document.body.classList.add('motion-leaving');
      window.setTimeout(() => window.location.assign(url.href), 190);
    });

    window.addEventListener('pageshow', () => {
      document.body.classList.remove('motion-leaving');
    });
  }

  function celebrate(element) {
    if (!element) return;

    const colors = ['#7c3aed', '#a78bfa', '#e879f9', '#38bdf8', '#fbbf24'];
    const count = 18;

    for (let index = 0; index < count; index += 1) {
      const piece = document.createElement('span');
      piece.className = 'motion-confetti';
      piece.setAttribute('aria-hidden', 'true');

      const angle = (Math.PI * 2 * index) / count + Math.random() * 0.3;
      const distance = 34 + Math.random() * 56;

      piece.style.setProperty('--confetti-x', `${(Math.cos(angle) * distance).toFixed(1)}px`);
      piece.style.setProperty('--confetti-y', `${(Math.sin(angle) * distance - 8).toFixed(1)}px`);
      piece.style.setProperty('--confetti-rotate', `${((Math.random() * 2 - 1) * 200).toFixed(0)}deg`);
      piece.style.setProperty('--confetti-color', colors[index % colors.length]);
      piece.style.animationDelay = `${index * 12}ms`;

      element.appendChild(piece);
      window.setTimeout(() => piece.remove(), 1300);
    }
  }

  function initRewards() {
    const success = document.querySelector('.subscribe-success');
    if (success && success.dataset.motionReward !== 'true') {
      success.dataset.motionReward = 'true';

      const check = () => {
        if (success.dataset.celebrated === 'true') return;
        if (window.getComputedStyle(success).display === 'none') return;
        success.dataset.celebrated = 'true';
        celebrate(success);
        toast('Subscribed. Talk soon.');
      };

      const observer = new MutationObserver(check);
      observer.observe(success, { attributes: true, attributeFilter: ['style', 'class'] });
      check();
    }

    const referralCopy = document.getElementById('referral-copy');
    if (referralCopy && referralCopy.dataset.motionReward !== 'true') {
      referralCopy.dataset.motionReward = 'true';
      referralCopy.addEventListener('click', () => {
        window.setTimeout(() => toast('Referral link copied.'), 80);
      });
    }
  }



  function initEasterEgg() {
    let buffer = '';

    document.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key.length !== 1) return;

      buffer = `${buffer}${event.key.toLowerCase()}`.slice(-6);

      if (buffer.endsWith('orbit')) {
        buffer = '';
        triggerOrbit();
      }
    });
  }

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

  function installToggle(enabled) {
    if (document.querySelector('[data-motion-toggle]')) return;

    const footer = document.querySelector('footer');
    if (!footer) return;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'motion-toggle';
    button.dataset.motionToggle = 'true';
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Turn visual motion off' : 'Turn visual motion on';
    button.innerHTML =
      '<span class="motion-toggle__dot" aria-hidden="true"></span>' +
      // `<span>Motion ${enabled ? 'on' : 'off'}</span>`;
      `<span>${enabled ? 'tap for magic' : 'motion off'}</span>`;

    button.addEventListener('click', () => {
      try {
        window.localStorage.setItem(MOTION_KEY, enabled ? 'off' : 'on');
      } catch {
        // Storage can be unavailable in private browsing; reload still applies the choice for this visit.
      }
      window.location.reload();
    });

    const copyright = footer.querySelector('p');
    if (copyright) copyright.appendChild(button);
    else footer.appendChild(button);
  }

  function initParallax() {
    let raf = 0;
    let nextX = 0;
    let nextY = 0;

    const apply = () => {
      raf = 0;
      document.body.style.setProperty('--parallax-x', `${nextX.toFixed(2)}px`);
      document.body.style.setProperty('--parallax-y', `${nextY.toFixed(2)}px`);
    };

    document.addEventListener('pointermove', (event) => {
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      nextX = x * 18;
      nextY = y * 14;

      if (!raf) raf = requestAnimationFrame(apply);
    });

    const updateHeroScroll = () => {
      const hero = document.querySelector('.hero');
      if (!hero) return;
      const shift = Math.min(22, Math.max(-22, window.scrollY * 0.06));
      hero.style.setProperty('--hero-scroll', `${shift.toFixed(2)}px`);
    };

    window.addEventListener('scroll', updateHeroScroll, { passive: true });
    updateHeroScroll();

    document.body.style.setProperty('--parallax-x', '0px');
    document.body.style.setProperty('--parallax-y', '0px');
  }

  function initRipples() {
    const rippleTargets = [
      '.btn',
      '.about-resume-command',
      '.tag',
      '.about-tag',
      '.blog-tag',
      '.project-links a',
      '.archive-item',
      '.socials a',
      'nav a',
    ].join(',');

    document.addEventListener('pointerdown', (event) => {
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest(rippleTargets);
      if (!target) return;

      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.9;
      const ripple = document.createElement('span');
      ripple.className = 'motion-ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;

      if (!target.style.position || target.style.position === 'static') {
        target.style.position = 'relative';
      }
      target.style.overflow = 'hidden';
      target.appendChild(ripple);

      window.setTimeout(() => ripple.remove(), 720);
    });
  }

  function init() {
    initProgress();
    initHero();
    initOrbitTap();
    initReveal();
    initTilt();
    initMagnetic();
    initParallax();
    initRipples();
    initPageLeave();
    initRewards();
    initEasterEgg();
    installToggle(true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  // Re-init if the project later adopts Astro client-side routing.
  document.addEventListener('astro:page-load', init);
})();
