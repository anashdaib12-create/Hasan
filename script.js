/* =========================================================
   YOUR CONTACT DETAILS — fill these in (nothing is invented here)
   ---------------------------------------------------------
   formEndpoint : your Formspree form URL, e.g. 'https://formspree.io/f/abcdwxyz'
                  (create a free form at formspree.io → it gives you this URL).
                  While it is empty, the form will NOT pretend to send anything.
   email        : e.g. 'hello@yourdomain.com'
   instagram    : full profile URL, e.g. 'https://instagram.com/yourname'
   youtube      : full channel URL, e.g. 'https://www.youtube.com/@yourchannel'
   tiktok       : full profile URL
   phone        : number with country code, e.g. '+962791234567' (opens the phone app)
   whatsapp     : number with country code, digits only, e.g. '4915112345678'
   Empty values show as "soon" and are not clickable.
   ========================================================= */
var CONTACT = {
  formEndpoint: '',
  email: '',
  whatsapp: '962770069508',
  phone: '',
  instagram: 'https://www.instagram.com/omar_alghazawiii/',
  tiktok: '',
  snapchat: ''
};

/* =========================================================
   Sanad — Website · Hero interactions
   Vanilla JS, no libraries.
   ========================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* =========================================================
     0. LANGUAGE — one global state for the whole site
     ---------------------------------------------------------
     LANG is 'en' or 'ar'. Static texts carry data-i18n /
     data-i18n-html / data-i18n-attr; their English stays in
     the HTML, Arabic comes from i18n.js. Parts built by this
     script listen for the 'langchange' event and re-render.
     ========================================================= */
  var DICT = window.I18N || { en: {}, ar: {} };
  var LANG = root.lang === 'ar' ? 'ar' : 'en';
  function isAr() { return LANG === 'ar'; }
  // t('key', { name: 'x' }) → text in the current language
  function t(key, vars) {
    var d = DICT[LANG] || {};
    var str = (d[key] !== undefined) ? d[key] : (DICT.en[key] !== undefined ? DICT.en[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { str = str.split('{' + k + '}').join(vars[k]); });
    return str;
  }
  function applyStatic() {
    var ar = isAr(), A = DICT.ar || {};
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      if (el.__en === undefined) el.__en = el.textContent;
      var k = el.getAttribute('data-i18n');
      el.textContent = ar && A[k] !== undefined ? A[k] : el.__en;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-html]'), function (el) {
      if (el.__enHtml === undefined) el.__enHtml = el.innerHTML;
      var k = el.getAttribute('data-i18n-html');
      el.innerHTML = ar && A[k] !== undefined ? A[k] : el.__enHtml;      // trusted strings from i18n.js only
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-attr]'), function (el) {
      el.__enAttr = el.__enAttr || {};
      el.getAttribute('data-i18n-attr').split(',').forEach(function (pair) {
        var bits = pair.split(':'), attr = bits[0].trim(), k = bits[1].trim();
        if (el.__enAttr[attr] === undefined) el.__enAttr[attr] = el.getAttribute(attr) || '';
        el.setAttribute(attr, ar && A[k] !== undefined ? A[k] : el.__enAttr[attr]);
      });
    });
    // labels drawn by CSS on touch screens
    Array.prototype.forEach.call(document.querySelectorAll('.door__enter'), function (el) { el.setAttribute('data-touch', t('touch.enter')); });
    Array.prototype.forEach.call(document.querySelectorAll('.room__hint'), function (el) { el.setAttribute('data-touch', t('touch.return')); });
    var lf = document.querySelector('[data-lang-field]'); if (lf) lf.value = LANG;
  }
  // keep whatever the visitor is looking at in the same place while the layout flips
  function viewAnchor() {
    var x = window.innerWidth / 2, y = window.innerHeight * 0.42;
    var el = document.elementFromPoint(x, y);
    var box = el && el.closest && el.closest('.milestone, .door, .field, .closing__card, .doors-head, .hero, section, main');
    if (!box) return null;
    return { el: box, top: box.getBoundingClientRect().top };
  }
  function setLang(lang, animate) {
    if (lang !== 'ar') lang = 'en';
    if (lang === LANG && root.getAttribute('dir') === (lang === 'ar' ? 'rtl' : 'ltr')) return;
    var swap = function () {
      var anchor = viewAnchor();
      LANG = lang;
      root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
      try { localStorage.setItem('sanad-lang', lang); } catch (e) {}
      applyStatic();
      document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: lang } }));
      if (anchor && anchor.el.isConnected) {                // restore the exact position, no jump
        var diff = anchor.el.getBoundingClientRect().top - anchor.top;
        if (Math.abs(diff) > 1) window.scrollTo(0, window.scrollY + diff);
      }
      window.dispatchEvent(new Event('scroll'));
    };
    if (!animate || reduceMotion.matches) { swap(); return; }
    root.classList.add('lang-fading');                      // soft fade, never a blank flash
    setTimeout(function () {
      swap();
      requestAnimationFrame(function () { root.classList.remove('lang-fading'); });
    }, 300);
  }
  // first paint: put the saved language in place
  applyStatic();
  root.classList.remove('lang-loading');

  /* ---------- 1. Entrance ---------- */
  function startEntrance() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.add('is-loaded'); });
    });
  }
  // Wait for fonts (max 600ms) so text doesn't reflow mid-animation
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 600); })]).then(startEntrance);

  /* ---------- 2. Local time — the VISITOR's own time ----------
     No time zone is given, so the browser uses the visitor's device time zone:
     someone in Germany sees German time, someone in Jordan sees Jordan's time.
     It updates exactly when the minute changes, then every minute. */
  var timeEl = document.querySelector('[data-clock-time]');
  var dateEl = document.querySelector('[data-clock-date]');

  function updateClock() {
    var now = new Date();
    try {
      var loc = isAr() ? 'ar-u-nu-latn' : 'en-GB';
      timeEl.textContent = new Intl.DateTimeFormat(loc, { hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
      dateEl.textContent = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    } catch (e) {
      timeEl.textContent = now.toTimeString().slice(0, 5);
    }
  }
  // run fn now, then on every new minute
  function everyMinute(fn) {
    fn();
    setTimeout(function () { fn(); setInterval(fn, 60000); }, 60000 - (Date.now() % 60000) + 50);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) fn(); });   // fresh after the tab sleeps
  }
  if (timeEl) {
    everyMinute(updateClock);
    document.addEventListener('langchange', updateClock);
  }

  /* ---------- 3. Pull cord — one cord, two jobs depending on where you are ----------
     • In the HERO: it is the LIGHT cord. Pull down and the background dims
       continuously with the pull distance; move back up and it returns. Let go
       and the cord springs back; the light stays. The next pull goes the other way.
     • Everywhere else (doors, timeline, closing, contact page): it is the
       LANGUAGE cord. Pull DOWN past the threshold → Arabic (RTL), the cord stays
       latched a little lower; pull UP past the threshold → English.
     A plain click does nothing. Only the weight is draggable. */
  var cord = document.querySelector('[data-cord]');
  var weight = cord && cord.querySelector('.cord__weight');
  var cordLine = cord && cord.querySelector('.cord__line');
  var cordShadow = cord && cord.querySelector('.cord__shadow');

  if (cord && weight && cordLine) {
    var THRESHOLD = 78;            // px of pull needed to switch
    var LATCH = 56;                // in Arabic the cord rests this much lower
    var MAX_PULL = 210;
    var off = { x: 0, y: 0 }, vel = { x: 0, y: 0 };
    var pull = null;               // { id, sx, sy, from, fired }
    var loop = null, audio = null;
    var heroEl = document.querySelector('.hero');
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    var PULL_RANGE = 170;          // light: pull distance for a full light → dark change
    // the cord is the light cord while the hero fills the top of the screen
    function inHero() {
      if (!heroEl) return false;
      return heroEl.getBoundingClientRect().bottom > window.innerHeight * 0.45;
    }
    function getLevel() { var v = parseFloat(getComputedStyle(root).getPropertyValue('--t')); return v >= 0 && v <= 1 ? v : 1; }
    function mixChannel(a, b, k) { return Math.round(a + (b - a) * k); }
    function setLevel(v) {
      v = Math.max(0, Math.min(1, v));
      root.style.setProperty('--t', v.toFixed(4));
      root.setAttribute('data-theme', v > 0.5 ? 'light' : 'dark');
      if (metaTheme) metaTheme.setAttribute('content', 'rgb(' + mixChannel(14, 239, v) + ',' + mixChannel(14, 235, v) + ',' + mixChannel(13, 227, v) + ')');
    }
    function saveLevel() { try { localStorage.setItem('sanad-light-level', getLevel().toFixed(3)); } catch (e) {} }

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function geom() {
      var cs = getComputedStyle(cord);
      return { ax: cord.clientWidth / 2, ay: parseFloat(cs.getPropertyValue('--anchor')) || 0, base: parseFloat(cs.getPropertyValue('--rest')) || 118 };
    }
    function restFor(lang) { return geom().base + (lang === 'ar' ? LATCH : 0); }
    function syncAria() {
      if (inHero()) {
        weight.setAttribute('role', 'slider');
        weight.removeAttribute('aria-checked');
        weight.setAttribute('aria-valuemin', '0'); weight.setAttribute('aria-valuemax', '100');
        weight.setAttribute('aria-valuenow', String(Math.round(getLevel() * 100)));
        weight.setAttribute('aria-label', t('cord.light'));
      } else {
        weight.setAttribute('role', 'switch');
        ['aria-valuemin', 'aria-valuemax', 'aria-valuenow'].forEach(function (a) { weight.removeAttribute(a); });
        weight.setAttribute('aria-checked', isAr() ? 'true' : 'false');
        weight.setAttribute('aria-label', isAr() ? t('cord.toEn') : t('cord.toAr'));
      }
    }

    function draw() {
      var g = geom(), rest = restFor(LANG);
      var ex = g.ax + off.x, ey = g.ay + rest + off.y;
      var cx = g.ax + off.x * 0.35 - vel.x * 1.6, cy = g.ay + (rest + off.y) * 0.55;
      var d = 'M' + g.ax + ' ' + (g.ay - 2) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
      cordLine.setAttribute('d', d);
      if (cordShadow) cordShadow.setAttribute('d', d);
      var tilt = clamp(Math.atan2(off.x, rest + off.y) * -57.3, -25, 25);
      weight.style.transform = 'translate3d(' + ex.toFixed(1) + 'px,' + ey.toFixed(1) + 'px,0) rotate(' + tilt.toFixed(1) + 'deg)';
    }
    function physics() {
      if (pull) { loop = null; return; }
      var k = 0.14, damp = 0.78;
      vel.x = (vel.x - off.x * k) * damp;
      vel.y = (vel.y - off.y * k) * damp;
      off.x += vel.x; off.y += vel.y;
      draw();
      if (Math.abs(off.x) + Math.abs(off.y) + Math.abs(vel.x) + Math.abs(vel.y) > 0.08) loop = requestAnimationFrame(physics);
      else { off.x = off.y = vel.x = vel.y = 0; draw(); loop = null; }
    }
    function startPhysics() { if (!loop) loop = requestAnimationFrame(physics); }

    // a very soft mechanical "click" (made in the browser, no audio file)
    function clickSound() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audio = audio || new AC();
        var len = Math.floor(audio.sampleRate * 0.03), buf = audio.createBuffer(1, len, audio.sampleRate), ch = buf.getChannelData(0);
        for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
        var src = audio.createBufferSource(), filt = audio.createBiquadFilter(), gain = audio.createGain();
        filt.type = 'bandpass'; filt.frequency.value = 2200; gain.gain.value = 0.08;
        src.buffer = buf; src.connect(filt); filt.connect(gain); gain.connect(audio.destination); src.start();
      } catch (e) {}
    }
    function fire(toLang) {
      cord.classList.add('is-switching');                  // glow on the weight
      setTimeout(function () { cord.classList.remove('is-switching'); }, 1100);
      clickSound();
      setLang(toLang, true);
    }

    weight.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      if (loop) { cancelAnimationFrame(loop); loop = null; }
      var lvl = getLevel();
      pull = { id: e.pointerId, sx: e.clientX - off.x, sy: e.clientY - off.y, from: LANG, fired: false, base: restFor(LANG),
               mode: inHero() ? 'light' : 'lang', startLevel: lvl, dir: lvl >= 0.5 ? -1 : 1 };
      try { weight.setPointerCapture(e.pointerId); } catch (err) {}
      cord.classList.add('is-pulling', 'is-used');
    });
    weight.addEventListener('pointermove', function (e) {
      if (!pull || e.pointerId !== pull.id) return;
      e.preventDefault();
      var dy = e.clientY - pull.sy, dx = e.clientX - pull.sx, y;
      if (pull.mode === 'light') {       // HERO: light follows the pull distance, both ways
        y = dy < 0 ? dy * 0.25 : (dy > 230 ? 230 + (dy - 230) * 0.15 : dy);
        y = Math.max(-24, y);
        setLevel(pull.startLevel + pull.dir * clamp(dy, 0, PULL_RANGE) / PULL_RANGE);
      } else if (pull.from === 'en') {   // English: pull DOWN
        y = dy < 0 ? dy * 0.25 : (dy <= THRESHOLD ? dy : THRESHOLD + (dy - THRESHOLD) * 0.35);
        y = clamp(y, -20, MAX_PULL);
        if (!pull.fired && dy >= THRESHOLD) { pull.fired = true; fire('ar'); }
      } else {                           // Arabic: pull UP
        y = dy > 0 ? dy * 0.25 : (-dy <= THRESHOLD ? dy : -THRESHOLD + (dy + THRESHOLD) * 0.35);
        y = clamp(y, -(pull.base - 34), 40);
        if (!pull.fired && dy <= -THRESHOLD) { pull.fired = true; fire('en'); }
      }
      var x = clamp(dx * 0.55, -55, 55);
      vel.x = x - off.x;
      // keep the weight under the finger even after the resting length changes
      var newOff = pull.base + y - restFor(LANG);
      vel.y = newOff - off.y;
      off.x = x; off.y = newOff;
      draw();
    });
    function release(e) {
      if (!pull || e.pointerId !== pull.id) return;
      try { weight.releasePointerCapture(e.pointerId); } catch (err) {}
      if (pull.mode === 'light') { saveLevel(); syncAria(); }
      pull = null;
      cord.classList.remove('is-pulling');
      startPhysics();                    // springs back to its (new) resting length
    }
    weight.addEventListener('pointerup', release);
    weight.addEventListener('pointercancel', release);
    weight.addEventListener('lostpointercapture', function (e) { if (pull) release(e); });
    weight.addEventListener('touchmove', function (e) { if (pull) e.preventDefault(); }, { passive: false });

    // keyboard (accessibility): in the hero ↓/↑ dim / brighten; elsewhere ↓ Arabic, ↑ English
    weight.addEventListener('keydown', function (e) {
      if (inHero()) {
        var stepSize = e.shiftKey ? 0.2 : 0.05, v = null;
        if (e.key === 'ArrowDown' || e.key === 'PageDown') v = getLevel() - stepSize;
        else if (e.key === 'ArrowUp' || e.key === 'PageUp') v = getLevel() + stepSize;
        if (v === null) return;
        e.preventDefault(); cord.classList.add('is-used');
        setLevel(v); saveLevel(); syncAria(); vel.y += 6; startPhysics();
        return;
      }
      var to = null;
      if ((e.key === 'ArrowDown' || e.key === 'PageDown') && !isAr()) to = 'ar';
      else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && isAr()) to = 'en';
      else if (e.key === 'Enter' || e.key === ' ') to = isAr() ? 'en' : 'ar';
      if (!to) return;
      e.preventDefault();
      cord.classList.add('is-used');
      off.y = to === 'ar' ? -LATCH + 30 : LATCH - 30; vel.y = 0;
      fire(to); startPhysics();
    });

    // an occasional gentle sway until it has been pulled once
    if (!reduceMotion.matches) {
      var swayTimer = setInterval(function () {
        if (cord.classList.contains('is-used')) { clearInterval(swayTimer); return; }
        if (!pull && !document.documentElement.classList.contains('doors-scene')) { vel.x += 2.2; vel.y += 1.2; startPhysics(); }
      }, 4200);
    }

    document.addEventListener('langchange', function () { syncAria(); if (!pull) startPhysics(); });
    window.addEventListener('scroll', function () { if (!pull) syncAria(); }, { passive: true });
    window.addEventListener('resize', draw);
    syncAria();
    draw();
  }

  /* ---------- 4. Mobile menu ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');

  function closeMenu() {
    if (!nav) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('menu-open', open);
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    window.matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) closeMenu(); });
  }

  /* ---------- 5. Notebook: one paper sheet per skill, flipping over the rings ----------
     It used to stop because it paused itself (on hover, on hidden tab, or when an
     observer thought it was off-screen) and then never resumed in some viewers.
     Now one clock drives it and nothing can pause it: every 250 ms it checks
     whether the current page has been shown long enough, and flips it. */
  var sheetList = document.querySelector('[data-skills]');

  if (sheetList) {
    var sheets = Array.prototype.slice.call(sheetList.children);
    var current = 0;
    var HOLD = 2400;                                   // time each page stays
    var FLIP = reduceMotion.matches ? 350 : 900;       // flip duration (matches CSS)
    var flipping = false;
    var shownAt = Date.now() + 200;                    // first flip ≈ 2.6 s after load
    sheetList.style.setProperty('--flip', FLIP + 'ms');

    function setStates() {
      sheets.forEach(function (el, i) {
        el.classList.remove('is-flipping', 'is-revealing');
        el.classList.toggle('is-current', i === current);
        el.classList.toggle('is-next', i === (current + 1) % sheets.length);
      });
    }
    function flip() {
      flipping = true;
      var top = sheets[current];
      var next = sheets[(current + 1) % sheets.length];
      next.classList.add('is-next', 'is-revealing');
      top.classList.add('is-flipping');
      setTimeout(function () {
        current = (current + 1) % sheets.length;
        setStates();
        shownAt = Date.now();                        // the auto timer restarts after every flip
        flipping = false;
        if (queued) { queued = false; flip(); }
      }, FLIP + 30);
    }

    setStates();
    setInterval(function () {
      if (document.documentElement.classList.contains('doors-scene')) { shownAt = Date.now(); return; }   // a room covers the page: rest
      if (!flipping && !queued && Date.now() - shownAt >= HOLD) flip();
    }, 250);

    // Manual: tap / click the paper (or press Enter/Space) to turn to the next page.
    // A tap during a flip is queued, so quick taps still feel responsive.
    var queued = false;
    function manualFlip() {
      if (flipping) { queued = true; return; }
      flip();
    }
    var card = sheetList.closest('.skill-card');
    if (card) {
      card.addEventListener('click', manualFlip);        // fires on a tap, not on a scroll
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); manualFlip(); }
      });
    }
  }

  /* ---------- 6. Subtle portrait parallax (mouse only) ---------- */
  var portrait = document.querySelector('[data-parallax]');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  if (portrait && finePointer.matches && !reduceMotion.matches) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function loop() {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      portrait.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0)';
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) raf = requestAnimationFrame(loop);
      else raf = null;
    }
    window.addEventListener('pointermove', function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * -8;
      ty = (e.clientY / window.innerHeight - 0.5) * -5;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
  }

  /* ---------- 7. Paint the colour back with a soft brush ----------
     Two layers of the same photo: the <img> (black & white, CSS filter) and a
     <canvas> on top that shows the original colours ONLY where a soft brush has
     painted a mask. The mouse (just moving) or a finger (touch + drag) is the brush.
     Painted areas stay coloured during the gesture and fade back to B&W when the
     mouse leaves the photo or the finger is lifted. The canvas draws the colours
     from a second, colour copy of the same cut-out (data-colour), pixel-aligned with it
     and loaded only after the page has loaded. A finger paints only when it lands on
     Sanad himself; on the transparent space around him the page scrolls normally. */
  var paintFrame = document.querySelector('[data-paint]');
  var paintImg = paintFrame && paintFrame.querySelector('.portrait__img');
  var paintCanvas = paintFrame && paintFrame.querySelector('.portrait__paint');

  if (paintFrame && paintImg && paintCanvas && paintCanvas.getContext) {
    var pctx = paintCanvas.getContext('2d');
    var mask = document.createElement('canvas');           // painted area (alpha only)
    var mctx = mask.getContext('2d');
    var dpr = 1, cw = 0, ch = 0, brush = 50;
    var last = null, dirty = false, painting = false, fadeTimer = null, frameReq = null;

    // the colour layer: same size and crop as the black & white photo
    var colourImg = null, colourReady = false;
    function loadColour() {
      if (colourImg || !paintImg.getAttribute('data-colour')) return;
      colourImg = new Image();
      colourImg.decoding = 'async';
      colourImg.onload = function () { colourReady = true; dirty = true; schedule(); };
      colourImg.src = paintImg.getAttribute('data-colour');
    }
    if (document.readyState === 'complete') setTimeout(loadColour, 400);
    else window.addEventListener('load', function () { setTimeout(loadColour, 400); });

    // where is Sanad? a small transparency map of the cut-out (built once)
    var hitMap = null, hitW = 0, hitH = 0;
    function buildHitMap() {
      try {
        hitW = 96; hitH = Math.round(96 * paintImg.naturalHeight / paintImg.naturalWidth);
        var c = document.createElement('canvas'); c.width = hitW; c.height = hitH;
        var x = c.getContext('2d'); x.drawImage(paintImg, 0, 0, hitW, hitH);
        var d = x.getImageData(0, 0, hitW, hitH).data;
        hitMap = new Uint8Array(hitW * hitH);
        for (var i = 0; i < hitMap.length; i++) hitMap[i] = d[i * 4 + 3];
      } catch (err) { hitMap = null; }                           // unreadable → old behaviour (whole frame paints)
    }
    function onFigure(clientX, clientY) {
      if (!hitMap) return true;
      var r = paintFrame.getBoundingClientRect();
      var cx = Math.floor((clientX - r.left) / r.width * hitW), cy = Math.floor((clientY - r.top) / r.height * hitH);
      for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {      // a little margin around the outline
        var px = cx + ox, py = cy + oy;
        if (px >= 0 && py >= 0 && px < hitW && py < hitH && hitMap[py * hitW + px] > 40) return true;
      }
      return false;
    }

    function sizeCanvas() {
      var r = paintFrame.getBoundingClientRect();
      if (!r.width) return;
      // high-DPI, but capped so big phones stay smooth
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var px = r.width * r.height * dpr * dpr;
      if (px > 3.2e6) dpr = Math.sqrt(3.2e6 / (r.width * r.height));
      var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (w === cw && h === ch) return;
      cw = w; ch = h;
      paintCanvas.width = mask.width = cw;
      paintCanvas.height = mask.height = ch;
      brush = Math.max(26, Math.min(64, r.width * 0.11)) * dpr;   // medium soft brush
      dirty = true; schedule();
    }

    // one soft, feathered dab (no hard edge)
    function dab(x, y) {
      var g = mctx.createRadialGradient(x, y, 0, x, y, brush);
      g.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
      g.addColorStop(0.45, 'rgba(0, 0, 0, 0.35)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      mctx.fillStyle = g;
      mctx.beginPath(); mctx.arc(x, y, brush, 0, Math.PI * 2); mctx.fill();
    }
    // continuous stroke: fill the gap between two pointer positions with dabs
    function strokeTo(x, y) {
      if (!last) { dab(x, y); last = { x: x, y: y }; return; }
      var dx = x - last.x, dy = y - last.y, dist = Math.sqrt(dx * dx + dy * dy);
      var stepLen = brush * 0.22, n = Math.max(1, Math.ceil(dist / stepLen));
      for (var i = 1; i <= n; i++) dab(last.x + dx * i / n, last.y + dy * i / n);
      last = { x: x, y: y };
    }
    function render() {
      frameReq = null;
      if (!dirty) return;
      dirty = false;
      pctx.globalCompositeOperation = 'source-over';
      pctx.clearRect(0, 0, cw, ch);
      if (!colourReady) { loadColour(); return; }
      pctx.drawImage(colourImg, 0, 0, cw, ch);              // original colours (aligned colour copy)
      pctx.globalCompositeOperation = 'destination-in';     // keep them only where painted
      pctx.drawImage(mask, 0, 0);
      pctx.globalCompositeOperation = 'source-over';
    }
    function schedule() { if (!frameReq) frameReq = requestAnimationFrame(render); }

    function toLocal(e) {
      var r = paintFrame.getBoundingClientRect();
      return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr };
    }
    function paintEvent(e) {
      var list = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      if (!list.length) list = [e];
      for (var i = 0; i < list.length; i++) { var p = toLocal(list[i]); strokeTo(p.x, p.y); }
      dirty = true; schedule();
    }
    function beginStroke(e) {
      clearTimeout(fadeTimer);
      paintCanvas.classList.remove('is-fading');            // painting again cancels a running fade
      painting = true; last = null;
      sizeCanvas();
      paintEvent(e);
    }
    function endStroke() {
      if (!painting) return;
      painting = false; last = null;
      paintCanvas.classList.add('is-fading');               // smooth fade back to black & white
      clearTimeout(fadeTimer);
      fadeTimer = setTimeout(function () {
        mctx.clearRect(0, 0, cw, ch);
        dirty = true; render();
        paintCanvas.classList.remove('is-fading');
      }, 720);
    }

    // mouse: the brush follows the pointer by POSITION over the photo, so things lying on top of
    // its edges (the cord, the "Scroll" link) neither stop nor break the stroke
    var overPhoto = false;
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = paintFrame.getBoundingClientRect(), box = paintFrame.parentNode.getBoundingClientRect();
      var inside = e.clientX >= Math.max(r.left, box.left) && e.clientX <= Math.min(r.right, box.right) &&
                   e.clientY >= Math.max(r.top, box.top) && e.clientY <= Math.min(r.bottom, box.bottom);
      if (inside) { if (!painting) beginStroke(e); else paintEvent(e); overPhoto = true; }
      else if (overPhoto) { overPhoto = false; endStroke(); }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && overPhoto) { overPhoto = false; endStroke(); } });
    paintFrame.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' && painting) { e.preventDefault(); paintEvent(e); }
    });
    paintFrame.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      if (!onFigure(e.clientX, e.clientY)) return;          // empty space beside him: let the page scroll
      e.preventDefault();
      try { paintFrame.setPointerCapture(e.pointerId); } catch (err) {}
      beginStroke(e);
    });
    function touchEnd(e) {
      if (e.pointerType === 'mouse') return;
      try { paintFrame.releasePointerCapture(e.pointerId); } catch (err) {}
      endStroke();
    }
    paintFrame.addEventListener('pointerup', touchEnd);
    paintFrame.addEventListener('pointercancel', touchEnd);
    // a finger on Sanad paints (no scrolling); a finger on the transparent space scrolls the page
    paintFrame.addEventListener('touchstart', function (e) {
      var t0 = e.touches[0];
      if (e.touches.length === 1 && t0 && onFigure(t0.clientX, t0.clientY)) e.preventDefault();
    }, { passive: false });
    paintFrame.addEventListener('touchmove', function (e) { if (painting) e.preventDefault(); }, { passive: false });
    paintFrame.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('blur', endStroke);

    window.addEventListener('resize', sizeCanvas);
    if (paintImg.complete && paintImg.naturalWidth) { sizeCanvas(); buildHitMap(); }
    else paintImg.addEventListener('load', function () { sizeCanvas(); buildHitMap(); });
    sizeCanvas();
  }

  (function () {   // own scope: nothing here can clash with the hero code above
  /* =========================================================
     9. SECTION 02 — The four doors
     Hover (mouse) or tap (finger) selects a door: it lights up,
     the others dim, and its details appear on the opposite side.
     Click / second tap opens it:
       A. the lever is pressed down          (~260 ms)
       B. the door swings in on its hinges   (~1000 ms)
       C. the camera moves in and through    (~600 + 1100 ms)
       D. the room behind the door appears   (~700 ms)
     ========================================================= */
  var DOORS = {
    creator: {
      num: '02', title: 'Content', color: '#686868', roomBg: '#070707',
      quote: '“What started with study videos became a dream I kept building.”',
      intro: '',
      points: [
        'I started creating content in 2024.',
        'The support I got from people, and seeing what I could produce, pushed me to keep going.',
        'I kept chasing that dream, video after video.',
        'Today, nearly a quarter of a million people follow my content.'
      ]
    },
    barca: {
      num: '01', title: 'Football', color: '#686868', roomBg: '#070707',
      quote: '“Football is my passion. Before I was a creator, I wanted to be a player.”',
      intro: '',
      points: [
        'I have loved football for as long as I can remember.',
        'It is my passion and my ambition.',
        'Before I became a content creator, my dream was to become a football player.',
        'I still play, and the pitch is still where I feel most at home.'
      ]
    },
    gym: { num: '', title: '', color: '#686868', roomBg: '#070707', quote: '', intro: '', points: [] },
    ads: {
      num: '03', title: 'Advertisements', color: '#686868', roomBg: '#070707',
      quote: '“These are the results of my campaigns.”',
      intro: '',
      points: ['The Sandwich Box — 2M views', 'TRS — 286K views', 'Numero — 183K views', 'Mazaya — 148K views']
    }
  };;

  /* Your projects go here. Each item: { title, text, image, link }
     image = path inside images/ (e.g. 'images/projects/site-1.jpg'), link is optional.
     While a list is empty, the room shows elegant empty slots. */
  var PROJECTS = { creator: [], barca: [], gym: [], ads: [] };

  /* =========================================================
     DOOR 03 — ADS: one entry per advertisement, in display order.
     Only real data. Any field you leave out is not shown.
     { brand: 'Brand', type: 'Restaurant', typeAr: 'مطعم',
       views: 850000, approx: true,          // exact number of views; approx → shown with "≈"
       cover: 'images/ads/<id>',             // <id>-600.webp and <id>-900.webp (3:4)
       video: 'media/ads/<id>.mp4' }
     ========================================================= */
  var CAMPAIGNS = [   // most views first
    { id: 'tsb',    brand: 'The Sandwich Box', views: 2000000 },
    { id: 'trs',    brand: 'TRS',              views: 286000 },
    { id: 'numero', brand: 'Numero',           views: 183000 },
    { id: 'mazaya', brand: 'Mazaya',           views: 148000 }
  ];
  CAMPAIGNS.forEach(function (c) {
    if (!c.cover) c.cover = 'images/ads/' + c.id;
    if (!c.video) c.video = 'media/ads/' + c.id + '.mp4';
    if (!c.logo) c.logo = 'images/ads/' + c.id + '-logo.webp';
  });

  /* Sanad's site has no YouTube door; this stays empty so the shared code has nothing to show */
  var YOUTUBE = { channel: '', stats: [], series: [], videos: [] };;

  // Content Creator: Sanad's real short videos (poster = a frame of the same video)
  var REEL_CATS = ['all'];   // no category tabs on Omar's site
  var REELS_BY = {
    creator: [
      { cat: '', id: 'c1', dur: '0:15' },
      { cat: '', id: 'c3', dur: '0:47' },
      { cat: '', id: 'c4', dur: '0:11' },
      { cat: '', id: 'c2', dur: '0:26' },
      { cat: '', id: 'c5', dur: '0:15' }
    ],
    barca: [
      { cat: '', id: 'f1', dur: '0:14' },
      { cat: '', id: 'f2', dur: '0:21' },
      { cat: '', id: 'f3', dur: '0:39' },
      { cat: '', id: 'f4', dur: '0:39' }
    ],
    gym: []
  };
  Object.keys(REELS_BY).forEach(function (k) {
    REELS_BY[k].forEach(function (r) { r.src = 'media/reels/' + r.id + '.mp4'; r.poster = 'images/reels/' + r.id + '-540.webp'; r.poster360 = 'images/reels/' + r.id + '-360.webp'; });
  });
  var REELS = REELS_BY.creator, reelDoor = 'creator';
  // background photos (cross-fading behind the room); pos keeps the faces in view when a photo is cropped
  var BG_SETS = {
    creator: [ { n: 3, pos: '50% 35%' }, { n: 1, pos: '40% 25%' }, { n: 2, pos: '40% 30%' }, { n: 4, pos: '30% 45%' }, { n: 5, pos: '55% 30%' } ],
    barca:   [ { n: 1, pos: '60% 50%' }, { n: 2, pos: '50% 50%' }, { n: 3, pos: '50% 50%' }, { n: 4, pos: '50% 50%' } ]
  };
  var BG_DIR = { creator: 'images/creator/omar-', barca: 'images/football/fb-' };
  var bgKey = 'creator', CREATOR_BG = BG_SETS.creator;
  var reelCat = 'all';

  // Chef: the background sequence (short real cooking clips, in this order, then again from the first)
  var CHEF_BG = [1, 2, 3, 4].map(function (n) { return { src: 'media/chef/bg-' + n + '.mp4', poster: 'images/chef/bg-' + n + '.webp' }; });
  // Chef: the cooking videos ("Made With Passion")
  var CHEF_VIDEOS = [
    { id: 'burger',     dur: '1:00' },
    { id: 'cinnabon',   dur: '0:42' },
    { id: 'cookie',     dur: '0:38' },
    { id: 'strawberry', dur: '0:48' }
  ];
  CHEF_VIDEOS.forEach(function (v) { v.src = 'media/chef/' + v.id + '.mp4'; v.poster = 'images/chef/' + v.id + '-540.webp'; v.poster360 = 'images/chef/' + v.id + '-360.webp'; });;

  var stage = document.querySelector('[data-doors]');
  if (stage) {
    var camera = stage.querySelector('[data-camera]');
    var info = stage.querySelector('.door-info');
    var veil = stage.querySelector('.doors-veil');
    // The veil used to live inside the doors section, which clips its content (overflow: hidden).
    // For doors 03–04 the page is scrolled lower, so part of the screen is outside the section
    // and the veil could not cover it. It now sits on <body> as a fixed, full-screen layer.
    document.body.appendChild(veil);

    var doorEls = Array.prototype.slice.call(stage.querySelectorAll('.door'));
    var room = document.querySelector('[data-room]');
    var section = stage.closest('.doors-section');
    var activeKey = null, busy = false, openDoor = null, pinned = false;

    // Safety net: a scene (enter or leave) can never hold the page for more than 15 s.
    // If something interrupts it (a tab switch mid-transition, an error), the page is put
    // back into its normal state instead of staying dark or locked.
    var watchdog = 0;
    function armWatchdog() { clearTimeout(watchdog); watchdog = setTimeout(recover, 15000); }
    function disarmWatchdog() { clearTimeout(watchdog); }
    function recover() {
      try { stopBg(); stopChefBg(); stopFilms(null); } catch (e) {}
      room.hidden = true; room.classList.remove('is-in', 'is-out', 'is-ready');
      stage.classList.remove('is-zooming', 'is-scene'); clearTimeout(offTimer); setOffstage(false);
      veil.classList.remove('is-on', 'is-off');
      camera.classList.remove('is-moving'); camera.style.transform = '';
      if (openDoor) openDoor.classList.remove('is-open', 'is-pressing');
      stage.classList.remove('is-entering'); section.classList.remove('is-entering');
      root.classList.remove('doors-scene', 'doors-locked');
      openDoor = null; busy = false;
      document.dispatchEvent(new CustomEvent('sanad:roomclosed'));
    }

    // Holding the page still during a scene. This used to be overflow:hidden on <html>/<body>,
    // which on Android Chrome makes the address bar come back when it is removed again: the
    // screen changes height right at the end of the exit, everything is laid out again and the
    // zoomed doors are repainted mid-animation (the freeze after leaving doors 03–04, which are
    // the ones you reach after scrolling down, with the bar hidden). Now scrolling input is simply
    // ignored while a scene runs; the room (its own scroll box) still scrolls normally.
    function lockedBlock(e) {
      if (!root.classList.contains('doors-locked')) return;
      if (!room.hidden && room.contains(e.target)) return;
      if (e.cancelable) e.preventDefault();
    }
    document.addEventListener('wheel', lockedBlock, { passive: false });
    document.addEventListener('touchmove', lockedBlock, { passive: false });
    document.addEventListener('keydown', function (e) {
      if (!root.classList.contains('doors-locked')) return;
      if (!room.hidden && room.contains(e.target)) return;
      if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(e.key) > -1 && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) e.preventDefault();
    });
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, reduceMotion.matches ? Math.min(ms, 60) : ms); }); };
    var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

    // door texts in the current language (Arabic from i18n.js → DOORS_AR)
    function doorText(key) {
      var en = DOORS[key], ar = (window.DOORS_AR || {})[key];
      if (!isAr() || !ar) return en;
      return { num: en.num, color: en.color, roomBg: en.roomBg, title: ar.title, quote: ar.quote, intro: ar.intro, points: ar.points };
    }
    function renderInfo(key) {
      var d = doorText(key);
      var html = '<h3 class="door-info__title" data-line style="--i:0">' + esc(d.title) + '</h3>' +
                 '<p class="door-info__quote" data-line style="--i:1">' + esc(d.quote) + '</p><ul class="door-info__list">';
      d.points.forEach(function (pt, i) { html += '<li data-line style="--i:' + (i + 2) + '">' + esc(pt) + '</li>'; });
      info.innerHTML = html + '</ul>' + (d.points.length ? '' : '<p class="door-info__more" data-line style="--i:2">' + esc(t('door.inside')) + '</p>');
    }

    /* ---- phones: the details open in a gap between / under the door rows ---- */
    var phoneMQ = window.matchMedia('(max-width: 760px)');
    var row = stage.querySelector('.doors-row');
    var gapTop = document.createElement('div'), gapBottom = document.createElement('div');
    gapTop.className = gapBottom.className = 'doors-gap';
    gapTop.setAttribute('data-gap', 'top'); gapBottom.setAttribute('data-gap', 'bottom');
    row.appendChild(gapTop); row.appendChild(gapBottom);
    var infoHome = info.parentNode, infoNext = info.nextSibling;   // where it lives on desktop
    function isPhone() { return phoneMQ.matches; }
    function fitGaps() {
      if (!isPhone()) return;
      [gapTop, gapBottom].forEach(function (g) {
        g.style.height = (activeKey && info.parentNode === g) ? info.offsetHeight + 'px' : '0px';
      });
    }
    function placeInfoForPhone(idx) {
      var target = idx < 2 ? gapTop : gapBottom;
      if (info.parentNode !== target) target.appendChild(info);
      // the notch points at the selected door
      var door = doorEls[idx], r = door.getBoundingClientRect(), rr = row.getBoundingClientRect();
      info.style.setProperty('--notch-x', Math.round(r.left + r.width / 2 - rr.left) + 'px');
      fitGaps();
    }
    function placeInfoForDesktop() {
      if (info.parentNode !== infoHome) infoHome.insertBefore(info, infoNext);
      gapTop.style.height = gapBottom.style.height = '';
      info.style.removeProperty('--notch-x');
    }
    phoneMQ.addEventListener('change', function () {
      if (isPhone()) { if (activeKey) placeInfoForPhone(doorIndex(activeKey)); }
      else placeInfoForDesktop();
    });
    window.addEventListener('resize', function () { if (isPhone() && activeKey) placeInfoForPhone(doorIndex(activeKey)); });
    function doorIndex(key) { for (var i = 0; i < doorEls.length; i++) if (doorEls[i].getAttribute('data-door') === key) return i; return 0; }

    function select(key) {
      if (busy || key === activeKey) return;
      var switching = isPhone() && activeKey && (doorIndex(activeKey) < 2) !== (doorIndex(key) < 2);
      activeKey = key;
      var idx = 0;
      doorEls.forEach(function (el, i) {
        var on = el.getAttribute('data-door') === key;
        el.classList.toggle('is-active', on);
        if (on) idx = i;
      });
      stage.classList.add('has-active');
      info.classList.remove('is-shown');
      renderInfo(key);
      // details on the opposite side of the selected door (the row is mirrored in Arabic)
      var onRight = (idx < doorEls.length / 2) !== isAr();
      info.classList.toggle('is-right', onRight);
      info.classList.toggle('is-left', !onRight);
      if (isPhone()) {
        if (switching) {
          // top ↔ bottom: close the old gap while the new one opens, then fade the details in
          gapTop.style.height = gapBottom.style.height = '0px';
          var target = idx < 2 ? gapTop : gapBottom;
          target.appendChild(info);
          void info.offsetWidth;
          placeInfoForPhone(idx);
        } else {
          placeInfoForPhone(idx);
        }
      }
      void info.offsetWidth;
      info.classList.add('is-shown');
    }
    // back to the start: all four doors equal, details faded out. The page does not move.
    function clearSelection() {
      if (busy) return;
      var focused = document.activeElement;
      activeKey = null; pinned = false;
      doorEls.forEach(function (el) { el.classList.remove('is-active'); });
      stage.classList.remove('has-active');
      info.classList.remove('is-shown');
      if (isPhone()) { gapTop.style.height = gapBottom.style.height = '0px'; }   // lower doors slide back up
      if (focused && focused.classList && focused.classList.contains('door__leaf')) focused.blur();
    }

    /* ---- Content Creator: photo background ----
       Two <img> layers only. The hidden one always holds the NEXT photo, already decoded,
       so each change is a single opacity swap; one timer, never two changes at once. */
    var bgBox = document.querySelector('[data-room-bg]');
    var bgImgs = bgBox ? Array.prototype.slice.call(bgBox.querySelectorAll('img')) : [];
    var BG_EVERY = 3000, BG_FADE = 700;
    var bgIdx = 0, bgFront = 0, bgTimer = 0, bgOn = false, bgReady = false, bgBusy = false;
    function bgUrl(i) {
      // the photo covers the screen on phones and a ~54vw panel on wide screens: pick the smallest file that is sharp
      var dpr = Math.min(window.devicePixelRatio || 1, 3);
      var cssW = window.innerWidth > 760 ? Math.min(window.innerWidth * 0.54, 860) : window.innerHeight * 0.5625;
      return BG_DIR[bgKey] + CREATOR_BG[i].n + (cssW * dpr > 760 ? '-1080' : '-720') + '.webp';
    }
    function bgLoad(img, i, cb) {
      bgReady = false;
      img.style.objectPosition = CREATOR_BG[i].pos;
      img.src = bgUrl(i);
      var ok = function () { if (img.getAttribute('src') === bgUrl(i)) { bgReady = true; if (cb) cb(); } };
      (img.decode ? img.decode() : Promise.resolve()).then(ok, ok);
    }
    function bgSchedule(ms) { clearTimeout(bgTimer); bgTimer = setTimeout(bgTick, ms); }
    function bgTick() {
      if (!bgOn || bgBusy) return;
      if (document.hidden || !bgReady) { bgSchedule(400); return; }   // background tab, or next photo not decoded yet
      bgBusy = true;
      var next = bgImgs[1 - bgFront], prev = bgImgs[bgFront];
      next.classList.add('is-on'); prev.classList.remove('is-on');
      bgFront = 1 - bgFront; bgIdx = (bgIdx + 1) % CREATOR_BG.length;
      setTimeout(function () {                                      // after the fade: the old layer fetches the one after
        bgBusy = false;
        if (!bgOn) return;
        bgLoad(prev, (bgIdx + 1) % CREATOR_BG.length);
        bgSchedule(BG_EVERY - BG_FADE);                             // a new photo every 3 s, fade included
      }, BG_FADE);
    }
    function startBg(key) {
      if (!bgBox) return;
      key = BG_SETS[key] ? key : 'creator';
      if (bgOn && key === bgKey) return;
      if (bgOn) { bgOn = false; clearTimeout(bgTimer); }
      bgKey = key; CREATOR_BG = BG_SETS[key];
      bgOn = true; bgBusy = false; bgIdx = 0; bgFront = 0;
      bgImgs[1].classList.remove('is-on');
      bgLoad(bgImgs[0], 0, function () {
        if (!bgOn) return;
        bgImgs[0].classList.add('is-on');
        bgBox.classList.add('is-active');
        if (reduceMotion.matches) return;                           // reduced motion: one still photo
        bgLoad(bgImgs[1], 1);
        bgSchedule(BG_EVERY);
      });
    }
    function stopBg() {
      if (!bgBox) return;
      bgOn = false; bgBusy = false; clearTimeout(bgTimer);
      bgBox.classList.remove('is-active');
      setTimeout(function () {                                      // release the decoded photos once hidden
        if (bgOn) return;
        bgImgs.forEach(function (im) { im.classList.remove('is-on'); im.removeAttribute('src'); });
      }, 400);
    }

    /* ---- Chef: background video sequence ----
       Two <video> layers. The front one plays; the hidden one already holds the NEXT clip
       (only that one is preloaded). Shortly before the front clip ends, the next one starts
       and fades in over it — no black frame, no gap. Last clip → back to the first. */
    var vbg = document.querySelector('[data-room-vbg]');
    var vEls = vbg ? Array.prototype.slice.call(vbg.querySelectorAll('video')) : [];
    var V_FADE = 700, vIdx = 0, vFront = 0, vOn = false, vSwitching = false;
    function vLoad(el, i) {
      el.poster = CHEF_BG[i].poster;
      el.src = CHEF_BG[i].src;
      el.preload = 'auto';
      el.load();
    }
    function vPlay(el) { var p = el.play(); if (p && p.catch) p.catch(function () {}); }
    function vSwitch() {
      if (!vOn || vSwitching) return;
      var cur = vEls[vFront], next = vEls[1 - vFront];
      if (next.readyState < 3) {                         // next clip not ready yet: wait for it, keep the current frame
        next.addEventListener('canplay', function once() { next.removeEventListener('canplay', once); vSwitch(); });
        return;
      }
      vSwitching = true;
      next.currentTime = 0; vPlay(next);
      next.classList.add('is-on'); cur.classList.remove('is-on');
      setTimeout(function () {
        cur.pause();
        vFront = 1 - vFront; vIdx = (vIdx + 1) % CHEF_BG.length; vSwitching = false;
        if (vOn) vLoad(cur, (vIdx + 1) % CHEF_BG.length);  // the old layer quietly loads the clip after next
      }, V_FADE);
    }
    vEls.forEach(function (el) {
      el.muted = true;
      el.addEventListener('timeupdate', function () {
        if (!vOn || el !== vEls[vFront] || !el.duration) return;
        if (el.duration - el.currentTime < (V_FADE + 150) / 1000) vSwitch();
      });
      el.addEventListener('ended', function () { if (el === vEls[vFront]) vSwitch(); });
    });
    document.addEventListener('visibilitychange', function () {
      if (!vOn) return;
      if (document.hidden) vEls[vFront].pause(); else if (!reduceMotion.matches) vPlay(vEls[vFront]);
    });
    function startChefBg() {
      if (!vbg || vOn) return;
      vOn = true; vIdx = 0; vFront = 0; vSwitching = false;
      vEls[1].classList.remove('is-on');
      vLoad(vEls[0], 0);
      vEls[0].classList.add('is-on');
      vbg.classList.add('is-active');
      if (reduceMotion.matches) return;                 // reduced motion: the first clip's still frame only
      vPlay(vEls[0]);
      vEls[0].addEventListener('playing', function once() { vEls[0].removeEventListener('playing', once); if (vOn) vLoad(vEls[1], 1); });
    }
    function stopChefBg() {
      if (!vbg || !vOn) return;
      vOn = false;
      vbg.classList.remove('is-active');
      setTimeout(function () {                           // release both clips once hidden
        if (vOn) return;
        vEls.forEach(function (el) { el.pause(); el.classList.remove('is-on'); el.removeAttribute('src'); el.removeAttribute('poster'); el.load(); });
      }, 400);
    }

    /* ---- Chef: story + gallery ---- */
    function chefHTML(d) {
      var story = '<section class="chef-story" data-rin style="--i:4"><h3 class="chef-story__title">' + esc(t('chef.storyTitle')) + '</h3>';
      ['chef.s1', 'chef.s2', 'chef.s3', 'chef.s4'].forEach(function (k, i) {
        story += '<p class="chef-story__p chef-story__p--' + (i + 1) + '" data-sreveal>' + esc(t(k)) + '</p>';
      });
      story += '</section>';
      var pts = '<div class="room__text room__text--list chef-points" data-sreveal><ul class="door-info__list room__points">';
      d.points.forEach(function (pt) { pts += '<li>' + esc(pt) + '</li>'; });
      pts += '</ul></div>';
      var cards = CHEF_VIDEOS.map(function (v, i) {
        return '<button class="reel" type="button" data-chef="' + i + '" aria-label="' + esc(t('reels.watch') + ' (' + v.dur + ')') + '">' +
          '<img class="reel__poster" src="' + esc(v.poster) + '" srcset="' + esc(v.poster360) + ' 360w, ' + esc(v.poster) + ' 540w" sizes="(max-width: 760px) 74vw, 330px" alt="" width="540" height="960" loading="lazy" decoding="async">' +
          '<span class="reel__shade" aria-hidden="true"></span><span class="reel__play" aria-hidden="true">' + ICON_PLAY + '</span>' +
          '<span class="reel__meta" aria-hidden="true"><span class="reel__cat">' + esc(t('chef.tag')) + '</span><span class="reel__dur">' + v.dur + '</span></span></button>';
      }).join('');
      var gallery = '<section class="reels chef-gallery" data-sreveal><header class="reels__head"><h3>' + esc(t('chef.galTitle')) + '</h3><p>' + esc(t('chef.galSub')) + '</p></header>' +
        '<div class="reels__track">' + cards + '</div></section>';
      return story + pts + gallery;
    }
    // text and blocks further down fade up as they scroll into view
    var sIO = null;
    function watchStory() {
      if (sIO) sIO.disconnect();
      var els = Array.prototype.slice.call(room.querySelectorAll('[data-sreveal]'));
      if (reduceMotion.matches || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
      sIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); sIO.unobserve(e.target); } });
      }, { root: room, threshold: 0.15 });
      els.forEach(function (e) { sIO.observe(e); });
    }

    /* ---- Content Creator: reel gallery ---- */
    var ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
    function reelsHTML(key) {
      key = REELS_BY[key] ? key : 'creator';
      reelDoor = key; REELS = REELS_BY[key]; reelCat = 'all';
      var tabs = (key !== 'creator' || REEL_CATS.length < 2) ? '' : REEL_CATS.map(function (c) {
        return '<button class="reels__tab' + (c === reelCat ? ' is-on' : '') + '" type="button" role="tab" aria-selected="' + (c === reelCat) + '" data-reel-cat="' + c + '">' + esc(t('reels.cat.' + c)) + '</button>';
      }).join('');
      return '<section class="reels" data-rin style="--i:5" aria-labelledby="reels-title">' +
        '<header class="reels__head"><h3 id="reels-title">' + esc(t(key === 'creator' ? 'reels.title' : 'reels.title.' + key)) + '</h3><p>' + esc(t(key === 'creator' ? 'reels.sub' : 'reels.sub.' + key)) + '</p></header>' +
        (tabs ? '<div class="reels__tabs" role="tablist" aria-label="' + esc(t('reels.cats')) + '">' + tabs + '</div>' : '') +
        '<div class="reels__track" data-reel-track>' + reelCards() + '</div></section>';
    }
    function reelCards() {
      var list = REELS.filter(function (r) { return reelCat === 'all' || r.cat === reelCat; });
      if (!list.length) return '<p class="reels__empty">' + esc(t('reels.empty')) + '</p>';
      return list.map(function (r) {
        var i = REELS.indexOf(r), cat = r.cat ? t('reels.cat.' + r.cat) : '';
        return '<button class="reel" type="button" data-reel="' + i + '" aria-label="' + esc(t('reels.watch') + (cat ? ': ' + cat : '') + ' (' + r.dur + ')') + '">' +
          '<img class="reel__poster" src="' + esc(r.poster) + '" srcset="' + esc(r.poster360) + ' 360w, ' + esc(r.poster) + ' 540w" sizes="(max-width: 760px) 74vw, 330px" alt="" width="540" height="960" loading="lazy" decoding="async">' +
          '<span class="reel__shade" aria-hidden="true"></span>' +
          '<span class="reel__play" aria-hidden="true">' + ICON_PLAY + '</span>' +
          '<span class="reel__meta" aria-hidden="true"><span class="reel__cat">' + esc(cat) + '</span><span class="reel__dur">' + r.dur + '</span></span>' +
        '</button>';
      }).join('');
    }
    function bindReels() {
      var box = room.querySelector('.reels');
      if (!box) return;
      box.addEventListener('click', function (e) {
        var tab = e.target.closest('[data-reel-cat]');
        if (tab) {
          reelCat = tab.getAttribute('data-reel-cat');
          Array.prototype.forEach.call(box.querySelectorAll('[data-reel-cat]'), function (b) {
            var on = b === tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on);
          });
          var track = box.querySelector('[data-reel-track]');
          track.classList.add('is-switching');
          setTimeout(function () { track.innerHTML = reelCards(); track.scrollLeft = 0; track.classList.remove('is-switching'); }, reduceMotion.matches ? 0 : 220);
          return;
        }
        var card = e.target.closest('[data-reel]');
        if (card) openReel(+card.getAttribute('data-reel'), card);
      });
    }

    /* ---- Reel player: plays only the chosen video, cleans up on close ---- */
    var player = document.querySelector('[data-reel-player]');
    var pv = player && player.querySelector('[data-reel-video]');
    var reelFrom = null;
    function reelUI() {
      player.classList.toggle('is-paused', pv.paused);
      player.classList.toggle('is-muted', pv.muted);
      player.querySelector('[data-reel-play]').setAttribute('aria-label', t(pv.paused ? 'reels.play' : 'reels.pause'));
      player.querySelector('[data-reel-mute]').setAttribute('aria-label', t(pv.muted ? 'reels.unmute' : 'reels.mute'));
    }
    function openReel(i, from) {
      if (!player) return;
      var r = typeof i === 'object' ? i : REELS[i];
      reelFrom = from || null;
      stopFilms && stopFilms(null);
      pv.pause();
      if (pv.getAttribute('src')) { pv.removeAttribute('src'); pv.load(); }   // free the previous one first
      pv.poster = r.poster;
      pv.src = r.src;                                  // only this one video is loaded
      pv.muted = false;
      player.hidden = false;
      document.documentElement.classList.add('reel-open');
      requestAnimationFrame(function () { player.classList.add('is-in'); });
      var pr = pv.play();
      if (pr && pr.catch) pr.catch(function () {        // sound blocked → play muted instead
        pv.muted = true; var p2 = pv.play(); if (p2 && p2.catch) p2.catch(function () { reelUI(); });
      });
      reelUI();
      try { player.querySelector('[data-reel-close]').focus({ preventScroll: true }); } catch (e) {}
    }
    function closeReel() {
      if (!player || player.hidden) return;
      pv.pause();
      pv.removeAttribute('src'); pv.load();            // release the video
      player.classList.remove('is-in');
      document.documentElement.classList.remove('reel-open');
      player.querySelector('[data-reel-fill]').style.transform = 'scaleX(0)';
      setTimeout(function () { player.hidden = true; }, reduceMotion.matches ? 0 : 260);
      if (reelFrom) { try { reelFrom.focus({ preventScroll: true }); } catch (e) {} }
    }
    if (player) {
      var toggle = function () { if (pv.paused) pv.play(); else pv.pause(); };
      pv.addEventListener('click', toggle);
      player.querySelector('[data-reel-big]').addEventListener('click', toggle);
      player.querySelector('[data-reel-play]').addEventListener('click', toggle);
      player.querySelector('[data-reel-mute]').addEventListener('click', function () { pv.muted = !pv.muted; reelUI(); });
      player.querySelector('[data-reel-close]').addEventListener('click', closeReel);
      ['play', 'pause', 'volumechange', 'ended'].forEach(function (ev) { pv.addEventListener(ev, reelUI); });
      pv.addEventListener('timeupdate', function () {
        if (pv.duration) player.querySelector('[data-reel-fill]').style.transform = 'scaleX(' + (pv.currentTime / pv.duration) + ')';
      });
      var prog = player.querySelector('[data-reel-progress]');
      prog.addEventListener('click', function (e) {
        if (!pv.duration) return;
        var r = prog.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
        if (isAr()) x = 1 - x;
        pv.currentTime = Math.max(0, Math.min(1, x)) * pv.duration;
      });
      // a tap / click outside the video closes it
      player.addEventListener('click', function (e) { if (!e.target.closest('[data-reel-stage]')) closeReel(); });
      document.addEventListener('keydown', function (e) {
        if (player.hidden) return;
        if (e.key === 'Escape') { e.stopImmediatePropagation(); closeReel(); }
        else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); toggle(); }
      }, true);
      document.addEventListener('langchange', function () { if (!player.hidden) reelUI(); });
    }

    /* ---- Door 03: campaigns ---- */
    function L(o, k) { return isAr() && o[k + 'Ar'] ? o[k + 'Ar'] : o[k]; }
    function statLabel(s) { return s.key ? t('stat.' + s.key) : L(s, 'label'); }
    function fmtViews(n) {                                // 1500000 → 1.5M, 820000 → 820K
      if (n >= 1e6) return { n: n / 1e6, d: n % 1e6 ? 1 : 0, s: 'M' };
      if (n >= 1e3) return { n: n / 1e3, d: 0, s: 'K' };
      return { n: n, d: 0, s: '' };
    }
    function campaignsHTML() {
      var head = '<header class="reels__head ads-head"><h3>' + esc(t('ads.title')) + '</h3><p>' + esc(t('ads.sub')) + '</p></header>';
      if (!CAMPAIGNS.length) return '<section class="camps" data-rin style="--i:4">' + head + '<p class="reels__empty">' + esc(t('ads.empty')) + '</p></section>';
      var cards = CAMPAIGNS.map(function (c, i) {
        var v = fmtViews(c.views), num = (i + 1 < 10 ? '0' : '') + (i + 1), name = L(c, 'brand');
        var label = (c.approx ? '≈' : '') + v.n.toFixed(v.d) + v.s;
        return '<button class="ad" type="button" data-ad="' + i + '" aria-label="' + esc(name + ' — ' + label + ' ' + t('stat.views') + '. ' + t('reels.watch')) + '">' +
          '<span class="ad__cover">' +
            '<img src="' + esc(c.cover) + '-600.webp" srcset="' + esc(c.cover) + '-600.webp 600w, ' + esc(c.cover) + '-900.webp 900w" sizes="(max-width: 760px) 74vw, 30vw" alt="" width="900" height="1200" loading="lazy" decoding="async">' +
            '<span class="reel__play" aria-hidden="true">' + ICON_PLAY + '</span>' +
          '</span>' +
          '<span class="ad__count" aria-hidden="true" data-count-to="' + v.n + '" data-dec="' + v.d + '" data-suf="' + v.s + '" data-pre="' + (c.approx ? '≈' : '') + '">' +
            '<b>' + label + '</b><i>' + esc(t('stat.viewsCaps')) + '</i></span>' +
          '<span class="ad__meta"><span class="ad__num">AD ' + num + '</span>' +
            '<span class="ad__brandrow">' + (c.logo ? '<img class="ad__logo" src="' + esc(c.logo) + '" alt="" width="34" height="34" loading="lazy">' : '') + '<strong class="ad__brand">' + esc(name) + '</strong></span>' +
            (c.type ? '<span class="ad__type">' + esc(L(c, 'type')) + '</span>' : '') + '</span>' +
        '</button>';
      }).join('');
      return '<section class="camps" data-rin style="--i:4">' + head + '<div class="ads-grid" data-ads>' + cards + '</div></section>';
    }
    // the view numbers count up once, when a card comes into view
    function countUp(box) {
      var els = Array.prototype.slice.call(box.querySelectorAll('[data-count-to]'));
      if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
      els.forEach(function (el) { el.querySelector('b').textContent = el.dataset.pre + (0).toFixed(+el.dataset.dec) + el.dataset.suf; });
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          var el = e.target, to = +el.dataset.countTo, d = +el.dataset.dec, b = el.querySelector('b'), t0 = performance.now();
          (function step(now) {
            var k = Math.min(1, (now - t0) / 1300), ease = 1 - Math.pow(1 - k, 3);
            b.textContent = el.dataset.pre + (to * ease).toFixed(d) + el.dataset.suf;
            if (k < 1) requestAnimationFrame(step);
          })(t0);
        });
      }, { threshold: 0.4 });
      els.forEach(function (el) { io.observe(el); });
    }
    function campaignDetail(c) {
      var media = c.video
        ? '<video class="camp-view__video" controls playsinline preload="none" poster="' + esc(c.poster || '') + '" data-media-video></video>'
        : '<img class="camp-view__video" src="' + esc(c.image || c.poster) + '" alt="">';
      var stats = (c.stats || []).map(function (s) {
        return '<div class="camp-view__stat"><b dir="ltr">' + esc(s.value) + '</b><span>' + esc(statLabel(s)) + '</span></div>';
      }).join('');
      return '<div class="camp-view">' +
        '<div class="camp-view__media" style="aspect-ratio:' + esc(c.ratio || '4/5') + '">' + media + '</div>' +
        '<div class="camp-view__text">' +
          (c.type ? '<p class="camp__type">' + esc(L(c, 'type')) + '</p>' : '') +
          '<h3 class="camp-view__brand">' + esc(c.brand) + '</h3>' +
          (c.description ? '<p class="camp-view__desc">' + esc(L(c, 'description')) + '</p>' : '') +
          (stats ? '<div class="camp-view__stats">' + stats + '</div>' : '') +
        '</div></div>';
    }

    /* ---- Door 04: YouTube ---- */
    function ytThumb(id) { return 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/hqdefault.jpg'; }
    function ytDate(d) {
      try { return new Intl.DateTimeFormat(isAr() ? 'ar-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d)); }
      catch (e) { return d; }
    }
    function ytCard(v) {
      var i = YOUTUBE.videos.indexOf(v), meta = [];
      if (v.date) meta.push(esc(ytDate(v.date)));
      if (v.views) meta.push('<span dir="ltr">' + esc(v.views) + '</span> ' + esc(t('stat.views')));
      return '<button class="yt-card" type="button" data-yt="' + i + '">' +
        '<span class="yt-card__thumb"><img src="' + ytThumb(v.id) + '" alt="" width="480" height="360" loading="lazy" decoding="async">' +
        '<span class="reel__play" aria-hidden="true">' + ICON_PLAY + '</span></span>' +
        '<span class="yt-card__title">' + esc(L(v, 'title')) + '</span>' +
        (meta.length ? '<span class="yt-card__meta">' + meta.join(' · ') + '</span>' : '') + '</button>';
    }
    var YT_ICON = '<svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5.5" fill="#3a3a3a"/><path d="M11.3 6v8l6.7-4z" fill="#ffffff"/></svg>';
    function fmtNum(n) { return Math.round(n).toLocaleString('en-US'); }
    function youtubeHTML() {
      var stats = '<div class="yt-stats" data-yt-stats>' + YOUTUBE.stats.map(function (s) {
        var fin = fmtNum(s.value) + (s.plus ? '+' : '');
        return '<div class="yt-stat"><b dir="ltr" data-to="' + s.value + '" data-plus="' + (s.plus ? 1 : 0) + '" aria-label="' + fin + '">' + fin + '</b>' +
          '<span>' + esc(t('stat.' + s.key)) + '</span></div>';
      }).join('') + '</div>';
      var top = '<div class="yt-top"><span></span><a class="showcase__link yt-channel" href="' + esc(YOUTUBE.channel) + '" target="_blank" rel="noopener">' + esc(t('yt.visit')) + ' <span aria-hidden="true">↗</span></a></div>';
      var cards = YOUTUBE.latest.map(function (v) {
        var link = v.url
          ? '<a class="yt-watch" href="' + esc(v.url) + '" target="_blank" rel="noopener">' + YT_ICON + '<span>' + esc(t('yt.watch')) + '</span></a>'
          : '';
        return '<article class="yt-latest__card" style="--tone:' + esc(v.tone) + '">' +
          (v.url ? '<a class="yt-latest__thumb" href="' + esc(v.url) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' : '<span class="yt-latest__thumb">') +
            '<img src="images/yt/' + esc(v.id) + '-720.webp" srcset="images/yt/' + esc(v.id) + '-720.webp 720w, images/yt/' + esc(v.id) + '-1200.webp 1200w" sizes="(max-width: 760px) 92vw, 30vw" alt="" width="1200" height="560" loading="lazy" decoding="async">' +
            '<span class="yt-latest__play" aria-hidden="true">' + YT_ICON + '</span>' +
          (v.url ? '</a>' : '</span>') +
          '<h4 class="yt-latest__title" dir="rtl" lang="ar">' + esc(v.title) + '</h4>' + link +
        '</article>';
      }).join('');
      var latest = '<section class="yt-latest" data-sreveal><header class="reels__head"><h3>' + esc(t('yt.latestTitle')) + '</h3><p>' + esc(t('yt.latestSub')) + '</p></header>' +
        '<div class="yt-latest__grid">' + cards + '</div></section>';
      return '<section class="yt" data-rin style="--i:4">' + stats + top + latest + '</section>';
    }
    // statistics count up once, the first time they come into view
    function countStats() {
      var box = room.querySelector('[data-yt-stats]'); if (!box) return;
      var els = Array.prototype.slice.call(box.querySelectorAll('[data-to]'));
      if (reduceMotion.matches || !('IntersectionObserver' in window)) return;   // final numbers are already shown
      els.forEach(function (el) { el.textContent = '0' + (el.dataset.plus === '1' ? '+' : ''); });
      var io = new IntersectionObserver(function (es) {
        if (!es.some(function (e) { return e.isIntersecting; })) return;
        io.disconnect();
        var t0 = performance.now(), D = 1800;
        (function step(now) {
          var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
          els.forEach(function (el) { el.textContent = fmtNum(+el.dataset.to * e) + (el.dataset.plus === '1' ? '+' : ''); });
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      }, { root: room, threshold: 0.5 });
      io.observe(box);
    }

    /* ---- shared overlay: plays only the chosen item, cleans up on close ---- */
    var mo = document.querySelector('[data-media]'), moContent = mo && mo.querySelector('[data-media-content]'), moFrom = null;
    function openMedia(html, from, kind) {
      if (!mo) return;
      stopFilms(null);
      moFrom = from || null;
      moContent.innerHTML = html;
      mo.className = 'media-overlay media-overlay--' + kind;
      mo.hidden = false;
      document.documentElement.classList.add('reel-open');
      requestAnimationFrame(function () { mo.classList.add('is-in'); });
      try { mo.querySelector('[data-media-close]').focus({ preventScroll: true }); } catch (e) {}
    }
    function closeMedia() {
      if (!mo || mo.hidden) return;
      var v = mo.querySelector('video');
      if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
      var f = mo.querySelector('iframe'); if (f) f.src = 'about:blank';
      mo.classList.remove('is-in');
      document.documentElement.classList.remove('reel-open');
      setTimeout(function () { mo.hidden = true; moContent.innerHTML = ''; }, reduceMotion.matches ? 0 : 260);
      if (moFrom) { try { moFrom.focus({ preventScroll: true }); } catch (e) {} }
    }
    if (mo) {
      mo.querySelector('[data-media-close]').addEventListener('click', closeMedia);
      mo.addEventListener('click', function (e) { if (!e.target.closest('[data-media-box]')) closeMedia(); });
      document.addEventListener('keydown', function (e) {
        if (!mo.hidden && e.key === 'Escape') { e.stopImmediatePropagation(); closeMedia(); }
      }, true);
    }
    function openCampaign(i, from) {
      var c = CAMPAIGNS[i]; if (!c) return;
      openMedia(campaignDetail(c), from, 'camp');
      var v = mo.querySelector('[data-media-video]');
      if (v) { v.src = c.video; var p = v.play(); if (p && p.catch) p.catch(function () {}); }   // loads only now
    }
    function openYouTube(i, from) {
      var v = YOUTUBE.videos[i]; if (!v) return;
      openMedia('<div class="yt-view"><iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) +
        '?autoplay=1&rel=0&playsinline=1" title="' + esc(L(v, 'title')) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="eager"></iframe></div>' +
        '<p class="yt-view__title">' + esc(L(v, 'title')) + '</p>', from, 'yt');
    }
    room.addEventListener('click', function (e) {
      var cv = e.target.closest('[data-chef]');
      if (cv) { var cr = CHEF_VIDEOS[+cv.getAttribute('data-chef')]; openReel({ src: cr.src, poster: cr.poster }, cv); return; }
      var ad = e.target.closest('[data-ad]');
      if (ad) { var cp = CAMPAIGNS[+ad.getAttribute('data-ad')]; openReel({ src: cp.video, poster: cp.cover + '-900.webp' }, ad); return; }
      var c = e.target.closest('[data-camp]'); if (c) { openCampaign(+c.getAttribute('data-camp'), c); return; }
      var y = e.target.closest('[data-yt]'); if (y) openYouTube(+y.getAttribute('data-yt'), y);
    });

    function renderRoom(key) {
      var d = doorText(key), list = PROJECTS[key] || [];
      room.style.setProperty('--room-bg', d.roomBg);
      room.style.setProperty('--room-color', d.color);
      room.querySelector('[data-room-num]').textContent = t('door.num') + ' ' + d.num;
      room.querySelector('[data-room-title]').textContent = d.title;
      room.querySelector('[data-room-quote]').textContent = d.quote;
      room.querySelector('[data-room-intro]').textContent = d.intro;
      room.querySelector('[data-room-count]').textContent = list.length ? list.length + ' ' + (list.length === 1 ? t('room.projects.one') : t('room.projects.many')) : t('room.soon');
      var html = '';
      var grid = room.querySelector('[data-room-grid]');
      var showcase = list.length && list[0].shot;
      var films = list.length && list[0].kind;
      grid.classList.toggle('room__grid--showcase', !!(showcase || films));
      if (films) {
        list.forEach(function (p, i) {
          var num = (i + 1 < 10 ? '0' : '') + (i + 1);
          var title = t(p.titleKey), sub = t(p.subKey), frame;
          if (p.kind === 'film') {
            frame = '<div class="showcase__media film__frame" data-film>' +
              '<video class="film__video" preload="none" playsinline poster="' + esc(p.poster) + '">' +
                '<source src="' + esc(p.video) + '" type="video/mp4"></video>' +
              '<img class="film__poster" src="' + esc(p.poster) + '" alt="' + esc(title + ' — ' + sub) + '" loading="lazy" decoding="async">' +
              '<button class="film__play" type="button" aria-label="' + esc(t('film.play') + ': ' + title + ' — ' + sub) + '">' +
                '<span class="film__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg></span>' +
                '<span class="film__label">' + esc(t('film.play')) + '</span></button>' +
            '</div>';
          } else {
            frame = '<div class="showcase__media film__frame film--soon">' +
              '<span class="film__grain" aria-hidden="true"></span>' +
              '<span class="film__rec" aria-hidden="true"><i></i>' + esc(t('film.rec')) + '</span>' +
              '<div class="film__soon"><strong>' + esc(t('film.soonBig')) + '</strong><p>' + esc(t('film.soonText')) + '</p></div>' +
              '<span class="film__line" aria-hidden="true"></span>' +
            '</div>';
          }
          html += '<article class="showcase film" data-show>' + frame +
            '<div class="showcase__meta film__meta"><span class="showcase__num">' + num + '</span>' +
            '<div class="showcase__text"><h4>' + esc(title) + '</h4><p class="film__sub">' + esc(sub) + '</p></div></div></article>';
        });
        grid.innerHTML = html;
        setupFilms(grid);
        watchShowcase(grid);
      } else if (showcase) {
        list.forEach(function (p, i) {
          var num = (i + 1 < 10 ? '0' : '') + (i + 1);
          var host = p.link.replace(/^https?:\/\//, '').replace(/\/$/, '');
          html += '<article class="showcase" data-show>' +
            '<a class="showcase__media' + (p.fit === 'contain' ? ' showcase__media--contain' : '') + '" href="' + esc(p.link) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' +
              (p.fit === 'contain' ? '<img class="showcase__fill" src="' + esc(p.shot) + '" alt="" aria-hidden="true">' : '') +
              '<img class="showcase__img" src="' + esc(p.shot) + '" width="' + p.w + '" height="' + p.h + '" alt="' + esc(p.title) + ' — ' + esc(host) + '" loading="lazy" decoding="async">' +
              '<span class="showcase__missing"><b>' + esc(p.title) + '</b><i>' + esc(t('work.missing')) + '</i></span>' +
            '</a>' +
            '<div class="showcase__meta">' +
              '<span class="showcase__num">' + num + '</span>' +
              '<div class="showcase__text"><h4>' + esc(p.title) + '</h4><p>' + esc(t(p.textKey)) + '</p></div>' +
              '<a class="showcase__link" href="' + esc(p.link) + '" target="_blank" rel="noopener">' + esc(t('work.live')) + ' <span aria-hidden="true">↗</span></a>' +
            '</div></article>';
        });
        grid.innerHTML = html;
        // a missing screenshot shows an honest empty frame (no fake preview)
        Array.prototype.forEach.call(grid.querySelectorAll('.showcase__img'), function (img) {
          var mark = function () { img.closest('.showcase__media').classList.add('is-missing'); };
          if (img.complete && !img.naturalWidth) mark(); else img.addEventListener('error', mark);
        });
        watchShowcase(grid);
      } else if (list.length) {
        list.forEach(function (p, i) {
          var media = p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" loading="lazy">' : '';
          var body = '<div class="project-card__body"><strong>' + esc(p.title) + '</strong>' + (p.text ? '<span>' + esc(p.text) + '</span>' : '') + '</div>';
          var inner = '<div class="project-card__media">' + media + '</div>' + body;
          html += p.link
            ? '<a class="project-card" data-rin style="--i:' + (i + 5) + '" href="' + esc(p.link) + '" target="_blank" rel="noopener">' + inner + '</a>'
            : '<article class="project-card" data-rin style="--i:' + (i + 5) + '">' + inner + '</article>';
        });
      } else if (key === 'creator' || key === 'barca' || key === 'gym') {
        // the points, then this door's reel gallery
        html = '<div class="room__text room__text--list" data-rin style="--i:4"><ul class="door-info__list room__points">';
        d.points.forEach(function (pt) { html += '<li>' + esc(pt) + '</li>'; });
        html += '</ul></div>' + reelsHTML(key);
      } else if (key === 'ads') {
        html = campaignsHTML();
        setTimeout(function () { var b = room.querySelector('[data-ads]'); if (b) countUp(b); }, 0);
      } else if (key === 'youtube') {
        html = youtubeHTML();
        setTimeout(function () { countStats(); watchStory(); }, 0);
      } else if (!list.length) {
        // text only: the five points of this door (no project cards)
        html = '<div class="room__text room__text--list" data-rin style="--i:4"><ul class="door-info__list room__points">';
        d.points.forEach(function (pt) { html += '<li>' + esc(pt) + '</li>'; });
        html += '</ul></div>';
      } else if (key === 'video') {
        // Video Editor: no placeholder cards, just a short note
        html = '<p class="room__note" data-rin style="--i:5">' + esc(t('room.videoNote')) + '</p>';
      } else {
        for (var i = 0; i < 3; i++) {
          html += '<div class="project-slot" data-rin style="--i:' + (i + 5) + '"><div class="project-slot__media">' + esc(t('room.slot.media')) + '</div>' +
                  '<div class="project-slot__body"><strong>' + esc(t('room.slot.title')) + ' ' + (i + 1) + '</strong><span>' + esc(t('room.soon')) + '</span></div></div>';
        }
      }
      if (!showcase && !films) grid.innerHTML = html;
      room.querySelector('.room__projects').classList.toggle('room__projects--text', !list.length);
      var photoRoom = key === 'creator' || key === 'barca' || key === 'gym';
      room.classList.toggle('has-photos', photoRoom);
      if (photoRoom) { bindReels(); startBg(key); } else stopBg();
      stopChefBg();
      var order = ['.room__top', '.room__title', '.room__quote', '.room__intro', '.room__projects-head'];
      order.forEach(function (sel, i) { var el = room.querySelector(sel); el.setAttribute('data-rin', ''); el.style.setProperty('--i', i); });
    }

    // films: poster first, play button starts the real video (with sound, only on click)
    function stopFilms(except) {
      Array.prototype.forEach.call(room.querySelectorAll('.film__video'), function (v) { if (v !== except && !v.paused) v.pause(); });
    }
    function setupFilms(grid) {
      Array.prototype.forEach.call(grid.querySelectorAll('[data-film]'), function (frame) {
        var v = frame.querySelector('video'), btn = frame.querySelector('.film__play');
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          stopFilms(v);
          frame.classList.add('is-started');
          v.controls = true;
          v.preload = 'auto';
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
        });
        v.addEventListener('play', function () { stopFilms(v); frame.classList.add('is-started', 'is-playing'); });
        v.addEventListener('pause', function () { frame.classList.remove('is-playing'); });
        v.addEventListener('ended', function () {
          // back to the thumbnail, ready to play again
          frame.classList.remove('is-started', 'is-playing');
          v.controls = false;
          try { v.currentTime = 0; } catch (err) {}
        });
      });
    }

    // project screenshots: reveal on scroll + a very soft parallax, inside the room
    var showIO = null, parRaf = 0;
    function watchShowcase(grid) {
      if (showIO) showIO.disconnect();
      var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-show]'));
      if (!('IntersectionObserver' in window)) { cards.forEach(function (c) { c.classList.add('is-in'); }); return; }
      showIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); showIO.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      cards.forEach(function (c) { showIO.observe(c); });
      parallax();
    }
    function parallax() {
      if (reduceMotion.matches) return;
      var vh = window.innerHeight;
      Array.prototype.forEach.call(room.querySelectorAll('.showcase__media'), function (img) {
        var r = img.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var k = ((r.top + r.height / 2) - vh / 2) / vh;          // 0 at the centre, + below it
        img.style.setProperty('--par', (Math.max(-1, Math.min(1, k)) * -16).toFixed(1) + 'px');
      });
    }
    room.addEventListener('scroll', function () {
      if (parRaf) return;
      parRaf = requestAnimationFrame(function () { parRaf = 0; parallax(); });
    }, { passive: true });

    // camera: geometry is measured ONCE before the camera moves (base), then every
    // camera position is computed from it, so no measurement is ever taken mid-move.
    function measureBase(target) {
      camera.classList.remove('is-moving');
      camera.style.transform = 'translateZ(0)';   // same layer as at rest (see style.css)
      var cam = camera.getBoundingClientRect(), r = target.getBoundingClientRect();
      return { camL: cam.left, camT: cam.top, px: r.left + r.width / 2 - cam.left, py: r.top + r.height / 2 - cam.top, w: r.width, h: r.height };
    }
    // put the base point at the centre of the screen, at scale s
    function aimCamera(base, s, dur, ease) {
      var cx = window.innerWidth / 2, cy = window.innerHeight / 2;
      return { tx: cx - base.camL - s * base.px, ty: cy - base.camT - s * base.py, s: s, dur: dur, ease: ease };
    }
    function applyCamera(a, animate) {
      camera.style.setProperty('--cam-dur', a.dur + 'ms');
      camera.style.setProperty('--cam-ease', a.ease);
      camera.classList.toggle('is-moving', !!animate && !reduceMotion.matches);
      camera.style.transform = 'translate3d(' + a.tx.toFixed(1) + 'px,' + a.ty.toFixed(1) + 'px,0) scale(' + a.s.toFixed(3) + ')';
    }

    // ---- keeping the zoom light: the other doors are hidden only while they are off screen ----
    // camera transitions interpolate translate and scale with the same easing curve, so a
    // position on the curve (y, 0..1) gives the exact camera state at that moment.
    function bezier(x1, y1, x2, y2) {
      var pts = [];
      for (var i = 0; i <= 400; i++) {
        var u = i / 400, a = 3 * u * (1 - u) * (1 - u), b = 3 * u * u * (1 - u), c = u * u * u;
        pts.push([a * x1 + b * x2 + c, a * y1 + b * y2 + c]);
      }
      return { xAtY: function (y) { for (var i = 0; i < pts.length; i++) if (pts[i][1] >= y) return pts[i][0]; return 1; } };
    }
    var EASE_IN = bezier(.7, 0, .84, .2), EASE_OUT = bezier(.2, .7, .2, 1);
    var others = [];                                  // the other doors, in camera coordinates at scale 1
    function measureOthers(activeDoor, base) {
      others = Array.prototype.filter.call(doorEls, function (d) { return d !== activeDoor; }).map(function (d) {
        var r = d.getBoundingClientRect(), m = r.width * 0.55;   // margin: glow and shadow around a door
        return { el: d, l: r.left - base.camL - m, t: r.top - base.camT - m, r: r.right - base.camL + m, b: r.bottom - base.camT + m };
      });
    }
    function anyVisible(A, B, y) {
      var tx = A.tx + (B.tx - A.tx) * y, ty = A.ty + (B.ty - A.ty) * y, sc = A.s + (B.s - A.s) * y;
      var cl = 0, ct = 0, base = lastBase, vw = window.innerWidth, vh = window.innerHeight;
      for (var i = 0; i < others.length; i++) {
        var o = others[i];
        var L = base.camL + tx + sc * o.l, R = base.camL + tx + sc * o.r, T = base.camT + ty + sc * o.t, Bt = base.camT + ty + sc * o.b;
        if (R > cl && L < vw && Bt > ct && T < vh) return true;
      }
      return false;
    }
    function setOffstage(on) { others.forEach(function (o) { o.el.classList.toggle('is-offstage', on); }); }
    var lastBase = null, nearState = null, throughState = null, offTimer = 0;

    async function enter(key) {
      if (busy) return;
      busy = true; armWatchdog();
      var door = stage.querySelector('.door[data-door="' + key + '"]');
      var d = DOORS[key];
      select(key); activeKey = key; pinned = true;
      openDoor = door;
      stage.classList.add('is-entering', 'is-scene');
      section.classList.add('is-entering');
      section.style.setProperty('--room-bg', d.roomBg);
      veil.style.setProperty('--room-bg', d.roomBg);

      // bring the whole section into view and hold the page still during the scene.
      // Doors 03–04 sit lower (the bottom row on phones): scrolling up to the top of the section
      // made the page jump up before the camera came back down to them. For these two, the page
      // stays where it is when the door is already on screen, and otherwise moves only as far as
      // needed to show the door.
      var top = section.getBoundingClientRect().top + window.scrollY;
      // iPad / touch tablets: the four doors stand in one row there, so door 03 takes the same
      // path as doors 01–02 (the lower-door rule below is for the phones' bottom row only).
      var gymTablet = key === 'gym' && !finePointer.matches && window.innerWidth > 760;
      if ((key === 'gym' && !gymTablet) || key === 'ads') {
        var dr = door.getBoundingClientRect(), headH = 72, vh0 = window.innerHeight;
        if (dr.top >= headH && dr.bottom <= vh0) top = window.scrollY;
        else if (dr.top < headH) top = window.scrollY + dr.top - headH;
        else top = window.scrollY + (dr.bottom - vh0) + 16;
      }
      if (Math.abs(window.scrollY - top) > 2) {
        window.scrollTo({ top: top, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        await wait(Math.min(650, 250 + Math.abs(window.scrollY - top) * 0.6));
        window.scrollTo(0, top);
      }
      root.classList.add('doors-locked', 'doors-scene');

      // A. press the handle
      door.classList.add('is-pressing');
      await wait(280);
      // B. the door swings inward on its hinges; the lever comes back up as it opens
      door.classList.add('is-open');
      setTimeout(function () { door.classList.remove('is-pressing'); }, reduceMotion.matches ? 0 : 420);
      // C1. the camera starts walking towards the doorway while the door opens
      var opening = door.querySelector('.door__opening');
      var vh = window.innerHeight, vw = window.innerWidth;
      var base = measureBase(opening);
      lastBase = base; measureOthers(door, base);
      var near = aimCamera(base, Math.min(2.2, (vh * 0.78) / base.h), 950, 'cubic-bezier(.45, 0, .25, 1)');
      nearState = near;
      void camera.offsetWidth;
      requestAnimationFrame(function () { applyCamera(near, true); });
      await wait(980);
      // C2. ... and through it: the camera keeps walking until the dark doorway fills the screen
      var through = Math.max((vh * 1.8) / base.h, (vw * 1.35) / base.w);
      stage.classList.add('is-zooming');
      throughState = aimCamera(base, through, 1100, 'cubic-bezier(.7, 0, .84, .2)');
      applyCamera(throughState, true);
      // the other doors leave the screen early in this move: from then on they are not drawn
      var lo = 0, hi = 1;
      for (var it = 0; it < 18; it++) { var mid = (lo + hi) / 2; if (anyVisible(nearState, throughState, mid)) lo = mid; else hi = mid; }
      clearTimeout(offTimer);
      offTimer = setTimeout(function () { setOffstage(true); }, reduceMotion.matches ? 0 : EASE_IN.xAtY(hi) * 1100 + 30);
      setTimeout(function () { veil.classList.remove('is-off'); veil.classList.add('is-on'); }, reduceMotion.matches ? 0 : 650);
      await wait(1120);
      camera.classList.remove('is-moving');

      // D. inside: the room of this discipline
      if (key === 'gym') {
        // door 03: whatever happens while the room is built, the room is still shown (never a black screen)
        try { renderRoom(key); } catch (err) { if (window.console) console.error('gym room', err); }
      } else renderRoom(key);
      room.hidden = false;
      room.scrollTop = 0;
      room.classList.remove('is-out', 'is-ready');
      void room.offsetWidth;
      room.classList.add('is-in');
      await wait(120);
      room.classList.add('is-ready');
      try { room.focus({ preventScroll: true }); } catch (e) { room.focus(); }
      busy = false; disarmWatchdog();
    }

    // New tiles (cinema.js): open a discipline's room directly, without the door scene
    async function openRoom(key) {
      if (busy || !room.hidden || !DOORS[key]) return;
      busy = true; armWatchdog();
      openDoor = null;
      root.classList.add('doors-locked', 'doors-scene');
      renderRoom(key);
      room.hidden = false;
      room.scrollTop = 0;
      room.classList.remove('is-out', 'is-ready');
      void room.offsetWidth;
      room.classList.add('is-in');
      await wait(120);
      room.classList.add('is-ready');
      try { room.focus({ preventScroll: true }); } catch (e) { room.focus(); }
      busy = false; disarmWatchdog();
      document.dispatchEvent(new CustomEvent('sanad:roomopened', { detail: key }));
    }
    window.SanadRooms = {
      open: openRoom,
      close: function () { if (!room.hidden) leave(); },
      isOpen: function () { return !room.hidden; },
      // warm up a room before it is opened: its first background photo is fetched and decoded
      // ahead of time, so nothing has to be decoded while the transition is running
      prefetch: function (key) {
        var set = BG_SETS[key];
        if (!set || prefetched[key]) return;
        prefetched[key] = true;
        var dpr = Math.min(window.devicePixelRatio || 1, 3);
        var cssW = window.innerWidth > 760 ? Math.min(window.innerWidth * 0.54, 860) : window.innerHeight * 0.5625;
        var im = new Image();
        im.decoding = 'async';
        im.src = BG_DIR[key] + set[0].n + (cssW * dpr > 760 ? '-1080' : '-720') + '.webp';
        if (im.decode) im.decode().catch(function () {});
      }
    };
    var prefetched = {};

    async function leave() {
      stopFilms(null);
      closeReel();
      closeMedia();
      if (!busy && !room.hidden) { stopBg(); stopChefBg(); }
      if (busy || room.hidden) return;
      busy = true; armWatchdog();
      room.classList.remove('is-ready');
      // All devices, all four doors: no walk-back animation. The room is swapped for the doors
      // page directly behind the opaque veil (same colour as the room), the page is reset at its
      // normal size there, and the veil then simply lifts. The entrance and every other door and
      // device keep the full animation below.
      var directExit = true;
      if (directExit) {
        veil.classList.remove('is-off'); veil.classList.add('is-on');
        veil.style.transition = 'none';
        room.hidden = true;
        document.dispatchEvent(new CustomEvent('sanad:roomclosed'));
        stopBg(); stopChefBg();
        room.classList.remove('is-in', 'is-out');
        var qd = openDoor;
        clearTimeout(offTimer);
        if (qd) {
          var ql = qd.querySelector('.door__leaf'), qs = qd.querySelector('.door__shade');
          ql.style.transition = 'none'; if (qs) qs.style.transition = 'none';
          qd.classList.remove('is-open');
        }
        camera.classList.remove('is-moving');
        camera.style.transform = '';
        stage.classList.remove('is-zooming');
        setOffstage(false);
        stage.classList.remove('is-entering', 'is-scene');
        section.classList.remove('is-entering');
        root.classList.remove('doors-scene');
        // let the doors be painted at their normal size while the veil still covers them
        await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
        if (qd) { ql.style.transition = ''; if (qs) qs.style.transition = ''; }
        veil.style.transition = 'opacity .2s linear';
        veil.classList.remove('is-on');
        root.classList.remove('doors-locked');
        await wait(220);
        veil.style.transition = '';
        busy = false; disarmWatchdog();
        if (qd) { try { ql.focus({ preventScroll: true }); } catch (e) { ql.focus(); } }
        openDoor = null;
        return;
      }
      room.classList.add('is-out');
      await wait(300);
      room.hidden = true;
      stopBg(); stopChefBg();
      room.classList.remove('is-in', 'is-out');
      // walk back out: the camera pulls back while the door closes behind us
      root.classList.remove('doors-scene');
      veil.classList.remove('is-on'); veil.classList.add('is-off');
      var home = { tx: 0, ty: 0, s: 1, dur: 1150, ease: 'cubic-bezier(.2, .7, .2, 1)' };
      applyCamera(home, true);
      // the other doors are drawn again just before they come back onto the screen
      clearTimeout(offTimer);
      if (throughState && lastBase) {
        var lo2 = 0, hi2 = 1;
        for (var it2 = 0; it2 < 18; it2++) { var m2 = (lo2 + hi2) / 2; if (anyVisible(throughState, home, m2)) hi2 = m2; else lo2 = m2; }
        offTimer = setTimeout(function () { setOffstage(false); }, reduceMotion.matches ? 0 : Math.max(0, EASE_OUT.xAtY(lo2) * 1150 - 80));
      } else setOffstage(false);
      var door = openDoor;
      setTimeout(function () { if (door) door.classList.remove('is-open'); }, reduceMotion.matches ? 0 : 450);
      // the scene styles are switched back only after the door has finished closing (450 + 1000 ms),
      // so that repaint can never interrupt a moving door
      await wait(reduceMotion.matches ? 0 : 1500);
      stage.classList.remove('is-zooming');
      setOffstage(false);
      camera.classList.remove('is-moving');
      camera.style.transform = '';
      veil.classList.remove('is-off');
      stage.classList.remove('is-entering', 'is-scene');
      section.classList.remove('is-entering');
      // the page lock (and its dark backdrop) is released only after the doors have been
      // painted again at their normal size, so a late frame can never show the light page
      await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
      await wait(250);
      root.classList.remove('doors-locked');
      busy = false; disarmWatchdog();
      if (door) { var leaf = door.querySelector('.door__leaf'); try { leaf.focus({ preventScroll: true }); } catch (e) { leaf.focus(); } }
      openDoor = null;
    }

    doorEls.forEach(function (el) {
      var key = el.getAttribute('data-door');
      var leaf = el.querySelector('.door__leaf');
      // mouse: hovering previews a door, as long as no door has been clicked (pinned)
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !pinned && Date.now() > hoverPausedUntil) select(key); });
      // keyboard focus selects; focus caused by a tap/click must not (the click decides)
      leaf.addEventListener('focus', function () {
        var kb = true;
        try { kb = leaf.matches(':focus-visible'); } catch (e) {}
        if (kb) select(key);
      });
      leaf.addEventListener('click', function (e) {
        if (busy) return;
        if (e.detail === 0) { enter(key); return; }          // Enter / Space on the keyboard opens directly
        // phones: tap selects, tapping the same door again closes it ("Tap to enter" opens it)
        if (isPhone()) {
          if (pinned && activeKey === key) {
            // the "Tap to enter" label sits on the door: a tap on it opens the door
            var pr = el.querySelector('.door__enter').getBoundingClientRect(), pad = 8;
            if (e.clientX >= pr.left - pad && e.clientX <= pr.right + pad && e.clientY >= pr.top - pad && e.clientY <= pr.bottom + pad) { enter(key); return; }
            clearSelection(); return;
          }
          select(key); pinned = true;
          return;
        }
        // desktop: the first click selects and pins the door, a second one on the same door opens it
        if (pinned && activeKey === key) { enter(key); return; }
        select(key); pinned = true;
      });
      el.querySelector('.door__enter').addEventListener('click', function (e) { e.stopPropagation(); enter(key); });
    });
    stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !pinned) clearSelection(); });

    // language switched: re-write whatever is on screen
    document.addEventListener('langchange', function () {
      if (activeKey && !busy) {
        var k = activeKey, keepPinned = pinned;
        activeKey = null;                                   // force a re-render
        select(k); pinned = keepPinned;
        requestAnimationFrame(fitGaps);
      }
      if (!room.hidden && openDoor) {
        renderRoom(openDoor.getAttribute('data-door'));
        room.classList.add('is-ready');
      }
    });

    // other parts of the page (e.g. "See my work") can ask for the default state
    // (hover previews pause briefly, so doors that scroll under a resting mouse don't light up)
    var hoverPausedUntil = 0;
    document.addEventListener('doors:reset', function () { hoverPausedUntil = Date.now() + 1600; clearSelection(); });

    // Click / tap anywhere outside the selected door → back to all four doors.
    // Doors handle their own clicks (another door = switch), and the details panel stays open when clicked.
    document.addEventListener('click', function (e) {
      if (!activeKey || busy || !room.hidden) return;
      var t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest('.door') || t.closest('.door-info')) return;
      clearSelection();
    });

    // Inside a door: no back button. Click / tap outside the content (or press Esc) to return.
    room.addEventListener('click', function (e) {
      if (busy) return;
      var t = e.target;
      // text and real project cards stay; empty space and empty project slots count as outside
      if (t.closest('.room__title, .room__quote, .room__intro, .room__projects-head h3, .project-card, .showcase__media, .showcase__text, .reels__head, .reels__tabs, .reels__empty, .ad, .yt-latest__card, .chef-story__p, .chef-story__title, .camp-view, .yt-stats, .yt-series__head, video, a, button')) return;
      leave();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!room.hidden) leave();
      else if (activeKey) clearSelection();
    });

    // menu links (#web, #photo, …) scroll to the doors and select that door
    function fromHash() {
      var k = location.hash.replace('#', '');
      if (DOORS[k]) document.dispatchEvent(new CustomEvent('sanad:hash', { detail: k }));   // the tiles (cinema.js) open it
    }
    window.addEventListener('hashchange', fromHash);


    if (location.hash) fromHash();
  }

  })();

  /* ---------- Header tone: dark glass bar over any dark section ---------- */
  var headerBar = document.querySelector('.site-header');
  var darkSections = Array.prototype.slice.call(document.querySelectorAll('[data-dark-section]'));
  function headerTone() {
    var h = headerBar ? headerBar.offsetHeight : 70, on = false;
    darkSections.forEach(function (sec) { var r = sec.getBoundingClientRect(); if (r.top <= h && r.bottom > h) on = true; });
    root.classList.toggle('header-dark', on);
  }
  window.addEventListener('scroll', headerTone, { passive: true });
  window.addEventListener('resize', headerTone);
  headerTone();

  (function () {   // own scope for the timeline
  /* =========================================================
     10. SECTION 03 — Let's go back in time
     Everything follows the real scroll position (both ways):
     the milestone crossing the reading line becomes active →
     the year rolls (only the digits that change), the date and
     counter update, the dot travels along the rail, and the
     background eases to that milestone's tone.
     ========================================================= */
  var story = document.querySelector('.story');
  if (story) {
    var stones = Array.prototype.slice.call(story.querySelectorAll('.milestone'));
    var yearEl = story.querySelector('[data-year-display]');
    var dateEl = story.querySelector('[data-date-display]');
    var countEl = story.querySelector('[data-count]');
    var barEl = story.querySelector('[data-bar]');
    var rail = story.querySelector('.story__rail');
    var ticks = story.querySelector('.story__ticks');
    var leftCol = story.querySelector('.story__left');
    var current = -1, digits = [], queued = false;

    // build the odometer: one rolling strip 0–9 per digit
    function buildYear(year) {
      yearEl.textContent = '';
      digits = String(year).split('').map(function (ch) {
        var win = document.createElement('span'); win.className = 'digit';
        var strip = document.createElement('span'); strip.className = 'digit__strip';
        for (var n = 0; n <= 9; n++) { var d = document.createElement('span'); d.textContent = n; strip.appendChild(d); }
        win.appendChild(strip); yearEl.appendChild(win);
        strip.style.transform = 'translateY(' + (-parseInt(ch, 10)) + 'em)';
        return { win: win, strip: strip, value: parseInt(ch, 10) };
      });
    }
    function setYear(year) {
      String(year).split('').forEach(function (ch, i) {
        var d = digits[i], v = parseInt(ch, 10);
        if (!d || d.value === v) return;
        d.value = v;
        d.win.classList.add('is-rolling');
        d.strip.style.transform = 'translateY(' + (-v) + 'em)';
        setTimeout(function () { d.win.classList.remove('is-rolling'); }, 900);
      });
    }
    buildYear(stones[0].getAttribute('data-year'));

    function dateText(m) {
      var d = m.getAttribute('data-date'), k = 'date.' + d;
      return isAr() && t(k) !== k ? t(k) : d;
    }
    document.addEventListener('langchange', function () { if (current >= 0) dateEl.textContent = dateText(stones[current]); });
    function activate(i) {
      if (i === current) return;
      var first = current === -1;
      current = i;
      var m = stones[i];
      stones.forEach(function (el, k) {
        el.classList.toggle('is-active', k === i);
        el.classList.toggle('is-past', k < i);
      });
      setYear(m.getAttribute('data-year'));
      countEl.textContent = String(i + 1).padStart(2, '0');
      // date label fades out and back in with the new text
      var date = dateText(m);
      if (first || reduceMotion.matches) dateEl.textContent = date;
      else {
        dateEl.classList.add('is-swapping');
        setTimeout(function () { dateEl.textContent = date; dateEl.classList.remove('is-swapping'); }, 220);
      }
      story.style.setProperty('--tl-bg', m.getAttribute('data-bg'));
      story.style.setProperty('--tl-glow', m.getAttribute('data-glow'));
    }

    function update() {
      queued = false;
      var vh = window.innerHeight;
      // the "reading line": a bit above the middle (under the sticky year bar on phones)
      var mobile = window.matchMedia('(max-width: 960px)').matches;
      var ref = mobile ? (leftCol.getBoundingClientRect().bottom + (vh - leftCol.getBoundingClientRect().bottom) * 0.32) : vh * 0.45;
      var tops = stones.map(function (el) { return el.getBoundingClientRect().top; });
      var idx = 0;
      for (var i = 0; i < tops.length; i++) if (tops[i] <= ref) idx = i;
      activate(idx);
      // continuous progress through the timeline (0 → 1)
      var p = (ref - tops[0]) / Math.max(1, tops[tops.length - 1] - tops[0]);
      p = Math.max(0, Math.min(1, p));
      barEl.style.setProperty('--p', p.toFixed(4));
      if (ticks) story.style.setProperty('--tick-rot', (p * 90).toFixed(2) + 'deg');
      // the glowing dot sits where the reading line crosses the rail
      var rr = rail.getBoundingClientRect();
      var y = Math.max(0, Math.min(rr.height, ref - rr.top));
      rail.style.setProperty('--dot-y', y.toFixed(1) + 'px');
    }
    function onScroll() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // only do work while the section is near the screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { if (en[0].isIntersecting) onScroll(); }, { rootMargin: '200px 0px' }).observe(story);
    }
    update();
  }
  })();

  /* =========================================================
     11. Closing section + contact page
     ========================================================= */
  (function () {
    // ---- contact links (from CONTACT above; empty = "soon", not clickable) ----
    function contactHref(kind, v) {
      if (!v) return '';
      if (kind === 'email') return 'mailto:' + v;
      if (kind === 'whatsapp') return 'https://wa.me/' + String(v).replace(/\D/g, '');
      if (kind === 'phone') return 'tel:+' + String(v).replace(/\D/g, '');
      return v;
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-contact]'), function (a) {
      var kind = a.getAttribute('data-contact'), href = contactHref(kind, CONTACT[kind]);
      if (href) {
        a.href = href;
        if (kind !== 'email' && kind !== 'phone') { a.target = '_blank'; a.rel = 'noopener'; }
      } else {
        a.removeAttribute('href');
        a.classList.add('is-missing');
        a.setAttribute('aria-disabled', 'true');
        a.title = 'Coming soon';
      }
    });
    function soonLabels() {
      Array.prototype.forEach.call(document.querySelectorAll('[data-contact].is-missing'), function (a) {
        a.setAttribute('data-soon', t('contact.soon'));
        a.title = t('room.soon');
      });
    }
    soonLabels();
    document.addEventListener('langchange', soonLabels);

    // ---- local time in the footer ----
    var mirror = document.querySelector('[data-clock-mirror]');
    if (mirror) {
      var tick = function () {
        try { mirror.textContent = new Intl.DateTimeFormat(isAr() ? 'ar-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()); }
        catch (e) { mirror.textContent = new Date().toTimeString().slice(0, 5); }
      };
      everyMinute(tick);
      document.addEventListener('langchange', tick);
    }

    // ---- reveal on scroll (plays once) ----
    var revealEls = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window) {
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); ro.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
      Array.prototype.forEach.call(revealEls, function (el) { ro.observe(el); });
    } else {
      Array.prototype.forEach.call(revealEls, function (el) { el.classList.add('is-in'); });
    }

    // ---- "See my work": smooth to the top of the doors, all four in their default state ----
    Array.prototype.forEach.call(document.querySelectorAll('[data-see-work]'), function (btn) {
      btn.addEventListener('click', function (e) {
        var target = document.getElementById('work');
        if (!target) return;
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('doors:reset'));
        window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      });
    });

    // ---- project inquiry form ----
    var form = document.querySelector('[data-inquiry]');
    if (!form) return;
    var statusEl = form.querySelector('[data-form-status]');
    var submitBtn = form.querySelector('[data-submit]');
    var sent = document.querySelector('[data-sent]');
    var sending = false, tried = false, sentWho = null;
    // success message, written in the current language (text only — no HTML from the visitor)
    function renderSent() {
      if (!sentWho) return;
      sent.querySelector('[data-sent-title]').textContent = t('sent.title', { name: sentWho.name ? (isAr() ? ' ' : ', ') + sentWho.name : '' });
      var p = sent.querySelector('[data-sent-text]'), parts = t('sent.text').split('{email}');
      p.textContent = '';
      p.appendChild(document.createTextNode(parts[0]));
      var b = document.createElement('strong'); b.textContent = sentWho.email; b.dir = 'ltr'; p.appendChild(b);
      p.appendChild(document.createTextNode(parts[1] || ''));
    }
    document.addEventListener('langchange', function () {
      if (tried) rules.forEach(function (r) { check(r); });
      if (lastStatus) setStatus(lastStatus.key, lastStatus.vars, lastStatus.err);
      if (!sending) form.querySelector('[data-submit-label]').textContent = t('form.send');
      if (!sent.hidden) renderSent();
    });
    form.querySelector('[data-submit-label]').textContent = t('form.send');
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    var rules = [
      { name: 'name', field: form.querySelector('#f-name'), test: function (v) { return v.trim().length >= 2; }, msg: function () { return t('form.err.name'); } },
      { name: 'email', field: form.querySelector('#f-email'), test: function (v) { return v.trim() !== '' && EMAIL_RE.test(v.trim()); },
        msg: function (v) { return v.trim() === '' ? t('form.err.emailEmpty') : t('form.err.emailBad'); } },
      { name: 'service', group: true, test: function () { return !!form.querySelector('input[name="service"]:checked'); }, msg: function () { return t('form.err.service'); } },
      { name: 'message', field: form.querySelector('#f-message'), test: function (v) { return v.trim().length >= 10; },
        msg: function (v) { return v.trim() === '' ? t('form.err.messageEmpty') : t('form.err.messageShort'); } }
    ];
    function boxFor(r) { return r.group ? form.querySelector('input[name="service"]').closest('.field') : r.field.closest('.field'); }
    function check(r) {
      var v = r.group ? '' : r.field.value, ok = r.test(v), box = boxFor(r);
      var err = box.querySelector('.field__error');
      box.classList.toggle('is-invalid', !ok);
      if (r.field) r.field.setAttribute('aria-invalid', ok ? 'false' : 'true');
      err.textContent = ok ? '' : (typeof r.msg === 'function' ? r.msg(v) : r.msg);
      return ok;
    }
    rules.forEach(function (r) {
      var els = r.group ? form.querySelectorAll('input[name="service"]') : [r.field];
      Array.prototype.forEach.call(els, function (el) {
        el.addEventListener(r.group ? 'change' : 'input', function () { if (tried) check(r); });
        if (!r.group) el.addEventListener('blur', function () { if (tried || el.value) check(r); });
      });
    });

    var lastStatus = null;                                   // { key, vars } so it can be re-translated
    function setStatus(key, vars, isError) {
      lastStatus = key ? { key: key, vars: vars, err: isError } : null;
      statusEl.textContent = key ? t(key, vars) : '';
      statusEl.classList.toggle('is-error', !!isError);
    }
    function setSending(on) {
      sending = on;
      form.classList.toggle('is-sending', on);
      submitBtn.disabled = on;
      submitBtn.setAttribute('aria-busy', on ? 'true' : 'false');
      form.querySelector('[data-submit-label]').textContent = on ? t('form.sending') : t('form.send');
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (sending) return;                                   // no double submissions
      tried = true;
      setStatus(null);
      var firstBad = null;
      rules.forEach(function (r) { if (!check(r) && !firstBad) firstBad = r; });
      if (firstBad) {
        var focusEl = firstBad.group ? form.querySelector('input[name="service"]') : firstBad.field;
        boxFor(firstBad).scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
        try { focusEl.focus({ preventScroll: true }); } catch (err) { focusEl.focus(); }
        return;
      }
      // Honest: if no inbox is connected yet, say so — never fake a success.
      if (!CONTACT.formEndpoint) {
        setStatus('form.notConnected', null, true);
        return;
      }
      setSending(true);
      try {
        var res = await fetch(CONTACT.formEndpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        var data = null;
        try { data = await res.json(); } catch (err) {}
        if (!res.ok) {
          var why = data && data.errors && data.errors.length ? data.errors.map(function (x) { return x.message; }).join(' ') : '';
          throw new Error(why || 'server');
        }
        // confirmed delivery → success state
        sentWho = { name: form.querySelector('#f-name').value.trim().split(' ')[0], email: form.querySelector('#f-email').value.trim() };
        renderSent();
        form.hidden = true;
        sent.hidden = false;
        try { sent.focus({ preventScroll: true }); } catch (err) {}
        sent.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
        form.reset(); tried = false;
      } catch (err) {
        var offline = err instanceof TypeError;               // network failure
        if (offline) setStatus('form.offline', null, true);
        else setStatus('form.failed', { why: err.message && err.message !== 'server' ? ' (' + err.message + ')' : '' }, true);
      } finally {
        setSending(false);
      }
    });

    var again = document.querySelector('[data-send-another]');
    if (again) again.addEventListener('click', function () {
      sent.hidden = true; form.hidden = false; setStatus(null);
      form.querySelector('#f-name').focus();
    });
  })();
})();
