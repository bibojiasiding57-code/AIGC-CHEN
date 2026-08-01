# 情绪纪影增量作品 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将《情绪纪影》以第 2 张作品卡片加入现有作品集，生成符合上线限制的 MP4 与 WebP，并部署为 14 项生产版本。

**Architecture:** 沿用 `projects` 数据驱动的现有渲染链路，只新增一个项目对象并更新静态计数。媒体卡片继续由既有 `MediaCard` 渲染无源 `<video>`，所有播放与带宽管理保持原样。

**Tech Stack:** React 19、Vite 6、Vitest、FFmpeg、Vercel CLI

## Global Constraints

- 不修改任何 CSS 文件、播放器组件、Hover/视口逻辑或全局背景视频启停逻辑。
- 新作品固定为第 2 项：`阿维塔广告`、`情绪纪影`、`氛围短片`、其余作品。
- 元数据固定为 `情绪纪影`、`AI FILM / EMOTION`、`2026`。
- 视频必须是 H.264 + AAC 192k + faststart，最终大小不超过 95MB。
- 卡片必须保持 `preload="none"`、无真实 `src`、WebP poster 与既有 `data-video-src`。

---

### Task 1: 用失败测试锁定第 2 位和 14 项契约

**Files:**
- Modify: `src/data/portfolio.test.js:13-51`
- Modify: `src/App.test.jsx:60-135`

**Interfaces:**
- Consumes: `projects: Array<Project>` 与 `App` 的现有作品网格。
- Produces: 第 2 项、14 项计数、唯一媒体路径及 DOM 顺序的回归契约。

- [ ] **Step 1: 更新数据层预期**

在 `expectedTitles` 的第 2 位插入 `"情绪纪影"`，将相关 `13` 改为 `14`，并把 vlog 源切片起点由 `10` 改为 `11`。增加精确元数据断言：

```js
expect(projects[1]).toMatchObject({
  id: "emotion-film",
  title: "情绪纪影",
  category: "AI FILM / EMOTION",
  year: "2026",
  src: "/videos/emotion-film.mp4",
  poster: "/media/works/posters/emotion-film.webp",
});
```

- [ ] **Step 2: 更新界面层预期**

将作品卡片数量和计数改为 14，并在 DOM 标题数组的第 2 位插入 `"情绪纪影"`。

- [ ] **Step 3: 运行目标测试并确认 RED**

Run:

```powershell
pnpm exec vitest run src/data/portfolio.test.js src/App.test.jsx
```

Expected: 因生产数据仍为 13 项且没有 `emotion-film` 而失败。

### Task 2: 最小化更新作品数据和计数

**Files:**
- Modify: `src/data/portfolio.js:86-109`
- Modify: `src/App.jsx:338`

**Interfaces:**
- Consumes: 现有 `resolveVideoSrc()` 与 `MediaCard` 数据字段。
- Produces: `projects[1]` 为新作品，页面显示 `14 PROJECTS / 2026`。

- [ ] **Step 1: 在阿维塔广告之后插入项目对象**

```js
{
  id: "emotion-film",
  title: "情绪纪影",
  category: "AI FILM / EMOTION",
  year: "2026",
  type: "video",
  src: resolveVideoSrc("/videos/emotion-film.mp4"),
  poster: "/media/works/posters/emotion-film.webp",
  tone: "cream",
},
```

- [ ] **Step 2: 更新作品计数**

把 `13 PROJECTS / 2026` 改为 `14 PROJECTS / 2026`，不修改周边 JSX。

- [ ] **Step 3: 运行目标测试并确认 GREEN**

Run:

```powershell
pnpm exec vitest run src/data/portfolio.test.js src/App.test.jsx
```

Expected: 两个测试文件全部通过。

### Task 3: 生成压制视频和静态封面

**Files:**
- Create: `public/videos/emotion-film.mp4`
- Create: `public/media/works/posters/emotion-film.webp`

**Interfaces:**
- Consumes: `D:\好美\情绪纪影.mp4`。
- Produces: `/videos/emotion-film.mp4` 与 `/media/works/posters/emotion-film.webp`。

- [ ] **Step 1: CRF 15 压制**

```powershell
ffmpeg -i "D:\好美\情绪纪影.mp4" -c:v libx264 -crf 15 -preset slow -maxrate 5M -bufsize 10M -c:a aac -b:a 192k -movflags +faststart "public\videos\emotion-film.mp4"
```

- [ ] **Step 2: 执行 95MB 降级判断**

若 `public/videos/emotion-film.mp4` 大于 `99614720` 字节，删除该成品并以相同参数、`-crf 16` 重新压制。

- [ ] **Step 3: 生成第 2 秒 WebP**

```powershell
ffmpeg -ss 00:00:02 -i "D:\好美\情绪纪影.mp4" -frames:v 1 -c:v libwebp -q:v 85 "public\media\works\posters\emotion-film.webp"
```

- [ ] **Step 4: 验证媒体**

使用 FFmpeg/FFprobe 检查 MP4 为 H.264、音频为 AAC、文件小于等于 95MB、WebP 可解码，并目视检查封面。

### Task 4: 全量自动化与浏览器验收

**Files:**
- Verify only: all tracked source files

**Interfaces:**
- Consumes: 完成后的 14 项本地版本。
- Produces: 可部署的 `dist/` 与验收证据。

- [ ] **Step 1: 运行全部测试**

```powershell
pnpm exec vitest run
```

- [ ] **Step 2: 构建生产版本**

```powershell
pnpm exec vite build
```

- [ ] **Step 3: 桌面端浏览器检查**

确认 14 张卡片、前三项顺序、第二卡 `data-video-src`、卡片 video 无 `src` 且 `preload="none"`、封面有效；打开弹窗后确认视频 src 和原生 controls，关闭后背景视频恢复；控制台无错误。

- [ ] **Step 4: 390px 移动端检查**

确认 14 张卡片、自适应换行、无横向溢出、无卡片视频预加载。

- [ ] **Step 5: 范围审计**

运行 `git diff --check` 与 `git status --short`，确认没有 CSS、播放器、全局视频上下文或无关文件变更。

### Task 5: 提交、推送并部署生产环境

**Files:**
- Commit: Task 1-4 的测试、数据、计数与两个媒体文件

**Interfaces:**
- Consumes: 已验证的本地提交。
- Produces: GitHub `main` 与 Vercel 生产部署。

- [ ] **Step 1: 提交增量**

```powershell
git add src/data/portfolio.js src/data/portfolio.test.js src/App.jsx src/App.test.jsx public/videos/emotion-film.mp4 public/media/works/posters/emotion-film.webp docs/superpowers/plans/2026-08-01-emotion-film-increment.md
git commit -m "feat: add emotion film project"
```

- [ ] **Step 2: 推送 main**

```powershell
git push origin main
```

- [ ] **Step 3: 部署 Vercel 生产环境**

```powershell
pnpm dlx vercel@latest deploy --yes --prod
```

- [ ] **Step 4: 验证线上资源**

检查 `https://aigcchen.cn/` 返回 200，`https://aigcchen.cn/videos/emotion-film.mp4` 的 Range 请求返回 206，且 `Content-Range` 总大小与本地文件一致。
