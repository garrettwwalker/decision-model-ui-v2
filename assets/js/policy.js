/* The policy tracker (policy.html): everything draws from POLICY (policy-data.js) and the page's state, S. A measure's
   chance is the product of the steps still ahead in its causal chain; assuming a step (in "How it passes") sets that
   step to certain, and every figure that depends on the measure (the ranking, the map, the list, the matrix, the head's
   figures) redraws from it. Selecting a measure anywhere opens it in the panel under the list. */
(function () {
  var P = window.POLICY, M = P.M, ASSETS = P.ASSETS, PEOPLE = P.PEOPLE, TEAM = P.TEAM;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var NOW = new Date(2026, 11, 9);
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var byId = {}; M.forEach(function (m) { byId[m.id] = m; });
  var personById = {}; PEOPLE.forEach(function (p) { personById[p.id] = p; });

  var S = { level: "all", kind: "all", state: null, q: "", sel: "moratorium", tab: "stand", assumed: {}, mapMode: "cost",
    ppSel: "selectboard", grTab: "timeline", ppAll: false, histAll: false, tlAll: false, netOpen: null, colOpen: false,
    place: null, layers: { hot: true, who: true, inv: true, site: true }, egSel: null, egAll: false };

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
    // federal measures get their own block above the states: the level as a whole (which filters the list), then each
    // measure on the same ramp as the tiles, largest first, which opens it
    fed.sort(function (a, b) { return Math.abs(exp(b)) - Math.abs(exp(a)); });
    $("#map-fed").innerHTML = '<div class="fed__head"><button type="button" class="fedbtn' + (S.level === "federal" ? " is-sel" : "") + '" aria-pressed="' + (S.level === "federal") + '"><b>Federal</b><span>' + fed.length + " measures, " + money(fr) + " expected cost</span></button></div>" +
      '<ul class="fed__list">' + fed.map(function (m) {
        var e = exp(m), col = e > 0 ? RAMP[bin(e, COST_BINS)] : "#e9f3ec";
        return '<li><button type="button" class="fedm' + (S.sel === m.id ? " is-sel" : "") + '" data-fm="' + m.id + '"><i style="background:' + col + '"></i><span>' + m.short + '</span><b class="' + (e < 0 ? "is-up" : "") + '">' + (e < 0 ? "+" : "") + money(e) + "</b></button></li>";
      }).join("") + "</ul>";
    $("#map-fed .fedbtn").onclick = function () { S.level = S.level === "federal" ? "all" : "federal"; S.state = null; drawFilters(); drawLand(); pickTop(); };
    $("#map-fed .fed__list").onclick = function (e) { var b = e.target.closest("[data-fm]"); if (b) select(b.dataset.fm, false); };
    syncState();
  }

  /* ---------- a state's own map: choosing a state tile zooms into it (the tiles grow toward the state and fade as its
     map grows out of the tile), with its counties, the hotspots shaded on the money ramp, and pins for stakeholders'
     offices, our investments (existing filled, planned hollow), and sites where votes, hearings, and protests happen or
     will. Selecting a pin or a hot county opens it beneath the map; the pins tied to the selected measure stay full,
     the rest fade. "All states" zooms back out into the tile. ---------- */
  var GEO = window.POLICY_MAP || {}, shownState = null;
  var HOTFILL = ["", "#f9ddd8", "#f2b0a6", "#e57c6d"];
  var KIND1 = { who: "Stakeholder", inv: "Investment", site: "Site" };
  function project(g, ll) { return [(ll[1] - g.lon0) * g.kx * g.k, (g.lat1 - ll[0]) * g.k]; }
  function countyName(g, f) {
    if (P.GEO_NAME[f]) return P.GEO_NAME[f] + " County";
    var c = g.counties.filter(function (x) { return x[0] === f; })[0];
    return c ? c[1] + (f.slice(0, 2) === "22" ? " Parish" : " County") : "";
  }
  function placesIn(st) { return P.PLACES.filter(function (p) { return p.st === st; }); }
  function hotIn(st) { return P.HOT.filter(function (h) { return h.st === st; }); }
  function stateHTML(st) {
    var g = GEO[st], v = stateVal(st), hot = {};
    hotIn(st).forEach(function (h) { hot[h.f] = h; });
    var counties = g.counties.map(function (c) {
      var h = hot[c[0]];
      return '<path class="cty' + (h ? " cty--hot" : "") + '" d="' + c[2] + '" data-f="' + c[0] + '"' + (h ? ' style="--hf:' + HOTFILL[h.heat] + '"' : "") + "/>";
    }).join("");
    var lay = [["hot", "Hotspots"], ["who", "Stakeholders"], ["inv", "Investments"], ["site", "Sites"]].map(function (l) {
      return '<button type="button" class="lay" data-lay="' + l[0] + '" aria-pressed="' + !!S.layers[l[0]] + '"><span class="lay__g lay__g--' + l[0] + '" aria-hidden="true"></span>' + l[1] + "</button>";
    }).join("");
    return '<div class="stm__head"><div><p class="map__k">' + JUR[st] + '</p><p class="stm__fig">' + v.n + " measure" + (v.n > 1 ? "s" : "") + ", " + money(v.risk) + ' expected cost</p></div><button type="button" class="btn-q btn-q--sm stm__back" id="stm-back">All states</button></div>' +
      '<div class="stm__lays" role="group" aria-label="Show on the map">' + lay + "</div>" +
      '<div class="stm__box" id="stm-box"><svg class="stm__svg" viewBox="0 0 ' + g.w + " " + g.h + '" aria-hidden="true"><defs><radialGradient id="hotg"><stop offset="0" stop-color="#db3324" stop-opacity=".34"/><stop offset=".55" stop-color="#db3324" stop-opacity=".12"/><stop offset="1" stop-color="#db3324" stop-opacity="0"/></radialGradient></defs>' +
      '<g class="stm__cty">' + counties + '</g><g class="stm__glow" id="stm-glow"></g><path class="stm__out" d="' + g.outline + '"/></svg>' +
      '<svg class="stm__leads" id="stm-leads" aria-hidden="true"></svg><div class="stm__pins" id="stm-pins"></div></div>' +
      '<div class="stm__key"><span><i class="k-who k-for"></i>Supportive</span><span><i class="k-who k-against"></i>Opposed</span><span><i class="k-who"></i>Neutral or undecided</span>' +
      '<span><i class="k-inv"></i>Investment</span><span><i class="k-inv k-plan"></i>Planned</span><span><i class="k-site k-protest"></i>Protest</span><span><i class="k-site"></i>Vote, hearing, or deadline</span></div>' +
      '<div class="stm__detail" id="stm-detail"></div>';
  }
  function pinHTML(p) {
    var cls = "pin pin--" + p.kind, rel = p.m.indexOf(S.sel) >= 0;
    if (p.kind === "who") cls += " pin--" + (personById[p.person] || {}).stance;
    if (p.plan) cls += " pin--plan";
    if (p.kind === "site" && p.sub === "Protest") cls += " pin--protest";
    if (p.kind === "site" && p.up) cls += " pin--up";
    if (!rel && byId[S.sel] && byId[S.sel].jur === p.st) cls += " is-dim";
    if (S.place === p.id) cls += " is-sel";
    if (!S.layers[p.kind]) cls += " is-off";
    return '<button type="button" class="' + cls + '" data-pl="' + p.id + '" aria-label="' + esc(KIND1[p.kind] + ": " + p.name) + '" aria-pressed="' + (S.place === p.id) + '"><i></i></button>';
  }
  // pins sit where their places are, spread apart where several crowd one spot (a thin line runs back to the true spot)
  function layoutPins() {
    var st = shownState, box = $("#stm-box"); if (!st || !box) return;
    var g = GEO[st], card = $("#map"), cw = card.clientWidth - parseFloat(getComputedStyle(card).paddingLeft) * 2;
    var maxH = Math.min(520, Math.max(300, innerHeight * 0.6));
    var bw = Math.min(cw, maxH * g.w / g.h), bh = bw * g.h / g.w;
    box.style.width = bw + "px"; box.style.height = bh + "px";
    var ps = placesIn(st), pts = ps.map(function (p) { var xy = project(g, p.ll); return { p: p, x0: xy[0] / g.w * bw, y0: xy[1] / g.h * bh }; });
    pts.forEach(function (q) { q.x = q.x0; q.y = q.y0; });
    var MIN = 24;
    for (var it = 0; it < 80; it++) {
      for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) {
        var a = pts[i], b = pts[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d >= MIN) continue;
        if (d < 0.01) { var an = (i * 2.4 + j) % 6.283; dx = Math.cos(an); dy = Math.sin(an); d = 1; }
        var push = (MIN - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      }
      pts.forEach(function (q) { q.x += (q.x0 - q.x) * 0.006; q.y += (q.y0 - q.y) * 0.006; q.x = Math.max(9, Math.min(bw - 9, q.x)); q.y = Math.max(9, Math.min(bh - 9, q.y)); });
    }
    $("#stm-pins").innerHTML = pts.map(function (q) { return pinHTML(q.p).replace("<button ", '<button style="left:' + q.x.toFixed(1) + "px;top:" + q.y.toFixed(1) + 'px" '); }).join("");
    var leads = $("#stm-leads"); leads.setAttribute("viewBox", "0 0 " + bw + " " + bh);
    leads.innerHTML = pts.filter(function (q) { return Math.abs(q.x - q.x0) + Math.abs(q.y - q.y0) > 4; }).map(function (q) {
      return '<g class="lead' + (S.layers[q.p.kind] ? "" : " is-off") + '" data-for="' + q.p.id + '"><line x1="' + q.x0.toFixed(1) + '" y1="' + q.y0.toFixed(1) + '" x2="' + q.x.toFixed(1) + '" y2="' + q.y.toFixed(1) + '"/><circle cx="' + q.x0.toFixed(1) + '" cy="' + q.y0.toFixed(1) + '" r="2"/></g>';
    }).join("");
    $("#stm-box").classList.toggle("no-hot", !S.layers.hot);
    // a glow round each hotspot, sized on screen by how hot it is, so a small county still reads at a glance
    var per = g.w / bw;
    $("#stm-glow").innerHTML = hotIn(st).map(function (h) {
      var el = $('#stm-box .cty[data-f="' + h.f + '"]'); if (!el) return "";
      var b = el.getBBox();
      return '<circle cx="' + (b.x + b.width / 2).toFixed(1) + '" cy="' + (b.y + b.height / 2).toFixed(1) + '" r="' + ((16 + h.heat * 14) * per).toFixed(1) + '" fill="url(#hotg)"/>';
    }).join("");
  }
  function pickPlace(st) { // the place the detail opens on: one tied to the selected measure, else the hottest county
    var ps = placesIn(st), rel = ps.filter(function (p) { return p.m.indexOf(S.sel) >= 0; });
    if (S.place && (ps.some(function (p) { return p.id === S.place; }) || S.place === "hot:" + (hotIn(st).filter(function (h) { return "hot:" + h.f === S.place; })[0] || {}).f)) return;
    var hot = hotIn(st).filter(function (h) { return h.m.indexOf(S.sel) >= 0; })[0] || hotIn(st)[0];
    S.place = rel.length ? rel[0].id : hot ? "hot:" + hot.f : ps.length ? ps[0].id : null;
  }
  function detailHTML(st) {
    var g = GEO[st];
    var btns = function (ms) { return ms.length ? '<p class="stm__ms">' + ms.map(function (id) { var m = byId[id]; return '<button type="button" class="btn-q btn-q--sm" data-m="' + id + '">' + m.short + "</button>"; }).join("") + "</p>" : ""; };
    if (S.place && S.place.indexOf("hot:") === 0) {
      var h = hotIn(st).filter(function (x) { return "hot:" + x.f === S.place; })[0]; if (!h) return "";
      return '<p class="stm__dk"><span class="pill pill--red">Hotspot</span>' + countyName(g, h.f) + '</p><h4 class="stm__dn">' + h.t + '</h4><p class="stm__dp">' + h.n + "</p>" + btns(h.m);
    }
    var p = P.PLACES.filter(function (x) { return x.id === S.place; })[0]; if (!p) return "";
    var kind = p.kind === "inv" ? (p.plan ? "Planned investment" : "Investment") : p.kind === "site" ? p.sub : "Stakeholder";
    var pill = p.kind === "site" ? (p.up ? '<span class="pill pill--amber">' + md(p.d) + ", " + when(p.d) + "</span>" : '<span class="pill">' + md(p.d) + "</span>")
      : p.kind === "who" ? '<span class="pill ' + STANCE[personById[p.person].stance][1] + '">' + STANCE[personById[p.person].stance][0] + "</span>" : p.fig ? '<span class="pill">' + p.fig + "</span>" : "";
    var who = (p.people || []).concat(p.person ? [p.person] : []);
    return '<p class="stm__dk"><b>' + kind + "</b>" + pill + '</p><h4 class="stm__dn">' + p.name + '</h4><p class="stm__dp">' + p.note + "</p>" +
      (who.length ? '<p class="stm__who">' + who.map(function (id) { return '<button type="button" class="nchip" data-person="' + id + '">' + shortName(personById[id]) + "</button>"; }).join("") + "</p>" : "") + btns(p.m);
  }
  function drawDetail(fade) {
    var d = $("#stm-detail"); if (!d) return;
    var html = detailHTML(shownState);
    if (fade) swap(d, function () { d.innerHTML = html; }); else d.innerHTML = html;
  }
  function markPins() {
    $$("#stm-pins .pin").forEach(function (b) { var on = b.dataset.pl === S.place; b.classList.toggle("is-sel", on); b.setAttribute("aria-pressed", on); });
    $$("#stm-box .cty--hot").forEach(function (c) { c.classList.toggle("is-sel", "hot:" + c.dataset.f === S.place); });
  }
  function drawState(st) {
    var host = $("#map-st"); host.innerHTML = stateHTML(st);
    pickPlace(st); layoutPins(); markPins(); drawDetail(false);
  }
  // the zoom between the tile map and a state's map
  // the state's border as OLN screen points, clockwise from the one nearest its top-left corner (its largest piece only:
  // islands would join the mainland with stray lines), and a rectangle's edge as the same number of points from its
  // top-left corner, so a polygon clip can morph one into the other
  var OLN = 180;
  function outlinePts(N) {
    var out = $("#stm-box .stm__out"), par = out.parentNode, best = null, bl = -1;
    out.getAttribute("d").split(/(?=M)/).forEach(function (sd) {
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", sd); par.appendChild(p);
      var l = p.getTotalLength(); if (l > bl) { if (best) best.remove(); best = p; bl = l; } else p.remove();
    });
    var m = best.getScreenCTM(), pts = [], i;
    for (i = 0; i < N; i++) { var q = best.getPointAtLength(bl * i / N); pts.push([m.a * q.x + m.c * q.y + m.e, m.b * q.x + m.d * q.y + m.f]); }
    best.remove();
    var area = 0; for (i = 0; i < N; i++) { var u = pts[i], v = pts[(i + 1) % N]; area += u[0] * v[1] - v[0] * u[1]; }
    if (area < 0) pts.reverse();
    var x0 = Math.min.apply(null, pts.map(function (p) { return p[0]; })), y0 = Math.min.apply(null, pts.map(function (p) { return p[1]; })), k = 0, best2 = Infinity;
    pts.forEach(function (p, j) { var dd = Math.hypot(p[0] - x0, p[1] - y0); if (dd < best2) { best2 = dd; k = j; } });
    return pts.slice(k).concat(pts.slice(0, k));
  }
  function sqPts(r, N) {
    var P = 2 * (r.w + r.h), out = [];
    for (var i = 0; i < N; i++) {
      var d = P * i / N;
      if (d < r.w) out.push([r.x + d, r.y]);
      else if ((d -= r.w) < r.h) out.push([r.x + r.w, r.y + d]);
      else if ((d -= r.h) < r.w) out.push([r.x + r.w - d, r.y + r.h]);
      else out.push([r.x, r.y + r.h - (d - r.w)]);
    }
    return out;
  }
  function poly(pts) { return "polygon(" + pts.map(function (p) { return p[0].toFixed(1) + "px " + p[1].toFixed(1) + "px"; }).join(",") + ")"; }
  function syncState() {
    var want = S.state && GEO[S.state] ? S.state : null;
    if (want === shownState) { if (want) { layoutPins(); markPins(); var f = $(".stm__fig"); if (f) { var v = stateVal(want); f.textContent = v.n + " measure" + (v.n > 1 ? "s" : "") + ", " + money(v.risk) + " expected cost"; } } return; }
    var from = shownState, card = $("#map"), us = $("#map-us"), stv = $("#map-st");
    var tile = $('#tiles .tile[data-st="' + (want || from) + '"]');
    var cb = card.getBoundingClientRect();
    var anim = !REDUCE && tile && card.offsetParent !== null && cb.bottom > 0 && cb.top < innerHeight;
    clearTimeout(card._z); card.querySelectorAll(".stm__ghost").forEach(function (g) { g.remove(); });
    [us, stv].forEach(function (v) { v.getAnimations({ subtree: true }).forEach(function (x) { x.cancel(); }); });
    if (!anim) {
      if (want) { if (!from) S.place = null; shownState = want; $(".land").classList.add("is-state"); drawState(want); stv.hidden = false; us.hidden = true; layoutPins(); markPins(); }
      else { shownState = null; $(".land").classList.remove("is-state"); us.hidden = false; stv.hidden = true; }
      return;
    }
    // the map grows out of the state's own tile and shrinks back into it: the tile's square, in its color, stretches out into
    // the state's own borders (a polygon clip morphing between the square and the outline), then the map fades in under it
    var rel = function (r, c) { return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }; };
    var h0 = card.offsetHeight, color = getComputedStyle(tile).backgroundColor, ease = "cubic-bezier(.3,.7,.2,1)", D1 = 640;
    var boxR, tileR, cr;
    if (want) {
      var trV = tile.getBoundingClientRect();
      if (!from) S.place = null; shownState = want; drawState(want);
      $(".land").classList.add("is-state");
      stv.hidden = false; layoutPins(); markPins();
      cr = card.getBoundingClientRect(); tileR = rel(trV, cb); boxR = rel($("#stm-box").getBoundingClientRect(), cr);
      tileR.x += cb.left - cr.left; tileR.y += cb.top - cr.top;
    } else {
      var brV = $("#stm-box").getBoundingClientRect(), olV = outlinePts(OLN);
      shownState = null; $(".land").classList.remove("is-state"); us.hidden = false;
      cr = card.getBoundingClientRect(); tileR = rel(tile.getBoundingClientRect(), cr); boxR = rel(brV, cb);
      boxR.x += cb.left - cr.left; boxR.y += cb.top - cr.top;
    }
    var show = want ? stv : us, hide = want ? us : stv, pad = parseFloat(getComputedStyle(card).paddingTop);
    var h1 = show.offsetHeight + pad * 2;
    card.classList.add("is-zoom"); tile.style.visibility = "hidden";
    card.style.height = h0 + "px"; card.offsetHeight;
    card.style.transition = "height " + D1 + "ms " + ease; card.style.height = h1 + "px";
    var ghost = document.createElement("div"); ghost.className = "stm__ghost"; card.appendChild(ghost);
    var land = getComputedStyle($("#stm-box .cty:not(.cty--hot)") || $("#stm-box .cty")).fill, ccr = card.getBoundingClientRect();
    var ol = (want ? outlinePts(OLN) : olV).map(function (p) { return [p[0] - ccr.left, p[1] - ccr.top]; });
    var sq = poly(sqPts(tileR, OLN)), olp = poly(ol);
    var box = $("#stm-box"), nb = box.getBoundingClientRect(), nR = rel(nb, card.getBoundingClientRect());
    var fit = function (r) { return "translate(" + (r.x - nR.x).toFixed(1) + "px," + (r.y - nR.y).toFixed(1) + "px) scale(" + (r.w / nR.w).toFixed(4) + "," + (r.h / nR.h).toFixed(4) + ")"; };
    box.style.transformOrigin = "0 0";
    var rest = [].slice.call(stv.children).filter(function (c) { return c !== box; });
    if (want) {
      ghost.animate([{ clipPath: sq, backgroundColor: color, opacity: 1, easing: "cubic-bezier(.55,0,.25,1)" }, { clipPath: olp, backgroundColor: land, opacity: 1, offset: 0.7 }, { clipPath: olp, backgroundColor: land, opacity: 0 }], { duration: D1, fill: "forwards" });
      box.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.9 }, { opacity: 1 }], { duration: D1 });
      us.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out", fill: "forwards" });
      rest.forEach(function (c) { c.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 0, offset: 0.45 }, { opacity: 1, transform: "none" }], { duration: D1, easing: "ease-out" }); });
    } else {
      ghost.animate([{ clipPath: olp, backgroundColor: land, opacity: 0 }, { clipPath: olp, backgroundColor: land, opacity: 1, offset: 0.22, easing: "cubic-bezier(.55,0,.25,1)" }, { clipPath: sq, backgroundColor: color, opacity: 1 }], { duration: D1 - 60, fill: "forwards" });
      box.animate([{ transform: fit(boxR), opacity: 1 }, { transform: fit(boxR), opacity: 0, offset: 0.28 }, { transform: fit(boxR), opacity: 0 }], { duration: D1 - 60, fill: "forwards" });
      rest.forEach(function (c) { c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" }); });
      us.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }], { duration: D1, easing: "ease-out" });
    }
    card._z = setTimeout(function () {
      hide.hidden = true; [us, stv].forEach(function (v) { v.getAnimations({ subtree: true }).forEach(function (x) { x.cancel(); }); });
      tile.style.visibility = ""; ghost.remove(); box.style.transformOrigin = "";
      card.classList.remove("is-zoom"); card.style.transition = card.style.height = "";
      if (want) layoutPins(), markPins();
    }, D1 + 100);
  }
  function backToStates() { S.state = null; hidePop(); drawFilters(); drawLand(); }
  $("#map").addEventListener("click", function (e) {
    if (e.target.closest("#stm-back")) { backToStates(); return; }
    // anywhere in the state view outside the state itself (and off the controls) zooms back out
    if (shownState && !$("#map").classList.contains("is-zoom") && (e.target === $("#map") || e.target.closest("#map-st")) &&
      !e.target.closest(".cty, .pin, button, .stm__detail, .stm__head, .stm__lays, .stm__key")) { backToStates(); return; }
    var l = e.target.closest("[data-lay]");
    if (l) { S.layers[l.dataset.lay] = !S.layers[l.dataset.lay]; l.setAttribute("aria-pressed", S.layers[l.dataset.lay]);
      $$("#stm-pins .pin").forEach(function (b) { var p = P.PLACES.filter(function (x) { return x.id === b.dataset.pl; })[0]; b.classList.toggle("is-off", !S.layers[p.kind]); });
      $$("#stm-leads .lead").forEach(function (g) { var p = P.PLACES.filter(function (x) { return x.id === g.dataset.for; })[0]; g.classList.toggle("is-off", !S.layers[p.kind]); });
      $("#stm-box").classList.toggle("no-hot", !S.layers.hot); return; }
    var pin = e.target.closest(".pin"), cty = e.target.closest(".cty--hot");
    if (pin || (cty && S.layers.hot)) {
      var id = pin ? pin.dataset.pl : "hot:" + cty.dataset.f; if (id === S.place) return;
      S.place = id; markPins(); drawDetail(true); hidePop(); return;
    }
    var who = e.target.closest("#stm-detail [data-person]");
    if (who) { openPerson(who.dataset.person); }
  });
  $("#map").addEventListener("mouseover", function (e) {
    var lay = e.target.closest("[data-lay]"), bx = $("#stm-box");
    if (bx) { if (lay && S.layers[lay.dataset.lay]) bx.dataset.pv = lay.dataset.lay; else if (!e.target.closest("[data-lay]")) delete bx.dataset.pv; }
    var pin = e.target.closest(".pin"), cty = e.target.closest(".cty");
    if (pin) { var p = P.PLACES.filter(function (x) { return x.id === pin.dataset.pl; })[0]; showPop(pin, "<b>" + p.name + "</b><span>" + (p.kind === "site" ? p.sub + ", " + md(p.d) : p.kind === "inv" ? (p.plan ? "Planned investment" : "Investment") : "Stakeholder") + "</span>"); return; }
    if (cty && shownState) { var h = hotIn(shownState).filter(function (x) { return x.f === cty.dataset.f; })[0]; showPop(cty, "<b>" + countyName(GEO[shownState], cty.dataset.f) + "</b>" + (h && S.layers.hot ? "<span>Hotspot: " + h.t + "</span>" : ""), e.clientX, e.clientY - 6); }
  });
  $("#map").addEventListener("mouseout", function (e) {
    var bx = $("#stm-box"); if (bx && e.target.closest("[data-lay]") && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest("[data-lay]"))) delete bx.dataset.pv; if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest(".pin, .cty")) hidePop(); });
  if (window.ResizeObserver) new ResizeObserver(function () { if (shownState) layoutPins(), markPins(); }).observe($("#map"));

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
    if (changed) { S.histAll = S.ppAll = S.tlAll = S.egAll = false; S.netOpen = null; S.colOpen = false; S.ppSel = null; S.egSel = null; }
    if (!visible(byId[id])) { S.level = "all"; S.kind = "all"; S.state = null; S.q = ""; drawFilters(); drawMap(); drawRows(); }
    if (changed) { markSel(); if (shownState) { layoutPins(); markPins(); } } else { drawRows(); drawRank(); }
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
    go($("#votes"), drawVotes); go($("#eg"), drawEng); go($("#net"), drawNet); go($("#people .pp"), drawPeople); go($("#rec"), drawRecord); go($("#inc"), drawIncoming); go($("#asks"), drawAsks);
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
    tog("#rows .row", "data-id"); tog("#rank .rank__row, #rank-up .rank__row", "data-m"); tog("#mx [data-col]", "data-col"); tog("#cal .cal__dot", "data-m", true); tog("#map-fed .fedm", "data-fm");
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
  // the petition: signatures so far, then our projection to the town meeting (a pale band for the likely range, a lighter
  // line for the middle), against the organizers' goal
  function lineChart(host, data, fmt) {
    var proj = P.PETITION_PROJ, goal = P.PETITION_GOAL, n = data.length, N = n + proj.length;
    var W = 360, H = 190, L = 40, R = 10, T = 14, B = 24, mx = 2600;
    var x = function (i) { return L + i / (N - 1) * (W - L - R); }, y = function (v) { return T + (1 - v / mx) * (H - T - B); };
    var g = [0, 1000, 2000].map(function (v) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L - 6) + '" y="' + (y(v) + 3.5) + '" text-anchor="end">' + v.toLocaleString("en-US") + "</text>"; }).join("");
    var d = "M" + data.map(function (p, i) { return x(i).toFixed(1) + " " + y(p[1]).toFixed(1); }).join("L");
    var last = data[n - 1][1], pts = [[n - 1, last, last, last]].concat(proj.map(function (p, k) { return [n + k, p[1], p[2], p[3]]; }));
    var mid = "M" + pts.map(function (p) { return x(p[0]).toFixed(1) + " " + y(p[1]).toFixed(1); }).join("L");
    var band = "M" + pts.map(function (p) { return x(p[0]).toFixed(1) + " " + y(p[3]).toFixed(1); }).join("L") + "L" + pts.slice().reverse().map(function (p) { return x(p[0]).toFixed(1) + " " + y(p[2]).toFixed(1); }).join("L") + "Z";
    var end = proj[proj.length - 1], xe = x(N - 1);
    var xl = [[0, data[0][0]], [n - 1, "Now"], [N - 1, goal.by]].map(function (t, k) { return '<text x="' + x(t[0]) + '" y="' + (H - 7) + '" text-anchor="' + (k === 0 ? "start" : k === 2 ? "end" : "middle") + '"' + (k === 1 ? ' class="ch__now"' : "") + ">" + t[1] + "</text>"; }).join("");
    host.innerHTML = '<svg class="ch ch--line" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Petition signatures rising from 60 on October 5 to ' + last.toLocaleString("en-US") + " on December 7, projected to reach about " + end[1].toLocaleString("en-US") + " by " + goal.long + ", against the organizers’ goal of " + goal.n.toLocaleString("en-US") + '"><g class="ch__grid">' + g + "</g><g class=\"ch__x\">" + xl + "</g>" +
      '<line class="ch__goal" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(goal.n) + '" y2="' + y(goal.n) + '"/><text class="ch__goalt" x="' + (L + 4) + '" y="' + (y(goal.n) - 5) + '">Organizers’ goal, ' + goal.n.toLocaleString("en-US") + "</text>" +
      '<line class="ch__nowl" x1="' + x(n - 1) + '" x2="' + x(n - 1) + '" y1="' + T + '" y2="' + (H - B) + '"/>' +
      '<path class="ch__area" d="' + d + "L" + x(n - 1) + " " + (H - B) + "L" + L + " " + (H - B) + 'Z"/><path class="ch__band" d="' + band + '"/><path class="ch__proj" pathLength="1" d="' + mid + '"/><path class="ch__line" pathLength="1" d="' + d + '"/>' +
      '<circle class="ch__end" cx="' + x(n - 1) + '" cy="' + y(last) + '" r="4"/><text class="ch__v" x="' + (x(n - 1) - 8) + '" y="' + (y(last) - 8) + '" text-anchor="end">' + last.toLocaleString("en-US") + "</text>" +
      '<circle class="ch__pend" cx="' + xe + '" cy="' + y(end[1]) + '" r="4"/><text class="ch__v ch__pv" x="' + (xe - 2) + '" y="' + (y(end[3]) - 7) + '" text-anchor="end">About ' + end[1].toLocaleString("en-US") + "</text>" +
      '<line class="ch__hair" y1="' + T + '" y2="' + (H - B) + '" hidden/><circle class="ch__dot" r="4" hidden/><rect class="ch__hit" x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + H + '"/></svg>' +
      '<p class="ch__note">Projected to reach about ' + end[1].toLocaleString("en-US") + " by " + goal.long + " (likely between " + end[2].toLocaleString("en-US") + " and " + end[3].toLocaleString("en-US") + "), " + (end[1] >= goal.n ? "past" : "just short of") + " the organizers’ goal of " + goal.n.toLocaleString("en-US") + ".</p>";
    var svg = host.querySelector("svg"), hair = svg.querySelector(".ch__hair"), dot = svg.querySelector(".ch__dot");
    svg.addEventListener("pointermove", function (e) {
      var r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - R) * (N - 1))));
      var pj = i >= n ? proj[i - n] : null, v = pj ? pj[1] : data[i][1];
      hair.hidden = dot.hidden = false; hair.setAttribute("x1", x(i)); hair.setAttribute("x2", x(i)); dot.setAttribute("cx", x(i)); dot.setAttribute("cy", y(v));
      dot.classList.toggle("is-proj", !!pj);
      showPop(svg, pj ? "<b>About " + fmt(v) + "</b><span>Projected, week of " + pj[0] + "; likely " + pj[2].toLocaleString("en-US") + " to " + pj[3].toLocaleString("en-US") + "</span>" : "<b>" + fmt(v) + "</b><span>Week of " + data[i][0] + "</span>", r.left + x(i) / W * r.width, r.top + y(v) / H * r.height);
    });
    svg.addEventListener("pointerleave", function () { hair.hidden = dot.hidden = true; hidePop(); });
  }


  // ---------- 6. engagement: our record on the selected measure, and the chances ahead ----------
  // A timeline from June (earlier touchpoints gather at its left edge) to the last opportunity, with today marked; our
  // history beside the opportunities, each selectable. Adding an opportunity to the plan (one button at the list's foot)
  // is kept in localStorage.
  var EK = { meeting: "Meeting", call: "Call", testimony: "Testimony", letter: "Letter", comment: "Comments", visit: "Site visit", event: "Event", coalition: "Coalition" };
  var EGKEY = "daybreak.policy.eng", egPlan = {};
  try { egPlan = JSON.parse(localStorage.getItem(EGKEY)) || {}; } catch (e) {}
  function eng(m) { return P.ENG[m.id] || { past: [], next: [] }; }
  function onPlan(m, i) { var k = m.id + ":" + i; return k in egPlan ? egPlan[k] : !!eng(m).next[i].plan; }
  function effPill(m, v) {
    if (!v || m.law) return "";
    var good = m.kind === "threat" ? v < 0 : v > 0;
    return '<span class="pill ' + (good ? "pill--green" : "pill--red") + '">' + (v > 0 ? "+" : "−") + Math.abs(v) + "% chance</span>";
  }
  function yr(s) { return D(s).getFullYear() === 2026 ? md(s) : md(s) + ", " + D(s).getFullYear(); }
  var E0 = "2026-06-01";
  function drawEng() {
    var m = cur(), e = eng(m), host = $("#eg");
    var past = e.past.slice().sort(function (a, b) { return D(b[0]) - D(a[0]); });
    var reached = m.people.filter(function (id) { return e.past.some(function (x) { return x[3] === id; }); });
    var nx = e.next.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return days(o.x.d) >= 0; });
    if (S.egSel == null || !nx.some(function (o) { return o.i === S.egSel; })) S.egSel = nx.length ? nx[0].i : null;
    $("#eg-note").textContent = "What Corvane has done on the measure we’re following, and the chances still ahead to change its course.";
    var f = function (k, v, n, cls) { return '<div class="eg__f"><p class="eg__fk">' + k + '</p><p class="eg__fv' + (cls ? " " + cls : "") + '">' + v + '</p><p class="eg__fn">' + n + "</p></div>"; };
    var planned = nx.filter(function (o) { return onPlan(m, o.i); }).length;
    var figs = f("Touchpoints", String(e.past.length), e.past.length ? "since " + MONTH[D(past[past.length - 1][0]).getMonth()] + " " + D(past[past.length - 1][0]).getFullYear() : "none yet", e.past.length ? "" : "red") +
      f("Last contact", past.length ? md(past[0][0]) : "None", past.length ? when(past[0][0]) : "no touchpoints yet", past.length ? "" : "red") +
      (m.people.length ? f("Stakeholders reached", reached.length + " of " + m.people.length, m.people.length - reached.length ? (m.people.length - reached.length) + " not yet engaged" : "all engaged", reached.length < m.people.length ? "red" : "") : "") +
      f("Opportunities ahead", String(nx.length), nx.length ? planned + " on our plan" : "none found yet");
    // the timeline
    var ends = e.next.map(function (x) { return x.d; }).concat(["2027-03-31"]).sort(function (a, b) { return D(a) - D(b); });
    var t0 = D(E0), t1 = new Date(D(ends[ends.length - 1]).getTime() + 20 * 864e5);
    var X = function (s) { var d = D(s); return d < t0 ? 0 : (d - t0) / (t1 - t0) * 100; };
    var months = []; for (var d = new Date(t0); d <= t1; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(new Date(d));
    var early = e.past.filter(function (x) { return D(x[0]) < t0; }).length;
    // dots on dates close together drop to a second row, so none hides another
    var all = e.past.map(function (x, i) { return { x: X(x[0]), h: '<button type="button" class="egt__d egt__d--past" data-tip="' + esc(yr(x[0]) + ": " + x[4]) + '" data-egp="' + i + '" aria-label="' + esc(yr(x[0]) + ", " + x[4]) + '"' }; })
      .concat(e.next.map(function (x, i) { return days(x.d) < 0 ? null : { x: X(x.d), h: '<button type="button" class="egt__d egt__d--next' + (onPlan(m, i) ? " is-plan" : "") + (S.egSel === i ? " is-sel" : "") + '" data-tip="' + esc(md(x.d) + ": " + x.t) + '" data-egn="' + i + '" aria-label="' + esc(md(x.d) + ", " + x.t) + '"' }; }).filter(Boolean))
      .sort(function (a, b) { return a.x - b.x; });
    var lastX = [-99, -99];
    var dots = all.map(function (o) {
      var lane = o.x - lastX[0] < 2.2 && o.x - lastX[1] >= 2.2 ? 1 : 0; lastX[lane] = o.x;
      return o.h + ' style="left:' + o.x.toFixed(2) + "%;top:" + (lane ? 58 : 42) + 'px"></button>';
    }).join("");
    var tl = '<div class="egt"><div class="egt__track">' + months.map(function (mm) { return '<span class="egt__m" style="left:' + X(mm.getFullYear() + "-" + (mm.getMonth() + 1) + "-1").toFixed(2) + '%">' + MON[mm.getMonth()] + (mm.getMonth() === 0 ? " " + mm.getFullYear() : "") + "</span>"; }).join("") +
      '<span class="egt__line"></span><span class="egt__now" style="left:' + X("2026-12-09").toFixed(2) + '%"><b>Now</b></span>' + (early ? '<span class="egt__early">' + early + " earlier</span>" : "") + dots + "</div>" +
      '<p class="egt__key"><span><i class="k-past"></i>What we did</span><span><i class="k-plan"></i>On our plan</span><span><i class="k-open"></i>Open opportunity</span></p></div>';
    // our history
    var shownPast = S.egAll ? past : past.slice(0, 4);
    var hist = past.length ? '<ol class="egh">' + shownPast.map(function (x) {
      var p = x[3] && personById[x[3]];
      return '<li class="egh__i" data-eg="' + x[0] + x[4].length + '"><p class="egh__top"><span class="egh__d">' + yr(x[0]) + '</span><span class="pill">' + EK[x[1]] + '</span><span class="egh__team">' + x[2].map(function (id) { return av(teamById[id], true); }).join("") + "</span></p>" +
        "<b>" + x[4] + "</b>" + (p ? '<p class="egh__w">With <button type="button" class="egh__p" data-person="' + p.id + '">' + shortName(p) + "</button></p>" : "") + (x[5] ? '<p class="egh__o">' + x[5] + "</p>" : "") + "</li>";
    }).join("") + "</ol>" + (past.length > 4 ? '<p class="more"><button type="button" class="btn-q btn-q--sm" id="eg-all">' + (S.egAll ? "Show fewer" : "Show all " + past.length) + "</button></p>" : "")
      : '<p class="eg__none">No one at Corvane has engaged on this measure yet.</p>';
    // opportunities
    var opp = nx.length ? '<ul class="ego" role="listbox" aria-label="Opportunities">' + nx.map(function (o) {
      var x = o.x, sel = S.egSel === o.i, p = x.w && personById[x.w], pl = onPlan(m, o.i);
      return '<li class="ego__i' + (sel ? " is-sel" : "") + '" role="option" tabindex="0" aria-selected="' + sel + '" data-egi="' + o.i + '"><span class="ego__r" aria-hidden="true"></span><div class="ego__b">' +
        '<p class="ego__top"><span class="egh__d">' + md(x.d) + '</span><span class="pill">' + EK[x.k] + '</span><span class="pill ' + (pl ? "pill--green" : "pill--amber") + '">' + (pl ? "On our plan" : "Open") + "</span>" + effPill(m, x.eff) + "</p>" +
        "<b>" + x.t + '</b><div class="ego__more"><div>' + (x.why ? '<p class="ego__why">' + x.why + "</p>" : "") +
        '<p class="ego__who">' + x.team.map(function (id) { return av(teamById[id], true); }).join("") + "<span>" + x.team.map(function (id) { return teamById[id].name.replace(/^Dr\. /, "").split(" ")[0]; }).join(" and ") + (p ? ', with <button type="button" class="egh__p" data-person="' + p.id + '">' + shortName(p) + "</button>" : "") + "</span></p></div></div></div></li>";
    }).join("") + "</ul>" : '<p class="eg__none">No opportunities found yet.</p>';
    var selPl = S.egSel != null && onPlan(m, S.egSel);
    host.innerHTML = '<div class="eg__head"><p class="eg__k">' + (m.level === "federal" ? "Federal" : where(m)) + '</p><h3 class="eg__t">' + m.title + '</h3></div><div class="eg__figs">' + figs + "</div>" + tl +
      '<div class="eg__cols"><div class="eg__col"><h3 class="eg__h">Our History</h3>' + hist + '</div><div class="eg__col"><h3 class="eg__h">Opportunities Ahead</h3>' + opp +
      (nx.length ? '<p class="eg__act"><button type="button" class="' + (selPl ? "btn-q" : "btn btn--primary") + '" id="eg-plan">' + (selPl ? "Take off the plan" : "Add to our plan") + "</button></p>" : "") + "</div></div>";
  }
  function pickOpp(i) {
    if (S.egSel === i) return;
    S.egSel = i;
    $$("#eg .ego__i").forEach(function (li) { var on = +li.dataset.egi === i; li.classList.toggle("is-sel", on); li.setAttribute("aria-selected", on); });
    $$("#eg .egt__d--next").forEach(function (d) { d.classList.toggle("is-sel", +d.dataset.egn === i); });
    var b = $("#eg-plan"), pl = onPlan(cur(), i);
    if (b) { b.className = pl ? "btn-q" : "btn btn--primary"; b.textContent = pl ? "Take off the plan" : "Add to our plan"; }
  }
  $("#eg").addEventListener("click", function (e) {
    var li = e.target.closest(".ego__i"), dn = e.target.closest("[data-egn]"), dp = e.target.closest("[data-egp]"), who = e.target.closest("[data-person]");
    if (who) { openPerson(who.dataset.person); return; }
    if (li) { pickOpp(+li.dataset.egi); return; }
    if (dn) { pickOpp(+dn.dataset.egn); var r = $('#eg .ego__i[data-egi="' + dn.dataset.egn + '"]'); if (r) r.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "nearest" }); return; }
    if (dp) { var m = cur(), x = eng(m).past[+dp.dataset.egp], sorted = eng(m).past.slice().sort(function (a, b) { return D(b[0]) - D(a[0]); }), k = sorted.indexOf(x);
      var go = function () { var it = $$("#eg .egh__i")[k]; if (!it) return; it.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "nearest" }); it.classList.remove("is-flash"); void it.offsetWidth; it.classList.add("is-flash"); };
      if (k >= 4 && !S.egAll) { S.egAll = true; swap($("#eg"), drawEng); setTimeout(go, 420); } else go(); return; }
    if (e.target.closest("#eg-all")) { S.egAll = !S.egAll; swap($("#eg"), drawEng); return; }
    if (e.target.closest("#eg-plan") && S.egSel != null) {
      var mm = cur(), key = mm.id + ":" + S.egSel; egPlan[key] = !onPlan(mm, S.egSel);
      try { localStorage.setItem(EGKEY, JSON.stringify(egPlan)); } catch (er) {}
      var keep = S.egSel; swap($("#eg"), function () { drawEng(); S.egSel = keep; });
    }
  });
  $("#eg").addEventListener("keydown", function (e) {
    var li = e.target.closest(".ego__i"); if (!li) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickOpp(+li.dataset.egi); }
    if (e.key === "ArrowDown" && li.nextElementSibling) { e.preventDefault(); li.nextElementSibling.focus(); }
    if (e.key === "ArrowUp" && li.previousElementSibling) { e.preventDefault(); li.previousElementSibling.focus(); }
  });
  $("#eg").addEventListener("mouseover", function (e) { var t = e.target.closest("[data-tip]"); if (t) showPop(t, "<span>" + t.dataset.tip + "</span>"); });
  $("#eg").addEventListener("mouseout", function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest("[data-tip]")) hidePop(); });
  // a stakeholder named anywhere (the map, a touchpoint) opens in Who Matters
  function openPerson(id) {
    S.ppSel = id;
    if (!shownPeople().some(function (p) { return p.id === id; })) S.ppAll = true;
    drawPeople();
    $("#pp-panel").scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "nearest" });
  }


  // ---------- 5. who matters: the next vote, seat by seat ----------
  // A half-circle of the body's seats, sorted from our firmest allies on the left to the members most against us on the
  // right, with a line where the side that passes it reaches the votes it needs; then what the swing votes care about, and
  // the named members in three columns. Hovering a member lights their seat, and a seat names its member.
  var VOTES = P.VOTES || {};
  var VB = ["With us", "Leaning our way", "Swing", "Leaning against us", "Against us"];
  function hemi(N) {
    var rows = N <= 7 ? 1 : N <= 17 ? 2 : N <= 30 ? 3 : N <= 80 ? 4 : N <= 120 ? 6 : 7;
    var Ro = 180, Ri = rows === 1 ? 120 : 78, rad = [], i, k;
    for (k = 0; k < rows; k++) rad.push(rows === 1 ? Ri : Ri + (Ro - Ri) * k / (rows - 1));
    var tot = rad.reduce(function (a, b) { return a + b; }, 0), per = rad.map(function (r) { return Math.max(1, Math.round(N * r / tot)); });
    per[rows - 1] += N - per.reduce(function (a, b) { return a + b; }, 0);
    var seats = [];
    rad.forEach(function (r, k) {
      for (i = 0; i < per[k]; i++) {
        var th = per[k] === 1 ? Math.PI / 2 : Math.PI * (1 - i / (per[k] - 1));
        seats.push({ th: th, r: r, x: 200 + r * Math.cos(th), y: 196 - r * Math.sin(th) });
      }
    });
    seats.sort(function (a, b) { return b.th - a.th || a.r - b.r; });
    var gap = rows === 1 ? Math.PI * Ri / Math.max(N - 1, 1) : Math.min((Ro - Ri) / (rows - 1), Math.PI * Ro / per[rows - 1]);
    return { seats: seats, dot: Math.min(gap * 0.4, 13), Ri: Ri, Ro: Ro };
  }
  function drawVotes() {
    var m = cur(), v = VOTES[m.id], host = $("#votes");
    host.hidden = !v; if (!v) { host.innerHTML = ""; return; }
    var H = hemi(v.seats), b = 0, cum = v.n.map(function (x) { return (b += x) - x; });
    H.seats.forEach(function (st, i) { for (var g = 4; g >= 0; g--) if (i >= cum[g]) { st.g = g; break; } });
    // named members sit spread through their group's seats
    v.people.forEach(function (p, j) {
      var grp = H.seats.filter(function (st) { return st.g === p.b; }), mine = v.people.filter(function (q) { return q.b === p.b; }), k = mine.indexOf(p);
      var st = grp[Math.min(grp.length - 1, Math.floor((k + 0.5) * grp.length / mine.length))]; if (st) st.p = j;
    });
    var yes = v.side === "yes" ? v.n[0] + v.n[1] : v.n[3] + v.n[4], sw = v.n[2], short = v.need - yes;
    var cut = v.side === "yes" ? v.need : v.seats - v.need; // the seat index where the passing side reaches the votes it needs
    var a0 = H.seats[cut - 1], a1 = H.seats[cut], th = a0 && a1 ? (a0.th + a1.th) / 2 : Math.PI / 2;
    var lx = function (r) { return (200 + r * Math.cos(th)).toFixed(1); }, ly = function (r) { return (196 - r * Math.sin(th)).toFixed(1); };
    var lab = v.need + (v.side === "yes" ? " needed" : " to pass"), anc = th > Math.PI / 2 + 0.2 ? "end" : th < Math.PI / 2 - 0.2 ? "start" : "middle";
    var svg = '<svg class="hemi" viewBox="0 0 400 214" role="img" aria-label="' + v.seats + " seats: " + VB.map(function (t, g) { return v.n[g] + " " + t.toLowerCase(); }).join(", ") + '">' +
      '<line class="hemi__cut" x1="' + lx(H.Ri - 24) + '" y1="' + ly(H.Ri - 24) + '" x2="' + lx(H.Ro + 14) + '" y2="' + ly(H.Ro + 14) + '"/>' +
      '<text class="hemi__cutt" x="' + lx(H.Ro + 20) + '" y="' + ly(H.Ro + 20) + '" text-anchor="' + anc + '">' + lab + "</text>" +
      H.seats.map(function (st, i) {
        return '<circle class="seat seat--' + st.g + (st.p != null ? " seat--named" : "") + '" style="--i:' + i + '" cx="' + st.x.toFixed(1) + '" cy="' + st.y.toFixed(1) + '" r="' + H.dot.toFixed(1) + '"' + (st.p != null ? ' data-p="' + st.p + '"' : "") + ' data-g="' + st.g + '"/>';
      }).join("") +
      '<text class="hemi__n" x="200" y="186" text-anchor="middle">' + v.seats + "</text><text class=\"hemi__u\" x=\"200\" y=\"204\" text-anchor=\"middle\">" + v.unit + "</text></svg>";
    var swn = function (k) { return k >= sw ? (sw === 1 ? "the one swing vote" : "all " + sw + " swing votes") : k + " of the " + sw + " swing votes"; };
    var lead = v.side === "yes"
      ? (short > 0 ? "We need " + v.need + " of " + v.seats + " votes. " + yes + " are with us or leaning our way, so we need " + swn(short) + "."
        : yes + " " + v.unit + " are with us or leaning our way, more than the " + v.need + " we need. The work is keeping them.")
      : (short > 0 ? "It needs " + v.need + " of " + v.seats + " votes to pass, and " + yes + " lean toward it. Its backers need " + swn(short) + ", so it fails if we win over " +
          (short >= sw ? (sw === 1 ? "that vote" : "any one of them") : (sw - short + 1) + " of them") + "."
        : yes + " " + v.unit + " already lean toward it, more than the " + v.need + " it needs. Stopping it means turning " + (yes - v.need + 1) + " of them.");
    var st = m.chain.filter(function (c) { return c.d === v.d; })[0], p = st && st.p != null ? st.p : null;
    var mx = Math.max.apply(null, v.issues.map(function (x) { return x[1]; }));
    var person = function (pp) {
      var j = v.people.indexOf(pp), t = pp.owner ? teamById[pp.owner] : null;
      return '<li class="vp' + (pp.pid ? " vp--link" : "") + '" data-p="' + j + '"' + (pp.pid ? ' tabindex="0" role="button" aria-label="' + pp.n + ', open their profile"' : "") + ">" +
        '<div class="vp__top"><p class="vp__n">' + pp.n + '</p><span class="vp__who">' + pp.who + "</span>" +
        (pp.b === 2 ? '<span class="pill pill--amber vp__w">' + pct(pp.w) + " with us</span>" : pp.b === 1 ? '<span class="pill pill--green vp__w">Leaning our way</span>' : pp.b === 3 ? '<span class="pill pill--red vp__w">Leaning against</span>' : "") + "</div>" +
        '<p class="vp__r">' + pp.role + "</p>" +
        (pp.cares ? '<p class="vp__c">' + pp.cares.map(function (c) { return '<span class="pill">' + c + "</span>"; }).join("") + "</p>" : "") +
        '<p class="vp__l">' + (pp.moves ? "<b>What would move them:</b> " + pp.moves : pp.why) + "</p>" +
        '<p class="vp__o">' + (t ? av(t, true) + "<span>" + t.name + " covers this office</span>" : '<span class="vp__gap">No one at Corvane knows this office yet</span>') + "</p></li>";
    };
    var col = function (title, gs, note) {
      var ps = v.people.filter(function (pp) { return gs.indexOf(pp.b) >= 0; });
      return '<div class="vt__col"><h4 class="vt__ch">' + title + '<span>' + gs.reduce(function (s2, g) { return s2 + v.n[g]; }, 0) + " of " + v.seats + "</span></h4>" + (note ? '<p class="vt__cn">' + note + "</p>" : "") +
        (ps.length ? '<ul class="vp__list">' + ps.map(person).join("") + "</ul>" : '<p class="vt__cn">No one named yet.</p>') + "</div>";
    };
    host.innerHTML =
      '<div class="vt__head"><div><p class="vt__k">The next vote</p><h3 class="vt__title">' + v.body + ", " + md(v.d) + '</h3><p class="vt__lead">' + lead + "</p></div>" +
      (p != null ? '<div class="vt__fig"><b class="' + (m.kind === "up" ? "" : "is-red") + '">' + pct(p) + "</b><span>chance it passes</span></div>" : "") + "</div>" +
      '<div class="vt__main"><div class="vt__chart">' + svg + '<ul class="vt__key">' + VB.map(function (t, g) { return '<li data-g="' + g + '"><i class="seat--' + g + '"></i>' + t + "<b>" + v.n[g] + "</b></li>"; }).join("") + "</ul></div>" +
      '<div class="vt__iss"><p class="vt__sk">' + (sw === 1 ? "What the swing vote cares about" : "What the " + sw + " swing votes care about") + "</p><ul>" + v.issues.map(function (x) {
        return '<li><span>' + x[0] + '</span><i><b style="width:' + (x[1] / mx * 100).toFixed(0) + '%"></b></i><em>' + x[1] + "</em></li>";
      }).join("") + "</ul></div></div>" +
      '<div class="vt__cols">' + col("Key Allies", [0, 1]) + col("Swing Votes", [2]) + col("Leading the Other Side", [3, 4]) + "</div>";
    var svgEl = host.querySelector(".hemi");
    var hl = function (j, g) {
      svgEl.classList.toggle("has-hl", j != null || g != null);
      svgEl.querySelectorAll(".seat").forEach(function (c) { c.classList.toggle("is-hl", (j != null && c.dataset.p === String(j)) || (g != null && c.dataset.g === String(g))); });
      host.querySelectorAll(".vp").forEach(function (r) { r.classList.toggle("is-hl", j != null && r.dataset.p === String(j)); });
    };
    host.onmouseover = function (e) {
      var seat = e.target.closest(".seat"), row = e.target.closest(".vp"), key = e.target.closest(".vt__key li");
      if (seat) {
        var pp = seat.dataset.p != null ? v.people[+seat.dataset.p] : null;
        hl(pp ? +seat.dataset.p : null, pp ? null : +seat.dataset.g);
        showPop(seat, pp ? "<b>" + pp.n + "</b><span>" + pp.who + ", " + VB[pp.b].toLowerCase() + (pp.b === 2 ? ", " + pct(pp.w) + " with us" : "") + "</span>" : "<b>" + VB[+seat.dataset.g] + "</b><span>" + v.n[+seat.dataset.g] + " of " + v.seats + " " + v.unit + "</span>");
      } else if (row) hl(+row.dataset.p, null);
      else if (key) hl(null, +key.dataset.g);
    };
    host.onmouseout = function (e) {
      var to = e.relatedTarget;
      if (!to || !host.contains(to) || !to.closest(".seat, .vp, .vt__key li")) { hl(null, null); hidePop(); }
      else if (e.target.closest(".seat") && !to.closest(".seat")) hidePop();
    };
    var open = function (e) { var r = e.target.closest(".vp--link"); if (r) openPerson(v.people[+r.dataset.p].pid); };
    host.onclick = open;
    host.onkeydown = function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".vp--link")) { e.preventDefault(); open(e); } };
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
      engWith(p) +
      '<p class="lbl">Background</p><p class="pp__p">' + p.history + '</p><p class="lbl">Our ask</p><p class="pp__p">' + p.ask + '</p><p class="lbl">Next step</p><p class="pp__p"><b>' + p.next + "</b></p>" +
      (ms.length ? '<p class="lbl">Related measures</p><p class="pp__ms">' + ms.map(function (m) { return '<button type="button" class="btn-q" data-m="' + m.id + '">' + m.short + "</button>"; }).join(" ") + "</p>" : "");
    if (fade) swap(host, function () { host.innerHTML = html; }); else host.innerHTML = html;
  }

  function engWith(p) { // every touchpoint with this stakeholder across measures, and what's planned next
    var rows = [];
    M.forEach(function (m) {
      eng(m).past.forEach(function (x) { if (x[3] === p.id) rows.push({ d: x[0], t: x[4], m: m, k: EK[x[1]] }); });
      eng(m).next.forEach(function (x, i) { if (x.w === p.id && days(x.d) >= 0) rows.push({ d: x.d, t: x.t, m: m, k: EK[x.k], up: true, pl: onPlan(m, i) }); });
    });
    if (!rows.length) return '<p class="lbl">Our engagement</p><p class="pp__p red">No touchpoints yet.</p>';
    rows.sort(function (a, b) { return D(b.d) - D(a.d); });
    return '<p class="lbl">Our engagement</p><ol class="ppe">' + rows.map(function (r) {
      return '<li class="ppe__i' + (r.up ? " is-up" : "") + '"><span class="egh__d">' + yr(r.d) + '</span><span><b>' + r.t + "</b><small>" + r.k + ", " + r.m.short + (r.up ? (r.pl ? ", on our plan" : ", open") : "") + "</small></span></li>";
    }).join("") + "</ol>";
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
