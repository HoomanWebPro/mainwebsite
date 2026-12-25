/**
 * DrWebPro | js/three/stage.js
 * ------------------------------------------------------------------
 * FA: «صحنه‌ی» سه‌بعدی: رندرر WebGL، دوربین، نورها، محیط بازتابی، پس‌زمینه‌ی گرادیانیِ GPU،
 *     حلقه‌ی انیمیشن و ضربان قلبِ سراسری (Stage.beat).
 * EN: Three.js stage: renderer, camera, lights, reflection environment, GPU gradient background,
 *     render loop and the global heartbeat value (Stage.beat).
 */
(function (DWP) {
  'use strict';

  var T = window.THREE;
  var Stage = (DWP.stage = {
    frame: [],                 // تابع‌هایی که هر فریم صدا زده می‌شوند: fn(dt, time)
    view: { x: 0, y: 0 },      // جابه‌جایی ترکیب‌بندی (کسری از عرض/ارتفاع صفحه)
    beat: 0,                   // شدت ضربان (۰ تا ~۱٫۵)
    time: 0,
  });

  // ---------------------------------------------------------------- محیط بازتابی
  // یک «استودیوی کوچک» (گنبد گرادیانی + سه سافت‌باکس) که فقط برای بازتاب روی سطح‌های براق است.
  function makeEnvironment(renderer) {
    var env = new T.Scene();
    env.add(new T.Mesh(
      new T.SphereGeometry(20, 32, 16),
      new T.ShaderMaterial({
        side: T.BackSide,
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vP; void main(){ vec3 top = vec3(0.10, 0.42, 0.45); vec3 bot = vec3(0.01, 0.07, 0.09); gl_FragColor = vec4(mix(bot, top, smoothstep(-0.6, 0.9, vP.y)), 1.0); }',
      })
    ));
    function box(color, power, w, h, x, y, z) {                    // سافت‌باکس: صفحه‌ی درخشان رو به مرکز
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    }
    box('#ffffff', 6, 12, 6, 6, 8, 8);        // نور سفید از بالا-راست
    box('#FF5D6C', 5, 8, 8, -10, 2, 4);       // پرتو مرجانی از چپ
    box('#4FD8C4', 4, 8, 10, 9, -2, -6);      // پرتو آبی-سبز از پشت
    var pm = new T.PMREMGenerator(renderer);
    var tex = pm.fromScene(env, 0.02).texture;
    pm.dispose();
    return tex;
  }

  // ---------------------------------------------------------------- پس‌زمینه‌ی گرادیانی روی GPU
  // معادل همان گرادیان CSS صفحه، ولی بدون هزینه‌ی repaint؛ رنگ‌ها را rig با اسکرول عوض می‌کند.
  function makeBackground() {
    var scene = new T.Scene();
    var cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var mat = new T.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        uA: { value: new T.Color('#0B4047') },       // رنگ بالا
        uB: { value: new T.Color('#062A2F') },       // رنگ پایین
        uGlow: { value: new T.Color('#4FD8C4') },    // رنگ درخشش طیفی
        uGA: { value: 0.2 },                         // شدت درخشش
        uPos: { value: new T.Vector2(0.72, 0.76) },  // محل درخشش (۰ تا ۱)
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: [
        'uniform vec3 uA; uniform vec3 uB; uniform vec3 uGlow; uniform float uGA; uniform vec2 uPos; varying vec2 vUv;',
        'float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
        'void main(){',
        '  vec3 c = mix(uB, uA, vUv.y);',
        '  float g = (1.0 - smoothstep(0.0, 0.64, length((vUv - uPos) / vec2(0.75, 0.60)))) * uGA;',
        '  c = mix(c, uGlow, g);',
        '  c += (h(gl_FragCoord.xy) - 0.5) / 255.0;',           // نویز ریز: جلوگیری از باندینگ گرادیان
        '  gl_FragColor = vec4(c, 1.0);',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
    });
    scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
    return { scene: scene, cam: cam, mat: mat };
  }

  // ---------------------------------------------------------------- راه‌اندازی
  Stage.init = function (canvas) {
    var q = DWP.quality;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: q.antialias, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dprCap));     // سقف DPR = کنترل بار GPU
    renderer.autoClear = false;                                                    // خودمان پاک می‌کنیم (دو پاس: پس‌زمینه + صحنه)
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    var scene = new T.Scene();
    scene.fog = new T.FogExp2(0x062a2f, 0.017);                                    // دوردست‌ها در تاریکی محو می‌شوند
    scene.environment = makeEnvironment(renderer);
    var camera = new T.PerspectiveCamera(48, 1, 0.1, 220);
    var bg = makeBackground();

    // نورها: محیطی ملایم + نور اصلی سفید (نورهای مرجانی را خودِ ماوس‌ها همراه دارند)
    scene.add(new T.AmbientLight(0x9fd8cf, 0.5));
    var key = new T.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 5, 6);
    scene.add(key);

    Stage.renderer = renderer; Stage.scene = scene; Stage.camera = camera; Stage.canvas = canvas; Stage.bg = bg.mat.uniforms;

    // اندازه‌ی بوم + جابه‌جایی ترکیب‌بندی (setViewOffset: تصویر را بدون حرکت دادن اشیا به کنار می‌برد)
    Stage.resize = function () {
      var w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      Stage.applyView();
    };
    Stage.applyView = function () {
      var w = window.innerWidth, h = window.innerHeight, v = Stage.view;
      if (Math.abs(v.x) > 0.0005 || Math.abs(v.y) > 0.0005) camera.setViewOffset(w, h, -v.x * w, v.y * h, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    };
    var rt;
    window.addEventListener('resize', function () { window.clearTimeout(rt); rt = window.setTimeout(Stage.resize, 120); });
    Stage.resize();

    // حلقه‌ی انیمیشن
    var clock = new T.Clock(), running = true, time = 0;
    function tick() {
      if (!running) return;
      window.requestAnimationFrame(tick);
      var dt = Math.min(clock.getDelta(), 0.05);
      time += dt;
      var ph = (time % 1.3) / 1.3;                                                 // هر ۱٫۳ ثانیه یک «لاب‌دَاب»
      Stage.beat = Math.exp(-Math.pow((ph - 0.04) / 0.06, 2)) + 0.55 * Math.exp(-Math.pow((ph - 0.2) / 0.07, 2));
      Stage.time = time;
      for (var i = 0; i < Stage.frame.length; i++) Stage.frame[i](dt, time);
      renderer.clear();
      renderer.render(bg.scene, bg.cam);                                           // پاس ۱: پس‌زمینه
      renderer.render(scene, camera);                                              // پاس ۲: اشیای سه‌بعدی
    }
    document.addEventListener('visibilitychange', function () {                    // تب پنهان = توقف (صرفه‌جویی باتری)
      if (document.hidden) running = false;
      else if (!running) { running = true; clock.getDelta(); tick(); }
    });
    Stage.start = function () { running = true; clock.getDelta(); tick(); };       // شروع حلقه (بعد از ساختن همه‌ی اشیا)
    Stage.compile = function () {                                                  // کامپایل شیدرها بدون قفل‌کردن صفحه
      return renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve();
    };
    return Stage;
  };
})(window.DWP);
