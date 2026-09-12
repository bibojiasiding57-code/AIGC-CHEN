import { MagnifyingGlass, Lightbulb, PenNib, GridFour, FilmSlate, Scissors, PaperPlaneTilt } from "@phosphor-icons/react";
import SectionHeading from "./SectionHeading";

const steps = [
  { title: "选题洞察", icon: MagnifyingGlass, description: "分析账号定位、目标人群与热点，提炼产品卖点和内容钩子；" },
  { title: "创意构思", icon: Lightbulb, description: "确定核心创意、情绪基调与前3秒抓人方案；" },
  { title: "剧本文案", icon: PenNib, description: "独立撰写剧本、旁白/口播文案与台词；" },
  { title: "分镜设计", icon: GridFour, description: "设计镜头、景别、运镜与节奏，形成画面脚本；" },
  { title: "AI生成", icon: FilmSlate, description: "用文生图/图生视频工具完成场景与镜头生成，控制风格一致性；" },
  { title: "剪辑包装", icon: Scissors, description: "剪辑、调色、音效音乐、字幕与封面；" },
  { title: "成片交付", icon: PaperPlaneTilt, description: "按抖音/小红书/B站等平台规格输出并迭代。" },
];

const stats = [
  { value: "80+", label: "商业成片交付" },
  { value: "80+", label: "AIGC作品" },
  { value: "4+", label: "覆盖赛道", detail: "汽车/3C/美妆/家居" },
  { value: "100%", label: "编导+制作独立闭环" },
];

export default function DirectorWorkflow() {
  return (
    <section className="section section--workflow" id="workflow" aria-label="编导能力">
      <SectionHeading eyebrow="01 / DIRECTOR'S WORKFLOW" title="编导能力" />
      <p className="workflow-intro"><strong>多数人只做生成和剪辑，我从选题第一步开始，一个人闭环。</strong></p>
      <ol className="workflow-steps">
        {steps.map(({ title, icon: Icon, description }, index) => (
          <li className="workflow-step" key={title}>
            <div className="workflow-step__top">
              <Icon size={28} weight="regular" aria-hidden="true" />
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            </div>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ol>
      <dl className="workflow-stats">
        {stats.map(({ value, label, detail }) => (
          <div key={label}>
            <dt>{label}{detail ? <span>（{detail}）</span> : null}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
