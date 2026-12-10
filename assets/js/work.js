/* Work: a decision done as work with the agents, not a multiple choice. Shared by the brief, the memo, workflows, and
   the agents page. A task is a few steps worked in a side panel that slides in from the right:
     research  an agent looks into a question and answers
     doc       a document with markup (struck, added, flagged lines) and a fix the agents can make
     check     a message to a person on the floor, who replies (label it "Call" or anything else with `label`)
     approval  the same, to the person who signs off
     email     a draft by an agent, editable, with rewrites, then Send
     choose    options as radio rows, with a band on a scale if the task gives one
     link      a place elsewhere on Penumbra, opened with ?from= so it says where you came from
   "Your call" at the foot keeps the go-ahead disabled until the needed steps are done; saying no never waits.
   Step states persist in localStorage (daybreak.work), so a task reads the same wherever it's opened.
   Pages call Work.open(task). The agents page hands the panel its own drawer through Work.host().
   Work.arrive() reads ?from= and shows a strip under the top bar naming where you came from, with a way back. */
(function () {
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KIND = { research: "Research", doc: "Document", check: "On the floor", email: "Email", approval: "Approval", link: "On Penumbra", choose: "Choose" };
  var KEY = "daybreak.work", saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  function persist(t) {
    if (t.nosave) return;
    saved[t.id] = { d: t.decided, s: t.steps.map(function (s) { return [s.done ? 1 : 0, s.text || null, s.pick || 0, s.v || null, s.at || null]; }) };
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
  }
  function restore(t) {
    var r = saved[t.id]; if (!r || t._restored) return; t._restored = true;
    if (r.d != null) t.decided = r.d;
    (r.s || []).forEach(function (x, i) { var s = t.steps[i]; if (!s) return; s.done = !!x[0]; if (x[1]) s.text = x[1]; s.pick = x[2] || 0; s.v = x[3]; s.at = x[4]; });
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function clock() { var d = new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }

  /* ---------- the panel: the page's own, unless a host (the agents page's drawer) takes over ---------- */
  var H = null, own = null, cur = null;
  function ownPanel() {
    if (own) return own;
    var wp = document.createElement("div");
    wp.className = "wp"; wp.inert = true;
    wp.innerHTML = '<div class="wp__scrim" data-wclose></div><div class="wp__panel" role="region" aria-label="Work on a decision" tabindex="-1"><button type="button" class="wp__x" data-wclose aria-label="Close the panel"></button><div class="wp__side" aria-live="polite"></div></div>';
    document.body.appendChild(wp);
    wp.addEventListener("click", function (e) { if (e.target.closest("[data-wclose]")) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && wp.classList.contains("is-open")) close(); });
    own = {
      side: wp.querySelector(".wp__side"),
      open: function () { var k = keep(); wp.inert = false; wp.classList.add("is-open"); document.body.classList.add("wp-open"); wp.querySelector(".wp__panel").focus({ preventScroll: true }); k(); },
      shut: function () { var k = keep(); wp.classList.remove("is-open"); document.body.classList.remove("wp-open"); wp.inert = true; k(); },
      isOpen: function () { return wp.classList.contains("is-open"); }
    };
    wire(own.side);
    return own;
  }
  // making room reflows the page; hold what you clicked where it was on screen while the panel slides
  var anchor = null;
  document.addEventListener("pointerdown", function (e) { if (!e.target.closest(".wp")) anchor = e.target; }, true);
  function keep() {
    var a = anchor && document.contains(anchor) ? anchor : null; if (!a) return function () {};
    var y0 = a.getBoundingClientRect().top;
    return function () {
      var t0 = performance.now();
      (function hold() { var dy = a.getBoundingClientRect().top - y0; if (Math.abs(dy) > 0.5) window.scrollBy(0, dy); if (performance.now() - t0 < 450) requestAnimationFrame(hold); })();
    };
  }
  function host() { return H || ownPanel(); }
  function close() { var h = host(); var t = cur; cur = null; h.shut(); if (t && t.onClose) t.onClose(t); }

  function open(t) {
    restore(t);
    var h = host(), was = cur; cur = t;
    t.steps.forEach(function (s) {
      if (s.kind === "choose") { s.pick = s.pick || 0; s.done = true; }
      if (s.kind === "email") s.text = s.text || s.body;
      if (s.kind === "check" || s.kind === "approval") s.text = s.text || s.msg;
    });
    if (h.isOpen() && was !== t) swap(h.side, function () { h.side.innerHTML = html(t); });
    else { h.side.innerHTML = html(t); }
    if (!h.isOpen()) h.open();
    fit(h.side);
    if (t.onOpen) t.onOpen(t);
  }
  function swap(el, render) {
    if (REDUCE) { render(); return; }
    var h0 = el.offsetHeight;
    el.style.transition = "opacity .14s ease"; el.style.opacity = "0";
    setTimeout(function () {
      render(); fit(el);
      var h1 = el.offsetHeight; el.style.height = h0 + "px"; el.style.overflow = "hidden"; void el.offsetHeight;
      el.style.transition = "height .3s cubic-bezier(.3,.7,.3,1), opacity .22s ease"; el.style.height = h1 + "px"; el.style.opacity = "1";
      setTimeout(function () { el.style.height = el.style.overflow = el.style.transition = ""; }, 320);
    }, 140);
  }

  /* ---------- drawing ---------- */
  function need(t) { return t.steps.filter(function (s) { return s.need && !s.done; }).length; }
  function needs(t) { return t.steps.filter(function (s) { return s.need; }).length; }
  function html(t) {
    return '<p class="ws__kk">' + t.kicker + '</p><h3 class="ws__t">' + t.title + "</h3>" + (t.text ? '<p class="ws__p">' + t.text + "</p>" : "") +
      (t.facts ? '<div class="ws__facts">' + t.facts + "</div>" : "") +
      (t.figs ? '<dl class="ws__f">' + t.figs.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>"; }).join("") + "</dl>" : "") +
      '<ol class="ws">' + t.steps.map(function (s, i) { return step(t, s, i); }).join("") + "</ol>" + call(t);
  }
  function call(t) {
    var gate = need(t);
    if (t.decided != null) {
      var o = t.opts[t.decided];
      return '<div class="ws__call"><p class="ws__l">Your call</p><p class="ws__done">' + (o.done || o.label) + '</p><div class="ws__btns"><button type="button" class="btn-q btn-q--sm" data-reopen>' + (t.reopen || "Reopen") + "</button></div></div>";
    }
    return '<div class="ws__call"><p class="ws__l">Your call</p>' + (gate ? '<p class="ws__gate">' + gate + (gate > 1 ? " steps" : " step") + " left before you can " + (t.opts[0].verb || t.opts[0].label.toLowerCase()) + ".</p>" : "") +
      '<div class="ws__btns">' + t.opts.map(function (o, i) {
        return '<button type="button" class="' + (i === 0 ? "btn btn--primary btn--sm" : "btn-q btn-q--sm") + '" data-decide="' + i + '"' + (i === 0 && gate && !o.free ? " disabled" : "") + ">" + o.label + "</button>";
      }).join("") + "</div></div>";
  }
  function step(t, s, i) {
    var lit = s.done && s.kind !== "choose";
    var head = '<li class="ws__s' + (lit ? " is-done" : "") + (s.busy ? " is-busy" : "") + '" data-step="' + i + '"><div class="ws__h"><span class="ws__n" aria-hidden="true">' + (lit ? "" : i + 1) + '</span><span class="ws__ht"><span class="ws__kind">' + (s.label || KIND[s.kind]) + (s.need ? "" : ", optional") + "</span><b>" + s.title + "</b></span></div>";
    var b = "", who = s.agent || "";
    if (s.kind === "research") {
      b = '<p class="ws__q">' + s.q + "</p>" + (s.done ? '<p class="ws__ans"><b>' + who + "</b> " + s.result + "</p>" : s.busy ? '<p class="ws__busy">' + who + ' is looking into it<span class="ws__bar"><i></i></span></p>' : '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act>Ask ' + (s.ask || who) + "</button></div>");
    } else if (s.kind === "doc") {
      b = (s.note ? '<p class="ws__q">' + s.note + "</p>" : "") + '<ul class="ws__doc">' + s.lines.map(function (l) {
        var st = s.done && l[2] ? "added" : l[0], tx = s.done && l[3] ? l[3] : l[1];
        return '<li class="ws__ln ws__ln--' + st + '">' + tx + "</li>";
      }).join("") + "</ul>" +
        (s.done ? (s.after ? '<p class="ws__ans">' + s.after + "</p>" : "") : s.busy ? '<p class="ws__busy">Working on it<span class="ws__bar"><i></i></span></p>' : '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act>' + (s.fix || "Looks right") + "</button></div>");
    } else if (s.kind === "check" || s.kind === "approval") {
      b = '<p class="ws__to"><span>To</span><b>' + s.to + "</b></p>" + (s.done || s.busy ? '<p class="ws__sent">' + esc(s.text) + "</p>" : '<textarea class="ws__ta" data-text rows="3">' + esc(s.text) + "</textarea>") +
        (s.done ? '<p class="ws__ans"><b>' + s.first + "</b> " + s.reply + "</p>" : s.busy ? '<p class="ws__busy">Waiting for ' + s.first + '<span class="ws__bar"><i></i></span></p>' : '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act>' + (s.send || "Send to " + s.first) + "</button></div>");
    } else if (s.kind === "email") {
      b = '<p class="ws__to"><span>To</span><b>' + s.to + '</b></p><p class="ws__to"><span>Subject</span><b>' + s.subject + "</b></p>" +
        (s.done ? '<p class="ws__sent">' + esc(s.text) + '</p><p class="ws__ans">' + (s.saved || "Sent") + " at " + (s.at || clock()) + ".</p>" :
          '<p class="ws__by">Drafted by ' + who + (s.v ? ", " + s.v : "") + '</p><textarea class="ws__ta" data-text rows="6">' + esc(s.text) + "</textarea>" +
          (s.variants ? '<div class="ws__chips">' + Object.keys(s.variants).map(function (k) { return '<button type="button" class="ws__chip" data-v="' + esc(k) + '">' + k + "</button>"; }).join("") + "</div>" : "") +
          '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act>' + (s.send || "Send") + "</button></div>");
    } else if (s.kind === "link") {
      b = '<p class="ws__q">' + s.note + '</p><div class="ws__act"><a class="btn-q btn-q--sm" href="' + s.href + '"' + (s.tab ? ' target="_blank" rel="noopener"' : "") + ' data-act>' + s.go + "</a></div>";
    } else if (s.kind === "choose") {
      var sc = t.scale;
      b = '<div class="ws__o" role="radiogroup" aria-label="' + esc(s.title) + '">' + s.opts.map(function (o, k) {
        return '<button type="button" role="radio" class="ws__r' + (k === s.pick ? " is-on" : "") + '" aria-checked="' + (k === s.pick) + '" data-pick="' + k + '"><span class="ws__dot" aria-hidden="true"></span><span><b>' + o.label + (o.tag ? ' <span class="ws__tag">' + o.tag + "</span>" : "") + "</b><small>" + o.note + "</small>" +
          (sc && o.lo != null ? '<span class="ws__rng" aria-hidden="true"><i style="left:' + at(sc, o.lo) + ";width:calc(" + at(sc, o.hi) + " - " + at(sc, o.lo) + ')"></i><em style="left:' + at(sc, sc.mark) + '"></em></span>' : "") + "</span></button>";
      }).join("") + "</div>" + (sc ? '<p class="ws__key"><span><i class="k-band"></i>' + sc.band + '</span><span><i class="k-spec"></i>' + sc.markLabel + "</span></p>" : "");
    }
    return head + '<div class="ws__b">' + b + "</div></li>";
  }
  function at(sc, v) { return ((v - sc.min) / (sc.max - sc.min) * 100).toFixed(1) + "%"; }
  // drafts grow to fit their text rather than scroll inside the panel
  function fit(scope) { scope.querySelectorAll(".ws__ta").forEach(function (t) { t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; }); }

  function redraw(side, t, i) {
    var li = side.querySelector('.ws__s[data-step="' + i + '"]'); if (!li) return;
    var h0 = li.offsetHeight, tmp = document.createElement("div"); tmp.innerHTML = step(t, t.steps[i], i);
    var nu = tmp.firstChild; li.replaceWith(nu); fit(nu);
    if (!REDUCE) {
      var h1 = nu.offsetHeight; nu.style.height = h0 + "px"; nu.style.overflow = "hidden"; void nu.offsetHeight;
      nu.style.transition = "height .35s cubic-bezier(.3,.7,.3,1)"; nu.style.height = h1 + "px";
      setTimeout(function () { nu.style.height = nu.style.overflow = nu.style.transition = ""; }, 380);
      nu.querySelector(".ws__b").animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 300 });
    }
    recall(side, t);
  }
  function recall(side, t) {
    var c = side.querySelector(".ws__call"), tmp = document.createElement("div"); tmp.innerHTML = call(t);
    if (c) c.replaceWith(tmp.firstChild);
    persist(t);
    if (t.onChange) t.onChange(t);
  }

  /* ---------- working the steps ---------- */
  function wire(side) {
    side.addEventListener("input", function (e) {
      if (!e.target.matches("[data-text]") || !cur) return;
      var li = e.target.closest(".ws__s"); cur.steps[+li.dataset.step].text = e.target.value; fit(li); persist(cur);
    });
    side.addEventListener("click", function (e) {
      var t = cur; if (!t) return;
      if (e.target.closest("[data-reopen]")) { var was = t.decided; t.decided = null; persist(t); if (t.onReopen) t.onReopen(t, was); swap(side, function () { side.innerHTML = html(t); }); return; }
      var dc = e.target.closest("[data-decide]");
      if (dc) { decide(t, +dc.dataset.decide); return; }
      var li = e.target.closest(".ws__s"); if (!li) return;
      var i = +li.dataset.step, s = t.steps[i];
      var pk = e.target.closest("[data-pick]"); if (pk) { s.pick = +pk.dataset.pick; redraw(side, t, i); return; }
      var v = e.target.closest("[data-v]");
      if (v) {
        s.text = s.variants[v.dataset.v]; s.v = v.dataset.v.toLowerCase();
        var ta = li.querySelector("[data-text]");
        if (ta && !REDUCE) { ta.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 420 }); setTimeout(function () { redraw(side, t, i); }, 200); } else redraw(side, t, i);
        return;
      }
      var act = e.target.closest("[data-act]"); if (!act) return;
      if (s.kind === "link") {
        if (act.getAttribute("href").charAt(0) === "#") { s.done = true; persist(t); close(); return; }
        // say where you came from; the page you land on shows it with a way back
        var u = new URL(act.getAttribute("href"), location.href), fk = s.from && s.from.charAt(0) === ":" ? (t.from ? t.from + s.from : null) : s.from || t.from;
        if (fk) u.searchParams.set("from", fk);
        act.href = u.pathname.split("/").pop() + u.search + u.hash;
        if (!s.done) { s.done = true; persist(t); }
        if (t.onEvent) t.onEvent("link", s, t);
        return;
      }
      if (s.kind === "email") { s.done = true; s.at = clock(); redraw(side, t, i); if (t.onEvent) t.onEvent("email", s, t); return; }
      s.busy = true; redraw(side, t, i);
      if (t.onEvent) t.onEvent("start", s, t);
      setTimeout(function () {
        s.busy = false; s.done = true;
        if (cur === t) redraw(side, t, i); else persist(t);
        if (t.onEvent) t.onEvent("done", s, t);
      }, s.ms || 2400);
    });
  }
  function decide(t, i) {
    var o = t.opts[i];
    if (o.keep) { t.decided = i; persist(t); }
    var ch = t.steps.filter(function (s) { return s.kind === "choose"; })[0];
    if (t.onDecide) t.onDecide(i, t, ch ? ch.pick : null);
    if (o.keep) { var h = host(); swap(h.side, function () { h.side.innerHTML = html(t); }); }
    else close();
  }

  /* ---------- where you came from ---------- */
  var FROM = {
    "brief": ["the daily brief", "briefing.html#waiting"],
    "memo": ["the options memo", "memo.html#respond"],
    "workflows": ["workflows", "team.html#waiting"],
    "agents": ["Agents at Work", "agents.html#work"],
    "agents-queue": ["your agents’ queue", "agents.html#waiting"]
  };
  function arrive(notes) {
    var k = new URLSearchParams(location.search).get("from"); if (!k) return null;
    var base = k.split(":")[0], f = FROM[base]; if (!f) return null;
    var note = (notes && notes[k]) || "";
    var bar = document.createElement("div");
    bar.className = "from"; bar.setAttribute("role", "status");
    bar.innerHTML = '<div class="from__in"><span class="from__k">From ' + f[0] + "</span>" + (note ? '<span class="from__t">' + note + "</span>" : "") + '<a class="btn-q btn-q--sm" href="' + f[1] + '">Back to ' + f[0] + "</a></div>";
    var main = document.querySelector("main") || document.body;
    main.parentNode.insertBefore(bar, main);
    if (!REDUCE) bar.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: "cubic-bezier(.2,.7,.2,1)" });
    return k;
  }

  window.Work = {
    open: open, close: close, arrive: arrive,
    host: function (h) { H = h; wire(h.side); },
    current: function () { return cur; },
    state: function (t) { restore(t); return t; },
    progress: function (t) { restore(t); var n = needs(t); return { left: need(t), of: n, done: n - need(t), decided: t.decided }; },
    label: function (t, ready) { var p = this.progress(t); return p.left ? p.done + " of " + p.of + (p.of === 1 ? " step" : " steps") + " done" : ready || "Ready for your call"; },
    save: persist
  };
})();
