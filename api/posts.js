// Public: GET /api/posts → all published posts (newest first)
const { readPosts, sortPosts, send } = require('./_store');

module.exports = async (req, res) => {
  try {
    const posts = sortPosts((await readPosts(req)).filter((p) => p && p.title && !p.draft));
    // short CDN cache so new posts appear within seconds
    send(res, 200, { posts }, { 'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=60' });
  } catch (e) {
    send(res, 500, { error: 'Could not load posts.' });
  }
};
