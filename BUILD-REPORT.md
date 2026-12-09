# TraderHot v1 效果版 · BUILD-REPORT

交付日期：2026-12-08（北京时间）· 底本：委托方随附的 `aihot-for-quick.zip`（AIHOT 引擎完整源码）· 交付包：`traderhot-v1.zip`

> **先说结论：本轮没有任何真实抓取的数据。** 运行环境没有外网：FxTwitter 连不上，GitHub 也连不上。按委托方第二次的指示（走 B 路线升级版），我把抓取以外的部分全部写完了，抓取层只留了标准入口和转换脚本。所以页面上能看到的只有标注 DEMO 的示例数据，任务书要求的“至少 50 个源抓到真实帖子”这一条**本轮没有达到**。这一点在第 3 节和第 9 节里如实写明。

---

## 1. 复述（开工前）与理解偏差

**目标。** 用 AIHOT 引擎做一个交易领域的热点站 TraderHot v1：
- 中文界面，站名 TraderHot；
- 信源是 300 个 X 交易账号；
- 帖子翻译成中文，交易术语全站统一；
- 沿用 AIHOT 的“两次评分 + 按信源分档定门槛”机制挑出精选，并在评分里加两个交易维度（可交易观点、时效）；
- 用 Docker Compose 一键启动。

**打算改 industry/ 的哪些文件。** 全部可改项：
- `sources.json`：正式 300 名单；
- `taxonomy.ts`：11 个交易类别、标签与机构名录；
- `selection.ts`：分档门槛，一手源 / 媒体 / 聚合；
- `prompts/`：新增交易术语规则 `rules-domain.md`，改写评分、预筛、理解、结构化、翻译各提示词；
- `wording.ts`：术语锁定的兜底检查；
- `english.ts`：英文词表；
- 另外还有 `topics.json`。

**抓取方案。**
- 任务书原方案：FxTwitter 公开接口逐个抓，串行、间隔 ≥2 秒，遇到 429 停手冷却并记录抓到第几个，抓不到的如实标失败。
- 实际情况：本轮没有外网。按第二次指示改为“标准数据入口 + 转换脚本骨架”，由委托方在外部抓取后喂进来（第 6 节）。

**翻译方案。** 保留引擎原有规矩：短帖完整翻译、直译不扩写、只译主推文、保留换行。新增交易规则文件 `rules-domain.md`（全文见第 4 节），被所有翻译和写作提示词引用。用 `wording.ts` 再兜一层底：同词异译一旦出现就自动改回。

**评分方案。** AIHOT 原版五轴（sig/nov/cred/reson/act）之外加 `trd`（可交易观点）和 `time`（时效）两轴，内容类型换成 7 个交易类型并重配权重；另加一条“盘中观点过期”的硬性降分规则（第 5 节）。

**我最初的理解差在哪（以任务书为准）：**
1. **信源名单。** 第一次收到的名单作废，以更正消息里的“逐字核对版”为准。导入前我核对过：正好 300 个，大小写去重后没有重复，4 个硬性排除账号（@WyckoffAnalysis、@stageanalysis、@Trader_XO、@ByzGeneral）都不在里面。旧名单里有 @Trader_XO，也有重复的 @aantonop、@saylor 等。
2. **源码来源。** 我起初打算自己去 GitHub 拉源码，实际环境不通。以委托方附件为唯一底本。
3. **“分源门槛机制”的分档。** 我起初以为要新建一个“聚合”分级。读了引擎代码后发现分级（tier）被数据库约束固定为 T1/T1_5/T2/EXCLUDE_MP，正确做法是用引擎现有的“信源类别”（selection_class）抬门槛来表达“聚合”，所以没有改数据库。
4. **“时效”维度。** 我起初以为评分模型能看到帖子“多久以前发的”。读代码发现原版评分输入只有发布时间。我在评分输入里加了“收录时间”，模型才能判断晚到多久（改了 `packages/backend/src/editorial/analyze.ts` 的 3 行）。

## 2. 改动总览

| 文件 | 改动 |
|---|---|
| `industry/sources.json` | 18 个 AI 示范 RSS → 正式 300 个 X 账号（`x_search`，id `x-<handle 小写>`，顺序即名单顺序 1–300） |
| `industry/taxonomy.ts` | 11 个交易类别；10 个分类标签、14 个主题标签、7 个实体标签；同义词归一；10 个机构的名录与防张冠李戴词典；`RELEASE = null` |
| `industry/selection.ts` | 门槛 T1_5 64 / T2 72；类别 `aggregator` 75、`vendor` 78 |
| `industry/topics.json` | 16 个交易主题（机构与品种 / 交易方法 / 内容类型） |
| `industry/wording.ts` | 18 条同词异译与夸张用语的兜底检查 |
| `industry/english.ts` | 交易类别、标签、主题的英文 |
| `industry/prompts/rules-domain.md` | **新的交易领域翻译规则**（替换 AI 术语规则），第 4 节附全文 |
| `industry/prompts/selection-score.md` | 七轴评分 + 交易类型权重 + 盘中过期降权（第 5 节） |
| `industry/prompts/content-understanding.md`、`structure.md`、`prefilter.md` | 交易内容类型、标签、归类原则；预筛从“是否 AI 相关”改为“是否交易相关” |
| `industry/prompts/summarize-*.md`、`translate-*.md`、`rules-self-contained-title.md` | 角色、示例和优先保留的字段换成交易内容；所有翻译提示词都引用 `rules-domain` |
| `site/site.ts` | 站名 TraderHot、交易文案、MCP 前缀 `traderhot`、页脚加“不构成投资建议” |
| `site/brand/logo.svg`、`site/changelog.json` | 新标志（K 线上行箭头，沿用原配色）、上线公告 |
| `packages/backend/src/editorial/analyze.ts` | 评分输入加【收录时间】（+3 行） |
| `packages/backend/src/publication/search-index.ts` | 修引擎 bug：公开类别原本写死成 AI 的 6 个 key，换类别后接口按类别筛选会失效，改为读行业包 |
| `scripts/seed.ts` | 支持写入 `selection_class`；可选 `SEED_SOURCES_FILE` 导入 DEMO 信源 |
| `scripts/traderhot/*` | 数据入口格式、导入脚本、FxTwitter 转换与抓取骨架 |
| `demo/*`、`docker-compose.demo.yml` | DEMO 数据（与真实数据物理分开）与无数据库预览 |
| `docker-compose.yml`、`.env.example` | 项目名 traderhot；`COLLECT_ENABLED=false`（没有 SocialData key 时避免 300 个源反复报错） |

