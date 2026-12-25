/**
 * DrWebPro | js/pages/contact.js
 * FA: اعتبارسنجی و ارسال فرم تماس؛ اگر بک‌اندی در کار نباشد، ایمیل آماده (mailto) پیشنهاد می‌شود.
 * EN: Contact form validation and submit, with a mailto fallback.
 */
(function (DWP) {
  'use strict';
  function init() {
    var form = document.querySelector('[data-contact-form]');
    if (!form) return;
    var M = JSON.parse(document.getElementById('form-i18n').textContent);
    var CFG = window.DWP_FORM || { endpoints: [] };
    var F = form.elements, box = form.querySelector('[data-form-status]');
    var btn = form.querySelector('[type="submit"]'), start = Date.now(), busy = false;

    // انتخاب خودکار نوع درخواست از ?type=
    var q = /[?&]type=(web|seo|windows|it|training|other)\b/.exec(location.search);
    if (q) F.type.value = q[1];

    // نمایش یا پاک‌کردن خطای هر فیلد (همراه با دسترس‌پذیری)
    function setError(name, msg) {
      var el = F[name], p = form.querySelector('[data-error-for="' + name + '"]');
      var hint = document.getElementById(el.id + '-hint');
      p.id = el.id + '-error'; p.textContent = msg || ''; p.hidden = !msg;
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      var ids = [hint && hint.id, msg && p.id].filter(Boolean).join(' ');
      if (ids) el.setAttribute('aria-describedby', ids); else el.removeAttribute('aria-describedby');
    }

    // قواعد اعتبارسنجی (سرور هم باید همین‌ها را بررسی کند)
    function validate() {
      var c = F.contact.value.trim(), m = F.message.value.trim();
      var badMail = c.indexOf('@') > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
      var errors = {
        name: F.name.value.trim() ? '' : M.required,
        contact: !c ? M.required : (c.length < 5 || badMail ? M.contact : ''),
        message: !m ? M.required : (m.length < 15 ? M.short : ''),
        consent: F.consent.checked ? '' : M.consent
      };
      var first = null;
      Object.keys(errors).forEach(function (k) { setError(k, errors[k]); if (errors[k] && !first) first = F[k]; });
      if (first) first.focus();
      return !first;
    }

    // پنل نتیجه؛ با textContent تا ورودی کاربر هرگز HTML نشود
    function show(title, text, mail) {
      box.textContent = '';
      box.className = 'form-status' + (title ? '' : ' form-status--error');
      function add(tag, cls, t) { var e = document.createElement(tag); e.className = cls; e.textContent = t; box.appendChild(e); return e; }
      if (title) add('p', 'form-status__title', title);
      add('p', '', text);
      if (mail) {
        var a = add('a', 'btn btn--primary', M.fallbackBtn);
        a.href = mail; a.setAttribute('data-track', 'click_email');
      }
      box.hidden = false; box.focus();
    }

    function mailto(d) {
      var type = d.type ? F.type.options[F.type.selectedIndex].text : '';
      var body = [d.name, d.contact, type, '', d.message].join('\n');
      return 'mailto:' + CFG.mailTo + '?subject=' + encodeURIComponent(M.mailSubject) + '&body=' + encodeURIComponent(body);
    }

    // مقصدها به‌ترتیب؛ فقط پاسخ JSON دارای ok پذیرفته می‌شود (هاست ثابت 404 یا 405 می‌دهد)
    function send(data, i) {
      var url = CFG.endpoints[i];
      if (!url) return Promise.resolve(null);
      return fetch(/^https?:/.test(url) ? url : DWP.root + url, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data)
      }).then(function (r) { return r.json(); })
        .then(function (j) { return typeof j.ok === 'boolean' ? j : send(data, i + 1); },
              function () { return send(data, i + 1); });
    }

    function setBusy(on) {
      busy = on; btn.disabled = on;
      btn.textContent = btn.getAttribute(on ? 'data-sending' : 'data-label');
    }

    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') setError(e.target.name, '');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy || !validate()) return;
      setBusy(true); box.hidden = true;
      // تله‌ی زمان: برای کاربر سریع خطا نمی‌دهیم، فقط تا حداقل زمان صبر می‌کنیم
      var wait = Math.max(0, (CFG.minSeconds || 0) * 1000 - (Date.now() - start));
      setTimeout(function () {
        var data = {
          name: F.name.value.trim(), contact: F.contact.value.trim(), type: F.type.value,
          message: F.message.value.trim(), consent: F.consent.checked, company: F.hp_x.value,
          t: Math.round((Date.now() - start) / 1000), lang: DWP.lang, page: location.pathname,
          campaign: DWP.campaign ? DWP.campaign.get() : {}
        };
        send(data, 0).then(function (res) {
          setBusy(false);
          if (res && res.ok) {
            form.reset(); show(M.successTitle, M.success);
            DWP.track('generate_lead', { form: 'contact' });
            if (DWP.audio) DWP.audio.play('success');
          } else if (res) {
            show('', res.error === 'rate' ? M.rate : M.server, mailto(data));
          } else show('', M.fallback, mailto(data));
        });
      }, wait);
    });
  }
  DWP.pages.contact = { init: init };
})(window.DWP);
