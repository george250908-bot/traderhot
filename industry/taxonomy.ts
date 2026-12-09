// TraderHot 的分类体系：类别、标签词表、主体（机构）名录，以及防止张冠李戴的身份词典。
// 模型按这里的词表打标签，主题页（topics.json）按标签归类，筛选栏按类别分组。
// 类别的 key 会出现在网址里（/all?category=…），上线后就不要再改；标签和名录可以随时增减。
// 改了这里要同步：prompts/structure.md（归类原则）、content-understanding.md（内容类型）、selection-score.md（权重表）、english.ts。

/**
 * 网页上的类别（筛选栏、卡片角标、RSS 分类订阅）。key 是网址和接口里的身份，上线后不要改。
 * 11 类按任务书：价格行为、威科夫、ICT/SMC、订单流、剥头皮、宏观、加密、美股、期货、A股港股、其他。
 * 前五类是“方法论”类，后五类是“市场”类：一条帖子同时属于两边时，按 guide 里的优先级判。
 * commentary 标出评论类：日报写过的事又有评论类的后续，只占一行快讯。
 */
export const CATEGORIES = [
  { key: "price-action", tagColor: "blue", label: "价格行为", section: "技术面：方法与结构", guide: "以 K 线形态、趋势线、支撑/阻力、突破/跌破、区间与结构为核心的分析或交易观点。帖子主要靠价格本身讲道理时归这里；明确使用威科夫、ICT/SMC、订单流框架的归对应类别。", commentary: true },
  { key: "wyckoff", tagColor: "indigo", label: "威科夫", section: "技术面：方法与结构", guide: "明确使用威科夫方法：吸筹/派发阶段、弹簧效应（spring）、UTAD、SOS/LPS、复合人（composite man）等。只是顺口提到“吸筹”而没有威科夫框架的，归价格行为或对应市场。", commentary: true },
  { key: "ict-smc", tagColor: "violet", label: "ICT/SMC", section: "技术面：方法与结构", guide: "使用 ICT 或 Smart Money Concepts 概念：FVG、OB、BOS、CHoCH、流动性扫荡、OTE、Kill Zone、溢价/折价区等。", commentary: true },
  { key: "order-flow", tagColor: "purple", label: "订单流", section: "技术面：方法与结构", guide: "以成交量分布、Footprint、Delta、盘口/挂单簿、大单与期权流（含异常期权成交、GEX/Gamma 敞口）为依据的观察或观点。", commentary: true },
  { key: "scalping", tagColor: "turquoise", label: "剥头皮", section: "技术面：方法与结构", guide: "超短线（剥头皮）与日内交易的执行：分钟级入场、快速止损止盈、日内复盘、执行纪律。日内宏观数据交易仍按其依据归类。", commentary: true },
  { key: "macro", tagColor: "orange", label: "宏观", section: "宏观与央行", guide: "央行与利率、通胀/就业等经济数据、财政与地缘、美元与美债收益率、跨资产的宏观判断。已发布的数据与央行决议是新闻，归这里；对它们的解读也归这里。" },
  { key: "crypto", tagColor: "yellow", label: "加密", section: "加密市场", guide: "BTC、ETH 及其他加密资产的行情、链上数据、交易所与项目事件、ETF 资金流、清算与资金费率。用了某种技术方法分析加密资产时，方法类特征明显（例如整条都在讲 FVG）归方法类，否则归加密。" },
  { key: "us-stocks", tagColor: "green", label: "美股", section: "美股与期权", guide: "美股个股、指数（SPX、NDX）与 ETF：财报、指引、评级、个股期权与资金动向、美股市场结构。" },
  { key: "futures", tagColor: "red", label: "期货", section: "期货与商品外汇", guide: "股指期货（ES、NQ 等）、商品期货（原油、黄金、农产品）、外汇与利率期货，以及期货交易所规则、保证金、合约变化，含自营/考核账户（prop firm）的规则变化。" },
  { key: "cn-hk", tagColor: "carmine", label: "A股港股", section: "A股与港股", guide: "A 股、港股、中概股，以及中国内地与香港的市场政策、监管与资金流向。" },
  { key: "other", tagColor: "neutral", label: "其他", section: "其他", guide: "与交易相关但不属于上述任何一类的内容：交易心理、职业经历、平台与工具的一般性更新、行业人物动态。" },
] as const satisfies ReadonlyArray<{ key: string; tagColor: string; label: string; feedLabel?: string; section: string; guide: string; commentary?: true }>;

/** 交易行业没有“新模型”那样一类统一计数的发布：报头不显示这个数。 */
export const RELEASE: { category: string; tag: string; unit: string } | null = null;

