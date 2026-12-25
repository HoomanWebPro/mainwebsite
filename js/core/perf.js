/**
 * DrWebPro | js/core/perf.js
 * ------------------------------------------------------------------
 * FA: تشخیص قدرت دستگاه و تنظیم «کیفیت» صحنه‌ی سه‌بعدی (high / medium / low).
 *     موبایل و دستگاه‌های ضعیف نسخه‌ی سبک‌تری می‌گیرند تا روان بمانند.
 * EN: Device capability detection → adaptive 3D quality presets.
 */
(function (DWP) {
  'use strict';

  var nav = navigator;
  var conn = nav.connection || {};
  var mem = nav.deviceMemory || 8;                     // حافظه‌ی دستگاه (GB)؛ همه‌ی مرورگرها ندارند
  var cores = nav.hardwareConcurrency || 8;            // تعداد هسته
  var touchy = !DWP.finePointer || Math.min(window.innerWidth, window.innerHeight) < 768;   // موبایل/تبلت

  var tier = 'high';
  if (conn.saveData || mem <= 2) tier = 'low';
  else if (touchy || mem <= 4 || cores <= 4) tier = 'medium';

  // پیش‌تنظیم‌ها: سقف DPR، تعداد ذرات، دقت ریبون، anti-aliasing
  var presets = {
    high:   { dprCap: 2,    particles: 1800, tube: 1600, antialias: true },
    medium: { dprCap: 1.5,  particles: 900,  tube: 1000, antialias: true },
    low:    { dprCap: 1.15, particles: 420,  tube: 700,  antialias: false },
  };
  DWP.quality = Object.assign({ tier: tier }, presets[tier]);

  // آیا مرورگر WebGL دارد؟ (بررسی سبک؛ ساخت context در زمان بارگذاری صفحه پرهزینه است.
  // امتحان واقعی موقع ساخت رندرر انجام می‌شود و در صورت خطا، سایت بدون سه‌بعدی ادامه می‌دهد.)
  DWP.supportsWebGL = function () { return !!window.WebGLRenderingContext; };

  // اجرای صحنه‌ی سه‌بعدی فقط وقتی: کاربر «حرکت کمتر» نخواسته، صرفه‌جویی داده فعال نیست و WebGL موجود است
  // ?webgl=0 در آدرس: سه‌بعدی را خاموش می‌کند (برای عیب‌یابی و سنجش سرعتِ «بدون» سه‌بعدی)
  var forcedOff = /[?&]webgl=0/.test(window.location.search);
  DWP.wantsWebGL = !forcedOff && !DWP.reduceMotion && !conn.saveData && DWP.supportsWebGL();
})(window.DWP);
