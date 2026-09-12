import SectionHeading from "./SectionHeading";

export default function AboutDirector() {
  return (
    <section className="section stage-four-panel section--about" id="about" aria-label="关于我">
      <SectionHeading eyebrow="05 / ABOUT" title="关于我" />
      <div className="about-copy">
        <p><strong>AIGC 编导 / AIGC 全流程制作师，坚持“策略先行，工具赋能”的视听创作理念。</strong></p>
        <p>• 全链路闭环交付：独立贯穿选题洞察、创意脚本、分镜设计、AI 视听生成至精剪包装全流程，具备高品质商业成片的单人闭环交付能力。</p>
        <p>• 策略驱动型导演思维：践行“先导演，后生成”原则。以受众洞察与商业诉求反推镜头语言，精准打造前 3 秒视觉钩子，实现审美表达与商业转化的双向赋能。</p>
        <p>• 商业实操与多赛道经验：累计交付 80+ AIGC 成片，深度覆盖汽车、3C数码、美妆及家居等赛道，高效驾驭品牌 TVC、国风美学、情绪叙事与产品种草等多元类型。</p>
      </div>
    </section>
  );
}
