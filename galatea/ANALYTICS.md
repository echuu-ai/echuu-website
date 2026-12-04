# Galatea 博客埋点

代码：`galatea/analytics.js`（`build.py` 拷到 `public/website/galatea/`）。发到官网同一个 GA4 媒体资源 `G-8XQQQ40X3C`，设置和官网 `src/website/lib/googleAnalytics.ts` 一致：

- 只在 `https://www.echuu.ai` 上加载 gtag.js。本地和预览站不发请求，事件记在 `window.__galateaEvents`，控制台用 `console.debug` 打印。
- 广告信号和广告个性化都关闭。欧洲经济区、英国、瑞士默认 `analytics_storage: denied`（Consent Mode：不写 Cookie，只发匿名请求）。
- 浏览器开了 Do Not Track 或 GPC 时，什么都不发。官网没有做这一层，博客多做了一步。
- 不发个人信息。`page_location` 只带路径和合法的 UTM，`page_referrer` 只带来源域名。UTM 的值只收小写短标识（`[a-z0-9][a-z0-9_.-]{0,39}`，和主产品 `entryAttribution` 同一规则），带空格、网址或邮箱的整项丢弃。
- 所有事件都带 `content_group=galatea_blog`、`locale`（zh / en / ja / ko），`page_location` 都是清洗后的地址。GA 媒体资源自带的「增强型衡量」还会自动发 `click`（外链）、`scroll` 等事件，和这里的事件并存。
- 正式站加 `?ga_debug=1` 会打开 GA4 DebugView（`debug_mode`）。

## UTM

- **进来的**：落地时读 `utm_source / medium / campaign / content / term`，清洗后存进 `sessionStorage.galatea_utm`，本次会话内一直有效（刷新、换语言都在）。存下的 UTM 带在 `page_view` 和去产品的 `outbound_click` 上。
- **出去的**：`build.py` 给带 `data-cta` 的 echuu.live 链接加上 `utm_source=blog&utm_medium=galatea&utm_campaign=galatea_launch&utm_content=<cta id>`。主产品的 `entryAttribution` 目前只记 source / medium / campaign，不记 `utm_content`。
- 新增去产品的入口：在链接上写 `data-cta="<id>"`（snake_case），重新构建即可。

## 事件

| 事件 | 触发 | 参数 |
|---|---|---|
| `page_view` | 每次加载 | `page_location`, `page_path`, `page_title`, `locale`, `utm_*` |
| `scroll_depth` | 滚到 25 / 50 / 75 / 100%（100 按 98% 算），每档一次 | `percent` |
| `section_view` | 介绍段或某个 h2 进入视口上部 70%，每节一次 | `section_id`（intro / flow / cases / shard / faq / start / notes-*）, `section_index` |
| `toc_click` | 点目录 | `section_id`, `position` |
| `faq_view` | 常见问题的某一问进入视口（FAQ 一直是展开的，没有「点开」这个动作） | `question_index`（1 起） |
| `outbound_click` | 点去产品的入口（沿用官网事件名） | `kind=product`, `id`（header_logo / start_open_galatea）, `link_domain`, `utm_*` |
| `outbound_click` | 点其他外链 | `kind=link`, `id`（域名）, `link_domain` |
| `language_switch` | 点另一种语言 | `from_locale`, `to_locale` |
| `showcase_hover` | 鼠标在一个角色上停满 600ms，每个角色每次访问只记一次 | `model_id`, `index` |
| `showcase_open` | 点角色打开细节，或换成另一个角色 | `model_id`, `index`, `from`（closed / switch） |
| `showcase_nav` | 上一个 / 下一个（按钮或左右方向键） | `direction`（prev / next）, `method`（button / key）, `from_model_id`, `model_id` |
| `showcase_motion` | 点动作按钮 | `motion`（idle / wave / talk / sing / dance）, `model_id` |
| `showcase_close` | 细节面板收起 | `model_id`, `method`（button / escape / toggle / other）, `open_ms` |
| `showcase_model_load` | 3D 模型加载完成或失败（showcase.js 发出 `galatea:showcase` 事件） | `model_id`, `status`（success / error）, `load_ms`, `cached`（0/1）, `error` |

GA4 里要按这些自定义参数出报表，需要先在「管理 → 自定义定义」里把参数注册成事件维度（如 `model_id`、`motion`、`section_id`、`id`、`locale`），注册前的数据不会回填。

## 本地验证

```bash
python3 galatea/build.py
cd public && python3 -m http.server 8000
```

打开 `http://localhost:8000/website/galatea/?utm_source=test&ga_debug=1`，操作一遍后在控制台看 `window.__galateaEvents`。
