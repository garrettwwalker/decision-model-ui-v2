/* Your desk (desk.html): the work the agents can't finish without you, given a whole page rather than a side panel.
   The queue on the left, ranked by your priorities; the chosen piece of work across the rest of the page, in parts
   (desk-tasks.js describes them). Beneath, your priorities and risk appetite, which rank the queue and set what Totality
   recommends. Everything persists in localStorage (daybreak.desk); ?task= picks a piece of work, ?from= says where you
   came from (work.js's strip). Every swap eases: the workspace fades and eases to its new height, a part redraws in
   place, the queue glides into its new order. */
(function () {
  var D = window.DESK, REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "daybreak.desk", S = {};
  try { S = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  S.t = S.t || {}; S.pri = S.pri || ["lines", "customers", "cash", "rules"]; S.dial = S.dial || {};
  D.dials.forEach(function (d) { if (S.dial[d.k] == null) S.dial[d.k] = d.pick; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function toast(m) { if (window.DB && DB.toast) DB.toast(m); }
  // a desk clock: 09:05 when the page opens, a few minutes on with each thing you do
  var mins = 9 * 60 + 5;
  function clock(n) { mins += n == null ? 2 : n; return ("0" + Math.floor(mins / 60)).slice(-2) + ":" + ("0" + (mins % 60)).slice(-2); }
  function money(m) { return m >= 10 ? "$" + m.toFixed(1) + "M" : m >= 1 ? "$" + (+m.toFixed(2)) + "M" : m >= 0.1 ? "$" + m.toFixed(2) + "M" : "$" + Math.round(m * 1000) + "k"; }
  // agents are "the Freight Broker", but QA Vision and Totality are names
  function the(n) { return /^(Totality|QA Vision)$/.test(n) ? n : "the " + n; }
  function The(n) { var x = the(n); return x.charAt(0).toUpperCase() + x.slice(1); }
  function av(name) {
    var c = D.agents[name] || "#57524c", i = name === "Totality" ? "T" : name.split(" ").map(function (w) { return w.charAt(0); }).join("").slice(0, 2);
    return '<i class="av" style="background:' + c + '" aria-hidden="true">' + i + "</i>";
  }
  function seg(attr, opts, on, label, cls) {
    return '<span class="sg' + (cls ? " " + cls : "") + '" role="radiogroup" aria-label="' + esc(label) + '"><i class="sg__pill" aria-hidden="true"></i>' + opts.map(function (o, k) {
      return '<button type="button" role="radio" aria-checked="' + (k === on) + '" class="' + (k === on ? "is-on" : "") + '" ' + attr + '="' + k + '">' + o + "</button>";
    }).join("") + "</span>";
  }
  // segmented controls: a white pill slides to the chosen option
  function pills(scope) {
    $$(".sg", scope).forEach(function (g) {
      var p = $(".sg__pill", g), on = $(":scope > .is-on", g);
      if (!p) return;
      if (!on || !on.offsetWidth) { p.style.opacity = "0"; return; }
      p.style.opacity = "1"; p.style.width = on.offsetWidth + "px"; p.style.height = on.offsetHeight + "px";
      p.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)";
      if (!g.classList.contains("is-ready")) requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.add("is-ready"); }); });
    });
  }
  function pick(btn) {
    var g = btn.parentNode;
    $$(":scope > button", g).forEach(function (b) { var on = b === btn; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", on); });
    pills(g.parentNode);
  }
  function fit(scope) { $$("textarea", scope).forEach(function (t) { t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; }); }
  // fade out, draw, ease to the new height while fading in
  function swap(el, render) {
    if (REDUCE || !el.offsetHeight) { render(); pills(el); fit(el); return; }
    var h0 = el.offsetHeight;
    el.style.transition = "opacity .14s ease"; el.style.opacity = "0";
    setTimeout(function () {
      render(); pills(el); fit(el);
      var h1 = el.offsetHeight; el.style.height = h0 + "px"; el.style.overflow = "hidden"; void el.offsetHeight;
      el.style.transition = "height .34s cubic-bezier(.3,.7,.3,1), opacity .24s ease"; el.style.height = h1 + "px"; el.style.opacity = "1";
      setTimeout(function () { el.style.height = el.style.overflow = el.style.transition = ""; }, 360);
    }, 140);
  }

  /* ---------- tasks and their state ---------- */
  var T = D.tasks, BY = {};
  T.forEach(function (t) { BY[t.id] = t; });
  function st(t) {
    var s = S.t[t.id];
    if (!s || s.p.length !== t.parts.length) s = S.t[t.id] = { p: t.parts.map(function () { return {}; }) };
    return s;
  }
  function ps(t, i) { return st(t).p[i]; }
  function done(t) { return st(t).p.every(function (p) { return p.done; }); }
  function started(t) { return st(t).p.some(function (p) { return p.done || p.touched; }); }
  function prog(t) {
    var n = t.parts.length, d = st(t).p.filter(function (p) { return p.done; }).length;
    if (done(t)) return "Done";
    if (n > 1) return d + " of " + n + " parts done";
    return started(t) ? "Under way" : "";
  }
  function rank(t) { var g = S.pri.indexOf(t.goal); return (done(t) ? 100 : 0) + (g < 0 ? 4 : g) * 10 + T.indexOf(t) / 10; }
  function order() { return T.slice().sort(function (a, b) { return rank(a) - rank(b); }); }

  /* ---------- the queue ---------- */
  var Q = $("#queue"), W = $("#work");
  function qCard(t) {
    var sel = S.sel === t.id, d = done(t), pr = prog(t);
    return '<li data-q="' + t.id + '"><button type="button" class="dq__c' + (sel ? " is-on" : "") + (d ? " is-done" : "") + '" aria-pressed="' + sel + '">' +
      '<span class="dq__top"><span class="pill' + (t.kind === "Field check" ? " pill--amber" : "") + '">' + t.kind + "</span>" + (t.hard && !d ? '<span class="pill pill--red">Can’t be undone</span>' : "") + (d ? '<span class="pill pill--green">Done</span>' : "") + "</span>" +
      '<b class="dq__t">' + t.title + "</b>" +
      '<span class="dq__m">' + av(t.agent) + "<span>Due " + t.due + "</span></span>" +
      (pr && !d ? '<span class="dq__p">' + pr + "</span>" : "") + "</button></li>";
  }
  function drawQueue() {
    // the queue glides into its new order (FLIP)
    var was = {};
    $$("li[data-q]", Q).forEach(function (li) { was[li.dataset.q] = li.getBoundingClientRect().top; });
    Q.innerHTML = order().map(qCard).join("");
    if (!REDUCE) $$("li[data-q]", Q).forEach(function (li) {
      var y0 = was[li.dataset.q]; if (y0 == null) return;
      var dy = y0 - li.getBoundingClientRect().top; if (Math.abs(dy) < 1) return;
      li.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,.7,.2,1)" });
    });
    // on narrow screens the queue scrolls sideways: keep the chosen card in view
    inView(!was[S.sel]);
    var n = T.filter(function (t) { return !done(t); }).length, c = $("#w-count");
    c.textContent = n; c.hidden = !n;
  }
  function inView(now) {
    var on = $(".dq__c.is-on", Q);
    if (on && Q.scrollWidth > Q.clientWidth) Q.scrollTo({ left: on.parentNode.offsetLeft - 8, behavior: REDUCE || now ? "auto" : "smooth" });
  }
  Q.addEventListener("click", function (e) {
    var li = e.target.closest("li[data-q]"); if (!li || li.dataset.q === S.sel) return;
    select(li.dataset.q, true);
  });
  function select(id, scroll) {
    S.sel = id; save();
    $$("li[data-q]", Q).forEach(function (li) { var on = li.dataset.q === id, b = $("button", li); b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
    inView(false);
    swap(W, function () { W.innerHTML = workHTML(BY[id]); after(W); });
    var u = new URL(location.href); u.searchParams.set("task", id); history.replaceState(null, "", u);
    if (scroll && innerWidth < 1000) setTimeout(function () { var y = W.getBoundingClientRect().top + scrollY - 90; scrollTo({ top: y, behavior: REDUCE ? "auto" : "smooth" }); }, 160);
  }

  /* ---------- the workspace ---------- */
  var SRC = { brief: ["From the daily brief", "briefing.html#waiting"] };
  function fill(s, t) {
    var v = vars(t);
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
  }
  function vars(t) {
    var v = { time: st(t).at || clock(0) };
    if (t.id === "divert") {
      var p = t.parts[0], s = ps(t, 0), c = 0, pr = 0, bx = 0;
      p.acts.forEach(function (a, k) { if (!(s.off && s.off[k])) { c += a.cost || 0; pr += a.prot || 0; bx += a.boxes || 0; } });
      v.cost = money(c + 0.33); v.prot = money(pr); v.boxes = bx + " boxes";
    }
    return v;
  }
  function headHTML(t) {
    var src = t.src && SRC[t.src];
    return '<header class="dw__h"><p class="dw__k">' + av(t.agent) + "<span>" + t.kind + ", from " + the(t.agent) + "</span>" +
      (src ? '<a class="dw__src" href="' + src[1] + '">' + src[0] + "</a>" : "") + "</p>" +
      '<h3 class="dw__t">' + t.title + '</h3><p class="dw__why">' + t.why + "</p>" +
      '<dl class="dw__f">' + t.figs.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + fill(f[1], t) + "</dd></div>"; }).join("") + "</dl></header>";
  }
  function workHTML(t) {
    return headHTML(t) + t.parts.map(function (p, i) { return partHTML(t, i); }).join("") + footHTML(t);
  }
  function partHTML(t, i) {
    var p = t.parts[i], s = ps(t, i), lock = i > 0 && !ps(t, i - 1).done && !s.done, multi = t.parts.length > 1;
    return '<section class="dp dp--' + p.kind + (s.done ? " is-done" : "") + (lock ? " is-locked" : "") + '" data-part="' + i + '">' +
      '<div class="dp__h">' + (multi ? '<span class="dp__n" aria-hidden="true">' + (s.done ? "" : i + 1) + "</span>" : "") + "<h4>" + p.title + "</h4>" +
      '<span class="dp__by">' + av(p.by) + p.by + "</span></div>" +
      '<div class="dp__b">' + R[p.kind](t, p, s, i, lock) + "</div></section>";
  }
  function footHTML(t) {
    if (!done(t)) return "";
    var next = order().filter(function (x) { return !done(x); })[0];
    return '<div class="dw__foot"><p>' + (next ? "Next on your desk: <b>" + next.title + "</b>" : "Your desk is clear.") + "</p>" +
      (next ? '<button type="button" class="btn btn--primary btn--sm" data-next="' + next.id + '">Open it</button>' : "") + "</div>";
  }
  function after(scope) { pills(scope); fit(scope); $$(".qa__stage", scope).forEach(function (s) { scan(s, 1); }); }

  // redraw one part in place, easing its height
  function redraw(t, i) {
    if (S.sel !== t.id) { save(); drawQueue(); return; }
    var sec = $('.dp[data-part="' + i + '"]', W); if (!sec) return;
    var h0 = sec.offsetHeight, tmp = document.createElement("div"); tmp.innerHTML = partHTML(t, i);
    var nu = tmp.firstChild; sec.replaceWith(nu); after(nu);
    if (!REDUCE) {
      var h1 = nu.offsetHeight; nu.style.height = h0 + "px"; nu.style.overflow = "hidden"; void nu.offsetHeight;
      nu.style.transition = "height .36s cubic-bezier(.3,.7,.3,1)"; nu.style.height = h1 + "px";
      setTimeout(function () { nu.style.height = nu.style.overflow = nu.style.transition = ""; }, 380);
    }
    // the next part unlocks when this one is done; the head's figures follow the plan; the foot appears when all are
    if (ps(t, i).done && t.parts[i + 1] && !ps(t, i + 1).done) redraw(t, i + 1);
    var hd = $(".dw__h", W); if (hd) { var tm = document.createElement("div"); tm.innerHTML = headHTML(t); hd.replaceWith(tm.firstChild); }
    var ft = $(".dw__foot", W), fh = footHTML(t);
    if (fh && !ft) { var tf = document.createElement("div"); tf.innerHTML = fh; var f = tf.firstChild; W.appendChild(f); if (!REDUCE) f.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 360 }); }
    else if (!fh && ft) ft.remove();
    save(); drawQueue();
  }
  function busy(text) { return '<p class="busy">' + text + '<span class="busy__bar"><i></i></span></p>'; }
  function later(ms, fn) { setTimeout(fn, REDUCE ? 200 : ms); }

  /* ---------- the parts ---------- */
  var R = {}, H = {};

  /* a document: clauses with notes in the margin; keep each flagged clause or ask for the fix; your own comments */
  R.doc = function (t, p, s) {
    s.c = s.c || {}; s.notes = s.notes || {};
    p.clauses.forEach(function (c, k) { if (c[3] && s.c[k] == null) s.c[k] = c[3].keep ? 0 : 1; });
    var asks = Object.keys(s.c).filter(function (k) { return s.c[k] === 1; }).length;
    var h = '<div class="doc"><p class="doc__file">' + p.file + '</p><ol class="doc__cl">' + p.clauses.map(function (c, k) {
      var f = c[3], fixed = s.done && f && s.c[k] === 1 && !f.keep, notes = s.notes[k] || [], open = s.open === k && !s.done;
      var body = fixed ? "<del>" + c[2] + "</del> <ins>" + f.fix + "</ins>" : c[2];
      var m = "";
      if (f) {
        m += '<div class="mc"><p class="mc__by">' + av(p.by) + "<b>" + p.by + "</b></p><p>" + f.say + "</p>" +
          (!f.keep ? '<p class="mc__fix"><span>Proposed</span>' + f.fix + "</p>" : "") +
          (s.done ? '<p class="mc__res">' + (s.c[k] === 1 ? (f.keep ? "Straits Polymer wouldn’t move on it; the clause stands." : f.reply) : "Kept as written.") + "</p>"
            : seg("data-c" + k, ["Keep as written", f.keep ? "Ask to change it" : "Ask for the change"], s.c[k], c[1])) + "</div>";
      }
      notes.forEach(function (n) { m += '<p class="mc__note"><b>' + n[0] + "</b> " + (n[1] == null ? '<span class="dots"><i></i><i></i><i></i></span>' : esc(n[1])) + "</p>"; });
      if (open || (f && !s.done)) m += '<span class="mc__in"><input type="text" data-cin="' + k + '" placeholder="' + (f ? "Reply" : "Comment on clause " + c[0]) + '" aria-label="Comment on clause ' + c[0] + '"></span>';
      return '<li class="dc' + (f ? " dc--flag" : "") + (s.done ? " is-res" : "") + (open ? " is-open" : "") + (notes.length ? " has-notes" : "") + '" data-cl="' + k + '">' +
        '<div class="dc__t"' + (s.done ? "" : ' role="button" tabindex="0" aria-label="Comment on clause ' + c[0] + '"') + '><span class="dc__n">' + c[0] + "</span><span><b>" + c[1] + '.</b> <span class="dc__x">' + body + "</span></span></div>" +
        '<div class="dc__m">' + m + "</div></li>";
    }).join("") + "</ol></div>";
    if (s.done) h += '<p class="dp__res">' + p.done + "</p>";
    else if (s.busy) h += busy(The(t.agent) + " is putting the markup to the other side");
    else h += '<div class="dp__foot"><p class="dp__sum">' + (asks ? asks + (asks > 1 ? " changes" : " change") + " to ask for" : "No changes to ask for") + '</p><button type="button" class="btn btn--primary btn--sm" data-send>' + (asks ? "Send the markup" : "Accept as written") + "</button></div>";
    return h;
  };
  H.doc = function (e, t, p, s, i) {
    var c = e.target.closest("[data-c0],[data-c1],[data-c2],[data-c3],[data-c4],[data-c5],[data-c6]");
    if (c) {
      var k = +Object.keys(c.dataset)[0].slice(1); s.c[k] = +c.dataset["c" + k]; s.touched = true; pick(c); save(); drawQueue();
      var sum = $('.dp[data-part="' + i + '"] .dp__sum', W), n = Object.keys(s.c).filter(function (x) { return s.c[x] === 1; }).length;
      if (sum) { sum.textContent = n ? n + (n > 1 ? " changes" : " change") + " to ask for" : "No changes to ask for"; $('.dp[data-part="' + i + '"] [data-send]', W).textContent = n ? "Send the markup" : "Accept as written"; }
      return;
    }
    if (e.target.closest("[data-send]")) {
      s.busy = true; s.touched = true; redraw(t, i);
      later(2600, function () { s.busy = false; s.done = true; st(t).at = clock(); redraw(t, i); });
      return;
    }
    var cl = e.target.closest(".dc__t"); if (!cl || s.done) return;
    var k2 = +cl.parentNode.dataset.cl; s.open = s.open === k2 && !p.clauses[k2][3] ? null : k2; redraw(t, i);
    var inp = $('[data-cin="' + k2 + '"]', W); if (inp) inp.focus();
  };
  function comment(t, i, k, text) {
    var s = ps(t, i), p = t.parts[i]; s.notes[k] = s.notes[k] || []; s.touched = true;
    s.notes[k].push(["You", text]); var row = [p.by, null]; s.notes[k].push(row); s.open = k; redraw(t, i);
    later(1500, function () { row[1] = "Noted. I’ll put it to the other side with the markup and tell you what they say."; redraw(t, i); });
  }

  /* an agent's plan of actions: each can or can't be undone; optional ones on switches; held down to approve */
  R.plan = function (t, p, s, i, lock) {
    s.off = s.off || {}; s.ran = s.ran || {};
    var on = p.acts.filter(function (a, k) { return !s.off[k]; }), hard = on.filter(function (a) { return a.hard; }).length, running = s.run != null && !s.done;
    var h = '<p class="pl__lead">' + p.lead + '</p><ul class="pl">' + p.acts.map(function (a, k) {
      var off = s.off[k], ran = s.ran[k], sel = s.sel === k;
      var ctl = a.opt && s.run == null ? '<label class="switch pa__sw"><input type="checkbox" data-sw="' + k + '"' + (off ? "" : " checked") + (lock ? " disabled" : "") + ' aria-label="' + esc(a.t) + '"><span class="switch__ui"></span></label>' : '<span class="pa__lk" aria-hidden="true">' + (a.hard ? LOCK : "") + "</span>";
      var stt = ran ? '<span class="pill pill--green">Done ' + ran + "</span>" : running && !off && s.run === k ? '<span class="pa__spin" aria-label="Under way"></span>' : off ? '<span class="pill">Skipped</span>' : "";
      return '<li class="pa' + (off ? " is-off" : "") + (sel ? " is-sel" : "") + (ran ? " is-ran" : "") + '" data-a="' + k + '">' + ctl +
        '<div class="pa__w" role="button" tabindex="0" aria-expanded="' + sel + '"><span class="pa__t"><b><span class="strk">' + a.t + "</span></b>" + (a.hard ? '<span class="pill pill--red">Can’t be undone</span>' : '<span class="pill">' + a.undo + "</span>") + "</span>" +
        '<span class="pa__d"><span><span class="pa__dd">' + a.d + "</span></span></span></div>" + '<span class="pa__st">' + stt + "</span></li>";
    }).join("") + "</ul>";
    if (s.done) return h + '<p class="dp__res">' + fill(p.after, t) + "</p>";
    if (running) return h + busy(The(p.by) + " is working through the plan");
    // approving is one click; when a step can't be undone, that click asks once more, naming the steps (a
    // press-and-hold button was disliked, 2026-12-12)
    if (s.confirm && !lock) {
      var names = p.acts.filter(function (a, k) { return a.hard && !s.off[k]; }).map(function (a) { return a.t; });
      return h + '<div class="dp__foot dp__foot--ok"><p class="dp__sum"><b>Can’t be undone:</b> ' + names.join("; ") + ".</p>" +
        '<span class="dp__acts"><button type="button" class="btn-q" data-plan="back">Cancel</button><button type="button" class="btn btn--primary" data-plan="go">Confirm</button></span></div>';
    }
    return h + '<div class="dp__foot"><p class="dp__sum">' + (lock ? "Review the document above first." : on.length + (on.length > 1 ? " steps" : " step") + (hard ? ", " + hard + " that can’t be undone" : "")) + "</p>" +
      '<button type="button" class="btn btn--primary"' + (lock ? " disabled" : "") + ' data-act data-plan="' + (hard ? "ask" : "go") + '">' + p.verb + "</button></div>";
  };
  var LOCK = '<svg viewBox="0 0 16 16" width="22" height="22"><rect x="3" y="7" width="10" height="7" rx="1.6" fill="currentColor"/><path d="M5.2 7V5.3a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  H.plan = function (e, t, p, s, i) {
    var pb = e.target.closest("[data-plan]");
    if (pb) {
      if (pb.dataset.plan === "go") { s.confirm = false; runPlan(t, i); }
      else { s.confirm = pb.dataset.plan === "ask"; redraw(t, i); var f = $('.dp[data-part="' + i + '"] [data-plan]', W); if (f) f.focus(); }
      return;
    }
    var w = e.target.closest(".pa__w");
    if (w) {
      var k = +w.parentNode.dataset.a; s.sel = s.sel === k ? null : k;
      $$(".pa", w.closest(".pl")).forEach(function (li) { var on = +li.dataset.a === s.sel; li.classList.toggle("is-sel", on); $(".pa__w", li).setAttribute("aria-expanded", on); });
      save(); return;
    }
  };
  function runPlan(t, i) {
    var p = t.parts[i], s = ps(t, i), todo = p.acts.map(function (a, k) { return k; }).filter(function (k) { return !s.off[k]; });
    s.run = todo[0]; s.touched = true; redraw(t, i);
    (function next(n) {
      later(n ? 900 : 700, function () {
        s.ran[todo[n]] = clock(1);
        if (n + 1 < todo.length) { s.run = todo[n + 1]; redraw(t, i); next(n + 1); }
        else { s.done = true; st(t).at = s.ran[todo[0]]; redraw(t, i); toast(t.title.replace(/^(\w+)/, "$1") + ": done"); }
      });
    })(0);
  }

  /* a write-back: the record in Halvorsen's system as it is and as it will be, what else it changes, the checks it
     passed, then one button that writes it; Undo restores the earlier version until the next part is done. Written
     changes are shared with the systems page (daybreak.writes). */
  var WKEY = "daybreak.writes";
  function logWrite(t, p, at, undo) {
    try {
      var list = JSON.parse(localStorage.getItem(WKEY) || "[]").filter(function (w) { return w.id !== t.id + ":" + p.rec; });
      if (!undo) list.push({ id: t.id + ":" + p.rec, t: at, sys: p.sysId, rec: p.rec, change: p.fields.filter(function (f) { return f[1] !== f[2]; }).map(function (f) { return f[0] + " " + f[2]; }).slice(0, 2).join("; ").replace(/^./, function (c) { return c; }), by: "You, through " + p.by, ok: "Your call on the desk", undo: "Restores the version from " + p.state.replace(/^.*created (\d\d:\d\d).*$/, "$1") + ".", link: "desk.html?task=" + t.id });
      localStorage.setItem(WKEY, JSON.stringify(list));
    } catch (e) {}
  }
  R.write = function (t, p, s, i, lock) {
    var later = t.parts[i + 1] && ps(t, i + 1).done, after = s.done || s.run;
    var h = '<p class="pl__lead">' + p.lead + "</p>" +
      '<div class="wb"><p class="wb__rec"><b>' + p.sys + "</b><span>" + p.rec + "</span>" + (s.done ? '<span class="pill pill--green">Updated</span>' : '<span class="pill">' + p.state.split(",")[0] + "</span>") + "</p>" +
      '<table class="wb__t"><thead><tr><th>Field</th><th>' + (s.done ? "Before" : "Now in SAP") + "</th><th>" + (s.done ? "In SAP now" : "After") + "</th></tr></thead><tbody>" +
      p.fields.map(function (f) {
        var ch = f[1] !== f[2], mk = f[3] ? ' data-mark="' + f[3] + '"' : "";
        return '<tr class="' + (ch ? "is-ch" : "") + '"><th>' + f[0] + "</th><td>" + (ch ? '<span class="strk' + (after ? " is-on" : "") + (s.run ? " is-draw" : "") + '"' + mk + ">" + f[1] + "</span>" : f[1]) + "</td><td>" + (ch ? "<b" + mk + ">" + f[2] + "</b>" : f[2]) + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<div class="wb__cols"><div><h5>What Else It Changes</h5><ul class="wb__r">' + p.ripple.map(function (r) { return "<li><b>" + r[0] + "</b><span>" + r[1] + "</span></li>"; }).join("") + "</ul></div>" +
      '<div><h5>Checked Before Writing</h5><ul class="wb__c">' + p.checks.map(function (c) { return '<li class="' + (c[1] ? "is-ok" : "is-no") + '"><i aria-hidden="true"></i>' + c[0] + "</li>"; }).join("") + "</ul></div></div>";
    if (s.done) return h + '<p class="dp__res">' + fill(p.after, t).replace("{time}", s.at || "") + "</p>" + (later ? "" : '<div class="dp__foot"><button type="button" class="btn-q" data-wb="undo" data-act>Undo</button></div>');
    if (s.run) return h + busy("Writing to " + p.sys);
    return h + '<div class="dp__foot"><p class="dp__sum">' + (lock ? "Review the document above first." : p.fields.filter(function (f) { return f[1] !== f[2]; }).length + " fields change; nothing is sent to the supplier") + "</p>" +
      '<button type="button" class="btn btn--primary"' + (lock ? " disabled" : "") + ' data-wb="go" data-act>Write to ' + p.sys.split(" ")[0] + "</button></div>";
  };
  H.write = function (e, t, p, s, i) {
    var b = e.target.closest("[data-wb]"); if (!b) return;
    if (b.dataset.wb === "go") {
      s.run = true; s.touched = true; redraw(t, i);
      later(1100, function () { s.run = false; s.done = true; s.at = clock(1); logWrite(t, p, s.at); redraw(t, i); toast("Written to " + p.sys); });
    } else { s.done = false; s.at = null; logWrite(t, p, null, true); redraw(t, i); toast("Restored the earlier version in " + p.sys); }
  };

  /* QA Vision's images: a gallery of lids, a scan to play and scrub, marks you place, its call to agree with or overrule */
  var LIM = 1.2;
  function verdict(s, k) { var L = D.lids[k], qa = L.w <= LIM; return s.over && s.over[k] ? !qa : qa; }
  function lidSVG(L, big, s) {
    var id = "l" + L.n + (big ? "b" : "s"), heat = Math.min(1, Math.max(0.12, (L.w - 0.45) / 0.9));
    function blob(a, r, sz, k) { var x = Math.cos(a * Math.PI / 180) * r, y = Math.sin(a * Math.PI / 180) * r; return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + sz + '" fill="url(#' + id + "h" + k + ')"/>'; }
    var g = '<defs><radialGradient id="' + id + 'p" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#f3efe8"/><stop offset="1" stop-color="#cfc8bc"/></radialGradient>' +
      [0, 1].map(function (k) { return '<radialGradient id="' + id + "h" + k + '"><stop offset="0" stop-color="#db3324" stop-opacity="' + (heat * (k ? 0.7 : 0.95)).toFixed(2) + '"/><stop offset="1" stop-color="#e0861a" stop-opacity="0"/></radialGradient>'; }).join("") +
      '<radialGradient id="' + id + 'k"><stop offset="0" stop-color="#3a342d" stop-opacity=".8"/><stop offset=".55" stop-color="#3a342d" stop-opacity=".35"/><stop offset="1" stop-color="#3a342d" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + id + 'c"><rect class="qa__clip" x="-60" y="-60" width="' + (big ? 0 : 120) + '" height="120"/></clipPath></defs>';
    var ribs = ""; for (var r = 0; r < 12; r++) { var a = r * 30 * Math.PI / 180; ribs += '<line x1="' + (Math.cos(a) * 14).toFixed(1) + '" y1="' + (Math.sin(a) * 14).toFixed(1) + '" x2="' + (Math.cos(a) * 40).toFixed(1) + '" y2="' + (Math.sin(a) * 40).toFixed(1) + '"/>'; }
    var lid = '<rect x="-60" y="-60" width="120" height="120" fill="#2b2723"/><circle r="50" fill="url(#' + id + 'p)"/><circle r="50" fill="none" stroke="#a79f92" stroke-width="2.4"/><circle r="44" fill="none" stroke="#b8b0a3" stroke-width="1"/>' +
      '<g stroke="#bdb5a8" stroke-width=".8">' + ribs + '</g><circle r="14" fill="#e6e0d6" stroke="#a79f92" stroke-width="1.2"/><circle r="5" fill="#cfc8bc"/>' +
      (L.sink ? '<ellipse cx="22" cy="-21" rx="7.5" ry="5" transform="rotate(-38 22 -21)" fill="url(#' + id + 'k)"/>' : "");
    var hm = '<g class="qa__heat" clip-path="url(#' + id + 'c)" style="mix-blend-mode:multiply">' + blob(L.ang, 30, 26 + L.w * 8, 0) + blob(L.ang2, 34, 18 + L.w * 6, 1) + "</g>";
    var pts = "";
    if (big) {
      [0, 60, 120, 180, 240, 300].forEach(function (a, k) { var x = Math.cos(a * Math.PI / 180) * 47, y = Math.sin(a * Math.PI / 180) * 47; pts += '<g class="qa__pt" transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ')"><path d="M-2.5 0H2.5M0 -2.5V2.5"/></g>'; });
      pts += '<line class="qa__scan" x1="-60" y1="-60" x2="-60" y2="60"/>';
      (s.marks && s.marks[L.n - 1] || []).forEach(function (m, k) { pts += '<g class="qa__mk" transform="translate(' + m[0] + " " + m[1] + ')"><circle r="5.5"/><text y="2.3">' + (k + 1) + "</text></g>"; });
    }
    return '<svg class="qa__svg" viewBox="-60 -60 120 120"' + (big ? ' role="img" aria-label="Lid ' + L.n + ' as QA Vision’s camera saw it, with its warpage map"' : ' aria-hidden="true"') + ">" + g + lid + hm + pts + "</svg>";
  }
  R.media = function (t, p, s) {
    s.sel = s.sel == null ? 4 : s.sel; s.over = s.over || {}; s.marks = s.marks || {}; s.mnote = s.mnote || {}; s.call = s.call == null ? 1 : s.call;
    var L = D.lids[s.sel], qa = L.w <= LIM, pass = D.lids.filter(function (x, k) { return verdict(s, k); }).length;
    var gal = '<div class="qa__gal" role="listbox" aria-label="The twelve lids">' + D.lids.map(function (x, k) {
      var v = verdict(s, k);
      return '<button type="button" role="option" class="qa__th' + (k === s.sel ? " is-on" : "") + '" aria-selected="' + (k === s.sel) + '" data-lid="' + k + '">' + lidSVG(x, false, s) +
        '<span class="qa__tl"><b>Lid ' + x.n + '</b><span class="pill' + (v ? "" : " pill--red") + '">' + (v ? "Pass" : "Fail") + "</span></span></button>";
    }).join("") + "</div>";
    var marks = s.marks[s.sel] || [];
    var view = '<div class="qa__view"><div class="qa__stage" data-stage>' + lidSVG(L, true, s) + '<span class="qa__tc"><b>Cell 4, camera 2</b> ' + L.t + "</span></div>" +
      '<div class="qa__vid"><button type="button" class="qa__play" data-play aria-label="Play the scan">' + PLAY + '</button><span class="qa__track" data-seek role="slider" tabindex="0" aria-label="Scan position" aria-valuemin="0" aria-valuemax="6" aria-valuenow="6"><i></i></span><span class="qa__time">0:06 / 0:06</span></div>' +
      '<div class="qa__read"><dl class="qa__dl"><div><dt>Warpage</dt><dd class="' + (L.w > LIM ? "red" : "") + '">' + L.w.toFixed(2) + " mm</dd></div><div><dt>Limit</dt><dd>1.20 mm</dd></div><div><dt>QA Vision’s call</dt><dd>" + (qa ? "Pass" : "Fail") + "</dd></div></dl>" +
      '<div class="qa__ov"><span class="qa__ol">Your call on lid ' + L.n + "</span>" + seg("data-ov", ["Agree, " + (qa ? "pass" : "fail"), "Overrule, " + (qa ? "fail" : "pass")], s.over[s.sel] ? 1 : 0, "Your call on lid " + L.n) + "</div>" +
      (marks.length ? '<ol class="qa__marks">' + marks.map(function (m, k) {
        return '<li><span class="qa__mn">' + (k + 1) + '</span><div><input type="text" data-mnote="' + k + '" value="' + esc(m[2] || "") + '" placeholder="What do you see here?" aria-label="Note on mark ' + (k + 1) + '">' + (m[3] ? '<p class="mc__note"><b>QA Vision</b> ' + (m[3] === 1 ? '<span class="dots"><i></i><i></i><i></i></span>' : m[3]) + "</p>" : "") + "</div></li>";
      }).join("") + "</ol>" : '<p class="qa__hint">Select a spot on the lid to mark it.</p>') + "</div></div>";
    // the twelve lids' warpage against the limit and the digital twin's forecast band
    var X = function (k) { return 30 + k * 40; }, Y = function (w) { return 112 - (w - 0.4) / 1.1 * 100; };
    var ch = '<figure class="qa__ch"><figcaption><b>Warpage, lid by lid</b><span><i class="k-band"></i>The twin’s forecast</span><span><i class="k-lim"></i>The 1.2 mm limit</span></figcaption><svg viewBox="0 0 500 130" role="img" aria-label="Warpage of the twelve lids; ' + pass + ' of 12 pass">' +
      '<rect x="10" y="' + Y(1.15).toFixed(1) + '" width="480" height="' + (Y(0.55) - Y(1.15)).toFixed(1) + '" class="qa__band"/><line x1="10" x2="490" y1="' + Y(LIM) + '" y2="' + Y(LIM) + '" class="qa__lim"/>' +
      D.lids.map(function (x, k) { var v = verdict(s, k); return '<g class="qa__dot' + (v ? "" : " is-fail") + (s.over[k] ? " is-over" : "") + (k === s.sel ? " is-sel" : "") + '" data-lid="' + k + '"><circle cx="' + X(k) + '" cy="' + Y(x.w).toFixed(1) + '" r="' + (k === s.sel ? 6.5 : 5) + '"/><text x="' + X(k) + '" y="126">' + x.n + "</text></g>"; }).join("") + "</svg></figure>";
    var h = '<div class="qa"><div class="qa__l">' + gal + ch + "</div>" + view + "</div>";
    if (s.done) return h + '<p class="dp__res">' + ["Sent at " + s.at + ". The Line Planner has asked Elif to qualify AP-340 as Gebze’s second source.", "Sent at " + s.at + ". The Line Planner has booked a fourth trial on Cell 4, at full speed, for tomorrow at 06:00; QA Vision will check for sink marks too.", "Sent at " + s.at + ". The Line Planner has stopped the AP-340 trials; the Supplier Scout is looking for another grade."][s.call] + "</p>";
    return h + '<div class="dp__foot dp__foot--wrap"><p class="dp__sum">' + pass + " of 12 pass" + (Object.keys(s.over).some(function (k) { return s.over[k]; }) ? " with your calls" : "") + '</p><div class="qa__call">' + seg("data-call", ["Qualify it", "Run trial 4", "Stop trials"], s.call, "Next for AP-340") +
      '<button type="button" class="btn btn--primary btn--sm" data-send>Send to the Line Planner</button></div></div>';
  };
  var PLAY = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>', PAUSE = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor"/><rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor"/></svg>';
  // the scan: a line sweeps across the lid, laying the warpage map behind it; play, pause, or seek along the track
  var vid = { raf: 0, t: 1, playing: false };
  function scan(stage, f) {
    vid.t = f;
    var clip = $(".qa__clip", stage), line = $(".qa__scan", stage), sec = stage.closest(".dp"); if (!clip || !sec) return;
    clip.setAttribute("width", (f * 120).toFixed(1));
    line.setAttribute("x1", (-60 + f * 120).toFixed(1)); line.setAttribute("x2", (-60 + f * 120).toFixed(1)); line.style.opacity = f > 0 && f < 1 ? 1 : 0;
    var tr = $(".qa__track", sec); $("i", tr).style.width = f * 100 + "%"; tr.setAttribute("aria-valuenow", (f * 6).toFixed(1));
    $(".qa__time", sec).textContent = "0:0" + Math.round(f * 6) + " / 0:06";
  }
  function play(stage) {
    var b = $(".qa__play", stage.closest(".dp"));
    if (vid.playing) { vid.playing = false; cancelAnimationFrame(vid.raf); b.innerHTML = PLAY; b.setAttribute("aria-label", "Play the scan"); return; }
    vid.playing = true; b.innerHTML = PAUSE; b.setAttribute("aria-label", "Pause the scan");
    var t0 = performance.now() - (vid.t >= 1 ? 0 : vid.t * 6000);
    (function step(now) {
      if (!vid.playing || !document.contains(stage)) { vid.playing = false; return; }
      var f = Math.min(1, (now - t0) / 6000); scan(stage, f);
      if (f < 1) vid.raf = requestAnimationFrame(step); else { vid.playing = false; b.innerHTML = PLAY; b.setAttribute("aria-label", "Play the scan"); }
    })(performance.now());
  }
  H.media = function (e, t, p, s, i) {
    var th = e.target.closest("[data-lid]");
    if (th) { var k = +th.dataset.lid; if (k !== s.sel) { s.sel = k; s.touched = true; vid.playing = false; redraw(t, i); var st2 = $(".qa__stage", W); if (st2) { scan(st2, 0); play(st2); } } return; }
    if (e.target.closest("[data-play]")) { play($(".qa__stage", W)); return; }
    var tr = e.target.closest("[data-seek]");
    if (tr) { var r = tr.getBoundingClientRect(); vid.playing = false; var b = $(".qa__play", W); b.innerHTML = PLAY; scan($(".qa__stage", W), Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); return; }
    var ov = e.target.closest("[data-ov]");
    if (ov) { s.over[s.sel] = +ov.dataset.ov === 1; s.touched = true; pick(ov); later(260, function () { redraw(t, i); }); return; }
    var cl = e.target.closest("[data-call]"); if (cl) { s.call = +cl.dataset.call; pick(cl); save(); return; }
    if (e.target.closest("[data-send]")) { s.done = true; s.at = clock(); redraw(t, i); return; }
    var svg = e.target.closest(".qa__stage svg");
    if (svg && !s.done) {
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var q = pt.matrixTransform(svg.getScreenCTM().inverse()); if (Math.hypot(q.x, q.y) > 52) return;
      var L = D.lids[s.sel], m = [Math.round(q.x), Math.round(q.y), "", 1], list = s.marks[s.sel] = s.marks[s.sel] || [];
      list.push(m); s.touched = true; redraw(t, i);
      var inp = $$("[data-mnote]", W).pop(); if (inp) inp.focus();
      later(1600, function () {
        m[3] = L.sink && Math.hypot(m[0] - 22, m[1] + 21) < 16 ? "That’s a sink mark, about 0.3 mm deep. My warpage check doesn’t look for them, so I passed it. I’ll check for sink marks from the next trial on."
          : Math.hypot(m[0], m[1]) > 40 ? "That’s the rim, where most of this lid’s warp is. I measured it at the six points shown." : "I see nothing out of spec there, but I’ve flagged it for the operator’s check.";
        redraw(t, i);
      });
    }
  };

  /* Totality's read: its engines, the evidence behind it, what you know, and your own chance */
  var F = D.forecast;
  function corrected(s) {
    var c = F.now;
    F.ev.forEach(function (x, k) { if (s.ev[k]) c -= x[3]; });
    F.know.forEach(function (x, k) { if (s.know[k]) c += x[1]; });
    return Math.max(1, c);
  }
  function blended(s) { var w = [0.1, 0.2, 0.3][s.conf]; return Math.round(corrected(s) * (1 - w) + s.mine * w); }
  R.forecast = function (t, p, s) {
    s.ev = s.ev || {}; s.know = s.know || {}; s.own = s.own || []; s.mine = s.mine == null ? F.now : s.mine; s.conf = s.conf == null ? 1 : s.conf;
    var cor = corrected(s), lock = s.done || s.busy;
    var eng = '<div class="fc__eng">' + F.engines.map(function (e) { return '<div><b class="fc__n">' + e[1] + '%</b><span class="fc__l">' + e[0] + "</span><small>" + e[2] + "</small></div>"; }).join("") +
      '<div class="fc__fused"><b class="fc__n">' + F.now + '%</b><span class="fc__l">Fused</span><small>' + F.declined + "</small></div></div>";
    var ev = '<h5 class="fc__h">The Evidence Behind It</h5><ul class="fc__ev">' + F.ev.map(function (x, k) {
      var eff = x[3] ? '<span class="pill ' + (x[3] > 0 ? "pill--red" : "pill--green") + '">' + (x[3] > 0 ? "+" : "−") + Math.abs(x[3]) + "%</span>" : '<span class="pill">No effect</span>';
      var nw = s.evNew === k ? " is-new" : "";
      return '<li class="' + (s.ev[k] ? "is-off" : "") + nw + '"><div class="fc__w"><b><span class="strk">' + x[0] + "</span></b>" + eff + '<p><span class="strk">' + x[1] + '</span></p><small>From the ' + x[2] + "</small></div>" +
        (lock ? '<span class="pill">' + ["Agreed", "Out of date", "Wrong"][s.ev[k] || 0] + "</span>" : seg("data-ev" + k, ["Agree", "Out of date", "Wrong"], s.ev[k] || 0, x[0])) + "</li>";
    }).join("") + "</ul>";
    s.evNew = null;
    var kn = '<h5 class="fc__h">What You Know</h5><div class="fc__know">' + F.know.map(function (x, k) {
      return '<button type="button" class="chip' + (s.know[k] ? " is-on" : "") + '" aria-pressed="' + !!s.know[k] + '" data-know="' + k + '"' + (lock ? " disabled" : "") + ">" + x[0] + '<span class="pill ' + (x[1] > 0 ? "pill--red" : "pill--green") + '">' + (x[1] > 0 ? "+" : "−") + Math.abs(x[1]) + "%</span></button>";
    }).join("") + "</div>" + s.own.map(function (o) { return '<p class="fc__own"><b>You</b> ' + esc(o) + '<small>Logged as evidence. It counts once an agent confirms it, so it doesn’t move the figures yet.</small></p>'; }).join("") +
      (lock ? "" : '<span class="mc__in fc__in"><input type="text" data-ownk placeholder="Something else you know" aria-label="Something else you know"><button type="button" class="btn-q btn-q--sm" data-addk>Add</button></span>');
    // the scale: Totality's chance, with your corrections, and your own read
    var X = function (v) { return Math.min(100, v * 2) + "%"; };
    var sc = '<div class="fc__sc"><div class="fc__bar"><i class="fc__m fc__m--t" style="left:' + X(F.now) + '"><span>Totality ' + F.now + '%</span></i><i class="fc__m fc__m--c" style="left:' + X(cor) + '"><span>With your corrections ' + cor + '%</span></i><i class="fc__m fc__m--y" style="left:' + X(s.mine) + '"><span>Your read ' + s.mine + "%</span></i></div>" +
      '<p class="fc__ax"><span>0%</span><span>25%</span><span>50%</span></p></div>';
    var mine = '<div class="fc__mine"><div><span class="fc__fl">Your own chance</span><span class="nd"><button type="button" data-nd="-1" aria-label="Lower"' + (lock ? " disabled" : "") + '>−</button><b>' + s.mine + '%</b><button type="button" data-nd="1" aria-label="Higher"' + (lock ? " disabled" : "") + ">+</button></span></div>" +
      "<div><span class=\"fc__fl\">How sure you are</span>" + (lock ? "<b>" + ["Not very", "Fairly", "Very"][s.conf] + "</b>" : seg("data-conf", ["Not very", "Fairly", "Very"], s.conf, "How sure you are")) + "</div></div>";
    var use = s.done ? s.after : cor;
    var dec = '<table class="fc__dec"><thead><tr><th>Resting on it</th><th>Costs</th><th>Protects at ' + use + "%</th></tr></thead><tbody>" + F.decisions.map(function (d) {
      var pr = d[1] * use / F.now; return "<tr><td>" + d[0] + "</td><td>" + money(d[2]) + "</td><td>" + money(pr) + ' <span class="pill ' + (pr > d[2] ? "pill--green" : "pill--red") + '">' + (pr > d[2] ? "Still pays" : "No longer pays") + "</span></td></tr>";
    }).join("") + "</tbody></table>";
    var h = eng + '<div class="fc__cols"><div>' + ev + kn + '</div><div class="fc__side"><h5 class="fc__h">Your Read</h5>' + mine + sc + dec + "</div></div>";
    if (s.done) return h + '<div class="dp__res fc__res">' + av("Totality") + "<p>" + s.reply + "</p></div>";
    if (s.busy) return h + busy("Totality is re-running with your corrections");
    var n = Object.keys(s.ev).filter(function (k) { return s.ev[k]; }).length + Object.keys(s.know).filter(function (k) { return s.know[k]; }).length + s.own.length;
    return h + '<div class="dp__foot"><p class="dp__sum">' + (n ? n + (n > 1 ? " corrections" : " correction") : "No corrections") + (s.mine !== F.now ? ", and your own read of " + s.mine + "%" : "") + '</p><button type="button" class="btn btn--primary btn--sm" data-send>Send to Totality</button></div>';
  };
  H.forecast = function (e, t, p, s, i) {
    var b = e.target.closest("button"); if (!b) return;
    var evk = Object.keys(b.dataset).filter(function (k) { return /^ev\d$/.test(k); })[0];
    if (evk) { var was = !!s.ev[+evk.slice(2)]; s.ev[+evk.slice(2)] = +b.dataset[evk]; s.touched = true; if (was !== !!s.ev[+evk.slice(2)]) s.evNew = +evk.slice(2); pick(b); later(240, function () { redraw(t, i); }); return; }
    if (b.dataset.know != null) { var k = +b.dataset.know; s.know[k] = !s.know[k]; s.touched = true; redraw(t, i); return; }
    if (b.dataset.nd) { s.mine = Math.max(1, Math.min(60, s.mine + +b.dataset.nd)); s.touched = true; redraw(t, i); return; }
    if (b.dataset.conf != null) { s.conf = +b.dataset.conf; pick(b); save(); return; }
    if (b.matches("[data-addk]")) { var inp = $("[data-ownk]", W), v = inp.value.trim(); if (!v) { inp.focus(); return; } s.own.push(v); s.touched = true; redraw(t, i); return; }
    if (b.matches("[data-send]")) {
      s.busy = true; redraw(t, i);
      later(2600, function () {
        s.busy = false; s.done = true; s.after = blended(s);
        var bits = ["Re-ran with your corrections: " + s.after + "%, from " + F.now + "%."];
        F.ev.forEach(function (x, k) { if (s.ev[k]) bits.push("I’ve set aside “" + x[0].toLowerCase() + "” and told the " + x[2] + " why."); });
        F.know.forEach(function (x, k) { if (s.know[k]) bits.push("I’ve asked the " + x[2] + " to check what you know against " + x[3] + ", and I’ll tell you if it doesn’t hold up."); });
        if (s.mine !== F.now) bits.push("Your own read of " + s.mine + "% is in, weighted as a forecaster’s with your record.");
        if (bits.length === 1) bits = ["You agreed with all of it. Totality stays at " + F.now + "%, and your agreement is logged."];
        s.reply = bits.join(" "); redraw(t, i);
      });
    }
  };
  // the board note's figures follow Totality, including your corrections once they're in
  function chance() { var f = S.t.forecast && S.t.forecast.p[0]; return f && f.done ? f.after : F.now; }

  /* the system's eyes and ears: questions only someone at the port can answer, with photos and notes */
  var PH = {};
  R.field = function (t, p, s) {
    s.a = s.a || {}; s.note = s.note || {};
    var ph = PH[t.id] = PH[t.id] || {};
    var h = '<p class="fd__at">' + PIN + "Khor Fakkan port office, from 11:00</p><ol class=\"fd\">" + D.field.map(function (f, k) {
      var a = s.a[k], fx = s.done && a != null && f.fx ? f.fx[a] : null, photos = ph[k] || [];
      return '<li class="fd__q' + (s.done ? " is-sent" : "") + '"><div class="fd__w"><b>' + f.q + "</b><small>" + f.why + "</small>" + (f.worth ? '<span class="pill pill--amber">' + f.worth + "</span>" : "") + "</div>" +
        '<div class="fd__a">' + (f.free ? "" : s.done ? '<p class="fd__ans">' + (a != null ? f.opts[a] : "Not answered") + "</p>" : seg("data-fa" + k, f.opts, a == null ? -1 : a, f.q)) +
        (s.done ? (s.note[k] ? '<p class="fd__nt">' + esc(s.note[k]) + "</p>" : "") : '<textarea rows="1" data-fn="' + k + '" placeholder="' + (f.free ? "What you saw or heard" : "Add a note") + '" aria-label="A note on: ' + esc(f.q) + '">' + esc(s.note[k] || "") + "</textarea>") +
        '<div class="fd__ph">' + photos.map(function (u) { return '<img src="' + u + '" alt="Your photo">'; }).join("") +
        (s.done ? "" : '<label class="btn-q btn-q--sm fd__up">' + CAM + 'Add a photo<input type="file" accept="image/*" capture="environment" data-ph="' + k + '" hidden></label>') + "</div>" +
        (fx ? '<p class="fd__fx">' + (fx[1] ? '<span class="pill ' + (fx[2] === "green" ? "pill--green" : "pill--red") + '">' + fx[1] + "</span>" : "") + fx[0] + "</p>" : s.done && f.free && (s.note[k] || photos.length) ? '<p class="fd__fx">Logged. The Port Agent will check it against the terminal’s own feed and tell you if it changes anything.</p>' : "") +
        "</div></li>";
    }).join("") + "</ol>";
    var need = D.field.filter(function (f, k) { return !f.free && s.a[k] == null; }).length;
    if (s.done) return h + '<p class="dp__res">Sent at ' + s.at + ". Totality took in what you saw; the Freight Broker’s plan and Pune’s figures have moved with it.</p>";
    if (s.busy) return h + busy("The Port Agent is checking what you saw against the feeds");
    return h + '<div class="dp__foot"><p class="dp__sum">' + (need ? need + (need > 1 ? " questions" : " question") + " still open" : "Ready to send") + '</p><button type="button" class="btn btn--primary btn--sm" data-send' + (need ? " disabled" : "") + ">Send what you saw</button></div>";
  };
  var PIN = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M8 15s5-5.1 5-8.6A5 5 0 0 0 3 6.4C3 9.9 8 15 8 15z" fill="currentColor"/><circle cx="8" cy="6.4" r="1.8" fill="#fff"/></svg>';
  var CAM = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 5.2c0-.7.5-1.2 1.2-1.2h1.6L6 2.5h4l1.2 1.5h1.6c.7 0 1.2.5 1.2 1.2v6.6c0 .7-.5 1.2-1.2 1.2H3.2c-.7 0-1.2-.5-1.2-1.2z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="8.3" r="2.4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
  H.field = function (e, t, p, s, i) {
    var b = e.target.closest("button"); if (!b) return;
    var fk = Object.keys(b.dataset).filter(function (k) { return /^fa\d$/.test(k); })[0];
    if (fk) {
      s.a[+fk.slice(2)] = +b.dataset[fk]; s.touched = true; pick(b); save(); drawQueue();
      var need = D.field.filter(function (f, k) { return !f.free && s.a[k] == null; }).length, sb = $('.dp[data-part="' + i + '"] [data-send]', W);
      if (sb) { sb.disabled = !!need; $('.dp[data-part="' + i + '"] .dp__sum', W).textContent = need ? need + (need > 1 ? " questions" : " question") + " still open" : "Ready to send"; }
      return;
    }
    if (b.matches("[data-send]")) { s.busy = true; redraw(t, i); later(2400, function () { s.busy = false; s.done = true; s.at = clock(); redraw(t, i); }); }
  };

  /* a thread with Elif: the Line Planner's draft reply, rewritten or edited, then her answer */
  var TH = D.thread;
  function msg(m, mine) {
    var att = m[4] === "plan" ? planCard() : "";
    return '<li class="tm' + (mine ? " tm--me" : "") + '">' + (mine ? "" : av(m[0])) + '<div class="tm__b"><p class="tm__by"><b>' + m[0] + "</b><span>" + m[1] + (m[2] ? ", " + m[2] : "") + "</span></p><p>" + (m[3] == null ? '<span class="dots"><i></i><i></i><i></i></span>' : esc(m[3])) + "</p>" + att + "</div></li>";
  }
  // the Line Planner's attachment: Cell 4 this week, with A17 where it is and where it would go
  function planCard() {
    var days = ["Tue", "Wed", "Thu", "Fri"], row = function (lab, bars) {
      return '<div class="pc__r"><span>' + lab + '</span><span class="pc__t">' + bars.map(function (b) { return '<i class="' + b[2] + '" style="left:' + b[0] * 25 + "%;width:" + b[1] * 25 + '%">' + (b[3] || "") + "</i>"; }).join("") + "</span></div>";
    };
    return '<div class="pc"><p class="pc__h"><b>Cell 4 this week</b><span>From the Line Planner</span></p><div class="pc__d"><span></span><span class="pc__t">' + days.map(function (d) { return "<em>" + d + "</em>"; }).join("") + "</span></div>" +
      row("Now", [[0, 0.5, "is-trial", "Trial 3"], [0.5, 0.5, "", "B12"], [1, 1, "is-a17", "A17"], [2, 2, "", "C04"]]) +
      row("If A17 moves", [[0, 0.5, "is-trial", "Trial 3"], [0.5, 0.5, "", "B12"], [1, 1, "is-trial", "Trial 4"], [2, 1, "is-a17", "A17"], [3, 1, "", "C04"]]) + "</div>";
  }
  R.thread = function (t, p, s) {
    s.draft = s.draft == null ? TH.draft : s.draft; s.cc = s.cc == null ? true : s.cc;
    var h = '<ol class="th">' + TH.msgs.map(function (m) { return msg(m); }).join("");
    if (s.sent) {
      h += msg(["You", "COO", s.at, s.draft], true);
      (s.replies || []).forEach(function (r) { h += msg(r); });
    }
    h += "</ol>";
    if (!s.sent) {
      h += '<div class="cmp"><p class="cmp__by">' + av(p.by) + "Drafted by the " + p.by + (s.v ? ", " + s.v.toLowerCase() : "") + (s.edited ? ", edited by you" : "") + "</p>" +
        '<textarea data-draft rows="3" aria-label="Your reply to Elif">' + esc(s.draft) + "</textarea>" +
        '<div class="cmp__row"><span class="cmp__chips">' + Object.keys(TH.variants).map(function (k) { return '<button type="button" class="chip" data-var="' + esc(k) + '">' + k + "</button>"; }).join("") + "</span>" +
        '<span class="cmp__chips"><button type="button" class="chip' + (s.cc ? " is-on" : "") + '" aria-pressed="' + s.cc + '" data-cc>Copy Layla</button></span>' +
        '<button type="button" class="btn btn--primary btn--sm" data-send>Send</button></div></div>';
      return h;
    }
    if (s.done) {
      var em = TH.email;
      s.etext = s.etext == null ? em.body : s.etext;
      h += '<div class="em' + (s.esent ? " is-sent" : "") + '"><p class="em__k">' + av(em.by) + "The " + em.by + " has drafted a note to Al Noor" + (s.esent ? ", sent at " + s.eat : ". Optional") + '</p><p class="em__r"><span>To</span><b>' + em.to + '</b></p><p class="em__r"><span>Subject</span><b>' + em.subject + "</b></p>" +
        (s.esent ? '<p class="em__sent">' + esc(s.etext) + "</p>" : '<textarea data-email rows="7" aria-label="The note to Al Noor">' + esc(s.etext) + '</textarea><div class="cmp__row"><span class="ws__out"><span>Open in</span><button type="button" class="ws__ext" data-out="Gmail">Gmail</button><button type="button" class="ws__ext" data-out="Outlook">Outlook</button></span><button type="button" class="btn-q btn-q--sm" data-esend>Send to Al Noor</button></div>') + "</div>";
    }
    return h;
  };
  H.thread = function (e, t, p, s, i) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.var) { s.draft = TH.variants[b.dataset.var]; s.v = b.dataset.var; s.edited = false; s.touched = true; var ta = $("[data-draft]", W); if (ta && !REDUCE) ta.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 420 }); later(200, function () { redraw(t, i); }); return; }
    if (b.matches("[data-cc]")) { s.cc = !s.cc; b.classList.toggle("is-on", s.cc); b.setAttribute("aria-pressed", s.cc); save(); return; }
    if (b.matches("[data-esend]")) { s.esent = true; s.eat = clock(); redraw(t, i); toast("Sent to Al Noor"); return; }
    if (b.matches("[data-send]")) {
      s.sent = true; s.at = clock(); s.touched = true; s.replies = [];
      var a = TH.replies[0], r1 = [a[0], a[1], null, null]; s.replies.push(r1); redraw(t, i);
      later(1800, function () {
        r1[2] = clock(1); r1[3] = a[2];
        if (s.cc) { var r2 = [TH.layla[0], TH.layla[1], null, null]; s.replies.push(r2); redraw(t, i); later(1600, function () { r2[2] = clock(2); r2[3] = TH.layla[2]; s.done = true; redraw(t, i); }); }
        else { s.done = true; redraw(t, i); }
      });
    }
  };

  /* the board note: paragraphs you edit, the Board Writer's suggestions, rewrites on request, figures tied to Totality */
  var DR = D.draft;
  function figs(txt) {
    var p = chance();
    return esc(txt).replace(/\{p\}/g, '<span class="fig" contenteditable="false" data-fig="p">' + p + "%</span>").replace(/\{m\}/g, '<span class="fig" contenteditable="false" data-fig="m">$' + (38.0 * p / 27).toFixed(1) + "M</span>");
  }
  function untag(el) { var c = el.cloneNode(true); $$(".fig", c).forEach(function (f) { f.replaceWith("{" + f.dataset.fig + "}"); }); return c.textContent; }
  R.draft = function (t, p, s) {
    s.paras = s.paras || DR.paras.slice(); s.sug = s.sug || {}; s.selP = s.selP == null ? null : s.selP;
    var prev = s.selS != null && !s.sug[s.selS] ? DR.sugg[s.selS] : null;
    var ed = '<div class="ed"><p class="ed__to"><span>To</span>' + DR.to + '</p><h5 class="ed__h">Hormuz: Where We Stand</h5>' + s.paras.map(function (x, k) {
      if (prev && prev.p === k) return '<p class="ed__p is-prev"><del>' + figs(x) + "</del> <ins>" + figs(prev.text) + "</ins></p>";
      return '<p class="ed__p' + (s.selP === k ? " is-sel" : "") + '" data-p="' + k + '"' + (s.sent ? "" : ' contenteditable="true" spellcheck="true"') + ">" + figs(x) + "</p>";
    }).join("") + '<p class="ed__sig">Chief Operating Officer</p></div>';
    var left = DR.sugg.filter(function (x, k) { return !s.sug[k]; });
    var side = '<div class="ed__side"><h5 class="fc__h">The Board Writer Suggests</h5>' + (left.length ? '<ul class="sgl">' + DR.sugg.map(function (x, k) {
      if (s.sug[k]) return "";
      return '<li><button type="button" class="sgl__b' + (s.selS === k ? " is-on" : "") + '" aria-pressed="' + (s.selS === k) + '" data-sug="' + k + '"><b>' + x.label + "</b><small>Paragraph " + (x.p + 1) + "</small></button></li>";
    }).join("") + "</ul>" + (s.selS != null && !s.sug[s.selS] ? '<div class="sgl__act"><button type="button" class="btn-q btn-q--sm" data-acc="1">Take it</button><button type="button" class="btn-q btn-q--sm" data-acc="0">Leave it</button></div>' : "") : '<p class="ed__none">You’ve been through all of its suggestions.</p>') +
      '<h5 class="fc__h">Rewrite a Paragraph</h5>' + (s.selP != null ? '<p class="ed__sel">Paragraph ' + (s.selP + 1) + '</p><div class="cmp__chips">' + Object.keys(DR.rw).map(function (k) { return '<button type="button" class="chip" data-rw="' + esc(k) + '">' + k + "</button>"; }).join("") + "</div>" : '<p class="ed__none">Select a paragraph in the note.</p>') +
      '<p class="ed__tie"><span class="fig">' + chance() + "%</span> and the loss figure follow Totality’s chance" + (chance() !== F.now ? ", with your corrections" : "") + ".</p></div>";
    var h = '<div class="ed__wrap">' + ed + (s.sent ? "" : side) + "</div>";
    if (s.done) return h + '<p class="dp__res">Sent to Marit Lund’s office at ' + s.at + ". The Board Writer will update the figures if Totality’s chance moves before Thursday’s call.</p>";
    return h + '<div class="dp__foot"><span class="ws__out"><span>Open in</span><button type="button" class="ws__ext" data-out="Google Docs">Google Docs</button><button type="button" class="ws__ext" data-out="Word">Word</button></span><button type="button" class="btn btn--primary btn--sm" data-send>Send to the Chair</button></div>';
  };
  H.draft = function (e, t, p, s, i) {
    var b = e.target.closest("button");
    if (!b) { var pe = e.target.closest(".ed__p[data-p]"); if (pe && s.selP !== +pe.dataset.p) { s.selP = +pe.dataset.p; $$(".ed__p", W).forEach(function (x) { x.classList.toggle("is-sel", x === pe); }); var side = $(".ed__side", W); if (side) { var tmp = document.createElement("div"); tmp.innerHTML = R.draft(t, p, s); side.replaceWith($(".ed__side", tmp)); } save(); } return; }
    if (b.dataset.sug != null) { var k = +b.dataset.sug; s.selS = s.selS === k ? null : k; s.touched = true; redraw(t, i); return; }
    if (b.dataset.acc != null) { var x = DR.sugg[s.selS]; if (b.dataset.acc === "1") s.paras[x.p] = x.text; s.sug[s.selS] = b.dataset.acc === "1" ? "took" : "left"; s.selS = null; redraw(t, i); return; }
    if (b.dataset.rw) { var pp = $('.ed__p[data-p="' + s.selP + '"]', W); s.paras[s.selP] = DR.rw[b.dataset.rw][s.selP]; s.touched = true; if (pp && !REDUCE) pp.animate([{ opacity: 1 }, { opacity: 0.1 }, { opacity: 1 }], { duration: 440 }); later(220, function () { redraw(t, i); }); return; }
    if (b.matches("[data-send]")) { s.sent = s.done = true; s.at = clock(); redraw(t, i); }
  };

  /* ---------- wiring: one listener for every part ---------- */
  W.addEventListener("click", function (e) {
    var o = e.target.closest("[data-out]"); if (o) { toast(o.dataset.out + " isn’t connected yet. Once it is, this opens there."); return; }
    var nx = e.target.closest("[data-next]"); if (nx) { select(nx.dataset.next, true); return; }
    var sec = e.target.closest(".dp"); if (!sec || sec.classList.contains("is-locked") && !e.target.closest(".pa__w")) return;
    var t = BY[S.sel], i = +sec.dataset.part; H[t.parts[i].kind](e, t, t.parts[i], ps(t, i), i);
  });
  W.addEventListener("change", function (e) {
    var t = BY[S.sel]; if (!t) return;
    var sec = e.target.closest(".dp"), i = sec ? +sec.dataset.part : 0, s = ps(t, i);
    if (e.target.matches("[data-sw]")) {
      var k = +e.target.dataset.sw; s.off[k] = !e.target.checked; s.touched = true;
      // let the switch slide before the row redraws
      later(220, function () { if (s.confirm) { s.confirm = false; redraw(t, i); return; } var li = e.target.closest(".pa"); li.classList.toggle("is-off", s.off[k]); var tm = document.createElement("div"); tm.innerHTML = headHTML(t); $(".dw__h", W).replaceWith(tm.firstChild); var sum = $(".dp__sum", sec); if (sum) { var on = t.parts[i].acts.filter(function (a, j) { return !s.off[j]; }), hd = on.filter(function (a) { return a.hard; }).length; sum.textContent = on.length + (on.length > 1 ? " steps" : " step") + (hd ? ", " + hd + " that can’t be undone" : ""); } save(); drawQueue(); });
      return;
    }
    if (e.target.matches("[data-ph]")) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var q = +e.target.dataset.ph, ph = PH[t.id]; ph[q] = (ph[q] || []).concat([URL.createObjectURL(f)]); s.touched = true; redraw(t, i);
    }
  });
  W.addEventListener("input", function (e) {
    var t = BY[S.sel]; if (!t) return;
    var sec = e.target.closest(".dp"), i = sec ? +sec.dataset.part : 0, s = ps(t, i);
    if (e.target.matches("textarea")) fit(e.target.parentNode);
    if (e.target.matches("[data-draft]")) { s.draft = e.target.value; s.edited = true; }
    else if (e.target.matches("[data-email]")) s.etext = e.target.value;
    else if (e.target.matches("[data-fn]")) s.note[+e.target.dataset.fn] = e.target.value;
    else if (e.target.matches("[data-mnote]")) s.marks[s.sel][+e.target.dataset.mnote][2] = e.target.value;
    else if (e.target.matches(".ed__p[data-p]")) s.paras[+e.target.dataset.p] = untag(e.target);
    else return;
    s.touched = true; save();
  });
  W.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var t = BY[S.sel];
    if (e.target.matches("[data-cin]")) {
      e.preventDefault(); var v = e.target.value.trim(); if (!v) return;
      comment(t, +e.target.closest(".dp").dataset.part, +e.target.dataset.cin, v); return;
    }
    if (e.target.matches("[data-ownk]")) { e.preventDefault(); $("[data-addk]", W).click(); return; }
    if (e.target.matches(".dc__t, .pa__w")) { e.preventDefault(); e.target.click(); }
  });

  /* ---------- priorities and risk appetite ---------- */
  var PRI = $("#pri"), EFF = $("#effect"), WT = [1, 0.9, 0.8, 0.7];
  function drawPri() {
    var was = {};
    $$("li", PRI).forEach(function (li) { was[li.dataset.g] = li.getBoundingClientRect().top; });
    PRI.innerHTML = S.pri.map(function (g, k) {
      return '<li data-g="' + g + '" tabindex="0" aria-label="' + esc(D.goals[g]) + ", priority " + (k + 1) + ' of 4. Use the arrow keys to move it."><span class="pri__n">' + (k + 1) + "</span><b>" + D.goals[g] + '</b><span class="pri__grip" aria-hidden="true">' + GRIP + "</span></li>";
    }).join("");
    if (!REDUCE) $$("li", PRI).forEach(function (li) {
      var y0 = was[li.dataset.g]; if (y0 == null || li.classList.contains("is-drag")) return;
      var dy = y0 - li.getBoundingClientRect().top; if (Math.abs(dy) > 1) li.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.3,.7,.2,1)" });
    });
  }
  var GRIP = '<svg viewBox="0 0 12 16" width="10" height="14"><g fill="currentColor"><circle cx="3" cy="3" r="1.4"/><circle cx="9" cy="3" r="1.4"/><circle cx="3" cy="8" r="1.4"/><circle cx="9" cy="8" r="1.4"/><circle cx="3" cy="13" r="1.4"/><circle cx="9" cy="13" r="1.4"/></g></svg>';
  function move(g, to) {
    var from = S.pri.indexOf(g); to = Math.max(0, Math.min(S.pri.length - 1, to)); if (from === to) return false;
    S.pri.splice(from, 1); S.pri.splice(to, 0, g); return true;
  }
  function changed() { save(); drawQueue(); drawEffect(); }
  // drag a priority into place; the others make room as it passes
  var drag = null;
  PRI.addEventListener("pointerdown", function (e) {
    var li = e.target.closest("li"); if (!li) return;
    e.preventDefault(); li.setPointerCapture(e.pointerId);
    drag = { g: li.dataset.g, y: e.clientY, h: li.offsetHeight + 8, li: li }; li.classList.add("is-drag");
  });
  PRI.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var dy = e.clientY - drag.y, steps = Math.round(dy / drag.h);
    if (steps && move(drag.g, S.pri.indexOf(drag.g) + steps)) {
      drag.y += steps * drag.h; drawPri(); drag.li = $('li[data-g="' + drag.g + '"]', PRI); drag.li.classList.add("is-drag"); dy = e.clientY - drag.y;
    }
    drag.li.style.transform = "translateY(" + dy + "px)";
  });
  function drop() {
    if (!drag) return;
    var li = drag.li; li.classList.remove("is-drag"); li.style.transform = "";
    if (!REDUCE) li.animate([{ transform: getComputedStyle(li).transform === "none" ? "none" : getComputedStyle(li).transform }, { transform: "none" }], { duration: 200 });
    drag = null; changed();
  }
  PRI.addEventListener("pointerup", drop); PRI.addEventListener("pointercancel", drop);
  PRI.addEventListener("keydown", function (e) {
    var li = e.target.closest("li"); if (!li || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    if (move(li.dataset.g, S.pri.indexOf(li.dataset.g) + (e.key === "ArrowUp" ? -1 : 1))) { drawPri(); $('li[data-g="' + li.dataset.g + '"]', PRI).focus(); changed(); }
  });

  function drawDials() {
    $("#dials").innerHTML = D.dials.map(function (d) {
      return '<div class="dl"><span class="dl__l">' + d.label + "</span>" + seg("data-dial-" + d.k, d.opts, S.dial[d.k], d.label) + '<small class="dl__n">' + d.note[S.dial[d.k]] + "</small></div>";
    }).join("");
    pills($("#dials"));
  }
  $("#dials").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var k = Object.keys(b.dataset)[0].replace(/^dial/, "").toLowerCase(), d = D.dials.filter(function (x) { return x.k === k; })[0];
    S.dial[k] = +b.dataset[Object.keys(b.dataset)[0]]; pick(b);
    $(".dl__n", b.closest(".dl")).textContent = d.note[S.dial[k]];
    changed();
  });

  // what Totality recommends given your priorities and appetite
  function recs() {
    var act = D.dials[0].v[S.dial.act], spend = D.dials[1].v[S.dial.spend];
    return D.decisions.map(function (d) {
      var w = WT[S.pri.indexOf(d[4])], ratio = d[1] / (d[2] * w), on = d[3] >= act && ratio <= spend;
      var why = d[3] < act ? "Its risk is at " + d[3] + "%, under your " + act + "%" : ratio > spend ? "Costs " + Math.round(ratio * 100) + "¢ for each dollar it protects, weighted by your priorities" : "Costs " + Math.round(ratio * 100) + "¢ for each dollar it protects";
      return { d: d, on: on, why: why };
    });
  }
  var lastRec = null;
  function drawEffect() {
    var r = recs(), on = r.filter(function (x) { return x.on; }), cost = 0, prot = 0;
    on.forEach(function (x) { cost += x.d[1]; prot += x.d[2]; });
    var top = order()[0], auto = D.dials[2];
    var flips = lastRec ? r.filter(function (x, k) { return x.on !== lastRec[k]; }).length : 0;
    var prev = $$(".ef__f dd", EFF).map(function (dd) { return dd.textContent; });
    EFF.innerHTML = '<h3 class="sub">What Totality Recommends</h3>' +
      '<dl class="ef__f"><div><dt>Spend</dt><dd>' + money(cost) + "</dd></div><div><dt>Protects</dt><dd>" + money(prot) + "</dd></div><div><dt>Recommended</dt><dd>" + on.length + " of " + r.length + "</dd></div></dl>" +
      '<ul class="ef">' + r.map(function (x, k) {
        return '<li class="' + (x.on ? "is-on" : "") + (lastRec && lastRec[k] !== x.on ? " is-flip" : "") + '"><div><b>' + x.d[0] + "</b><small>" + x.why + '.</small></div><span class="pill' + (x.on ? " pill--green" : "") + '">' + (x.on ? "Recommend" : "Hold") + "</span></li>";
      }).join("") + "</ul>" +
      '<p class="ef__n">Your desk leads with <b>' + top.title + "</b>. " + auto.note[S.dial.auto] + "." + (flips ? " " + flips + (flips > 1 ? " recommendations" : " recommendation") + " changed." : "") + "</p>";
    lastRec = r.map(function (x) { return x.on; });
    if (window.CountFrom) $$(".ef__f dd", EFF).forEach(function (dd, k) { CountFrom(dd, prev[k]); });
  }

  /* ---------- start ---------- */
  var want = new URLSearchParams(location.search).get("task");
  S.sel = BY[want] ? want : BY[S.sel] ? S.sel : order()[0].id;
  drawQueue();
  W.innerHTML = workHTML(BY[S.sel]); after(W);
  drawPri(); drawDials(); drawEffect();
  window.addEventListener("resize", function () { pills(document); });
  if (window.Work) Work.arrive({
    "brief:bridge": "The bridge-buy is the Singapore resin order, ready for your signature.",
    "brief:divert": "The diversion is the Freight Broker’s plan, waiting for your approval.",
    "brief:cover": "The war-risk binder and Treasury’s plan to bind it.",
    "agents-queue": "Bigger changes your agents queued, worked here in full.",
    "systems": "The draft written back to Halvorsen’s systems waits on this decision."
  });
  if (want && BY[want]) setTimeout(function () { var y = $("#waiting").getBoundingClientRect().top + scrollY - 80; scrollTo({ top: y, behavior: "auto" }); }, 0);
})();