## 3. 抓取实况（如实）

| 项目 | 结果 |
|---|---|
| 尝试接口 | `https://api.fxtwitter.com/PeterLBrandt`（第 18 个） |
| 结果 | 失败：网页抓取通道返回“不可抓取”，代码通道 DNS 解析失败（`Temporary failure in name resolution`）。GitHub 同样不通 |
| 是否 429 | 否，是网络根本不通 |
| 抓到第几个 | **0 个**。没有一个源抓到帖子，第 1 次请求就不通，所以没有继续逐个请求 |
| 成功源数 / 失败源数 | 0 / 300（全部未抓取，原因相同：运行环境无外网） |
| 验收底线（≥50 个源走完全链路） | **未达到**，卡在抓取这一步 |
| 编造帖子 | 无。页面只用 DEMO 数据，账号全部是虚构的 `DEMO_` 账号，链接用保留域名 `.invalid` |

下一步抓取请按第 6.3 节在能上网的机器上跑 `fxtwitter-to-posts.ts fetch`。它会把每个账号的结果（ok / empty / failed / rate_limited / not_attempted，以及停在第几个）写进文件的 `accounts[]`，导入后据此补写本节。

正式 300 名单（已导入 `industry/sources.json`，顺序一致）：

@cz_binance, @unusual_whales, @justinsuntron, @ZeroHedge, @CathieDWood, @kobeissiletter, @jimcramer, @100trillionUSD, @AshCrypto, @PeterSchiff, @MMCrypto, @NYSE, @CryptoRover, @federalreserve, @lidangzzz, @RaoulGMI, @blknoiz06, @PeterLBrandt, @BenjaminCowen, @GoldmanSachs, @DocumentingBTC, @elerianm, @ZachXBT, @BlackRock, @scottmelker, @Pentosh1, @Steve_Hanke, @jpmorgan, @I_Am_The_ICT, @TheCryptoDog, @CryptoCred, @ARKInvest, @CryptoMichNL, @markminervini, @aantonop, @DonAlt, @biancoresearch, @morganhousel, @incomesharks, @Nouriel, @CMEGroup, @Trader_Dante, @Mr_Derivatives, @glassnode, @Barchart, @Tradermayne, @CryptoTony__, @rektcapital, @cryptojack, @Fxhedgers, @gurgavin, @traderstewie, @cnbcfastmoney, @QuiverQuant, @gerberkawasaki, @alphatrends, @hebi555, @fxtrader, @nebraskangooner, @caolei1, @Bitwux, @GlobalMacroZen, @GavinSBaker, @KoroushAK, @haohong_cfa, @JasonFurman, @citrini, @FXstreetNews, @Anbessa100, @AdamMancini4, @xiaomustock, @TheFlowHorse, @jam_croissant, @RedDogT3, @DegenSpartan, @sanyi_eth_, @thankUcrypto, @NASDAQ, @mingchikuo, @ritholtz, @NinjaScalp, @altcap, @itsCblast, @investorslive, @CryptoYoda1338, @bboczeng, @TracyAlloway, @TTrades_edu, @Thissdax, @ICT_Concepts, @macromargin, @Rager, @OmarAgag6, @MacroCRG, @Svwang1, @Qullamaggie, @catmangox, @EIAgov, @BabyPips, @dylan522p, @Waleswoosh, @qinbafrank, @kathylienfx, @taoray, @RajaBanks, @_FORAB, @Greta0086, @PatrickWalker56, @SpotGamma, @Techriztm, @Jduntrades, @LindaRaschke, @convertbond, @Rocky_Bitcoin, @cnfinancewatch, @PropFirmMatch, @wufantouzi, @matt_kohrs, @TommyThornton, @DoveyWan, @TraderMike1234, @bitfool1, @MapleStax, @SirPickle_, @OptionsHawk, @EnHeng456, @MarkNewtonCMT, @urbankaoboy, @TheTradingChamp, @wenxue600, @firstadopter, @dariusdale42, @baoshu88, @TJ_Research, @DodgysDD, @AnthonyCrudele, @DoctorMbitcoin, @CJ900X, @MikeBellafiore, @ohyishi, @iamramenpanda, @yiqifacai, @jaminball, @kiantrades, @SqueezeMetrics, @MenthorQpro, @Topstep, @david_szn, @austinsilverfx, @Blockchainrese6, @PaxTrader777, @MomoForex, @jfahmy, @MattLeech, @arjoio, @openmarket_xyz, @tig88411109, @fupenglondon, @maitian99, @Huanusa, @champwfx, @Greenbackd, @markflowchatter, @daytradingrauf, @AllJimRogers, @matthew_sigel, @MBForex, @Hoyooyoo, @the_proptrader, @Liq_Sniper, @lex_consults, @Greckothe1, @LumiTraders, @WingGirlTrader, @FuturesTrader71, @TgMacro, @WaqarAsim10, @chriswmayer, @TradingSynHQ, @KCTrades777, @VolSignals, @Imlaomao, @LeRoyaliste9, @PatrickWieland, @DKellerCMT, @DemetriusRO6, @dhesi_trades, @mwebster1971, @chuge857, @lanto_trades, @charleskoh, @Fznation01, @maojietrading, @TraderDiegoX, @tradernickfx, @andrew_nfx, @SalmaOgs, @jackli727, @TheBronxViking, @PBratbyOfficial, @StrizziJ, @OilSheppard, @TpwithPolarity, @PeterReznicek, @AmasPFT, @geedow_, @TXWestCapital, @hackermanace, @LAntonioAF, @RealJuicyTradez, @t0mbfx, @CableAnalyst, @Ru7Longcrypto, @philonchain, @Gavekal, @JustinWerlein, @MarketMakerSins, @bitfurygeorge, @_claudiarea, @TradesByMatt, @kunal00, @3PeaksTrading, @iamdisplacement, @MichaelPatak, @1MrGold1, @TritonTrades, @skyshark0, @MzRaine_, @TradersParadise, @MaxOptionsTrade, @Hxnryusd, @iamJMinx, @SSE, @joseftrades, @hibtc37, @daltontrading, @thebrianstonk, @TraderJonesy, @_Ash_Trades_, @tradngpatiently, @NinjaTrader, @DamonPavlatos, @JaredTendler, @CandyTheTrader, @LeoTheTiger, @WyckoffOnCrypto, @bookmap_pro, @TradebyAdi, @JunShao_666, @L2WTrades, @marko_vrecko, @PharmD_KS, @tradercams, @InnerDiscipline, @ChipFlory, @Hubatrades, @AviGilburt, @OkalaNQT, @Edgeful, @aw_trades_, @lordwilliamuk, @diaomao2023, @shawnchen_eth, @Chroma_Trading, @QingFengJianZX, @RubenVillaC, @MrZincx, @PJtrades_NQ, @AaronRentfrew, @Benjamin_SMC, @avikkfp, @chenreason, @leanco, @henghaer123, @jasonlbritt, @laochenusa, @Tradestl, @carminerosato_, @IUTraders, @MerrittBlack, @Amy6Tina, @TraderYush, @JamesBruce131, @ssslumdunk, @Simplertrading, @itsdrdollar, @Pips_goddesss, @Tawhid0123, @StonkTrump, @yaseeen76, @NickDoesFutures, @AlBrooksTrader, @simpletrader77, @icooperTrades, @sonusvarghese, @TailThatWagsDog, @AC_Trades, @laowangbj110, @Danieltrades, @JamesChenFX

