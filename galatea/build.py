# Galatea 发布页的构建脚本。在仓库根目录运行：python3 galatea/build.py
#   → public/website/galatea/index.html（中文）与 en/ ja/ ko/index.html，资源共用 public/website/galatea/assets
#   → 同时把 galatea-vrm.js、showcase.js 和 notes/assets 里的图拷进 public
# 作者笔记：notes/<作者>.zh.md（可选 .en/.ja/.ko.md），有内容就作为一节插在「常见问题」前面，没有就不出现。
import re, sys, os, shutil, html as _html
from i18n import T, META

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'galatea.src.html')).read().replace('{{FONT}}', open(os.path.join(HERE, 'font.b64')).read().strip())
LOCS = ['zh', 'en', 'ja', 'ko']
IDX = {'en': 0, 'ja': 1, 'ko': 2}
ORIGIN = 'https://www.echuu.ai'
path = lambda loc: '/website/galatea/' if loc == 'zh' else f'/website/galatea/{loc}/'
LABEL = {'zh': '中文', 'en': 'EN', 'ja': '日本語', 'ko': '한국어'}
HEAD_OLD = '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>Galatea 发布</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
assert HEAD_OLD in src

def esc(s): return s.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')

def translate(html, loc):
    if loc == 'zh': return html, []
    i = IDX[loc]; missing = []
    head, rest = html.split('</style>', 1)
    def node(m):
        t = m.group(2)
        if t in T: return f'>{m.group(1)}{T[t][i]}{m.group(3)}<'
        if re.search(r'[一-鿿]', t): missing.append(t)
        return m.group(0)
    rest = re.sub(r'>(\s*)([^<>]*?\S)(\s*)<', node, rest)
    rest = re.sub(r'(alt|aria-label)="([^"]+)"', lambda m: f'{m.group(1)}="{esc(T[m.group(2)][i])}"' if m.group(2) in T else m.group(0), rest)
    rest = rest.replace('<blockquote class="quote">', '<blockquote class="quote" lang="zh-CN">')
    fam = {'ja': 'Noto+Serif+JP', 'ko': 'Noto+Serif+KR'}.get(loc)
    if fam:   # 日文、韩文用各自的字形，引文仍走中文字体
        head = head.replace('family=Noto+Serif+SC:wght@400;600', f'family={fam}:wght@400;600&family=Noto+Serif+SC:wght@400;600')
        name = fam.replace('+', ' ')
        head = head.replace('--f-serif: "Noto Serif SC"', f'--f-serif: "{name}", "Noto Serif SC"').replace('--f-title: "Galatea Title", "Noto Serif SC"', f'--f-title: "Galatea Title", "{name}", "Noto Serif SC"')
        head = head.replace('</style>', '') + f'\n.quote p {{ font-family: "Noto Serif SC", "Songti SC", serif; }}\n'
    return head + '</style>' + rest, missing

# ---------- 作者笔记：极简 Markdown（## 小标题、段落、**粗体**、`代码`、[链接](url)、![图](assets/x.jpg)、- 列表、> 引用）----------
NOTES_DIR = os.path.join(HERE, 'notes')
NOTE_TITLE = {'zh': '作者笔记', 'en': 'Notes from the team', 'ja': 'チームのノート', 'ko': '팀의 노트'}

def _inline(t):
    t = _html.escape(t, quote=False)
    t = re.sub(r'!\[([^\]]*)\]\(([^)\s]+)\)', lambda m: f'<img src="{_note_src(m.group(2))}" alt="{m.group(1)}" loading="lazy">', t)
    t = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', r'<a href="\2">\1</a>', t)
    t = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'`([^`]+)`', r'<code>\1</code>', t)
    return t

def _note_src(src):   # notes/assets/x.jpg → 发布后的 assets/notes/x.jpg
    return 'assets/notes/' + src.split('assets/', 1)[1] if src.startswith(('assets/', './assets/')) else src

def _markdown(md):
    out, para, items = [], [], []
    def flush():
        if para: out.append(f'<p>{_inline(" ".join(para))}</p>'); para.clear()
        if items: out.append('<ul class="notes-list">' + ''.join(f'<li>{_inline(i)}</li>' for i in items) + '</ul>'); items.clear()
    for line in md.splitlines():
        l = line.strip()
        if not l: flush(); continue
        if l.startswith('### ') or l.startswith('## '): flush(); out.append(f'<h3 class="notes-h">{_inline(l.lstrip("#").strip())}</h3>'); continue
        if l.startswith('- '): para and flush(); items.append(l[2:]); continue
        if l.startswith('> '): flush(); out.append(f'<blockquote class="quote"><p>{_inline(l[2:])}</p></blockquote>'); continue
        m = re.fullmatch(r'!\[([^\]]*)\]\(([^)\s]+)\)', l)
        if m: flush(); out.append(f'<figure><img src="{_note_src(m.group(2))}" alt="{_html.escape(m.group(1))}" loading="lazy"></figure>'); continue
        items and flush(); para.append(l)
    flush()
    return '\n'.join(out)

def _front(md):   # 文件开头可写 ---\ntitle: …\nauthor: …\n---
    meta = {}
    if md.startswith('---'):
        head, _, md = md[3:].partition('\n---')
        for line in head.strip().splitlines():
            k, _, v = line.partition(':'); meta[k.strip()] = v.strip()
    return meta, md.strip()

