<div align="center">

<img alt="RyuChan Logo" src="public/logo.png" width="240px">

# RyuChan

🌸 轻盈、优雅、纯净 —— 基于 Astro 5 的静态博客模板
<br>支持浏览器在线写作与可视化配置，无需本地开发环境即可维护整站

[![license](https://badgen.net/github/license/kobaridev/RyuChan)](https://github.com/kobaridev/RyuChan/blob/main/LICENSE)
[![release](https://badgen.net/github/release/kobaridev/RyuChan)](https://github.com/kobaridev/RyuChan/releases)

**[🖥️ 在线演示 demo.131714.xyz](https://demo.131714.xyz)** · **[作者站点 hub.131714.xyz](https://hub.131714.xyz)**

</div>

## ✨ 特性一览

- **🖊️ 浏览器在线编辑**：写作、站点配置、友链、项目、导航、相册、关于页都能在网页里改，导入 GitHub App 私钥（.pem）后直接提交到仓库，推送即部署
- **🧭 多布局导航**：左侧栏 / 右侧栏 / 顶部胶囊 / 底部 Dock 四种位置，访客可在「外观」面板即时切换，选择存浏览器本地
- **📰 四种文章布局**：杂志网格 / 杂志列表 / 网格 / 列表，分类、标签、归档页与首页统一
- **🎨 35 个主题**：基于 daisyUI 的完整主题色板（四色点预览、滑动选择），明暗模式与代码高亮主题（Shiki）跟随切换
- **🖼️ 相册**：时间轴 / 瀑布流 / 摄影墙 / 散落四种视图，年份筛选、正倒序、灯箱、在线上传与编辑；浏览器端生成缩略图，大图相册也不卡不崩
- **🎵 音乐**：Meting API 歌单（网易云 / QQ 音乐）+ 自定义歌单，全局迷你播放器 + 全屏逐字歌词，切页不断播
- **🔍 全文搜索**：Pagefind 静态索引，零后端
- **📡 RSS / Sitemap / SEO**：全文 RSS（浏览器打开是美化订阅页，阅读器仍拿原始 XML，内容协商不影响订阅）、站点地图、Open Graph 元信息
- **💬 评论三选一**：Twikoo / Waline / Giscus，配置里切换
- **🌤️ 天气卡片**：按 IP 识别访客城市，Open-Meteo 数据免 key
- **📺 追番**：TMDB 列表 + Bilibili 追番同步
- **🧮 文章增强**：MDX 组件（提示框 / 折叠 / Diff 对比 / 链接卡等 17 个）、KaTeX 数学公式、阅读进度、目录滚动高亮、分享与赞赏
- **⚡ 静态生成**：Astro 5 + React 19 岛屿架构，视图过渡（ClientRouter）切页不刷新，Banner 与播放器跨页保持

## 📷 布局展示

导航位置、文章布局、相册视图与外观面板均可由访客自由组合：

| 首页 · 左侧栏 + Banner | 相册 · 时间轴 |
| :---: | :---: |
| ![layout01](https://img.131714.xyz/file/blog/RyuChanThemeDemo/layout01.webp) | ![layout02](https://img.131714.xyz/file/blog/RyuChanThemeDemo/layout02.webp) |
| **相册 · 瀑布流** | **相册 · 摄影墙** |
| ![layout03](https://img.131714.xyz/file/blog/RyuChanThemeDemo/layout03.webp) | ![layout04](https://img.131714.xyz/file/blog/RyuChanThemeDemo/layout04.webp) |
| **站点配置页** | **外观 / 布局面板** |
| ![layout05](https://img.131714.xyz/file/blog/RyuChanThemeDemo/layout05.webp) | ![layout06](https://img.131714.xyz/file/blog/RyuChanThemeDemo/layout06.webp) |
| **相册 · 散落** | **底部 Dock + 杂志列表** |
| ![layout07](https://img.131714.xyz/file/blog/RyuChanThemeDemo/layout07.webp) | ![layout08](https://img.131714.xyz/file/blog/RyuChanThemeDemo/layout08.webp) |

### 页面展示

| 音乐 | 全屏逐字歌词 |
| :---: | :---: |
| ![demo01](https://img.131714.xyz/file/blog/RyuChanThemeDemo/demo01.webp) | ![demo06](https://img.131714.xyz/file/blog/RyuChanThemeDemo/demo06.webp) |
| **追番** | **关于页** |
| ![demo07](https://img.131714.xyz/file/blog/RyuChanThemeDemo/demo07.webp) | ![demo09](https://img.131714.xyz/file/blog/RyuChanThemeDemo/demo09.webp) |
| **关于页 · 全屏 Banner** | |
| ![demo10](https://img.131714.xyz/file/blog/RyuChanThemeDemo/demo10.webp) | |

## 🚀 快速开始

环境要求：Node.js 20+ 与 [pnpm](https://pnpm.io/)（仓库锁定 pnpm 11）。

```sh
git clone https://github.com/kobaridev/RyuChan.git
cd RyuChan
pnpm install
pnpm dev        # 本地开发
pnpm build      # 生产构建（产物在 dist/，含 Pagefind 索引）
```

> 首次本地运行若想用站内搜索，先执行一次 `pnpm search:index` 生成索引。

Fork 后把 `ryuchan.config.yaml` 里的站点信息、GitHub 仓库（`github.owner` / `github.repo`）换成自己的，再按下面「部署」连接平台即可。

## ⚙️ 配置

全部站点设置集中在根目录 [`ryuchan.config.yaml`](ryuchan.config.yaml)，也可以打开站点的 `/config` 页面可视化编辑（9 个分类：基本资料 / 社交链接 / 外观主题 / 布局与导航 / 页面标题 / 音乐歌单 / 评论系统 / 统计与天气 / 仓库与追番），保存后自动提交回仓库。

常用配置示例：

```yaml
site:
  title: RyuChan
  description: 🌸 轻盈、优雅、纯净 —— 用文字与图片记录生活与创意
  theme:
    light: cmyk        # 浅色主题（daisyUI 35 主题任选）
    dark: night        # 深色主题
    code: snazzy-light # 代码块浅色主题（Shiki）
    codeDark: aurora-x # 代码块深色主题
    default: system    # 首次访问：light / dark / system
  banner:
    defaultMode: normal # normal / fullscreen / background / hidden
    enableRandom: true  # 随机图轮播
    randomUrl: https://t.alcy.cc/ycy
  layout:
    navbar: rail          # rail 侧边栏 / top 顶部胶囊 / dock 底部 Dock
    railSide: left        # 侧边栏位置：left / right
    posts: magazine-list  # magazine 杂志网格 / magazine-list 杂志列表 / grid 网格 / list 列表
comments:
  enable: true
  type: twikoo          # twikoo / waline / giscus
music:
  api: https://music.kobari.de5.net/api  # Meting API 地址，可自部署替换
  playlists:
    - id: '17933567326'
      name: 我的喜欢
      server: netease   # netease 网易云 / tencent QQ 音乐
```

布局与主题的配置只是**首次访问的默认值**：访客在导航的「外观」面板里切换后，以其浏览器本地的选择为准。

## 🖊️ 写作与在线编辑

RyuChan 的核心玩法是「部署一次，之后全在浏览器里维护」。在线编辑基于 GitHub App：

1. 在 GitHub 创建一个 GitHub App，赋予目标仓库 Contents 读写权限，下载其私钥 `.pem` 文件；
2. 把 App ID 填进 `ryuchan.config.yaml` 的 `github.appId`（`github.owner` / `github.repo` 填自己的仓库）；
3. 打开站点的 `/write`（写作）、`/config`（配置）等编辑页面，导入 `.pem` 私钥即可发布——内容直接提交到仓库，平台自动重新部署。

私钥只在浏览器本地用于签发短期令牌，不会上传到任何服务器；请勿把 `.pem` 提交进仓库或发给他人。

![在线写作](https://img.131714.xyz/file/blog/RyuChanThemeDemo/demo02.webp)

可在线编辑的内容：

| 页面 | 用途 |
| --- | --- |
| `/write` | 写新文章；`/write?slug=文章slug` 编辑 / 删除已发布文章 |
| `/config` | 站点全部配置（可视化表单 + 代码模式） |
| `/album` 编辑模式 | 相册新建 / 改名 / 删除、上传照片、逐张描述与日期 |
| `/friend`、`/project`、`/navigation` 编辑模式 | 友链、项目、导航站点的增删改与长按拖拽排序 |
| `/about` 编辑入口 | 关于页内容 |

文章也可以直接写文件：放在 `src/content/blog/`，Markdown / MDX 均可，frontmatter 字段：

| 字段 | 含义 | 必填 |
| :---: | --- | :---: |
| `title` | 文章标题 | 是 |
| `description` | 文章简介 | 是 |
| `pubDate` | 发布日期 | 是 |
| `image` | 封面图（建议 16:9） | 否 |
| `categories` | 分类 | 否 |
| `tags` | 标签 | 否 |
| `badge` | 文章徽标，设为 `Pin` 可置顶 | 否 |
| `draft` | 草稿（`true` 时不在列表与 RSS 出现） | 否 |

## 🖼️ 相册

- 数据在 `src/data/albums.json`，日常维护走 `/album` 的编辑模式（上传、逐张描述、改日期、删除二次确认），保存即提交仓库；
- 四种视图：**时间轴**（按月分组）、**瀑布流**、**摄影墙**、**散落**（宝丽来式拖拽摆拍，少图靠中间堆叠、多图铺满，分批「换一批」浏览）；
- 照片按日期排序（单图日期优先），年份筛选跨相册展示，灯箱支持键盘 / 触摸翻页与查看原图；
- 原图再大也不怕：浏览器端自动生成缩略图并缓存（Cache Storage），网格与灯箱只解码小图。

## 🎵 音乐

- 歌单在 `ryuchan.config.yaml` 的 `music.playlists` 配置（网易云 / QQ 音乐，经 [Meting API](https://github.com/injahow/meting-api)），也支持 `src/data/music-custom/*.yaml` 自定义歌单；
- 构建时自动抓取歌单快照到 `src/data/music.json`（`prebuild` 钩子，抓取失败保留旧快照、不阻断构建）；
- 全局迷你播放器跨页不断播，`/music` 页有全屏逐字歌词（网易云 YRC / QQ QRC，无逐字时回退整行 LRC）；
- 公共 Meting 实例没有会员 Cookie，VIP 歌曲可能无法播放；需要的话可自部署 Meting-API 并配置自己的 Cookie。

## 🚀 部署

单仓部署：内容、配置、代码都在本仓库，push 到 `main` 即自动构建。任选其一，在平台控制台连接仓库，构建命令 `pnpm build`、输出目录 `dist`：

- **Vercel**：Add New Project → 导入仓库，框架预设选 Astro；
- **Cloudflare Workers**：Workers & Pages → 创建 Worker → 连接 Git 仓库（仓库自带 `wrangler.toml`，静态资源托管 `dist`）；
- **Cloudflare Pages**：Workers & Pages → 创建 Pages 项目 → 连接 Git 仓库。

部署只用平台 Git 集成即可，不要再叠加 Actions 部署工作流，避免重复构建。

## 📁 目录结构

```
ryuchan.config.yaml     # 站点全部配置（也可 /config 在线编辑）
src/content/blog/       # 文章（Markdown / MDX）
src/data/               # 友链 friends.yaml、项目 projects.yaml、导航 navigation.yaml、
                        # 相册 albums.json、音乐 music.json 与自定义歌单 music-custom/
src/pages/              # 页面路由（首页 / 文章 / 相册 / 音乐 / 追番 / 导航 / 关于 …）
src/components/         # Astro 组件（mdx/ 为文章内 MDX 组件）
src/features/editor/    # 在线编辑（写作 / 配置 / 相册 / 友链 / 项目 / 导航）
src/features/music/     # 音乐播放器
src/lib/themes.ts       # 35 个主题的唯一列表
public/                 # 静态资源（logo、头像、RSS 样式等）
scripts/fetch-music.mjs # 构建时抓取音乐歌单快照
```

## 🙏 致谢

RyuChan 站在许多优秀开源项目的肩膀上：

**模板与设计灵感**

- [Frosti](https://github.com/EveSunMaple/Frosti)（EveSunMaple）—— 项目的核心基础
- [Yukina](https://github.com/WhitePaper233/yukina)（WhitePaper233）—— 部分设计巧思参考
- [Mizuki](https://github.com/matsuzaka-yuki/Mizuki)（matsuzaka-yuki）—— 部分功能实现借鉴
- [2025-blog-public](https://github.com/YYsuni/2025-blog-public)（YYsuni）—— 在线编辑、站点配置、相册与导航编辑等交互借鉴

**框架与工具**

- [Astro](https://astro.build/) · [React](https://react.dev/) · [Tailwind CSS](https://tailwindcss.com/) · [daisyUI](https://daisyui.com/)
- [Pagefind](https://pagefind.app/)（全文搜索）· [Shiki](https://shiki.style/)（代码高亮）· [KaTeX](https://katex.org/)（数学公式）
- [Motion](https://motion.dev/)（动画）· [Sonner](https://sonner.emilkowal.ski/)（提示）· [Fancybox](https://fancyapps.com/fancybox/)（文章图片灯箱）
- [Lucide](https://lucide.dev/) 与 [line-md](https://github.com/cyberalien/line-md) 等 [Iconify](https://iconify.design/) 图标集

**服务与接口**

- [Meting API](https://github.com/injahow/meting-api)（音乐歌单）· [applemusic-like-lyrics](https://github.com/Steve-xmh/applemusic-like-lyrics)（逐字歌词）
- [Giscus](https://giscus.app/) · [Waline](https://waline.js.org/) · [Twikoo](https://twikoo.js.org/)（评论）
- [Open-Meteo](https://open-meteo.com/)（天气）· [一言 Hitokoto](https://hitokoto.cn/)（Banner 打字机句子）· [Umami](https://umami.is/)（访问统计）

感谢所有开源社区的贡献者们！

## 📄 许可证

[MIT](LICENSE)

## 🤝 贡献

欢迎提交 Issue 和 Pull Request。
