/**
 * DrWebPro | js/core/progress.js
 * FA: نوار پیشرفت اسکرول به شکل «خط ضربان» زیر هدر (هویت لوگو). مسیر ECG را متناسب با عرض صفحه می‌سازد
 *     و با اسکرول، خط مرجانی را از ابتدا پر می‌کند (متغیر CSS ‎--p‎).
 * EN: Scroll progress drawn as an ECG line under the header.
 */
(function (DWP) {
  'use strict';

  var svg = DWP.$('[data-pulse-progress]');
  if (!svg) return;
  var track = DWP.$('.pulse-progress__track', svg);
  var line = DWP.$('.pulse-progress__line', svg);
  var H = 14, MID = 7;                                   // ارتفاع و خط میانی (px)

  // ساخت مسیر: خط صاف + ضربان‌های پی‌درپی، دقیقاً به اندازه‌ی عرض واقعی (تا ضخامت خط کش نیاید)
  function build() {
    var w = Math.max(320, svg.clientWidth || window.innerWidth);
    var beats = Math.max(6, Math.round(w / 150)), seg = w / beats;
    var d = 'M0 ' + MID;
    for (var i = 0; i < beats; i++) {
      d += ' H' + (i * seg + seg * 0.5) + ' l5 -2 l4 3 l5 -9 l6 15 l5 -8 l4 1 l3 0';   // یک ضربان (مجموع dy = 0)
    }
    d += ' H' + w;
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + H);
    track.setAttribute('d', d);
    line.setAttribute('d', d);
  }

  // مقدار پیشرفت (۰ تا ۱) را در متغیر CSS می‌نویسد
  var ticking = false;
  function update() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? DWP.clamp(window.pageYOffset / max, 0, 1) : 0;
    svg.style.setProperty('--p', p.toFixed(4));
    ticking = false;
  }
  function request() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }

  build(); update();
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', function () { build(); request(); });
})(window.DWP);
