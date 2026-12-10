/* The policy tracker's data: Corvane Sciences (fictional), a company that runs autonomous labs on top of licensed
   foundation models, and the US federal, state, and local measures that could reach it in 2027. As of Wednesday,
   December 9, 2026. Money is in $M for 2027: a measure's `cost` is what it would cost us if it passed (negative for an
   opening, which saves or earns us money). A measure's chance is the product of the chances of the steps still ahead
   in its `chain`, so the page can recompute it when a step is assumed. Laws already in force carry `law: true` and a
   certain yearly cost. Pending bills, rules, people, and events are made up; laws in force are summarized loosely. */
window.POLICY = (function () {
  var ASSETS = [
    { id: "calder", name: "North Calder campus", note: "Autonomous wet lab and a 38 MW compute hall, phase 1 under construction, opening in the third quarter of 2027; phase 2 adds 30 MW in 2028." },
    { id: "bio", name: "Biodesign platform", note: "Protein and sequence design sold to pharma and chemicals partners; 61% of 2026 revenue." },
    { id: "models", name: "Model supply", note: "Licensed frontier models from two providers sit under every Corvane agent." },
    { id: "pell", name: "Pell County compute", note: "60 MW leased in Texas, with an option to 95 MW in 2027." },
    { id: "data", name: "Partner data", note: "Assay and genomic data from 14 pharma and health-system partners, used to tune our models." },
    { id: "intl", name: "Customers abroad", note: "Six customers in the EU, the UK, Japan, and Singapore; 22% of revenue." }
  ];

  // stages: the steps every measure of a kind goes through; `at` is the index of the current one
  var BILL = ["Filed", "Committee", "First chamber", "Second chamber", "Signed", "In force"];
  var RULE = ["Notice", "Comment", "Proposed rule", "Final rule", "In force"];
  var LOCAL = ["Proposed", "Hearing", "Vote", "Approval", "In force"];

  var M = [
    // ---------- federal ----------
    { id: "preempt", level: "federal", jur: "US", kind: "up", title: "American AI Framework Act", code: "S. 2290",
      short: "Federal preemption", stages: BILL, at: 1, cost: -6,
      what: "Would set one federal rulebook for AI developers and deployers and void most state AI laws that go further, for ten years.",
      us: "Saves us the cost of tracking and complying with a growing patchwork of state rules, mostly California’s and New York’s.",
      chain: [
        { t: "Introduced by the Commerce chair", d: "2026-09-16", done: true },
        { t: "Commerce Committee markup", d: "2027-03-10", p: 0.62 },
        { t: "Clears 60 votes on the Senate floor", d: "2027-06-15", p: 0.3 },
        { t: "Passes the House", d: "2027-09-01", p: 0.72 },
        { t: "Signed", d: "2027-10-01", p: 0.95 }
      ],
      then: [
        { t: "State AI laws we comply with are voided", c: -4 },
        { t: "One federal disclosure regime in their place", c: -2 }
      ],
      hits: { models: 1, bio: 1 }, wk: -1, was: 9, people: ["commerce", "fsa", "newrank"], tags: ["Preemption"] },
    { id: "doj", level: "federal", jur: "US", kind: "up", title: "Justice Department challenge to state AI laws", code: "AI Litigation Task Force",
      short: "DOJ suits on state laws", stages: ["Order", "Task force", "Suit filed", "Injunction", "Ruling"], at: 1, cost: -2,
      what: "A December 2025 executive order set up a Justice Department task force to challenge state AI laws in court. It hasn’t yet sued over a law that covers us.",
      us: "An injunction against California’s training-data disclosure law would pause a compliance cost and the enforcement risk that comes with it.",
      chain: [
        { t: "Task force formed", d: "2026-01-10", done: true },
        { t: "Suit filed over a law that covers us", d: "2027-04-01", p: 0.58 },
        { t: "Preliminary injunction granted", d: "2027-08-01", p: 0.4 }
      ],
      then: [{ t: "California disclosure duties paused while the case runs", c: -2 }],
      hits: { models: 1 }, wk: 2, was: 15, people: ["commerce"], tags: ["Preemption"] },
    { id: "biosafe", level: "federal", jur: "US", kind: "threat", title: "Biological AI Safeguards Act", code: "S. 1187",
      short: "Biodesign tool screening", stages: BILL, at: 1, cost: 14,
      what: "Would require anyone offering an AI tool that can design functional biological sequences to verify customers, screen every design against a federal list of sequences of concern, and report suspicious requests within 72 hours. Tools above a capability line would need a license to export.",
      us: "Customer verification and screening on every design run, a slower path for customers abroad, and a license for the most capable tools. About $14M a year at our current volume.",
      chain: [
        { t: "Introduced with bipartisan cosponsors", d: "2026-09-24", done: true },
        { t: "Health Committee markup", d: "2027-04-14", p: 0.64 },
        { t: "Folded into the defense authorization", d: "2027-07-20", p: 0.6 },
        { t: "Survives the House-Senate conference", d: "2027-12-10", p: 0.88 }
      ],
      then: [
        { t: "Customer verification on every account", c: 3 },
        { t: "Screening on every design run slows throughput by 8%", c: 6 },
        { t: "Export licenses for two customers abroad", c: 5 }
      ],
      hits: { bio: 3, intl: 2, data: 1 }, wk: 4, was: 22, people: ["marquette", "fsa", "basp", "help"], tags: ["Biosecurity"] },
    { id: "bis", level: "federal", jur: "US", kind: "threat", title: "Export controls on biological design software", code: "Commerce rule",
      short: "Export controls", stages: RULE, at: 1, cost: 9,
      what: "An October advance notice from the Commerce Department floats adding software that designs proteins or genetic sequences to the export control list. Comments close January 15.",
      us: "Licenses for sales to six customers abroad. Two are in countries where licenses would likely be slow or refused.",
      chain: [
        { t: "Advance notice published", d: "2026-10-08", done: true },
        { t: "Comment period closes", d: "2027-01-15", p: 1 },
        { t: "Proposed rule published", d: "2027-05-01", p: 0.62 },
        { t: "Final rule in 2027", d: "2027-11-15", p: 0.7 }
      ],
      then: [
        { t: "Licenses needed for six customers abroad", c: 3 },
        { t: "Two customers lost or delayed a year", c: 6 }
      ],
      hits: { intl: 3, bio: 1 }, wk: 0, was: 38, people: ["bisote", "fsa"], tags: ["Biosecurity", "Trade"] },
    { id: "fda", level: "federal", jur: "US", kind: "up", title: "FDA final guidance on AI in drug development", code: "Guidance",
      short: "FDA AI guidance", stages: ["Draft", "Comment", "Final", "In use"], at: 1, cost: -5,
      what: "Final guidance on how drug sponsors should show an AI model is credible for a regulatory decision. A draft came out in January 2025.",
      us: "Clear rules would let pharma partners rely on our models in filings, which is the main thing holding back larger contracts.",
      chain: [
        { t: "Draft guidance issued", d: "2025-01-07", done: true },
        { t: "Final guidance in 2027", d: "2027-06-30", p: 0.6 }
      ],
      then: [{ t: "Two partners expand contracts into regulated work", c: -5 }],
      hits: { bio: 2 }, wk: 0, was: 55, people: ["fdaai"], tags: ["Health"] },

    // ---------- California ----------
    { id: "sb53", level: "state", jur: "CA", kind: "threat", law: true, title: "Transparency in Frontier AI Act", code: "SB 53 (2025)",
      short: "CA frontier AI law", stages: BILL, at: 5, cost: 0.4,
      what: "In force since January 1, 2026. Large frontier model developers must publish safety frameworks and report critical incidents.",
      us: "It doesn’t cover us directly, but our model providers’ safety frameworks now restrict some biological uses of their models, and they pass the cost on.",
      chain: [], then: [], hits: { models: 1 }, wk: 0, was: 100, people: [], tags: ["Frontier AI"] },
    { id: "ab2013", level: "state", jur: "CA", kind: "threat", law: true, title: "Training data transparency law", code: "AB 2013 (2024)",
      short: "CA training data law", stages: BILL, at: 5, cost: 0.3,
      what: "In force since January 1, 2026. Developers of generative AI offered in California, including those who substantially modify a model, must post a summary of their training data.",
      us: "We posted our summaries in January. The ongoing cost is keeping them current as we tune models on partner data.",
      chain: [], then: [], hits: { models: 1, data: 1 }, wk: 0, was: 100, people: [], tags: ["Disclosure"] },
    { id: "casb271", level: "state", jur: "CA", kind: "threat", title: "Biological design AI accountability bill", code: "SB 271 (to be filed)",
      short: "CA biodesign audits", stages: BILL, at: 0, cost: 6,
      what: "Would require yearly third-party audits of AI tools that design biological sequences sold in California, and incident reports to the state health department within 72 hours. Last session’s version died in Appropriations in August.",
      us: "Audits and reporting for every California customer, and the risk that a reported incident becomes public before we can explain it.",
      chain: [
        { t: "Author announces reintroduction", d: "2026-11-20", done: true },
        { t: "Passes Senate Health", d: "2027-04-08", p: 0.7 },
        { t: "Clears Appropriations", d: "2027-05-21", p: 0.75 },
        { t: "Passes both houses", d: "2027-09-10", p: 0.82 },
        { t: "Signed by the governor", d: "2027-10-10", p: 0.7 }
      ],
      then: [
        { t: "Yearly third-party audits", c: 2.5 },
        { t: "72-hour incident reporting", c: 1.5 },
        { t: "Two California customers pause renewals", c: 2 }
      ],
      hits: { bio: 2, data: 1 }, wk: 5, was: 18, people: ["vega", "rao", "fsa"], tags: ["Biosecurity"] },

    // ---------- Texas ----------
    { id: "traiga", level: "state", jur: "TX", kind: "up", title: "Regulatory sandbox under the Texas AI law", code: "HB 149 (2025)",
      short: "TX AI sandbox", stages: ["Law", "Window open", "Applied", "Admitted", "Testing"], at: 1, cost: -3,
      what: "The Texas Responsible AI Governance Act, in force since January 1, 2026, lets companies test AI systems for up to 36 months under lighter rules.",
      us: "A place to run an autonomous lab pilot next to our Pell County compute, with fewer state approvals in the way.",
      chain: [
        { t: "Sandbox window opens", d: "2026-09-01", done: true },
        { t: "We file our application", d: "2027-02-01", p: 0.95 },
        { t: "Admitted to the sandbox", d: "2027-05-01", p: 0.74 }
      ],
      then: [{ t: "Texas lab pilot starts six months sooner", c: -3 }],
      hits: { pell: 1 }, wk: 0, was: 70, people: ["dir"], tags: ["Sandbox"] },
    { id: "sb6", level: "state", jur: "TX", kind: "threat", title: "Large-load grid rules", code: "SB 6 (2025) rules",
      short: "TX large-load rules", stages: RULE, at: 2, cost: 4,
      what: "A 2025 law gives Texas grid regulators new rules for users above 75 MW: interconnection studies, cost sharing, and a duty to cut load in emergencies. The utility commission’s final rules are due early in 2027.",
      us: "Taking our Pell County option from 60 MW to 95 MW would cross the line, adding a study, a deposit, and curtailment that could idle the hall on the hottest days.",
      chain: [
        { t: "Law signed", d: "2025-06-20", done: true },
        { t: "Utility commission adopts final rules", d: "2027-03-01", p: 0.85 },
        { t: "Curtailment duty applies to our expansion", d: "2027-06-01", p: 0.8 }
      ],
      then: [
        { t: "Interconnection study and deposit", c: 1.5 },
        { t: "Curtailment on peak days", c: 2.5 }
      ],
      hits: { pell: 3 }, wk: 0, was: 64, people: ["puct", "harlan"], tags: ["Energy"] },
    { id: "txwater", level: "state", jur: "TX", kind: "threat", title: "Data center water reporting bill", code: "HB 1630 (filed)",
      short: "TX water reporting", stages: BILL, at: 0, cost: 3,
      what: "Would require data centers to report water use monthly and let groundwater districts cap new withdrawals during drought.",
      us: "Pell County’s aquifer is already in a drought stage; a cap could stop the expansion’s cooling plan.",
      chain: [
        { t: "Prefiled for the 2027 session", d: "2026-11-10", done: true },
        { t: "Committee hearing", d: "2027-03-15", p: 0.6 },
        { t: "Passes the House", d: "2027-04-25", p: 0.55 },
        { t: "Passes the Senate", d: "2027-05-20", p: 0.5 },
        { t: "Signed", d: "2027-06-20", p: 0.9 }
      ],
      then: [{ t: "Cooling redesign for the expansion", c: 3 }],
      hits: { pell: 2 }, wk: 3, was: 8, people: ["barrett", "harlan"], tags: ["Energy", "Water"] },

    // ---------- Massachusetts ----------
    { id: "maload", level: "state", jur: "MA", kind: "threat", title: "Large energy load facilities bill", code: "H.4127 (to be filed)",
      short: "MA large-load bill", stages: BILL, at: 0, cost: 18,
      what: "Would require state utility review and public water and energy disclosures for any facility above 20 MW, and would let towns adopt moratoria on them by simple majority instead of two-thirds.",
      us: "Phase 2 of North Calder would need state review, and the lower bar would make a future town moratorium far easier to pass.",
      chain: [
        { t: "Filed for the new session", d: "2027-01-16", p: 0.95 },
        { t: "Reported out of the energy committee", d: "2027-06-30", p: 0.55 },
        { t: "Passes both chambers in 2027", d: "2027-11-19", p: 0.45 },
        { t: "Signed", d: "2027-12-15", p: 0.85 }
      ],
      then: [
        { t: "State review delays phase 2 by a year", c: 12 },
        { t: "Water and energy disclosures", c: 1 },
        { t: "Simple-majority moratoria become possible", c: 5 }
      ],
      hits: { calder: 3 }, wk: 2, was: 14, people: ["delgado", "cbc", "healey"], tags: ["Energy", "Local control"] },
    { id: "malabs", level: "state", jur: "MA", kind: "threat", title: "Autonomous laboratory oversight bill", code: "S.2733 (to be filed)",
      short: "MA autonomous labs", stages: BILL, at: 0, cost: 3,
      what: "Would require labs that run experiments chosen by AI to register with the state health department and have a local biosafety committee review their protocols each year.",
      us: "Registration and yearly review for Cambridge and North Calder. Workable if we help write it; costly if we don’t.",
      chain: [
        { t: "Filed for the new session", d: "2027-01-16", p: 0.9 },
        { t: "Reported out of the public health committee", d: "2027-07-15", p: 0.4 },
        { t: "Passes both chambers in 2027", d: "2027-11-19", p: 0.35 },
        { t: "Signed", d: "2027-12-15", p: 0.9 }
      ],
      then: [{ t: "Registration and yearly biosafety reviews", c: 3 }],
      hits: { calder: 1, bio: 1 }, wk: 1, was: 9, people: ["liu", "cbc", "basp"], tags: ["Biosafety"] },
    { id: "mlsc", level: "state", jur: "MA", kind: "up", title: "Life sciences center AI lab grant", code: "Grant decision",
      short: "MA lab grant", stages: ["Program", "Applied", "Board vote", "Award"], at: 1, cost: -8,
      what: "A state life sciences center grant for AI-driven lab infrastructure. We applied in October for the North Calder wet lab.",
      us: "An $8M grant toward the wet lab, and a public sign that the state backs the campus.",
      chain: [
        { t: "Application submitted", d: "2026-10-15", done: true },
        { t: "Board approves the award", d: "2027-03-18", p: 0.6 }
      ],
      then: [{ t: "$8M toward the wet lab", c: -8 }],
      hits: { calder: 2 }, wk: -3, was: 66, people: ["cbc", "healey"], tags: ["Funding"] },

    // ---------- New York, Illinois ----------
    { id: "raise", level: "state", jur: "NY", kind: "threat", law: true, title: "RAISE Act", code: "Frontier AI safety law",
      short: "NY RAISE Act", stages: BILL, at: 5, cost: 0.6,
      what: "New York’s frontier AI safety law takes full effect in 2027. Large developers must publish safety protocols and report serious incidents.",
      us: "Like California’s law it doesn’t cover us, but it adds to the pressure on our model providers to restrict biological uses.",
      chain: [], then: [], hits: { models: 1 }, wk: 0, was: 100, people: [], tags: ["Frontier AI"] },
    { id: "ilgipa", level: "state", jur: "IL", kind: "threat", title: "Genetic privacy amendment for AI training", code: "SB 2210 (filed)",
      short: "IL genetic data bill", stages: BILL, at: 0, cost: 5,
      what: "Would extend Illinois’s genetic privacy law to cover training AI models on genetic data, with per-person damages and new consent rules.",
      us: "Genomic data from two Illinois health systems would need new consent, or we’d have to retrain without it.",
      chain: [
        { t: "Filed", d: "2026-12-01", done: true },
        { t: "Passes Senate Judiciary", d: "2027-03-20", p: 0.6 },
        { t: "Passes the Senate", d: "2027-04-15", p: 0.55 },
        { t: "Passes the House", d: "2027-05-31", p: 0.45 },
        { t: "Signed", d: "2027-08-15", p: 0.85 }
      ],
      then: [{ t: "Retrain without Illinois genomic data", c: 5 }],
      hits: { data: 3 }, wk: 0, was: 12, people: [], tags: ["Privacy"] },

    // ---------- local ----------
    { id: "moratorium", level: "local", jur: "MA", place: "North Calder", kind: "threat", title: "North Calder moratorium on high-load research facilities", code: "Article 4, Special Town Meeting",
      short: "North Calder moratorium", stages: LOCAL, at: 1, cost: 31,
      what: "An 18-month moratorium on new research facilities that draw more than 10 MW. It would stop the compute hall’s phase 2 and its substation, though not the wet lab already permitted. It needs a two-thirds vote, then the state attorney general’s sign-off.",
      us: "The compute hall’s second phase slips at least 18 months; we’d carry the load in Texas at a higher cost, and biodesign capacity would be capped through 2028.",
      chain: [
        { t: "Article placed on the warrant", d: "2026-12-01", done: true },
        { t: "Planning Board recommends it", d: "2027-01-12", p: 0.55 },
        { t: "Two-thirds vote at town meeting", d: "2027-01-26", p: 0.75 },
        { t: "Attorney general approves the bylaw", d: "2027-04-26", p: 0.92 }
      ],
      then: [
        { t: "Phase 2 and its substation paused 18 months", c: 14 },
        { t: "Load moved to Texas at a higher price", c: 9 },
        { t: "Biodesign capacity capped through 2028", c: 8 }
      ],
      hits: { calder: 3, bio: 2, pell: 1 }, wk: 6, was: 12, people: ["selectboard", "scb", "okafor", "healey", "dubois"], tags: ["Local control", "Energy"] },
    { id: "wetlands", level: "local", jur: "MA", place: "North Calder", kind: "threat", title: "Calder Brook wetlands appeal", code: "Appeal to the state",
      short: "Wetlands appeal", stages: ["Order", "Appeal", "State review", "Decision"], at: 2, cost: 6,
      what: "The residents’ group appealed the conservation commission’s permit for work near Calder Brook to the state environmental agency, asking for wider buffers.",
      us: "New conditions would move the stormwater basin and delay site work by about four months.",
      chain: [
        { t: "Appeal filed", d: "2026-11-03", done: true },
        { t: "State issues new conditions", d: "2027-03-01", p: 0.3 }
      ],
      then: [{ t: "Basin redesign and a four-month delay", c: 6 }],
      hits: { calder: 2 }, wk: 0, was: 30, people: ["scb"], tags: ["Water"] },
    { id: "cambridge", level: "local", jur: "MA", place: "Cambridge", kind: "threat", title: "Cambridge biosafety rules for autonomous experiments", code: "Ordinance amendment",
      short: "Cambridge biosafety", stages: LOCAL, at: 1, cost: 2,
      what: "The city’s biosafety committee has drafted an amendment bringing AI-directed experiments under its review, with a human sign-off on each new protocol.",
      us: "Our Kendall Square lab would need protocol sign-offs, slowing the experiments our agents run overnight.",
      chain: [
        { t: "Committee drafts the amendment", d: "2026-11-05", done: true },
        { t: "Public hearing", d: "2027-01-20", p: 1 },
        { t: "City Council adopts it", d: "2027-03-08", p: 0.5 }
      ],
      then: [{ t: "Human sign-off on each new protocol", c: 2 }],
      hits: { bio: 1 }, wk: 0, was: 50, people: ["cambio"], tags: ["Biosafety"] },
    { id: "abatement", level: "local", jur: "TX", place: "Pell County", kind: "up", title: "Pell County tax abatement for the expansion", code: "County agreement",
      short: "Pell County abatement", stages: LOCAL, at: 1, cost: -7,
      what: "A ten-year property tax abatement for taking the compute lease to 95 MW, before the county commissioners on February 8.",
      us: "About $7M over ten years, and the county’s backing in the water fight.",
      chain: [
        { t: "Agreement drafted", d: "2026-11-12", done: true },
        { t: "Commissioners approve it", d: "2027-02-08", p: 0.64 }
      ],
      then: [{ t: "$7M in abated taxes", c: -7 }],
      hits: { pell: 2 }, wk: -4, was: 72, people: ["harlan"], tags: ["Funding", "Water"] }
  ];

  // a week-by-week history for each measure's chance (13 weeks to now), smooth with a little noise, ending at the
  // chance now and passing through `wk` (the change this week); seeded, so it's the same every visit
  function history(m, now) {
    var s = 7; M.indexOf(m) >= 0 && (s += M.indexOf(m) * 31);
    var rnd = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    var out = [], last = now - m.wk / 100, first = m.was / 100;
    for (var i = 0; i < 12; i++) {
      var k = i / 11, base = first + (last - first) * (k * k * (3 - 2 * k));
      out.push(Math.max(0.01, Math.min(0.99, base + (i && i < 11 ? (rnd() - 0.5) * 0.03 : 0))));
    }
    out.push(now);
    return out;
  }

  var PEOPLE = [
    { id: "commerce", type: "office", name: "Senate Commerce Committee, majority staff", role: "Drafting the preemption bill", level: "federal",
      stance: "for", tie: 2, owner: "Nadia Brooks, head of policy", last: "2026-11-19",
      history: "Two staff briefings since September; we sent redlines on the bill’s definition of “deployer.”",
      ask: "Keep research use out of the deployer duties.", next: "Markup prep meeting the week of February 8." },
    { id: "help", type: "office", name: "Senate Health Committee, minority staff", role: "Working on the safeguards bill", level: "federal",
      stance: "against", tie: 1, owner: "Nadia Brooks, head of policy", last: "2026-10-30",
      history: "One meeting, arranged through the Frontier Science Alliance.",
      ask: "A tiered approach: screening for everyone, licenses only for the top capability tier.", next: "Send our screening data before the April markup." },
    { id: "marquette", type: "office", name: "Office of Sen. Ellen Marquette", role: "Lead sponsor of the safeguards bill", level: "federal",
      stance: "against", tie: 1, owner: "Nadia Brooks, head of policy", last: "2026-10-22",
      history: "Met her legislative assistant once. The senator has cited AI-designed toxins in two speeches.",
      ask: "Credit for companies that already screen every design.", next: "Invite her staff to see screening run at Kendall Square." },
    { id: "newrank", type: "office", name: "Office of Sen. James Whitford", role: "Incoming ranking member, Commerce Committee", level: "federal",
      stance: "unclear", tie: 0, owner: "Unassigned", last: null,
      history: "No contact. He has called preemption “a gift to the biggest companies.”",
      ask: "Hear us out on why a single rulebook helps smaller builders.", next: "Request an introductory meeting in January." },
    { id: "okafor", type: "office", name: "Office of Rep. Daniel Okafor", role: "Represents North Calder in Congress", level: "federal",
      stance: "neutral", tie: 3, owner: "Marcus Lee, CEO", last: "2026-12-03",
      history: "Toured the site in August and spoke at our groundbreaking. Has stayed neutral on the town fight.",
      ask: "Say publicly that the campus brings jobs, before January 26.", next: "Call with his district director on December 15." },
    { id: "bisote", type: "agency", name: "Commerce Department, export controls office", role: "Writing the biological design software rule", level: "federal",
      stance: "neutral", tie: 1, owner: "Priya Shah, general counsel", last: "2026-11-06",
      history: "One technical call about how our tools are used.",
      ask: "Draw the line at capability, not at the whole category of design software.", next: "File comments by January 15." },
    { id: "fdaai", type: "agency", name: "FDA drug center AI council", role: "Finalizing the AI credibility guidance", level: "federal",
      stance: "for", tie: 2, owner: "Dr. Helen Okoye, chief scientific officer", last: "2026-11-24",
      history: "We joined its model credibility pilot in March.", ask: "Finalize the guidance in the first half of 2027.", next: "Pilot readout in February." },
    { id: "dir", type: "agency", name: "Texas sandbox program office", role: "Runs the AI regulatory sandbox", level: "state",
      stance: "for", tie: 1, owner: "Nadia Brooks, head of policy", last: "2026-11-02",
      history: "Pre-application call.", ask: "Admit our Pell County lab pilot.", next: "Application due February 1." },
    { id: "puct", type: "agency", name: "Texas utility commission staff", role: "Writing the large-load rules", level: "state",
      stance: "neutral", tie: 1, owner: "Sam Ortiz, head of infrastructure", last: "2026-10-12",
      history: "Commented on the draft rules through our landlord.", ask: "Credit for flexible load that can shift to off-peak.", next: "Watch for the final rules in March." },
    { id: "delgado", type: "office", name: "Office of State Sen. Rosa Delgado", role: "Lead sponsor of the large-load bill; chairs the energy committee", level: "state",
      stance: "against", tie: 1, owner: "Nadia Brooks, head of policy", last: "2026-12-01",
      history: "One meeting. Her November op-ed named North Calder.", ask: "Raise the threshold to 50 MW and keep two-thirds for moratoria.", next: "Testify at the committee hearing in the spring." },
    { id: "liu", type: "office", name: "Office of State Rep. Grace Liu", role: "Incoming House chair, technology committee", level: "state",
      stance: "unclear", tie: 0, owner: "Unassigned", last: null,
      history: "No contact. Former biotech patent lawyer.", ask: "Shape the autonomous labs bill with us.", next: "Introductory meeting after the session opens." },
    { id: "healey", type: "office", name: "Office of State Rep. Tom Healey", role: "Represents North Calder on Beacon Hill", level: "state",
      stance: "neutral", tie: 2, owner: "Marcus Lee, CEO", last: "2026-11-21",
      history: "Supported our grant application. Hasn’t taken a side on the moratorium.", ask: "Back the grant and stay neutral on Article 4.", next: "Breakfast on January 8." },
    { id: "vega", type: "office", name: "Office of State Sen. Marisol Vega", role: "Author of the California biodesign bill", level: "state",
      stance: "against", tie: 1, owner: "Nadia Brooks, head of policy", last: "2026-08-12",
      history: "Testified against her bill’s audit section in July.", ask: "Accept existing screening certifications in place of new audits.", next: "Meet before the bill is filed in February." },
    { id: "rao", type: "office", name: "Office of State Sen. Anita Rao", role: "Incoming chair, California Senate Appropriations", level: "state",
      stance: "unclear", tie: 0, owner: "Unassigned", last: null,
      history: "No contact.", ask: "Weigh the bill’s cost to small California biotechs.", next: "Ask the Commonwealth Bioscience Council for an introduction through its California peers." },
    { id: "barrett", type: "office", name: "Office of State Rep. Cole Barrett", role: "Incoming chair, Texas House State Affairs", level: "state",
      stance: "against", tie: 0, owner: "Unassigned", last: null,
      history: "No contact. Ran on protecting groundwater from data centers.", ask: "Exempt closed-loop cooling from the reporting caps.", next: "Meet through the Pell County judge." },
    { id: "selectboard", type: "local", name: "North Calder Select Board", role: "Placed Article 4 on the warrant", level: "local",
      stance: "neutral", tie: 2, owner: "Sam Ortiz, head of infrastructure", last: "2026-11-18",
      history: "The chair, Carol Ainsworth, is warm; two of five members now lean toward the moratorium.", ask: "Hold a joint session on the campus’s water plan before the vote.", next: "Community open house on January 20." },
    { id: "dubois", type: "local", name: "Paul Dubois", role: "Incoming Select Board member, North Calder", level: "local",
      stance: "against", tie: 0, owner: "Sam Ortiz, head of infrastructure", last: null,
      history: "Won the November special election on a “pause the data center” platform.", ask: "Walk the site with our water engineer.", next: "Offer a site walk after he’s sworn in on December 14." },
    { id: "scb", type: "advocate", name: "Save Calder Brook", role: "Residents’ group behind the petition and appeal", level: "local",
      stance: "against", tie: 0, owner: "Sam Ortiz, head of infrastructure", last: "2026-10-05",
      history: "Declined two meeting requests. Leaders: Jen Kowalski and Raymond Fisk.", ask: "A public water-use cap written into a host agreement.", next: "Offer an independent water study they help choose." },
    { id: "cambio", type: "local", name: "Cambridge Biosafety Committee", role: "Drafted the autonomous experiments amendment", level: "local",
      stance: "neutral", tie: 2, owner: "Dr. Helen Okoye, chief scientific officer", last: "2026-11-10",
      history: "We’ve held a biosafety permit with the committee since 2023.", ask: "Sign-off on protocol families, not each run.", next: "Public hearing on January 20." },
    { id: "harlan", type: "local", name: "Pell County Judge Wade Harlan", role: "Presides over the commissioners court", level: "local",
      stance: "for", tie: 2, owner: "Sam Ortiz, head of infrastructure", last: "2026-11-30",
      history: "Backs the expansion for its tax base; worried about the water vote.", ask: "Approve the abatement on February 8.", next: "Brief him on closed-loop cooling." },
    { id: "cbc", type: "industry", name: "Commonwealth Bioscience Council", role: "State biotech industry group", level: "state",
      stance: "for", tie: 3, owner: "Marcus Lee, CEO", last: "2026-12-04",
      history: "Our CEO sits on its board. Opposing the large-load bill as drafted.", ask: "Lead the coalition testimony on the large-load bill.", next: "Board meeting on January 14." },
    { id: "fsa", type: "industry", name: "Frontier Science Alliance", role: "National coalition of AI-for-science companies", level: "federal",
      stance: "for", tie: 3, owner: "Nadia Brooks, head of policy", last: "2026-12-04",
      history: "A founding member. Its December letter on the safeguards bill carries our tiering proposal.", ask: "Keep the tiered approach at the center of its ask.", next: "Hill day on February 23." },
    { id: "basp", type: "advocate", name: "Bio-AI Safety Project", role: "Nonprofit backing the safeguards bill", level: "federal",
      stance: "against", tie: 2, owner: "Dr. Helen Okoye, chief scientific officer", last: "2026-11-17",
      history: "We sit on its screening standards working group. It respects our screening but wants it required by law.", ask: "Endorse tiering over blanket licensing.", next: "Working group on January 21." }
  ];

  var STATEMENTS = [
    { d: "2026-12-07", kind: "post", who: "Pell County resident group", where: "Community page post", m: "txwater",
      q: "The aquifer dropped four feet this summer. Now they want 35 more megawatts of cooling?", why: "Shared 900 times; the first sign the water fight is reaching Pell County.", eff: 2 },
    { d: "2026-12-04", kind: "letter", who: "Frontier Science Alliance", where: "Letter to the Senate Health Committee", m: "biosafe",
      q: "Screening every design is the right floor. Licensing every tool would push this work offshore.", why: "Carries our tiering proposal; signed by 31 companies.", eff: -2 },
    { d: "2026-12-02", kind: "release", who: "Save Calder Brook", where: "Press release", m: "moratorium",
      q: "1,240 neighbors have signed. North Calder will decide what gets built next to our brook, not a company in Cambridge.", why: "More than three times the turnout at last year’s annual town meeting; organizers are planning buses to the vote.", eff: 4 },
    { d: "2026-11-30", kind: "oped", who: "State Sen. Rosa Delgado", where: "Op-ed, regional daily", m: "maload",
      q: "Towns like North Calder deserve a real say before a power plant’s worth of servers lands next door.", why: "Names our campus and ties her bill to the town fight.", eff: 3 },
    { d: "2026-11-20", kind: "release", who: "State Sen. Marisol Vega", where: "Press release", m: "casb271",
      q: "We came close last year. With new leadership in Appropriations, this is the year California leads on biological AI.", why: "Points straight at the new Appropriations chair.", eff: 5 },
    { d: "2026-11-18", kind: "video", who: "North Calder Select Board meeting", where: "Community access TV", m: "moratorium", dur: "2:14:06",
      q: "We were told this was a lab. Nobody said it would draw as much power as half the town.", why: "About 310 people came, moving the meeting to the school gym; the board voted 3 to 2 to put the moratorium on the warrant two weeks later.", eff: 6,
      clip: [
        ["0:41:12", "Chair Ainsworth: We’ll take public comment in the order people signed in. Two minutes each, please."],
        ["0:43:30", "Resident: We were told this was a lab. Nobody said it would draw as much power as half the town."],
        ["0:51:05", "Sam Ortiz, Corvane: The wet lab draws under 3 megawatts. The compute hall is the larger load, and we’ve committed to closed-loop cooling."],
        ["1:02:47", "Jen Kowalski, Save Calder Brook: Then put the water cap in writing. Until then, pause it."],
        ["1:58:20", "Member Reyes: I’d support putting a moratorium in front of town meeting and letting residents decide."]
      ] },
    { d: "2026-11-12", kind: "video", who: "Senate Commerce Committee chair", where: "Hearing on AI competitiveness", m: "preempt", dur: "1:47:22",
      q: "American builders can’t compete with China while answering to fifty different rulebooks.", why: "Signals a spring markup, but no Democrat on the committee has backed the bill.", eff: 1,
      clip: [
        ["0:04:10", "Chair: American builders can’t compete with China while answering to fifty different rulebooks."],
        ["0:38:52", "Ranking member: Preemption without federal rules isn’t a framework. It’s a vacuum."],
        ["1:12:30", "Witness, startup founder: Our compliance team is bigger than our research team in three states."]
      ] },
    { d: "2026-10-22", kind: "floor", who: "Sen. Ellen Marquette", where: "Senate floor statement", m: "biosafe",
      q: "An AI that can design a virus should face at least the scrutiny we give a mail-order DNA sample.", why: "Frames the bill around ordering controls our industry already supports.", eff: 3 },
    { d: "2026-10-08", kind: "filing", who: "Commerce Department", where: "Advance notice of proposed rulemaking", m: "bis",
      q: "Comment is requested on whether software capable of designing novel functional proteins warrants control, and at what capability threshold.", why: "Asks about a capability threshold, which is the opening for our comments.", eff: 0 },
    { d: "2026-09-29", kind: "video", who: "FDA drug center official", where: "Conference keynote", m: "fda", dur: "0:32:40",
      q: "We heard you on the draft. Expect a final framework that is risk-based and doesn’t ask for what you can’t show.", why: "The clearest sign yet that final guidance is coming in 2027.", eff: 4,
      clip: [
        ["0:12:05", "Official: We received more than 800 comments on the draft guidance."],
        ["0:18:44", "Official: We heard you on the draft. Expect a final framework that is risk-based and doesn’t ask for what you can’t show."]
      ] }
  ];

  var INCOMING = [
    { who: "Paul Dubois", seat: "North Calder Select Board", start: "2026-12-14", stance: "against",
      why: "Won the November special election on a “pause the data center” platform, likely making the board 3 to 2 against us on campus questions.",
      moves: [["moratorium", 5]], person: "dubois", next: "Offer a site walk with our water engineer the week he’s sworn in." },
    { who: "Sen. James Whitford", seat: "Ranking member, Senate Commerce Committee", start: "2027-01-03", stance: "against",
      why: "Has called preemption “a gift to the biggest companies.” His support was the bill’s likeliest route to 60 votes.",
      moves: [["preempt", -4]], person: "newrank", next: "Request an introductory meeting; lead with what a single rulebook does for smaller builders." },
    { who: "State Sen. Anita Rao", seat: "Chair, California Senate Appropriations", start: "2027-01-04", stance: "unclear",
      why: "Her predecessor held the biodesign bill in August. Rao hasn’t said where she stands, and the bill’s author is already counting on her.",
      moves: [["casb271", 5]], person: "rao", next: "Get an introduction through the Commonwealth Bioscience Council’s California peers." },
    { who: "State Rep. Grace Liu", seat: "House chair, Massachusetts technology committee", start: "2027-01-06", stance: "unclear",
      why: "A former biotech patent lawyer who knows lab work. She could make the autonomous labs bill workable, or move it faster.",
      moves: [["malabs", 3]], person: "liu", next: "Meet after the session opens; offer a tour of the Kendall Square lab." },
    { who: "State Rep. Cole Barrett", seat: "Chair, Texas House State Affairs", start: "2027-01-12", stance: "against",
      why: "Ran on protecting groundwater from data centers and controls whether the water reporting bill gets a hearing.",
      moves: [["txwater", 4]], person: "barrett", next: "Meet through Judge Harlan; bring the closed-loop cooling numbers." }
  ];

  // North Calder: what has happened and what's next (`up` for upcoming)
  var GROUND = [
    { d: "2026-07-08", t: "Select Board takes up the campus’s road plan", n: "22 attend; questions about truck traffic.", kind: "meeting" },
    { d: "2026-08-14", t: "Rep. Okafor tours the site", n: "Speaks at the groundbreaking about 140 construction jobs.", kind: "us" },
    { d: "2026-09-30", t: "Save Calder Brook holds its first meeting", n: "About 40 residents at the library.", kind: "protest" },
    { d: "2026-10-21", t: "Planning Board hearing on the substation", n: "120 attend; the hearing runs past midnight.", kind: "meeting" },
    { d: "2026-11-03", t: "Wetlands appeal filed with the state", n: "Asks for wider buffers along Calder Brook.", kind: "legal" },
    { d: "2026-11-18", t: "Select Board meeting moves to the school gym", n: "About 310 attend; a protest outside reads “Water before watts.”", kind: "protest" },
    { d: "2026-12-01", t: "Moratorium placed on the town meeting warrant", n: "Select Board votes 3 to 2.", kind: "meeting" },
    { d: "2026-12-02", t: "Petition passes 1,240 signatures", n: "Organizers plan buses to the vote.", kind: "protest" },
    { d: "2026-12-14", t: "Paul Dubois sworn in to the Select Board", n: "Shifts the board against us on campus questions.", kind: "meeting", up: true },
    { d: "2027-01-12", t: "Planning Board votes on its recommendation", n: "The step our odds turn on.", kind: "meeting", up: true, m: "moratorium" },
    { d: "2027-01-20", t: "Corvane community open house", n: "Our water engineer and the independent study offer.", kind: "us", up: true },
    { d: "2027-01-26", t: "Special Town Meeting votes on Article 4", n: "Needs two-thirds of those present.", kind: "meeting", up: true, m: "moratorium" }
  ];
  var TURNOUT = [["Jul 8", 22], ["Aug 26", 18], ["Sep 30", 40], ["Oct 21", 120], ["Nov 18", 310]];
  var PETITION = [["Oct 5", 60], ["Oct 12", 140], ["Oct 19", 260], ["Oct 26", 330], ["Nov 2", 420], ["Nov 9", 510], ["Nov 16", 640], ["Nov 23", 980], ["Nov 30", 1150], ["Dec 7", 1240]];

  // sessions and deadlines for 2027 (and the run-up in December 2026)
  var CAL = [
    { id: "us", name: "Congress", span: [["2027-01-03", "2027-12-17", "120th Congress, first session"]],
      marks: [["2027-02-15", "Presidents Day recess"], ["2027-08-02", "August recess begins"], ["2027-12-10", "Defense authorization conference report"]] },
    { id: "agency", name: "Federal agencies", span: [],
      marks: [["2027-01-15", "Export control comments due"], ["2027-06-30", "FDA guidance agenda target"]] },
    { id: "ca", name: "California", span: [["2027-01-04", "2027-09-10", "Legislature in session"], ["2027-09-11", "2027-10-10", "Governor’s signing period"]],
      marks: [["2027-02-19", "Bill introduction deadline"], ["2027-06-04", "House of origin deadline"], ["2027-09-10", "Last day to pass bills"]] },
    { id: "ma", name: "Massachusetts", span: [["2027-01-06", "2027-12-31", "195th General Court (formal sessions run to July 2028)"]],
      marks: [["2027-01-16", "Bill filing deadline"]] },
    { id: "tx", name: "Texas", span: [["2027-01-12", "2027-05-31", "90th Legislature, regular session"], ["2027-06-01", "2027-06-20", "Governor’s veto period"]],
      marks: [["2027-03-12", "Bill filing deadline"]] },
    { id: "ny", name: "New York", span: [["2027-01-06", "2027-06-10", "Legislature in session"]], marks: [["2027-01-01", "RAISE Act takes full effect"]] },
    { id: "il", name: "Illinois", span: [["2027-01-13", "2027-05-31", "General Assembly, spring session"]], marks: [] },
    { id: "calder", name: "North Calder", span: [], marks: [["2027-05-04", "Annual Town Meeting"]] },
    { id: "cam", name: "Cambridge", span: [], marks: [] },
    { id: "pell", name: "Pell County", span: [], marks: [] }
  ];
  // which calendar row each measure's dates sit on
  var CALROW = { preempt: "us", doj: "agency", biosafe: "us", bis: "agency", fda: "agency", casb271: "ca", traiga: "tx", sb6: "tx",
    txwater: "tx", maload: "ma", malabs: "ma", mlsc: "ma", ilgipa: "il", moratorium: "calder", wetlands: "calder", cambridge: "cam", abatement: "pell" };

  var SOURCES = [
    { t: "Congress", s: "Bill text, cosponsors, committee schedules, and floor statements", fresh: "Checked 12 minutes ago" },
    { t: "Federal Register and agency dockets", s: "Notices, proposed and final rules, and public comments", fresh: "Checked 40 minutes ago" },
    { t: "State legislatures", s: "California, Massachusetts, Texas, New York, and Illinois: bills, hearings, and votes", fresh: "Checked an hour ago" },
    { t: "Town and county records", s: "North Calder warrants, minutes, and conservation filings; Cambridge and Pell County agendas", fresh: "Checked this morning" },
    { t: "Meeting video", s: "Community access TV and hearing archives, transcribed and searched", fresh: "New footage from November 18" },
    { t: "Lobbying and campaign disclosures", s: "Federal and state lobbying reports and campaign finance filings", fresh: "Updated quarterly; last on October 20" },
    { t: "News and opinion", s: "National, trade, and local outlets, including the regional daily and town papers", fresh: "Checked 8 minutes ago" },
    { t: "Social and community posts", s: "Public posts from officials, groups, and community pages we follow", fresh: "Checked 20 minutes ago" }
  ];

  var ASKS = [
    "What happens to our 2028 capacity if the North Calder moratorium passes?",
    "Which offices should we meet before the Planning Board vote on January 12?",
    "How would the safeguards bill change if it rides on the defense authorization?",
    "What would it take to get Sen. Whitford to back a preemption compromise?",
    "Should we move the expansion to Texas now rather than wait for the vote?",
    "Which customers abroad would the export rule hit first?"
  ];

  return { ASSETS: ASSETS, M: M, PEOPLE: PEOPLE, STATEMENTS: STATEMENTS, INCOMING: INCOMING, GROUND: GROUND,
    TURNOUT: TURNOUT, PETITION: PETITION, CAL: CAL, CALROW: CALROW, SOURCES: SOURCES, ASKS: ASKS, history: history };
})();
