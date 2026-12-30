/* Your desk's work (desk.js draws it). Each task is a piece of work the agents can't finish without you, made of parts
   drawn full width, one after another:
     doc       a document to review: clauses with the contract checker's notes in the margin, your own comments, and
               for each flagged clause, keep it or ask for the fix; then the markup goes back and the changes come in
     plan      an agent's plan of actions to approve: each marked as one that can or can't be undone, optional ones on
               switches, the message each would send; held down to approve, then the actions run one by one
     media     QA Vision's images of a moulding trial: a gallery, a scan you can play and scrub, marks you place on a
               part, and its call on each part to agree with or overrule
     forecast  Totality's read: its engines, the evidence behind it to agree with or correct, what you know, and your own
               chance; then Totality re-runs with your corrections
     field     questions only someone on the ground can answer, with photos and notes, and what each answer changes
     thread    a message thread with a teammate: an agent's draft reply, rewritten or edited, sent, and answered
     draft     a document to write with an agent: its suggestions to take or leave, paragraphs it rewrites on request
   `goal` ties a task to one of your priorities (desk.js ranks the queue by them). Money is in $M, as on the brief. */
(function () {
  var AGENTS = {
    "Resin Negotiator": "#db3324", "Contract Checker": "#7a2e3b", "Freight Broker": "#c9861a", "QA Vision": "#4a9a6a",
    "Line Planner": "#5d6b2f", "Strait Watch": "#161412", "Treasury Desk": "#a4502a", "Totality": "#db3324",
    "Board Writer": "#8a8178", "Port Agent": "#c9861a", "Account Agent": "#7a2e3b"
  };

  var T = [
    /* ---------- 1. documents to review, then a commitment that can't be undone ---------- */
    { id: "po", kind: "Sign-off", hard: true, goal: "lines", agent: "Resin Negotiator", due: "Thu 12:00", src: "brief",
      title: "Sign the Singapore Resin Order",
      why: "Both plants run on resin shipped from inside the strait. Gebze and Pune have 8 to 11 days of supply, and replacement by sea takes about 16 days. Straits Polymer’s 4,000 t would land by October 20; the Resin Negotiator closed at $1,215 a tonne, and the order is ready for your signature.",
      figs: [["Commits", "$0.84M"], ["Protects", "$11.7M"], ["Plants’ supply", "8 to 11 days"], ["Offer holds to", "Thu 12:00"]],
      parts: [
        { kind: "doc", title: "Review the Purchase Order", by: "Contract Checker",
          file: "Purchase order PO-1187: Halvorsen Group and Straits Polymer Trading, Singapore",
          clauses: [
            ["1", "Goods", "4,000 t of HP-220 injection-grade polypropylene, in 25 kg bags on pallets, meeting Halvorsen specification HS-14."],
            ["2", "Delivery", "2,400 t to Gebze, Türkiye, and 1,600 t to Pune, India, both by October 20, 2026, CIF."],
            ["3", "Price", "$1,215 a tonne, $4.86M in all, fixed for this order."],
            ["4", "Payment", "A 10% deposit on signature, the balance 30 days after each delivery.",
              { say: "The deposit is $486,000 and isn’t refundable if we cancel. That’s normal for a spot order this size; I’d keep it.", fix: "No change", keep: true }],
            ["5", "Demurrage", "Demurrage at the port of discharge is charged to the buyer from the second day.",
              { say: "Day 2 is early. With Gebze’s port congested we could pay $18,000 a day. Their standard terms elsewhere give five free days.", fix: "Free for five days, then shared equally", reply: "Straits Polymer agreed: five free days, then demurrage is shared." }],
            ["6", "Force majeure", "The seller may suspend delivery for force majeure, including any closure of shipping lanes.",
              { say: "This lets them walk away for the very event we’re buying cover against. Singapore to Gebze doesn’t pass Hormuz, so the strait shouldn’t count.", fix: "Exclude closures of the Strait of Hormuz", reply: "Agreed, after one counter: the strait is excluded, but a closure of the Suez Canal still counts." }],
            ["7", "Law", "English law; disputes go to arbitration in Singapore."]
          ],
          done: "The markup is back from Straits Polymer with both changes made." },
        { kind: "write", title: "Update the Draft in SAP", by: "Resin Negotiator", sys: "SAP S/4HANA", sysId: "sap",
          rec: "Purchase order 4500018842", state: "Draft, created 07:30 from the supplier’s first quote",
          lead: "The draft in SAP still holds the first quote. Writing the agreed terms makes it the order you sign, and tells the systems that plan around it.",
          fields: [
            ["Quantity", "7,000 t", "4,000 t"],
            ["Net price", "$1,180 a tonne", "$1,215 a tonne", "commercial"],
            ["Order value", "$8.26M", "$4.86M", "commercial"],
            ["Plant split", "Gebze 4,000 t, Pune 3,000 t", "Gebze 2,400 t, Pune 1,600 t"],
            ["Delivery date", "October 30", "October 20"],
            ["Incoterms", "CIF", "CIF"],
            ["Terms text", "Seller’s standard terms", "Demurrage free for five days, then shared; a Hormuz closure isn’t force majeure", "commercial"]
          ],
          ripple: [
            ["Kinaxis supply plan", "Gebze’s resin cover goes from 11 days to 26 once the order lands"],
            ["Anaplan, FY26 plan", "Committed spend for resin rises by $4.86M, inside the quarter’s $6M allowance"],
            ["Treasury", "A $486,000 deposit is queued for the 14:00 run, sent only when you sign"]
          ],
          checks: [
            ["Vendor 100482, Straits Polymer Trading, is active and approved", true],
            ["Material HP-220 and plants 1100 (Gebze) and 2100 (Pune) exist in SAP", true],
            ["The Resin Negotiator may edit drafts in SAP; signing stays with you", true],
            ["$4.86M is inside your sign-off limit of $5M", true]
          ],
          doc: "0004471203", after: "Written to SAP at {time}. SAP returned change document 0004471203; the 07:30 version is kept, and Undo restores it until you sign." },
        { kind: "plan", title: "Sign It", by: "Resin Negotiator", verb: "Sign",
          lead: "When you sign, the Resin Negotiator does these in order. The first two can’t be undone.",
          acts: [
            { t: "Sign the purchase order with your e-signature", hard: true, d: "The order binds once Straits Polymer countersigns, which their desk has said they’ll do within the hour." },
            { t: "Pay the $486,000 deposit from the Gebze account", hard: true, d: "Treasury’s payment run at 14:00. Not refundable if we cancel the order." },
            { t: "Book trucks from Gebze port to the plant", undo: "Free to cancel until Monday", opt: true, d: "Twelve trucks a day from October 18, with Kocaeli Lojistik, our usual haulier." },
            { t: "Send Elif and Pune the delivery dates", undo: "Can be corrected", opt: true, d: "Elif Yıldız, Gebze production, and Rahul Menon in Pune get the dates and the tonnage for their line plans." }
          ],
          after: "Signed. Straits Polymer countersigned at {time}; resin lands at Gebze on October 19." }
      ] },

    /* ---------- 2. an agent's plan of actions, some of which can't be undone ---------- */
    { id: "divert", kind: "Approval", hard: true, goal: "customers", agent: "Freight Broker", due: "Thu 14:00", src: "brief",
      title: "Approve the Khor Fakkan Diversion",
      why: "Carriers are cancelling Thursday calls at Jebel Ali. The Freight Broker wants to move this week’s four sailings to Khor Fakkan, outside the strait, and truck the boxes 140 km to the Dubai DC.",
      figs: [["Costs", "{cost}"], ["Protects", "{prot}"], ["Boxes moved", "{boxes}"], ["Slots held until", "Thu 14:00"]],
      parts: [
        { kind: "plan", title: "The Freight Broker’s Plan", by: "Freight Broker", verb: "Approve", figs: true,
          lead: "Switch off any step you don’t want. Selecting a step shows what it would send.",
          acts: [
            { t: "Firm up four Khor Fakkan slots with MSC and Hapag-Lloyd", undo: "Can be undone until Thu 14:00 for $1,600 a slot", d: "“Please confirm the four Khor Fakkan slots you are holding for Halvorsen (KF-1041 to KF-1044) as firm bookings for this week’s sailings.”", cost: 0.34, prot: 4.2, boxes: 610 },
            { t: "Release our four Jebel Ali calls", hard: true, d: "The slots go straight to other shippers on the waiting list; we couldn’t get them back this week.", cost: 0, prot: 0, boxes: 0 },
            { t: "Book 140 trucks a day to the Dubai DC through Sunday", undo: "Free to cancel until Wednesday", opt: true, d: "Al Futtaim Logistics, at $310 a box, already in the cost.", cost: 0.19, prot: 2.3, boxes: 0 },
            { t: "Pay the night gate shift at Khor Fakkan", undo: "Can be undone until Wednesday", opt: true, d: "The port charges $42,000 for three night shifts; it cuts clearance from two days to one.", cost: 0.04, prot: 0.6, boxes: 0 },
            { t: "Send the GCC accounts their new delivery dates", undo: "Can be corrected", opt: true, d: "Layla’s Account Agent writes to the five largest GCC accounts: deliveries come a day and a half later than planned.", cost: 0, prot: 0.5, boxes: 0 }
          ],
          after: "Approved at {time}. The Freight Broker has firmed the slots and released the Jebel Ali calls." }
      ] },

    /* ---------- 3. multimedia review: QA Vision's images of the AP-340 trial ---------- */
    { id: "qa", kind: "Review", goal: "lines", agent: "QA Vision", due: "Today 12:00",
      title: "Review QA Vision’s Call on Trial 3",
      why: "Cell 4 ran its third trial of AP-340, the resin from Izmir, this morning. QA Vision measured twelve drum lids against the 1.2 mm warpage limit and passed ten. If you agree, the Line Planner can qualify AP-340 as Gebze’s second source.",
      figs: [["Lids", "12"], ["QA Vision passed", "10"], ["Warpage limit", "1.2 mm"], ["Second source", "AP-340, Izmir"]],
      parts: [{ kind: "media", title: "The Twelve Lids", by: "QA Vision" }] },

    /* ---------- 4. reviewing and tweaking the model's output ---------- */
    { id: "forecast", kind: "Model check", goal: "cash", agent: "Totality", due: "Before Thursday",
      title: "Check Totality’s Read on Hormuz",
      why: "Totality puts the chance the strait closes for a week or more in the next 30 days at 27%, up 3% overnight. Three of this week’s decisions rest on it. You may know things its agents don’t.",
      figs: [["Chance now", "27%"], ["Overnight", "+3%"], ["Decisions resting on it", "3"], ["Expected loss if we wait", "$38.0M"]],
      parts: [{ kind: "forecast", title: "How Totality Got 27%", by: "Totality" }] },

    /* ---------- 5. the system's eyes and ears ---------- */
    { id: "field", kind: "Field check", goal: "customers", agent: "Port Agent", due: "Today 11:00",
      title: "Be Totality’s Eyes at Khor Fakkan",
      why: "You’re at Khor Fakkan at 11:00 to meet the port director. The Port Agent can read the terminal’s feeds but can’t see the gate or hear what the director says. Three answers from you would settle what the feeds can’t.",
      figs: [["Meeting", "11:00, port office"], ["Questions", "3"], ["Worth up to", "$0.6M"]],
      parts: [{ kind: "field", title: "What Totality Can’t See", by: "Port Agent" }] },

    /* ---------- 6. a message thread ---------- */
    { id: "elif", kind: "Message", goal: "lines", agent: "Line Planner", due: "Today 10:30",
      title: "Reply to Elif About Cell 4",
      why: "Elif wants to move order A17 to Thursday so Cell 4 can run a fourth AP-340 trial. A17 was promised to Al Noor, Layla’s biggest account in Riyadh, for Wednesday.",
      figs: [["Order A17", "1,800 units"], ["Moves", "Wed to Thu"], ["Penalty", "None until Fri"], ["Frees on Cell 4", "9 hours"]],
      parts: [{ kind: "thread", title: "Gebze Production", by: "Line Planner" }] },

    /* ---------- 7. a document to draft with an agent ---------- */
    { id: "board", kind: "Draft", goal: "cash", agent: "Board Writer", due: "Wed 17:00",
      title: "Draft the Board Note on Hormuz",
      why: "Marit Lund, the Chair, asked for a one-page note before Thursday’s call. The Board Writer has drafted it from the brief and this morning’s decisions; its figures stay tied to Totality’s.",
      figs: [["For", "The board"], ["Length", "One page"], ["Call", "Thu 16:00"]],
      parts: [{ kind: "draft", title: "The Note", by: "Board Writer" }] },

    /* ---------- 8. a binder, then Treasury's plan ---------- */
    { id: "cover", kind: "Sign-off", hard: true, goal: "cash", agent: "Treasury Desk", due: "Today 17:00", src: "brief",
      title: "Bind War-Risk Cover",
      why: "Underwriters have tripled Gulf war-risk rates since August. If the whole strait is listed on Thursday, today’s quote is gone.",
      figs: [["Costs", "$1.36M"], ["Protects", "$5.7M"], ["Quote expires", "Today 17:00"]],
      parts: [
        { kind: "doc", title: "Review the Binder", by: "Contract Checker",
          file: "War-risk binder WR-2210: hull and cargo on Halvorsen’s Gulf calls",
          clauses: [
            ["1", "Cover", "Hull and cargo on our Gulf calls, October 8, 2026 to January 7, 2027."],
            ["2", "Premium", "$1.36M, with the fourth-quarter bunker hedge placed at the same time."],
            ["3", "Cancellation", "The underwriter may cancel on 7 days’ notice once the area is listed.",
              { say: "Seven days is the market minimum. If they cancel the day after a listing, we’re uncovered just when it matters.", fix: "14 days’ notice, with a pro-rata refund", reply: "The broker got 14 days’ notice and a pro-rata refund." }],
            ["4", "Exclusions", "Losses from seizure by a state, or from mines laid before the cover starts, are excluded.",
              { say: "Standard wording. Seizure cover would cost about $0.4M more and the underwriters rarely pay on it.", fix: "No change", keep: true }]
          ],
          done: "The broker’s markup is back with the longer notice." },
        { kind: "plan", title: "Bind It", by: "Treasury Desk", verb: "Bind",
          lead: "Hanne Sørli’s Treasury Desk does these at 15:00 when you approve. Binding can’t be undone.",
          acts: [
            { t: "Bind the war-risk cover with the broker", hard: true, d: "The premium is owed in full once bound; a pro-rata refund only if the underwriter cancels." },
            { t: "Place the fourth-quarter bunker hedge at $612 a tonne", hard: true, opt: true, d: "All of the fourth quarter’s fuel for the Gulf calls, at Fujairah’s price today." },
            { t: "Tell Farah which calls the cover names", undo: "Can be corrected", opt: true, d: "The port team gets the list of covered calls for this week’s paperwork." }
          ],
          after: "Bound at {time}. The broker’s confirmation is filed with Treasury." }
      ] }
  ];

  /* the AP-340 trial: each lid's warpage in mm (QA Vision passes up to 1.2), where its warping sits, and a sink mark on
     lid 4 that QA Vision's warpage check doesn't look for */
  var LIDS = [0.62, 0.71, 0.58, 0.94, 1.31, 0.77, 0.69, 1.24, 0.81, 0.66, 0.73, 1.08].map(function (w, i) {
    var r = function (n) { var x = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    return { n: i + 1, w: w, ang: r(1) * 360, ang2: r(2) * 360, sink: i === 3, t: "09:" + (12 + i * 2 < 10 ? "0" : "") + (12 + i * 2) };
  });

  /* Totality's read on Hormuz, as on the brief: three engines fused to 27%, one sub-question declined */
  var FORECAST = {
    now: 27, engines: [["Judgment", 33, "Analysts’ and forecasters’ reads, weighted by their record"], ["Telemetry", 26, "Ship tracks, insurance notices, and fuel prices"], ["Procedure", 22, "How past closures and listings unfolded, step by step"]],
    declined: "Will Iran’s leadership order a closure? Declined: no engine has shown skill on it at 30 days.",
    ev: [
      ["War-risk notices", "Two brokers are circulating a draft that would list the whole strait from Thursday.", "Strait Watch", 2],
      ["Strait traffic", "31 transits since midnight, 6 fewer than a usual night.", "Strait Watch", 1],
      ["Diplomatic wire", "The Muscat talks ended without a date for a second round.", "Market Reader", 1],
      ["Freight and fuel", "Fujairah bunker rose 3.1% overnight, the most since August.", "Market Reader", 0],
      ["Resin suppliers", "No force majeure notice yet from Jubail or Mesaieed.", "Supplier Scout", -1]
    ],
    know: [
      ["Our Oman agent says a second round of talks is set for October 14", -3, "Market Reader", "the Omani foreign ministry’s schedule"],
      ["Our broker says the listing draft has been shelved", -2, "Strait Watch", "the two brokers’ circulars"],
      ["Our Bandar Abbas agent saw fast boats massing at the port", 3, "Strait Watch", "satellite imagery from this afternoon’s pass"]
    ],
    decisions: [["Bridge-buy resin from Singapore", 11.7, 0.84], ["Divert sailings to Khor Fakkan", 7.6, 0.9], ["Bind war-risk cover", 5.7, 1.36]]
  };

  /* what Totality can't see at Khor Fakkan, and what each answer would change */
  var FIELD = [
    { q: "How long is the truck queue at the main gate?", why: "The terminal’s feed lags by six hours. A long queue would put the Saturday deliveries to Dubai at risk.", worth: "Worth up to $0.4M",
      opts: ["Under 20 trucks", "20 to 60", "Over 60"],
      fx: [["Clearance holds at a day. The chance the diverted boxes reach Dubai by Saturday stays at 82%.", "", "green"],
        ["The chance the boxes reach Dubai by Saturday falls from 82% to 74%. The Freight Broker has added the night gate shift to its plan.", "−8%", "red"],
        ["The chance the boxes reach Dubai by Saturday falls from 82% to 61%. The Freight Broker suggests trucking half the boxes from Fujairah instead.", "−21%", "red"]] },
    { q: "Will the port director give us a fifth slot next Tuesday?", why: "A fifth slot would carry the Pune resin that’s now waiting on a Jebel Ali call.", worth: "Worth up to $0.2M",
      opts: ["Yes", "Not yet", "No"],
      fx: [["The Freight Broker will hold the fifth slot on option. Pune’s resin moves off Jebel Ali, and its stock-out chance falls from 18% to 9%.", "−9%", "green"],
        ["The Port Agent will ask again on Thursday. Nothing changes yet.", "", ""],
        ["Pune’s resin stays on the Jebel Ali call. The Resin Negotiator will look for a second Singapore lot for Pune.", "", "red"]] },
    { q: "Anything else Totality should know?", why: "What you see and hear at the port that no feed carries.", free: true }
  ];

  /* the thread with Elif, and the draft the Line Planner wrote for you */
  var THREAD = {
    msgs: [
      ["Elif Yıldız", "Gebze production", "07:42", "Morning. Trial 3 on AP-340 looks good, but I’d like a fourth run at full speed before we qualify it. If I move order A17 to Thursday, Cell 4 is free all day tomorrow. A17 was promised to Al Noor for Wednesday, so it’s your call."],
      ["Line Planner", "agent", "07:44", "Moving A17 to Thursday delays 1,800 units for Al Noor by a day. Their contract has no penalty until Friday. It frees 9 hours on Cell 4, enough for a full-speed run of 48 lids.", "plan"]
    ],
    draft: "Elif, go ahead and move A17 to Thursday and run the fourth trial tomorrow. Al Noor has no penalty until Friday. I’ll ask Layla to let them know today.",
    variants: {
      "Shorter": "Elif, yes: move A17 to Thursday and run trial 4 tomorrow. I’ll get Layla to tell Al Noor.",
      "Warmer": "Thanks, Elif, that’s a sensible call. Go ahead and move A17 to Thursday so Cell 4 can run the fourth trial tomorrow. Al Noor has no penalty until Friday, and I’ll ask Layla to let them know today.",
      "Add the numbers": "Elif, go ahead and move A17 (1,800 units) to Thursday and run the fourth trial tomorrow: 9 hours on Cell 4, 48 lids at full speed. Al Noor has no penalty until Friday. I’ll ask Layla to let them know today."
    },
    replies: [["Elif Yıldız", "Gebze production", "Thanks. Moving A17 now; trial 4 starts at 06:00 tomorrow and QA Vision will have results by 10:00."]],
    layla: ["Layla Mansour", "GCC key accounts", "I’ll call Al Noor’s buyer before noon. They took a day’s delay well in August."],
    email: { to: "Faisal Al-Harbi, purchasing, Al Noor Trading", subject: "Order A17: delivery Thursday", by: "Account Agent",
      body: "Dear Faisal,\n\nA quick note that order A17, 1,800 units, will now leave Gebze on Thursday rather than Wednesday. Your delivery date in Riyadh moves by one day, to October 13. Nothing else in the order changes.\n\nLayla will call you this morning to talk it through.\n\nKind regards,\nHalvorsen Group, GCC key accounts" }
  };

  /* the board note: paragraphs, the Board Writer's suggestions, and the rewrites it offers on request.
     {p} and {m} are live figures tied to Totality's chance and the money at stake */
  var DRAFT = {
    to: "Marit Lund, Chair, and the board",
    paras: [
      "Totality puts the chance the Strait of Hormuz closes for a week or more in the next 30 days at {p}, up from 19% a month ago. A closure would cut off the resin both our plants run on and the Jebel Ali calls that supply our GCC customers.",
      "If we do nothing, we expect to lose about {m} at today’s chance. Most of it is lost production at Gebze and Pune once their resin runs out, and the rest is late deliveries to GCC customers.",
      "We have taken three steps this week. We are buying 4,000 t of resin from Singapore, moving four sailings to Khor Fakkan, outside the strait, and binding war-risk cover on our Gulf calls.",
      "We will report again on Monday, or sooner if the chance passes 35%."
    ],
    sugg: [
      { p: 2, label: "Say what the three steps cost and protect", by: "Board Writer",
        text: "We have taken three steps this week, for $3.1M in all, protecting an expected $25.0M. We are buying 4,000 t of resin from Singapore, moving four sailings to Khor Fakkan, outside the strait, and binding war-risk cover on our Gulf calls." },
      { p: 1, label: "Say when the plants would stop", by: "Board Writer",
        text: "If we do nothing, we expect to lose about {m} at today’s chance. Most of it is lost production: both plants have 8 to 11 days of resin, and replacing it by sea takes about 16, so a closure would stop them in its second week. The rest is late deliveries to GCC customers." },
      { p: 3, label: "Say what would make us act again", by: "Board Writer",
        text: "We will report again on Monday, or sooner if the chance passes 35%, if underwriters list the whole strait, or if either Gulf resin producer declares force majeure." }
    ],
    rw: {
      "Plainer": [
        "There’s a {p} chance the Strait of Hormuz closes for a week or more this month. A month ago it was 19%. A closure would cut off the resin our plants need and the ships that supply our GCC customers.",
        "If we do nothing, we expect to lose about {m}, mostly from our plants stopping and the rest from late deliveries.",
        "This week we’re buying resin from Singapore, moving four sailings to a port outside the strait, and insuring our Gulf shipments against war risk.",
        "We’ll update you on Monday, or sooner if the chance rises above 35%."],
      "Shorter": [
        "Totality puts a week-long closure of the strait in the next 30 days at {p}, up from 19% a month ago.",
        "Doing nothing, we expect to lose about {m}, mostly in lost production.",
        "This week we bought Singapore resin, moved four sailings to Khor Fakkan, and bound war-risk cover.",
        "Next update Monday, or when the chance passes 35%."]
    }
  };

  /* your priorities, and the decisions Totality weighs against them: cost and protection in $M, the chance of the risk
     each one answers, and the priority it serves */
  var GOALS = { lines: "Keep Gebze and Pune running", customers: "Keep GCC customers supplied", cash: "Protect cash", rules: "Stay clear of sanctions" };
  var DECISIONS = [
    ["Bridge-buy resin from Singapore", 0.84, 11.7, 27, "lines"],
    ["Divert four sailings to Khor Fakkan", 0.9, 7.6, 27, "customers"],
    ["Bind war-risk cover", 1.36, 5.7, 27, "cash"],
    ["Pre-buy a month of Pune’s resin", 0.8, 1.8, 27, "lines"],
    ["Overtime at Gebze before the union vote", 0.45, 2.1, 16, "lines"],
    ["Swap the two exposed ME4 feeders", 0.12, 1.4, 15, "rules"]
  ];
  var DIALS = [
    { k: "act", label: "Act on a risk once its chance passes", opts: ["15%", "25%", "35%"], v: [15, 25, 35], pick: 1, note: ["Acts early, on the strike and sanctions risks too", "Acts on the Hormuz risks the brief leads with", "Waits until a closure looks likelier than today’s 27%"] },
    { k: "spend", label: "Most you’d spend to protect a dollar at risk", opts: ["15¢", "30¢", "45¢"], v: [0.15, 0.3, 0.45], pick: 1, note: ["Only the cheapest protection", "Pays for protection that’s clearly worth it", "Pays for protection even when it’s close"] },
    { k: "auto", label: "Agents may act on their own below", opts: ["$1k", "$10k", "$50k"], v: [1, 10, 50], pick: 1, note: ["9 of this week’s 23 agent changes would go ahead on their own", "17 of this week’s 23 agent changes would go ahead on their own", "21 of this week’s 23 agent changes would go ahead on their own"] }
  ];

  window.DESK = { tasks: T, agents: AGENTS, lids: LIDS, forecast: FORECAST, field: FIELD, thread: THREAD, draft: DRAFT, goals: GOALS, decisions: DECISIONS, dials: DIALS };
})();
