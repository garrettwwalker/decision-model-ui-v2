/* Agents at work (2026-12-10): Halvorsen's agents across the whole stack, live, working with one another and with
   you. Four layers: information (find and buy what the others need to know), deals (negotiate and book), the factory
   floor at Gebze (robot cells, inspection cameras, mobile robots, the line plan), and infrastructure (power, resin stock,
   and the plant's digital twin). One morning's story runs on its own: Hormuz looks likelier to close, so the agents
   qualify a non-Gulf resin on a robot cell, test it in trials they design and read, and negotiate a supply deal. Where
   a step needs a person it waits for you, as a card under "Waiting for You"; in automatic mode small, reversible steps
   under your limit go ahead on their own. Every message between agents draws a line between them on the stack, and the
   trial and the deal fill in live. Pausing an agent holds any step that needs it. */
(function () {
  var REDUCE = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };
  var root = $("run"); if (!root) return;
  var COLORS = ["#db3324", "#2f7a52", "#a16207", "#161412", "#7a1f2b", "#5b7f3a", "#c2410c", "#6a655e"];

  var LAYERS = [
    ["sense", "Information", "Find and buy what the others need to know"],
    ["deal", "Deals", "Negotiate, book, and check terms"],
    ["floor", "Factory Floor", "Robots and cameras at the Gebze plant"],
    ["infra", "Infrastructure", "Power, stock, and the plant’s simulator"]
  ];
  var LIST = [
    ["strait", "sense", "Strait Watch", "Tracks tankers and transits through Hormuz", "Counting transits since 06:00"],
    ["scout", "sense", "Supplier Scout", "Finds polymer suppliers outside the Gulf", "Watching three resin suppliers"],
    ["market", "sense", "Market Reader", "Reads resin prices and freight rates", "Polypropylene index flat at $1,090/t"],
    ["buyer", "sense", "Data Buyer", "Buys the data feeds the other agents need", "Two feeds up for renewal in November"],
    ["nego", "deal", "Resin Negotiator", "Negotiates resin supply within your brief", "Working to brief v2, up to $1,240/t"],
    ["freight", "deal", "Freight Broker", "Books trucks and sailings", "Holding four Khor Fakkan slots"],
    ["contract", "deal", "Contract Checker", "Reads terms before anything is signed", "Nothing to review"],
    ["cell4", "floor", "Moulding Cell 4", "Robot cell that moulds washer drums", "Running order A17, drum tubs"],
    ["qa", "floor", "QA Vision", "Cameras that measure every part off the line", "Cells 1–6 within spec"],
    ["agv", "floor", "Mobile Robots", "Twelve robots that move material on the floor", "9 of 12 moving parts to assembly"],
    ["planner", "floor", "Line Planner", "Schedules the six moulding cells", "Plan holds through Friday"],
    ["power", "infra", "Plant Power", "Load, tariffs, and the rooftop solar", "4.1 MW, 22% from solar"],
    ["stock", "infra", "Resin Stock", "Silos and days of cover", "19 days of Gulf resin on hand"],
    ["twin", "infra", "Digital Twin", "Simulates a cell before a robot runs it", "Idle"]
  ];
  var A = {};
  LIST.forEach(function (r, i) { A[r[0]] = { id: r[0], layer: r[1], name: r[2], role: r[3], now: r[4], st: r[0] === "twin" || r[0] === "contract" ? "idle" : "work", prog: null, paused: false, color: COLORS[i % COLORS.length], log: [] }; });
  var NAME = function (id) { return id === "hub" ? "Totality" : id === "ext" ? "Aegean Polymers" : id === "you" ? "You" : A[id] ? A[id].name : id; };
  var S = { p: 33, hub: "Watching Hormuz for the morning’s first moves", sel: null, asks: [], thread: [] };

  /* ---------- the stack ---------- */
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  var ST = { work: ["Working", "st--ok"], wait: ["Waiting for you", "st--wait"], bad: ["Problem", "st--bad"], idle: ["Idle", "st--off"], paused: ["Paused", "st--off"] };
  function drawStack() {
    $("run-stack").innerHTML = '<div class="rs__hub" id="rs-hub" data-a="hub"><span class="rs__hk">Totality</span><b class="rs__hp" id="rs-hp">' + S.p + '%</b><span class="rs__hq">chance Hormuz closes for 7+ days</span><span class="rs__hn" id="rs-hn">' + esc(S.hub) + '</span><span class="rs__hold" id="rs-hold"><span class="rs__hold-k">Paused until you decide</span><b id="rs-hold-t"></b><button type="button" class="btn btn--primary btn--sm" id="rs-hold-go" tabindex="-1">Review</button></span></div>' +
      LAYERS.map(function (L) {
        return '<div class="rs__lane"><div class="rs__lk"><b>' + L[1] + "</b><small>" + L[2] + '</small></div><div class="rs__ags">' +
          LIST.filter(function (r) { return r[1] === L[0]; }).map(function (r) { return tile(A[r[0]]); }).join("") + "</div></div>";
      }).join("") + '<svg class="rs__links" id="rs-links" aria-hidden="true"></svg>';
  }
  function tile(a) {
    var st = ST[a.paused ? "paused" : a.st];
    return '<button type="button" class="wk' + (S.sel === a.id ? " is-sel" : "") + (a.paused ? " is-paused" : "") + '" data-a="' + a.id + '" aria-pressed="' + (S.sel === a.id) + '">' +
      '<span class="wk__av" style="background:' + a.color + '" aria-hidden="true">' + a.name.charAt(0) + '</span><span class="wk__b"><span class="wk__top"><b>' + a.name + '</b><span class="st ' + st[1] + '">' + st[0] + "</span></span>" +
      '<span class="wk__now">' + esc(a.now) + '</span><span class="wk__bar"' + (a.prog == null ? " hidden" : "") + '><i style="width:' + Math.round((a.prog || 0) * 100) + '%"></i></span></span></button>';
  }
  // change one agent's tile in place, so its text fades across and its bar slides rather than the tile being replaced
  function set(id, st, now, prog) {
    var a = A[id];
    if (st) a.st = st;
    if (prog !== undefined) a.prog = prog;
    var t = root.querySelector('.wk[data-a="' + id + '"]'); if (!t) return;
    var pill = t.querySelector(".st"), s = ST[a.paused ? "paused" : a.st];
    t.classList.toggle("is-waiting", a.st === "wait" && !a.paused);
    pill.className = "st " + s[1]; pill.textContent = s[0];
    if (now != null && now !== a.now) {
      a.now = now; var n = t.querySelector(".wk__now");
      if (REDUCE) n.textContent = now;
      else { n.classList.add("is-out"); setTimeout(function () { n.textContent = now; n.classList.remove("is-out"); }, 180); }
    }
    var bar = t.querySelector(".wk__bar"); bar.hidden = a.prog == null;
    if (a.prog != null) bar.firstChild.style.width = Math.round(a.prog * 100) + "%";
    if (S.sel === id) drawDetail(false);
  }
  function hub(text, p) {
    if (text) { S.hub = text; var n = $("rs-hn"); n.classList.add("is-out"); setTimeout(function () { n.textContent = text; n.classList.remove("is-out"); }, 180); }
    if (p != null && p !== S.p) { S.p = p; var v = $("rs-hp"); v.textContent = p + "%"; v.classList.remove("is-bump"); void v.offsetWidth; v.classList.add("is-bump"); }
  }

  /* ---------- a message: a line in the sender's color runs from its tile to the receiver's through the gutters
     between rows and columns, like a trace on a circuit board, so it never crosses a tile's text (a straight line over
     the content was disliked, as were gray flashes on the tiles). The newest draws in; the last few stay faint, so the
     stack shows who has been working with whom. ---------- */
  var TRACES = [];
  function geo() {
    var box = $("run-stack").getBoundingClientRect(), rel = function (r) { return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top }; };
    var tiles = {}, rows = [];
    root.querySelectorAll(".wk").forEach(function (el) {
      var r = rel(el.getBoundingClientRect()), av = rel(el.querySelector(".wk__av").getBoundingClientRect());
      r.x = (av.l + av.r) / 2; tiles[el.dataset.a] = r;
      var row = rows.filter(function (w) { return Math.abs(w.t - r.t) < 4; })[0];
      if (!row) { row = { t: r.t, b: r.b, ls: [] }; rows.push(row); }
      row.b = Math.max(row.b, r.b); row.ls.push(r); r.row = row;
    });
    rows.sort(function (a, b) { return a.t - b.t; });
    rows.forEach(function (w, i) { w.i = i; });
    var hb = rel($("rs-hub").getBoundingClientRect()), hk = rel($("rs-hub").querySelector(".rs__hk").getBoundingClientRect());
    var hub = { x: (hk.l + hk.r) / 2, t: hk.t, b: hk.b + 3, row: { i: -1, t: hb.t, b: hb.b - 1 } };
    var wide = rows.reduce(function (a, w) { return w.ls.length > a.ls.length ? w : a; }, rows[0]).ls.slice().sort(function (a, b) { return a.l - b.l; });
    var xs = [wide[0].l - 8];
    for (var k = 1; k < wide.length; k++) xs.push((wide[k - 1].r + wide[k].l) / 2);
    xs.push(wide[wide.length - 1].r + 8);
    return { tiles: tiles, rows: rows, hub: hub, xs: xs };
  }
  function route(from, to) {
    var g = geo(), S = from === "hub" ? g.hub : g.tiles[from], T = to === "hub" ? g.hub : g.tiles[to];
    if (!S || !T) return null;
    var below = function (row) { var n = g.rows[row.i + 1]; return n ? (row.b + n.t) / 2 : row.b + 8; };
    var above = function (row) { var p = row.i > 0 ? g.rows[row.i - 1] : g.hub.row; return (p.b + row.t) / 2; };
    var iS = S.row.i, iT = T.row.i, pts;
    if (iS === iT) { var y = iS < 0 ? S.b + 8 : above(S.row); pts = [[S.x, S.t], [S.x, y], [T.x, y], [T.x, T.t]]; if (iS < 0) pts = [[S.x, S.b], [S.x, y], [T.x, y], [T.x, T.b]]; }
    else {
      var down = iT > iS, y1 = down ? below(S.row) : above(S.row), y2 = down ? above(T.row) : below(T.row);
      var a = [S.x, down ? S.b : S.t], z = [T.x, down ? T.t : T.b];
      if (Math.abs(y1 - y2) < 2) pts = [a, [S.x, y1], [T.x, y1], z];
      else {
        var xc = g.xs.reduce(function (best, x) { return Math.abs(x - (S.x + T.x) / 2) < Math.abs(best - (S.x + T.x) / 2) ? x : best; }, g.xs[0]);
        pts = [a, [S.x, y1], [xc, y1], [xc, y2], [T.x, y2], z];
      }
    }
    // drop zero-length legs, then round each corner
    pts = pts.filter(function (p, i) { return i === 0 || Math.abs(p[0] - pts[i - 1][0]) > 0.5 || Math.abs(p[1] - pts[i - 1][1]) > 0.5; });
    var d = "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
    for (var i = 1; i < pts.length - 1; i++) {
      var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      var r1 = Math.min(9, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 2), r2 = Math.min(9, Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2);
      var u1 = [(p1[0] - p0[0]) / (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1), (p1[1] - p0[1]) / (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1)];
      var u2 = [(p2[0] - p1[0]) / (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1), (p2[1] - p1[1]) / (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1)];
      d += " L" + (p1[0] - u1[0] * r1).toFixed(1) + "," + (p1[1] - u1[1] * r1).toFixed(1) + " Q" + p1[0].toFixed(1) + "," + p1[1].toFixed(1) + " " + (p1[0] + u2[0] * r2).toFixed(1) + "," + (p1[1] + u2[1] * r2).toFixed(1);
    }
    var e = pts[pts.length - 1]; d += " L" + e[0].toFixed(1) + "," + e[1].toFixed(1);
    return d;
  }
  function link(from, to, hot) {
    if (from === to || from === "ext" || to === "ext" || from === "you" || !to || $("run").offsetParent === null) return;
    var d = route(from, to); if (!d) return;
    var NS = "http://www.w3.org/2000/svg", svg = $("rs-links"), g = document.createElementNS(NS, "g");
    var col = from === "hub" ? "#db3324" : A[from].color;
    g.setAttribute("class", "tr is-live");
    g.innerHTML = '<path class="tr__run" pathLength="1" d="' + d + '" style="stroke:' + col + '"/>';
    svg.appendChild(g); TRACES.push(g);
    setTimeout(function () { g.classList.remove("is-live"); }, REDUCE ? 0 : 2600);
    while (TRACES.length > 5) TRACES.shift().remove();
  }
  function clock() { var c = $("d-clock"); return c ? c.textContent : ""; }
  function note(from, to, text, kind) {
    var row = { t: clock(), from: from, to: to, text: text, kind: kind || "" };
    S.thread.unshift(row); S.thread = S.thread.slice(0, 40);
    [from, to].forEach(function (id) { if (A[id]) { A[id].log.unshift(row); A[id].log = A[id].log.slice(0, 8); } });
    var ul = $("run-thread"), li = document.createElement("li");
    li.className = "th" + (kind ? " th--" + kind : "");
    li.innerHTML = '<span class="th__t">' + row.t + '</span><span class="th__w"><b>' + NAME(from) + "</b>" + (to ? ' <span aria-hidden="true">to</span> <b>' + NAME(to) + "</b>" : "") + '</span><span class="th__x">' + esc(text) + "</span>";
    ul.insertBefore(li, ul.firstChild);
    if (!REDUCE) { var h = li.offsetHeight; li.style.height = "0px"; li.style.opacity = "0"; void li.offsetHeight; li.style.transition = "height .4s cubic-bezier(.3,.7,.3,1), opacity .35s ease"; li.style.height = h + "px"; li.style.opacity = "1"; setTimeout(function () { li.style.height = li.style.transition = li.style.opacity = ""; }, 420); }
    while (ul.children.length > 40) ul.lastChild.remove();
    if (S.sel && (S.sel === from || S.sel === to)) drawDetail(false);
  }

  /* ---------- pacing: steps wait while an agent they need is paused, and while the page is hidden ---------- */
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function ready(ids) {
    while (document.hidden || ids.some(function (id) { return A[id] && A[id].paused; })) await wait(400);
  }
  async function say(from, to, text, opt) {
    opt = opt || {};
    await ready([from, to]);
    note(from, to, text, opt.kind);
    link(from, to, opt.hot);
    if (opt.now && A[from]) set(from, opt.st || "work", opt.now);
    if (opt.then && A[to]) set(to, opt.tst || "work", opt.then);
    await wait(opt.ms || 2600);
  }
  async function grind(id, now, ms, steps) { // an agent working through something, its bar filling
    await ready([id]); set(id, "work", now, 0);
    for (var i = 1; i <= steps; i++) { await ready([id]); await wait(ms / steps); set(id, null, null, i / steps); }
    set(id, null, null, null);
  }

  /* ---------- work for you: each request is a piece of work done with the agents, not a multiple choice. Its card
     under "Waiting for You" lists the steps; "Work on it" opens them in the side drawer: research an agent runs,
     documents with the Contract Checker's markup, messages to people on the floor who answer, emails the agents draft
     for you to edit or have rewritten and send, approvals, and links into the rest of Penumbra. The go-ahead unlocks
     once the steps it needs are done; saying no never waits. In automatic mode the agents do a small one's steps. ---------- */
  function mode() { var b = document.querySelector('#mode [data-mode][aria-checked="true"]'); return b ? b.dataset.mode : "manual"; }
  function limit() { var b = document.querySelector('#mode-limit [aria-checked="true"]'); return b ? { "$1k": 1000, "$10k": 10000, "$50k": 50000 }[b.textContent] || 0 : 0; }
  var side = $("run-side");
  var KIND = { research: "Research", doc: "Document", check: "On the floor", email: "Email", approval: "Approval", link: "On Penumbra", choose: "Settings" };
  function need(c) { return c.steps.filter(function (s) { return s.need && !s.done; }).length; }
  function ask(c) {
    return new Promise(function (resolve) {
      c.id = "ask" + Date.now(); S.asks.push(c);
      c.steps.forEach(function (s) { if (s.kind === "choose") { s.pick = s.pick || 0; s.done = true; } if (s.kind === "email") s.text = s.text || s.body; if (s.kind === "check" || s.kind === "approval") s.text = s.text || s.msg; });
      var prev = c.who.map(function (id) { return A[id].st; });
      c.who.forEach(function (id) { set(id, "wait"); });
      var el = document.createElement("article");
      el.className = "ak"; el.id = c.id; c.el = el;
      el.innerHTML = cardHTML(c);
      var box = $("run-asks"); $("run-none").hidden = true;
      box.insertBefore(el, $("run-none"));
      if (!REDUCE) el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
      count();
      c.finish = function (i, auto) {
        if (c.over) return; c.over = true;
        S.asks = S.asks.filter(function (x) { return x !== c; }); count(); hold();
        c.who.forEach(function (id, k) { set(id, prev[k] === "wait" ? "work" : prev[k]); });
        var o = c.opts[i], ch = c.steps.filter(function (s) { return s.kind === "choose"; })[0];
        var said = typeof o.say === "function" ? o.say(ch ? ch.opts[ch.pick] : null) : o.say;
        note("you", c.who[0], (auto ? "Went ahead on its own: " : "") + (said || o.label + "."), auto ? "auto" : "you");
        if (auto) { var p = el.querySelector(".ak__auto"); p.hidden = false; p.textContent = "The agents did the steps and went ahead, as automatic mode allows."; }
        el.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
        if (S.work === c.id) { if (window.AgDrawer) AgDrawer.shut(); }
        setTimeout(function () { fold(el); }, auto ? 2600 : 250);
        resolve(ch ? { i: i, pick: ch.pick } : i);
      };
      el.addEventListener("click", function (e) { if (e.target.closest("[data-work]")) openWork(c.id); });
      if (c.small && mode() === "auto" && (c.cost || 0) <= limit()) setTimeout(function () { c.steps.forEach(function (s) { s.done = true; }); refresh(c); c.finish(0, true); }, 2400);
      else hold();
    });
  }
  function cardHTML(c) {
    var n = c.steps.filter(function (s) { return s.need; }).length, d = n - need(c);
    return '<p class="ak__k">' + c.who.map(NAME).join(" and ") + '</p><h4 class="ak__t">' + c.title + '</h4><p class="ak__p">' + c.text + "</p>" +
      '<ol class="ak__steps">' + c.steps.filter(function (s) { return s.kind !== "link"; }).map(function (s) {
        return '<li class="' + (s.done ? "is-done" : "") + '"><span class="ak__ck" aria-hidden="true"></span><span>' + s.title + "</span></li>";
      }).join("") + "</ol>" +
      '<div class="ak__go"><span class="ak__prog">' + (need(c) ? d + " of " + n + " steps done" : "Ready for your call") + '</span><button type="button" class="btn btn--primary btn--sm" data-work>' + (need(c) ? "Work on it" : "Decide") + "</button></div>" +
      '<p class="ak__auto" hidden></p>';
  }
  function refresh(c) {
    if (c.el && !c.over) c.el.innerHTML = cardHTML(c);
    if (S.work === c.id) drawWork(false);
    hold();
  }
  function openWork(id) {
    var c = S.asks.filter(function (x) { return x.id === id; })[0]; if (!c) return;
    var open = document.body.classList.contains("run-drawer") && $("drawer").classList.contains("is-open");
    S.sel = null; root.querySelectorAll(".wk.is-sel").forEach(function (x) { x.classList.remove("is-sel"); x.setAttribute("aria-pressed", "false"); });
    var was = S.work; S.work = id; markCards();
    document.body.classList.add("run-drawer");
    if (open) { if (was !== id) swap(side, function () { side.innerHTML = workHTML(c); }); }
    else { side.innerHTML = workHTML(c); window.AgDrawer && AgDrawer.open(); }
  }
  // drafts grow to fit their text rather than scroll inside the drawer
  function fit(scope) { (scope || side).querySelectorAll(".ws__ta").forEach(function (t) { t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; }); }
  new MutationObserver(function () { fit(); }).observe(side, { childList: true, subtree: true });
  function markCards() { S.asks.forEach(function (c) { c.el && c.el.classList.toggle("is-open", S.work === c.id); }); }
  function cur() { return S.asks.filter(function (x) { return x.id === S.work; })[0]; }
  function drawWork() { var c = cur(); if (c && !side._busy) side.innerHTML = workHTML(c); }

  function workHTML(c) {
    var gate = need(c);
    return '<p class="rsd__k">' + c.who.map(NAME).join(" and ") + ', waiting for you</p><h3 class="rsd__n ws__t">' + c.title + '</h3><p class="rsd__p ws__p">' + c.text + "</p>" +
      (c.figs ? '<dl class="ak__f">' + c.figs.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>"; }).join("") + "</dl>" : "") +
      '<ol class="ws">' + c.steps.map(function (s, i) { return stepHTML(c, s, i); }).join("") + "</ol>" +
      '<div class="ws__call"><p class="rsd__l">Your call</p>' + (gate ? '<p class="ws__gate">' + gate + (gate > 1 ? " steps" : " step") + " left before you can " + c.opts[0].label.toLowerCase() + ".</p>" : "") +
      '<div class="ws__btns">' + c.opts.map(function (o, i) {
        return '<button type="button" class="' + (i === 0 ? "btn btn--primary btn--sm" : "btn-q btn-q--sm") + '" data-decide="' + i + '"' + (i === 0 && gate ? " disabled" : "") + ">" + o.label + "</button>";
      }).join("") + "</div></div>";
  }
  function stepHTML(c, s, i) {
    var head = '<li class="ws__s' + (s.done && s.kind !== "choose" ? " is-done" : "") + (s.busy ? " is-busy" : "") + '" data-step="' + i + '"><div class="ws__h"><span class="ws__n" aria-hidden="true">' + (s.done && s.kind !== "choose" ? "" : i + 1) + '</span><span class="ws__ht"><span class="ws__kind">' + KIND[s.kind] + (s.need ? "" : ", optional") + "</span><b>" + s.title + "</b></span></div>";
    var b = "";
    if (s.kind === "research") {
      b = '<p class="ws__q">' + s.q + "</p>" + (s.done ? '<p class="ws__ans"><b>' + NAME(s.agent) + "</b> " + s.result + "</p>" : s.busy ? '<p class="ws__busy">' + NAME(s.agent) + ' is looking into it<span class="ws__bar"><i></i></span></p>' : '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act="run">Ask ' + NAME(s.agent) + "</button></div>");
    } else if (s.kind === "doc") {
      b = '<p class="ws__q">' + s.note + '</p><ul class="ws__doc">' + s.lines.map(function (l) { var st = s.done && l[2] ? "added" : l[0]; var tx = s.done && l[3] ? l[3] : l[1]; return '<li class="ws__l ws__l--' + st + '">' + tx + "</li>"; }).join("") + "</ul>" +
        (s.done ? (s.after ? '<p class="ws__ans">' + s.after + "</p>" : "") : s.busy ? '<p class="ws__busy">Working on it<span class="ws__bar"><i></i></span></p>' : '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act="run">' + s.fix + "</button></div>");
    } else if (s.kind === "check" || s.kind === "approval") {
      b = '<p class="ws__to"><span>To</span><b>' + s.to + "</b></p>" + (s.done || s.busy ? '<p class="ws__sent">' + esc(s.text) + "</p>" : '<textarea class="ws__ta" data-text rows="4">' + esc(s.text) + "</textarea>") +
        (s.done ? '<p class="ws__ans"><b>' + s.first + "</b> " + s.reply + "</p>" : s.busy ? '<p class="ws__busy">Waiting for ' + s.first + '<span class="ws__bar"><i></i></span></p>' : '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act="run">Send to ' + s.first + "</button></div>");
    } else if (s.kind === "email") {
      b = '<p class="ws__to"><span>To</span><b>' + s.to + '</b></p><p class="ws__to"><span>Subject</span><b>' + s.subject + "</b></p>" +
        (s.done ? '<p class="ws__sent">' + esc(s.text) + '</p><p class="ws__ans">Sent at ' + s.at + ".</p>" :
          '<p class="ws__by">Drafted by ' + NAME(s.agent) + (s.v ? ", " + s.v : "") + '</p><textarea class="ws__ta" data-text rows="8">' + esc(s.text) + '</textarea><div class="ws__chips">' + Object.keys(s.variants).map(function (k) { return '<button type="button" class="ws__chip" data-v="' + k + '">' + k + "</button>"; }).join("") + '</div><div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act="run">Send</button></div>');
    } else if (s.kind === "link") {
      b = '<p class="ws__q">' + s.note + '</p><div class="ws__act"><a class="btn-q btn-q--sm" href="' + s.href + '" target="_blank" rel="noopener" data-act="link">' + s.label + "</a></div>";
    } else if (s.kind === "choose") {
      b = '<div class="ak__o" role="radiogroup" aria-label="' + esc(s.title) + '">' + s.opts.map(function (o, k) {
        return '<button type="button" role="radio" class="ak__r' + (k === s.pick ? " is-on" : "") + '" aria-checked="' + (k === s.pick) + '" data-pick="' + k + '"><span class="ak__dot" aria-hidden="true"></span><span><b>' + o.label + (o.tag ? ' <span class="st st--ok">' + o.tag + "</span>" : "") + "</b><small>" + o.note + "</small>" +
          '<span class="ws__rng" aria-hidden="true"><i style="left:' + rng(o.lo) + ";width:calc(" + rng(o.hi) + " - " + rng(o.lo) + ')"></i><em style="left:' + rng(1.2) + '"></em></span></span></button>';
      }).join("") + '</div><p class="ws__key"><span><i class="k-band"></i>Twin’s forecast of warpage</span><span><i class="k-spec"></i>1.2 mm spec</span></p>';
    }
    return head + '<div class="ws__b">' + b + "</div></li>";
  }
  function rng(v) { return ((v - 0.7) / (1.6 - 0.7) * 100).toFixed(1) + "%"; }
  function stepAt(e) { var li = e.target.closest(".ws__s"), c = cur(); return li && c ? [c, c.steps[+li.dataset.step], +li.dataset.step] : null; }
  function redrawStep(c, i) {
    var li = side.querySelector('.ws__s[data-step="' + i + '"]'); if (!li) return;
    var h0 = li.offsetHeight, tmp = document.createElement("div"); tmp.innerHTML = stepHTML(c, c.steps[i], i);
    var nu = tmp.firstChild; li.replaceWith(nu);
    if (!REDUCE) { var h1 = nu.offsetHeight; nu.style.height = h0 + "px"; nu.style.overflow = "hidden"; void nu.offsetHeight; nu.style.transition = "height .35s cubic-bezier(.3,.7,.3,1)"; nu.style.height = h1 + "px"; setTimeout(function () { nu.style.height = nu.style.overflow = nu.style.transition = ""; }, 380); var b = nu.querySelector(".ws__b"); b.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 300 }); }
    var call = side.querySelector(".ws__call"), tmp2 = document.createElement("div"); tmp2.innerHTML = workHTML(c); call.replaceWith(tmp2.querySelector(".ws__call"));
    if (c.el && !c.over) c.el.innerHTML = cardHTML(c);
    hold();
  }
  side.addEventListener("input", function (e) { if (!e.target.matches("[data-text]")) return; fit(e.target.parentNode); var x = stepAt(e); if (x) x[1].text = e.target.value; });
  side.addEventListener("click", function (e) {
    var dc = e.target.closest("[data-decide]"); if (dc) { var c0 = cur(); if (c0) c0.finish(+dc.dataset.decide); return; }
    var x = stepAt(e); if (!x) return;
    var c = x[0], s = x[1], i = x[2];
    var pk = e.target.closest("[data-pick]"); if (pk) { s.pick = +pk.dataset.pick; redrawStep(c, i); return; }
    var v = e.target.closest("[data-v]");
    if (v) {
      s.text = s.variants[v.dataset.v]; s.v = v.dataset.v.toLowerCase();
      var ta = side.querySelector('.ws__s[data-step="' + i + '"] [data-text]');
      if (ta && !REDUCE) { ta.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 420 }); setTimeout(function () { redrawStep(c, i); }, 200); } else redrawStep(c, i);
      return;
    }
    var act = e.target.closest("[data-act]"); if (!act) return;
    if (act.dataset.act === "link") { if (!s.done) { s.done = true; setTimeout(function () { redrawStep(c, i); }, 300); note("you", null, "Opened " + s.label.replace(/^Open /, "") + " in a new tab."); } return; }
    if (s.kind === "email") { s.done = true; s.at = clock(); redrawStep(c, i); note("you", s.agent, "Sent “" + s.subject + "” to " + s.to.split(",")[0] + ".", "you"); return; }
    s.busy = true; redrawStep(c, i);
    if (s.kind === "check" || s.kind === "approval") note("you", null, "Message to " + s.to.split(",")[0] + ": " + s.text, "you");
    setTimeout(function () {
      s.busy = false; s.done = true; redrawStep(c, i);
      if (s.kind === "research") note(s.agent, "you", s.result);
      if (s.kind === "check" || s.kind === "approval") note(s.to.split(",")[0], "you", s.reply);
      if (s.kind === "doc" && s.after) note(s.agent || c.who[0], null, s.after, "fix");
    }, s.ms || 2600);
  });
  // while a card waits for you the run stops: the stack says so in Totality's row, the agents not waiting go gray and
  // still, and the ones waiting turn amber
  function hold() {
    var c = S.asks.filter(function (x) { return !(x.small && mode() === "auto" && (x.cost || 0) <= limit()); })[0];
    var st = $("run-stack"), on = !!c;
    st.classList.toggle("is-held", on);
    $("rs-hold-go").tabIndex = on ? 0 : -1;
    if (c) { $("rs-hold-t").textContent = c.title; $("rs-hold-go").dataset.ask = c.id; }
  }
  function fold(el) {
    if (REDUCE) { el.remove(); after(); return; }
    var h = el.offsetHeight; el.style.height = h + "px"; el.style.overflow = "hidden"; void el.offsetHeight;
    el.style.transition = "height .4s cubic-bezier(.3,.7,.3,1), opacity .25s ease, margin .4s ease, padding .4s ease";
    el.style.height = "0px"; el.style.opacity = "0"; el.style.paddingTop = el.style.paddingBottom = "0px"; el.style.marginTop = "-0.75rem";
    setTimeout(function () { el.remove(); after(); }, 420);
    function after() { if (!S.asks.length) $("run-none").hidden = false; }
  }
  function count() {
    var n = $("n-run"); if (n) { n.textContent = S.asks.length; n.hidden = !S.asks.length; }
    $("run-wait-n").textContent = S.asks.length ? S.asks.length : "";
  }

  /* ---------- the trial on Cell 4: warpage of every drum, against the spec and the twin's forecast ---------- */
  var TR = { runs: [], spec: 1.2, cap: 36 };
  var W = 560, H = 210, PAD = { l: 40, r: 12, t: 14, b: 28 };
  function tx(i) { return PAD.l + (i + 0.5) * (W - PAD.l - PAD.r) / TR.cap; }
  function ty(v) { return PAD.t + (2.0 - v) / (2.0 - 0.4) * (H - PAD.t - PAD.b); }
  function drawTrialFrame() {
    var g = "";
    [0.6, 1.0, 1.4, 1.8].forEach(function (v) { g += '<line class="tc__g" x1="' + PAD.l + '" x2="' + (W - PAD.r) + '" y1="' + ty(v) + '" y2="' + ty(v) + '"/><text class="tc__ax" x="' + (PAD.l - 8) + '" y="' + (ty(v) + 4) + '" text-anchor="end">' + v.toFixed(1) + "</text>"; });
    g += '<line class="tc__spec" x1="' + PAD.l + '" x2="' + (W - PAD.r) + '" y1="' + ty(TR.spec) + '" y2="' + ty(TR.spec) + '"/><text class="tc__specl" x="' + (W - PAD.r) + '" y="' + (ty(TR.spec) - 6) + '" text-anchor="end">Spec limit, 1.2 mm</text>';
    g += '<text class="tc__ax" x="' + PAD.l + '" y="' + (H - 6) + '">Drums in moulding order</text>';
    $("tc-svg").innerHTML = '<g id="tc-bands"></g>' + g + '<g id="tc-runs"></g><g id="tc-dots"></g>';
  }
  function band(i0, n, lo, hi, label) {
    var x0 = tx(i0) - (W - PAD.l - PAD.r) / TR.cap / 2, x1 = tx(i0 + n - 1) + (W - PAD.l - PAD.r) / TR.cap / 2;
    var NS = "http://www.w3.org/2000/svg", g = document.createElementNS(NS, "g");
    g.innerHTML = '<rect class="tc__band" x="' + x0 + '" width="' + (x1 - x0) + '" y="' + ty(hi) + '" height="' + (ty(lo) - ty(hi)) + '" rx="4"/>';
    $("tc-bands").appendChild(g);
    var r = document.createElementNS(NS, "g");
    r.innerHTML = '<line class="tc__div" x1="' + x0 + '" x2="' + x0 + '" y1="' + PAD.t + '" y2="' + (H - PAD.b) + '"/><text class="tc__run" x="' + (x0 + 6) + '" y="' + (PAD.t + 10) + '">' + label + "</text>";
    $("tc-runs").appendChild(r);
  }
  function dot(i, v) {
    var NS = "http://www.w3.org/2000/svg", c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", tx(i)); c.setAttribute("cy", ty(v)); c.setAttribute("r", 4.5);
    c.setAttribute("class", "tc__dot" + (v > TR.spec ? " is-fail" : ""));
    $("tc-dots").appendChild(c);
  }
  function readout(r) {
    var pass = r.shots.filter(function (v) { return v <= TR.spec; }).length, mean = r.shots.length ? r.shots.reduce(function (a, b) { return a + b; }, 0) / r.shots.length : 0;
    $("tc-figs").innerHTML = [["Run", r.label], ["Settings", r.set], ["Within spec", r.shots.length ? pass + " of " + r.shots.length : "—"], ["Mean warpage", r.shots.length ? mean.toFixed(2) + " mm" : "—"], ["Cycle time", r.cycle]].map(function (f) {
      return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>";
    }).join("");
    return { pass: pass, mean: mean };
  }
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function gauss() { return (rnd() + rnd() + rnd() - 1.5) / 0.75; }
  async function trial(label, set_, mu, sd, lo, hi, cycle) {
    var i0 = TR.runs.reduce(function (n, r) { return n + r.shots.length; }, 0), r = { label: label, set: set_, shots: [], cycle: cycle };
    TR.runs.push(r); band(i0, 12, lo, hi, label); readout(r);
    $("tc-state").className = "st st--ok"; $("tc-state").textContent = "Running";
    for (var k = 0; k < 12; k++) {
      await ready(["cell4", "qa"]); await wait(950);
      var v = Math.max(0.5, Math.min(1.95, mu + gauss() * sd)); r.shots.push(v); dot(i0 + k, v);
      set("cell4", "work", label + ": drum " + (k + 1) + " of 12", (k + 1) / 12);
      set("qa", "work", "Drum " + (k + 1) + ": " + v.toFixed(2) + " mm warpage" + (v > TR.spec ? ", out of spec" : ""));
      readout(r);
    }
    set("cell4", null, null, null);
    var res = readout(r);
    $("tc-state").className = "st " + (res.pass >= 11 ? "st--all" : "st--bad"); $("tc-state").textContent = res.pass >= 11 ? "Passed" : "Failed";
    return res;
  }

  /* ---------- the deal: their ask and our offer closing on one price line ---------- */
  var DL = { lo: 1060, hi: 1240, them: null, us: null, terms: [["Volume", "1,200 t over 12 weeks", "open"], ["Delivery", "Truck from Izmir, 2 days", "open"], ["Force majeure", "Excludes regional conflict", "open"], ["Price", "—", "open"]] };
  function dx(v) { return ((v - DL.lo) / (DL.hi - DL.lo) * 100).toFixed(1) + "%"; }
  function drawDeal() {
    $("dl-them").style.left = DL.them ? dx(DL.them) : "100%"; $("dl-them").hidden = !DL.them;
    $("dl-us").style.left = DL.us ? dx(DL.us) : "0%"; $("dl-us").hidden = !DL.us;
    $("dl-them-v").textContent = DL.them ? "$" + DL.them.toLocaleString("en-US") : "";
    $("dl-us-v").textContent = DL.us ? "$" + DL.us.toLocaleString("en-US") : "";
    $("dl-terms").innerHTML = DL.terms.map(function (t) {
      var st = t[2] === "done" ? ["Agreed", "st--all"] : t[2] === "bad" ? ["At issue", "st--bad"] : t[2] === "talk" ? ["In talks", "st--wait"] : ["Open", "st--off"];
      return '<li><span class="dl__tk">' + t[0] + '</span><span class="dl__tv">' + t[1] + '</span><span class="st ' + st[1] + '">' + st[0] + "</span></li>";
    }).join("");
  }
  function term(i, v, st) { if (v) DL.terms[i][1] = v; DL.terms[i][2] = st; drawDeal(); }

  /* ---------- selecting an agent opens the page's side drawer (agents-views.js), which on wide screens makes room
     rather than covering "Waiting for You": what the agent is doing, what it needs from you, whom it works with, and
     its messages, with a switch to pause it ---------- */
  var BRIEF = {
    strait: "Count transits and turned-back tankers at Hormuz; report any change to Totality at once.",
    scout: "Find polypropylene for drum moulding from outside the Gulf, deliverable within two weeks.",
    market: "Track polypropylene, Brent, and freight; flag a move of 3% or more.",
    buyer: "Buy data the other agents ask for, under $10,000 a feed without asking.",
    nego: "Brief v2: up to $1,240 a tonne, split the order, and get regional conflict covered.",
    freight: "Book trucks and sailings for Gebze; hold space where Totality expects a squeeze.",
    contract: "Read every draft before it reaches you; flag clauses that leave the risk with us.",
    cell4: "Mould drum tubs to plan; run trials when the Line Planner frees a slot.",
    qa: "Measure every part; stop a cell after three parts out of spec in a row.",
    agv: "Keep the cells fed and assembly supplied; reroute around anything blocking an aisle.",
    planner: "Keep every order on time; make room for trials with the least delay.",
    power: "Keep the plant under its contracted load and out of the peak tariff.",
    stock: "Track resin in every silo against the moulding plan; warn below 21 days.",
    twin: "Simulate any change on a cell before a robot runs it."
  };
  var LAYER = { sense: "Information", deal: "Deals", floor: "Factory Floor", infra: "Infrastructure" };
  function sideHTML() {
    var a = A[S.sel], st = ST[a.paused ? "paused" : a.st];
    var mine = S.asks.filter(function (c) { return c.who.indexOf(a.id) >= 0; })[0];
    var sent = a.log.filter(function (r) { return r.from === a.id; }).length, got = a.log.length - sent;
    var peers = []; S.thread.forEach(function (r) { [r.from, r.to].forEach(function (x) { if ((r.from === a.id || r.to === a.id) && x !== a.id && (A[x] || x === "hub") && peers.indexOf(x) < 0) peers.push(x); }); });
    return '<p class="rsd__k">' + LAYER[a.layer] + '</p><div class="rsd__head"><span class="wk__av wk__av--lg" style="background:' + a.color + '" aria-hidden="true">' + a.name.charAt(0) + '</span><div><h3 class="rsd__n">' + a.name + '</h3><p class="rsd__r">' + a.role + "</p></div></div>" +
      '<div class="rsd__ctl"><span class="st ' + st[1] + '">' + st[0] + '</span><label class="switch"><input type="checkbox" id="rd-run"' + (a.paused ? "" : " checked") + '><span class="switch__ui" aria-hidden="true"></span><span class="switch__text">' + (a.paused ? "Paused" : "Running") + "</span></label></div>" +
      (mine ? '<div class="rsd__wait"><p class="rsd__l">Waiting for you</p><b>' + mine.title + '</b><button type="button" class="btn-q btn-q--sm" data-ask="' + mine.id + '">Work on it</button></div>' : "") +
      '<p class="rsd__l">Now</p><p class="rsd__p">' + esc(a.now) + "</p>" +
      '<p class="rsd__l">Brief</p><p class="rsd__p">' + BRIEF[a.id] + "</p>" +
      '<dl class="rsd__stats"><div><dt>Sent</dt><dd>' + sent + "</dd></div><div><dt>Received</dt><dd>" + got + "</dd></div><div><dt>Works with</dt><dd>" + peers.length + "</dd></div></dl>" +
      (peers.length ? '<p class="rsd__l">Works with</p><p class="rsd__peers">' + peers.map(function (x) { return x === "hub" ? '<span class="rsd__peer rsd__peer--hub"><span class="wk__av" style="background:#161412" aria-hidden="true">T</span>Totality</span>' : '<button type="button" class="rsd__peer" data-peer="' + x + '"><span class="wk__av" style="background:' + A[x].color + '" aria-hidden="true">' + A[x].name.charAt(0) + "</span>" + A[x].name + "</button>"; }).join("") + "</p>" : "") +
      '<p class="rsd__l">Latest messages</p>' + (a.log.length ? '<ul class="rd__log">' + a.log.map(function (r) { return "<li><span>" + r.t + "</span><span><b>" + NAME(r.from) + (r.to ? " to " + NAME(r.to) : "") + "</b> " + esc(r.text) + "</span></li>"; }).join("") + "</ul>" : '<p class="rsd__p">No messages yet this morning.</p>');
  }
  function drawDetail(anim) {
    if (!S.sel || !document.body.classList.contains("run-drawer")) return;
    if (anim) swap(side, function () { side.innerHTML = sideHTML(); });
    else if (!side._busy) side.innerHTML = sideHTML();
  }
  function pick(id) {
    var was = S.sel; S.sel = id; S.work = null; markCards();
    root.querySelectorAll(".wk").forEach(function (x) { var on = x.dataset.a === S.sel; x.classList.toggle("is-sel", on); x.setAttribute("aria-pressed", on); });
    if (!id) { window.AgDrawer && AgDrawer.shut(); return; }
    var open = document.body.classList.contains("run-drawer") && $("drawer").classList.contains("is-open");
    document.body.classList.add("run-drawer");
    if (open) swap(side, function () { side.innerHTML = sideHTML(); }); else { side.innerHTML = sideHTML(); window.AgDrawer && AgDrawer.open(); }
  }
  root.addEventListener("click", function (e) {
    var t = e.target.closest(".wk"); if (!t) return;
    pick(S.sel === t.dataset.a ? null : t.dataset.a);
  });
  $("run-stack").addEventListener("click", function (e) {
    var b = e.target.closest("#rs-hold-go"); if (b) openWork(b.dataset.ask);
  });
  side.addEventListener("click", function (e) {
    var p = e.target.closest("[data-peer]"); if (p) { pick(p.dataset.peer); return; }
    var k = e.target.closest("[data-ask]");
    if (k) { openWork(k.dataset.ask); return; }
    if (false) {
      var card = $(k.dataset.ask); if (!card) return;
      if (matchMedia("(max-width: 1000px)").matches) window.AgDrawer && AgDrawer.shut();
      card.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "center" });
      card.classList.remove("is-flag"); void card.offsetWidth; card.classList.add("is-flag");
    }
  });
  side.addEventListener("change", function (e) {
    if (e.target.id !== "rd-run") return;
    var a = A[S.sel]; a.paused = !e.target.checked;
    root.querySelector('.wk[data-a="' + a.id + '"]').classList.toggle("is-paused", a.paused);
    set(a.id); note("you", a.id, a.paused ? "Paused. Steps that need this agent will wait." : "Resumed.", "you");
  });
  // the drawer shut (its close button, Escape, or another agent's panel): nothing stays selected here
  new MutationObserver(function () {
    if (!$("drawer").classList.contains("is-open") || !document.body.classList.contains("run-drawer")) {
      if (S.work) { S.work = null; markCards(); }
      if (S.sel) { S.sel = null; root.querySelectorAll(".wk.is-sel").forEach(function (x) { x.classList.remove("is-sel"); x.setAttribute("aria-pressed", "false"); }); }
    }
  }).observe($("drawer"), { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(function () { if (S.sel) drawDetail(false); }).observe($("run-asks"), { childList: true });

  function slide(el, open) {
    if (REDUCE) { el.hidden = !open; return; }
    var from = el.hidden ? 0 : el.offsetHeight; el.hidden = false; el.style.height = "auto"; var to = open ? el.offsetHeight : 0;
    el.style.overflow = "hidden"; el.style.height = from + "px"; el.style.opacity = open ? "0" : "1"; void el.offsetHeight;
    el.style.transition = "height .38s cubic-bezier(.3,.7,.3,1), opacity .3s ease"; el.style.height = to + "px"; el.style.opacity = open ? "1" : "0";
    clearTimeout(el._t); el._t = setTimeout(function () { el.style.transition = el.style.height = el.style.overflow = el.style.opacity = ""; if (!open) el.hidden = true; }, 400);
  }
  function swap(el, render) {
    if (REDUCE) { render(); return; }
    var h0 = el.offsetHeight; el.style.transition = "opacity .14s ease"; el.style.opacity = "0"; el._busy = true;
    setTimeout(function () { el._busy = false;
      render(); el.style.height = ""; var h1 = el.offsetHeight; el.style.height = h0 + "px"; el.style.overflow = "hidden"; void el.offsetHeight;
      el.style.transition = "height .36s cubic-bezier(.3,.7,.3,1), opacity .28s ease"; el.style.height = h1 + "px"; el.style.opacity = "1";
      setTimeout(function () { el.style.transition = el.style.height = el.style.overflow = el.style.opacity = ""; }, 380);
    }, 140);
  }

  /* ---------- the morning, as it happens ---------- */
  async function story() {
    await wait(1800);
    await say("strait", "hub", "Two more tankers turned back at the strait in the last hour.", { now: "Two tankers turned back since 08:00" });
    hub("Re-forecasting with the turned-back tankers", 35);
    await say("hub", "stock", "Hormuz is at 35%. How long can Gebze run on Gulf resin?", { then: "Checking cover against the moulding plan" });
    await grind("stock", "Checking cover against the moulding plan", 2200, 6);
    await say("stock", "hub", "19 days at the current draw. A closure would leave Gebze short in late October.", { now: "19 days of Gulf resin on hand", kind: "warn" });
    hub("Asking for a resin source outside the Gulf");
    await say("hub", "scout", "Find polypropylene for drum moulding from outside the Gulf, deliverable within two weeks.", { then: "Searching 40 polymer suppliers" });
    await grind("scout", "Searching 40 polymer suppliers", 3600, 8);
    await say("scout", "hub", "Aegean Polymers in Izmir makes AP-340, which matches our drum spec on paper. Two days by truck.", { now: "Shortlist: Aegean Polymers AP-340" });
    await say("stock", "hub", "We hold 500 kg of AP-340 in silo B, left from a 2025 qualification. Enough for trials.", { now: "500 kg of AP-340 in silo B" });

    // information procurement
    await say("market", "buyer", "Izmir lead times are a guess from public schedules: anywhere from 2 to 5 days.", { now: "Izmir lead time: 2 to 5 days" });
    var feed = await ask({ who: ["buyer"], small: true, cost: 4800, title: "Buy a port congestion feed?",
      text: "A three-month feed of truck queues at Izmir and Gebze would let the Freight Broker quote delivery to within half a day.",
      figs: [["Cost", "$4,800"], ["Term", "3 months"]],
      steps: [
        { kind: "research", need: true, agent: "buyer", title: "Check what we already pay for", q: "Does any feed Halvorsen already buys cover truck queues at Izmir or Gebze?",
          result: "No. Our shipping feed covers port calls and berths, and nothing we buy tracks trucks. This feed adds hourly gate queues at Izmir and Gebze." },
        { kind: "doc", need: true, agent: "contract", title: "Read the vendor’s terms", note: "The Contract Checker marked one clause in the vendor’s order form.", fix: "Opt out of renewal",
          lines: [["ok", "Three months at $1,600 a month"], ["flag", "Renews for 12 months unless cancelled 30 days before the term ends", "ok", "Renewal: opted out, so the feed ends January 6"], ["ok", "Data stays inside Halvorsen; our agents may use it"]],
          after: "Opted out of the 12-month renewal, so the feed ends January 6." }
      ],
      opts: [{ label: "Buy the feed", say: "Buy the Izmir and Gebze truck feed." }, { label: "Skip it", say: "Skip the feed and work from public schedules." }] });
    if (feed === 0) {
      await grind("buyer", "Subscribing to the Izmir and Gebze truck feed", 1600, 4);
      set("buyer", "work", "Feed live: Izmir and Gebze truck queues");
      await say("buyer", "freight", "The truck feed is live. You have Izmir and Gebze queues by the hour.", { then: "Izmir to Gebze: 2.1 days, give or take half a day" });
    } else await say("freight", "hub", "Working from public schedules: Izmir to Gebze in 2 to 5 days.", { now: "Izmir to Gebze: 2 to 5 days" });

    // the floor gets ready
    hub("Lining up a moulding cell to trial AP-340");
    await say("hub", "planner", "Qualify AP-340 on a moulding cell this morning.", { then: "Looking for a free cell" });
    var slot = await ask({ who: ["planner"], small: true, cost: 0, title: "Move order A17 to free Cell 4?",
      text: "Cell 4 can run trials from 09:00 to 10:30 if order A17, 600 drum tubs, moves to Cell 6. A17 would finish three hours later, still a day before it ships.",
      steps: [
        { kind: "check", need: true, title: "Confirm Cell 6 can take A17", to: "Elif Şahin, production manager, Gebze", first: "Elif", ms: 3600,
          msg: "Elif, can Cell 6 take order A17 (600 drum tubs) from 09:00, so Cell 4 is free for resin trials until 10:30?",
          reply: "Yes. Cell 6 ran tubs on Friday and the mould is still fitted. Mert can run A17 from 09:00; it finishes around 15:40, in time for Thursday’s truck." },
        { kind: "email", need: false, agent: "planner", title: "Tell the shift leads", to: "Gebze shift leads", subject: "Cell 4 resin trials, 09:00 to 10:30",
          body: "Hi all,\n\nCell 4 runs trials of a new resin, AP-340, from 09:00 to 10:30 today. Order A17 moves to Cell 6 with Mert. QA Vision will measure every trial drum, so please keep them apart from production stock.\n\nThanks,\nLine Planner, for the COO",
          variants: {
            Shorter: "Cell 4: AP-340 resin trials 09:00–10:30. A17 moves to Cell 6 (Mert). Keep trial drums apart from production stock.",
            "Add the safety note": "Hi all,\n\nCell 4 runs trials of a new resin, AP-340, from 09:00 to 10:30 today. Order A17 moves to Cell 6 with Mert. QA Vision will measure every trial drum, so please keep them apart from production stock.\n\nAP-340 is dried at 80°C before it reaches the hopper; keep the hopper lid closed and wear gloves when handling the dryer.\n\nThanks,\nLine Planner, for the COO" } },
        { kind: "link", title: "See Elif’s plan for the week", note: "Moving A17 shifts Elif’s plan in workflows, alongside the resin bridge-buy her team is carrying out.", href: "team.html?directive=bridge", label: "Open workflows" }
      ],
      opts: [{ label: "Move A17", say: "Move A17 to Cell 6 and free Cell 4 for trials." }, { label: "Wait for 14:00", say: "Leave A17 on Cell 4 and start the trials at 14:00." }] });
    if (slot === 0) await say("planner", "cell4", "A17 moves to Cell 6. You run AP-340 trials next.", { now: "Cell 4 freed for trials", then: "Finishing drum 412 of A17, then changing over" });
    else { await say("planner", "cell4", "Trials start once A17 finishes at 14:00.", { now: "Trials set for when A17 finishes" }); await grind("cell4", "Finishing order A17", 9000, 10); }
    await say("planner", "agv", "Bring the 500 kg of AP-340 from silo B to Cell 4.", { then: "Sending robot 7 to silo B" });
    await grind("agv", "Robot 7 carrying AP-340 from silo B", 3000, 6);
    // a snag on the floor, sorted out between the agents
    await say("agv", "planner", "Robot 7 stopped: a pallet is blocking aisle 3.", { now: "Robot 7 stopped in aisle 3", st: "bad", kind: "bad", ms: 2200 });
    await say("planner", "agv", "Take aisle 5. Robot 4 can move the pallet.", { ms: 1800 });
    await grind("agv", "Robot 7 rerouting by aisle 5", 2000, 4);
    await say("agv", "cell4", "AP-340 delivered to Cell 4’s hopper.", { now: "9 of 12 moving parts to assembly", kind: "fix", then: "Drying AP-340 at 80°C" });
    await say("cell4", "power", "Trials add about 180 kW for 90 minutes.", { then: "Trials fit the contract; no peak charge before 17:00" });

    // the experiment
    hub("Testing AP-340 on Cell 4 before buying any");
    await say("hub", "twin", "Forecast AP-340 at Cell 4’s standard settings.", { then: "Simulating 12 drums at standard settings" });
    await grind("twin", "Simulating 12 drums at standard settings", 2400, 6);
    await say("twin", "qa", "Expect 1.25 to 1.55 mm warpage at standard settings, likely out of spec. Worth a run to check the model against real resin.", { now: "Forecast: 1.25–1.55 mm at standard settings" });
    $("tc-hyp").textContent = "Can AP-340, a non-Gulf resin, mould washer drums within the 1.2 mm warpage spec on Cell 4?";
    await say("qa", "cell4", "Run 1: 12 drums at standard settings, mould at 40°C, hold 6 s.", { then: "Run 1 starting", ms: 1400 });
    var r1 = await trial("Run 1", "40°C mould, 6 s hold", 1.42, 0.09, 1.25, 1.55, "38.0 s");
    await say("qa", "hub", r1.pass + " of 12 drums within spec, mean " + r1.mean.toFixed(2) + " mm. AP-340 shrinks more at the rim, as the twin forecast.", { now: "Run 1: " + r1.pass + " of 12 within spec", kind: "warn" });
    hub("Run 1 failed. Simulating ways to cut warpage");
    set("twin", "work", "Simulating three ways to cut warpage");
    await grind("twin", "Simulating three ways to cut warpage", 2600, 6);
    set("twin", "work", "Three settings ready for Run 2");
    var tried = [], ok = false, runN = 2, OPTS = [
      { label: "Hotter mould, 55°C", note: "Twin: 1.00–1.20 mm. Adds 1.4 s a drum.", tag: "Totality suggests", set: "55°C mould, 6 s hold", mu: 1.08, sd: 0.06, lo: 1.0, hi: 1.2, cycle: "39.4 s", add: 1.4 },
      { label: "Longer hold, 9 s", note: "Twin: 1.10–1.35 mm. Adds 3 s a drum.", set: "40°C mould, 9 s hold", mu: 1.24, sd: 0.08, lo: 1.1, hi: 1.35, cycle: "41.0 s", add: 3 },
      { label: "Both", note: "Twin: 0.85–1.05 mm. Adds 4.2 s a drum.", set: "55°C mould, 9 s hold", mu: 0.95, sd: 0.05, lo: 0.85, hi: 1.05, cycle: "42.2 s", add: 4.2 }
    ], best;
    while (!ok && tried.length < 3) {
      var left = OPTS.filter(function (o) { return tried.indexOf(o) < 0; });
      var n0 = runN, got = await ask({ who: ["qa", "twin"], small: true, cost: 0, title: "Choose the settings for Run " + runN,
        text: "Run " + (runN - 1) + " came out of spec. The twin simulated " + ["", "one change", "two changes", "three changes"][left.length] + "; each run uses 120 kg of AP-340 and 12 minutes of Cell 4.",
        steps: [
          { kind: "choose", need: true, title: "Pick the settings", opts: left },
          { kind: "research", need: false, agent: "qa", title: "Ask why the rim warps", q: "What makes AP-340 drums warp at the rim when our Gulf grade doesn’t?",
            result: "AP-340 crystallizes faster, so the thin rim sets before the thick hub and pulls inward. A hotter mould slows the rim; a longer hold packs in more resin as it shrinks." },
          { kind: "link", title: "Ask what a slower cycle costs", note: "A slower drum cycle trades output for supply. The Totality engine can price that for the quarter.", href: "ask.html?q=" + encodeURIComponent("What would a 4% slower drum cycle at Gebze cost us this quarter?"), label: "Ask the Totality engine" }
        ],
        opts: [{ label: "Run it", say: function (o) { return "Run " + n0 + " at " + o.set + "."; } }] });
      var o = left[got.pick]; tried.push(o);
      await say("qa", "cell4", "Run " + runN + ": " + o.set + ".", { then: "Run " + runN + " starting", ms: 1400 });
      var res = await trial("Run " + runN, o.set, o.mu, o.sd, o.lo, o.hi, o.cycle);
      ok = res.pass >= 11; best = o;
      await say("qa", "hub", res.pass + " of 12 within spec, mean " + res.mean.toFixed(2) + " mm" + (ok ? ". AP-340 passes at " + o.set + "." : ". Still out of spec."), { now: "Run " + runN + ": " + res.pass + " of 12 within spec", kind: ok ? "fix" : "warn" });
      runN++;
    }
    set("qa", "work", "Cells 1–6 within spec"); set("cell4", "work", "Back on drum tubs"); set("twin", "idle", "Idle");
    await say("planner", "hub", "At " + best.add + " s more a drum, Cells 4 and 6 make " + Math.round(best.add / (38 + best.add) * 100) + "% fewer drums on AP-340. Cell 5’s spare shift covers the gap.", { now: "AP-340 plan ready for Cells 4 and 6" });

    // the deal
    hub("AP-340 qualified. Briefing the Resin Negotiator");
    await say("hub", "nego", "AP-340 passed on Cell 4. Negotiate 1,200 t over 12 weeks, within brief v2.", { then: "Opening talks with Aegean Polymers" });
    $("dl-state").className = "st st--wait"; $("dl-state").textContent = "In talks"; term(0, null, "talk");
    await say("ext", "nego", "We can do $1,210 a tonne, delivered to Gebze.", { ms: 2000 }); DL.them = 1210; drawDeal();
    await say("market", "nego", "Spot polypropylene is $1,090. Their price is 11% over.", { ms: 2000 });
    await say("nego", "ext", "We can commit to 1,200 t at $1,120, with weekly deliveries.", { now: "Countered at $1,120 a tonne", ms: 2200 }); DL.us = 1120; drawDeal();
    await say("ext", "nego", "$1,180 for 1,200 t, weekly from October 12.", { ms: 2000 }); DL.them = 1180; drawDeal(); term(0, null, "done"); term(1, "Weekly from October 12, 2 days by truck", "done");
    set("contract", "work", "Reading Aegean’s draft terms");
    await grind("contract", "Reading Aegean’s draft terms", 2400, 6);
    await say("contract", "nego", "Their force majeure clause excludes regional conflict, the case we’re buying this for. Ask them to strike it.", { now: "Flagged the force majeure clause", kind: "warn" }); term(2, null, "bad");
    await say("nego", "ext", "We need regional conflict covered. At that, we’d go to $1,150.", { ms: 2200 }); DL.us = 1150; drawDeal();
    await say("ext", "nego", "We’ll strike the exclusion at $1,165, our final offer.", { ms: 1800 }); DL.them = 1165; drawDeal(); term(2, "Covers regional conflict", "done");
    await say("freight", "nego", "Weekly trucks from Izmir add $18 a tonne, already in their price.", { ms: 1800 });
    var price = 1165, signed = false, countered = false;
    while (!signed) {
      var P$ = "$" + price.toLocaleString("en-US");
      var c = await ask({ who: ["nego", "contract"], small: false, title: "Sign 1,200 t of AP-340 at " + P$ + " a tonne?",
        text: countered ? "Aegean came back at " + P$ + " and holds it until Thursday. Aylin’s approval and the markup carry over." : "Aegean has struck the regional conflict exclusion. Signing commits Halvorsen, so it always waits for you.",
        steps: countered ? [
          { kind: "email", need: true, agent: "nego", title: "Confirm the new price with Aegean", to: "Deniz Arslan, sales director, Aegean Polymers", subject: "AP-340 supply at " + P$ + " a tonne",
            body: "Dear Deniz,\n\nThank you for meeting us at " + P$ + " a tonne. On that basis we are ready to sign for 1,200 t of AP-340 over 12 weeks, weekly from October 12, with clause 14.2 as amended.\n\nKind regards,\nHalvorsen Group",
            variants: { Shorter: "Deniz, " + P$ + " works. We’ll sign for 1,200 t over 12 weeks from October 12, clause 14.2 as amended. Halvorsen Group" } }
        ] : [
          { kind: "doc", need: true, agent: "contract", title: "Review the Contract Checker’s markup", note: "Aegean’s draft, with the Contract Checker’s changes. One term is still worse than our standard.", fix: "Ask for 60-day payment",
            lines: [["ok", "1,200 t of AP-340 over 12 weeks, weekly from October 12"], ["ok", "Price: " + P$ + " a tonne, delivered to Gebze"], ["struck", "14.2 Force majeure excludes acts of war, regional conflict, or blockade"], ["added", "14.2 Force majeure covers regional conflict and blockade affecting either party"], ["flag", "Payment within 30 days; our standard is 60", "ok", "Payment within 45 days"]],
            after: "Aegean met us partway: payment within 45 days.", ms: 3400 },
          { kind: "approval", need: true, title: "Get procurement’s sign-off", to: "Aylin Demir, VP Procurement", first: "Aylin", ms: 4200,
            msg: "Aylin, the Resin Negotiator has AP-340 from Aegean Polymers at " + P$ + " a tonne, 1,200 t over 12 weeks, as a second source next to your Singapore bridge-buy. Trials on Cell 4 passed this morning. Are you happy for me to sign today?",
            reply: "Yes, sign it. It covers us if the Singapore cargo slips. Keep a clause that lets us cut to 800 t if Hormuz stays open." },
          { kind: "email", need: true, agent: "nego", title: "Confirm the terms with Aegean", to: "Deniz Arslan, sales director, Aegean Polymers", subject: "AP-340 supply: confirming terms",
            body: "Dear Deniz,\n\nThank you for this morning. We are ready to sign for 1,200 t of AP-340 over 12 weeks at " + P$ + " a tonne delivered to Gebze, weekly from October 12, with clause 14.2 covering regional conflict and blockade, and payment within 45 days.\n\nOur contract team will send the signed copy today.\n\nKind regards,\nHalvorsen Group",
            variants: {
              "Firmer on delivery": "Dear Deniz,\n\nWe are ready to sign for 1,200 t of AP-340 over 12 weeks at " + P$ + " a tonne delivered to Gebze, with clause 14.2 covering regional conflict and blockade, and payment within 45 days.\n\nWeekly deliveries from October 12 are essential to us: Gebze runs on 19 days of cover. Please confirm the first truck leaves Izmir by October 10.\n\nKind regards,\nHalvorsen Group",
              "Add Aylin’s 800 t clause": "Dear Deniz,\n\nWe are ready to sign for 1,200 t of AP-340 over 12 weeks at " + P$ + " a tonne delivered to Gebze, weekly from October 12, with clause 14.2 covering regional conflict and blockade, and payment within 45 days.\n\nOne addition: we would like the option to reduce the volume to 800 t with four weeks’ notice.\n\nKind regards,\nHalvorsen Group",
              Shorter: "Deniz, we’ll sign for 1,200 t of AP-340 at " + P$ + " a tonne, weekly from October 12, clause 14.2 as amended, payment in 45 days. Signed copy to follow today. Halvorsen Group" } },
          { kind: "link", title: "Write it up for the CEO", note: "Turn the morning into an options memo: the threat, the resin choices, and what each costs. Opens in the sample memo’s format.", href: "memo.html", label: "Open the options memo" },
          { kind: "link", title: "See the resin bridge-buy", note: "This deal sits beside the Singapore bridge-buy that Aylin’s directive put in Elif’s plan.", href: "team.html?directive=bridge", label: "Open workflows" }
        ],
        figs: [["Total", "$" + (price * 1.2 / 1000).toFixed(2) + "M"], ["Over spot price", Math.round((price / 1090 - 1) * 100) + "%"], ["Gebze’s cover after", "61 days"]],
        opts: countered ? [{ label: "Sign", say: "Sign at $" + price.toLocaleString("en-US") + " a tonne." }, { label: "Walk away", say: "Walk away from the Aegean talks." }]
          : [{ label: "Sign", say: "Sign at $" + price.toLocaleString("en-US") + " a tonne." }, { label: "Counter at $1,150", say: "Counter at $1,150 a tonne." }] });
      if (c === 0) signed = true;
      else if (!countered) {
        countered = true;
        await say("nego", "ext", "Meet us at $1,150 and we sign today.", { ms: 2200 }); DL.us = 1150; drawDeal();
        await say("ext", "nego", "$1,158, and we hold it until Thursday.", { ms: 2000 }); DL.them = 1158; price = 1158; drawDeal();
      } else break;
    }
    if (signed) {
      DL.us = DL.them = price; drawDeal(); term(3, "$" + price.toLocaleString("en-US") + " a tonne", "done");
      $("dl-state").className = "st st--all"; $("dl-state").textContent = "Signed";
      await say("nego", "ext", "Signed: 1,200 t of AP-340 at $" + price.toLocaleString("en-US") + ", weekly from October 12.", { now: "Signed with Aegean Polymers", kind: "fix" });
      await say("nego", "freight", "Book weekly trucks from Izmir, first loading October 10.", { then: "Booking 12 weekly truckloads" });
      await grind("freight", "Booking 12 weekly truckloads", 2400, 6);
      set("freight", "work", "12 truckloads booked, first October 10");
      await say("freight", "stock", "First 100 t arrives October 12.", { then: "Planning silo C for AP-340" });
      await say("stock", "hub", "With AP-340, Gebze’s resin lasts 61 days, past the 2–4 week closure window.", { now: "61 days of cover with AP-340", kind: "fix" });
      await say("planner", "cell4", "Cells 4 and 6 switch to AP-340 at " + best.set + " from October 12.", { now: "AP-340 on Cells 4 and 6 from October 12" });
      hub("Gebze covered for 61 days if Hormuz closes");
    } else {
      $("dl-state").className = "st st--off"; $("dl-state").textContent = "Closed";
      await say("nego", "hub", "Talks with Aegean closed. Gebze still has 19 days of cover.", { now: "No deal with Aegean", kind: "warn" });
      await say("hub", "scout", "Look again: Rhine Petrochem, and any grade we could qualify this week.", { then: "Checking Rhine Petrochem’s grades" });
      hub("Looking again for a second source");
    }
    $("run-done").hidden = false;
  }

  /* ---------- in the background: the rest of the stack keeps working ---------- */
  var AMB = [
    ["strait", ["Counting transits since 06:00", "31 transits since midnight, 6 fewer than usual", "Watching two tankers at anchor off Fujairah"]],
    ["market", ["Polypropylene index flat at $1,090/t", "Container rates Izmir to Gebze unchanged", "Brent up 0.8% since the open"]],
    ["agv", ["9 of 12 moving parts to assembly", "Robot 3 charging, back at 09:10", "11 of 12 moving parts to assembly"]],
    ["power", ["4.1 MW, 22% from solar", "4.3 MW, 24% from solar", "Peak tariff from 17:00; nothing planned past it"]],
    ["qa", ["Cells 1–6 within spec", "Cell 2: one drum rejected for a short shot", "Cells 1–6 within spec, 1,940 drums today"]],
    ["freight", ["Holding four Khor Fakkan slots", "Gebze gate queue: 14 trucks", "Holding four Khor Fakkan slots"]]
  ];
  var amb = 0;
  setInterval(function () {
    if (document.hidden || $("run-stack").classList.contains("is-held")) return;
    var pick = AMB[amb % AMB.length], a = A[pick[0]]; amb++;
    if (a.paused || a.st !== "work" || a.prog != null) return;
    var opts = pick[1].filter(function (t) { return t !== a.now; });
    set(a.id, null, opts[Math.floor(rnd() * opts.length)]);
  }, 3300);

  // a new width moves the tiles: the faint traces would point at old places, so they go
  window.addEventListener("resize", function () { TRACES.forEach(function (g) { g.remove(); }); TRACES = []; });
  new MutationObserver(function () { setTimeout(function () { TRACES.forEach(function (g) { g.remove(); }); TRACES = []; }, 400); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  drawStack(); drawTrialFrame(); readout({ label: "—", set: "—", shots: [], cycle: "—" }); drawDeal(); count();
  story();
  $("run-again").addEventListener("click", function () { location.hash = "work"; location.reload(); });
})();
