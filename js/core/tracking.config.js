/**
 * DrWebPro | js/core/tracking.config.js
 * ------------------------------------------------------------------
 * FA: «تنها فایلی» که برای اتصال گوگل‌ادز و گوگل‌آنالیتیکس باید ویرایش کنید.
 *     تا وقتی enabled = false یا شناسه‌ها خالی باشند، هیچ اسکریپت یا درخواستی به گوگل ارسال نمی‌شود
 *     (صفر اثر روی سرعت و سئو). این فایل را می‌توانید مستقیم روی هاست هم ویرایش کنید؛ نیازی به build نیست.
 * EN: The ONLY file you edit to connect Google Ads / GA4. While disabled, nothing loads.
 *
 * مراحل اتصال / Steps:
 *   1) ga4Id را از Google Analytics (Admin → Data streams) بگذارید: 'G-XXXXXXXXXX'
 *   2) adsId را از Google Ads (Tools → Google tag) بگذارید: 'AW-123456789'
 *   3) برای هر تبدیل، «برچسب تبدیل» (conversion label) را در conversions بنویسید.
 *   4) enabled را true کنید. (بنر رضایت کوکی خودکار فعال می‌شود)
 */
window.DWP_TRACKING = {
  enabled: false,        // ← کلید اصلی: false = کاملاً خاموش

  ga4Id: '',             // مثال: 'G-ABC123DEF4'
  adsId: '',             // مثال: 'AW-123456789'

  // نگاشت «نام رویداد» → «برچسب تبدیل گوگل‌ادز».
  // نام رویدادها همان مقدار data-track روی دکمه‌ها و لینک‌هاست. مثال:
  //   'cta_request_project': 'AbCdEfGhIjK',   ← کلیک روی «درخواست پروژه»
  //   'click_email':         'LmNoPqRsTuV',   ← کلیک روی ایمیل
  //   'generate_lead':       'WxYzAbCdEfG',   ← ارسال موفق فرم تماس (مرحله‌ی ۳)
  conversions: { generate_lead: '', click_email: '', cta_request_project: '' },   // برچسب هر تبدیل را بین دو کوتیشن بگذارید

  requireConsent: true,  // true: بدون رضایت کاربر، کوکی ردیابی ذخیره نمی‌شود (Consent Mode v2؛ لازم برای کاربران اروپا)
  debug: false,          // true: رویدادها در کنسول مرورگر چاپ می‌شوند (برای تست)
};