分档：
- 一手源（T1_5）10 个：@federalreserve @NYSE @NASDAQ @CMEGroup @GoldmanSachs @jpmorgan @BlackRock @ARKInvest @EIAgov @glassnode；
- 聚合类 11 个：@unusual_whales @ZeroHedge @kobeissiletter @Barchart @Fxhedgers @cnbcfastmoney @FXstreetNews @QuiverQuant @DocumentingBTC @cnfinancewatch @BabyPips；
- 平台官方号 8 个：@NinjaTrader @Topstep @bookmap_pro @Edgeful @Simplertrading @TradingSynHQ @PropFirmMatch @MenthorQpro；
- 其余 271 个为 T2（媒体与个人）。

分档是我按账号的公开身份初判的，委托方可在后台“信源”页逐个调整。

## 4. 翻译规则全文（`industry/prompts/rules-domain.md`）

原有规矩保留在 `summarize-short-post.md` 里：短帖完整翻译、简洁直译不扩写、只译主推文不展开引用、保留换行。我在其中加了一句“主推文的每一句都要译出来”，把“完整翻译”说得更明确。下面这份规则被所有翻译和写作提示词引用：

```markdown
【交易领域翻译规则 — TraderHot 全站统一，严格遵守】

本站内容 100% 是交易与市场（股票、期货、外汇、加密、宏观）领域。以下规则与“简洁直译、不扩写、只译主推文、保留换行”的原有规矩同时生效；冲突时以本规则为准。

一、术语表锁定（全站统一，不许同词异译；左边任何大小写、单复数、动词/名词形式都按右边译）
| 英文 | 中文（唯一译法） |
|---|---|
| support | 支撑 |
| resistance | 阻力 |
| breakout | 突破 |
| breakdown | 跌破 |
| liquidity | 流动性 |
| order flow | 订单流 |
| scalping / scalp | 剥头皮（超短线） |
| swing trading / swing trade | 波段交易 |
| long（方向/持仓） | 做多 |
| short（方向/持仓） | 做空 |
| stop loss / SL | 止损 |
| take profit / TP | 止盈 |
| risk management | 风险管理 |
| drawdown | 回撤 |
| volatility | 波动率 |
| bull market | 牛市 |
| bear market | 熊市 |
| consolidation | 盘整 |
| accumulation | 吸筹 |
| distribution | 派发 |
| spring（威科夫语境） | 弹簧效应 |
| Wyckoff | 威科夫 |

补充约定：
1. “剥头皮（超短线）”中的括注只在一条译文里第一次出现时加，同一条后面再出现只写“剥头皮”。
2. 名词形式按语境自然搭配，但核心词不变：support level → 支撑位、key resistance → 关键阻力、went long → 做多了、short position → 空单/做空仓位（核心词“做空”或“空”不改成其他说法）。
3. long/short 作形容词表示“长/短”（long time、short term）时按普通词义译，不套交易术语。
4. ICT / SMC 概念保留英文缩写，并在一条译文里第一次出现时加中文注，格式“缩写（中文）”，之后只写缩写。固定注释：
   ICT（Inner Circle Trader 交易法）、SMC（聪明钱概念）、FVG（公允价值缺口）、OB（订单块）、BOS（结构突破）、CHoCH（结构转变）、MSS（市场结构转变）、OTE（最优交易入场区）、BSL（买方流动性）、SSL（卖方流动性）、PD Array（溢价/折价区间）、Kill Zone（关键交易时段）、Silver Bullet（银弹时段）、Judas Swing（犹大假突破）、Breaker（破坏块）、Mitigation Block（缓解块）、IFVG（反转公允价值缺口）、Liquidity sweep 译作“流动性扫荡”（不是缩写，直接译）。
   不在上表里的 ICT/SMC 缩写，保留英文原样，不自造注释。
5. 威科夫事件缩写（UTAD、SOS、LPS、SC、AR、ST、BC、LPSY）保留英文原样；只有 spring 译“弹簧效应”。
6. 其他通行交易缩写保留英文：ATH、ATL、ETF、CPI、PCE、PPI、NFP、FOMC、GDP、VWAP、RSI、MACD、EMA、SMA、OI、DXY、VIX、GEX、DTE、0DTE、R:R、RR、PnL、HTF、LTF、ICT、SMC、POC、VAH、VAL、CVD、FOMO、FUD、HODL。不要给它们加中文括注。

二、原样保留（一个字符都不许改）
1. 数字、价格、百分比、倍数、区间、时间：97,250、$4,120.5、-2.3%、0.25%、3x、5m、1H、4H、09:30 ET、Q3、2026，照原文的写法、标点、千分位逗号和小数点抄写；不换算、不改单位、不四舍五入、不写成中文数字（不把 $1.2B 写成“12 亿美元”，不把 50k 写成“5 万”）。
2. 股票/币种/合约代码：$AAPL、$TSLA、BTC、ETH、SOL、ES、NQ、MES、CL、GC、DXY、SPX、SPY、QQQ、EURUSD、XAUUSD——原样保留，带 $ 的保留 $，不翻译成公司名或中文名。
3. @handle、#话题、URL、emoji、表情符号：原样保留。
4. 原文的换行、空行、列表符号（•、-、1.）原样保留。

三、忠实与语气
1. 不加译者观点，不加“注：”“译者按”，不补充原文没有的解释、背景、风险提示或免责声明。
2. 不把口语改成官腔：作者写 “LFG”“we’re so back”“lol” 这类就用中文等效口语（“冲”“又回来了”“笑死”）；粗口和玩笑按中文等效口语译出，不删、不弱化、不加星号。
3. 不强化、不弱化作者的确定程度：“might”不能译成“将会”，“I’m short”不能译成“建议做空”。
4. 原文是“我做多/我持有”的个人仓位陈述，就译成个人陈述，不改写成对读者的建议。

四、人名与机构名
1. 有通行中文译名的用通行译名：美联储、鲍威尔、芝商所、纽交所、纳斯达克、贝莱德、高盛、摩根大通、方舟投资、木头姐、巴菲特、伯克希尔、币安、灰度、微策略（Strategy）、特斯拉、英伟达、苹果、标普 500、纳斯达克 100、道琼斯。
2. 没有通行中文译名的个人交易者、账号名、小机构、产品名一律保留英文原文，不音译。

五、自检（翻译完输出前，在心里核对，不要输出核对过程）
1. 原文里每一个数字、代码、@handle、URL 都在译文里逐字出现，个数一致。
2. 上面术语表里的词全部用了唯一译法。
3. 没有新增原文没有的句子。
```

