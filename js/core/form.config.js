/**
 * DrWebPro | js/core/form.config.js
 * ------------------------------------------------------------------
 * FA: تنظیم مقصد ارسال فرم تماس. صفحه‌ی تماس این آدرس‌ها را «به‌ترتیب» امتحان می‌کند؛
 *     اولین پاسخِ موفق را می‌پذیرد. اگر هیچ‌کدام جواب نداد (مثلاً روی GitHub Pages که بک‌اند ندارد)،
 *     به‌جای شکست، یک ایمیل آماده‌ی ارسال (mailto) باز می‌شود.
 *   - سرور Node.js (npm start):      'api/contact'
 *   - هاست اشتراکی با PHP (.com):    'api/contact.php'
 *   - سرویس/سرور دیگر:              آدرس کامل https://... (باید CORS را مجاز کند)
 *   - فقط ایمیل:                     [] (آرایه‌ی خالی)
 * EN: Where the contact form posts to. Endpoints are tried in order; with none working it falls back to mailto.
 */
window.DWP_FORM = {
  endpoints: ['api/contact', 'api/contact.php'],   // مسیرها نسبت به ریشه‌ی سایت
  mailTo: 'hooman.salehy@gmail.com',               // مقصد ایمیل جایگزین
  minSeconds: 3,                                   // حداقل زمان پر کردن فرم (ضدربات)
};
