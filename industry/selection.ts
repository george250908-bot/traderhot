// TraderHot 精选门槛。评分标准本身写在 prompts/selection-score.md；这里只决定“多少分算入选”。
// 机制沿用 AIHOT 引擎：每篇资料由评分模型独立打两次分（0–100），两次之和 ≥ 2 × 门槛才成为精选候选；
// 确认新闻身份与新增价值后由发布规则决定展示，卡片上显示两次的平均分。
// 分档（任务书“一手源 / 媒体 / 聚合”）：
//   一手源 = T1_5：央行、交易所、资管机构的官方账号（@federalreserve、@CMEGroup、@BlackRock……），门槛最低；
//   媒体与个人 = T2：交易者、分析师、财经媒体人；
//   聚合 = T2 + 类别 aggregator：快讯/搬运/聚合账号（@unusual_whales、@ZeroHedge、@kobeissiletter……），门槛抬高；
//   平台营销 = T2 + 类别 vendor：交易软件、考核账户等平台官方号，门槛最高。
// T1（官网、机构公告页）本轮没有信源，保留档位给以后接入 RSS 时用。
// 门槛是 v1 的初始值，没有在交易领域的标注样本上校准过；校准方法见 docs/selection.md 与 BUILD-REPORT.md。

export const SELECTION = {
  /** 信源分级 → 入选门槛（平均分）。分级 EXCLUDE_MP 以及这里没有列出的分级不参与精选评分。 */
  thresholds: { T1: 60, T1_5: 64, T2: 72 } as Record<string, number>,
  /** 信源类别 → 门槛下限（只抬不降）。类别写在 sources.json 的 selection_class，导入时写进库。 */
  classes: {
    aggregator: { label: "快讯与聚合", threshold: 75 },
    vendor: { label: "平台与工具官方号", threshold: 78 },
  } as Record<string, { label: string; threshold: number }>,
  /** 没入选、但平均分高于这个数的资料，也用精选的写法（内容理解）来写，其余用更便宜的“标题摘要翻译”。 */
  understandFloor: 50,
  /** “全部动态”只出平均分不低于这个数的资料，没评上分的照常出；搜索仍覆盖全部。 */
  browseFloor: 40,
} as const;
