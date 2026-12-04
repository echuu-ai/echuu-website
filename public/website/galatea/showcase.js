// 「会动的 TA」：一排角色并排站着（预先渲染好的抠图），点开一个才下载它的真实模型（gzip 存放，浏览器里解压），
// 细节就在这一排下面展开，慢慢转一整圈，也可以拖动转身；悬停时角色身上流过和主产品第一步 loading 同一道蓝色液光；动作来自 Echuu 的 vrma 动作库，切换时淡入淡出；说话 / 唱歌时嘴跟着动。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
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

  let cam2 = null, dual = null;
  // 手机上特写 + 名字那一截（和 resize() 里的 34% + BAND 对齐）
  const swipeZone = (e) => innerWidth <= 760 && e.clientY - stage.getBoundingClientRect().top < stage.clientHeight * .34 + 170;   // 左边特写镜头
  let renderer, scene, cam, clock, started = false, visible = false, composer = null, bloom = null, useBloom = false;
  const FX = {};   // 背景、浮光、地面光圈
  const S = { shot: 0, shotAt: 0, swayAt: -9, swayAmp: 0, tgt: null, vrm: null, mixer: null, actions: {}, current: null, motion: 'idle', yaw: 0, vyaw: 0, drag: null, key: null, loadId: 0, mouth: 0, blinkAt: 2 };
  const motionClips = {};   // 动作只下载一次
  const MOTIONS = ['idle', 'wave', 'talk', 'sing', 'dance'];

  function init() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, .05, 100); clock = new THREE.Clock();
    cam2 = new THREE.PerspectiveCamera(22, 1, .02, 100); cam2.layers.enable(1);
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
    dual = makeDual(); composer.addPass(dual);   // 右边全身、左边特写，一次合成，后面的泛光和十字光两边一起吃
    bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .3, .66, 1.02); composer.addPass(bloom);   // 柔焦：亮处晕开
    composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },   // 调色：抬一点黑、压一点对比，高光略暖
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 t = texture2D(tDiffuse, vUv); vec3 c = t.rgb;
        float l = dot(c, vec3(.2126, .7152, .0722)); c = c * .95 + vec3(.004, .005, .010); c += vec3(.025, .012, 0.) * smoothstep(.45, 1., l);
        gl_FragColor = vec4(c, t.a); }` }));
    composer.addPass(new OutputPass());
    new ResizeObserver(resize).observe(stage); resize();
    // 拖动转身
    canvas.addEventListener('pointerdown', (e) => { if (swipeZone(e)) return; S.drag = e.clientX; canvas.setPointerCapture(e.pointerId); stage.classList.add('dragging'); });
    canvas.addEventListener('pointermove', (e) => { if (S.drag == null) return; const dx = e.clientX - S.drag; S.drag = e.clientX; S.vyaw = dx * .012; S.yaw += dx * .012; });
    const up = () => { S.drag = null; stage.classList.remove('dragging'); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    requestAnimationFrame(tick);
  }
  // 左边的特写：同一个模型，第二台机位按骨骼找脸、头发、胸口、裙摆、侧脸，轮流慢推；切镜头时闪一下光，同时扭一下胯，让头发和裙子的弹簧骨甩起来
  // d：按身高的距离；hd：按头的大小（头骨到头顶）的最小距离，Q 版大头也不会怼到眼睛上；hy：瞄准点在头骨上方几个头高
  const SHOTS = [
    { bone: 'head', hy: .32, a: 10, e: 4, d: .56, hd: 4.1, dur: 4.2, w: .1 },             // 脸
    { bone: 'head', hy: .05, a: 152, e: 12, d: .8, hd: 5.4, dur: 3.8, w: .46 },           // 背后的头发
    { bone: 'upperChest', alt: 'chest', dy: .01, a: -26, e: 6, d: .62, hd: 3.4, dur: 3.6, w: .14 },   // 胸口的领结、饰品
    { bone: 'hips', dy: -.07, a: 38, e: -8, d: .9, hd: 3.8, dur: 3.8, w: .5 },             // 腰和裙摆
    { bone: 'head', hy: .3, a: -64, e: 3, d: .58, hd: 4.1, dur: 3.6, w: .2 },             // 侧脸
  ];
  function makeDual() {
    // 抗锯齿：后期链里的离屏画布默认不带 MSAA（画布自己的 antialias 管不到这里），两台机位各开 4x 多重采样
    const opt = { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float') ? 4 : 0 }, rtL = new THREE.WebGLRenderTarget(1, 1, opt), rtR = new THREE.WebGLRenderTarget(1, 1, opt);
    const quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tL: { value: rtL.texture }, tR: { value: rtR.texture }, uFlash: { value: 0 }, uVert: { value: 0 }, uSeam: { value: new THREE.Vector2(.5, .6) }, uIn: { value: new THREE.Vector2(.22, .3) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      // 电脑：特写在左、全身在右（uVert=0，按 x 分）；手机：特写在上、全身在下（uVert=1，按 y 分）
      // 字不压在特写上：电脑上特写只占中间一段（uIn 之前是左边的字栏，露底色），手机上特写在 uSeam 前收掉，下面留一条给名字和台词
      fragmentShader: `uniform sampler2D tL, tR; uniform float uFlash, uVert; uniform vec2 uSeam, uIn; varying vec2 vUv;
        void main(){ vec4 l = texture2D(tL, vUv), r = texture2D(tR, vUv); float co = mix(vUv.x, 1. - vUv.y, uVert);
          l.rgb *= .74; l.rgb = l.rgb * (1. + uFlash * 1.5) + uFlash * vec3(.2, .28, .42) * smoothstep(uSeam.y, uIn.y, co);
          gl_FragColor = mix(l, r, max(smoothstep(uSeam.x, uSeam.y, co), 1. - smoothstep(uIn.x, uIn.y, co))); }` }));
    const p = new Pass();
    p.setSize = (w, h) => { rtL.setSize(w, h); rtR.setSize(w, h); };
    p.render = (r, write) => {
      r.setRenderTarget(rtR); r.clear(); r.render(scene, cam);
      r.setRenderTarget(rtL); r.clear(); r.render(scene, cam2);
      r.setRenderTarget(p.renderToScreen ? null : write); quad.render(r);
    };
    p.quad = quad; return p;
  }
  const _v = new THREE.Vector3();
  function closeup(t, dt) {
    const hb = (n) => S.vrm.humanoid.getRawBoneNode(n);
    let age = t - S.shotAt, sh = SHOTS[S.shot];
    if (!reduced && age > sh.dur) { S.shot = (S.shot + 1) % SHOTS.length; S.shotAt = t; age = 0; sh = SHOTS[S.shot]; S.swayAt = t; S.swayAmp = sh.w * (S.shot % 2 ? -1 : 1); S.tgt = null; }
    const node = hb(sh.bone) || (sh.alt && hb(sh.alt)) || hb('head');
    const hgt = S.box.getSize(_v).y, hd = hb('head'); hd.getWorldPosition(_v); const headH = Math.max(.08, S.box.max.y - _v.y);
    node.getWorldPosition(_v); _v.y += sh.hy != null ? sh.hy * headH : sh.dy * hgt;
    if (!S.tgt) S.tgt = _v.clone(); else S.tgt.lerp(_v, 1 - Math.exp(-dt * 5));   // 镜头跟着人走，有一点点拖后
    const k = reduced ? 0 : Math.min(1, age / sh.dur), ease = k * k * (3 - 2 * k);
    const ang = S.yaw + THREE.MathUtils.degToRad(sh.a + 9 * ease), el = THREE.MathUtils.degToRad(sh.e), d = Math.max(sh.d * hgt, sh.hd * headH) * (1 - .14 * ease) * (S.d2 || 1);
    cam2.position.set(S.tgt.x + Math.sin(ang) * Math.cos(el) * d, S.tgt.y + Math.sin(el) * d, S.tgt.z + Math.cos(ang) * Math.cos(el) * d); cam2.lookAt(S.tgt);
    const su = FX.spark.material.uniforms; su.uT.value = reduced ? 1.3 : t; su.uC.value.copy(S.tgt); su.uR.value = d * .32; su.uPx.value = Math.min(window.devicePixelRatio || 1, 1.5);
    dual.quad.material.uniforms.uFlash.value = reduced ? 0 : Math.exp(-age * 6.5) * .55;
  }
  function resize() {
    if (!renderer) return;
    const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false);
    // 电脑上画布铺满整块：全身那台机位只占右边 46%（和原来一样取景），特写那台占左边 56%
    // 手机上下叠：上面 43% 是特写，下面到按钮区之前是全身
    const U2 = dual.quad.material.uniforms;
    // 电脑：左边 col 宽是字栏（名字、台词、参考图、翻页），特写在 col 到 62% 之间，全身在右边 46%
    // 手机：上面 34% 是特写，下面留 BAND 高的一条放名字和台词（和 CSS 的 .cd-info 对齐），再往下是全身
    if (innerWidth > 760) { const col = Math.max(300, w * .25), cw = w * .68 - col; S.d2 = 1.15;   // 特写窗比原来窄，退远一点免得挤
      const bh = h - 110; cam.aspect = w * .46 / bh; cam.setViewOffset(w * .46, bh, -w * .54, 0, w, h);   // 全身脚下让出 110px 给提示和动作按钮 cam2.aspect = cw / h; cam2.setViewOffset(cw, h, -col, 0, w, h);
      U2.uVert.value = 0; U2.uSeam.value.set(.55, .66); U2.uIn.value.set((col - 70) / w, (col + 110) / w); }
    else { const BAND = 170, top = h * .34, bh = Math.max(200, h - 140 - top - BAND);
      cam.aspect = w / bh; cam.setViewOffset(w, bh, 0, -(top + BAND), w, h); cam2.aspect = w / top; cam2.setViewOffset(w, top, 0, 0, w, h);
      U2.uVert.value = 1; U2.uSeam.value.set((top - 70) / h, top / h); U2.uIn.value.set(-2, -1); S.d2 = 1; }
    cam.updateProjectionMatrix(); frame();
    // 两种尺寸都画底、做泛光（手机上原来那层侧脸背景由特写代替）
    useBloom = true; FX.bg.visible = true; renderer.setClearColor(0x000000, 0);
    if (useBloom) {
      const pr = Math.min(window.devicePixelRatio || 1, 2); composer.setPixelRatio(pr); composer.setSize(w, h);   // 手机屏是 3x，1.5 太糊、边缘发锯；封顶 2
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
    // 特写里的闪光点：只有特写机位看得见（layer 1），一闪一闪，亮到能拉出十字光
    const NS = 16, ss = new Float32Array(NS * 4); for (let i = 0; i < ss.length; i++) ss[i] = Math.random();
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 3), 3)); sg.setAttribute('aSeed', new THREE.BufferAttribute(ss, 4));
    FX.spark = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uR: { value: .2 }, uPx: { value: 1 } },
      vertexShader: `attribute vec4 aSeed; uniform float uT, uR, uPx; uniform vec3 uC; varying float vA;
        void main(){ float life = 1.4 + aSeed.w * 1.6, ph = fract(uT / life + aSeed.x * 7.13), cyc = floor(uT / life + aSeed.x * 7.13);
          vec3 r = fract(vec3(.137, .713, .371) * (cyc * 3.1 + aSeed.y * 17.) + aSeed.zxy) * 2. - 1.;   // 每闪一次换个位置
          vec3 p = uC + r * vec3(uR, uR * 1.2, uR * .8); vec4 mv = viewMatrix * vec4(p, 1.);
          vA = pow(sin(ph * 3.14159), 3.); gl_PointSize = min(uPx * (40. + 50. * aSeed.z * aSeed.z), 96.); gl_Position = projectionMatrix * mv; }`,
      // 十字星：亮芯 + 上下长、左右短的两道细光芒（HDR，泛光会再给它晕一圈）
      fragmentShader: `varying float vA; void main(){ vec2 q = (gl_PointCoord - .5) * 2.;
        float core = exp(-dot(q, q) * 22.), ry = exp(-abs(q.x) * 38.) * pow(max(0., 1. - abs(q.y)), 2.), rx = exp(-abs(q.y) * 38.) * pow(max(0., 1. - abs(q.x) * 1.3), 2.5);
        vec3 c = vec3(.9, .96, 1.) * (core * 7. + (rx + ry) * 5.) * vA; gl_FragColor = vec4(c, 1.); }`,
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    FX.spark.frustumCulled = false; FX.spark.layers.set(1); scene.add(FX.spark);
    FX.born = -1;
  }
  // 卡通材质边缘轻轻泛白（偏暖），像逆光里的人
  function aura(vrm) {
    vrm.scene.traverse((o) => { if (!o.material) return; for (const m of [].concat(o.material)) {
      if (m.alphaTest > 0 && !m.transparent) { m.alphaToCoverage = true; m.needsUpdate = true; }   // 头发、睫毛这类镂空贴图：配合 MSAA 让镂空边缘也平滑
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
    stage.classList.remove('live', 'failed'); stage.classList.add('loading'); dlg.classList.remove('is-live'); pct.textContent = '0%';
    const id = ++S.loadId, t0 = performance.now(), cached = bufs.has(d.model);
    const report = (ok, error) => dispatchEvent(new CustomEvent('galatea:showcase', { detail: { type: 'model_load', model: d.model, ok, error, cached, ms: Math.round(performance.now() - t0) } }));   // 给 analytics.js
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
      S.vrm = vrm; S.box = null; S.shot = 0; S.shotAt = clock.elapsedTime; S.swayAt = -9; S.tgt = null; S.mixer = new THREE.AnimationMixer(vrm.scene); S.actions = {}; S.current = null; S.yaw = -.5; S.vyaw = 0;
      if (vrm.lookAt) { const t = new THREE.Object3D(); scene.add(t); vrm.lookAt.target = t; S.look = t; }
      scene.add(vrm.scene); frame();
      await play(S.motion);
      stage.classList.remove('loading'); stage.classList.add('live'); dlg.classList.add('is-live'); if (id === S.loadId) report(true);   // 3D 起来了：封面那张静态大头退场，换成实时特写
    } catch (e) { console.error(e); stage.classList.remove('loading'); stage.classList.add('failed'); if (id === S.loadId) report(false, e && e.message); }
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
    // 切镜头那一下扭一下胯再回来，头发、裙摆、蝴蝶结这些弹簧骨就会甩起来
    const sa = t - S.swayAt;
    if (!reduced && S.swayAmp && (sa < 2.5 || Math.abs(S.swayAmp) > .4)) { const hip = S.vrm.humanoid.getNormalizedBoneNode('hips'), sp = S.vrm.humanoid.getNormalizedBoneNode('spine');
      const sw = S.swayAmp * Math.exp(-sa * 2.2) * Math.sin(sa * 9) + (Math.abs(S.swayAmp) > .4 ? .07 * Math.sin(t * 3.4) : 0); if (hip) hip.rotateY(sw); if (sp) sp.rotateY(-sw * .45); }
    S.vrm.update(dt);
    if (useBloom) closeup(t, dt);
    // 出场：地面的光和身后的光慢慢亮起，浮尘先往上扬一下再慢下来
    const u = FX.motes.material.uniforms, age = FX.born < 0 ? 0 : t - FX.born, ease = 1 - Math.pow(1 - Math.min(1, age / 1.2), 3);
    u.uT.value = reduced ? 20 : t; u.uOn.value = Math.min(1, age / .6); FX.halo.material.uniforms.uOn.value = Math.min(1, age / 1.2) * (.85 + .15 * Math.sin(t * 1.3)); u.uBurst.value = reduced ? 0 : Math.max(0, 1 - age / 1.6);
    FX.floor.children[0].material.uniforms.uA.value = .22 * ease;
    if (useBloom) composer.render(dt); else renderer.render(scene, cam);
  }

  // 点一个人：细节直接在这一排下面展开（不再是全屏的二级页）；再点同一个人收起
  let onScreen = true;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; visible = !dlg.hidden && onScreen; }).observe(dlg);
  const mark = (tab) => tabs.forEach((t) => t.setAttribute('aria-expanded', t === tab ? 'true' : 'false'));
  function open(tab) {
    if (!dlg.hidden && opener === tab) { close(); return; }
    const first = dlg.hidden; opener = tab; dlg.hidden = false; visible = true; mark(tab);
    sfx(first ? 'open' : 'step'); show(tab); requestAnimationFrame(() => { if (renderer) resize(); });
    if (first) requestAnimationFrame(() => dlg.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' }));
  }
  function close() {
    if (dlg.hidden) return;
    sfx('close'); dlg.hidden = true; visible = false; S.loadId++; mark(null);
    if (S.vrm) { scene.remove(S.vrm.scene); VRMUtils.deepDispose(S.vrm.scene); S.vrm = null; S.mixer = null; S.actions = {}; S.current = null; }
    if (opener && dlg.contains(document.activeElement)) opener.focus({ preventScroll: true });
    opener = null;
  }
  // 只横向把人物那排滚到当前这个，不动页面的竖向位置（手机上面板在下面，竖着滚会把面板顶走）
  const step = (k) => { const t = tabs[(cur + k + tabs.length) % tabs.length]; sfx('step'); opener = t; mark(t); show(t);
    const r = t.closest('.cast-row'), tb = t.getBoundingClientRect(), rb = r && r.getBoundingClientRect(); if (r) r.scrollBy({ left: tb.left + tb.width / 2 - rb.left - rb.width / 2, behavior: reduced ? 'auto' : 'smooth' }); };
  // 手机：在特写和名字那一截左右滑换人（下面全身那截拖动是转身），不放翻页按钮
  let sw = null;
  dlg.addEventListener('pointerdown', (e) => { if (!swipeZone(e) || e.target.closest('button, a')) return; sw = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  dlg.addEventListener('pointerup', (e) => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, fast = performance.now() - sw.t < 700; sw = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4 && fast) step(dx < 0 ? 1 : -1); });
  dlg.addEventListener('pointercancel', () => { sw = null; });
  tabs.forEach((t) => {
    t.setAttribute('aria-controls', 'cast-detail'); t.setAttribute('aria-expanded', 'false');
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
  });
  motions.forEach((b) => b.addEventListener('click', () => { sfx('step'); play(b.dataset.motion); }));
  // 悬停的液光：和主产品第一步 loading 角色（characterHoverMaterial.ts）同一个公式。
  // 一个共用的 WebGL 画布把抠图按「线性空间混色再转回 sRGB」画好，再贴到每个角色自己的 2D 画布上，这样变暗、发光这些 CSS 滤镜照样生效。
  (function liquid() {
    const gl0 = document.createElement('canvas');
    const gl = gl0.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false });
    if (!gl) return;   // 没有 WebGL 就用 CSS 的渐变流光
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 uv; void main(){ uv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 uv; uniform sampler2D img; uniform float hover, t, aspect, tall;
      vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
      vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * n3(p); p = p * 2.03 + 1.7; a *= .5; } return v; }
      void main(){
        vec4 o = texture2D(img, uv); if (o.a < .004) discard;
        // 立绘当作站着的人：高约 1.6 m × 自身比例，身体中线往前鼓一点，让纹路像贴着身体流
        float x = (uv.x - .5) * aspect * tall; vec3 p = vec3(x, uv.y * tall, .18 * cos((uv.x - .5) * 3.14159));
        // 主产品的流向和配色不变，叠两层噪声：先把坐标扭一扭（带子会蜿蜒、分叉），再给相位加一点乱流，最后撒细碎的水面高光
        vec3 q = p + vec3(fbm(p * 2.1 + vec3(0., 0., t * .22)), fbm(p * 2.1 + vec3(5.2, 1.3, -t * .18)), 0.) * .42;
        float flow = sin(q.y * 7.5 + q.x * 4.0 + sin(q.z * 6.0 + q.y * 3.5 - t * .8) * 1.7 - t * 1.6 + (fbm(q * 3.4 - vec3(0., t * .35, 0.)) - .5) * 3.2) * .5 + .5;
        vec3 c = mix(vec3(.0, .48, .95), vec3(.0, .82, 1.0), smoothstep(.12, .55, flow));
        c = mix(c, vec3(1.0), smoothstep(.48, .86, flow));
        float glint = fbm(q * 11. + vec3(0., -t * .9, t * .3));
        c = mix(c, vec3(.75, .95, 1.), smoothstep(.62, .82, glint) * .45);
        gl_FragColor = vec4(srgb(mix(lin(o.rgb), c, hover * .88)), o.a); }`));
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(aLoc); gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['img', 'hover', 't', 'aspect', 'tall'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.clearColor(0, 0, 0, 0);
    const row = root.querySelector('.cast-row'); row.classList.add('gl');
    const st = new Map();   // 每个角色：悬停程度、目标、贴图、自己的画布
    const live = new Set(); let raf = 0, last = 0;
    function get(fig) {
      let s = st.get(fig); if (s) return s;
      const img = fig.querySelector('.cast-img'), c = document.createElement('canvas'); c.className = 'cast-gl'; c.setAttribute('aria-hidden', 'true');
      img.after(c); s = { fig, img, c, ctx: c.getContext('2d'), tex: null, h: 0, to: 0 }; st.set(fig, s); return s;
    }
    function draw(s, t) {
      if (!s.tex) { if (!s.img.complete || !s.img.naturalWidth) return false;
        s.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(s.fig.clientWidth * dpr), h = Math.round(s.fig.clientHeight * dpr);
      if (!w || !h) return false;
      if (gl0.width !== w || gl0.height !== h) { gl0.width = w; gl0.height = h; }
      if (s.c.width !== w || s.c.height !== h) { s.c.width = w; s.c.height = h; }
      gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, s.tex);
      const e = s.h * s.h * (3 - 2 * s.h);
      gl.uniform1f(U.hover, e); gl.uniform1f(U.t, t); gl.uniform1f(U.aspect, w / h); gl.uniform1f(U.tall, 1.6 * (+getComputedStyle(s.fig).getPropertyValue('--s') || 1));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      s.ctx.clearRect(0, 0, w, h); s.ctx.drawImage(gl0, 0, 0); return true;
    }
    function tick(now) {
      raf = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; const t = reduced ? 3 : now / 1000;
      for (const s of live) {
        s.h = reduced ? s.to : s.h + Math.sign(s.to - s.h) * Math.min(Math.abs(s.to - s.h), dt / .35);
        const ok = draw(s, t);
        if (ok) s.fig.classList.add('glon');
        if (s.to === 0 && s.h === 0) { s.fig.classList.remove('glon'); live.delete(s); }
      }
      if (live.size && (!reduced || [...live].some((s) => s.h !== s.to || !s.fig.classList.contains('glon')))) raf = requestAnimationFrame(tick); else last = 0;
    }
    const set = (fig, on) => { const s = get(fig); s.to = on ? 1 : 0; live.add(s); if (!raf) raf = requestAnimationFrame(tick); };
    tabs.forEach((f) => {
      f.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') set(f, true); });
      f.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && document.activeElement !== f) set(f, false); });
      f.addEventListener('focus', () => { if (f.matches(':focus-visible')) set(f, true); });
      f.addEventListener('blur', () => { if (!f.matches(':hover')) set(f, false); });
    });
  })();
})();
