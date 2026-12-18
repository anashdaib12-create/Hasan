/* =========================================================
   HASAN LIFTS — reveals, Food Archive previews, Digital Content player,
   the page turn into PEAK, and the shared video player.
   ========================================================= */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- reveals: headlines line by line, images wipe up, cards rise in a stagger ---------- */
  // checked on scroll against each element's own box (clip-path and the line masks would hide them from an
  // IntersectionObserver); a headline's lines are checked against their mask, so they rise together in order
  var pending = $$('[data-rv], [data-rv-line], [data-rv-img], [data-rv-card], [data-bl-sign], [data-ct-end]');
  function anchor(el) { return el.hasAttribute('data-rv-line') ? (el.closest('.lnm') || el) : el; }
  function reveal() {
    var vh = window.innerHeight, rowDelay = {};
    pending = pending.filter(function (el) {
      var r = anchor(el).getBoundingClientRect();
      if (r.top < vh * 0.9 && r.bottom > 0) {
        if (el.hasAttribute('data-rv-card')) {               // cards arriving together come in one after another
          var key = Math.round(r.top / 40); rowDelay[key] = (rowDelay[key] || 0);
          el.style.transitionDelay = (Object.keys(rowDelay).length - 1) * 0 + (rowDelay[key]++) * 0.12 + 's';
        }
        el.classList.add('is-in'); return false;
      }
      return true;
    });
  }
  if (reduce) pending.forEach(function (el) { el.classList.add('is-in'); });
  else {
    var rvTick = false;
    window.addEventListener('scroll', function () { if (!rvTick && pending.length) { rvTick = true; requestAnimationFrame(function () { rvTick = false; reveal(); }); } }, { passive: true });
    window.addEventListener('resize', reveal); setTimeout(reveal, 300);
  }

  /* ---------- the shared player (dialog) ---------- */
  var vm = $('[data-vm]'), vmv = $('[data-vm-video]'), lastFocus = null;
  function pauseInline() { $$('video').forEach(function (v) { if (v !== vmv) v.pause(); }); }
  function openPlayer(src, title, kind) {
    if (!vm) return;
    lastFocus = document.activeElement; pauseInline();
    vmv.src = src; $('[data-vm-name]').innerHTML = title || ''; $('[data-vm-cat]').textContent = kind || '';
    vm.classList.add('is-anim');
    if (vm.showModal) vm.showModal(); else vm.setAttribute('open', '');
    document.documentElement.style.overflow = 'hidden';
    var p = vmv.play(); if (p && p.catch) p.catch(function () {});
  }
  function closePlayer() {
    if (!vm || !vm.open) return;
    vmv.pause(); vmv.removeAttribute('src'); vmv.load();
    if (vm.close) vm.close(); else vm.removeAttribute('open');
    document.documentElement.style.overflow = '';
    resumeFeature();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  if (vm) {
    $('[data-vm-close]').addEventListener('click', closePlayer);
    vm.addEventListener('click', function (e) { if (e.target === vm) closePlayer(); });   // the backdrop
    vm.addEventListener('cancel', function (e) { e.preventDefault(); closePlayer(); });    // Esc
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vm-open]');
    if (b) openPlayer(b.getAttribute('data-vm-open'), b.getAttribute('data-vm-title'), b.getAttribute('data-vm-kind'));
  });

  /* ---------- quiet previews: on hover (desktop) the real reel plays muted inside its card ---------- */
  function wirePreview(host) {
    var v = $('[data-fc-preview]', host); if (!v) return;
    var on = function () {
      if (!v.src) v.src = v.getAttribute('data-src');
      var p = v.play(); if (p && p.then) p.then(function () { host.classList.add('is-preview'); }).catch(function () {});
    };
    var off = function () { host.classList.remove('is-preview'); v.pause(); };
    host.addEventListener('mouseenter', on); host.addEventListener('mouseleave', off);
    host.addEventListener('focus', on); host.addEventListener('blur', off);
  }
  if (canHover && !reduce) {
    $$('.fc__media').forEach(wirePreview);
    $$('.dc__item').forEach(function (it) { var t = $('.dc__thumb', it); it.addEventListener('mouseenter', function () { t.dispatchEvent(new Event('mouseenter')); }); it.addEventListener('mouseleave', function () { t.dispatchEvent(new Event('mouseleave')); }); wirePreview(t); });
  }

  /* ---------- Digital Content: the big screen plays muted while in view; the list swaps what it shows ---------- */
  var dc = $('[data-dc]');
  var fv = dc && $('[data-dc-video]', dc), featureInView = false;
  function resumeFeature() { if (fv && featureInView && !reduce) { var p = fv.play(); if (p && p.catch) p.catch(function () {}); } }
  if (dc) {
    var picks = $$('[data-dc-pick]', dc), cur = 0;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        featureInView = en[0].isIntersecting;
        if (featureInView) resumeFeature(); else fv.pause();
      }, { threshold: 0.35 }).observe(fv);
    }
    picks.forEach(function (b, i) {
      b.addEventListener('click', function () {
        if (i === cur) { $('[data-dc-open]', dc).click(); return; }
        cur = i;
        picks.forEach(function (p, k) { p.classList.toggle('is-on', k === i); p.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
        var swap = function () {
          fv.poster = b.getAttribute('data-poster');
          fv.src = b.getAttribute('data-src');
          $('[data-dc-cat]', dc).textContent = b.getAttribute('data-cat');
          $('[data-dc-name]', dc).textContent = b.getAttribute('data-name');
          $('[data-dc-num]', dc).textContent = b.getAttribute('data-num');
          fv.addEventListener('loadeddata', function once() { fv.removeEventListener('loadeddata', once); fv.classList.remove('is-swap'); }, { once: true });
          resumeFeature();
          if (reduce) fv.classList.remove('is-swap');
        };
        if (reduce) swap(); else { fv.classList.add('is-swap'); setTimeout(swap, 420); }
        if (window.innerWidth < 900) { var s = $('[data-dc-feature]', dc); window.scrollTo({ top: window.scrollY + s.getBoundingClientRect().top - 80, behavior: reduce ? 'auto' : 'smooth' }); }
      });
    });
    $('[data-dc-open]', dc).addEventListener('click', function () {
      var b = picks[cur];
      openPlayer(b.getAttribute('data-src'), b.getAttribute('data-name'), b.getAttribute('data-cat'));
    });
  }

  /* ---------- turning the page into PEAK: scroll turns the dark page around its spine ---------- */
  var pt = $('[data-pt]');
  if (pt && !reduce) {
    var page = $('[data-pt-page]', pt), shade = $('[data-pt-shade]', pt), photo = $('.pt__photo img', pt), tk = false;
    var ease = function (u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
    var upd = function () {
      tk = false;
      var r = pt.getBoundingClientRect(), span = pt.offsetHeight - window.innerHeight;
      var u = clamp(-r.top / Math.max(1, span * 0.82), 0, 1), p = ease(u);
      page.style.setProperty('--p', p.toFixed(4));
      shade.style.setProperty('--sh', (1 - p).toFixed(3));
      if (photo) photo.style.setProperty('--pz', (1.12 - 0.12 * p).toFixed(4));
      pt.classList.toggle('is-open', p > 0.55);
      pt.classList.toggle('is-done', p > 0.995);
    };
    window.addEventListener('scroll', function () { if (!tk) { tk = true; requestAnimationFrame(upd); } }, { passive: true });
    window.addEventListener('resize', upd); upd();
  } else if (pt) pt.classList.add('is-open', 'is-done');

  /* the year in the footer */
  $$('[data-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });
})();
