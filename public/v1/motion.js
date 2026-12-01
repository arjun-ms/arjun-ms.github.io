(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Progress bar
  const bar = document.createElement('div');
  bar.id = 'motion-progress';
  document.body.prepend(bar);
  function updateProgress() {
    const h = document.documentElement;
    const scrolled = h.scrollTop || document.body.scrollTop;
    const total = (h.scrollHeight - h.clientHeight) || 1;
    bar.style.width = Math.min(100, (scrolled / total) * 100) + '%';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // Toast helper
  let toastTimer;
  function toast(msg) {
    let el = document.querySelector('.motion-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'motion-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(() => el.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }
  window.motionToast = toast;

  // Reveal on scroll
  if (!reduce) {
    const targets = document.querySelectorAll('section, .blog-card, .project-card, .hero, .newsletter, footer');
    targets.forEach((el) => el.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in-view');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view'));
  }

  // Easter eggs
  let logoClicks = 0;
  const logo = document.querySelector('.logo');
  if (logo) {
    logo.addEventListener('click', () => {
      logoClicks++;
      if (logoClicks === 5) {
        toast('Achievement unlocked: Logo tapper');
        logo.classList.add('shake');
        setTimeout(() => logo.classList.remove('shake'), 500);
        logoClicks = 0;
      }
    });
  }

  // Konami code
  const konami = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let ki = 0;
  window.addEventListener('keydown', (e) => {
    if (e.key === konami[ki]) {
      ki++;
      if (ki === konami.length) {
        toast('Achievement unlocked: Konami coder');
        ki = 0;
      }
    } else {
      ki = 0;
    }
  });

  // Deep diver: scroll to bottom
  let deepShown = false;
  window.addEventListener('scroll', () => {
    if (deepShown) return;
    const h = document.documentElement;
    if (h.scrollTop + h.clientHeight >= h.scrollHeight - 40) {
      deepShown = true;
      toast('Achievement unlocked: Deep diver');
    }
  }, { passive: true });

  // Form shake on invalid
  document.addEventListener('invalid', (e) => {
    const el = e.target;
    if (el && el.classList) {
      el.classList.add('shake');
      setTimeout(() => el.classList.remove('shake'), 500);
    }
  }, true);
})();