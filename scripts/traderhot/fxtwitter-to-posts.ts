// 抓取层骨架：按任务书的方案从 FxTwitter 公开接口逐个抓 sources.json 里的账号，转成 traderhot.posts.v1。
// 本轮交付时运行环境没有外网，这个脚本没有对真实接口跑过（BUILD-REPORT.md 已注明）；FxTwitter 的响应字段以实际返回为准，
// 映射集中在 toPost()，字段对不上只改那一处。
//
// 两种用法：
//   1) 在线抓取（在能上网的机器上）：
//      node scripts/traderhot/fxtwitter-to-posts.ts fetch --out import/posts.json [--from 1] [--to 300] [--delay 2500]
//      串行、每个账号之间至少间隔 --delay 毫秒（不得低于 2000）；遇到 429 立即停手，按 Retry-After 冷却（默认 15 分钟）后
//      从同一个账号继续，连续两次 429 就结束本轮，并在 accounts[] 里记录停在第几个；失败的账号如实记 failed，不编造帖子。
//   2) 离线转换（已经用别的工具把 FxTwitter 的原始 JSON 存成文件）：
//      node scripts/traderhot/fxtwitter-to-posts.ts convert --dir raw/ --out import/posts.json
//      raw/ 下每个文件名为 <handle>.json，内容是该账号接口的原始响应。
//
// 产出的文件再用 scripts/traderhot/import-posts.ts 导入。只依赖 Node 24 自带的 fetch，不需要装包。
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { AccountResultV1, PostMediaV1, PostsFileV1, PostV1 } from "./posts-format.ts";

const ENDPOINT = process.env.FXTWITTER_BASE ?? "https://api.fxtwitter.com";
const ROOT = path.resolve(import.meta.dirname, "../..");

/** The 300 handles, in the order of industry/sources.json (the index is "第几个"). */
function handles(): string[] {
  const file = JSON.parse(readFileSync(path.join(ROOT, "industry/sources.json"), "utf8")) as { sources: Array<{ id: string; config: { query?: string } }> };
  return file.sources.map((s) => /from:([A-Za-z0-9_]+)/.exec(s.config.query ?? "")?.[1] ?? s.id.replace(/^x-/, ""));
}

// ---- mapping: FxTwitter → traderhot.posts.v1 --------------------------------------------------------
// FxTwitter answers /<handle> with { code, user: {...} } and /<handle>/status/<id> with { code, tweet: {...} }.
// Some deployments also return recent posts (e.g. `tweets`, `timeline` or `user.tweets`); the reader below accepts
// any of them. A response without posts yields an account with status "empty", never invented posts.
type Fx = Record<string, any>;

function postsIn(json: Fx): Fx[] {
  const list = json.tweets ?? json.timeline ?? json.user?.tweets ?? json.results ?? (json.tweet ? [json.tweet] : []);
  return Array.isArray(list) ? list : [];
}

function mediaOf(t: Fx): PostMediaV1[] {
  const all = t.media?.all ?? [...(t.media?.photos ?? []), ...(t.media?.videos ?? [])];
  return (Array.isArray(all) ? all : []).filter((m: Fx) => m?.url).map((m: Fx) => ({
    kind: m.type === "video" || m.type === "gif" ? "video" : "image",
    url: String(m.url), width: m.width ?? null, height: m.height ?? null, alt: m.altText ?? null, poster: m.thumbnail_url ?? null,
  }));
}

function createdAt(t: Fx): string | null {
  if (typeof t.created_timestamp === "number") return new Date(t.created_timestamp * 1000).toISOString();
  const d = t.created_at ? new Date(t.created_at) : null;
  return d && Number.isFinite(d.getTime()) ? d.toISOString() : null;
}

export function toPost(t: Fx, handle: string): PostV1 | null {
  const id = String(t.id ?? t.id_str ?? "");
  const at = createdAt(t);
  const text = typeof t.raw_text?.text === "string" ? t.raw_text.text : typeof t.text === "string" ? t.text : "";
  if (!/^\d+$/.test(id) || !at || !text.trim()) return null;
  const author = t.author ?? {};
  // A post of another account (a retweet shown on the timeline) is not this source's post.
  if (author.screen_name && String(author.screen_name).toLowerCase() !== handle.toLowerCase()) return null;
  const q = t.quote;
  return {
    tweetId: id, handle: author.screen_name ?? handle, authorName: author.name ?? handle, authorUserId: author.id ?? null,
    avatarUrl: author.avatar_url ?? null, text, createdAt: at, lang: t.lang ?? null, url: t.url ?? null,
    replyTo: t.replying_to_status ?? null,
    quoted: q?.id && q?.text ? { tweetId: String(q.id), handle: q.author?.screen_name ?? "", authorName: q.author?.name ?? "", text: q.text, url: q.url ?? "", media: mediaOf(q) } : null,
    media: mediaOf(t),
    metrics: { likes: t.likes ?? null, retweets: t.retweets ?? null, replies: t.replies ?? null, views: t.views ?? null },
  };
}

