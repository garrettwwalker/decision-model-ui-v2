/* View as (Platform phase 3): who sees what on Penumbra. ROLES are the people the governance page can preview the
   platform as, each with the markings they hold and whether they may act. The choice lives in localStorage
   (daybreak.role); on every product page that loads this script, a role other than yours sets html[data-role], shows a
   cream strip under the top bar ("Viewing as ..."), masks each [data-mark] figure the role isn't cleared for, and
   disables [data-act] controls for a role that can only read. MARKS are the markings that travel with the data:
   whatever is drawn from a marked field carries the marking. */
(function () {
  var MARKS = {
    commercial: { name: "Commercial", what: "Prices, contract terms, and supplier offers", from: "SAP S/4HANA contracts and purchase orders, Salesforce deals" },
    finance: { name: "Finance", what: "Losses, plan figures, budgets, and payments", from: "Anaplan, Treasury, and Penumbra’s loss estimates" },
    personnel: { name: "Personnel", what: "People’s hours, leave, and certifications", from: "Workday" }
  };
  var ROLES = [
    { id: "you", who: "You", title: "Chief Operating Officer", marks: ["commercial", "finance", "personnel"], act: true, limit: "$5M",
      sees: "Everything on Penumbra.", does: "Signs, approves, and sets every agent’s limits." },
    { id: "aylin", who: "Aylin Demir", title: "VP Procurement", marks: ["commercial", "finance"], act: true, limit: "$2M",
      sees: "Prices, contracts, and losses. Not people’s hours or leave.", does: "Signs supply contracts up to $2M; larger ones come to you." },
    { id: "farah", who: "Farah Saleh", title: "Port operations manager", marks: ["personnel"], act: true, limit: "$250k",
      sees: "Ships, ports, bookings, and her team’s hours. Prices and losses are masked.", does: "Approves bookings and port changes up to $250k." },
    { id: "hanne", who: "Hanne Sørli", title: "Group Treasurer", marks: ["finance"], act: true, limit: "$10M payments",
      sees: "Losses, budgets, and payments. Contract terms are masked.", does: "Releases payments and binds insurance." },
    { id: "board", who: "Board observer", title: "Audit committee", marks: ["finance"], act: false, limit: "None",
      sees: "Forecasts, losses, and decisions made. Prices and people are masked.", does: "Reads only; every button that acts is off." }
  ];
  var KEY = "daybreak.role", REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function get() { var id; try { id = localStorage.getItem(KEY); } catch (e) {} return ROLES.filter(function (r) { return r.id === id; })[0] || ROLES[0]; }
  function set(id) { try { if (id === "you") localStorage.removeItem(KEY); else localStorage.setItem(KEY, id); } catch (e) {} apply(); }
  function can(mark, role) { return (role || get()).marks.indexOf(mark) >= 0; }

  // on Halvorsen's pages, money is Finance: for a role without it, each dollar figure in the text is wrapped and marked
  // (figures already marked keep their own marking; SVG charts are left alone)
  var MONEY = /\$\d[\d,.]*(?:\s?(?:M|B|k|bn|million|billion)\b)?/g, HALV = ".brief-page, .memo-page, .team-page, .explore-page, .desk-page, .connect-page, .ag-page, .ask-page";
  function wrapMoney(root) {
    if (!document.body.matches(HALV)) return;
    var main = document.querySelector("main"); if (!main) return;
    var scope = root && root.nodeType === 1 && main.contains(root) ? root : main;
    var tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      if (!n.nodeValue || n.nodeValue.indexOf("$") < 0) return NodeFilter.FILTER_REJECT;
      var p = n.parentNode; if (!p || p.closest("[data-mark], svg, script, style, textarea, input, .viewas")) return NodeFilter.FILTER_REJECT;
      MONEY.lastIndex = 0; return MONEY.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } }), list = [];
    while (tw.nextNode()) list.push(tw.currentNode);
    list.forEach(function (n) {
      var f = document.createDocumentFragment(), t = n.nodeValue, last = 0, m; MONEY.lastIndex = 0;
      while ((m = MONEY.exec(t))) {
        if (m.index > last) f.appendChild(document.createTextNode(t.slice(last, m.index)));
        var sp = document.createElement("span"); sp.dataset.mark = "finance"; sp.className = "mk"; sp.textContent = m[0]; f.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (last < t.length) f.appendChild(document.createTextNode(t.slice(last)));
      n.parentNode.replaceChild(f, n);
    });
  }
  function mask(root) {
    var r = get();
    if (!can("finance", r)) wrapMoney(root);
    (root || document).querySelectorAll("[data-mark]").forEach(function (el) {
      var hide = !can(el.dataset.mark, r), m = MARKS[el.dataset.mark];
      el.classList.toggle("is-masked", hide);
      if (hide) { el.setAttribute("title", "Marked " + m.name + ": not shared with " + r.title.toLowerCase()); el.setAttribute("aria-label", "Marked " + m.name); }
      else if (el.getAttribute("title") && el.getAttribute("title").indexOf("Marked ") === 0) { el.removeAttribute("title"); el.removeAttribute("aria-label"); }
    });
    (root || document).querySelectorAll("[data-act]").forEach(function (el) {
      if (!r.act) { if (el.dataset.wasDisabled == null) el.dataset.wasDisabled = el.disabled ? "1" : ""; el.disabled = true; el.setAttribute("title", "Read only for the " + r.title.toLowerCase()); }
      else if (el.dataset.wasDisabled === "") { el.disabled = false; el.removeAttribute("title"); delete el.dataset.wasDisabled; }
    });
  }
  function strip() {
    var r = get(), old = document.querySelector(".viewas");
    if (r.id === "you") { if (old) old.remove(); return; }
    var bar = old || document.createElement("div");
    bar.className = "viewas"; bar.setAttribute("role", "status");
    bar.innerHTML = '<div class="viewas__in"><span class="viewas__k">Viewing as ' + r.who + "</span>" +
      '<span class="viewas__t">' + r.title + ". " + r.sees + "</span>" +
      '<button type="button" class="btn-q btn-q--sm" data-viewas="you">Back to your view</button></div>';
    if (!old) {
      var main = document.querySelector("main") || document.body;
      main.parentNode.insertBefore(bar, main);
      if (!REDUCE) bar.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: "cubic-bezier(.2,.7,.2,1)" });
    }
  }
  function apply() {
    var r = get();
    if (r.id === "you") delete document.documentElement.dataset.role; else document.documentElement.dataset.role = r.id;
    strip(); mask();
    document.dispatchEvent(new CustomEvent("viewas", { detail: r }));
  }
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-viewas]"); if (b && b.closest(".viewas")) set(b.dataset.viewas); });
  // figures drawn later (by each page's script) are masked as they appear
  var mo = new MutationObserver(function (ms) {
    if (get().id === "you") return;
    var fin = can("finance"), seen = [];
    ms.forEach(function (m) {
      var t = m.target.nodeType === 1 ? m.target : m.target.parentNode;
      if (!t || seen.indexOf(t) >= 0 || (t.closest && t.closest(".viewas"))) return;
      var hit = !fin && m.type === "characterData" ? true : [].some.call(m.addedNodes, function (n) { return n.nodeType === 3 ? !fin : n.nodeType === 1 && (!fin || n.matches("[data-mark],[data-act]") || n.querySelector("[data-mark],[data-act]")); });
      if (hit) { seen.push(t); mask(t); }
    });
  });
  function boot() { apply(); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.addEventListener("storage", function (e) { if (e.key === KEY) apply(); });

  window.Roles = { ROLES: ROLES, MARKS: MARKS, get: get, set: set, can: can, mask: mask };
})();
