// GitHub OAuth – step 2: GitHub sends the editor back here with a code.
// We swap the code for an access token and hand it to the /admin window (Decap CMS).

function readCookie(req, name) {
  const m = (req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}

function reply(res, origin, status, payload) {
  const message = `authorization:github:${status}:${JSON.stringify(payload)}`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Set-Cookie', 'decap_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
  res.end(`<!DOCTYPE html><html><body><p>Completing login…</p><script>
(function () {
  var origin = ${JSON.stringify(origin)};
  var message = ${JSON.stringify(message)};
  function receive(e) {
    if (e.origin !== origin) return;
    window.opener.postMessage(message, origin);
    window.removeEventListener('message', receive, false);
    setTimeout(function () { window.close(); }, 500);
  }
  window.addEventListener('message', receive, false);
  if (window.opener) window.opener.postMessage('authorizing:github', origin);
})();
</script></body></html>`);
}

module.exports = async (req, res) => {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const origin = `${proto}://${host}`;
  const { code, state } = req.query || {};

  if (!code || !state || state !== readCookie(req, 'decap_oauth_state')) {
    return reply(res, origin, 'error', { message: 'Login expired or invalid. Please try again.' });
  }

  try {
    const r = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.OAUTH_GITHUB_CLIENT_ID,
        client_secret: process.env.OAUTH_GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${origin}/api/callback`,
      }),
    });
    const data = await r.json();
    if (!data.access_token) {
      return reply(res, origin, 'error', { message: data.error_description || 'GitHub did not return a token.' });
    }
    return reply(res, origin, 'success', { token: data.access_token, provider: 'github' });
  } catch (err) {
    return reply(res, origin, 'error', { message: 'Could not reach GitHub. Please try again.' });
  }
};
