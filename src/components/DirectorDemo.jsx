import SectionHeading from "./SectionHeading";
import "./StageFour.css";

const demonstrations = [
  {
    title: "汽车",
    topics: [
      ["下班把车开去看海", "成年人的解压，是一脚油门离开城市"],
      ["一个人在车里才敢做的事", "这是全世界唯一属于你的空间"],
      ["这台车比你更懂你的累", "用智能细节制造被理解的共鸣"],
    ],
    direction: "第一人称视角+车内空镜+情绪旁白，前3秒扎心文案留人，中段自然带功能卖点，结尾落品牌；竖版25-30秒，卡点剪辑。",
  },
  {
    title: "美妆",
    topics: [
      ["多睡十分钟的底气", "不是你起不来，是你的妆可以更快"],
      ["原相机比镜子还敢说真话", "用真实持妆/遮瑕场景做信任状"],
      ["同一张脸，早八vs下班", "用前后状态反差制造记忆点"],
    ],
    direction: "痛点开场(疲惫特写)—产品登场—上妆加速+细节特写—前后对比—一句行动号召；强钩子强对比，15-25秒，字幕强化卖点。",
  },
  {
    title: "数码3C",
    topics: [
      ["我为什么再也回不去了", "用“用了就回不去”的体验差种草"],
      ["打工人的效率神器找到了", "场景化痛点+轻幽默"],
      ["一分钟看懂它值不值得买", "快节奏测评，信息密度拉满"],
    ],
    direction: "抛使用痛点—产品作为解决方案登场—三个核心卖点快切—真实使用场景收尾；口播+屏幕录制+特写，20-30秒，前3秒先抛结论。",
  },
];

export default function DirectorDemo() {
  return (
    <section className="section stage-four-panel section--director-demo" id="director-demo" aria-label="创作演示">
      <SectionHeading
        eyebrow="03 / IF I WERE THE DIRECTOR"
        title="创作演示"
        description="立足品牌诉求与受众痛点，拆解不同赛道的选题逻辑与视听解法。"
      />
      <div className="director-demo-grid">
        {demonstrations.map(({ title, topics, direction }) => (
          <article className="director-demo-card" key={title}>
            <h3>{title}</h3>
            <ol>
              {topics.map(([topic, hook], index) => (
                <li key={topic}>
                  <strong>选题{index + 1}《{topic}》</strong>
                  <em>钩子：{hook}</em>
                </li>
              ))}
            </ol>
            <div className="director-demo-card__direction">
              <h4>我会怎么拍</h4>
              <p>{direction}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
