// TraderHot 帖子数据入口格式 traderhot.posts.v1（BUILD-REPORT.md 第 6 节有完整说明）。
// 真实抓取（任何来源：FxTwitter、付费 API、手工导出）都先转成这个格式，再用 import-posts.ts 导入；DEMO 数据用同一格式。
// 这里只做结构校验，不改写内容：文字、数字、代码原样进入引擎。

export interface PostMediaV1 { kind: "image" | "video"; url: string; width?: number | null; height?: number | null; alt?: string | null; poster?: string | null }

export interface QuotedPostV1 { tweetId?: string | null; handle: string; authorName: string; text: string; url: string; media?: PostMediaV1[] }

export interface PostV1 {
  /** X 的帖子 id（纯数字字符串）。去重键 x:<tweetId>，与引擎 SocialData 采集一致。 */
  tweetId: string;
  /** 作者 handle，不带 @；必须是对应名单里已有的账号（real 对 industry/sources.json，demo 对 demo/sources.demo.json）。 */
  handle: string;
  authorName: string;
  authorUserId?: string | null;
  avatarUrl?: string | null;
  /** 帖子原文，保持换行，不做任何清洗或翻译。 */
  text: string;
  /** 发布时间，带时区的 ISO 8601（如 2026-12-08T14:31:05Z）。 */
  createdAt: string;
  lang?: string | null;
  /** 原帖地址，缺省时按 https://x.com/<handle>/status/<tweetId> 生成。 */
  url?: string | null;
  /** 回复的帖子 id；回复他人的帖子不导入（引擎同样排除回复）。 */
  replyTo?: string | null;
  quoted?: QuotedPostV1 | null;
  media?: PostMediaV1[];
  metrics?: { likes?: number | null; retweets?: number | null; replies?: number | null; views?: number | null };
}

export interface AccountResultV1 {
  /** 在信源名单里的序号（1–300），用来记录“抓到第几个”。 */
  index: number;
  handle: string;
  status: "ok" | "empty" | "failed" | "rate_limited" | "not_attempted";
  httpStatus?: number | null;
  error?: string | null;
  postCount: number;
  fetchedAt?: string | null;
}

export interface PostsFileV1 {
  format: "traderhot.posts.v1";
  /** real 是真实抓取，demo 是示例数据。导入脚本按这个字段把两者送进不同的信源，永不混用。 */
  dataset: "real" | "demo";
  collectedAt: string;
  collector: { name: string; version?: string; endpoint?: string; note?: string };
  accounts: AccountResultV1[];
  posts: PostV1[];
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const HANDLE = /^[A-Za-z0-9_]{1,15}$/;

/** Problems in a file, one line each; empty when it can be imported. */
export function validatePostsFile(f: unknown): string[] {
  const p: string[] = [];
  const x = f as Partial<PostsFileV1>;
  if (!x || typeof x !== "object") return ["not a JSON object"];
  if (x.format !== "traderhot.posts.v1") p.push(`format must be "traderhot.posts.v1" (got ${JSON.stringify(x.format)})`);
  if (x.dataset !== "real" && x.dataset !== "demo") p.push(`dataset must be "real" or "demo"`);
  if (!Array.isArray(x.posts)) p.push("posts[] missing");
  if (!Array.isArray(x.accounts)) p.push("accounts[] missing");
  const seen = new Set<string>();
  for (const [i, post] of (x.posts ?? []).entries()) {
    const at = `posts[${i}]`;
    if (!/^\d{1,25}$/.test(String(post?.tweetId ?? ""))) p.push(`${at}.tweetId must be a numeric string`);
    else if (seen.has(post.tweetId)) p.push(`${at}.tweetId ${post.tweetId} repeated`);
    else seen.add(post.tweetId);
    if (!HANDLE.test(String(post?.handle ?? ""))) p.push(`${at}.handle invalid (no @, 1–15 of A-Z a-z 0-9 _)`);
    if (typeof post?.text !== "string" || !post.text.trim()) p.push(`${at}.text empty`);
    if (!ISO.test(String(post?.createdAt ?? ""))) p.push(`${at}.createdAt must be ISO 8601 with a time zone`);
  }
  return p;
}
