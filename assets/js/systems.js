/* Halvorsen's systems as Penumbra sees them (connect.html, and the trace drawer on every page): what each system supplies,
   how fresh it is, what's late or failing and what that touches, and every change Penumbra or an agent wrote back today.
   Facts in world.js name their system by the short codes in `CODE`. Times are GST on Tuesday, October 6, 2026. */
(function () {
  var SYSTEMS = [
    { id: "sap", name: "SAP S/4HANA", kind: "ERP", what: "Stock, purchase orders, supplier contracts, and sales orders", dir: "Reads and writes",
      every: "Every 15 minutes", last: "06:00", health: "ok", records: "418,200", owner: "Kerem Yıldız, ERP lead",
      sets: [["Stock by plant and material (MM)", "06:00"], ["Purchase orders and deliveries", "06:00"], ["Supplier contracts", "Sep 30"], ["Sales orders", "06:00"]],
      writes: "Draft purchase orders and changes to delivery dates. A draft is never released without your signature.",
      rides: [["Every stock figure for Gebze, Pune, and the DCs", "explore.html?o=gebze"], ["The $38.0M expected loss", "trace:loss-hormuz"], ["Sign the Singapore resin order", "desk.html?task=po"]] },
    { id: "mes", name: "Siemens Opcenter", kind: "Plant floor (MES)", what: "Gebze’s lines, output, scrap, and trial runs", dir: "Reads",
      every: "Every 5 minutes", last: "06:02", health: "ok", records: "96,400", owner: "Hakan Doğan, quality engineer",
      sets: [["Line status and output", "06:02"], ["Resin use per shift", "06:00"], ["Cell 4 trial runs", "08:40"]],
      writes: "Nothing. Penumbra only reads the plant floor.",
      rides: [["Gebze’s resin use, behind its 11 days of stock", "explore.html?o=gebze"], ["The AP-340 trials", "explore.html?o=aegean"]] },
    { id: "kin", name: "Kinaxis RapidResponse", kind: "Supply planning", what: "The supply plan and distribution center stock", dir: "Reads and writes",
      every: "Hourly", last: "06:00", health: "fail", records: "52,900", owner: "Selma Arslan, materials planner",
      sets: [["Supply plan, 13 weeks", "06:00"], ["DC stock and orders", "06:00"]],
      writes: "Planning scenarios only, for your planners to review. The live plan is never changed.",
      rides: [["The Dubai DC’s 9 days of stock", "explore.html?o=dubaidc"], ["Approve the Khor Fakkan diversion", "desk.html?task=divert"]] },
    { id: "tms", name: "Oracle Transportation", kind: "Shipping and bookings", what: "Bookings, routes, slots, and trucking", dir: "Reads and writes",
      every: "Every 15 minutes", last: "05:40", health: "ok", records: "12,300", owner: "Farah Saleh, port operations",
      sets: [["Bookings and sailings", "05:40"], ["Slot holds", "02:14"], ["Truck orders", "05:40"]],
      writes: "Slot holds and draft bookings. A hold can be released at no cost; a booking needs approval.",
      rides: [["Four Khor Fakkan slots on hold", "explore.html?o=khorfakkan"], ["Move four sailings to Khor Fakkan", "team.html?directive=divert"]] },
    { id: "ais", name: "Spire Maritime AIS", kind: "Ship tracking", what: "Ship positions and transits through the strait", dir: "Reads",
      every: "Every 10 minutes", last: "03:10", health: "late", records: "2.1M", owner: "Data platform",
      sets: [["Positions of our ships", "05:58"], ["Transits through Hormuz", "03:10"], ["Ships gone dark", "03:10"]],
      writes: "Nothing.",
      rides: [["The 27% chance the strait closes", "trace:hormuz-p"], ["Where the nine ships in the Gulf are", "explore.html?o=asterion"]] },
    { id: "lloyds", name: "Lloyd’s List Intelligence", kind: "Shipping risk", what: "War-risk listed areas, premiums, and incidents at sea", dir: "Reads",
      every: "Hourly", last: "06:00", health: "ok", records: "3,800", owner: "Hanne Sørli, Group Treasurer",
      sets: [["War-risk premiums", "06:00"], ["Listed areas", "06:00"], ["Boardings and seizures", "05:30"]],
      writes: "Nothing.",
      rides: [["The 27% chance the strait closes", "trace:hormuz-p"], ["Gulf war-risk cover", "explore.html?o=warrisk"]] },
    { id: "sf", name: "Salesforce", kind: "Customers", what: "Key accounts, contracts, and late-delivery penalties", dir: "Reads and writes",
      every: "Hourly", last: "06:00", health: "ok", records: "8,700", owner: "Layla Mansour, key accounts",
      sets: [["Accounts and contacts", "06:00"], ["Contracts and penalties", "Mar 2026"], ["Revenue by product", "Oct 1"]],
      writes: "Delivery risk flags and draft customer notices. Notices go out only once someone sends them.",
      rides: [["Al Noor’s late-delivery penalty", "explore.html?o=alnoor"], ["Revenue at risk on each product", "explore.html?o=wm8"]] },
    { id: "wd", name: "Workday", kind: "People", what: "People, shifts, leave, and certifications", dir: "Reads",
      every: "Daily", last: "Oct 5, 18:00", health: "ok", records: "4,100", owner: "HR systems",
      sets: [["People and roles", "Oct 5"], ["Shifts and leave", "Oct 5"], ["Certifications", "Oct 5"]],
      writes: "Nothing.",
      rides: [["Who has room this week, on workflows", "team.html#room"]] },
    { id: "fin", name: "Anaplan", kind: "Finance plan", what: "What a stopped plant or an empty shelf costs a day", dir: "Reads",
      every: "Monthly", last: "Oct 1", health: "ok", records: "1,200", owner: "Group finance",
      sets: [["Cost of a stopped day, by site", "Oct 1"], ["Margin by product", "Oct 1"]],
      writes: "Nothing.",
      rides: [["Every loss figure", "trace:loss-hormuz"]] },
    { id: "fuel", name: "S&P Global Platts", kind: "Prices", what: "Fujairah bunker fuel and freight rates", dir: "Reads",
      every: "Hourly", last: "06:00", health: "ok", records: "640", owner: "Hanne Sørli, Group Treasurer",
      sets: [["Fujairah VLSFO", "06:00"], ["Gulf container rates", "06:00"]],
      writes: "Nothing.",
      rides: [["Fourth-quarter bunker fuel", "explore.html?o=bunker"]] },
    { id: "mail", name: "Microsoft Outlook and Teams", kind: "Messages", what: "Approvals, replies, and messages your agents draft", dir: "Reads and writes",
      every: "As they arrive", last: "08:58", health: "ok", records: "1,900", owner: "IT",
      sets: [["Replies to your agents’ drafts", "08:58"], ["Approvals", "08:40"]],
      writes: "Drafts. Nothing is sent without the person it’s from pressing Send.",
      rides: [["Every email step on your desk", "desk.html"]] }
  ];
  var BY = {}; SYSTEMS.forEach(function (s) { BY[s.id] = s; });
  var CODE = { sap: "sap", mes: "mes", kin: "kin", tms: "tms", ais: "ais", lloyds: "lloyds", sf: "sf", wd: "wd", fin: "fin", fuel: "fuel" };

  // what's late or failing, and what it touches
  var ISSUES = [
    { id: "ais", sys: "ais", health: "late", title: "Ship positions near Bandar Abbas are three hours late",
      since: "03:10", what: "A satellite pass over the eastern strait was missed. Positions of our own ships still come in from coastal stations, but the count of transits and of ships gone dark stopped at 03:10.",
      handling: "Totality is holding the transit count at its 03:10 reading and has widened the Hormuz error band from ±4% to ±5% until the feed catches up.",
      touches: [["The 27% chance the strait closes", "trace:hormuz-p"], ["Strait traffic agent", "explore.html?o=ag-strait-traffic"], ["Asterion Dawn and Kestrel Bay", "explore.html?o=asterion"]],
      fixes: [["Switch the strait to the coastal backup", "Fewer ships seen, but current. The Strait traffic agent can make the switch."], ["Wait for the 09:40 pass", "The next satellite pass should close the gap."]] },
    { id: "kin", sys: "kin", health: "fail", title: "Kinaxis and SAP disagree on the Dubai DC’s stock",
      since: "06:00", what: "Kinaxis counts 8.4 days of stock at the Dubai DC; SAP counts 9. The check that the two agree within 2% failed on this morning’s run.",
      handling: "Penumbra is using SAP’s count, as it did yesterday. The diversion’s $7.6M assumes 9 days; at 8.4 it would protect about $0.4M more.",
      touches: [["The Dubai DC’s stock", "explore.html?o=dubaidc"], ["Approve the Khor Fakkan diversion", "desk.html?task=divert"]],
      fixes: [["Ask Farah’s team for a cycle count", "A count of the two busiest aisles settles it by this afternoon."], ["Use Kinaxis’s count", "Lower, so the diversion looks a little more valuable."]] }
  ];

  // every change written into Halvorsen's systems today
  var WRITES = [
    { t: "02:14", sys: "tms", rec: "Khor Fakkan berth slots", change: "4 slots held on option until Thu 14:00", by: "Booking agent", ok: "Within your limits", status: "Done", undo: "Releases the four slots at no cost.", protects: 7.6, link: "desk.html?task=divert" },
    { t: "06:45", sys: "kin", rec: "Planning scenario “Hormuz, 3 weeks”", change: "New scenario for the planners, copied from the live plan", by: "Stock planner", ok: "Within your limits", status: "Done", undo: "Deletes the scenario. The live plan was never touched.", protects: 0, link: "explore.html?o=dubaidc" },
    { t: "07:30", sys: "sap", rec: "PO 4500018842, Singapore resin", change: "Draft: 7,000 t at $1,180 a tonne, split Gebze 4,000 t and Pune 3,000 t", by: "Resin buyer", ok: "Waiting for you", status: "Draft", undo: "Deletes the draft. Nothing has been sent to the supplier.", protects: 11.7, link: "desk.html?task=po" },
    { t: "08:05", sys: "sf", rec: "Al Noor Hypermarkets", change: "Delivery risk flag: Medium → High", by: "Customer letters", ok: "Within your limits", status: "Done", undo: "Sets the flag back to Medium.", protects: 0, link: "explore.html?o=alnoor" },
    { t: "08:20", sys: "tms", rec: "Four Jebel Ali sailings", change: "Draft bookings to Khor Fakkan, with trucks for the 140 km to the DC", by: "Booking agent", ok: "Waiting for you", status: "Draft", undo: "Deletes the drafts. The slots stay held.", protects: 7.6, link: "desk.html?task=divert" }
  ];

  window.Systems = { SYSTEMS: SYSTEMS, ISSUES: ISSUES, WRITES: WRITES, CODE: CODE, get: function (id) { return BY[id]; } };
})();
