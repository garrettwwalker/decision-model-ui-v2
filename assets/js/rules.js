/* Standing rules (Platform phase 5), a section of the access page. Each rule is "when X, then Y": X can be a forecast
   crossing a level (what Penumbra adds: a rule can fire on a chance, not only on data), a source going late, a stock
   level, a price, or a listing. Each has an owner, whether it asks first or runs on its own within the agents' limits,
   its steps (each a draft or a write), and "If it had been on", the last 90 days replayed against its trigger: a chart
   with the level and where it would have fired, and a −/+ nudge on the level that replays it again. Rules switch on and
   off from the list. State persists in localStorage (daybreak.rules); changes go to the access page's log. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, host = $("#rules"); if (!host) return;
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // a daily series over the last 90 days (day 0 is July 9, day 89 is October 6) from [day, value] key points
  function series(keys, wob, seed) {
    var out = [], r = seed || 1;
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647 - 0.5; }
    for (var d = 0; d < 90; d++) {
      var k = 0; while (k < keys.length - 2 && keys[k + 1][0] <= d) k++;
      var a = keys[k], b = keys[k + 1], t = Math.max(0, Math.min(1, (d - a[0]) / Math.max(1, b[0] - a[0])));
      out.push(a[1] + (b[1] - a[1]) * t + (wob ? rnd() * wob : 0));
    }
    return out;
  }
  function spikes(base, at) { var s = []; for (var d = 0; d < 90; d++) s.push(base[d % base.length]); at.forEach(function (x) { s[x[0]] = x[1]; }); return s; }
  function dayName(d) { var t = new Date(2026, 6, 9 + d); return t.toLocaleString("en-US", { month: "short" }) + " " + t.getDate(); }

  var RULES = [
    { id: "hz35", name: "Hormuz chance above {}", on: true, owner: "You", ask: true, kind: "Forecast",
      when: "Totality’s chance the Strait of Hormuz closes passes", lvl: 35, step: 1, dir: 1, unit: "%", now: 27, min: 0, max: 50,
      s: series([[0, 9], [25, 12], [42, 15], [63, 17], [80, 19], [82, 24], [88, 24], [89, 27]], 1.2, 7),
      then: [["Draft the second resin order: 3,000 t below $1,260 a tonne", "Resin buyer", "Draft"], ["Hold four more Khor Fakkan slots on option", "Booking agent", "Write"], ["Tell Farah and Elif, with what changes in their plans", "Totality", "Write"]],
      fired: "Would have drafted the second resin order" },
    { id: "late6", name: "A source late more than {}", on: true, owner: "Tomas Varga", ask: false, kind: "Source",
      when: "Any connected source is late by more than", lvl: 6, step: 1, dir: 1, unit: " hours", now: 6, min: 0, max: 12,
      s: spikes([0.5, 1, 0.3, 2, 0.8, 1.4, 0.2], [[56, 7.5], [72, 5], [89, 6.5]]),
      then: [["Widen the bands on every forecast the source feeds and say so on the brief", "Totality", "Write"], ["Message the system’s owner at Halvorsen", "Totality", "Write"]],
      fired: "Would have widened the bands and messaged the owner", last: "Ran at 09:10 for Spire Maritime AIS" },
    { id: "dc7", name: "Dubai DC stock below {}", on: true, owner: "Layla Mansour", ask: true, kind: "Stock",
      when: "Stock at the Dubai distribution center falls below", lvl: 7, step: 0.5, dir: -1, unit: " days", now: 9, min: 4, max: 16,
      s: series([[0, 14], [40, 12.5], [63, 9.2], [65, 8.1], [70, 10], [89, 9]], 0.5, 3),
      then: [["Draft a transfer from the Dammam DC in Kinaxis", "Stock planner", "Draft"], ["Flag the five largest GCC accounts in Salesforce", "Customer letters", "Write"]],
      fired: "Would have drafted a transfer from Dammam" },
    { id: "wr06", name: "Gulf war-risk premium above {}", on: true, owner: "Hanne Sørli", ask: true, kind: "Price",
      when: "The war-risk premium on a Gulf call passes", lvl: 0.6, step: 0.05, dir: 1, unit: "%", now: 0.45, min: 0, max: 1,
      s: series([[0, 0.12], [40, 0.18], [70, 0.26], [83, 0.4], [89, 0.45]], 0.02, 5),
      then: [["Get three quotes for cover on the next quarter’s calls", "Cover broker", "Draft"], ["Draft the binder for Treasury to sign", "Cover broker", "Draft"]],
      fired: "Would have asked for three quotes" },
    { id: "ofac", name: "A feeder’s operator listed by OFAC", on: false, owner: "Farah Saleh", ask: false, kind: "Listing",
      when: "OFAC lists the operator of a feeder carrying our boxes, at least", lvl: 1, step: 1, dir: 1, unit: " listing", now: 0, min: 1, max: 3, int: true,
      s: spikes([0], [[49, 1]]),
      then: [["Rebook its boxes onto approved feeders, up to $10k a box", "Feeder rebooking", "Write"], ["Tell the shipping line and the account owners", "Customer letters", "Draft"]],
      fired: "Would have rebooked the boxes on that feeder" }
  ];
  var KEY = "daybreak.rules", st = { sel: "hz35", r: {} };
  try { st.r = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  RULES.forEach(function (r) { var v = st.r[r.id]; r.lvl0 = r.lvl; if (v) { if (v.on != null) r.on = v.on; if (v.ask != null) r.ask = v.ask; if (v.lvl != null) r.lvl = v.lvl; } });
  function save() { var o = {}; RULES.forEach(function (r) { o[r.id] = { on: r.on, ask: r.ask, lvl: r.lvl }; }); try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function log(t, m) { if (window.GovLog) GovLog(t, m); }
  function fmt(r, v) { var n = r.int ? Math.round(v) : r.unit === "%" && r.max <= 1 ? v.toFixed(2) : r.step < 1 && v % 1 ? v.toFixed(1) : Math.round(v); return n + (r.int && Math.round(v) !== 1 ? r.unit + "s" : r.unit); }
  function crossed(r, v) { return r.dir > 0 ? v >= r.lvl : v < r.lvl; }
  function fires(r) { var f = []; r.s.forEach(function (v, d) { if (crossed(r, v) && (d === 0 || !crossed(r, r.s[d - 1]))) f.push(d); }); return f; }
  function rule() { return RULES.filter(function (r) { return r.id === st.sel; })[0]; }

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

  host.innerHTML = '<div class="h-card cs__l"><ol class="cs__list" id="rlist" aria-label="Standing rules"></ol></div><article class="h-card cs__d" id="rpane" aria-live="polite"></article>';
  function drawList() {
    $("#rlist").innerHTML = RULES.map(function (r) {
      var on = r.id === st.sel, n = fires(r).length;
      return '<li class="rul' + (on ? " is-on" : "") + (r.on ? "" : " is-off") + '"><button type="button" class="csr' + (on ? " is-on" : "") + '" data-id="' + r.id + '" aria-pressed="' + on + '">' +
        '<span class="csr__m"><b>' + esc(r.name.replace("{}", fmt(r, r.lvl))) + "</b><small>" + r.kind + " · " + (r.on ? (r.ask ? "asks " + r.owner.split(" ")[0].replace("You", "you") + " first" : "runs on its own") : "off") + " · " + n + (n === 1 ? " time" : " times") + " in 90 days</small></span></button>" +
        '<label class="switch rul__sw"><input type="checkbox" data-on="' + r.id + '"' + (r.on ? " checked" : "") + ' data-act aria-label="Rule on"><span class="switch__ui"></span></label></li>';
    }).join("");
    if (window.Roles) Roles.mask($("#rlist"));
  }
  function chart(r) {
    var W = 560, H = 150, L = 6, R = 6, T = 10, B = 22, w = W - L - R, h = H - T - B, lo = r.min, hi = r.max;
    var X = function (d) { return L + d / 89 * w; }, Y = function (v) { return T + (1 - (v - lo) / (hi - lo)) * h; };
    var path = r.s.map(function (v, d) { return (d ? "L" : "M") + X(d).toFixed(1) + " " + Y(Math.max(lo, Math.min(hi, v))).toFixed(1); }).join("");
    var ly = Y(r.lvl), zone = r.dir > 0 ? '<rect class="rr__z" x="' + L + '" y="' + T + '" width="' + w + '" height="' + Math.max(0, ly - T) + '"/>' : '<rect class="rr__z" x="' + L + '" y="' + ly + '" width="' + w + '" height="' + Math.max(0, T + h - ly) + '"/>';
    var g = '<svg class="rr__svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="The last 90 days against the rule’s level">' + zone +
      '<line class="rr__lv" x1="' + L + '" x2="' + (W - R) + '" y1="' + ly + '" y2="' + ly + '"/><path class="rr__ln" d="' + path + '" pathLength="1"/>';
    fires(r).forEach(function (d) { g += '<circle class="rr__f" cx="' + X(d) + '" cy="' + Y(Math.max(lo, Math.min(hi, r.s[d]))) + '" r="5"><title>' + dayName(d) + "</title></circle>"; });
    [0, 23, 54, 84].forEach(function (d) { g += '<text class="rr__ax" x="' + X(d) + '" y="' + (H - 4) + '" text-anchor="' + (d ? "middle" : "start") + '">' + dayName(d) + "</text>"; });
    return g + "</svg>";
  }
  function backHTML(r) {
    var f = fires(r);
    return '<div class="rr__chart">' + chart(r) + "</div>" +
      '<p class="rr__sum">' + (f.length ? "Would have fired <b>" + f.length + (f.length === 1 ? " time" : " times") + "</b> in the last 90 days: " + f.map(function (d) { return dayName(d); }).join(", ") + ". " + r.fired + (f.length > 1 ? " each time." : ".") : "Wouldn’t have fired in the last 90 days.") + "</p>";
  }
  function drawPane(soft) {
    var r = rule(), el = $("#rpane");
    var render = function () {
      el.innerHTML = '<p class="ci__k">' + kHTML(r) + "</p>" +
        '<h3 class="ci__t rr__t"><span>When</span> ' + esc(r.when) + " " + fmt(r, r.lvl) + "</h3>" +
        '<p class="ci__p">Now: <b>' + fmt(r, r.now) + "</b>.</p>" +
        '<div class="rr__lvl"><span>Level</span><div class="nd" role="group" aria-label="Level"><button type="button" class="nd__b" data-nd="-1" data-act aria-label="Lower">−</button><b class="nd__v">' + fmt(r, r.lvl) + '</b><button type="button" class="nd__b" data-nd="1" data-act aria-label="Higher">+</button></div>' +
        (r.lvl !== r.lvl0 ? '<button type="button" class="btn-q btn-q--sm" data-reset data-act>Back to ' + fmt(r, r.lvl0) + "</button>" : "") + "</div>" +
        '<div class="rr__sec"><h4>If It Had Been On</h4><div id="rback">' + backHTML(r) + "</div></div>" +
        '<div class="rr__sec"><h4>Then</h4><ol class="rr__then">' + r.then.map(function (t) {
          return "<li><b>" + esc(t[0]) + '</b><span class="rr__by">' + esc(t[1]) + '</span><span class="pill' + (t[2] === "Write" ? " pill--amber" : "") + '">' + t[2] + "</span></li>";
        }).join("") + "</ol></div>" +
        '<div class="rr__sec rr__who"><div><h4>Owner</h4><p>' + esc(r.owner) + '</p></div><div><h4>When It Fires</h4><div id="rask"></div><p class="rr__note">' +
        (r.ask ? "Steps wait for " + (r.owner === "You" ? "you" : r.owner.split(" ")[0]) + " on the desk." : "Writes go ahead within each agent’s limit on this page; drafts still wait for a person.") + "</p></div></div>";
      var a = $("#rask", el);
      a.className = "sg"; a.setAttribute("role", "radiogroup"); a.setAttribute("aria-label", "When it fires");
      a.innerHTML = '<span class="sg__thumb" aria-hidden="true"></span><button type="button" role="radio" data-v="ask" data-act aria-checked="' + r.ask + '">Ask first</button><button type="button" role="radio" data-v="own" data-act aria-checked="' + !r.ask + '">Run on its own</button>';
      var place = function (i) { var b = a.querySelector('[aria-checked="true"]'), t = a.firstChild; if (!b || !b.offsetWidth) return; if (i) t.style.transition = "none"; t.style.width = b.offsetWidth + "px"; t.style.transform = "translateX(" + b.offsetLeft + "px)"; if (i) { t.offsetWidth; t.style.transition = ""; } };
      a._place = place; place(true); requestAnimationFrame(function () { place(true); });
      if (window.Roles) Roles.mask(el);
    };
    if (soft) swap(el, render); else render();
  }
  function kHTML(r) {
    var near = r.dir > 0 ? r.now / r.lvl : r.lvl / r.now;
    return '<span class="pill">' + r.kind + "</span>" + (r.on ? (crossed(r, r.now) ? '<span class="pill pill--red">' + (r.last ? "Fired today" : "Would fire now") + "</span>" : near > 0.8 ? '<span class="pill pill--amber">Close to its level</span>' : '<span class="pill pill--green">Armed</span>') : '<span class="pill">Off</span>') + (r.last ? "<span>" + r.last + "</span>" : "");
  }
  function redrawBack() {
    var r = rule(), el = $("#rpane");
    $(".ci__k", el).innerHTML = kHTML(r);
    $(".nd__v", el).textContent = fmt(r, r.lvl); $(".rr__t", el).innerHTML = "<span>When</span> " + esc(r.when) + " " + fmt(r, r.lvl);
    $("#rback", el).innerHTML = backHTML(r);
    var rs = $("[data-reset]", el), box = $(".rr__lvl", el);
    if (r.lvl !== r.lvl0 && !rs) box.insertAdjacentHTML("beforeend", '<button type="button" class="btn-q btn-q--sm" data-reset data-act>Back to ' + fmt(r, r.lvl0) + "</button>");
    if (r.lvl === r.lvl0 && rs) rs.remove();
    drawList();
  }

  $("#rlist").addEventListener("click", function (e) {
    var b = e.target.closest(".csr"); if (!b || b.dataset.id === st.sel) return;
    st.sel = b.dataset.id; drawList(); drawPane(true);
  });
  $("#rlist").addEventListener("change", function (e) {
    var c = e.target.closest("[data-on]"); if (!c) return;
    var r = RULES.filter(function (x) { return x.id === c.dataset.on; })[0]; r.on = c.checked; save();
    log((r.on ? "Turned on" : "Turned off") + " the rule: " + r.when.toLowerCase() + " " + fmt(r, r.lvl));
    setTimeout(function () { drawList(); if (r.id === st.sel) drawPane(true); }, REDUCE ? 0 : 260); // after the switch has slid
  });
  // the level: −/+ replays the 90 days; holding repeats, faster the longer it's held
  var hold = null, held = false;
  function nudge(dir) {
    var r = rule(), v = Math.round((r.lvl + dir * r.step) * 1000) / 1000;
    v = Math.max(r.min + (r.int ? 0 : r.step), Math.min(r.max - (r.int ? 0 : r.step), v)); if (v === r.lvl) return;
    r.lvl = v; save(); redrawBack();
  }
  $("#rpane").addEventListener("pointerdown", function (e) {
    var b = e.target.closest("[data-nd]"); if (!b || b.disabled) return;
    var d = +b.dataset.nd, n = 0; held = true; nudge(d);
    (function rep() { hold = setTimeout(function () { nudge(d); n++; rep(); }, n ? Math.max(50, 180 - n * 14) : 420); })();
  });
  function stop() { if (hold) { clearTimeout(hold); hold = null; var r = rule(); if (held) log("Set the level on “" + r.when.toLowerCase() + "” to " + fmt(r, r.lvl)); } held = false; }
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { $("#rpane").addEventListener(ev, stop); });
  $("#rpane").addEventListener("keydown", function (e) { var b = e.target.closest("[data-nd]"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); nudge(+b.dataset.nd); } });
  $("#rpane").addEventListener("click", function (e) {
    if (e.target.closest("[data-reset]")) { var r = rule(); r.lvl = r.lvl0; save(); redrawBack(); log("Set the level on “" + r.when.toLowerCase() + "” back to " + fmt(r, r.lvl)); return; }
    var b = e.target.closest("#rask button"); if (!b || b.getAttribute("aria-checked") === "true") return;
    var r2 = rule(); r2.ask = b.dataset.v === "ask"; save();
    var a = $("#rask"); a.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", x === b); }); a._place();
    $(".rr__note").textContent = r2.ask ? "Steps wait for " + (r2.owner === "You" ? "you" : r2.owner.split(" ")[0]) + " on the desk." : "Writes go ahead within each agent’s limit on this page; drafts still wait for a person.";
    log("Set “" + r2.when.toLowerCase() + "” to " + (r2.ask ? "ask first" : "run on its own")); drawList();
  });
  window.addEventListener("resize", function () { var a = $("#rask"); if (a && a._place) a._place(true); });

  drawList(); drawPane();
  if (window.Reveal) Reveal("#rpane");
})();
