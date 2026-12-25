/**
 * DrWebPro | js/core/audio.js
 * ------------------------------------------------------------------
 * FA: صداهای رابط کاربری با Howler.js (tick، click، whoosh، ضربان، بیپ، موفقیت).
 *   - پیش‌فرض «خاموش» است (قانون مرورگرها + تجربه‌ی بهتر)؛ دکمه‌ی بلندگوی هدر آن را روشن می‌کند.
 *   - انتخاب کاربر یادآوری می‌شود. فایل صوتی فقط وقتی لازم شود دانلود می‌شود.
 *   - همه‌ی صداها در یک فایل (sprite) هستند: public/audio/ui.wav (ساخته‌شده با tools/make_sounds.py)
 * EN: UI sounds through Howler.js as one audio sprite. Off by default; the choice is remembered.
 */
(function (DWP) {
  'use strict';

  // نام صدا → [شروع (ms), طول (ms)] — خروجی tools/make_sounds.py
  var SPRITE = { tick: [0, 45], click: [125, 110], whoosh: [315, 520], beat: [915, 720], beep: [1715, 120], success: [1915, 480] };

  var howl = null;
  var on = false;
  var buttons = DWP.$$('[data-sound-toggle]');

  // ساخت Howl فقط در صورت نیاز (تنبل)
  function ensure() {
    if (howl || !window.Howl) return howl;
    howl = new window.Howl({ src: [DWP.root + 'audio/ui.wav'], sprite: SPRITE, volume: 0.55, preload: true });
    return howl;
  }

  // به‌روزرسانی ظاهر و برچسب دسترس‌پذیری دکمه‌ها
  function render() {
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? b.dataset.labelOff : b.dataset.labelOn);
    });
  }

  // پخش صدا؛ vol = بلندی (۰ تا ۱)، rate = سرعت پخش
  function play(name, vol, rate) {
    if (!on) return;
    var h = ensure();
    if (!h) return;
    var id = h.play(name);
    if (vol != null) h.volume(vol, id);
    if (rate) h.rate(rate, id);
  }

  DWP.audio = {
    isOn: function () { return on; },
    play: play,
    set: function (v, silent) {
      on = !!v;
      DWP.store.set('sound', on ? '1' : '0');
      render();
      if (on) { ensure(); if (!silent) play('beat', 0.5); }       // بازخورد روشن‌شدن: یک ضربان
    },
    toggle: function () { this.set(!on); },
  };

  buttons.forEach(function (b) { b.addEventListener('click', function () { DWP.audio.toggle(); }); });
  on = DWP.store.get('sound') === '1';                               // انتخاب قبلی کاربر
  render();
  if (on) ensure();

  // --- افکت‌های خودکار ---
  // کلیک روی دکمه‌ها/لینک‌های دارای data-sfx
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-sfx], .btn') : null;
    if (el && !el.hasAttribute('data-sound-toggle')) play('click', 0.5);
  });
  // «تیک» نرم هنگام هاور با ماوس (نه لمس)، با محدودیت زمانی تا مزاحم نشود
  var lastEl = null, lastT = 0;
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || !on) return;
    var el = e.target.closest ? e.target.closest('[data-sfx], .btn') : null;
    var now = Date.now();
    if (el && el !== lastEl && now - lastT > 90) { play('tick', 0.35); lastT = now; }
    lastEl = el;
  });
})(window.DWP);
