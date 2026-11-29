// 「会动的 TA」：内测里生成的真实模型，滚到这一节才下载（每个约 12 MB，gzip 存放，浏览器里解压），
// 可以拖动转身，动作来自 Echuu 的 vrma 动作库，切换时淡入淡出；说话 / 唱歌时嘴跟着动。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { VRMAnimationLoaderPlugin, createVRMAnimationClip } from '@pixiv/three-vrm-animation';
(function () {
  'use strict';
  const root = document.getElementById('showcase');
  if (!root) return;
  const BUST = '?v=18';
  /** 模型放在哪里：换到 S3 / CDN 时只改这一行 */
  const MODEL_BASE = root.dataset.modelBase || 'assets/models/';
  const canvas = root.querySelector('.sc-canvas'), stage = root.querySelector('.sc-stage');
  const poster = root.querySelector('.sc-poster'), ref = root.querySelector('.sc-ref'), sheet = root.querySelector('.sc-sheet');
  const pct = root.querySelector('.sc-pct'), tabs = [...root.querySelectorAll('.sc-tab')], motions = [...root.querySelectorAll('.sc-motion')];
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
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9fb4d6, 1.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(-1.5, 2.5, 3); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fdcff, 1.2); rim.position.set(2, 1.5, -2.5); scene.add(rim);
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
    const hgt = size.y * 1.12, dist = hgt / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / Math.min(1, cam.aspect / .62);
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
    a.reset().setEffectiveWeight(1).fadeIn(.45).play();
    if (S.current && S.current !== a) S.current.fadeOut(.45);
    S.current = a;
  }

  async function show(tab) {
    tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    const d = tab.dataset; S.key = d.model;
    ref.src = d.ref; ref.alt = d.refAlt || ''; sheet.src = d.sheet; sheet.alt = d.sheetAlt || ''; poster.src = d.poster; poster.alt = d.posterAlt || '';
    stage.classList.remove('live', 'failed'); stage.classList.add('loading'); pct.textContent = '0%';
    const id = ++S.loadId;
    // 换角色时立刻撤下旧模型（不然旧模型还在画布上动，新角色的封面在底下，看起来两个叠在一起）
    if (S.vrm) { scene.remove(S.vrm.scene); VRMUtils.deepDispose(S.vrm.scene); S.vrm = null; S.mixer = null; S.actions = {}; S.current = null; }
    if (S.look) { scene.remove(S.look); S.look = null; }
    if (!started) { started = true; init(); }
    try {
      const buf = await download(`${MODEL_BASE}${d.model}.vrm.gz${BUST}`, (k) => { if (id === S.loadId) pct.textContent = `${Math.round(k * 100)}%`; });
      if (id !== S.loadId) return;
      const gltf = await parse(buf); if (id !== S.loadId) { VRMUtils.deepDispose(gltf.scene); return; }
      const vrm = gltf.userData.vrm; VRMUtils.rotateVRM0(vrm); vrm.scene.traverse((o) => { o.frustumCulled = false; });
      if (S.vrm) { scene.remove(S.vrm.scene); VRMUtils.deepDispose(S.vrm.scene); }   // 理论上已撤下，留作保险
      S.vrm = vrm; S.box = null; S.mixer = new THREE.AnimationMixer(vrm.scene); S.actions = {}; S.current = null; S.yaw = .25; S.vyaw = 0;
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
    if (S.drag == null) {   // 甩一下有惯性；停下后慢慢回到正面附近轻轻摆
      S.vyaw *= Math.pow(.05, dt); S.yaw += S.vyaw * dt * 60;
      if (Math.abs(S.vyaw) < .004) { const home = reduced ? 0 : .28 * Math.sin(t * .35); const d = Math.atan2(Math.sin(home - S.yaw), Math.cos(home - S.yaw)); S.yaw += d * Math.min(1, dt * .9); }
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

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); show(n); });
  });
  motions.forEach((b) => b.addEventListener('click', () => play(b.dataset.motion)));
  // 滚到这一节附近才开始下载第一个模型
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !started) show(tabs[0]);
  }, { rootMargin: '300px 0px' }).observe(root);
})();
