/* The work behind Penumbra's decisions, shared across pages (work.js draws it). A decision that shows on more than one
   page is one task here, under one id, so its steps read the same wherever you open it: the Khor Fakkan booking and the
   war-risk cover sit in the daily brief and in the agents' queue; the bridge-buy in the brief. Each page adds its own
   kicker and its own call (Assign, Approve, Sign off, Send to workflows). A link step's `from` starting with ":" is added to
   the page's own, so the page it opens can say where you came from. */
(function () {
  var T = {};
  /* what the information and forecasting agents are surfacing, per question: Totality's chance, its weekly trend, and
     the latest findings with their effect on the chance (+ raises it, − lowers it) */
  var I = window.WorkIntel = {
    hormuz: { label: "Chance the Strait of Hormuz closes for a week or more in the next 30 days", now: 27, delta: "+3% overnight",
      series: [9, 10, 10, 12, 13, 15, 14, 17, 19, 21, 22, 24],
      signals: [["War-risk notices", "Two brokers are circulating a draft that would list the whole strait from Thursday.", "04:55", "+2%"],
        ["Strait traffic", "31 transits since midnight, 6 fewer than a usual night.", "05:40", "+1%"],
        ["Diplomatic wire", "The Muscat talks ended without a date for a second round.", "03:10", "+1%"],
        ["Port agents’ inboxes", "Khor Fakkan is 70% booked for the week; Jebel Ali lost two Thursday calls.", "02:30", ""],
        ["Freight and fuel", "Fujairah bunker rose 3.1% overnight, the most since August.", "01:15", ""],
        ["Resin suppliers", "No force majeure notice yet from Jubail or Mesaieed.", "00:40", "−1%"]],
      flip: "Underwriters dropping the draft listing, or a date for a second round of talks, would pull the chance back toward 20%." },
    sanctions: { label: "Chance of new US sanctions on Iranian petrochemicals by December 6", now: 41, delta: "+3% this week",
      series: [19, 20, 22, 21, 24, 26, 27, 30, 33, 35, 36, 38],
      signals: [["Sanctions lists", "OFAC named four more Iran-linked shipping firms on Monday.", "Oct 5", "+2%"],
        ["Hill tracker", "The Senate bill has 34 co-sponsors, up from 29 last week.", "Oct 6", "+2%"],
        ["Diplomatic wire", "European partners asked for a longer wind-down in any new package.", "Oct 6", "−1%"],
        ["Freight and fuel", "Brent is up 4% since the September 29 talks collapse.", "Oct 7", ""]],
      flip: "The bill clearing the Banking Committee would push the chance past 50%; talks restarting would pull it under 30%." },
    gebze: { label: "Chance of a strike at the Gebze plant after the October 20 union vote", now: 16, delta: "No change",
      series: [8, 9, 9, 10, 12, 12, 13, 14, 15, 16, 16, 16],
      signals: [["Union channels", "The metalworkers’ union confirmed its strike vote for October 20.", "Oct 5", "+1%"],
        ["Local press", "Two Kocaeli plants settled last week at 9%, close to our offer.", "Oct 6", "−1%"],
        ["Labour relations", "Shop stewards asked for the overtime rota in writing.", "Oct 6", ""]],
      flip: "An offer at the 9% settled nearby would likely take the strike off the table." },
    redsea: { label: "Chance the Red Sea is shut to commercial traffic in the next 30 days", now: 31, delta: "−1% overnight",
      series: [24, 25, 27, 26, 28, 30, 31, 33, 32, 32, 31, 32],
      signals: [["Red Sea transits", "Bab el-Mandeb transits are steady at 21 a day.", "05:10", "−1%"], ["Houthi statements", "No claimed attacks in 9 days.", "Oct 5", "−1%"]],
      flip: "A claimed attack on a merchant ship would push the chance past 40%." },
    feeders: { label: "Chance our ME4 feeders are hit by sanctions in the next 60 days", now: 15, delta: "+2% this week",
      series: [8, 8, 9, 9, 10, 11, 11, 12, 13, 13, 13, 13],
      signals: [["Vessel registry", "Two ME4 feeders share a manager with named tankers.", "Oct 5", "+2%"], ["Sanctions lists", "No new designations touching our feeders this week.", "Oct 6", ""]],
      flip: "A designation of the shared manager would make swapping the feeders urgent." }
  };
  function intel(k, now) { var x = Object.assign({}, I[k]); if (now != null) x.now = now; return x; }
  T["resin-bridge"] = function () { return {
    id: "resin-bridge",
    title: "Bridge-buy 7,000 t of resin from Singapore",
    text: "Both plants run on resin shipped from inside the strait. Singapore resin would land before their stock runs out.",
    figs: [["Order now", "{vol}"], ["Costs", "$0.84M"], ["Protects", "$11.7M"], ["Decide by", "Fri Oct 9"]],
    intel: intel("hormuz"), signals: [["Supplier scout", "AP-340 from Izmir matches our drum spec on paper; trials start on Cell 4 today.", "08:23", ""]],
    flip: "If Jubail confirms November loadings, 4,000 t now would be enough and the last 3,000 t could wait.",
    steps: [
      { kind: "set", title: "Set the order", fields: [
        { k: "vol", label: "Volume now", opts: ["4,000 t", "5,500 t", "7,000 t"], pick: 2, note: "4,000 t covers both plants to October 20; 7,000 t covers November too." },
        { k: "price", label: "Price ceiling", opts: ["$1,215 a tonne", "$1,240 a tonne", "$1,260 a tonne"], pick: 0 },
        { k: "split", label: "Split, Gebze to Pune", opts: ["50 / 50", "60 / 40", "70 / 30"], pick: 1 }] },
      { kind: "research", need: true, agent: "Resin buyer", title: "Check Singapore is still the best bridge",
        follow: [["What if the strait stays open?", "Then we’d hold about 3,000 t more resin than we need through November, worth roughly $0.4M in carrying cost. It isn’t wasted: Gebze would draw it down by January."],
          ["Can Pune take a bigger share?", "Up to 45%. Pune’s silos are smaller, and its stock runs out four days after Gebze’s, so it needs less of the first lot."]], q: "Is Singapore’s offer still the best way to cover Gebze and Pune, or has anything closer turned up?",
        result: "Singapore’s offer stands: 4,000 t by October 20 at $1,215 a tonne. The supplier scout has also found AP-340 from Izmir, two days by truck from Gebze; it’s on trial on Cell 4 this morning, as a second source rather than a replacement." },
      { kind: "link", title: "Watch the AP-340 trial", note: "The trial and the Izmir talks are live on Agents at Work.", href: "agents.html#work", from: ":bridge", go: "Open Agents at Work" },
      { kind: "doc", need: true, agent: "Contract assistant", title: "Review the purchase order", note: "Singapore’s purchase order, with the contract assistant’s marks.", fix: "Ask for five free days",
        lines: [["ok", "4,000 t by October 20 and 3,000 t in November, split between Gebze and Pune"], ["ok", "$1,215 a tonne, delivered"], ["flag", "Demurrage at Gebze billed to the buyer from day 2", "ok", "Demurrage from day 6, then shared equally"]],
        after: "The supplier agreed to five free days, then shares demurrage." },
      { kind: "approval", need: true, title: "Check Aylin can sign by Friday", to: "Aylin Demir, VP Procurement", first: "Aylin",
        msg: "Aylin, I’d like to assign the Singapore bridge-buy to you: {vol} now, up to {price}, split {split} between Gebze and Pune, with five free days on demurrage. Can you sign by Friday?",
        reply: "Yes. I’ll sign on Thursday so Elif has the delivery dates for her line plan." },
      { kind: "link", title: "See Elif’s part", note: "The bridge-buy sets Gebze’s line plan for the next three weeks.", href: "team.html?directive=bridge", from: ":bridge", go: "Open workflows" }
    ] }; };

  T["kf-book"] = function () { return {
    id: "kf-book",
    title: "Divert four Jebel Ali sailings to Khor Fakkan",
    text: "Khor Fakkan is outside the strait, 140 km by road from the Dubai DC. The booking agent is holding four slots on option until Thursday’s cutoff.",
    figs: [["Booking", "{slots}"], ["Costs", "$0.90M"], ["Protects", "$7.6M"], ["Booking closes", "Thu 14:00"]],
    intel: intel("hormuz"), signals: [["Port agents’ inboxes", "Two carriers cancelled Thursday calls at Jebel Ali; Khor Fakkan is 70% booked.", "07:05", "+1%"]],
    flip: "If the chance fell under 15% before Thursday, booking two slots would be enough.",
    steps: [
      { kind: "set", title: "Set the bookings", fields: [
        { k: "slots", label: "Slots to book", opts: ["2 slots", "3 slots", "4 slots"], pick: 2, note: "Each slot carries one diverted sailing; cancelling one later costs $1,600." },
        { k: "trucks", label: "Trucks a day to the Dubai DC", opts: ["100 boxes", "140 boxes", "180 boxes"], pick: 1 }] },
      { kind: "research", need: true, agent: "Booking agent", title: "Check the slots are still held", q: "Are all four Khor Fakkan slots still ours, and what would cancelling later cost?",
        result: "All four are held until Thursday at 14:00, and Khor Fakkan is 70% booked. Cancelling a slot later costs $1,600, so $6,400 for all four.",
        follow: [["Could we get a fifth slot?", "Not this week. The port offered a fifth for next Tuesday at the same rate, which I can hold on option."],
          ["What does trucking add per box?", "$310 a box for the 140 km to the Dubai DC, already in the $0.90M."]] },
      { kind: "check", need: true, title: "Check the port team can take the boxes", to: "Farah Saleh, port operations, UAE", first: "Farah", ms: 3200,
        msg: "Farah, if we book {slots} at Khor Fakkan today, can your team clear the boxes and truck {trucks} a day to the Dubai DC through the weekend?",
        reply: "Yes, if Joel gets help with the customs filings. Rashid can shadow him from Wednesday, and Sanjay has trucks for 140 boxes a day." },
      { kind: "email", need: true, agent: "Booking agent", title: "Confirm the bookings with the carriers", to: "Booking desks, MSC and Hapag-Lloyd", subject: "Halvorsen: confirming four Khor Fakkan slots",
        body: "Hello,\n\nPlease confirm {slots} of the four Khor Fakkan slots you are holding for Halvorsen (our references KF-1041 to KF-1044) as firm bookings for this week’s sailings, in place of the Jebel Ali calls.\n\nOur port team, led by Farah Saleh, will send the box lists by 18:00 today.\n\nThank you,\nHalvorsen Group logistics",
        variants: { Shorter: "Please firm up the four Khor Fakkan slots held for Halvorsen (KF-1041 to KF-1044) in place of this week’s Jebel Ali calls. Box lists from Farah Saleh by 18:00. Halvorsen Group logistics",
          "Ask about cancellation": "Hello,\n\nPlease confirm the four Khor Fakkan slots you are holding for Halvorsen (KF-1041 to KF-1044) as firm bookings for this week’s sailings, in place of the Jebel Ali calls.\n\nIf the strait stays open, could we release two of them by Monday at the option rate rather than the full cancellation fee?\n\nThank you,\nHalvorsen Group logistics" } },
      { kind: "link", title: "See the port team’s plan", note: "The diversion shapes Farah’s week: the customs filings, the night gate shift, and the trucking.", href: "team.html?directive=divert", from: ":divert", go: "Open workflows" }
    ] }; };

  T["war-cover"] = function () { return {
    id: "war-cover",
    title: "Bind war-risk cover and hedge fourth-quarter bunker",
    text: "Underwriters have tripled Gulf war-risk rates since August. If the whole strait is listed on Thursday, today’s quote is gone.",
    figs: [["Cover", "{period}"], ["Costs", "$1.36M"], ["Protects", "$5.7M"], ["Quote expires", "Wed Oct 7"]],
    intel: intel("hormuz"), signals: [["War-risk notices", "Lloyd’s market rates for Gulf calls tripled since August; today’s quote holds until 17:00.", "06:10", "+1%"]],
    flip: "If underwriters drop the draft listing on Thursday, binding today would have cost about $0.3M more than waiting.",
    steps: [
      { kind: "set", title: "Set the cover", fields: [
        { k: "period", label: "Cover period", opts: ["To December 7", "To January 7", "To March 7"], pick: 1 },
        { k: "hedge", label: "Bunker hedge", opts: ["None", "Half of Q4 fuel", "All of Q4 fuel"], pick: 2, note: "Fujairah fuel oil is $612 a tonne today." }] },
      { kind: "doc", need: true, agent: "Cover broker", title: "Review the underwriter’s binder", note: "The binder, with the contract assistant’s marks.", fix: "Ask for 14 days’ notice", ms: 3000,
        lines: [["ok", "Hull and cargo on our Gulf calls, October 8 to January 7"], ["ok", "$1.36M, with the fourth-quarter bunker hedge"], ["flag", "The underwriter may cancel on 7 days’ notice once the area is listed", "ok", "Cancellation on 14 days’ notice, with a pro-rata refund"]],
        after: "The broker got 14 days’ notice and a pro-rata refund." },
      { kind: "research", need: false, agent: "Freight and fuel", title: "Check today’s bunker price", q: "Is today’s Fujairah price a good place to hedge the fourth quarter?",
        result: "Fujairah fuel oil is $612 a tonne, $18 under its 30-day average, and the forward curve prices the fourth quarter at $631.",
        follow: [["What did fuel do in the 2019 tanker attacks?", "It rose 14% in the week after, then gave most of it back within a month."]] },
      { kind: "approval", need: true, title: "Ask Treasury to bind it today", to: "Hanne Sørli, Group Treasurer", first: "Hanne", ms: 3200,
        msg: "Hanne, the cover broker has today’s war-risk quote on our Gulf calls, cover {period}, with a hedge on {hedge}. Can you bind it today, before Thursday’s possible listing?",
        reply: "Binding at 15:00, with the hedge placed at the same time. I’ll copy Farah on which calls the cover names." },
      { kind: "link", title: "Ask what a listing would cost", note: "The Totality engine can price a Thursday listing against the cover.", href: "ask.html?q=" + encodeURIComponent("What would a listing of the whole strait on Thursday cost us?"), from: ":cover", go: "Ask the Totality engine" }
    ] }; };

  /* the options memo's four responses: each is sent to workflows once its groundwork is done */
  T["memo-resin"] = function () { return {
    id: "memo-resin", title: "Re-source Resin",
    text: "Qualify two Singapore grades and one Korean grade at Gebze, and move 40% of its volume off the Gulf by December.",
    intel: intel("sanctions"), signals: [["Supplier scout", "AP-340 from Izmir is on trial on Cell 4 and could be qualified this week.", "Oct 6", ""]],
    steps: [
      { kind: "set", title: "Set the target", fields: [
        { k: "share", label: "Share off the Gulf", opts: ["25%", "40%", "60%"], pick: 1, note: "Every 10% off the Gulf adds about $0.5M a year at today’s prices." },
        { k: "by", label: "By", opts: ["November", "December", "January"], pick: 1 }] },
      { kind: "research", need: true, agent: "Supplier scout", title: "Find the fastest grades to qualify", q: "Which non-Gulf grades could Gebze qualify fastest?",
        result: "AP-340 from Izmir is on trial on Cell 4 today and could be qualified this week. Singapore’s two grades and Korea’s one need about six weeks of line trials each." },
      { kind: "link", title: "Watch the AP-340 trial", note: "The trial, and the talks with its maker, are live on Agents at Work.", href: "agents.html#work", from: ":resin", go: "Open Agents at Work" },
      { kind: "check", label: "Legal", need: true, title: "Check we can trim the Gulf allocation", to: "General Counsel’s office", first: "Legal", ms: 3000,
        msg: "Can we cut our Jubail resin allocation by {share} without breaching the frame contract?",
        reply: "Yes, with 90 days’ notice under clause 8.3. Send it by October 15 for the cut to take effect in January." },
      { kind: "email", need: true, agent: "Procurement desk", title: "Brief procurement", to: "Aylin Demir, VP Procurement", subject: "Option 1: qualifying non-Gulf resin at Gebze",
        body: "Aylin,\n\nThe CEO’s options memo recommends we qualify two Singapore grades and one Korean grade at Gebze and move {share} of its resin off the Gulf by {by}. AP-340 from Izmir is already on trial on Cell 4. Legal confirms we can cut the Jubail allocation with notice by October 15.\n\nCould your team order samples this week? Workflows will carry the tasks.\n\nThanks",
        variants: { Shorter: "Aylin, the options memo recommends qualifying Singapore and Korean resin at Gebze and moving {share} off the Gulf by {by}. Could you order samples this week? Jubail notice is due by October 15. Thanks" } },
      { kind: "link", title: "See the bridge-buy in workflows", note: "This builds on Tuesday’s Singapore bridge-buy in Elif’s plan.", href: "team.html?directive=bridge", from: ":resin", go: "Open workflows" }
    ] }; };
  T["memo-engage"] = function () { return {
    id: "memo-engage", title: "Secure the Banks",
    intel: intel("sanctions"),
    text: "Pre-clear payment routes with two banks, open a second settlement account for Gebze, and ask Treasury for wind-down guidance.",
    steps: [
      { kind: "research", need: true, agent: "Supplier risk monitor", title: "Find payments that touch exposed banks", q: "Which of Gebze’s payments last quarter cleared through banks on the draft bill’s list?",
        result: "Eleven payments, $14.2M in all, cleared through two Gulf banks named in the draft bill. Nine were to resin suppliers, two to a freight forwarder." },
      { kind: "approval", need: true, title: "Ask Treasury to pre-clear routes", to: "Hanne Sørli, Group Treasurer", first: "Hanne", ms: 3000,
        msg: "Hanne, the options memo recommends pre-clearing payment routes with two banks and opening a second settlement account for Gebze. Eleven payments last quarter went through banks named in the draft bill. Could you start this week?",
        reply: "Yes. I’ll talk to our two European relationship banks tomorrow; a second account takes about ten days." },
      { kind: "email", need: false, agent: "Contract assistant", title: "Draft the trade association letter", to: "Policy committee, the appliance makers’ association", subject: "Request for a longer wind-down period",
        body: "Dear colleagues,\n\nIf the sanctions bill passes as drafted, members would have 30 days to unwind payments through named banks. We propose the association ask Treasury for 180 days, in line with past wind-downs, and would be glad to share our figures.\n\nKind regards,\nHalvorsen Group" }
    ] }; };
  T["memo-tighten"] = function () { return {
    id: "memo-tighten", title: "Vet Our Partners",
    intel: intel("sanctions"),
    text: "Re-screen MENA partners, have the Dubai traders certify end use, and swap two exposed feeders.",
    steps: [
      { kind: "research", need: true, agent: "Supplier risk monitor", title: "Re-screen our MENA partners", q: "Do any of our MENA partners have owners or managers linked to designated parties?",
        result: "Three of 46 need a closer look: two Dubai traders share a director with a designated shipping firm, and one feeder operator manages two named tankers." },
      { kind: "email", need: true, agent: "Contract assistant", title: "Ask the Dubai traders to certify end use", to: "The three Dubai traders", subject: "End-use certification",
        body: "Dear partners,\n\nAs part of our sanctions review, we ask every trader we work with to certify the end use of Halvorsen goods by October 23. The form is attached. We’ll pause orders with anyone who can’t certify.\n\nKind regards,\nHalvorsen Group compliance" },
      { kind: "link", title: "See the feeder swap", note: "Swapping the two feeders lands on the port team’s plan in workflows.", href: "team.html?directive=divert", from: ":vet", go: "Open workflows" }
    ] }; };
  T["memo-watch"] = function () { return {
    id: "memo-watch", title: "Stay Ready",
    intel: intel("sanctions"),
    text: "Change nothing yet. Watch four signposts each week and keep exit letters drafted.",
    steps: [
      { kind: "link", need: false, title: "Set alerts on the signposts", note: "Each signpost in this memo has a bell; switch on the ones the risk office should watch.", href: "#signs", go: "Go to the signposts" },
      { kind: "doc", need: true, agent: "Contract assistant", title: "Keep the exit letters ready", note: "Draft exit letters to the partners we’d drop if sanctions widen.", fix: "Mark them ready",
        lines: [["ok", "Letter to the two Dubai traders: pause orders pending certification"], ["ok", "Letter to the feeder operator: move our boxes to another service"], ["flag", "No letter yet to the Jubail producer", "ok", "Letter to the Jubail producer: notice under clause 8.3"]],
        after: "Three letters drafted and filed with Legal; none sent." }
    ] }; };

  window.WorkTasks = function (id) {
    return T[id]();
  };
})();
