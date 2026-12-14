/* Blog Manager – talks to /api/admin with the admin password */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'yd-admin-pw';
  var password = sessionStorage.getItem(KEY) || '';
  var posts = [];
  var editing = null;        // original slug of the post being edited (null = new)
  var slugTouched = false;
  var localImages = {};      // freshly uploaded photos, shown before the site redeploys

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function slugify(s) {
    return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function fmtDate(d) {
    var dt = new Date(d);
    return isNaN(dt) ? d : dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  var toastTimer;
  function toast(msg, isErr) {
    var t = $('toast');
    t.textContent = msg;
    t.className = 'adm-toast' + (isErr ? ' err' : '');
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, isErr ? 6000 : 3000);
  }

  function api(action, data) {
    return fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Password': password },
      body: JSON.stringify(Object.assign({ action: action }, data || {}))
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401) { logout(); throw new Error(j.error || 'Wrong password.'); }
        if (!r.ok) throw new Error(j.error || ('Error ' + r.status));
        return j;
      });
    });
  }

  function show(view) {
    $('view-list').hidden = view !== 'list';
    $('view-editor').hidden = view !== 'editor';
    window.scrollTo(0, 0);
  }

  /* ---------- login ---------- */
  function enterApp(storageOk) {
    $('view-login').hidden = true;
    $('view-app').hidden = false;
    var b = $('banner');
    if (!storageOk) {
      b.innerHTML = '<strong>Saving is not set up yet.</strong> Add the <code>GITHUB_TOKEN</code> environment variable in Vercel (see README), then redeploy.';
      b.hidden = false;
    } else {
      b.hidden = true;
    }
    loadList();
  }

  function logout() {
    sessionStorage.removeItem(KEY);
    password = '';
    $('view-app').hidden = true;
    $('view-login').hidden = false;
    $('pw').value = '';
  }

  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('login-error');
    err.hidden = true;
    password = $('pw').value;
    api('login').then(function (j) {
      sessionStorage.setItem(KEY, password);
      enterApp(j.storage);
    }).catch(function (ex) {
      err.textContent = ex.message;
      err.hidden = false;
    });
  });
  $('logout').addEventListener('click', logout);

  /* ---------- list ---------- */
  function loadList() {
    show('list');
    $('post-count').textContent = 'Loading…';
    api('list').then(function (j) {
      posts = j.posts || [];
      renderList();
    }).catch(function (ex) {
      $('post-count').textContent = '';
      $('post-rows').innerHTML = '<tr><td colspan="4" class="adm-empty">' + esc(ex.message) + '</td></tr>';
    });
  }

  function renderList() {
    var pub = posts.filter(function (p) { return !p.draft; }).length;
    $('post-count').textContent = posts.length + ' post' + (posts.length === 1 ? '' : 's') + ' · ' + pub + ' published';
    if (!posts.length) {
      $('post-rows').innerHTML = '<tr><td colspan="4" class="adm-empty">No posts yet. Click “New Post” to write the first one.</td></tr>';
      return;
    }
    $('post-rows').innerHTML = posts.map(function (p) {
      return '<tr>' +
        '<td><span class="t">' + esc(p.title) + (p.video ? '<span class="vid">VIDEO</span>' : '') + '</span>' +
        '<span class="s">/blog/post.html?slug=' + esc(p.slug) + '</span></td>' +
        '<td>' + esc(fmtDate(p.date)) + '</td>' +
        '<td><span class="pill ' + (p.draft ? 'draft">Draft' : 'pub">Published') + '</span></td>' +
        '<td class="r">' +
          '<button class="adm-link" data-edit="' + esc(p.slug) + '">Edit</button>' +
          (p.draft ? '' : '<a class="adm-link" target="_blank" rel="noopener" href="/blog/post.html?slug=' + encodeURIComponent(p.slug) + '">View</a>') +
          '<button class="adm-link del" data-del="' + esc(p.slug) + '">Delete</button>' +
        '</td></tr>';
    }).join('');
  }

  $('post-rows').addEventListener('click', function (e) {
    var ed = e.target.closest('[data-edit]');
    var del = e.target.closest('[data-del]');
    if (ed) openEditor(posts.filter(function (p) { return p.slug === ed.dataset.edit; })[0]);
    if (del) {
      var p = posts.filter(function (x) { return x.slug === del.dataset.del; })[0];
      if (p && confirm('Delete “' + p.title + '”? This cannot be undone.')) {
        api('delete', { slug: p.slug }).then(function () { toast('Post deleted. The blog updates in about a minute.'); loadList(); })
          .catch(function (ex) { toast(ex.message, true); });
      }
    }
  });

  $('new-post').addEventListener('click', function () { openEditor(null); });
  $('back-to-list').addEventListener('click', function () {
    if (!dirty || confirm('Leave without saving your changes?')) loadList();
  });

  /* ---------- editor ---------- */
  var dirty = false;
  var F = {
    title: $('f-title'), slug: $('f-slug'), excerpt: $('f-excerpt'), body: $('f-body'),
    date: $('f-date'), status: $('f-status'), cover: $('f-cover'), coverAlt: $('f-cover-alt'),
    video: $('f-video'), keywords: $('f-keywords')
  };

  function openEditor(p) {
    editing = p ? p.slug : null;
    slugTouched = Boolean(p);
    $('editor-title').textContent = p ? 'Edit Post' : 'New Post';
    F.title.value = p ? p.title : '';
    F.slug.value = p ? p.slug : '';
    F.excerpt.value = p ? (p.excerpt || '') : '';
    F.body.value = p ? (p.body || '') : '';
    F.date.value = p ? p.date : today();
    F.status.value = p && p.draft ? 'draft' : 'published';
    F.cover.value = p ? (p.cover || '') : '';
    F.coverAlt.value = p ? (p.cover_alt || '') : '';
    F.video.value = p ? (p.video || '') : '';
    F.keywords.value = p ? (p.keywords || '') : '';
    setPreviewMode(false);
    updateCover();
    updateVideo();
    updateLiveLink(p && !p.draft ? p.slug : null);
    dirty = false;
    show('editor');
    F.title.focus();
  }

  function updateLiveLink(slug) {
    var a = $('view-live');
    a.hidden = !slug;
    if (slug) a.href = '/blog/post.html?slug=' + encodeURIComponent(slug);
  }

  $('post-form').addEventListener('input', function () { dirty = true; });
  F.title.addEventListener('input', function () { if (!slugTouched) F.slug.value = slugify(F.title.value); });
  F.slug.addEventListener('input', function () { slugTouched = true; });
  F.slug.addEventListener('blur', function () { F.slug.value = slugify(F.slug.value); });
  window.addEventListener('beforeunload', function (e) {
    if (dirty && !$('view-editor').hidden) { e.preventDefault(); e.returnValue = ''; }
  });

  /* cover */
  function updateCover() {
    var url = F.cover.value.trim();
    var img = $('cover-preview');
    img.hidden = !url;
    $('cover-empty').hidden = Boolean(url);
    if (url) img.src = localImages[url] || url;
  }
  F.cover.addEventListener('input', updateCover);
  $('cover-remove').addEventListener('click', function () { F.cover.value = ''; dirty = true; updateCover(); });
  $('cover-file').addEventListener('change', function () {
    var file = this.files[0];
    this.value = '';
    if (!file) return;
    uploadImage(file).then(function (url) {
      F.cover.value = url; dirty = true; updateCover();
      if (!F.coverAlt.value) F.coverAlt.value = F.title.value;
    });
  });

  /* video */
  function updateVideo() {
    var box = $('video-preview');
    var info = window.videoInfo(F.video.value);
    box.hidden = !info;
    box.innerHTML = info ? window.videoIframe(info, 'Video preview') : '';
  }
  F.video.addEventListener('change', updateVideo);
  F.video.addEventListener('paste', function () { setTimeout(updateVideo, 0); });

  /* image upload: resize in the browser so pages stay fast */
  function uploadImage(file) {
    if (!/^image\//.test(file.type)) { toast('Please choose an image file.', true); return Promise.reject(); }
    toast('Uploading photo…');
    var local;
    return resize(file, 1600).then(function (dataUrl) {
      local = dataUrl;
      return api('upload', { dataUrl: dataUrl });
    }).then(function (j) {
      localImages[j.url] = local;
      toast('Photo uploaded');
      return j.url;
    }).catch(function (ex) {
      if (ex) toast(ex.message || 'Upload failed', true);
      throw ex;
    });
  }

  function resize(file, maxW) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var scale = Math.min(1, maxW / img.width);
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var q = 0.82, out = c.toDataURL('image/jpeg', q);
        while (out.length > 1300000 && q > 0.4) { q -= 0.12; out = c.toDataURL('image/jpeg', q); }
        resolve(out);
      };
      img.onerror = function () { reject(new Error('Could not read this image.')); };
      img.src = url;
    });
  }

  /* markdown toolbar */
  function wrap(before, after, placeholder) {
    var ta = F.body, s = ta.selectionStart, e = ta.selectionEnd;
    var sel = ta.value.slice(s, e) || placeholder;
    ta.setRangeText(before + sel + after, s, e, 'end');
    ta.focus();
    dirty = true;
  }
  function linePrefix(prefix, placeholder) {
    var ta = F.body, s = ta.selectionStart, e = ta.selectionEnd;
    var sel = ta.value.slice(s, e) || placeholder;
    var lineStart = s === 0 || ta.value[s - 1] === '\n' ? '' : '\n\n';
    var text = sel.split('\n').map(function (l) { return prefix + l; }).join('\n');
    ta.setRangeText(lineStart + text + '\n', s, e, 'end');
    ta.focus();
    dirty = true;
  }
  document.querySelector('.md-toolbar').addEventListener('click', function (e) {
    var b = e.target.closest('[data-md]');
    if (!b) return;
    var t = b.dataset.md;
    if (t === 'h2') linePrefix('## ', 'Heading');
    if (t === 'h3') linePrefix('### ', 'Sub-heading');
    if (t === 'b') wrap('**', '**', 'bold text');
    if (t === 'i') wrap('*', '*', 'italic text');
    if (t === 'ul') linePrefix('- ', 'List item');
    if (t === 'link') {
      var href = prompt('Link address (https://…)');
      if (href) wrap('[', '](' + href + ')', 'link text');
    }
    if (t === 'img') {
      var input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/*';
      input.onchange = function () {
        if (input.files[0]) uploadImage(input.files[0]).then(function (url) { wrap('\n![', '](' + url + ')\n', 'photo description'); });
      };
      input.click();
    }
  });

  /* preview */
  function setPreviewMode(on) {
    $('body-preview').hidden = !on;
    F.body.hidden = on;
    $('toggle-preview').textContent = on ? 'Edit' : 'Preview';
    if (on) {
      var box = $('body-preview');
      box.innerHTML = window.marked ? window.marked.parse(F.body.value || '*Nothing written yet.*') : esc(F.body.value);
      box.querySelectorAll('img').forEach(function (im) {
        var src = im.getAttribute('src');
        if (localImages[src]) im.src = localImages[src];
      });
    }
  }
  $('toggle-preview').addEventListener('click', function () { setPreviewMode(F.body.hidden === false); });

  /* save */
  $('post-form').addEventListener('submit', function (e) {
    e.preventDefault();
    F.slug.value = slugify(F.slug.value || F.title.value);
    if (!F.title.value.trim()) { toast('Please add a title.', true); F.title.focus(); return; }
    var post = {
      title: F.title.value, slug: F.slug.value, excerpt: F.excerpt.value, body: F.body.value,
      date: F.date.value || today(), draft: F.status.value === 'draft',
      cover: F.cover.value, cover_alt: F.coverAlt.value, video: F.video.value, keywords: F.keywords.value
    };
    var btn = $('save-btn');
    btn.disabled = true;
    api('save', { post: post, originalSlug: editing }).then(function (j) {
      editing = j.post.slug;
      dirty = false;
      $('editor-title').textContent = 'Edit Post';
      updateLiveLink(j.post.draft ? null : j.post.slug);
      toast(j.post.draft ? 'Saved as draft.' : 'Published! It will appear on the blog in about a minute.');
    }).catch(function (ex) {
      toast(ex.message, true);
    }).then(function () { btn.disabled = false; });
  });

  /* ---------- start ---------- */
  if (password) {
    api('login').then(function (j) { enterApp(j.storage); }).catch(function () { logout(); });
  }
})();
