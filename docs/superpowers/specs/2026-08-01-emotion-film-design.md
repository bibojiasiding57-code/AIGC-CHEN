# 情绪纪影增量作品设计

## 目标

在不修改现有布局样式、卡片组件、播放器、Hover/视口逻辑及背景视频启停逻辑的前提下，将《情绪纪影》作为第 2 个作品加入 Selected Projects，使作品总数由 13 增至 14。

## 数据与顺序

- ID：`emotion-film`
- 标题：`情绪纪影`
- 分类：`AI FILM / EMOTION`
- 年份：`2026`
- 插入顺序：`阿维塔广告`、`情绪纪影`、`氛围短片`、其余现有作品。
- 仅在 `src/data/portfolio.js` 中新增一项，并把 `src/App.jsx` 的项目计数更新为 `14 PROJECTS / 2026`。

## 媒体处理

- 输入：`D:\好美\情绪纪影.mp4`
- 输出视频：`public/videos/emotion-film.mp4`
- 首次编码使用 H.264 `libx264`、CRF 15、preset slow、maxrate 5M、bufsize 10M、AAC 192k、faststart。
- 若输出大于 95MB，仅对该视频以 CRF 16 重新编码。
- 输出封面：`public/media/works/posters/emotion-film.webp`，取原视频第 2 秒，保持原始比例，WebP 质量 85。

## DOM 与交互契约

沿用现有 `MediaCard`：卡片 `<video>` 使用 `preload="none"`、不设置真实 `src`，通过 `poster` 展示封面，并由外层既有 `data-video-src` 保存 `/videos/emotion-film.mp4`。点击和双击继续调用现有弹窗播放器；本次不增加事件监听器，不修改播放器与带宽状态管理。

## 验证与上线

- 先修改测试并观察其因缺少第 14 项而失败，再进行最小实现。
- 验证 14 项顺序、唯一 ID、封面路径、MP4 路径和计数文案。
- 验证成品 H.264/AAC、文件不超过 95MB、封面可解码。
- 运行全部测试与生产构建。
- 在桌面端和 390px 移动端检查无横向溢出、卡片无 `src`、封面正常、弹窗正确解析 `data-video-src`、控制台无错误。
- 提交并推送 `main`，部署 Vercel 生产环境，检查 `aigcchen.cn` 首页与视频 Range 响应。

## 明确不在范围内

- 不修改任何 CSS 文件。
- 不重构或修改 `MediaCard`、作品弹窗、全局视频上下文及 Hero/互动视频逻辑。
- 不引入新的依赖、组件或独立交互。
