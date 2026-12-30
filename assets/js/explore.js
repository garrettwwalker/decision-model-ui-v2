/* The explorer (explore.html): everything in world.js, in the house style. Penumbra's take on an object explorer: the
   network and the list are ordered by what your questions could cost each thing, and every object's page leads with
   what's ahead for it (each question's chance, when it would stop, and the loss), then what it draws on and what draws
   on it, what going down would do downstream, the ways around, the work already open on it across the platform, and its
   facts, each with the system it came from. ?o= picks the object and ?q= the question. */
(function () {
  var W = window.World, $ = function (s, r) { return (r || document).querySelector(s); };
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var url = new URLSearchParams(location.search);
  var KIND = { site: "Our site", supplier: "Supplier", route: "Route", port: "Port", ship: "Ship", order: "Order", product: "Product",
    customer: "Customer", contract: "Contract", person: "Person", agent: "Agent" };
  var GROUPS = [["all", "All"], ["site", "Sites"], ["supplier", "Suppliers"], ["logistics", "Logistics"], ["order", "Orders"],
    ["market", "Markets"], ["person", "People"], ["agent", "Agents"]];
  var IN = { logistics: ["route", "port", "ship", "contract"], market: ["product", "customer"] };
  var SHORT = { jubail: "Jubail resin", mesaieed: "Mesaieed resin", kits: "Compressor kits", ningbo: "Ningbo TVs", sgresin: "Singapore resin",
    aegean: "Aegean Polymers", ulsan: "Ulsan resin", hormuz: "Strait of Hormuz", redsea: "Red Sea and Suez", jebelali: "Jebel Ali",
    khorfakkan: "Khor Fakkan", dammamport: "Dammam port", feeders: "The two feeders", gebze: "Gebze plant", pune: "Pune plant",
    dubaidc: "Dubai DC", dammamdc: "Dammam DC", wm8: "HV-WM8 washer", dw45: "HV-DW45 dishwasher", fr90: "HV-FR90 fridge",
    ac24: "HV-AC24 air conditioner", oled55: "HV-OLED55 TV", alnoor: "Al Noor", ghe: "Gulf Home Electronics", traders: "Dubai traders" };
  var COLS = ["Suppliers", "Routes and Ports", "Our Sites", "Products", "Customers"];
  var PCOL = ["#db3324", "#2f7a52", "#a16207", "#161412", "#7a1f2b", "#5b7f3a", "#c2410c", "#6a655e"];

  var EXP = {}; W.all().forEach(function (o) { EXP[o.id] = W.exposure(o.id); });
  // what rides on an object where a question strikes it: the question's chance times everything it would cost
  function stake(id) { return W.QUESTIONS.reduce(function (s, x) { return s + (x.off[id] ? x.p * W.runs[x.id].total : 0); }, 0); }
  var state = { o: W.get(url.get("o")) ? url.get("o") : "gebze", q: url.get("q") || "exp", kind: "all", find: "", dur: 21 };
  if (state.q !== "exp" && !W.runs[state.q]) state.q = "exp";

  // ---------- helpers ----------
  function money(v) {
    if (v == null) return "—";
    if (v < 0.0005) return "$0";
    if (v < 0.095) return "$" + Math.round(v * 1000) + "k";
    return "$" + v.toFixed(1) + "M";
  }
  function pct(p) { return Math.round(p * 100) + "%"; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function initials(n) { return n === "You" ? "Y" : n.split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase(); }
  function personColor(id) { var i = W.PEOPLE.map(function (p) { return p.id; }).indexOf(id); return PCOL[(i < 0 ? 0 : i) % PCOL.length]; }
  function av(id) {
    var o = W.get(id); if (!o) return "";
    var c = o.kind === "agent" ? o.color : personColor(id);
    return '<i class="av" style="background:' + c + '" aria-hidden="true">' + initials(o.name) + "</i>";
  }
  function day(d) { // day 0 is Tue Oct 6
    var t = new Date(2026, 9, 6 + d);
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][t.getDay()] + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][t.getMonth()] + " " + t.getDate();
  }
  // "Short from Sun Oct 11, stopped from Sat Oct 17, for 18 days"
  function shortText(arr) {
    var f = W.firstOut(arr), full = -1, n = W.daysOut(arr);
    for (var d = 0; d < W.H; d++) if (arr[d] > 0.99) { full = d; break; }
    if (full > f) return "Partly short from " + day(f) + ", stopped from " + day(full) + "; " + plural(n, "day") + " in all";
    return (full === f ? "Stopped from " : "Partly short from ") + day(f) + " for " + plural(n, "day");
  }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function q(id) { return W.QUESTIONS.filter(function (x) { return x.id === id; })[0]; }

  // fade the old content out, draw the new, and ease the block to its new height as it fades in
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
      clearTimeout(el._gr);
      el._gr = setTimeout(function () { el.style.transition = el.style.height = el.style.overflow = el.style.opacity = ""; }, 400);
    }, 140);
  }

  // a segmented control: a cream track with a sliding white pill
  function seg(host, opts, val, onPick, label) {
    host.innerHTML = '<span class="sg__thumb" aria-hidden="true"></span>' + opts.map(function (o) {
      return '<button type="button" role="radio" aria-checked="' + (o[0] === val) + '" data-v="' + o[0] + '">' + o[1] + "</button>";
    }).join("");
    host.classList.add("sg"); host.setAttribute("role", "radiogroup"); if (label) host.setAttribute("aria-label", label);
    var place = function (instant) {
      var b = host.querySelector('[aria-checked="true"]'), t = host.firstChild;
      t.style.opacity = b ? "" : "0"; if (!b) return; // a value between the presets (from the nudge) lights none of them
      if (instant) t.style.transition = "none";
      t.style.width = b.offsetWidth + "px"; t.style.transform = "translateX(" + b.offsetLeft + "px)";
      if (instant) { t.offsetWidth; t.style.transition = ""; }
    };
    place(true); requestAnimationFrame(function () { place(true); });
    host.onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      host.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", x === b); });
      place(); onPick(b.dataset.v);
    };
    host._place = place;
  }
  window.addEventListener("resize", function () { document.querySelectorAll(".sg").forEach(function (h) { h._place && h._place(true); }); });

  // the floating pop-out
  var pop = $("#pop");
  function showPop(el, html) {
    pop.innerHTML = html; pop.classList.add("is-on");
    var r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var top = r.top - ph - 10; if (top < 70) top = r.bottom + 10;
    pop.style.left = Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)) + "px";
    pop.style.top = top + "px";
  }
  function hidePop() { pop.classList.remove("is-on"); }
  window.addEventListener("scroll", hidePop, { passive: true });

  function setURL() {
    var u = new URL(location.href);
    u.searchParams.set("o", state.o);
    if (state.q === "exp") u.searchParams.delete("q"); else u.searchParams.set("q", state.q);
    history.replaceState(null, "", u);
  }

  // ---------- 1. the network ----------
  var VW = 1120, ROW = 62, TOP = 54, NW = 168, NH = 40;
  var netNodes = W.OBJECTS.filter(function (o) { return o.col != null; });
  var cols = [0, 1, 2, 3, 4].map(function (c) { return netNodes.filter(function (o) { return o.col === c; }); });
  var VH = TOP + Math.max.apply(null, cols.map(function (c) { return c.length; })) * ROW + 10;
  var POS = {};
  cols.forEach(function (list, c) {
    var x = 20 + c * ((VW - 40 - NW) / 4), h = list.length * ROW, y0 = TOP + (VH - TOP - h) / 2;
    list.forEach(function (o, i) { POS[o.id] = { x: x, y: y0 + i * ROW + (ROW - NH) / 2 }; });
  });
  // every source to what draws on it, and every route or port it passes to that same object
  var EDGES = [], seenE = {};
  function addEdge(a, b, alt) {
    var k = a + ">" + b; if (seenE[k] || !POS[a] || !POS[b]) return; seenE[k] = 1;
    EDGES.push({ a: a, b: b, alt: !!alt });
  }
  W.LINKS.forEach(function (l) { addEdge(l.a, l.b); l.via.forEach(function (v) { addEdge(v, l.b); }); });
  W.ALT.forEach(function (l) { addEdge(l.a, l.b, true); });

  function edgePath(e) {
    var a = POS[e.a], b = POS[e.b];
    var x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x, y2 = b.y + NH / 2;
    if (POS[e.a].x === POS[e.b].x) { x1 = a.x + NW; x2 = b.x + NW; var bx = x1 + 46; return "M" + x1 + " " + y1 + " C" + bx + " " + y1 + " " + bx + " " + y2 + " " + x2 + " " + y2; }
    var m = (x2 - x1) * 0.5;
    return "M" + x1 + " " + y1 + " C" + (x1 + m) + " " + y1 + " " + (x2 - m) + " " + y2 + " " + x2 + " " + y2;
  }

  var svg = $("#net");
  function drawNet() {
    svg.setAttribute("viewBox", "0 0 " + VW + " " + VH);
    var h = COLS.map(function (t, c) {
      var x = 20 + c * ((VW - 40 - NW) / 4);
      return '<text class="nc" x="' + (x + 2) + '" y="22">' + t + "</text>";
    }).join("");
    h += '<g class="ne">' + EDGES.map(function (e, i) {
      return '<path class="e' + (e.alt ? " e--alt" : "") + '" data-i="' + i + '" d="' + edgePath(e) + '" pathLength="1"/>';
    }).join("") + "</g>";
    h += '<g class="nn">' + netNodes.map(function (o) {
      var p = POS[o.id];
      return '<g class="n' + (o.alt ? " n--alt" : "") + '" data-id="' + o.id + '" transform="translate(' + p.x + " " + p.y + ')" tabindex="0" role="button" aria-label="' + esc(o.name) + '">' +
        '<rect class="n__b" width="' + NW + '" height="' + NH + '" rx="12"/>' +
        '<text class="n__t" x="12" y="17">' + esc(SHORT[o.id] || o.name) + "</text>" +
        '<text class="n__v" x="12" y="31"></text></g>';
    }).join("") + "</g>";
    svg.innerHTML = h;
    paintNet(true);
  }

  // shade each object by what the chosen view costs it; mark where the question strikes and the supply it stops
  function paintNet(first) {
    var run = state.q === "exp" ? null : W.runs[state.q], Q = run && q(state.q);
    var max = 0.0001;
    netNodes.forEach(function (o) { var v = run ? run.loss[o.id] : EXP[o.id].exp; if (v > max) max = v; });
    netNodes.forEach(function (o) {
      var g = svg.querySelector('[data-id="' + o.id + '"]'), v = run ? run.loss[o.id] : EXP[o.id].exp;
      var off = run && Q.off[o.id], days = run ? W.daysOut(run.out[o.id]) : 0, f = run ? W.firstOut(run.out[o.id]) : -1;
      var t = Math.min(1, Math.sqrt(v / max));
      g.classList.toggle("is-off", !!off);
      g.classList.toggle("is-hit", !off && (v > 0.005 || days > 0));
      g.classList.toggle("is-deep", t > 0.62);
      g.style.setProperty("--t", t.toFixed(3));
      g.classList.toggle("is-sel", o.id === state.o);
      var txt;
      if (off) txt = (o.kind === "route" ? "Closed " : "Out ") + off + " days";
      else if (run) txt = days ? (v > 0.005 ? money(v) + (o.rev ? " revenue" : "") + " · from " + day(f).slice(4) : "Cut off from " + day(f).slice(4)) : v > 0.005 ? money(v) + " in added costs" : (o.alt ? "If used" : "Keeps running");
      else if (o.alt) txt = "A way around";
      else if (v > 0.005) txt = money(v) + (o.rev ? " revenue" : "") + " expected";
      else if (stake(o.id) > 0.005) txt = money(stake(o.id)) + " rides on it";
      else txt = "Little exposure";
      g.querySelector(".n__v").textContent = txt;
    });
    svg.querySelectorAll(".e").forEach(function (p) {
      var e = EDGES[+p.dataset.i], cut = false;
      if (run && !e.alt) { var x = run.out[e.a]; for (var d = 0; d < W.H; d++) if (x[d] > 0.001) { cut = true; break; } }
      p.classList.toggle("is-cut", cut);
      p.classList.toggle("is-sel", e.a === state.o || e.b === state.o);
    });
    var sum = $("#net-sum");
    if (run) {
      var hit = netNodes.filter(function (o) { return !Q.off[o.id] && W.daysOut(run.out[o.id]) > 0; }).length;
      sum.innerHTML = "If " + esc(Q.long.charAt(0).toLowerCase() + Q.long.slice(1)) + ", " + plural(hit, "part") + " of the network run short: <b>" + money(run.total) + "</b> lost and " + money(run.rev) + " of revenue at risk. Totality puts the chance at " + pct(Q.p) + ".";
    } else {
      var tot = W.QUESTIONS.reduce(function (s, x) { return s + W.runs[x.id].total * x.p; }, 0);
      sum.innerHTML = "Across your five questions, weighted by Totality’s chance of each, we expect to lose <b>" + money(tot) + "</b>. The Gebze plant carries the most.";
    }
  }

  svg.addEventListener("click", function (e) { var g = e.target.closest(".n"); if (g) pick(g.dataset.id, true); });
  svg.addEventListener("keydown", function (e) { var g = e.target.closest(".n"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(g.dataset.id, true); } });
  svg.addEventListener("mouseover", function (e) {
    var g = e.target.closest(".n"); if (!g) return;
    var o = W.get(g.dataset.id), x = EXP[o.id], run = state.q === "exp" ? null : W.runs[state.q];
    var line = run ? (W.daysOut(run.out[o.id]) ? "Runs short from " + day(W.firstOut(run.out[o.id])) + " for " + plural(W.daysOut(run.out[o.id]), "day") + ": " + money(run.loss[o.id]) + (o.rev ? " of revenue" : "") + "." : "Keeps running in this scenario.")
      : (x.exp > 0.005 ? money(x.exp) + (o.rev ? " of revenue" : "") + " expected across your questions; a " + pct(x.chance) + " chance something hits it." : "Little exposure to your questions.");
    showPop(g, '<p class="gpop__k">' + KIND[o.kind] + '</p><p class="gpop__t"><b>' + esc(o.name) + "</b><br>" + line + "</p>");
  });
  svg.addEventListener("mouseout", function (e) { if (e.target.closest(".n")) hidePop(); });

  seg($("#scen"), [["exp", "Expected"]].concat(W.QUESTIONS.map(function (x) { return [x.id, x.name + " <b>" + pct(x.p) + "</b>"]; })), state.q, function (v) {
    state.q = v; setURL(); paintNet(); drawList(); drawObj(true);
  }, "Show the network under");

  // ---------- 2. the list ----------
  function inGroup(o) {
    if (state.kind === "all") return o.kind !== "person" && o.kind !== "agent";
    return (IN[state.kind] || [state.kind]).indexOf(o.kind) >= 0;
  }
  function score(o) { var run = state.q === "exp" ? null : W.runs[state.q]; if (!run) return Math.max(EXP[o.id].exp, stake(o.id)); var g = W.owned(o.id); if (o.kind === "agent") g = W.watched(o.name); return o.kind === "person" || o.kind === "agent" ? g.reduce(function (s, m) { return s + run.loss[m.id]; }, 0) : run.loss[o.id]; }
  function drawList() {
    var f = state.find.trim().toLowerCase();
    var items = W.all().filter(function (o) {
      return (f ? (o.name + " " + o.place + " " + (KIND[o.kind] || "")).toLowerCase().indexOf(f) >= 0 : inGroup(o));
    }).sort(function (a, b) { return score(b) - score(a) || a.name.localeCompare(b.name); });
    var run = state.q !== "exp";
    $("#list").innerHTML = items.length ? items.map(function (o) {
      var s = score(o), x = EXP[o.id], grp = o.kind === "person" || o.kind === "agent";
      var v = s > 0.005 ? money(s) : (o.kind === "order" && !run ? "" : "—");
      var sub = grp ? plural((o.kind === "person" ? W.owned(o.id) : W.watched(o.name)).length, "thing") + (o.kind === "person" ? " owned" : " watched")
        : run ? (W.daysOut(W.runs[state.q].out[o.id]) ? (o.rate || o.rev ? "Short from " : "Cut off from ") + day(W.firstOut(W.runs[state.q].out[o.id])) : s > 0.005 ? "Adds costs" : "Keeps running")
        : x.chance ? pct(x.chance) + " chance it’s hit" : "Not hit by your questions";
      return '<li><button type="button" class="xr' + (o.id === state.o ? " is-on" : "") + '" data-id="' + o.id + '" aria-pressed="' + (o.id === state.o) + '">' +
        (grp ? av(o.id) : "") + '<span class="xr__m"><span class="xr__n">' + esc(o.name) + '</span><span class="xr__s">' + KIND[o.kind] + " · " + sub + "</span></span>" +
        '<span class="xr__v' + (s > 0.005 && !o.rev ? " red" : "") + '"' + (/\$/.test(v) ? ' data-mark="finance"' : "") + ">" + v + "</span></button></li>";
    }).join("") : '<li class="xl__none">Nothing matches. Try a place or a kind, such as “resin” or “port”.</li>';
  }
  $("#list").addEventListener("click", function (e) { var b = e.target.closest(".xr"); if (b) pick(b.dataset.id); });
  $("#q").addEventListener("input", function (e) { state.find = e.target.value; drawList(); });
  seg($("#kinds"), GROUPS, state.kind, function (v) { state.kind = v; state.find = ""; $("#q").value = ""; swap($("#list"), drawList); }, "Show");
  $("#kinds").classList.add("sg--sm");
  var kinds = $("#kinds"), edge = function () { kinds.classList.toggle("is-more", kinds.scrollLeft + kinds.clientWidth < kinds.scrollWidth - 4); };
  kinds.addEventListener("scroll", edge, { passive: true }); window.addEventListener("resize", edge); edge();

  // ---------- 2. the object ----------
  function chips(ids) {
    return ids.map(function (id) { var o = W.get(id); return o ? '<button type="button" class="chip" data-go="' + id + '">' + (o.kind === "agent" || o.kind === "person" ? av(id) : "") + esc(o.name) + "</button>" : ""; }).join("");
  }
  function readFor(o, x) {
    var v = function (r) { return r.q.off[o.id] && !o.rate ? W.runs[r.q.id].total * r.q.p : r.exp; };
    var top = x.rows.filter(function (r) { return r.hit; }).sort(function (a, b) { return v(b) - v(a); });
    if (o.kind === "person" || o.kind === "agent") {
      if (!top.length) return "Nothing " + (o.kind === "person" ? "they own" : "it watches") + " is hit by your questions.";
      return "Most of the exposure " + (o.kind === "person" ? "in what they own" : "in what it watches") + " comes from “" + top[0].q.name + ",” " + money(top[0].exp) + " of the " + money(x.exp) + " expected.";
    }
    if (o.alt) return "Not in use yet. It matters as a way around: " + (o.about.split(". ").slice(-1)[0] || "").replace(/\.$/, "") + ".";
    if (!top.length) return "None of your questions reaches " + (SHORT[o.id] || o.name) + " today.";
    var r = top[0];
    if (r.q.off[o.id] && !o.rate) return "This is where “" + r.q.name + "” strikes: a " + pct(r.q.p) + " chance of " + r.q.span + ", with " + money(W.runs[r.q.id].total) + " lost across the network if it happens." + (top[1] ? " Next is “" + top[1].q.name + "” at " + pct(top[1].q.p) + "." : "");
    var when = r.first >= 0 && !r.q.off[o.id] ? " " + shortText(W.runs[r.q.id].out[o.id]).replace(/^Partly short/, "It would be partly short").replace(/^Stopped/, "It would stop") + "." : "";
    var s = "The biggest risk is “" + r.q.name + "”: a " + pct(r.q.p) + " chance of " + (o.rev ? "putting " + money(r.loss) + " of revenue at risk" : "losing " + money(r.loss)) + "." + when;
    if (top[1]) s += " Next is “" + top[1].q.name + "” at " + pct(top[1].q.p) + ".";
    return s;
  }

  function drawObj(soft) {
    var el = $("#obj");
    var render = function () { el.innerHTML = objHTML(W.get(state.o)); wireObj(); window.Trace && Trace.mark(el); };
    if (soft) { var prev = [].map.call(el.querySelectorAll(".ob__fig dd"), function (d) { return d.textContent; }); render(); el.querySelectorAll(".ob__fig dd").forEach(function (d, i) { window.CountFrom && CountFrom(d, prev[i]); }); }
    else swap(el, render);
  }

  // a fact carries the marking of where it came from (roles.js masks it for roles not cleared for it)
  function mark(f) { var m = /price|premium|offer|contract|terms/i.test(f[0]) ? "commercial" : f[2] === "fin" ? "finance" : f[2] === "wd" ? "personnel" : ""; return m ? ' data-mark="' + m + '"' : ""; }
  function objHTML(o) {
    var x = EXP[o.id], grp = o.kind === "person" || o.kind === "agent", run = state.q === "exp" ? null : W.runs[state.q];
    var h = '<header class="ob__h"><p class="ob__k"><span class="pill">' + KIND[o.kind] + "</span>" + (o.alt ? '<span class="pill pill--green">A way around</span>' : "") +
      (o.owner ? '<span class="ob__own">' + av(o.owner) + "Owned by " + esc(W.get(o.owner).name) + "</span>" : "") + "</p>" +
      '<h3 class="ob__t">' + esc(o.name) + '</h3><p class="ob__p">' + esc(o.place) + "</p>" + (o.about ? '<p class="ob__about">' + esc(o.about) + "</p>" : "");
    // figures
    var cover = o.inputs.length ? Math.min.apply(null, o.inputs.map(function (i) { return i.cover; })) : null;
    h += '<dl class="ob__fig">' + (o.rate || o.rev || grp || x.exp > 0.005 ? "<div><dt>" + (o.rev ? "Revenue at risk, expected" : "Expected loss, all questions") + '</dt><dd data-mark="finance">' + money(x.exp) + "</dd></div>" : "") +
      "<div><dt>Chance something hits it</dt><dd>" + pct(x.chance) + "</dd></div>";
    if (!o.rate && stake(o.id) > 0.005) h += "<div><dt>Riding on it, expected</dt><dd data-mark=\"finance\">" + money(stake(o.id)) + "</dd></div>";
    if (grp) h += "<div><dt>" + (o.kind === "person" ? "Things they own" : "Things it watches") + "</dt><dd>" + (o.kind === "person" ? W.owned(o.id) : W.watched(o.name)).length + "</dd></div>";
    else if (cover != null && o.kind !== "order" && o.kind !== "ship" && o.inputs[0].cover) h += "<div><dt>" + esc(o.inputs[0].what) + " on hand</dt><dd>" + plural(o.inputs[0].cover, "day") + "</dd></div>";
    if (o.agents && o.agents.length) h += '<div class="ob__ag"><dt>Agents on it</dt><dd>' + o.agents.map(function (n) { var a = W.get(W.agentId(n)); return '<button type="button" class="avb" data-go="' + a.id + '" aria-label="' + esc(n) + '">' + av(a.id) + "</button>"; }).join("") + "</dd></div>";
    h += "</dl></header>";

    // what's ahead
    var val = function (r) { return r.q.off[o.id] && !grp && !o.rate ? W.runs[r.q.id].total * r.q.p : r.exp; };
    var rows = x.rows.slice().sort(function (a, b) { return (b.hit - a.hit) || val(b) - val(a); });
    h += '<section class="op"><h4 class="op__t">What’s Ahead</h4><p class="op__read"><b>Totality’s read.</b> ' + esc(readFor(o, x)) + "</p>" +
      '<table class="wa"><thead><tr><th>Question</th><th>What it would do</th><th class="n">If it happens</th><th class="n">Expected</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var what = !r.hit ? "Doesn’t reach it" : grp ? "Hits " + plural((o.kind === "person" ? W.owned(o.id) : W.watched(o.name)).filter(function (m) { return W.runs[r.q.id].loss[m.id] > 0.005; }).length, "thing") + (o.kind === "person" ? " they own" : " it watches")
          : r.q.off[o.id] ? (o.kind === "route" ? "Closes it for " : "Takes it out for ") + plural(r.q.off[o.id], "day") + (o.rate ? "" : "; the figures are across the network")
          : r.first >= 0 ? shortText(W.runs[r.q.id].out[o.id]) : "Adds costs";
        var L = r.q.off[o.id] && !grp && !o.rate ? W.runs[r.q.id].total : r.loss, E = L * r.q.p;
        return '<tr class="' + (r.hit ? "" : "is-dim") + (r.q.id === state.q ? " is-q" : "") + '"><td><span class="wa__q">' + esc(r.q.name) + '</span> <span class="pill' + (r.hit ? " pill--red" : "") + '">' + pct(r.q.p) + "</span></td><td>" + what + '</td><td class="n">' + (r.hit ? money(L) : "—") + '</td><td class="n"><b>' + (r.hit ? money(E) : "—") + "</b></td></tr>";
      }).join("") + "</tbody></table></section>";

    if (grp) {
      var mem = (o.kind === "person" ? W.owned(o.id) : W.watched(o.name)).slice().sort(function (a, b) { return EXP[b.id].exp - EXP[a.id].exp; });
      h += '<section class="op"><h4 class="op__t">' + (o.kind === "person" ? "What They Own" : "What It Watches") + '</h4><ul class="mem">' + mem.map(function (m) {
        return '<li><button type="button" class="mem__r" data-go="' + m.id + '"><span><b>' + esc(m.name) + "</b><small>" + KIND[m.kind] + " · " + esc(m.place) + "</small></span><span class=\"mem__v\">" + (EXP[m.id].exp > 0.005 ? money(EXP[m.id].exp) : "—") + "</span></button></li>";
      }).join("") + "</ul>" + (o.kind === "agent" ? '<p class="op__foot"><a class="btn-q btn-q--sm" href="agents.html">See it on the agents page</a></p>' : "") + "</section>";
      h += workHTML(mem.map(function (m) { return m.id; }));
      return h;
    }

    // what it draws on and what draws on it
    var L = W.linksOf(o.id);
    var up = L.up.map(function (l) { return '<li><button type="button" class="ln" data-go="' + l.a + '"><b>' + esc(W.get(l.a).name) + "</b><small>" + esc(l.what) + (l.share < 1 ? ", " + pct(l.share) : "") + (l.via.length ? ", through " + l.via.map(function (v) { return SHORT[v] || W.get(v).name; }).join(" and ") : "") + (l.cover ? "; " + plural(l.cover, "day") + " on hand" : "") + "</small></button></li>"; });
    var down = L.down.map(function (l) { return '<li><button type="button" class="ln" data-go="' + l.b + '"><b>' + esc(W.get(l.b).name) + "</b><small>" + esc(l.what) + (l.a !== o.id ? ", passing through" : "") + "</small></button></li>"; });
    var seenD = {}; down = down.filter(function (s) { if (seenD[s]) return false; seenD[s] = 1; return true; });
    if (up.length || down.length) h += '<section class="op op--two"><div><h4 class="op__t">What It Draws On</h4>' + (up.length ? '<ul class="lns">' + up.join("") + "</ul>" : '<p class="op__none">Nothing we track.</p>') +
      '</div><div><h4 class="op__t">What Draws on It</h4>' + (down.length ? '<ul class="lns">' + down.join("") + "</ul>" : '<p class="op__none">Nothing we track.</p>') + "</div></section>";

    // if it goes down
    if (down.length && !o.rev) h += '<section class="op" id="rip"><h4 class="op__t">If It Goes Down</h4><div class="rp__ctl"><div id="dur"></div><div class="nd" id="nd"><button type="button" data-d="-1" aria-label="One day shorter">−</button><span id="nd-v"></span><button type="button" data-d="1" aria-label="One day longer">+</button></div></div><div id="rp"></div></section>';

    // ways around and the work already open
    var ways = W.WAYS[o.id];
    if (ways) h += '<section class="op"><h4 class="op__t">Ways Around</h4><ul class="lns">' + ways.map(function (w) {
      return "<li>" + (w[2] ? '<button type="button" class="ln" data-go="' + w[2] + '">' : '<div class="ln">') + "<b>" + esc(w[0]) + "</b><small>" + esc(w[1]) + "</small>" + (w[2] ? "</button>" : "</div>") + "</li>";
    }).join("") + "</ul></section>";
    h += workHTML([o.id]);

    // facts and timeline
    if (o.facts && o.facts.length) h += '<section class="op"><h4 class="op__t">Facts</h4><table class="fx"><tbody>' + o.facts.map(function (f, n) {
      return '<tr data-trace="fact:' + o.id + ":" + n + '"><th>' + esc(f[0]) + "</th><td" + mark(f) + ">" + esc(f[1]) + '</td><td class="fx__s">' + esc(W.SYS[f[2]] || f[2]) + (f[3] && f[3] !== "—" ? ", " + esc(f[3]) : "") + "</td></tr>";
    }).join("") + "</tbody></table></section>";
    var ev = (o.events || []).slice();
    x.rows.forEach(function (r) {
      if (!r.hit) return;
      var what = r.q.next.replace(/ \w{3} \w{3} \d+$/, "");
      ev.push([r.q.next.replace(/^.* (\w{3} \w{3} \d+)$/, "$1").replace(/^\w{3} /, ""), "Next on “" + r.q.name + "”: " + what, "future"]);
    });
    var MO = { Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
    var when = function (e) { var m = String(e[0]).match(/(\w{3}) (\d+)/); return m ? (MO[m[1]] || 0) * 40 + +m[2] : 0; };
    ev.sort(function (a, b) { return when(a) - when(b); });
    if (ev.length) h += '<section class="op"><h4 class="op__t">Timeline</h4><ol class="tl">' + ev.map(function (e) {
      return '<li class="' + (e[2] ? "is-next" : "") + '"><span class="tl__d">' + esc(e[0]) + "</span><span>" + esc(e[1]) + "</span></li>";
    }).join("") + "</ol></section>";

    // ask the Totality engine
    var asks = ["What if " + (SHORT[o.id] || o.name) + " is out for six weeks?", "Which of my questions matters most for " + (SHORT[o.id] || o.name) + "?"];
    h += '<section class="op"><h4 class="op__t">Ask the Totality Engine</h4><div class="asks">' + asks.map(function (a) { return '<a class="btn-q" href="ask.html?q=' + encodeURIComponent(a) + '">' + esc(a) + "</a>"; }).join("") + "</div></section>";
    return h;
  }

  function workHTML(ids) {
    var rows = [], seen = {};
    ids.forEach(function (id) { (W.WORK[id] || []).forEach(function (w) { if (!seen[w[0]]) { seen[w[0]] = 1; rows.push(w); } }); });
    if (!rows.length) return "";
    return '<section class="op"><h4 class="op__t">Work Under Way</h4><ul class="wk2">' + rows.map(function (w) {
      return '<li><a class="wk2__r" href="' + w[1] + '"><b>' + esc(w[0]) + '</b><span class="pill">' + esc(w[2]) + "</span></a></li>";
    }).join("") + "</ul></section>";
  }

  function drawRipple() {
    var o = W.get(state.o), r = W.ripple(o.id, state.dur), el = $("#rp"); if (!el) return;
    $("#nd-v").textContent = plural(state.dur, "day");
    var parts = [];
    if (r.total > 0.005) parts.push("<b>" + money(r.total) + "</b> lost");
    if (r.rev > 0.005) parts.push(money(r.rev) + " of revenue at risk");
    var self = r.self > 0.005 ? " would lose <b>" + money(r.self) + "</b> itself and leave " : " would leave ";
    el.innerHTML = r.hit.length ? '<p class="rp__sum">Out for ' + plural(state.dur, "day") + ", " + esc(SHORT[o.id] || o.name) + self + plural(r.hit.length, "thing") + " downstream short" + (parts.length ? ": " + parts.join(" and ") : "") + ".</p>" +
      '<ol class="rp">' + r.hit.map(function (h) {
        return '<li><button type="button" class="rp__r" data-go="' + h.o.id + '"><span class="rp__d">' + day(h.first) + '</span><span class="rp__n"><b>' + esc(h.o.name) + "</b><small>Short for " + plural(h.days, "day") + "</small></span><span class=\"rp__v" + (h.o.rev ? "" : " red") + "\">" + money(h.loss) + (h.o.rev ? " revenue" : "") + "</span></button></li>";
      }).join("") + "</ol>"
      : '<p class="rp__sum">Out for ' + plural(state.dur, "day") + ", nothing downstream runs short: the stock along the way covers it.</p>";
  }

  var holdT;
  function wireObj() {
    var d = $("#dur");
    if (d) {
      var opts = [[7, "1 week"], [21, "3 weeks"], [42, "6 weeks"]];
      var mark = function () { var v = opts.filter(function (x) { return x[0] === state.dur; })[0]; return v ? String(v[0]) : ""; };
      seg(d, opts.map(function (x) { return [String(x[0]), x[1]]; }), mark(), function (v) { state.dur = +v; drawRipple(); }, "How long it’s out");
      d.classList.add("sg--sm");
      var nd = $("#nd");
      var step = function (k) {
        state.dur = Math.max(1, Math.min(56, state.dur + k));
        d.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", +b.dataset.v === state.dur); });
        d._place(); drawRipple();
      };
      nd.addEventListener("pointerdown", function (e) {
        var b = e.target.closest("button"); if (!b) return; e.preventDefault();
        var k = +b.dataset.d, wait = 380; step(k);
        (function rep() { holdT = setTimeout(function () { step(k); wait = Math.max(50, wait * 0.8); rep(); }, wait); })();
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach(function (t) { nd.addEventListener(t, function () { clearTimeout(holdT); }); });
      nd.addEventListener("keydown", function (e) { var b = e.target.closest("button"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); step(+b.dataset.d); } });
      drawRipple();
    }
  }
  $("#obj").addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b) pick(b.dataset.go); });

  function pick(id, fromNet) {
    if (id === state.o) { if (fromNet) $("#objects").scrollIntoView({ behavior: REDUCE ? "auto" : "smooth" }); return; }
    state.o = id; setURL();
    $("#list").querySelectorAll(".xr").forEach(function (b) { var on = b.dataset.id === id; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
    if (!$("#list").querySelector('.xr[data-id="' + id + '"]')) { var o = W.get(id); state.kind = o.kind === "person" ? "person" : o.kind === "agent" ? "agent" : "all"; state.find = ""; $("#q").value = ""; seg($("#kinds"), GROUPS, state.kind, function (v) { state.kind = v; state.find = ""; $("#q").value = ""; swap($("#list"), drawList); }, "Show"); drawList(); }
    paintNet();
    drawObj();
    var top = $("#obj").getBoundingClientRect().top;
    if (fromNet || top < 60 || top > innerHeight * 0.6) $("#objects").scrollIntoView({ behavior: REDUCE ? "auto" : "smooth" });
  }

  // ---------- start ----------
  drawNet(); drawList(); $("#obj").innerHTML = objHTML(W.get(state.o)); wireObj();
  if (window.Reveal) Reveal(".net");
  if (window.Work) Work.arrive({
    "brief-map": "Everything the Hormuz closure would reach, from the resin suppliers to the customers.",
    "memo-map": "The same place, with what each of your questions would do to it."
  });
})();
