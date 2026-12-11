/* UI enhancements: sticky header state, sliding tab indicator, mobile menu,
   scroll-reveal. Purely additive — app.js tab logic is untouched. */
(function () {
  'use strict';
  const root = document.documentElement;
  const top = document.getElementById('site-top');
  const nav = document.getElementById('tab-nav');
  const toggle = document.getElementById('nav-toggle');
  const toggleLabel = document.getElementById('nav-toggle-label');
  if (!nav) return;
  root.classList.add('js-nav');

  /* Sticky header: compact when scrolled */
  const onScroll = () => top && top.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Sliding indicator */
  const indicator = document.createElement('span');
  indicator.className = 'nav-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  nav.prepend(indicator);
  const tabs = () => Array.from(nav.querySelectorAll('.tab-btn'));

  function sync() {
    const active = nav.querySelector('.tab-btn.active');
    tabs().forEach((t) => {
      const on = t === active;
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    if (!active) return;
    indicator.style.width = active.offsetWidth + 'px';
    indicator.style.transform = 'translateX(' + active.offsetLeft + 'px)';
    if (toggleLabel) {
      const label = active.querySelector('[data-i18n]');
      toggleLabel.textContent = label ? label.textContent : 'Menu';
    }
    if (nav.scrollWidth > nav.clientWidth) active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }
  // app.js toggles .active on tab buttons; follow that (also covers language changes)
  new MutationObserver(sync).observe(nav, { attributes: true, subtree: true, attributeFilter: ['class'], characterData: true, childList: true });
  window.addEventListener('resize', sync);
  window.addEventListener('load', sync);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
  sync();

  /* Keyboard: arrow keys move between tabs */
  nav.addEventListener('keydown', (e) => {
    const list = tabs();
    const i = list.indexOf(document.activeElement);
    if (i < 0) return;
    let n = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = list[(i + 1) % list.length];
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = list[(i - 1 + list.length) % list.length];
    if (e.key === 'Home') n = list[0];
    if (e.key === 'End') n = list[list.length - 1];
    if (n) { e.preventDefault(); n.focus(); n.click(); }
  });

  /* Mobile menu */
  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    if (!toggle) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
  }
  if (toggle) toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('.tab-btn')) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  window.matchMedia('(min-width: 821px)').addEventListener('change', (m) => { if (m.matches) setOpen(false); });

  /* Scroll reveal (also for cards that app.js renders later) */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const SEL = '.lesson-card, .guide-card, .section-header, .main-content .card';
  const io = new IntersectionObserver((entries) => {
    let n = 0;
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.style.animationDelay = Math.min(n++, 8) * 60 + 'ms';
      en.target.classList.add('is-visible');
      io.unobserve(en.target);
    });
  }, { threshold: 0.12 });
  const watch = (el) => { if (!el.dataset.rv) { el.dataset.rv = '1'; el.classList.add('reveal'); io.observe(el); } };
  const scan = (scope) => {
    if (scope.matches && scope.matches(SEL)) watch(scope);
    scope.querySelectorAll && scope.querySelectorAll(SEL).forEach(watch);
  };
  const main = document.querySelector('.main-content') || document.body;
  scan(main);
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n))))
    .observe(main, { childList: true, subtree: true });
})();
