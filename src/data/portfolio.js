export const resolveVideoSrc = (path) => path;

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

const newFilms = [
  ["reel-03", "鱼群游过黄昏", "FANTASY", "landscape"],
  ["reel-06", "红袖扫千山", "DANCE", "landscape"],
  ["reel-14", "一伞入青冥", "FANTASY", "landscape"],
  ["reel-01", "白昼失真", "POP", "landscape"],
  ["reel-17", "晚餐变奏曲", "MUSIC", "landscape"],
  ["reel-15", "红盔下的晴天", "SPORT", "landscape"],
  ["reel-05", "烛光之外的来客", "DRAMA", "landscape"],
  ["reel-22", "玫瑰园的黄昏", "ROMANCE", "landscape"],
  ["reel-07", "扇底一羽光", "PERIOD", "landscape"],
  ["reel-11", "指尖小剧场", "FASHION", "landscape"],
  ["reel-10", "午夜跳色", "POP", "landscape"],
  ["reel-08", "长廊起风时", "NOIR", "landscape"],
  ["reel-19", "一池夏，一叶秋", "PERIOD", "landscape"],
  ["reel-02", "蝶宿朱门", "PERIOD", "landscape"],
  ["reel-13", "一线寒潮", "WUXIA", "landscape"],
  ["reel-23", "杯底的霓虹", "NOIR", "landscape"],
  ["reel-12", "衔一茎夏天", "DIARY", "landscape"],
  ["reel-18", "万花筒的眼睛", "POP", "landscape"],
  ["reel-04", "半面入戏", "OPERA", "portrait"],
  ["reel-21", "薄荷节拍", "DANCE", "portrait"],
  ["reel-16", "寸光起势", "DANCE", "portrait"],
  ["reel-20", "晚安以前", "DIARY", "portrait"],
  ["reel-09", "珠翠惊梦", "OPERA", "portrait"],
].map(([id, title, genre, orientation]) => ({
  id,
  title,
  orientation,
  category: `AIGC / ${genre}`,
  year: "2026",
  type: "video",
  src: resolveVideoSrc(`/videos/${id}.mp4`),
  poster: `/media/works/posters/${id}.webp`,
  tone: "red",
}));

export const projects = [
  {
    id: "test-success",
    title: "saber拟人化",
    orientation: "landscape",
    category: "AIGC / MOTION TEST",
    year: "2026",
    type: "video",
    src: resolveVideoSrc("/videos/test-success.mp4"),
    poster: "/media/works/posters/test-success.webp",
    tone: "red",
  },
  ...newFilms,
];
