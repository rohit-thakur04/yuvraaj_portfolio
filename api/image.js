// Public: GET /api/image?id=... → an image uploaded from the Blog Manager
const { redis } = require('./_store');

module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || '');
  if (!/^[a-f0-9]{24}$/.test(id)) { res.statusCode = 404; return res.end('Not found'); }
  try {
    const dataUrl = await redis(['GET', `blog:img:${id}`]);
    const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/.exec(dataUrl || '');
    if (!m) { res.statusCode = 404; return res.end('Not found'); }
    res.statusCode = 200;
    res.setHeader('Content-Type', m[1]);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.end(Buffer.from(m[2], 'base64'));
  } catch (e) {
    res.statusCode = 500;
    res.end('Error');
  }
};
