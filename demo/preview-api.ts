// TraderHot DEMO 预览接口：不连数据库、不调模型，用 demo/posts.demo.json（帖子原文）+ demo/pipeline.demo.json（DEMO 的
// 评分、分类与翻译）回答网站要读的 /api/site/* 接口，让真实的网页前端（apps/web）原样跑起来，用来验收界面、翻译与评分展示。
// 所有内容都带 DEMO 标记：信源名“DEMO：@…”、账号名 DEMO_…、每条推荐理由前的【DEMO】、响应头 x-traderhot-dataset: DEMO。
//
//   docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build   → http://localhost:3000
//
// 只实现前端读的那几个接口（精选、全部动态、详情、热点、主题、关于页统计）；后台、RSS、MCP、日报不在 DEMO 范围内，返回空或 404。
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import path from "node:path";
import { CATEGORIES } from "@aihot/industry/taxonomy";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (f: string) => JSON.parse(readFileSync(path.join(ROOT, f), "utf8"));
const posts = read("demo/posts.demo.json") as { dataset: string; posts: Array<Record<string, any>> };
const pipe = read("demo/pipeline.demo.json") as { dataset: string; items: Array<Record<string, any>> };
if (posts.dataset !== "demo" || pipe.dataset !== "demo") throw new Error("preview-api only serves DEMO data");
const topicsFile = read("industry/topics.json") as { groups: any[]; topics: any[] };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const html = (s: string) => s.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
const byId = new Map(posts.posts.map((p) => [p.tweetId, p]));

interface Item { id: string; post: Record<string, any>; p: Record<string, any> }
const all: Item[] = pipe.items
  .filter((p) => p.status !== "block" && p.status !== "below-browse-floor")
  .map((p) => ({ id: `demo-${p.tweetId}`, post: byId.get(p.tweetId)!, p }))
  .sort((a, b) => Date.parse(b.p.discoveredAt) - Date.parse(a.p.discoveredAt));

function card(it: Item) {
  const { post, p } = it;
  return {
    id: it.id, title: p.titleZh ?? post.text.slice(0, 40), summary: p.translationZh, reason: p.reasonZh ? `【DEMO】${p.reasonZh}` : null,
    source: { id: p.sourceId, name: `DEMO：@${post.handle}` }, publishedAt: post.createdAt, timelineAt: p.discoveredAt,
    category: p.category, tags: p.tags, score: p.score, selected: p.selected, channel: "x" as const,
    x: { authorName: post.authorName, handle: post.handle, avatarUrl: null, media: [], article: false, quoted: null },
  };
}
const day = (iso: string) => new Date(Date.parse(iso) + 8 * 3600_000).toISOString().slice(0, 10);
function filtered(q: URLSearchParams, selectedOnly: boolean) {
  const category = q.get("category"), tag = q.get("tag"), text = q.get("q")?.toLowerCase();
  return all.filter(({ p, post }) => (!selectedOnly || p.selected) && (!category || p.category === category) && (!tag || p.tags.includes(tag))
    && (!text || `${p.titleZh} ${p.translationZh} ${post.text}`.toLowerCase().includes(text)));
}
const counts = (list: Item[]) => list.reduce<Record<string, number>>((n, it) => ((n[day(it.p.discoveredAt)] = (n[day(it.p.discoveredAt)] ?? 0) + 1), n), {});
const filters = (q: URLSearchParams) => ({ channel: "all", category: q.get("category"), tag: q.get("tag") });
const hot = () => all.filter((it) => it.p.selected).sort((a, b) => b.p.score - a.p.score).slice(0, 6);

function detail(it: Item) {
  const { post, p } = it;
  return {
    ...card(it), originalTitle: post.text.split("\n")[0], links: { original: post.url }, discoveredAt: p.discoveredAt, story: null, publishedDay: null,
    x: { authorName: post.authorName, handle: post.handle, avatarUrl: null, media: [], article: false, quoted: null },
    readingMode: "full", author: post.handle,
    body: { zh: html(p.translationZh), original: null, zhKind: post.lang === "zh" ? "original" : "translation", complete: true },
    outline: [], relatedStories: [], topics: [], tagTopics: {}, daily: null, indexable: false, googleNoindex: true, markdownAvailable: false,
    group: null, hasTranslation: false, bodyLanguage: "zh", mentions: [],
  };
}
function original(it: Item) {
  const d = detail(it);
  return { ...d, body: { zh: null, original: html(it.post.text), zhKind: d.body.zhKind, complete: true }, bodyLanguage: "original" };
}

