/**
 * DrWebPro | js/core/menu.js
 * ------------------------------------------------------------------
 * FA: رفتار هدر و منو:
 *   - دسکتاپ (≥۱۰۲۴px): نوار افقی؛ با اسکرول رو به پایین مخفی و با رو به بالا نمایان می‌شود.
 *   - موبایل/تبلت: دکمه‌ی همبرگر → منوی تمام‌صفحه با انیمیشن دایره‌ای (GSAP)، تله‌ی فوکوس، بستن با Esc.
 * EN: Header behaviour + accessible full-screen mobile menu.
 */
(function (DWP) {
  'use strict';

  var header = DWP.$('[data-header]');
  if (!header) return;
  var html = document.documentElement;
  var lastY = window.pageYOffset;
  var ticking = false;

  // ------------------------------------------------------------ هدر: شیشه‌ای + مخفی/نمایان
  function onScroll() {
    var y = window.pageYOffset, dy = y - lastY;
    header.classList.toggle('is-scrolled', y > 12);
    if (!html.classList.contains('menu-open')) {
      if (y > 160 && dy > 6) header.classList.add('is-hidden');            // رو به پایین
      else if (dy < -6 || y < 160) header.classList.remove('is-hidden');   // رو به بالا
    }
    lastY = y; ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });   // فوکوس کیبورد = نمایان
  onScroll();

  // ------------------------------------------------------------ منوی موبایل
  var toggle = DWP.$('[data-menu-toggle]');
  var menu = DWP.$('[data-mobile-menu]');
  if (!toggle || !menu) return;

  var panel = DWP.$('.mobile-menu__panel', menu);
  var items = DWP.$$('.mobile-menu__link, .mobile-menu__foot .social__link', menu);
  var behind = DWP.$$('main, .site-footer, [data-fab]');           // وقتی منو باز است، پشت آن غیرفعال (inert) می‌شود
  var isOpen = false;
  var gsap = window.gsap;
  var animate = function () { return gsap && !DWP.reduceMotion; };

  function setInert(v) {
    behind.forEach(function (el) { if (v) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
  }
  function circle(r, cx, cy) { return 'circle(' + r + 'px at ' + cx + 'px ' + cy + 'px)'; }

  function open() {
    isOpen = true;
    menu.hidden = false;
    html.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', toggle.dataset.labelClose);
    header.classList.remove('is-hidden');
    setInert(true);
    if (DWP.audio) DWP.audio.play('whoosh', 0.45);
    if (animate()) {
      var r = toggle.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var R = Math.hypot(window.innerWidth, window.innerHeight) + 40;       // شعاع کافی برای پوشاندن کل صفحه
      gsap.killTweensOf([panel, items]);
      gsap.fromTo(panel, { clipPath: circle(0, cx, cy) }, { clipPath: circle(R, cx, cy), duration: 0.7, ease: 'power3.inOut' });
      gsap.fromTo(items, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: 0.06, delay: 0.28 });
    }
    if (items[0]) window.setTimeout(function () { items[0].focus({ preventScroll: true }); }, 80);
  }

  function close(restoreFocus) {
    if (!isOpen) return;
    isOpen = false;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', toggle.dataset.labelOpen);
    html.classList.remove('menu-open');
    setInert(false);
    function done() { menu.hidden = true; if (gsap) gsap.set([panel, items], { clearProps: 'all' }); }
    if (animate()) {
      var r = toggle.getBoundingClientRect();
      gsap.to(panel, { clipPath: circle(0, r.left + r.width / 2, r.top + r.height / 2), duration: 0.5, ease: 'power3.inOut', onComplete: done });
    } else done();
    if (restoreFocus !== false) toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', function () { if (isOpen) close(); else open(); });

  // Esc می‌بندد؛ Tab داخل منو می‌چرخد (تله‌ی فوکوس)
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    var list = DWP.$$('a[href], button:not([disabled])', header).concat(DWP.$$('a[href], button:not([disabled])', menu))
      .filter(function (el) { return el.offsetParent !== null; });
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // کلیک روی لینک‌های منو، آن را می‌بندد؛ بزرگ‌شدن صفحه تا دسکتاپ هم همین‌طور
  DWP.$$('a', menu).forEach(function (a) { a.addEventListener('click', function () { close(false); }); });
  window.addEventListener('resize', function () { if (isOpen && DWP.isDesktop()) close(false); });
})(window.DWP);
