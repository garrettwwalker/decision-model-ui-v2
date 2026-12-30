/* Rollout (rollout.html), Platform phase 4, in the house style. 1 The Six Weeks: a track of weeks (done, now, ahead),
   the chosen week's panel with what it delivers, what it must prove (each check's status, linking to where it's
   checked), and who signs it off; 2 Track Record: every resolved question with Totality's chance a week before, the
   planners' call, and what happened, a calibration chart, and selecting a row says what the forecast changed;
   3 Decisions Carried So Far: cost, expected value, and value so far. Penumbra's take on deployment: each week is judged
   by forecasts and decisions, not by datasets connected. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var NOW = 3; // week 4 (index 3)

  var WEEKS = [
    { n: 1, name: "Connect", dates: "Sep 14 to 18",
      lead: "Read-only links to Halvorsen’s systems, and the first model of the network: 214 sites, suppliers, routes, ports, products, and customers, checked by the planners who run them.",
      gives: [["Read-only links", "SAP S/4HANA, Kinaxis, Siemens Opcenter, Spire AIS, and Lloyd’s List"], ["The network", "Every object in the explorer, with the system each fact comes from"], ["Owners", "A named owner at Halvorsen for every system"]],
      prove: [["Stock figures match SAP for every plant within 2%", "done", "explore.html?o=gebze"], ["Each planner has checked their part of the network", "done", "explore.html"]],
      sign: "Tomas Varga, VP Logistics" },
    { n: 2, name: "First Questions", dates: "Sep 21 to 25",
      lead: "The four questions that matter most to Halvorsen this quarter, forecast daily, and the morning brief to the COO.",
      gives: [["Questions", "Hormuz, the Red Sea, a Gebze strike, and feeder sanctions"], ["The daily brief", "At 06:00 GST, with the losses each question could bring"], ["Traces", "Every figure on the brief opens to where it came from"]],
      prove: [["The brief read five mornings running", "done", "briefing.html"], ["Every figure on the brief traces to a source", "done", "connect.html#trace"]],
      sign: "You" },
    { n: 3, name: "Agents Report", dates: "Sep 28 to Oct 2",
      lead: "Sixteen information agents watching ships, notices, suppliers, unions, and the press, each reporting into Totality’s forecasts.",
      gives: [["Information agents", "16 live, from strait traffic to union channels"], ["Health checks", "Every source watched for late or conflicting data"], ["Alerts", "Problems flagged on the systems page"]],
      prove: [["No source late more than six hours without a flag", "done", "connect.html#attention"], ["Agents’ reports moved a forecast that later resolved", "done", "#record"]],
      sign: "Tomas Varga, VP Logistics" },
    { n: 4, name: "Agents Draft", dates: "Oct 5 to 9",
      lead: "Agents that act start drafting changes in SAP, Oracle Transportation, and Salesforce. Nothing takes effect until a person approves it on the desk.",
      gives: [["Write-back to drafts", "Purchase orders, bookings, and account flags"], ["The desk", "Decisions worked through with the agents, then written back"], ["Roles and markings", "Who sees what, and what each agent may do"]],
      prove: [["Three drafts approved and written back end to end", "doing", "desk.html", "1 of 3"], ["Markings checked by Halvorsen’s legal team", "done", "govern.html#marks"], ["Kinaxis and SAP agree on stock at every site", "fail", "connect.html#attention", "Dubai DC differs"]],
      sign: "You and Aylin Demir, VP Procurement" },
    { n: 5, name: "Managers’ Workflows", dates: "Oct 12 to 16",
      lead: "The managers who carry decisions out get their plans: Farah at the ports, Elif at Gebze, and Layla with the GCC accounts.",
      gives: [["Workflows", "Each manager’s week, with the chance each task lands on time"], ["Handoffs", "What each team waits on from the others"], ["Roll-ups", "What each manager’s boss sees"]],
      prove: [["Each manager uses their plan daily for a week", "todo", "team.html"], ["Eight in ten handoffs arrive when forecast", "todo", "team.html#across"]],
      sign: "Tomas Varga and Murat Kaya, plant director at Gebze" },
    { n: 6, name: "Agents Act Within Limits", dates: "Oct 19 to 23",
      lead: "Writes go live for three agents within the limits set on the access page, every change logged and reversible, and the audit committee reviews the controls.",
      gives: [["Writes", "The booking agent, customer letters, and feeder rebooking"], ["Automations", "Standing rules, each with an owner"], ["Board report", "The track record and decisions carried"]],
      prove: [["Undo tested on every kind of write", "todo", "connect.html#writes"], ["Each standing rule replayed and signed off by its owner", "todo", "govern.html#rules-sec"], ["The audit committee signs off on the controls", "todo", "govern.html"]],
      sign: "You and the audit committee" }
  ];
  var STAT = { done: ["Done", "pill--green"], doing: ["Under way", "pill--amber"], fail: ["Failing", "pill--red"], todo: ["Ahead", ""] };

  // resolved questions: [question, Totality a week before, planners' call, happened, resolved, what the forecast changed]
  var RES = [
    ["Will the Houthis attack a commercial ship in the Red Sea by October 1?", 0.72, 0.5, true, "Sep 27", "Six sailings moved round the Cape two days before the attack."],
    ["Will the Iran sanctions talks collapse by September 30?", 0.64, 0.3, true, "Sep 29", "Raised the Hormuz forecast a day early and brought the resin decision forward."],
    ["Will a Western-flagged ship be boarded near Hormuz by October 1?", 0.41, 0.15, true, "Sep 30", "Prompted the war-risk quote now waiting on the brief."],
    ["Will Straits Polymer raise its resin quote by October 5?", 0.66, 0.6, true, "Oct 5", "The resin buyer’s brief allowed for it, so the counter-offer came the same morning."],
    ["Will the war-risk premium on a Gulf call pass 0.4% by October 5?", 0.55, 0.35, true, "Oct 2", "Insurance budget moved before the rise."],
    ["Will MSC suspend Jebel Ali calls by October 5?", 0.47, 0.2, true, "Oct 5", "Khor Fakkan slots were held on option at 02:14."],
    ["Will Gebze’s union call a strike vote by October 1?", 0.58, 0.7, true, "Sep 30", "Kept the strike question on the brief; the vote is on October 20."],
    ["Will Jebel Ali dwell time pass four days by October 2?", 0.22, 0.4, false, "Oct 2", "No extra trucks were booked, saving $0.3M."],
    ["Will Brent close above $90 on any day before October 2?", 0.35, 0.45, false, "Oct 2", "Held off on the fuel hedge."],
    ["Will the EU list new Iranian shipping firms by September 30?", 0.3, 0.2, false, "Sep 30", "Feeder checks stayed weekly rather than daily."],
    ["Will Kinaxis show the Dubai DC below seven days of stock by October 3?", 0.18, 0.25, false, "Oct 3", "No emergency transfer from Dammam."],
    ["Will a cyclone close Salalah port before October 3?", 0.08, 0.1, false, "Oct 3", "No change."]
  ];
  function brier(p, y) { return (p - (y ? 1 : 0)) * (p - (y ? 1 : 0)); }
  var closer = RES.filter(function (r) { return brier(r[1], r[3]) < brier(r[2], r[3]); }).length;

  // decisions carried: [decided, decision, cost, expected, so far, status, link]
  var DEC = [
    ["Sep 25", "Move six Red Sea sailings round the Cape", 0.9, 2.6, 3.1, "Paid off", "explore.html?o=redsea"],
    ["Sep 30", "Raise Gebze’s resin stock from 8 to 11 days", 0.4, 1.8, 0.5, "Riding on Hormuz", "explore.html?o=gebze"],
    ["Oct 2", "Hold off on the fuel hedge", 0, 0.6, 0.6, "Paid off", "explore.html?o=bunker"],
    ["Oct 2", "Skip extra trucks at Jebel Ali", 0, 0.3, 0.3, "Paid off", "explore.html?o=jebelali"],
    ["Oct 6", "Hold four Khor Fakkan slots on option", 0.01, 1.1, 0, "Under way", "connect.html#writes"]
  ];
  function desk() { try { return JSON.parse(localStorage.getItem("daybreak.desk") || "{}"); } catch (e) { return {}; } }
  (function () { // the resin order joins the list once it's signed on the desk
    var t = (desk().t || {}).po;
    if (t && t.p && t.p.every(function (p) { return p.done; })) DEC.push(["Oct 6", "Sign the Singapore resin order", 0.84, 11.7 * 0.27, 0, "Under way", "desk.html?task=po"]);
    else DEC.push(["Waiting", "Sign the Singapore resin order", 0.84, 11.7 * 0.27, 0, "Waiting for you", "desk.html?task=po&from=rollout"]);
  })();
  function m(v) { return v === 0 ? "$0" : v < 0.1 ? "$" + Math.round(v * 1000) + "k" : "$" + v.toFixed(1) + "M"; }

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

  // ---------- head figures ----------
  var saved = DEC.reduce(function (a, d) { return a + d[4]; }, 0);
  $("#figs").innerHTML = [["Rollout", "Week 4 <small>of 6</small>"], ["Questions resolved", RES.length], ["Totality closer than the planners", closer + " <small>of " + RES.length + "</small>"], ["Protected so far", m(saved)]].map(function (f) {
    return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>";
  }).join("");

  // ---------- 1. the six weeks ----------
  var sel = NOW;
  function weekState(i) { return i < NOW ? "done" : i === NOW ? "now" : "ahead"; }
  $("#weeks").innerHTML = WEEKS.map(function (w, i) {
    var s = weekState(i);
    return '<button type="button" role="radio" class="rwk is-' + s + (i === sel ? " is-on" : "") + '" aria-checked="' + (i === sel) + '" data-i="' + i + '">' +
      '<span class="rwk__bar" aria-hidden="true"></span><span class="rwk__n">Week ' + w.n + (s === "now" ? ' <span class="pill pill--red">Now</span>' : s === "done" ? ' <span class="pill pill--green">Done</span>' : "") + "</span>" +
      '<span class="rwk__t">' + w.name + '</span><span class="rwk__d">' + w.dates + "</span></button>";
  }).join("");
  function drawWeek(soft) {
    var w = WEEKS[sel], el = $("#week");
    var render = function () {
      var ok = w.prove.filter(function (p) { return p[1] === "done"; }).length;
      el.innerHTML = '<div class="rw__h"><div><h3 class="ci__t">Week ' + w.n + ": " + w.name + '</h3><p class="ci__p">' + w.lead + "</p></div>" +
        '<p class="rw__sign">Signed off by<b>' + w.sign + "</b></p></div>" +
        '<div class="gr__cols"><div><h4>What It Delivers</h4><ul class="gr__x">' + w.gives.map(function (g) { return "<li><b>" + g[0] + "</b><span>" + g[1] + "</span></li>"; }).join("") + "</ul></div>" +
        "<div><h4>What It Must Prove <small>" + ok + " of " + w.prove.length + " met</small></h4><ul class=\"rw__p\">" + w.prove.map(function (p) {
          var S = STAT[p[1]];
          return '<li><a href="' + p[2] + '"><span class="pill ' + S[1] + '">' + S[0] + "</span><b>" + p[0] + "</b>" + (p[3] ? "<small>" + p[3] + "</small>" : "") + "</a></li>";
        }).join("") + "</ul></div></div>" +
        (sel === WEEKS.length - 1 ? '<p class="rw__after"><b>After week 6.</b> Pune and Dammam take on their own questions, and the Americas plants join in the first quarter.</p>' : "");
    };
    if (soft) swap(el, render); else render();
  }
  $("#weeks").addEventListener("click", function (e) {
    var b = e.target.closest(".rwk"); if (!b || +b.dataset.i === sel) return;
    sel = +b.dataset.i;
    $("#weeks").querySelectorAll(".rwk").forEach(function (x) { var on = +x.dataset.i === sel; x.classList.toggle("is-on", on); x.setAttribute("aria-checked", on); });
    drawWeek(true);
  });

  // ---------- 2. track record ----------
  function pc(p) { return Math.round(p * 100) + "%"; }
  (function cal() {
    var W = 320, H = 268, L = 40, B = 34, T = 16, R = 14, w = W - L - R, h = H - T - B;
    var bins = [[0, 0.25], [0.25, 0.5], [0.5, 0.75], [0.75, 1.01]];
    function pts(k) {
      return bins.map(function (b) {
        var in_ = RES.filter(function (r) { return r[k] >= b[0] && r[k] < b[1]; }); if (!in_.length) return null;
        var p = in_.reduce(function (a, r) { return a + r[k]; }, 0) / in_.length, y = in_.filter(function (r) { return r[3]; }).length / in_.length;
        return { p: p, y: y, n: in_.length, hit: in_.filter(function (r) { return r[3]; }).length };
      }).filter(Boolean);
    }
    var X = function (v) { return L + v * w; }, Y = function (v) { return T + (1 - v) * h; };
    var g = '<svg class="rt__svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Chance forecast against how often it happened, Totality against the planners">';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
      g += '<line class="rt__grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="rt__ax" x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + pc(v) + "</text>" +
        '<text class="rt__ax" x="' + X(v) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + pc(v) + "</text>";
    });
    g += '<line class="rt__diag" x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(1) + '" y2="' + Y(1) + '"/>';
    var pl = pts(2), tt = pts(1);
    g += '<polyline class="rt__pl" points="' + pl.map(function (d) { return X(d.p) + "," + Y(d.y); }).join(" ") + '"/>';
    pl.forEach(function (d) { g += '<circle class="rt__dpl" cx="' + X(d.p) + '" cy="' + Y(d.y) + '" r="' + (3 + d.n * 1.2) + '"><title>Planners said about ' + pc(d.p) + ": happened " + d.hit + " of " + d.n + "</title></circle>"; });
    g += '<polyline class="rt__tl" points="' + tt.map(function (d) { return X(d.p) + "," + Y(d.y); }).join(" ") + '"/>';
    tt.forEach(function (d) { g += '<circle class="rt__dt" cx="' + X(d.p) + '" cy="' + Y(d.y) + '" r="' + (3 + d.n * 1.2) + '"><title>Totality said about ' + pc(d.p) + ": happened " + d.hit + " of " + d.n + "</title></circle>"; });
    g += '<text class="rt__lab" x="' + (L + w / 2) + '" y="' + (H - 2) + '" text-anchor="middle">Chance given</text></svg>';
    $("#cal").innerHTML = g;
    var bt = RES.reduce(function (a, r) { return a + brier(r[1], r[3]); }, 0) / RES.length, bp = RES.reduce(function (a, r) { return a + brier(r[2], r[3]); }, 0) / RES.length;
    $("#calk").innerHTML = '<span class="rt__key"><i class="rt__kt"></i>Totality</span><span class="rt__key"><i class="rt__kp"></i>Planners</span>' +
      "<span>On the diagonal, things given 30% happened 30% of the time. Average miss: Totality " + bt.toFixed(2) + ", the planners " + bp.toFixed(2) + " (0 is perfect, 0.25 is a coin toss). Twelve questions are too few to judge calibration on their own.</span>";
  })();
  var rsel = 0;
  function drawRes() {
    $("#res").innerHTML = RES.map(function (r, i) {
      var tb = brier(r[1], r[3]) < brier(r[2], r[3]);
      return '<tr class="cwr' + (i === rsel ? " is-on" : "") + '" data-i="' + i + '" tabindex="0" aria-selected="' + (i === rsel) + '"><td>' + esc(r[0]) + "<small>Resolved " + r[4] + "</small></td>" +
        '<td class="rt__p' + (tb ? " is-best" : "") + '">' + pc(r[1]) + '</td><td class="rt__p' + (tb ? "" : " is-best") + '">' + pc(r[2]) + "</td><td>" + (r[3] ? '<span class="pill pill--red">Happened</span>' : '<span class="pill">Didn’t happen</span>') + "</td></tr>";
    }).join("");
    var r = RES[rsel];
    $("#resd").innerHTML = "<p><b>What the forecast changed.</b> " + esc(r[5]) + "</p>";
  }
  function pick(i) { rsel = i; drawRes(); }
  $("#res").addEventListener("click", function (e) { var t = e.target.closest(".cwr"); if (t) pick(+t.dataset.i); });
  $("#res").addEventListener("keydown", function (e) { var t = e.target.closest(".cwr"); if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(+t.dataset.i); $('#res .cwr[data-i="' + t.dataset.i + '"]').focus(); } });

  // ---------- 3. decisions carried ----------
  var SP = { "Paid off": "pill--green", "Riding on Hormuz": "pill--amber", "Under way": "", "Waiting for you": "pill--red" };
  $("#dec").innerHTML = DEC.map(function (d) {
    return '<tr><td class="cwr__t">' + d[0] + '</td><td><a href="' + d[6] + '">' + esc(d[1]) + "</a></td><td>" + m(d[2]) + "</td><td>" + m(d[3]) + '</td><td class="rv__so">' + m(d[4]) + '</td><td><span class="pill ' + SP[d[5]] + '">' + d[5] + "</span></td></tr>";
  }).join("");
  var sum = function (k) { return DEC.reduce(function (a, d) { return a + d[k]; }, 0); };
  $("#dect").innerHTML = '<tr><td></td><td>All decisions</td><td>' + m(sum(2)) + "</td><td>" + m(sum(3)) + '</td><td class="rv__so">' + m(sum(4)) + "</td><td></td></tr>";

  drawWeek(); drawRes();
  if (window.CountIn) CountIn("#figs dd");
  if (window.Reveal) Reveal(".rt__cal");
  if (window.Work) Work.arrive({});
})();
