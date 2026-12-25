/**
 * DrWebPro | js/main.js
 * FA: نقطه‌ی ورود؛ همیشه آخرین اسکریپت است. اسکریپتِ مخصوص هر صفحه را (اگر ثبت شده باشد) اجرا می‌کند.
 * EN: Entry point. Runs the page-specific module registered under DWP.pages[<page id>].
 */
(function (DWP) {
  'use strict';
  var page = document.documentElement.getAttribute('data-page');
  document.documentElement.classList.add('js');
  if (DWP.pages[page] && DWP.pages[page].init) DWP.pages[page].init();
})(window.DWP);