`industry/wording.ts` 的兜底：模型写完标题、摘要和推荐理由后逐条检查，发现“支持位/压力位/刮头皮/摇摆交易/止赢/停损/魏考夫/积累阶段/分配阶段/整固/稳赚”等写法，就让模型只改这些词一次；改完数字有变化则保留原文。

### 4.1 20 条翻译对照自检

**说明（重要）。** 本轮没有真实帖子，也没有模型 key，所以这 20 条是按委托方的指示，用 DEMO 数据里的英文帖做的对照：
- 译文是我按上面的规则手工翻译的，不是引擎调模型产出的；
- 它们检验的是规则本身能不能被执行、自检方法是否有效；
- 接上模型和真实数据后，要用同一个方法对模型译文再做一遍（第 9 节）。

**抽样方法。** 24 条英文 DEMO 帖中，用固定种子 20261208 随机抽 20 条。

**核对方法：**
- 程序把原文里每个数字、价格、百分比、`$代码`、大写代码、@handle、URL 抽出来，逐个在译文中按字符精确查找（同一个值出现几次就要找到几次）；
- 再查术语表里的每个英文词是否用了唯一译法；
- 再查 ICT/SMC 缩写首次出现时是否带中文注。

**第一轮结果：不通过。** 全部 24 条中有 2 条真问题，已修改：

| 帖 | 程序报出 | 处理 |
|---|---|---|
| #3 | NY | 误报：NY 是“纽约”地名，非代码，不改 |
| #6 | US | 误报：US 是“美国”，不改 |
| #8 | AMC | 误报：AMC 是“盘后”缩写，不改 |
| #15 | NOT | 误报：强调词，不改 |
| #16 | stop→止损 | 误报：“stop drawing it”是“别再画”，不是止损 |
| #20 | stop→止损 | 误报：“stop buying dips”是“不再抄底” |
| #18 | stop loss→止损 | **真问题**：原译“止完损”不含“止损”二字，改成“止损之后” |
| #22 | -100 | **真问题**：原译把 Nasdaq-100 写成“纳斯达克 100”，丢了连字符，改成原样 Nasdaq-100 |

**修改后第二轮：全部 24 条通过。** 抽中的 20 条对照如下：

