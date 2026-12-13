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
    { id: "preempt", past: [["2026-06-04", "Commerce Committee chair releases a discussion draft", "The draft drew comments from 140 companies and 22 state attorneys general."], ["2026-09-16", "Introduced as S. 2290", "Nine Republican cosponsors and no Democrats."], ["2026-10-01", "House companion bill introduced", "H.R. 5481, referred to the Energy and Commerce Committee."], ["2026-11-12", "Commerce Committee hearing on AI competitiveness", "The chair signaled a markup in the spring."], ["2026-11-20", "40 state attorneys general write to oppose the bill", "The letter is bipartisan."]],  level: "federal", jur: "US", kind: "up", title: "American AI Framework Act", code: "S. 2290",
      short: "Federal preemption bill", stages: BILL, at: 1, cost: -6,
      what: "The bill would set one federal rulebook for AI developers and deployers and, for ten years, override most state AI laws that go further.",
      us: "Corvane would no longer have to track and comply with a growing patchwork of state rules, most of them from California and New York.",
      chain: [
        { t: "Introduced by the Commerce Committee chair", d: "2026-09-16", done: true },
        { t: "Commerce Committee markup", d: "2027-03-10", p: 0.62 },
        { t: "Wins 60 votes on the Senate floor", d: "2027-06-15", p: 0.3 },
        { t: "Passes the House", d: "2027-09-01", p: 0.72 },
        { t: "President signs", d: "2027-10-01", p: 0.95 }
      ],
      then: [
        { t: "State AI laws we comply with are voided", c: -4 },
        { t: "One federal disclosure standard replaces the state rules", c: -2 }
      ],
      hits: { models: 1, bio: 1 }, wk: -1, was: 9, people: ["commerce", "fsa", "newrank"], tags: ["Preemption"] },
    { id: "doj", past: [["2025-12-11", "Executive order directs the Justice Department to challenge state AI laws", ""], ["2026-01-10", "Justice Department forms the AI Litigation Task Force", ""], ["2026-05-20", "Task force sues Colorado over the Colorado AI Act", "The case is pending in federal court in Denver."], ["2026-10-14", "Task force requests California’s enforcement records under AB 2013", "A records request often comes before a suit."]],  level: "federal", jur: "US", kind: "up", title: "Justice Department challenge to state AI laws", code: "AI Litigation Task Force",
      short: "Justice Department lawsuits", stages: ["Order", "Task force", "Suit filed", "Injunction", "Ruling"], at: 1, cost: -2,
      what: "A December 2025 executive order created a Justice Department task force to challenge state AI laws in court. The task force hasn’t yet sued over a law that applies to Corvane.",
      us: "A court order blocking California’s training data law would pause that compliance cost and the enforcement risk that comes with it.",
      chain: [
        { t: "Task force formed", d: "2026-01-10", done: true },
        { t: "Suit filed over a law that covers us", d: "2027-04-01", p: 0.58 },
        { t: "Preliminary injunction granted", d: "2027-08-01", p: 0.4 }
      ],
      then: [{ t: "California disclosure duties paused while the case runs", c: -2 }],
      hits: { models: 1 }, wk: 2, was: 15, people: ["commerce"], tags: ["Preemption"] },
    { id: "biosafe", past: [["2025-07-15", "A similar House bill is introduced", "The House bill never got a hearing."], ["2026-09-24", "Introduced as S. 1187", "Four Democratic and three Republican cosponsors."], ["2026-10-22", "Sen. Marquette speaks for the bill on the Senate floor", ""], ["2026-11-05", "Health Committee roundtable with biosecurity experts", "Nadia attended; the Bio-AI Safety Project testified."], ["2026-12-04", "Frontier Science Alliance letter proposes tiered rules", "Signed by 31 companies, including Corvane."]],  level: "federal", jur: "US", kind: "threat", title: "Biological AI Safeguards Act", code: "S. 1187",
      short: "Biodesign screening bill", stages: BILL, at: 1, cost: 14,
      what: "The bill would require anyone offering an AI tool that can design working biological sequences to verify customers, screen every design against a federal list of sequences of concern, and report suspicious requests within 72 hours. Tools above a set capability level would also need an export license.",
      us: "Every customer would need verification and every design run would need screening. Sales abroad would slow, and our most capable tools would need licenses. The total is about $14M a year at current volume.",
      chain: [
        { t: "Introduced with bipartisan cosponsors", d: "2026-09-24", done: true },
        { t: "Health Committee markup", d: "2027-04-14", p: 0.64 },
        { t: "Added to the defense authorization bill", d: "2027-07-20", p: 0.6 },
        { t: "Survives the House-Senate conference", d: "2027-12-10", p: 0.88 }
      ],
      then: [
        { t: "Customer verification on every account", c: 3 },
        { t: "Screening on every design run slows throughput by 8%", c: 6 },
        { t: "Export licenses for two customers abroad", c: 5 }
      ],
      hits: { bio: 3, intl: 2, data: 1 }, wk: 4, was: 22, people: ["marquette", "fsa", "basp", "help"], tags: ["Biosecurity"] },
    { id: "bis", past: [["2025-01-15", "Commerce adds some AI model weights to export controls", "A broader rule, narrowed later in 2025."], ["2026-10-08", "Advance notice on biological design software published", ""], ["2026-11-06", "Priya Shah’s technical call with the export controls office", ""]],  level: "federal", jur: "US", kind: "threat", title: "Export controls on biological design software", code: "Commerce rule",
      short: "Export controls rule", stages: RULE, at: 1, cost: 9,
      what: "In October, the Commerce Department asked for comment on adding software that designs proteins or genetic sequences to the export control list. Comments close January 15.",
      us: "Sales to our six customers abroad would need licenses. Two of those customers are in countries where licenses would likely be slow or refused.",
      chain: [
        { t: "Advance notice published", d: "2026-10-08", done: true },
        { t: "Comment period closes", d: "2027-01-15", p: 1 },
        { t: "Proposed rule published", d: "2027-05-01", p: 0.62 },
        { t: "Final rule issued in 2027", d: "2027-11-15", p: 0.7 }
      ],
      then: [
        { t: "Licenses needed for six customers abroad", c: 3 },
        { t: "Two customers lost or delayed a year", c: 6 }
      ],
      hits: { intl: 3, bio: 1 }, wk: 0, was: 38, people: ["bisote", "fsa"], tags: ["Biosecurity", "Trade"] },
    { id: "fda", past: [["2025-01-07", "FDA issues draft guidance on AI in regulatory decisions", ""], ["2025-04-07", "Comment period closes", "More than 800 comments filed."], ["2026-03-12", "Corvane joins the FDA model credibility pilot", ""], ["2026-09-29", "An FDA official signals final guidance at a conference keynote", ""]],  level: "federal", jur: "US", kind: "up", title: "FDA final guidance on AI in drug development", code: "Guidance",
      short: "FDA guidance on AI", stages: ["Draft", "Comment", "Final", "In use"], at: 1, cost: -5,
      what: "Guidance on how drug companies should show that an AI model is reliable enough to support a regulatory decision. The FDA released a draft in January 2025.",
      us: "Clear rules would let pharma partners use our models in their FDA filings. Without them, partners won’t sign the larger contracts we’ve proposed.",
      chain: [
        { t: "Draft guidance issued", d: "2025-01-07", done: true },
        { t: "Final guidance in 2027", d: "2027-06-30", p: 0.6 }
      ],
      then: [{ t: "Two partners expand contracts into regulated work", c: -5 }],
      hits: { bio: 2 }, wk: 0, was: 55, people: ["fdaai"], tags: ["Health"] },

    // ---------- California ----------
    { id: "sb53", past: [["2025-01-07", "Introduced in the California Senate", ""], ["2025-09-29", "Signed by the governor", ""], ["2026-01-01", "Takes effect", ""], ["2026-04-15", "Both of our model providers publish safety frameworks", "The frameworks restrict some biological uses."]], ops: {"owner": "priya", "risk": "Low. SB 53 applies to our model providers, not to Corvane, so our exposure comes through the providers’ terms and prices.", "changed": [["2026-04-15", "Providers restrict biological uses", "Both providers now review new sequence-design projects before release, adding about two days to each project."], ["2026-06-01", "Providers raise prices for biology customers", "Our model costs rose 6%, about $0.3M a year."]], "coming": [["2027-01-01", "Providers file their first incident reports with the state", "A reported incident involving our work could become public."], ["2027-07-01", "Providers update their safety frameworks", "The biological-use restrictions could tighten."]], "costs": [["Higher model prices", 0.3], ["Project reviews and paperwork", 0.1]]},  level: "state", jur: "CA", kind: "threat", law: true, title: "Transparency in Frontier AI Act", code: "SB 53 (2025)",
      short: "California SB 53", stages: BILL, at: 5, cost: 0.4,
      what: "In force since January 1, 2026. Large frontier model developers must publish safety frameworks and report critical incidents.",
      us: "SB 53 doesn’t apply to Corvane directly. Our model providers’ new safety frameworks restrict some biological uses of their models, and the providers pass the cost on to us.",
      chain: [], then: [], hits: { models: 1 }, wk: 0, was: 100, people: [], tags: ["Frontier AI"] },
    { id: "ab2013", past: [["2024-02-01", "Introduced in the California Assembly", ""], ["2024-09-28", "Signed by the governor", ""], ["2026-01-01", "Takes effect", ""], ["2026-01-22", "Corvane posts its training data summaries", ""]], ops: {"owner": "priya", "risk": "Moderate. Partners worry that our summaries reveal which data sets we license, and a Justice Department suit could pause the law.", "changed": [["2026-01-22", "Training data summaries posted", "Two weeks of engineering and legal time."], ["2026-07-10", "Summaries updated after tuning on new partner data", "We now update the summaries every quarter."]], "coming": [["2027-01-15", "Next quarterly update", "Covers models tuned on data from three new partners."], ["2027-04-01", "Possible Justice Department suit", "An injunction would pause enforcement while the case runs."]], "costs": [["Quarterly summary updates", 0.2], ["Legal review", 0.1]]},  level: "state", jur: "CA", kind: "threat", law: true, title: "Training data transparency law", code: "AB 2013 (2024)",
      short: "California AB 2013", stages: BILL, at: 5, cost: 0.3,
      what: "In force since January 1, 2026. Anyone offering generative AI in California, including companies that substantially modify a model, must post a summary of the training data.",
      us: "We posted our summaries in January. The ongoing cost comes from updating them each time we tune a model on partner data.",
      chain: [], then: [], hits: { models: 1, data: 1 }, wk: 0, was: 100, people: [], tags: ["Disclosure"] },
    { id: "casb271", past: [["2026-02-14", "Original version introduced as SB 1120", ""], ["2026-04-22", "Passes the Senate Health Committee, 9 to 3", ""], ["2026-07-08", "Nadia testifies against the audit section", ""], ["2026-08-15", "Held in the Appropriations Committee", "The bill died without a floor vote."], ["2026-11-20", "Sen. Vega announces she will reintroduce the bill", ""]],  level: "state", jur: "CA", kind: "threat", title: "Biological design AI accountability bill", code: "SB 271 (to be filed)",
      short: "California biodesign audits", stages: BILL, at: 0, cost: 6,
      what: "The bill would require yearly third-party audits of AI tools sold in California that design biological sequences, plus incident reports to the state health department within 72 hours. Last session’s version died in the Appropriations Committee in August.",
      us: "Every California customer would bring audit and reporting duties, and a reported incident could become public before we can explain what happened.",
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
    { id: "traiga", past: [["2025-06-22", "Texas Responsible AI Governance Act signed", ""], ["2026-01-01", "Takes effect", ""], ["2026-09-01", "Sandbox opens to applications", ""], ["2026-11-02", "Nadia’s call with the sandbox office", ""]],  level: "state", jur: "TX", kind: "up", title: "Regulatory sandbox under the Texas AI law", code: "HB 149 (2025)",
      short: "Texas AI sandbox", stages: ["Law", "Window open", "Applied", "Admitted", "Testing"], at: 1, cost: -3,
      what: "The Texas Responsible AI Governance Act, in force since January 1, 2026, lets companies test AI systems under lighter rules for up to 36 months.",
      us: "The sandbox would let us run an autonomous lab pilot next to our Pell County compute with fewer state approvals.",
      chain: [
        { t: "Sandbox window opens", d: "2026-09-01", done: true },
        { t: "We file our application", d: "2027-02-01", p: 0.95 },
        { t: "Admitted to the sandbox", d: "2027-05-01", p: 0.74 }
      ],
      then: [{ t: "Texas lab pilot starts six months sooner", c: -3 }],
      hits: { pell: 1 }, wk: 0, was: 70, people: ["dir"], tags: ["Sandbox"] },
    { id: "sb6", past: [["2025-06-20", "SB 6 signed", ""], ["2026-02-10", "Utility commission opens its rulemaking", ""], ["2026-08-18", "Draft rules published", ""], ["2026-10-12", "We comment on the draft rules through our landlord", ""]],  level: "state", jur: "TX", kind: "threat", title: "Large-load grid rules", code: "SB 6 (2025) rules",
      short: "Texas grid rules", stages: RULE, at: 2, cost: 4,
      what: "A 2025 Texas law sets new grid rules for customers drawing more than 75 MW: interconnection studies, shared costs, and a duty to cut power use in emergencies. The state utility commission’s final rules are due early in 2027.",
      us: "Expanding the Pell County lease from 60 MW to 95 MW would put us over the 75 MW line. The expansion would then need a study and a deposit, and the grid operator could shut the hall down on the hottest days.",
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
    { id: "txwater", past: [["2025-05-02", "A similar bill dies in committee during the 2025 session", ""], ["2026-08-28", "Pell County’s groundwater district declares a Stage 2 drought", ""], ["2026-11-10", "HB 1630 prefiled for the 2027 session", "Prefiled by Rep. Cole Barrett before he became committee chair."]],  level: "state", jur: "TX", kind: "threat", title: "Data center water reporting bill", code: "HB 1630 (filed)",
      short: "Texas water reporting", stages: BILL, at: 0, cost: 3,
      what: "The bill would require data centers to report water use every month and let groundwater districts cap new withdrawals during droughts.",
      us: "Pell County’s aquifer is already under drought restrictions, so a cap could rule out the cooling plan for the expansion.",
      chain: [
        { t: "Prefiled for the 2027 session", d: "2026-11-10", done: true },
        { t: "Committee hearing", d: "2027-03-15", p: 0.6 },
        { t: "Passes the House", d: "2027-04-25", p: 0.55 },
        { t: "Passes the Senate", d: "2027-05-20", p: 0.5 },
        { t: "Governor signs", d: "2027-06-20", p: 0.9 }
      ],
      then: [{ t: "Cooling redesign for the expansion", c: 3 }],
      hits: { pell: 2 }, wk: 3, was: 8, people: ["barrett", "harlan"], tags: ["Energy", "Water"] },

    // ---------- Massachusetts ----------
    { id: "maload", past: [["2025-03-04", "Sen. Delgado’s first large-load bill filed", "The 2025–26 version set the threshold at 50 MW."], ["2026-07-31", "First version dies when formal sessions end", "The bill cleared committee but never got a floor vote."], ["2026-10-02", "Sen. Delgado announces a stronger bill for 2027", "The new threshold is 20 MW."], ["2026-11-30", "Sen. Delgado’s op-ed names North Calder", ""]],  level: "state", jur: "MA", kind: "threat", title: "Large energy load facilities bill", code: "H.4127 (to be filed)",
      short: "Massachusetts large-load bill", stages: BILL, at: 0, cost: 18,
      what: "The bill would require state utility review and public water and energy disclosures for any facility above 20 MW. Towns could also pass moratoria on those facilities by a simple majority instead of two-thirds.",
      us: "Phase 2 of the North Calder campus would need state review, and the simple-majority rule would make a future town moratorium much easier to pass.",
      chain: [
        { t: "Filed for the new session", d: "2027-01-16", p: 0.95 },
        { t: "Reported out of the energy committee", d: "2027-06-30", p: 0.55 },
        { t: "Passes both chambers in 2027", d: "2027-11-19", p: 0.45 },
        { t: "Governor signs", d: "2027-12-15", p: 0.85 }
      ],
      then: [
        { t: "State review delays phase 2 by a year", c: 12 },
        { t: "Water and energy disclosures", c: 1 },
        { t: "Simple-majority moratoria become possible", c: 5 }
      ],
      hits: { calder: 3 }, wk: 2, was: 14, people: ["delgado", "cbc", "healey"], tags: ["Energy", "Local control"] },
    { id: "malabs", past: [["2026-06-11", "Public health committee hearing on AI in laboratories", "Helen Okoye testified."], ["2026-11-18", "The sponsor’s office circulates draft text", ""]],  level: "state", jur: "MA", kind: "threat", title: "Autonomous laboratory oversight bill", code: "S.2733 (to be filed)",
      short: "Massachusetts lab oversight", stages: BILL, at: 0, cost: 3,
      what: "The bill would require labs that run AI-chosen experiments to register with the state health department and have a local biosafety committee review their protocols every year.",
      us: "Our Cambridge and North Calder labs would need to register and pass yearly reviews. The rules would be workable if we help write them and costly if we don’t.",
      chain: [
        { t: "Filed for the new session", d: "2027-01-16", p: 0.9 },
        { t: "Reported out of the public health committee", d: "2027-07-15", p: 0.4 },
        { t: "Passes both chambers in 2027", d: "2027-11-19", p: 0.35 },
        { t: "Governor signs", d: "2027-12-15", p: 0.9 }
      ],
      then: [{ t: "Registration and yearly biosafety reviews", c: 3 }],
      hits: { calder: 1, bio: 1 }, wk: 1, was: 9, people: ["liu", "cbc", "basp"], tags: ["Biosafety"] },
    { id: "mlsc", past: [["2026-06-01", "Life Sciences Center opens its AI lab infrastructure program", ""], ["2026-10-15", "Corvane applies for $8M", ""], ["2026-12-02", "Center staff visit the North Calder site", ""]],  level: "state", jur: "MA", kind: "up", title: "Life sciences center AI lab grant", code: "Grant decision",
      short: "Massachusetts lab grant", stages: ["Program", "Applied", "Board vote", "Award"], at: 1, cost: -8,
      what: "A Massachusetts Life Sciences Center grant for AI-driven lab infrastructure. We applied in October for the North Calder wet lab.",
      us: "The $8M grant would go toward the wet lab and show publicly that the state backs the campus.",
      chain: [
        { t: "Application submitted", d: "2026-10-15", done: true },
        { t: "Board approves the award", d: "2027-03-18", p: 0.6 }
      ],
      then: [{ t: "$8M toward the wet lab", c: -8 }],
      hits: { calder: 2 }, wk: -3, was: 66, people: ["cbc", "healey"], tags: ["Funding"] },

    // ---------- New York, Illinois ----------
    { id: "raise", past: [["2025-06-12", "Passes the New York legislature", ""], ["2025-12-19", "Signed by the governor with agreed amendments", ""], ["2027-01-01", "Takes full effect", ""]], ops: {"owner": "nadia", "risk": "Low today. The RAISE Act applies to model providers, but New York customers may ask for proof that our tools meet the providers’ protocols.", "changed": [["2026-02-01", "Providers begin New York compliance work", "No change to our model access so far."]], "coming": [["2027-01-01", "Takes full effect", "Providers must publish safety protocols, which may tighten limits on biological uses."], ["2027-03-01", "First incident reports due", "Reports go to the New York attorney general."]], "costs": [["Expected provider price increases", 0.4], ["Updating provider contracts", 0.2]]},  level: "state", jur: "NY", kind: "threat", law: true, title: "RAISE Act", code: "Frontier AI safety law",
      short: "New York RAISE Act", stages: BILL, at: 5, cost: 0.6,
      what: "New York’s frontier AI safety law takes full effect in 2027. Large developers must publish safety protocols and report serious incidents.",
      us: "Like California’s SB 53, the RAISE Act doesn’t apply to Corvane, but the law adds pressure on our model providers to restrict biological uses.",
      chain: [], then: [], hits: { models: 1 }, wk: 0, was: 100, people: [], tags: ["Frontier AI"] },
    { id: "ilgipa", past: [["2026-04-09", "A genomics company settles a genetic privacy suit for $35M", "The case involved training data."], ["2026-12-01", "SB 2210 filed", ""]],  level: "state", jur: "IL", kind: "threat", title: "Genetic privacy amendment for AI training", code: "SB 2210 (filed)",
      short: "Illinois genetic data bill", stages: BILL, at: 0, cost: 5,
      what: "The bill would extend the Illinois genetic privacy law to AI training on genetic data, with damages per person and new consent rules.",
      us: "Genomic data from our two Illinois health-system partners would need fresh consent, or we’d have to retrain our models without that data.",
      chain: [
        { t: "Filed", d: "2026-12-01", done: true },
        { t: "Passes Senate Judiciary", d: "2027-03-20", p: 0.6 },
        { t: "Passes the Senate", d: "2027-04-15", p: 0.55 },
        { t: "Passes the House", d: "2027-05-31", p: 0.45 },
        { t: "Governor signs", d: "2027-08-15", p: 0.85 }
      ],
      then: [{ t: "Retrain without Illinois genomic data", c: 5 }],
      hits: { data: 3 }, wk: 0, was: 12, people: [], tags: ["Privacy"] },

    // ---------- local ----------
    { id: "moratorium", past: [["2026-10-21", "Planning Board hearing on the substation runs past midnight", ""], ["2026-11-18", "Residents call for a moratorium at the Select Board meeting", ""], ["2026-11-24", "Town counsel drafts Article 4", ""], ["2026-12-01", "Select Board votes 3 to 2 to place Article 4 on the warrant", ""]],  level: "local", jur: "MA", place: "North Calder", kind: "threat", title: "North Calder moratorium on high-load research facilities", code: "Article 4, Special Town Meeting",
      short: "North Calder moratorium", stages: LOCAL, at: 1, cost: 31,
      what: "Article 4 would pause new research facilities that draw more than 10 MW for 18 months. The pause would stop phase 2 of the compute hall and its substation but not the wet lab, which already has its permits. Article 4 needs a two-thirds vote at town meeting, then approval from the state attorney general.",
      us: "Phase 2 of the compute hall would slip at least 18 months. We’d run that work in Texas at a higher cost, and biodesign capacity would be capped through 2028.",
      chain: [
        { t: "Article placed on the warrant", d: "2026-12-01", done: true },
        { t: "Planning Board recommends Article 4", d: "2027-01-12", p: 0.55 },
        { t: "Two-thirds vote at town meeting", d: "2027-01-26", p: 0.75 },
        { t: "Attorney general approves the bylaw", d: "2027-04-26", p: 0.92 }
      ],
      then: [
        { t: "Phase 2 and its substation paused 18 months", c: 14 },
        { t: "Work moved to Texas at a higher price", c: 9 },
        { t: "Biodesign capacity capped through 2028", c: 8 }
      ],
      hits: { calder: 3, bio: 2, pell: 1 }, wk: 6, was: 12, people: ["selectboard", "scb", "okafor", "healey", "dubois"], tags: ["Local control", "Energy"] },
    { id: "wetlands", past: [["2026-09-10", "Conservation commission issues the permit", ""], ["2026-11-03", "Save Calder Brook appeals to the state", ""], ["2026-12-03", "State inspectors visit the site", ""]],  level: "local", jur: "MA", place: "North Calder", kind: "threat", title: "Calder Brook wetlands appeal", code: "Appeal to the state",
      short: "Calder Brook appeal", stages: ["Order", "Appeal", "State review", "Decision"], at: 2, cost: 6,
      what: "Save Calder Brook has asked the state environmental agency to overturn the town conservation commission’s permit for work near Calder Brook and require wider buffers.",
      us: "New permit conditions would force us to move the stormwater basin and delay site work by about four months.",
      chain: [
        { t: "Appeal filed", d: "2026-11-03", done: true },
        { t: "State issues new conditions", d: "2027-03-01", p: 0.3 }
      ],
      then: [{ t: "Basin redesign and a four-month delay", c: 6 }],
      hits: { calder: 2 }, wk: 0, was: 30, people: ["scb"], tags: ["Water"] },
    { id: "cambridge", past: [["2023-05-01", "Corvane receives its Cambridge biosafety permit", ""], ["2026-09-15", "Committee first discusses AI-directed experiments", ""], ["2026-11-05", "Committee drafts the amendment", ""]],  level: "local", jur: "MA", place: "Cambridge", kind: "threat", title: "Cambridge biosafety rules for autonomous experiments", code: "Ordinance amendment",
      short: "Cambridge biosafety rules", stages: LOCAL, at: 1, cost: 2,
      what: "Cambridge’s biosafety committee has drafted an amendment that would bring AI-directed experiments under committee review, with a person signing off on each new protocol.",
      us: "Our Kendall Square lab would need a sign-off for each new protocol, which would slow the experiments our agents run overnight.",
      chain: [
        { t: "Committee drafts the amendment", d: "2026-11-05", done: true },
        { t: "Public hearing", d: "2027-01-20", p: 1 },
        { t: "City Council adopts the amendment", d: "2027-03-08", p: 0.5 }
      ],
      then: [{ t: "Human sign-off on each new protocol", c: 2 }],
      hits: { bio: 1 }, wk: 0, was: 50, people: ["cambio"], tags: ["Biosafety"] },
    { id: "abatement", past: [["2026-10-01", "Corvane requests a tax break for the expansion", ""], ["2026-11-12", "County attorney drafts the agreement", ""]],  level: "local", jur: "TX", place: "Pell County", kind: "up", title: "Pell County tax abatement for the expansion", code: "County agreement",
      short: "Pell County tax break", stages: LOCAL, at: 1, cost: -7,
      what: "A ten-year property tax break for expanding the compute lease to 95 MW. The county commissioners vote on February 8.",
      us: "The tax break is worth about $7M over ten years and would bring the county onto our side in the water fight.",
      chain: [
        { t: "Agreement drafted", d: "2026-11-12", done: true },
        { t: "Commissioners approve the tax break", d: "2027-02-08", p: 0.64 }
      ],
      then: [{ t: "$7M in property taxes saved", c: -7 }],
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

  // Corvane's own people: each stakeholder has one `owner` here, and `ties` lists anyone else on the team who knows them
  var TEAM = [
    { id: "nadia", name: "Nadia Brooks", role: "Head of policy", note: "Former Senate Commerce staffer; runs our federal and state work." },
    { id: "marcus", name: "Marcus Lee", role: "CEO", note: "Sits on the Commonwealth Bioscience Council board." },
    { id: "sam", name: "Sam Ortiz", role: "Head of infrastructure", note: "Leads the North Calder build and the Pell County expansion." },
    { id: "priya", name: "Priya Shah", role: "General counsel", note: "Handles export controls and our formal comments." },
    { id: "helen", name: "Dr. Helen Okoye", role: "Chief scientific officer", note: "Our voice on biosafety and screening standards." }
  ];

  var PEOPLE = [
    { id: "commerce", type: "office", name: "Senate Commerce Committee, majority staff", role: "Drafting the preemption bill", level: "federal",
      stance: "for", tie: 2, owner: "nadia", last: "2026-11-19", ties: [["nadia", "Worked with the staff director on the committee until 2022"]],
      history: "Two staff briefings since September. We sent edits on how the bill defines a “deployer.”",
      ask: "Keep research use out of the duties the bill places on deployers.", next: "Markup preparation meeting the week of February 8." },
    { id: "help", type: "office", name: "Senate Health Committee, minority staff", role: "Working on the biodesign screening bill", level: "federal",
      stance: "against", tie: 1, owner: "nadia", last: "2026-10-30", ties: [["priya", "Clerked with the committee’s chief counsel"]],
      history: "One meeting, arranged by the Frontier Science Alliance.",
      ask: "Tier the rules: screening for every tool, and licenses only for the most capable ones.", next: "Send our screening data before the April markup." },
    { id: "marquette", type: "office", name: "Office of Sen. Ellen Marquette", role: "Lead sponsor of the biodesign screening bill", level: "federal",
      stance: "against", tie: 1, owner: "nadia", last: "2026-10-22", ties: [],
      history: "Nadia met Sen. Marquette’s legislative assistant once. The senator has cited AI-designed toxins in two speeches.",
      ask: "Give credit to companies that already screen every design.", next: "Invite Sen. Marquette’s staff to watch screening run at our Kendall Square lab." },
    { id: "newrank", type: "office", name: "Office of Sen. James Whitford", role: "Incoming ranking member, Senate Commerce Committee", level: "federal",
      stance: "unclear", tie: 0, owner: null, last: null, ties: [],
      history: "No contact yet. Sen. Whitford has called preemption “a gift to the biggest companies.”",
      ask: "Hear why one federal rulebook helps smaller companies too.", next: "Request an introductory meeting in January." },
    { id: "okafor", type: "office", name: "Office of Rep. Daniel Okafor", role: "Represents North Calder in Congress", level: "federal",
      stance: "neutral", tie: 3, owner: "marcus", last: "2026-12-03", ties: [["marcus", "Has known Rep. Okafor since a 2019 regional jobs program"], ["sam", "Hosted Rep. Okafor’s August site tour"]],
      history: "Rep. Okafor toured the site in August and spoke at our groundbreaking. He has stayed neutral on the town fight.",
      ask: "Say publicly, before January 26, that the campus brings jobs.", next: "Call with Rep. Okafor’s district director on December 15." },
    { id: "bisote", type: "agency", name: "Commerce Department, export controls office", role: "Writing the biological design software rule", level: "federal",
      stance: "neutral", tie: 1, owner: "priya", last: "2026-11-06", ties: [],
      history: "One technical call about how customers use our tools.",
      ask: "Set the control by capability rather than covering all design software.", next: "File our comments by January 15." },
    { id: "fdaai", type: "agency", name: "FDA drug center AI council", role: "Finalizing the guidance on AI in drug development", level: "federal",
      stance: "for", tie: 2, owner: "helen", last: "2026-11-24", ties: [["nadia", "Joins the quarterly pilot reviews"]],
      history: "We joined the council’s model credibility pilot in March.", ask: "Finalize the guidance in the first half of 2027.", next: "Pilot results due in February." },
    { id: "dir", type: "agency", name: "Texas sandbox program office", role: "Runs the state’s AI sandbox", level: "state",
      stance: "for", tie: 1, owner: "nadia", last: "2026-11-02", ties: [["sam", "Will run the Texas lab pilot"]],
      history: "One call before we apply.", ask: "Admit our Pell County lab pilot.", next: "Our application is due February 1." },
    { id: "puct", type: "agency", name: "Texas utility commission staff", role: "Writing the large-load grid rules", level: "state",
      stance: "neutral", tie: 1, owner: "sam", last: "2026-10-12", ties: [],
      history: "We commented on the draft rules through our landlord.", ask: "Give credit for computing work that can shift to off-peak hours.", next: "Final rules expected in March." },
    { id: "delgado", type: "office", name: "Office of State Sen. Rosa Delgado", role: "Lead sponsor of the large-load bill and chair of the energy committee", level: "state",
      stance: "against", tie: 1, owner: "nadia", last: "2026-12-01", ties: [],
      history: "One meeting. Sen. Delgado’s November op-ed named North Calder.", ask: "Raise the threshold to 50 MW and keep the two-thirds vote for moratoria.", next: "Testify at the energy committee hearing in the spring." },
    { id: "liu", type: "office", name: "Office of State Rep. Grace Liu", role: "Incoming House chair, technology committee", level: "state",
      stance: "unclear", tie: 0, owner: null, last: null, ties: [["helen", "Met Rep. Liu at a 2024 biotech patent conference"]],
      history: "No contact since Rep. Liu took office. She’s a former biotech patent lawyer.", ask: "Write the lab oversight bill with us.", next: "Introductory meeting after the session opens." },
    { id: "healey", type: "office", name: "Office of State Rep. Tom Healey", role: "Represents North Calder on Beacon Hill", level: "state",
      stance: "neutral", tie: 2, owner: "marcus", last: "2026-11-21", ties: [["sam", "Sends Rep. Healey’s office monthly project updates"]],
      history: "Rep. Healey supported our grant application but hasn’t taken a side on the moratorium.", ask: "Back the grant and stay neutral on Article 4.", next: "Breakfast with Marcus on January 8." },
    { id: "vega", type: "office", name: "Office of State Sen. Marisol Vega", role: "Author of the California biodesign audits bill", level: "state",
      stance: "against", tie: 1, owner: "nadia", last: "2026-08-12", ties: [],
      history: "Nadia testified in July against the audit section of Sen. Vega’s bill.", ask: "Accept existing screening certifications instead of new audits.", next: "Meet before the bill is filed in February." },
    { id: "rao", type: "office", name: "Office of State Sen. Anita Rao", role: "Incoming chair, California Senate Appropriations", level: "state",
      stance: "unclear", tie: 0, owner: null, last: null, ties: [],
      history: "No contact yet.", ask: "Weigh what the biodesign audits bill would cost small California biotechs.", next: "Ask the Commonwealth Bioscience Council for an introduction through its California counterparts." },
    { id: "barrett", type: "office", name: "Office of State Rep. Cole Barrett", role: "Incoming chair, Texas House State Affairs", level: "state",
      stance: "against", tie: 0, owner: null, last: null, ties: [],
      history: "No contact yet. Rep. Barrett campaigned on protecting groundwater from data centers.", ask: "Exempt closed-loop cooling from the water caps.", next: "Meet through Judge Harlan." },
    { id: "selectboard", type: "local", name: "North Calder Select Board", role: "Put Article 4 on the town meeting warrant", level: "local",
      stance: "neutral", tie: 2, owner: "sam", last: "2026-11-18", ties: [["marcus", "Knows the chair, Carol Ainsworth, from the regional chamber"]],
      history: "The chair, Carol Ainsworth, is friendly. Two of the five members now lean toward the moratorium.", ask: "Hold a joint session on the campus water plan before the vote.", next: "Our community open house on January 20." },
    { id: "dubois", type: "local", name: "Paul Dubois", role: "Incoming Select Board member, North Calder", level: "local",
      stance: "against", tie: 0, owner: "sam", last: null, ties: [],
      history: "Won the November special election on a promise to pause the data center.", ask: "Walk the site with our water engineer.", next: "Offer a site walk after Dubois is sworn in on December 14." },
    { id: "scb", type: "advocate", name: "Save Calder Brook", role: "Residents’ group behind the petition and the wetlands appeal", level: "local",
      stance: "against", tie: 0, owner: "sam", last: "2026-10-05", ties: [],
      history: "The group, led by Jen Kowalski and Raymond Fisk, has turned down two meeting requests.", ask: "A public cap on water use, written into a host agreement.", next: "Offer an independent water study, with the group helping choose who runs it." },
    { id: "cambio", type: "local", name: "Cambridge Biosafety Committee", role: "Drafted the amendment on AI-directed experiments", level: "local",
      stance: "neutral", tie: 2, owner: "helen", last: "2026-11-10", ties: [],
      history: "Our Kendall Square lab has held a biosafety permit from the committee since 2023.", ask: "Approve families of protocols rather than each run.", next: "Public hearing on January 20." },
    { id: "harlan", type: "local", name: "Pell County Judge Wade Harlan", role: "Presides over the county commissioners", level: "local",
      stance: "for", tie: 2, owner: "sam", last: "2026-11-30", ties: [],
      history: "Judge Harlan backs the expansion for the tax base but worries about the water vote.", ask: "Approve the tax break on February 8.", next: "Brief Judge Harlan on closed-loop cooling." },
    { id: "cbc", type: "industry", name: "Commonwealth Bioscience Council", role: "Massachusetts biotech industry group", level: "state",
      stance: "for", tie: 3, owner: "marcus", last: "2026-12-04", ties: [["marcus", "Board member"], ["nadia", "Sits on the council’s policy committee"]],
      history: "The council opposes the large-load bill as written.", ask: "Lead the coalition testimony against the large-load bill.", next: "Board meeting on January 14." },
    { id: "fsa", type: "industry", name: "Frontier Science Alliance", role: "National coalition of AI-for-science companies", level: "federal",
      stance: "for", tie: 3, owner: "nadia", last: "2026-12-04", ties: [["nadia", "Chairs the alliance’s federal policy group"], ["helen", "Advises the alliance on screening standards"]],
      history: "Corvane is a founding member. The alliance’s December letter on the screening bill carries our proposal for tiered rules.", ask: "Keep tiered rules at the center of the alliance’s position.", next: "Hill day on February 23." },
    { id: "basp", type: "advocate", name: "Bio-AI Safety Project", role: "Nonprofit backing the biodesign screening bill", level: "federal",
      stance: "against", tie: 2, owner: "helen", last: "2026-11-17", ties: [["helen", "Member of the group’s screening standards working group"]],
      history: "The group respects our screening but wants screening required by law.", ask: "Endorse tiered rules over licensing every tool.", next: "Working group meets January 21." }
  ];

  // the outside groups and firms we work with most
  var COLLAB = [
    { name: "Frontier Science Alliance", kind: "Coalition", what: "Joint letters and Hill days on federal bills", recent: "December 4 letter on the screening bill, signed by 31 companies", person: "fsa", team: ["nadia", "helen"] },
    { name: "Commonwealth Bioscience Council", kind: "Trade group", what: "Coalition testimony on Beacon Hill", recent: "Opposing the large-load bill as written", person: "cbc", team: ["marcus", "nadia"] },
    { name: "Harbor Street Strategies", kind: "Boston lobbying firm", what: "State House meetings and hearing preparation", recent: "Arranged the December 1 meeting with Sen. Delgado", team: ["nadia"] },
    { name: "Capitol Ridge Group", kind: "Washington lobbying firm", what: "Senate and agency outreach", recent: "Requesting a January meeting with Sen. Whitford", team: ["nadia", "priya"] },
    { name: "Meridian Therapeutics", kind: "Pharma partner", what: "Co-signs our comments on FDA and export rules", recent: "Will co-sign our export control comments due January 15", team: ["priya", "helen"] },
    { name: "Calder Valley Chamber of Commerce", kind: "Local business group", what: "Speaks up for the campus jobs at town meetings", recent: "Endorsed the campus on November 30", team: ["sam", "marcus"] }
  ];

  var STATEMENTS = [
    { d: "2026-12-07", kind: "post", who: "Pell County resident group", where: "Community page post", m: "txwater",
      q: "The aquifer dropped four feet this summer. Now they want 35 more megawatts of cooling?", why: "Shared 900 times. The post is the first sign that the water fight has reached Pell County.", eff: 2 },
    { d: "2026-12-04", kind: "letter", who: "Frontier Science Alliance", where: "Letter to the Senate Health Committee", m: "biosafe",
      q: "Screening every design is the right floor. Licensing every tool would push this work offshore.", why: "The letter carries our proposal for tiered rules and has 31 company signatures.", eff: -2 },
    { d: "2026-12-02", kind: "release", who: "Save Calder Brook", where: "Press release", m: "moratorium",
      q: "1,240 neighbors have signed. North Calder will decide what gets built next to our brook, not a company in Cambridge.", why: "The petition has more than three times as many signatures as last year’s annual town meeting had voters. Organizers are planning buses to the vote.", eff: 4 },
    { d: "2026-11-30", kind: "oped", who: "State Sen. Rosa Delgado", where: "Op-ed, regional daily", m: "maload",
      q: "Towns like North Calder deserve a real say before a power plant’s worth of servers lands next door.", why: "Sen. Delgado names our campus and ties her large-load bill to the town fight.", eff: 3 },
    { d: "2026-11-20", kind: "release", who: "State Sen. Marisol Vega", where: "Press release", m: "casb271",
      q: "We came close last year. With new leadership in Appropriations, this is the year California leads on biological AI.", why: "Sen. Vega is counting on the new Appropriations chair, Sen. Rao, to move the bill.", eff: 5 },
    { d: "2026-11-18", kind: "video", who: "North Calder Select Board meeting", where: "Community access TV", m: "moratorium", dur: "2:14:06",
      q: "We were told this was a lab. Nobody said it would draw as much power as half the town.", why: "About 310 people came, so the meeting moved to the school gym. Two weeks later, the board voted 3 to 2 to put the moratorium on the warrant.", eff: 6,
      clip: [
        ["0:41:12", "Chair Ainsworth: We’ll take public comment in the order people signed in. Two minutes each, please."],
        ["0:43:30", "Resident: We were told this was a lab. Nobody said it would draw as much power as half the town."],
        ["0:51:05", "Sam Ortiz, Corvane: The wet lab draws under 3 megawatts. The compute hall is the larger load, and we’ve committed to closed-loop cooling."],
        ["1:02:47", "Jen Kowalski, Save Calder Brook: Then put the water cap in writing. Until then, pause it."],
        ["1:58:20", "Member Reyes: I’d support putting a moratorium in front of town meeting and letting residents decide."]
      ] },
    { d: "2026-11-12", kind: "video", who: "Senate Commerce Committee chair", where: "Hearing on AI competitiveness", m: "preempt", dur: "1:47:22",
      q: "American builders can’t compete with China while answering to fifty different rulebooks.", why: "The chair signaled a spring markup, but no Democrat on the committee has backed the bill.", eff: 1,
      clip: [
        ["0:04:10", "Chair: American builders can’t compete with China while answering to fifty different rulebooks."],
        ["0:38:52", "Ranking member: Preemption without federal rules isn’t a framework. It’s a vacuum."],
        ["1:12:30", "Witness, startup founder: Our compliance team is bigger than our research team in three states."]
      ] },
    { d: "2026-10-22", kind: "floor", who: "Sen. Ellen Marquette", where: "Speech on the Senate floor", m: "biosafe",
      q: "An AI that can design a virus should face at least the scrutiny we give a mail-order DNA sample.", why: "Sen. Marquette compares the bill to DNA ordering controls that our industry already supports.", eff: 3 },
    { d: "2026-10-08", kind: "filing", who: "Commerce Department", where: "Advance notice of proposed rulemaking", m: "bis",
      q: "Comment is requested on whether software capable of designing novel functional proteins warrants control, and at what capability threshold.", why: "The notice asks where to set a capability threshold, which gives our comments an opening.", eff: 0 },
    { d: "2026-09-29", kind: "video", who: "FDA drug center official", where: "Conference keynote", m: "fda", dur: "0:32:40",
      q: "We heard you on the draft. Expect a final framework that is risk-based and doesn’t ask for what you can’t show.", why: "The clearest sign yet that the FDA will finalize the guidance in 2027.", eff: 4,
      clip: [
        ["0:12:05", "Official: We received more than 800 comments on the draft guidance."],
        ["0:18:44", "Official: We heard you on the draft. Expect a final framework that is risk-based and doesn’t ask for what you can’t show."]
      ] }
  ];

  var INCOMING = [
    { who: "Paul Dubois", seat: "North Calder Select Board", start: "2026-12-14", stance: "against",
      why: "Won the November special election on a promise to pause the data center. With Dubois seated, the Select Board will likely split 3 to 2 against us on campus questions.",
      moves: [["moratorium", 5]], person: "dubois", next: "Offer a site walk with our water engineer the week Dubois is sworn in." },
    { who: "Sen. James Whitford", seat: "Ranking member, Senate Commerce Committee", start: "2027-01-03", stance: "against",
      why: "Has called preemption “a gift to the biggest companies.” The outgoing ranking member was the preemption bill’s likeliest route to 60 votes.",
      moves: [["preempt", -4]], person: "newrank", next: "Request an introductory meeting, and lead with what one federal rulebook does for smaller companies." },
    { who: "State Sen. Anita Rao", seat: "Chair, California Senate Appropriations", start: "2027-01-04", stance: "unclear",
      why: "Sen. Rao’s predecessor held the biodesign audits bill in August. Sen. Rao hasn’t taken a position, and the bill’s author is already counting on her support.",
      moves: [["casb271", 5]], person: "rao", next: "Get an introduction through the Commonwealth Bioscience Council’s California peers." },
    { who: "State Rep. Grace Liu", seat: "House chair, Massachusetts technology committee", start: "2027-01-06", stance: "unclear",
      why: "A former biotech patent lawyer who understands lab work. Rep. Liu could make the lab oversight bill workable, or move the bill faster.",
      moves: [["malabs", 3]], person: "liu", next: "Meet after the session opens, and offer a tour of the Kendall Square lab." },
    { who: "State Rep. Cole Barrett", seat: "Chair, Texas House State Affairs", start: "2027-01-12", stance: "against",
      why: "Campaigned on protecting groundwater from data centers, and as chair decides whether the water reporting bill gets a hearing.",
      moves: [["txwater", 4]], person: "barrett", next: "Meet through Judge Harlan, and bring the closed-loop cooling numbers." }
  ];

  // North Calder: what has happened and what's next (`up` for upcoming)
  var GROUND = [
    { d: "2026-07-08", t: "Select Board takes up the campus’s road plan", n: "22 people attend, mostly with questions about truck traffic.", kind: "meeting" },
    { d: "2026-08-14", t: "Rep. Okafor tours the site", n: "At the groundbreaking, Rep. Okafor spoke about 140 construction jobs.", kind: "us" },
    { d: "2026-09-30", t: "Save Calder Brook holds its first meeting", n: "About 40 residents at the library.", kind: "protest" },
    { d: "2026-10-21", t: "Planning Board hearing on the substation", n: "120 people attend, and the hearing runs past midnight.", kind: "meeting" },
    { d: "2026-11-03", t: "Wetlands appeal filed with the state", n: "Save Calder Brook asks for wider buffers along the brook.", kind: "legal" },
    { d: "2026-11-18", t: "Select Board meeting moves to the school gym", n: "About 310 people attend. Protesters outside carry signs reading “Water before watts.”", kind: "protest" },
    { d: "2026-12-01", t: "Moratorium placed on the town meeting warrant", n: "Select Board votes 3 to 2.", kind: "meeting" },
    { d: "2026-12-02", t: "Petition passes 1,240 signatures", n: "Organizers plan buses to the vote.", kind: "protest" },
    { d: "2026-12-14", t: "Paul Dubois sworn in to the Select Board", n: "Dubois’s seat likely tips the board against us on campus questions.", kind: "meeting", up: true },
    { d: "2027-01-12", t: "Planning Board votes on its recommendation", n: "The moratorium’s odds depend most on this vote.", kind: "meeting", up: true, m: "moratorium" },
    { d: "2027-01-20", t: "Corvane community open house", n: "Our water engineer presents, and we offer an independent water study.", kind: "us", up: true },
    { d: "2027-01-26", t: "Special Town Meeting votes on Article 4", n: "Article 4 needs two-thirds of voters present.", kind: "meeting", up: true, m: "moratorium" }
  ];
  var TURNOUT = [["Jul 8", 22], ["Aug 26", 18], ["Sep 30", 40], ["Oct 21", 120], ["Nov 18", 310]];
  // our projection of the petition to the town meeting: [week of, middle, low, high]. Holidays slow it; the Planning Board
  // vote on January 12 and the buses organizers are planning speed it up again
  var PETITION_PROJ = [["Dec 14", 1330, 1290, 1390], ["Dec 21", 1400, 1330, 1500], ["Dec 28", 1450, 1360, 1590], ["Jan 4", 1530, 1400, 1720],
    ["Jan 11", 1660, 1470, 1910], ["Jan 18", 1820, 1550, 2150], ["Jan 25", 1960, 1610, 2380]];
  var PETITION_GOAL = { n: 2000, by: "Jan 26", long: "the January 26 town meeting" };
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

  // ---------- the state maps (policy-map.js holds the county outlines) ----------
  // places on each state's map: `who` a stakeholder's office (person), `inv` an investment of ours (existing, or `plan`
  // for one we might make), `site` where something public happened or will (a vote, hearing, or protest; `up` if ahead).
  // `ll` is latitude and longitude; `m` the measures a place bears on; `people` the stakeholders met there.
  // North Calder and Pell County are made up: North Calder sits in Worcester County, and Pell County is drawn on
  // Callahan County's outline (GEO_NAME), with Baird as its seat.
  var GEO_NAME = { "48059": "Pell" };
  var PLACES = [
    // Massachusetts
    { id: "campus", st: "MA", kind: "inv", ll: [42.452, -72.024], name: "North Calder campus, phase 1", note: "Wet lab and a 38 MW compute hall under construction, opening in the third quarter of 2027.", m: ["moratorium", "wetlands", "maload"], fig: "$410M committed" },
    { id: "phase2", st: "MA", kind: "inv", plan: true, ll: [42.462, -72.004], name: "North Calder campus, phase 2", note: "30 more MW and a substation in 2028. The moratorium would pause phase 2 for 18 months.", m: ["moratorium", "maload"], fig: "$260M planned" },
    { id: "wetlab", st: "MA", kind: "inv", plan: true, ll: [42.444, -72.040], name: "North Calder wet lab expansion", note: "The $8M we asked the Life Sciences Center for would add a second autonomous wet lab.", m: ["mlsc"], fig: "$8M grant pending" },
    { id: "kendall", st: "MA", kind: "inv", ll: [42.3629, -71.0865], name: "Kendall Square lab", note: "Our Cambridge lab, under a city biosafety permit since 2023.", m: ["cambridge", "malabs"], fig: "120 staff" },
    { id: "townhall", st: "MA", kind: "site", ll: [42.458, -72.046], name: "North Calder Town Hall", note: "The Select Board put Article 4 on the warrant here on December 1, 3 to 2. The Planning Board votes on January 12, and the Special Town Meeting on January 26.", m: ["moratorium"], d: "2027-01-26", up: true, sub: "Vote", people: ["selectboard", "dubois"] },
    { id: "gym", st: "MA", kind: "site", ll: [42.440, -72.058], name: "North Calder school gym", note: "About 310 people came to the November 18 Select Board meeting, moved here from Town Hall. Protesters outside carried signs reading “Water before watts.”", m: ["moratorium"], d: "2026-11-18", sub: "Protest" },
    { id: "brook", st: "MA", kind: "site", ll: [42.470, -72.030], name: "Calder Brook crossing", note: "The wetlands appeal asks for wider buffers here. State inspectors walked the site on December 3.", m: ["wetlands"], d: "2026-12-03", sub: "Appeal" },
    { id: "library", st: "MA", kind: "who", ll: [42.448, -72.066], name: "Save Calder Brook", note: "The residents’ group first met at the town library on September 30 with about 40 people. It runs the 1,240-signature petition.", person: "scb", m: ["moratorium", "wetlands"] },
    { id: "statehouse", st: "MA", kind: "site", ll: [42.3588, -71.0638], name: "Massachusetts State House", note: "The large-load and lab oversight bills will be filed by January 16. The energy committee hearing is expected in the spring.", m: ["maload", "malabs", "mlsc"], d: "2027-01-16", up: true, sub: "Hearing", people: ["delgado", "liu", "healey"] },
    { id: "cityhall", st: "MA", kind: "site", ll: [42.3671, -71.1050], name: "Cambridge City Hall", note: "Public hearing on the biosafety amendment on January 20.", m: ["cambridge"], d: "2027-01-20", up: true, sub: "Hearing", people: ["cambio"] },
    { id: "okafor-o", st: "MA", kind: "who", ll: [42.2626, -71.8023], name: "Rep. Daniel Okafor, Worcester district office", note: "Rep. Okafor represents North Calder in Congress and has stayed neutral on the town fight.", person: "okafor", m: ["moratorium"] },
    { id: "delgado-o", st: "MA", kind: "who", ll: [42.1015, -72.5898], name: "Sen. Rosa Delgado, Springfield district office", note: "Sen. Delgado chairs the energy committee and named North Calder in her November op-ed.", person: "delgado", m: ["maload"] },
    { id: "liu-o", st: "MA", kind: "who", ll: [42.4430, -71.2290], name: "Rep. Grace Liu, Lexington district office", note: "The incoming technology committee chair; no one at Corvane has met her since she took office.", person: "liu", m: ["malabs"] },
    { id: "cbc-o", st: "MA", kind: "who", ll: [42.3510, -71.0450], name: "Commonwealth Bioscience Council", note: "The industry group opposing the large-load bill as written. Marcus sits on its board.", person: "cbc", m: ["maload", "malabs", "mlsc"] },
    // Texas
    { id: "pellsite", st: "TX", kind: "inv", ll: [32.300, -99.300], name: "Pell County compute", note: "60 MW leased from our landlord, running since March.", m: ["sb6", "txwater"], fig: "60 MW leased" },
    { id: "pellexp", st: "TX", kind: "inv", plan: true, ll: [32.270, -99.240], name: "Pell County expansion", note: "An option to grow the lease to 95 MW in 2027. The tax break and the water bill decide whether we take it.", m: ["abatement", "txwater", "sb6"], fig: "+35 MW option" },
    { id: "austinlab", st: "TX", kind: "inv", plan: true, ll: [30.395, -97.720], name: "Austin lab pilot", note: "A small autonomous lab we would run under the state sandbox if we’re admitted.", m: ["traiga"], fig: "$6M planned" },
    { id: "courthouse", st: "TX", kind: "site", ll: [32.394, -99.394], name: "Pell County courthouse", note: "The commissioners vote on our tax break on February 8. Judge Harlan backs it but worries about the water vote.", m: ["abatement", "txwater"], d: "2027-02-08", up: true, sub: "Vote", people: ["harlan"] },
    { id: "aquifer", st: "TX", kind: "site", ll: [32.340, -99.460], name: "Pell County groundwater district", note: "Declared a Stage 2 drought on August 28. A resident group’s post on the falling aquifer was shared 900 times this week.", m: ["txwater"], d: "2026-12-07", sub: "Protest" },
    { id: "txcap", st: "TX", kind: "site", ll: [30.2747, -97.7404], name: "Texas Capitol", note: "The session opens January 12. The water reporting bill’s committee hearing is expected in March.", m: ["txwater", "traiga"], d: "2027-03-15", up: true, sub: "Hearing", people: ["barrett"] },
    { id: "puct-o", st: "TX", kind: "who", ll: [30.2785, -97.7368], name: "Texas utility commission", note: "Staff are writing the large-load grid rules; final rules are expected in March.", person: "puct", m: ["sb6"] },
    { id: "dir-o", st: "TX", kind: "who", ll: [30.2700, -97.7440], name: "Texas sandbox program office", note: "Runs the state’s AI sandbox. Our application is due February 1.", person: "dir", m: ["traiga"] },
    { id: "barrett-o", st: "TX", kind: "who", ll: [33.5779, -101.8552], name: "Rep. Cole Barrett, Lubbock district office", note: "The incoming House State Affairs chair campaigned on protecting groundwater from data centers.", person: "barrett", m: ["txwater"] },
    // California
    { id: "cacap", st: "CA", kind: "site", ll: [38.5767, -121.4934], name: "California State Capitol", note: "Nadia testified against the audit section here on July 8, and the bill died in Appropriations in August. Senate Health takes up the new version in April.", m: ["casb271", "sb53", "ab2013"], d: "2027-04-08", up: true, sub: "Hearing", people: ["vega", "rao"] },
    { id: "vega-o", st: "CA", kind: "who", ll: [37.3382, -121.8863], name: "Sen. Marisol Vega, San Jose district office", note: "Author of the biodesign audits bill, reintroducing it in February.", person: "vega", m: ["casb271"] },
    { id: "rao-o", st: "CA", kind: "who", ll: [36.7378, -119.7871], name: "Sen. Anita Rao, Fresno district office", note: "The incoming Appropriations chair, whose committee held the bill in August.", person: "rao", m: ["casb271"] },
    { id: "sdlab", st: "CA", kind: "inv", plan: true, ll: [32.8998, -117.2015], name: "San Diego lab, site search", note: "A West Coast lab near our California customers. Yearly audits would add about $1.2M a year to running it.", m: ["casb271"], fig: "$40M planned" },
    // New York
    { id: "nycap", st: "NY", kind: "site", ll: [42.6526, -73.7573], name: "New York State Capitol", note: "The RAISE Act takes full effect on January 1.", m: ["raise"], d: "2027-01-01", up: true, sub: "Deadline" },
    { id: "nyoffice", st: "NY", kind: "inv", ll: [40.7527, -73.9772], name: "Manhattan office", note: "Sales and partnerships, serving our New York pharma customers.", m: ["raise"], fig: "18 staff" },
    // Illinois
    { id: "ilcap", st: "IL", kind: "site", ll: [39.7983, -89.6544], name: "Illinois State Capitol", note: "SB 2210 goes to Senate Judiciary in March.", m: ["ilgipa"], d: "2027-03-20", up: true, sub: "Hearing" },
    { id: "chipart", st: "IL", kind: "inv", ll: [41.8781, -87.6298], name: "Chicago health-system data", note: "Genomic data from two Chicago health systems tunes our models. The bill would require fresh consent from each patient.", m: ["ilgipa"], fig: "2 data partners" }
  ];
  // hotspots: counties where the fight is, shaded by how hot (1 to 3)
  var HOT = [
    { st: "MA", f: "25027", heat: 3, t: "North Calder", n: "The moratorium vote, the wetlands appeal, and meetings that have grown from 22 people to 310.", m: ["moratorium", "wetlands", "mlsc"] },
    { st: "MA", f: "25025", heat: 2, t: "Beacon Hill", n: "The large-load and lab oversight bills, both filed by January 16.", m: ["maload", "malabs"] },
    { st: "MA", f: "25017", heat: 1, t: "Cambridge", n: "The biosafety amendment’s hearing on January 20.", m: ["cambridge", "malabs"] },
    { st: "MA", f: "25013", heat: 1, t: "Sen. Delgado’s district", n: "The large-load bill’s sponsor is from Springfield.", m: ["maload"] },
    { st: "TX", f: "48059", heat: 3, t: "Pell County", n: "A falling aquifer, a Stage 2 drought, and the tax break vote on February 8.", m: ["abatement", "txwater", "sb6"] },
    { st: "TX", f: "48453", heat: 2, t: "Austin", n: "The grid rules, the water bill, and the sandbox.", m: ["sb6", "txwater", "traiga"] },
    { st: "TX", f: "48303", heat: 1, t: "Lubbock", n: "Rep. Barrett’s district, where groundwater is the issue.", m: ["txwater"] },
    { st: "CA", f: "06067", heat: 2, t: "Sacramento", n: "The biodesign audits bill returns in February.", m: ["casb271", "sb53", "ab2013"] },
    { st: "CA", f: "06085", heat: 1, t: "Santa Clara", n: "Sen. Vega’s district.", m: ["casb271"] },
    { st: "NY", f: "36001", heat: 1, t: "Albany", n: "The RAISE Act takes full effect on January 1.", m: ["raise"] },
    { st: "IL", f: "17167", heat: 1, t: "Springfield", n: "SB 2210 in Senate Judiciary in March.", m: ["ilgipa"] },
    { st: "IL", f: "17031", heat: 1, t: "Chicago", n: "Our two data partners, and the city’s genetic privacy suits.", m: ["ilgipa"] }
  ];

  // ---------- engagement: what Corvane has done on each measure, and the chances still ahead ----------
  // past: [date, kind, our people, stakeholder (or null), what we did, what came of it]
  // next: { d, k: kind, w: stakeholder, t: what, why, team, plan: on our plan already, eff: what it could do to the odds (%) }

  // the next vote on each measure that faces one: the body, its seats, the votes needed to pass, which way we want it to
  // go, and every seat sorted by where it stands relative to us, [with us, leaning our way, swing, leaning against us,
  // against us]. The named members sit in those groups (b); swing members carry what they care about, what would move
  // them, and the chance (w) they vote our way. Issues count how many of the swing votes name each concern.
  var VOTES = {
    preempt: { body: "Senate floor vote", d: "2027-06-15", seats: 100, need: 60, side: "yes", n: [44, 8, 9, 6, 33], unit: "senators",
      issues: [["Keeping state consumer protections", 6], ["Children’s online safety", 5], ["Costs for small businesses", 4], ["Data centers back home", 3]],
      people: [
        { n: "Sen. Ray Castell", who: "R, Indiana", b: 0, role: "Commerce Committee chair", why: "Wrote the bill and wants a markup by spring.", pid: "commerce", owner: "nadia" },
        { n: "Sen. Laura Pike", who: "R, Utah", b: 0, role: "Cosponsor", why: "Argues one federal rulebook keeps American labs ahead of China." },
        { n: "Sen. Owen Becker", who: "D, Washington", b: 1, role: "Commerce Committee", why: "Leans yes if the bill keeps state privacy laws.", owner: "marcus" },
        { n: "Sen. James Whitford", who: "D, Colorado", b: 2, role: "Incoming ranking member, Commerce", w: 0.45, cares: ["Colorado’s own AI law", "State consumer protections"], moves: "A carve-out that keeps state rules on deepfakes and children’s safety.", pid: "newrank" },
        { n: "Sen. Peter Haldane", who: "R, Missouri", b: 2, role: "Judiciary Committee", w: 0.55, cares: ["Children’s online safety", "States’ rights"], moves: "Letting state attorneys general keep enforcing children’s safety rules.", owner: "nadia" },
        { n: "Sen. Maria Ochs", who: "D, Nevada", b: 2, role: "Small Business Committee", w: 0.5, cares: ["Costs for small businesses", "Data centers in Nevada"], moves: "Evidence that one standard cuts compliance costs for small firms." },
        { n: "Sen. Ruth Calloway", who: "D, Virginia", b: 2, role: "Energy Committee", w: 0.4, cares: ["Data centers in Virginia", "Grid and water"], moves: "Grid and water commitments from the companies the bill covers." },
        { n: "Sen. Ellen Marquette", who: "D, Washington", b: 4, role: "Lead sponsor of the biodesign screening bill", why: "Says the bill would void state biosecurity rules before any federal ones exist.", pid: "marquette", owner: "nadia" }
      ] },
    biosafe: { body: "Senate Health Committee markup", d: "2027-04-14", seats: 23, need: 12, side: "no", n: [4, 3, 5, 4, 7], unit: "members",
      issues: [["Biosecurity", 4], ["University and medical research", 3], ["Farm biotech", 2], ["Tools sold abroad", 2]],
      people: [
        { n: "Sen. Tom Ridley", who: "R, North Carolina", b: 0, role: "Committee member", why: "Backs the tiered rules in the Frontier Science Alliance letter; Research Triangle labs are in his state.", owner: "helen" },
        { n: "Sen. Alicia Moreno", who: "D, California", b: 0, role: "Committee member", why: "Worries that screening every design would push research abroad.", owner: "nadia" },
        { n: "Sen. Grant Hollis", who: "R, Kansas", b: 2, role: "Committee member", w: 0.45, cares: ["Biosecurity", "Farm biotech"], moves: "A clear exemption for agricultural and academic research." },
        { n: "Sen. Naomi Feld", who: "D, Minnesota", b: 2, role: "Committee member", w: 0.4, cares: ["University and medical research"], moves: "Screening fast enough that it doesn’t slow drug discovery.", owner: "helen" },
        { n: "Sen. Victor Lane", who: "R, Kentucky", b: 2, role: "Committee member", w: 0.35, cares: ["Biosecurity", "Tools sold abroad"], moves: "Tiered rules that still cover tools sold to foreign buyers." },
        { n: "Sen. Ellen Marquette", who: "D, Washington", b: 4, role: "Lead sponsor", why: "Wants every design screened, whatever the tool.", pid: "marquette", owner: "nadia" }
      ] },
    casb271: { body: "California Senate Health Committee", d: "2027-04-08", seats: 11, need: 6, side: "no", n: [2, 1, 3, 2, 3], unit: "members",
      issues: [["Costs for small labs", 2], ["Federal rules coming", 2], ["Biosafety", 1], ["Farm biotech", 1]],
      people: [
        { n: "Sen. Kevin Tran", who: "R, Orange County", b: 0, role: "Vice chair", why: "Says audits should wait for the federal rules." },
        { n: "Sen. Diane Aguilar", who: "D, San Diego", b: 0, role: "Committee member", why: "Her district’s biotechs want audits limited to the largest models.", owner: "priya" },
        { n: "Sen. Paul Mendez", who: "D, Fresno", b: 2, role: "Committee member", w: 0.5, cares: ["Farm biotech", "Costs for small labs"], moves: "Exempting labs with fewer than 50 people." },
        { n: "Sen. Lena Hart", who: "D, Berkeley", b: 2, role: "Committee member", w: 0.35, cares: ["Biosafety"], moves: "Audits by universities rather than a new state office.", owner: "helen" },
        { n: "Sen. Omar Said", who: "D, San Jose", b: 2, role: "Committee member", w: 0.55, cares: ["Federal rules coming", "Costs for small labs"], moves: "A clause that ends the audits if a federal law passes." },
        { n: "Sen. Marisol Vega", who: "D, Los Angeles", b: 4, role: "Author", why: "Revived the bill after it died in Appropriations in August.", pid: "vega", owner: "nadia" }
      ] },
    txwater: { body: "Texas House floor vote", d: "2027-04-25", seats: 150, need: 76, side: "no", n: [38, 22, 24, 30, 36], unit: "representatives",
      issues: [["Groundwater and drought", 14], ["Rural jobs", 11], ["Property taxes", 7], ["Transparency", 5]],
      people: [
        { n: "Rep. Dale Pruitt", who: "R, Midland", b: 0, role: "Energy Resources Committee", why: "Says the bill would chase data centers to other states." },
        { n: "Rep. Ana Ybarra", who: "D, Laredo", b: 0, role: "Economic Development Committee", why: "Wants the jobs that expansions like Pell County bring.", owner: "sam" },
        { n: "Rep. Hank Sorensen", who: "R, San Angelo", b: 2, role: "Natural Resources Committee", w: 0.5, cares: ["Groundwater and drought", "Rural jobs"], moves: "Exempting closed-loop cooling, which uses little water.", owner: "sam" },
        { n: "Rep. Carla Muñoz", who: "D, El Paso", b: 2, role: "Natural Resources Committee", w: 0.45, cares: ["Groundwater and drought", "Transparency"], moves: "Publishing our water use without being made to." },
        { n: "Rep. Wes Duffy", who: "R, Abilene", b: 2, role: "Ways and Means Committee", w: 0.55, cares: ["Rural jobs", "Property taxes"], moves: "Pell County’s commissioners vouching for the expansion." },
        { n: "Rep. June Whitaker", who: "R, Hill Country", b: 4, role: "Author", why: "Her district draws on the aquifer the new data centers would tap." },
        { n: "Rep. Cole Barrett", who: "R, Tyler", b: 3, role: "Incoming chair, State Affairs", why: "Leans toward the bill but would exempt closed-loop cooling.", pid: "barrett" }
      ] },
    maload: { body: "Joint Committee on Telecommunications, Utilities and Energy", d: "2027-06-30", seats: 17, need: 9, side: "no", n: [3, 3, 4, 3, 4], unit: "members",
      issues: [["Grid reliability and rates", 3], ["North Calder voters", 2], ["Climate", 2], ["Local jobs", 2]],
      people: [
        { n: "Rep. Brian Costa", who: "D, Worcester", b: 0, role: "Committee member", why: "Wants the campus’s construction jobs for his district.", owner: "marcus" },
        { n: "Sen. Helen Marsh", who: "R, Cape Cod", b: 0, role: "Committee member", why: "Says the bill would stall clean energy projects too." },
        { n: "Rep. Tom Healey", who: "D, North Calder", b: 2, role: "Represents North Calder", w: 0.5, cares: ["North Calder voters", "Local jobs"], moves: "A public answer on the campus water plan before January 26.", pid: "healey", owner: "marcus" },
        { n: "Sen. Joan Pereira", who: "D, Lowell", b: 2, role: "Committee member", w: 0.45, cares: ["Grid reliability and rates"], moves: "Data showing how the campus’s load fits the regional grid.", owner: "sam" },
        { n: "Rep. Sam Whitley", who: "D, Amherst", b: 2, role: "Committee member", w: 0.35, cares: ["Climate", "Grid reliability and rates"], moves: "A commitment to buy new clean power for the campus." },
        { n: "Sen. Rosa Delgado", who: "D, Springfield", b: 4, role: "Lead sponsor and Senate chair", why: "Wants a 20 MW threshold and a local vote on every large load.", pid: "delgado", owner: "nadia" }
      ] },
    malabs: { body: "Joint Committee on Public Health", d: "2027-07-15", seats: 17, need: 9, side: "no", n: [5, 3, 4, 2, 3], unit: "members",
      issues: [["Patient safety", 2], ["Biotech jobs", 2], ["Costs for small labs", 2], ["AI oversight", 1]],
      people: [
        { n: "Sen. Robert Kaye", who: "D, Cambridge", b: 0, role: "Senate chair", why: "Wants Kendall Square labs kept out of a second layer of oversight.", owner: "helen" },
        { n: "Rep. Maura Doyle", who: "D, Boston", b: 0, role: "Committee member", why: "Says the biosafety committees that exist already do the job." },
        { n: "Rep. Grace Liu", who: "D, Newton", b: 2, role: "Incoming House chair, technology committee", w: 0.5, cares: ["AI oversight", "Biotech jobs"], moves: "Writing the bill with industry, which she has asked us to do.", pid: "liu" },
        { n: "Sen. Ed Novak", who: "D, Framingham", b: 2, role: "Committee member", w: 0.45, cares: ["Patient safety"], moves: "Seeing how our lab logs every autonomous run.", owner: "helen" },
        { n: "Rep. Priscilla Grant", who: "R, Plymouth", b: 2, role: "Committee member", w: 0.4, cares: ["Costs for small labs", "Biotech jobs"], moves: "Cost estimates for labs with fewer than 50 people." },
        { n: "Rep. Leo Fitzgerald", who: "D, Somerville", b: 4, role: "Author", why: "Cites the Cambridge biosafety debate as proof that cities can’t do this alone." }
      ] },
    ilgipa: { body: "Illinois Senate Judiciary Committee", d: "2027-03-20", seats: 13, need: 7, side: "no", n: [3, 2, 3, 2, 3], unit: "members",
      issues: [["Genetic privacy", 2], ["Lawsuits", 2], ["Hospital research", 1]],
      people: [
        { n: "Sen. Mark Ellison", who: "R, Naperville", b: 0, role: "Minority spokesperson", why: "Says the amendment would stall genomics research in Illinois." },
        { n: "Sen. Teresa Quinn", who: "D, Champaign", b: 0, role: "Committee member", why: "Her district’s university labs use de-identified genetic data.", owner: "helen" },
        { n: "Sen. Andre Wallace", who: "D, Chicago", b: 2, role: "Committee member", w: 0.45, cares: ["Genetic privacy"], moves: "Consent rules that match the federal rule for research." },
        { n: "Sen. Kim Larsen", who: "D, Evanston", b: 2, role: "Committee member", w: 0.4, cares: ["Genetic privacy", "Hospital research"], moves: "Letting hospitals share de-identified data under contract." },
        { n: "Sen. Doug Pratt", who: "R, Peoria", b: 2, role: "Committee member", w: 0.55, cares: ["Lawsuits"], moves: "Dropping the private right to sue." },
        { n: "Sen. Lydia Moss", who: "D, Chicago", b: 4, role: "Sponsor", why: "Points to the state’s genetic privacy lawsuits as the reason for the bill." }
      ] },
    moratorium: { body: "Planning Board recommendation", d: "2027-01-12", seats: 5, need: 3, side: "no", n: [1, 1, 1, 1, 1], unit: "members",
      issues: [["Calder Brook", 1], ["Traffic", 1]],
      people: [
        { n: "Anne Kessler", who: "Chair", b: 0, role: "Planning Board chair", why: "Says the zoning bylaw already covers the campus.", owner: "sam" },
        { n: "Raj Patel", who: "Member", b: 1, role: "Civil engineer", why: "Open to our independent water study.", owner: "sam" },
        { n: "Maureen Doherty", who: "Member", b: 2, role: "Lives on the Calder Brook side of town", w: 0.45, cares: ["Calder Brook", "Traffic"], moves: "An independent water study, finished before the vote." },
        { n: "Jim Bowen", who: "Member", b: 3, role: "Lives near the site", why: "Worries about construction traffic on Route 9." },
        { n: "Carol Finch", who: "Member", b: 4, role: "Signed the residents’ petition", why: "Wants the campus paused until the wetlands appeal is settled." }
      ] },
    abatement: { body: "Pell County Commissioners Court", d: "2027-02-08", seats: 5, need: 3, side: "yes", n: [2, 0, 2, 0, 1], unit: "members",
      issues: [["Water", 1], ["School funding", 1], ["Local hiring", 1]],
      people: [
        { n: "Judge Wade Harlan", who: "County judge", b: 0, role: "Presides over the court", why: "Backs the tax break; worries about the water vote.", pid: "harlan", owner: "sam" },
        { n: "Ray Tolliver", who: "Precinct 1", b: 0, role: "Commissioner", why: "The expansion sits in his precinct.", owner: "sam" },
        { n: "Linda Ochoa", who: "Precinct 2", b: 2, role: "Commissioner", w: 0.55, cares: ["Water", "School funding"], moves: "The closed-loop cooling plan, in writing." },
        { n: "Earl Simms", who: "Precinct 3", b: 2, role: "Commissioner", w: 0.5, cares: ["Local hiring"], moves: "A pledge to hire from the county." },
        { n: "Dot Reeves", who: "Precinct 4", b: 4, role: "Commissioner", why: "Says tax breaks shift costs onto ranchers." }
      ] },
    cambridge: { body: "Cambridge City Council", d: "2027-03-08", seats: 9, need: 5, side: "no", n: [2, 2, 2, 2, 1], unit: "councillors",
      issues: [["Lab safety", 2], ["Neighborhood trust", 1], ["Transparency", 1]],
      people: [
        { n: "Councillor Ben Adeyemi", who: "Council member", b: 0, role: "Chairs the health committee", why: "Says the Biosafety Committee already reviews our protocols.", owner: "helen" },
        { n: "Councillor Sara Lindqvist", who: "Council member", b: 0, role: "Represents Kendall Square", why: "Wants the labs to stay in Cambridge." },
        { n: "Councillor Mark Ferreira", who: "Council member", b: 2, role: "Council member", w: 0.5, cares: ["Lab safety", "Neighborhood trust"], moves: "Approving families of protocols rather than each run, as the committee suggests.", owner: "helen" },
        { n: "Councillor Yuki Tanaka", who: "Council member", b: 2, role: "Council member", w: 0.45, cares: ["Lab safety", "Transparency"], moves: "Public reports on our autonomous runs." },
        { n: "Vice Mayor Ellen Brandt", who: "Vice mayor", b: 4, role: "Vice mayor", why: "Pushed the amendment after a neighborhood meeting in October." }
      ] }
  };

  var ENG = {
    preempt: {
      past: [["2026-06-18", "comment", ["priya", "nadia"], "commerce", "Comments on the discussion draft", "Staff kept our definition of research use in the introduced bill."],
        ["2026-09-22", "meeting", ["nadia"], "commerce", "First staff briefing after the bill was introduced", "Staff asked for examples of research that the deployer duties would catch."],
        ["2026-10-20", "coalition", ["nadia"], "fsa", "Frontier Science Alliance position on preemption", "The alliance backs the bill with a carve-out for research."],
        ["2026-11-19", "meeting", ["nadia", "priya"], "commerce", "Second staff briefing, with edits on how the bill defines a “deployer”", "Staff will take the edits into the markup draft."]],
      next: [{ d: "2027-01-12", k: "meeting", w: "newrank", t: "Introductory meeting with Sen. Whitford’s office", why: "No one has met the incoming ranking member, and the bill needs 60 votes. Capitol Ridge Group has asked for the meeting.", team: ["nadia"], eff: 3 },
        { d: "2027-02-08", k: "meeting", w: "commerce", t: "Markup preparation meeting with committee staff", why: "The last chance to fix the deployer definition before the March markup.", team: ["nadia", "priya"], plan: true, eff: 2 },
        { d: "2027-02-23", k: "event", w: "fsa", t: "Hill day with the Frontier Science Alliance", why: "Twelve Senate offices in one day, with the alliance’s members.", team: ["nadia", "helen"], plan: true, eff: 1 },
        { d: "2027-03-10", k: "comment", w: "commerce", t: "Statement for the record at the committee markup", why: "Puts research use on the record if the definition is challenged later.", team: ["priya"], eff: 1 }] },
    doj: {
      past: [["2026-10-30", "call", ["priya"], "commerce", "Asked committee staff how the task force picks its cases", "Staff pointed us to California’s training data law as a likely target."]],
      next: [{ d: "2027-01-20", k: "letter", w: null, t: "Tell the task force what California’s training data law costs us", why: "Our numbers would strengthen a case against the law that covers us.", team: ["priya"], eff: 2 }] },
    biosafe: {
      past: [["2026-09-30", "call", ["helen"], "basp", "Call with the Bio-AI Safety Project on screening", "The group respects our screening but wants screening required by law."],
        ["2026-10-22", "meeting", ["nadia"], "marquette", "Met Sen. Marquette’s legislative assistant", "Staff were open to giving credit to companies that already screen."],
        ["2026-10-30", "meeting", ["nadia", "helen"], "help", "Health Committee minority staff, arranged by the Frontier Science Alliance", "Staff asked for our screening data."],
        ["2026-11-05", "event", ["nadia"], null, "Attended the Health Committee roundtable on biosecurity", "The Bio-AI Safety Project testified; we didn’t speak."],
        ["2026-11-17", "meeting", ["helen"], "basp", "Screening standards working group", "Tiered rules were discussed; no endorsement yet."],
        ["2026-12-04", "letter", ["nadia", "helen"], "fsa", "Alliance letter proposing tiered rules, signed by 31 companies", "Sen. Marquette’s office acknowledged the letter."]],
      next: [{ d: "2027-01-21", k: "meeting", w: "basp", t: "Screening working group", why: "An endorsement of tiered rules from the bill’s main outside backer would carry weight with the sponsor.", team: ["helen"], plan: true, eff: -4 },
        { d: "2027-02-10", k: "visit", w: "marquette", t: "Host Sen. Marquette’s staff at Kendall Square to watch screening run", why: "The senator has cited AI-designed toxins twice; seeing every design screened answers that directly.", team: ["nadia", "helen"], eff: -3 },
        { d: "2027-02-23", k: "event", w: "fsa", t: "Hill day with the Frontier Science Alliance", why: "Health Committee offices are on the alliance’s list.", team: ["nadia", "helen"], plan: true, eff: -1 },
        { d: "2027-03-31", k: "letter", w: "help", t: "Send our screening data before the April 14 markup", why: "Staff asked for it in October; it’s the strongest case for tiers.", team: ["helen", "priya"], eff: -3 }] },
    bis: {
      past: [["2026-11-06", "call", ["priya"], "bisote", "Technical call on how customers use our design tools", "The office asked how capability could be measured."],
        ["2026-11-20", "coalition", ["priya"], null, "Agreed with Meridian Therapeutics to co-sign our comments", "A pharma customer’s name on the comments shows what the rule would cost buyers."]],
      next: [{ d: "2027-01-15", k: "comment", w: "bisote", t: "File comments asking for a control set by capability", why: "Comments close January 15. A capability line would leave most of our tools uncontrolled.", team: ["priya", "helen"], plan: true, eff: -6 },
        { d: "2027-03-01", k: "meeting", w: "bisote", t: "Follow-up meeting after comments close", why: "The proposed rule is drafted between March and May.", team: ["priya"], eff: -2 }] },
    fda: {
      past: [["2026-03-12", "event", ["helen"], "fdaai", "Joined the FDA’s model credibility pilot", ""],
        ["2026-06-10", "meeting", ["helen", "nadia"], "fdaai", "First quarterly pilot review", "The council liked our validation reports."],
        ["2026-09-09", "meeting", ["helen", "nadia"], "fdaai", "Second quarterly pilot review", ""],
        ["2026-11-24", "meeting", ["helen"], "fdaai", "Third quarterly pilot review", "The council asked us to present results in February."]],
      next: [{ d: "2027-02-16", k: "meeting", w: "fdaai", t: "Present the pilot results to the AI council", why: "Results that hold up make final guidance in the first half of 2027 more likely.", team: ["helen"], plan: true, eff: 4 },
        { d: "2027-04-15", k: "event", w: "fdaai", t: "Speak at the FDA’s public workshop on AI credibility", why: "A public case study from a pilot member.", team: ["helen"], eff: 1 }] },
    sb53: {
      past: [["2025-07-15", "letter", ["nadia"], null, "Comment letter on the incident reporting section", "Amended to cover only large frontier developers, so not Corvane directly."],
        ["2026-04-20", "call", ["priya"], null, "Confirmed with both model providers how they report incidents involving our use", "Both will notify us within 24 hours."]],
      next: [{ d: "2027-01-30", k: "comment", w: null, t: "Comment on the state’s incident reporting guidance", why: "Keeps reports about downstream users like us narrow.", team: ["priya"] }] },
    ab2013: {
      past: [["2024-08-10", "letter", ["nadia"], null, "Letter through the Frontier Science Alliance on fine-tuned models", "The final law still covers companies that substantially modify a model."],
        ["2026-01-22", "event", ["priya"], null, "Posted our training data summaries", ""]],
      next: [] },
    casb271: {
      past: [["2026-03-18", "letter", ["nadia"], null, "Opposition letter on the audit section", ""],
        ["2026-07-08", "testimony", ["nadia"], "vega", "Testified against the audit section", "The bill was held in Appropriations on August 15."],
        ["2026-08-12", "meeting", ["nadia"], "vega", "Met Sen. Vega’s staff", "Staff were open to accepting existing screening certifications."]],
      next: [{ d: "2027-01-25", k: "meeting", w: "vega", t: "Meet Sen. Vega before the bill is filed in February", why: "The text is still open; certifications in place of audits would cut most of the cost.", team: ["nadia"], eff: -5 },
        { d: "2027-02-05", k: "meeting", w: "rao", t: "Introduction to Sen. Rao", why: "Her committee killed the bill last year. The Commonwealth Bioscience Council’s California counterparts can introduce us.", team: ["nadia", "marcus"], eff: -4 },
        { d: "2027-04-08", k: "testimony", w: "vega", t: "Testify at Senate Health", why: "A second hearing on the record, with a pharma customer beside us.", team: ["nadia", "helen"], eff: -2 }] },
    traiga: {
      past: [["2026-11-02", "call", ["nadia"], "dir", "Call with the sandbox office before we apply", "The office suggested a narrow first pilot."]],
      next: [{ d: "2027-01-15", k: "visit", w: "dir", t: "Walk the sandbox office through the Austin lab pilot", why: "A pilot the office has seen is easier to admit.", team: ["sam", "nadia"], eff: 4 },
        { d: "2027-02-01", k: "comment", w: "dir", t: "File our sandbox application", why: "The deadline.", team: ["nadia", "priya"], plan: true, eff: 10 }] },
    sb6: {
      past: [["2026-10-12", "comment", ["sam"], "puct", "Commented on the draft grid rules through our landlord", "The rules kept a curtailment duty above 75 MW."],
        ["2026-11-30", "meeting", ["sam"], "harlan", "Briefed Judge Harlan on our power use", "Judge Harlan will raise curtailment with the commission."]],
      next: [{ d: "2027-01-28", k: "meeting", w: "puct", t: "Meet commission staff on credit for off-peak computing", why: "Credit for work that can shift would shrink our curtailment duty.", team: ["sam"], eff: -3 },
        { d: "2027-03-01", k: "event", w: "puct", t: "Public comment at the commission’s open meeting on final rules", why: "", team: ["sam"], eff: -1 }] },
    txwater: {
      past: [["2026-11-30", "meeting", ["sam"], "harlan", "Judge Harlan raised the water vote", "He asked for our cooling plan in writing."]],
      next: [{ d: "2027-01-19", k: "meeting", w: "barrett", t: "Meet Rep. Barrett through Judge Harlan", why: "The incoming committee chair decides whether the bill gets a hearing. Closed-loop cooling is our answer to his water concerns.", team: ["sam", "nadia"], eff: -4 },
        { d: "2027-01-26", k: "letter", w: "harlan", t: "Send Judge Harlan the closed-loop cooling plan", why: "He asked for it, and he’s our way to Rep. Barrett.", team: ["sam"], eff: -2 },
        { d: "2027-03-15", k: "testimony", w: "barrett", t: "Testify at the committee hearing", why: "", team: ["sam", "nadia"], eff: -3 }] },
    maload: {
      past: [["2025-05-14", "testimony", ["nadia"], null, "Testified on Sen. Delgado’s first large-load bill", "That bill died when formal sessions ended in July 2026."],
        ["2026-11-21", "meeting", ["marcus"], "healey", "Met Rep. Healey", "He supports our grant but hasn’t taken a side on the bill."],
        ["2026-12-01", "meeting", ["nadia"], "delgado", "First meeting with Sen. Delgado, arranged by Harbor Street Strategies", "Sen. Delgado wouldn’t move on the 20 MW threshold."],
        ["2026-12-04", "coalition", ["marcus", "nadia"], "cbc", "Commonwealth Bioscience Council board", "The council will oppose the bill as written."]],
      next: [{ d: "2027-01-08", k: "meeting", w: "healey", t: "Breakfast with Rep. Healey", why: "A House member from the town most affected, asking for a 50 MW threshold.", team: ["marcus"], plan: true, eff: -2 },
        { d: "2027-01-14", k: "coalition", w: "cbc", t: "Ask the council to lead coalition testimony", why: "Forty companies speaking together carry more than Corvane alone.", team: ["marcus", "nadia"], plan: true, eff: -4 },
        { d: "2027-05-12", k: "testimony", w: "delgado", t: "Testify at the energy committee hearing", why: "", team: ["nadia", "sam"], eff: -3 }] },
    malabs: {
      past: [["2026-06-11", "event", ["helen"], null, "Attended the public health committee hearing on AI in labs", ""],
        ["2026-11-25", "letter", ["helen"], null, "Sent comments on the sponsor’s draft text", "No reply yet."]],
      next: [{ d: "2027-01-13", k: "meeting", w: "liu", t: "Introductory meeting with Rep. Liu", why: "The incoming chair is a former biotech patent lawyer and may write the bill with us. Helen met her in 2024.", team: ["helen", "nadia"], eff: -5 },
        { d: "2027-01-14", k: "coalition", w: "cbc", t: "Raise the lab bill at the council’s board meeting", why: "", team: ["marcus"], plan: true, eff: -1 }] },
    mlsc: {
      past: [["2026-10-15", "letter", ["sam"], null, "Submitted our $8M application", ""],
        ["2026-12-02", "visit", ["sam", "marcus"], null, "Hosted Life Sciences Center staff at North Calder", "Staff asked how the moratorium would affect the timeline."]],
      next: [{ d: "2027-01-08", k: "meeting", w: "healey", t: "Ask Rep. Healey to back the grant", why: "He supported the application in October.", team: ["marcus"], plan: true, eff: 3 },
        { d: "2027-02-20", k: "letter", w: null, t: "Send the center a plan for the wet lab if phase 2 pauses", why: "The center’s question in December; an answer before the March board vote.", team: ["sam"], eff: 5 }] },
    raise: {
      past: [["2025-05-20", "letter", ["nadia"], null, "Comment letter through the Frontier Science Alliance", "Signed with amendments that narrowed who counts as a large developer."]],
      next: [{ d: "2027-01-20", k: "call", w: null, t: "Call with both model providers’ policy teams on incident reports", why: "Agree how incidents involving our use are reported before the first ones are due.", team: ["priya"] }] },
    ilgipa: {
      past: [],
      next: [{ d: "2027-01-15", k: "meeting", w: null, t: "Meet the sponsor’s staff before Senate Judiciary", why: "No one at Corvane has engaged on this bill. A consent rule for data already collected would cost us most.", team: ["priya", "nadia"], eff: -4 },
        { d: "2027-02-01", k: "coalition", w: null, t: "Line up our two Chicago health-system partners", why: "Hospitals speaking for research use carry weight in Springfield.", team: ["helen"], eff: -2 }] },
    moratorium: {
      past: [["2026-07-08", "event", ["sam"], "selectboard", "Presented the road plan to the Select Board", "22 people came, mostly with questions about truck traffic."],
        ["2026-08-14", "visit", ["marcus", "sam"], "okafor", "Rep. Okafor toured the site and spoke at the groundbreaking", ""],
        ["2026-10-05", "letter", ["sam"], "scb", "Second meeting request to Save Calder Brook", "Turned down, as the first was."],
        ["2026-10-21", "testimony", ["sam"], null, "Spoke at the Planning Board’s substation hearing", "120 people came; the hearing ran past midnight."],
        ["2026-11-18", "meeting", ["sam"], "selectboard", "Select Board meeting in the school gym", "About 310 people; residents called for a moratorium."],
        ["2026-12-03", "call", ["marcus"], "okafor", "Call with Rep. Okafor", "He is staying neutral for now."]],
      next: [{ d: "2026-12-15", k: "call", w: "okafor", t: "Call with Rep. Okafor’s district director", why: "A public word on jobs from the town’s congressman before January 26.", team: ["marcus"], plan: true, eff: -3 },
        { d: "2026-12-16", k: "visit", w: "dubois", t: "Offer Paul Dubois a site walk with our water engineer", why: "His seat likely tips the Select Board against us; he hasn’t seen the water plan.", team: ["sam"], eff: -4 },
        { d: "2027-01-12", k: "testimony", w: "selectboard", t: "Speak at the Planning Board’s vote", why: "The moratorium’s odds depend most on this recommendation.", team: ["sam"], eff: -6 },
        { d: "2027-01-20", k: "event", w: "scb", t: "Community open house, offering an independent water study", why: "Save Calder Brook has turned down meetings, but helping choose who runs the study answers its main demand.", team: ["sam", "helen"], plan: true, eff: -5 },
        { d: "2027-01-26", k: "event", w: "selectboard", t: "Special Town Meeting", why: "Article 4 needs two-thirds of voters present.", team: ["sam", "marcus"], eff: -2 }] },
    wetlands: {
      past: [["2026-09-10", "meeting", ["sam"], null, "Conservation commission permit hearing", "Permit issued."],
        ["2026-12-03", "visit", ["sam"], null, "Walked state inspectors through the site", "Inspectors asked for our stormwater plan."]],
      next: [{ d: "2027-01-20", k: "event", w: "scb", t: "Offer the water study at the open house", why: "The appeal rests on water; a study the group helps choose could settle it.", team: ["sam"], plan: true, eff: -3 },
        { d: "2027-02-01", k: "letter", w: null, t: "Answer the appeal with our stormwater plan", why: "The inspectors’ request.", team: ["priya", "sam"], eff: -4 }] },
    cambridge: {
      past: [["2023-05-01", "letter", ["helen"], "cambio", "Biosafety permit for the Kendall Square lab", ""],
        ["2026-09-15", "event", ["helen"], "cambio", "Attended the committee’s first discussion of AI-directed experiments", ""],
        ["2026-11-10", "meeting", ["helen"], "cambio", "Met the committee chair on the draft", "The chair is open to approving families of protocols."]],
      next: [{ d: "2027-01-06", k: "visit", w: "cambio", t: "Invite the committee to watch a run at Kendall Square", why: "Seeing a person sign off on each new protocol family shows the amendment can be lighter.", team: ["helen"], eff: -2 },
        { d: "2027-01-20", k: "testimony", w: "cambio", t: "Speak at the public hearing", why: "", team: ["helen"], plan: true, eff: -4 }] },
    abatement: {
      past: [["2026-10-01", "letter", ["sam"], null, "Requested the tax break", ""],
        ["2026-11-30", "meeting", ["sam"], "harlan", "Briefed Judge Harlan", "He backs the tax break but worries about the water vote."]],
      next: [{ d: "2027-01-26", k: "letter", w: "harlan", t: "Send Judge Harlan the closed-loop cooling plan", why: "It answers his worry before the commissioners vote.", team: ["sam"], eff: 3 },
        { d: "2027-02-08", k: "testimony", w: "harlan", t: "Speak at the commissioners’ vote", why: "", team: ["sam"], plan: true, eff: 2 }] }
  };

  var ASKS = [
    { k: "MA", q: "What happens to our 2028 capacity if the North Calder moratorium passes?" },
    { k: "MA", q: "Which offices should we meet before the Planning Board vote on January 12?" },
    { k: "MA", q: "How would a 20 MW threshold in the large-load bill affect phase 2?" },
    { k: "US", q: "How would the biodesign screening bill change if it rides on the defense authorization?" },
    { k: "US", q: "What would it take to get Sen. Whitford to back a preemption compromise?" },
    { k: "US", q: "Which customers abroad would the export rule hit first?" },
    { k: "TX", q: "Should we move the expansion to Texas now rather than wait for the North Calder vote?" },
    { k: "TX", q: "How would a groundwater cap in Pell County change our cooling plan?" },
    { k: "CA", q: "Could Sen. Rao’s committee pass the biodesign audits bill this year?" },
    { k: "CA", q: "What would yearly audits cost us for each California customer?" },
    { k: "NY", q: "What will the RAISE Act change in our model provider contracts?" },
    { k: "IL", q: "Which partner data would we lose under the Illinois genetic data bill?" }
  ];

  return { ASSETS: ASSETS, M: M, TEAM: TEAM, COLLAB: COLLAB, PEOPLE: PEOPLE, STATEMENTS: STATEMENTS, INCOMING: INCOMING, GROUND: GROUND,
    TURNOUT: TURNOUT, PETITION: PETITION, PETITION_PROJ: PETITION_PROJ, PETITION_GOAL: PETITION_GOAL, CAL: CAL, CALROW: CALROW, ASKS: ASKS, history: history, PLACES: PLACES, HOT: HOT, GEO_NAME: GEO_NAME, ENG: ENG, VOTES: VOTES };
})();
