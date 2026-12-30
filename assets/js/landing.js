/* Penumbra landing: scroll reading, charts, the eclipse hero, starfield, nebulae and pointer glow. */
(function () {
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  // phones and tablets: a lighter page (2026-12-30, the user found mobile laggy). The starfield draws at 1x with fewer
  // stars and twinkles at ~10fps, the nebulae paint once without their flowing sway, and landing.css drops the grain,
  // the glass blur, and the heaviest filters under the same query
  var lite = window.matchMedia && window.matchMedia("(max-width: 760px), (hover: none) and (pointer: coarse)").matches;

  /* ---------- Hero: the moon slides across a screen-filling sun; at totality the rim lights, then bursts
     outward into the page's colors as the second headline arrives ---------- */
  var hero = document.querySelector(".hero");
  var stage = document.querySelector(".hero__stage");

  var tallHero = window.matchMedia("(max-aspect-ratio: 1/1)");
  function heroFrame() {
    var r = hero.getBoundingClientRect();
    var span = hero.offsetHeight - stage.offsetHeight; // the stage runs a strip past the screen's foot
    var p = reduceMotion ? 1 : clamp(-r.top / span, 0, 1);
    var cover = smooth(p / 0.52);
    var b = clamp((p - 0.52) / 0.24, 0, 1);
    stage.style.setProperty("--cover", cover.toFixed(4));
    // nothing lights until the moon is dead center (cover hits 1 at p = 0.52), or the ring would cross the moon
    stage.style.setProperty("--ring", clamp((p - 0.52) / 0.03, 0, 1).toFixed(3));
    stage.style.setProperty("--burst", (1 - Math.pow(1 - b, 3)).toFixed(4)); // explosive: fast, then settling
    stage.classList.toggle("is-burst", b > 0); // the corona and rays only paint once the burst has begun
    nav.classList.toggle("is-blend", b === 0); // the nav inverts over the sun only while the sky is black and white
    navOnSun(b === 0);
    stage.style.setProperty("--flash", Math.sin(Math.PI * clamp((p - 0.52) / 0.16, 0, 1)).toFixed(4));
    // the headline fades as the burst begins, then the second one comes out from behind the moon in its place (easing
    // out, as if pushed clear of it)
    stage.style.setProperty("--gone", smooth(clamp((p - 0.52) / 0.1, 0, 1)).toFixed(3));
    stage.style.setProperty("--after", (1 - Math.pow(1 - clamp((p - 0.66) / 0.26, 0, 1), 2)).toFixed(3));
    if (rayCv && b > 0) drawRays(1 - Math.pow(1 - b, 3));
  }

  /* Phones: the burst's rays drawn on a canvas the size of the screen. As CSS (.eclipse__rays, a conic-gradient mask on a
     layer over 2,000px square) a phone rastered the mask at low resolution and stretched it, so the rays came out in
     stair-steps (the user's screenshot, references/10179.png, 2026-12-30). Here the same pattern, the same colors, sectors,
     thin rays, and radial falloff, is painted at the screen's own density: the angular pattern once per size, then each
     frame of the burst only the falloff, which grows with it. */
  var rayCv = null, rayPat = null, rayKey = "", rayK = -1, rayGeo = null;
  if (lite && window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype.createConicGradient) {
    var raysEl = stage.querySelector(".eclipse__rays");
    rayCv = document.createElement("canvas"); rayCv.className = "eclipse__raycv"; rayCv.setAttribute("aria-hidden", "true");
    raysEl.parentNode.insertBefore(rayCv, raysEl.nextSibling);
    stage.classList.add("has-raycv");
  }
  var MARK = [[0, "#ffaa40"], [25, "#ff7a3c"], [45, "#ff5478"], [85, "#ff4438"], [130, "#ff7a3c"], [180, "#ffd25a"], [220, "#ffe07a"],
              [260, "#ffaa40"], [305, "#ff7aaa"], [335, "#ff5478"], [360, "#ffaa40"]];
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function markAt(d) { for (var i = 1; i < MARK.length; i++) if (d <= MARK[i][0]) { var a = MARK[i - 1], b = MARK[i], t = (d - a[0]) / (b[0] - a[0]), ca = hex(a[1]), cb = hex(b[1]); return [0, 1, 2].map(function (k) { return Math.round(ca[k] + (cb[k] - ca[k]) * t); }); } return hex(MARK[0][1]); }
  function tri(d, stops) { // a repeating profile: stops [[deg, alpha] ...] over one period, linear between
    var per = stops[stops.length - 1][0], x = ((d % per) + per) % per;
    for (var i = 1; i < stops.length; i++) if (x <= stops[i][0]) { var a = stops[i - 1], b = stops[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(1e-6, b[0] - a[0]); }
    return stops[0][1];
  }
  function rayAlpha(d) { // the CSS mask's three conic layers: sectors x (thin rays + offset rays)
    var sector = tri(d - 10, [[0, 1], [11, 0.3], [19, 1], [31, 0.55], [43, 1]]);
    var thin = tri(d, [[0, 1], [0.5, 1], [1.3, 0], [4.1, 0]]);
    var off = tri(d - 1.7, [[0, 0.7], [1.1, 0.7], [2, 0], [7.3, 0]]);
    return sector * Math.min(1, thin + off * (1 - thin));
  }
  function layoutRays() {
    var er = rayCv.parentNode.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    var w = stage.clientWidth, h = stage.clientHeight, dpr = Math.min(3, window.devicePixelRatio || 1);
    if (w * h * dpr * dpr > 4.2e6) dpr = Math.sqrt(4.2e6 / (w * h));
    rayGeo = { cx: er.left + er.width / 2 - sr.left, cy: er.top + er.height / 2 - sr.top, D: er.height, dpr: dpr };
    var key = w + "x" + h + "@" + dpr.toFixed(2) + ":" + Math.round(rayGeo.cx) + "," + Math.round(rayGeo.cy);
    rayCv.style.left = (sr.left - er.left) + "px"; rayCv.style.top = (sr.top - er.top) + "px";
    rayCv.style.width = w + "px"; rayCv.style.height = h + "px";
    if (key === rayKey) return;
    rayKey = key; rayK = -1;
    rayCv.width = Math.round(w * dpr); rayCv.height = Math.round(h * dpr);
    rayPat = rayPat || document.createElement("canvas");
    rayPat.width = rayCv.width; rayPat.height = rayCv.height;
    var g = rayPat.getContext("2d"), cg = g.createConicGradient(-Math.PI / 2, rayGeo.cx * dpr, rayGeo.cy * dpr);
    for (var d = 0; d <= 360; d += 0.1) { var c = markAt(d), al = rayAlpha(d); cg.addColorStop(Math.min(1, d / 360), "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + al.toFixed(3) + ")"); }
    g.clearRect(0, 0, rayPat.width, rayPat.height); g.fillStyle = cg; g.fillRect(0, 0, rayPat.width, rayPat.height);
  }
  function drawRays(burst) {
    var k = 0.62 + burst * 0.62;
    if (!rayGeo || Math.abs(k - rayK) > 0.002 || rayKey.indexOf(stage.clientWidth + "x") !== 0) layoutRays(); else return;
    rayK = k;
    var G = rayGeo, x = rayCv.getContext("2d"), R = 1.1 * k * G.D * G.dpr;
    x.globalCompositeOperation = "copy"; x.drawImage(rayPat, 0, 0);
    x.globalCompositeOperation = "destination-in";
    var rg = x.createRadialGradient(G.cx * G.dpr, G.cy * G.dpr, 0, G.cx * G.dpr, G.cy * G.dpr, R);
    [[0, 0], [0.18, 0], [0.22, 1], [0.4, 1], [0.62, 0.5], [0.94, 0], [1, 0]].forEach(function (st) { rg.addColorStop(st[0], "rgba(0,0,0," + st[1] + ")"); });
    x.fillStyle = rg; x.fillRect(0, 0, rayCv.width, rayCv.height);
    x.globalCompositeOperation = "source-over";
  }

  // is the nav's button over the white sun (and not yet under the moon)? Its hover glow is inverted there
  var navBtn = document.querySelector(".nav__links .btn");
  function navOnSun(blend) {
    var r = navBtn.getBoundingClientRect(), on = false;
    if (blend && r.width) {
      var sunHit = false, moonHit = false;
      document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).forEach(function (h) {
        if (h.classList.contains("eclipse__sun")) sunHit = true;
        if (h.classList.contains("eclipse__moon")) moonHit = true;
      });
      on = sunHit && !moonHit;
    }
    navBtn.classList.toggle("is-onsun", on);
  }

  /* The headline set against the sun: "Risk lies" in open space, "in shadow." inside the disc, so the shadow's edge falls
     between the words rather than through them; after the burst "Look around the bend." takes the same places. Each line is
     measured, the disc's chord is checked at its top and bottom, and the type shrinks (--hs) until everything fits.
     "Risk lies" sits at the gutter, ending just above "in shadow."; where the disc leaves no room beside it (tall
     screens) it sits above the disc instead. */
  var copy = document.querySelector(".hero__copy"), sun = document.querySelector(".eclipse__sun");
  var lines = document.querySelectorAll(".hero__title:not(.hero__title--ink) > span"), after = document.querySelectorAll(".hero__after > span");
  function layoutHero() {
    var st = stage.getBoundingClientRect(), sr = sun.getBoundingClientRect();
    if (!st.width || !sr.width) return;
    // the sun is a circle on wide screens and a wide ellipse on tall ones: Rx across, R (= Ry) up and down
    var Rx = sr.width / 2, R = sr.height / 2, cx = sr.left - st.left + Rx, cy = sr.top - st.top + R, H = window.innerHeight; // lay out on the visible screen, not the taller stage
    var g = parseFloat(getComputedStyle(copy).paddingLeft) || 16, navClear = Math.max(76, H * 0.1);
    var pad = R * 0.07, gap = Math.max(14, R * 0.05);
    var half = function (dy) { dy = Math.abs(dy); return dy >= R ? 0 : Rx * Math.sqrt(1 - dy * dy / (R * R)); };
    var far = function (t, b) { return Math.max(Math.abs(t - cy), Math.abs(b - cy)); };          // farthest from the centre
    var near = function (t, b) { return t <= cy && b >= cy ? 0 : Math.min(Math.abs(t - cy), Math.abs(b - cy)); };
    var out = null, hs = 1, tall = tallHero.matches, top = cy - R;
    copy.style.setProperty("--as", "1");
    // Tall windows: one centered stack, "Risk lies" just above the rim and "in shadow." as close under it as the chord allows
    for (var j = 0; tall && j < 14 && !out; j++, hs *= 0.94) {
      copy.style.setProperty("--hs", hs.toFixed(3));
      var v1 = lines[0].offsetWidth, g1 = lines[0].offsetHeight, v2 = lines[1].offsetWidth, g2 = lines[1].offsetHeight;
      // spacing set by the type, not the disc: "Risk lies" keeps a third of a line clear above the rim, "in shadow." sits just
      // under it (the flat rim lets it ride high), and the second headline drops well below, so the pair reads as one phrase
      var side = g2 * 0.3, s1 = top - g1 * 0.36 - g1;
      if (s1 < navClear) continue;
      for (var s2 = top + g2 * 0.1; s2 < cy && v2 / 2 + side > half(far(s2, s2 + g2)); s2 += 2);
      out = { l1x: cx - v1 / 2, l1y: s1, l2x: cx - v2 / 2, l2y: s2 };
    }
    // Wide screens: the rim runs down the screen, so the headline runs across it in the upper part, "Risk lies" ending just
    // short of the rim and "in shadow." starting just inside it, a touch lower; the second headline is one line low in the
    // moon, from the same left edge as "in shadow." (or just inside the rim, which curves away lower down), with the dark
    // of the moon between them.
    for (var m = 0; !tall && m < 14 && !out; m++, hs *= 0.94) {
      copy.style.setProperty("--hs", hs.toFixed(3));
      var u1 = lines[0].offsetWidth, e1 = lines[0].offsetHeight, u2 = lines[1].offsetWidth, e2 = lines[1].offsetHeight;
      var edge = e2 * 0.2, W = st.width;
      var r1 = Math.max(navClear, (H - e2) / 2 - e1 * 0.6), r2 = r1 + e1 * 0.6; // "in shadow." centred on the screen, "Risk lies" stepped up from it, clearly on purpose
      var rim1 = cx - half(near(r1, r1 + Math.max(e1, e2))) - edge, q1 = rim1 - u1;
      var q2 = cx - half(far(r2, r2 + e2)) + edge;
      if (q1 < g || q2 + u2 > W - g) continue;
      // one size for both headlines: "Look around the bend." has to fit left of the rim mid-screen too, so the pair shrinks
      // together (the headline set larger than the second one read as too big beside it)
      var b1 = after[0].offsetWidth, b2 = after[1].offsetWidth, bh = after[0].offsetHeight;
      if (cx - half(near(H / 2 - bh, H / 2)) - edge - b1 < g || cx - half(near(H / 2, H / 2 + bh)) - edge - b2 < g) continue;
      out = { l1x: q1, l1y: r1, l2x: q2, l2y: r2 };
    }
    if (!out) hs = 1;
    for (var k = 0; k < 14 && !out; k++, hs *= 0.94) {
      copy.style.setProperty("--hs", hs.toFixed(3));
      var w1 = lines[0].offsetWidth, h1 = lines[0].offsetHeight, w2 = lines[1].offsetWidth, h2 = lines[1].offsetHeight;
      // "in shadow." as high in the disc as it fits, so it stays close to "Risk lies"
      for (var y2 = cy - 0.55 * R; y2 <= cy - 0.05 * R && !out; y2 += 0.03 * R) {
        var t2 = y2, b2 = y2 + h2;
        if (w2 / 2 + pad > half(far(t2, b2))) continue;
        var t1 = t2 - h1 * 1.02, b1 = t1 + h1, x1 = g;                                           // beside the disc, at the gutter
        if (t1 < navClear || x1 + w1 > cx - half(near(t1, b1)) - gap) {
          b1 = cy - R - gap; t1 = b1 - h1;                                                     // or above it
          if (t1 < navClear) continue;
        }
        out = { l1x: x1, l1y: t1, l2x: cx - w2 / 2, l2y: t2 };
      }
    }
    if (!out) { copy.style.removeProperty("--hs"); return; } // nothing fits: keep the stacked fallback
    // "Look around the bend." waits behind the moon and comes out from behind it after the burst, once the headline has
    // faded: on wide screens sliding left out past the rim in the middle of the screen, each line ending just short of the
    // curve; on tall ones rising up over the rim, centred. It's masked to the outside of the moon's disc (the moon is 0.8% larger than the sun)
    // and narrows on its own (--as) to fit that open sky.
    var a1 = after[0].offsetWidth, a2 = after[1].offsetWidth, ah = after[0].offsetHeight, as, ay1, ay2, ax1, ax2, dx = 0, dy = 0;
    if (tall) {
      as = Math.min(1, (st.width - 2 * g) / Math.max(a1, a2), (top - navClear) / (ah * 2.36));
      ay2 = top - ah * as * 1.36; ay1 = ay2 - ah * as;
      ax1 = cx - a1 * as / 2; ax2 = cx - a2 * as / 2;
      dy = top - ay1 + ah * as * 0.4;
    } else {
      var ae = ah * 0.2, ar = function (y, h) { return cx - half(near(y, y + h)) - ae; }; // the rim beside a line
      as = 1;
      for (var n = 0; n < 2; n++) { // centred on the screen; the rim's room there depends on the size, so settle it twice
        ay1 = H / 2 - ah * as; ay2 = ay1 + ah * as;
        as = Math.min(1, (ar(ay1, ah * as) - g) / a1, (ar(ay2, ah * as) - g) / a2);
      }
      ay1 = H / 2 - ah * as; ay2 = ay1 + ah * as;
      ax1 = ar(ay1, ah * as) - a1 * as; ax2 = ar(ay2, ah * as) - a2 * as;
      dx = Math.max(a1, a2) * as + ae * 2;
    }
    copy.style.setProperty("--as", as.toFixed(3));
    Object.assign(out, { a1x: ax1, a1y: ay1, a2x: ax2, a2y: ay2, adx: dx, ady: dy, mcx: cx, mcy: cy, mrx: Rx * 1.008, mry: R * 1.008 });
    Object.keys(out).forEach(function (key) { copy.style.setProperty("--" + key, out[key].toFixed(1) + "px"); });
  }
  layoutHero();
  window.addEventListener("resize", layoutHero);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutHero);

  /* ---------- Read-as-you-scroll: text darkens word by word, widgets fill in ----------
     The reference's signature move, applied to everything below the hero. */
  var day = document.querySelector(".day");
  var BLOCKS = "p, h2, h3, li, dt, dd, label";
  var UNITS = ".chip";                       // inline widgets revealed whole, like a word
  var TILES = ".spk, .note, .lune, .swan, .sweep, .contact__form, .split__q, .part, .split__fused"; // revealed whole, text included
  var reads = [], tiles = [];

  function splitWords(root, units) {
    Array.prototype.slice.call(root.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        if (!node.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement("span");
          w.className = "w";
          w.textContent = part;
          frag.appendChild(w);
          units.push(w);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        if (node.matches(UNITS)) { node.classList.add("w"); units.push(node); return; }
        if (node.matches("svg, input, textarea, select, .btn") || node.matches(BLOCKS)) return;
        splitWords(node, units);
      }
    });
  }

  if (day && !reduceMotion) {
    day.querySelectorAll(BLOCKS).forEach(function (el) {
      if (el.querySelector(BLOCKS) || el.closest(TILES)) return; // innermost free-standing text only
      var units = [];
      splitWords(el, units);
      if (units.length) reads.push({ el: el, units: units, n: -1 });
    });
    day.querySelectorAll(TILES).forEach(function (el) {
      if (el.parentElement.closest(TILES)) return; // outermost tiles only
      el.classList.add("tile");
      tiles.push({ el: el, on: null });
    });
  }

  // Every word gets a place in reading order: its line's page position, plus how far along the line it
  // sits (as a fraction of one line height). One reading line sweeps down the page, so a paragraph can't
  // start before the one above it is done. Measured once per layout, not per frame.
  var READ_LINE = 0.7; // share of the viewport height
  function measureReads() {
    var sy = window.scrollY;
    reads.forEach(function (r) {
      var bb = r.el.getBoundingClientRect(), w = Math.max(1, bb.width);
      r.top = bb.top + sy; r.bottom = bb.bottom + sy;
      r.keys = r.units.map(function (u) {
        var b = u.getBoundingClientRect();
        return b.top + sy + (b.left - bb.left) / w * b.height;
      });
      r.n = -1;
    });
  }

  function readFrame() {
    var vh = window.innerHeight, sy = window.scrollY;
    var atEnd = sy + vh >= document.documentElement.scrollHeight - 4;
    var line = sy + vh * READ_LINE;
    reads.forEach(function (r) {
      if (!r.keys || r.bottom < sy - vh || r.top > sy + vh * 2) return; // far off screen: leave as is
      var lim = atEnd && r.top < sy + vh ? Infinity : line; // the page can't scroll further: finish what's visible
      var n = 0;
      while (n < r.keys.length && r.keys[n] < lim) n++;
      if (n === r.n) return;
      r.units.forEach(function (u, i) { u.classList.toggle("on", i < n); });
      r.n = n;
    });
    tiles.forEach(function (o) {
      // a tile appears in one go once its top crosses 85% of the viewport
      var top = o.el.getBoundingClientRect().top;
      var on = top < vh * 0.85 || (atEnd && top < vh);
      if (on === o.on) return;
      o.el.classList.toggle("on", on);
      o.on = on;
    });
  }

  /* ---------- Here's the plan: the constellation's lines draw themselves the first time it comes into view ---------- */
  (function () {
    var fig = document.querySelector(".cst");
    if (!fig || reduceMotion) return;
    fig.classList.add("is-waiting");
    function check() {
      var r = fig.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.85 && r.bottom > 0) {
        fig.classList.remove("is-waiting"); fig.classList.add("is-drawn");
        window.removeEventListener("scroll", check);
      }
    }
    window.addEventListener("scroll", check, { passive: true });
    check();
  })();

  /* ---------- Rigor charts: lines draw themselves once, left to right, when scrolled into view ---------- */
  (function () {
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var charts = Array.prototype.slice.call(document.querySelectorAll(".calib, .horizon"));
    if (still || !charts.length) return;
    // a clip reveal works for solid, dashed and dotted lines alike
    function clip(el, k) { el.style.clipPath = "inset(-10% " + ((1 - k) * 110 - 10).toFixed(2) + "% -10% -10%)"; }
    charts.forEach(function (c) {
      c.querySelectorAll(".draw").forEach(function (el) { clip(el, 0); });
      c.querySelectorAll(".draw-label").forEach(function (el) { el.style.opacity = 0; });
    });
    function draw(c) {
      var parts = Array.prototype.slice.call(c.querySelectorAll(".draw"));
      var labels = Array.prototype.slice.call(c.querySelectorAll(".draw-label"));
      var t0 = Date.now(), D = 1300;
      (function step() {
        var done = true;
        parts.forEach(function (el) {
          var delay = parseFloat(el.style.getPropertyValue("--d")) * 1000 || 0;
          var k = Math.max(0, Math.min(1, (Date.now() - t0 - delay) / D));
          clip(el, 1 - Math.pow(1 - k, 3));
          if (k < 1) done = false;
        });
        labels.forEach(function (el) { // each label fades in while its line draws past it
          var delay = parseFloat(el.style.getPropertyValue("--d")) * 1000 || 0;
          var k = Math.max(0, Math.min(1, (Date.now() - t0 - delay - D * 0.25) / (D * 0.5)));
          el.style.opacity = k.toFixed(2);
          if (k < 1) done = false;
        });
        if (!done) setTimeout(step, 16);
        else parts.forEach(function (el) { el.style.clipPath = ""; });
      })();
    }
    function check() {
      charts = charts.filter(function (c) {
        var r = c.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.85 && r.bottom > 0) { draw(c); return false; }
        return true;
      });
      if (!charts.length) window.removeEventListener("scroll", check);
    }
    window.addEventListener("scroll", check, { passive: true });
    check();
  })();

  /* ---------- Rigor: our forecasts against another, taking turns every six seconds. The title and the note beneath change with it; both keep the height of their longest version, so the
     row never jumps. The bars rise once the tile comes into view. ---------- */
  (function () {
    var tile = document.querySelector(".edge-tile");
    if (!tile) return;
    var CASES = [
      { t: "Clashes between Pakistan and Afghanistan", note: "Clashes began October 11, 2025. Forecast 40 days before.", us: 86, them: 32, who: "News-only forecast" },
      { t: "A new high representative for Bosnia takes office", note: "No new high representative had taken office by September 7, 2026.", us: 40, them: 93, who: "Prediction market" },
      { t: "El Niño is stronger than it was in July", note: "Confirmed in a NOAA report on August 13, 2026.", us: 69, them: 15, who: "News-only forecast" }
    ];
    var title = tile.querySelector(".edge__t"), note = tile.querySelector(".edge__note");
    var svg = tile.querySelector(".edge"), them = tile.querySelector(".edge__them");
    var bars = tile.querySelectorAll(".edge__bar"), vals = tile.querySelectorAll(".edge__val");
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var cur = 0, shown = [0, 0];
    function fit() { // reserve the tallest version's height for the title and the note
      [[title, "t"], [note, "note"]].forEach(function (pair) {
        var el = pair[0], keep = el.textContent, h = 0;
        el.style.minHeight = "";
        CASES.forEach(function (c) { el.textContent = c[pair[1]]; h = Math.max(h, el.offsetHeight); });
        el.textContent = keep;
        el.style.minHeight = h + "px";
      });
    }
    fit();
    window.addEventListener("resize", fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    // each bar's width, its figure's place past the end, and the figure itself move together; the width changes rather
    // than a scale, which squashed the rounded tips of short bars
    function draw(n, p) {
      bars[n].setAttribute("width", (3 + p * 1.8).toFixed(2)); // 3 hides under the clip at the axis; 180 units is 100%
      vals[n].setAttribute("x", (26.5 + p * 1.8).toFixed(2));
      vals[n].textContent = Math.round(p) + "%";
    }
    function move(n, from, to) {
      if (still) { draw(n, to); return; }
      var t0 = performance.now();
      (function f(now) {
        var k = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3);
        draw(n, from + (to - from) * e);
        if (k < 1) requestAnimationFrame(f);
      })(t0);
    }
    function set(i) {
      var c = CASES[i], v = [c.us, c.them];
      [0, 1].forEach(function (n) {
        move(n, shown[n], v[n]);
        shown[n] = v[n];
      });
      svg.setAttribute("aria-label", "Penumbra gave " + c.us + "%; " + (c.who === "Prediction market" ? "the prediction market" : "a news-only forecast") + " gave " + c.them + "%");
    }
    function next() {
      cur = (cur + 1) % CASES.length;
      tile.classList.add("is-swap"); // the words fade out, change, and come back as the bars move
      setTimeout(function () {
        title.textContent = CASES[cur].t;
        note.textContent = CASES[cur].note;
        them.textContent = CASES[cur].who;
        tile.classList.remove("is-swap");
      }, 250);
      set(cur);
    }
    function start() {
      set(0);
      setInterval(function () { if (!document.hidden) next(); }, 6000);
    }
    if (!("IntersectionObserver" in window)) { start(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { io.disconnect(); start(); }
    }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(svg);
  })();

  /* ---------- Nav theme follows the section under it ---------- */
  var nav = document.querySelector(".nav");
  var lastY = window.scrollY;
  function navFrame() {
    var hb = hero.getBoundingClientRect().bottom, y = window.scrollY, dy = y - lastY;
    nav.classList.toggle("is-scrolled", hb <= nav.offsetHeight); // frosted only once the hero has gone by underneath it
    // hide on the way down, show on the way up; it stays put until the hero's bottom edge has passed it, and with the menu open
    if (hb > nav.offsetHeight || nav.classList.contains("is-open")) nav.classList.remove("is-hidden");
    else if (dy > 4) nav.classList.add("is-hidden");
    else if (dy < -4) nav.classList.remove("is-hidden");
    if (Math.abs(dy) > 4) lastY = y;
  }

  var ticking = false;
  function onScroll() {
    navFrame(); readFrame(); // cheap, and must never lag behind the page
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      heroFrame();
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  // word positions shift whenever the layout does (resize, late fonts)
  var remeasure = 0;
  function relayout() { cancelAnimationFrame(remeasure); remeasure = requestAnimationFrame(function () { measureReads(); readFrame(); }); }
  measureReads();
  if (window.ResizeObserver) new ResizeObserver(relayout).observe(document.body);
  else window.addEventListener("resize", relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".nav__toggle"), closing = 0;
  // the panel drops open and folds back up (landing.css); while it folds, the nav stays out of its inverted blend
  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    clearTimeout(closing);
    nav.classList.toggle("is-closing", !open);
    if (!open) closing = setTimeout(function () { nav.classList.remove("is-closing"); }, 320);
  }
  toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
  document.querySelectorAll(".nav__links a").forEach(function (a) {
    a.addEventListener("click", function () { setMenu(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
  });

  /* ---------- Decision lab preview heatmap (the old workbench card's) ----------
     It fills the space the card's neighbours leave under its line. The number of columns and rows follows that space, so
     the squares stay close to one shape at any window size (six rows of eight on a wide screen), then stretch a little
     to fill it exactly. */
  var heat = document.querySelector("[data-heat]");
  if (heat) {
    var vals = [.12,.08,.31,.05,.62,.18,.09,.22, .41,.12,.08,.71,.15,.05,.33,.10,
                .06,.44,.19,.09,.07,.28,.52,.14, .23,.05,.11,.36,.83,.17,.06,.09,
                .14,.27,.06,.48,.21,.11,.39,.04];
    var hue = DB_rng(29); hue(); // skip the first draw, which is tiny for a small seed
    var more = DB_rng(53); // readings past the first forty, mostly low like the rest
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var cells = [];
    var addCell = function () {
      var i = cells.length, v = i < vals.length ? vals[i] : Math.pow(more(), 2.2) * 0.8;
      var c = document.createElement("span"), h = hue(); // each cell's hue at random from the palette (seeded, so the same every visit)
      c.style.background = heatColor(v, h);
      heat.appendChild(c);
      // about four in five cells swing slowly around their reading, clearly enough to read as live, each on its own period and phase
      cells.push({ el: c, base: v, h: h, amp: Math.random() < 0.2 ? 0 : 0.12 + Math.random() * 0.2, per: 3500 + Math.random() * 5000, ph: Math.random() * Math.PI * 2 });
    };
    var fitHeat = function () {
      var box = heat.getBoundingClientRect(), W = box.width, H = box.height, gap = 3;
      if (!W || !H) return;
      var cols = Math.max(6, Math.min(10, Math.round((W + gap) / (30 + gap)))); // at most ten across: wider boxes get bigger squares, not more
      var cellW = (W - (cols - 1) * gap) / cols;
      var rows = Math.max(3, Math.min(6, Math.round((H + gap) / (cellW / 1.15 + gap))));
      heat.style.gridTemplateColumns = "repeat(" + cols + ", 1fr)";
      heat.style.gridTemplateRows = "repeat(" + rows + ", 1fr)";
      while (cells.length < rows * cols) addCell();
      while (cells.length > rows * cols) cells.pop().el.remove();
    };
    fitHeat();
    if (window.ResizeObserver) new ResizeObserver(fitHeat).observe(heat);
    else window.addEventListener("resize", fitHeat);
    if (!calm) {
      var shown = false, last = 0;
      var frame = function (t) {
        if (shown && !document.hidden && t - last > 50) {
          last = t;
          cells.forEach(function (c) {
            if (c.amp) c.el.style.background = heatColor(c.base + c.amp * Math.sin(t / c.per * Math.PI * 2 + c.ph), c.h);
          });
        }
        requestAnimationFrame(frame);
      };
      if (window.IntersectionObserver) {
        new IntersectionObserver(function (es) { shown = es[0].isIntersecting; }).observe(heat);
      } else shown = true;
      requestAnimationFrame(frame);
    }
  }
  /* ---------- Gray swans radar (after the seed deck's slide 6, with no text) ----------
     A beam that turns once every 9 s with a smooth fading tail, specks of dust, and three blips, risks off your
     watchlist, that flare and send out a ring as the beam passes. Runs only while in view; still under reduced motion. */
  var sweep = document.querySelector(".sweep");
  if (sweep) {
    var NS = "http://www.w3.org/2000/svg", RAD = Math.PI / 180;
    var svg = sweep.querySelector(".sweep__svg");
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mk = function (tag, attrs, parent) {
      var e = document.createElementNS(NS, tag);
      for (var key in attrs) e.setAttribute(key, attrs[key]);
      parent.appendChild(e); return e;
    };
    var trail = sweep.querySelector(".sweep__trail"), edge = svg.querySelector(".sweep__edge");
    var dustG = svg.querySelector(".sweep__dust"), dust = [], drnd = DB_rng(41);
    for (var d = 0; d < 64; d++) { // specks between the watchlist and the rim
      var r = 36 + Math.sqrt(drnd()) * 76, th = drnd() * 360;
      var c = mk("circle", { cx: (r * Math.cos(th * RAD)).toFixed(1), cy: (r * Math.sin(th * RAD)).toFixed(1), r: (0.6 + drnd() * 0.7).toFixed(2) }, dustG);
      dust.push({ el: c, a: th, base: 0.16 + drnd() * 0.22 });
    }
    var blipG = svg.querySelector(".sweep__blips"), blips = [];
    [[212, 98], [100, 86], [332, 94]].forEach(function (p) { // [angle, radius]: off the watchlist, out toward the rim
      var x = (p[1] * Math.cos(p[0] * RAD)).toFixed(1), y = (p[1] * Math.sin(p[0] * RAD)).toFixed(1);
      var g = mk("g", { "class": "blip" }, blipG);
      mk("circle", { "class": "blip__ring", cx: x, cy: y, r: 4 }, g);
      mk("circle", { "class": "blip__halo", cx: x, cy: y, r: 6.5 }, g);
      mk("circle", { "class": "blip__core", cx: x, cy: y, r: 2.8 }, g);
      blips.push({ el: g, a: p[0] });
    });
    var beamLit = function (beamA) { // how lit something at angle a is: 1 as the beam's edge passes, fading behind it
      return function (a) { var gap = ((beamA - a) % 360 + 360) % 360; return Math.exp(-gap / 75); };
    };
    var mines = Array.prototype.map.call(svg.querySelectorAll(".sweep__mines circle"), function (c) { // the watchlist's own stars flare too
      return { el: c, a: Math.atan2(+c.getAttribute("cy"), +c.getAttribute("cx")) / RAD };
    });
    var paintSweep = function (beamA) {
      edge.setAttribute("transform", "rotate(" + beamA.toFixed(2) + ")");
      trail.style.setProperty("--beam", (beamA + 90).toFixed(2) + "deg"); // CSS turns from 12 o'clock, SVG from 3
      var lit = beamLit(beamA);
      mines.forEach(function (m) { m.el.style.opacity = (0.3 + 0.7 * lit(m.a)).toFixed(3); });
      blips.forEach(function (b) {
        var f = lit(b.a);
        b.el.style.setProperty("--f", f.toFixed(3));
        b.el.style.setProperty("--r", Math.pow(f, 3).toFixed(3)); // the ring's own, quicker clock: spread and gone in about a second
      });
      dust.forEach(function (s) { s.el.style.opacity = (s.base + 0.5 * lit(s.a)).toFixed(3); });
    };
    paintSweep(-25);
    if (!still) {
      var seen = false, lastS = 0;
      var spin = function (t) {
        if (seen && !document.hidden && t - lastS > 33) { lastS = t; paintSweep((t / 9000 * 360) % 360); }
        requestAnimationFrame(spin);
      };
      if (window.IntersectionObserver) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(sweep);
      else seen = true;
      requestAnimationFrame(spin);
    }
  }
  function heatColor(v, h) {
    // muted like the original panel: brightness follows the reading closely, so most cells sit dark and only a few
    // glow. Each cell has its own random hue from the palette (pink → rose → red → orange → amber), but low readings
    // lean toward dusky rose, as the original ramp did, because dim orange on the dark ground reads as brown
    var SPEC = [[255, 122, 170], [255, 84, 120], [255, 68, 56], [255, 122, 60], [255, 170, 64]];
    v = clamp(v, 0, 1);
    var x = lerp(0.2, clamp(h || 0, 0, 1), Math.min(1, v / 0.5)) * (SPEC.length - 1);
    var i = Math.min(SPEC.length - 2, Math.floor(x)), t = x - i;
    var k = Math.min(1, 0.06 + v * 1.1), BASE = [24, 20, 27];
    var c = SPEC[i].map(function (a, n) { return Math.round(lerp(BASE[n], lerp(a, SPEC[i + 1][n], t), k)); });
    return "rgb(" + c.join(",") + ")";
  }

  /* ---------- Space: starfield, pointer glow, card spotlights ---------- */

  var canvas = document.querySelector(".stars");
  var ctx = canvas.getContext("2d");
  var stars = [], W = 0, H = 0, DPR = 1;
  var pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, seen: false };
  var TINTS = ["255,255,255", "255,255,255", "255,255,255", "255,236,214", "255,224,190", "255,214,220"];
  function seed() {
    DPR = lite ? 1 : Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var n = Math.min(lite ? 220 : 650, Math.round(W * H / (lite ? 1800 : 2600))), rnd = DB_rng(7);
    stars = [];
    for (var i = 0; i < n; i++) {
      var depth = 0.15 + rnd() * 0.85;
      stars.push({ x: rnd() * W, y: rnd() * H, r: 0.3 + depth * depth * 1.1, a: 0.25 + rnd() * 0.65,
                   tw: 1500 + rnd() * 4000, ph: rnd() * 6.3, d: depth, c: TINTS[Math.floor(rnd() * TINTS.length)] });
    }
  }
  function DB_rng(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function drawStars(t) {
    ctx.clearRect(0, 0, W, H);
    var sy = window.scrollY, ox = (pointer.x - 0.5) * 18, oy = (pointer.y - 0.5) * 12;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var y = ((s.y - sy * s.d * 0.12 - oy * s.d) % H + H) % H;
      var x = ((s.x - ox * s.d) % W + W) % W;
      var a = reduceMotion ? s.a : s.a * (0.65 + 0.35 * Math.sin(t / s.tw * 6.283 + s.ph));
      ctx.fillStyle = "rgba(" + s.c + "," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.283); ctx.fill();
    }
  }
  seed();
  window.addEventListener("resize", function () { seed(); drawStars(performance.now()); });

  var glow = document.querySelector(".glow");
  var spots = Array.prototype.slice.call(document.querySelectorAll(".note, .swan, .split__q, .part, .contact__form"));
  spots.forEach(function (el) { el.classList.add("spot"); });
  var lit = null;
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    pointer.tx = e.clientX / window.innerWidth; pointer.ty = e.clientY / window.innerHeight;
    if (!pointer.seen) { pointer.seen = true; pointer.x = pointer.tx; pointer.y = pointer.ty; glow.classList.add("is-on"); }
    var hit = e.target.closest && e.target.closest(".spot");
    if (lit && lit !== hit) lit.classList.remove("is-lit");
    lit = hit;
    if (hit) {
      var b = hit.getBoundingClientRect();
      hit.style.setProperty("--mx", (e.clientX - b.left) + "px");
      hit.style.setProperty("--my", (e.clientY - b.top) + "px");
      hit.classList.add("is-lit");
    }
  }, { passive: true });
  document.addEventListener("pointerleave", function () { glow.classList.remove("is-on"); pointer.seen = false; if (lit) lit.classList.remove("is-lit"); lit = null; });

  // one loop for everything that eases toward the pointer; ~30fps, paused when the tab is hidden
  var lastSky = 0;
  function loop(t) {
    if (!document.hidden && t - lastSky > (lite ? 100 : 32)) {
      lastSky = t;
      if (lite) { drawStars(t); requestAnimationFrame(loop); return; } // no pointer to follow
      pointer.x = lerp(pointer.x, pointer.tx, 0.08); pointer.y = lerp(pointer.y, pointer.ty, 0.08);
      drawStars(t);
      glow.style.transform = "translate(" + (pointer.x * window.innerWidth).toFixed(1) + "px," + (pointer.y * window.innerHeight).toFixed(1) + "px)";
      stage.style.setProperty("--tx", ((pointer.x - 0.5) * -22).toFixed(2) + "px");
      stage.style.setProperty("--ty", ((pointer.y - 0.5) * -16).toFixed(2) + "px");
    }
    requestAnimationFrame(loop);
  }
  if (reduceMotion) {
    drawStars(0);
    window.addEventListener("scroll", function () { requestAnimationFrame(function () { drawStars(0); }); }, { passive: true });
  } else requestAnimationFrame(loop);

  /* ---------- Nebulae: behind the gray swans, and the cloud the page closes on ----------
     Two gas layers and a layer of dark dust lanes from domain-warped fractal noise (wispy rather than blobby),
     painted once at low resolution when the section comes near, plus a full-resolution layer of specks.
     Each nebula gets its own seeds, so no two look alike. */
  document.querySelectorAll(".nebula").forEach(function (box, k) {
    var seed = k ? k * 140 : 2; // the gray swans' 2 (picked by rendering several) blooms evenly round the radar; offsets picked by rendering them: 140 gives the closing cloud a full, wispy body
    var gasA = box.querySelector(".nebula__gas:not(.nebula__gas--b)"), gasB = box.querySelector(".nebula__gas--b");
    var dust = box.querySelector(".nebula__dust"), specks = box.querySelector(".nebula__specks");

    function makeNoise(seed) {
      var rnd = DB_rng(seed * 48271 + 1), perm = new Uint8Array(512), vals = new Float32Array(256), i;
      for (i = 0; i < 256; i++) { perm[i] = i; vals[i] = rnd(); }
      for (i = 255; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
      for (i = 0; i < 256; i++) perm[i + 256] = perm[i];
      return function (x, y) {
        var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
        var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
        xi &= 255; yi &= 255;
        var a = vals[perm[perm[xi] + yi]], b = vals[perm[perm[xi + 1] + yi]];
        var c = vals[perm[perm[xi] + yi + 1]], d = vals[perm[perm[xi + 1] + yi + 1]];
        return lerp(lerp(a, b, u), lerp(c, d, u), v);
      };
    }
    function fbm(n, x, y, oct) {
      var s = 0, a = 0.5, f = 1, norm = 0;
      for (var o = 0; o < oct; o++) { s += a * n(x * f, y * f); norm += a; a *= 0.5; f *= 2.03; }
      return s / norm;
    }
    function warped(n, x, y, t) { // fbm sampled through fbm: streaks and filaments; t evolves the warp (0.42 re-forms the wisps, not the cloud)
      t = t || 0;
      var q1 = fbm(n, x + 1.7 + t * 0.5, y + 9.2 - t * 0.3, 4), q2 = fbm(n, x + 8.3 - t * 0.4, y + 2.8 + t * 0.5, 4);
      return fbm(n, x + 2.4 * q1, y + 2.4 * q2, 5);
    }
    function ramp(stops, t) {
      t = clamp(t, 0, 1) * (stops.length - 1);
      var i = Math.min(stops.length - 2, Math.floor(t)), k = t - i;
      return [0, 1, 2].map(function (c) { return lerp(stops[i][c], stops[i + 1][c], k); });
    }
    var band = function (v, a, b) { return smooth((v - a) / (b - a)); };

    // The fade in and out at the band's top and bottom is drawn into each layer rather than masked in CSS: a pinch-zoom
    // rescaled a CSS mask out of step with the layers and flashed a line of cloud along its edges. Stops are fractions of
    // the box (the old mask's); each layer runs from -10% to 110% of it and slides by its parallax depth (--nb times
    // DEPTH px), so its fade is redrawn against its current offset to stay put on the box, as the mask did.
    var FADE = box.classList.contains("nebula--close")
      ? [[0, 0], [0.07, 0.05], [0.15, 0.2], [0.23, 0.48], [0.31, 0.76], [0.38, 0.93], [0.44, 1], [0.54, 1], [0.76, 0.3], [0.92, 0], [1, 0]]
      : [[0, 0], [0.04, 0.08], [0.09, 0.3], [0.14, 0.62], [0.19, 0.88], [0.24, 1], [0.8, 1], [0.9, 0.5], [1, 0]]; // full from a quarter of the way down, so the cloud backs the whole radar
    var nb = 0; // the band's scroll depth, as --nb
    gasA._k = 40; gasB._k = 60; dust._k = 80; specks._k = 120; // px of slide per unit of --nb, as in landing.css
    function fadeAt(f) { // f: 0 at the box's top, 1 at its bottom
      if (f <= 0 || f >= 1) return 0;
      for (var i = 1; i < FADE.length; i++) if (f <= FADE[i][0]) {
        var a = FADE[i - 1], b = FADE[i]; return a[1] + (b[1] - a[1]) * (f - a[0]) / (b[0] - a[0]);
      }
      return 0;
    }
    var span = 3.4; // noise units across the canvas; render() sets it from the box's width
    function paint(cv, w, h, pixel) {
      cv.width = w; cv.height = h;
      var c = cv.getContext("2d"), img = c.createImageData(w, h), d = img.data;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var px = pixel(x / w * span, y / w * span), o = (y * w + x) * 4;
        d[o] = px[0]; d[o + 1] = px[1]; d[o + 2] = px[2]; d[o + 3] = px[3];
      }
      cv._base = new Uint8ClampedArray(d); // the painting; the visible canvas is a slowly warped, faded copy of it
      cv._out = c.createImageData(w, h);
      drawStill(cv);
      cv.classList.add("is-ready");
    }
    function rowFade(cv) { // each canvas row's fade, for where the layer sits now
      var h = cv.height, Hb = box.clientHeight || 1, top = -0.1 * Hb - nb * cv._k, step = 1.2 * Hb / h, f = new Float32Array(h);
      for (var y = 0; y < h; y++) f[y] = fadeAt((top + (y + 0.5) * step) / Hb);
      return f;
    }
    function drawStill(cv) { // the painting as it is, faded (before the flow starts, and under reduced motion)
      var b = cv._base; if (!b) return;
      var w = cv.width, h = cv.height, o = cv._out.data, fr = rowFade(cv);
      for (var y = 0; y < h; y++) for (var x = 0, i = y * w * 4; x < w; x++, i += 4) {
        o[i] = b[i]; o[i + 1] = b[i + 1]; o[i + 2] = b[i + 2]; o[i + 3] = b[i + 3] * fr[y];
      }
      cv.getContext("2d").putImageData(cv._out, 0, 0);
    }
    function fadeSpecks() { // the specks are drawn once to specks._src and copied in through the fade
      var src = specks._src; if (!src) return;
      var g = specks.getContext("2d"), H = specks.height, y0 = (0.1 + nb * specks._k / (box.clientHeight || 1)) / 1.2 * H;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, specks.width, H);
      g.drawImage(src, 0, 0);
      var fg = g.createLinearGradient(0, y0, 0, y0 + H / 1.2); // the box's top to bottom in this canvas
      FADE.forEach(function (st) { fg.addColorStop(st[0], "rgba(0,0,0," + st[1] + ")"); });
      g.globalCompositeOperation = "destination-in";
      g.fillStyle = fg; g.fillRect(0, 0, specks.width, H);
      g.globalCompositeOperation = "source-over";
    }

    var WARM = [[255, 90, 160], [255, 70, 90], [255, 96, 64], [255, 150, 90]];
    var COOL = [[255, 176, 120], [255, 120, 140], [255, 86, 96]]; // the paler, peach-to-rose layer
    function render() {
      var b = box.getBoundingClientRect(), aspect = (b.height * 1.2) / Math.max(1, b.width * 1.2);
      var nA = makeNoise(11 + seed), nB = makeNoise(23 + seed), nC = makeNoise(37 + seed), nD = makeNoise(53 + seed);
      var W = 300, H = Math.max(60, Math.round(W * aspect));
      // the cloud's detail keeps one size on screen: a narrower box spans fewer noise units (at half screen the same span
      // packed twice the detail in and read as blotchy)
      span = 3.4 * clamp(b.width / 1440, 0.4, 1.25);
      var steps = [];
      // the gray swans' cloud gathers behind the radar, so it never sits on bare black: near() is 1 under the radar
      // and falls to 0 a little past its rim, in the noise's units (the canvas spans -10% to 110% of the box)
      var near = function () { return 0; }, body = null, focus = box.parentElement.querySelector(".sweep");
      if (focus) {
        var fb = focus.getBoundingClientRect();
        var FX = (fb.left + fb.width / 2 - b.left + 0.1 * b.width) / (1.2 * b.width) * span;
        var FY = (fb.top + fb.height / 2 - b.top + 0.1 * b.height) / (1.2 * b.width) * span;
        var FR = fb.width / 2 / (1.2 * b.width) * span;
        var PX = span / (1.2 * b.width); // noise units per pixel: the cloud reaches a set distance past the rim, not one scaled by the radar
        var nearOut = FR + Math.min(FR, 210 * PX), bodyOut = FR + Math.min(FR * 1.4, 290 * PX);
        near = function (x, y) { var dx = x - FX, dy = y - FY; return 1 - band(Math.sqrt(dx * dx + dy * dy), FR * 0.7, nearOut); };
        // the cloud's body: a ragged bloom centred on the radar (its edge pushed in and out by noise), trailing wisps
        // outward, in place of the noise mask that left a bright column off to one side
        body = function (x, y) {
          var dx = (x - FX) * 0.8, dy = y - FY, dist = Math.sqrt(dx * dx + dy * dy);
          return 1 - band(dist * (0.7 + 0.6 * fbm(nC, x * 0.9 + 4, y * 0.9, 3)), FR * 0.6, bodyOut);
        };
      }
      var gasAt = function (t) { return function (x, y) {
        var nr = near(x, y);
        var bd = body ? body(x, y) : 1;
        var open = body ? Math.max(bd, nr) : band(fbm(nB, x * 0.35, y * 0.35, 2), 0.3, 0.6); // where the cloud is at all
        var w = warped(nA, x, y, t);
        var dens = band(w, 0.4, 0.76); dens = dens * dens * open + band(w, 0.3, 0.7) * 0.22 * (0.4 + 0.6 * open); // body + faint haze
        dens = Math.max(dens, nr * 0.42 * (0.45 + 0.55 * band(w, 0.22, 0.62)));     // no bare holes behind the radar
        var col = ramp(WARM, (fbm(nC, x * 0.6, y * 0.6, 3) - 0.3) / 0.4);
        if (body) dens *= 0.3 + 0.7 * bd;                                   // brightest at the radar, thinning outward
        var hot = clamp((dens - 0.6) / 0.4, 0, 1) * 0.55 * bd;             // hot cores go toward white, only in the body
        return [lerp(col[0], 255, hot), lerp(col[1], 245, hot), lerp(col[2], 250, hot), 255 * Math.min(1, dens * 1.1)];
      }; };
      var gasBt = function (t) { return function (x, y) {
        var dens = band(warped(nB, x * 1.4 + 5, y * 1.4, t), 0.48, 0.74);
        dens *= dens * band(fbm(nC, x * 0.4 + 3, y * 0.4, 2), 0.4, 0.62);
        if (body) dens *= 0.25 + 0.75 * body(x, y);                        // the paler layer keeps to the bloom too
        var col = ramp(COOL, fbm(nA, x * 0.8, y * 0.8, 2) * 1.6 - 0.4);
        return [col[0], col[1], col[2], 200 * dens];
      }; };
      var DW = 440, DH = Math.max(80, Math.round(DW * aspect));
      var dustT = function (t) { return function (x, y) {
        var lanes = band(warped(nD, x * 1.1, y * 1.1, t), 0.56, 0.7);        // dark filaments across the glow
        return [4, 5, 8, 225 * lanes * (1 - 0.45 * near(x, y))];
      }; };
      steps.push(function () { paint(gasA, W, H, gasAt(0)); });
      steps.push(function () { paint(gasB, W, H, gasBt(0)); });
      steps.push(function () { paint(dust, DW, DH, dustT(0)); });
      steps.push(drawSpecks);
      (function next() { var f = steps.shift(); if (f) { f(); setTimeout(next, 30); } })();
    }
    function drawSpecks() {
      // specks: fine dust and a few bright stars caught in the cloud
      var sb = specks.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      specks.width = Math.round(sb.width * dpr); specks.height = Math.round(sb.height * dpr);
      var src = specks._src = document.createElement("canvas");
      src.width = specks.width; src.height = specks.height;
      var g = src.getContext("2d"), rnd = DB_rng(91 + seed), n = Math.min(900, Math.round(sb.width * sb.height / 1800));
      g.scale(dpr, dpr);
      var TINT = ["255,255,255", "255,214,236", "214,200,255", "190,255,236"];
      for (var i = 0; i < n; i++) {
        var x = rnd() * sb.width, y = rnd() * sb.height, r = 0.25 + Math.pow(rnd(), 3) * 1.1;
        g.fillStyle = "rgba(" + TINT[Math.floor(rnd() * TINT.length)] + "," + (0.2 + rnd() * 0.6).toFixed(2) + ")";
        g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
      }
      for (i = 0; i < 9; i++) {
        var bx = rnd() * sb.width, by = rnd() * sb.height, br = 6 + rnd() * 10;
        var gr = g.createRadialGradient(bx, by, 0, bx, by, br);
        gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.12, "rgba(255,232,210,0.6)"); gr.addColorStop(1, "rgba(255,170,130,0)");
        g.fillStyle = gr; g.beginPath(); g.arc(bx, by, br, 0, 6.283); g.fill();
      }
      fadeSpecks();
      specks.classList.add("is-ready");
    }

    var done = false;
    function go() { if (done) return; done = true; setTimeout(render, 0); }
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: "800px 0px" });
      io.observe(box);
    } else go();
    var lastW = 0;
    window.addEventListener("resize", function () {
      if (!done || Math.abs(window.innerWidth - lastW) < 120) return; // repaint only for a real change of shape
      lastW = window.innerWidth; render();
    });
    lastW = window.innerWidth;
    // depth on scroll: layers part as the band passes
    window.addEventListener("scroll", function () {
      var r = box.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var v = (r.top + r.height / 2 - vh / 2) / vh;
      box.style.setProperty("--nb", v.toFixed(3));
      nb = +v.toFixed(3);
      if (refading) return;
      refading = true;
      requestAnimationFrame(function () { // the flow loop refades the gas each frame; otherwise do it here
        refading = false; fadeSpecks();
        if (reduceMotion || !flowing) [gasA, gasB, dust].forEach(drawStill);
      });
    }, { passive: true });
    var refading = false, flowing = false;

    // Slow flow: each layer is redrawn from its painting through a smooth displacement field that undulates over
    // time (a few overlapping long waves, zero on average), each layer with its own wavelengths, speeds and phases,
    // so the wisps sway and curl against each other while the cloud as a whole stays put. ~15 frames a second,
    // only while on screen.
    if (reduceMotion || lite) return;
    // a: sway in painting px (1px is ~6 screen px); w: rad/s, so a full sway takes ~20-35s. Slower and smaller than this
    // was invisible on a soft, blurred cloud.
    var FLOW = [{ cv: gasA, a: 6.5, f: [0.042, 0.031, 0.037, 0.028], w: [0.27, 0.2, 0.24, 0.18], p: [0.3, 2.1, 4.0, 5.2] },
                { cv: gasB, a: 7.5, f: [0.036, 0.044, 0.029, 0.039], w: [0.21, 0.3, 0.19, 0.25], p: [1.7, 3.3, 0.6, 2.8] },
                { cv: dust, a: 6.0, f: [0.033, 0.026, 0.041, 0.03], w: [0.18, 0.24, 0.15, 0.21], p: [2.5, 0.9, 3.6, 4.7] }];
    var shown = false, lastF = 0;
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      shown = es[0].isIntersecting;
      if (shown && !flowing) { flowing = true; requestAnimationFrame(flow); } // one loop, however often this fires
    }).observe(box);
    function flow(t) {
      if (!shown) { flowing = false; return; }
      if (!document.hidden && t - lastF > 66) {
        lastF = t; var ts = t / 1000;
        FLOW.forEach(function (L) {
          var cv = L.cv, base = cv._base;
          if (!base) return;
          var w = cv.width, h = cv.height, o = L.cv._out.data, sc = w / 300; // waves are set for a 300px-wide painting
          var A = L.a * sc, f = L.f, wv = L.w, p = L.p, k, y, x, fr = rowFade(cv);
          // the field separates into row and column terms, so the trig runs per row and per column, not per pixel
          var sy1 = new Float32Array(h), sy2 = new Float32Array(h), sx1 = new Float32Array(w), sx2 = new Float32Array(w);
          for (y = 0; y < h; y++) { sy1[y] = Math.sin(y * f[0] / sc + ts * wv[0] + p[0]); sy2[y] = Math.sin(y * f[3] / sc + ts * wv[3] + p[3]); }
          for (x = 0; x < w; x++) { sx1[x] = Math.sin(x * f[1] / sc - ts * wv[1] + p[1]); sx2[x] = Math.sin(x * f[2] / sc - ts * wv[2] + p[2]); }
          for (y = 0; y < h; y++) {
            for (x = 0; x < w; x++) {
              var ox = A * (sy1[y] + 0.6 * sx1[x]) / 1.6, oy = A * (sx2[x] + 0.6 * sy2[y]) / 1.6;
              var fx = x - ox, fy = y - oy, di = (y * w + x) * 4;
              if (fx < 0) fx = 0; else if (fx > w - 1.001) fx = w - 1.001;
              if (fy < 0) fy = 0; else if (fy > h - 1.001) fy = h - 1.001;
              var ix = fx | 0, iy = fy | 0, ux = fx - ix, uy = fy - iy;
              var a00 = (iy * w + ix) * 4, a10 = a00 + 4, a01 = a00 + w * 4, a11 = a01 + 4;
              for (k = 0; k < 4; k++) {
                var top = base[a00 + k] + (base[a10 + k] - base[a00 + k]) * ux;
                o[di + k] = top + (base[a01 + k] + (base[a11 + k] - base[a01 + k]) * ux - top) * uy;
              }
              o[di + 3] *= fr[y];
            }
          }
          cv.getContext("2d").putImageData(L.cv._out, 0, 0);
        });
      }
      requestAnimationFrame(flow);
    }
  });

  /* ---------- Contact form (the demo has no backend; the public site sends it to Formspree, data-formspree) ---------- */
  var form = document.querySelector(".contact__form");
  // the message starts as one line, like the fields above it, and grows with what's typed
  var note = form.querySelector("textarea");
  function fit() { note.style.height = "48px"; note.style.height = Math.max(48, note.scrollHeight) + "px"; }
  note.addEventListener("input", fit);
  form.addEventListener("reset", function () { setTimeout(fit, 0); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = form.querySelector(".contact__msg");
    var bad = null;
    form.querySelectorAll("input[required]").forEach(function (i) {
      var ok = i.checkValidity() && i.value.trim() !== "";
      i.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok && !bad) bad = i;
    });
    if (bad) {
      msg.textContent = "Add your name, email, and organization so we know who to get back to.";
      bad.focus();
      return;
    }
    var to = form.getAttribute("data-formspree"); // set on the public site by tools/build-site.py
    if (!to) {
      msg.textContent = "Thanks. This is a mockup, so nothing was sent, but a real request would reach the team.";
      form.reset();
      return;
    }
    var send = form.querySelector(".contact__send");
    send.disabled = true;
    msg.textContent = "Sending…";
    fetch(to, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw r; })
      .then(function () { msg.textContent = "Thanks. We’ll be in touch soon."; form.reset(); })
      .catch(function () { msg.textContent = "That didn’t go through. Please try again in a moment."; })
      .then(function () { send.disabled = false; });
  });
})();
