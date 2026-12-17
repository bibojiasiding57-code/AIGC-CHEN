// Keep the permanent paths while bypassing cached high-frame-rate encodes.
export const resolveVideoSrc = (path) => `${path}?v=cfr30-20261218`;

export const navItems = [
  { label: "精选作品", href: "#works" },
  { label: "互动体验", href: "#experience" },
];

export const capabilities = [
  {
    index: "01",
    title: "AI 影像",
    subtitle: "AI FILM",
    description: "从概念、分镜到动态合成，构建具有电影质感的生成式叙事。",
  },
  {
    index: "02",
    title: "数字艺术",
    subtitle: "DIGITAL ART",
    description: "融合角色、空间与实验视觉，探索现实与想象之间的新界面。",
  },
  {
    index: "03",
    title: "品牌视觉",
    subtitle: "BRAND VISUAL",
    description: "以 AI 为创意放大器，完成品牌影像、海报与视觉系统表达。",
  },
];

export const projects = [
  ["reel-07", "戏中人", "PERIOD", "landscape"],
  ["reel-19", "缘字诀", "PERIOD", "landscape"],
  ["reel-14", "薰儿", "FANTASY", "landscape"],
  ["reel-06", "你我皆是戏中人", "DANCE", "landscape"],
  ["reel-02", "镜花水月", "PERIOD", "landscape"],
  ["reel-11", "一触即蓝", "FASHION", "landscape"],
  ["reel-10", "风格探索", "POP", "landscape"],
  ["reel-15", "旋风少女", "SPORT", "landscape"],
  ["reel-01", "我来同你玩", "POP", "landscape"],
  ["reel-03", "发丝微乱", "FANTASY", "landscape"],
  ["reel-08", "黑色高跟鞋", "NOIR", "landscape"],
  ["reel-12", "回到那个夏天", "DIARY", "landscape"],
  ["reel-23", "紫色韵味", "NOIR", "landscape"],
  ["reel-18", "慢调升格", "POP", "landscape"],
  ["reel-13", "消我泱泱三千恨", "WUXIA", "landscape"],
  ["reel-22", "紫萝兰", "ROMANCE", "landscape"],
  ["reel-05", "美剧探索", "DRAMA", "landscape"],
  ["test-success", "EX  saber！", "MOTION TEST", "landscape"],
  ["reel-17", "钢琴转场", "MUSIC", "landscape"],
  ["reel-04", "飞鸟与鱼", "OPERA", "portrait"],
  ["reel-16", "学功夫，练武术！", "DANCE", "portrait"],
  ["reel-09", "戏中面具", "OPERA", "portrait"],
  ["reel-21", "随性舞蹈", "DANCE", "portrait"],
  ["reel-20", "自然测试", "DIARY", "portrait"],
].map(([id, title, genre, orientation]) => ({
  id,
  title,
  orientation,
  category: `AIGC / ${genre}`,
  year: "2026",
  type: "video",
  src: resolveVideoSrc(`/videos/${id}.mp4`),
  poster: `/media/works/posters/${id === "reel-07" ? "reel-07-preview" : id}.webp`,
  tone: "red",
}));

export const heroProject = projects.find(({ id }) => id === "reel-07");
