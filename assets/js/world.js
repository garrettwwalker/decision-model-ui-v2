/* Halvorsen's world: every thing Penumbra tracks for the demo client (sites, suppliers, routes, ports, ships, orders,
   products, customers, contracts, people, and agents), how they're linked, and what each of your questions would do to
   them. It's the single source for the explorer (explore.html), and the place to add any new object.

   The flow model is small and exact: each object can lose some share of its output on a given day. A question's scenario
   takes objects offline for a number of days (`off`) and adds costs outside the flow (`fixed`). An object's input runs
   short once its stock (`cover`, in days of full use) is spent; a plant needs `ramp` days to restart after. Money is in
   $M; `rate` is what a day fully stopped costs. Products and customers count revenue at risk, kept apart from losses.
   Under the Hormuz closure the losses come to about $140.7M, which at the brief's 27% is its $38.0M expected loss,
   split as the brief splits it: line stops $16.9M, stock-outs $9.8M, war-risk and bunker $6.7M, trapped cargo $4.5M. */
(function () {
  var H = 60; // days simulated

  // ---------- your questions (the brief's four, and one from outside your watchlist) ----------
  var QUESTIONS = [
    { id: "hormuz", name: "Hormuz closes", long: "The Strait of Hormuz closes for a week or more", p: 0.27, move: "+3% overnight",
      next: "War-risk quote expires Wed Oct 7", page: "briefing.html#bottom-line", off: { hormuz: 21 },
      fixed: { warrisk: 17.1, bunker: 8.0 }, span: "a closure of about three weeks" },
    { id: "redsea", name: "Red Sea shuts", long: "Ships stop using the Red Sea and go round the Cape", p: 0.31, move: "−1% overnight",
      next: "Cape space hold expires Fri Oct 9", page: "redsea.html", off: { redsea: 14 }, fixed: { bunker: 6.2 },
      span: "two extra weeks at sea round the Cape" },
    { id: "strike", name: "Gebze strike", long: "Metalworkers strike at the Gebze plant", p: 0.16, move: "No change",
      next: "Union strike vote Tue Oct 20", page: "agents.html", off: { gebze: 10 }, fixed: {}, span: "a ten-day strike" },
    { id: "feeders", name: "Feeder sanctions", long: "The two chartered feeders are sanctioned", p: 0.15, move: "+2% overnight",
      next: "Flag registry review Thu Oct 8", page: "memo.html", off: { feeders: 21 }, fixed: { feeders: 2.4 },
      span: "three weeks without the feeders" },
    { id: "jubailfm", name: "Jubail force majeure", long: "The Jubail resin supplier declares force majeure", p: 0.08, move: "Outside your watchlist",
      next: "Plant restart due Mon Oct 19", page: "briefing.html", off: { jubail: 30 }, fixed: {}, span: "a month without Jubail" }
  ];

  // ---------- people ----------
  var PEOPLE = [
    { id: "you", name: "You", role: "Chief Operating Officer", place: "Dubai" },
    { id: "aylin", name: "Aylin Demir", role: "VP Procurement", place: "Istanbul" },
    { id: "tomas", name: "Tomas Varga", role: "VP Logistics", place: "Dubai" },
    { id: "hanne", name: "Hanne Sørli", role: "Group Treasurer", place: "Oslo" },
    { id: "murat", name: "Murat Kaya", role: "Plant director, Gebze", place: "Gebze" },
    { id: "elif", name: "Elif Şahin", role: "Production manager, Gebze", place: "Gebze" },
    { id: "selma", name: "Selma Arslan", role: "Materials planner, Gebze", place: "Gebze" },
    { id: "vikram", name: "Vikram Rao", role: "Plant director, Pune", place: "Pune" },
    { id: "farah", name: "Farah Saleh", role: "Port operations manager", place: "Jebel Ali" },
    { id: "layla", name: "Layla Mansour", role: "Head of key accounts, GCC", place: "Dubai" }
  ];

  // ---------- agents (the agents page's pool, in its order, so each keeps its color) ----------
  var AGENTS = ["Strait traffic", "War-risk notices", "Port agents’ inboxes", "Diplomatic wire", "Resin suppliers", "Freight and fuel",
    "Red Sea transits", "Houthi statements", "Union channels", "Local press", "Sanctions lists", "Vessel registry", "Supplier risk monitor",
    "News digest", "Customs filings", "Weather and storms", "Resin buyer", "Booking agent", "Cover broker", "Customer letters",
    "Cape routing", "Labour relations", "Stock planner", "Feeder rebooking", "Contract assistant", "Procurement desk"];
  var SENSE = 16; // the first 16 report in; the rest act
  var COLORS = ["#db3324", "#2f7a52", "#a16207", "#161412", "#7a1f2b", "#5b7f3a", "#c2410c", "#6a655e"];

  // ---------- the systems facts come from (named for Halvorsen's own stack) ----------
  var SYS = {
    sap: "SAP S/4HANA", mes: "Siemens Opcenter", kin: "Kinaxis RapidResponse", ais: "Spire Maritime AIS", wd: "Workday",
    sf: "Salesforce", lloyds: "Lloyd’s List Intelligence", fin: "Anaplan, FY26 plan", tms: "Oracle Transportation", fuel: "S&P Global Platts", plan: "Totality"
  };

  /* ---------- objects ----------
     col: where it sits in the network (0 suppliers, 1 routes and ports, 2 our sites, 3 products, 4 customers); none = list only.
     inputs: [{ what, from: [{ id, share, via: [ids it passes] }], cover, frac }]; frac is the share of output that needs it. */
  var OBJECTS = [
    // suppliers
    { id: "jubail", kind: "supplier", col: 0, name: "Jubail resin supplier", place: "Jubail, Saudi Arabia", owner: "aylin",
      about: "Supplies PP resin to Gebze from a plant inside the Gulf. Takes feedstock from an Iranian joint venture.",
      agents: ["Resin suppliers", "Supplier risk monitor"], rate: 0,
      facts: [["Share of Gebze’s PP resin", "38%", "sap", "06:00"], ["Contract runs to", "June 2027", "sap", "Sep 30"], ["Plant running at", "70% (maintenance)", "plan", "04:05"]],
      events: [["Sep 28", "Cut runs at its Jubail plant for maintenance"], ["Oct 6", "Resin suppliers agent now checks twice a day"]] },
    { id: "mesaieed", kind: "supplier", col: 0, name: "Mesaieed resin supplier", place: "Mesaieed, Qatar", owner: "aylin",
      about: "Supplies PP resin to Gebze and HDPE to Pune, shipped out through the strait.",
      agents: ["Resin suppliers"], rate: 0,
      facts: [["Share of Gebze’s PP resin", "62%", "sap", "06:00"], ["Share of Pune’s HDPE", "75%", "sap", "06:00"], ["Contract runs to", "March 2027", "sap", "Sep 30"]] },
    { id: "kits", kind: "supplier", col: 0, name: "Compressor kit supplier", place: "Guangzhou, China", owner: "aylin",
      about: "Ships compressor kits for Gebze’s dryer line, transshipped at Jebel Ali.", agents: ["Customs filings"], rate: 0,
      facts: [["Kits a month", "18,000", "sap", "06:00"], ["Transshipped at", "Jebel Ali", "tms", "05:40"]] },
    { id: "ningbo", kind: "supplier", col: 0, name: "Ningbo TV maker", place: "Ningbo, China", owner: "aylin",
      about: "Builds our OLED TVs under contract and ships them to Jebel Ali for the Dubai DC.", agents: ["Customs filings"], rate: 0,
      facts: [["TVs a month", "6,500", "sap", "06:00"]] },
    { id: "sgresin", kind: "supplier", col: 0, alt: true, name: "Singapore resin supplier", place: "Jurong Island, Singapore", owner: "aylin",
      about: "Offering 7,000 t for Gebze and Pune, outside the strait. The bridge-buy waits on your signature.",
      agents: ["Resin buyer", "Procurement desk"], rate: 0,
      facts: [["Offer", "7,000 t, lapses Fri Oct 9", "plan", "06:00"], ["First 4,000 t lands", "October 20", "plan", "06:00"], ["Price", "$1,180 a tonne", "sap", "05:10"]],
      events: [["Oct 5", "Quoted 7,000 t for Gebze and Pune"], ["Oct 9", "The offer lapses", "future"]] },
    { id: "aegean", kind: "supplier", col: 0, alt: true, name: "Aegean Polymers", place: "Izmir, Türkiye", owner: "aylin",
      about: "Its AP-340 grade is in trials on Gebze’s Cell 4. A pass would give Gebze a resin source a day away by road.",
      agents: ["Resin buyer", "Contract assistant"], rate: 0,
      facts: [["Grade", "AP-340", "plan", "08:20"], ["Trial runs passed", "1 of 3", "mes", "08:40"], ["Price ceiling (brief v2)", "$1,240 a tonne", "plan", "07:30"]] },
    { id: "ulsan", kind: "supplier", col: 0, alt: true, name: "Ulsan resin supplier", place: "Ulsan, South Korea", owner: "aylin",
      about: "One grade in qualification for Gebze, about 30 days away by sea.", agents: ["Resin suppliers"], rate: 0,
      facts: [["Ready by", "Late November", "plan", "Oct 2"]] },

    // routes and ports
    { id: "hormuz", kind: "route", col: 1, name: "Strait of Hormuz", place: "Between Iran and Oman", owner: "tomas",
      about: "Every Gulf call we make passes through it: our resin out of Jubail and Mesaieed, and all inbound boxes to Jebel Ali and Dammam.",
      agents: ["Strait traffic", "War-risk notices", "Diplomatic wire"], rate: 0,
      facts: [["Transits, share of normal", "61%", "ais", "06:00"], ["Tankers turned back overnight", "3", "ais", "05:30"], ["War-risk premium", "0.45% of hull", "lloyds", "06:00"]],
      events: [["Sep 29", "Sanctions talks collapse"], ["Oct 4", "Third boarding of a Western-flagged ship in 10 days"], ["Oct 6", "Chance of a closure rises to 27%"], ["Oct 8", "Brokers’ draft would list the whole strait", "future"]] },
    { id: "redsea", kind: "route", col: 1, name: "Red Sea and Suez", place: "Bab el-Mandeb to Port Said", owner: "tomas",
      about: "Gulf resin reaches Gebze through Suez. Going round the Cape adds about two weeks.",
      agents: ["Red Sea transits", "Houthi statements", "Cape routing"], rate: 0,
      facts: [["Transits, share of normal", "48%", "ais", "06:00"], ["Extra days round the Cape", "14", "tms", "Oct 5"]] },
    { id: "jebelali", kind: "port", col: 1, name: "Jebel Ali port", place: "Dubai, UAE", owner: "farah",
      about: "Our main Gulf port, inside the strait: three-quarters of the Dubai DC’s stock lands here.",
      agents: ["Port agents’ inboxes", "Customs filings"], rate: 0, inputs: [{ what: "Ships through the strait", from: [{ id: "hormuz", share: 1 }], cover: 0, frac: 1 }],
      facts: [["Our calls this month", "14", "tms", "06:00"], ["Thursday calls cancelled", "2 carriers", "plan", "02:14"]] },
    { id: "khorfakkan", kind: "port", col: 1, alt: true, name: "Khor Fakkan port", place: "Sharjah, UAE (outside the strait)", owner: "farah",
      about: "Outside the strait, 140 km by road from the Dubai DC. Four slots are held on option for the diversion.",
      agents: ["Booking agent", "Port agents’ inboxes"], rate: 0,
      facts: [["Slots held on option", "4, until Thu 14:00", "tms", "02:14"], ["Road to the Dubai DC", "140 km", "tms", "—"]],
      events: [["Oct 6", "Booking agent holds four slots"], ["Oct 8", "Booking closes at 14:00", "future"]] },
    { id: "dammamport", kind: "port", col: 1, name: "Dammam port", place: "Dammam, Saudi Arabia", owner: "farah",
      about: "Feeds the Dammam DC, deep inside the Gulf.", agents: ["Port agents’ inboxes"], rate: 0,
      inputs: [{ what: "Ships through the strait", from: [{ id: "hormuz", share: 1 }], cover: 0, frac: 1 }],
      facts: [["Our calls this month", "4", "tms", "06:00"]] },
    { id: "feeders", kind: "ship", col: 1, name: "Two chartered feeders", place: "Khor Fakkan to Jebel Ali", owner: "farah",
      about: "Shuttle about a quarter of the Dubai DC’s boxes in from Khor Fakkan. Their technical manager also runs tankers named in September.",
      agents: ["Sanctions lists", "Vessel registry", "Feeder rebooking"], rate: 0.15,
      inputs: [{ what: "Passage through the strait", from: [{ id: "hormuz", share: 1 }], cover: 0, frac: 1 }],
      facts: [["Containers a week", "About 1,100", "tms", "06:00"], ["Flag registry review", "Thu Oct 8", "plan", "Oct 5"]],
      events: [["Sep 18", "Five tankers sharing their manager named"], ["Oct 8", "Flag registry review", "future"]] },

    // our sites
    { id: "gebze", kind: "site", col: 2, name: "Gebze plant", place: "Gebze, Türkiye", owner: "murat",
      about: "Makes washers, dishwashers, and dryers for Europe and the Middle East on three lines. All of its PP resin comes from inside the Gulf.",
      agents: ["Resin suppliers", "Union channels", "Local press", "Stock planner", "Labour relations"], rate: 3.3, ramp: 2,
      inputs: [
        { what: "PP resin", from: [{ id: "jubail", share: 0.378, via: ["hormuz", "redsea"] }, { id: "mesaieed", share: 0.622, via: ["hormuz", "redsea"] }], cover: 11, frac: 1 },
        { what: "Compressor kits", from: [{ id: "kits", share: 1, via: ["jebelali"] }], cover: 5, frac: 0.2 }
      ],
      facts: [["PP resin on hand", "11 days", "sap", "06:00"], ["Compressor kits on hand", "5 days", "sap", "06:00"], ["Lines running", "3 of 3", "mes", "06:02"],
        ["A day fully stopped costs", "$3.3M, $1.1M a line", "fin", "Oct 1"], ["People", "1,240", "wd", "Oct 5"]],
      events: [["Sep 28", "Jubail supplier cuts runs for maintenance"], ["Oct 6", "Cell 4 runs AP-340 trials"], ["Oct 9", "Last day to order Singapore resin", "future"], ["Oct 20", "Union strike vote", "future"]] },
    { id: "pune", kind: "site", col: 2, name: "Pune plant", place: "Pune, India", owner: "vikram",
      about: "Builds fridges and air conditioners. Three-quarters of its HDPE resin comes from Mesaieed, through the strait.",
      agents: ["Resin suppliers", "Stock planner"], rate: 2.05, ramp: 2,
      inputs: [
        { what: "HDPE resin", from: [{ id: "mesaieed", share: 0.75, via: ["hormuz"] }], cover: 8, frac: 1 },
        { what: "Aluminum coil", from: [{ id: "jebelali", share: 1 }], cover: 12, frac: 0.3 }
      ],
      facts: [["HDPE resin on hand", "8 days", "sap", "06:00"], ["Aluminum coil on hand", "12 days", "sap", "06:00"], ["A day fully stopped costs", "$2.05M", "fin", "Oct 1"], ["People", "980", "wd", "Oct 5"]] },
    { id: "dubaidc", kind: "site", col: 2, name: "Dubai distribution center", place: "Jebel Ali, UAE", owner: "farah",
      about: "Serves the Gulf states and our key accounts, and sells through three Dubai traders. Its stock comes in through Jebel Ali and the feeders.",
      agents: ["Port agents’ inboxes", "Customer letters", "Stock planner"], rate: 2.0,
      inputs: [{ what: "Finished goods", from: [{ id: "jebelali", share: 0.75 }, { id: "feeders", share: 0.25 }], cover: 9, frac: 1 }],
      facts: [["Stock on hand", "9 days", "sap", "06:00"], ["Stock on hand, by Kinaxis", "8.4 days", "kin", "06:00"], ["Share of group revenue", "11%", "fin", "Oct 1"], ["Orders shipping this week", "412", "sap", "06:00"]],
      events: [["Oct 8", "Khor Fakkan booking closes", "future"]] },
    { id: "dammamdc", kind: "site", col: 2, name: "Dammam distribution center", place: "Dammam, Saudi Arabia", owner: "farah",
      about: "Serves eastern Saudi Arabia. Nothing can be diverted to it from outside the strait.", agents: ["Port agents’ inboxes"], rate: 0.82,
      inputs: [{ what: "Finished goods", from: [{ id: "dammamport", share: 1 }], cover: 6, frac: 1 }],
      facts: [["Stock on hand", "6 days", "kin", "06:00"]] },

    // products (revenue at risk)
    { id: "wm8", kind: "product", col: 3, rev: true, name: "HV-WM8 front-load washer", place: "Built in Gebze", owner: "murat", agents: ["Stock planner"], rate: 1.01,
      about: "Our best-selling washer in Europe and the Gulf.", inputs: [{ what: "Washers", from: [{ id: "gebze", share: 1 }], cover: 6, frac: 1 }],
      facts: [["Weeks of finished stock", "Under 1", "kin", "06:00"], ["Revenue a month", "$18M", "sf", "Oct 1"]] },
    { id: "dw45", kind: "product", col: 3, rev: true, name: "HV-DW45 dishwasher", place: "Built in Gebze", owner: "murat", agents: ["Stock planner"], rate: 0.56,
      about: "Built on Gebze’s Line 2.", inputs: [{ what: "Dishwashers", from: [{ id: "gebze", share: 1 }], cover: 8, frac: 1 }],
      facts: [["Revenue a month", "$9M", "sf", "Oct 1"]] },
    { id: "fr90", kind: "product", col: 3, rev: true, name: "HV-FR90 French-door fridge", place: "Built in Pune", owner: "vikram", agents: ["Stock planner"], rate: 1.43,
      about: "Our premium fridge, sold across India and the Gulf.", inputs: [{ what: "Fridges", from: [{ id: "pune", share: 1 }], cover: 5, frac: 1 }],
      facts: [["Revenue a month", "$16M", "sf", "Oct 1"]] },
    { id: "ac24", kind: "product", col: 3, rev: true, name: "HV-AC24 air conditioner", place: "Built in Pune", owner: "vikram", agents: ["Stock planner"], rate: 0.75,
      about: "Split air conditioner, sold mostly in the Gulf.", inputs: [{ what: "Air conditioners", from: [{ id: "pune", share: 1 }], cover: 6, frac: 1 }],
      facts: [["Revenue a month", "$7M", "sf", "Oct 1"]] },
    { id: "oled55", kind: "product", col: 3, rev: true, name: "HV-OLED55 TV", place: "Made in Ningbo", owner: "layla", agents: ["Customs filings"], rate: 0.345,
      about: "Made under contract in Ningbo and landed at Jebel Ali.", inputs: [{ what: "TVs", from: [{ id: "ningbo", share: 1, via: ["jebelali"] }], cover: 10, frac: 1 }],
      facts: [["Revenue a month", "$10M", "sf", "Oct 1"]] },

    // customers (revenue at risk)
    { id: "alnoor", kind: "customer", col: 4, rev: true, name: "Al Noor Hypermarkets", place: "UAE and Oman", owner: "layla", agents: ["Customer letters"], rate: 0.28,
      about: "Our largest Gulf retailer. Its contract carries late-delivery penalties after five days.", inputs: [{ what: "Deliveries", from: [{ id: "dubaidc", share: 1 }], cover: 5, frac: 1 }],
      facts: [["Revenue a year", "$96M", "sf", "Oct 1"], ["Late-delivery penalty after", "5 days", "sf", "Mar 2026"]] },
    { id: "ghe", kind: "customer", col: 4, rev: true, name: "Gulf Home Electronics", place: "Saudi Arabia and Kuwait", owner: "layla", agents: ["Customer letters"], rate: 0.18,
      about: "Electronics chain buying TVs and air conditioners.", inputs: [{ what: "Deliveries", from: [{ id: "dubaidc", share: 0.6 }, { id: "dammamdc", share: 0.4 }], cover: 7, frac: 1 }],
      facts: [["Revenue a year", "$58M", "sf", "Oct 1"]] },
    { id: "traders", kind: "customer", col: 4, rev: true, name: "Three Dubai traders", place: "Deira, Dubai", owner: "layla", agents: ["Sanctions lists"], rate: 0.15,
      about: "Buy from the Dubai DC and resell across the region, some of it to buyers we can’t see.", inputs: [{ what: "Deliveries", from: [{ id: "dubaidc", share: 1 }], cover: 4, frac: 1 }],
      facts: [["Share of MENA volume", "14%", "sf", "Oct 1"], ["Onward sales we can trace", "About 60%", "plan", "Oct 5"]] },

    // ships and orders (list only)
    { id: "asterion", kind: "ship", name: "Asterion Dawn", place: "Loading at Jubail, inside the strait", owner: "farah", agents: ["Strait traffic"], rate: 0.2,
      about: "Carrying PO 7731-044, 4,200 t of PP resin for Gebze.", inputs: [{ what: "Passage", from: [{ id: "hormuz", share: 1 }], cover: 0, frac: 1 }],
      facts: [["Position", "Jubail, loading", "ais", "05:58"], ["Due at Gebze", "October 24", "tms", "05:40"]] },
    { id: "kestrel", kind: "ship", name: "Kestrel Bay", place: "At anchor, inside the strait", owner: "farah", agents: ["Strait traffic"], rate: 0.2,
      about: "Carrying PO 7731-051, 2,800 t of HDPE resin for Pune.", inputs: [{ what: "Passage", from: [{ id: "hormuz", share: 1 }], cover: 0, frac: 1 }],
      facts: [["Position", "Off Mesaieed, at anchor", "ais", "05:58"]] },
    { id: "sable", kind: "ship", name: "Sable Orchid", place: "Inbound, inside the strait", owner: "farah", agents: ["Strait traffic", "Cover broker"], rate: 0.2,
      about: "Carrying PO 4471-240, 2,150 fridges for the Dammam DC. Treasury needs its hull value to bind war-risk cover.",
      inputs: [{ what: "Passage", from: [{ id: "hormuz", share: 1 }], cover: 0, frac: 1 }],
      facts: [["Position", "Gulf, 40 nm past the strait", "ais", "05:58"], ["Hull value", "Not sent yet", "plan", "07:10"]] },
    { id: "corvane", kind: "ship", name: "Corvane Tessaly", place: "Gulf of Oman, can divert", owner: "farah", agents: ["Booking agent"], rate: 0.025,
      about: "Carrying PO 4471-208, 1,920 OLED TVs for Jebel Ali. One of the four sailings the diversion would move.",
      inputs: [{ what: "Passage", from: [{ id: "hormuz", share: 1 }], cover: 0, frac: 1 }], facts: [["Position", "Gulf of Oman", "ais", "05:58"]] },
    { id: "lumen", kind: "ship", name: "Lumen Strait", place: "Gulf of Oman, can divert", owner: "farah", agents: ["Booking agent"], rate: 0.025,
      about: "Carrying PO 4471-233, 3,400 washers for Jebel Ali. One of the four sailings the diversion would move.",
      inputs: [{ what: "Passage", from: [{ id: "hormuz", share: 1 }], cover: 0, frac: 1 }], facts: [["Position", "Gulf of Oman", "ais", "05:58"]] },
    { id: "po044", kind: "order", name: "PO 7731-044", place: "PP resin, 4,200 t, Jubail to Gebze", owner: "aylin", agents: ["Resin buyer"], rate: 0, value: 4.9,
      about: "Gebze’s next resin delivery, on the Asterion Dawn.", inputs: [{ what: "Shipment", from: [{ id: "asterion", share: 1 }], cover: 0, frac: 1 }], facts: [["Value", "$4.9M", "sap", "06:00"], ["Due", "October 24", "sap", "06:00"]] },
    { id: "po051", kind: "order", name: "PO 7731-051", place: "HDPE resin, 2,800 t, Mesaieed to Pune", owner: "aylin", agents: ["Resin buyer"], rate: 0, value: 3.3,
      about: "Pune’s next resin delivery, on the Kestrel Bay.", inputs: [{ what: "Shipment", from: [{ id: "kestrel", share: 1 }], cover: 0, frac: 1 }], facts: [["Value", "$3.3M", "sap", "06:00"]] },
    { id: "po117", kind: "order", name: "PO 6602-117", place: "Compressor kits, 18,000, Jebel Ali to Gebze", owner: "aylin", agents: ["Customs filings"], rate: 0, value: 2.6,
      about: "Waiting in the Jebel Ali yard for transshipment.", inputs: [{ what: "Transshipment", from: [{ id: "jebelali", share: 1 }], cover: 0, frac: 1 }], facts: [["Value", "$2.6M", "sap", "06:00"]] },
    { id: "po240", kind: "order", name: "PO 4471-240", place: "HV-FR90 fridges, 2,150, to Dammam", owner: "layla", agents: ["Customer letters"], rate: 0, value: 2.4,
      about: "On the Sable Orchid, for Gulf Home Electronics.", inputs: [{ what: "Shipment", from: [{ id: "sable", share: 1 }], cover: 0, frac: 1 }], facts: [["Value", "$2.4M", "sap", "06:00"]] },
    { id: "po208", kind: "order", name: "PO 4471-208", place: "HV-OLED55 TVs, 1,920, Ningbo to Jebel Ali", owner: "layla", agents: ["Booking agent"], rate: 0, value: 2.9,
      about: "On the Corvane Tessaly; can divert to Khor Fakkan.", inputs: [{ what: "Shipment", from: [{ id: "corvane", share: 1 }], cover: 0, frac: 1 }], facts: [["Value", "$2.9M", "sap", "06:00"]] },
    { id: "po233", kind: "order", name: "PO 4471-233", place: "HV-WM8 washers, 3,400, to Jebel Ali", owner: "layla", agents: ["Booking agent"], rate: 0, value: 2.0,
      about: "On the Lumen Strait; can divert to Khor Fakkan.", inputs: [{ what: "Shipment", from: [{ id: "lumen", share: 1 }], cover: 0, frac: 1 }], facts: [["Value", "$2.0M", "sap", "06:00"]] },

    // contracts (costs outside the flow)
    { id: "warrisk", kind: "contract", name: "Gulf war-risk cover", place: "Our Gulf calls, this quarter", owner: "hanne", agents: ["War-risk notices", "Cover broker"], rate: 0,
      about: "Today’s quote expires Wednesday at 5pm. If underwriters list the whole strait, premiums reprice upward.",
      facts: [["Value insured this quarter", "$620M", "sap", "Oct 1"], ["Premium today", "0.45% of hull", "lloyds", "06:00"], ["Quote expires", "Wed Oct 7, 17:00", "plan", "03:40"]],
      events: [["Oct 6", "Cover broker asks three more brokers"], ["Oct 7", "Today’s quote expires", "future"]] },
    { id: "bunker", kind: "contract", name: "Fourth-quarter bunker fuel", place: "80,000 t, Fujairah", owner: "hanne", agents: ["Freight and fuel"], rate: 0,
      about: "Unhedged. A closure would spike Fujairah prices, and the Cape route burns more fuel.",
      facts: [["Fuel this quarter", "80,000 t", "sap", "Oct 1"], ["Fujairah VLSFO", "$690 a tonne", "fuel", "06:00"]] }
  ];

  // the work already open on each object, across the platform
  var WORK = {
    gebze: [["Sign the Singapore resin order", "desk.html?task=po&from=explore", "Your desk"], ["Bridge-buy resin from Singapore", "team.html?directive=bridge", "Workflows"], ["Reply to Elif about Cell 4", "desk.html?task=elif&from=explore", "Your desk"]],
    pune: [["Sign the Singapore resin order", "desk.html?task=po&from=explore", "Your desk"]],
    sgresin: [["Sign the Singapore resin order", "desk.html?task=po&from=explore", "Your desk"]],
    aegean: [["Review QA Vision’s call on trial 3", "desk.html?task=qa&from=explore", "Your desk"], ["Watch the AP-340 trials", "agents.html#work", "Agents at work"]],
    jubail: [["How Sanctions Could Reach Our Resin", "memo.html", "Sample memo"]],
    mesaieed: [["How Sanctions Could Reach Our Resin", "memo.html", "Sample memo"]],
    dubaidc: [["Approve the Khor Fakkan diversion", "desk.html?task=divert&from=explore", "Your desk"], ["Move four sailings to Khor Fakkan", "team.html?directive=divert", "Workflows"]],
    khorfakkan: [["Approve the Khor Fakkan diversion", "desk.html?task=divert&from=explore", "Your desk"], ["Be Totality’s eyes at Khor Fakkan", "desk.html?task=field&from=explore", "Your desk"]],
    jebelali: [["Approve the Khor Fakkan diversion", "desk.html?task=divert&from=explore", "Your desk"]],
    corvane: [["Approve the Khor Fakkan diversion", "desk.html?task=divert&from=explore", "Your desk"]],
    lumen: [["Approve the Khor Fakkan diversion", "desk.html?task=divert&from=explore", "Your desk"]],
    warrisk: [["Bind war-risk cover and hedge bunker", "desk.html?task=cover&from=explore", "Your desk"], ["Cover our Gulf calls", "team.html?directive=cover", "Workflows"]],
    bunker: [["Bind war-risk cover and hedge bunker", "desk.html?task=cover&from=explore", "Your desk"]],
    sable: [["Unstick the war-risk cover", "team.html?directive=cover", "Workflows"]],
    hormuz: [["Check Totality’s read on Hormuz", "desk.html?task=forecast&from=explore", "Your desk"], ["Lock in three Hormuz protections", "briefing.html#waiting", "Daily brief"]],
    feeders: [["Who’s exposed if the feeders are named", "memo.html", "Sample memo"]],
    traders: [["Who’s exposed if sanctions widen", "memo.html", "Sample memo"]],
    alnoor: [["Tell key accounts about later deliveries", "team.html?directive=divert", "Workflows"]]
  };

  // ways around: what would keep an object running, and the decision that buys it
  var WAYS = {
    gebze: [["Bridge-buy Singapore resin", "Lands 4,000 t by October 20, before the stock runs out", "sgresin"], ["Qualify Aegean Polymers’ AP-340", "A day away by road if the Cell 4 trials pass", "aegean"]],
    pune: [["Bridge-buy Singapore resin", "Part of the 7,000 t goes to Pune", "sgresin"]],
    dubaidc: [["Divert four sailings to Khor Fakkan", "Trucks bring 85% of the inbound boxes in from outside the strait", "khorfakkan"]],
    jebelali: [["Divert four sailings to Khor Fakkan", "Khor Fakkan is outside the strait", "khorfakkan"]],
    warrisk: [["Bind cover at today’s quote", "Before underwriters list the whole strait", null]]
  };

  // ---------- indexes ----------
  var BY = {};
  OBJECTS.forEach(function (o) { BY[o.id] = o; o.inputs = o.inputs || []; o.ramp = o.ramp || 0; });
  PEOPLE.forEach(function (p) { BY[p.id] = { id: p.id, kind: "person", name: p.name, place: p.role + ", " + p.place, role: p.role, about: "", agents: [], inputs: [], rate: 0, facts: [] }; });
  AGENTS.forEach(function (n, i) {
    var id = "ag-" + n.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, "");
    BY[id] = { id: id, kind: "agent", name: n, place: i < SENSE ? "Information agent" : "Workflow agent", about: "", agents: [], inputs: [], rate: 0, facts: [], color: COLORS[i % COLORS.length] };
  });
  function agentId(n) { return "ag-" + n.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, ""); }

  // links: one per source of each input, with what flows
  var LINKS = [];
  OBJECTS.forEach(function (o) {
    o.inputs.forEach(function (inp) {
      inp.from.forEach(function (f) { LINKS.push({ a: f.id, b: o.id, what: inp.what, share: f.share, via: f.via || [], cover: inp.cover }); });
    });
  });
  // the ways around, drawn as links that aren't in use yet
  var ALT = [{ a: "sgresin", b: "gebze", what: "PP resin, if bought" }, { a: "sgresin", b: "pune", what: "HDPE resin, if bought" },
    { a: "aegean", b: "gebze", what: "AP-340 resin, if it passes" }, { a: "ulsan", b: "gebze", what: "PP resin, if qualified" },
    { a: "khorfakkan", b: "dubaidc", what: "Boxes by road, if diverted" }];

  // a topological order, so every object comes after what it draws on
  var ORDER = [], seen = {};
  function visit(id) {
    if (seen[id]) return; seen[id] = 1;
    var o = BY[id]; (o.inputs || []).forEach(function (i) { i.from.forEach(function (f) { visit(f.id); (f.via || []).forEach(visit); }); });
    ORDER.push(id);
  }
  OBJECTS.forEach(function (o) { visit(o.id); });

  // ---------- the flow model ----------
  // off: { id: days offline }; returns each object's daily lost share and its loss over the horizon
  function sim(off, fixed) {
    var out = {}, loss = {}, total = 0, rev = 0;
    ORDER.forEach(function (id) {
      var o = BY[id], arr = new Float32Array(H), d;
      var own = off[id] || 0;
      for (d = 0; d < own; d++) arr[d] = 1;
      o.inputs.forEach(function (inp) {
        var stock = inp.cover, short = new Float32Array(H);
        for (d = 0; d < H; d++) {
          var cut = 0;
          inp.from.forEach(function (f) {
            var x = out[f.id][d];
            (f.via || []).forEach(function (v) { x = Math.max(x, out[v][d]); });
            cut += f.share * x;
          });
          cut = Math.min(1, cut);
          if (cut > 0) {
            if (stock >= cut) { stock -= cut; }
            else { short[d] = cut - stock; stock = 0; }
          }
        }
        for (d = 0; d < H; d++) arr[d] = Math.max(arr[d], inp.frac * short[d]);
      });
      if (o.ramp) { // a stopped line takes `ramp` days to restart
        var src = Float32Array.from(arr);
        for (d = 1; d < H; d++) if (src[d] < src[d - 1]) for (var k = 0; k < o.ramp && d + k < H; k++) arr[d + k] = Math.max(arr[d + k], src[d - 1]);
      }
      out[id] = arr;
      var days = 0; for (d = 0; d < H; d++) days += arr[d];
      var l = days * (o.rate || 0) + ((fixed || {})[id] || 0);
      loss[id] = l;
      if (o.rev) rev += l; else total += l;
    });
    return { out: out, loss: loss, total: total, rev: rev };
  }
  function firstOut(arr) { for (var d = 0; d < H; d++) if (arr[d] > 0.001) return d; return -1; }
  function daysOut(arr) { var n = 0; for (var d = 0; d < H; d++) if (arr[d] > 0.001) n++; return n; }

  var RUNS = {};
  QUESTIONS.forEach(function (q) { RUNS[q.id] = sim(q.off, q.fixed); });

  // ---------- what each object faces across your questions ----------
  function owned(pid) { return OBJECTS.filter(function (o) { return o.owner === pid; }); }
  function watched(agentName) { return OBJECTS.filter(function (o) { return (o.agents || []).indexOf(agentName) >= 0; }); }
  function members(id) {
    var o = BY[id];
    if (o.kind === "person") return owned(id);
    if (o.kind === "agent") return watched(o.name);
    return null;
  }
  function exposure(id) {
    var o = BY[id], grp = members(id);
    var rows = QUESTIONS.map(function (q) {
      var r = RUNS[q.id], l = 0, first = -1, out = 0;
      if (grp) grp.forEach(function (m) { l += r.loss[m.id]; });
      else { l = r.loss[id]; first = firstOut(r.out[id]); out = daysOut(r.out[id]); }
      return { q: q, loss: l, exp: l * q.p, first: first, days: out, hit: l > 0.005 || out > 0 };
    });
    var miss = 1, exp = 0;
    rows.forEach(function (r) { if (r.hit) miss *= 1 - r.q.p; exp += r.exp; });
    return { rows: rows, exp: exp, chance: rows.some(function (r) { return r.hit; }) ? 1 - miss : 0, rev: !!o.rev };
  }

  // what an object going down for `days` would do downstream
  function ripple(id, days) {
    var off = {}; off[id] = days;
    var r = sim(off, {});
    var hit = ORDER.filter(function (x) { return x !== id && daysOut(r.out[x]) > 0; }).map(function (x) {
      return { o: BY[x], first: firstOut(r.out[x]), days: daysOut(r.out[x]), loss: r.loss[x] };
    }).sort(function (a, b) { return a.first - b.first || b.loss - a.loss; });
    return { hit: hit, total: r.total - (BY[id].rev ? 0 : r.loss[id]), self: r.loss[id], rev: r.rev - (BY[id].rev ? r.loss[id] : 0) };
  }

  function linksOf(id) {
    return {
      up: LINKS.filter(function (l) { return l.b === id; }),
      down: LINKS.filter(function (l) { return l.a === id || l.via.indexOf(id) >= 0; }),
      alt: ALT.filter(function (l) { return l.a === id || l.b === id; })
    };
  }

  window.World = {
    H: H, QUESTIONS: QUESTIONS, PEOPLE: PEOPLE, OBJECTS: OBJECTS, LINKS: LINKS, ALT: ALT, SYS: SYS, WORK: WORK, WAYS: WAYS,
    get: function (id) { return BY[id]; }, all: function () { return Object.keys(BY).map(function (k) { return BY[k]; }); },
    agentId: agentId, sim: sim, runs: RUNS, exposure: exposure, ripple: ripple, linksOf: linksOf, owned: owned, watched: watched,
    firstOut: firstOut, daysOut: daysOut
  };
})();
