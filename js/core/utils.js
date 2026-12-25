/**
 * DrWebPro | js/core/utils.js
 * ------------------------------------------------------------------
 * FA: فضای نام سراسری DWP + ابزارهای کوچک (انتخابگر، ریاضی، ذخیره‌ی امن، بارگذاری اسکریپت).
 * EN: Global DWP namespace + small helpers (selectors, math, safe storage, script loader).
 * همه‌ی فایل‌های دیگر از همین شیء DWP استفاده می‌کنند؛ بنابراین باید اولین فایلِ core باشد.
 */
(function () {
  'use strict';

  var DWP = (window.DWP = window.DWP || {});     // فضای نام اصلی
  var doc = document, html = doc.documentElement, body = doc.body;

  DWP.root = body.dataset.root || './';          // مسیر ریشه‌ی سایت نسبت به همین صفحه (build آن را می‌نویسد)
  DWP.lang = body.dataset.lang || html.lang;     // 'fa' یا 'en'
  DWP.isRTL = html.dir === 'rtl';                // جهت صفحه
  DWP.pages = {};                                // اسکریپت هر صفحه خودش را اینجا ثبت می‌کند: DWP.pages.home = { init }

  // --- انتخابگرها ---
  DWP.$ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  DWP.$$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  // --- ریاضی ---
  DWP.clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  DWP.lerp = function (a, b, t) { return a + (b - a) * t; };
  DWP.smoothstep = function (a, b, v) { var t = DWP.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // --- رسانه‌ها (matchMedia) ---
  DWP.mq = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; };
  DWP.reduceMotion = DWP.mq('(prefers-reduced-motion: reduce)').matches;      // کاربر «حرکت کمتر» خواسته؟
  DWP.finePointer = DWP.mq('(hover: hover) and (pointer: fine)').matches;     // ماوس دارد (نه لمسی)؟
  DWP.isDesktop = function () { return DWP.mq('(min-width: 64rem)').matches; };

  // --- ذخیره‌ی امن (در حالت خصوصی مرورگر localStorage ممکن است خطا بدهد) ---
  DWP.store = {
    get: function (k) { try { return window.localStorage.getItem('dwp-' + k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem('dwp-' + k, v); } catch (e) { /* نادیده */ } },
  };

  // --- بارگذاری اسکریپت (Promise) و بارگذاری ترتیبی چند اسکریپت ---
  DWP.loadScript = function (src) {
    return new Promise(function (resolve, reject) {
      var s = doc.createElement('script');
      s.src = src; s.async = true; s.onload = resolve; s.onerror = function () { reject(new Error('load failed: ' + src)); };
      doc.head.appendChild(s);
    });
  };
  DWP.loadScripts = function (list) {
    return list.reduce(function (p, src) { return p.then(function () { return DWP.loadScript(src); }); }, Promise.resolve());
  };

  // --- اجرا در زمان بیکاریِ مرورگر (برای کارهای سنگین بعد از نمایش اولیه) ---
  DWP.onIdle = function (fn, timeout) {
    if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: timeout || 2000 });
    else window.setTimeout(fn, 250);
  };

  // --- قالب‌بندی عدد با ارقام زبان صفحه (فارسی/انگلیسی) ---
  DWP.number = function (n) { return new Intl.NumberFormat(DWP.lang === 'fa' ? 'fa-IR' : 'en-US').format(n); };
})();
