/* Systems (connect.html): Halvorsen's systems as Penumbra reads and writes them, in the house style. 1 What Needs Attention:
   late or failing sources, each with what it touches and how Totality is handling it, and the fixes as radio rows with one
   button; 2 Connected Systems: the list beside the chosen system's page; 3 Written Back Today: every change in Halvorsen's
   systems, with Undo or the decision it waits on; 4 Trace a Figure, the trace drawer's tree inline. What's fixed and undone
   persists in localStorage (daybreak.connect). Data in systems.js; traces in trace.js. */
(function () {
  var S = window.Systems, $ = function (s, r) { return (r || document).querySelector(s); };
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HEALTH = { ok: ["Fresh", "pill--green"], late: ["Late", "pill--amber"], fail: ["Check failed", "pill--red"] };
  var KEY = "daybreak.connect", st = { fixed: {}, undone: {}, issue: null, sys: "sap", write: null, fix: {}, trace: "hormuz-p" };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || "{}"); st.fixed = saved.fixed || {}; st.undone = saved.undone || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ fixed: st.fixed, undone: st.undone })); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function health(sys) { var i = S.ISSUES.filter(function (x) { return x.sys === sys.id; })[0]; return i && st.fixed[i.id] ? "ok" : sys.health; }
  function pill(h) { return '<span class="pill ' + HEALTH[h][1] + '">' + HEALTH[h][0] + "</span>"; }
  function link(r) { return r[1].indexOf("trace:") === 0 ? '<button type="button" class="tr__fl" data-trace="' + r[1].slice(6) + '">' + esc(r[0]) + "</button>" : '<a class="tr__fl" href="' + r[1] + '">' + esc(r[0]) + "</a>"; }
  var open = function () { return S.ISSUES.filter(function (i) { return !st.fixed[i.id]; }); };

  function swap(el, render) {
    if (REDUCE || el.offsetParent === null) { render(); return; }
    if (el._sw) { clearTimeout(el._sw); el._sw = null; render(); return; }
    var h0 = el.offsetHeight;
    el.style.transition = "opacity 0.14s ease"; el.style.opacity = "0";
    el._sw = setTimeout(function () {
      el._sw = null; render();
      el.style.transition = "none"; el.style.height = ""; var h1 = el.offsetHeight;
      el.style.height = h0 + "px"; el.style.overflow = "clip"; el.offsetHeight;
      el.style.transition = "height 0.38s cubic-bezier(.3,.7,.3,1), opacity 0.28s ease";
      el.style.height = h1 + "px"; el.style.opacity = "1";
      clearTimeout(el._gr); el._gr = setTimeout(function () { el.style.transition = el.style.height = el.style.overflow = el.style.opacity = ""; }, 400);
    }, 140);
  }
  function seg(host, opts, val, onPick, label) {
    host.innerHTML = '<span class="sg__thumb" aria-hidden="true"></span>' + opts.map(function (o) {
      return '<button type="button" role="radio" aria-checked="' + (o[0] === val) + '" data-v="' + o[0] + '">' + o[1] + "</button>";
    }).join("");
    host.classList.add("sg"); host.setAttribute("role", "radiogroup"); if (label) host.setAttribute("aria-label", label);
    var place = function (instant) {
      var b = host.querySelector('[aria-checked="true"]'), t = host.firstChild; if (!b) return;
      if (instant) t.style.transition = "none";
      t.style.width = b.offsetWidth + "px"; t.style.transform = "translateX(" + b.offsetLeft + "px)";
      if (instant) { t.offsetWidth; t.style.transition = ""; }
    };
    place(true); requestAnimationFrame(function () { place(true); });
    host.onclick = function (e) { var b = e.target.closest("button"); if (!b) return; host.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", x === b); }); place(); onPick(b.dataset.v); };
    host._place = place;
  }
  window.addEventListener("resize", function () { document.querySelectorAll(".sg").forEach(function (h) { h._place && h._place(true); }); });

  // ---------- head figures ----------
  function drawFigs(count) {
    var waiting = S.WRITES.filter(function (w) { return w.status === "Draft" && !w.replaced && !st.undone[w.t + w.rec]; }).length;
    var done = S.WRITES.filter(function (w) { return !st.undone[w.t + w.rec]; }).length;
    var prev = [].map.call(document.querySelectorAll("#figs dd"), function (d) { return d.textContent; });
    $("#figs").innerHTML = [["Systems connected", S.SYSTEMS.length], ["Need attention", open().length], ["Records read today", "3.1M"],
      ["Changes written back today", done + (waiting ? '<small>' + waiting + " waiting for you</small>" : "")]].map(function (f) {
      return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>";
    }).join("");
    if (count) document.querySelectorAll("#figs dd").forEach(function (d, i) { window.CountFrom && CountFrom(d, prev[i]); });
    var n = open().length, c = $("#a-count"); c.textContent = n || ""; c.hidden = !n;
  }

  // ---------- 1. what needs attention ----------
  function drawIssues() {
    var list = S.ISSUES.slice().sort(function (a, b) { return (st.fixed[a.id] ? 1 : 0) - (st.fixed[b.id] ? 1 : 0); });
    if (!st.issue || !S.ISSUES.some(function (i) { return i.id === st.issue; })) st.issue = list[0].id;
    $("#issues").innerHTML = list.map(function (i) {
      var fixed = st.fixed[i.id];
      return '<li><button type="button" class="cir' + (i.id === st.issue ? " is-on" : "") + (fixed ? " is-fixed" : "") + '" data-id="' + i.id + '" aria-pressed="' + (i.id === st.issue) + '">' +
        '<span class="cir__top">' + (fixed ? '<span class="pill pill--green">Fixed</span>' : pill(i.health)) + '<span class="cir__s">' + esc(S.get(i.sys).name) + ", since " + i.since + "</span></span>" +
        '<span class="cir__t">' + esc(i.title) + "</span></button></li>";
    }).join("");
    drawIssue(false);
  }
  function drawIssue(soft) {
    var i = S.ISSUES.filter(function (x) { return x.id === st.issue; })[0], el = $("#issue");
    var render = function () {
      var fixed = st.fixed[i.id], pickN = st.fix[i.id] || 0;
      el.innerHTML = '<p class="ci__k">' + (fixed ? '<span class="pill pill--green">Fixed</span>' : pill(i.health)) + " " + esc(S.get(i.sys).name) + "</p>" +
        '<h3 class="ci__t">' + esc(i.title) + '</h3><p class="ci__p">' + esc(i.what) + "</p>" +
        '<p class="ci__h"><b>' + (fixed ? "Done." : "Totality’s handling.") + "</b> " + esc(fixed ? i.fixes[fixed - 1][0] + ". " + (i.id === "ais" ? "The transit count is current again and the Hormuz band is back to ±4%." : "Both systems now count 9 days, and the check passes.") : i.handling) + "</p>" +
        '<p class="ci__fk">What it touches</p><div class="ci__touch">' + i.touches.map(link).join("") + "</div>" +
        (fixed ? '<div class="ci__foot"><button type="button" class="btn-q" data-reopen>Reopen</button></div>' :
        '<p class="ci__fk">Ways to fix it</p><div class="ci__fixes" role="radiogroup" aria-label="Ways to fix it">' + i.fixes.map(function (f, n) {
          return '<button type="button" role="radio" class="cfx' + (n === pickN ? " is-on" : "") + '" aria-checked="' + (n === pickN) + '" data-n="' + n + '"><i class="cfx__r" aria-hidden="true"></i><span><b>' + esc(f[0]) + "</b><small>" + esc(f[1]) + "</small></span></button>";
        }).join("") + '</div><div class="ci__foot"><button type="button" class="btn btn--primary btn--sm" data-apply data-act>Make this change</button></div>');
    };
    if (soft) swap(el, render); else render();
  }
  $("#issues").addEventListener("click", function (e) {
    var b = e.target.closest(".cir"); if (!b || b.dataset.id === st.issue) return;
    st.issue = b.dataset.id;
    $("#issues").querySelectorAll(".cir").forEach(function (x) { var on = x.dataset.id === st.issue; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on); });
    drawIssue(true);
  });
  $("#issue").addEventListener("click", function (e) {
    var r = e.target.closest(".cfx");
    if (r) { st.fix[st.issue] = +r.dataset.n; $("#issue").querySelectorAll(".cfx").forEach(function (x) { var on = x === r; x.classList.toggle("is-on", on); x.setAttribute("aria-checked", on); }); return; }
    if (e.target.closest("[data-apply]")) { st.fixed[st.issue] = (st.fix[st.issue] || 0) + 1; save(); drawIssues(); drawIssue(true); drawFigs(true); drawSys(); drawSysD(false); $("#tree").innerHTML = Trace.html(st.trace); }
    if (e.target.closest("[data-reopen]")) { delete st.fixed[st.issue]; save(); drawIssues(); drawIssue(true); drawFigs(true); drawSys(); drawSysD(false); $("#tree").innerHTML = Trace.html(st.trace); }
  });

  // ---------- 2. connected systems ----------
  function drawSys() {
    $("#sys").innerHTML = S.SYSTEMS.map(function (s) {
      return '<li><button type="button" class="csr' + (s.id === st.sys ? " is-on" : "") + '" data-id="' + s.id + '" aria-pressed="' + (s.id === st.sys) + '">' +
        '<span class="csr__m"><b>' + esc(s.name) + "</b><small>" + esc(s.kind) + " · " + (s.dir === "Reads" ? "reads" : "reads and writes") + "</small></span>" +
        '<span class="csr__r">' + pill(health(s)) + "<small>" + esc(health(s) === "late" ? "Last " + s.last : s.last) + "</small></span></button></li>";
    }).join("");
  }
  function drawSysD(soft) {
    var s = S.get(st.sys), el = $("#sysd");
    var render = function () {
      var h = health(s);
      el.innerHTML = '<p class="ci__k">' + pill(h) + " " + esc(s.kind) + '</p><h3 class="ci__t">' + esc(s.name) + '</h3><p class="ci__p">' + esc(s.what) + ".</p>" +
        '<dl class="csd__f"><div><dt>Penumbra</dt><dd>' + esc(s.dir) + "</dd></div><div><dt>Refreshes</dt><dd>" + esc(s.every) + "</dd></div><div><dt>Last read</dt><dd>" + esc(s.last) + "</dd></div><div><dt>Records today</dt><dd>" + esc(s.records) + "</dd></div></dl>" +
        '<div class="csd__p"><h4>What Penumbra Reads</h4><table class="csd__t"><tbody>' + s.sets.map(function (d) { return "<tr><th>" + esc(d[0]) + "</th><td>" + esc(d[1]) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
        '<div class="csd__p"><h4>What It May Write</h4><p>' + esc(s.writes) + "</p></div>" +
        '<div class="csd__p"><h4>What Rides on It</h4><div class="ci__touch">' + s.rides.map(link).join("") + "</div></div>" +
        '<p class="csd__own">Owner at Halvorsen: ' + esc(s.owner) + "</p>";
    };
    if (soft) swap(el, render); else render();
  }
  $("#sys").addEventListener("click", function (e) {
    var b = e.target.closest(".csr"); if (!b || b.dataset.id === st.sys) return;
    st.sys = b.dataset.id;
    $("#sys").querySelectorAll(".csr").forEach(function (x) { var on = x.dataset.id === st.sys; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on); });
    drawSysD(true);
    if (innerWidth < 980) $("#sysd").scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" });
  });

  // ---------- 3. written back today ----------
  // writes made elsewhere on Penumbra (the desk logs them in daybreak.writes) join today's list in time order
  try {
    JSON.parse(localStorage.getItem("daybreak.writes") || "[]").forEach(function (w) {
      w.status = "Done"; w.mine = true;
      S.WRITES.forEach(function (x) { if (x.rec.indexOf(w.rec.replace(/^Purchase order /, "PO ")) === 0 && x.status === "Draft") x.replaced = w.t; });
      S.WRITES.push(w);
    });
    S.WRITES.sort(function (a, b) { return a.t < b.t ? -1 : 1; });
  } catch (e) {}
  function wkey(w) { return w.t + w.rec; }
  function statusPill(w) {
    if (st.undone[wkey(w)]) return '<span class="pill">Undone</span>';
    if (w.replaced) return '<span class="pill">Replaced ' + w.replaced + "</span>";
    if (w.status === "Draft") return '<span class="pill pill--red">Waiting for you</span>';
    return '<span class="pill pill--green">Done</span>';
  }
  function drawWrites() {
    $("#wlist").innerHTML = S.WRITES.map(function (w, n) {
      var k = wkey(w), on = st.write === n;
      return '<tr class="cwr' + (on ? " is-on" : "") + (st.undone[k] ? " is-undone" : "") + '" data-n="' + n + '" tabindex="0" aria-selected="' + on + '">' +
        '<td class="cwr__t">' + w.t + "</td><td><b>" + esc(S.get(w.sys).name) + "</b><small>" + esc(w.rec) + "</small></td><td>" + esc(w.change) + "</td><td>" + esc(w.by) + "<small>" + esc(w.ok) + "</small></td><td>" + statusPill(w) + "</td></tr>";
    }).join("");
    drawWFoot();
  }
  function drawWFoot() {
    var el = $("#wfoot"), w = S.WRITES[st.write];
    if (!w) { el.innerHTML = '<p>Select a change to undo it, or to open the decision it waits on.</p>'; return; }
    var k = wkey(w), undone = st.undone[k];
    if (w.replaced) { el.innerHTML = "<p><b>" + esc(w.rec) + ".</b> This first draft was replaced at " + w.replaced + " with the terms you agreed on your desk; SAP keeps it as the earlier version.</p>"; return; }
    if (w.mine) { el.innerHTML = "<p><b>" + esc(w.rec) + ".</b> Written from your desk. " + esc(w.undo) + '</p><a class="btn-q" href="' + w.link + '&from=systems">Open on your desk</a>'; return; }
    el.innerHTML = "<p><b>" + esc(w.rec) + ".</b> " + esc(undone ? "Undone. " + w.undo : w.status === "Draft" ? "Waits for your call. " + w.undo.replace(/^Deletes/, "Withdrawing it deletes") : w.undo.replace(/^/, "Undo: ")) + (w.protects && !undone ? " Part of a decision that protects $" + w.protects.toFixed(1) + "M." : "") + "</p>" +
      (undone ? '<button type="button" class="btn-q" data-redo>Put it back</button>' : w.status === "Draft" ? '<a class="btn btn--primary btn--sm" href="' + w.link + '&from=systems">Open the decision</a>' : '<button type="button" class="btn-q" data-undo data-act>Undo</button>');
  }
  $("#wlist").addEventListener("click", function (e) { var r = e.target.closest(".cwr"); if (!r) return; st.write = +r.dataset.n; drawWrites(); });
  $("#wlist").addEventListener("keydown", function (e) { var r = e.target.closest(".cwr"); if (r && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); st.write = +r.dataset.n; drawWrites(); $('#wlist .cwr[data-n="' + r.dataset.n + '"]').focus(); } });
  $("#wfoot").addEventListener("click", function (e) {
    var w = S.WRITES[st.write]; if (!w) return;
    if (e.target.closest("[data-undo]")) { st.undone[wkey(w)] = 1; save(); drawWrites(); drawFigs(true); window.DB && DB.toast && DB.toast("Undone in " + S.get(w.sys).name); }
    if (e.target.closest("[data-redo]")) { delete st.undone[wkey(w)]; save(); drawWrites(); drawFigs(true); }
  });

  // ---------- 4. trace a figure ----------
  var TRACES = [["hormuz-p", "The 27% chance"], ["loss-hormuz", "$38.0M expected loss"], ["protect", "$25.0M protected"], ["fact:gebze:0", "Gebze’s 11 days of resin"]];
  seg($("#tpick"), TRACES, st.trace, function (v) { st.trace = v; swap($("#tree"), function () { $("#tree").innerHTML = Trace.html(v); }); }, "Trace");
  $("#tree").innerHTML = Trace.html(st.trace);
  $("#tree").addEventListener("click", function (e) {
    var g = e.target.closest("[data-trace-go]"); if (!g) return;
    e.preventDefault(); var v = g.dataset.traceGo;
    if (TRACES.some(function (t) { return t[0] === v; })) { $("#tpick").querySelector('[data-v="' + v + '"]').click(); } else Trace.open(v);
  });

  drawFigs(); drawIssues(); drawSys(); drawSysD(); drawWrites();
  if (window.CountIn) CountIn("#figs dd");
  if (window.Work) Work.arrive({});
})();