| # | DEMO 帖 | 原文 | 译文 | 数字/代码/@/URL 逐字核对 | 术语命中 | 结论 |
|---|---|---|---|---|---|---|
| 1 | #2 @DEMO_WyckoffLab | Textbook Wyckoff on $ETH daily:<br>• Selling climax at 2,880<br>• Spring to 2,815 on low volume<br>• SOS through 3,240<br>This is accumulation, not distribution. LPS retest around 3,150 is where I'd look. | $ETH 日线上的教科书级威科夫结构：<br>• 卖出高潮出现在 2,880<br>• 缩量弹簧效应探至 2,815<br>• SOS 突破 3,240<br>这是吸筹，不是派发。我会在 3,150 附近看 LPS 回踩。 | 7/7 一致 | accumulation→吸筹；distribution→派发；Spring→弹簧效应；Wyckoff→威科夫 | 通过 |
| 2 | #4 @DEMO_FlowDesk | ES footprint into the close: +4,200 delta at 6,085 but price couldn't get through the POC at 6,092.<br>Absorption. Sellers are sitting there. Order flow says fade the pop until 6,092 breaks. | ES 尾盘 Footprint：6,085 出现 +4,200 的 delta，但价格始终过不了 6,092 的 POC。<br>这是吸收。卖方就挂在那儿。订单流的意思是：6,092 没被突破之前，冲高就逆着做。 | 6/6 一致 | Order flow→订单流 | 通过 |
| 3 | #5 @DEMO_Scalper | Scalping the open today. 3 trades on $SPY:<br>1) long 601.20 → 601.85 ✅<br>2) short 602.10 → 601.70 ✅<br>3) long 601.40 stopped -0.30 ❌<br>Net +0.75. Done for the day lol | 今天开盘剥头皮（超短线）。$SPY 做了 3 笔：<br>1) 做多 601.20 → 601.85 ✅<br>2) 做空 602.10 → 601.70 ✅<br>3) 做多 601.40 止损 -0.30 ❌<br>净 +0.75。今天收工，哈哈 | 12/12 一致 | Scalping→剥头皮；long→做多；long→做多；short→做空 | 通过 |
| 4 | #6 @DEMO_MacroWire | BREAKING: US CPI 2.9% y/y vs 3.0% expected. Core 3.1% vs 3.2% exp.<br>CME FedWatch now prices a 68% chance of a cut in January, up from 41% yesterday.<br>$DXY -0.6%, 10Y yield 4.18%. | 突发：美国 CPI 同比 2.9%，预期 3.0%。核心 CPI 3.1%，预期 3.2%。<br>CME FedWatch 目前定价一月降息的概率为 68%，昨天是 41%。<br>$DXY -0.6%，10Y 收益率 4.18%。 | 12/12 一致（US 为普通英文词，已意译） | 无术语表词 | 通过 |
| 5 | #8 @DEMO_TapeReader | $NVDA earnings Wed AMC. Implied move ±7.8%.<br>I'm long the 150/160 call spread for 3.20. Max loss is the premium, that's my risk management.<br>Not adding before the print. | $NVDA 周三盘后发财报。隐含波动幅度 ±7.8%。<br>我做多了 150/160 看涨价差，成本 3.20。最大亏损就是权利金，这就是我的风险管理。<br>财报公布前不加仓。 | 5/5 一致（AMC 为普通英文词，已意译） | long→做多；risk management→风险管理 | 通过 |
| 6 | #9 @DEMO_FuturesPit | Crude ($CL) stuck in consolidation 68.40–71.90 for 9 sessions.<br>Volatility compressing, ATR down 35%.<br>Whoever wins the range wins the next $5. Watching the EIA number Wednesday. | 原油（$CL）已在 68.40–71.90 盘整了 9 个交易日。<br>波动率在收缩，ATR 下降 35%。<br>谁赢下这个区间，谁就拿走接下来的 $5。周三盯 EIA 数据。 | 8/8 一致 | Volatility→波动率；consolidation→盘整 | 通过 |
| 7 | #10 @DEMO_HKmarkets | Hang Seng +2.4% to 20,318 as southbound flows hit HK$18.6B, the biggest day since October.<br>Tech leads: $9988.HK +5.1%, $0700.HK +3.3%. | 恒生指数 +2.4% 至 20,318，南向资金流入 HK$18.6B，为十月以来单日最多。<br>科技股领涨：$9988.HK +5.1%，$0700.HK +3.3%。 | 8/8 一致 | 无术语表词 | 通过 |
| 8 | #11 @DEMO_SwingCraft | Swing trading idea: $AMD weekly bull flag.<br>Breakout trigger 168.50, stop 158, target 192.<br>Risk 10.5 to make 23.5, R:R ~2.2. Position sized for a 1% drawdown max. | 波段交易思路：$AMD 周线牛旗。<br>突破触发位 168.50，止损 158，目标 192。<br>冒 10.5 的风险去赚 23.5，R:R 约 2.2。仓位按最大 1% 回撤来定。 | 8/8 一致 | Breakout→突破；Swing trading→波段交易；stop→止损；drawdown→回撤 | 通过 |
| 9 | #12 @DEMO_OptionsGEX | SPX gamma flip sits at 6,040. Above it dealers are long gamma → pinned, low volatility.<br>Below 6,040 they're short gamma and moves get bigger.<br>0DTE volume is 61% of total today. Respect the levels. | SPX 的 gamma 翻转点在 6,040。在它上方，做市商做多 gamma → 价格被钉住，波动率低。<br>跌到 6,040 下方，他们就是做空 gamma，波动会放大。<br>今天 0DTE 成交量占总量的 61%。尊重这些价位。 | 5/5 一致 | long→做多；short→做空；volatility→波动率 | 通过 |
| 10 | #13 @DEMO_PAtrader | ES 5m: rejected 6,100 resistance three times this morning. Short 6,098, stop 6,106, target 6,072. | ES 5m：今早三次在 6,100 阻力处被打回。6,098 做空，止损 6,106，目标 6,072。 | 6/6 一致 | resistance→阻力；Short→做空；stop→止损 | 通过 |
| 11 | #14 @DEMO_MacroWire | Fed's Waller: "I'm comfortable cutting again if inflation keeps cooling." Says the labor market is "softening but not breaking."<br>Markets: 2Y yield -7bps to 3.91%. | 美联储理事沃勒：“如果通胀继续降温，我可以接受再次降息。”他说劳动力市场“在走软，但没有崩”。<br>市场：2Y 收益率 -7bps，至 3.91%。 | 3/3 一致 | 无术语表词 | 通过 |
| 12 | #15 @DEMO_WyckoffLab | Quick Wyckoff lesson: a spring is NOT just a fake breakdown.<br>You need (1) a defined trading range, (2) a dip below support, (3) a fast reclaim, ideally on lower volume than the selling climax.<br>No range = no spring. | 威科夫速成课：弹簧效应不只是一次假跌破。<br>你需要 (1) 一个明确的交易区间，(2) 跌到支撑下方，(3) 迅速收复，成交量最好低于卖出高潮时。<br>没有区间，就没有弹簧效应。 | 3/3 一致（NOT 为普通英文词，已意译） | support→支撑；breakdown→跌破；spring→弹簧效应；spring→弹簧效应；Wyckoff→威科夫 | 通过 |
| 13 | #16 @DEMO_ICTnotes | SMC 101: an order block is the last opposite candle before a displacement that causes a BOS.<br>If the OB gets fully mitigated it's dead, stop drawing it.<br>Most people mark 10 OBs per chart. Mark 2. | SMC（聪明钱概念）101：订单块是引发 BOS（结构突破）的那段强势位移之前，最后一根反向 K 线。<br>如果 OB（订单块）被完全回补，它就失效了，别再画了。<br>大多数人一张图标 10 个 OB。标 2 个就够。 | 6/6 一致 | SMC→SMC（聪明钱概念）；BOS→BOS（结构突破）；OB→OB（订单块） | 通过 |
| 14 | #17 @DEMO_FlowDesk | BTC perp funding at +0.041% every 8h and OI up $1.9B in 24h while price is flat.<br>That's crowded longs. A liquidity sweep below 95k wouldn't surprise me. | BTC 永续合约资金费率每 8h +0.041%，24h 内 OI 增加 $1.9B，价格却横着走。<br>这是做多仓位太拥挤了。来一次扫到 95k 下方的流动性扫荡，我不会意外。 | 7/7 一致 | liquidity→流动性；longs→做多 | 通过 |
| 15 | #18 @DEMO_Scalper | Revenge trading after a stop loss is the dumbest shit you can do. It turns a -$200 day into a -$2,000 day. Ask me how I know 🤡<br>Walk away. The market will be there tomorrow, your account might not. | 止损之后就报复性交易，是你能干出来的最蠢的破事。它会把 -$200 的一天变成 -$2,000 的一天。别问我怎么知道的 🤡<br>走开。市场明天还在，你的账户可不一定。 | 2/2 一致 | stop loss→止损 | 通过 |
| 16 | #19 @DEMO_ChainData | Whale alert: 12,000 $ETH (~$38.2M) moved from a 2019 ICO wallet to an exchange deposit address 14 minutes ago.<br>Not saying it's a sell. Saying watch it. | 巨鲸预警：14 分钟前，12,000 枚 $ETH（约 $38.2M）从一个 2019 年 ICO 钱包转入交易所充值地址。<br>我没说这是要卖。我是说盯着点。 | 6/6 一致 | 无术语表词 | 通过 |
| 17 | #20 @DEMO_SwingCraft | Everyone calling a bear market on $TSLA after a -22% drawdown from the high.<br>It's still above the 200-day. A bear market starts when the bulls stop buying dips, and they haven't yet. | $TSLA 从高点回撤 -22%，大家就都在喊熊市了。<br>它还在 200 日线上方。熊市是从多头不再抄底开始的，而他们现在还在买。 | 3/3 一致 | drawdown→回撤；bear market→熊市；bear market→熊市 | 通过 |
| 18 | #22 @DEMO_Exchange | Notice: Starting 2026-12-14, initial margin for Micro E-mini Nasdaq-100 (MNQ) futures will increase to $2,350 per contract.<br>Details: https://demo.traderhot.invalid/notices/4471 | 公告：自 2026-12-14 起，Micro E-mini Nasdaq-100（MNQ）期货的初始保证金将上调至每手 $2,350。<br>详情：https://demo.traderhot.invalid/notices/4471 | 8/8 一致 | 无术语表词 | 通过 |
| 19 | #23 @DEMO_TapeReader | Took a short on $COIN at 312.40 after the failed breakout. Stop 321. First target 289.<br>Liquidity above 320 got grabbed and it dumped. Classic. | 突破失败后，我在 312.40 做空了 $COIN。止损 321。第一目标 289。<br>320 上方的流动性被拿走之后就砸下来了。经典。 | 5/5 一致 | breakout→突破；Liquidity→流动性；short→做空；Stop→止损 | 通过 |
| 20 | #25 @DEMO_Signals | 🚀🚀 100x gem incoming!! Join my VIP group for the next pump, only 20 spots left 👉 https://demo.traderhot.invalid/vip | 🚀🚀 100x 宝藏币要来了！！加入我的 VIP 群，抢下一波拉盘，只剩 20 个名额 👉 https://demo.traderhot.invalid/vip | 4/4 一致 | 无术语表词 | 通过 |

