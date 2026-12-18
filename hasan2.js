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

  /* ---------- turning the page into PEAK: swipe / drag the dark page to the left, like a book.
     A folded corner peels to show there is a next page; tap it, swipe, drag, or swipe the trackpad sideways. ---------- */
  var pt = $('[data-pt]');
  if (pt) {
    var page = $('[data-pt-page]', pt), shade = $('[data-pt-shade]', pt), photo = $('.pt__photo img', pt), stage = $('.pt__sticky', pt);
    var P = 0;
    var setP = function (p) {
      P = clamp(p, 0, 1);
      page.style.setProperty('--p', P.toFixed(4));
      shade.style.setProperty('--sh', (1 - P).toFixed(3));
      if (photo) photo.style.setProperty('--pz', (1.12 - 0.12 * P).toFixed(4));
    };
    var settle = function (open) {
      pt.classList.remove('is-drag');
      setP(open ? 1 : 0);
      pt.classList.toggle('is-open', open);
      clearTimeout(pt._t);
      if (open) pt._t = setTimeout(function () { pt.classList.add('is-done'); }, reduce ? 0 : 1050);
      else pt.classList.remove('is-done');
    };
    var drag = null;
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button')) return;
      drag = { x: e.clientX, y: e.clientY, h: null, from: P, id: e.pointerId };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (drag.h === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        drag.h = Math.abs(dx) > Math.abs(dy);
        if (drag.h) { pt.classList.add('is-drag'); pt.classList.remove('is-done'); try { stage.setPointerCapture(e.pointerId); } catch (_) {} }
      }
      if (drag.h) setP(drag.from - dx / (stage.offsetWidth * 0.75));     // finger left = page turns
    });
    var end = function (e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var was = drag.h, from = drag.from; drag = null;
      if (!was) return;
      settle(from < 0.5 ? P > 0.22 : P > 0.78);                          // a short swipe is enough
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    $('[data-pt-curl]', pt).addEventListener('click', function () { settle(true); });
    $('[data-pt-back]', pt).addEventListener('click', function () { settle(false); });
    var wAcc = 0, wLock = 0;                                               // two-finger sideways swipe on a trackpad
    stage.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      var now = performance.now(); if (now < wLock) return;
      wAcc += e.deltaX;
      if (Math.abs(wAcc) > 60) { settle(wAcc > 0); wAcc = 0; wLock = now + 900; }
    }, { passive: false });
    setP(0);
  }

  /* the year in the footer */
  $$('[data-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });
})();
