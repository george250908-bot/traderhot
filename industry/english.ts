// 英文版用的行业词：类别、标签、主题的英文名。键是 taxonomy.ts、topics.json 里的中文写法或 key；
// 网页英文页和英文的公开接口都读这里（TraderHot v1 未开英文版：site/site.ts 的 ENGLISH = null，这些词留给以后开启时用）。
// tests/industry-english.standalone.test.ts 检查都写到了。
import type { CATEGORIES } from "./taxonomy.ts";

type CategoryKey = (typeof CATEGORIES)[number]["key"];

/** 类别：筛选标签、分类 RSS 标题、日报栏目。 */
export const CATEGORY_EN: Record<CategoryKey, { label: string; feedLabel: string; section: string }> = {
  "price-action": { label: "Price Action", feedLabel: "Price Action", section: "Technicals: methods & structure" },
  wyckoff: { label: "Wyckoff", feedLabel: "Wyckoff", section: "Technicals: methods & structure" },
  "ict-smc": { label: "ICT/SMC", feedLabel: "ICT/SMC", section: "Technicals: methods & structure" },
  "order-flow": { label: "Order Flow", feedLabel: "Order Flow", section: "Technicals: methods & structure" },
  scalping: { label: "Scalping", feedLabel: "Scalping", section: "Technicals: methods & structure" },
  macro: { label: "Macro", feedLabel: "Macro", section: "Macro & central banks" },
  crypto: { label: "Crypto", feedLabel: "Crypto", section: "Crypto markets" },
  "us-stocks": { label: "US Stocks", feedLabel: "US Stocks", section: "US stocks & options" },
  futures: { label: "Futures", feedLabel: "Futures", section: "Futures, commodities & FX" },
  "cn-hk": { label: "China & HK", feedLabel: "China & HK Stocks", section: "China A-shares & Hong Kong" },
  other: { label: "Other", feedLabel: "Other", section: "Other" },
};

/** 标签（含 TAG_DISPLAY 里给读者看的短词）。 */
export const TAG_EN: Record<string, string> = {
  交易观点: "Trade ideas", 技术分析: "Technical analysis", 市场快讯: "Market news", 宏观数据: "Macro data",
  "央行/政策": "Central banks & policy", 央行与政策: "Central banks & policy", "资金流/链上": "Flows & on-chain", 资金流: "Flows",
  "教学/方法": "Methods", 方法: "Methods", "复盘/心态": "Reviews & mindset", 复盘: "Reviews", "工具/平台": "Tools & platforms", 工具: "Tools", 其他: "Other",
  价格行为: "Price action", 威科夫: "Wyckoff", 订单流: "Order flow", 剥头皮: "Scalping", 波段交易: "Swing trading", 期权: "Options",
  外汇: "FX", "黄金/商品": "Gold & commodities", 黄金与商品: "Gold & commodities", 原油: "Crude oil", 股指期货: "Index futures",
  风险管理: "Risk management", 交易心理: "Trading psychology", 财报: "Earnings", 美联储: "Fed", 贝莱德: "BlackRock",
};

/** 主题（topics.json 的 slug）：名字和一句话介绍。 */
export const TOPIC_EN: Record<string, { name: string; definition: string }> = {
  fed: { name: "Federal Reserve", definition: "Fed rate decisions, speeches, minutes and the balance sheet." },
  cme: { name: "CME Group", definition: "CME contracts, margins and rules, plus FedWatch pricing." },
  blackrock: { name: "BlackRock", definition: "BlackRock and iShares, including spot bitcoin ETF flows." },
  btc: { name: "Bitcoin", definition: "Bitcoin structure, key levels, on-chain data and ETF flows." },
  "price-action": { name: "Price Action", definition: "Candles, support and resistance, breakouts and breakdowns." },
  wyckoff: { name: "Wyckoff", definition: "Accumulation, distribution and springs, read the Wyckoff way." },
  "ict-smc": { name: "ICT/SMC", definition: "FVGs, order blocks and liquidity sweeps in practice." },
  "order-flow": { name: "Order Flow", definition: "Volume profile, footprint, the book and options flow." },
  scalping: { name: "Scalping", definition: "Intraday execution: entries, stops, targets and discipline." },
  options: { name: "Options", definition: "Unusual options activity, gamma exposure and volatility." },
  risk: { name: "Risk Management", definition: "Sizing, stops, drawdowns and trading psychology." },
  "trade-ideas": { name: "Trade Ideas", definition: "Ideas with a clear instrument, direction or level." },
  "market-news": { name: "Market News", definition: "Market events and announcements as they happen." },
  "macro-data": { name: "Macro Data", definition: "CPI, payrolls, rate decisions and central-bank policy." },
  flows: { name: "Flows & On-chain", definition: "ETF flows, block options trades, on-chain moves and liquidations." },
  education: { name: "Methods", definition: "Trading methods, chart walk-throughs and reviews you can practise." },
};

/** 主题分组（topics.json 的 groups）。 */
export const TOPIC_GROUP_EN: Record<string, { name: string; blurb: string }> = {
  company: { name: "Institutions & Markets", blurb: "Central banks, exchanges, asset managers and the most-watched markets" },
  field: { name: "Methods", blurb: "Go deep by method: price action, Wyckoff, ICT/SMC, order flow…" },
  genre: { name: "Content Types", blurb: "Browse by kind: trade ideas, news, macro data, lessons…" },
};

/** 日报报头的发布计数（taxonomy.ts 的 RELEASE 为 null，不显示）。 */
export const RELEASE_UNIT_EN = { one: "release", many: "releases" };