function account(index: number, handle: string, json: Fx | null, extra: Partial<AccountResultV1>): { result: AccountResultV1; posts: PostV1[] } {
  const posts = json ? postsIn(json).map((t) => toPost(t, handle)).filter((p): p is PostV1 => p !== null) : [];
  const status = extra.status ?? (posts.length ? "ok" : "empty");
  return { result: { index, handle, status, postCount: posts.length, fetchedAt: new Date().toISOString(), httpStatus: null, error: null, ...extra }, posts };
}

function write(out: string, accounts: AccountResultV1[], posts: PostV1[], note: string) {
  const file: PostsFileV1 = {
    format: "traderhot.posts.v1", dataset: "real", collectedAt: new Date().toISOString(),
    collector: { name: "fxtwitter-to-posts", version: "1", endpoint: ENDPOINT, note }, accounts, posts,
  };
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, JSON.stringify(file, null, 2));
  const by = accounts.reduce<Record<string, number>>((n, a) => ((n[a.status] = (n[a.status] ?? 0) + 1), n), {});
  console.log(JSON.stringify({ out, accounts: accounts.length, posts: posts.length, ...by, sourcesWithPosts: accounts.filter((a) => a.postCount > 0).length }));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const arg = (name: string, fallback?: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};

async function fetchAll() {
  const all = handles();
  const from = Math.max(1, Number(arg("from", "1")));
  const to = Math.min(all.length, Number(arg("to", String(all.length))));
  const delay = Math.max(2000, Number(arg("delay", "2500")));
  const out = arg("out", "import/posts.json")!;
  const accounts: AccountResultV1[] = [];
  const posts: PostV1[] = [];
  let stoppedAt: number | null = null;
  for (let i = from; i <= to; i++) {
    const handle = all[i - 1]!;
    let tries = 0;
    for (;;) {
      try {
        const res = await fetch(`${ENDPOINT}/${encodeURIComponent(handle)}`, { headers: { "user-agent": "TraderHotBot/1.0", accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
        if (res.status === 429) {
          tries += 1;
          const wait = Math.max(60, Number(res.headers.get("retry-after")) || 900) * 1000;
          console.error(`429 at #${i} @${handle}; cooling down ${wait / 1000}s (try ${tries})`);
          if (tries >= 2) { stoppedAt = i; accounts.push(account(i, handle, null, { status: "rate_limited", httpStatus: 429, error: "429 twice; stopped here" }).result); break; }
          await sleep(wait);
          continue;
        }
        if (!res.ok) { accounts.push(account(i, handle, null, { status: "failed", httpStatus: res.status, error: `HTTP ${res.status}` }).result); break; }
        const r = account(i, handle, (await res.json()) as Fx, { httpStatus: res.status });
        accounts.push(r.result);
        posts.push(...r.posts);
        break;
      } catch (error) {
        accounts.push(account(i, handle, null, { status: "failed", error: String((error as Error).message ?? error) }).result);
        break;
      }
    }
    if (stoppedAt !== null) break;
    console.error(`#${i} @${handle}: ${accounts.at(-1)!.status} (${accounts.at(-1)!.postCount})`);
    await sleep(delay);
  }
  const last = stoppedAt ?? to;
  for (let i = last + 1; i <= to; i++) accounts.push({ index: i, handle: all[i - 1]!, status: "not_attempted", postCount: 0 });
  write(out, accounts, posts, stoppedAt ? `stopped at #${stoppedAt} after repeated 429` : `fetched #${from}-#${to}`);
}

function convertDir() {
  const dir = arg("dir")!;
  const out = arg("out", "import/posts.json")!;
  const all = handles();
  const files = new Map(readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => [f.replace(/\.json$/, "").toLowerCase(), f]));
  const accounts: AccountResultV1[] = [];
  const posts: PostV1[] = [];
  all.forEach((handle, k) => {
    const f = files.get(handle.toLowerCase());
    if (!f) { accounts.push({ index: k + 1, handle, status: "not_attempted", postCount: 0 }); return; }
    try {
      const r = account(k + 1, handle, JSON.parse(readFileSync(path.join(dir, f), "utf8")) as Fx, {});
      accounts.push(r.result);
      posts.push(...r.posts);
    } catch (error) {
      accounts.push({ index: k + 1, handle, status: "failed", postCount: 0, error: `unreadable: ${(error as Error).message}` });
    }
  });
  write(out, accounts, posts, `converted from ${dir}`);
}

const mode = process.argv[2];
if (mode === "fetch") await fetchAll();
else if (mode === "convert") convertDir();
else console.error("usage: fxtwitter-to-posts.ts fetch|convert [--out file] [--from n --to n --delay ms] [--dir raw/]");
