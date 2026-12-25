/**
 * DrWebPro | js/three/objects.js
 * ------------------------------------------------------------------
 * FA: سازنده‌ی اشیای سه‌بعدی (همه در کد ساخته می‌شوند؛ بدون فایل مدل و بدون مشکل لایسنس):
 *   pulse   ← ریبون ضربان قلب (ECG) با درخشش و «بسته‌های نور» متحرک — عنصر اصلی هویت
 *   gates   ← حلقه‌های دروازه دور هر ضربان؛ دوربین از میان آن‌ها عبور می‌کند
 *   cursor  ← نشانگر ماوسِ شیشه‌ایِ لوگو با موج «کلیک»
 *   particles ← ذرات شناور؛ techRing ← چرخ فناوری‌ها؛ burst ← انفجار حلقه‌ای پایان
 * EN: Procedural 3D objects. Each builder returns { group, update(time, dt, stage, ptr) }.
 */
(function (DWP) {
  'use strict';

  var T = window.THREE;
  var O = (DWP.objects = {});
  var C = { mint: '#BFE8DF', coral: '#FF5D6C', aqua: '#4FD8C4', white: '#FFFFFF' };    // رنگ‌های برند
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var sway = function (z) { return Math.sin(z * 0.07) * 0.5; };                          // انحراف ملایم ریبون در محور x

  // ================================================================ ۱) ریبون ضربان
  // شکل یک ضربان: [فاصله‌ی جلوتر از مرکز (واحد z), ارتفاع]؛ مرکز = قله‌ی R
  var BEAT = [[-1.4, 0], [-1.1, 0.3], [-0.8, 0], [-0.35, -0.14], [0, 2.5], [0.24, -1.05], [0.55, 0], [1.15, 0], [1.6, 0.65], [2.1, 0]];
  O.BEAT_Z = [];                                       // z مرکز هر ضربان (هر ۱۳ واحد، از z=-4)
  for (var zb = -4; zb > -112; zb -= 13) O.BEAT_Z.push(zb);

  function ecgY(z) {
    for (var i = 0; i < O.BEAT_Z.length; i++) {
      var d = O.BEAT_Z[i] - z;                         // d > 0 یعنی جلوتر از مرکز ضربان (در جهت حرکت دوربین)
      if (d > -1.4 && d < 2.1) {
        for (var k = 0; k < BEAT.length - 1; k++) {
          if (d >= BEAT[k][0] && d <= BEAT[k + 1][0]) {
            var t = (d - BEAT[k][0]) / (BEAT[k + 1][0] - BEAT[k][0]);
            return BEAT[k][1] + (BEAT[k + 1][1] - BEAT[k][1]) * t;
          }
        }
      }
    }
    return 0;
  }

  // نقاط مسیر: روی خط صاف فاصله‌ی زیاد، داخل ضربان‌ها نمونه‌برداری ریز
  function ribbonPoints() {
    var pts = [], z = 10;
    while (z > -118) {
      var near = false;
      for (var i = 0; i < O.BEAT_Z.length; i++) if (z < O.BEAT_Z[i] + 1.6 && z > O.BEAT_Z[i] - 2.3) { near = true; break; }
      pts.push(new T.Vector3(sway(z), ecgY(z), z));
      z -= near ? 0.07 : 1.3;
    }
    return pts;
  }

  // مواد ریبون: گرادیان aqua → mint → coral در طول مسیر + بسته‌های نورِ در حال حرکت + تپش با ضربان
  function ribbonMat(glow) {
    return new T.ShaderMaterial({
      transparent: true, depthWrite: !glow, blending: glow ? T.AdditiveBlending : T.NormalBlending,
      uniforms: {
        uTime: { value: 0 }, uBeat: { value: 0 }, uGlow: { value: glow ? 1 : 0 }, uDim: { value: 1 },
        uA: { value: new T.Color(C.aqua) }, uM: { value: new T.Color(C.mint) }, uW: { value: new T.Color('#FFE6E0') }, uB: { value: new T.Color(C.coral) },
      },
      vertexShader: 'varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: [
        'uniform float uTime; uniform float uBeat; uniform float uGlow; uniform float uDim; uniform vec3 uA; uniform vec3 uM; uniform vec3 uW; uniform vec3 uB;',
        'varying vec2 vUv; varying float vD;',
        'void main(){',
        '  float s = vUv.x;',
        '  vec3 base = s < 0.3 ? mix(uA, uM, s / 0.3) : (s < 0.62 ? mix(uM, uW, (s - 0.3) / 0.32) : mix(uW, uB, (s - 0.62) / 0.38));',
        '  float pk = 0.0;',
        '  for (int i = 0; i < 4; i++) { float c = fract(uTime * 0.03 + float(i) * 0.25); float d = s - c; pk += exp(-d * d * 14000.0); }',
        '  float fade = (1.0 - smoothstep(55.0, 105.0, vD)) * smoothstep(1.4, 6.0, vD);',   // محو در دوردست و در نزدیکیِ دوربین
        '  vec3 col = base * (0.85 + 0.4 * uBeat) + vec3(1.0) * pk * 0.9;',
        '  float a = mix(1.0, 0.16 + 0.22 * uBeat + pk * 0.5, uGlow) * fade * uDim;',
        '  gl_FragColor = vec4(col, a);',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
    });
  }

  O.pulse = function (q) {
    var curve = new T.CatmullRomCurve3(ribbonPoints(), false, 'chordal');
    curve.arcLengthDivisions = 2000;                    // دقت پارامتری‌سازی طولی (برای رأس‌های تیز ضربان)
    curve.updateArcLengths();
    var core = new T.Mesh(new T.TubeGeometry(curve, q.tube, 0.05, 8, false), ribbonMat(false));
    var glow = new T.Mesh(new T.TubeGeometry(curve, Math.round(q.tube / 2), 0.12, 8, false), ribbonMat(true));
    var group = new T.Group();
    group.add(glow, core);
    return {
      group: group,
      update: function (time, dt, st) {
        [core, glow].forEach(function (m) { var u = m.material.uniforms; u.uTime.value = time; u.uBeat.value = st.beat; u.uDim.value = st.dim; });
      },
    };
  };

  // ================================================================ ۲) دروازه‌های دور هر ضربان
  O.gates = function () {
    var group = new T.Group(), rings = [];
    O.BEAT_Z.forEach(function (z, i) {
      var m = new T.Mesh(
        new T.TorusGeometry(2.5, 0.02, 8, 96),
        new T.MeshBasicMaterial({ color: i % 2 ? C.mint : C.aqua, transparent: true, opacity: 0.2, depthWrite: false })
      );
      m.position.set(sway(z), 0.9, z);
      group.add(m); rings.push(m);
    });
    return {
      group: group,
      update: function (time, dt, st) {
        var cz = st.camera.position.z;
        rings.forEach(function (m, i) {
          var dist = Math.abs(cz - m.position.z);
          var near = 1 - DWP.smoothstep(0, 16, dist);                              // هرچه دوربین نزدیک‌تر، حلقه روشن‌تر
          var passed = DWP.smoothstep(0.6, 4, dist);                               // لحظه‌ی عبور از حلقه: محو می‌شود تا صفحه را نپوشاند
          m.material.opacity = (0.1 + 0.7 * near * (0.55 + 0.45 * st.beat)) * passed * st.dim;
          m.scale.setScalar(1 + 0.05 * st.beat * near);
          m.rotation.z = time * 0.1 * (i % 2 ? 1 : -1);
        });
      },
    };
  };

  // ================================================================ ۳) نشانگر ماوس
  O.cursor = function () {
    var shape = new T.Shape();
    var p = [[0, 0], [0, -1.3], [0.3, -1.02], [0.52, -1.5], [0.74, -1.4], [0.52, -0.93], [0.92, -0.93]];   // مسیر پیکان؛ نوک در (0,0)
    shape.moveTo(p[0][0], p[0][1]);
    for (var i = 1; i < p.length; i++) shape.lineTo(p[i][0], p[i][1]);
    shape.closePath();
    var geo = new T.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 4 });
    geo.translate(-0.46, 0.65, -0.08);                                          // مرکز‌کردن
    var mat = new T.MeshPhysicalMaterial({
      color: 0xf4fffd, roughness: 0.16, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08,
      emissive: new T.Color(C.coral), emissiveIntensity: 0.07, envMapIntensity: 2.2,
    });
    var pivot = new T.Group();                                                  // محور چرخشِ دنبال‌کننده‌ی ماوس
    pivot.add(new T.Mesh(geo, mat));
    var group = new T.Group();
    group.add(pivot);
    var glowLight = new T.PointLight(0xff5d6c, 40, 14, 2);                      // درخشش مرجانی مثل لوگو
    glowLight.position.set(-1.4, 1.2, 1.6);
    group.add(glowLight);
    var ripple = new T.Mesh(                                                    // موج «کلیک» از نوک ماوس
      new T.RingGeometry(0.92, 1, 64),
      new T.MeshBasicMaterial({ color: C.coral, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })
    );
    ripple.position.set(-0.46, 0.65, 0.14);
    group.add(ripple);
    var rx = 0, ry = 0;
    return {
      group: group,
      update: function (time, dt, st, ptr) {
        var k = 1 - Math.exp(-5 * dt);
        rx += ((-ptr.y) * 0.35 + 0.12 - rx) * k;                                // تمایل به سمت ماوس کاربر
        ry += (ptr.x * 0.55 + Math.sin(time * 0.6) * 0.12 - ry) * k;
        pivot.rotation.set(rx, ry, Math.sin(time * 0.4) * 0.05);
        pivot.position.y = Math.sin(time * 0.9) * 0.12;                         // شناوری
        var ph = (time % 3.2) / 3.2;
        ripple.scale.setScalar(0.3 + ph * 2.6);
        ripple.material.opacity = Math.pow(1 - ph, 2) * 0.75;
        mat.emissiveIntensity = 0.06 + 0.25 * st.beat;                          // با ضربان می‌درخشد
      },
    };
  };

  // ================================================================ ۴) ذرات
  function dotTexture() {                                                        // دایره‌ی نرم (به‌جای مربعِ پیش‌فرض)
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }
  O.particles = function (q) {
    var n = q.particles, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    var pal = [C.mint, C.mint, C.aqua, C.coral, C.white].map(function (h) { return new T.Color(h); });
    for (var i = 0; i < n; i++) {
      pos[i * 3] = rand(-16, 16); pos[i * 3 + 1] = rand(-8, 9); pos[i * 3 + 2] = rand(-125, 14);
      var c = pal[Math.floor(Math.random() * pal.length)];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    var pts = new T.Points(geo, new T.PointsMaterial({
      size: 0.16, map: dotTexture(), vertexColors: true, transparent: true, opacity: 0.9,
      depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true,
    }));
    return { group: pts, update: function (time) { pts.rotation.z = time * 0.01; } };
  };

  // ================================================================ ۵) چرخ فناوری‌ها
  function roundRect(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b);
    x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function label(text, family) {                                                 // برچسب متنی روی بوم 2D → بافت
    var c = document.createElement('canvas'), x = c.getContext('2d'), s = 2;
    var font = '600 ' + 34 * s + 'px ' + family + ', system-ui, sans-serif';
    x.font = font;
    var w = Math.ceil(x.measureText(text).width) + 56 * s;
    c.width = w; c.height = 72 * s;
    x.font = font; x.textBaseline = 'middle'; x.textAlign = 'center';            // (تغییر اندازه‌ی بوم، تنظیمات را ریست می‌کند)
    x.fillStyle = 'rgba(6,42,47,.86)'; roundRect(x, 2, 2, w - 4, c.height - 4, 20 * s); x.fill();
    x.lineWidth = 2 * s; x.strokeStyle = 'rgba(191,232,223,.8)'; x.stroke();
    x.fillStyle = '#ffffff'; x.fillText(text, w / 2, c.height / 2 + 2 * s);
    var tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    return { tex: tex, aspect: w / c.height };
  }
  O.techRing = function (names, family) {
    var group = new T.Group(), holder = new T.Group(), R = 2.5;
    group.add(holder);
    names.forEach(function (name, i) {
      var l = label(name, family);
      var sp = new T.Sprite(new T.SpriteMaterial({ map: l.tex, transparent: true, depthWrite: false }));
      var a = (i / names.length) * Math.PI * 2;
      sp.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
      sp.scale.set(0.4 * l.aspect, 0.4, 1);
      holder.add(sp);
    });
    var ring = new T.Mesh(new T.TorusGeometry(R, 0.012, 6, 120), new T.MeshBasicMaterial({ color: C.mint, transparent: true, opacity: 0.35 }));
    ring.rotation.x = Math.PI / 2;
    holder.add(ring);
    group.rotation.set(0.42, 0, -0.18);                                          // دیسک کمی کج
    return { group: group, update: function (time) { holder.rotation.y = time * 0.22; } };
  };

  // ================================================================ ۶) انفجار حلقه‌ای (پایانِ سفر)
  O.burst = function () {
    var group = new T.Group(), rings = [], t0 = -10;
    for (var i = 0; i < 3; i++) {
      var m = new T.Mesh(new T.RingGeometry(0.97, 1, 80), new T.MeshBasicMaterial({
        color: i === 1 ? C.mint : C.coral, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending,
      }));
      group.add(m); rings.push(m);
    }
    return {
      group: group,
      fire: function (time) { t0 = time; },
      update: function (time) {
        rings.forEach(function (m, i) {
          var p = (time - t0 - i * 0.18) / 1.6;
          if (p < 0 || p > 1) { m.material.opacity = 0; return; }
          m.scale.setScalar(0.4 + p * 6);
          m.material.opacity = (1 - p) * 0.8;
        });
      },
    };
  };
})(window.DWP);
