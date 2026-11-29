# Galatea 发布页

线上地址：https://www.echuu.ai/galatea （中文）、`/website/galatea/en/`、`/ja/`、`/ko/`。

这个目录是发布页的源文件。`public/website/galatea/` 下的 HTML 是构建出来的，不要直接改。

## 想在页面里加自己的内容（作者笔记）

在 `galatea/notes/` 下新建一个以自己名字命名的文件，比如 `shadow.zh.md`。构建时它会变成正文里的一节，放在「常见问题」前面，目录和编号自动更新。文件为空或不存在时，这一节不出现。

```markdown
---
title: Galatea 是怎么做出一个角色的
author: Shadow（Galatea 算法工程师）
---
第一段正文。可以用 **粗体**、`代码`、[链接](https://example.com)。

## 小标题

- 列表一
- 列表二

> 一句想单独强调的话

![图片说明](assets/pipeline.jpg)
```

- **写法**：支持 `## 小标题`、段落、`- 列表`、`> 引用`、图片、粗体、行内代码、链接。不支持表格和代码块；需要的话告诉 Cory。
- **图片**：放在 `galatea/notes/assets/`，正文里写 `assets/文件名`。请先压缩：宽 1600px 以内，JPG/WebP，单张最好不超过 500 KB。
- **其它语言**：同名写 `shadow.en.md`、`shadow.ja.md`、`shadow.ko.md`。缺哪种语言，那个版本先显示中文（并标成中文），构建时会提示。
- **文风**：和正文一致，写给普通读者看：一句话讲一件事，少用术语；数字要有出处。

## 构建和预览

在仓库根目录：

```bash
python3 galatea/build.py
```

```bash
python3 -m http.server 5394 --directory public
```

然后打开 http://localhost:5394/website/galatea/ 。构建会输出每种语言有几篇作者笔记、有没有没翻译的文字。

## 上线

改完把 `galatea/` 和 `public/website/galatea/` 一起提交，推到 `dev` 分支，Vercel 会自动部署到 www.echuu.ai。建议开一个 PR 给 Cory 看一眼再合并。

## 目录里其它文件

| 文件 | 作用 |
|---|---|
| `galatea.src.html` | 页面模板（中文原文、样式、滚动脚本） |
| `i18n.py` | 英文 / 日文 / 韩文翻译，key 是中文原文 |
| `build.py` | 生成四种语言的页面，拷贝脚本和笔记图片 |
| `galatea-vrm.js` | 开场的实时 VRM 渲染（双人主视觉 → 相遇场景 → 四步） |
| `showcase.js` | 「会动的 TA」：内测模型的 3D 展示 |
| `slim_vrm.py` | 把结果库的 VRM 压到网页用的大小（只重编码贴图） |
| `font.b64` | 标题字体，构建时内嵌进页面 |

展示用的模型目前放在 `public/website/galatea/assets/models/`（gzip，每个约 12 MB）。以后迁到 S3，只要改 `galatea.src.html` 里 `#showcase` 的 `data-model-base`。
