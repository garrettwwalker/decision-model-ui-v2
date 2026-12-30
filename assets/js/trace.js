/* Trace a figure: where a number comes from, all the way down to the system and the time it was read, with each source's
   health. Any element with data-trace="key" opens the trace drawer when selected (keys: hormuz-p, loss-hormuz, protect,
   and fact:<object>:<n> for a fact in world.js); Trace.html(key) draws the same tree inline (connect.html). Penumbra's
   take on lineage: the tree runs through Totality's forecast as well as the business data, says what each late or failing
   source did to the figure, and ends with what the figure feeds: decisions and money. It names the three engines and the
   declined question, as the site does, and nothing of how they're fused. Needs world.js and systems.js. */
(function () {
  var W = window.World, S = window.Systems;
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HEALTH = { ok: ["Fresh", "pill--green"], late: ["Late", "pill--amber"], fail: ["Check failed", "pill--red"] };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function money(v) { return v < 0.095 ? "$" + Math.round(v * 1000) + "k" : "$" + v.toFixed(1) + "M"; }
  // problems fixed on the systems page (connect.js keeps them in daybreak.connect) no longer show here
  function fixed(issueId) { try { return !!(JSON.parse(localStorage.getItem("daybreak.connect") || "{}").fixed || {})[issueId]; } catch (e) { return false; } }
  function healthOf(sys) { var i = S.ISSUES.filter(function (x) { return x.sys === sys.id; })[0]; return i && fixed(i.id) ? "ok" : sys.health; }
  function src(code, at) { // a source from world.js's codes or a system id
    var sys = S && S.get(S.CODE[code] || code);
    if (sys) return { sys: sys.name, at: at || sys.last, health: healthOf(sys) };
    return { sys: code === "plan" ? "Totality" : code, at: at, health: null };
  }

  // ---------- the traces ----------
  function statics() { return {
    "hormuz-p": { label: "Chance the Strait of Hormuz closes for a week or more in the next 30 days", value: "27%",
      note: "±5%, updated at 06:00. Totality fuses its three engines into one chance with an error band; it doesn’t average them.",
      kids: [
        { label: "Judgment engine", value: "33%", note: "What analysts and forecasters expect, weighed by their record on questions like this",
          kids: [
            { label: "Sanctions talks collapsed, with no date to resume", value: "Sep 29", s: ["Diplomatic wire agent, from Reuters and the FT", "07:55", "ok"] },
            { label: "Three boardings of Western-flagged ships in 10 days", value: "3", s: src("lloyds", "05:30") }
          ] },
        { label: "Telemetry engine", value: "26%", note: "What ships, insurers, and prices are doing now",
          kids: [
            { label: "Transits through the strait, as a share of normal", value: "61%", s: src("ais", fixed("ais") ? "09:05" : "03:10"), warn: fixed("ais") ? null : "Held at the 03:10 reading while the feed is late" },
            { label: "Tankers gone dark near Bandar Abbas", value: "7", s: src("ais", fixed("ais") ? "09:05" : "03:10") },
            { label: "War-risk premium on a Gulf call", value: "0.45%", s: src("lloyds", "06:00") }
          ] },
        { label: "Procedure engine", value: "22%", note: "How underwriters, navies, and governments have acted in past closures",
          kids: [
            { label: "Brokers’ draft listing the whole strait", value: "Circulating", s: ["War-risk notices agent, from broker circulars", "06:45", "ok"] }
          ] },
        { label: "One part declined", value: "—", note: "“Would Tehran’s Supreme National Security Council order a closure this month?” No engine has skill at 30 days, so it’s left out rather than guessed." }
      ],
      feeds: [["The daily brief’s lead", "briefing.html#bottom-line"], ["Three decisions due this week", "briefing.html#waiting"], ["The $38.0M expected loss", "trace:loss-hormuz"], ["Check Totality’s read on your desk", "desk.html?task=forecast"]] },

    "protect": { label: "Protected by the three decisions, for $3.1M", value: "$25.0M",
      note: "The expected loss with each decision made, against doing nothing, at the 27% chance.",
      kids: [
        { label: "Bridge-buy Singapore resin", value: "$11.7M", note: "Costs $0.84M. Gebze and Pune keep running: 4,000 t lands October 20, before their stock runs out.",
          kids: [{ label: "Singapore supplier’s offer", value: "7,000 t", s: ["Procurement desk agent, from the supplier’s quote", "Oct 5", "ok"] }, { label: "Draft PO 4500018842", value: "Draft", s: src("sap", "07:30") }] },
        { label: "Divert four sailings to Khor Fakkan", value: "$7.6M", note: "Costs $0.90M. Trucks bring 85% of the Dubai DC’s inbound boxes in from outside the strait.",
          kids: [{ label: "Dubai DC stock", value: "9 days", s: src("sap", "06:00"), warn: fixed("kin") ? null : "Kinaxis counts 8.4 days; Penumbra uses SAP’s count until they agree" }, { label: "Four slots on hold", value: "4", s: src("tms", "02:14") }] },
        { label: "Bind war-risk cover and hedge bunker", value: "$5.7M", note: "Costs $1.36M. Locks today’s premium before underwriters list the whole strait.",
          kids: [{ label: "Premium today", value: "0.45%", s: src("lloyds", "06:00") }, { label: "Fujairah VLSFO", value: "$690/t", s: src("fuel", "06:00") }] }
      ],
      feeds: [["The daily brief’s three decisions", "briefing.html#waiting"], ["Your desk", "desk.html"]] }
  }; }

  function lossTrace() {
    var q = W.QUESTIONS[0], r = W.runs.hormuz;
    var groups = [["Line stops at the Gebze and Pune plants", ["gebze", "pune"]], ["Stock-outs in the Middle East", ["dubaidc", "dammamdc"]],
      ["War-risk premiums and bunker fuel", ["warrisk", "bunker"]], ["Trapped cargo and demurrage", ["asterion", "kestrel", "sable", "corvane", "lumen", "feeders"]]];
    return { label: "Expected loss if we do nothing about Hormuz", value: money(r.total * q.p),
      note: "The 27% chance times the " + money(r.total) + " the closure would cost if it happens.",
      kids: [{ label: "Chance the strait closes", value: "27%", go: "hormuz-p" }].concat(groups.map(function (g) {
        var sum = g[1].reduce(function (s, id) { return s + r.loss[id]; }, 0);
        return { label: g[0], value: money(sum * q.p), note: money(sum) + " if it closes",
          kids: g[1].filter(function (id) { return r.loss[id] > 0.005; }).map(function (id) {
            var o = W.get(id), f = (o.facts || []).slice(0, 2);
            return { label: o.name, value: money(r.loss[id]), note: "If it closes", obj: id,
              kids: f.map(function (x) { return { label: x[0], value: x[1], s: src(x[2], x[3]) }; }) };
          }) };
      })),
      feeds: [["The daily brief’s bottom line", "briefing.html#bottom-line"], ["The Strait of Hormuz in the explorer", "explore.html?o=hormuz&q=hormuz"], ["Protected by the three decisions", "trace:protect"]] };
  }

  function factTrace(id, n) {
    var o = W.get(id), f = o && o.facts && o.facts[n]; if (!f) return null;
    var s = src(f[2], f[3]), sys = S && S.get(S.CODE[f[2]] || f[2]);
    var uses = [["Expected loss on " + o.name, "explore.html?o=" + id]];
    (sys && sys.rides || []).slice(0, 2).forEach(function (x) { uses.push(x); });
    // a source with an open problem says so, and how Penumbra is handling it
    var issue = S && S.ISSUES.filter(function (i) { return !fixed(i.id) && i.touches.some(function (t) { return t[1].indexOf("o=" + id) >= 0; }); })[0];
    var warn = issue && (f[2] === issue.sys || /stock/i.test(f[0])) ? issue.title + ". " + issue.handling.split(". ")[0] + "." : null;
    return { label: f[0] + ", " + o.name, value: f[1], warn: warn, note: s.sys === "Totality" ? "Worked out by Totality from the agents’ reports." : "Read from " + s.sys + (s.at ? " at " + s.at : "") + ".",
      kids: sys ? [{ label: sys.name, value: sys.kind, note: sys.what + ". " + sys.every.charAt(0) + sys.every.slice(1).toLowerCase() + ".", s: [sys.name, sys.last, healthOf(sys)], kids: sys.sets.map(function (d) { return { label: d[0], value: d[1] }; }) }] : [],
      feeds: uses };
  }

  function get(key) {
    var st = statics(); if (st[key]) return st[key];
    if (key === "loss-hormuz") return lossTrace();
    var m = /^fact:([\w-]+):(\d+)$/.exec(key); if (m) return factTrace(m[1], +m[2]);
    return null;
  }

  // ---------- drawing ----------
  function nodeHTML(n, depth) {
    var s = n.s ? (Array.isArray(n.s) ? { sys: n.s[0], at: n.s[1], health: n.s[2] } : n.s) : null;
    var h = '<li class="tr__n' + (depth ? "" : " tr__n--root") + '"><div class="tr__row">' +
      '<span class="tr__l">' + (n.go ? '<button type="button" class="tr__go" data-trace-go="' + n.go + '">' + esc(n.label) + "</button>" : n.obj ? '<a class="tr__go" href="explore.html?o=' + n.obj + '">' + esc(n.label) + "</a>" : esc(n.label)) +
      (n.note ? "<small>" + esc(n.note) + "</small>" : "") + "</span>" +
      '<span class="tr__v">' + esc(n.value) + "</span></div>";
    if (s) h += '<p class="tr__src">' + esc(s.sys) + (s.at ? ", " + esc(s.at) : "") + (s.health && HEALTH[s.health] ? ' <span class="pill ' + HEALTH[s.health][1] + '">' + HEALTH[s.health][0] + "</span>" : "") + "</p>";
    if (n.warn) h += '<p class="tr__warn">' + esc(n.warn) + "</p>";
    if (n.kids && n.kids.length) h += '<ol class="tr">' + n.kids.map(function (k) { return nodeHTML(k, depth + 1); }).join("") + "</ol>";
    return h + "</li>";
  }
  function feedsHTML(t) {
    if (!t.feeds || !t.feeds.length) return "";
    return '<div class="tr__feeds"><p class="tr__fk">What it feeds</p><ul>' + t.feeds.map(function (f) {
      return "<li>" + (f[1].indexOf("trace:") === 0 ? '<button type="button" class="tr__fl" data-trace-go="' + f[1].slice(6) + '">' + esc(f[0]) + "</button>" : '<a class="tr__fl" href="' + f[1] + '">' + esc(f[0]) + "</a>") + "</li>";
    }).join("") + "</ul></div>";
  }
  function html(key) {
    var t = get(key); if (!t) return "";
    return '<ol class="tr tr--top">' + nodeHTML(t, 0) + "</ol>" + feedsHTML(t);
  }

  // ---------- the drawer ----------
  var dr, body, last;
  function build() {
    dr = document.createElement("div");
    dr.className = "trd"; dr.hidden = true;
    dr.innerHTML = '<div class="trd__scrim" data-trace-close></div><aside class="trd__p" role="dialog" aria-modal="true" aria-labelledby="trd-t">' +
      '<header class="trd__h"><p class="trd__k">Where this comes from</p><button type="button" class="trd__x" data-trace-close aria-label="Close">×</button></header>' +
      '<div class="trd__b"></div><footer class="trd__f"><a class="btn-q" href="connect.html">See every system</a></footer></aside>';
    document.body.appendChild(dr);
    body = dr.querySelector(".trd__b");
    dr.addEventListener("click", function (e) {
      if (e.target.closest("[data-trace-close]")) return close();
      var g = e.target.closest("[data-trace-go]"); if (g) { e.preventDefault(); show(g.dataset.traceGo, true); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && dr && !dr.hidden) close(); });
  }
  function show(key, swap) {
    var t = get(key); if (!t) return;
    var fill = function () { body.innerHTML = '<h2 class="trd__t" id="trd-t">' + esc(t.value) + "<small>" + esc(t.label) + "</small></h2>" + (t.note ? '<p class="trd__note">' + esc(t.note) + "</p>" : "") + (t.warn ? '<p class="tr__warn trd__warn">' + esc(t.warn) + "</p>" : "") + html(key); body.scrollTop = 0; };
    if (swap && !REDUCE) {
      body.style.transition = "opacity 0.14s ease"; body.style.opacity = "0";
      setTimeout(function () { fill(); body.style.transition = "opacity 0.24s ease"; body.style.opacity = "1"; }, 140);
    } else fill();
  }
  function open(key) {
    if (!get(key)) return;
    if (!dr) build();
    last = document.activeElement;
    show(key, !dr.hidden);
    if (dr.hidden) {
      dr.hidden = false; dr.offsetWidth; dr.classList.add("is-on");
      setTimeout(function () { var x = dr.querySelector(".trd__x"); x && x.focus({ preventScroll: true }); }, 50);
    }
  }
  function close() {
    if (!dr || dr.hidden) return;
    dr.classList.remove("is-on");
    setTimeout(function () { dr.hidden = true; }, REDUCE ? 0 : 320);
    if (last && last.focus) last.focus({ preventScroll: true });
  }

  // any data-trace element, and any link to trace:key, opens the drawer
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-trace]");
    if (el && !e.target.closest(".trd")) { e.preventDefault(); open(el.dataset.trace); return; }
    var a = e.target.closest('a[href^="trace:"]');
    if (a && !e.target.closest(".trd")) { e.preventDefault(); open(a.getAttribute("href").slice(6)); }
  });
  document.addEventListener("keydown", function (e) {
    var el = e.target.closest && e.target.closest("[data-trace]");
    if (el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(el.dataset.trace); }
  });
  function mark(root) { // make traced figures reachable by keyboard
    (root || document).querySelectorAll("[data-trace]").forEach(function (el) {
      if (!el.hasAttribute("tabindex") && !/^(A|BUTTON)$/.test(el.tagName)) el.setAttribute("tabindex", "0");
      if (!el.hasAttribute("title")) el.setAttribute("title", "Where this comes from");
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mark(); }); else mark();

  window.Trace = { open: open, close: close, html: html, get: get, mark: mark };
})();
