/**
 * DrWebPro | js/pages/home.js
 * ------------------------------------------------------------------
 * FA: منطق صفحه‌ی خانه:
 *   - شمارنده‌ی اعداد، گالری افقیِ پین‌شده‌ی نمونه‌کارها (فقط دسکتاپ)، پارالاکس «صفحه‌ی» قاب‌ها،
 *     پرشدن ریل مراحل، نمایش دکمه‌ی شناور موبایل
 *   - بارگذاریِ تنبل Three.js بعد از نمایش کامل صفحه و ساخت صحنه‌ی ۳بعدی
 * EN: Home page behaviour + lazy 3D start.
 */
(function (DWP) {
  'use strict';

  var gsap = window.gsap, ST = window.ScrollTrigger;
  var Home = (DWP.pages.home = {});
  var html = document.documentElement;

  // ---------------------------------------------------------------- شمارنده‌ی اعداد
  function counters() {
    if (!gsap || !ST || DWP.reduceMotion) return;
    DWP.$$('[data-count]').forEach(function (el) {
      var to = parseFloat(el.dataset.count), suffix = el.dataset.suffix || '', o = { v: 0 };
      ST.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: function () {
          gsap.to(o, {
            v: to, duration: 1.6, ease: 'power2.out',
            onUpdate: function () { el.textContent = DWP.number(Math.round(o.v)) + suffix; },
          });
        },
      });
    });
  }

  // ---------------------------------------------------------------- گالری افقیِ پین‌شده (دسکتاپ)
  function gallery() {
    var sec = DWP.$('#work'), view = DWP.$('[data-work-viewport]'), track = DWP.$('[data-work-track]');
    if (!sec || !view || !track || !gsap || !ST) return;
    var mm = gsap.matchMedia();
    mm.add('(min-width: 64rem) and (prefers-reduced-motion: no-preference)', function () {
      var dir = DWP.isRTL ? 1 : -1;                                        // RTL: ریل به راست می‌رود تا آیتم‌های چپ دیده شوند
      var dist = function () { return Math.max(0, track.offsetWidth - view.clientWidth); };
      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: sec, start: 'top top', end: function () { return '+=' + dist(); },
          pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true,
        },
      });
      tl.fromTo(track, { x: 0 }, { x: function () { return dir * dist(); } }, 0);
      tl.to(DWP.$$('.frame:not(.frame--phone) .screen__art', track), { yPercent: -38 }, 0);   // «صفحه»ی داخل قاب‌ها با اسکرول بالا می‌رود
      tl.to(DWP.$$('.frame--phone .screen__art', track), { yPercent: -8 }, 0);
      DWP.workTrigger = tl.scrollTrigger;
      return function () { DWP.workTrigger = null; };
    });
  }

  // ---------------------------------------------------------------- پارالاکس «صفحه»ی قاب‌های دو دنیا
  function worldsParallax() {
    if (!gsap || !ST || DWP.reduceMotion) return;
    DWP.$$('.world .screen__art').forEach(function (art) {
      gsap.fromTo(art, { yPercent: 0 }, {
        yPercent: -40, ease: 'none',
        scrollTrigger: { trigger: art.closest('.world'), start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }

  // ---------------------------------------------------------------- ریلِ مراحلِ روش کار (با اسکرول پر می‌شود)
  function stepsRail() {
    var list = DWP.$('[data-steps]');
    if (!list || !ST) return;
    if (DWP.reduceMotion) { list.style.setProperty('--sp', 1); return; }
    ST.create({
      trigger: list, start: 'top 70%', end: 'bottom 55%', scrub: true,
      onUpdate: function (s) { list.style.setProperty('--sp', s.progress.toFixed(3)); },
    });
  }

  // ---------------------------------------------------------------- دکمه‌ی شناور «درخواست پروژه» (موبایل)
  function fab() {
    var btn = DWP.$('[data-fab]'), hero = DWP.$('#hero'), cta = DWP.$('#cta');
    if (!btn || !hero || !('IntersectionObserver' in window)) return;
    var heroSeen = true, ctaSeen = false;
    function apply() { btn.classList.toggle('is-visible', !heroSeen && !ctaSeen); }
    new IntersectionObserver(function (e) { heroSeen = e[0].isIntersecting; apply(); }, { threshold: 0.35 }).observe(hero);
    if (cta) new IntersectionObserver(function (e) { ctaSeen = e[0].isIntersecting; apply(); }, { threshold: 0.3 }).observe(cta);
  }

  // ---------------------------------------------------------------- سه‌بعدی
  function start3D() {
    var canvas = DWP.$('[data-stage]');
    if (!canvas || !DWP.wantsWebGL) { html.classList.add('no-webgl'); return; }
    var base = DWP.root;
    var family = DWP.lang === 'fa' ? '"Vazirmatn Variable"' : '"Bricolage Grotesque Variable"';   // فونت برچسب‌های لاتینِ چرخ فناوری
    // Three.js به‌صورت ماژول ES بارگذاری می‌شود (بدون هشدار deprecated)؛ بعد به window.THREE وصل می‌شود تا فایل‌های بعدی ببینندش
    var threeUrl = new URL(base + 'vendor/three.module.min.js', document.baseURI).href;
    import(threeUrl)
      .then(function (m) { window.THREE = m; return DWP.loadScripts([base + 'js/three/stage.js', base + 'js/three/objects.js', base + 'js/three/rig.js']); })
      .then(function () {                                                // قبل از ساخت بافت‌های متنی، فونت آماده باشد
        return document.fonts && document.fonts.load ? document.fonts.load('600 34px ' + family, 'DrWebPro').catch(function () {}) : null;
      })
      .then(function () { return build(canvas, family); })
      .catch(function (err) {
        console.warn('[DrWebPro] 3D disabled:', err);
        html.classList.add('no-webgl');
      });
  }

  // وقفه‌ی کوتاه بین مراحل: مرورگر بین کارهای سنگین نفس می‌کشد (بدون long task / قفل‌شدن اسکرول)
  function nextFrame() { return new Promise(function (r) { window.requestAnimationFrame(function () { window.setTimeout(r, 0); }); }); }

  function build(canvas, family) {
    var O = DWP.objects, q = DWP.quality, end = DWP.isRTL ? -1 : 1, narrow = window.innerWidth < 768;
    var S, items = [], hero, tech, cta, burst;
    function add(o) { S.scene.add(o.group); if (o.update) items.push(o); return o; }

    var steps = [
      function () { S = DWP.stage.init(canvas); },                         // رندرر + محیط بازتابی + پس‌زمینه
      function () { add(O.pulse(q)); },                                    // ریبون ضربان (سنگین‌ترین هندسه)
      function () { add(O.gates()); add(O.particles(q)); },                // دروازه‌ها و ذرات
      function () {
        hero = add(O.cursor());                                            // نشانگر ماوسِ Hero
        hero.group.position.set(end * 0.2, 1.4, 0);
        hero.group.scale.setScalar(narrow ? 0.85 : 1.35);                  // موبایل: کوچک‌تر
        var names = DWP.$$('.tech__list li').map(function (li) { return li.textContent.trim(); });
        tech = add(O.techRing(names, family));                             // چرخ فناوری‌ها (صحنه‌ی روش کار)
        tech.group.position.set(end * 0.9, 0.5, -87);
      },
      function () {
        cta = add(O.cursor());                                             // نشانگر پایانی
        cta.group.position.set(end * (narrow ? 0.3 : 2.3), 1.2, -106);
        cta.group.scale.setScalar(narrow ? 0.75 : 1.3);
        burst = add(O.burst());                                            // انفجار حلقه‌ای وقتی به دعوت نهایی می‌رسیم
        burst.group.position.copy(cta.group.position);
      },
      function () {
        DWP.rig.init(S, DWP.$$('[data-scene]'));
        S.frame.push(function (dt, time) {                                 // به‌روزرسانی اشیا (بعد از rig تا دوربین نهایی باشد)
          for (var i = 0; i < items.length; i++) items[i].update(time, dt, S, DWP.rig.ptr);
          var near = S.camera.position.z < -86;                            // نشانگر و انفجار پایانی فقط نزدیکِ انتها دیده می‌شوند
          cta.group.visible = near; burst.group.visible = near;
          tech.group.visible = !narrow && S.camera.position.z < -64;       // چرخ فناوری‌ها: از دور و در موبایل دیده نمی‌شود
        });
        DWP.rig.listeners.push(function (i) {                              // رویداد تغییر صحنه: صدا و انفجار
          if (i === 5) { burst.fire(S.time); if (DWP.audio) DWP.audio.play('beat', 0.45); }
          else if (i > 0 && DWP.audio) DWP.audio.play('beep', 0.4);
        });
      },
    ];

    return steps.reduce(function (p, fn) { return p.then(function () { fn(); return nextFrame(); }); }, Promise.resolve())
      .then(function () { return S.compile(); })
      .then(function () {
        S.start();                                                         // حالا حلقه‌ی رندر شروع می‌شود
        canvas.classList.add('is-ready');                                  // محو شدن بوم به داخل صفحه
        if (ST) ST.refresh();
      });
  }

  // ---------------------------------------------------------------- ورودی
  Home.init = function () {
    if (gsap && ST) { gsap.registerPlugin(ST); ST.config({ ignoreMobileResize: true }); }
    counters(); gallery(); worldsParallax(); stepsRail(); fab();
    // سه‌بعدی بعد از نمایش کامل صفحه و در زمان بیکاری؛ تا سرعت و LCP آسیب نبینند
    var go = function () { DWP.onIdle(start3D, 1500); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  };
})(window.DWP);
