/* =========================================================
   HASAN LIFTS — hero entrance + "The Weight of Time" story
   Web Animations API only (transform / opacity / clip-path), no libraries.
   ========================================================= */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var OUT = 'cubic-bezier(.22,1,.36,1)', EXPO = 'cubic-bezier(.16,1,.3,1)', IN = 'cubic-bezier(.6,0,.8,.2)';
  function A(el, k, o) { if (!el || !el.animate) return null; return el.animate(k, Object.assign({ fill: 'both', easing: OUT }, o)); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------------------------------------------------------
     HERO — black → the gym breathes in → Hasan rises into the light
     → HASAN / LIFTS letter by letter → the two labels → the footer line
     --------------------------------------------------------- */
  var hero = $('[data-hl]');
  var entered = false;
  function enter() {
    if (!hero || entered) return; entered = true;
    var bg = $('[data-hl-bg]', hero), glow = $('[data-hl-glow]', hero), fig = $('[data-hl-fig]', hero);
    var tags = $$('[data-hl-tag]', hero), foot = $('[data-hl-foot]', hero);
    var l1 = $$('.hl-line--1 > span', hero), l2 = $$('.hl-line--2 > span', hero);
    if (reduce || !hero.animate) { hero.classList.add('is-in'); return; }

    // 1. the gym appears out of the black, slowly settling (a long, heavy push-in)
    A(bg, [{ opacity: 0, transform: 'scale(1.16)' }, { opacity: 1, transform: 'scale(1.04)' }], { duration: 2600, easing: 'cubic-bezier(.25,.8,.25,1)' });
    // 2. the backlight swells behind where he will stand
    A(glow, [{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1800, delay: 450, easing: EXPO });
    // 3. Hasan rises from below the frame — a wipe from the floor up, lifting and settling in scale
    A(fig, [{ opacity: 1, clipPath: 'inset(100% -20% 0 -20%)', transform: 'translateY(14%) scale(.93)' },
            { opacity: 1, clipPath: 'inset(0% -20% 0 -20%)', transform: 'translateY(0) scale(1)' }], { duration: 1500, delay: 750, easing: EXPO });
    // 4. HASAN then LIFTS, letter by letter out of their masks, a hair of overshoot in timing not in motion
    l1.forEach(function (s, i) { A(s, [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 1150, delay: 1150 + i * 75, easing: EXPO }); });
    l2.forEach(function (s, i) { A(s, [{ transform: 'translateY(-105%)' }, { transform: 'translateY(0)' }], { duration: 1150, delay: 1450 + i * 75, easing: EXPO }); });
    // 5. the labels: the hairline draws toward his shoulder, then the words slide out of it
    tags.forEach(function (t, i) {
      var d = 2250 + i * 260, line = $('i', t), txt = $$('span', t), dir = t.classList.contains('hl-tag--l') ? 1 : -1;
      A(t, [{ opacity: 0 }, { opacity: 1 }], { duration: 10, delay: d });
      var ax = getComputedStyle(t).writingMode.indexOf('vertical') === 0 ? 'scaleY' : 'scaleX';
      A(line, [{ transform: ax + '(0)' }, { transform: ax + '(1)' }], { duration: 700, delay: d, easing: EXPO });
      txt.forEach(function (s, k) { A(s, [{ opacity: 0, transform: 'translateX(' + (dir * 18) + 'px)', clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' },
                                          { opacity: 1, transform: 'translateX(0)', clipPath: 'inset(0 0 0 0)' }], { duration: 800, delay: d + 260 + k * 80, easing: EXPO }); });
    });
    A(foot, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 900, delay: 2750 });
    setTimeout(function () { hero.classList.add('is-in'); }, 3800);
  }

  // depth while scrolling away: gym slowest, Hasan, then the words fastest (uses `translate`, separate from the entrance transforms)
  if (hero && !reduce) {
    var bgEl = $('[data-hl-bg]', hero), figEl = $('[data-hl-fig]', hero), t1 = $('.hl-hero__title', hero), t2 = $('.hl-hero__lifts', hero), tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        tick = false;
        var h = hero.offsetHeight, q = clamp(window.scrollY / h, 0, 1.1);
        if (q > 1.05) return;
        bgEl.style.translate = '0 ' + (q * 12) + '%';
        figEl.style.translate = '-50% ' + (-q * 4) + '%';
        t1.style.translate = '0 ' + (-q * 160) + 'px';
        t2.style.translate = '0 ' + (q * 60) + 'px';
      });
    }, { passive: true });
  }

  window.HL = { enter: enter };

  /* ---------------------------------------------------------
     THE WEIGHT OF TIME
     A barbell across the screen; every year is a plate, each heavier than the last.
     Forward = drag/swipe right-to-left, wheel down, → key, or tap a plate.
     --------------------------------------------------------- */
  var sec = $('[data-wt]');
  if (!sec) return;
  var stage = $('[data-wt-stage]', sec), chaps = $$('[data-wtc]', sec), plates = $$('[data-wt-go]', sec);
  var fill = $('[data-wt-fill]', sec), pctEl = $('[data-wt-pct]', sec), finalEl = $('[data-wt-final]', sec);
  var N = chaps.length, idx = 0, busy = false, shownPct = 25, finalOn = false, finalTimer = 0;
  var SPREAD = [16, 38, 62, 84];                       // plate positions along the bar (%)
  function stackX() {                                  // the plates slide together against the right collar: a loaded bar
    var w = plates.map(function (p) { return p.offsetWidth; }), gap = 4, bb = $('[data-wt-bb]', sec).offsetWidth;
    var total = w.reduce(function (a, b) { return a + b; }, 0) + gap * (w.length - 1), x = bb * .855 - total, out = [];
    w.forEach(function (ww) { out.push((x + ww / 2) / bb * 100); x += ww + gap; });
    return out;
  }
  function layoutPlates(aligned) {
    var xs = aligned ? stackX() : SPREAD;
    plates.forEach(function (p, i) { p.style.setProperty('--x', xs[i] + '%'); });
  }
  function fillTo(i, aligned) {
    // the steel lights up from the left sleeve to the plate of the current year (to the far end when complete)
    var bar = $('.bb__bar', sec), bb = $('[data-wt-bb]', sec).getBoundingClientRect(), br = bar.getBoundingClientRect();
    var x = aligned ? 1 : clamp(((SPREAD[i] / 100) * bb.width - (br.left - bb.left)) / br.width, 0, 1);
    fill.style.setProperty('--p', x.toFixed(4));
  }
  function setPlates(i) {
    plates.forEach(function (p, k) {
      p.classList.toggle('is-active', k === i); p.classList.toggle('is-past', k < i);
      p.setAttribute('aria-current', k === i ? 'step' : 'false');
    });
  }
  function countTo(target) {
    var from = shownPct, t0 = performance.now(), D = 800;
    (function step(now) {
      var u = clamp((now - t0) / D, 0, 1), e = 1 - Math.pow(1 - u, 3);
      pctEl.textContent = Math.round(from + (target - from) * e);
      if (u < 1) requestAnimationFrame(step); else shownPct = target;
    })(t0);
  }
  function showFinal(on) {
    if (on === finalOn) return; finalOn = on;
    sec.classList.toggle('is-final', on);
    layoutPlates(on); fillTo(idx, on);
    var lines = $$('.wmask > span', finalEl);
    lines.forEach(function (s, k) {
      if (reduce) { s.style.transform = on ? 'none' : ''; return; }
      A(s, on ? [{ transform: 'translateY(108%)' }, { transform: 'translateY(0)' }] : [{ transform: 'translateY(0)' }, { transform: 'translateY(108%)' }],
        { duration: on ? 1100 : 450, delay: on ? 380 + k * 140 : 0, easing: on ? EXPO : IN });
    });
  }

  function animateIn(c, dir) {
    var phs = $$('.wtc__ph', c), lines = $$('.wmask > span', c), body = $('.wtc__body > span', c);
    phs.forEach(function (f, k) {
      var img = $('img', f), from = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      A(f, [{ clipPath: from, transform: 'translateX(' + (dir * 40) + 'px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'translateX(0)' }], { duration: 1150, delay: 120 + k * 110, easing: EXPO });
      A(img, [{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 1600, delay: 120 + k * 110, easing: EXPO });
    });
    lines.forEach(function (s, k) { A(s, [{ transform: 'translateY(108%)' }, { transform: 'translateY(0)' }], { duration: 1000, delay: 160 + k * 90, easing: EXPO }); });
    A(body, [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 900, delay: 520, easing: EXPO });
  }
  function animateOut(c, dir) {
    var phs = $$('.wtc__ph', c), lines = $$('.wmask > span', c), body = $('.wtc__body > span', c), last = null;
    phs.forEach(function (f, k) {
      last = A(f, [{ clipPath: 'inset(0 0 0 0)', transform: 'translateX(0)' }, { clipPath: dir > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)', transform: 'translateX(' + (-dir * 50) + 'px)' }],
        { duration: 520, delay: k * 50, easing: IN });
    });
    lines.forEach(function (s) { A(s, [{ transform: 'translateY(0)' }, { transform: 'translateY(-108%)' }], { duration: 420, easing: IN }); });
    A(body, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'linear' });
    return last ? last.finished.catch(function () {}) : Promise.resolve();
  }

  function go(i) {
    i = clamp(i, 0, N - 1);
    if (i === idx || busy) return false;
    var dir = i > idx ? 1 : -1, from = chaps[idx], to = chaps[i];
    busy = true; clearTimeout(finalTimer);
    if (finalOn) showFinal(false);
    from.classList.add('is-leaving'); from.classList.remove('is-active'); from.setAttribute('aria-hidden', 'true');
    idx = i; setPlates(i); fillTo(i, false); countTo((i + 1) * 25);
    var done = function () {
      from.classList.remove('is-leaving');
      to.classList.add('is-active'); to.setAttribute('aria-hidden', 'false');
      if (!reduce) animateIn(to, dir);
      setTimeout(function () { busy = false; }, reduce ? 0 : 560);
      if (i === N - 1) finalTimer = setTimeout(function () { showFinal(true); }, reduce ? 0 : 1100);
    };
    if (reduce) done(); else animateOut(from, dir).then(done);
    return true;
  }

  // ---- input: drag / swipe (horizontal), the wheel, keys, plates ----
  var down = null;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.target.closest('.bb__plate')) return;
    down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, h: null };
  });
  stage.addEventListener('pointermove', function (e) {
    if (!down || e.pointerId !== down.id) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (down.h === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      down.h = Math.abs(dx) > Math.abs(dy);
      if (down.h) { stage.classList.add('is-drag'); try { stage.setPointerCapture(e.pointerId); } catch (_) {} }
    }
    if (down.h) {                                         // the year follows the hand a little, so it feels physical
      var m = $('[data-wtc-media]', chaps[idx]); if (m) m.style.translate = (dx * 0.18) + 'px 0';
    }
  });
  function release(e) {
    if (!down || (e && e.pointerId !== down.id)) return;
    var dx = (e ? e.clientX : down.x) - down.x, v = Math.abs(dx) / Math.max(1, performance.now() - down.t), wasH = down.h;
    var m = $('[data-wtc-media]', chaps[idx]);
    stage.classList.remove('is-drag'); down = null;
    if (m && m.animate) { var cur = m.style.translate; m.style.translate = ''; m.animate([{ translate: cur || '0 0' }, { translate: '0 0' }], { duration: 500, easing: OUT }); }
    if (!wasH) return;
    if (Math.abs(dx) > 60 || (Math.abs(dx) > 24 && v > 0.45)) go(idx + (dx < 0 ? 1 : -1));   // right-to-left = forward
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  // the wheel turns the chapters while the section fills the screen; at either end the page scrolls on
  var wheelAcc = 0, wheelLock = 0;
  window.addEventListener('wheel', function (e) {
    var r = stage.getBoundingClientRect(), vh = window.innerHeight;
    if (r.top > vh * 0.3 || r.bottom < vh * 0.7) { wheelAcc = 0; return; }
    var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    var dir = d > 0 ? 1 : -1;
    if ((dir > 0 && idx >= N - 1 && !busy) || (dir < 0 && idx <= 0 && !busy)) { wheelAcc = 0; return; }
    e.preventDefault();
    if (Math.abs(r.top) > 2) window.scrollTo({ top: window.scrollY + r.top, behavior: reduce ? 'auto' : 'smooth' });
    var now = performance.now();
    if (now < wheelLock) return;
    wheelAcc += d;
    if (Math.abs(wheelAcc) > 40) { if (go(idx + dir)) wheelLock = now + 950; wheelAcc = 0; }
  }, { passive: false });

  stage.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
  });
  plates.forEach(function (p, i) { p.addEventListener('click', function () { go(i); }); });

  // first state, and the first year's entrance when the section arrives
  layoutPlates(false); setPlates(0);
  requestAnimationFrame(function () { fillTo(0, false); });
  window.addEventListener('resize', function () { layoutPlates(finalOn); fillTo(idx, finalOn); });
  if (!reduce && 'IntersectionObserver' in window) {
    $$('.wtc__ph, .wmask > span, .wtc__body > span', chaps[0]).forEach(function (el) { el.style.opacity = '0'; });
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return; io.disconnect();
      $$('.wtc__ph, .wmask > span, .wtc__body > span', chaps[0]).forEach(function (el) { el.style.opacity = ''; });
      animateIn(chaps[0], 1);
    }, { threshold: 0.35 });
    io.observe(stage);
  }
})();
