/* Work: a decision done as work with the agents, not a quick sign-off. Shared by the brief, the memo, workflows, and the
   agents page. A task opens in a side panel that slides in from the right:
     What the agents see  Totality's chance for the question behind it, its trend, what the information agents have
                          surfaced (each with its effect on the chance), and what would change the call
     steps                set (terms you choose; drafts and figures follow them), research (an agent answers, and you can
                          ask follow-ups or your own question), doc (markup: for each flagged clause you accept it or ask
                          for the fix), check and approval (a message you edit to a named person, who replies), email (an
                          agent's draft you edit or have rewritten), choose, and link (elsewhere on Penumbra)
     Add a step           your own step, given to one of the task's agents or people
     Your call            revisit if the chance passes a level you set, who's kept in the loop, a note for the record,
                          and the go-ahead, disabled until the needed steps are done; saying no never waits
   Each step and the task can be opened in outside tools (Google Docs, Gmail, Slack ...). Those aren't connected yet,
   so they say so. Everything persists in localStorage (daybreak.work), so a task reads the same wherever it's opened.
   Pages call Work.open(task); the agents page hands the panel its own drawer through Work.host(). Work.arrive() reads
   ?from= and shows a strip under the top bar naming where you came from, with a way back. */
(function () {
  var REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KIND = { set: "Your terms", research: "Research", doc: "Document", check: "On the floor", email: "Email", approval: "Approval", link: "On Penumbra", choose: "Choose" };
  var OUT = { email: ["Gmail", "Outlook"], doc: ["Google Docs", "Word"], check: ["Slack", "Teams"], approval: ["Slack", "Teams"] };
  var KEY = "daybreak.work", saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  function persist(t) {
    if (t.nosave) return;
    saved[t.id] = { d: t.decided, vals: t.vals, cond: t.cond, extra: t.extra,
      s: t.steps.map(function (s) { return { done: s.done, text: s.edited ? s.text : null, pick: s.pick, v: s.v, at: s.at, lc: s.lc, asked: s.asked }; }) };
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
  }
  function restore(t) {
    if (t._restored) return; t._restored = true;
    t.vals = t.vals || {};
    t.steps.forEach(function (s) { if (s.kind === "set") s.fields.forEach(function (f) { if (t.vals[f.k] == null) t.vals[f.k] = f.opts[f.pick || 0]; }); });
    var r = saved[t.id]; if (!r || !r.s || Array.isArray(r.s[0])) return;
    if (r.d != null) t.decided = r.d;
    if (r.vals) Object.assign(t.vals, r.vals);
    if (r.cond) t.cond = r.cond;
    if (r.extra) r.extra.forEach(function (x) { t.steps.push(x); });
    t.extra = r.extra || null;
    r.s.forEach(function (x, i) {
      var s = t.steps[i]; if (!s || !x) return;
      s.done = !!x.done; if (x.text) { s.text = x.text; s.edited = true; } s.pick = x.pick || 0; s.v = x.v; s.at = x.at; s.lc = x.lc; s.asked = x.asked;
    });
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function clock() { var d = new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  // drafts and figures carry {terms} that follow what you set
  function fill(str, t) { return String(str).replace(/\{(\w+)\}/g, function (m, k) { return t.vals && t.vals[k] != null ? t.vals[k] : m; }); }
  function toast(msg) { if (window.DB && DB.toast) DB.toast(msg); }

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
  // each segmented choice has a white pill that slides to the chosen option
  function pills(scope) {
    if (!scope) return;
    scope.querySelectorAll(".ws__seg").forEach(function (seg) {
      var pill = seg.querySelector(":scope > .ws__pill");
      if (!pill) { pill = document.createElement("i"); pill.className = "ws__pill"; pill.setAttribute("aria-hidden", "true"); seg.insertBefore(pill, seg.firstChild); }
      slideTo(seg);
      if (!seg.classList.contains("is-ready")) requestAnimationFrame(function () { requestAnimationFrame(function () { seg.classList.add("is-ready"); }); });
    });
  }
  function slideTo(seg) {
    var pill = seg.querySelector(":scope > .ws__pill"), on = seg.querySelector(":scope > .is-on");
    if (!pill) return;
    if (!on || !on.offsetWidth) { pill.style.opacity = "0"; return; }
    pill.style.opacity = "1"; pill.style.width = on.offsetWidth + "px"; pill.style.height = on.offsetHeight + "px";
    pill.style.transform = "translate(" + on.offsetLeft + "px, " + on.offsetTop + "px)";
  }
  function choose(btn) {
    var seg = btn.parentNode;
    seg.querySelectorAll(":scope > button").forEach(function (x) { var on = x === btn; x.classList.toggle("is-on", on); x.setAttribute("aria-checked", on); });
    slideTo(seg);
  }
  window.addEventListener("resize", function () { if (cur) pills(host().side); });
  function host() { return H || ownPanel(); }
  function close() { var h = host(), t = cur; cur = null; h.shut(); if (t && t.onClose) t.onClose(t); }

  function open(t) {
    restore(t);
    var h = host(), was = cur; cur = t;
    t.steps.forEach(prep);
    if (!t.cond) t.cond = { at: t.intel ? t.intel.now + (t.intel.up === false ? -8 : 8) : null, loop: {}, note: "" };
    if (h.isOpen() && was !== t) swap(h.side, function () { h.side.innerHTML = html(t); });
    else h.side.innerHTML = html(t);
    if (!h.isOpen()) h.open();
    fit(h.side); pills(h.side);
    if (t.onOpen) t.onOpen(t);
  }
  function prep(s) {
    if (s.kind === "choose") { s.pick = s.pick || 0; s.done = true; }
    if (s.kind === "set") s.done = true;
    if (s.kind === "email" && !s.tpl) s.tpl = s.body || s.text;
    if ((s.kind === "check" || s.kind === "approval") && !s.tpl) s.tpl = s.msg || s.text;
    if (s.kind === "doc") s.lc = s.lc || s.lines.map(function (l) { return l[0] === "flag" ? 1 : 0; });
  }
  function swap(el, render) {
    if (REDUCE) { render(); return; }
    var h0 = el.offsetHeight;
    el.style.transition = "opacity .14s ease"; el.style.opacity = "0";
    setTimeout(function () {
      render(); fit(el); pills(el);
      var h1 = el.offsetHeight; el.style.height = h0 + "px"; el.style.overflow = "hidden"; void el.offsetHeight;
      el.style.transition = "height .3s cubic-bezier(.3,.7,.3,1), opacity .22s ease"; el.style.height = h1 + "px"; el.style.opacity = "1";
      setTimeout(function () { el.style.height = el.style.overflow = el.style.transition = ""; }, 320);
    }, 140);
  }

  /* ---------- drawing ---------- */
  function need(t) { return t.steps.filter(function (s) { return s.need && !s.done; }).length; }
  function needs(t) { return t.steps.filter(function (s) { return s.need; }).length; }
  function text(s, t) { return s.edited ? s.text : fill(s.tpl || "", t); }
  function html(t) {
    return '<p class="ws__kk">' + t.kicker + '</p><h3 class="ws__t">' + t.title + "</h3>" + (t.text ? '<p class="ws__p">' + t.text + "</p>" : "") +
      intel(t) +
      (t.facts ? '<div class="ws__facts">' + t.facts + "</div>" : "") + figs(t) +
      '<ol class="ws">' + t.steps.map(function (s, i) { return step(t, s, i); }).join("") + "</ol>" + adder(t) + call(t);
  }
  function figs(t) {
    var f = (t.figs || []).concat(t.figsFor ? t.figsFor(t.vals) : []);
    return f.length ? '<dl class="ws__f">' + f.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + fill(x[1], t) + "</dd></div>"; }).join("") + "</dl>" : "";
  }

  // what the information and forecasting agents are surfacing for the question behind the task
  function intel(t) {
    var I = t.intel; if (!I) return "";
    var sig = (t.signals || []).concat(I.signals || []), first = sig.slice(0, 2), rest = sig.slice(2);
    var pts = (I.series || []).concat([I.now]), max = Math.max.apply(null, pts), min = Math.min.apply(null, pts), W = 120, Hh = 30;
    if (max === min) max = min + 1;
    var xy = pts.map(function (v, i) { return [(i / (pts.length - 1) * W).toFixed(1), (Hh - (v - min) / (max - min) * Hh).toFixed(1)]; });
    var spark = '<svg class="wi__sp" viewBox="-4 -4 ' + (W + 8) + " " + (Hh + 8) + '" aria-hidden="true"><polyline points="' + xy.map(function (p) { return p.join(","); }).join(" ") + '"/><circle cx="' + xy[xy.length - 1][0] + '" cy="' + xy[xy.length - 1][1] + '" r="3"/></svg>';
    function row(x) {
      var e = x[3] || "", cls = /^\+/.test(e) ? "up" : /^[−-]/.test(e) ? "down" : "flat";
      return '<li><span class="wi__w"><b>' + x[0] + "</b>" + (x[2] ? '<span class="wi__at">' + x[2] + "</span>" : "") + (e ? '<span class="wi__e wi__e--' + cls + '">' + e + "</span>" : "") + '</span><span class="wi__x">' + x[1] + "</span></li>";
    }
    var more = rest.length ? "Show " + rest.length + " more from the agents" : "What would change the call";
    return '<section class="wi" aria-label="What the agents see"><p class="ws__l">What the agents see</p><div class="wi__top"><div><p class="wi__q">' + I.label + '</p><p class="wi__p"><b>' + I.now + "%</b>" + (I.delta ? '<span class="wi__d">' + I.delta + "</span>" : "") + "</p></div>" + spark + "</div>" +
      '<ul class="wi__sig">' + first.map(row).join("") + "</ul>" +
      '<div class="wi__more"><div><ul class="wi__sig">' + rest.map(row).join("") + "</ul>" + (t.flip || I.flip ? '<p class="wi__flip"><b>What would change the call</b> ' + (t.flip || I.flip) + "</p>" : "") + "</div></div>" +
      '<button type="button" class="ws__more" data-intel data-was="' + more + '" aria-expanded="false">' + more + "</button></section>";
  }

  function outs(kind) {
    var o = OUT[kind]; if (!o) return "";
    return '<span class="ws__out"><span>Open in</span>' + o.map(function (x) { return '<button type="button" class="ws__ext" data-out="' + x + '">' + x + "</button>"; }).join("") + "</span>";
  }
  function step(t, s, i) {
    var lit = s.done && s.kind !== "choose" && s.kind !== "set";
    var head = '<li class="ws__s' + (lit ? " is-done" : "") + (s.busy ? " is-busy" : "") + '" data-step="' + i + '"><div class="ws__h"><span class="ws__n" aria-hidden="true">' + (lit ? "" : i + 1) + '</span><span class="ws__ht"><span class="ws__kind">' + (s.label || KIND[s.kind]) + (s.need || s.kind === "set" || s.mine ? "" : ", optional") + "</span><b>" + s.title + "</b></span></div>";
    var b = "", who = s.agent || "";
    if (s.kind === "set") {
      b = s.fields.map(function (f) {
        var v = t.vals[f.k];
        return '<div class="ws__fld"><span class="ws__fl">' + f.label + '</span><span class="ws__seg ws__seg--wrap" role="radiogroup" aria-label="' + esc(f.label) + '">' + f.opts.map(function (o) {
          return '<button type="button" role="radio" aria-checked="' + (o === v) + '" class="' + (o === v ? "is-on" : "") + '" data-val="' + esc(f.k) + '" data-o="' + esc(o) + '">' + o + "</button>";
        }).join("") + "</span>" + (f.note ? '<small class="ws__fn">' + fill(f.note, t) + "</small>" : "") + "</div>";
      }).join("");
    } else if (s.kind === "research") {
      b = '<p class="ws__q">' + s.q + "</p>" + (s.done ? '<p class="ws__ans"><b>' + who + "</b> " + s.result + "</p>" : s.busy ? '<p class="ws__busy">' + who + ' is looking into it<span class="ws__bar"><i></i></span></p>' : '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act>Ask ' + (s.ask || who) + "</button></div>");
      if (s.done) {
        (s.asked || []).forEach(function (a) { b += '<p class="ws__fq">' + esc(a[0]) + "</p>" + (a[1] ? '<p class="ws__ans"><b>' + who + "</b> " + esc(a[1]) + "</p>" : '<p class="ws__busy">' + who + ' is looking into it<span class="ws__bar"><i></i></span></p>'); });
        var left = (s.follow || []).filter(function (f) { return !(s.asked || []).some(function (a) { return a[0] === f[0]; }); });
        b += '<div class="ws__ask">' + (left.length ? '<div class="ws__chips">' + left.map(function (f) { return '<button type="button" class="ws__chip" data-fq="' + esc(f[0]) + '">' + f[0] + "</button>"; }).join("") + "</div>" : "") +
          '<span class="ws__in"><input type="text" class="ws__inp" data-own placeholder="Ask ' + esc(who) + ' something else" aria-label="Ask ' + esc(who) + ' a question"><button type="button" class="btn-q btn-q--sm" data-ownq>Ask</button></span></div>';
      }
    } else if (s.kind === "doc") {
      var flags = s.lines.some(function (l) { return l[0] === "flag"; });
      b = (s.note ? '<p class="ws__q">' + s.note + "</p>" : "") + '<ul class="ws__doc">' + s.lines.map(function (l, k) {
        var fixed = s.done && l[2] && s.lc[k] === 1, st = fixed ? "added" : s.done && l[0] === "flag" ? "ok" : l[0], tx = fixed ? l[3] : l[1];
        var ch = !s.done && !s.busy && l[0] === "flag" ? '<span class="ws__seg ws__lc" role="radiogroup" aria-label="' + esc(l[1]) + '"><button type="button" role="radio" aria-checked="' + (s.lc[k] === 0) + '" class="' + (s.lc[k] === 0 ? "is-on" : "") + '" data-lc="' + k + '" data-c="0">Accept</button><button type="button" role="radio" aria-checked="' + (s.lc[k] === 1) + '" class="' + (s.lc[k] === 1 ? "is-on" : "") + '" data-lc="' + k + '" data-c="1">' + (l[4] || s.fix) + "</button></span>" : "";
        return '<li class="ws__ln ws__ln--' + st + '"><span>' + fill(tx, t) + "</span>" + ch + "</li>";
      }).join("") + "</ul>" +
        (s.done ? '<p class="ws__ans">' + (!flags ? s.after || "Read and filed." : s.lc.some(function (c, k) { return c === 1 && s.lines[k][0] === "flag"; }) ? s.after || "Done." : "Accepted as drafted.") + "</p>" : s.busy ? '<p class="ws__busy">' + (who || "The agents") + ' is negotiating it<span class="ws__bar"><i></i></span></p>' :
          '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act>' + (flags ? "Send the markup" : s.fix || "Looks right") + "</button>" + outs("doc") + "</div>");
    } else if (s.kind === "check" || s.kind === "approval") {
      b = '<p class="ws__to"><span>To</span><b>' + s.to + "</b></p>" + (s.done || s.busy ? '<p class="ws__sent">' + esc(text(s, t)) + "</p>" : '<textarea class="ws__ta" data-text rows="3">' + esc(text(s, t)) + "</textarea>") +
        (s.done ? '<p class="ws__ans"><b>' + s.first + "</b> " + s.reply + "</p>" : s.busy ? '<p class="ws__busy">Waiting for ' + s.first + '<span class="ws__bar"><i></i></span></p>' : '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act>' + (s.send || "Send to " + s.first) + "</button>" + outs(s.kind) + "</div>");
    } else if (s.kind === "email") {
      b = '<p class="ws__to"><span>To</span><b>' + s.to + '</b></p><p class="ws__to"><span>Subject</span><b>' + fill(s.subject, t) + "</b></p>" +
        (s.done ? '<p class="ws__sent">' + esc(text(s, t)) + '</p><p class="ws__ans">' + (s.saved || "Sent") + " at " + (s.at || clock()) + ".</p>" :
          '<p class="ws__by">Drafted by ' + who + (s.v ? ", " + s.v : "") + (s.edited ? ", edited by you" : "") + '</p><textarea class="ws__ta" data-text rows="6">' + esc(text(s, t)) + "</textarea>" +
          (s.variants ? '<div class="ws__chips">' + Object.keys(s.variants).map(function (k) { return '<button type="button" class="ws__chip" data-v="' + esc(k) + '">' + k + "</button>"; }).join("") + "</div>" : "") +
          '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-act>' + (s.send || "Send") + "</button>" + outs("email") + "</div>");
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

  // your own step, handed to one of the task's agents or people
  function whoOf(t) {
    var w = [];
    t.steps.forEach(function (s) {
      if (s.agent && w.indexOf(s.agent) < 0 && s.agent !== "Totality") w.push(s.agent);
      if (s.to && s.first && s.to.indexOf(",") > 0 && w.indexOf(s.to) < 0) w.push(s.to);
    });
    return w;
  }
  function adder(t) {
    if (t.decided != null) return "";
    var w = whoOf(t); if (!w.length) return "";
    return '<div class="ws__add"><p class="ws__l">Add a step</p><input type="text" class="ws__inp" data-addt placeholder="What needs doing" aria-label="A step to add">' +
      '<span class="ws__seg ws__seg--wrap" role="radiogroup" aria-label="Who does it">' + w.map(function (x, k) { return '<button type="button" role="radio" aria-checked="' + (k === 0) + '" class="' + (k === 0 ? "is-on" : "") + '" data-addw="' + esc(x) + '">' + x.split(",")[0] + "</button>"; }).join("") + "</span>" +
      '<div class="ws__act"><button type="button" class="btn-q btn-q--sm" data-add>Add the step</button></div></div>';
  }

  function call(t) {
    var gate = need(t), c = t.cond || {}, ppl = whoOf(t).filter(function (x) { return x.indexOf(",") > 0; });
    if (t.decided != null) {
      var o = t.opts[t.decided];
      var extra = (c.at != null && t.intel ? "Revisit if the chance passes " + c.at + "%. " : "") + (Object.keys(c.loop || {}).length ? "Kept in the loop: " + Object.keys(c.loop).map(function (x) { return x.split(",")[0]; }).join(", ") + ". " : "") + (c.note ? "Note: " + esc(c.note) : "");
      return '<div class="ws__call"><p class="ws__l">Your call</p><p class="ws__done">' + (o.done || o.label) + (extra ? "<small>" + extra + "</small>" : "") + "</p>" + record() + '<div class="ws__btns"><button type="button" class="btn-q btn-q--sm" data-reopen>' + (t.reopen || "Reopen") + "</button></div></div>";
    }
    return '<div class="ws__call"><p class="ws__l">Your call</p>' +
      (t.intel && c.at != null ? '<div class="ws__fld"><span class="ws__fl">Revisit if the chance passes</span><span class="ws__nd"><button type="button" data-nd="-1" aria-label="Lower">−</button><b>' + c.at + '%</b><button type="button" data-nd="1" aria-label="Higher">+</button></span><small class="ws__fn">Totality has it at ' + t.intel.now + "% now.</small></div>" : "") +
      (ppl.length ? '<div class="ws__fld"><span class="ws__fl">Keep in the loop</span><span class="ws__tog">' + ppl.map(function (p) { var on = c.loop && c.loop[p]; return '<button type="button" aria-pressed="' + !!on + '" class="ws__chip' + (on ? " is-on" : "") + '" data-loop="' + esc(p) + '">' + p.split(",")[0] + "</button>"; }).join("") + "</span></div>" : "") +
      '<textarea class="ws__ta ws__note" data-note rows="2" placeholder="Note for the record" aria-label="Note for the record">' + esc(c.note || "") + "</textarea>" +
      (gate ? '<p class="ws__gate">' + gate + (gate > 1 ? " steps" : " step") + " left before you can " + (t.opts[0].verb || t.opts[0].label.toLowerCase()) + ".</p>" : "") +
      '<div class="ws__btns">' + t.opts.map(function (o, i) {
        return '<button type="button" class="' + (i === 0 ? "btn btn--primary btn--sm" : "btn-q btn-q--sm") + '" data-decide="' + i + '"' + (i === 0 && gate && !o.free ? " disabled" : "") + ">" + o.label + "</button>";
      }).join("") + "</div>" + record() + "</div>";
  }
  function record() {
    return '<p class="ws__out ws__out--rec"><span>Keep a record in</span>' + ["Google Docs", "Google Calendar", "Asana"].map(function (x) { return '<button type="button" class="ws__ext" data-out="' + x + '">' + x + "</button>"; }).join("") + "</p>";
  }
  // drafts grow to fit their text rather than scroll inside the panel
  function fit(scope) { scope.querySelectorAll(".ws__ta").forEach(function (t) { t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; }); }

  function redraw(side, t, i) {
    var li = side.querySelector('.ws__s[data-step="' + i + '"]'); if (!li) return;
    var h0 = li.offsetHeight, tmp = document.createElement("div"); tmp.innerHTML = step(t, t.steps[i], i);
    var nu = tmp.firstChild; li.replaceWith(nu); fit(nu); pills(nu);
    if (!REDUCE) {
      var h1 = nu.offsetHeight; nu.style.height = h0 + "px"; nu.style.overflow = "hidden"; void nu.offsetHeight;
      nu.style.transition = "height .35s cubic-bezier(.3,.7,.3,1)"; nu.style.height = h1 + "px";
      setTimeout(function () { nu.style.height = nu.style.overflow = nu.style.transition = ""; }, 380);
      nu.querySelector(".ws__b").animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 300 });
    }
    recall(side, t);
  }
  function recall(side, t) {
    var c = side.querySelector(".ws__call");
    if (c && !c.contains(document.activeElement)) { var tmp = document.createElement("div"); tmp.innerHTML = call(t); var nc = tmp.firstChild; c.replaceWith(nc); fit(side); pills(nc); }
    var ad = side.querySelector(".ws__add");
    if (ad && !ad.contains(document.activeElement)) { var tmp2 = document.createElement("div"); tmp2.innerHTML = adder(t); if (tmp2.firstChild) { var na = tmp2.firstChild; ad.replaceWith(na); pills(na); } }
    persist(t);
    if (t.onChange) t.onChange(t);
  }
  // a change of terms flows into every draft you haven't edited, and into the figures
  function reflow(side, t) {
    t.steps.forEach(function (s, i) { if (s.tpl && !s.edited && !s.done && /\{\w+\}/.test(s.tpl + (s.subject || ""))) redraw(side, t, i); });
    var f = side.querySelector(".ws__f"); if (f) { var tmp = document.createElement("div"); tmp.innerHTML = figs(t); f.replaceWith(tmp.firstChild); }
    persist(t);
  }

  /* ---------- working the steps ---------- */
  function wire(side) {
    side.addEventListener("input", function (e) {
      var t = cur; if (!t) return;
      if (e.target.matches("[data-note]")) { t.cond.note = e.target.value; fit(e.target.parentNode); persist(t); return; }
      if (!e.target.matches("[data-text]")) return;
      var li = e.target.closest(".ws__s"), s = t.steps[+li.dataset.step]; s.text = e.target.value; s.edited = true; fit(li); persist(t);
    });
    side.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      if (e.target.matches("[data-own]")) { e.preventDefault(); e.target.parentNode.querySelector("[data-ownq]").click(); }
      if (e.target.matches("[data-addt]")) { e.preventDefault(); side.querySelector("[data-add]").click(); }
    });
    side.addEventListener("click", function (e) {
      var t = cur; if (!t) return;
      var out = e.target.closest("[data-out]");
      if (out) { toast(out.dataset.out + " isn’t connected yet. Once it is, this opens there."); return; }
      var it = e.target.closest("[data-intel]");
      if (it) { var on = it.closest(".wi").classList.toggle("is-open"); it.setAttribute("aria-expanded", on); it.textContent = on ? "Show less" : it.dataset.was; return; }
      if (e.target.closest("[data-reopen]")) { var was = t.decided; t.decided = null; persist(t); if (t.onReopen) t.onReopen(t, was); swap(side, function () { side.innerHTML = html(t); }); return; }
      var nd = e.target.closest("[data-nd]");
      if (nd) { t.cond.at = Math.max(1, Math.min(99, t.cond.at + (+nd.dataset.nd))); nd.parentNode.querySelector("b").textContent = t.cond.at + "%"; persist(t); return; }
      var lp = e.target.closest("[data-loop]");
      if (lp) { var k = lp.dataset.loop; t.cond.loop = t.cond.loop || {}; if (t.cond.loop[k]) delete t.cond.loop[k]; else t.cond.loop[k] = 1; lp.classList.toggle("is-on", !!t.cond.loop[k]); lp.setAttribute("aria-pressed", !!t.cond.loop[k]); persist(t); return; }
      var aw = e.target.closest("[data-addw]");
      if (aw) { choose(aw); return; }
      if (e.target.closest("[data-add]")) { addStep(side, t); return; }
      var dc = e.target.closest("[data-decide]");
      if (dc) { decide(t, +dc.dataset.decide); return; }
      var li = e.target.closest(".ws__s"); if (!li) return;
      var i = +li.dataset.step, s = t.steps[i];
      var vv = e.target.closest("[data-val]");
      if (vv) {
        t.vals[vv.dataset.val] = vv.dataset.o;
        choose(vv);
        var fn = vv.closest(".ws__fld").querySelector(".ws__fn"), f = s.fields.filter(function (x) { return x.k === vv.dataset.val; })[0];
        if (fn && f.note) fn.textContent = fill(f.note, t);
        reflow(side, t); if (t.onChange) t.onChange(t); return;
      }
      var lc = e.target.closest("[data-lc]"); if (lc) { s.lc[+lc.dataset.lc] = +lc.dataset.c; choose(lc); persist(t); return; }
      var pk = e.target.closest("[data-pick]"); if (pk) { s.pick = +pk.dataset.pick; redraw(side, t, i); return; }
      var fq = e.target.closest("[data-fq]");
      if (fq) { var f2 = s.follow.filter(function (x) { return x[0] === fq.dataset.fq; })[0]; ask(side, t, i, f2[0], f2[1]); return; }
      if (e.target.closest("[data-ownq]")) {
        var inp = li.querySelector("[data-own]"), q = inp.value.trim(); if (!q) { inp.focus(); return; }
        ask(side, t, i, q, "I’ve added that to my checks. Nothing I’ve found so far changes this decision; I’ll report back here, and in the feed, if anything does."); return;
      }
      var v = e.target.closest("[data-v]");
      if (v) {
        s.tpl = s.variants[v.dataset.v]; s.edited = false; s.v = v.dataset.v.toLowerCase();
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
      if (s.tpl) s.text = text(s, t);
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
  function ask(side, t, i, q, a) {
    var s = t.steps[i]; s.asked = s.asked || []; var row = [q, null]; s.asked.push(row); redraw(side, t, i);
    setTimeout(function () { row[1] = a; if (cur === t) redraw(side, t, i); else persist(t); if (t.onEvent) t.onEvent("ask", { aid: s.aid, agent: s.agent, q: q, a: a }, t); }, 2200);
  }
  function addStep(side, t) {
    var inp = side.querySelector("[data-addt]"), txt = inp.value.trim(); if (!txt) { inp.focus(); return; }
    var w = side.querySelector("[data-addw].is-on").dataset.addw, person = w.indexOf(",") > 0;
    var s = person ? { kind: "check", label: "Your step", mine: true, need: true, title: txt, to: w, first: w.split(" ")[0], msg: txt, reply: "On it. I’ll have it done today and confirm here." }
      : { kind: "research", label: "Your step", mine: true, need: true, agent: w, title: txt, q: txt, result: "Done. Nothing in it changes this decision; the details are in my log." };
    prep(s); t.steps.push(s); t.extra = (t.extra || []).concat([s]);
    var ol = side.querySelector(".ws"), tmp = document.createElement("div"); tmp.innerHTML = step(t, s, t.steps.length - 1);
    var li = tmp.firstChild; ol.appendChild(li); fit(li); pills(li);
    if (!REDUCE) li.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
    inp.value = ""; inp.blur();
    recall(side, t);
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
    "agents-queue": ["your agents’ queue", "agents.html#waiting"],
    "explore": ["the explorer", "explore.html"],
    "brief-map": ["the daily brief", "briefing.html#exposure"],
    "memo-map": ["the options memo", "memo.html#reach"],
    "systems": ["systems", "connect.html#writes"],
    "govern": ["access", "govern.html"],
    "rollout": ["rollout", "rollout.html#value"]
  };
  function arrive(notes) {
    var k = new URLSearchParams(location.search).get("from"); if (!k) return null;
    var f = FROM[k.split(":")[0]]; if (!f) return null;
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
