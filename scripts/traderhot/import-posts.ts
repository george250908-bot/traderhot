// 把 traderhot.posts.v1 文件导入引擎：每条帖子按 X 帖子的身份（x:<tweetId>）存进对应账号的信源，然后排进处理队列
// （预筛 → 两次评分 → 结构化 → 翻译与写作 → 归组 → 展示），和引擎自己采到的 X 帖子走完全一样的链路。
//
//   docker compose run --rm -v "$PWD/import:/app/import:ro" api node scripts/traderhot/import-posts.ts /app/import/posts.json
//   加 --dry-run 只校验、统计，不写库。
//
// 规则：
// - dataset=real 只进 industry/sources.json 的信源（id x-<handle 小写>）；dataset=demo 只进 demo/sources.demo.json 的信源
//   （id demo-x-<handle 小写>，带 DEMO 标签）。不在对应名单里的账号整条拒收，不自动建信源；真实与示例数据永不混用。
// - 回复他人的帖子跳过；同一 tweetId 重复导入不会重复入库（引擎按 identity 去重，内容有变才记新修订）。
// - 文字原样入库，脚本不翻译、不改写、不补字段；翻译与评分由 worker 调模型完成（需要 .env 里的 LLM_* 和 MODEL_CALLS_ENABLED=true）。
import { readFileSync } from "node:fs";
import { closeDb, sql } from "@aihot/backend/db";
import { stopBoss } from "@aihot/backend/jobs/queue";
import { queueProcessing } from "@aihot/backend/jobs/content";
import { upsertMaterial, type MediaItem, type XPostData } from "@aihot/backend/content/materials";
import { installModules } from "@aihot/backend/modules";
import { SERVER_MODULES } from "@aihot/site/modules/server";
import { validatePostsFile, type PostsFileV1, type PostV1 } from "./posts-format.ts";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const dryRun = args.includes("--dry-run");
if (!file) throw new Error("usage: node scripts/traderhot/import-posts.ts <posts.json> [--dry-run]");

const data = JSON.parse(readFileSync(file, "utf8")) as PostsFileV1;
const problems = validatePostsFile(data);
if (problems.length) {
  console.error(`refused: ${problems.length} problem(s)\n- ${problems.slice(0, 30).join("\n- ")}`);
  process.exit(1);
}

const prefix = data.dataset === "demo" ? "demo-x-" : "x-";
const media = (m: PostV1["media"]): MediaItem[] =>
  (m ?? []).filter((x) => x?.url).map((x) => ({ kind: x.kind, url: x.url, width: x.width ?? null, height: x.height ?? null, alt: x.alt ?? null, poster: x.poster ?? null }));

installModules(SERVER_MODULES);
const stats = { posts: data.posts.length, created: 0, unchanged: 0, queued: 0, skippedReply: 0, unknownSource: 0, wrongDataset: 0 };
const unknown = new Set<string>();
try {
  const known = new Map((await sql<{ id: string; tags: string[] }[]>`SELECT id, tags FROM sources WHERE kind = 'x_search'`).map((r) => [r.id, r.tags]));
  for (const p of data.posts) {
    const sourceId = `${prefix}${p.handle.toLowerCase()}`;
    const tags = known.get(sourceId);
    if (!tags) { stats.unknownSource += 1; unknown.add(p.handle); continue; }
    // Physical separation: a DEMO source never takes real posts, and the other way round.
    if (tags.includes("DEMO") !== (data.dataset === "demo")) { stats.wrongDataset += 1; continue; }
    if (p.replyTo) { stats.skippedReply += 1; continue; }
    if (dryRun) { stats.created += 1; continue; }
    const url = p.url || `https://x.com/${p.handle}/status/${p.tweetId}`;
    const firstLine = p.text.split("\n").find((l) => l.trim())?.trim() ?? p.text.trim();
    const xPost: XPostData = {
      tweetId: p.tweetId, authorUserId: p.authorUserId ?? null, authorName: p.authorName, handle: p.handle, avatarUrl: p.avatarUrl ?? null,
      text: p.text, lang: p.lang ?? null, replyTo: null, media: media(p.media),
      quoted: p.quoted
        ? { tweetId: p.quoted.tweetId ?? null, authorName: p.quoted.authorName, handle: p.quoted.handle, text: p.quoted.text, url: p.quoted.url, media: media(p.quoted.media) }
        : null,
    };
    const at = new Date(p.createdAt);
    const res = await upsertMaterial({
      sourceId, url, identityKey: `x:${p.tweetId}`,
      title: firstLine.length > 140 ? `${firstLine.slice(0, 137)}...` : firstLine,
      author: p.handle, language: p.lang ?? null, publishedAt: at, publicationTime: at.toISOString(),
      bodyText: [p.text, p.quoted ? `\n\n【引用 @${p.quoted.handle}】${p.quoted.text}` : ""].join("").trim(), bodyStatus: "ok",
      xPost, media: xPost.media,
      raw: { favorite: p.metrics?.likes ?? null, retweet: p.metrics?.retweets ?? null, views: p.metrics?.views ?? null, traderhot: { dataset: data.dataset, collector: data.collector.name, collectedAt: data.collectedAt } },
      via: "traderhot-import",
    });
    if (res.created) stats.created += 1; else stats.unchanged += 1;
    if (res.processingNeeded && (await queueProcessing(res.articleId))) stats.queued += 1;
  }
  const accounts = data.accounts.reduce<Record<string, number>>((n, a) => ((n[a.status] = (n[a.status] ?? 0) + 1), n), {});
  console.log(JSON.stringify({ file, dataset: data.dataset, dryRun, ...stats, unknownHandles: [...unknown].slice(0, 50), accounts }, null, 2));
} finally {
  await stopBoss();
  await closeDb();
}