## 5. 评分与精选改动清单

1. **分源门槛（`selection.ts`）。** 沿用引擎机制：两次独立评分之和 ≥ 2 × 门槛。
   - 一手源 T1_5 = 64（原 65）；
   - 媒体与个人 T2 = 72（原 76，交易帖普遍更短，先放宽）；
   - 聚合类 = 75，平台官方号 = 78。原 AI 类别 `ecosystem` / `leaderboard` 已删除；
   - `understandFloor` 50、`browseFloor` 40 不变。
   - 这些都是 v1 初始值，没有用交易样本校准过。
2. **内容类型（`taxonomy.ts` ITEM_TYPES）。** 原来 7 个 AI 类型换成 7 个交易类型：trade_idea / market_analysis / market_news / macro_event / education / tool_or_data / opinion。
3. **原五轴保留，定义改写成交易语境。** sig 实质份量、nov 信息增量、cred 证据强度、reson 共振面、act 可用性。
4. **新增维度一 `trd` 可交易观点。**
   - 品种 + 方向 + 至少两个价位（入场/止损/目标/关键位）：9–10 分；
   - 品种 + 方向、没有价位：5–7 分；
   - 只有品种或只有方向：2–4 分；
   - 没有观点：0–1 分；
   - 价位必须是原文写出来的。
5. **新增维度二 `time` 时效。** 按“收录时间 − 发布时间”打分，阈值随观点的时间框架不同：
   - 盘中观点 ≤1 小时 9–10 分，超过 6 小时 0–2 分；
   - 波段观点按天算；
   - 事件新闻：≤2 小时 9–10 分；
   - 长期有效的教学固定 6 分，且教学类型的 time 权重为 0。
6. **权重表（每行和为 10）：**

| 类型 | sig | nov | cred | reson | act | trd | time |
|---|---:|---:|---:|---:|---:|---:|---:|
| trade_idea | 1 | 1 | 2 | 1 | 1 | 3 | 1 |
| market_analysis | 2 | 2 | 2 | 1 | 0 | 2 | 1 |
| market_news | 3 | 1 | 2 | 2 | 0 | 1 | 1 |
| macro_event | 3 | 2 | 2 | 2 | 0 | 0 | 1 |
| education | 1 | 2 | 1 | 2 | 4 | 0 | 0 |
| tool_or_data | 2 | 2 | 2 | 1 | 2 | 1 | 0 |
| opinion | 1 | 3 | 1 | 3 | 0 | 1 | 1 |

7. **盘中过期降权（硬规则，在加权之后执行）。**
   - 盘中观点晚到 ≥4 小时：最高 50 分；
   - 盘中观点晚到 ≥8 小时，或波段观点晚到 ≥72 小时：最高 35 分；
   - 事件和教学不受此限。
8. **评分输入加“收录时间”。** 改的是 `analyze.ts` 的 `buildScoreInput`。没有这一项，模型无法判断晚到多久，`time` 轴就落不了地。
9. **噪声压制规则改成交易噪声。** 喊单群/课程/返佣、没有方向的空泛预言、纯报价、晒单、聚合转述、心灵鸡汤。
10. **预筛从“是否 AI 相关”改为“是否交易相关”。** 只有代码或价位的短帖算相关。

**DEMO 上的评分走查。** 七轴分是我按规则手工给的，用来演示公式与门槛，不是模型输出。共 9 条入选，第 26 条被预筛拦截：

