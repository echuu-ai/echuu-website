// 「会动的 TA」：一排角色并排站着（预先渲染好的抠图），点开一个才下载它的真实模型（每个约 12 MB，gzip 存放，浏览器里解压），
// 全屏细节里慢慢转一整圈，也可以拖动转身；动作来自 Echuu 的 vrma 动作库，切换时淡入淡出；说话 / 唱歌时嘴跟着动。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { VRMAnimationLoaderPlugin, createVRMAnimationClip } from '@pixiv/three-vrm-animation';
(function () {
  'use strict';
  const root = document.getElementById('showcase'), dlg = document.getElementById('cast-detail');
  if (!root || !dlg) return;
  const BUST = '?v=19';
  /** 模型放在哪里：换到 S3 / CDN 时只改这一行 */
  const MODEL_BASE = root.dataset.modelBase || 'assets/models/';
  const canvas = dlg.querySelector('.sc-canvas'), stage = dlg.querySelector('.sc-stage'), ref = dlg.querySelector('.sc-ref'), head = dlg.querySelector('.cd-head');
  const pct = dlg.querySelector('.sc-pct'), tabs = [...root.querySelectorAll('.cast-fig')], motions = [...dlg.querySelectorAll('.sc-motion')];
  const sfx = (type) => dispatchEvent(new CustomEvent('galatea:sfx', { detail: type }));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const loader = new GLTFLoader(); loader.register((p) => new VRMLoaderPlugin(p)); loader.register((p) => new VRMAnimationLoaderPlugin(p));
  const parse = (buf) => new Promise((ok, bad) => loader.parse(buf, '', ok, bad));
  // 带进度的下载；.gz 用浏览器自带的 DecompressionStream 解开
  async function download(url, onProgress) {
    const res = await fetch(url); if (!res.ok) throw new Error(url);
    const total = +res.headers.get('content-length') || 0; let got = 0;
    const counted = new ReadableStream({ async start(ctrl) { const r = res.body.getReader();
      for (;;) { const { done, value } = await r.read(); if (done) break; got += value.length; if (total) onProgress(got / total); ctrl.enqueue(value); } ctrl.close(); } });
    const stream = url.includes('.gz') ? counted.pipeThrough(new DecompressionStream('gzip')) : counted;
    return new Response(stream).arrayBuffer();
  }

  let renderer, scene, cam, clock, started = false, visible = false, composer = null, bloom = null, useBloom = false;
  const FX = {};   // 背景、浮光、地面光圈
  const S = { vrm: null, mixer: null, actions: {}, current: null, motion: 'idle', yaw: 0, vyaw: 0, drag: null, key: null, loadId: 0, mouth: 0, blinkAt: 2 };
  const motionClips = {};   // 动作只下载一次
  const MOTIONS = ['idle', 'wave', 'talk', 'sing', 'dance'];

  function init() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, .05, 100); clock = new THREE.Clock();
    // 打光：像拍人像——前上方一盏大而软的暖主光照脸，正面低处一点冷补光，正后上方一盏很亮的暖逆光把头发和肩膀边缘打亮，两侧再各一盏淡的冷轮廓
    scene.add(new THREE.HemisphereLight(0xeef1ff, 0x262a3c, .6));
    const key = new THREE.DirectionalLight(0xfff0e2, 1.35); key.position.set(-.35, 2.6, 2.6); scene.add(key);
    const fill = new THREE.DirectionalLight(0xdfe8ff, .4); fill.position.set(.6, .2, 3); scene.add(fill);
    const back = new THREE.DirectionalLight(0xfff4e8, 2.6); back.position.set(0, 3, -2.4); scene.add(back);
    const rim = new THREE.DirectionalLight(0xcfe2ff, 1.3); rim.position.set(2.6, 1.4, -1.6); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(0xcfe2ff, 1); rim2.position.set(-2.6, 1.2, -1.6); scene.add(rim2);
    buildFX();
    // 泛光：画布自己画和页面一样的夜色底，才能让光晕真的晕开（透明画布上光晕会被裁掉）
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
    composer.addPass(new RenderPass(scene, cam));
    bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .26, .7, 1.05); composer.addPass(bloom);   // 柔焦：亮处轻轻晕开一层
    composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },   // 调色：抬一点黑、压一点对比，高光略暖
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 t = texture2D(tDiffuse, vUv); vec3 c = t.rgb;
        float l = dot(c, vec3(.2126, .7152, .0722)); c = c * .95 + vec3(.004, .005, .010); c += vec3(.025, .012, 0.) * smoothstep(.45, 1., l);
        gl_FragColor = vec4(c, t.a); }` }));
    composer.addPass(new OutputPass());
    new ResizeObserver(resize).observe(stage); resize();
    // 拖动转身
    canvas.addEventListener('pointerdown', (e) => { S.drag = e.clientX; canvas.setPointerCapture(e.pointerId); stage.classList.add('dragging'); });
    canvas.addEventListener('pointermove', (e) => { if (S.drag == null) return; const dx = e.clientX - S.drag; S.drag = e.clientX; S.vyaw = dx * .012; S.yaw += dx * .012; });
    const up = () => { S.drag = null; stage.classList.remove('dragging'); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    requestAnimationFrame(tick);
  }
  function resize() {
    if (!renderer) return;
    const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); frame();
    // 手机上 3D 层下面还压着侧脸背景，所以手机不画底、不做泛光（浮光和光圈照样有）
    useBloom = innerWidth > 760; FX.bg.visible = useBloom; renderer.setClearColor(0x000000, 0);
    if (useBloom) {
      const pr = Math.min(window.devicePixelRatio || 1, 1.5); composer.setPixelRatio(pr); composer.setSize(w, h);
      const r = stage.getBoundingClientRect(); FX.bg.material.uniforms.uOff.value.set(r.left, r.top); FX.bg.material.uniforms.uRes.value.set(w, h); FX.bg.material.uniforms.uView.value.set(innerWidth, innerHeight);
    }
    FX.motes.material.uniforms.uPx.value = Math.min(window.devicePixelRatio || 1, 2) * (h / 900);
  }
  // 特效：① 和页面同一张径向渐变的夜色底 ② 绕着角色慢慢往上飘的光点 ③ 脚下一圈会展开的光环
  function buildFX() {
    const lin = (h) => new THREE.Color(h);   // Color 默认把十六进制当 sRGB 转成线性
    FX.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { uOff: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(1, 1) }, uView: { value: new THREE.Vector2(1, 1) },
        c0: { value: lin(0x10256e) }, c1: { value: lin(0x060c26) }, c2: { value: lin(0x020309) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
      // 和 .cast-detail 的 radial-gradient(90% 70% at 72% 60%, #10256e 0, #060c26 55%, #020309 100%) 一致（按 sRGB 插值再转线性）
      fragmentShader: `uniform vec2 uOff, uRes, uView; uniform vec3 c0, c1, c2; varying vec2 vUv;
        vec3 toS(vec3 c){ return pow(c, vec3(1./2.2)); } vec3 toL(vec3 c){ return pow(c, vec3(2.2)); }
        void main(){ vec2 px = uOff + vec2(vUv.x, 1. - vUv.y) * uRes; float d = length((px - uView * vec2(.72, .6)) / (uView * vec2(.9, .7)));
          vec3 a = toS(c0), b = toS(c1), e = toS(c2); vec3 s = d < .55 ? mix(a, b, d / .55) : mix(b, e, clamp((d - .55) / .45, 0., 1.));
          s += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
          gl_FragColor = vec4(toL(s), 1.); }`,
      depthTest: false, depthWrite: false }));
    FX.bg.frustumCulled = false; FX.bg.renderOrder = -10; scene.add(FX.bg);
    const N = 120, seed = new Float32Array(N * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    FX.motes = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uH: { value: 1.6 }, uR: { value: .6 }, uY0: { value: 0 }, uPx: { value: 1 }, uBurst: { value: 0 }, uOn: { value: 0 } },
      vertexShader: `attribute vec4 aSeed; uniform float uT, uH, uR, uY0, uPx, uBurst; varying float vA;
        void main(){ float sp = .025 + .05 * aSeed.y + uBurst * .25; float y = fract(aSeed.w + uT * sp / uH);
          float a = aSeed.x * 6.2832 + uT * (.08 + .12 * aSeed.z) * (aSeed.y > .5 ? 1. : -1.); float r = uR * (.25 + .9 * sqrt(aSeed.z));
          vec3 p = vec3(cos(a) * r, uY0 + y * uH * 1.15, sin(a) * r); vec4 mv = modelViewMatrix * vec4(p, 1.);
          vA = smoothstep(0., .12, y) * (1. - smoothstep(.7, 1., y)) * (.55 + .45 * sin(uT * (2. + 3. * aSeed.y) + aSeed.x * 40.));
          gl_PointSize = uPx * (1.4 + 3.6 * aSeed.y * aSeed.y * aSeed.y) * (1. + .5 * uBurst) * (2.2 / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uOn, uBurst; varying float vA; void main(){ float d = length(gl_PointCoord - .5); float k = smoothstep(.5, 0., d); k *= k;
          vec3 c = vec3(1., .94, .86) * (2.4 + 1.5 * uBurst) * k * vA * uOn; gl_FragColor = vec4(c, clamp(c.b, 0., 1.)); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    FX.motes.frustumCulled = false; scene.add(FX.motes);
    // 地面：脚下一块柔和的接触阴影，外面一小片淡淡的光（不画线、不画圈）
    const disc = (rgb, a, add) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uA: { value: a } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uA; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float k = exp(-d * d * ${add ? '3.' : '5.5'}) * smoothstep(1., .8, d) * uA;
        vec3 c = vec3(${rgb.join(',')}); gl_FragColor = ${add ? 'vec4(c * k, k * .6)' : 'vec4(c, k)'}; }` }));
      m.rotation.x = -Math.PI / 2; return m; };
    FX.floor = new THREE.Group(); FX.floor.add(disc([.95, .9, .85], .22, true), disc([.0, .01, .03], .55, false));
    FX.floor.children[1].position.y = .002; FX.floor.children[1].scale.setScalar(.55); FX.floor.visible = false; scene.add(FX.floor);
    // 头和肩膀后面一团很淡的暖光，像逆光里的空气
    FX.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uOn; varying vec2 vUv; void main(){ vec2 q = (vUv - .5) * vec2(2.2, 1.); float d = length(q) * 2.; float k = exp(-d * d * 2.6) * smoothstep(1., .55, length((vUv - .5) * 2.)); vec3 c = vec3(1., .9, .8) * k * .28 * uOn; gl_FragColor = vec4(c, c.b); }' }));
    FX.halo.visible = false; FX.halo.renderOrder = -5; scene.add(FX.halo);
    FX.born = -1;
  }
  // 卡通材质边缘轻轻泛白（偏暖），像逆光里的人
  function aura(vrm) {
    vrm.scene.traverse((o) => { if (!o.material) return; for (const m of [].concat(o.material)) {
      if (!m.isMToonMaterial) continue;
      m.parametricRimColorFactor.setRGB(.42, .38, .34); m.parametricRimFresnelPowerFactor = 4.5; m.parametricRimLiftFactor = 0; m.rimLightingMixFactor = .55;
    } });
  }
  function placeFX() {
    const size = S.box.getSize(new THREE.Vector3()), r = Math.max(.2, Math.min(Math.max(size.x, size.z) * .42, size.y * .24));
    FX.floor.position.set(0, S.box.min.y + .004, 0); FX.floor.scale.setScalar(r * 1.9); FX.floor.visible = true;
    const u = FX.motes.material.uniforms; u.uH.value = size.y; u.uR.value = r * 1.25; u.uY0.value = S.box.min.y;
    FX.halo.scale.set(size.y * 1.05, size.y * 1.05, 1); FX.halo.position.set(0, S.box.min.y + size.y * .74, -Math.max(.3, size.z)); FX.halo.visible = true;
    FX.born = clock.elapsedTime;
  }
  function frame() {   // 全身取景，脚下留一点地面
    if (!S.vrm) return;
    if (!S.box) { S.vrm.scene.updateMatrixWorld(true); S.box = new THREE.Box3().setFromObject(S.vrm.scene, true); placeFX(); }   // 精确包围盒（算上蒙皮），只算一次
    const box = S.box, size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const hgt = size.y * (innerWidth <= 760 ? 1.18 : 1.3), dist = hgt / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / Math.min(1, cam.aspect / .62);
    cam.position.set(0, c.y + size.y * .02, dist); cam.lookAt(0, c.y - size.y * .02, 0);
  }

  async function ensureMotion(name) {
    if (!motionClips[name]) motionClips[name] = fetch(`assets/motions/${name}.vrma${BUST}`).then((r) => r.arrayBuffer()).then(parse).then((g) => g.userData.vrmAnimations[0]);
    return motionClips[name];
  }
  async function play(name) {
    S.motion = name;
    motions.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.motion === name)));
    if (!S.vrm) return;
    const id = S.loadId, anim = await ensureMotion(name); if (id !== S.loadId || !S.vrm) return;
    let a = S.actions[name];
    if (!a) { a = S.actions[name] = S.mixer.clipAction(createVRMAnimationClip(anim, S.vrm)); }
    if (!S.current) { a.reset().setEffectiveWeight(1).play(); S.mixer.update(0); S.vrm.update(0); }   // 新模型第一个动作直接到位，不从 T-pose 淡进来
    else { a.reset().setEffectiveWeight(1).fadeIn(.45).play(); if (S.current !== a) S.current.fadeOut(.45); }
    S.current = a;
  }

  const bufs = new Map();   // 下载过的模型留在内存里，来回翻不重下
  let cur = -1, opener = null;
  async function show(tab) {
    const d = tab.dataset; S.key = d.model; cur = tabs.indexOf(tab);
    ref.src = d.ref; head.src = d.head;
    dlg.querySelector('.cd-name').textContent = tab.querySelector('.cast-name').textContent;
    dlg.querySelector('.cd-say').textContent = tab.querySelector('.cast-say').textContent;
    dlg.querySelector('.cd-no').textContent = '.' + String(cur + 1).padStart(3, '0');
    dlg.classList.remove('enter'); void dlg.offsetWidth; dlg.classList.add('enter');
    stage.classList.remove('live', 'failed'); stage.classList.add('loading'); pct.textContent = '0%';
    const id = ++S.loadId;
    // 换角色时立刻撤下旧模型（不然旧模型还在画布上动，新角色的封面在底下，看起来两个叠在一起）
    if (S.vrm) { scene.remove(S.vrm.scene); VRMUtils.deepDispose(S.vrm.scene); S.vrm = null; S.mixer = null; S.actions = {}; S.current = null; }
    if (S.look) { scene.remove(S.look); S.look = null; }
    if (!started) { started = true; init(); }
    try {
      let buf = bufs.get(d.model);
      if (!buf) { buf = await download(`${MODEL_BASE}${d.model}.vrm.gz${BUST}`, (k) => { if (id === S.loadId) pct.textContent = `${Math.round(k * 100)}%`; }); bufs.set(d.model, buf); }
      buf = buf.slice(0);
      if (id !== S.loadId) return;
      const gltf = await parse(buf); if (id !== S.loadId) { VRMUtils.deepDispose(gltf.scene); return; }
      const vrm = gltf.userData.vrm; VRMUtils.rotateVRM0(vrm); vrm.scene.traverse((o) => { o.frustumCulled = false; }); aura(vrm);
      if (S.vrm) { scene.remove(S.vrm.scene); VRMUtils.deepDispose(S.vrm.scene); }   // 理论上已撤下，留作保险
      S.vrm = vrm; S.box = null; S.mixer = new THREE.AnimationMixer(vrm.scene); S.actions = {}; S.current = null; S.yaw = -.5; S.vyaw = 0;
      if (vrm.lookAt) { const t = new THREE.Object3D(); scene.add(t); vrm.lookAt.target = t; S.look = t; }
      scene.add(vrm.scene); frame();
      await play(S.motion);
      stage.classList.remove('loading'); stage.classList.add('live');
    } catch (e) { console.error(e); stage.classList.remove('loading'); stage.classList.add('failed'); }
  }

  function tick() {
    requestAnimationFrame(tick);
    if (!visible || !S.vrm) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 1 / 20), t = clock.elapsedTime;
    if (S.drag == null) {   // 甩一下有惯性；松手后接着慢慢转一整圈
      S.vyaw *= Math.pow(.05, dt); S.yaw += S.vyaw * dt * 60;
      if (!reduced) S.yaw += dt * .32;
    }
    S.vrm.scene.rotation.y = (S.vrm.meta?.metaVersion === '0' ? Math.PI : 0) + S.yaw;
    S.mixer.update(reduced ? 0 : dt);
    const em = S.vrm.expressionManager;
    if (em) {
      // 自动眨眼；说话 / 唱歌时嘴一张一合
      const since = t - S.blinkAt; if (since > 0) { em.setValue('blink', since < .12 ? 1 : 0); if (since > .12) S.blinkAt = t + 2.2 + Math.random() * 2.5; }
      const speaking = S.motion === 'talk' || S.motion === 'sing';
      const target = speaking ? Math.max(0, Math.sin(t * (S.motion === 'sing' ? 7 : 11)) * .5 + Math.sin(t * 3.1) * .25) : 0;
      S.mouth += (target - S.mouth) * Math.min(1, dt * 14); em.setValue('aa', S.mouth);
      em.setValue('happy', S.motion === 'dance' || S.motion === 'wave' ? .35 : 0);
    }
    if (S.look) S.look.position.copy(cam.position);
    S.vrm.update(dt);
    // 出场：地面的光和身后的光慢慢亮起，浮尘先往上扬一下再慢下来
    const u = FX.motes.material.uniforms, age = FX.born < 0 ? 0 : t - FX.born, ease = 1 - Math.pow(1 - Math.min(1, age / 1.2), 3);
    u.uT.value = reduced ? 20 : t; u.uOn.value = Math.min(1, age / .6); FX.halo.material.uniforms.uOn.value = Math.min(1, age / 1.2) * (.85 + .15 * Math.sin(t * 1.3)); u.uBurst.value = reduced ? 0 : Math.max(0, 1 - age / 1.6);
    FX.floor.children[0].material.uniforms.uA.value = .22 * ease;
    if (useBloom) composer.render(dt); else renderer.render(scene, cam);
  }

  // 打开 / 关闭全屏细节
  function open(tab) {
    opener = tab; dlg.hidden = false; document.documentElement.style.overflow = 'hidden'; visible = true;
    sfx('open'); show(tab); requestAnimationFrame(() => { if (renderer) resize(); });
    dlg.querySelector('.cd-close').focus({ preventScroll: true });
  }
  function close() {
    if (dlg.hidden) return;
    sfx('close'); dlg.hidden = true; visible = false; document.documentElement.style.overflow = ''; S.loadId++;
    if (S.vrm) { scene.remove(S.vrm.scene); VRMUtils.deepDispose(S.vrm.scene); S.vrm = null; S.mixer = null; S.actions = {}; S.current = null; }
    if (opener) opener.focus({ preventScroll: true });
  }
  const step = (k) => { sfx('step'); show(tabs[(cur + k + tabs.length) % tabs.length]); };
  tabs.forEach((t) => {
    t.addEventListener('click', () => open(t));
    t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') sfx('hover'); });
  });
  dlg.querySelector('.cd-close').addEventListener('click', close);
  dlg.querySelector('.cd-prev').addEventListener('click', () => step(-1));
  dlg.querySelector('.cd-next').addEventListener('click', () => step(1));
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight' && !e.target.closest('.sc-motions')) step(1);
    else if (e.key === 'ArrowLeft' && !e.target.closest('.sc-motions')) step(-1);
    else if (e.key === 'Tab') {   // 焦点留在细节里
      const f = [...dlg.querySelectorAll('button')]; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  motions.forEach((b) => b.addEventListener('click', () => { sfx('step'); play(b.dataset.motion); }));
})();
