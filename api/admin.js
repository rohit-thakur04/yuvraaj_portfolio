// Private: POST /api/admin – used only by the Blog Manager page (/admin).
// Protected by the ADMIN_PASSWORD environment variable (set in Vercel).
const crypto = require('crypto');
const { storageReady, readPosts, writePosts, writeImage, sortPosts, send } = require('./_store');

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_IMAGE_CHARS = 1400000; // ~1 MB image after base64

function passwordOk(given) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real || !given) return false;
  const a = crypto.createHash('sha256').update(String(given)).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

function str(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max);
}

function cleanPost(p) {
  return {
    title: str(p.title, 200),
    slug: str(p.slug, 120).toLowerCase(),
    date: /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : new Date().toISOString().slice(0, 10),
    cover: str(p.cover, 500),
    cover_alt: str(p.cover_alt, 200),
    video: str(p.video, 500),
    excerpt: str(p.excerpt, 400),
    keywords: str(p.keywords, 500),
    body: str(p.body, 100000),
    draft: Boolean(p.draft),
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });

  if (!process.env.ADMIN_PASSWORD) {
    return send(res, 500, { error: 'ADMIN_PASSWORD is not set in Vercel → Settings → Environment Variables.' });
  }
  if (!passwordOk(req.headers['x-admin-password'])) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return send(res, 401, { error: 'Wrong password.' });
  }

  const body = req.body || {};
  const action = body.action;

  if (action === 'login') return send(res, 200, { ok: true, storage: storageReady() });

  if (!storageReady()) {
    return send(res, 500, { error: 'GITHUB_TOKEN is not set in Vercel → Settings → Environment Variables, so posts cannot be saved yet.' });
  }

  try {
    if (action === 'list') {
      const { posts } = await readPosts();
      return send(res, 200, { posts: sortPosts(posts) });
    }

    if (action === 'save') {
      const post = cleanPost(body.post || {});
      const original = str(body.originalSlug, 120);
      if (!post.title) return send(res, 400, { error: 'Title is required.' });
      if (!SLUG_RE.test(post.slug)) return send(res, 400, { error: 'Slug may only contain lowercase letters, numbers and hyphens.' });
      if (!post.body && !post.video) return send(res, 400, { error: 'Add article text or a video link.' });

      const { posts, sha } = await readPosts();
      const clash = posts.find((p) => p.slug === post.slug && p.slug !== original);
      if (clash) return send(res, 400, { error: `Another post already uses the slug "${post.slug}".` });

      const idx = original ? posts.findIndex((p) => p.slug === original) : -1;
      if (idx >= 0) posts[idx] = post; else posts.push(post);
      await writePosts(sortPosts(posts), sha, `Blog: ${idx >= 0 ? 'update' : 'add'} "${post.title}"`);
      return send(res, 200, { ok: true, post });
    }

    if (action === 'delete') {
      const slug = str(body.slug, 120);
      const { posts, sha } = await readPosts();
      const gone = posts.find((p) => p.slug === slug);
      if (!gone) return send(res, 200, { ok: true });
      await writePosts(posts.filter((p) => p.slug !== slug), sha, `Blog: delete "${gone.title}"`);
      return send(res, 200, { ok: true });
    }

    if (action === 'upload') {
      const m = /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl || ''));
      if (!m) return send(res, 400, { error: 'Only JPG, PNG, WEBP or GIF images.' });
      if (m[2].length > MAX_IMAGE_CHARS) return send(res, 400, { error: 'Image is too large (max about 1 MB).' });
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
      const name = `${new Date().toISOString().slice(0, 10)}-${crypto.randomBytes(5).toString('hex')}.${ext}`;
      await writeImage(`images/blog/${name}`, m[2], `Blog: upload image ${name}`);
      return send(res, 200, { url: `/images/blog/${name}` });
    }

    return send(res, 400, { error: 'Unknown action.' });
  } catch (e) {
    if (e.status === 409) return send(res, 409, { error: 'The blog was changed at the same moment. Please click Save again.' });
    if (e.status === 401) {
      return send(res, 500, { error: 'GitHub says the token is invalid or expired (401). Create/regenerate the token, update GITHUB_TOKEN in Vercel and redeploy.' });
    }
    if (e.status === 403) {
      return send(res, 500, { error: 'GitHub says the token is not allowed to write (403): ' + e.message + '. Set Repository permissions → Contents to "Read and write" on the token.' });
    }
    if (e.status === 404) {
      return send(res, 500, { error: 'GitHub cannot see the repository with this token (404). Give the token access to the yuvraaj_portfolio repository.' });
    }
    return send(res, 500, { error: 'Server error: ' + e.message });
  }
};
