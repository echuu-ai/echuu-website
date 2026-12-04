// Galatea 博客的访问统计（GA4，和官网同一个媒体资源、同一套设置）。事件清单见 galatea/ANALYTICS.md。
// - 只在正式域名 https://www.echuu.ai 上加载 gtag.js；本地和预览站只把事件记到 window.__galateaEvents（加 ?ga_debug=1 时同时打印到控制台）。
// - 浏览器开了「请勿追踪」（DNT）或全局隐私控制（GPC）时什么都不发。
// - 和官网一样：广告相关全部关闭；欧洲经济区、英国、瑞士默认不写分析 Cookie（Consent Mode，只发无 Cookie 的匿名请求）。
// - 不发任何个人信息：地址只带路径和合法的 UTM，来源只带域名，UTM 值只收短的渠道标识（和主产品 entryAttribution 同一规则）。
// - 3D 展示区的事件靠 showcase.js 发的 galatea:showcase 事件和页面上的 data 属性，不改展示区的内部逻辑。
(function () {
  'use strict';
  /** GA4 衡量 ID：公开标识，不是密钥（官网构建用 VITE_GA_MEASUREMENT_ID 注入的同一个值） */
  const MEASUREMENT_ID = 'G-8XQQQ40X3C';
  const PROD_ORIGIN = 'https://www.echuu.ai';
  const EEA_UK_CH = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'LV', 'LI', 'LT', 'LU', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'GB', 'CH'];
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const UTM_STORE = 'galatea_utm';

  const search = new URLSearchParams(location.search);
  const debug = search.get('ga_debug') === '1';
  const live = location.origin === PROD_ORIGIN;
  const dnt = navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1' || navigator.globalPrivacyControl === true;
  const m = location.pathname.match(/\/galatea\/(en|ja|ko)\//);
  const locale = m ? m[1] : 'zh';
  const log = (window.__galateaEvents = window.__galateaEvents || []);

  // ---------- UTM：落地时读，存到本次会话（sessionStorage），换语言、刷新后仍然带着 ----------
  function cleanUtm(params) {
    const out = {};
    for (const k of UTM_KEYS) {
      const v = (params.get(k) || '').trim().toLowerCase();
      if (/^[a-z0-9][a-z0-9_.-]{0,39}$/.test(v)) out[k] = v;   // 带空格、网址、邮箱这类的值整项丢掉
    }
    return out;
  }
  const landingUtm = cleanUtm(search);
  let utm = {};
  try {
    if (Object.keys(landingUtm).length) sessionStorage.setItem(UTM_STORE, JSON.stringify(landingUtm));
    utm = JSON.parse(sessionStorage.getItem(UTM_STORE) || '{}') || {};
  } catch { utm = landingUtm; }

  // 地址只留路径 + 合法 UTM（GA 靠它把这次会话归到对应渠道）；所有事件都用它，不带其他查询参数
  const loc = new URL(location.origin + location.pathname);
  for (const [k, v] of Object.entries(landingUtm)) loc.searchParams.set(k, v);
  const pageLocation = loc.href;

  // ---------- 发送 ----------
  let gtag = null;
  if (live && !dnt) {
    window.dataLayer = window.dataLayer || [];
    gtag = window.gtag = function () { window.dataLayer.push(arguments); };   // gtag.js 要的是 arguments 本身
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', region: EEA_UK_CH });
    gtag('js', new Date());
    gtag('config', MEASUREMENT_ID, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: pageLocation, content_group: 'galatea_blog',
      page_referrer: document.referrer ? safeOrigin(document.referrer) : '',
      ...(debug ? { debug_mode: true } : {}),
    });
    const load = () => { const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`; document.head.appendChild(s); };
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(load, { timeout: 4000 }) : setTimeout(load, 2000));
    if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
  }
  function safeOrigin(u) { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.origin : ''; } catch { return ''; } }

  function track(name, params) {
    const clean = { locale };
    for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null && v !== '') clean[k] = v;
    if (dnt) return;
    log.push({ name, params: clean, t: Math.round(performance.now()) });
    if (debug || !live) console.debug('[galatea analytics]', name, clean);
    if (gtag) gtag('event', name, clean);
  }
  window.galateaTrack = track;

  // ---------- 页面浏览：带语言和 UTM ----------
  track('page_view', { page_location: pageLocation, page_path: location.pathname, page_title: document.title, ...utm });

  // ---------- 滚动深度 25 / 50 / 75 / 100 ----------
  const depthSent = new Set();
  let scrollRaf = 0;
  function checkDepth() {
    scrollRaf = 0;
    const doc = document.documentElement, max = doc.scrollHeight - innerHeight;
    const pct = max <= 0 ? 100 : (scrollY / max) * 100;
    for (const p of [25, 50, 75, 100]) if (pct >= (p === 100 ? 98 : p) && !depthSent.has(p)) { depthSent.add(p); track('scroll_depth', { percent: p }); }
  }
  addEventListener('scroll', () => { if (!scrollRaf) scrollRaf = requestAnimationFrame(checkDepth); }, { passive: true });

  // ---------- 读到某一节：正文的介绍、各个 h2（含作者笔记）进入视口上方 70% 时记一次 ----------
  const sections = [document.getElementById('intro'), ...document.querySelectorAll('main h2[id]')].filter(Boolean);
  if ('IntersectionObserver' in window) {
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || seen.has(e.target.id)) continue;
        seen.add(e.target.id); io.unobserve(e.target);
        track('section_view', { section_id: e.target.id.replace(/-h$/, ''), section_index: sections.indexOf(e.target) + 1 });
      }
    }, { rootMargin: '0px 0px -30% 0px' });
    sections.forEach((s) => io.observe(s));
    // 常见问题是一直展开的列表，没有「点开」这个动作：每个问题读到时记一次
    const faqs = [...document.querySelectorAll('.faq dt')], faqSeen = new Set();
    const fio = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || faqSeen.has(e.target)) continue;
        faqSeen.add(e.target); fio.unobserve(e.target);
        track('faq_view', { question_index: faqs.indexOf(e.target) + 1 });
      }
    }, { rootMargin: '0px 0px -30% 0px' });
    faqs.forEach((q) => fio.observe(q));
  }

  // ---------- 点击：目录、换语言、去产品的入口、其他外链 ----------
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.closest('.toc')) {
      const id = (a.getAttribute('href').split('#')[1] || '');
      track('toc_click', { section_id: id, position: [...a.closest('.toc').querySelectorAll('a')].indexOf(a) + 1 });
      return;
    }
    if (a.closest('.langs')) {
      const to = a.getAttribute('hreflang') || '';
      const toLoc = /^ja/.test(to) ? 'ja' : /^ko/.test(to) ? 'ko' : /^en/.test(to) ? 'en' : 'zh';
      if (toLoc !== locale) track('language_switch', { from_locale: locale, to_locale: toLoc });
      return;
    }
    if (a.dataset.cta) { track('outbound_click', { kind: 'product', id: a.dataset.cta, link_domain: a.hostname, ...utm }); return; }
    if (a.hostname && a.hostname !== location.hostname) track('outbound_click', { kind: 'link', id: a.hostname, link_domain: a.hostname });
  }, true);

  // ---------- 「会动的 TA」展示区 ----------
  const dlg = document.getElementById('cast-detail');
  const figs = [...document.querySelectorAll('.cast-fig[data-model]')];
  if (!dlg || !figs.length) return;
  const openFig = () => figs.find((f) => f.getAttribute('aria-expanded') === 'true');
  let openedAt = 0, openModel = '', closeHow = '';

  // 悬停：鼠标停在一个角色上满 600ms 才算，每个角色每次访问只记一次
  const hovered = new Set();
  figs.forEach((f, i) => {
    let timer = 0;
    f.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || hovered.has(f.dataset.model)) return;
      timer = setTimeout(() => { hovered.add(f.dataset.model); track('showcase_hover', { model_id: f.dataset.model, index: i + 1 }); }, 600);
    });
    f.addEventListener('pointerleave', () => clearTimeout(timer));
  });

  // 捕获阶段先看一眼状态（showcase.js 的处理在目标阶段，晚于这里）
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('.cast-fig[data-model], .sc-motion, .cd-prev, .cd-next, .cd-close');
    if (!t) return;
    if (t.matches('.cast-fig')) {
      if (!dlg.hidden && openFig() === t) { closeHow = 'toggle'; return; }   // 再点同一个人 = 收起
      track('showcase_open', { model_id: t.dataset.model, index: figs.indexOf(t) + 1, from: dlg.hidden ? 'closed' : 'switch' });
      if (dlg.hidden) openedAt = performance.now();
      openModel = t.dataset.model;
    } else if (t.matches('.sc-motion')) {
      track('showcase_motion', { motion: t.dataset.motion, model_id: openModel });
    } else if (t.matches('.cd-close')) {
      closeHow = 'button';
    } else {
      nav(t.matches('.cd-next') ? 'next' : 'prev', 'button');
    }
  }, true);
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeHow = 'escape';
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest('.sc-motions')) nav(e.key === 'ArrowRight' ? 'next' : 'prev', 'key');
  }, true);
  function nav(direction, method) {
    const cur = figs.indexOf(openFig());
    const to = figs[(cur + (direction === 'next' ? 1 : -1) + figs.length) % figs.length];
    track('showcase_nav', { direction, method, from_model_id: openModel, model_id: to && to.dataset.model });
    if (to) openModel = to.dataset.model;
  }
  // 收起：不管是关闭按钮、Esc 还是再点一次，最后都是 #cast-detail 变成 hidden
  new MutationObserver(() => {
    if (!dlg.hidden || !openedAt) return;
    track('showcase_close', { model_id: openModel, method: closeHow || 'other', open_ms: Math.round(performance.now() - openedAt) });
    openedAt = 0; closeHow = '';
  }).observe(dlg, { attributes: true, attributeFilter: ['hidden'] });
  // 模型加载结果（showcase.js 在 show() 里发）
  addEventListener('galatea:showcase', (e) => {
    const d = e.detail || {};
    if (d.type === 'model_load') track('showcase_model_load', { model_id: d.model, status: d.ok ? 'success' : 'error', load_ms: d.ms, cached: d.cached ? 1 : 0, error: d.ok ? undefined : String(d.error || '').slice(0, 80) });
  });
})();
