// Shared storage helper (not a public route – files starting with "_" are ignored by Vercel).
// Storage: Upstash Redis (free) connected from Vercel → Storage / Marketplace.
// Vercel adds the env vars automatically: KV_REST_API_URL + KV_REST_API_TOKEN
// (or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

const POSTS_KEY = 'blog:posts';

function storageReady() {
  return Boolean(URL_ && TOKEN);
}

async function redis(command) {
  if (!storageReady()) throw new Error('STORAGE_NOT_CONNECTED');
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const data = await r.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

function siteOrigin(req) {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${proto}://${host}`;
}

// Starter posts shipped with the site (content/posts.json) are used until the first save.
async function seedPosts(req) {
  try {
    const r = await fetch(`${siteOrigin(req)}/content/posts.json`);
    if (!r.ok) return [];
    const data = await r.json();
    return Array.isArray(data.posts) ? data.posts : [];
  } catch (e) {
    return [];
  }
}

async function readPosts(req) {
  if (!storageReady()) return seedPosts(req);
  const raw = await redis(['GET', POSTS_KEY]);
  if (raw == null) return seedPosts(req);
  try { return JSON.parse(raw); } catch (e) { return []; }
}

async function writePosts(posts) {
  await redis(['SET', POSTS_KEY, JSON.stringify(posts)]);
}

function sortPosts(posts) {
  return posts.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
}

function send(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  Object.entries(headers).forEach(([k, v]) => res.setHeader(k, v));
  res.end(JSON.stringify(body));
}

module.exports = { redis, storageReady, readPosts, writePosts, sortPosts, send };
