/**
 * DrWebPro | js/core/tracking.js
 * ------------------------------------------------------------------
 * FA: لایه‌ی ردیابی (گوگل‌ادز + GA4) با «Consent Mode v2».
 *   - فقط وقتی فعال می‌شود که در tracking.config.js روشن شده باشد.
 *   - اسکریپت گوگل در زمان بیکاریِ مرورگر لود می‌شود (بدون لطمه به سرعت/سئو).
 *   - هر عنصری که data-track="نام_رویداد" داشته باشد، با کلیک خودکار ثبت می‌شود.
 *   - gclid و پارامترهای UTM (فقط با رضایت) ذخیره می‌شوند تا همراه فرم تماس ارسال شوند.
 * EN: Consent-aware Google Ads / GA4 layer. Does nothing unless enabled in the config.
 */
(function (DWP) {
  'use strict';

  var cfg = window.DWP_TRACKING || {};
  var active = !!(cfg.enabled && (cfg.ga4Id || cfg.adsId));
  var KEY = 'consent';                                     // کلید ذخیره‌ی انتخاب کاربر

  window.dataLayer = window.dataLayer || [];               // همیشه تعریف می‌شود (اگر بعداً GTM اضافه شد، رویدادها گم نمی‌شوند)
  function gtag() { window.dataLayer.push(arguments); }    // تابع استاندارد gtag (باید «arguments» را push کند)

  DWP.tracking = { active: active };

  // --- ثبت رویداد؛ اگر برچسب تبدیل داشته باشد، تبدیل گوگل‌ادز هم ارسال می‌شود ---
  DWP.track = function (name, params) {
    params = params || {};
    if (cfg.debug) console.log('[DrWebPro track]', name, params);
    if (!active) return;                                   // خاموش = هیچ‌کاری نکن
    gtag('event', name, params);
    var label = cfg.conversions && cfg.conversions[name];
    if (label && cfg.adsId) gtag('event', 'conversion', { send_to: cfg.adsId + '/' + label });
  };

  // --- وضعیت رضایت ---
  function consentState(v) {
    return { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v };
  }
  DWP.tracking.consent = function () { return DWP.store.get(KEY); };          // 'granted' | 'denied' | null
  DWP.tracking.setConsent = function (granted) {
    DWP.store.set(KEY, granted ? 'granted' : 'denied');
    if (!active) return;
    gtag('consent', 'update', consentState(granted ? 'granted' : 'denied'));
    if (granted) captureCampaign();
  };

  // --- ذخیره‌ی gclid / UTM برای فرم تماس (مرحله‌ی ۳ آن را می‌خواند) ---
  function captureCampaign() {
    try {
      var p = new URLSearchParams(window.location.search), out = {}, n = 0;
      ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) {
        if (p.get(k)) { out[k] = p.get(k); n++; }
      });
      if (n) { out.landing = window.location.pathname; out.ts = Date.now(); DWP.store.set('campaign', JSON.stringify(out)); }
    } catch (e) { /* نادیده */ }
  }
  DWP.campaign = { get: function () { try { return JSON.parse(DWP.store.get('campaign') || '{}'); } catch (e) { return {}; } } };

  // --- راه‌اندازی gtag ---
  function boot() {
    if (!active) return;
    var saved = DWP.store.get(KEY);
    var initial = cfg.requireConsent ? (saved === 'granted' ? 'granted' : 'denied') : 'granted';
    gtag('consent', 'default', Object.assign(consentState(initial), { wait_for_update: 500 }));   // پیش‌فرض رضایت (قبل از config)
    gtag('js', new Date());
    if (cfg.ga4Id) gtag('config', cfg.ga4Id);
    if (cfg.adsId) gtag('config', cfg.adsId);
    DWP.onIdle(function () {                                // لود اسکریپت گوگل بعد از نمایش کامل صفحه
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4Id || cfg.adsId);
      document.head.appendChild(s);
    }, 4000);
    if (initial === 'granted') captureCampaign();
  }

  // --- ثبت خودکار کلیک روی هر عنصر دارای data-track ---
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-track]') : null;
    if (!el) return;
    DWP.track(el.getAttribute('data-track'), {
      link_url: el.href || '',
      link_text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60),
    });
  });

  boot();
})(window.DWP);
