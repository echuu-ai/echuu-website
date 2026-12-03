// Galatea 开场：实时 VRM 渲染（three 0.159 + three-vrm 3.4）
// 每帧用和离线渲染器（cast/page.js）完全相同的相机、取景、灯光把 student.vrm 渲两次（左：冷光、镜像；右：隐藏上衣），
// 眨眼和看镜头用模型自带的表情和视线；之后的摆位、贴脸切缝、发光本体、光晕、景深、调色、Overlay、色散、颗粒和官宣图同一套。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { VRMAnimationLoaderPlugin, createVRMAnimationClip } from '@pixiv/three-vrm-animation';
(function () {
  'use strict';
  const canvas = document.getElementById('scene');
  const ASSET = 'assets/web/';
  const BUST = '?v=21';   // 换了遮罩就改版本号，避免浏览器拿旧缓存配新坐标
  const P = { dof: 1.24, bloomThr: 0.79, bloomAmt: 1.5, eyeKeep: 0.75, exposure: 0, sat: 1.2, toe: 0.03, sAmt: 0.09, shoulder: 0.06,
    white: 0.975, shTintB: 0.04, hiTintB: 0.018, blue: 0.33, p1: 0.38, p2: 0.54, p3: 0.91,
    c: ['#040612', '#0b1648', '#61adff', '#92bcf0', '#e8f2ff'], vig: 0.24, grain: 1.32, oe: 0.3 };
  const EYES = [[2560, 1700], [1440, 1700]];
  const DW = 1080, DH = 1350;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { document.documentElement.classList.add('no-webgl'); return; }
  if (!renderer.capabilities.isWebGL2) { document.documentElement.classList.add('no-webgl'); return; }
  renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  // ---------- 小工具 ----------
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const ascii = (src) => src.replace(/[^\x00-\x7f]/g, '');   // 着色器源码只留 ASCII
  function pass(fs, uniforms) {
    const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: ascii(fs), uniforms, depthTest: false, depthWrite: false });
    const s = new THREE.Scene(); s.add(new THREE.Mesh(quadGeo, m)); return { m, s, u: uniforms };
  }
  function run(p, target) { renderer.setRenderTarget(target); renderer.render(p.s, quadCam); }
  const RTopt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false };
  const rt = (w, h) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), RTopt);
  const loadTex = (url) => new Promise((ok, bad) => new THREE.TextureLoader().load(url, (t) => {
    t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; ok(t);
  }, undefined, bad));
  const hex = (h) => new THREE.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

  // ---------- 合成两张脸 ----------
  const COMPOSE = `
  varying vec2 vUv;
  uniform vec2 res;
  uniform sampler2D lLive, rLive, lStatic, rStatic, rAux1, g1T, g2T, lIr, lIrS, lIr8, lIr30, rIr, rIrS, rIr8, rIr30;
  uniform vec2 lZi, lT, rZi, rT, rimD;
  uniform vec4 lCrop, rCrop, lSC, rSC, rAC;
  uniform float lOpen, rOpen;
  uniform vec3 lStrand, rStrand;
  vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  float inside(vec2 u) { return step(0.0, u.x) * step(0.0, u.y) * step(u.x, 1.0) * step(u.y, 1.0); }
  vec4 toSRGB(vec4 p) {
    vec3 c = p.a > 1e-4 ? clamp(p.rgb / p.a, 0.0, 1.0) : vec3(0.0);
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    return vec4(c * p.a, p.a);
  }
  vec4 over(vec4 base, vec3 col, float s) { return vec4(base.rgb * (1.0 - s) + col * s, base.a + s * (1.0 - base.a)); }
  float erode(sampler2D t, vec2 u, vec2 d) {
    float m = 1.0;
    m = min(m, texture2D(t, u + vec2(d.x, 0.0)).a); m = min(m, texture2D(t, u - vec2(d.x, 0.0)).a);
    m = min(m, texture2D(t, u + vec2(0.0, d.y)).a); m = min(m, texture2D(t, u - vec2(0.0, d.y)).a);
    m = min(m, texture2D(t, u + d * .7071).a); m = min(m, texture2D(t, u - d * .7071).a);
    m = min(m, texture2D(t, u + vec2(d.x, -d.y) * .7071).a); m = min(m, texture2D(t, u + vec2(-d.x, d.y) * .7071).a);
    return m;
  }
  void main() {
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * res;
    float y = 1.0 - vUv.y;
    vec3 bg = mix(vec3(10.,14.,32.), vec3(16.,30.,92.), clamp(y / .35, 0., 1.));
    bg = mix(bg, vec3(34.,64.,178.), clamp((y - .35) / .27, 0., 1.));
    bg = mix(bg, vec3(72.,122.,178.), clamp((y - .62) / .38, 0., 1.));
    vec3 c = bg / 255.0;
    vec2 pl = cmul(p - lT, lZi), pr = cmul(p - rT, rZi);
    vec2 ul = (pl - lCrop.xy) / lCrop.zw, ur = (pr - rCrop.xy) / rCrop.zw;     // live render
    vec2 sl = (pl - lSC.xy) / lSC.zw, sr = (pr - rSC.xy) / rSC.zw;             // baked masks
    float iL = inside(ul), iR = inside(ur), mL = inside(sl), mR = inside(sr);
    vec2 sa = (pr - rAC.xy) / rAC.zw;                                           // cut masks cover render y 0..7000 (extended past the frame)
    vec3 a1 = texture2D(rAux1, clamp(sa, 0., 1.)).rgb;
    vec3 ls = texture2D(lStatic, sl).rgb * mL, rs = texture2D(rStatic, sr).rgb * mR;
    float cutR = a1.r, cutL = a1.g, spill = a1.b * inside(sa);
    if (sa.x > 1.0) { cutR = 1.0; cutL = 0.0; }
    if (sa.x < 0.0) { cutR = 0.0; cutL = 1.0; }
    vec4 L = toSRGB(texture2D(lLive, vec2(1.0 - ul.x, 1.0 - ul.y))) * iL;
    L = over(L, lStrand, ls.r) * cutL;
    float la = L.a;
    c = c * (1.0 - la) + L.rgb + spill * vec3(.05, .16, .26) * la;
    vec2 lu = vec2(ur.x, 1.0 - ur.y);
    vec4 Rv = toSRGB(texture2D(rLive, lu)) * iR;
    vec3 rgb = Rv.a > 1e-4 ? Rv.rgb / Rv.a : vec3(0.0);
    float rim = clamp(Rv.a - .5 * (erode(rLive, lu, rimD) + erode(rLive, lu, rimD * .5)), 0., 1.) * iR;
    // 头发（每帧的遮罩里 g 通道）一律按发光公式洗白，被风吹到脸上也不会露出原来的深色；眼睛和睫毛照旧保留暗部
    float hairR = texture2D(rIr, lu).g * iR;
    float faceZ = 1.0 - smoothstep(2650., 2950., pr.y);   // 皮肤遮罩只管脸：下巴以下（肩、上衣）一律洗白，不会出现深色色块
    rs.b *= faceZ;
    float eyes = clamp(1.0 - (rgb.r + rgb.g + rgb.b) / 3.0 * 1.4, 0., 1.) * rs.b * (1.0 - hairR);
    float k = .06 + .3 * rs.b * (1.0 - hairR) + .85 * eyes;
    vec3 core = (1.0 - (1.0 - rgb) * k) * vec3(.90, .96, 1.0);
    core = clamp(core + rim * vec3(-.25, .10, .25), 0., 1.);
    vec4 R = over(vec4(core * Rv.a, Rv.a), rStrand, rs.r) * cutR;
    float ra = R.a;
    float g1 = texture2D(g1T, lu).r * iR, g2 = texture2D(g2T, lu).r * iR;
    c += (g1 * vec3(.35, .75, 1.) * .35 + g2 * vec3(.15, .40, .85) * .3) * (1.0 - ra) * (1.0 - la * .7);
    c = c * (1.0 - ra) + R.rgb;
    // 瞳孔发光：每帧单独渲一遍虹膜（其它部分涂黑挡住），所以永远贴着实时的眼睛
    vec2 lmu = vec2(1.0 - ul.x, 1.0 - ul.y);
    float irL = texture2D(lIrS, lmu).r * iL * la * (1.0 - ra), irR = texture2D(rIrS, lu).r * iR * ra;
    float ir = clamp(irL * lOpen + irR * rOpen, 0., 1.);
    c = 1.0 - (1.0 - c) * (1.0 - ir * vec3(.45, .75, .95) * .26);   // 虹膜现在是完整的一片（不再被高光挖洞），强度相应降下来
    float i8 = texture2D(lIr8, lmu).r * iL * cutL * lOpen + texture2D(rIr8, lu).r * iR * cutR * rOpen;
    float i30 = texture2D(lIr30, lmu).r * iL * cutL * lOpen + texture2D(rIr30, lu).r * iR * cutR * rOpen;
    c += (i8 * .2 + i30 * .14) * vec3(.30, .65, 1.) * 1.1;
    gl_FragColor = vec4(c, clamp(la + ra, 0., 1.));
  }`;

  // ---------- 发光本体的光晕源：发光那位的 alpha（主视觉里乘上贴脸切缝）----------
  const GLOWSRC = `varying vec2 vUv; uniform sampler2D src, cutT; uniform float useCut; uniform vec4 map;
  void main(){ float a = texture2D(src, vUv).a;
    if (useCut > .5) { vec2 su = map.xy + vec2(vUv.x, 1.0 - vUv.y) * map.zw; a *= texture2D(cutT, clamp(su, 0., 1.)).r; }
    gl_FragColor = vec4(a, a, a, 1.0); }`;

  // ---------- 相遇场景（Galatea 主流程开场）：夜空 + 两个人 + 发光的那位 ----------
  const ENC = `
  varying vec2 vUv;
  uniform vec2 res, rimD;
  uniform sampler2D sT, bT, g1T, g2T, sky, sheet;
  uniform float sOp, bOp, scanY, band, scanOn, skyAsp, sheetK, time;
  uniform vec2 skyOff;
  uniform vec4 sheetR;
  float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm2(vec2 p) { return vn2(p) * .5 + vn2(p * 2.1 + 3.7) * .3 + vn2(p * 4.3 + 7.1) * .2; }
  float hline(float y, float px) { return exp(-pow((y) / px, 2.0)); }
  vec4 toSRGB(vec4 p) {
    vec3 c = p.a > 1e-4 ? clamp(p.rgb / p.a, 0.0, 1.0) : vec3(0.0);
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    return vec4(c * p.a, p.a);
  }
  float erode(sampler2D t, vec2 u, vec2 d) {
    float m = 1.0;
    m = min(m, texture2D(t, u + vec2(d.x, 0.0)).a); m = min(m, texture2D(t, u - vec2(d.x, 0.0)).a);
    m = min(m, texture2D(t, u + vec2(0.0, d.y)).a); m = min(m, texture2D(t, u - vec2(0.0, d.y)).a);
    m = min(m, texture2D(t, u + d * .7071).a); m = min(m, texture2D(t, u - d * .7071).a);
    m = min(m, texture2D(t, u + vec2(d.x, -d.y) * .7071).a); m = min(m, texture2D(t, u + vec2(-d.x, d.y) * .7071).a);
    return m;
  }
  void main() {
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * res;
    float ra = res.x / res.y;
    vec2 su = vUv;
    if (ra > skyAsp) su.y = (su.y - .5) * skyAsp / ra + .5; else su.x = (su.x - .5) * ra / skyAsp + .5;
    su = (su - .5) / 1.06 + .5 + skyOff;
    vec3 c = texture2D(sky, vec2(su.x, 1.0 - su.y), 2.5).rgb * vec3(.9, .9, .95);
    // the night: Cory's five-stop radial from Galatea.css (ellipse 104% 109% at 50% 108%)
    vec2 q = vec2((vUv.x - .5) / 1.04, ((1.0 - vUv.y) - 1.08) / 1.09);
    float r = length(q);
    vec4 n0 = vec4(77., 163., 255., 0.) / vec4(255., 255., 255., 1.), n1 = vec4(20. / 255., 159. / 255., 219. / 255., .8684);
    vec4 n2 = vec4(0., 107. / 255., 206. / 255., 1.), n3 = vec4(38. / 255., 78. / 255., 206. / 255., 1.), n4 = vec4(0., 0., 0., 1.);
    vec4 n = mix(n0, n1, clamp(r / .4375, 0., 1.));
    n = mix(n, n2, clamp((r - .4375) / .1106, 0., 1.)); n = mix(n, n3, clamp((r - .5481) / .1106, 0., 1.)); n = mix(n, n4, clamp((r - .6587) / .3413, 0., 1.));
    c = mix(c, n.rgb, n.a);
    c = mix(c, max(c, vec3(19., 33., 63.) / 255.), .55);
    vec2 cc = vUv - vec2(.5, .45); c += vec3(0., .87, 1.) * .13 * exp(-dot(cc / vec2(.44, .62), cc / vec2(.44, .62)) * 2.0);
    // the dark partner keeps her own materials
    vec4 S = toSRGB(texture2D(sT, vUv)) * sOp;
    c = c * (1.0 - S.a) + S.rgb;
    // the luminous one: the same washed-white formula as the key visual, materialising from the feet up
    vec4 Bv = toSRGB(texture2D(bT, vUv)) * bOp;
    vec3 rgb = Bv.a > 1e-4 ? Bv.rgb / Bv.a : vec3(0.0);
    float rim = clamp(Bv.a - .5 * (erode(bT, vUv, rimD) + erode(bT, vUv, rimD * .5)), 0., 1.);
    vec3 core = (1.0 - (1.0 - rgb) * .14) * vec3(.90, .96, 1.0);
    core = clamp(core + rim * vec3(-.25, .10, .25), 0., 1.);
    float m = smoothstep(scanY - band, scanY + band, p.y);
    vec3 col = mix(core, rgb, m);
    float g1 = texture2D(g1T, vUv).r * bOp, g2 = texture2D(g2T, vUv).r * bOp;
    float glow = 1.0 - .75 * m;
    c += (g1 * vec3(.35, .75, 1.) * .35 + g2 * vec3(.15, .40, .85) * .3) * (1.0 - Bv.a) * glow;
    c = c * (1.0 - Bv.a) + col * Bv.a;
    c += vec3(.6, .9, 1.) * exp(-abs(p.y - scanY) / band * 1.5) * Bv.a * scanOn * 1.2;
    float cover = clamp(S.a + Bv.a, 0., 1.);
    // 第 2 步：真实的三视图，从中间像墨迹一样晕开，带构图线
    if (sheetK > 0.001) {
      c *= 1.0 - .62 * sheetK;
      vec2 su = (p - sheetR.xy) / sheetR.zw;
      vec2 q2 = (su - .5) * vec2(sheetR.z / sheetR.w, 1.0);
      float d = length(q2) / (.5 * sheetR.z / sheetR.w + .5) + (fbm2(su * vec2(5.0, 3.0) + time * .05) - .5) * .45;
      float R = sheetK * 1.25;
      float show = smoothstep(R, R - .05, d);
      float edge = exp(-abs(d - R) / .012) * step(.02, sheetK) * (1.0 - smoothstep(.85, 1.0, sheetK));
      // construction guides: head top, eye line, waist, hem, feet, and each figure's centre
      float lw = 1.2;
      float gy = 0.0;
      for (int i = 0; i < 5; i++) {
        float fy = i == 0 ? .012 : i == 1 ? .13 : i == 2 ? .36 : i == 3 ? .555 : .985;
        gy = max(gy, hline(p.y - (sheetR.y + fy * sheetR.w), lw));
      }
      float gx = 0.0;
      for (int i = 0; i < 3; i++) {
        float fx = i == 0 ? .205 : i == 1 ? .495 : .79;
        gx = max(gx, hline(p.x - (sheetR.x + fx * sheetR.z), lw));
      }
      float ext = sheetR.z * .06;
      float inX = step(sheetR.x - ext, p.x) * step(p.x, sheetR.x - ext + (sheetR.z + 2.0 * ext) * clamp(sheetK * 1.6, 0., 1.));
      float inY = step(sheetR.y - ext, p.y) * step(p.y, sheetR.y - ext + (sheetR.w + 2.0 * ext) * clamp(sheetK * 1.6 - .2, 0., 1.));
      c += vec3(.75, .9, 1.) * (gy * inX * .32 + gx * inY * .22) * (1.0 - .6 * show * texture2D(sheet, clamp(su, 0., 1.)).a);
      vec4 sh = texture2D(sheet, clamp(su, 0., 1.)) * step(0., su.x) * step(0., su.y) * step(su.x, 1.) * step(su.y, 1.);
      float a = sh.a * show;
      c = c * (1.0 - a) + sh.rgb * .84 * a;
      c += vec3(.55, .85, 1.) * edge * .6 * step(0., su.x) * step(su.x, 1.) * step(0., su.y) * step(su.y, 1.);
      cover = max(cover, a);
    }
    gl_FragColor = vec4(c, cover);
  }`;

  // ---------- 降采样 + 高斯 ----------
  const DOWN = `varying vec2 vUv; uniform sampler2D src; uniform vec2 texel;
  void main(){ vec2 o = texel * 0.5; gl_FragColor = (texture2D(src, vUv + vec2(-o.x,-o.y)) + texture2D(src, vUv + vec2(o.x,-o.y)) + texture2D(src, vUv + vec2(-o.x,o.y)) + texture2D(src, vUv + vec2(o.x,o.y))) * 0.25; }`;
  const GAUSS = `varying vec2 vUv; uniform sampler2D src; uniform vec2 dir; uniform float sigma;
  void main(){ vec4 s = vec4(0.0); float ws = 0.0; float st = max(1.0, sigma / 2.5);
    for (int i = -6; i <= 6; i++) { float x = float(i) * st; float w = exp(-x * x / (2.0 * sigma * sigma)); s += texture2D(src, vUv + dir * x) * w; ws += w; }
    gl_FragColor = s / ws; }`;

  // ---------- 景深 + 星碎 ----------
  const DOF = `varying vec2 vUv; uniform vec2 res; uniform sampler2D A, A2, A4, A8, star;
  uniform vec2 eyeL, eyeR; uniform float F, dof, blurAll, fr0, fr1; uniform vec4 starRect; uniform float starI, time;
  void main(){
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * res;
    vec4 a = texture2D(A, vUv);
    float d = min(length((p - eyeL) / vec2(1.3, 1.0)), length((p - eyeR) / vec2(1.3, 1.0)));
    float lv = pow(clamp((d - fr0) / fr1, 0., 1.), 1.2);
    lv = max(lv, (1.0 - a.a) * 0.85);
    float l2 = lv * dof;
    vec3 c = a.rgb;
    c = mix(c, texture2D(A2, vUv).rgb, clamp(l2 * 2.0, 0., 1.));
    c = mix(c, texture2D(A4, vUv).rgb, clamp(l2 * 2.0 - 1.0, 0., 1.));
    c = mix(c, texture2D(A8, vUv).rgb, clamp(blurAll * 1.4, 0., 1.));
    // 星碎：光晕 + 横向镜头光 + 晶体（不吃景深，开头先对焦在它上面）
    if (starI > 0.0) {
      vec2 sc = starRect.xy, q = (p - sc) / (starRect.z * 0.5);
      float r = length(q);
      float halo = exp(-r * 5.5) * .3, streak = exp(-abs(q.y) * 140.0) * exp(-abs(q.x) * 3.0) * .4;
      c += (halo + streak) * vec3(0.0, 1.15, 1.6) * (.9 + .1 * sin(time * 2.4)) * starI * .6;
      vec2 su = (p - (sc - starRect.w * 0.5)) / starRect.w;
      if (su.x > 0.0 && su.y > 0.0 && su.x < 1.0 && su.y < 1.0) {
        vec4 s = texture2D(star, vec2(su.x, 1.0 - su.y));
        vec3 col = 1.0 - exp(-s.rgb * 0.9 * (0.6 + 0.4 * starI));
        float al = s.a * min(1.0, starI * 1.6);
        c = c * (1.0 - al) + col * al;
      }
    }
    gl_FragColor = vec4(c, lv);
  }`;

  // ---------- 调色（和静帧面板同一套）+ 胶片后期 ----------
  const GRADE = `varying vec2 vUv; uniform vec2 res; uniform sampler2D C, C4, C16;
  uniform float bloomThr, bloomAmt, eyeKeep, expo, sat, toe, sAmt, shoulder, white, shT, hiT, blue, p1, p2, p3, vig, grain, oe, time, frame, overlay, flash, flashR, flashIn;
  uniform vec2 flashC;
  uniform vec3 c0, c1, c2, c3, c4;
  float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm2(vec2 p) { return vn2(p) * .5 + vn2(p * 2.1 + 3.7) * .3 + vn2(p * 4.3 + 7.1) * .2; }
  float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
  vec3 ramp(float L){ vec3 c = c0;
    c = mix(c, c1, clamp(L / p1, 0., 1.)); c = mix(c, c2, clamp((L - p1) / (p2 - p1), 0., 1.));
    c = mix(c, c3, clamp((L - p2) / (p3 - p2), 0., 1.)); c = mix(c, c4, clamp((L - p3) / (1. - p3), 0., 1.)); return c; }
  vec3 grade(vec2 uv){
    vec4 a = texture2D(C, uv); vec3 c = a.rgb; float lv = a.a;
    vec3 bs = texture2D(C4, uv).rgb, bl = texture2D(C16, uv).rgb;
    vec3 hs = clamp((lum(bs) - bloomThr) / (1. - bloomThr), 0., 1.) * bs, hl = clamp((lum(bl) - bloomThr) / (1. - bloomThr), 0., 1.) * bl;
    vec3 bloom = (hs * .55 + hl * .45) * ((1. - eyeKeep) + eyeKeep * lv);
    c = 1. - (1. - c) * (1. - clamp(bloom * vec3(.8, .95, 1.1) * bloomAmt, 0., 1.));
    c *= exp2(expo);
    float L = lum(c); c = L + (c - L) * sat;
    vec3 x = clamp(c, 0., 1.), t = toe + (1. - toe) * x;
    vec3 s = t + sAmt * sin((t - .5) * 3.14159265) * (1. - abs(t - .5) * 2.);
    c = 1. - (1. - s) * (1. - shoulder * s);
    L = lum(c);
    float sh = clamp(1. - L / .5, 0., 1.), hi = clamp((L - .6) / .4, 0., 1.);
    c += sh * vec3(-.5, .3, 1.) * shT + hi * vec3(-.67, .22, 1.) * hiT;
    // 亮部过曝：冲白、褪色、外晕
    L = lum(clamp(c, 0., 1.)); float thr = .6;
    float h = clamp((L - thr) / (1. - thr), 0., 1.); h = h * h * (3. - 2. * h);
    c += (lum(c) - c) * h * .7 * oe; c += (1. - c) * h * .85 * oe;
    vec3 hal = clamp(lum(bs) - thr * .9, 0., 1.) * bs * .6 + clamp(lum(bl) - thr * .9, 0., 1.) * bl * .4;
    c = 1. - (1. - c) * (1. - clamp(hal * vec3(.95, .98, 1.) * 1.6 * oe, 0., 1.));
    c = min(c, vec3(white + (1. - white) * h * oe));
    L = lum(clamp(c, 0., 1.)); c = mix(c, ramp(L), blue);
    // 胶片红色光晕：高光边缘外一圈暖红
    float hi2 = clamp((lum(c) - .72) / .28, 0., 1.), hb = clamp((lum(bs) - .72) / .28, 0., 1.);
    c += clamp(hb - hi2 * .85, 0., 1.) * vec3(.55, .14, .03) * .5;
    vec2 q = uv * 2. - 1.; c *= 1. - vig * clamp(dot(q, q) - .25, 0., 1.);
    return c;
  }
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32 + frame); return fract(p.x * p.y); }
  void main(){
    vec2 c0uv = vec2(.5);
    vec2 d = vUv - c0uv; float k = .013;
    vec3 col = vec3(grade(c0uv + d / (1. + k)).r, grade(vUv).g, grade(c0uv + d / (1. - k)).b);   // 边缘色移
    col *= 1. + .008 * (hash(vec2(frame, 3.1)) - .5) * 2.;                                          // 曝光闪烁
    float L = lum(clamp(col, 0., 1.));
    float amp = (.004 + .012 * clamp(1. - abs(L - .5) / .5, 0., 1.) * clamp(L / .25, 0., 1.)) * grain;
    vec2 px = floor(vUv * res);
    float g = (hash(px) + hash(px + 17.3) + hash(px + 41.7) - 1.5) * 1.6;
    col += amp * .75 * g;
    // Cory 在 Figma 里垫的蓝色渐变：Overlay 50%，在线性光里混合（从下往上 12% 029AFF、23% E5E9EA、46% 5698DB、63% 0553DA、80% 黑）
    float v = vUv.y;
    vec3 o = vec3(2.,154.,255.) / 255.;
    o = mix(o, vec3(229.,233.,234.) / 255., clamp((v - .12) / .11, 0., 1.));
    o = mix(o, vec3(86.,152.,219.) / 255., clamp((v - .23) / .23, 0., 1.));
    o = mix(o, vec3(5.,83.,218.) / 255., clamp((v - .46) / .17, 0., 1.));
    o = mix(o, vec3(0.), clamp((v - .63) / .17, 0., 1.));
    vec3 b = pow(clamp(col, 0., 1.), vec3(2.2)); o = pow(o, vec3(2.2));
    vec3 ov = mix(2. * b * o, 1. - 2. * (1. - b) * (1. - o), step(.5, b));
    col = pow(mix(b, ov, overlay), vec3(1. / 2.2));
    // 穿过星星：一团边缘不规则的光从星星里长出来盖满画面，另一边再从手中间破开（参考 Shopify Editions 的墨迹晕开）
    if (flashR > 0.0) {
      vec2 pp = vec2(vUv.x, 1. - vUv.y) * res;
      float sc = res.y * .22;
      float d = length(pp - flashC) + (fbm2(pp / sc + time * .15) - .5) * res.y * .55 + (fbm2(pp / (sc * .25)) - .5) * res.y * .06;
      float fe = res.y * .02;
      float inside = flashIn > .5 ? 1. - smoothstep(flashR - fe, flashR, d) : smoothstep(flashR - fe, flashR, d);
      float rimL = exp(-abs(d - flashR) / (res.y * .012)) * (1. - step(res.x + res.y, flashR));
      col = mix(col, vec3(.95, .98, 1.), inside);
      col += vec3(.35, .75, 1.) * rimL * .55 * (1. - inside);
    }
    col = mix(col, vec3(.95, .98, 1.), flash);
    gl_FragColor = vec4(col, 1.);
  }`;

  // ---------- 星碎晶体（和视频里同一套几何与着色器）----------
  function buildStar() {
    const NCELL = 12;
    let st = 0x51a7; const r = () => ((st = (st * 1664525 + 1013904223) >>> 0) / 4294967296);
    const SEEDS = []; for (let i = 0; i < NCELL; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.8; SEEDS.push([Math.cos(a) * d, Math.sin(a) * d, (r() - .5) * .4]); }
    const outline = [];
    for (let i = 0; i < 16; i++) { const ang = i / 16 * Math.PI * 2, rad = i % 2 ? .2 : i % 4 === 0 ? 1 : .55; outline.push([Math.cos(ang) * rad, Math.sin(ang) * rad]); }
    const positions = [];
    for (let i = 0; i < 16; i++) { const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % 16]; positions.push(0, 0, .26, ax, ay, 0, bx, by, 0, 0, 0, -.26, bx, by, 0, ax, ay, 0); }
    const N = 32, AMP = 0.045, out = [];
    const hh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, y, z) => { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz); const L = (a, b, t) => a + (b - a) * t;
      return L(L(L(hh(ix, iy, iz), hh(ix + 1, iy, iz), fx), L(hh(ix, iy + 1, iz), hh(ix + 1, iy + 1, iz), fx), fy), L(L(hh(ix, iy, iz + 1), hh(ix + 1, iy, iz + 1), fx), L(hh(ix, iy + 1, iz + 1), hh(ix + 1, iy + 1, iz + 1), fx), fy), fz); };
    const fbm = (x, y, z) => vn(x * 6, y * 6, z * 6) * .55 + vn(x * 13, y * 13, z * 13) * .3 + vn(x * 29, y * 29, z * 29) * .15;
    const disp = (p) => { const len = Math.hypot(p[0], p[1], p[2]) || 1, e = Math.min(1, len / .15), d = (fbm(p[0], p[1], p[2]) - .5) * AMP * e; return [p[0] + p[0] / len * d, p[1] + p[1] / len * d, p[2] + p[2] / len * d]; };
    for (let t = 0; t < positions.length; t += 9) {
      const A = positions.slice(t, t + 3), B = positions.slice(t + 3, t + 6), C = positions.slice(t + 6, t + 9);
      const Pt = (i, j) => { const u = i / N, v = j / N, w = 1 - u - v; return disp([A[0] * w + B[0] * u + C[0] * v, A[1] * w + B[1] * u + C[1] * v, A[2] * w + B[2] * u + C[2] * v]); };
      for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
        out.push(...Pt(i, j), ...Pt(i + 1, j), ...Pt(i, j + 1));
        if (i + j < N - 1) out.push(...Pt(i + 1, j), ...Pt(i + 1, j + 1), ...Pt(i, j + 1));
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out), 3)); g.computeVertexNormals();
    const vs = `varying vec3 worldNormal; varying vec3 worldPosition; varying vec3 objPos;
      void main(){ objPos = position; vec4 w = modelMatrix * vec4(position, 1.0); worldPosition = w.xyz; worldNormal = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
    const fs = `uniform float time; uniform float intensity; uniform vec3 seeds[12]; uniform mat4 mm;
      varying vec3 worldNormal; varying vec3 worldPosition; varying vec3 objPos;
      float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ return vn(p) * .5 + vn(p * 2.03) * .3 + vn(p * 4.1) * .2; }
      float hs(float x){ return fract(sin(x * 91.7) * 4375.85); }
      vec3 env(vec3 r){ float y = r.y, a = atan(r.x, r.z);
        vec3 sky = mix(vec3(.6, 1.1, 2.0), vec3(.08, .16, .45), smoothstep(-.5, .8, y));
        float s1 = smoothstep(.10, .0, abs(a - .55)) * smoothstep(.95, .25, abs(y - .1));
        float s2 = smoothstep(.06, .0, abs(a + 1.25)) * smoothstep(.9, .3, abs(y));
        float s3 = smoothstep(.05, .0, abs(a - 2.3)) * smoothstep(.8, .2, abs(y + .2));
        float top = smoothstep(.7, .95, y);
        return sky + vec3(3.4, 3.8, 4.4) * (s1 * 1.1 + s2 * .8 + s3 * .6 + top * .7); }
      void main(){
        vec3 n0 = normalize(worldNormal);
        float f1 = 1e9, f2 = 1e9, cid = 0.0;
        for (int i = 0; i < 12; i++) { float d = distance(objPos, seeds[i]); if (d < f1) { f2 = f1; f1 = d; cid = float(i); } else if (d < f2) f2 = d; }
        vec3 tilt = (vec3(hs(cid), hs(cid + 3.1), hs(cid + 7.7)) - .5) * .32;
        vec3 q = objPos * 9.0;
        vec3 bump = vec3(fbm(q) - .5, fbm(q + 7.3) - .5, fbm(q + 13.1) - .5) * .04;
        vec3 n = normalize(n0 + mat3(mm) * (bump + tilt));
        vec3 v = normalize(cameraPosition - worldPosition);
        float facing = abs(dot(n, v)); float fres = .06 + .94 * pow(1.0 - facing, 4.0);
        vec3 r = reflect(-v, n);
        float key = max(0.0, dot(n, normalize(vec3(.3, .8, .6))));
        vec3 cyan = vec3(0.0, 1.15, 1.6);
        vec3 body = mix(cyan * .9, vec3(1.6, 2.2, 2.7), .3 + .55 * key);
        vec3 color = body * (1.0 - fres * .5) + env(r) * (.28 + fres * 1.3);
        color += vec3(5.0) * pow(max(0.0, dot(r, normalize(vec3(sin(time * .7), .5, cos(time * .7))))), 60.0);
        float edge = f2 - f1, line = smoothstep(.010, .0, edge), lip = smoothstep(.035, .010, edge) * (1.0 - line);
        color = color * (1.0 - line * .8) + vec3(3.0, 3.4, 3.8) * lip * (.25 + .5 * fres);
        color *= 1.0 + (fbm(objPos * 28.0) - .5) * .18;
        gl_FragColor = vec4(color * (.92 + .08 * sin(time * 2.4)) * intensity, 1.0);
      }`;
    const uniforms = { time: { value: 0 }, intensity: { value: 1 }, seeds: { value: SEEDS.map((p) => new THREE.Vector3(...p)) }, mm: { value: new THREE.Matrix4() } };
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: ascii(vs), fragmentShader: ascii(fs) }));
    const scene = new THREE.Scene(); scene.add(mesh);
    const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 100); cam.position.set(0, 0, 6.6); cam.lookAt(0, 0, 0);
    return { mesh, scene, cam, uniforms };
  }

  // ---------- 粒子：白色星点，往上飘、左右轻摆、闪烁 ----------
  // ---------- 星碎碎片：被鼠标引力吸走的一小部分（星星本体不会碎掉）----------
  function buildShards(n) {
    const pos = new Float32Array(n * 2), att = new Float32Array(n * 4);   // att: 尺寸, 旋转, 翻转(宽度系数), 亮度
    const seed = new Float32Array(n); let st = 77; for (let i = 0; i < n; i++) seed[i] = ((st = (st * 1664525 + 1013904223) >>> 0) / 4294967296);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('sp', new THREE.BufferAttribute(pos, 2)); g.setAttribute('att', new THREE.BufferAttribute(att, 4)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, blendEquationAlpha: THREE.AddEquation,
      uniforms: { res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 } },
      vertexShader: `attribute vec2 sp; attribute vec4 att; attribute float seed; uniform vec2 res; varying vec4 va; varying float vs;
        void main(){ va = att; vs = seed; gl_PointSize = att.w > 0.001 ? att.x : 0.0;
          gl_Position = vec4(sp.x / res.x * 2.0 - 1.0, 1.0 - sp.y / res.y * 2.0, 0.0, 1.0); }`,
      fragmentShader: `varying vec4 va; varying float vs; uniform float time;
        void main(){
          vec2 q = gl_PointCoord * 2.0 - 1.0; float c = cos(va.y), s = sin(va.y);
          q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); q.x /= max(.18, abs(va.z));          // 翻面时变窄，像在空中翻转
          // 不规则的菱形碎片：上下尖、两侧不对称
          float k = mix(.42, .62, vs), up = mix(.85, 1.0, fract(vs * 7.3));
          float d = abs(q.x) / k + (q.y > 0.0 ? q.y / up : -q.y * mix(1.0, 1.5, fract(vs * 3.7)));
          float body = smoothstep(1.0, .9, d);
          float edge = smoothstep(.72, .96, d) * body;                                         // 亮边
          float facet = smoothstep(.06, .0, abs(q.x - q.y * mix(-.4, .4, fract(vs * 5.1)))) * body;  // 一条刻面线
          float side = .55 + .45 * sign(q.x * va.z + .001);                                    // 两个面一明一暗
          // 正常混合（不是叠加），这样在右边发光的脸上也看得见：暗面是深青，亮面偏白，边是亮线
          vec3 deep = vec3(.02, .22, .42), cyan = vec3(.25, .85, 1.25), white = vec3(1.6, 1.9, 2.2);
          vec3 col = mix(deep, cyan, side) + white * (edge * .8 + facet * .5);
          float glint = pow(max(0.0, sin(time * 3.0 + vs * 40.0 + va.y * 2.0)), 24.0) * 2.0;    // 偶尔闪一下
          gl_FragColor = vec4(col * (1.0 + glint), body * va.w);
        }` });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false;
    const scene = new THREE.Scene(); scene.add(pts);
    return { scene, m, g, pos, att, n };
  }

  function buildParticles() {
    const n = 120; let st = 5; const r = () => ((st = (st * 1664525 + 1013904223) >>> 0) / 4294967296);
    const seed = new Float32Array(n * 4), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { seed[i * 4] = r(); seed[i * 4 + 1] = r(); seed[i * 4 + 2] = Math.pow(r(), 1.6); seed[i * 4 + 3] = r() * 6.28; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, blendEquationAlpha: THREE.AddEquation,
      uniforms: { time: { value: 0 }, res: { value: new THREE.Vector2() }, F: { value: 1 }, amount: { value: 0 } },
      vertexShader: `attribute vec4 seed; uniform float time; uniform vec2 res; uniform float F, amount; varying float va; varying float vz;
        void main(){ float z = seed.z; float loops = floor(1.0 + 2.0 * z + .5);
          float y = fract(seed.y - loops * time / 10.0) * (res.y + 60.0 * F) - 30.0 * F;
          float x = seed.x * res.x + 14.0 * F * (.5 + z) * sin(6.2832 * time / 10.0 * 2.0 + seed.w);
          float tw = .55 + .45 * sin(6.2832 * time / 10.0 * floor(mix(4.0, 13.0, fract(seed.w * 7.1))) + seed.w);
          vz = z; va = (z > .82 ? .30 : (.6 + .4 * z)) * tw * amount;
          gl_PointSize = z > .82 ? (5.0 + 9.0 * z) * F * 2.6 : (1.0 + 2.6 * z) * F * 2.4;
          gl_Position = vec4(x / res.x * 2.0 - 1.0, 1.0 - y / res.y * 2.0, 0.0, 1.0); }`,
      fragmentShader: `varying float va; varying float vz;
        void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q);
          float a = vz > .82 ? exp(-r * r * 3.0) : exp(-r * r * 9.0) + .5 * (exp(-q.y * q.y * 400.0) + exp(-q.x * q.x * 400.0)) * exp(-r * 2.0) * step(.78, fract(vz * 37.0));
          gl_FragColor = vec4(vec3(.92, .96, 1.0), clamp(a, 0.0, 1.0) * va); }` });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false;
    const scene = new THREE.Scene(); scene.add(pts); return { scene, m };
  }

  // ---------- 时间线（和视频同一套）----------
  const ease = (x) => { x = Math.min(Math.max(x, 0), 1); return .5 - .5 * Math.cos(Math.PI * x); };
  const eout = (x) => { x = Math.min(Math.max(x, 0), 1); return 1 - Math.pow(1 - x, 3); };
  const clamp01 = (x) => Math.min(Math.max(x, 0), 1);
  const blinkc = (dt) => dt < 0 || dt > .30 ? 1 : dt < .09 ? 1 - (dt / .09) ** 2 : dt < .13 ? 0 : eout((dt - .13) / .17);
  // 睁眼后先左后右眨一次，之后一直循环：左边眨，0.65 秒后右边眨，每 3.4 秒一轮
  const LOOP0 = 10.0, LOOP = 3.4, LAG = .65;
  function blinks(t) {
    let bl = blinkc(t - 7.2), br = blinkc(t - 7.85);
    if (t > LOOP0) {
      const n = Math.floor((t - LOOP0) / LOOP);
      for (const k of [n - 1, n]) { if (k < 0) continue; const a = LOOP0 + k * LOOP; bl = Math.min(bl, blinkc(t - a)); br = Math.min(br, blinkc(t - a - LAG)); }
    }
    return [bl, br];
  }
  function timeline(t) {
    const lean = 1 - ease((t - .3) / 4.4);
    const op = eout((t - 4.9) / 1.1);
    const [bl, br] = blinks(t);
    const rack = 1 - ease((t - .6) / 3.6);
    const hunt = .10 * Math.sin(2 * Math.PI * t / 1.35) * (.3 + .7 * rack) + .04 * Math.sin(2 * Math.PI * t / .83 + 1);
    const blurAll = rack > .02 ? Math.min(Math.max(rack * .95 + hunt, 0), 1) : 0;
    const breath = 1 + .07 * Math.sin(2 * Math.PI * t / 2.9 + .5);
    return { lean, oL: op * bl, oR: op * br, blurAll, breath, parts: ease(t / 2), starI: ease((t - .4) / 1.4), push: 1 + .07 * ease(t / 10) };
  }
  const camNoise = (t, k) => (Math.sin(2 * Math.PI * t * (.17 + .11 * k) + 1.3 * k) + .5 * Math.sin(2 * Math.PI * t * (.41 + .07 * k) + 4.1 * k)) / 1.5;

  // ---------- 滚动：主视觉 → 穿过星星 → 相遇场景 → 四步 ----------
  // p 是整段影片的滚动进度（0..1），页面脚本通过 window.__galateaFilm 传进来
  const FILM = { dive0: .07, cross: .20, pair: .33, step: [[.34, .48], [.50, .63], [.66, .80], [.84, 1.0]] };
  let filmP = 0;
  window.__galateaFilm = (p) => { filmP = p; };

  // ---------- 头发：弹簧骨骼一直在算，加一点缓慢的风 ----------
  function windRig(vrm) {
    // 分部位给风：前面的刘海几乎不动（不然会穿过脸），后面的长发动得最多，裙子一点点；整体偏弱，避免穿模
    vrm.scene.updateMatrixWorld(true);
    const head = vrm.humanoid.getRawBoneNode('head'), hips = vrm.humanoid.getRawBoneNode('hips');
    const hp = head.getWorldPosition(new THREE.Vector3()), hipY = hips.getWorldPosition(new THREE.Vector3()).y, wp = new THREE.Vector3();
    const base = [];
    vrm.springBoneManager?.joints.forEach((j) => {
      j.bone.getWorldPosition(wp);
      let w = 1;
      if (wp.y < hipY + .05) w = .25;                                   // 裙子、下摆
      else if (wp.z > hp.z + .015 && wp.y > hp.y - .12) w = .06;          // 刘海、脸前的碎发（模型朝 +z）
      else if (wp.z > hp.z - .03) w = .45;                               // 两侧
      base.push([j, j.settings.gravityDir.clone(), j.settings.gravityPower, w]);
    });
    const g = new THREE.Vector3();
    return (t, k = 1) => {
      const wx = k * (.10 + .07 * Math.sin(t * .7) + .035 * Math.sin(t * 1.9 + 1.3) + .02 * Math.sin(t * 3.7 + .4));
      const wz = -k * (.03 + .025 * Math.sin(t * .45 + 2.0));             // 往后吹，不往脸上吹
      for (const [j, dir, pow, w] of base) {
        g.copy(dir).multiplyScalar(pow); g.x += wx * w; g.z += wz * w;
        const len = g.length(); if (len > 1e-5) j.settings.gravityDir.copy(g).divideScalar(len);
        j.settings.gravityPower = len;
      }
    };
  }

  // ---------- 产品里写好的相遇姿势（galateaPose.ts 原样搬过来，不是新调的角度）----------
  const relaxed = { hips: [0, 0, -1], spine: [0, 0, 1], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
    leftShoulder: [0, 0, -2], rightShoulder: [0, 0, 2], leftUpperArm: [0, 0, -78], rightUpperArm: [0, 0, 78],
    leftLowerArm: [0, -10, -5], rightLowerArm: [0, 10, 5], leftHand: [0, 0, 3], rightHand: [0, 0, -3],
    leftUpperLeg: [-1, 0, 3], leftLowerLeg: [2, 0, 0], leftFoot: [-1, 2, 0], rightUpperLeg: [-1, 0, -3], rightLowerLeg: [2, 0, 0], rightFoot: [-1, -2, 0] };
  const AUTHORED = {
    'reference-left': { ...relaxed, hips: [0, 28, -4], spine: [-2, 3, 2], chest: [0, 3, 0], neck: [0, 8, 0], head: [3, 10, -4], leftShoulder: [0, 0, 13],
      leftUpperArm: [-4, -25, -28], leftLowerArm: [0, -7, 37], leftHand: [-.04, -1.80, 30.21], rightUpperArm: [0, 0, 77], rightLowerArm: [0, 6, 0], rightHand: [0, -5, 3],
      leftUpperLeg: [-1, 0, 4], leftLowerLeg: [3, 0, 0], leftFoot: [-2, 3, 0], rightUpperLeg: [0, -2, 4], rightLowerLeg: [3, 0, 0], rightFoot: [-3, -2, 0] },
    'reference-right': { ...relaxed, hips: [0, -10, 3], spine: [1, -3, -2], chest: [0, -2, 0], neck: [0, -5, 0], head: [1, -9, 3],
      rightUpperArm: [-2, 12, 20], rightLowerArm: [0, 5, -40], rightHand: [1.86, -1.02, -48.18], leftUpperArm: [-3, -5, -80], leftLowerArm: [0, -15, -8],
      leftUpperLeg: [-1, 0, 1], leftLowerLeg: [2, 0, 0], leftFoot: [-1, 3, 0], rightUpperLeg: [0, 2, -3], rightLowerLeg: [3, 0, 0], rightFoot: [-3, -2, 0] },
  };
  function makePose(name, legacy) {
    const angles = AUTHORED[name], hand = name === 'reference-left' ? 'left' : 'right';
    const out = {}, e = new THREE.Euler(), q = new THREE.Quaternion(), D = THREE.MathUtils.degToRad;
    const put = (bone, v) => { q.setFromEuler(e.set(D(v[0]), D(v[1]), D(v[2]))); out[bone] = new THREE.Quaternion(legacy ? -q.x : q.x, q.y, legacy ? -q.z : q.z, q.w); };
    for (const [b, v] of Object.entries(angles)) put(b, v);
    for (const side of ['left', 'right']) {
      const sign = side === 'left' ? -1 : 1, open = side === hand;
      for (const [f, spread, p1, p2, p3] of [['Index', 8, 5, 8, 4], ['Middle', 1, 3, 5, 3], ['Ring', -3, 6, 10, 5], ['Little', -8, 9, 13, 6]]) {
        put(`${side}${f}Proximal`, [0, open ? sign * spread : 0, sign * (open ? p1 : 10)]);
        put(`${side}${f}Intermediate`, [0, 0, sign * (open ? p2 : 13)]);
        put(`${side}${f}Distal`, [0, 0, sign * (open ? p3 : 6)]);
      }
      put(`${side}ThumbMetacarpal`, [0, sign * (open ? 14 : 8), sign * (open ? 5 : 9)]);
      put(`${side}ThumbProximal`, [0, 0, sign * (open ? 6 : 10)]);
    }
    return out;
  }
  // 姿势 + 动作混合：没有动作时就是写好的姿势；动作淡入时按权重从姿势过渡过去
  function applyPose(vrm, pose, mixer, w, dt) {
    const h = vrm.humanoid; h.resetNormalizedPose();
    if (mixer && w > .001) mixer.update(dt);
    for (const name of Object.keys(h.humanBones)) {
      const node = h.getNormalizedBoneNode(name); if (!node) continue;
      const target = pose[name];
      if (w <= .001) { node.quaternion.copy(target || IDQ); continue; }
      TMPQ.copy(node.quaternion);
      node.quaternion.copy(target || IDQ).slerp(TMPQ, w);
    }
  }
  const IDQ = new THREE.Quaternion(), TMPQ = new THREE.Quaternion();

  // ---------- 资源 ----------
  const urls = { rAux1: 'R_aux1x.png', lStatic: 'L_static.png', rStatic: 'R_static.png' };
  const gl = new GLTFLoader(); gl.register((p) => new VRMLoaderPlugin(p)); gl.register((p) => new VRMAnimationLoaderPlugin(p));
  const parse = (buf) => new Promise((ok, bad) => gl.parse(buf, '', ok, bad));
  const fetchBuf = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); });
  // 开场模型带进度下载：先显示官宣静帧和百分比，下载完再切到实时渲染
  const pctEl = document.getElementById('load-pct');
  async function fetchWithProgress(url) {
    const res = await fetch(url); if (!res.ok) throw new Error(url);
    const total = +res.headers.get('content-length') || 0; if (!total || !res.body) return res.arrayBuffer();
    const r = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; parts.push(value); got += value.length; if (pctEl) pctEl.textContent = `${Math.min(99, Math.round(got / total * 100))}%`; }
    const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer;
  }
  // 模型以二进制读入再解析（网页只允许发布常见文件类型，所以文件名后缀是 .wasm，内容就是原来的 glb/vrma）
  let studentBuf = null;
  Promise.all([fetch(ASSET + 'layout.json' + BUST).then((r) => r.json()), fetchWithProgress('assets/vrm/student.vrm.wasm' + BUST).then((b) => { studentBuf = b; return parse(b.slice(0)); }),
    fetchBuf('assets/vrm/idle.vrma.wasm' + BUST).then(parse), ...Object.values(urls).map((u) => loadTex(ASSET + u + BUST))]).then(([layout, model, motion, ...texs]) => {
    const T = {}; Object.keys(urls).forEach((k, i) => { T[k] = texs[i]; });
    start(layout, T, setupVRM(model.userData.vrm, motion.userData.vrmAnimations[0]));
  }).catch((e) => { console.error(e); document.documentElement.classList.add('no-webgl'); });

  // 和离线渲染器一致：idle 动作停在 0.5 秒，表情 aa .08 / relaxed .15，看镜头；相机按包围盒取景
  function setupVRM(vrm, anim) {
    VRMUtils.rotateVRM0(vrm);
    vrm.scene.traverse((o) => { o.frustumCulled = false; });
    const mixer = new THREE.AnimationMixer(vrm.scene);
    mixer.clipAction(createVRMAnimationClip(anim, vrm)).play();
    const base = { aa: .08, relaxed: .15 };
    const setExpr = (blink) => { for (const [k, v] of Object.entries(base)) vrm.expressionManager?.setValue(k, v); vrm.expressionManager?.setValue('blink', blink); };
    const heroPose = () => { vrm.humanoid.resetNormalizedPose(); mixer.setTime(.5); vrm.humanoid.update(); };
    setExpr(0);
    for (let i = 0; i < 180; i++) { mixer.setTime(.5); vrm.update(1 / 60); }
    vrm.scene.updateMatrixWorld(true);
    const scene = new THREE.Scene(); scene.add(vrm.scene);
    const box = new THREE.Box3().setFromObject(vrm.scene, true);
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    c.y = box.min.y + size.y * .875; const r = size.y * .1, fov = 18;
    const dist = r / Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const cam = new THREE.PerspectiveCamera(fov, 1, .01, 100);
    const yaw = .15, pitch = .15;
    cam.position.copy(c).addScaledVector(new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), dist);
    cam.lookAt(c); scene.add(cam);
    const tgt = new THREE.Object3D(); tgt.position.copy(cam.position); scene.add(tgt);
    if (vrm.lookAt) { vrm.lookAt.target = tgt; vrm.lookAt.autoUpdate = true; }
    const lights = {
      L: [new THREE.HemisphereLight(0x7fa6f0, 0x0e1846, .95), new THREE.DirectionalLight(0xb8d0ff, 1.2)],
      R: [new THREE.HemisphereLight(0xffffff, 0xb6c8de, 2), new THREE.DirectionalLight(0xffffff, 2)] };
    lights.L[1].position.set(2, 1.5, 3); lights.R[1].position.set(-2, 3, 4);
    [...lights.L, ...lights.R].forEach((l) => scene.add(l));
    const tops = [];
    vrm.scene.traverse((o) => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (/Tops/i.test(`${o.name} ${m.name}`)) tops.push(m); }); });
    vrm.update(0);
    return { vrm, scene, cam, lights, tops, setExpr, mixer, heroPose, tgt, wind: windRig(vrm) };
  }

  function start(layout, T, V) {
    window.__galateaV = V;
    const Lc = layout.chars.L, Rc = layout.chars.R;
    const U = (v) => ({ value: v });
    const compose = pass(COMPOSE, { res: U(new THREE.Vector2()), lLive: U(null), rLive: U(null), lStatic: U(T.lStatic), rStatic: U(T.rStatic),
      rAux1: U(T.rAux1), g1T: U(null), g2T: U(null), lIr: U(null), lIrS: U(null), rIrS: U(null), lIr8: U(null), lIr30: U(null), rIr: U(null), rIr8: U(null), rIr30: U(null), lZi: U(new THREE.Vector2()), lT: U(new THREE.Vector2()), rZi: U(new THREE.Vector2()), rT: U(new THREE.Vector2()),
      rimD: U(new THREE.Vector2()), lCrop: U(new THREE.Vector4()), rCrop: U(new THREE.Vector4()), lSC: U(new THREE.Vector4(...Lc.crop)), rSC: U(new THREE.Vector4(...Rc.crop)), rAC: U(new THREE.Vector4(...(Rc.auxCrop || Rc.crop))),
      lOpen: U(0), rOpen: U(0), lStrand: U(new THREE.Vector3(...Lc.strandColor)), rStrand: U(new THREE.Vector3(...Rc.strandColor)) });
    const glowSrc = pass(GLOWSRC, { src: U(null), cutT: U(T.rAux1), useCut: U(0), map: U(new THREE.Vector4()) });
    const down = pass(DOWN, { src: U(null), texel: U(new THREE.Vector2()) });
    const gauss = pass(GAUSS, { src: U(null), dir: U(new THREE.Vector2()), sigma: U(2) });
    const dofp = pass(DOF, { res: U(new THREE.Vector2()), A: U(null), A2: U(null), A4: U(null), A8: U(null), star: U(null), eyeL: U(new THREE.Vector2()), eyeR: U(new THREE.Vector2()),
      F: U(1), dof: U(P.dof), blurAll: U(0), fr0: U(170), fr1: U(520), starRect: U(new THREE.Vector4()), starI: U(0), time: U(0) });
    const gradeU = { res: U(new THREE.Vector2()), C: U(null), C4: U(null), C16: U(null), time: U(0), frame: U(0), overlay: U(0.5), flash: U(0), flashR: U(0), flashIn: U(1), flashC: U(new THREE.Vector2()),
      bloomThr: U(P.bloomThr), bloomAmt: U(P.bloomAmt), eyeKeep: U(P.eyeKeep), expo: U(P.exposure), sat: U(P.sat), toe: U(P.toe), sAmt: U(P.sAmt), shoulder: U(P.shoulder),
      white: U(P.white), shT: U(P.shTintB), hiT: U(P.hiTintB), blue: U(P.blue), p1: U(P.p1), p2: U(P.p2), p3: U(P.p3), vig: U(P.vig), grain: U(P.grain), oe: U(P.oe),
      c0: U(hex(P.c[0])), c1: U(hex(P.c[1])), c2: U(hex(P.c[2])), c3: U(hex(P.c[3])), c4: U(hex(P.c[4])) };
    const grade = pass(GRADE, gradeU);
    const star = buildStar(); const parts = buildParticles();
    const starRT = new THREE.WebGLRenderTarget(512, 512, RTopt);

    let W = 0, H = 0, RT = {}, live = {};
    const liveRT = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true, colorSpace: THREE.LinearSRGBColorSpace, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      let w = Math.round(cw * dpr), h = Math.round(ch * dpr); const cap = 2200 / Math.max(w, h); if (cap < 1) { w = Math.round(w * cap); h = Math.round(h * cap); }
      if (w === W && h === H) return; W = w; H = h;
      renderer.setPixelRatio(1); renderer.setSize(w, h, false);
      Object.values(RT).forEach((r) => r.dispose()); Object.values(live).forEach((r) => r.dispose());
      RT = { A: rt(w, h), A2: rt(w / 2, h / 2), A2b: rt(w / 2, h / 2), A4: rt(w / 4, h / 4), A4b: rt(w / 4, h / 4), A8: rt(w / 8, h / 8), A8b: rt(w / 8, h / 8),
        C: rt(w, h), C2: rt(w / 2, h / 2), C4: rt(w / 4, h / 4), C4b: rt(w / 4, h / 4), C8: rt(w / 8, h / 8), C16: rt(w / 16, h / 16), C16b: rt(w / 16, h / 16) };
      // 实时渲染的两张脸 / 两个人：比画面大一圈，取景框每帧按画面算，所以不会再被裁出直边
      const lw = Math.min(3072, Math.round(w * 1.08)), lh = Math.min(3072, Math.round(h * 1.08));
      live = { L: liveRT(lw, lh), R: liveRT(lw, lh), G4: rt(lw / 4, lh / 4), G4b: rt(lw / 4, lh / 4), G8: rt(lw / 8, lh / 8), G16: rt(lw / 16, lh / 16), G16b: rt(lw / 16, lh / 16) };
      const irisRT = () => new THREE.WebGLRenderTarget(Math.round(lw / 2), Math.round(lh / 2), { type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      for (const sd of ['L', 'R']) Object.assign(live, { [`I2${sd}`]: irisRT(), [`I4${sd}`]: rt(lw / 4, lh / 4), [`I8${sd}`]: rt(lw / 8, lh / 8), [`I8b${sd}`]: rt(lw / 8, lh / 8),
        [`I16${sd}`]: rt(lw / 16, lh / 16), [`I32${sd}`]: rt(lw / 32, lh / 32), [`I32b${sd}`]: rt(lw / 32, lh / 32) });
    }
    function downTo(src, dst) { down.u.src.value = src.texture; down.u.texel.value.set(1 / src.width, 1 / src.height); run(down, dst); }
    function blurIn(a, tmp, sigma) {
      gauss.u.sigma.value = sigma;
      gauss.u.src.value = a.texture; gauss.u.dir.value.set(1 / a.width, 0); run(gauss, tmp);
      gauss.u.src.value = tmp.texture; gauss.u.dir.value.set(0, 1 / a.height); run(gauss, a);
    }
    // 发光那位的光晕：在它自己的渲染纹理里算（1/4 分辨率小光晕，1/16 大光晕）
    function glow(srcRT, useCut, map, s1, s2) {
      glowSrc.u.src.value = srcRT.texture; glowSrc.u.useCut.value = useCut ? 1 : 0; if (map) glowSrc.u.map.value.copy(map);
      run(glowSrc, live.G4); downTo(live.G4, live.G8); downTo(live.G8, live.G16);
      blurIn(live.G4, live.G4b, Math.max(.5, s1 / 4)); blurIn(live.G16, live.G16b, Math.max(.5, s2 / 16));
      return [live.G4.texture, live.G16.texture];
    }
    const EYE_LINE_L = .58, EYE_LINE_P = .44;   // 横屏眼睛所在高度（星星也在这条线上）
    function framing(W, H) {   // 设计空间 → 画面：竖屏用封面构图，横屏用横版构图
      const zL = Lc.z, tL = Lc.t, zR = Rc.z, tR = Rc.t;
      const em = [(zL[0] * EYES[0][0] - zL[1] * EYES[0][1] + tL[0] + zR[0] * EYES[1][0] - zR[1] * EYES[1][1] + tR[0]) / 2,
        (zL[0] * EYES[0][1] + zL[1] * EYES[0][0] + tL[1] + zR[0] * EYES[1][1] + zR[1] * EYES[1][0] + tR[1]) / 2];
      // 竖屏也按两只眼睛居中取景：眼距随屏宽走，眼睛放在上 40%，下面留给标题
      // 竖屏按 9:16 官宣图取景：两只眼睛相距约 56% 屏宽，眼线在 44% 高度（下面留给标题）
      if (W / H < 0.75) { const F = W / 830; return { F, OX: W / 2 - em[0] * F, OY: H * EYE_LINE_P - em[1] * F }; }
      // 横屏：镜头抬高一点——眼睛放在 58% 高度、稍微拉远，头顶不顶到画面上沿
      const F = W / 1450; return { F, OX: W / 2 - em[0] * F, OY: H * EYE_LINE_L - em[1] * F };
    }
    const cmulC = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
    const cinv = (a) => { const d = a[0] * a[0] + a[1] * a[1]; return [a[0] / d, -a[1] / d]; };
    // 画面 → 该角色的渲染坐标：屏幕四角反算回去，外扩一点，这就是这一帧要渲的区域
    function liveCrop(h) {
      const zi = cinv(h.z); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [sx, sy] of [[0, 0], [W, 0], [0, H], [W, H]]) {
        const q = cmulC([sx - h.t[0], sy - h.t[1]], zi);
        x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
      }
      const px = (x1 - x0) * .03, py = (y1 - y0) * .03;
      x0 = Math.max(-20000, x0 - px); y0 = Math.max(-12000, y0 - py); x1 = Math.min(24000, x1 + px); y1 = Math.min(40000, y1 + py);   // 范围放宽到全身，竖屏往下看也不会切到
      return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)];
    }
    function renderFace(side, crop, blink) {
      const rtx = live[side];
      const x0 = side === 'L' ? 4000 - crop[0] - crop[2] : crop[0];   // 左边是镜像图：裁剪框换回原始坐标
      V.cam.setViewOffset(4000, 4000, x0, crop[1], crop[2], crop[3]); V.cam.aspect = 1;   /* setViewOffset 要的是整张 4000×4000 的比例，不是裁剪框的 */ V.cam.updateProjectionMatrix();
      V.lights.L.forEach((l) => { l.visible = side === 'L'; }); V.lights.R.forEach((l) => { l.visible = side === 'R'; });
      V.tops.forEach((m) => { m.visible = true; });   // 发光那位也穿着上衣：VRoid 的身体在衣服下面是空的，藏起来竖屏会看到一块缺口
      V.setExpr(blink); V.vrm.expressionManager?.update();
      renderer.setRenderTarget(rtx); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(V.scene, V.cam);
      // 虹膜遮罩：同一个镜头，虹膜白、其它全黑（头发、眼皮照样挡住）
      const pick = (m) => (IRIS.test(m.name) ? maskWhite : HAIR.test(m.name) ? maskHair : SKIP.test(m.name) ? maskNone : maskBlack);   // 高光、睫毛、眼线、眼白不挡虹膜，不然发光层会坑坑洼洼
      for (const [mesh, orig] of irisSwap) mesh.material = Array.isArray(orig) ? orig.map(pick) : pick(orig);
      renderer.setRenderTarget(live[`I2${side}`]); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(V.scene, V.cam);
      for (const [mesh, orig] of irisSwap) mesh.material = orig;
      return rtx.texture;
    }
    const IRIS = /EyeIris/i, HAIR = /HAIR/, SKIP = /EyeHighlight|EyeWhite|Eyelash|Eyeline|FaceBrow/i, maskNone = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), maskHair = new THREE.MeshBasicMaterial({ color: 0x00ff00 }), maskWhite = new THREE.MeshBasicMaterial({ color: 0xff0000 }), maskBlack = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const irisSwap = []; V.vrm.scene.traverse((o) => { if (o.isMesh) irisSwap.push([o, o.material]); });
    function irisBlur(side, s8, s30) {   // 小光晕（8F）和大光晕（30F），换算到各自分辨率
      const g = (k) => live[`${k}${side}`];
      downTo(g('I2'), g('I4')); downTo(g('I4'), g('I8')); downTo(g('I8'), g('I16')); downTo(g('I16'), g('I32'));
      blurIn(g('I8'), g('I8b'), Math.max(.5, s8 / 8)); blurIn(g('I32'), g('I32b'), Math.max(.5, s30 / 32));
      return [g('I2').texture, g('I4').texture, g('I8').texture, g('I32').texture];
    }

    // ---------- 相遇场景：两个 student（左：本色，右：发光那位），产品里的站位和姿势 ----------
    const E = { ready: false, active: false };
    const encScene = new THREE.Scene(), encCam = new THREE.PerspectiveCamera(30, 1, .05, 200);
    const lightS = [new THREE.HemisphereLight(0x7fa6f0, 0x0e1846, .95), new THREE.DirectionalLight(0xb8d0ff, 1.1), new THREE.DirectionalLight(0x9fe6ff, 1.3)];
    lightS[1].position.set(2, 1.5, 3); lightS[2].position.set(3, 1.2, -1.5);
    const lightB = [new THREE.HemisphereLight(0xffffff, 0xb6c8de, 1.25), new THREE.DirectionalLight(0xffffff, 1.15)];
    lightB[1].position.set(-2, 3, 4);
    [...lightS, ...lightB].forEach((l) => encScene.add(l));
    const skyTex = new THREE.TextureLoader().load('assets/sky.jpg' + BUST, (t) => { E.skyAsp = t.image.width / t.image.height; });
    skyTex.flipY = false; skyTex.generateMipmaps = true; skyTex.minFilter = THREE.LinearMipmapLinearFilter; skyTex.colorSpace = THREE.NoColorSpace;
    const enc = pass(ENC, { res: U(new THREE.Vector2()), rimD: U(new THREE.Vector2()), sT: U(null), bT: U(null), g1T: U(null), g2T: U(null), sky: U(skyTex),
      sOp: U(1), bOp: U(1), scanY: U(0), band: U(10), scanOn: U(0), skyAsp: U(1.56), skyOff: U(new THREE.Vector2()),
      sheet: U(null), sheetK: U(0), sheetR: U(new THREE.Vector4()), time: U(0) });
    loadTex('assets/sheet.png' + BUST).then((t) => { t.colorSpace = THREE.NoColorSpace; enc.u.sheet.value = t; E.sheetAsp = t.image.width / t.image.height; });
    // 第二个模型、打招呼和待机动作：主视觉播完后再在后台读，不挡开场
    function loadEncounter() {
      Promise.all([parse(studentBuf.slice(0)), fetchBuf('assets/vrm/greet.vrma.wasm' + BUST).then(parse), fetchBuf('assets/vrm/idlew.vrma.wasm' + BUST).then(parse)]).then(([b, greet, idlew]) => {
        const vrm = b.userData.vrm; VRMUtils.rotateVRM0(vrm); vrm.scene.traverse((o) => { o.frustumCulled = false; });
        const box = new THREE.Box3().setFromObject(vrm.scene, true); E.modelH = box.max.y - box.min.y;
        const mixer = new THREE.AnimationMixer(vrm.scene);
        const aG = mixer.clipAction(createVRMAnimationClip(greet.userData.vrmAnimations[0], vrm)), aI = mixer.clipAction(createVRMAnimationClip(idlew.userData.vrmAnimations[0], vrm));
        aG.play(); aI.play(); aG.setEffectiveWeight(0); aI.setEffectiveWeight(0);
        const legacyB = vrm.meta?.metaVersion === '0', legacyA = V.vrm.meta?.metaVersion === '0';
        E.B = { vrm, mixer, aG, aI, wG: 0, wI: 0, pose: makePose('reference-right', legacyB), wind: windRig(vrm), look: new THREE.Object3D() };
        E.A = { pose: makePose('reference-left', legacyA), look: new THREE.Object3D() };
        encScene.add(vrm.scene, E.B.look, E.A.look);
        vrm.expressionManager?.setValue('relaxed', .15);
        E.ready = true;
      }).catch((e) => console.error('encounter', e));
    }
    let encRequested = false;
    const requestEncounter = () => { if (!encRequested && studentBuf) { encRequested = true; loadEncounter(); } };
    setTimeout(requestEncounter, reduced ? 0 : 2500);

    function enterEncounter() {
      E.active = true;
      encScene.add(V.vrm.scene); V.tops.forEach((m) => { m.visible = true; });
      if (V.vrm.lookAt) V.vrm.lookAt.target = E.A.look;
      E.reset = true;
    }
    function leaveEncounter() {
      E.active = false;
      V.scene.add(V.vrm.scene); V.vrm.scene.position.set(0, 0, 0); V.vrm.scene.scale.setScalar(1); V.vrm.scene.updateMatrixWorld(true);
      if (V.vrm.lookAt) V.vrm.lookAt.target = V.tgt;
      V.heroPose(); V.vrm.springBoneManager?.reset(); for (let i = 0; i < 90; i++) V.vrm.springBoneManager?.update(1 / 60);
    }
    // 产品的站位（galateaDirector.galateaFraming）：30° 镜头在 z=10，两个人并排，手在中间相遇
    const FH = 5.3589838486;
    function encFraming() {
      const cssW = canvas.clientWidth, compact = cssW < 600, worldW = FH * W / Math.max(1, H);
      const h = Math.min(FH * (compact ? .52 : .68), worldW * .3328 / .369);
      return { h, x: h * .369, y: FH * (compact ? -.23 : -.32), compact };
    }
    const lerp = (a, b, k) => a + (b - a) * k;
    const vlerp = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
    // 镜头关键帧：[进度, 注视点, 距离, 偏航, 俯仰]
    function encShot(p, fr, contact, ready) {
      const { h, x, y } = fr;
      const close = [contact.x, contact.y, contact.z];
      const K = [
        [FILM.cross, close, E.closeD, 0, 0],
        [FILM.pair, [0, 0, 0], 10, 0, 0],
        [.47, [-.05, .05, 0], 9.3, -.05, .02],
        [.53, [x * .98, y + h * .62, 0], 5.4, .10, .04],
        [.62, [x * .98, y + h * .62, 0], 5.0, .16, .04],
        [.67, [x, y + h * .52, 0], 8.2, .06, .03],
        [.80, [x, y + h * .53, 0], 7.8, -.04, .03],
        [.87, [ready.x, y + h * .52, 0], 8.4, 0, .02],
        [1.0, [ready.x, y + h * .52, 0], 8.6, .08, .02],
      ];
      let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
      const a = K[i], b = K[i + 1], k = ease((p - a[0]) / (b[0] - a[0]));
      const look = vlerp(a[1], b[1], k); let dist = Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), k)); const yaw = lerp(a[3], b[3], k), pitch = lerp(a[4], b[4], k);
      // 竖屏：文字卡在底部，人往上让一点（贴近星星的特写不动）
      const kk = clamp01((p - FILM.cross) / (FILM.pair - FILM.cross));
      if (W / H < .9) { dist *= 1 + .2 * kk; look[1] -= .085 * dist * kk; }
      else look[0] -= .075 * dist * Math.tan(THREE.MathUtils.degToRad(15)) * 2 * W / H * kk;   // 横屏：左边留给文字卡，人往右让

      return { look, dist, yaw, pitch };
    }
    const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), contactV = new THREE.Vector3();
    function project(v) { tmpV.copy(v).project(encCam); return [(tmpV.x + 1) / 2 * W, (1 - tmpV.y) / 2 * H, tmpV.z]; }

    function renderEncounter(t, dt, p) {
      const A = E.A, B = E.B, fr = encFraming();
      if (E.reset) { E.reset = false; }
      // 站位
      const readyX = lerp(fr.x, 0, ease((p - .80) / .07));
      B.vrm.scene.position.set(readyX, fr.y, 0); B.vrm.scene.scale.setScalar(fr.h / E.modelH);
      V.vrm.scene.position.set(-fr.x, fr.y, -.12); V.vrm.scene.scale.setScalar(fr.h * .98 / E.modelH);
      // 动作：第 3 步打招呼（循环），第 4 步待机；按滚动位置淡入淡出
      const tg = p > .70 && p < .83 ? 1 : 0, ti = p >= .83 ? 1 : 0, kf = 1 - Math.exp(-dt / .35);
      B.wG += (tg - B.wG) * kf; B.wI += (ti - B.wI) * kf; const ws = B.wG + B.wI;
      if (ws > .001) { B.aG.setEffectiveWeight(B.wG / ws); B.aI.setEffectiveWeight(B.wI / ws); }
      applyPose(B.vrm, B.pose, B.mixer, Math.min(1, ws), reduced ? 0 : dt);
      applyPose(V.vrm, A.pose, null, 0, 0);
      // 两个人眨眼
      const [b1, b2] = blinks(t + 3.1);
      V.vrm.expressionManager?.setValue('blink', 1 - b1); V.vrm.expressionManager?.setValue('aa', .08); V.vrm.expressionManager?.setValue('relaxed', .15);
      B.vrm.expressionManager?.setValue('blink', 1 - b2);
      V.vrm.scene.updateMatrixWorld(true); B.vrm.scene.updateMatrixWorld(true);
      V.vrm.humanoid.update(); B.vrm.humanoid.update();
      // 相遇点：两只伸出的手中间
      const hA = V.vrm.humanoid.getRawBoneNode('leftMiddleProximal') || V.vrm.humanoid.getRawBoneNode('leftHand');
      const hB = B.vrm.humanoid.getRawBoneNode('rightMiddleProximal') || B.vrm.humanoid.getRawBoneNode('rightHand');
      hA.getWorldPosition(tmpV2); hB.getWorldPosition(contactV); contactV.add(tmpV2).multiplyScalar(.5);
      if (!E.contact || p < .62) E.contact = contactV.clone();
      A.look.position.copy(E.contact); B.look.position.copy(p < .66 ? E.contact : encCam.position);
      if (B.vrm.lookAt) B.vrm.lookAt.target = B.look;
      // 镜头
      encCam.aspect = W / H; encCam.fov = 30;
      const rs = fr.h * .055, proj = H / (2 * Math.tan(THREE.MathUtils.degToRad(15)));
      E.closeD = rs * proj / (.28 * Math.min(W, H) * (W / H < .75 ? 1.3 : 1));
      const sh = encShot(p, fr, E.contact, { x: 0 });
      const drift = reduced ? 0 : 1;
      encCam.position.set(sh.look[0] + Math.sin(sh.yaw) * Math.cos(sh.pitch) * sh.dist + camNoise(t, 1) * .012 * sh.dist * drift,
        sh.look[1] + Math.sin(sh.pitch) * sh.dist + camNoise(t, 2) * .008 * sh.dist * drift, sh.look[2] + Math.cos(sh.yaw) * Math.cos(sh.pitch) * sh.dist);
      encCam.lookAt(sh.look[0], sh.look[1], sh.look[2]); encCam.updateProjectionMatrix(); encCam.updateMatrixWorld();
      // 头发：风 + 弹簧骨骼
      V.wind(t, 1); B.wind(t + 5, 1);
      V.vrm.lookAt?.update(dt); B.vrm.lookAt?.update(dt);
      V.vrm.expressionManager?.update(); B.vrm.expressionManager?.update();
      V.vrm.springBoneManager?.update(Math.min(dt, 1 / 30)); B.vrm.springBoneManager?.update(Math.min(dt, 1 / 30));
      // 渲两层
      const sOp = 1 - ease((p - .80) / .05);
      lightS.forEach((l) => { l.visible = true; }); lightB.forEach((l) => { l.visible = false; }); B.vrm.scene.visible = false; V.vrm.scene.visible = sOp > .01;
      renderer.setRenderTarget(live.L); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(encScene, encCam);
      lightS.forEach((l) => { l.visible = false; }); lightB.forEach((l) => { l.visible = true; }); B.vrm.scene.visible = true; V.vrm.scene.visible = false;
      renderer.setRenderTarget(live.R); renderer.clear(); renderer.render(encScene, encCam);
      V.vrm.scene.visible = true;
      // 发光那位的光晕、显形的扫描线
      const figPx = fr.h * proj / Math.max(.1, encCam.position.distanceTo(tmpV2.set(readyX, fr.y + fr.h * .5, 0)));
      const [g1, g2] = glow(live.R, false, null, figPx * .028 * live.R.width / W, figPx * .11 * live.R.width / W);
      const feet = project(tmpV2.set(readyX, fr.y, 0))[1], top = project(tmpV2.set(readyX, fr.y + fr.h * 1.04, 0))[1];
      const sc = clamp01((p - .64) / .07), band = Math.max(6, figPx * .03);
      const e = enc.u; e.res.value.set(W, H); e.sT.value = live.L.texture; e.bT.value = live.R.texture; e.g1T.value = g1; e.g2T.value = g2;
      e.rimD.value.set(Math.max(1.5, figPx * .004) / live.R.width, Math.max(1.5, figPx * .004) / live.R.height);
      e.sOp.value = sOp; e.bOp.value = 1; e.scanY.value = lerp(feet + band * 2, top - band * 2, sc); e.band.value = band; e.scanOn.value = sc > 0 && sc < 1 ? Math.sin(Math.PI * sc) : 0;
      e.skyAsp.value = E.skyAsp || 1.56; e.skyOff.value.set((encCam.position.x) * -.006, (encCam.position.y) * .004);
      // 三视图的位置：横屏在右侧（左边留给文字卡），竖屏在上半屏
      const sk = enc.u.sheet.value ? ease((p - .505) / .05) * (1 - ease((p - .62) / .03)) : 0, sa = E.sheetAsp || 2.03;
      let sw, sx, sy;
      if (W / H >= .9) { sw = Math.min(W * .58, H * .72 * sa); sx = W * .67 - sw / 2; sy = H * .48 - sw / sa / 2; }
      else {                                                     // 竖屏：三视图放大到比屏宽，随滚动从正面慢慢移到背面
        sw = Math.min(W * 1.45, H * .42 * sa); const k = ease((p - .515) / .1);
        sx = lerp(W * .04, W * .96 - sw, k); sy = H * .29 - sw / sa / 2;
      }
      e.sheetK.value = sk; e.sheetR.value.set(sx, sy, sw, sw / sa); e.time.value = t;
      run(enc, RT.A);
      // 星碎：在两只手中间，第 3 步之前一直在
      const c = project(E.contact), dd = encCam.position.distanceTo(E.contact);
      return { focus: p < .5 ? [c[0], c[1]] : project(tmpV2.set(readyX, fr.y + fr.h * .86, 0)), starC: c, starR: rs * proj / dd, starI: 1 - ease((p - .62) / .05), figPx };
    }

    // ---------- 星星可以戳：悬停侧向鼠标，点一下被戳开并转起来，按住拖动可以甩 ----------
    const SP = { ax: 0, ay: 0, vx: 0, vy: 0, spin: 0, ox: 0, oy: 0, vox: 0, voy: 0, kick: 0, mx: -1e4, my: -1e4, drag: null, cx: 0, cy: 0, r: 1 };
    window.__galateaStar = SP;
    const toCanvas = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    const onStar = (x, y, k) => SP.on && Math.hypot(x - SP.cx, y - SP.cy) < SP.r * k;
    window.addEventListener('pointermove', (e) => {
      const [x, y] = toCanvas(e); SP.mx = x; SP.my = y;
      if (SP.drag) { const dx = x - SP.drag[0], dy = y - SP.drag[1]; SP.vy += dx * .012; SP.vx += dy * .012; SP.drag = [x, y]; }
      document.documentElement.style.cursor = SP.drag ? 'grabbing' : onStar(x, y, 1.0) ? 'grab' : '';
    }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      const [x, y] = toCanvas(e);
      if (!onStar(x, y, 1.1)) return;
      const d = Math.hypot(x - SP.cx, y - SP.cy) || 1, nx = (x - SP.cx) / d, ny = (y - SP.cy) / d;
      SP.vy += (nx >= 0 ? -1 : 1) * 7 + nx * 3; SP.vx += ny * 5;           // 戳哪边就往哪边转
      SP.vox -= nx * SP.r * 2.5; SP.voy -= ny * SP.r * 2.5;                   // 被戳开一点，再弹回来
      SP.kick = 1; SP.drag = [x, y]; document.documentElement.classList.add('poked');
    });
    window.addEventListener('pointerup', () => { SP.drag = null; document.documentElement.style.cursor = ''; });
    window.addEventListener('pointercancel', () => { SP.drag = null; });
    function starPhysics(dt) {
      const near = Math.hypot(SP.mx - SP.cx, SP.my - SP.cy) < SP.r * 2.0 && !SP.drag;
      const tx = near ? (SP.my - SP.cy) / SP.r * .35 : 0, ty = near ? (SP.mx - SP.cx) / SP.r * .35 : 0;
      SP.vx += (-(SP.ax - tx) * 30 - SP.vx * 5) * dt; SP.ax += SP.vx * dt;
      SP.vy += (-(SP.ay - ty) * 30 - SP.vy * 3.2) * dt; SP.ay += SP.vy * dt;
      SP.spin += SP.vy * dt * .0;                                         // 转动都在 ax/ay 里，弹簧带回原位
      SP.vox += (-SP.ox * 90 - SP.vox * 9) * dt; SP.ox += SP.vox * dt;
      SP.voy += (-SP.oy * 90 - SP.voy * 9) * dt; SP.oy += SP.voy * dt;
      SP.kick *= Math.exp(-dt * 2.6);
    }

    // 鼠标是一个小引力源：靠近星星时，表面会被吸走几片碎片，绕着鼠标转；鼠标离开或停下，碎片飞回星星、重新合上。
    // 最多只吸走 MAX_FREE 片，星星本体一直完整。
    const SHN = 30, MAX_FREE = 12, shards = buildShards(SHN);
    const SH = []; { let st = 909; const r = () => ((st = (st * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < SHN; i++) { const a = r() * Math.PI * 2, tip = Math.abs(Math.cos(2 * a)) ** 3;   // 越靠近四个尖角，能离中心越远
        SH.push({ hx: Math.cos(a), hy: Math.sin(a), hr: (.18 + .32 * Math.sqrt(r())) * (.75 + .55 * tip), size: .09 + .09 * r(), spin: (r() - .5) * 8, flipW: 2 + 4 * r(),
          state: 0, a: 0, x: 0, y: 0, vx: 0, vy: 0, rot: r() * 6.28, flip: r() * 6.28, life: 0, orbit: r() < .5 ? 1 : -1 }); } }
    let lastMove = -1e9, pullAcc = 0;
    window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' || e.buttons) lastMove = performance.now(); }, { passive: true });
    window.addEventListener('pointerleave', () => { lastMove = -1e9; });
    window.addEventListener('blur', () => { lastMove = -1e9; });
    function shardPhysics(dt, now, active) {
      const R = SP.r, cx = SP.cx + SP.ox, cy = SP.cy + SP.oy;
      const dx0 = SP.mx - cx, dy0 = SP.my - cy, dm = Math.hypot(dx0, dy0);
      const G = R * 4.2;                                                          // 引力范围：星星半径的 4 倍多
      const live = active && now - lastMove < 1400 && !SP.drag && dm < G * 1.5;
      const free = SH.filter((h) => h.state === 1).length;
      if (live && dm < G && free < MAX_FREE) {                                   // 越近吸得越快
        pullAcc += dt * 7 * Math.pow(1 - dm / G, 1.3);
        while (pullAcc >= 1) {
          pullAcc -= 1;
          let best = null, bs = -1e9;                                             // 挑朝向鼠标那一侧、还贴在星星上的碎片
          for (const h of SH) if (h.state === 0) { const sc = (h.hx * dx0 + h.hy * dy0) / (dm || 1) + Math.random() * .6; if (sc > bs) { bs = sc; best = h; } }
          if (!best) break;
          best.state = 1; best.a = 0; best.life = 0; best.th = undefined;
          best.x = cx + best.hx * best.hr * R; best.y = cy + best.hy * best.hr * R;
          const k = R * 1.2; best.vx = best.hx * k + dx0 / (dm || 1) * k * .6; best.vy = best.hy * k + dy0 / (dm || 1) * k * .6;   // 先从表面崩出来一点
        }
      } else pullAcc = 0;
      for (const h of SH) {
        if (h.state === 0) { h.a = 0; continue; }
        const hx = cx + h.hx * h.hr * R, hy = cy + h.hy * h.hr * R;
        h.life += dt; h.rot += h.spin * dt; h.flip += h.flipW * dt;
        if (h.state === 1 && live) {
          // 每片在鼠标周围有自己的一小圈轨道位置，阻尼弹簧把它拉过去，所以会聚在鼠标边上慢慢绕
          h.th = (h.th ?? Math.atan2(h.y - SP.my, h.x - SP.mx)) + h.orbit * dt * (1.2 + 1.4 * h.size / .18);
          const ring = R * (.22 + .9 * h.size), tx = SP.mx + Math.cos(h.th) * ring, ty = SP.my + Math.sin(h.th) * ring * .8;
          h.vx += ((tx - h.x) * 34 - h.vx * 7) * dt; h.vy += ((ty - h.y) * 34 - h.vy * 7) * dt;
          h.a = Math.min(1, h.a + dt * 6);
        } else {
          // 回家：弹簧拉回原位，贴近后淡出、重新算作星星的一部分
          h.state = 2;
          const ex = hx - h.x, ey = hy - h.y, d = Math.hypot(ex, ey);
          h.vx += (ex * 26 - h.vx * 7.5) * dt; h.vy += (ey * 26 - h.vy * 7.5) * dt;
          h.a = Math.min(1, d / (R * .35));
          if (d < R * .06) { h.state = 0; h.a = 0; }
        }
        h.x += h.vx * dt; h.y += h.vy * dt;
      }
      return SH.reduce((n, h) => n + (h.state ? h.a : 0), 0) / SHN;
    }
    function drawShards(F, t, on) {
      const { pos, att, g, m } = shards;
      SH.forEach((h, i) => {
        pos[i * 2] = h.x; pos[i * 2 + 1] = h.y;
        const a = on ? h.a : 0;
        att[i * 4] = Math.max(2, h.size * SP.r * 2.6); att[i * 4 + 1] = h.rot; att[i * 4 + 2] = Math.cos(h.flip); att[i * 4 + 3] = a;
      });
      g.attributes.sp.needsUpdate = true; g.attributes.att.needsUpdate = true;
      m.uniforms.res.value.set(W, H); m.uniforms.time.value = t;
    }

    let t0 = performance.now(), frame = 0, visible = true;
    const startAt = reduced ? 9.5 : 0;
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) requestAnimationFrame(tick); }).observe(canvas);
    let settledSent = false;
    function tick() {
      if (!visible) return;
      resize();
      const now = performance.now(); const dt = Math.min(.05, (now - (tick.last || now)) / 1000); tick.last = now;
      const t = reduced ? startAt : startAt + (now - t0) / 1000;
      if (!settledSent && t > 8.6) { settledSent = true; document.documentElement.classList.add('settled'); }
      const p = filmP;
      if (p > .03) requestEncounter();
      const wantEnc = p >= FILM.cross && E.ready;
      if (wantEnc && !E.active) enterEncounter(); else if (!wantEnc && E.active) leaveEncounter();
      const tl = timeline(t);
      const fr = framing(W, H); let F = fr.F;
      const w2 = 2 * Math.PI / 10, m = Math.min(W, H);
      const d = dofp.u;
      let flash = 0;
      if (p >= FILM.cross && !E.ready) flash = 1;   // 第二个模型还没读完：停在白里
      let starC, starR, starI, blurAll;
      if (!E.active) {
        // 主视觉；滚动开始后镜头往星星里推，最后一下白
        const dive = ease((p - FILM.dive0) / (FILM.cross - FILM.dive0));
        const scx = W / 2 + .012 * m * Math.sin(w2 * t + .6), scy = (W / H < 0.75 ? H * EYE_LINE_P : H * EYE_LINE_L) + .018 * m * Math.sin(2 * w2 * t + 1.3);
        const Z = 1 + 2.4 * dive * dive;
        function head(c, eye, sgn, rot) {
          let z = [c.z[0] * F, c.z[1] * F], tt = [c.t[0] * F + fr.OX, c.t[1] * F + fr.OY];
          const piv = [z[0] * eye[0] - z[1] * eye[1] + tt[0], z[0] * eye[1] + z[1] * eye[0] + tt[1]];
          const ang = rot * tl.lean * Math.PI / 180, rz = [Math.cos(ang), Math.sin(ang)];
          z = cmulC(z, rz); const dd = cmulC([tt[0] - piv[0], tt[1] - piv[1]], rz); tt = [piv[0] + dd[0] + sgn * 70 * F * tl.lean, piv[1] + dd[1] + 18 * F * tl.lean];
          const zb = tl.push * (1 + .004 * Math.sin(2 * Math.PI * t / 3.3 + 1)), C = [W / 2, W / H < 0.75 ? H * EYE_LINE_P : H * EYE_LINE_L];   // 慢推以眼睛那条线为中心
          const sh = [camNoise(t, 1) * 1.6 * F, camNoise(t, 2) * 1.6 * F];
          tt = [(tt[0] - C[0]) * zb + C[0] + sh[0], (tt[1] - C[1]) * zb + C[1] + sh[1]];
          return { z: [z[0] * zb * Z, z[1] * zb * Z], t: [(tt[0] - scx) * Z + scx, (tt[1] - scy) * Z + scy] };
        }
        const hl = head(Lc, EYES[0], -1, -2.5), hr = head(Rc, EYES[1], 1, 2.5);
        const u = compose.u; u.res.value.set(W, H);
        u.lZi.value.set(...cinv(hl.z)); u.lT.value.set(...hl.t); u.rZi.value.set(...cinv(hr.z)); u.rT.value.set(...hr.t);
        u.lOpen.value = tl.oL; u.rOpen.value = tl.oR;
        // 头发：弹簧骨骼每帧算，加一点风；表情和视线照旧
        V.wind(t, 1); V.setExpr(1 - tl.oL); V.vrm.update(reduced ? 0 : dt);
        const cl = liveCrop(hl), cr = liveCrop(hr);
        u.lCrop.value.set(...cl); u.rCrop.value.set(...cr);
        u.lLive.value = renderFace('L', cl, 1 - tl.oL);
        u.rLive.value = renderFace('R', cr, 1 - tl.oR);
        u.rimD.value.set(7.5 / cr[2], 7.5 / cr[3]);
        const kL = live.L.width / (cl[2] * Math.hypot(...hl.z)), kR = live.R.width / (cr[2] * Math.hypot(...hr.z));
        [u.lIr.value, u.lIrS.value, u.lIr8.value, u.lIr30.value] = irisBlur('L', 8 * F * Z * kL, 30 * F * Z * kL);
        [u.rIr.value, u.rIrS.value, u.rIr8.value, u.rIr30.value] = irisBlur('R', 8 * F * Z * kR, 30 * F * Z * kR);
        // 光晕：发光那张脸的 alpha × 切缝，按画面倍率换算成渲染纹理里的像素
        const zA = Math.hypot(...hr.z), k = live.R.width / (cr[2] * zA);
        const AC = Rc.auxCrop || Rc.crop, map = new THREE.Vector4((cr[0] - AC[0]) / AC[2], (cr[1] - AC[1]) / AC[3], cr[2] / AC[2], cr[3] / AC[3]);
        [u.g1T.value, u.g2T.value] = glow(live.R, true, map, 10 * F * Z * k, 50 * F * Z * k);
        run(compose, RT.A);
        const eyeL = [hl.z[0] * EYES[0][0] - hl.z[1] * EYES[0][1] + hl.t[0], hl.z[0] * EYES[0][1] + hl.z[1] * EYES[0][0] + hl.t[1]];
        const eyeR = [hr.z[0] * EYES[1][0] - hr.z[1] * EYES[1][1] + hr.t[0], hr.z[0] * EYES[1][1] + hr.z[1] * EYES[1][0] + hr.t[1]];
        d.eyeL.value.set(...eyeL); d.eyeR.value.set(...eyeR); d.fr0.value = 170 * F * Z; d.fr1.value = 520 * F * Z; d.F.value = F;
        starC = [scx, scy]; starR = (W / H < 0.75 ? .10 * W : .115 * W) * Math.min(1, tl.starI * 1.4) * (1 + 1.8 * dive * dive); starI = tl.starI;
        blurAll = Math.max(tl.blurAll, dive * .55);
        d.dof.value = P.dof * tl.breath;
        F = F * Z;
      } else {
        const r = renderEncounter(t, dt, p);
        d.eyeL.value.set(...r.focus.slice(0, 2)); d.eyeR.value.set(...r.focus.slice(0, 2));
        d.fr0.value = r.figPx * .32; d.fr1.value = r.figPx * .9; d.F.value = 1; d.dof.value = 1.1;
        starC = r.starC; starR = r.starR; starI = r.starI; blurAll = 0;
        F = Math.max(.6, r.figPx / 900);
      }
      downTo(RT.A, RT.A2); blurIn(RT.A2, RT.A2b, 2.0 * F);
      downTo(RT.A2, RT.A4); blurIn(RT.A4, RT.A4b, 2.75 * F);
      downTo(RT.A4, RT.A8); blurIn(RT.A8, RT.A8b, 3.5 * F);
      // 星碎晶体
      SP.cx = starC[0]; SP.cy = starC[1]; SP.r = Math.max(8, starR); SP.on = starI > .2; starPhysics(dt);
      const shardsOn = !reduced && !E.active && SP.on && p < .05;
      const gone = shardPhysics(dt, now, shardsOn);
      star.mesh.rotation.set(Math.sin(t * w2 * 2) * .22 + SP.ax, t * w2 + SP.ay, Math.sin(t * w2 + 1) * .14);
      star.mesh.scale.setScalar((1 + .14 * SP.kick * Math.cos(SP.kick * 14)) * (1 - .1 * gone)); star.mesh.updateMatrixWorld();   // 被吸走一些就小一点点
      star.uniforms.mm.value.copy(star.mesh.matrixWorld); star.uniforms.time.value = t;
      renderer.setRenderTarget(starRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(star.scene, star.cam);
      d.res.value.set(W, H); d.A.value = RT.A.texture; d.A2.value = RT.A2.texture; d.A4.value = RT.A4.texture; d.A8.value = RT.A8.texture; d.star.value = starRT.texture;
      d.blurAll.value = blurAll;
      d.starRect.value.set(starC[0] + SP.ox, starC[1] + SP.oy, starR * 5 * (1 + .5 * SP.kick), starR * 512 / 220); d.starI.value = starI * (1 + .9 * SP.kick); d.time.value = t;
      run(dofp, RT.C);
      parts.m.uniforms.time.value = t; parts.m.uniforms.res.value.set(W, H); parts.m.uniforms.F.value = Math.min(F, 2.2); parts.m.uniforms.amount.value = E.active ? .8 : tl.parts;
      renderer.setRenderTarget(RT.C); renderer.render(parts.scene, quadCam);
      drawShards(F, t, shardsOn || gone > 0); renderer.render(shards.scene, quadCam);
      downTo(RT.C, RT.C2); downTo(RT.C2, RT.C4); blurIn(RT.C4, RT.C4b, 4.5 * F);
      downTo(RT.C4, RT.C8); downTo(RT.C8, RT.C16); blurIn(RT.C16, RT.C16b, 4.4 * F);
      const g = grade.u; g.res.value.set(W, H); g.C.value = RT.C.texture; g.C4.value = RT.C4.texture; g.C16.value = RT.C16.texture; g.time.value = t; g.frame.value = frame++ % 1000;
      g.flash.value = flash;
      // 光斑：进入前从星星长大（.13→.20），进入后从两只手中间破开（.20→.27）
      const diag = Math.hypot(W, H) * 1.35;
      if (p > .13 && p < FILM.cross) { g.flashIn.value = 1; g.flashR.value = diag * Math.pow(clamp01((p - .13) / (FILM.cross - .13)), 2.6); g.flashC.value.set(starC[0], starC[1]); }
      else if (p >= FILM.cross && p < .27 && E.active) { g.flashIn.value = 0; g.flashR.value = Math.max(1, diag * Math.pow(clamp01((p - FILM.cross) / .07), 1.3)); g.flashC.value.set(starC[0], starC[1]); }
      else g.flashR.value = 0;
      run(grade, null);
      requestAnimationFrame(tick);
    }
    canvas.classList.add('ready'); document.documentElement.classList.add('scene-ready');
    requestAnimationFrame(tick);
  }
})();
