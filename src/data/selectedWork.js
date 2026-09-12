import { projects } from "./portfolio";

// Stable ID → original title → public title → director's statement.
// The original media records remain the only source of asset URLs.
export const workEditorial = {
  "avatr-ad": {
    originalTitle: "啊维塔广告", title: "阿维塔·品牌TVC",
    statement: {
      "选题与目标": "为阿维塔打造去硬广化的品牌TVC，面向追求质感与自我表达的年轻用户。摒弃传统的参数罗列，将“高端、自由、有态度”的品牌印象通过影棚级的光影美学与人物的高级感穿搭直观传递。",
      "创意与前3秒钩子": "以“先锋女性意象 × 极简科技空间”的视觉张力开场，首镜头运用局部特写与优雅步伐，3秒内立住冷峻且摩登的氛围，迅速建立起人与空间、人与车之间充满隐喻的互动关系。",
      "叙事与镜头结构": "优雅登场—意象重构—人车关系递进—品牌定格。通过多重风格与高定质感造型的无缝切换，配合丝滑的运动镜头与特写抓取，将人物的“多面自我”与车辆的“无界自由”进行概念化绑定，74秒竖版完美适配移动端传播。",
      "我的角色": "独立编导 + AIGC全流程。选题、脚本、分镜、AI生成、剪辑包装独立完成。",
    },
  },
  chuge: {
    originalTitle: "出格", title: "出格",
    statement: {
      "选题与目标": "以“出格”为态度母题，输出价值观向短片，用情绪共鸣代替功能罗列，强化品牌在年轻人群中的辨识度。",
      "创意与前3秒钩子": "用一句反常识态度文案开场制造停顿，以“常规vs出格”的对比快速建立冲突。",
      "叙事与镜头结构": "压抑—觉醒—打破—释然的情绪四段式，镜头由克制稳定逐步转向自由流动，卡点落在情绪转折。",
      "我的角色": "独立编导＋AIGC全流程，独立完成立意、文案、分镜与成片。",
    },
  },
  "tangxi-sword": {
    originalTitle: "棠溪宝剑", title: "棠溪宝剑",
    statement: {
      "选题与目标": "以传统铸剑非遗为载体，用当代电影语言重塑器物的文化分量，面向国潮与文化自信人群做有质感的表达。",
      "创意与前3秒钩子": "以炉火、锤锻、寒光的强质感特写开场，用工艺细节瞬间建立厚重感与观看欲。",
      "叙事与镜头结构": "以“铸剑如炼心”为暗线，按选材—锻打—淬火—成器递进，光影由暗到亮、节奏沉稳有力，收束于器物与精神点题。",
      "我的角色": "独立编导＋AIGC全流程，独立完成主题提炼、分镜设计、AI生成与剪辑。",
    },
  },
  fs21: {
    originalTitle: "fs21", title: "吉利FS21",
    statement: {
      "选题与目标": "为吉利车型制作年轻化产品印象短片，把产品卖点转译为可感知的驾驶情绪与生活方式，面向潜在购车人群。",
      "创意与前3秒钩子": "以车型最具记忆点的外观与动态瞬间开场，用光影和速度感先建立视觉冲击、留住观众。",
      "叙事与镜头结构": "外观细节—动态行驶—内饰智能体验—情绪收束落车型，卖点画面化而非口播堆砌，节奏随音乐层层推进。",
      "我的角色": "独立编导＋AIGC全流程，独立完成创意、分镜、AI生成与剪辑。",
    },
  },
  pv: {
    originalTitle: "pv", title: "概念宣传片PV",
    statement: {
      "选题与目标": "用最短时间建立一个概念的气质与记忆点，承担“第一眼吸引”，适用于预热与社媒传播。",
      "创意与前3秒钩子": "提炼一个核心视觉母题反复强化，开场即给最强画面，3秒内定调。",
      "叙事与镜头结构": "以音乐节拍驱动快切，母题—变奏—升华三段式，信息克制、节奏优先，结尾落主题字。",
      "我的角色": "独立编导＋AIGC全流程，负责概念提炼、节奏设计与成片。",
    },
  },
  vlog: {
    originalTitle: "vlog", title: "花西子广告",
    statement: {
      "选题与目标": "为东方美妆品牌花西子打造品牌向短片，打破传统国风广告的刻板印象，将“东方美学”自然融入现代少女的日常生活，以轻盈治愈的方式触达泛美妆人群。",
      "创意与前3秒钩子": "采用“沉浸式晨间日常（Vlog/GRWM）”的第一人称亲历感切入，开场用慵懒起床与晨曦阳光特写，迅速拉近与观众的距离，3秒内建立清新、自然的治愈系氛围。",
      "叙事与镜头结构": "晨间唤醒—精美产品惊艳出场—上妆蜕变—自信出街。在生活化的叙事中，用微距镜头展现花西子玉养蜜粉的浮雕工艺，将现代生活与传统东方雕花艺术巧妙结合，用画面直观表达“一秒柔焦”的底妆质感。",
      "我的角色": "独立编导 + AIGC全流程。独立完成创意、分镜、AI生成与包装。",
    },
  },
  "emotion-film": {
    originalTitle: "情绪纪影", title: "情绪纪影",
    statement: {
      "选题与目标": "不依赖强剧情，用画面和情绪本身与观众共情，验证“以情绪驱动叙事”的能力。",
      "创意与前3秒钩子": "用一个有情绪张力的人物状态特写开场，不交代背景、先给情绪，让观众带着“她怎么了”看下去。",
      "叙事与镜头结构": "以情绪起伏而非时间线组织镜头，色彩光影随内心冷暖明暗变化，留白与慢镜头放大情绪，结尾完成情绪释放。",
      "我的角色": "独立编导＋AIGC全流程，独立完成情绪脚本、分镜、生成与精剪。",
    },
  },
  "back-to-that-time": {
    originalTitle: "好想回到那个时候", title: "游园惊梦",
    statement: {
      "选题与目标": "以传统戏曲美学为内核，用AIGC影像重新演绎东方意境。面向国风与传统文化受众，探索戏曲题材在短视频语境下的当代表达与视觉奇观。",
      "创意与前3秒钩子": "以“古今交错的跨时空对望”为引，开场用现代少女的仰望与戏曲花旦的神秘降临产生强烈反差，3秒内将观众瞬间拉入如梦似幻的戏中世界，制造强烈的视觉悬念。",
      "叙事与镜头结构": "现实凝望—一梦入戏—水袖起舞—虚实交织的嵌套结构。场景由暗调的现代空间推至宏大的中式环形戏楼，用极具张力的水袖舞蹈结合AIGC特有的光影变幻，景别由妆容特写推至身段全景，结尾余韵悠长。",
      "我的角色": "独立编导 + AIGC全流程。独立完成选题、戏曲元素考据、分镜、AI生成与声画剪辑。",
    },
  },
  "atmosphere-film": {
    originalTitle: "氛围短片", title: "氛围短片",
    statement: {
      "选题与目标": "弱化叙事、强化通感，探索光影、色调、声音共同构建“情绪场”的能力，是商业片氛围把控的基本功展示。",
      "创意与前3秒钩子": "以高质感氛围画面加环境声直接“把人拉进现场”，不依赖文字解释。",
      "叙事与镜头结构": "以氛围渐变为线索，镜头缓慢流动、声画同步呼吸，呈现一段可被沉浸的情绪空间。",
      "我的角色": "独立编导＋AIGC全流程，独立负责氛围设定、镜头设计与声画剪辑。",
    },
  },
  "play-study": { originalTitle: "做着玩的", title: "MG07" },
  "test-success": { originalTitle: "测试成功", title: "saber拟人化" },
  "japanese-style-test": { originalTitle: "日系风格测试", title: "情绪风格实验" },
  "style-test": { originalTitle: "风格测试", title: "氛围实验" },
  "dark-night-style": { originalTitle: "暗夜风格", title: "暗夜风格" },
  "vlog-mv": { originalTitle: "vlog.mv", title: "VLOG·MV01" },
  "mv-vlog": { originalTitle: "mv.vlog", title: "VLOG·MV02" },
};

export const selectedProjects = projects.map((project) => ({
  ...project,
  title: workEditorial[project.id].title,
}));
const projectsById = new Map(selectedProjects.map((project) => [project.id, project]));

export const workGroups = [
  { id: "brand", title: "品牌商业短片", ids: ["avatr-ad", "chuge", "tangxi-sword", "fs21", "pv", "vlog"] },
  { id: "story", title: "剧情与情感叙事", ids: ["emotion-film", "back-to-that-time", "atmosphere-film"] },
  { id: "experimental", title: "风格化与实验", ids: ["play-study", "test-success", "japanese-style-test", "style-test", "dark-night-style", "vlog-mv", "mv-vlog"] },
].map((group) => ({ ...group, projects: group.ids.map((id) => projectsById.get(id)) }));