function route(url: URL): unknown {
  const q = url.searchParams;
  const p = url.pathname.replace(/^\/api\/site\/en/, "/api/site");
  if (p === "/api/site/meta") return { changelogVersion: "demo" };
  if (p === "/api/health") return { ok: true, demo: true };
  if (p === "/api/site/timeline") {
    const list = filtered(q, true);
    return { filters: filters(q), cards: list.map((it) => ({ key: it.id, anchorAt: it.p.discoveredAt, item: card(it), group: null })), nextCursor: null, dayCounts: counts(list),
      hot: hot().map((it, i) => ({ rank: i + 1, title: it.p.titleZh, heat: it.p.score, trend: "new", storyPublicId: null, itemId: it.id, participants: [{ name: `@${it.post.handle}`, kind: "editorial" }], participantCount: 1 })) };
  }
  if (p === "/api/site/pool") {
    const list = filtered(q, false);
    return { filters: { ...filters(q), q: q.get("q"), tab: "time" }, items: list.map(card), tagTopics: {}, page: 1, pageCount: 1, total: list.length, todayCount: list.length, freshness: all[0]?.p.discoveredAt ?? new Date().toISOString() };
  }
  const m = /^\/api\/site\/items\/([^/]+)(\/original)?$/.exec(p);
  if (m) { const it = all.find((x) => x.id === m[1]); return it ? (m[2] ? original(it) : detail(it)) : undefined; }
  if (p === "/api/site/hot") {
    return { computedAt: all[0]?.p.discoveredAt ?? null, windowHours: 48, entries: hot().map((it, i) => ({
      rank: i + 1, story: { publicId: it.id, title: it.p.titleZh }, heat: it.p.score, trend: "new", trendPct: null, badges: ["new"], participantCount: 1, sourceCount: 1,
      sourceNames: [`DEMO：@${it.post.handle}`], participants: [{ name: `@${it.post.handle}`, kind: "editorial" }], spark: [], summary: it.p.translationZh, latest: it.p.reasonZh, cover: null })) };
  }
  if (p === "/api/site/topics") {
    return { groups: topicsFile.groups, topics: topicsFile.topics.map((t) => {
      const list = all.filter((it) => it.p.selected && (t.tags ?? []).some((tag: string) => it.p.tags.includes(tag)));
      return { slug: t.slug, name: t.name, group: t.group, definition: t.definition, brand: null, total: list.length, recent: list.length, indexable: false,
        latest: list[0] ? { id: list[0].id, title: list[0].p.titleZh, at: list[0].p.discoveredAt } : null };
    }) };
  }
  if (p === "/api/site/search/suggestions") return { topics: topicsFile.topics.slice(0, 6).map((t) => ({ slug: t.slug, name: t.name, group: t.group })), hot: [] };
  if (p === "/api/site/stats") {
    return { sources: 300, sourceKinds: { x_search: 300 }, items: pipe.items.length, selected: all.filter((x) => x.p.selected).length, dailies: 0,
      day: { collected: pipe.items.length, selected: all.filter((x) => x.p.selected).length },
      sampleSources: posts.posts.slice(0, 14).map((x) => ({ name: `DEMO：@${x.handle}`, kind: "x_search", heatOnly: false })),
      latest: all.filter((x) => x.p.selected).slice(0, 5).map((x) => ({ id: x.id, title: x.p.titleZh, source: `DEMO：@${x.post.handle}` })) };
  }
  if (p === "/api/site/contact") return { wechatQr: null, feishuQr: null, makerAvatar: null };
  if (p === "/api/site/changelog") return { latestVersion: "demo", releases: [] };
  if (p.startsWith("/api/site/reports/")) return undefined;
  if (p === "/api/site/track") return null;
  return undefined;
}

const port = Number(process.env.API_PORT || 3001);
createServer((req, res) => {
  const url = new URL(req.url!, "http://demo");
  // Brand icons and the manifest the web server forwards here.
  const asset = /^\/(favicon\.ico|icon\.png|icon-192\.png|apple-icon\.png|logo\.svg)$/.exec(url.pathname);
  if (asset) {
    const types: Record<string, string> = { ico: "image/x-icon", png: "image/png", svg: "image/svg+xml" };
    res.writeHead(200, { "content-type": types[asset[1]!.split(".").pop()!]!, "cache-control": "public, max-age=300" });
    return res.end(readFileSync(path.join(ROOT, "site/brand", asset[1]!)));
  }
  const body = route(url);
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("x-traderhot-dataset", "DEMO");
  if (body === null) { res.statusCode = 204; return res.end(); }
  if (body === undefined) { res.statusCode = 404; return res.end(JSON.stringify({ code: "not_found", demo: true })); }
  res.end(JSON.stringify(body));
}).listen(port, process.env.API_HOST || "0.0.0.0", () => console.log(JSON.stringify({ msg: "traderhot demo api", port, categories: CATEGORIES.length, items: all.length })));
