// Shared helper (not a public route – files starting with "_" are ignored by Vercel).
// No database: posts live in content/posts.json and photos in images/blog/ inside the GitHub repo.
// Saving commits the file through the GitHub API; Vercel redeploys automatically (about a minute).
//
// Vercel environment variables:
//   GITHUB_TOKEN   – fine-grained token with "Contents: Read and write" on this repo (required)
//   GITHUB_REPO    – optional, default "rohit-thakur04/yuvraaj_portfolio"
//   GITHUB_BRANCH  – optional, default "master"

const TOKEN = process.env.GITHUB_TOKEN;
const REPO = process.env.GITHUB_REPO || 'rohit-thakur04/yuvraaj_portfolio';
const BRANCH = process.env.GITHUB_BRANCH || 'master';
const POSTS_PATH = 'content/posts.json';

function storageReady() {
  return Boolean(TOKEN);
}

async function gh(path, options = {}) {
  if (!TOKEN) throw new Error('GITHUB_TOKEN is not set in Vercel → Settings → Environment Variables.');
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'yd-blog-manager',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(data.message || `GitHub error ${r.status}`);
    err.status = r.status;
    throw err;
  }
  return data;
}

// Always read the latest version from GitHub (the deployed copy may be a minute behind).
async function readPosts() {
  const file = await gh(`${POSTS_PATH}?ref=${encodeURIComponent(BRANCH)}`);
  const json = JSON.parse(Buffer.from(file.content || '', 'base64').toString('utf8') || '{"posts":[]}');
  return { posts: Array.isArray(json.posts) ? json.posts : [], sha: file.sha };
}

async function writePosts(posts, sha, message) {
  const content = Buffer.from(JSON.stringify({ posts }, null, 2) + '\n', 'utf8').toString('base64');
  await gh(POSTS_PATH, {
    method: 'PUT',
    body: JSON.stringify({ message, content, sha, branch: BRANCH }),
  });
}

async function writeImage(path, base64, message) {
  await gh(path, {
    method: 'PUT',
    body: JSON.stringify({ message, content: base64, branch: BRANCH }),
  });
}

function sortPosts(posts) {
  return posts.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

module.exports = { storageReady, readPosts, writePosts, writeImage, sortPosts, send };
