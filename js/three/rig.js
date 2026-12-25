/**
 * DrWebPro | js/three/rig.js
 * ------------------------------------------------------------------
 * FA: «دوربین‌بان»: دوربین را روی مسیر ریبون ضربان با اسکرول جابه‌جا می‌کند.
 *   - ۶ ایستگاه = ۶ صحنه‌ی HTML. وقتی هر بخش وسط صفحه است، دوربین دقیقاً روی ایستگاه آن بخش است.
 *   - بین ایستگاه‌ها با نرم‌کردن (smoothing) حرکت می‌کند و کمی با ماوس کاربر پارالاکس می‌گیرد.
 *   - رنگ پس‌زمینه و درخشش در «طیف برند» (aqua → mint → coral) با اسکرول عوض می‌شود.
 *   - ترکیب‌بندی (جابه‌جایی صحنه به کنار متن) در RTL و LTR خودکار قرینه می‌شود.
 * EN: Scroll-driven camera rig along the pulse ribbon, with mood colours and RTL-aware composition.
 */
(function (DWP) {
  'use strict';

  var T = window.THREE;
  var Rig = (DWP.rig = { pointer: { x: 0, y: 0 }, ptr: { x: 0, y: 0 }, index: 0, listeners: [], pos: [] });
  var END = DWP.isRTL ? -1 : 1;                 // سمتِ «انتهای خط متن»: چپِ صفحه در RTL، راست در LTR

  // ایستگاه‌های دوربین و نقطه‌ی نگاه (x, y, z) — هر ردیف = یک صحنه (hero, proof, worlds, work, process, cta)
  var ASPECT = window.innerWidth / window.innerHeight;
  var CX = -END * Math.min(1.25, 0.25 + ASPECT * 0.625);   // دوربین کنارِ ریبون پرواز می‌کند (سمتِ مخالفِ انتهای خط)؛ در صفحه‌ی باریک کمتر کنار می‌رود
  // ایستگاه‌ها طوری چیده شده‌اند که ضربانِ بعدی همیشه ≈ ۹ واحد جلوتر از دوربین باشد (z ضربان‌ها: -4, -17, -30, ... , -108)
  var CAM = [[0, 0.9, 8.5], [0, 0.9, -8], [0, 0.9, -34], [0, 0.9, -60], [0, 0.9, -73], [0, 0.9, -99]];
  var LOOK = [[0, 0.5, -2], [0, 0.6, -20], [0, 0.6, -46], [0, 0.6, -72], [0, 0.6, -85], [0, 0.8, -111]];
  // جابه‌جایی افقی صحنه (کسری از عرض) به سمت انتهای خط، فقط روی دسکتاپ: متن در ابتدا، اشیا در انتها
  var SHIFT_X = [0.12, 0, 0, 0, 0.1, 0.1];
  // موبایل: صحنه‌ی hero را بالا می‌بریم تا متنِ پایین صفحه روی آن نیفتد
  var SHIFT_Y = [0.14, 0, 0, 0, 0, 0.2];
  // حال‌وهوای هر صحنه: رنگ بالا/پایین، رنگ و شدت و محل درخشش (طیف برند)
  var MOODS = [
    { a: '#0B4047', b: '#062A2F', g: '#4FD8C4', ga: 0.22, x: 0.72, y: 0.76, dim: 1 },      // hero: aqua
    { a: '#0A3A40', b: '#052A30', g: '#BFE8DF', ga: 0.15, x: 0.3,  y: 0.6, dim: 0.75 },    // proof: mint
    { a: '#0B4047', b: '#062A2F', g: '#4FD8C4', ga: 0.18, x: 0.7,  y: 0.7, dim: 0.5 },     // worlds: aqua
    { a: '#0C3F46', b: '#06282D', g: '#FF5D6C', ga: 0.15, x: 0.5,  y: 0.8, dim: 0.45 },    // work: coral گرم
    { a: '#0A3A40', b: '#052A30', g: '#BFE8DF', ga: 0.15, x: 0.7,  y: 0.5, dim: 0.6 },     // process: mint
    { a: '#123A41', b: '#08262B', g: '#FF5D6C', ga: 0.26, x: 0.5,  y: 0.4, dim: 1 },        // cta: coral
  ];

  var camPath, lookPath, N = 0, sp = 0, moods;
  var vA = new T.Vector3(), vB = new T.Vector3();
  var cA = new T.Color(), cB = new T.Color(), cG = new T.Color();

  var v3 = function (a) { return new T.Vector3(a[0], a[1], a[2]); };
  var mix = function (a, b, k) { return a + (b - a) * k; };

  // ---------------------------------------------------------------- اندازه‌گیری موقعیت اسکرولِ هر صحنه
  Rig.measure = function () {
    var vh = window.innerHeight, sy = window.pageYOffset;
    Rig.pos = Rig.els.map(function (el) {
      if (el.id === 'work' && DWP.workTrigger) return (DWP.workTrigger.start + DWP.workTrigger.end) / 2;   // بخش پین‌شده: وسط مسیر پین
      var r = el.getBoundingClientRect();
      return r.top + sy + r.height / 2 - vh / 2;                                                           // وقتی بخش وسط صفحه است
    });
    for (var i = 1; i < Rig.pos.length; i++) if (Rig.pos[i] <= Rig.pos[i - 1]) Rig.pos[i] = Rig.pos[i - 1] + 1;
  };

  // موقعیت اسکرول → پارامتر مسیر (۰ تا ۱)؛ کمی «مکث» روی هر ایستگاه تا متن راحت خوانده شود
  function pathT(y) {
    var p = Rig.pos;
    if (y <= p[0]) return 0;
    if (y >= p[N - 1]) return 1;
    var i = 0;
    while (i < N - 2 && y >= p[i + 1]) i++;
    var f = (y - p[i]) / (p[i + 1] - p[i]);
    f = mix(f, f * f * (3 - 2 * f), 0.65);
    return (i + f) / (N - 1);
  }

  // ---------------------------------------------------------------- راه‌اندازی
  Rig.init = function (stage, els) {
    Rig.stage = stage; Rig.els = els; N = els.length;
    camPath = new T.CatmullRomCurve3(CAM.map(function (a) { return v3([a[0] + CX, a[1], a[2]]); }), false, 'centripetal');
    lookPath = new T.CatmullRomCurve3(LOOK.map(function (a) { return v3([a[0] + CX * 0.45, a[1], a[2]]); }), false, 'centripetal');
    moods = MOODS.map(function (m) { return { a: new T.Color(m.a), b: new T.Color(m.b), g: new T.Color(m.g), ga: m.ga, x: m.x, y: m.y, dim: m.dim }; });

    // ماوس (فقط دستگاه‌های دارای ماوس) برای پارالاکس
    if (DWP.finePointer) {
      window.addEventListener('pointermove', function (e) {
        Rig.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        Rig.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      }, { passive: true });
    }
    Rig.measure();
    if (window.ScrollTrigger) window.ScrollTrigger.addEventListener('refresh', Rig.measure);
    window.addEventListener('resize', Rig.measure);
    sp = window.pageYOffset;
    stage.frame.push(Rig.update);
  };

  // ---------------------------------------------------------------- هر فریم
  Rig.update = function (dt, time) {
    var st = Rig.stage, cam = st.camera;
    sp += (window.pageYOffset - sp) * (1 - Math.exp(-7 * dt));       // نرم‌کردن اسکرول (مستقل از نرخ فریم)
    var t = pathT(sp);
    camPath.getPoint(t, vA);
    lookPath.getPoint(t, vB);

    var k = 1 - Math.exp(-3 * dt), ptr = Rig.ptr;
    ptr.x += (Rig.pointer.x - ptr.x) * k;
    ptr.y += (Rig.pointer.y - ptr.y) * k;
    cam.position.set(vA.x + ptr.x * 0.5 + Math.sin(time * 0.35) * 0.06, vA.y - ptr.y * 0.3, vA.z);
    cam.lookAt(vB.x + ptr.x * 0.9, vB.y - ptr.y * 0.5, vB.z);

    // حال‌وهوا و ترکیب‌بندی: بین دو صحنه‌ی مجاور درون‌یابی می‌شود
    var f = t * (N - 1), i = Math.min(N - 2, Math.floor(f)), u = f - i;
    var m0 = moods[i], m1 = moods[i + 1];
    var U = st.bg;
    U.uA.value.copy(cA.copy(m0.a).lerp(m1.a, u));
    U.uB.value.copy(cB.copy(m0.b).lerp(m1.b, u));
    U.uGlow.value.copy(cG.copy(m0.g).lerp(m1.g, u));
    U.uGA.value = mix(m0.ga, m1.ga, u);
    st.dim = mix(m0.dim, m1.dim, u);                                   // شدتِ ریبون/دروازه‌ها (در بخش‌های پرمتن کمتر)
    if (window.innerWidth < 768) st.dim *= mix(m0.dim < 0.9 ? 0.55 : 1, m1.dim < 0.9 ? 0.55 : 1, u);   // موبایل: متن بیشتر روی صحنه می‌افتد، پس کم‌رنگ‌تر
    U.uPos.value.set(mix(m0.x, m1.x, u), mix(m0.y, m1.y, u));
    st.scene.fog.color.copy(cB);                                      // مه همرنگ پایین پس‌زمینه

    var wide = window.innerWidth >= 900, vx = 0, vy = 0;
    if (wide) vx = END * mix(SHIFT_X[i], SHIFT_X[i + 1], u);
    else if (window.innerWidth < 768) vy = mix(SHIFT_Y[i], SHIFT_Y[i + 1], u);
    if (Math.abs(vx - st.view.x) > 0.0003 || Math.abs(vy - st.view.y) > 0.0003) {
      st.view.x = vx; st.view.y = vy; st.applyView();
    }

    // صحنه‌ی فعال (نزدیک‌ترین به موقعیت فعلی) — برای صدا و انفجار پایانی
    var idx = 0, best = 1e9;
    for (var j = 0; j < N; j++) { var d = Math.abs(sp - Rig.pos[j]); if (d < best) { best = d; idx = j; } }
    if (idx !== Rig.index) {
      Rig.index = idx;
      document.documentElement.setAttribute('data-scene', Rig.els[idx].id);
      Rig.listeners.forEach(function (fn) { fn(idx); });
    }
  };
})(window.DWP);