def notes_for(loc):
    if not os.path.isdir(NOTES_DIR): return []
    out = []
    for f in sorted(os.listdir(NOTES_DIR)):
        m = re.fullmatch(r'([\w-]+)\.zh\.md', f)
        if not m: continue
        name = m.group(1)
        path_loc = os.path.join(NOTES_DIR, f'{name}.{loc}.md')
        use = path_loc if os.path.exists(path_loc) else os.path.join(NOTES_DIR, f)
        meta, body = _front(open(use).read())
        if not body: continue
        out.append({'id': f'notes-{name}', 'title': meta.get('title') or NOTE_TITLE[loc], 'author': meta.get('author', ''),
                    'html': _markdown(body), 'fallback': use.endswith('.zh.md') and loc != 'zh'})
    return out

def insert_notes(html, loc):
    notes = notes_for(loc)
    if not notes: return html
    blocks, toc = [], []
    for n in notes:
        lang = ' lang="zh-CN"' if n['fallback'] else ''
        by = f'<p class="byline">{_html.escape(n["author"])}</p>' if n['author'] else ''
        blocks.append(f'<section class="notes" id="{n["id"]}"{lang}>\n<h2 id="{n["id"]}-h"><span class="k">(0)</span>{_html.escape(n["title"])}</h2>\n{by}\n{n["html"]}\n</section>')
        toc.append(f'<li><a href="#{n["id"]}"><span class="n">(0)</span><span class="t">{_html.escape(n["title"])}</span></a></li>')
    html = html.replace('    <h2 id="faq">', '\n'.join(blocks) + '\n\n    <h2 id="faq">', 1)
    html = html.replace('      <li><a href="#faq">', '\n'.join(toc) + '\n      <li><a href="#faq">', 1)
    # 重新编号：目录和小标题里的 (1)(2)…
    for cls in ('n', 'k'):   # 从原来的第一个编号接着数（正文第一节「介绍」没有小标题，所以小标题从 (2) 开始）
        first = re.search(rf'<span class="{cls}">\((\d+)\)</span>', src)
        i = iter(range(int(first.group(1)) if first else 1, 100))
        html = re.sub(rf'<span class="{cls}">\(\d+\)</span>', lambda _: f'<span class="{cls}">({next(i)})</span>', html)
    return html

def page(loc):
    m = META[loc]
    html, missing = translate(src, loc)
    html = insert_notes(html, loc)
    alts = '\n'.join(f'<link rel="alternate" hreflang="{META[l]["lang"]}" href="{ORIGIN}{path(l)}">' for l in LOCS) + f'\n<link rel="alternate" hreflang="x-default" href="{ORIGIN}{path("zh")}">'
    head = f'''<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<base href="/website/galatea/">
<title>{m["title"]}</title>
<meta name="description" content="{esc(m["desc"])}">
<link rel="canonical" href="{ORIGIN}{path(loc)}">
{alts}
<meta property="og:type" content="article">
<meta property="og:locale" content="{m["locale"]}">
<meta property="og:title" content="{esc(m["og"])}">
<meta property="og:description" content="{esc(m["desc"])}">
<meta property="og:image" content="{ORIGIN}/website/galatea/assets/key-16x9.jpg">
<meta property="og:url" content="{ORIGIN}{path(loc)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.png">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0b1226">
'''
    html = html.replace(HEAD_OLD, head)
    langs = ''.join(f'<a href="{path(l)}" hreflang="{META[l]["lang"]}" lang="{META[l]["lang"]}"' + (' aria-current="page"' if l == loc else '') + f'>{LABEL[l]}</a>' for l in LOCS)
    html = html.replace('{{LANGS}}', langs)
    # 去产品的入口（data-cta）带上 UTM，产品那边能认出是博客带来的；utm_content 是入口的名字（事件清单见 ANALYTICS.md）
    def utm(mm):
        url, cta = mm.group(1), mm.group(2)
        q = f'utm_source=blog&amp;utm_medium=galatea&amp;utm_campaign=galatea_launch&amp;utm_content={cta}'
        return f'href="{url}{"&amp;" if "?" in url else "?"}{q}" data-cta="{cta}"'
    html = re.sub(r'href="(https://[^"]*echuu\.live[^"]*)" data-cta="([\w-]+)"', utm, html)
    # <base> 指向共用资源目录，目录里的锚点要写成本页完整路径，不然会跳到中文页
    html = re.sub(r'href="#([\w-]+)"', lambda mm: f'href="{path(loc)}#{mm.group(1)}"', html)
    return f'<!doctype html>\n<html lang="{m["lang"]}">\n' + html, missing

if __name__ == '__main__':
    site = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(HERE)   # 默认：本仓库根目录
    out = os.path.join(site, 'public', 'website', 'galatea')
    for f in ('galatea-vrm.js', 'showcase.js', 'analytics.js'): shutil.copy(os.path.join(HERE, f), os.path.join(out, f))
    na = os.path.join(NOTES_DIR, 'assets')
    if os.path.isdir(na) and any(not x.startswith('.') for x in os.listdir(na)):
        shutil.copytree(na, os.path.join(out, 'assets', 'notes'), dirs_exist_ok=True, ignore=shutil.ignore_patterns('.*'))
    for loc in LOCS:
        html, missing = page(loc)
        d = os.path.join(site, 'public', path(loc).strip('/'))
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w').write(html)
        notes = notes_for(loc)
        print(f'{loc}: {len(notes)} 篇作者笔记' + (f'（{sum(n["fallback"] for n in notes)} 篇没有 {loc} 版本，先用中文）' if loc != 'zh' and notes else '')
              + (f'；未翻译：{[m for m in missing if not re.search("流泪|星碎上|尘埃|yeule", m)]}' if [m for m in missing if not re.search('流泪|星碎上|尘埃|yeule', m)] else ''))