/** 周报月报的总述可以直接写、不必在报道里找到出处的通用词（小写）。站名会自动算进去。 */
export const PLAIN_TERMS: readonly string[] = ["btc", "eth", "spx", "ndx", "es", "nq", "cpi", "pce", "fomc", "etf", "gdp", "ppi", "nfp", "vix"];

/**
 * 内容理解一步给每篇资料判的“内容类型”（写在 prompts/content-understanding.md 里，改了类型要同步改那份提示词）。
 * 评分提示词（prompts/selection-score.md）按类型给七个维度不同的权重。
 */
export const ITEM_TYPES = ["trade_idea", "market_analysis", "market_news", "macro_event", "education", "tool_or_data", "opinion"] as const;

// ── 标签词表 ────────────────────────────────────────────────────────────────────────────

/** 每篇资料的第一个标签必须是这些“分类标签”之一。 */
export const CATEGORY_TAGS = [
  "交易观点", "技术分析", "市场快讯", "宏观数据", "央行/政策", "资金流/链上", "教学/方法", "复盘/心态", "工具/平台", "其他",
] as const;

/** 可选的主题标签（方法与品种）。 */
export const TOPIC_TAGS = [
  "价格行为", "威科夫", "ICT/SMC", "订单流", "剥头皮", "波段交易", "期权", "外汇", "黄金/商品", "原油", "股指期货", "风险管理", "交易心理", "财报",
] as const;

/** 可选的实体标签（品种、机构）。 */
export const ENTITY_TAGS = ["BTC", "ETH", "SPX", "NQ", "美联储", "CME", "贝莱德"] as const;

/** 模型常写的近义词，统一成词表里的写法。 */
export const TAG_SYNONYMS: Readonly<Record<string, string>> = {
  观点: "交易观点", 交易计划: "交易观点", 策略: "交易观点", 做多: "交易观点", 做空: "交易观点",
  技术面: "技术分析", 图表: "技术分析", 走势分析: "技术分析",
  快讯: "市场快讯", 新闻: "市场快讯", 突发: "市场快讯",
  数据: "宏观数据", 经济数据: "宏观数据", 宏观: "宏观数据",
  央行: "央行/政策", 政策: "央行/政策", 监管: "央行/政策", 利率决议: "央行/政策", 美联储议息: "央行/政策",
  资金流: "资金流/链上", 链上: "资金流/链上", 链上数据: "资金流/链上", 期权流: "资金流/链上",
  教学: "教学/方法", 教程: "教学/方法", 方法: "教学/方法",
  复盘: "复盘/心态", 心态: "复盘/心态", 心理: "复盘/心态",
  工具: "工具/平台", 平台: "工具/平台",
  ICT: "ICT/SMC", SMC: "ICT/SMC", 聪明钱: "ICT/SMC", Wyckoff: "威科夫", wyckoff: "威科夫",
  "order flow": "订单流", scalping: "剥头皮", 超短线: "剥头皮", 日内: "剥头皮",
  swing: "波段交易", 波段: "波段交易", 黄金: "黄金/商品", 商品: "黄金/商品", 期货: "股指期货",
  比特币: "BTC", 以太坊: "ETH", 标普: "SPX", 标普500: "SPX", 纳指: "NQ", 纳斯达克期货: "NQ", Fed: "美联储", 联储: "美联储",
};

/** 网页前端展示的标签名：内部斜杠写法换成自然短词，null 表示不对读者展示。 */
export const TAG_DISPLAY: Readonly<Record<string, string | null>> = {
  "央行/政策": "央行与政策",
  "资金流/链上": "资金流",
  "教学/方法": "方法",
  "复盘/心态": "复盘",
  "工具/平台": "工具",
  "黄金/商品": "黄金与商品",
};

// ── 机构与主体 ──────────────────────────────────────────────────────────────────────────

/**
 * 主体名录：id → 显示名、卡片上的标签、别名。只收信源名单里的官方机构和交易者最常讨论的主体；
 * sources.json 里官方账号的 owner_entity_id 指向这里。
 */
