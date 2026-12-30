/* Governance (govern.html), Platform phase 3, in the house style. 1 Roles: a card per role (roles.js), the chosen one
   lifted, its panel beneath with what it sees and does, its markings, what's masked for it page by page, and the button
   that views the platform as that person; 2 Markings, where each starts and who holds it; 3 What Agents May Do, each
   acting agent's level in each system (None, Read, Draft, Write) and its own spending limit, as sliding tracks; 4 the
   audit log, filtered by who acted. Permission changes persist in localStorage (daybreak.govern) and are logged. */
(function () {
  var R = window.Roles, W = window.World, SY = window.Systems, $ = function (s, r) { return (r || document).querySelector(s); };
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "daybreak.govern", st = { role: R.get().id, agent: "booking", filter: "all", perm: {}, limit: {}, log: [] };
  try { var sv = JSON.parse(localStorage.getItem(KEY) || "{}"); st.perm = sv.perm || {}; st.limit = sv.limit || {}; st.log = sv.log || []; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ perm: st.perm, limit: st.limit, log: st.log })); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var mins = 9 * 60 + 5; // the log's clock carries on from the last thing logged, on this page or the desk
  try { st.log.concat(JSON.parse(localStorage.getItem("daybreak.writes") || "[]").map(function (w) { return [w.t]; })).forEach(function (l) { var p = l[0].split(":"); mins = Math.max(mins, +p[0] * 60 + +p[1]); }); } catch (e) {}
  function now() { mins += 1; return ("0" + Math.floor(mins / 60)).slice(-2) + ":" + ("0" + (mins % 60)).slice(-2); }
  function initials(n) { return n.replace(/[’']/g, "").split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase(); }
  var PCOL = ["#161412", "#db3324", "#2f7a52", "#a16207", "#7a1f2b", "#5b7f3a", "#c2410c", "#6a655e"];
  function avatar(name) {
    var a = W.get(W.agentId(name)), p = W.PEOPLE.map(function (x) { return x.name; }).indexOf(name);
    var c = name === "Totality" ? "#db3324" : a ? a.color : PCOL[Math.max(0, p) % PCOL.length];
    return '<i class="av" style="background:' + c + '" aria-hidden="true">' + (name === "You" ? "Y" : initials(name)) + "</i>";
  }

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
      return '<button type="button" role="radio" aria-checked="' + (o[0] === val) + '" data-v="' + o[0] + '" data-act>' + o[1] + "</button>";
    }).join("");
    host.classList.add("sg"); host.setAttribute("role", "radiogroup"); if (label) host.setAttribute("aria-label", label);
    var place = function (instant) {
      var b = host.querySelector('[aria-checked="true"]'), t = host.firstChild; if (!b || !b.offsetWidth) return;
      if (instant) t.style.transition = "none";
      t.style.width = b.offsetWidth + "px"; t.style.transform = "translateX(" + b.offsetLeft + "px)";
      if (instant) { t.offsetWidth; t.style.transition = ""; }
    };
    place(true); requestAnimationFrame(function () { place(true); });
    host.onclick = function (e) { var b = e.target.closest("button"); if (!b || b.disabled || b.getAttribute("aria-checked") === "true") return; host.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", x === b); }); place(); onPick(b.dataset.v); };
    host._place = place;
  }
  window.addEventListener("resize", function () { document.querySelectorAll(".sg").forEach(function (h) { h._place && h._place(true); }); });

  // ---------- data: what's masked for each marking, page by page; the acting agents' permissions ----------
  var MASKED = {
    commercial: [["The desk", "Prices and terms in the Singapore resin order and its SAP draft"], ["The explorer", "Prices, premiums, and contract terms in each object’s facts"], ["The options memo", "Supplier offers in the re-sourcing option"]],
    finance: [["The daily brief", "The $38.0M expected loss, the $343M bad case, and the $13.0M left after the decisions"], ["The explorer", "Every object’s expected loss and what rides on it"], ["Workflows", "Money expected to land on each directive"]],
    personnel: [["Workflows", "Who Has Room: each person’s hours, leave, and certifications"], ["The explorer", "Facts read from Workday"]]
  };
  var LEVELS = [["none", "None"], ["read", "Read"], ["draft", "Draft"], ["write", "Write"]];
  var LIMITS = [["0", "$0"], ["1", "$1k"], ["10", "$10k"], ["50", "$50k"]];
  var AG = [
    { id: "booking", name: "Booking agent", job: "Holds and books berth slots and sailings for the GCC lanes.", lim: "50",
      sys: [["tms", "write", "Holds slots on option and drafts bookings"], ["sap", "read", "Reads orders waiting to ship"], ["ais", "read", "Reads where our ships are"], ["mail", "draft", "Drafts notes to carriers"]] },
    { id: "buyer", name: "Resin buyer", job: "Negotiates resin spot buys within the brief you set.", lim: "0",
      sys: [["sap", "draft", "Drafts purchase orders and edits drafts"], ["fin", "read", "Reads the quarter’s resin allowance"], ["mail", "draft", "Drafts offers and counters to suppliers"]] },
    { id: "planner", name: "Stock planner", job: "Keeps the supply plan current as forecasts change.", lim: "0",
      sys: [["kin", "write", "Creates planning scenarios; the live plan is never touched"], ["sap", "read", "Reads stock by plant"], ["mes", "read", "Reads line schedules"]] },
    { id: "letters", name: "Customer letters", job: "Keeps key accounts told about delivery risk.", lim: "1",
      sys: [["sf", "write", "Sets delivery-risk flags on accounts"], ["mail", "draft", "Drafts letters for the account owner to send"]] },
    { id: "cover", name: "Cover broker", job: "Gathers war-risk and cargo insurance quotes.", lim: "0",
      sys: [["lloyds", "read", "Reads premiums and listed areas"], ["fin", "read", "Reads the insurance budget"], ["mail", "draft", "Drafts requests to brokers"]] },
    { id: "rebook", name: "Feeder rebooking", job: "Moves boxes off feeders that could be sanctioned.", lim: "10",
      sys: [["tms", "write", "Rebooks boxes onto approved feeders"], ["ais", "read", "Reads feeder positions"]] }
  ];
  AG.forEach(function (a) { a.sys.forEach(function (s) { var k = a.id + ":" + s[0]; if (st.perm[k]) s[1] = st.perm[k]; }); if (st.limit[a.id] != null) a.lim = st.limit[a.id]; });
  var MEANS = { none: "Can’t see this system.", read: "Can see it but changes nothing.", draft: "Prepares changes that wait for a person to approve.", write: "Changes it on its own within its limit; each change is logged and can be undone." };

  // ---------- the audit log: today's writes, decisions, and reads, plus what's done on this page ----------
  var BASE = [
    ["02:14", "Booking agent", "agent", "Held four Khor Fakkan slots on option", "Oracle Transportation", "", "connect.html#writes"],
    ["03:10", "Strait traffic", "agent", "Flagged the missed satellite pass near Bandar Abbas", "Spire Maritime AIS", "", "connect.html#attention"],
    ["06:00", "Totality", "agent", "Updated the Hormuz chance to 27%", "Daily brief", "", "briefing.html"],
    ["06:00", "Totality", "agent", "Estimated the $38.0M expected loss", "Daily brief", "finance", "briefing.html#bottom"],
    ["06:12", "You", "person", "Opened the daily brief", "Daily brief", "", "briefing.html"],
    ["06:45", "Stock planner", "agent", "Created the planning scenario “Hormuz, 3 weeks”", "Kinaxis RapidResponse", "", "connect.html#writes"],
    ["07:30", "Resin buyer", "agent", "Drafted PO 4500018842 from the supplier’s first quote", "SAP S/4HANA", "commercial", "desk.html?task=po"],
    ["07:52", "Aylin Demir", "person", "Approved brief v3 for the resin buyer", "Agents", "commercial", "agents.html"],
    ["08:05", "Customer letters", "agent", "Raised Al Noor Hypermarkets’ delivery risk to High", "Salesforce", "", "connect.html#writes"],
    ["08:20", "Booking agent", "agent", "Drafted bookings for four sailings to Khor Fakkan", "Oracle Transportation", "", "desk.html?task=divert"],
    ["08:41", "Farah Saleh", "person", "Marked the Khor Fakkan gate shift received", "Workflows", "personnel", "team.html"]
  ];
  function rows() {
    var r = BASE.slice();
    try { JSON.parse(localStorage.getItem("daybreak.writes") || "[]").forEach(function (w) { r.push([w.t, "You", "person", "Wrote the agreed terms to " + w.rec, SY.get(w.sys).name, "commercial", w.link]); }); } catch (e) {}
    st.log.forEach(function (l) { r.push(l); });
    return r.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }).reverse();
  }
  function log(what, mark) { st.log.push([now(), "You", "person", what, "Governance", mark || "", "govern.html"]); save(); drawLog(true); drawFigs(true); }

  // ---------- head figures ----------
  function drawFigs(count) {
    var prev = [].map.call(document.querySelectorAll("#figs dd"), function (d) { return d.textContent; });
    var writers = AG.filter(function (a) { return a.sys.some(function (s) { return s[1] === "write"; }); }).length;
    $("#figs").innerHTML = [["People with access", W.PEOPLE.length + 1], ["Markings", Object.keys(R.MARKS).length], ["Agents that may write", writers + " of " + AG.length], ["Actions logged today", rows().length]].map(function (f) {
      return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>";
    }).join("");
    if (count) document.querySelectorAll("#figs dd").forEach(function (d, i) { if (d.textContent !== prev[i] && window.CountFrom) CountFrom(d, prev[i]); });
  }

  // ---------- 1. roles ----------
  function drawCards() {
    var cur = R.get().id;
    $("#rcards").innerHTML = R.ROLES.map(function (r) {
      var on = r.id === st.role;
      return '<button type="button" role="radio" class="grc' + (on ? " is-on" : "") + '" aria-checked="' + on + '" data-id="' + r.id + '">' +
        '<span class="grc__top">' + avatar(r.who === "Board observer" ? "Board" : r.who) + (r.id === cur ? '<span class="pill pill--red">Viewing now</span>' : "") + "</span>" +
        '<span class="grc__n">' + r.who + '</span><span class="grc__t">' + r.title + '</span><span class="grc__l">' + (r.act ? "Signs up to " + r.limit : "Reads only") + "</span></button>";
    }).join("");
  }
  function drawRole(soft) {
    var r = R.ROLES.filter(function (x) { return x.id === st.role; })[0], el = $("#rpanel"), cur = R.get().id;
    var render = function () {
      var hidden = Object.keys(R.MARKS).filter(function (m) { return r.marks.indexOf(m) < 0; });
      el.innerHTML = '<div class="gr__h"><div><h3 class="ci__t">' + r.who + (r.id === "you" ? "" : ", " + r.title) + '</h3><p class="ci__p">' + r.sees + " " + r.does + "</p></div>" +
        (r.id === cur ? (r.id === "you" ? "" : '<button type="button" class="btn-q" data-view="you">Back to your view</button>') : '<button type="button" class="btn btn--primary btn--sm" data-view="' + r.id + '">' + (r.id === "you" ? "Back to your view" : "View as " + r.who.split(" ")[0]) + "</button>") + "</div>" +
        '<div class="gr__cols"><div><h4>Cleared For</h4><ul class="gr__m">' + Object.keys(R.MARKS).map(function (m) {
          var has = r.marks.indexOf(m) >= 0;
          return "<li>" + (has ? '<span class="pill pill--green">Cleared</span>' : '<span class="pill">Masked</span>') + "<b>" + R.MARKS[m].name + "</b><span>" + R.MARKS[m].what + "</span></li>";
        }).join("") + "</ul><p class=\"gr__act\">" + (r.act ? "May act: buttons that sign, approve, or change something work for " + (r.id === "you" ? "you" : r.who.split(" ")[0]) + "." : "Reads only: every button that acts is off.") + "</p></div>" +
        "<div><h4>What’s Masked</h4>" + (hidden.length ? '<ul class="gr__x">' + hidden.map(function (m) { return MASKED[m].map(function (x) { return "<li><b>" + x[0] + "</b><span>" + x[1] + "</span></li>"; }).join(""); }).join("") + "</ul>" : '<p class="ci__p">Nothing. Every figure shows.</p>') + "</div></div>";
      R.mask(el);
    };
    if (soft) swap(el, render); else render();
  }
  $("#rcards").addEventListener("click", function (e) {
    var b = e.target.closest(".grc"); if (!b || b.dataset.id === st.role) return;
    st.role = b.dataset.id;
    $("#rcards").querySelectorAll(".grc").forEach(function (x) { var on = x.dataset.id === st.role; x.classList.toggle("is-on", on); x.setAttribute("aria-checked", on); });
    drawRole(true);
  });
  $("#rpanel").addEventListener("click", function (e) {
    var b = e.target.closest("[data-view]"); if (!b) return;
    var r = R.ROLES.filter(function (x) { return x.id === b.dataset.view; })[0];
    if (r.id !== "you") log("Viewed Penumbra as " + r.who + ", " + r.title.toLowerCase());
    R.set(r.id);
  });
  document.addEventListener("viewas", function () { drawCards(); drawRole(true); drawAgent(false); });

  // ---------- 2. markings ----------
  function drawMarks() {
    $("#mtable").innerHTML = "<thead><tr><th>Marking</th><th>What it covers</th><th>Where it starts</th><th>Who’s cleared</th></tr></thead><tbody>" +
      Object.keys(R.MARKS).map(function (m) {
        var M = R.MARKS[m], who = R.ROLES.filter(function (r) { return r.marks.indexOf(m) >= 0; });
        return "<tr><th>" + M.name + "</th><td>" + M.what + "</td><td>" + M.from + '</td><td><span class="gm__who">' + who.map(function (r) { return '<span title="' + esc(r.who + ", " + r.title) + '">' + avatar(r.who === "Board observer" ? "Board" : r.who) + "</span>"; }).join("") + "</span></td></tr>";
      }).join("") + "</tbody>";
  }

  // ---------- 3. agent permissions ----------
  function summary(a) {
    var w = a.sys.filter(function (s) { return s[1] === "write"; }).length, d = a.sys.filter(function (s) { return s[1] === "draft"; }).length;
    return w ? "Writes in " + w + (w > 1 ? " systems" : " system") : d ? "Drafts only" : "Reads only";
  }
  function drawAgents() {
    $("#alist").innerHTML = AG.map(function (a) {
      var on = a.id === st.agent;
      return '<li><button type="button" class="csr' + (on ? " is-on" : "") + '" data-id="' + a.id + '" aria-pressed="' + on + '">' +
        '<span class="gal">' + avatar(a.name) + '<span class="csr__m"><b>' + a.name + "</b><small>" + summary(a) + "</small></span></span>" +
        '<span class="csr__r"><small>' + (a.lim === "0" ? "Spends nothing" : "Up to " + LIMITS.filter(function (l) { return l[0] === a.lim; })[0][1]) + "</small></span></button></li>";
    }).join("");
  }
  function drawAgent(soft) {
    var a = AG.filter(function (x) { return x.id === st.agent; })[0], el = $("#apanel");
    var render = function () {
      el.innerHTML = '<p class="ci__k">' + avatar(a.name) + " " + summary(a) + '</p><h3 class="ci__t">' + a.name + '</h3><p class="ci__p">' + a.job + "</p>" +
        '<div class="gp">' + a.sys.map(function (s, k) {
          return '<div class="gp__r"><div class="gp__m"><b>' + SY.get(s[0]).name + "</b><small>" + s[2] + '</small><small class="gp__means" data-means="' + k + '">' + MEANS[s[1]] + '</small></div><div class="gp__c" data-k="' + k + '"></div></div>';
        }).join("") +
        '<div class="gp__r"><div class="gp__m"><b>Spends on its own</b><small>The most one action may cost without a person’s approval. Signing and paying always wait for a person.</small></div><div class="gp__c" data-lim></div></div></div>';
      a.sys.forEach(function (s, k) {
        seg($('[data-k="' + k + '"]', el), LEVELS, s[1], function (v) {
          s[1] = v; st.perm[a.id + ":" + s[0]] = v; save();
          var m = $('[data-means="' + k + '"]', el); m.textContent = MEANS[v];
          log("Set " + a.name + " to " + v + " in " + SY.get(s[0]).name); drawAgents(); drawFigs(true);
          $(".ci__k", el).innerHTML = avatar(a.name) + " " + summary(a);
        }, SY.get(s[0]).name);
      });
      seg($("[data-lim]", el), LIMITS, a.lim, function (v) {
        a.lim = v; st.limit[a.id] = v; save();
        log("Set " + a.name + "’s spending limit to " + LIMITS.filter(function (l) { return l[0] === v; })[0][1], "finance"); drawAgents();
      }, "Spending limit");
      R.mask(el);
    };
    if (soft) swap(el, render); else render();
  }
  $("#alist").addEventListener("click", function (e) {
    var b = e.target.closest(".csr"); if (!b || b.dataset.id === st.agent) return;
    st.agent = b.dataset.id;
    $("#alist").querySelectorAll(".csr").forEach(function (x) { var on = x.dataset.id === st.agent; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on); });
    drawAgent(true);
  });

  // ---------- 4. audit log ----------
  function drawLog(soft) {
    var el = $("#llist");
    var render = function () {
      el.innerHTML = rows().filter(function (r) { return st.filter === "all" || r[2] === st.filter || (st.filter === "gov" && r[4] === "Governance"); }).map(function (r) {
        return '<tr class="glr"><td class="cwr__t">' + r[0] + '</td><td><span class="glw">' + avatar(r[1] === "Totality" ? "Totality" : r[1]) + r[1] + "</span></td><td>" +
          (r[6] ? '<a href="' + r[6] + '">' + esc(r[3]) + "</a>" : esc(r[3])) + "</td><td>" + esc(r[4]) + "</td><td>" + (r[5] ? '<span class="pill">' + R.MARKS[r[5]].name + "</span>" : "") + "</td></tr>";
      }).join("");
    };
    if (soft) swap(el.closest(".cw"), render); else render();
  }
  seg($("#lfilter"), [["all", "All"], ["person", "People"], ["agent", "Agents"], ["gov", "This page"]], st.filter, function (v) { st.filter = v; drawLog(true); }, "Filter the log");
  $("#lfilter").querySelectorAll("button").forEach(function (b) { b.removeAttribute("data-act"); });

  window.GovLog = log; // the standing rules (rules.js) log their changes here
  drawFigs(); drawCards(); drawRole(); drawMarks(); drawAgents(); drawAgent(); drawLog();
  if (window.CountIn) CountIn("#figs dd");
  if (window.Work) Work.arrive({});
})();
