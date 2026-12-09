// 读者看得到的中文标题、摘要和推荐理由里不许出现的写法：每项是要找的写法和改法。
// 写作那一步写完后逐个查，用了就让模型只改这些地方一次（packages/backend/src/editorial/analyze.ts 的 mendWording）。
// TraderHot 用它做“术语表锁定”的兜底：prompts/rules-domain.md 规定了全站统一译法，这里抓最常见的同词异译。
// 只列一眼就能判断、不会误伤正常用法的写法。改的是用词，不改数字、代码和原意（见 prompts/mend-wording.md）。

export const READER_WORDING: ReadonlyArray<readonly [RegExp, string]> = [
  [/支持位|支撑位置|支持区/u, "support 全站统一译作“支撑”（如“支撑位”可写“支撑”），不用“支持位”"],
  [/压力位|阻挡位|抵抗位/u, "resistance 全站统一译作“阻力”，不用“压力位/阻挡位/抵抗位”"],
  [/向下突破|跌穿/u, "breakdown 全站统一译作“跌破”"],
  [/刮头皮|抢帽子|头皮交易/u, "scalping 全站统一译作“剥头皮（超短线）”"],
  [/摇摆交易|摆动交易/u, "swing trading 全站统一译作“波段交易”"],
  [/止赢|获利了结单/u, "take profit 全站统一译作“止盈”"],
  [/停损|止蚀/u, "stop loss 全站统一译作“止损”"],
  [/做长|做短|开长|开短/u, "long/short 全站统一译作“做多/做空”"],
  [/波动性|波幅率/u, "volatility 全站统一译作“波动率”"],
  [/订单流量|委托流/u, "order flow 全站统一译作“订单流”"],
  [/最大回落|资金回撤率/u, "drawdown 全站统一译作“回撤”"],
  [/风控管理|风险控制管理/u, "risk management 全站统一译作“风险管理”"],
  [/魏考夫|威克夫|怀科夫/u, "Wyckoff 全站统一译作“威科夫”"],
  [/弹簧形态|春季形态|弹簧(?!效应)/u, "威科夫的 spring 全站统一译作“弹簧效应”"],
  [/积累阶段|累积阶段/u, "accumulation 全站统一译作“吸筹”"],
  [/分配阶段|出货阶段/u, "distribution 全站统一译作“派发”"],
  [/整固|巩固阶段/u, "consolidation 全站统一译作“盘整”"],
  [/稳赚|必赚|躺赚/u, "不用“稳赚/必赚”这类原文没有的保证性说法，原文怎么说就怎么写"],
];