export const ENTITIES: Record<string, { name: string; displayTag: string | null; aliases: string[]; orgNames?: string[]; otherNames?: string[] }> = {
  "federal-reserve": { name: "美联储", displayTag: "美联储", aliases: ["美联储", "Federal Reserve", "the Fed", "FOMC"], orgNames: ["Federal Reserve", "美联储"], otherNames: ["Federal Reserve Board"] },
  "cme-group": { name: "芝商所 CME", displayTag: "CME", aliases: ["CME", "CME Group", "芝商所"], orgNames: ["CME Group", "芝商所"] },
  nyse: { name: "纽交所 NYSE", displayTag: null, aliases: ["NYSE", "纽交所", "New York Stock Exchange"], orgNames: ["NYSE", "纽交所"] },
  nasdaq: { name: "纳斯达克 Nasdaq", displayTag: null, aliases: ["Nasdaq", "纳斯达克"], orgNames: ["Nasdaq", "纳斯达克"] },
  blackrock: { name: "贝莱德", displayTag: "贝莱德", aliases: ["BlackRock", "贝莱德", "iShares"], orgNames: ["BlackRock", "贝莱德"] },
  "goldman-sachs": { name: "高盛", displayTag: null, aliases: ["Goldman Sachs", "高盛"], orgNames: ["Goldman Sachs", "高盛"] },
  jpmorgan: { name: "摩根大通", displayTag: null, aliases: ["JPMorgan", "J.P. Morgan", "摩根大通"], orgNames: ["JPMorgan Chase", "J.P. Morgan", "摩根大通"] },
  "ark-invest": { name: "方舟投资 ARK", displayTag: null, aliases: ["ARK Invest", "ARK", "方舟投资"], orgNames: ["ARK Invest", "方舟投资"] },
  eia: { name: "美国能源信息署 EIA", displayTag: null, aliases: ["EIA", "美国能源信息署"], orgNames: ["EIA", "U.S. Energy Information Administration"] },
  binance: { name: "币安", displayTag: null, aliases: ["Binance", "币安"], orgNames: ["Binance", "币安"] },
};

/**
 * 身份词典：摘要和标题里出现的机构，必须在原文里也出现过，否则退回原标题、丢掉摘要（防止模型张冠李戴）。
 */
export const IDENTITY_LEXICON: ReadonlyArray<{ id: string; name: string; patterns: RegExp[] }> = [
  { id: "federal-reserve", name: "美联储", patterns: [/federal\s?reserve|\bthe fed\b|\bfomc\b|美联储|联储/i] },
  { id: "cme-group", name: "芝商所 CME", patterns: [/\bcme\b|芝商所|fedwatch/i] },
  { id: "nyse", name: "纽交所 NYSE", patterns: [/\bnyse\b|纽交所/i] },
  { id: "nasdaq", name: "纳斯达克 Nasdaq", patterns: [/nasdaq|纳斯达克/i] },
  { id: "blackrock", name: "贝莱德", patterns: [/blackrock|贝莱德|\bishares\b|\bibit\b/i] },
  { id: "goldman-sachs", name: "高盛", patterns: [/goldman|高盛/i] },
  { id: "jpmorgan", name: "摩根大通", patterns: [/jp\s?morgan|j\.p\. morgan|摩根大通|小摩/i] },
  { id: "ark-invest", name: "方舟投资 ARK", patterns: [/\bark invest\b|方舟投资|cathie wood|木头姐/i] },
  { id: "eia", name: "美国能源信息署 EIA", patterns: [/\beia\b|能源信息署/i] },
  { id: "binance", name: "币安", patterns: [/binance|币安/i] },
];

/** 这些域名上的文章，发布方就是对应的机构。 */
export const PUBLISHER_DOMAINS: ReadonlyArray<{ entityId: string; domains: readonly string[] }> = [
  { entityId: "federal-reserve", domains: ["federalreserve.gov"] },
  { entityId: "cme-group", domains: ["cmegroup.com"] },
  { entityId: "nyse", domains: ["nyse.com"] },
  { entityId: "nasdaq", domains: ["nasdaq.com"] },
  { entityId: "blackrock", domains: ["blackrock.com", "ishares.com"] },
  { entityId: "goldman-sachs", domains: ["goldmansachs.com"] },
  { entityId: "jpmorgan", domains: ["jpmorgan.com", "jpmorganchase.com"] },
  { entityId: "ark-invest", domains: ["ark-invest.com"] },
  { entityId: "eia", domains: ["eia.gov"] },
];

/** 原文里的这些写法也算提到了对应机构。 */
export const IDENTITY_CONTEXT_ALIASES: ReadonlyArray<{ entityId: string; pattern: RegExp }> = [
  { entityId: "federal-reserve", pattern: /@federalreserve\b/i },
  { entityId: "cme-group", pattern: /@CMEGroup\b/i },
  { entityId: "blackrock", pattern: /@BlackRock\b/i },
  { entityId: "jpmorgan", pattern: /@jpmorgan\b/i },
  { entityId: "goldman-sachs", pattern: /@GoldmanSachs\b/i },
];
