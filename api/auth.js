// GitHub OAuth – step 1: send the editor to GitHub's login page.
// Used by the blog editor at /admin (Decap CMS) when the site is hosted on Vercel.
// Needs the Vercel environment variables OAUTH_GITHUB_CLIENT_ID and OAUTH_GITHUB_CLIENT_SECRET.
const crypto = require('crypto');

module.exports = (req, res) => {
  const clientId = process.env.OAUTH_GITHUB_CLIENT_ID;
  if (!clientId) {
    res.statusCode = 500;
    res.end('OAUTH_GITHUB_CLIENT_ID is not set in Vercel environment variables.');
    return;
  }

  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const redirectUri = `${proto}://${host}/api/callback`;
  const scope = (req.query && req.query.scope) || 'repo,user';
  const state = crypto.randomBytes(16).toString('hex');

  // remember the state for 10 minutes to protect against forged callbacks
  res.setHeader('Set-Cookie', `decap_oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);

  const url = 'https://github.com/login/oauth/authorize?' + new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope,
    state,
  });

  res.statusCode = 302;
  res.setHeader('Location', url);
  res.end();
};
