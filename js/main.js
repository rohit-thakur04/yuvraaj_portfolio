/* Yuvaraj Desai – lightweight site script (no libraries, no scroll listeners) */
(function () {
  'use strict';

  /* Login/invite links for the blog editor land on the homepage – send them to /admin */
  if (/(invite|recovery|confirmation|email_change)_token=/.test(location.hash)) {
    location.replace('/admin/' + location.hash);
    return;
  }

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

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObs.unobserve(entry.target); // animate once, then stop observing
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { revealObs.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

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