| 帖 | 账号 | 类型 | 类别 | 七轴 sig/nov/cred/reson/act/trd/time | 晚到 | 分数 | 门槛 | 去向 |
|---|---|---|---|---|---|---|---|---|
| #1 | @DEMO_PAtrader | trade_idea | 价格行为 | 5 / 6 / 6 / 8 / 8 / 10 / 9 | 12 分钟 | 78 | 72 | 精选 |
| #2 | @DEMO_WyckoffLab | market_analysis | 威科夫 | 6 / 7 / 6 / 7 / 6 / 7 / 9 | 25 分钟 | 68 | 72 | 全部动态 |
| #3 | @DEMO_ICTnotes | trade_idea | ICT/SMC | 5 / 7 / 6 / 7 / 8 / 10 / 10 | 8 分钟 | 79 | 72 | 精选 |
| #4 | @DEMO_FlowDesk | market_analysis | 订单流 | 5 / 7 / 6 / 7 / 5 / 7 / 9 | 15 分钟 | 66 | 72 | 全部动态 |
| #5 | @DEMO_Scalper | opinion | 剥头皮 | 2 / 4 / 6 / 5 / 0 / 3 / 9 | 20 分钟 | 47 | 72 | 全部动态 |
| #6 | @DEMO_MacroWire | macro_event | 宏观 | 9 / 8 / 8 / 9 / 0 / 0 / 10 | 3 分钟 | 87 | 75 | 精选 |
| #7 | @DEMO_ChainData | market_news | 加密 | 7 / 7 / 8 / 8 / 0 / 2 / 9 | 40 分钟 | 71 | 75 | 全部动态 |
| #8 | @DEMO_TapeReader | trade_idea | 美股 | 6 / 6 / 6 / 8 / 6 / 9 / 8 | 30 分钟 | 73 | 72 | 精选 |
| #9 | @DEMO_FuturesPit | market_analysis | 期货 | 5 / 6 / 6 / 7 / 4 / 5 / 9 | 35 分钟 | 60 | 72 | 全部动态 |
| #10 | @DEMO_HKmarkets | market_news | A股港股 | 7 / 6 / 7 / 6 / 0 / 1 / 9 | 18 分钟 | 63 | 75 | 全部动态 |
| #11 | @DEMO_SwingCraft | trade_idea | 价格行为 | 5 / 6 / 7 / 7 / 8 / 10 / 9 | 50 分钟 | 79 | 72 | 精选 |
| #12 | @DEMO_OptionsGEX | market_analysis | 订单流 | 6 / 7 / 6 / 8 / 5 / 6 / 9 | 22 分钟 | 67 | 72 | 全部动态 |
| #13 | @DEMO_PAtrader | trade_idea | 价格行为 | 4 / 5 / 5 / 7 / 7 / 10 / 0 | 540 分钟 | 35 | 72 | 低于浏览线 |
| #14 | @DEMO_MacroWire | macro_event | 宏观 | 7 / 6 / 7 / 8 / 0 / 0 / 10 | 6 分钟 | 73 | 75 | 全部动态 |
| #15 | @DEMO_WyckoffLab | education | 威科夫 | 4 / 6 / 6 / 7 / 9 / 0 / 6 | 90 分钟 | 72 | 72 | 精选 |
| #16 | @DEMO_ICTnotes | education | ICT/SMC | 4 / 6 / 5 / 7 / 9 / 0 / 6 | 120 分钟 | 71 | 72 | 全部动态 |
| #17 | @DEMO_FlowDesk | market_analysis | 加密 | 6 / 7 / 7 / 8 / 4 / 5 / 9 | 14 分钟 | 67 | 72 | 全部动态 |
| #18 | @DEMO_Scalper | opinion | 其他 | 2 / 3 / 3 / 7 / 4 / 0 / 8 | 45 分钟 | 43 | 72 | 全部动态 |
| #19 | @DEMO_ChainData | market_news | 加密 | 5 / 6 / 6 / 7 / 0 / 2 / 9 | 16 分钟 | 58 | 75 | 全部动态 |
| #20 | @DEMO_SwingCraft | opinion | 美股 | 4 / 5 / 5 / 8 / 2 / 4 / 8 | 70 分钟 | 60 | 72 | 全部动态 |
| #21 | @DEMO_FuturesPit | trade_idea | 期货 | 6 / 6 / 6 / 8 / 6 / 9 / 9 | 28 分钟 | 74 | 72 | 精选 |
| #22 | @DEMO_Exchange | market_news | 期货 | 7 / 7 / 9 / 7 / 5 / 1 / 9 | 10 分钟 | 70 | 64 | 精选 |
| #23 | @DEMO_TapeReader | trade_idea | 美股 | 5 / 6 / 6 / 7 / 7 / 10 / 9 | 24 分钟 | 76 | 72 | 精选 |
| #24 | @DEMO_HKmarkets | market_news | A股港股 | 6 / 5 / 6 / 6 / 0 / 1 / 9 | 12 分钟 | 57 | 75 | 全部动态 |
| #25 | @DEMO_Signals | opinion | 加密 | 1 / 1 / 1 / 3 / 1 / 1 / 8 | 30 分钟 | 23 | 72 | 低于浏览线 |
| #26 | @DEMO_Scalper | opinion | — | BLOCK | 15 分钟 | — | 72 | 预筛拦截 |

几条可以看出机制在起作用：
- **#13 与 #1 对比：** 同一账号的盘中做空计划，晚到 540 分钟，`time` = 0，又触发过期降权，被压到 35 分，没进精选；#1 同样是盘中计划但只晚到 12 分钟，得 78 分入选。
- **#25 喊单广告：** 23 分，低于浏览线，连“全部动态”都不出。
- **#14 与 #22 对比：** 美联储讲话 #14 得 73 分，但来自聚合账号，门槛 75，没进精选；一手源 #22 的交易所公告得 70 分，门槛 64，入选。

## 6. 数据入口格式（traderhot.posts.v1）

定义在 `scripts/traderhot/posts-format.ts`，导入时会先做结构校验。

### 6.1 JSON 结构

```json
{
  "format": "traderhot.posts.v1",
  "dataset": "real",
  "collectedAt": "2026-12-09T02:00:00Z",
  "collector": { "name": "fxtwitter-to-posts", "version": "1", "endpoint": "https://api.fxtwitter.com", "note": "fetched #1-#300" },
  "accounts": [
    { "index": 18, "handle": "PeterLBrandt", "status": "ok", "httpStatus": 200, "error": null, "postCount": 12, "fetchedAt": "2026-12-09T02:00:41Z" },
    { "index": 19, "handle": "BenjaminCowen", "status": "rate_limited", "httpStatus": 429, "error": "429 twice; stopped here", "postCount": 0 }
  ],
  "posts": [
    {
      "tweetId": "1866000000000000000",
      "handle": "PeterLBrandt",
      "authorName": "Peter Brandt",
      "authorUserId": null,
      "avatarUrl": null,
      "text": "原文，保留换行",
      "createdAt": "2026-12-09T01:58:12Z",
      "lang": "en",
      "url": "https://x.com/PeterLBrandt/status/1866000000000000000",
      "replyTo": null,
      "quoted": { "tweetId": "…", "handle": "…", "authorName": "…", "text": "…", "url": "…", "media": [] },
      "media": [{ "kind": "image", "url": "https://…", "width": 1200, "height": 675, "alt": null, "poster": null }],
      "metrics": { "likes": 0, "retweets": 0, "replies": 0, "views": 0 }
    }
  ]
}
```

（上面的帖子是格式示意，不是数据。）

**字段规则：**
- **必填字段：** `tweetId`（纯数字）、`handle`（不带 @）、`authorName`、`text`（非空）、`createdAt`（带时区的 ISO 8601）。
- **`dataset`：** 只能是 `real` 或 `demo`。
  - `real` 只能进 `industry/sources.json` 的信源；
  - `demo` 只能进 `demo/sources.demo.json` 的信源（带 DEMO 标签）；
  - 交叉的整条拒收，不在名单里的账号也拒收，不会自动建信源。
