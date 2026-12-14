/* Blog renderer – posts come from /api/posts (managed in the Blog Manager at /admin);
   falls back to content/posts.json (starter posts) when the API is not available.
   Containers:
     <div data-blog="list"   data-src="../content/posts.json" data-link="post.html">
     <div data-blog="teaser" data-src="content/posts.json"    data-link="blog/post.html" data-limit="3">
     <article data-blog="post" data-src="../content/posts.json">
*/
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function slugify(s) {
    return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function fmtDate(d) {
    var dt = new Date(d);
    if (isNaN(dt)) return esc(d);
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function readTime(md) {
    var words = String(md || '').split(/\s+/).length;
    return Math.max(1, Math.round(words / 200)) + ' min read';
  }

  // Site root = folder above content/posts.json; makes "/images/..." paths work in any folder
  var siteRoot = '';
  function asset(path) {
    if (!path || /^(https?:|data:)/.test(path)) return path || '';
    return new URL(path.replace(/^\//, ''), siteRoot).href;
  }

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  function getPosts(src) {
    siteRoot = new URL('../', new URL(src, location.href)).href;
    var fromApi = location.protocol === 'file:' ? Promise.reject() : getJSON(siteRoot + 'api/posts');
    return fromApi
      .catch(function () { return getJSON(src); })
      .then(function (data) {
        return (data.posts || [])
          .filter(function (p) { return p && p.title && !p.draft; })
          .map(function (p) { p.slug = p.slug ? slugify(p.slug) : slugify(p.title); return p; })
          .sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
      });
  }

  function video(p) {
    return p.video && window.videoInfo ? window.videoInfo(p.video) : null;
  }

  function card(p, link) {
    var url = link + '?slug=' + encodeURIComponent(p.slug);
    var v = video(p);
    var src = p.cover ? asset(p.cover) : (v && v.thumb) ? v.thumb : asset('/images/scenes/panorama.svg');
    var img = '<div class="post-card-img' + (v ? ' has-video' : '') + '"><img src="' + esc(src) + '" alt="' + esc(p.cover ? (p.cover_alt || p.title) : '') + '" loading="lazy" decoding="async">' +
      (v ? '<span class="play-badge" aria-hidden="true"></span>' : '') + '</div>';
    return '<article class="post-card">' +
      '<a href="' + url + '" class="post-card-link" aria-label="' + esc(p.title) + '">' + img + '</a>' +
      '<div class="post-card-body">' +
        '<p class="post-meta"><time datetime="' + esc(p.date) + '">' + fmtDate(p.date) + '</time> &middot; ' + (v ? 'Video' : readTime(p.body)) + '</p>' +
        '<h3><a href="' + url + '">' + esc(p.title) + '</a></h3>' +
        '<p>' + esc(p.excerpt) + '</p>' +
        '<a href="' + url + '" class="read-more">' + (v && !p.body ? 'Watch Video' : 'Read Article') + ' <span aria-hidden="true">&rarr;</span></a>' +
      '</div></article>';
  }

  function renderList(el, limit) {
    getPosts(el.dataset.src).then(function (posts) {
      if (limit) posts = posts.slice(0, limit);
      if (!posts.length) { el.innerHTML = '<p class="blog-empty">New articles coming soon.</p>'; return; }
      el.innerHTML = posts.map(function (p) { return card(p, el.dataset.link); }).join('');
    }).catch(function () {
      el.innerHTML = '<p class="blog-empty">Articles could not be loaded right now.</p>';
    });
  }

  function setMeta(sel, attr, val) {
    var m = document.querySelector(sel);
    if (m && val) m.setAttribute(attr, val);
  }

  function renderPost(el) {
    var slug = new URLSearchParams(location.search).get('slug');
    getPosts(el.dataset.src).then(function (posts) {
      var p = posts.filter(function (x) { return x.slug === slug; })[0];
      if (!p) {
        document.title = 'Article not found | Yuvaraj Desai';
        el.innerHTML = '<h1>Article not found</h1><p>This article may have been moved. <a href="./">Browse all articles &rarr;</a></p>';
        return;
      }

      var pageUrl = location.origin + location.pathname + '?slug=' + encodeURIComponent(p.slug);
      var v = video(p);
      var absCover = p.cover ? asset(p.cover) : (v && v.thumb) || '';

      // ---- SEO for this article ----
      document.title = p.title + ' | Yuvaraj Desai – Land Consultant';
      setMeta('meta[name="description"]', 'content', p.excerpt);
      setMeta('meta[name="keywords"]', 'content', p.keywords);
      setMeta('link[rel="canonical"]', 'href', pageUrl);
      setMeta('meta[property="og:title"]', 'content', p.title);
      setMeta('meta[property="og:description"]', 'content', p.excerpt);
      setMeta('meta[property="og:url"]', 'content', pageUrl);
      setMeta('meta[property="og:image"]', 'content', absCover);
      setMeta('meta[name="twitter:title"]', 'content', p.title);
      setMeta('meta[name="twitter:description"]', 'content', p.excerpt);

      var ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: p.title,
        description: p.excerpt,
        datePublished: p.date,
        keywords: p.keywords,
        image: absCover || undefined,
        mainEntityOfPage: pageUrl,
        author: { '@type': 'Person', name: 'Yuvaraj Desai' },
        publisher: { '@type': 'Person', name: 'Yuvaraj Desai' },
        video: v ? {
          '@type': 'VideoObject', name: p.title, description: p.excerpt || p.title,
          thumbnailUrl: v.thumb || absCover || undefined, uploadDate: p.date, embedUrl: v.embed, contentUrl: v.watch
        } : undefined
      });
      document.head.appendChild(ld);

      // ---- Article content ----
      var body = window.marked ? window.marked.parse(p.body || '') : '<p>' + esc(p.body).replace(/\n\n/g, '</p><p>') + '</p>';
      document.getElementById('crumb-title').textContent = p.title;

      el.innerHTML =
        '<header class="article-head">' +
          '<p class="post-meta"><time datetime="' + esc(p.date) + '">' + fmtDate(p.date) + '</time> &middot; ' + (v && !p.body ? 'Video' : readTime(p.body)) + ' &middot; By Yuvaraj Desai</p>' +
          '<h1>' + esc(p.title) + '</h1>' +
          (p.excerpt ? '<p class="article-lead">' + esc(p.excerpt) + '</p>' : '') +
        '</header>' +
        (v ? '<div class="video-embed article-video">' + window.videoIframe(v, p.title) + '</div>'
           : p.cover ? '<figure class="article-cover"><img src="' + esc(absCover) + '" alt="' + esc(p.cover_alt || p.title) + '" decoding="async"></figure>' : '') +
        '<div class="article-body">' + body + '</div>';

      // images added inside the article body by the editor
      el.querySelectorAll('.article-body img').forEach(function (img) {
        var raw = img.getAttribute('src');
        if (raw && raw.charAt(0) === '/') img.src = asset(raw);
        img.loading = 'lazy';
      });

      // More articles
      var more = document.getElementById('more-posts');
      if (more) {
        var others = posts.filter(function (x) { return x.slug !== p.slug; }).slice(0, 3);
        if (others.length) {
          more.innerHTML = others.map(function (x) { return card(x, 'post.html'); }).join('');
        } else {
          more.closest('section').hidden = true;
        }
      }
    }).catch(function () {
      el.innerHTML = '<p class="blog-empty">This article could not be loaded right now.</p>';
    });
  }

  document.querySelectorAll('[data-blog]').forEach(function (el) {
    var mode = el.dataset.blog;
    if (mode === 'post') renderPost(el);
    else renderList(el, parseInt(el.dataset.limit, 10) || 0);
  });
})();
