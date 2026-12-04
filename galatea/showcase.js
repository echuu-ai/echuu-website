// 「会动的 TA」：一排角色并排站着（预先渲染好的抠图），点开一个才下载它的真实模型（每个约 12 MB，gzip 存放，浏览器里解压），
// 全屏细节里慢慢转一整圈，也可以拖动转身；动作来自 Echuu 的 vrma 动作库，切换时淡入淡出；说话 / 唱歌时嘴跟着动。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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

  let renderer, scene, cam, clock, started = false, visible = false;
  const S = { vrm: null, mixer: null, actions: {}, current: null, motion: 'idle', yaw: 0, vyaw: 0, drag: null, key: null, loadId: 0, mouth: 0, blinkAt: 2 };
  const motionClips = {};   // 动作只下载一次
  const MOTIONS = ['idle', 'wave', 'talk', 'sing', 'dance'];

  function init() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, .05, 100); clock = new THREE.Clock();
    // 打光：顶上一盏偏暖的主光（和画面里的光锥对上），两侧背后蓝色轮廓光把人从夜色里勾出来
    scene.add(new THREE.HemisphereLight(0xdfeaff, 0x24345e, 1.15));
    const key = new THREE.DirectionalLight(0xfff3e6, 1.45); key.position.set(-.6, 3.2, 2.4); scene.add(key);
    const rim = new THREE.DirectionalLight(0x8fd0ff, 2.4); rim.position.set(2.4, 1.6, -2.2); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(0x6fa8ff, 1.6); rim2.position.set(-2.4, 1.2, -2); scene.add(rim2);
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
  }
  function frame() {   // 全身取景，脚下留一点地面
    if (!S.vrm) return;
    if (!S.box) { S.vrm.scene.updateMatrixWorld(true); S.box = new THREE.Box3().setFromObject(S.vrm.scene, true); }   // 精确包围盒（算上蒙皮），只算一次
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
      const vrm = gltf.userData.vrm; VRMUtils.rotateVRM0(vrm); vrm.scene.traverse((o) => { o.frustumCulled = false; });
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
    renderer.render(scene, cam);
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
