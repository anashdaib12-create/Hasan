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
      var pg = el.closest('[data-bk-page]');
      if (pg && !pg.classList.contains('is-current')) return true;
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
    $$('[data-bk-scroll]').forEach(function (sc) { sc.addEventListener('scroll', function () { if (!rvTick) { rvTick = true; requestAnimationFrame(function () { rvTick = false; reveal(); }); } }, { passive: true }); });
    window.__hlReveal = reveal;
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

  /* ---------- THE BOOK: End of chapter → PEAK → Contact ----------
     One state machine owns the page order, so a forward swipe can only ever go to the next page:
       page 0  End of chapter   — swipe left → page 1
       page 1  PEAK (scrolls)   — swipe left → page 2, only once you have reached the end of PEAK
       page 2  Contact (last)   — nothing after it
     Swipe right goes back one page. While a page is turning, every input is ignored (no double turns).
     The old bug: the page-turn only listened to pointer events on part of the screen, so on touch devices the
     browser kept the sideways swipe for itself (history "back" / app gesture) and reloaded the site at the start.
     Now sideways touch moves are claimed (preventDefault) over the whole book, and overscroll-x is off. */
  var bk = $('[data-bk]');
  if (bk) {
    var view = $('[data-bk-view]', bk), pages = $$('[data-bk-page]', bk), N = pages.length;
    var cur = 0, busy = false, TURN = reduce ? 0 : 1050, FLIP = -178;
    var toast = $('[data-bk-toast]', bk), opener = $('[data-bk-opener]', bk), toastT = 0;
    var scrollerOf = function (k) { return $('[data-bk-scroll]', pages[k]); };
    var atEnd = function (k) { var sc = scrollerOf(k); return !sc || sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 6; };
    var setR = function (k, deg) { pages[k].style.setProperty('--r', deg + 'deg'); pages[k].style.setProperty('--t', Math.abs(deg / FLIP).toFixed(3)); };
    var dim = function (k, v) { if (pages[k]) pages[k].style.setProperty('--dim', v.toFixed(3)); };
    var say = function (msg) {
      toast.textContent = msg; toast.classList.add('is-on');
      clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
    };
    var layout = function () {
      pages.forEach(function (pg, k) {
        pg.style.zIndex = String(10 + N - k);                          // earlier pages lie on top, like a book
        setR(k, k < cur ? FLIP : 0); dim(k, 0);
        var on = k === cur;
        pg.classList.toggle('is-current', on);
        pg.classList.toggle('is-turned', k < cur);
        pg.setAttribute('aria-hidden', on ? 'false' : 'true');
        if (on) pg.removeAttribute('inert'); else pg.setAttribute('inert', '');
      });
      $$('[data-bk-go]', bk).forEach(function (b, k) { b.classList.toggle('is-on', k === cur); b.setAttribute('aria-current', k === cur ? 'page' : 'false'); });
      bk.setAttribute('data-page', String(cur));
      if (opener) opener.classList.toggle('is-open', cur === 1);
      if (window.__hlReveal) setTimeout(window.__hlReveal, 60);
    };
    // the only way the page changes: one step, forward or back
    var step = function (dir) {
      if (busy) return false;
      var to = cur + dir;
      if (to < 0 || to >= N) return false;
      if (dir > 0 && cur === 1 && !atEnd(1)) { say('Scroll to the end of PEAK first ↓'); nudge(); return false; }
      busy = true; bk.classList.remove('is-drag');
      toast.classList.remove('is-on');
      if (dir > 0) { setR(cur, FLIP); dim(to, 0); }                     // this page lifts and turns away to the left
      else { setR(to, 0); }                                              // the previous page turns back over
      var from = cur; cur = to;
      if (dir > 0 && scrollerOf(to)) scrollerOf(to).scrollTop = 0;       // a new page always opens at its top
      setTimeout(function () { busy = false; layout(); }, TURN + 40);
      // let the new page become readable as soon as it is uncovered
      setTimeout(function () {
        pages.forEach(function (pg, k) { pg.classList.toggle('is-current', k === cur); });
        if (opener) opener.classList.toggle('is-open', cur === 1);
        if (window.__hlReveal) window.__hlReveal();
      }, TURN * 0.5);
      return from !== to;
    };
    var go = function (target) {                                          // dots / menu links: walk the pages one by one
      target = clamp(target, 0, N - 1);
      if (target === cur || busy) return;
      var dir = target > cur ? 1 : -1;
      if (dir > 0 && cur === 1) { var sc = scrollerOf(1); if (sc) sc.scrollTop = sc.scrollHeight; }
      if (step(dir) && cur !== target) setTimeout(function () { go(target); }, TURN + 80);
    };
    var nudge = function () {
      if (reduce) return;
      setR(cur, -7); setTimeout(function () { setR(cur, 0); }, 260);
    };

    // ---- dragging: one handler for touch, mouse and pen ----
    var d = null;
    var begin = function (x, y, target) {
      if (busy || target.closest('video, input, .bk__dots')) return;
      d = { x: x, y: y, h: null, p: 0 };
    };
    var moveTo = function (x, y, ev) {
      if (!d) return;
      var dx = x - d.x, dy = y - d.y;
      if (d.h === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) d.h = Math.abs(dx) > Math.abs(dy) * 1.15;
      if (!d.h) return;
      if (ev && ev.cancelable) ev.preventDefault();                      // keep the sideways swipe away from the browser
      bk.classList.add('is-drag');
      var w = view.offsetWidth * 0.75, p = -dx / w;                      // finger to the left = forward
      d.p = p;
      if (p > 0) {
        if (cur >= N - 1 || (cur === 1 && !atEnd(1))) { setR(cur, -Math.min(8, p * 20)); return; }   // nothing (yet) ahead: just resist
        setR(cur, FLIP * clamp(p, 0, 1)); dim(cur + 1, 0.55 * (1 - clamp(p, 0, 1)));
      } else if (cur > 0) {
        setR(cur - 1, FLIP * (1 - clamp(-p, 0, 1)));
        dim(cur, 0.55 * clamp(-p, 0, 1));
      }
    };
    var dragged = 0;
    var finish = function () {
      if (!d) return;
      var was = d.h, p = d.p; d = null;
      if (!was) return;
      dragged = performance.now();                                       // a swipe that started on a link must not also open it
      bk.classList.remove('is-drag');
      if (p > 0.18) { if (!step(1)) layout(); }
      else if (p < -0.18) { if (!step(-1)) layout(); }
      else layout();                                                     // too short: the page falls back flat
    };
    view.addEventListener('click', function (e) { if (performance.now() - dragged < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
    view.addEventListener('touchstart', function (e) { if (e.touches.length === 1) begin(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
    view.addEventListener('touchmove', function (e) { if (d && e.touches.length === 1) moveTo(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
    view.addEventListener('touchend', finish); view.addEventListener('touchcancel', function () { d = null; bk.classList.remove('is-drag'); layout(); });
    view.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      begin(e.clientX, e.clientY, e.target);
      if (d && !e.target.closest('a, button')) e.preventDefault();      // no text selection / native drag stealing the mouse
    });
    view.addEventListener('dragstart', function (e) { if (d) e.preventDefault(); });
    window.addEventListener('pointercancel', function (e) { if (e.pointerType !== 'touch') finish(); });
    window.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch' && d) moveTo(e.clientX, e.clientY, null); });
    window.addEventListener('pointerup', function (e) { if (e.pointerType !== 'touch') finish(); });

    // trackpad: a two-finger sideways swipe turns one page
    var wAcc = 0, wLock = 0;
    view.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      var now = performance.now(); if (now < wLock || busy) return;
      wAcc += e.deltaX;
      if (Math.abs(wAcc) > 50) { step(wAcc > 0 ? 1 : -1); wAcc = 0; wLock = now + TURN + 250; }
    }, { passive: false });

    // keys, the folded corners, the dots, and the menu links (PEAK / Contact)
    document.addEventListener('keydown', function (e) {
      var r = bk.getBoundingClientRect(); if (Math.abs(r.top) > 40) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    $$('[data-bk-next]', bk).forEach(function (b) { b.addEventListener('click', function () { step(1); }); });
    $$('[data-bk-go]', bk).forEach(function (b) { b.addEventListener('click', function () { go(+b.getAttribute('data-bk-go')); }); });
    $$('[data-bk-link]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var target = +a.getAttribute('data-bk-link');
        window.scrollTo({ top: window.scrollY + bk.getBoundingClientRect().top, behavior: reduce ? 'auto' : 'smooth' });
        setTimeout(function () { go(target); }, reduce ? 0 : 650);
        var nav = document.getElementById('site-nav'); if (nav && nav.classList.contains('is-open')) { var t = document.querySelector('.nav-toggle'); if (t) t.click(); }
      });
    });

    // the book's pages scroll inside only once the book fills the screen
    var dock = function () { bk.classList.toggle('is-docked', Math.abs(bk.getBoundingClientRect().top) < 8); };
    window.addEventListener('scroll', dock, { passive: true }); window.addEventListener('resize', dock); dock();
    layout();
  }

  /* the year in the footer */
  $$('[data-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });
})();
