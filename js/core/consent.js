/**
 * DrWebPro | js/core/consent.js
 * FA: بنر رضایت کوکی. فقط وقتی ردیابی فعال و requireConsent=true باشد نمایش داده می‌شود؛
 *     در حالت پیش‌فرض (ردیابی خاموش) هیچ بنری دیده نمی‌شود.
 * EN: Cookie consent banner; shown only when tracking is enabled and consent is required.
 */
(function (DWP) {
  'use strict';

  var box = DWP.$('[data-consent]');
  var cfg = window.DWP_TRACKING || {};
  if (!box || !DWP.tracking || !DWP.tracking.active || !cfg.requireConsent) return;   // ردیابی خاموش → کاری نکن

  function show() { box.hidden = false; }
  function hide() { box.hidden = true; }

  // دکمه‌ی «تنظیمات کوکی» در فوتر (برای تغییر انتخاب)
  DWP.$$('[data-consent-open]').forEach(function (b) { b.hidden = false; b.addEventListener('click', show); });

  if (!DWP.tracking.consent()) show();                       // هنوز انتخاب نکرده → نمایش بنر
  DWP.$('[data-consent-accept]', box).addEventListener('click', function () { DWP.tracking.setConsent(true); hide(); });
  DWP.$('[data-consent-decline]', box).addEventListener('click', function () { DWP.tracking.setConsent(false); hide(); });
})(window.DWP);