- **去重：** 按 `x:<tweetId>`，与引擎自带的 X 采集一致。重复导入不会重复入库。
- **回复：** `replyTo` 非空的帖子跳过，与引擎排除回复的规则一致。
- **`accounts[]`：** 必填。没抓到的账号也要列出来，并写明状态，报告里的“成功/失败源数、抓到第几个”就从这里统计。

### 6.2 导入后的链路

`import-posts.ts` → `upsertMaterial`（引擎统一入口：去重、时间线规则）→ `queueProcessing` → worker 依次执行：
1. 预筛；
2. 两次评分；
3. 结构化（类别与标签）；
4. 中文翻译与写作；
5. 归组；
6. 发布到精选或全部动态。

这和引擎自己采到的 X 帖子走的是同一条链。需要在 `.env` 配好 `LLM_*`，并设 `MODEL_CALLS_ENABLED=true`。

### 6.3 命令

```bash
# 1) 在能上网的机器上抓取（串行，间隔 ≥2 秒，429 冷却，连续两次 429 停手并记录位置）
node scripts/traderhot/fxtwitter-to-posts.ts fetch --out import/posts.json --delay 2500
#    或把已保存的 FxTwitter 原始响应（raw/<handle>.json）离线转换
node scripts/traderhot/fxtwitter-to-posts.ts convert --dir raw/ --out import/posts.json
# 2) 导入（先 --dry-run 看统计）
docker compose run --rm -v "$PWD/import:/app/import:ro" api node scripts/traderhot/import-posts.ts /app/import/posts.json --dry-run
docker compose run --rm -v "$PWD/import:/app/import:ro" api node scripts/traderhot/import-posts.ts /app/import/posts.json
```

**转换脚本是骨架。** 没有对真实 FxTwitter 跑过。字段映射集中在 `toPost()` 里，以接口实际返回为准，对不上只需改这一处。FxTwitter 的 `/<handle>` 接口是否返回近期帖子列表，本轮无法验证；如果只返回用户资料，需要换用它的时间线接口或别的来源，再转成同一格式。

## 7. 运行方式

```bash
unzip traderhot-v1.zip && cd traderhot
# A. 只看 DEMO 效果（不需要数据库、模型 key、外网）
docker compose -f docker-compose.demo.yml up -d --build      # http://localhost:3000
# B. 完整站点
cp .env.example .env   # 或 node scripts/init-env.ts；填 ADMIN_PASSWORD、密钥、LLM_*，MODEL_CALLS_ENABLED=true
docker compose up -d --build                                  # 首次启动导入 300 个信源
# 想在完整站点里也看 DEMO：在 setup 服务环境里加 SEED_SOURCES_FILE=demo/sources.demo.json，
# 然后导入 demo/posts.demo.json（dataset=demo），由模型实时翻译和评分
```

**DEMO 和真实数据怎么分开：**
- DEMO 帖子在 `demo/posts.demo.json`，DEMO 信源在 `demo/sources.demo.json`（`enabled: false`，id 前缀 `demo-x-`，标签 `DEMO`），与 `industry/sources.json` 是不同的文件；
- 预览接口只读 `dataset = demo` 的文件，读到其他数据会拒绝启动；
- 页面上信源名显示为“DEMO：@…”，推荐理由前加【DEMO】，接口响应头带 `x-traderhot-dataset: DEMO`；
- `demo/pipeline.demo.json` 是手工给出的“模型输出”（评分、翻译），只给预览接口用，完整站点不读它。

## 8. 截图

- **改动前：** `docs/traderhot/before-aihot-upstream.png`，是底本仓库自带的 AIHOT/MyHOT 原站截图（`docs/assets/shots-light.png`）。
- **改动后：** `docs/traderhot/after-traderhot-mockup.png`。**这是示意图，不是实机截图。** 运行环境装不了依赖（`npm ci` 需要外网）、起不了 Docker，所以没能跑起站点来截图。示意图用 DEMO 数据按原站布局手绘：标题、分类栏、卡片结构、评分胶囊、推荐理由。图顶有红条注明“示意图”。
- **实机截图：** 请在本机执行第 7 节的命令 A，打开 `/`、`/all`、任一条详情页各截一张，替换示意图。

**视觉上的改动只有：**
- 站名；
- 标志（同色系的 K 线上行箭头）；
- 分类栏换成 11 个交易类别；
- 文案。

布局、配色、字体、组件全部保持原样，没有改任何 CSS 或组件代码，符合“只许优化不许降级，拿不准保持原样”。

## 9. 已知问题与下一步

1. **没有真实数据（最大问题）。** 抓取、翻译、评分、展示这条全链路，没有在任何一个真实帖子上跑过。下一步：在能上网的机器上跑第 6.3 节，导入后检查 ≥50 个源是否走通，并按第 3 节补写实况。
2. **没有构建，没有测试。** 本环境无法安装依赖，所以没有跑过 `npm run typecheck`、`npm test`、`docker compose build`。改动尽量只碰行业包和数据，TypeScript 改动限于上表几处。
   - 已知会失败的测试：`tests/` 和 `apps/web/tests/` 里有些测试写死了 AI 行业的例子（`ai-models`、“模型发布”、Anthropic 等）。引擎文档 `docs/customize.md` 说明换行业后会这样，需要把例子换成交易项，规则本身不用改。
   - 本轮没有逐个替换这些测试。
3. **门槛未校准。** 建议从真实数据中抽 100–200 条，人工标注“该选/不该选”，跑 `scripts/eval-selection.ts` 调门槛。
4. **翻译自检要用模型译文重做。** 第 4.1 节是对规则和方法的验证。接上模型后，用同一套程序核对（数字/代码逐字一致 + 术语命中）抽检 20 条模型译文，有一条数字对不上就改提示词再测。建议把这套核对写进 `wording.ts` 之后的自动检查。
5. **日报报头。** 报头图（`site/brand/nameplates/*.svg`）仍是 “AI日报” 字样。需要用 `scripts/nameplates.ts` 配合 Noto Sans SC 重新生成成“交易日报”（需要外网下载字体），本轮做不到。DEMO 预览不展示日报，没有影响。
6. **英文版。** 引擎支持英文版，但 `site/site.ts` 里 `ENGLISH = null`。v1 只做中文，英文词表已经备好，需要时再补站点英文文案并开启。
7. **分档是初判。** 300 个账号的一手/聚合/平台归档，是我按公开身份判断的，请委托方复核。
8. **隐私与使用规则。** `site/pages/terms.md`、`privacy.md` 仍是引擎模板，上线前需要改写，并加上“不构成投资建议”。
