/* Yuvaraj Desai – lightweight site script (no libraries, no scroll listeners) */
(function () {
  'use strict';

  /* ---------- Header style: toggled by IntersectionObserver ---------- */
  var header = document.getElementById('site-header');
  var sentinel = document.getElementById('top-sentinel');
  if ('IntersectionObserver' in window && header && sentinel) {
    new IntersectionObserver(function (entries) {
      header.classList.toggle('scrolled', !entries[0].isIntersecting);
    }).observe(sentinel);
  } else if (header) {
    header.classList.add('scrolled');
  }

  /* ---------- Mobile navigation ---------- */
  var toggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('site-nav');
  function setNav(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setNav(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNav(false);
    });
  }

  /* ---------- Animations (IntersectionObserver + transform/opacity only) ---------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // thin gold scroll-progress bar (driven by CSS scroll timeline, no JS on scroll)
  var bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  // direction variants
  function tag(sel, cls) {
    document.querySelectorAll(sel).forEach(function (el) { el.classList.add('reveal', cls); });
  }
  tag('.about-head, .dd-intro, .contact-info, .regions-grid > div:first-child, .rs-grid > div:first-child, .dd-band-inner > div:first-child, .cta-inner > div:first-child', 'from-left');
  tag('.about-body, .clients-box, .contact-form, .rs-grid > .map-figure, .dd-band-inner > div:last-child, .cta-actions', 'from-right');
  tag('.dd-illus, .about-photo, .regions .map-figure', 'zoom');

  // staggered groups: children appear one after another
  var GROUPS = '.cards, .dd-steps, .process-grid, .faq-list, .stats-grid, .city-list, .dd-highlights, .acq-grid, .pill-list, .contact-list, .ticks, .who-list, .post-grid';
  function staggerGroup(g) {
    Array.prototype.forEach.call(g.children, function (c, i) {
      c.classList.add('reveal');
      c.style.setProperty('--d', Math.min(i, 8) * 90 + 'ms');
    });
  }
  function stagger(root) {
    if (root.matches && root.matches(GROUPS)) staggerGroup(root);
    root.querySelectorAll(GROUPS).forEach(staggerGroup);
  }

  // count-up numbers (20+, 100–2,000, 100 …)
  document.querySelectorAll('.stat-num, .badge-num').forEach(function (el) {
    if (/\d/.test(el.textContent)) el.setAttribute('data-count', el.textContent);
  });
  function countUp(el) {
    var text = el.getAttribute('data-count');
    if (reduce || !text) return;
    var start = null, dur = 1600;
    function frame(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur), k = 1 - Math.pow(1 - p, 3);
      el.textContent = text.replace(/\d[\d,]*/g, function (n) {
        return Math.round(parseInt(n.replace(/,/g, ''), 10) * k).toLocaleString('en-US');
      });
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // once an element has finished revealing, drop the reveal classes so its own hover transitions work normally
  function settle(el) {
    el.addEventListener('transitionend', function done(e) {
      if (e.target !== el || e.propertyName !== 'opacity') return;
      el.removeEventListener('transitionend', done);
      el.classList.remove('reveal', 'in', 'from-left', 'from-right', 'zoom');
      el.style.removeProperty('--d');
    });
  }

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      io.unobserve(el);
      if (el.hasAttribute('data-count')) countUp(el);
      if (el.classList.contains('reveal')) { settle(el); el.classList.add('in'); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;

  function observe(root) {
    root.querySelectorAll('.reveal:not(.in), [data-count]').forEach(function (el) {
      if (io) io.observe(el); else el.classList.add('in');
    });
  }

  // used by blog.js after it renders posts
  window.ydAnimate = function (root) {
    stagger(root);
    if (root.classList && root.classList.contains('reveal') && io) io.observe(root);
    observe(root);
  };

  stagger(document);
  observe(document);

  /* ---------- Enquiry form → WhatsApp ---------- */
  var form = document.getElementById('contact-form');
  if (form) {
    var err = document.getElementById('form-error');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fName = document.getElementById('f-name');
      var fPhone = document.getElementById('f-phone');
      var fType = document.getElementById('f-type');
      var fMsg = document.getElementById('f-msg');
      var name = fName.value.trim();
      var phone = fPhone.value.trim();
      var msg = fMsg.value.trim();
      fName.classList.toggle('invalid', !name);
      fPhone.classList.toggle('invalid', !phone);
      if (!name || !phone) { err.hidden = false; return; }
      err.hidden = true;

      var text =
        'Hello Yuvaraj ji,\n\nI would like to enquire about land.\n\n' +
        'Name: ' + name + '\n' +
        'Phone: ' + phone + '\n' +
        'Land Type: ' + fType.value + '\n' +
        (msg ? 'Requirement: ' + msg : '');

      window.open('https://wa.me/919730760369?text=' + encodeURIComponent(text), '_blank', 'noopener');
      form.reset();
    });
  }

  /* ---------- Year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
