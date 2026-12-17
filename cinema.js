/* =========================================================
   SANAD — cinematic layer
   1. Opening: SANAD changes typeface, then the dark columns
      rise like a staircase and the word lands as the hero name
   2. Hero: the portrait builds itself from dust, left to right
      (the colour brush from script.js keeps working on top)
   3. Scroll scenes: hero melts away, text rises into place
   4. Visual journey: a fast strip that slows down and stops,
      four photos jump into place, four lines grow down
   5. Tiles: open the existing rooms with an expanding frame
   Only transform / opacity / clip-path are animated.
   ========================================================= */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = window.matchMedia('(hover: none)').matches;
  var phone = function () { return window.innerWidth < 600; };
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function anim(el, frames, opts) {
    if (!el.animate) { var last = frames[frames.length - 1]; for (var k in last) el.style[k] = last[k]; return Promise.resolve(); }
    var a = el.animate(frames, opts);
    return a.finished ? a.finished.catch(function () {}) : new Promise(function (r) { a.onfinish = r; });
  }
  var E_CINE = 'cubic-bezier(.76, 0, .24, 1)', E_OUT = 'cubic-bezier(.16, 1, .3, 1)';

  /* ---------------------------------------------------------
     1. OPENING
     --------------------------------------------------------- */
  // Eight supplied faces, ordered so that no two neighbours look alike:
  // heavy → thin elegant → thin futuristic → high-contrast serif → narrow → experimental → retro geometric.
  // Each SANAD is normalised to the same cap height, so the word never jumps in size.
  // Twelve different families. Neighbours always differ: heavy ↔ light, serif ↔ sans, wide ↔ narrow.
  // The twelfth is the hero's own face, so the word can land as the name.
  var FACES = [
    { f: "'S-Spartan'",   w: 900, s: 'normal', ls: '-.01em', cap: .66 },                  // 01 heavy bold
    { f: "'S-Cormorant'", w: 300, s: 'normal', ls: '.08em',  cap: .625 },                 // 02 ultra-thin elegant serif
    { f: "'S-Anton'",     w: 400, s: 'normal', ls: '.02em',  cap: .859 },                 // 03 heavy condensed
    { f: "'S-Caveat'",    w: 600, s: 'normal', ls: '.01em',  cap: .726 },                 // 04 handwritten
    { f: "'S-Syne'",      w: 800, s: 'normal', ls: '-.02em', cap: .65 },                  // 05 modern display (very wide)
    { f: "'S-InstrIt'",   w: 400, s: 'italic', ls: '-.01em', cap: .72 },                  // 06 italic
    { f: "'S-Bebas'",     w: 400, s: 'normal', ls: '.08em',  cap: .70 },                  // 07 condensed caps
    { f: "'S-Bodoni'",    w: 600, s: 'normal', ls: '.02em',  cap: .75, v: "'opsz' 18" },  // 08 editorial high-contrast serif
    { f: "'S-Rubik'",     w: 700, s: 'normal', ls: '.01em',  cap: .70 },                  // 09 rounded sans
    { f: "'S-Manrope'",   w: 200, s: 'normal', ls: '.34em',  cap: .72 },                  // 10 thin geometric
    { f: "'S-Righteous'", w: 400, s: 'normal', ls: '.04em',  cap: .70 },                  // 11 experimental display
    { f: "'Jakarta'",     w: 800, s: 'normal', ls: '-.045em', cap: .745 }                 // 12 the hero's face
  ];
  var STEP = 220;                                   // 12 faces × 0.22 s ≈ 2.6 s

  var intro = document.querySelector('[data-intro]');
  var heroDone;
  var heroReady = new Promise(function (r) { heroDone = r; });

  function setFace(el, face, px) {
    el.style.fontFamily = face.f + ', system-ui, sans-serif';
    el.style.fontWeight = face.w;
    el.style.fontStyle = face.s;
    el.style.letterSpacing = face.ls;
    el.style.fontVariationSettings = face.v || 'normal';
    if (px) el.style.fontSize = px + 'px';
  }

  async function runIntro() {
    var long = root.classList.contains('intro-long');
    var word = intro.querySelector('[data-intro-word]');
    var bar = intro.querySelector('[data-intro-bar]');
    var count = intro.querySelector('[data-intro-count]');
    var totalEl = intro.querySelector('.intro__meta span:last-child');
    var beat = intro.querySelector('.intro__beat');
    var skipped = false;
    intro.querySelector('[data-intro-skip]').addEventListener('click', function () { skipped = true; });

    // all twelve faces ready before the first frame (each is a few KB and preloaded in <head>)
    try {
      await Promise.race([Promise.all(FACES.map(function (f) { return document.fonts.load(f.s + ' ' + f.w + ' 100px ' + f.f, 'SANAD'); })).then(function () { return document.fonts.ready; }), wait(1500)]);
    } catch (e) {}

    var faces = long ? FACES : [FACES[0], FACES[1], FACES[3], FACES[FACES.length - 1]];
    var step = long ? STEP : 180;

    // size: the word takes about 38 % of a phone's width (24 % on large screens);
    // tall condensed faces are capped in height so they never tower over the panels
    var vw = window.innerWidth;
    var targetW = vw * (vw < 760 ? 0.38 : vw < 1100 ? 0.30 : 0.24);
    var capMax = targetW * 0.25;
    var probe = word.cloneNode(true);
    probe.removeAttribute('data-intro-word');
    probe.style.cssText = 'position:absolute;visibility:hidden;left:-9999px;top:0;font-size:100px;';
    intro.appendChild(probe);
    var sizes = faces.map(function (f) {
      setFace(probe, f, 100);
      var w = probe.getBoundingClientRect().width;
      return Math.min(100 * targetW / w, capMax / f.cap);
    });
    probe.remove();

    if (totalEl) totalEl.textContent = (faces.length < 10 ? '0' : '') + faces.length;
    var total = step * faces.length;
    if (long && bar) anim(bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: total, easing: 'linear', fill: 'forwards' });

    // one element, its face swapped in place: no second copy, so letters never overlap or vanish.
    // Each swap gets a tiny scale + spacing breath (transform and letter-spacing on a single word).
    var t0 = performance.now();
    for (var i = 0; i < faces.length && !skipped; i++) {
      setFace(word, faces[i], sizes[i]);
      if (count) count.textContent = (i + 1 < 10 ? '0' : '') + (i + 1);
      word.getAnimations && word.getAnimations().forEach(function (a) { a.cancel(); });
      anim(word, i === 0 ? [
        { opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }
      ] : [
        { opacity: .55, transform: 'scale(.965)', letterSpacing: 'calc(' + faces[i].ls + ' + .06em)' },
        { opacity: 1, transform: 'scale(1)', letterSpacing: faces[i].ls }
      ], { duration: i === 0 ? 160 : 150, easing: E_OUT, fill: 'both' });
      if (beat && long && i > 0) {
        var col = (i * 2) % 5;                                       // the light hops across the five panels
        anim(beat, [
          { transform: 'translate3d(' + col * 100 + '%,0,0)', opacity: 0 },
          { transform: 'translate3d(' + col * 100 + '%,0,0)', opacity: 1, offset: .25 },
          { transform: 'translate3d(' + col * 100 + '%,0,0)', opacity: 0 }
        ], { duration: step + 60, easing: 'ease-out' });
      }
      // keep to the clock, not to the sum of timers: no drift, no extra pauses
      var due = t0 + (i + 1) * step - performance.now();
      if (due > 0) await wait(due);
    }
    if (skipped) setFace(word, FACES[FACES.length - 1], sizes[sizes.length - 1]);
    window.__sanadIntroMs = performance.now() - t0;
    await land(word);
  }

  // the word flies to the hero name while the columns rise right → left, like a staircase
  async function land(word) {
    var name = document.querySelector('[data-hero-name]');
    var cols = Array.prototype.slice.call(intro.querySelectorAll('.intro__cols i'));
    var a = word.getBoundingClientRect(), b = name.getBoundingClientRect();
    var fsA = parseFloat(getComputedStyle(word).fontSize), fsB = parseFloat(getComputedStyle(name).fontSize);
    var sc = fsB / fsA;
    var dx = (b.left + b.width / 2) - (a.left + a.width / 2);
    var dy = (b.top + b.height / 2) - (a.top + a.height / 2);
    word.getAnimations && word.getAnimations().forEach(function (x) { x.commitStyles && x.commitStyles(); x.cancel(); });
    word.style.opacity = 1; word.style.filter = 'none'; word.style.transform = 'none';

    intro.querySelector('.intro__meta').style.opacity = 0;
    intro.querySelector('.intro__skip').style.opacity = 0;
    anim(intro.querySelector('.intro__glow'), [{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' });

    var D = 950;
    var fly = anim(word, [
      { transform: 'translate3d(0,0,0) scale(1)' },
      { transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + sc + ')' }
    ], { duration: D, easing: E_CINE, fill: 'forwards' });
    var n = cols.length;
    cols.forEach(function (c, i) {
      anim(c, [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(0,-101%,0)' }],
        { duration: 700, delay: 60 + (n - 1 - i) * 75, easing: 'cubic-bezier(.7, 0, .2, 1)', fill: 'forwards' });
    });
    // the portrait starts to build while the columns are still lifting: one continuous move
    setTimeout(startHero, 260);
    await fly;
    name.style.opacity = '';
    root.classList.remove('intro-on', 'intro-long', 'intro-short');
    try { sessionStorage.setItem('sanad-intro', '1'); } catch (e) {}
    await wait(30);
    intro.remove();
    heroDone();
  }

  /* ---------------------------------------------------------
     2. HERO — portrait from dust, left → right
     --------------------------------------------------------- */
  var hero = document.querySelector('.cine-hero, .hl-hero');
  var heroStarted = false;
  function startHero() {
    if (heroStarted || !hero) return;
    heroStarted = true;
    if (hero.classList.contains('hl-hero')) { if (window.HL) window.HL.enter(); return; }
    if (hero.classList.contains('chef-hero')) { chefEntrance(); return; }
    // The words follow the portrait: it builds from the left in ~1.3 s, so the text arrives in the
    // same window — "Hi, I'm" word by word, SANAD letter by letter (left to right, like the photo),
    // then the role line word by word. Each piece rises a little and fades in (transform + opacity).
    var hi = hero.querySelector('.cine-hero__hi [data-hero-in]');
    var role = hero.querySelector('.cine-hero__role [data-hero-in]');
    var name = hero.querySelector('[data-hero-name]');
    splitInto(hi, 'word', 120, 70);
    splitInto(name, 'char', 260, 55);
    splitInto(role, 'word', 640, 38);
    var cue = hero.querySelector('.cine-hero__cue'), foot = hero.querySelector('.cine-hero__foot');
    if (cue) cue.style.setProperty('--hd', '980ms');
    if (foot) foot.style.setProperty('--hd', '1100ms');
    root.classList.add('hero-split');
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('is-in'); }); });
    dustReveal();
  }

  // CHEF hero: dark → smoke breathes in → CHEF OMAR rises letter by letter → Omar fades up into place
  // → "Chef" by his right shoulder → "Digital Creator" on the left → the footer line. Transform + opacity only.
  function chefEntrance() {
    var OUT = 'cubic-bezier(.22,1,.36,1)', SOFT = 'cubic-bezier(.25,1,.5,1)';
    function a(el, k, o) { if (el && el.animate) el.animate(k, Object.assign({ fill: 'both', easing: OUT }, o)); }
    var smoke = hero.querySelector('[data-smoke]'), fig = hero.querySelector('[data-chef-figure]');
    var letters = hero.querySelectorAll('.chef-hero__word > span'), tags = hero.querySelectorAll('[data-chef-tag]');
    var vid = smoke && smoke.querySelector('video');
    if (vid) { try { var pp = vid.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (e) {} }
    if (reduce) {
      [smoke, fig].concat([].slice.call(letters), [].slice.call(tags)).forEach(function (el) { if (el) { el.style.opacity = 1; el.style.transform = el === fig ? 'translateX(-50%)' : 'none'; } });
      hero.classList.add('is-in'); return;
    }
    // 2. smoke
    a(smoke, [{ opacity: 0 }, { opacity: 1 }], { duration: 1400, easing: 'cubic-bezier(.4,0,.2,1)' });
    // 3. CHEF OMAR: each letter rises out of its word's mask
    [].forEach.call(letters, function (l, i) {
      a(l, [{ transform: 'translate3d(0,110%,0)' }, { transform: 'translate3d(0,0,0)' }], { duration: 1000, delay: 250 + i * 55 });
    });
    // 4. Omar: fades in and settles up into the centre
    a(fig, [{ opacity: 0, transform: 'translateX(-50%) translate3d(0,4%,0)' }, { opacity: 1, transform: 'translateX(-50%) translate3d(0,0,0)' }], { duration: 1300, delay: 600, easing: SOFT });
    // 5–6. the labels: the hairline draws out, then the word slides in beside it
    [].forEach.call(tags, function (t, i) {
      var d = 1350 + i * 180, line = t.querySelector('i'), word = t.querySelector('span');
      a(t, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: d, easing: 'linear' });
      a(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 700, delay: d });
      a(word, [{ opacity: 0, transform: 'translate3d(' + (i ? 14 : -14) + 'px,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 800, delay: d + 180 });
    });
    // 7. footer line last
    var foot = hero.querySelector('.cine-hero__foot');
    if (foot) foot.style.setProperty('--hd', '1900ms');
    // the smoke only runs while the hero is on screen
    if (vid && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { var q = vid.play(); if (q && q.catch) q.catch(function () {}); } else vid.pause();
      }).observe(hero);
    }
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('is-in'); }); });
  }

  // wrap each word (or letter) in its own span with its own delay; the text itself is unchanged
  function splitInto(el, mode, start, gap) {
    if (!el || el.__split) return;
    el.__split = true;
    el.removeAttribute('data-hero-in');                    // the pieces move, not the whole line
    el.setAttribute('aria-label', el.textContent);
    var parts = mode === 'char' ? el.textContent.split('') : el.textContent.split(' ');
    el.textContent = '';
    parts.forEach(function (p, i) {
      var u = document.createElement('span');
      u.className = 'split-u';
      u.setAttribute('aria-hidden', 'true');
      u.textContent = p;
      u.style.setProperty('--sd', (start + i * gap) + 'ms');
      el.appendChild(u);
      if (mode === 'word' && i < parts.length - 1) el.appendChild(document.createTextNode(' '));
    });
  }

  function dustReveal() {
    var img = hero.querySelector('.portrait__img');
    var frame = hero.querySelector('.portrait__frame');
    var box = hero.querySelector('.portrait');
    var cv = hero.querySelector('[data-dust]');
    if (!img || !cv || reduce) return;
    img.classList.add('is-revealing');
    img.style.setProperty('--rv', 0);
    var go = function () {
      var fr = frame.getBoundingClientRect(), bx = box.getBoundingClientRect();
      if (!fr.width) { img.classList.remove('is-revealing'); return; }
      var W = fr.width, H = fr.height;
      var padL = Math.min(W * 0.9, 520), padY = 60;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      cv.style.left = (fr.left - bx.left - padL) + 'px';
      cv.style.top = (fr.top - bx.top - padY) + 'px';
      cv.style.width = (W + padL) + 'px';
      cv.style.height = (H + padY * 2) + 'px';
      cv.width = Math.round((W + padL) * dpr); cv.height = Math.round((H + padY * 2) * dpr);
      var ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // sample the cut-out: every visible grain becomes a particle with its own grey
      var step = phone() ? 5 : (W > 520 ? 4.5 : 5);
      var cols = Math.floor(W / step), rows = Math.floor(H / step);
      var off = document.createElement('canvas'); off.width = cols; off.height = rows;
      var octx = off.getContext('2d');
      var data;
      try { octx.drawImage(img, 0, 0, cols, rows); data = octx.getImageData(0, 0, cols, rows).data; }
      catch (e) { img.classList.remove('is-revealing'); return; }
      var LV = 12, groups = [];
      for (var g = 0; g < LV; g++) groups.push([]);
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var k = (y * cols + x) * 4, al = data[k + 3];
        if (al < 60) continue;
        if (Math.random() > 0.82) continue;                       // a little air between the grains
        var lum = (data[k] + data[k + 1] + data[k + 2]) / 3;
        var tx = padL + x * step, ty = padY + y * step;
        var p = {
          tx: tx, ty: ty,
          sx: tx - (W * 0.35 + Math.random() * padL * 0.9), sy: ty + (Math.random() - 0.5) * 220,
          d: (x / cols) * 520 + Math.random() * 160,            // left side first
          dur: 450 + Math.random() * 300,
          s: step * (0.55 + Math.random() * 0.55)
        };
        groups[Math.min(LV - 1, Math.floor(lum / 256 * LV))].push(p);
      }
      var fills = groups.map(function (_, i) { var v = Math.round(40 + (i / (LV - 1)) * 215); return 'rgba(' + v + ',' + v + ',' + v + ','; });
      var t0 = performance.now(), END = 1350;
      function frameFn(now) {
        var t = now - t0;
        ctx.clearRect(0, 0, W + padL, H + padY * 2);
        for (var gi = 0; gi < LV; gi++) {
          var arr = groups[gi], f = fills[gi];
          for (var j = 0; j < arr.length; j++) {
            var q = arr[j], u = (t - q.d) / q.dur;
            if (u <= 0) continue;
            if (u > 1.35) continue;                                 // settled and handed over to the photo
            var e = u >= 1 ? 1 : 1 - Math.pow(1 - u, 3);
            var a = u < 0.15 ? u / 0.15 : (u > 1 ? 1 - (u - 1) / 0.35 : 1);
            ctx.fillStyle = f + (a * 0.95).toFixed(2) + ')';
            ctx.fillRect(q.sx + (q.tx - q.sx) * e, q.sy + (q.ty - q.sy) * e, q.s, q.s);
          }
        }
        // the real photo follows the grains, also from the left
        img.style.setProperty('--rv', clamp((t - 280) / 780, 0, 1).toFixed(3));
        if (t < END) requestAnimationFrame(frameFn);
        else {
          img.style.setProperty('--rv', 1);
          img.classList.remove('is-revealing');
          cv.classList.add('is-gone');
          setTimeout(function () { ctx.clearRect(0, 0, cv.width, cv.height); cv.width = cv.height = 0; }, 800);
        }
      }
      requestAnimationFrame(frameFn);
    };
    if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  }

  /* ---------------------------------------------------------
     3. SCROLL SCENES
     --------------------------------------------------------- */
  var heroMedia = document.querySelector('.cine-hero__media');
  var heroText = document.querySelector('.cine-hero__text');
  var ticking = false;
  var chefFig = document.querySelector('[data-chef-figure]'), chefTitle = document.querySelector('.chef-hero__title');
  function heroScroll() {
    ticking = false;
    if (!hero || hero.classList.contains('hl-hero')) return;
    if (chefFig) {                                   // Omar drifts up slowly, the title a little faster: depth
      var hh = hero.offsetHeight, yy = window.scrollY;
      if (yy > hh * 1.1) return;
      var q = clamp(yy / hh, 0, 1);
      chefFig.style.translate = '0 ' + (-q * 6) + '%';
      chefTitle.style.translate = '0 ' + (-q * 120) + 'px';
      chefTitle.style.opacity = (1 - q * 1.3).toFixed(3);
      return;
    }
    var h = hero.offsetHeight, y = window.scrollY;
    if (y > h * 1.1) return;
    var p = clamp(y / h, 0, 1);
    // the portrait drifts up and grows a touch while it melts; the words lift faster: depth
    var base = window.innerWidth < 900 ? 'translateX(-50%) ' : '';
    heroMedia.style.transform = base + 'translate3d(0,' + (-p * 14) + '%,0) scale(' + (1 + p * 0.06) + ')';
    heroMedia.style.opacity = (1 - p * 1.15).toFixed(3);
    var tb = window.innerWidth < 900 ? '' : 'translateY(-46%) ';
    heroText.style.transform = tb + 'translate3d(0,' + (-p * 140) + 'px,0)';
    heroText.style.opacity = (1 - p * 1.4).toFixed(3);
  }
  if (!reduce) window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(heroScroll); } }, { passive: true });
  window.addEventListener('resize', function () { if (heroMedia) heroMedia.style.transform = ''; if (heroText) heroText.style.transform = ''; heroScroll(); });

  // text that rises into place, in the order it is written
  var risers = Array.prototype.slice.call(document.querySelectorAll('[data-rise]'));
  if ('IntersectionObserver' in window && !reduce) {
    var groupsSeen = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target.__riser || en.target, sec = el.closest('section');
        var n = groupsSeen.get(sec) || 0; groupsSeen.set(sec, n + 1);
        el.style.setProperty('--rd', Math.min(n, 6) * 50 + 'ms');
        el.classList.add('is-in');
        setTimeout(function () { groupsSeen.set(sec, Math.max(0, (groupsSeen.get(sec) || 1) - 1)); }, 400);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    // a line hidden below its mask is clipped away, so the mask itself is what gets watched
    risers.forEach(function (el) { var m = el.parentNode.classList.contains('cine-mask') ? el.parentNode : el; m.__riser = el; io.observe(m); });
  } else risers.forEach(function (el) { el.classList.add('is-in'); });

  /* ---------------------------------------------------------
     3a. MY STORY — the oversized plate
     Drag left → right: the plate turns CLOCKWISE and the story moves forward
     (right → left turns it back). One chapter per 45°. While dragging, the
     photos on both sides cross-fade with the angle; on release the plate
     glides to the nearest chapter, a quick flick carries it one further.
     --------------------------------------------------------- */
  (function plateStory() {
    var sec = document.querySelector('[data-pstory]'); if (!sec) return;
    var stage = sec.querySelector('[data-pstage]'), spin = sec.querySelector('[data-plate-spin]');
    var chaps = sec.querySelectorAll('[data-pchap]'), gos = sec.querySelectorAll('[data-pgo]');
    var imgsL = sec.querySelectorAll('.pst__side--l [data-pimg]'), imgsR = sec.querySelectorAll('.pst__side--r [data-pimg]');
    var prev = sec.querySelector('[data-pprev]'), next = sec.querySelector('[data-pnext]');
    var N = chaps.length, STEP = 45, idx = 0, angle = 0, anim = 0;
    var OUT = 'cubic-bezier(.22,1,.36,1)', INE = 'cubic-bezier(.55,0,.75,.2)';

    function paint() {
      spin.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';       // + = clockwise
      var f = angle / STEP;
      for (var i = 0; i < N; i++) {
        var d = f - i, o = Math.max(0, 1 - Math.abs(d)), sc = 1 + Math.min(1, Math.abs(d)) * 0.06;
        var tL = 'translate3d(' + (d * 36).toFixed(1) + 'px,0,0) scale(' + sc.toFixed(3) + ')';
        var tR = 'translate3d(' + (d * 36).toFixed(1) + 'px,' + (-d * 10).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
        imgsL[i].style.opacity = imgsR[i].style.opacity = o.toFixed(3);
        imgsL[i].style.transform = tL; imgsR[i].style.transform = tR;
      }
    }
    function glide(to, dur) {
      cancelAnimationFrame(anim);
      if (reduce) { angle = to; paint(); return; }
      var from = angle, t0 = performance.now(); dur = dur || 760;
      (function tick(now) {
        var u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 4);   // smooth stop
        angle = from + (to - from) * e; paint();
        if (u < 1) anim = requestAnimationFrame(tick);
      })(t0);
    }
    function a(el, k, o) { if (el && el.animate && !reduce) el.animate(k, Object.assign({ fill: 'both', easing: OUT }, o)); }
    function setChapter(n) {
      n = Math.max(0, Math.min(N - 1, n));
      if (n === idx) return;
      var old = chaps[idx], neu = chaps[n], dir = n > idx ? 1 : -1;
      [].forEach.call(old.querySelectorAll('[data-l]'), function (l, i) {
        a(l, [{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(0,' + (-45 * dir) + '%,0)' }], { duration: 360, delay: i * 30, easing: INE });
      });
      [].forEach.call(neu.querySelectorAll('[data-l]'), function (l, i) {
        a(l, [{ opacity: 0, transform: 'translate3d(0,' + (80 * dir) + '%,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 780, delay: 200 + i * 70 });
        if (reduce) l.style.opacity = 1;
      });
      old.classList.remove('is-active'); old.setAttribute('aria-hidden', 'true');
      neu.classList.add('is-active'); neu.setAttribute('aria-hidden', 'false');
      [].forEach.call(gos, function (g, i) { if (i === n) g.setAttribute('aria-current', 'step'); else g.removeAttribute('aria-current'); });
      prev.disabled = n === 0; next.disabled = n === N - 1;
      idx = n;
    }
    function goTo(n) { n = Math.max(0, Math.min(N - 1, n)); setChapter(n); glide(n * STEP); }

    var down = false, x0 = 0, y0 = 0, a0 = 0, lastX = 0, lastT = 0, vel = 0, decided = false, horiz = false, pid = null;
    function unit() { return Math.max(240, Math.min(window.innerWidth * 0.55, 620)); }   // px of drag per chapter
    stage.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || e.target.closest('button')) return;
      down = true; decided = false; horiz = false; pid = e.pointerId;
      x0 = lastX = e.clientX; y0 = e.clientY; a0 = angle; lastT = performance.now(); vel = 0;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down || e.pointerId !== pid) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (!decided) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        decided = true; horiz = Math.abs(dx) > Math.abs(dy);
        if (!horiz) { down = false; return; }                     // vertical swipes scroll the page
        cancelAnimationFrame(anim); a0 = angle;
        stage.classList.add('is-dragging'); sec.classList.add('is-touched');
        try { stage.setPointerCapture(pid); } catch (er) {}
      }
      var now = performance.now(), dt = Math.max(1, now - lastT);
      vel = vel * 0.6 + ((e.clientX - lastX) / dt) * 0.4; lastX = e.clientX; lastT = now;
      var t = a0 + dx / unit() * STEP, max = (N - 1) * STEP;      // left → right = clockwise = forward
      if (t < 0) t *= 0.3; else if (t > max) t = max + (t - max) * 0.3;   // soft ends
      angle = t; paint();
      var near = Math.round(angle / STEP); if (near >= 0 && near < N) setChapter(near);
    }, { passive: true });
    function up(e) {
      if (!down || (e && e.pointerId !== pid)) return;
      down = false; stage.classList.remove('is-dragging');
      if (!horiz) return;
      var proj = angle + vel * 180 / unit() * STEP;               // momentum
      var n = Math.round(proj / STEP), from = Math.round(a0 / STEP);
      if (n === from && Math.abs(angle - a0) > STEP * 0.18) n += angle > a0 ? 1 : -1;
      goTo(n);
    }
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(idx + 1); sec.classList.add('is-touched'); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(idx - 1); }
    });
    prev.addEventListener('click', function () { goTo(idx - 1); sec.classList.add('is-touched'); });
    next.addEventListener('click', function () { goTo(idx + 1); sec.classList.add('is-touched'); });
    [].forEach.call(gos, function (g) { g.addEventListener('click', function () { goTo(+g.getAttribute('data-pgo')); sec.classList.add('is-touched'); }); });
    prev.disabled = true;
    paint();

    // first time it comes into view: a small clockwise nudge and back, so it reads as something you can turn
    if (!reduce && 'IntersectionObserver' in window) {
      var hio = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting || sec.classList.contains('is-touched')) return;
        hio.disconnect();
        setTimeout(function () { if (!down && idx === 0) { glide(7, 650); setTimeout(function () { if (!down && idx === 0) glide(0, 900); }, 700); } }, 500);
      }, { threshold: 0.55 });
      hio.observe(stage);
    }
  })();

  /* ---------------------------------------------------------
     3c. COOKING — categories → recipe films
     Opening a category: the other cards sink away, the chosen one lifts,
     then its view rises in (title from a mask, recipes as you scroll).
     Videos load only when their card is on screen and play muted; one at a time.
     --------------------------------------------------------- */
  (function cooking() {
    var sec = document.querySelector('[data-cook]'); if (!sec) return;
    var home = sec.querySelector('[data-cook-home]'), views = sec.querySelectorAll('[data-cook-view]');
    var OUT = 'cubic-bezier(.22,1,.36,1)', INE = 'cubic-bezier(.55,0,.75,.2)';
    var current = null, busy = false;
    function a(el, k, o) { return (el && el.animate && !reduce) ? el.animate(k, Object.assign({ fill: 'both', easing: OUT }, o)) : null; }
    function done(anim, fn) { if (anim) anim.onfinish = fn; else fn(); }
    function aT(el, k, o) { var x = a(el, k, o); if (x) x.onfinish = function () { x.cancel(); }; return x; }   // plays, then hands the element back to CSS (hover etc.)
    function toTop() {
      var r = sec.getBoundingClientRect();
      if (r.top < -10 || r.top > window.innerHeight * 0.3) window.scrollTo({ top: window.scrollY + r.top - 10, behavior: reduce ? 'auto' : 'smooth' });
    }

    // ---- video: load + play only what is on screen ----
    var playing = null;
    var vio = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && e.intersectionRatio >= 0.55) {
          if (!v.src) { v.src = v.getAttribute('data-src'); }
          if (playing && playing !== v) { playing.pause(); }
          playing = v; var q = v.play(); if (q && q.catch) q.catch(function () {});
        } else { v.pause(); if (playing === v) playing = null; }
      });
    }, { threshold: [0, 0.55] }) : null;
    var rio = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' }) : null;

    function stopAll(view) {
      [].forEach.call(view.querySelectorAll('video'), function (v) { v.pause(); if (vio) vio.unobserve(v); });
      playing = null;
    }
    function showView(key) {
      var view = sec.querySelector('[data-cook-view="' + key + '"]'); if (!view) return;
      view.hidden = false; current = view;
      var t = view.querySelector('[data-cv]');
      a(t, [{ transform: 'translate3d(0,110%,0)' }, { transform: 'translate3d(0,0,0)' }], { duration: 900 });
      a(view.querySelector('.cook-view__bar'), [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 200 });
      a(view.querySelector('.cook-view__num'), [{ opacity: 0, transform: 'translate3d(0,12px,0)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 150 });
      a(view.querySelector('.cook-view__count'), [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 350 });
      [].forEach.call(view.querySelectorAll('[data-recipe]'), function (r) {
        if (rio && !reduce) { r.classList.remove('is-in'); rio.observe(r); } else r.classList.add('is-in');
      });
      [].forEach.call(view.querySelectorAll('video'), function (v) { if (vio) vio.observe(v); });
      toTop();
    }
    function open(key, fromCard) {
      if (busy) return; busy = true;
      if (current) {                                            // view → another view
        var old = current; stopAll(old);
        done(a(old, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: INE }), function () {
          old.hidden = true; old.getAnimations && old.getAnimations().forEach(function (x) { x.cancel(); });
          showView(key); busy = false;
        });
        return;
      }
      var cards = home.querySelectorAll('.cook-cat'), last = null;
      [].forEach.call(cards, function (c, i) {
        if (c === fromCard) last = a(c, [{ transform: 'none', opacity: 1 }, { transform: 'translate3d(0,-14px,0) scale(1.03)', opacity: 1, offset: .4 }, { transform: 'translate3d(0,-30px,0) scale(1.03)', opacity: 0 }], { duration: 640, delay: 120 });
        else a(c, [{ transform: 'none', opacity: 1 }, { transform: 'translate3d(0,40px,0)', opacity: 0 }], { duration: 420, delay: i * 30, easing: INE });
      });
      a(home.querySelector('.cook__head'), [{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: INE });
      done(last, function () {
        home.hidden = true;
        [].forEach.call(cards, function (c) { c.getAnimations && c.getAnimations().forEach(function (x) { x.cancel(); }); });
        var h = home.querySelector('.cook__head'); h.getAnimations && h.getAnimations().forEach(function (x) { x.cancel(); });
        showView(key); busy = false;
      });
    }
    function back() {
      if (busy || !current) return; busy = true;
      var old = current; stopAll(old);
      done(a(old, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: INE }), function () {
        old.hidden = true; old.getAnimations && old.getAnimations().forEach(function (x) { x.cancel(); });
        current = null; home.hidden = false; toTop();
        [].forEach.call(home.querySelectorAll('.cook-cat'), function (c, i) {
          aT(c, [{ transform: 'translate3d(0,50px,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: 80 + i * 70 });
        });
        a(home.querySelector('.cook__head'), [{ opacity: 0 }, { opacity: 1 }], { duration: 600 });
        busy = false;
      });
    }
    sec.addEventListener('click', function (e) {
      var o = e.target.closest('[data-cook-open]');
      if (o) { open(o.getAttribute('data-cook-open'), o.classList.contains('cook-cat') ? o : null); return; }
      if (e.target.closest('[data-cook-back]')) { back(); return; }
      var snd = e.target.closest('[data-sound]');
      if (snd) {
        var v = snd.parentNode.querySelector('video'), on = v.muted;
        [].forEach.call(sec.querySelectorAll('video'), function (x) { x.muted = true; });
        [].forEach.call(sec.querySelectorAll('[data-sound]'), function (b) { b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Turn sound on'); });
        if (on) { v.muted = false; snd.setAttribute('aria-pressed', 'true'); snd.setAttribute('aria-label', 'Turn sound off'); if (!v.src) v.src = v.getAttribute('data-src'); var q = v.play(); if (q && q.catch) q.catch(function () {}); }
        return;
      }
      var vid = e.target.closest('.recipe__video');
      if (vid) { if (!vid.src) vid.src = vid.getAttribute('data-src'); if (vid.paused) { var q2 = vid.play(); if (q2 && q2.catch) q2.catch(function () {}); } else vid.pause(); }
    });
    // the head words rise in the first time the section shows up
    var hio = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return; hio.disconnect();
      [].forEach.call(home.querySelectorAll('[data-ch]'), function (w, i) { a(w, [{ transform: 'translate3d(0,110%,0)' }, { transform: 'translate3d(0,0,0)' }], { duration: 1000, delay: i * 110 }); });
      [].forEach.call(home.querySelectorAll('.cook-cat'), function (c, i) { aT(c, [{ transform: 'translate3d(0,60px,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1000, delay: 250 + i * 80 }); });
    }, { threshold: 0.2 }) : null;
    if (hio) hio.observe(sec);
  })();

  /* ---------------------------------------------------------
     3d. BRAND COLLABORATIONS — rise in, count the views up, one video at a time
     --------------------------------------------------------- */
  (function brands() {
    var sec = document.querySelector('[data-brands]'); if (!sec) return;
    var IO = 'IntersectionObserver' in window;
    function play(v) { if (!v.src) v.src = v.getAttribute('data-src'); var q = v.play(); if (q && q.catch) q.catch(function () {}); }
    var playing = null;
    if (IO) {
      var vio = new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          var v = e.target;
          if (e.isIntersecting && e.intersectionRatio >= 0.55) { if (playing && playing !== v) playing.pause(); playing = v; play(v); }
          else { v.pause(); if (playing === v) playing = null; }
        });
      }, { threshold: [0, 0.55] });
      [].forEach.call(sec.querySelectorAll('video'), function (v) { vio.observe(v); });
    }
    function countUp(el) {
      var to = parseFloat(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '', dec = (String(to).split('.')[1] || '').length;
      if (reduce || !to) return;
      var t0 = performance.now(), D = 1400;
      (function f(now) { var u = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - u, 3); el.textContent = (to * e).toFixed(dec) + suf; if (u < 1) requestAnimationFrame(f); })(t0);
    }
    if (IO && !reduce) {
      var rio = new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (!e.isIntersecting) return; rio.unobserve(e.target);
          e.target.classList.add('is-in');
          [].forEach.call(e.target.querySelectorAll('[data-count]'), countUp);
        });
      }, { rootMargin: '0px 0px -12% 0px' });
      [].forEach.call(sec.querySelectorAll('[data-brand], .brands__total'), function (b) { rio.observe(b); });
      var hio = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return; hio.disconnect();
        [].forEach.call(sec.querySelectorAll('[data-bh]'), function (w, i) { if (w.animate) w.animate([{ transform: 'translate3d(0,110%,0)' }, { transform: 'translate3d(0,0,0)' }], { duration: 1000, delay: i * 110, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }); });
      }, { threshold: 0.2 });
      hio.observe(sec);
    } else [].forEach.call(sec.querySelectorAll('[data-brand]'), function (b) { b.classList.add('is-in'); });
    sec.addEventListener('click', function (e) {
      var snd = e.target.closest('[data-sound]');
      if (snd) {
        var v = snd.parentNode.querySelector('video'), on = v.muted;
        [].forEach.call(document.querySelectorAll('video'), function (x) { x.muted = true; });
        [].forEach.call(sec.querySelectorAll('[data-sound]'), function (b) { b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Turn sound on'); });
        if (on) { v.muted = false; snd.setAttribute('aria-pressed', 'true'); snd.setAttribute('aria-label', 'Turn sound off'); play(v); }
        return;
      }
      var vid = e.target.closest('.brand__video');
      if (vid) { if (vid.paused) play(vid); else vid.pause(); }
    });
  })();

  /* ---------------------------------------------------------
     3b. MY STORY — four chapters
     Each chapter opens when it reaches the screen (photo shutter,
     then the words); while it is on screen its photo drifts a
     little against the scroll, and as it leaves the top it dims
     and settles back, so the next scene takes over. Normal scroll.
     --------------------------------------------------------- */
  var chapters = Array.prototype.slice.call(document.querySelectorAll('[data-chapter]'));
  var chEnd = document.querySelector('[data-ch-end]');
  if (chapters.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      chapters.forEach(function (c) { c.classList.add('is-in'); });
      if (chEnd) chEnd.classList.add('is-in');
    } else {
      var cio = new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (!e.isIntersecting) return;
          var el = e.target;
          el.classList.add('is-in');
          // once the photo has opened, the parallax follows the scroll directly (no easing lag)
          if (el.hasAttribute('data-chapter')) setTimeout(function () { el.classList.add('is-moving'); }, 750);
          cio.unobserve(el);
        });
      }, { rootMargin: '0px 0px -18% 0px', threshold: 0.12 });
      chapters.forEach(function (c) { cio.observe(c); });
      if (chEnd) cio.observe(chEnd);

      var chTick = false;
      var chScroll = function () {
        chTick = false;
        var vh = window.innerHeight, small = window.innerWidth < 900;
        chapters.forEach(function (c, i) {
          var r = c.getBoundingClientRect();
          if (r.bottom < -50 || r.top > vh + 50) return;
          var media = c.querySelector('[data-ch-media]');
          var mid = (r.top + r.height / 2 - vh / 2) / vh;                 // -1 … 1 across the screen
          c.style.setProperty('--py', (clamp(mid, -1, 1) * (small ? -18 : -42)).toFixed(1) + 'px');
          if (i < chapters.length - 1 && media) {
            var line = vh * 0.5, out = clamp((line - r.bottom) / line, 0, 1);
            media.style.opacity = (1 - out * 0.65).toFixed(3);
            media.style.transform = small ? '' : 'scale(' + (1 - out * 0.05).toFixed(4) + ')';
          }
        });
      };
      window.addEventListener('scroll', function () { if (!chTick) { chTick = true; requestAnimationFrame(chScroll); } }, { passive: true });
      window.addEventListener('resize', chScroll);
      chScroll();
    }
  }

  /* ---------------------------------------------------------
     4. VISUAL JOURNEY
     --------------------------------------------------------- */
  var work = document.querySelector('.cine-work');
  var run = document.querySelector('[data-run]');
  var track = document.querySelector('[data-run-track]');
  var picksBox = document.querySelector('[data-picks]');
  var picks = Array.prototype.slice.call(document.querySelectorAll('[data-pick]'));
  var svg = document.querySelector('[data-links]');
  var tiles = Array.prototype.slice.call(document.querySelectorAll('[data-tile]'));
  var journeyState = 'idle';

  // Omar's own photos and video frames from the project
  var POOL = [
    'images/creator/omar-1-720.webp', 'images/creator/omar-2-720.webp', 'images/creator/omar-3-720.webp', 'images/creator/omar-4-720.webp', 'images/creator/omar-5-720.webp',
    'images/story/s1-720.webp', 'images/story/s2-720.webp',
    'images/football/fb-1-720.webp', 'images/football/fb-2-720.webp', 'images/football/fb-3-720.webp', 'images/football/fb-4-720.webp',
    'images/ads/tsb-600.webp', 'images/ads/trs-600.webp', 'images/ads/numero-600.webp', 'images/ads/mazaya-600.webp',
    'images/reels/c1-360.webp', 'images/reels/c2-360.webp', 'images/reels/c3-360.webp', 'images/reels/c4-360.webp', 'images/reels/c5-360.webp',
    'images/reels/f1-360.webp', 'images/reels/f2-360.webp'
  ];
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function buildTrack() {
    var n = phone() ? 14 : 22;
    var list = [];
    while (list.length < n) list = list.concat(shuffle(POOL.slice()));
    list = list.slice(0, n);
    // the end of the strip: the four chosen photos, in the order of the tiles, with one stranger in between
    var stranger = POOL[Math.floor(Math.random() * POOL.length)];
    var tail = [picks[0], stranger, picks[1], picks[2]].filter(Boolean);
    var html = '';
    list.forEach(function (src) {
      var ar = (0.62 + Math.random() * 0.4).toFixed(2);
      html += '<div class="reel-run__item" style="--ar:' + ar + '"><img src="' + src + '" alt="" decoding="async"></div>';
    });
    tail.forEach(function (it) {
      if (typeof it === 'string') html += '<div class="reel-run__item" style="--ar:.72"><img src="' + it + '" alt="" decoding="async"></div>';
      else html += '<div class="reel-run__item" data-run-pick="' + it.getAttribute('data-pick') + '" style="--ar:.75"><img src="' + it.querySelector('img').getAttribute('src') + '" alt="" decoding="async"></div>';
    });
    track.innerHTML = html;
  }

  function placeRun() {
    var pr = picksBox.getBoundingClientRect(), wr = work.getBoundingClientRect();
    run.style.top = (pr.top - wr.top) + 'px';
  }

  async function playJourney() {
    if (journeyState !== 'idle') return;
    journeyState = 'running';
    placeRun();
    var vw = window.innerWidth;
    var trackW = track.scrollWidth;
    var endX = -(trackW - vw) - 4;
    // fast at first, then slower and slower, then still
    await anim(track, [
      { transform: 'translate3d(' + (vw * 0.4) + 'px,0,0)' },
      { transform: 'translate3d(' + endX + 'px,0,0)' }
    ], { duration: phone() ? 1800 : 2200, easing: 'cubic-bezier(.1, .7, .14, 1)', fill: 'forwards' });
    await wait(60);

    // suddenly in order: the four chosen photos jump into their places, the rest fall away
    var wr = work.getBoundingClientRect();
    var flights = [];
    picks.forEach(function (pk, i) {
      var key = pk.getAttribute('data-pick');
      var from = track.querySelector('[data-run-pick="' + key + '"]');
      var to = pk.querySelector('img');
      if (!from || !to) return;
      var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      var f = document.createElement('div');
      f.className = 'run-fly';
      f.innerHTML = '<img src="' + to.getAttribute('src') + '" alt="" style="object-position:' + (to.style.objectPosition || '50% 50%') + '">';
      f.style.left = (a.left - wr.left) + 'px'; f.style.top = (a.top - wr.top) + 'px';
      f.style.width = a.width + 'px'; f.style.height = a.height + 'px';
      work.appendChild(f);
      from.style.visibility = 'hidden';
      flights.push(anim(f, [
        { left: (a.left - wr.left) + 'px', top: (a.top - wr.top) + 'px', width: a.width + 'px', height: a.height + 'px' },
        { left: (b.left - wr.left) + 'px', top: (b.top - wr.top) + 'px', width: b.width + 'px', height: b.height + 'px' }
      ], { duration: 600, delay: i * 45, easing: E_CINE, fill: 'forwards' }).then(function () { return f; }));
    });
    Array.prototype.forEach.call(track.children, function (it, i) {
      if (it.hasAttribute('data-run-pick')) return;
      anim(it, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-8%,0) scale(.92)' }],
        { duration: 300, delay: (i % 6) * 25, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    });
    var flown = await Promise.all(flights);
    picksBox.classList.remove('is-hidden');
    await wait(40);
    flown.forEach(function (f) { f.remove(); });
    run.classList.add('is-done');
    journeyState = 'done';
    drawLinks(true);
  }

  function finishJourneyNow() {
    journeyState = 'done';
    run.classList.add('is-done');
    picksBox.classList.remove('is-hidden');
    drawLinks(false);
  }

  /* lines: from under each photo down into its tile, ending in a small arrow */
  function drawLinks(animate) {
    if (!svg) return;
    var wr = work.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + wr.width + ' ' + work.offsetHeight);
    // Each line gets its own gradient in page coordinates (userSpaceOnUse). A gradient measured
    // against the line's own box (the SVG default) is not drawn at all when the line is perfectly
    // straight, because that box is 0 px wide: exactly what happens on iPad, where every photo
    // stands right above its box.
    var defs = '', body = '';
    var paths = [];
    picks.forEach(function (pk, i) {
      var tile = tiles[i];
      if (!tile) return;
      var a = pk.getBoundingClientRect(), b = tile.getBoundingClientRect();
      var x1 = a.left + a.width / 2 - wr.left, y1 = a.bottom - wr.top + 34;   // below the caption
      var x2 = b.left + b.width / 2 - wr.left, y2 = b.top - wr.top - 12;
      var my = (y1 + y2) / 2;
      var d = 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' C' + x1.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
      var hd = 'M' + (x2 - 6) + ' ' + (y2 - 7) + ' L' + x2 + ' ' + (y2 + 0.5) + ' L' + (x2 + 6) + ' ' + (y2 - 7);
      defs += '<linearGradient id="lnGrad' + i + '" gradientUnits="userSpaceOnUse" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '">' +
        '<stop offset="0" stop-color="#ececec" stop-opacity=".15"/><stop offset=".5" stop-color="#d9d9d9" stop-opacity=".85"/><stop offset="1" stop-color="#ffffff"/></linearGradient>';
      body += '<path class="ln" d="' + d + '" stroke="url(#lnGrad' + i + ')"/><path class="hd" d="' + hd + '"/>';
      paths.push(d);
    });
    var html = '<defs>' + defs + '</defs>' + body;
    if (animate) html += paths.map(function () { return '<circle r="2.6"/>'; }).join('');
    svg.innerHTML = html;
    var lns = svg.querySelectorAll('path.ln'), hds = svg.querySelectorAll('path.hd'), dots = svg.querySelectorAll('circle');
    if (!animate) { tiles.forEach(function (t) { t.classList.add('is-in'); }); return; }
    Array.prototype.forEach.call(lns, function (ln, i) {
      var L = ln.getTotalLength();
      hds[i].style.opacity = 0;
      var delay = i * 70, dur = 550;
      // drawn with a plain CSS transition on stroke-dashoffset (works the same in Safari and Chrome)
      ln.style.strokeDasharray = L + 'px ' + L + 'px';
      ln.style.strokeDashoffset = L + 'px';
      ln.getBoundingClientRect();
      ln.style.transition = 'stroke-dashoffset ' + dur + 'ms cubic-bezier(.65,0,.35,1) ' + delay + 'ms';
      requestAnimationFrame(function () { ln.style.strokeDashoffset = '0px'; });
      // a spark travels with the tip of each line
      var dot = dots[i], start = performance.now() + delay;
      (function step(now) {
        var u = clamp((now - start) / dur, 0, 1);
        var e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        var pt = ln.getPointAtLength(e * L);
        dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y);
        dot.style.opacity = u <= 0 ? 0 : (u >= 1 ? 0 : 1);
        if (u < 1) requestAnimationFrame(step);
      })(performance.now());
      setTimeout(function () {
        anim(hds[i], [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 250, fill: 'forwards' });
        tiles[i].style.setProperty('--td', '0ms');
        tiles[i].classList.add('is-in');
      }, delay + dur - 100);
    });
  }

  function initJourney() {
    if (!work || !track) return;
    if (reduce || !('IntersectionObserver' in window)) { finishJourneyNow(); return; }
    picksBox.classList.add('is-hidden');
    buildTrack();
    var jo = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { jo.disconnect(); heroReady.then(playJourney); }
    }, { threshold: 0, rootMargin: '0px 0px -30% 0px' });
    jo.observe(picksBox);
    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (journeyState === 'done') drawLinks(false); else if (journeyState === 'idle') placeRun(); }, 150);
    });
  }

  /* ---------------------------------------------------------
     5. TILES → ROOMS
     --------------------------------------------------------- */
  // The frame that grows from the tile to the full screen is one flat panel (no photo, no filter)
  // moved only with transform: the compositor animates it on its own, without repainting.
  var zoom = document.querySelector('[data-zoom]');
  var back = document.querySelector('[data-room-back]');
  var lastTile = null, zooming = false;

  function tileTransform(r) {
    var vw = window.innerWidth, vh = window.innerHeight;
    return 'translate3d(' + r.left.toFixed(1) + 'px,' + r.top.toFixed(1) + 'px,0) scale(' + (r.width / vw).toFixed(4) + ',' + (r.height / vh).toFixed(4) + ')';
  }
  async function openTile(tile) {
    if (zooming || !window.SanadRooms || window.SanadRooms.isOpen()) return;   // one transition at a time
    zooming = true; lastTile = tile;
    var key = tile.getAttribute('data-tile');
    window.SanadRooms.prefetch && window.SanadRooms.prefetch(key);
    var r = tile.getBoundingClientRect();
    zoom.classList.add('is-on');
    if (!reduce) {
      await anim(zoom, [
        { transform: tileTransform(r), opacity: .0 },
        { transform: tileTransform(r), opacity: 1, offset: .12 },
        { transform: 'translate3d(0,0,0) scale(1,1)', opacity: 1 }
      ], { duration: 520, easing: E_CINE, fill: 'forwards' });
    }
    await window.SanadRooms.open(key);
    back.hidden = false;
    requestAnimationFrame(function () { back.classList.add('is-on'); });
    zooming = false;
  }
  document.addEventListener('sanad:roomclosed', async function () {
    back.classList.remove('is-on');
    setTimeout(function () { back.hidden = true; }, 300);
    if (!zoom.classList.contains('is-on')) return;
    zooming = true;
    if (!reduce && lastTile) {
      var r = lastTile.getBoundingClientRect();
      var onScreen = r.bottom > 0 && r.top < window.innerHeight;
      if (onScreen) await anim(zoom, [
        { transform: 'translate3d(0,0,0) scale(1,1)', opacity: 1 },
        { transform: tileTransform(r), opacity: 1, offset: .85 },
        { transform: tileTransform(r), opacity: 0 }
      ], { duration: 480, easing: E_CINE, fill: 'forwards' });
      else await anim(zoom, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    }
    zoom.getAnimations && zoom.getAnimations().forEach(function (a) { a.cancel(); });
    zoom.classList.remove('is-on');
    zooming = false;
    if (history.replaceState && /^#(creator|barca|gym|ads)$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  });
  tiles.forEach(function (tile) {
    var key = tile.getAttribute('data-tile');
    // the room's photo starts loading as soon as a finger or the mouse is on the tile
    ['pointerenter', 'pointerdown', 'focus'].forEach(function (ev) {
      tile.addEventListener(ev, function () { if (window.SanadRooms && window.SanadRooms.prefetch) window.SanadRooms.prefetch(key); }, { passive: true });
    });
    tile.addEventListener('click', function (e) { e.preventDefault(); openTile(tile); });
  });
  if (back) back.addEventListener('click', function () { if (!zooming && window.SanadRooms) window.SanadRooms.close(); });

  // menu / footer links (#creator, #barca, #gym, #ads) open the same rooms
  function openByKey(k) {
    var tile = document.querySelector('[data-tile="' + k + '"]');
    if (!tile) return;
    if (journeyState !== 'done') finishJourneyNow();
    tile.scrollIntoView({ block: 'center', behavior: 'auto' });
    setTimeout(function () { openTile(tile); }, 60);
  }
  document.addEventListener('sanad:hash', function (e) { heroReady.then(function () { openByKey(e.detail); }); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-tile')) return;
    var k = a.getAttribute('href').slice(1);
    if (/^(creator|barca|gym|ads)$/.test(k)) { e.preventDefault(); openByKey(k); }
  });

  // footer: current year, and a smooth way back to the top
  Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) { el.textContent = new Date().getFullYear(); });
  Array.prototype.forEach.call(document.querySelectorAll('.foot a[href="#top"]'), function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  });

  /* ---------------------------------------------------------
     start
     --------------------------------------------------------- */
  initJourney();

  /* Omar's opening, as in the reference: "Hi" fades up in the middle and leaves, the silhouette slides in
     from the right, "I'm" then "Omar" appear on the head, a short hold, then the page fades in underneath
     and the hero starts. Total ≈ 4 s. Tap/click anywhere (or Skip) to go straight to the site. */
  function runOmarIntro() {
    var oi = document.querySelector('[data-oi]');
    return new Promise(function (done) {
      if (!oi || !root.classList.contains('oi-on')) { if (oi) oi.remove(); root.classList.remove('oi-on'); return done(); }
      var bg = oi.querySelector('[data-oi-bg]'), line = oi.querySelector('[data-oi-line]');
      var white = oi.querySelector('[data-oi-white]'), barT = oi.querySelector('[data-oi-bar-t]'), barB = oi.querySelector('[data-oi-bar-b]');
      var bars = oi.querySelectorAll('.oi__bar');
      var hi = oi.querySelector('[data-oi-hi]'), fig = oi.querySelector('[data-oi-figure]');
      var w1 = oi.querySelector('[data-oi-w1]'), w2 = oi.querySelector('[data-oi-w2]');
      var nameEl = oi.querySelector('[data-oi-name]'), chef = oi.querySelector('[data-oi-chef]'), dc = oi.querySelector('[data-oi-dc]');
      var chefL = oi.querySelectorAll('[data-oi-chef] .oi__mask > span'), mw = oi.querySelectorAll('[data-oi-mw]'), dots = oi.querySelectorAll('[data-oi-dot]');
      var OUTE = 'cubic-bezier(.22,1,.36,1)', INE = 'cubic-bezier(.64,0,.78,0)', C = 'translate(-50%, -50%) ';
      var small = window.innerWidth < 900, finished = false, anims = [], timers = [];
      var EXP = 'cubic-bezier(.16,1,.3,1)', INOUT = 'cubic-bezier(.76,0,.24,1)';
      function a(el, k, o) { if (!el.animate) return; var x = el.animate(k, Object.assign({ fill: 'both', easing: EXP }, o)); anims.push(x); return x; }
      function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
      function end() { if (finished) return; finished = true; root.classList.remove('oi-on'); setTimeout(function () { oi.remove(); }, 50); }

      // last step: the whole black-and-white screen dissolves (a touch of zoom) and the site is there;
      // the hero starts under it
      function exit() {
        if (exiting) return; exiting = true;
        oi.classList.add('is-leaving');
        a(oi, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.04)' }], { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
        root.classList.remove('oi-on');
        done();
        setTimeout(end, 800);
      }
      var exiting = false;

      // ---- loading counter + image shuffle ----
      var frame = oi.querySelector('[data-ol-frame]'), num = oi.querySelector('[data-ol-num]');
      var bar = oi.querySelector('[data-ol-bar]');
      var imgs = [].slice.call(oi.querySelectorAll('[data-ol-img]')), N = imgs.length;
      var DUR = 4800, raf = 0, shown = -1, busyImg = false, queued = -1;
      // an even, steady count (each quarter takes the same time, so every image gets the same stage time),
      // softened only at the very start and end
      function curve(u) { return u; }
      function ease(u) { return u * 0.9 + 0.1 * (u * u * (3 - 2 * u)); }
      // only one image at a time: the old one fades + drifts out, THEN the next fades + settles in
      function show(i) {
        if (i === shown) return;
        if (busyImg) { queued = i; return; }
        busyImg = true;
        var old = shown >= 0 ? imgs[shown] : null, neu = imgs[i]; shown = i;
        function inNext() {
          a(neu, [{ opacity: 0, transform: 'scale(1.07)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' })
            .onfinish = function () { busyImg = false; if (queued >= 0 && queued !== shown) { var q = queued; queued = -1; show(q); } };
        }
        if (old) a(old, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 220, easing: 'cubic-bezier(.55,0,.75,.2)', fill: 'forwards' }).onfinish = inNext;
        else inNext();
      }
      var go = function () {
        a(frame, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 700, easing: EXP });
        var t0 = performance.now();
        (function tick(now) {
          var u = Math.min(1, (now - t0) / DUR), p = Math.round(curve(ease(u)) * 100);
          num.textContent = p;
          if (bar) bar.style.transform = 'scaleX(' + (curve(ease(u))).toFixed(4) + ')';
          // 0–24 → image 1, 25–49 → 2, 50–74 → 3, 75–100 → 4: the images move with the percentage
          show(Math.min(N - 1, Math.floor(p / (100 / N))));
          if (u < 1) raf = requestAnimationFrame(tick);
          else later(function () {
            // hold 100 % until the last image has fully settled, then the usual exit into the site
            (function wait() { if (busyImg) return later(wait, 60); later(exit, 420); })();
          }, 0);
        })(t0);
      };
      var started = false, start = function () { if (!started) { started = true; go(); } };
      // preload + decode all four images (and the serif) before the counter starts, so nothing pops in late
      var decoded = Promise.all(imgs.map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
      var fontsOk = document.fonts && document.fonts.load ? document.fonts.load('400 200px Instrument') : Promise.resolve();
      Promise.all([decoded, fontsOk]).then(start, start);
      later(start, 2500);
      oi.addEventListener('click', function () {
        cancelAnimationFrame(raf);
        timers.forEach(clearTimeout);
        anims.forEach(function (x) { try { x.finish(); } catch (e) {} });
        exit();
      });
    });
  }

  if (document.querySelector('[data-oi]')) {
    runOmarIntro().then(function () { startHero(); heroDone(); });
  } else if (intro && root.classList.contains('intro-on')) {
    runIntro().catch(function () { root.classList.remove('intro-on'); if (intro.parentNode) intro.remove(); startHero(); heroDone(); });
  } else {
    if (intro) intro.remove();
    startHero(); heroDone();
  }
  heroReady.then(function () {
    var k = location.hash.slice(1);
    if (/^(creator|barca|gym|ads)$/.test(k)) openByKey(k);
  });
})();
