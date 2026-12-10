/* The policy tracker (policy.html): everything draws from POLICY (policy-data.js) and the page's state, S. A measure's
   chance is the product of the steps still ahead in its causal chain; assuming a step (in "How it passes") sets that
   step to certain, and every figure that depends on the measure (the ranking, the map, the list, the matrix, the head's
   figures) redraws from it. Selecting a measure anywhere opens it in the panel under the list. */
(function () {
  var P = window.POLICY, M = P.M, ASSETS = P.ASSETS, PEOPLE = P.PEOPLE, TEAM = P.TEAM;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var NOW = new Date(2026, 11, 9);
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var byId = {}; M.forEach(function (m) { byId[m.id] = m; });
  var personById = {}; PEOPLE.forEach(function (p) { personById[p.id] = p; });

  var S = { level: "all", kind: "all", state: null, q: "", sel: "moratorium", tab: "stand", assumed: {}, mapMode: "cost",
    ppSel: "selectboard", grTab: "timeline", ppAll: false, histAll: false, tlAll: false, netOpen: null, colOpen: false };

  // ---------- numbers and words ----------
  function chance(m) {
    if (m.law) return 1;
    return m.chain.reduce(function (p, s, i) { return s.done || S.assumed[m.id + ":" + i] ? p : p * s.p; }, 1);
  }
  function baseChance(m) { return m.law ? 1 : m.chain.reduce(function (p, s) { return s.done ? p : p * s.p; }, 1); }
  function exp(m) { return chance(m) * m.cost; }
  function pct(p) { return Math.round(p * 100) + "%"; }
  function money(v) { var a = Math.abs(v); return "$" + (a >= 9.95 ? a.toFixed(0) : a.toFixed(1)) + "M"; }
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function D(s) { var a = s.split("-"); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function md(s) { var d = D(s); return MON[d.getMonth()] + " " + d.getDate(); }
  function longDate(s) { var d = D(s); return MONTH[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear(); }
  function days(s) { return Math.round((D(s) - NOW) / 864e5); }
  function when(s) {
    var n = days(s);
    if (n === 0) return "today"; if (n === 1) return "tomorrow"; if (n > 1) return "in " + n + " days";
    return n === -1 ? "yesterday" : -n + " days ago";
  }
  var JUR = { US: "Federal", CA: "California", TX: "Texas", MA: "Massachusetts", NY: "New York", IL: "Illinois" };
  function where(m) { return m.place ? m.place + ", " + JUR[m.jur] : JUR[m.jur]; }
  // the page follows one measure: its jurisdiction ("US" for federal, else the state, with a state's towns and counties)
  // scopes the exposure grid, stakeholders, newsroom, incoming officials, calendar, and questions
  function keyOf(m) { return m.level === "federal" ? "US" : m.jur; }
  function scopeName(k) { return k === "US" ? "federal" : JUR[k]; }
  function cur() { return byId[S.sel]; }
  var GROUND_IDS = ["moratorium", "wetlands", "maload", "mlsc"];
  function stageName(m) { return m.law ? "In force" : m.stages[m.at]; }
  function nextStep(m) {
    for (var i = 0; i < m.chain.length; i++) if (!m.chain[i].done) return { s: m.chain[i], i: i };
    return null;
  }
  var STANCE = { "for": ["Supportive", "pill--green"], against: ["Opposed", "pill--red"], neutral: ["Neutral", ""], unclear: ["Undecided", "pill--amber"] };
  var TIE = ["No contact", "Met", "Regular contact", "Close"];
  // Corvane's team: avatars take the platform's shared palette in team order, as on the agents and workflows pages
  var COLORS = ["#db3324", "#2f7a52", "#a16207", "#161412", "#7a1f2b", "#5b7f3a", "#c2410c", "#6a655e"];
  var teamById = {}; TEAM.forEach(function (t, i) { t.color = COLORS[i]; t.ini = t.name.replace(/^Dr\. /, "").split(" ").map(function (w) { return w[0]; }).join(""); teamById[t.id] = t; });
  function av(t, sm) { return '<span class="av' + (sm ? " av--sm" : "") + '" style="background:' + t.color + '" title="' + t.name + '" aria-hidden="true">' + t.ini + "</span>"; }
  var SHORT = { commerce: "Senate Commerce staff", help: "Senate Health staff", bisote: "Commerce export controls office", fdaai: "FDA AI council", dir: "Texas sandbox office",
    puct: "Texas utility commission", selectboard: "North Calder Select Board", cambio: "Cambridge Biosafety Committee", harlan: "Judge Harlan" };
  function shortName(p) { return SHORT[p.id] || p.name.replace(/^Office of /, ""); }
  function moved(m, v) { // a change in a measure's odds, for a pill: red when the change hurts us, green when it helps
    var bad = m.kind === "threat" ? v > 0 : v < 0;
    return (bad ? "pill--red" : "pill--green") + '">' + m.short + " " + (v > 0 ? "+" : "−") + Math.abs(v) + "%";
  }
  function tieMeter(t) {
    return '<span class="tie" role="img" aria-label="Relationship: ' + TIE[t] + '">' + [1, 2, 3].map(function (k) { return '<i' + (k <= t ? ' class="on"' : "") + "></i>"; }).join("") + "<b>" + TIE[t] + "</b></span>";
  }
  function kindPill(m) { return m.kind === "up" ? '<span class="pill pill--green">Opening</span>' : ""; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  // ---------- the floating pop-out (tooltips for charts and the calendar) ----------
  var pop = $("#pop");
  function showPop(el, html, x, y) {
    pop.innerHTML = html; pop.hidden = false;
    var r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var cx = x != null ? x : r.left + r.width / 2, top = (y != null ? y : r.top) - ph - 10;
    if (top < 70) top = (y != null ? y : r.bottom) + 12;
    pop.style.left = Math.max(8, Math.min(innerWidth - pw - 8, cx - pw / 2)) + "px";
    pop.style.top = top + "px";
  }
  function hidePop() { pop.hidden = true; }
  window.addEventListener("scroll", hidePop, { passive: true });

  // ---------- a segmented control: a cream track with a sliding white pill ----------
  function seg(host, opts, val, onPick, label) {
    host.innerHTML = '<span class="sg__thumb" aria-hidden="true"></span>' + opts.map(function (o) {
      return '<button type="button" role="radio" aria-checked="' + (o[0] === val) + '" data-v="' + o[0] + '">' + o[1] + "</button>";
    }).join("");
    host.classList.add("sg");
    host.setAttribute("role", "radiogroup"); if (label) host.setAttribute("aria-label", label);
    var place = function (instant) {
      var b = host.querySelector('[aria-checked="true"]'), t = host.firstChild; if (!b) return;
      if (instant) t.style.transition = "none";
      t.style.width = b.offsetWidth + "px"; t.style.transform = "translateX(" + b.offsetLeft + "px)";
      if (instant) { t.offsetWidth; t.style.transition = ""; }
    };
    place(true);
    requestAnimationFrame(function () { place(true); });
    host.onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      host.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", x === b); });
      place(); onPick(b.dataset.v);
    };
    host._place = place;
  }
  window.addEventListener("resize", function () { document.querySelectorAll(".sg").forEach(function (h) { h._place && h._place(true); }); });

  // ---------- head figures ----------
  function drawFigs(first) {
    var risk = 0, gain = 0;
    M.forEach(function (m) { var e = exp(m); if (e > 0) risk += e; else gain -= e; });
    var nxt = null;
    M.forEach(function (m) { var n = nextStep(m); if (n && days(n.s.d) >= 0 && (!nxt || D(n.s.d) < D(nxt.s.d))) nxt = { s: n.s, m: m }; });
    var mv = M.filter(function (m) { return m.wk; }).sort(function (a, b) { return Math.abs(b.wk) - Math.abs(a.wk); })[0];
    var hurts = (mv.kind === "threat") === (mv.wk > 0);
    var host = $("#figs"), prev = host.querySelectorAll(".fig__v");
    var old = [].map.call(prev, function (e) { return e.textContent; });
    host.innerHTML = [
      ["Measures tracked", String(M.length), ["federal", "state", "local"].map(function (l) { return M.filter(function (m) { return m.level === l; }).length + " " + l; }).join(", ")],
      ["Expected cost at risk in 2027", money(risk), "Each threat’s cost, weighted by its chance of passing"],
      ["Expected value of openings", money(gain), "Grants, tax breaks, and rules that would help us"],
      ["Next decision", md(nxt.s.d), nxt.m.short + ": " + nxt.s.t],
      ["Biggest move this week", (mv.wk > 0 ? "+" : "−") + Math.abs(mv.wk) + "%", mv.short + ", chance of " + (mv.kind === "up" ? "coming through" : "passing"), hurts ? "red" : "green-ink"]
    ].map(function (f) { return '<div class="fig"><p class="fig__k">' + f[0] + '</p><p class="fig__v' + (f[3] ? " " + f[3] : "") + '">' + f[1] + '</p><p class="fig__n">' + f[2] + "</p></div>"; }).join("");
    if (!first) host.querySelectorAll(".fig__v").forEach(function (e, i) { window.CountFrom && CountFrom(e, old[i]); });
  }

  // ---------- 1. the rankings ----------
  function drawRank() {
    var threats = M.filter(function (m) { return m.cost > 0; }).sort(function (a, b) { return exp(b) - exp(a); }).slice(0, 6);
    var ups = M.filter(function (m) { return m.cost < 0; }).sort(function (a, b) { return exp(a) - exp(b); }).slice(0, 4);
    var mx = Math.max.apply(null, threats.map(exp).concat(ups.map(function (m) { return -exp(m); })));
    var row = function (m, up) {
      var v = Math.abs(exp(m));
      return '<li><button type="button" class="rank__row' + (S.sel === m.id ? " is-sel" : "") + '" data-m="' + m.id + '">' +
        '<span class="rank__name">' + m.short + '<small>' + pct(chance(m)) + " chance of a " + money(Math.abs(m.cost)) + (up ? " gain" : " cost") + "</small></span>" +
        '<span class="rank__bar"><i style="--w:' + (v / mx * 100).toFixed(1) + '%"></i></span>' +
        '<span class="rank__v">' + money(v) + "</span></button></li>";
    };
    $("#rank").innerHTML = threats.map(function (m) { return row(m, false); }).join("");
    $("#rank-up").innerHTML = ups.map(function (m) { return row(m, true); }).join("");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-m]"); if (!b || b.closest(".mp") || e.target.closest(".vid")) return;
    select(b.dataset.m, true);
  });

  // ---------- 2. filters, the map, the list ----------
  function visible(m) {
    if (S.level !== "all" && m.level !== S.level) return false;
    if (S.kind === "threat" && m.kind !== "threat") return false;
    if (S.kind === "up" && m.kind !== "up") return false;
    if (S.state && m.jur !== S.state) return false;
    if (S.q) {
      var hay = (m.title + " " + m.short + " " + m.code + " " + where(m) + " " + m.tags.join(" ") + " " + m.what).toLowerCase();
      if (hay.indexOf(S.q.toLowerCase()) < 0) return false;
    }
    return true;
  }
  function drawFilters() {
    var f = $("#filters");
    f.innerHTML = '<div class="sg" id="f-level"></div>' +
      '<span class="chip" id="f-state"' + (S.state ? "" : " hidden") + '><span>' + (S.state ? JUR[S.state] : "") + '</span><button type="button" aria-label="Clear state">×</button></span>' +
      '<label class="search"><span class="sr-only">Search measures</span><input type="search" id="f-q" placeholder="Search measures" value="' + esc(S.q) + '"></label>';
    seg($("#f-level"), [["all", "All levels"], ["federal", "Federal"], ["state", "State"], ["local", "Local"]], S.level, function (v) { S.level = v; drawLand(); }, "Level");
    $("#f-state button").onclick = function () { S.state = null; drawFilters(); drawLand(); };
    $("#f-q").oninput = function (e) { S.q = e.target.value; drawLand(); };
  }

  // a tile map: each state a square on a grid in roughly its place
  var GRID = "AK,0,0 ME,0,11 WI,1,6 VT,1,10 NH,1,11 WA,2,1 ID,2,2 MT,2,3 ND,2,4 MN,2,5 IL,2,6 MI,2,7 NY,2,9 MA,2,10 OR,3,1 NV,3,2 WY,3,3 SD,3,4 IA,3,5 IN,3,6 OH,3,7 PA,3,8 NJ,3,9 CT,3,10 RI,3,11 CA,4,1 UT,4,2 CO,4,3 NE,4,4 MO,4,5 KY,4,6 WV,4,7 VA,4,8 MD,4,9 DE,4,10 AZ,5,2 NM,5,3 KS,5,4 AR,5,5 TN,5,6 NC,5,7 SC,5,8 DC,5,9 OK,6,4 LA,6,5 MS,6,6 AL,6,7 GA,6,8 HI,7,0 TX,7,4 FL,7,9"
    .split(" ").map(function (s) { var a = s.split(","); return { st: a[0], r: +a[1], c: +a[2] }; });
  var RAMP = ["#f9ddd8", "#f2b0a6", "#e57c6d", "#cf4a39", "#a8281b"]; // one red, pale to deep: the house accent's ramp
  var CRAMP = ["#ece5da", "#d9cfc1", "#b9ad9c", "#8f8374", "#5f564b"]; // counts in warm grays, so color still means money
  function stateVal(st) {
    var ms = M.filter(function (m) { return m.jur === st && m.level !== "federal"; });
    return { n: ms.length, risk: ms.reduce(function (s, m) { return s + Math.max(0, exp(m)); }, 0), ms: ms };
  }
  var COST_BINS = [0.5, 3, 8, 20], COUNT_BINS = [1, 2, 3, 6];
  function bin(v, bins) { for (var i = 0; i < bins.length; i++) if (v < bins[i]) return i; return bins.length; }
  function drawMap() {
    var host = $("#tiles");
    host.innerHTML = GRID.map(function (g) {
      var v = stateVal(g.st), on = v.n > 0, col = "";
      if (on) col = S.mapMode === "cost" ? (v.risk > 0 ? RAMP[bin(v.risk, COST_BINS)] : "#e9f3ec") : CRAMP[Math.min(4, bin(v.n, COUNT_BINS))];
      var dark = on && (S.mapMode === "cost" ? bin(v.risk, COST_BINS) >= 3 : bin(v.n, COUNT_BINS) >= 3);
      var cls = "tile" + (on ? " is-on" : "") + (dark ? " is-dark" : "") + (S.state === g.st ? " is-sel" : "") + (S.state && S.state !== g.st ? " is-dim" : "");
      return '<button type="button" class="' + cls + '" style="grid-row:' + (g.r + 1) + ";grid-column:" + (g.c + 1) + (col ? ";background:" + col : "") + '" data-st="' + g.st + '"' +
        (on ? "" : ' tabindex="-1" aria-disabled="true"') + ' aria-label="' + g.st + (on ? ", " + v.n + " measures, " + money(v.risk) + " expected cost" : ", none tracked") + '">' + g.st + "</button>";
    }).join("");
    host.onclick = function (e) {
      var b = e.target.closest(".tile.is-on"); if (!b) return;
      S.state = S.state === b.dataset.st ? null : b.dataset.st;
      if (S.state && S.level === "federal") S.level = "all";
      drawFilters(); drawLand(); pickTop();
    };
    host.onmouseover = function (e) {
      var b = e.target.closest(".tile.is-on"); if (!b) return;
      var v = stateVal(b.dataset.st);
      showPop(b, "<b>" + JUR[b.dataset.st] + "</b><span>" + v.n + " measure" + (v.n > 1 ? "s" : "") + ", " + money(v.risk) + " expected cost</span>" +
        "<ul>" + v.ms.map(function (m) { return "<li>" + m.short + "</li>"; }).join("") + "</ul>");
    };
    host.onmouseout = function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest(".tile.is-on")) hidePop(); };
    var lg = S.mapMode === "cost"
      ? ["Under $0.5M", "$0.5–3M", "$3–8M", "$8–20M", "$20M or more"].map(function (t, i) { return '<span><i style="background:' + RAMP[i] + '"></i>' + t + "</span>"; }).join("") + '<span><i style="background:#e9f3ec"></i>Openings only</span>'
      : ["1", "2", "3", "4–5", "6 or more"].map(function (t, i) { return '<span><i style="background:' + CRAMP[i] + '"></i>' + t + "</span>"; }).join("");
    $("#map-legend").innerHTML = lg + '<span><i class="none"></i>None tracked</span>';
    var fed = M.filter(function (m) { return m.level === "federal"; });
    var fr = fed.reduce(function (s, m) { return s + Math.max(0, exp(m)); }, 0);
    $("#map-fed").innerHTML = '<button type="button" class="fedbtn' + (S.level === "federal" ? " is-sel" : "") + '"><b>Federal</b><span>' + fed.length + " measures, " + money(fr) + " expected cost</span></button>";
    $("#map-fed .fedbtn").onclick = function () { S.level = S.level === "federal" ? "all" : "federal"; S.state = null; drawFilters(); drawLand(); pickTop(); };
  }

  function spark(m) { // the chance over the last 13 weeks, as a small line ending in a dot
    var h = P.history(m, baseChance(m)), w = 64, ht = 20;
    var lo = Math.min.apply(null, h), hi = Math.max.apply(null, h); if (hi - lo < 0.06) { var mid = (hi + lo) / 2; lo = mid - 0.03; hi = mid + 0.03; }
    var pts = h.map(function (v, i) { return [i / (h.length - 1) * (w - 4) + 2, ht - 3 - (v - lo) / (hi - lo) * (ht - 6)]; });
    var d = "M" + pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L"), e = pts[pts.length - 1];
    return '<svg class="spark" viewBox="0 0 ' + w + " " + ht + '" aria-hidden="true"><path d="' + d + '"/><circle cx="' + e[0].toFixed(1) + '" cy="' + e[1].toFixed(1) + '" r="2.2"/></svg>';
  }
  function chg(m) {
    if (!m.wk) return "";
    var up = m.wk > 0, bad = (m.kind === "threat") === up;
    return '<span class="chg ' + (bad ? "chg--bad" : "chg--good") + '">' + (up ? "+" : "−") + Math.abs(m.wk) + "% this week</span>";
  }
  function drawRows() {
    var ms = M.filter(visible).sort(function (a, b) { return Math.abs(exp(b)) - Math.abs(exp(a)); });
    $("#rows-empty").hidden = ms.length > 0;
    $("#rows").innerHTML = ms.map(function (m) {
      var c = chance(m), e = exp(m), assumed = Object.keys(S.assumed).some(function (k) { return k.indexOf(m.id + ":") === 0; });
      return '<li role="option" aria-selected="' + (S.sel === m.id) + '" tabindex="0" class="row' + (S.sel === m.id ? " is-sel" : "") + '" data-id="' + m.id + '">' +
        '<span class="row__name"><b>' + m.title + "</b><small>" + where(m) + ", " + m.code + "</small></span>" +
        '<span class="row__st"><span class="pill' + (m.law ? "" : m.at >= 2 ? " pill--amber" : "") + '">' + stageName(m) + "</span>" + kindPill(m) + "</span>" +
        '<span class="row__p">' + (m.law ? '<span class="row__law">Law</span>' : '<span class="row__pv">' + pct(c) + (assumed ? '<em title="With your assumptions">*</em>' : "") + "</span>" + spark(m)) + "</span>" +
        '<span class="row__e ' + (e < 0 ? "is-up" : "") + '">' + (e < 0 ? "+" : "") + money(e) + "<small>" + (e < 0 ? "expected value" : m.law ? "per year, in force" : "of " + money(m.cost) + " if passed") + "</small></span></li>";
    }).join("");
  }
  $("#rows").addEventListener("click", function (e) { var li = e.target.closest(".row"); if (li) select(li.dataset.id, false); });
  $("#rows").addEventListener("keydown", function (e) {
    var li = e.target.closest(".row"); if (!li) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(li.dataset.id, false); }
    if (e.key === "ArrowDown" && li.nextElementSibling) { e.preventDefault(); li.nextElementSibling.focus(); }
    if (e.key === "ArrowUp" && li.previousElementSibling) { e.preventDefault(); li.previousElementSibling.focus(); }
  });
  function drawLand() { drawMap(); swap($("#rows"), drawRows); }
  function pickTop() { // choosing a state or level opens its largest measure, unless the open one is already in it
    var ms = M.filter(visible).sort(function (a, b) { return Math.abs(exp(b)) - Math.abs(exp(a)); });
    if (ms.length && !visible(cur())) select(ms[0].id, false);
  }

  // ---------- the measure panel ----------
  var TABS = [["stand", "Status"], ["chain", "Path to passage"], ["us", "Impact"], ["who", "Stakeholders"]];
  var LAW_TABS = [["stand", "Status"], ["ops", "Operations"], ["who", "Stakeholders"]];
  function tabsFor(m) { return m.law ? LAW_TABS : TABS; }
  function drawPanel(animate) {
    var m = byId[S.sel], host = $("#mp"), c = chance(m), b0 = baseChance(m), n = nextStep(m);
    var old = [].map.call(host.querySelectorAll(".mp__fv"), function (e) { return e.textContent; });
    var paint = function () {
    host.innerHTML =
      '<div class="mp__head"><div><p class="mp__k">' + where(m) + ", " + m.code + (m.kind === "up" ? ", an opening" : "") + "</p>" +
      '<h3 class="mp__title">' + m.title + "</h3><p class=\"mp__what\">" + m.what + "</p></div>" +
      '<div class="mp__figs"><div><p class="mp__fk">' + (m.law ? "Status" : m.kind === "up" ? "Chance in 2027" : "Chance of passing") + '</p><p class="mp__fv ' + (m.kind === "up" ? "" : "red") + '">' + (m.law ? "Law" : pct(c)) + "</p>" +
      (m.law ? '<p class="mp__fn">In force</p>' : c !== b0 ? '<p class="mp__fn">' + pct(b0) + " without your assumptions</p>" : '<p class="mp__fn">' + (chg(m) || "No change this week") + "</p>") + "</div>" +
      '<div><p class="mp__fk">' + (m.cost < 0 ? "Expected value" : "Expected cost") + '</p><p class="mp__fv">' + money(exp(m)) + '</p><p class="mp__fn">' + (m.law ? "Each year" : pct(c) + " × " + money(m.cost) + (m.cost < 0 ? " gain" : " cost")) + "</p></div></div></div>" +
      '<div class="sg" id="mp-tabs"></div><div class="mp__body" id="mp-body"></div>';
    if (!tabsFor(m).some(function (t) { return t[0] === S.tab; })) S.tab = "stand";
    seg($("#mp-tabs"), tabsFor(m), S.tab, function (v) { S.tab = v; drawTab(true); }, "Measure details");
    drawTab(false);
    drawCtx();
    if (window.CountFrom && old.length) host.querySelectorAll(".mp__fv").forEach(function (e, i) { CountFrom(e, old[i]); });
    };
    if (animate) swap(host, paint); else paint();
  }
  function drawTab(fade) {
    var m = byId[S.sel], body = $("#mp-body"), html = "";
    if (S.tab === "stand") html = tabStand(m);
    if (S.tab === "chain") html = tabChain(m);
    if (S.tab === "us") html = tabUs(m);
    if (S.tab === "ops") html = tabOps(m);
    if (S.tab === "who") html = tabWho(m);
    var paint = function () { body.innerHTML = html; if (S.tab === "stand" && !m.law) wireTrend(m); };
    if (fade) swap(body, paint); else paint();
  }
  function stageTrack(m) {
    return '<ol class="stages" aria-label="Stages">' + m.stages.map(function (s, i) {
      var cls = i < m.at ? "is-done" : i === m.at ? "is-now" : "";
      return '<li class="' + cls + '"><i></i><span>' + s + "</span></li>";
    }).join("") + "</ol>";
  }
  function tabStand(m) {
    var n = nextStep(m);
    var h = '<div class="stand"><div><p class="lbl">Stage</p>' + stageTrack(m);
    if (n) h += '<p class="lbl">Next step</p><p class="next"><b>' + n.s.t + "</b><br>" + longDate(n.s.d) + ", " + when(n.s.d) + "." + (n.s.p < 1 ? " Chance this step happens: " + pct(n.s.p) + "." : "") + "</p>";
    h += '<p class="lbl">Topics</p><p class="tags">' + m.tags.map(function (t) { return '<span class="pill">' + t + "</span>"; }).join(" ") + "</p></div>";
    if (!m.law) h += '<div class="trend"><p class="lbl">Chance of passing in 2027, last 13 weeks</p><div class="trend__fig" id="trend"></div></div>';
    else h += '<div class="trend"><p class="lbl">Effect on Corvane</p><p class="mp__p">' + m.us + "</p></div>";
    return h + "</div>" + history(m);
  }
  // the measure's legislative history, oldest first, running on into the steps still ahead
  function history(m) {
    var items = (m.past || []).map(function (e) { return { d: e[0], t: e[1], n: e[2], up: days(e[0]) > 0 }; });
    m.chain.forEach(function (st, i) {
      if (st.done || items.some(function (e) { return e.d === st.d; })) return;
      var as = S.assumed[m.id + ":" + i];
      items.push({ d: st.d, t: st.t, n: as ? "Assumed certain" : st.p < 1 ? "Chance this step happens: " + pct(st.p) : "Scheduled", up: true });
    });
    items.sort(function (a, b) { return D(a.d) - D(b.d); });
    if (!items.length) return "";
    var past = items.filter(function (e) { return !e.up; }), hidden = 0;
    if (!S.histAll && past.length > 2) { hidden = past.length - 2; items = items.slice(hidden); }
    var more = past.length > 2 ? '<p class="more"><button type="button" class="btn-q" id="hist-all">' + (S.histAll ? "Show less" : "Show " + hidden + " earlier event" + (hidden > 1 ? "s" : "")) + "</button></p>" : "";
    return '<div class="hist"><p class="lbl">Legislative history</p><ol class="hist__list">' + items.map(function (e) {
      return '<li class="' + (e.up ? "is-up" : "") + '"><span class="hist__d">' + md(e.d) + "<small>" + D(e.d).getFullYear() + '</small></span><span class="hist__dot" aria-hidden="true"></span><span class="hist__b"><b>' + e.t + "</b>" + (e.n ? "<small>" + e.n + "</small>" : "") + "</span></li>";
    }).join("") + "</ol>" + more + "</div>";
  }
  // for a law in force: what it has changed for us so far, what's coming, and what it costs each year
  function tabOps(m) {
    var o = m.ops, own = teamById[o.owner], tot = o.costs.reduce(function (a, c) { return a + c[1]; }, 0), mx = Math.max.apply(null, o.costs.map(function (c) { return c[1]; }));
    var list = function (rows, up) {
      return '<ol class="hist__list hist__list--ops">' + rows.map(function (e) {
        return '<li class="' + (up ? "is-up" : "") + '"><span class="hist__d">' + md(e[0]) + "<small>" + D(e[0]).getFullYear() + '</small></span><span class="hist__dot" aria-hidden="true"></span><span class="hist__b"><b>' + e[1] + "</b><small>" + e[2] + "</small></span></li>";
      }).join("") + "</ol>";
    };
    var hits = Object.keys(m.hits).map(function (id) { return ASSETS.filter(function (a) { return a.id === id; })[0].name; });
    return '<div class="ops"><div><p class="lbl">Changes since the law took effect</p>' + list(o.changed, false) + '<p class="lbl">Coming up</p>' + list(o.coming, true) + "</div>" +
      '<div><p class="lbl">Yearly cost to Corvane</p><ul class="then">' + o.costs.map(function (c) {
        return '<li><span>' + c[0] + '</span><span class="then__bar"><i style="--w:' + (c[1] / mx * 100).toFixed(0) + '%"></i></span><b>' + money(c[1]) + "</b></li>";
      }).join("") + '<li class="then__tot"><span>Total each year</span><span></span><b>' + money(tot) + "</b></li></ul>" +
      '<p class="lbl">Compliance risk</p><p class="mp__p">' + o.risk + "</p>" +
      '<p class="lbl">Business lines affected</p><p class="tags">' + hits.map(function (h) { return '<span class="pill">' + h + "</span>"; }).join(" ") + "</p>" +
      '<p class="lbl">Compliance owner</p><p class="ops__own">' + av(own, true) + "<span><b>" + own.name + "</b><small>" + own.role + "</small></span></p></div></div>";
  }
  function wireTrend(m) {
    var h = P.history(m, baseChance(m)), W = 520, H = 170, L = 36, R = 12, T = 12, B = 26;
    var hi = Math.min(1, Math.ceil((Math.max.apply(null, h) + 0.05) * 10) / 10), lo = Math.max(0, Math.floor((Math.min.apply(null, h) - 0.05) * 10) / 10);
    var x = function (i) { return L + i / (h.length - 1) * (W - L - R); }, y = function (v) { return T + (1 - (v - lo) / (hi - lo)) * (H - T - B); };
    var grid = "", ticks = [];
    for (var v = lo; v <= hi + 1e-9; v += (hi - lo) > 0.4 ? 0.2 : 0.1) ticks.push(v);
    ticks.forEach(function (v) { grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '"/><text x="' + (L - 6) + '" y="' + (y(v) + 3.5).toFixed(1) + '" text-anchor="end">' + Math.round(v * 100) + "%</text>"; });
    var dates = []; for (var i = 0; i < 13; i++) { var d = new Date(NOW); d.setDate(d.getDate() - (12 - i) * 7); dates.push(MON[d.getMonth()] + " " + d.getDate()); }
    var xl = [0, 4, 8, 12].map(function (i) { return '<text x="' + x(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? "start" : i === 12 ? "end" : "middle") + '">' + dates[i] + "</text>"; }).join("");
    var d = "M" + h.map(function (v, i) { return x(i).toFixed(1) + " " + y(v).toFixed(1); }).join("L");
    var area = d + "L" + x(12).toFixed(1) + " " + (H - B) + "L" + L + " " + (H - B) + "Z";
    $("#trend").innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" class="trend__svg" role="img" aria-label="Chance over 13 weeks, from ' + pct(h[0]) + " to " + pct(h[12]) + '">' +
      '<g class="trend__grid">' + grid + "</g><g class=\"trend__x\">" + xl + '</g><path class="trend__area" d="' + area + '"/><path class="trend__line" pathLength="1" d="' + d + '"/>' +
      '<circle class="trend__end" cx="' + x(12).toFixed(1) + '" cy="' + y(h[12]).toFixed(1) + '" r="4"/><line class="trend__hair" y1="' + T + '" y2="' + (H - B) + '" hidden/><circle class="trend__dot" r="4" hidden/>' +
      '<rect class="trend__hit" x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + H + '"/></svg>';
    var svg = $("#trend svg"), hair = svg.querySelector(".trend__hair"), dot = svg.querySelector(".trend__dot");
    var move = function (e) {
      var r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W;
      var i = Math.max(0, Math.min(12, Math.round((px - L) / (W - L - R) * 12)));
      hair.hidden = dot.hidden = false;
      hair.setAttribute("x1", x(i)); hair.setAttribute("x2", x(i)); dot.setAttribute("cx", x(i)); dot.setAttribute("cy", y(h[i]));
      showPop(svg, "<b>" + pct(h[i]) + "</b><span>Week of " + dates[i] + "</span>", r.left + x(i) / W * r.width, r.top + y(h[i]) / H * r.height);
    };
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerleave", function () { hair.hidden = dot.hidden = true; hidePop(); });
    requestAnimationFrame(function () { $("#trend").classList.add("is-in"); });
  }
  function tabChain(m) {
    if (m.law) return '<p class="mp__p">Already in force. ' + m.us + "</p>";
    var c = chance(m), any = false;
    var steps = m.chain.map(function (s, i) {
      var key = m.id + ":" + i, as = !!S.assumed[key]; if (as) any = true;
      var cls = s.done ? "is-done" : as ? "is-as" : "";
      var tag = s.done ? '<span class="pill">Done</span>' : as ? '<span class="pill pill--red">Assumed</span>' : '<span class="pill' + (s.p >= 0.7 ? " pill--amber" : "") + '">' + pct(s.p) + "</span>";
      return '<li class="step ' + cls + '"><button type="button" class="step__b" data-step="' + i + '"' + (s.done ? "" : ' title="' + (as ? "Undo this assumption" : "Treat this step as certain") + '"') + '' + (s.done ? " disabled" : "") + ' aria-pressed="' + as + '">' +
        '<span class="step__d">' + (days(s.d) < 0 ? md(s.d) + ", " + D(s.d).getFullYear() : md(s.d)) + "</span><span class=\"step__t\">" + s.t + "</span>" + tag + "</button></li>";
    }).join("");
    var tot = m.then.reduce(function (s, t) { return s + t.c; }, 0), mx = Math.max.apply(null, m.then.map(function (t) { return Math.abs(t.c); }));
    var then = m.then.map(function (t) {
      return '<li><span>' + t.t + '</span><span class="then__bar ' + (t.c < 0 ? "is-up" : "") + '"><i style="--w:' + (Math.abs(t.c) / mx * 100).toFixed(0) + '%"></i></span><b>' + (t.c < 0 ? "+" : "") + money(t.c) + "</b></li>";
    }).join("");
    return '<p class="mp__p">The measure’s overall chance is the chances of its remaining steps multiplied together. Setting a step to certain updates every figure on the page.</p>' +
      '<ol class="chain">' + steps + '<li class="chain__end"><span class="chain__res"><small>' + (m.kind === "up" ? "Chance of success" : "Chance of passing") + "</small><b>" + pct(c) + "</b></span></li></ol>" +
      (any ? '<p class="chain__reset"><button type="button" class="btn-q" id="chain-reset">Clear assumptions</button></p>' : "") +
      '<p class="lbl">' + (m.kind === "up" ? "Value to Corvane if approved" : "Cost to Corvane if passed") + '</p><ul class="then">' + then + '<li class="then__tot"><span>Total for 2027</span><span></span><b>' + (tot < 0 ? "+" : "") + money(tot) + "</b></li></ul>";
  }
  $("#mp").addEventListener("click", function (e) {
    var b = e.target.closest(".step__b");
    if (b && !b.disabled) {
      var key = S.sel + ":" + b.dataset.step;
      if (S.assumed[key]) delete S.assumed[key]; else S.assumed[key] = true;
      refresh(); return;
    }
    if (e.target.closest("#hist-all")) { S.histAll = !S.histAll; drawTab(true); return; }
    if (e.target.closest("#chain-reset")) {
      Object.keys(S.assumed).forEach(function (k) { if (k.indexOf(S.sel + ":") === 0) delete S.assumed[k]; });
      refresh(); return;
    }
    var pb = e.target.closest("[data-person]");
    if (pb) { S.ppSel = pb.dataset.person; if (!shownPeople().some(function (p) { return p.id === S.ppSel; })) S.ppAll = true; drawPeople(); $("#people").scrollIntoView({ behavior: REDUCE ? "auto" : "smooth" }); }
  });
  function tabUs(m) {
    var hits = Object.keys(m.hits).sort(function (a, b) { return m.hits[b] - m.hits[a]; });
    var sev = ["", "Minor", "Significant", "Severe"];
    var h = '<div class="us"><div><p class="mp__p">' + m.us + '</p><p class="calc">' + (m.law ? "Costs " + money(m.cost) + " a year while in force." :
      pct(chance(m)) + " chance × " + money(m.cost) + " = <b>" + money(exp(m)) + "</b> " + (m.cost < 0 ? "expected value" : "expected cost") + " in 2027.") + "</p></div>";
    h += '<ul class="hits">' + hits.map(function (id) {
      var a = ASSETS.filter(function (x) { return x.id === id; })[0], s = m.hits[id];
      return '<li><span class="hits__n"><b>' + a.name + "</b><small>" + a.note + '</small></span><span class="sev sev--' + s + (m.kind === "up" ? " sev--up" : "") + '" aria-label="' + sev[s] + '">' +
        [1, 2, 3].map(function (k) { return "<i" + (k <= s ? ' class="on"' : "") + "></i>"; }).join("") + "<b>" + (m.kind === "up" ? ["", "Small gain", "Moderate gain", "Large gain"][s] : sev[s]) + "</b></span></li>";
    }).join("") + "</ul></div>";
    return h;
  }
  function tabWho(m) {
    var ps = m.people.map(function (id) { return personById[id]; });
    var st = P.STATEMENTS.filter(function (s) { return s.m === m.id; });
    var h = '<div class="who"><div><p class="lbl">Stakeholders</p>';
    h += ps.length ? '<ul class="who__list">' + ps.map(function (p) {
      var s = STANCE[p.stance];
      return '<li><button type="button" data-person="' + p.id + '"><span><b>' + p.name + "</b><small>" + p.role + '</small></span><span class="who__r"><span class="pill ' + s[1] + '">' + s[0] + "</span>" + tieMeter(p.tie) + "</span></button></li>";
    }).join("") + "</ul>" : '<p class="mp__p">No advocacy planned. We track this law for compliance.</p>';
    h += '</div><div><p class="lbl">Statements</p>';
    h += st.length ? '<ul class="who__q">' + st.map(function (s) { return '<li><p>“' + s.q + '”</p><small>' + s.who + ". " + s.where + ", " + md(s.d) + "</small></li>"; }).join("") + "</ul>" : '<p class="mp__p">Nothing notable yet.</p>';
    return h + "</div></div>";
  }

  function select(id, scroll) {
    if (!byId[id]) return;
    var changed = S.sel !== id; S.sel = id;
    if (changed) { S.histAll = S.ppAll = S.tlAll = false; S.netOpen = null; S.colOpen = false; S.ppSel = null; }
    if (!visible(byId[id])) { S.level = "all"; S.kind = "all"; S.state = null; S.q = ""; drawFilters(); drawMap(); drawRows(); }
    if (changed) markSel(); else { drawRows(); drawRank(); }
    drawPanel(changed);
    if (changed) drawScoped(true);
    if (scroll) $("#mp").scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" });
  }
  function refresh() { drawFigs(false); drawRank(); drawMap(); drawRows(); drawPanel(false); drawMatrix(); drawCal(); }
  // everything below the measure panel follows the selected measure's jurisdiction
  function drawScoped(anim) {
    var go = function (el, f) { if (anim) swap(el, f); else f(); };
    S._anim = anim;
    if (!anim) { drawMatrix(); drawCal(); }
    drawGroundScope(anim);
    go($("#net"), drawNet); go($("#people .pp"), drawPeople); go($("#rec"), drawRecord); go($("#inc"), drawIncoming); go($("#asks"), drawAsks);
    renumber();
  }
  // the selected measure's highlight moves on the elements already drawn, so it eases across rather than snapping
  function markSel() {
    var tog = function (sel, attr, extra) {
      document.querySelectorAll(sel).forEach(function (el) {
        var on = el.getAttribute(attr) === S.sel; el.classList.toggle("is-sel", on);
        if (el.hasAttribute("aria-selected")) el.setAttribute("aria-selected", on);
        if (extra) el.classList.toggle("is-dim", !on);
      });
    };
    tog("#rows .row", "data-id"); tog("#rank .rank__row, #rank-up .rank__row", "data-m"); tog("#mx [data-col]", "data-col"); tog("#cal .cal__dot", "data-m", true);
  }
  // the strip under the top bar: the measure the page follows, and its figures
  function drawCtx() {
    var m = cur(), c = chance(m), n = nextStep(m), f = function (k, v, cls) { return '<span class="ctx__i"><span class="ctx__k">' + k + '</span><b class="ctx__v' + (cls ? " " + cls : "") + '">' + v + "</b></span>"; };
    $("#ctx-b").textContent = m.short;
    $("#ctx-figs").innerHTML = f("Jurisdiction", m.level === "federal" ? "Federal" : where(m), "ctx__v--s") +
      (m.law ? f("Status", "In force") : f(m.kind === "up" ? "Chance in 2027" : "Chance of passing", pct(c), m.kind === "up" ? "" : "red")) +
      f(m.cost < 0 ? "Expected value" : m.law ? "Cost each year" : "Expected cost", money(exp(m))) +
      (m.law && m.ops ? f("Next deadline", md(m.ops.coming[0][0])) : f("Next step", n ? md(n.s.d) : "None scheduled"));
  }
  function renumber() { // sections that don't apply to this measure hide, and the rest count on
    var n = 0;
    document.querySelectorAll("main > .sec").forEach(function (sec) { if (!sec.dataset.off) sec.querySelector(".sec__title > span").textContent = ++n; });
  }
  function showSec(sec, on, anim) { // a section folds away or drops open
    if (!!sec.dataset.off === !on) return;
    sec.dataset.off = on ? "" : "1";
    if (anim) slide(sec, on); else sec.hidden = !on;
  }

  // ---------- 3. the exposure matrix ----------
  function drawMatrix() {
    var cols = M.filter(function (m) { return m.cost > 0; }).sort(function (a, b) { return exp(b) - exp(a); });
    var cell = function (m, a) { // a measure's expected cost split across what it hits, by severity
      var w = m.hits[a]; if (!w) return 0;
      var tot = Object.keys(m.hits).reduce(function (s, k) { return s + m.hits[k]; }, 0);
      return exp(m) * w / tot;
    };
    var bins = [0.25, 1, 3, 6];
    var head = "<thead><tr><th scope=\"col\" class=\"mx__corner\">Business line</th>" + cols.map(function (m) {
      return '<th scope="col" data-col="' + m.id + '" class="' + (S.sel === m.id ? "is-sel" : "") + '"><button type="button" data-m="' + m.id + '">' + m.short + "</button></th>";
    }).join("") + '<th scope="col" class="mx__tot">Total</th></tr></thead>';
    var body = "<tbody>" + ASSETS.map(function (a) {
      var tot = 0;
      var tds = cols.map(function (m) {
        var v = cell(m, a.id); tot += v;
        if (!v) return '<td data-col="' + m.id + '" class="mx__nil' + (S.sel === m.id ? " is-sel" : "") + '"></td>';
        var b = bin(v, bins);
        return '<td data-col="' + m.id + '" class="' + (S.sel === m.id ? "is-sel" : "") + '"><button type="button" class="mx__c' + (b >= 3 ? " is-dark" : "") + '" style="background:' + RAMP[b] + '" data-m="' + m.id + '" data-a="' + a.id + '" aria-label="' + a.name + ", " + m.short + ", " + money(v) + '">' + (v >= 0.95 ? money(v) : "") + "</button></td>";
      }).join("");
      return '<tr><th scope="row"><b>' + a.name + "</b></th>" + tds + '<td class="mx__tot">' + money(tot) + "</td></tr>";
    }).join("") + "</tbody>";
    $("#mx").innerHTML = head + body;
    $("#mx").onmouseover = function (e) {
      var b = e.target.closest(".mx__c"); if (!b) return;
      var m = byId[b.dataset.m], a = ASSETS.filter(function (x) { return x.id === b.dataset.a; })[0];
      showPop(b, "<b>" + m.short + "</b><span>" + a.name + ": " + money(cell(m, a.id)) + " expected cost</span>");
    };
    $("#mx").onmouseout = function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest(".mx__c")) hidePop(); };
    $("#mx-legend").innerHTML = ["Under $0.25M", "$0.25–1M", "$1–3M", "$3–6M", "$6M or more"].map(function (t, i) { return '<span><i style="background:' + RAMP[i] + '"></i>' + t + "</span>"; }).join("") + "<span>Cells under $1M show their value on hover</span>";
  }

  // ---------- 4. on the ground ----------
  function drawGround() {
    seg($("#gr-tabs"), [["timeline", "Timeline"], ["site", "Site plan"], ["footage", "Footage"]], S.grTab, function (v) { S.grTab = v; drawGroundView(true); }, "North Calder");
    drawGroundView(false);
    barChart($("#turnout"), P.TURNOUT, function (v) { return v + " people"; });
    lineChart($("#petition"), P.PETITION, function (v) { return v.toLocaleString("en-US") + " signatures"; });
  }
  function drawGroundScope(anim) { showSec($("#ground"), GROUND_IDS.indexOf(S.sel) >= 0, anim); }
  var KINDS = { meeting: "Public meeting", protest: "Residents", legal: "Legal", us: "Corvane" };
  function drawGroundView(fade) {
    var v = $("#gr-view"), html = "";
    if (S.grTab === "timeline") {
      var all = P.GROUND, past = all.filter(function (g) { return !g.up; }), cut = S.tlAll ? 0 : Math.max(0, past.length - 3);
      html = '<ol class="tl">' + all.slice(cut).map(function (g) {
        return '<li class="tl__i' + (g.up ? " is-up" : "") + " tl--" + g.kind + '"><span class="tl__d">' + md(g.d) + (g.up ? "<small>" + when(g.d) + "</small>" : "") + '</span><span class="tl__dot" aria-hidden="true"></span>' +
          '<span class="tl__b"><span class="pill' + (g.kind === "protest" ? " pill--red" : g.kind === "us" ? " pill--green" : g.kind === "legal" ? " pill--amber" : "") + '">' + KINDS[g.kind] + "</span><b>" + g.t + "</b><small>" + g.n + "</small>" +
          "</span></li>";
      }).join("") + "</ol>" + (past.length > 3 ? '<p class="more"><button type="button" class="btn-q" id="tl-all">' + (S.tlAll ? "Show less" : "Show " + cut + " earlier events") + "</button></p>" : "");
    }
    if (S.grTab === "site") html = siteSvg();
    if (S.grTab === "footage") html = videoCard(P.STATEMENTS.filter(function (s) { return s.clip && s.m === "moratorium"; })[0], true);
    if (fade) swap(v, function () { v.innerHTML = html; }); else v.innerHTML = html;
  }
  document.addEventListener("click", function (e) { if (e.target.closest("#tl-all")) { S.tlAll = !S.tlAll; drawGroundView(true); } });
  function siteSvg() { // a schematic of the campus: what the moratorium would stop and what the appeal touches
    return '<figure class="site"><svg viewBox="0 0 640 380" role="img" aria-label="Site plan of the North Calder campus. The wet lab and compute hall phase 1 are under construction. Compute hall phase 2 and its substation would be stopped by the moratorium. The stormwater basin sits inside the Calder Brook buffer named in the wetlands appeal.">' +
      '<rect class="site__land" x="0" y="0" width="640" height="380" rx="12"/>' +
      '<path class="site__road" d="M0 330 C160 322 300 338 640 318"/><text class="site__lbl" x="18" y="318">Route 117</text>' +
      '<path class="site__buffer" d="M400 0 C380 80 450 150 420 230 C395 300 470 340 455 380 L560 380 C575 330 505 290 525 225 C555 140 490 80 510 0 Z"/>' +
      '<path class="site__brook" d="M455 0 C435 80 505 150 475 230 C450 300 525 340 510 380"/>' +
      '<text class="site__lbl site__lbl--b" x="530" y="40">Calder Brook</text><text class="site__lbl" x="530" y="56">100-foot buffer</text>' +
      '<rect class="site__plot" x="70" y="60" width="300" height="230" rx="6"/><text class="site__lbl" x="80" y="80">Corvane parcel, 41 acres</text>' +
      '<rect class="site__bld" x="95" y="100" width="110" height="70" rx="4"/><text class="site__in" x="150" y="132" text-anchor="middle">Wet lab</text><text class="site__in site__in--s" x="150" y="148" text-anchor="middle">Permitted, being built</text>' +
      '<rect class="site__bld" x="220" y="100" width="120" height="70" rx="4"/><text class="site__in" x="280" y="132" text-anchor="middle">Compute hall 1</text><text class="site__in site__in--s" x="280" y="148" text-anchor="middle">8 MW, being built</text>' +
      '<rect class="site__stop" x="220" y="185" width="120" height="70" rx="4"/><text class="site__in site__in--r" x="280" y="217" text-anchor="middle">Compute hall 2</text><text class="site__in site__in--s site__in--r" x="280" y="233" text-anchor="middle">30 MW, 2028</text>' +
      '<rect class="site__stop" x="110" y="200" width="70" height="45" rx="4"/><text class="site__in site__in--r site__in--s" x="145" y="226" text-anchor="middle">Substation</text>' +
      '<ellipse class="site__basin" cx="405" cy="250" rx="34" ry="18"/><text class="site__lbl" x="405" y="286" text-anchor="middle">Stormwater basin</text>' +
      '<circle class="site__home" cx="40" cy="40" r="5"/><circle class="site__home" cx="28" cy="70" r="5"/><circle class="site__home" cx="600" cy="150" r="5"/><circle class="site__home" cx="612" cy="180" r="5"/><circle class="site__home" cx="590" cy="210" r="5"/>' +
      '<text class="site__lbl" x="586" y="240" text-anchor="middle">Abutting homes</text>' +
      "</svg><figcaption class=\"site__key\"><span><i class=\"k-bld\"></i>Under construction</span><span><i class=\"k-stop\"></i>Stopped if the moratorium passes</span><span><i class=\"k-buf\"></i>Buffer named in the wetlands appeal</span></figcaption></figure>";
  }
  function videoCard(s, big) {
    return '<div class="vid' + (big ? " vid--big" : "") + '" data-vid="' + P.STATEMENTS.indexOf(s) + '">' +
      '<button type="button" class="vid__poster" aria-label="Play the clip from ' + esc(s.who) + '"><span class="vid__frame"><span class="vid__play" aria-hidden="true"></span><span class="vid__dur">' + s.dur + "</span></span>" +
      '<span class="vid__cap"><b>' + s.who + "</b><small>" + s.where + ", " + longDate(s.d) + "</small></span></button>" +
      '<div class="vid__tr" hidden><div class="vid__prog"><i></i></div><ol>' + s.clip.map(function (c) { return '<li><span>' + c[0] + "</span><p>" + c[1] + "</p></li>"; }).join("") + "</ol></div></div>";
  }
  // open or fold a block with its height easing, as panels do elsewhere on the platform
  // a block whose content changes: the old content fades out, the new is drawn, and the block eases to its new height
  // as the new content fades in. A second change mid-way draws at once and carries on from the current height.
  function swap(el, render) {
    if (!el) return;
    if (REDUCE || el.offsetParent === null) { if (el._sw) { clearTimeout(el._sw); el._sw = null; } render(); return; }
    clearTimeout(el._gr);
    if (el._sw) { clearTimeout(el._sw); el._sw = null; render(); grow(el, el.offsetHeight); return; }
    var h0 = el.offsetHeight;
    el.style.transition = "opacity 0.14s ease"; el.style.opacity = "0";
    el._sw = setTimeout(function () { el._sw = null; render(); grow(el, h0); }, 140);
  }
  function grow(el, h0) {
    el.style.transition = "none"; el.style.height = ""; var h1 = el.offsetHeight;
    el.style.height = h0 + "px"; el.style.overflow = "clip"; el.style.overflowClipMargin = "24px"; el.offsetHeight;
    el.style.transition = "height 0.38s cubic-bezier(.3,.7,.3,1), opacity 0.28s ease";
    el.style.height = h1 + "px"; el.style.opacity = "1";
    clearTimeout(el._gr);
    el._gr = setTimeout(function () { el.style.transition = el.style.height = el.style.overflow = el.style.overflowClipMargin = el.style.opacity = ""; }, 400);
  }
  function slide(el, open) {
    if (el._sl) { clearTimeout(el._sl); el._sl = null; }
    if (REDUCE) { el.hidden = !open; el.style.height = ""; return; }
    var from = el.hidden ? 0 : el.offsetHeight;
    el.hidden = false;
    el.style.height = "auto"; var to = open ? el.offsetHeight : 0;
    el.style.overflow = "hidden"; el.style.height = from + "px"; el.style.opacity = open ? (from ? "" : "0") : "1";
    el.offsetHeight;
    el.style.transition = "height 0.38s cubic-bezier(.3,.7,.3,1), opacity 0.3s ease";
    el.style.height = to + "px"; el.style.opacity = open ? "1" : "0";
    el._sl = setTimeout(function () {
      el._sl = null; el.style.transition = el.style.height = el.style.overflow = el.style.opacity = "";
      if (!open) el.hidden = true;
    }, 400);
  }
  function stopClip(box) {
    if (box._t) { clearInterval(box._t); box._t = null; }
    box.classList.remove("is-playing");
  }
  document.addEventListener("click", function (e) { // a clip plays its transcript: each line lights in turn as the bar fills; selecting it again folds it away
    var b = e.target.closest(".vid__poster"); if (!b) return;
    var box = b.parentNode, tr = box.querySelector(".vid__tr"), lis = tr.querySelectorAll("li"), bar = tr.querySelector(".vid__prog i");
    if (box.classList.contains("is-open")) { stopClip(box); box.classList.remove("is-open"); slide(tr, false); return; }
    box.classList.add("is-open", "is-playing");
    lis.forEach(function (l) { l.classList.remove("is-on", "is-past"); });
    bar.style.transition = "none"; bar.style.width = "0"; bar.offsetWidth; bar.style.transition = "";
    slide(tr, true);
    var i = 0, n = lis.length, step = REDUCE ? 0 : 1800;
    var go = function () {
      lis.forEach(function (l, k) { l.classList.toggle("is-on", k === i); l.classList.toggle("is-past", k < i); });
      bar.style.width = ((i + 1) / n * 100) + "%";
      i++; if (i >= n) stopClip(box);
    };
    if (step) { go(); box._t = setInterval(go, step); } else { lis.forEach(function (l) { l.classList.add("is-past"); }); bar.style.width = "100%"; stopClip(box); }
  });

  function barChart(host, data, fmt) {
    var W = 360, H = 170, L = 34, R = 8, T = 10, B = 24, mx = 350, n = data.length, bw = (W - L - R) / n;
    var y = function (v) { return T + (1 - v / mx) * (H - T - B); };
    var g = [0, 100, 200, 300].map(function (v) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L - 6) + '" y="' + (y(v) + 3.5) + '" text-anchor="end">' + v + "</text>"; }).join("");
    var bars = data.map(function (d, i) {
      var x = L + i * bw + bw * 0.22, w = bw * 0.56, top = y(d[1]);
      return '<g class="bar" data-i="' + i + '"><rect class="bar__hit" x="' + (L + i * bw) + '" y="' + T + '" width="' + bw + '" height="' + (H - T - B) + '"/>' +
        '<path class="bar__m" d="M' + x + " " + (H - B) + "V" + (top + 4) + "Q" + x + " " + top + " " + (x + 4) + " " + top + "H" + (x + w - 4) + "Q" + (x + w) + " " + top + " " + (x + w) + " " + (top + 4) + "V" + (H - B) + 'Z"/>' +
        '<text class="bar__x" x="' + (x + w / 2) + '" y="' + (H - 7) + '" text-anchor="middle">' + d[0] + "</text>" +
        (i === n - 1 ? '<text class="bar__v" x="' + (x + w / 2) + '" y="' + (top - 6) + '" text-anchor="middle">' + d[1] + "</text>" : "") + "</g>";
    }).join("");
    host.innerHTML = '<svg class="ch ch--bar" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Turnout: ' + data.map(function (d) { return d[0] + ", " + d[1]; }).join("; ") + '"><g class="ch__grid">' + g + "</g>" + bars + "</svg>";
    host.querySelectorAll(".bar").forEach(function (gEl) {
      gEl.addEventListener("pointerenter", function () { var d = data[+gEl.dataset.i]; showPop(gEl.querySelector(".bar__m"), "<b>" + fmt(d[1]) + "</b><span>" + d[0] + ", 2026</span>"); });
      gEl.addEventListener("pointerleave", hidePop);
    });
  }
  function lineChart(host, data, fmt) {
    var W = 360, H = 170, L = 40, R = 10, T = 10, B = 24, mx = 1400, n = data.length;
    var x = function (i) { return L + i / (n - 1) * (W - L - R); }, y = function (v) { return T + (1 - v / mx) * (H - T - B); };
    var g = [0, 500, 1000].map(function (v) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L - 6) + '" y="' + (y(v) + 3.5) + '" text-anchor="end">' + v.toLocaleString("en-US") + "</text>"; }).join("");
    var d = "M" + data.map(function (p, i) { return x(i).toFixed(1) + " " + y(p[1]).toFixed(1); }).join("L");
    var xl = [0, 4, 9].map(function (i) { return '<text x="' + x(i) + '" y="' + (H - 7) + '" text-anchor="' + (i === 0 ? "start" : i === n - 1 ? "end" : "middle") + '">' + data[i][0] + "</text>"; }).join("");
    host.innerHTML = '<svg class="ch ch--line" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Petition signatures rising from 60 on October 5 to 1,240 on December 7"><g class="ch__grid">' + g + "</g><g class=\"ch__x\">" + xl + "</g>" +
      '<path class="ch__area" d="' + d + "L" + x(n - 1) + " " + (H - B) + "L" + L + " " + (H - B) + 'Z"/><path class="ch__line" pathLength="1" d="' + d + '"/>' +
      '<circle class="ch__end" cx="' + x(n - 1) + '" cy="' + y(data[n - 1][1]) + '" r="4"/><text class="ch__v" x="' + (x(n - 1) - 8) + '" y="' + (y(data[n - 1][1]) - 8) + '" text-anchor="end">1,240</text>' +
      '<line class="ch__hair" y1="' + T + '" y2="' + (H - B) + '" hidden/><circle class="ch__dot" r="4" hidden/><rect class="ch__hit" x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + H + '"/></svg>';
    var svg = host.querySelector("svg"), hair = svg.querySelector(".ch__hair"), dot = svg.querySelector(".ch__dot");
    svg.addEventListener("pointermove", function (e) {
      var r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - R) * (n - 1))));
      hair.hidden = dot.hidden = false; hair.setAttribute("x1", x(i)); hair.setAttribute("x2", x(i)); dot.setAttribute("cx", x(i)); dot.setAttribute("cy", y(data[i][1]));
      showPop(svg, "<b>" + fmt(data[i][1]) + "</b><span>Week of " + data[i][0] + "</span>", r.left + x(i) / W * r.width, r.top + y(data[i][1]) / H * r.height);
    });
    svg.addEventListener("pointerleave", function () { hair.hidden = dot.hidden = true; hidePop(); });
  }

  // ---------- 5. people ----------
  var TYPES = [["all", "Everyone"], ["office", "Members’ offices"], ["agency", "Agencies"], ["industry", "Industry groups"], ["advocate", "Advocates"], ["local", "Local"]];
  var TYPE1 = { office: "Member’s office", agency: "Agency", industry: "Industry group", advocate: "Advocacy group", local: "Local" };
  function scopedPeople() { // the measure's own stakeholders, else those on the jurisdiction's other measures
    var m = cur(), ids = m.people.slice();
    if (!ids.length) M.forEach(function (x) { if (keyOf(x) === keyOf(m)) x.people.forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); }); });
    return { own: m.people.length > 0, list: ids.map(function (id) { return personById[id]; }) };
  }
  function shownPeople() { return S.ppAll ? PEOPLE : scopedPeople().list; }
  // who on our team covers this measure's stakeholders: one avatar each, opening that person's relationships on request,
  // and the usual collaborators folded away behind one button
  function drawNet() {
    var ps = scopedPeople().list;
    var team = TEAM.filter(function (t) { return ps.some(function (p) { return p.owner === t.id || p.ties.some(function (x) { return x[0] === t.id; }); }); });
    var none = ps.filter(function (p) { return !p.owner; }).length;
    var btn = function (t) {
      var n = ps.filter(function (p) { return p.owner === t.id || p.ties.some(function (x) { return x[0] === t.id; }); }).length;
      return '<button type="button" class="tmb' + (S.netOpen === t.id ? " is-on" : "") + '" data-team="' + t.id + '" aria-expanded="' + (S.netOpen === t.id) + '">' + av(t, true) + "<span><b>" + t.name + "</b><small>" + n + (n > 1 ? " stakeholders" : " stakeholder") + "</small></span></button>";
    };
    $("#net").innerHTML = '<div class="net__bar"><p class="net__k">Our team on this measure</p><div class="net__team">' + (team.length ? team.map(btn).join("") : '<span class="net__none">No one at Corvane covers these stakeholders yet.</span>') +
      (none ? '<span class="net__gap">' + none + " with no owner</span>" : "") + '</div><button type="button" class="btn-q" id="col-tog" aria-expanded="' + S.colOpen + '">Usual collaborators</button></div>' +
      '<div class="net__detail" id="net-detail"' + (S.netOpen ? "" : " hidden") + ">" + netDetail() + "</div>" +
      '<div class="net__cols" id="net-cols"' + (S.colOpen ? "" : " hidden") + '><ul class="cols">' + P.COLLAB.map(function (c) {
        var name = c.person ? '<button type="button" class="col__name" data-person="' + c.person + '">' + c.name + "</button>" : '<b class="col__name">' + c.name + "</b>";
        return '<li class="col"><span class="col__h"><span>' + name + "<small>" + c.kind + '</small></span><span class="col__team">' + c.team.map(function (id) { return av(teamById[id], true); }).join("") + "</span></span>" +
          '<p class="col__what">' + c.what + '</p><p class="col__recent">Latest: ' + c.recent + "</p></li>";
      }).join("") + "</ul></div>";
  }
  function netDetail() {
    if (!S.netOpen) return "";
    var t = teamById[S.netOpen];
    var owns = PEOPLE.filter(function (p) { return p.owner === t.id; }), knows = PEOPLE.filter(function (p) { return p.owner !== t.id && p.ties.some(function (x) { return x[0] === t.id; }); });
    var chip = function (p, own) { return '<button type="button" class="nchip' + (own ? "" : " nchip--tie") + (S.ppSel === p.id ? " is-sel" : "") + '" data-person="' + p.id + '">' + shortName(p) + "</button>"; };
    return '<p class="net__who"><b>' + t.name + "</b>, " + t.role.charAt(0).toLowerCase() + t.role.slice(1) + ". " + t.note + "</p>" +
      '<p class="lbl">Owns</p><p class="tm__chips">' + (owns.map(function (p) { return chip(p, true); }).join("") || "None") + "</p>" +
      (knows.length ? '<p class="lbl">Also knows</p><p class="tm__chips">' + knows.map(function (p) { return chip(p, false); }).join("") + "</p>" : "");
  }
  document.addEventListener("click", function (e) {
    var tb = e.target.closest("#net [data-team]");
    if (tb) {
      var was = S.netOpen; S.netOpen = was === tb.dataset.team ? null : tb.dataset.team;
      $("#net").querySelectorAll(".tmb").forEach(function (b) { var on = b.dataset.team === S.netOpen; b.classList.toggle("is-on", on); b.setAttribute("aria-expanded", on); });
      var d = $("#net-detail");
      if (S.netOpen && was) swap(d, function () { d.innerHTML = netDetail(); });
      else if (S.netOpen) { d.innerHTML = netDetail(); slide(d, true); }
      else slide(d, false);
      return;
    }
    if (e.target.closest("#col-tog")) { S.colOpen = !S.colOpen; e.target.closest("#col-tog").setAttribute("aria-expanded", S.colOpen); slide($("#net-cols"), S.colOpen); return; }
    var b = e.target.closest("#net [data-person]"); if (!b) return;
    S.ppSel = b.dataset.person;
    if (!shownPeople().some(function (p) { return p.id === S.ppSel; })) S.ppAll = true;
    drawPeople(); $("#net").querySelectorAll(".nchip").forEach(function (c) { c.classList.toggle("is-sel", c.dataset.person === S.ppSel); });
    var pan = $("#pp-panel"), r = pan.getBoundingClientRect();
    if (r.top > innerHeight - 120 || r.bottom < 80) pan.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "nearest" });
  });
  function drawPeople() {
    var sc = scopedPeople(), ps = shownPeople();
    if (!ps.some(function (p) { return p.id === S.ppSel; })) S.ppSel = ps.length ? ps[0].id : PEOPLE[0].id;
    $("#pp-note").textContent = S.ppAll ? "Every stakeholder we track, where each stands, and who at Corvane knows them." :
      sc.own ? "The people and groups shaping this measure, where each stands, and who at Corvane knows them." :
      "No one is working this measure directly. These are the people and groups shaping other " + scopeName(keyOf(cur())) + " measures.";
    var empty = !ps.length;
    if (empty) $("#pp-note").textContent = "We don’t track anyone on " + scopeName(keyOf(cur())) + " measures yet.";
    $("#pp-all").textContent = S.ppAll ? "Show fewer" : "Show all " + PEOPLE.length + " stakeholders";
    $("#pp-panel").hidden = empty; $("#pp-list").hidden = empty; $("#net").hidden = empty;
    if (empty) return;
    drawPeopleList(); drawPerson(false);
  }
  $("#pp-all").addEventListener("click", function () { S.ppAll = !S.ppAll; swap($("#people .pp"), drawPeople); });
  function drawPeopleList() {
    var ps = shownPeople();
    $("#pp-list").innerHTML = ps.map(function (p) {
      var s = STANCE[p.stance];
      return '<li role="option" tabindex="0" aria-selected="' + (S.ppSel === p.id) + '" class="pr' + (S.ppSel === p.id ? " is-sel" : "") + '" data-p="' + p.id + '"><span class="pr__n"><b>' + p.name + "</b><small>" + p.role + '</small></span><span class="pr__r"><span class="pill ' + s[1] + '">' + s[0] + "</span>" + tieMeter(p.tie) + "</span></li>";
    }).join("");
  }
  $("#pp-list").addEventListener("click", function (e) { var li = e.target.closest(".pr"); if (li) { S.ppSel = li.dataset.p; drawPeopleList(); drawPerson(true); } });
  $("#pp-list").addEventListener("keydown", function (e) {
    var li = e.target.closest(".pr"); if (!li) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); S.ppSel = li.dataset.p; drawPeopleList(); drawPerson(true); $('[data-p="' + S.ppSel + '"]').focus(); }
    if (e.key === "ArrowDown" && li.nextElementSibling) { e.preventDefault(); li.nextElementSibling.focus(); }
    if (e.key === "ArrowUp" && li.previousElementSibling) { e.preventDefault(); li.previousElementSibling.focus(); }
  });
  function drawPerson(fade) {
    var p = personById[S.ppSel], s = STANCE[p.stance], host = $("#pp-panel");
    var ms = M.filter(function (m) { return m.people.indexOf(p.id) >= 0; });
    var inc = P.INCOMING.filter(function (i) { return i.person === p.id; })[0];
    var ids = (p.owner ? [p.owner] : []).concat(p.ties.map(function (x) { return x[0]; }).filter(function (id) { return id !== p.owner; }));
    var ties = ids.map(function (id) {
      var t = teamById[id], how = p.ties.filter(function (x) { return x[0] === id; })[0];
      return '<li>' + av(t, true) + '<span><b>' + t.name + "</b>" + (id === p.owner ? ' <span class="pill">Owner</span>' : "") + "<small>" + t.role + (how ? ". " + how[1] : "") + "</small></span></li>";
    }).join("");
    var html = '<p class="pp__k">' + TYPE1[p.type] + "</p>" +
      '<h3 class="pp__name">' + p.name + '</h3><p class="pp__role">' + p.role + "</p>" +
      '<div class="pp__facts"><div><p class="lbl">Position</p><span class="pill ' + s[1] + '">' + s[0] + '</span></div><div><p class="lbl">Relationship</p>' + tieMeter(p.tie) + '</div><div><p class="lbl">Owner at Corvane</p><p class="pp__v' + (p.owner ? "" : " red") + '">' + (p.owner ? teamById[p.owner].name : "No one assigned") + '</p></div><div><p class="lbl">Last contact</p><p class="pp__v">' + (p.last ? md(p.last) + ", " + when(p.last) : "None yet") + "</p></div></div>" +
      (inc ? '<p class="pp__inc"><span class="pill pill--amber">Takes office ' + md(inc.start) + "</span></p>" : "") +
      (ties ? '<p class="lbl">Our ties</p><ul class="pp__ties">' + ties + "</ul>" : "") +
      '<p class="lbl">Background</p><p class="pp__p">' + p.history + '</p><p class="lbl">Our ask</p><p class="pp__p">' + p.ask + '</p><p class="lbl">Next step</p><p class="pp__p"><b>' + p.next + "</b></p>" +
      (ms.length ? '<p class="lbl">Related measures</p><p class="pp__ms">' + ms.map(function (m) { return '<button type="button" class="btn-q" data-m="' + m.id + '">' + m.short + "</button>"; }).join(" ") + "</p>" : "");
    if (fade) swap(host, function () { host.innerHTML = html; }); else host.innerHTML = html;
  }

  // ---------- 6. on the record ----------
  var RK = { video: "Video", release: "Release", letter: "Letter", oped: "Op-ed", floor: "Floor speech", filing: "Filing", post: "Social post" };
  function drawRecord() {
    var m = cur(), k = keyOf(m), byDate = function (a, b) { return D(b.d) - D(a.d); };
    var mine = P.STATEMENTS.filter(function (s) { return s.m === m.id; }).sort(byDate);
    var near = P.STATEMENTS.filter(function (s) { return s.m !== m.id && keyOf(byId[s.m]) === k; }).sort(byDate);
    var rest = P.STATEMENTS.filter(function (s) { return keyOf(byId[s.m]) !== k; }).sort(byDate);
    var shown = mine.concat(near, rest);
    $("#rec-note").textContent = (mine.length ? "Statements on this measure first, then " : near.length ? "Nothing on this measure yet. Statements on " : "Nothing on " + scopeName(k) + " measures yet. ") +
      (mine.length || near.length ? "other " + scopeName(k) + " measures, then everything else, newest first in each." : "Every statement we track, newest first.");
    recCols = 0;
    $("#rec").innerHTML = shown.map(function (s) {
      var mm = byId[s.m];
      var eff = s.eff ? '<span class="pill ' + moved(mm, s.eff) + "</span>" : '<span class="pill">No change in odds</span>';
      return '<li class="rc h-card' + (s.clip ? " rc--vid" : "") + '" data-m="' + s.m + '" tabindex="0" aria-label="' + esc(s.who + ", " + mm.short) + '">' + (s.clip ? videoCard(s, false) : "") +
        '<p class="rc__meta"><span class="pill">' + RK[s.kind] + "</span><span>" + md(s.d) + "</span></p>" +
        '<blockquote class="rc__q">“' + s.q + '”</blockquote><p class="rc__who"><b>' + s.who + "</b>, " + s.where.charAt(0).toLowerCase() + s.where.slice(1) + "</p>" +
        '<p class="rc__why">' + s.why + '</p><p class="rc__foot">' + eff + "</p></li>";
    }).join("");
    masonry();
  }
  // the newsroom's cards in columns, each card going to the shortest column in reading order, so long and short
  // cards pack without the gaps a grid's rows leave
  var recCols = 0;
  function masonry(force) {
    var host = $("#rec"), w = host.clientWidth, n = Math.max(1, Math.floor((w + 16) / (22 * 16 + 16)));
    var items = [].slice.call(host.querySelectorAll(".rc"));
    if (!force && n === recCols && host.querySelector(".rec__col") && !host.querySelector(":scope > .rc")) return;
    recCols = n;
    var cols = [];
    host.innerHTML = "";
    for (var k = 0; k < n; k++) { var c = document.createElement("ul"); c.className = "rec__col"; host.appendChild(c); cols.push(c); }
    items.forEach(function (it) {
      var short = cols.reduce(function (a, c) { return c.offsetHeight < a.offsetHeight ? c : a; });
      short.appendChild(it);
    });
  }
  window.addEventListener("resize", function () { masonry(); });
  $("#rec").addEventListener("keydown", function (e) { var c = e.target.closest(".rc"); if (c && e.target === c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(c.dataset.m, true); } });

  // ---------- 7. incoming ----------
  function drawIncoming() {
    var k = keyOf(cur()), list = P.INCOMING.filter(function (i) { return i.moves.some(function (mv) { return keyOf(byId[mv[0]]) === k; }); });
    showSec($("#incoming"), list.length > 0, S._anim);
    $("#inc-note").textContent = "Officials taking office soon who could shift the odds on " + scopeName(k) + " measures.";
    $("#inc").innerHTML = list.map(function (i) {
      var s = STANCE[i.stance], p = personById[i.person];
      return '<li class="ic h-card"><p class="ic__when"><span class="pill pill--amber">' + (days(i.start) <= 7 ? "Sworn in " : "Takes office ") + md(i.start) + "</span><span>" + when(i.start) + "</span></p>" +
        '<h3 class="ic__name">' + i.who + '</h3><p class="ic__seat">' + i.seat + "</p>" +
        '<p class="ic__why">' + i.why + '</p><p class="ic__moves">' + i.moves.map(function (mv) {
          var m = byId[mv[0]], bad = m.kind === "threat" ? mv[1] > 0 : mv[1] < 0;
          return '<button type="button" class="ic__mv" data-m="' + m.id + '"><span class="pill ' + moved(m, mv[1]) + "</span></button>";
        }).join("") + '</p><div class="ic__foot"><span class="pill ' + s[1] + '">' + s[0] + "</span>" + tieMeter(p.tie) + '</div><p class="ic__next"><b>Next</b>' + i.next + "</p></li>";
    }).join("");
  }

  // ---------- 8. the calendar ----------
  var C0 = new Date(2026, 11, 1), C1 = new Date(2028, 0, 1);
  function cx(s) { return ((D(s) - C0) / (C1 - C0) * 100).toFixed(2) + "%"; }
  function drawCal() {
    var months = []; for (var k = 0; k < 13; k++) { var d = new Date(2026, 11 + k, 1); months.push([d, MON[d.getMonth()] + (d.getMonth() === 0 || k === 0 ? " " + d.getFullYear() : "")]); }
    var head = '<div class="cal__row cal__row--head"><span class="cal__name"></span><div class="cal__track">' + months.map(function (mm) {
      var s = mm[0].getFullYear() + "-" + (mm[0].getMonth() + 1) + "-1";
      return '<span class="cal__m" style="left:' + cx(s) + '">' + mm[1] + "</span>";
    }).join("") + "</div></div>";
    var rows = P.CAL.map(function (r) {
      var spans = r.span.map(function (sp) { return '<span class="cal__span" style="left:' + cx(sp[0]) + ";width:calc(" + cx(sp[1]) + " - " + cx(sp[0]) + ')" data-tip="' + esc(sp[2] + ", " + md(sp[0]) + " to " + md(sp[1])) + '"></span>'; }).join("");
      var marks = r.marks.map(function (mk) { return '<span class="cal__mk" style="left:' + cx(mk[0]) + '" data-tip="' + esc(mk[1] + ", " + longDate(mk[0])) + '"></span>'; }).join("");
      var dots = "";
      M.forEach(function (m) {
        if (P.CALROW[m.id] !== r.id) return;
        m.chain.forEach(function (s, i) {
          if (D(s.d) < C0) return;
          var cls = "cal__dot" + (m.kind === "up" ? " is-up" : "") + (s.done ? " is-done" : "") + (S.sel === m.id ? " is-sel" : "") + (S.sel && S.sel !== m.id ? " is-dim" : "");
          dots += '<button type="button" class="' + cls + '" style="left:' + cx(s.d) + '" data-m="' + m.id + '" data-tip="' + esc(m.short + ": " + s.t + ", " + longDate(s.d) + (s.done ? ", done" : s.p < 1 ? ", " + pct(s.p) + " chance" : "")) + '" aria-label="' + esc(m.short + ", " + s.t + ", " + longDate(s.d)) + '"></button>';
        });
      });
      return '<div class="cal__row"><span class="cal__name">' + r.name + '</span><div class="cal__track">' + spans + marks + dots + "</div></div>";
    }).join("");
    var now = '<span class="cal__now" style="left:' + cx("2026-12-09") + '"><b>Now</b></span>';
    $("#cal").innerHTML = head + '<div class="cal__body">' + rows + '<div class="cal__nowwrap">' + now + "</div></div>";
    $("#cal-key").innerHTML = '<span><i class="k-span"></i>In session</span><span><i class="k-mk"></i>Deadline or event</span><span><i class="k-dot"></i>Step for a threat</span><span><i class="k-dot is-up"></i>Step for an opening</span><span><i class="k-dot is-done"></i>Done</span>';
  }
  $("#cal").addEventListener("mouseover", function (e) { var t = e.target.closest("[data-tip]"); if (t) showPop(t, "<span>" + t.dataset.tip + "</span>"); });
  $("#cal").addEventListener("mouseout", function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest("[data-tip]")) hidePop(); });
  $("#cal").addEventListener("focusin", function (e) { var t = e.target.closest("[data-tip]"); if (t) showPop(t, "<span>" + t.dataset.tip + "</span>"); });
  $("#cal").addEventListener("focusout", hidePop);


  // ---------- 9 ----------
  function drawAsks() {
    var k = keyOf(cur()), mine = P.ASKS.filter(function (a) { return a.k === k; }), rest = P.ASKS.filter(function (a) { return a.k !== k; });
    $("#asks").innerHTML = mine.concat(rest).slice(0, Math.max(4, mine.length)).map(function (a) { return a.q; }).map(function (q) { return '<li><a class="ask" href="ask.html?q=' + encodeURIComponent(q) + '">' + q + "</a></li>"; }).join("");
  }

  // ---------- start ----------
  drawFigs(true); drawRank(); drawFilters(); drawLand(); drawPanel(false); drawGround(); drawScoped();
  // a slim bar under the top bar names the measure the page is following, once the picker has scrolled away
  (function () {
    var ctx = $("#ctx"), bar = document.querySelector(".bar"), land = $("#landscape");
    var tick = function () {
      var on = land.getBoundingClientRect().bottom < bar.offsetHeight + 40;
      ctx.style.top = bar.offsetHeight + "px";
      if (on !== ctx.classList.contains("is-on")) { ctx.classList.toggle("is-on", on); ctx.setAttribute("aria-hidden", !on); $("#ctx-b").tabIndex = on ? 0 : -1; }
    };
    addEventListener("scroll", tick, { passive: true }); addEventListener("resize", tick); tick();
    $("#ctx-b").onclick = function () { $("#rows").scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "center" }); };
  })();
  if (window.Reveal) Reveal(".rank, .ch, .mx");
  if (window.CountIn) CountIn(".fig__v");
})();
