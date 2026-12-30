# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Decision Model UI v2 is a clickable mockup for **Penumbra** (renamed 2026-10-16; earlier the company was ByNine and,
until 2026-10-13, Daybreak), a geopolitical decision model. Its forecasting model is the **Totality engine**.
The demo client is Halvorsen Group, a fictional Fortune 500 appliance maker, facing a
Strait of Hormuz closure. It is plain static HTML/CSS/JS: no framework, no build step and
no tests. To preview, open `index.html` in a browser; there's no server.

## Architecture

- Pages: `index.html` (landing), `briefing.html` (daily brief), `memo.html` ("sample memo"), `team.html` ("workflows" in the nav; team workflows for middle
  managers), `agents.html` (Penumbra steering a team's agents) and `ask.html` (chat). `wargame.html` is only a
  redirect to `team.html`; the wargame it used to hold was replaced.
- Product pages (`t-night`, defined in `app.css`) share the landing's structure, but each page has its own small
  palette taken from its sky (the user found a tour-wide five-hue scheme incoherent and not very informative,
  2026-10-16): `--accent` (controls, selection, the lit answer, anything good: protected money, done, healthy),
  `--good` (a paler accent for good beside the accent), `--alert` (money at risk, losses, overload, late),
  `--alert-2` (softer warnings); alerts sit next to the sky's hue rather than opposite it (the user found
  orange-on-blue and red-on-green harsh), and moonlight for everything else ("yours", e.g. your plan in a chart, is plain
  white). Brief `sky-warm`: amber / pale gold / coral. Memo `sky-green` (green nebula, green-black ground): mint / pale mint / honey-gold pastel (a warm gold: a greener gold read as chartreuse against the green sky). Workflows
  `sky-plum` (until 2026-11-11; now house style): violet / lilac / red-rose. Workbench (the defaults): blue / pale cyan / orchid. Ask
  `sky-violet`: periwinkle / pale periwinkle / pink. The older names the page rules use (`--blue`, `--teal`,
  `--rose`, `--gold`, `--violet`, `--ember`, `--safe`, `--loss` ...) are aliases redefined on `.t-night`, and tints
  are `color-mix()` of the tokens, so a page's palette is four values on its `sky-*` class. bench.js sets SVG colors
  through `style` (attributes can't read var()).
  Ground: deep blue-black (`#070a14`) under a nebula haze and stars (`space.js`), dark glass cards (`--card`,
  70% over a blur so the haze shows softly through), moonlight type with `--moon-3` a step lighter than the
  landing's so labels hold 4.5:1 over bright haze, solid hairlines, no pins, tilts, cargo tags or dashes. Maps:
  the workbench's is navy sea `#122042`, slate land `#3a4763` with `#56658a` coasts, labels in moonlight on navy
  halos; the brief's is a warm paper chart as on the Daybreak brief (parchment sea `#dccdb8`, sand land `#c9ae8c`, ink
  labels, dimmed a step at the user's request, deeper loss and safe shades scoped to `.map__svg`). The user found black-on-gray maps unreadable. `.instrument` is only for code, a step darker than the panels.
  Card states (audit 2026-10-16): off, unselected or muted cards keep the dark `--card` glass and dim their text
  (`> * { opacity: 0.6 }`); never a white film (`rgba(236,238,242,.05)`) or a faded whole card, which the haze turns
  milky. Selection is an accent tint (`--card-on`), hover `--card-hover`. Notes that sit on the sky (`.section__note`)
  carry a dark halo; small analytic type goes in glass.
- `assets/css/base.css` holds shared tokens (the Penumbra palette; the old dawn names such as `--dawn`, `--ember`,
  `--paper` are aliases onto it) and components, including the logo mark (`.logo`); `app.css` the product-page
  chrome, and `landing.css`, `brief.css`, `memo.css`, `team.css`, `bench.css` and `ask.css` are per page.
- `assets/js/model.js` is the single source of truth for every loss figure. The
  ask page and workbench run it live. The brief's numbers are static but were computed from
  it, so if you change `BASE`, recompute and update `briefing.html`. Money is in $M.
- `assets/js/space.js` draws the product pages' sky (`Space.stars()`): a nebula haze (`.haze`: the landing's
  domain-warped fractal noise with dark dust lanes, painted once at 200px wide, stretched to 110vw x 150vh and
  blurred; it slides up a third of a screen over the page's scroll) under a starfield that twinkles and drifts
  slightly (~15fps, paused when hidden). Both still under reduced motion. Each page has its own sky in `SKIES`
  (seed, color ramp, peak opacity, gamma), every one rendered against stand-in cards before it was chosen: the brief
  warm amber-orange (first light; gamma 1.35 so only dense cores glow, since thin orange reads brown), the memo green, workflows violet with red running through it (`sky-plum`: plum-black ground), the workbench blue and cyan, ask violet and blue and the
  quietest. Only the sky changes per page; the data colors mean the same thing everywhere. The brief's body also
  has `sky-warm`: warm-black ground and neutral glass. It replaced the dawn site's drifting clouds (`sky.js`).
- `briefing.html` + `assets/css/brief.css` + `assets/js/brief.js`, the daily brief for the COO (Tue Oct 6, 06:00 GST), in the
  house style (body `app house brief-page`; no sky). Redesigned from the ground up on 2026-11-07 to reflect how the platform
  grew (a decision-lab version with plan switches, a port chooser, and a what-if chance chooser was tried the same day and
  replaced; the user found its content and buttons out of step with the rest of the platform). It must stay skimmable for
  someone with a few minutes. Head: an assertion headline ("Lock In Three Hormuz Protections This Week") and a lede. Your
  questions (the agents page's four: Hormuz 27% +3 pts overnight, Red Sea 31%, Gebze strike 16%, feeder sanctions 15%, with
  next deadlines; keep in sync with agents.js `QUERIES`), the lead lifted, the others faded to 55% and linking to their pages.
  1 Bottom Line, one white card: a lead paragraph and three key judgments with confidence pills, beside a cream panel with the
  chance with "+3 pts overnight" in a soft red pill outlined in red beside it (the user asked for the outline) and a 90-day chart with the turning points labelled (an estimative scale, a row
  of change pills, and an error bar on the chart were each removed at the user's request); beneath, the loss if we do nothing
  (causes on one bar that sweeps in whole; each color growing on its own was undone) against the loss with the three
  decisions and net of their cost. 2 Waiting for You (an amber count, as on the agents page; red until 2026-11-12): the week's deadlines (small circles on a hairline;
  pill-shaped marks were rejected), then the three decisions with just two buttons: Assign (red; turns ink, says who it's
  assigned to, and marks its day; the war-risk decision's reads Approve) and Details (drops open what happens, if we wait, who's affected, and "See the team's
  part", a plain link so nav.js slides to team.html?directive=); then "Decisions Made Overnight", your agents' small reversible steps, each worded as still under way ("Holding four Khor Fakkan slots", "Checking resin suppliers": the user's call, so switching one off reads as stopping it), with
  rounded-square initials and rows that shade on hover; each row carries a red switch that keeps or undoes the step (a strike draws itself
  through the whole summary and fades when it's switched back on); selecting the rest of the line drops its details open (what, when, why,
  cost, how to reverse, and "Next time", a small cream track choosing "Act on its own" or "Ask me first" for that agent).
  Configure and Undo buttons down every row were replaced on 2026-11-13 (the user dislikes the same button stacked down a list). States, including each step's next-time choice, persist in localStorage (`daybreak.brief`). 3 What's Caught in the Crossfire: the
  map (report colors; the Hormuz danger zone a shaded circle with a solid ring, both pulsing paler to deeper red; hatching, a
  dashed ring, and no ring were tried) rides sticky beside "How Long We Can Run" (days of stock against one pale red window behind
  every row, labelled "Closure, 2–4 weeks out", centered, pulsing paler to deeper red on the danger zone's 2.6s beat; a stripe per row read as detached), the losses table (orders
  or products on a sliding-pill track, money in soft red pills rather than bars, each stock-out chance with a thin ink line beside it, the
  card easing to its new height as the other table slides in; a row lights its ship and a ship
  its rows) (a ways-around list was removed). 4 Why the
  Odds Rose, with no engine detail (the user wants analysis of drivers and trends, and likes "What Moved the Odds"): the
  waterfall with each driver's evidence beneath, three trendlines as on the memo (transits, war-risk premium, naval
  incidents; weekly from July 13, a red line at the September 29 talks collapse, readouts under the pointer),; a signposts
  section ("What Would Change Our Minds") was removed at the user's request.
  5 Outside Your Watchlist (gray swans and an opportunity). 6 You Might Also Ask, bubbles that open ask.html?q=
  ("Each query opens the Totality engine", the user's wording). Its money
  figures came from model.js; keep them in sync with the workbench, workflows, and agents pages.
- `memo.html` + `assets/css/memo.css` + `assets/js/memo.js`, a sample strategic options memo dated Wed Oct 7 answering the CEO's
  "How should we respond to the potential of new sanctions by the Trump Administration?" In the house style (body `app house
  memo-page`, no sky). Shaped like an intelligence community options memo, made live with shifting probabilities (rebuilt
  2026-11-07 after three tries: a version in the daily brief's shape read as a second brief; a deep dive that showed off the
  model's engines, sources, and agents was rejected, since the user wants only value for someone who must understand an
  issue and decide, no discussion of how the model works; and the older "team of rivals" framing, each interest owned by an
  officer, was disliked). Percentages throughout, never "pts" (the user's call). Head: headline, lede, the CEO's question
  as a white bubble (the scope note under it was removed). 1 Bottom Line: lead, key judgments with confidence, 41% with "+3%
  this week" in a solid red pill (white text; the brief keeps its soft pill outlined in red), "±7%, updated as of 4:40pm GST", the estimative-words probability bar with its
  pulsing error band (a 13-week chart there was undone), and beneath that panel, at its natural height (centering it in the
  stretched column left dead space the user disliked), "What's Changed Since Monday, October 5" ("Net +3%" pill; each move
  a soft pill with an up or down arrow); then three figures ($25.4M expected if we wait, $62M "at risk if sanctions are
  imposed", "Protected by Penumbra's suggestions" $9.5M "at a cost of $3.0M"). 2 Key Stakeholders ("The players whose choices set the odds."; pills Pushing the odds up, Neutral, Pulling the odds
  down; since 2026-11-12 shaped like Our Options, because the cards read text-heavy: `ACTORS` in memo.js, a short card each with its lean, name, and one line, the chosen one lifted and the others faded with gray pills, filling one white panel beneath with the fuller stance, "What it means for us", "Next to watch" (a date), then two columns split by a hairline: Incentives (wants, fears), Who Matters (named office-holders where a person decides, groups where the group does, e.g. Tehran's Revolutionary Guards and parliament's hardliners, not their leaders; names such as Bessent, Scott, Warren, Rubio, Khamenei, Kallas; the bill's lead sponsor, Senator Dale Whitcomb, is made up), and Our History With Them, beside Watch For (each with its effect on the odds as a red or green pill, matching the signposts), Track Record (real actions to 2025, the memo's story in 2026), and How We Engage): the Office of Foreign Assets Control, the Senate Banking Committee (watch for the bill clearing committee and draft text from Senator Warren's office) (the bill introduced August 3, in committee
  with 34 co-sponsors: keep the drivers, trend, scenarios, and signposts consistent with that), the National Security
  Council, Tehran, and European partners (the user wanted named offices and agencies, not "the Senate" or "the White House"). 3 Four Ways Sanctions Policy Could Evolve (scenario cards titled descriptively, e.g. "Treasury Extends Sanctions to Buyers", the tracks keep the short names): `PATHS`
  (slight expansion 26%, sweeping package 15%, status quo 38%, talks restart 21%; no sanctions pills on the panel), a stacked chart ("How Probabilities Have
  Changed") of their weekly shares, the two sanctions scenarios at the foot, tooltip swatches matching the bands and listed top to bottom in the bands' order (talks restart first, slight expansion last) and the chosen scenario's first signs (pills Observed and Pending), a timeline of how it would unfold (dots joined by a line), cost to
  us, and best response; the choice carries onto the map. 4 Why We Think So: the waterfall, three trendlines (Iran-linked
  OFAC designations, senators cosponsoring the bill, Brent), and Key Assumptions ("The model's outputs depend heavily on
  these assumptions. We've added them to this week's watchlist."; statuses Holding, amber Under strain, Uncertain).
  5 How We're at Risk: an interactive map (`PLACES`, `LINKS` in memo.js; land from bench-map.js, the region at 1:50m with
  the Gulf at 1:10m laid over it in the same projection): our sites, partners, Iranian links, and re-sourcing options
  (a layer, off by default, that widens the view to East Asia), joined by sea lanes drawn through waypoints; the scenario's
  cut links pulse red; on first view the places pop in together and each link draws itself from its source; views slide between the region and the Gulf (the Gulf box zooms in too, and markers keep their
  screen size); selecting a place lights its links and opens its details, its status in the scenario, and its links;
  beside the map (labels plain ink, no halo: the user disliked a beige outline round black text), under the side panel (it crossfades and eases to its new height when the scenario or selection changes; figures in $M so every scenario counts into the next, a zero reads $0) (the scenario's descriptive title, chance, and reach; no sanctions pills or link-count hint), what's at risk in the scenario, the total and each interest. (A three-column network, the Dubai traders tile, and a loss
  curve were removed.) 6 Our Options: four short cards (number, a short punchy title, one plain line: Re-source Resin, Secure the
  Banks, Vet Our Partners, Stay Ready; no economics or Totality's-view pills) so they share a screen with the panel beneath;
  the selected card lifts, the others fade to 50% (as on the agents page), and it fills that panel, the full control panel for the option: a short paragraph naming who does what (to the left of "Send to workflows"), costs and benefits beside lead, first move, and team hours, "Arguments for" and "Arguments against" side by side, the implementation
  timeline (`PLANS`, Gantt), tripwires, and "Send to workflows" (the for and against on the cards took too much room; a "How
  Each Would Run" heading, card hints, a values-by-scenario table, a suggested-path strip, and plan tabs were removed);
  then How Rivals Are Positioned (`RIVALS`: three fictional competitors, each with its exposure pill, Gulf resin share,
  MENA share, and a cream panel headed by the selected response ("If we re-source resin"; never "option N" or a bare "it") that follows the selected card; it replaced "Where It Opens
  Doors"). 7 Signposts to
  Watch: `POSTS` with readings, gauges, effects, a ticking "Checked N min ago", and a bell for each alert (`daybreak.memo.alerts`;
  outlined when off, filled on ink and rung once when on, no toast; text buttons were disliked). 8 Known Unknowns: "What We Don't Know", a card per gap with a small meter of what we can see (the wind-down card two bars on one day scale, gray and red; a red patch and a pulsing overlap box were both removed) and "What would tell us"; then "Unlikely, but High Impact", a card per wildcard with its chance and "What we'd do" (two plain list cards were disliked). 9 You Might Also Ask ("Each query opens the
  Totality engine."). It reuses the brief's resin, Dubai, and feeder exposures and the Sep 29 talks collapse, so keep those in sync.
- `ask.html` (fifth tab, `assets/css/ask.css`, body `app house ask-page` since 2026-11-06: the house layer at the end of
  ask.css; serif title-case headline, white starters, assumptions, user bubbles and composer, Penumbra's speaker mark the
  black logo (a .logo in each answer, spinning while one is coming, each turn easing in and out so it runs fast then slow, with no disc behind it (the typing dots' rule once painted a gray one); it used to fade in and out; a plain dark disc before), the send button and a reply's first action red, follow-ups soft cream; one centred column: before the
  first question the headline, lede and a larger question box sit mid-screen (its placeholder cycles every 4.5 s
  through six example questions, fading between them, focused or not) with the suggested questions (`STARTERS`, ten,
  each answerable) drifting past beneath in two opposite rows like a news chyron, paused under the pointer; the old
  "Assuming" panel is now the top of the settings sheet, "The situation behind each answer", with its reset and
  workbench link, and standing questions sit at the sheet's foot; near the top of the page the sheet opens downward)
  is the "ask the model" chat. `assets/js/chat.js`
  answers scripted intents (capacity, what-if, best move, forecast, signposts, decline) live from `model.js`.
  The assumed scenario is kept in `sessionStorage["daybreak.scenario"]`; its "Explore in the workbench" button links out.
  Question options (slider button in the composer, `#qopts`): how often it runs (`CADENCE`, with stop and notify
  rules), resolution criteria (text, resolve-by date, source of truth, a suggested wording), and extra documents
  (names only; read in the browser) plus connected `SOURCES`. Active options show as chips, travel with the
  message as tags, add a `.track` card to the reply, and recurring questions list under "Standing questions".
- `team.html` + `assets/css/team.css` + `assets/js/team.js` ("workflows") is Penumbra for the managers who carry decisions
  out, in the house style (body `app house team-page`). Rebuilt 2026-11-11 from a dark `sky-plum` page, then the same day
  made an orchestration tool: the user found a status page with one-click choices and an email draft too basic, and wants
  something that could transform how work gets carried out at every level. `PERSONAS` holds three managers (Farah, port
  operations; Elif, Gebze production; Layla, GCC key accounts), switched by first name on a cream track with a sliding
  white pill at the top right, beside the title, and remembered in localStorage. The model: every task's chance of landing
  on time is a product of what stands in its way (`taskRisk()`: stuck, its owner, or the human checking an agent's work,
  over capacity, away the day it starts, waiting on an unfinished task in `AFTER`, waiting on another team's input in
  `xin`), each with its reason in words; a directive's chance multiplies its tasks', any `hits` from decisions, and the
  `stake` of each decision still open on it; and what's expected to land is each brief directive's `protects` times its
  chance (Farah $13.3M at stake, Elif $11.7M, Layla $7.6M, of the brief's $25.0M). Sections: 1 Bottom Line (lead and
  priorities; the money expected to land of what rides on the team, a pale red track behind it for what's at risk from
  execution, each directive's chance; the brief's 27%; four figures that count when they change), 2 Waiting for You
  (shaped like the memo's Our Options, at the user's request, 2026-11-11: a short white card per decision, number, due
  pill, question and what it's for, the chosen one lifted with its number red and the others faded to 50% with gray
  pills; beneath, one white panel for it: the question and context with Commit, or past the $25k `LIMIT`, "Send to
  [boss] for approval" top right, the chosen option's figures between hairlines (cost, the directive's chance now and
  with it, money expected), the options as rows of one table tried on a copy of the plan, and "What It Does to the
  Plan" beside "Totality's Read" (why, and what would change the suggestion); Reopen or Withdraw once acted on),
  3 The Plan (Totality's suggestions live in the timeline, since a separate list read as conclusory: the card is titled
  "Implementation Timeline" with nothing under it (it was "Totality's Suggestions" with a summary line, and a line for
  when there were none; all changed at the user's request, 2026-11-11; a "Preview
  on the plan" switch, a "Make all" button, "+N%" chips and a worded "Suggestion" tag were removed too); the tasks
  carry the alert mark, a red circle with a white exclamation point (`ALERT`; the triangle stays the grid's shortage mark). Redesigned 2026-11-11, because elbow arrows for `AFTER` overlapped
  the bars, amber diamonds for another team's input were ambiguous, and "+N%" chips didn't say what the change was:
  then the same day condensed at the user's request (the rows read too long and wordy): each row is one line again,
  its name with an ellipsis, and the circled alert mark after it (it and the grid's triangles pulse gently, swelling a little and settling, never dimming); pointing to the mark (hover only; a click or tap on or near it goes down to the task card, as the row does), or
  resting on a bar, opens a pop-out (`taskPop()`, in the shared floating `.gpop` via `showPop()`, which the Who Has
  Room alerts use too; above or below the trigger, else beside it, held on screen): the task, every obstacle in its
  way worst first (`inWay()`, from `taskRisk()`'s factors; "Stuck: ..." in amber), and Totality's suggestion with its
  effect pills and a "See below" button that selects the task and scrolls to its card, where the change is made. The selected row is the decision rows' pale red, a shade deeper on
  hover, its rounded wash running 0.7rem past the avatar (`.g__scroll` is padded so the scroller doesn't clip it). No
  arrows or diamonds. `suggestions()` tries every move on a copy of the plan and keeps those that raise the odds,
  best first per task: hand work to an agent in `AGENTABLE` with the owner checking it, hand it to a certified teammate
  with room (`SKILL`), raise a blocker, plan a gap's cover that unblocks a task, chase or escalate a late input. The
  Gantt of the week: bars from start to due day with the chance on each, ink on course, red under 60%, amber when stuck,
  pale when done, weekends shaded, an ink line with a "Now" tag for now and a red line for each directive's deadline, and
  a key at the foot; selecting a bar opens its card: what the task is for and its steps (`DETAIL`; the user
  couldn't tell what "run a moulding trial" meant; ticking a step starts the task, ticking all finishes it), status,
  who does it with free hours and the agent, the chance with each factor's cost, what waits on it, and under the odds
  every way Totality weighed to raise them, the suggestion first, each with its reasons in words (what it removes,
  whose hours move, what else it lifts, what's still in the way) and its effect on the task, the directive, and money), 4 Across Teams (Waiting on Others and Waiting on You, each
  handoff's chance of arriving; Chase, Escalate, Mark received; Farah's arrival times feed Layla's plan live, and each
  side can open the other's plan), 5 Who Has Room (hours a day per person, deeper as the day fills, red past a fifth of
  the week's cap; agents on the plan; shifts that rest on one person (`P.gaps[].at`: person, first and last day) outlined
  in red with an alert mark at the corner that pops out on hover or tap into why, the cover, and "Plan the cover" (the outline 3px clear of the cells with concentric corners, the mark a bare red triangle with a white edge, no disc), in one
  floating `.gpop` so the grid's scroller can't clip it; it replaced a One Person Deep card, 2026-11-11), 6 If It Happens (threat and opportunity cards; the early signal on a
  gauge from zero to `signal.max`: the stretch past the trigger pale red with a red edge and "Trigger: below 40%"
  beneath, now an ink caret above with its reading, amber close to the trigger and red past it (two black ticks were
  unclear); the playbook rehearsed on a copy of the week: full response time, who runs short, what slips; Arm, which hands out the steps for
  sign-off when the signal crosses its trigger; Get ready; Run the playbook, which adds its steps to the plan), 7 What
  [Boss] Sees (the roll-up: status, money expected, each directive's chance and weakest task, what's needed from the boss,
  decisions made, a note and Send), and 8 You Might Also Ask. Chances of events match the brief (Hormuz 27%, Red Sea 31%,
  Gebze strike 16% with the union vote on October 20, feeder sanctions 15%). Day 0 is Tue Oct 6, 07:10. State is per
  manager (`S[pid]`); everything re-renders from it. The brief's "See the team's part" opens
  `team.html?directive=bridge|divert|cover`, which picks out that directive in the plan. On first view only the filled
  part of each bar grows; its track is there from the start (the user's call). Kept flat (the user disliked tiles in tiles in tiles): one white card per
  piece with hairlines inside, decision options as columns split by hairlines with a red radio mark on the one being
  weighed, the task card and playbook split by a vertical hairline, people as chips; the bottom line's is the only cream panel.
  Switches redraw the page only after they've slid (`later()`), since a redraw mid-slide replaced the switch unmoved.
  No short button repeated down every row ("Chase", "Make it", "Get ready"; the user dislikes them, 2026-11-11): rows
  are selectable or carry a switch or checkbox, and one button per list, worded for what it does, acts on the choice
  (Across Teams: select a handoff, its actions sit once beneath the list in short words, "Send a reminder", "Escalate",
  "Mark received", "See the task" (worded-out labels were far too long; the user only minds the same text down every row,
  and the two cards keep one height with the actions at their foot; the chosen handoff the decision rows' pale red, the
  others faded to 60% with gray pills); the task card's ways are radio rows with one short
  "Make this change" button sized to its label, in the card's bottom right corner (named for the whole way, then stretched across the column, it was far too large); playbook steps each carry a switch, then "Prepare N steps this week"; a checklist read sloppy).
  If It Happens: Threat is a soft red pill and Opportunity a soft green one (the house style's one green, at the user's request, 2026-11-11; an ink Threat was disliked); the gauge's red zone sweeps out over the full-length
  beige track from its end of the scale and the trigger line rises, on first view and on each new card. The status track was removed (2026-11-11, at the user's request; status now follows the steps alone). Done steps sit at the foot of the list in their own order: ticking one draws its strike, then it slides down (`settle()`, a FLIP on flex `order`, since moving the node restarted the strike), and unticking slides it back to its place. Unticking a step fades its strike out. Hover never grays a chosen
  option row, and "Totality suggests" is white on the chosen row's pale red. The bottom line's four figures are separate white tiles beneath
  its card (the user's call), each lifting under the pointer. Checkboxes here draw a white check (`--cb-mark`). Choices animate as the decision cards do (2026-11-11, the user's call): a new task or owner eases the task card to its
  new height and fades it in (`swapIn`), as a new decision does the panel; the chosen decision or threat card rises into
  its lift and the old one settles (`liftAnim`, since redrawn cards skipped their CSS transition); a done step's strike is drawn in ink through each line (`.tc__st`, a background line
  that grows), staggered when a card opens and on first view, and carried through the redraw that follows a tick.
  Option and way rows use a real radio mark (an empty disc, or red with a white centre) and the chosen row a pale red
  wash (`--accent-soft`); a faint dot alone left the selection unclear. The bottom line's track is plain (`--mist-3`; a
  pale red one read as pink), and the first section sits close under the head.
- The workbench (`workbench.html`, `bench.css`, `bench.js`) was removed on 2026-11-12 at the user's request, after its
  house-style rebuild that day didn't land; it's in git history. Its nav tab, the landing's footer link, the brief's "See them all in the workbench" button, and ask's
  "Explore in the workbench" buttons went with it; the landing keeps its "modeling workbench" card (the user's call; the cards have no links). `bench-map.js` stays: the memo's map uses it.
- `agents.html` + `assets/css/agents.css` + `assets/js/agents.js`, `agents-views.js` and `agents-ui.js` ("agents" in the
  nav, between workbench and ask; 2026-11-03, settled 2026-11-04) imagines Penumbra with a team's agents: the Totality
  engine as the brain, agents as the edge, in a positive feedback loop overseen by the decision-maker. Headline "Agentic
  Orchestration" (title case, no period, at the user's request). Information agents report in; Totality re-forecasts,
  values what's still unknown by how much it could change the decision, retasks them toward it, and rewrites the briefs
  of workflow agents. "Your questions" picks the question (`QUERIES`: Hormuz closes, as on the brief, Tue 6 Oct, 27% at
  06:00 and 33% by 07:30 with its three decisions, so keep them in sync; Red Sea shuts, Gebze strike and feeder
  sanctions, as on the workbench); each question has its linked agents, feed, `coming` reports, asks, queue, deadline and
  per-question briefs. Agents are the organization's (`POOL`), can serve several questions (a problem shows on each, with
  "Also affects"), and some aren't linked yet. "New question" opens a dialog: the question, a resolve-by horizon, and the
  pool with switches; Totality suggests agents by matching `tags` to the wording (suggested ones float up and link
  themselves until the user changes one; `drawNq()` moves only rows out of place, since moving a row cut its switch's
  slide short); the new question splits, its agents report a baseline, and a first forecast arrives a few ticks later.
  Who acts: manual by default; automatic for small decisions, small reversible changes under a $1k/$10k/$50k limit,
  never signing, paying, sending or committing; done stays done, with Undo; "Acts on its own" appears only in automatic
  mode and the limit drops down (grid-row 0fr to 1fr). A simulated clock from 08:20, a minute every 5 s (the user
  rejected a replay with a play button). Segmented controls slide a highlight behind the chosen option (`slider()`).
  Views (`agents-views.js`, 2026-11-04, because one long page read as cluttered): a short intro, your questions, then a
  sticky tab bar (overview: the status strip, needs attention with `PROBLEMS` and fixes, who acts; live map; activity, a
  filtered feed; waiting for you; negotiation, Hormuz only, the resin buyer's brief following the live forecast, with
  version history; an "Every agent" table tab was removed at the user's request, 2026-12-10) with counts on overview and waiting. One view shows at a time and slides in
  from its tab's side; the hash keeps it, so Back works. Selecting an agent or Totality slides the side panel in as a
  drawer (agent: problem and fixes, surfacing, waiting changes, brief, also serving, stats, log, pause, autonomy;
  Totality: chart, what moved it, what it wants to know next; on wide screens the page makes room, on narrow ones a
  scrim covers). It works without touching agents.js: it takes over `scrollIntoView`, so agents.js's jumps switch views
  and its scroll to the side panel opens the drawer, and it opens the drawer when a select click redraws `#d-side`.
  The live map: agents either side of the Totality hub, links meeting the circle at evenly spaced points per side and
  lighting when information moves along them (a brighter copy draws in the direction of travel, then fades; the user
  disliked dots running along the lines, and a sense/weigh/steer/act ring).
  Style, from the Looo landing page (`references/loo snapshot.jpeg`, `references/looo closeup.png`): the user wanted its
  general design format only; a take that copied its set pieces (a giant hero, cards tilted on a red base, a band of
  names, numbered steps, window cards with mac dots, a red closing band) was rejected, as were Lemonade, blend and Privy
  takes, a warm-paper version with Instrument Serif and a white click-through version (all in git history). A warm
  off-white ground `#f4efe8` with the top and tab bars in the same cream; white cards on a very soft shadow, cream panels
  inside; DM Serif Display (Google Fonts) for the headline, the view titles (title case, "Waiting for You"; capitals were
  rejected), card titles and big figures, small gray Switzer for the rest; tomato red `#db3324` for buttons ("New
  question" too) and counts. Status in color (2026-11-12, the user's call; earlier "warm, no green" is retired): a problem red, waiting for you in the amber problems used to have (`--yellow`, an alias of `--bad`; a brighter yellow was tried and undone), working green (`--green`), protected neutral; the same in the question cards' pills, the tab counts (Overview red, Waiting amber), the status strip ("Agents working" in ink with its problems line red; green there was undone, "Waiting for you" in ink too), the feed (Problem red, Fixed green), the live map (a problem agent's link red), the drawer's waiting changes, and negotiation terms (better green, worse red); a report's effect on the chance red when it rises and green when it falls (`imp--up`, `imp--down`). Status as soft pills, a pale wash of the color with no ring, dot or blinking (the user
  called dots a vibe-code giveaway, found plain colored labels bland, then disliked a halo ring and a hairline); no glow
  or pulse round Totality or the Live label (plain red text, which the user likes). The view tabs a cream track with a
  sliding white pill, centered (`placeThumb()` skips a snap when the pill is already headed to its tab, else show()'s
  relayout cut the slide short); once the question cards scroll away the chosen question fades into the empty space on
  their left (`#vq` in agents-ui.js: its name in a white pill after a gray "Question", which scrolls back up to the
  cards; no chance, and no dropdown, which the user disliked; at 1000px and under, or with the drawer open, the tabs sit
  left and the pill alone opens a space before them: the tabs slide right to its measured width `--vq-w`, then it fades in,
  and the reverse on leaving; opening or shutting the drawer glides the tabs between centered and left with a FLIP). The feed's filters a smaller copy of that track (ink pills were out of
  step). Every segmented control's hover only darkens the label, as on the tabs (the resolve-by
  choices once lit a white box). The feed's kinds (Report, Problem, Fixed, Change) are the same soft pills as status (Report gray, Problem red, Fixed green, Change amber; no two alike, and no blue, which was tried and undone); Totality's name in the feed is plain ink like the agents' (red read as a problem); the Waiting for You cards' kinds use the page's existing pill colors: Strategy change red, Retask amber (as Change in the feed), Draft gray (blue, teal, and plum were tried and undone). Red buttons glow only on hover (as the landing's used to); secondary buttons (Decline, Edit the brief, Cancel)
  a soft cream fill with no outline, deepening and lifting on hover, white on cream cards (the user disliked a thin
  ring); a disabled red button stays gray, a shade darker on hover. Who acts' chosen option a white card lifted off the
  cream with a red dot (a black one that flipped light on hover was bizarre). The chosen question lifts with its chance
  in red, no outline and no sliding highlight, the others' text faded to 55% and their status pills gray (both full under the pointer; a paused agent's tile grays its pill too); the scroller is padded so its shadow isn't clipped. The live map light on a
  white card with no key under it, its tiles with rounded-square initial avatars (agents-ui.js; since 2026-11-12 one shared palette across agents, workflows, and the brief, the old warm-only set having read as all browns: tomato, green, ochre, ink, wine, olive, rust, warm gray, each agent taking the color of its place in `POOL` via `window.AGENT_ORDER`, each workflows person the color of their place on the team, and the brief's overnight steps their agents' colors inline),
  Totality a white disc that reads as a gauge: a pale track with a red arc as long as the chance (`#hub-arc`, set in
  agents-ui.js from `#hub-p`), a larger chance and the question, no "Totality" label and no "sense"/"act" beside the
  column heads (the disc is drawn under the ring so the two thicken alike when selected). Body `ag-page`, no `.t-night`
  or sky, styles scoped to `.ag-page` so the dialog gets them.
- Agents at Work (2026-12-10, `assets/js/agents-run.js`, its CSS at the end of agents.css): the agents page's first and
  default view ("At work", hash `#work`), at the user's request for a more interactive process in the manner of "team of
  scientists" startups, with agents working with one another live across the stack and relying on you for input. One
  industry across the stack (Halvorsen's appliance manufacturing): four lanes on one white card, Information (Strait Watch,
  Supplier Scout, Market Reader, Data Buyer, which buys data feeds), Deals (Resin Negotiator, Freight Broker, Contract
  Checker), Factory Floor at Gebze (Moulding Cell 4, QA Vision, Mobile Robots, Line Planner), and Infrastructure (Plant
  Power, Resin Stock, Digital Twin), under a Totality row with the Hormuz chance (33% to 35%) and, at its right, what it's doing (the
  traces meet the "Totality" name itself, not that line). While a card waits for you (and automatic mode isn't about to
  take it), the run is held (`hold()`, `.rs.is-held`): Totality's row shows an amber "Paused until you decide" pill, the
  question, and a red Review button that brings the card into view; the waiting agents turn amber; the rest go gray and
  still (no background updates) until you answer. An async
  `story()` plays the morning: tankers turn back, stock shows 19 days of Gulf resin, the scout finds Aegean Polymers'
  AP-340 (Izmir; fictional), the Data Buyer asks to buy a $4,800 truck feed, the planner asks to move order A17 to free
  Cell 4, robots fetch resin (one blocked in an aisle and rerouted), the twin forecasts, Cell 4 runs 12-drum trials that QA
  Vision measures live on a warpage chart against the 1.2 mm spec and the twin's band, you pick each next run's settings
  until one passes, and the negotiator closes on a price line between the $1,060 contract price and brief v2's $1,240
  ceiling (counter once, the Contract Checker strikes a force majeure exclusion), then you sign (or walk away); after
  signing, cover rises to 61 days. Each message draws a trace in the sender's color (Totality's red) from its tile to the receiver's,
  routed only through the gutters like a circuit board (`route()`), so it never crosses text: since 2026-12-10 (the user
  found lines across content at half screen) each line leaves a tile's left edge level with its avatar, runs up or down the
  gutter left of its column, and crosses between columns only through a band measured clear of every tile, lane name, and
  Totality's row (`clearY()`; Totality's own trunk runs down the card's left padding), so on one column every line shares the
  left gutter; a ResizeObserver redraws the live traces when a tile or Totality's row changes height (`reroute()`);
  the newest draws in and the last five stay faint, showing who has been working with whom (a straight black line over the
  content was hated, and "To/From" tags with gray flashes on the tiles were confusing; the traces clear on a resize)
  and adds a row to "Between Agents"; asks are cards under "Waiting for You" (a count on the tab), and in automatic mode the small ones under the
  "Who acts" limit go ahead on their own, the agents doing their steps (signing never does). Since 2026-12-10 an ask is a
  piece of work done with the agents, not a multiple choice (the user found "buy it / don't buy it" too simple; real
  decisions need drafting, emails and calls, checks on the floor, and more research, and the platform's pages are one
  product, not separate ones): its card lists its steps with checks and "N of M steps done", and "Work on it" (or Review in
  the held row) opens the workspace in the side drawer (`workHTML()`, `stepHTML()`): numbered steps of kinds Research (an
  agent looks into a question and answers), Document (the Contract Checker's markup: struck, added, and flagged lines, with
  a fix the agents negotiate), On the floor and Approval (an editable message to a named person, e.g. Elif or Aylin Demir,
  who replies), Email (a draft by an agent, editable, with rewrite chips such as "Shorter" or "Add Aylin's 800 t clause",
  then Send), Settings (the trial options as radio rows with the twin's forecast band against the 1.2 mm spec), and On
  Penumbra (links into the platform: workflows `team.html?directive=bridge`, the options memo, ask.html?q=). Optional steps
  say so; "Your call" at the foot keeps the go-ahead disabled until the needed steps are done (saying no never waits). Each
  step's redraw eases its height; drafts grow to fit their text. Selecting a tile opens the page's side drawer (`#run-side`, beside agents.js's
  `#d-side`; `body.run-drawer` picks which shows; agents-views.js exposes `window.AgDrawer`), which on wide screens makes
  room so "Waiting for You" stays uncovered (the user's condition): layer, name, role, status and a Running switch, what
  it's waiting on you for with "See the request", now, its brief, sent, received, and works-with counts, the agents it
  works with (each opens its panel), and its messages. Pausing an agent holds steps that need it. Status stays a pill on each tile (a version with tile washes in its place was tried and undone, 2026-12-10). An agent that stops (a problem, or paused by you) carries workflows' alert mark at its avatar's corner, and the At work tab carries it too while any agent is stopped (2026-12-12, so you know to open it); the panel's red "Stopped" box says why, what waits on it, and the fixes (`stop()`: the agents' suggestion first as the red button, an alternative as a cream one; Resume for a paused agent). Robot 7's blocked aisle now waits for your fix, or in automatic mode the suggested fix goes ahead after a few seconds; Totality's row says what's waiting on it, and a stopped tile stays lit while the run is held. Its Running switch, and the agent panel's "Acts on its own", redraw the panel only once the switch has slid (a redraw mid-slide replaced it unmoved). Tiles are `.wk` (the
  roster owns `.rt`, the live map `.lk`); lanes reflow by the card's width (a container query). On phones "Waiting for
  You" comes first and "Between Agents" last. The Live map stays as an alternative view (the user's call). Background lines keep the rest of the stack moving. "Start over" reloads.
- agents 2 (the agents page in sans, reached from a dropdown on "agents") was removed with its dropdown on 2026-11-06 (in
  git history).
- **House style (2026-11-05): the agents page's look is the default for new pages.** The user likes it and asked for
  it on new pages and on at a glance. `assets/css/house.css` holds it for any page: `body class="app house"`, DM Serif
  Display from Google Fonts, then house.css after app.css (tokens, the cream bar, black logo, red current-tab mark,
  `.h-display`/`.h-kicker`/`.h-fig` type, `.h-card`/`.h-panel`, red `.btn--primary` that glows only on hover, the cream
  `.btn-q`, soft `.pill`/`.pill--red`/`.pill--amber`, thin rounded scrollbars kept clear of a tile's rounded corners, since
  the browser's ran square past them, shown only while a panel scrolls and faded out after (nav.js animates the registered
  `--sb` color the thumb inherits); agents.css has the same). Charts make an entrance the first time they scroll into view (the
  user asked for opening animations on graphs generally): `assets/js/reveal.js`'s `Reveal(selector)` adds `.is-in` and
  `html.rv`, and the page styles `.rv ... :not(.is-in)`: lines draw (pathLength 1), bars grow from their axis, charts that
  redraw on every change wipe in with clip-path (the report keeps its own copy, `html.rs-anim`). Headline figures count, as the report's lab figures do
  (2026-11-10, reveal.js): `CountIn(sel)` counts a page's top odds and money up from zero on first view (brief, memo, at a glance, workflows),
  and `CountFrom(el, oldText)` counts a redrawn figure up from zero whenever its value changes (the memo's scenario chance and
  cost, the map's total at risk, the option panel's figures; workflows' bottom-line figures when the manager or plan changes; counting
  from the old value, e.g. $3.3M to $3.2M, barely moved, so the user asked for zero everywhere, 2026-11-11). Kept to those, at the user's request not to overdo it. Its rules: cream ground, white cards on a soft shadow, serif
  titles in title case with no period, one tomato red (money at risk is red; protected neutral ink), amber for a
  problem, no gold or blue, green in the soft `.pill--green` where it carries meaning (2026-11-11: the user said cream, red, white, and black are the default but good looks and function come first, so color may be added where it helps, never for its own sake): good news against bad (the brief's Opportunity, the memo's "Pulling the odds down", a falling chance in "What's Changed" and the signposts, workflows' Opportunity), a steady state against a shaky one (the memo's Holding assumptions), finished or on-track states (workflows' Committed, In hand, Sent, and On track at 80% or more), a driver that lowered the odds in the brief's and memo's "What Moved the Odds" waterfalls (a green bar and figure), while a driver that raised them has a red bar and a red figure, and confidence (high green, moderate pale amber, low red on the brief, memo, and report); the tokens are `--green`, `--green-ink`, and `--green-soft` in house.css (`--good` already means a paler accent, gray in the house style), no outline rings (a lit or chosen card lifts), no status dots or glows; a faded card carries no color (its pills and colored figures go gray with its text, coming back under the pointer: agents, brief, at a glance, report). agents.css
  keeps its own copy (body `ag-page`) and is the reference; the daily brief, at a glance, the report, the tree, the sample memo, workflows, the workbench, and ask use house.css; the other existing
  pages keep their own styles unless asked.
- `index.html` + `assets/css/landing.css` + `assets/js/landing.js` is the landing, Penumbra (it was a preview at
  `penumbra.html` from 2026-10-15 until the switchover on 2026-10-16; `penumbra.html` now only redirects home). Same
  sections as the old ByNine landing, with the Daybreak engine renamed the **Totality engine** and dawn lines
  recast for the eclipse ("Out of the shadow. Let's talk."; since 2026-11-12 every landing heading starts with a capital, at the user's request, in sentence case: "Risk lies in shadow.", "For whatever you need.", the cards "Daily brief" and so on), but moon-dark ground with one warm accent, the light at an eclipse's edge: pink, rose, red, orange, amber, pale gold (`--a-*`,
  `--aurora`, and the conic `--mark`). The user rejected the logo JPEG's full rainbow on the page (the logo alone keeps it); keep the page
  off blues, greens and violets (one exception the user asked for: the "Done" status pill on the team workflows card is green), and keep lines, bars and borders one color, not gradients. Protected money
  (`--safe`) is pale gold here, not green. Hero: one screen-sized eclipse. A white sun fills most of the viewport; scroll slides the
  moon over it from the lower left (`--cover`), the rim lights at totality (`--ring`, `--flash`) and then bursts
  into the page's spectrum (`--burst`: blurred corona, conic ray streamers, a sky-wide wash); the headline is "risk lies in shadow." as "look around the bend"
  arrives. Since 2026-11-13 the lines are laid out against the sun (`layoutHero()` in landing.js; the user found the old
  split, the sun's edge cutting mid-word, haphazard), so the shadow's edge falls between the words; each line is measured
  against the disc and the type shrinks (`--hs`) only if it must. On wide screens the sun is far larger than the screen
  (230vh, its left rim halfway across, its centre off to the right; the user's call; at 42% the open sky was too narrow for the second headline and both shrank too far), so it fills the right-hand
  side and its rim runs down the screen: the headline runs across it, "in shadow." centred down the screen (the user's call), "Risk lies" ending just left of the rim and "in
  shadow." starting just inside it, stepped down a good half line (the user's call; a third read as accidental), and since 2026-11-13 "Look around the bend." replaces the headline after the burst rather than sitting beside it (the user found every placement of it as a third line haphazard): "Look around the bend." comes out from behind the moon, masked to outside the moon's disc (`--mcx`, `--mrx` ...): on every screen the headline fades as the burst begins (`--gone`; only the inverted copy shows, dropping its blend unseen at totality, and the `h1` stays hidden for screen readers, so it fades once and never dims and returns); then on wide screens it slides left past the rim in the middle of the screen, two lines each ending just short of the curve, at the headline's size (the headline shrinks with it if it must fit; the user found the headline too big beside it), and on tall ones it rises over the rim as two centred lines in the headline's place (`--adx`, `--ady`; the user's idea; rising into the headline's own places, split across the rim, was disliked).  it narrows on its own (`--as`) rather than shrinking the headline; the moon comes in from the lower right
  (`--mx`, `--my`; the user wanted a diagonal, not a straight horizontal path), over the part of the sun off screen first, so its crossing fills the approach and it never covers the
  open sky on the left. Over the hero, until the burst, the nav is set in `mix-blend-mode: difference` (`.nav.is-blend`), as the
  inverted headline is, so over the white sun its links go dark and its button inverts, and the moon's edge passes through
  them pixel by pixel (the user's call; a per-element switch flipped each one whole). While the button is over the sun (`navOnSun()` hit-tests it) its hover glow is the inverse of the rose, so the blend shows a rose glow round the black button (the white button's gold and the dark it inverted to were both disliked); "product demo" brightens on hover, no underline. on tall windows (portrait, phones, half a laptop screen; the user's design, 2026-11-13) everything is one centered stack at larger type: "Risk lies" top center a third of a line above a wide, shallow sun (an ellipse `min(210vw, 180vh)` tall and twice that wide, so its top is far flatter than a circle could be without growing enormous; `layoutHero()` measures it as an ellipse), at the user's request (they disliked the gap between the halves; even a 300vw circle's rim fell away ~40px across "in shadow."); the moon rises from just below the screen's foot on a slight slant from the left (`--mx: -14%; --my: 48vh`; the user wanted a gentler angle than the old diagonal, not straight up), so its crossing fills the approach; its top 54% of the way down, just below halfway (40% until the second headline moved above the rim, then briefly 64%); its rays are a square layer, not stretched across the twice-as-wide sun, since the stretched one was large enough that Chrome rastered it at low resolution and the rays pixelated), "in shadow." just under the rim, and "Look around the bend." well below (spacing is set by the type size, not the disc; the user disliked the two gaps matching, and a version that pulled "Risk lies" down to the rim) (sized by the width, the sun filled a half-screen window and the headline fell back to straddling the edge; a smaller sun a third of the way down made the type too small). Before the burst the headline is a white copy in `mix-blend-mode: difference` (black on the sun, white on
  space), crossfading to the real `h1`; `.hero__copy` has no z-index so the blend reaches the sun. The stage is a screen plus a strip (`--tail`, 14vh) tall: the strip hangs below the fold and carries the fade into the page (eased with smoothstep stops: a straight ramp's start showed a faint line across the rays), so the eclipse runs to the screen's edge and the fade only scrolls into view once the stage moves up (the user's design; fading the screen's own foot, or fading it in as the stage moved, cut the eclipse off). The sun's glow is a second, glow-only `.eclipse.eclipse--over` painted after the copy, clear over the sun itself: under the inverted copy its haze turned the white "Risk lies" gray once the headline sat close to the rim. The mark keeps the shape of `references/Penumbra Logo Color.jpeg` (ring with
  a four-point spark at 45°) but not its colors, which clashed: it's inline SVG masks in `base.css` (`.logo`) filled with
  `--logo-ring`, a full-spectrum conic gradient the user chose for the logo, with the spark white from point to point on top (`.logo::after`, since 2026-11-14 at the user's request; a white glow at its heart alone let its points fade into pink and violet), fading out across its axis so the ring's color returns smoothly where its sides meet the ring (a hard white edge there was disliked); hidden where the mark is solid ink (the page's warm `--mark` drives the corona). Don't use the JPEG itself. To the left of "While the world sleeps" (the thesis; stacked on phones, it follows the text) is a decorative Sputnik 1 (`.spk`; since 2026-11-20, when the user asked for it to look more realistic, `tools/sputnik.py` ray traces its 3D model into `assets/img/sputnik.png`, placed in the inline SVG: the polished hull mirrors black sky with the sun's glint up top and only a faint, even glow below (a mirrored Earth with clouds and a horizon on the lower hull was tried and removed at the user's request); the flange is a raised band with domed bolt heads, and the rods and their mount fittings are shiny cylinders; the model: 58 cm polished sphere, the hemisphere flange square to the flight axis with its 36 bolts, four whip antennas on the front hemisphere in two pairs of 2.4 and 2.9 m at true scale, each swept back 35 degrees; the ball hides what's behind it). A slow drift, still under reduced motion (the radio beep's swelling rings were removed at the user's request, 2026-11-20: the real signal came through the antennas); no orbit line or warm rim light (the user removed both). It replaced the cycling "Flagged overnight" card on 2026-10-16; a Hubble-style satellite was tried first and reverted. The engine section (headed "an engine for every question." until 2026-12-30; see Landing changes) has as its example's fourth part is a "Prediction market baseline"
  ("Will the incumbent party lose next month's elections?", 31%) beside the three engines. Each part's label
  is a tint of its source's warm color halfway between bright and pastel (the user found the bright ones too
  loud and the pastels too washed out), no dots: judgment peach,
  telemetry butter, procedure pink, the market coral. The horizon chart's judgment line is orange. The product section is "for whatever you need.", placed after "here's the plan" and before "showing our work". Since 2026-12-06 its four cards follow the product lines in `references/Penumbra Product Evolution.docx` (vendor and competitor names there stay off the page), in the original card design with one short line each: briefings and memos (figures and a fan chart), decision lab (the old workbench card's heatmap of squares slowly shifting color, `[data-heat]` in landing.js, its columns and rows fitted to the space under its line so the squares stay about one shape at any window size, six rows of eight on a wide screen, never more than ten across or six down (wider boxes get bigger squares; 14 by 8 at half screen was far too many), then stretched slightly to fill; on one-column layouts the box is 2:1; five tall rows, nine, and seven unstretched were each tried), battle plan (named "Living plan" until 2026-12-06; four task rows spread down the same space; the user disliked gaps between a card's text and its picture), and agentic orchestration (since 2026-12-09 the seed deck's slide 9 picture, `references/Penumbra — Seed Deck.pdf`: Totality a dark disc ringed in amber in a breathing glow, four agents in white, amber, gold, and pink, evenly spaced (the deck's uneven spacing read as a mistake), and an outer ring of four smaller agents (rose, gray, orange, pale yellow) in the inner ring's gaps, running off the box (since 2026-12-09, the user's idea; a third ring, and dropping the trails, were each tried that day and undone), all circling together once every 40 s, each trailing a 55° arc of its orbit in the deck's gray, fading out behind it; the picture takes up any slack under the card's line (its SVG is out of the flow: in the flow, the square SVG made the box square and stretched every card in the row, which the user disliked) and is 2:1 on one-column layouts; a full orbit circle and links lighting from the hub to each agent were tried and removed at the user's request; it replaced the eclipse preview at the user's request). A forecast API card, a "One event, many desks" card, a deployment line under the form, an autopsy tile, and "Breaks if ..." and wargaming lines under the moons were tried that day and removed at the user's request, as were the "Figures on this page are illustrative mockup data" note and "declined questions included" under the skill chart. The engine steps are a line each, with a strike-related market baseline. Gray swans is "Gray swans and tripwires.": since 2026-12-09 a radar after the seed deck's slide 6 ("Where you're not looking", `references/Penumbra — Seed Deck.pdf`) in place of its three cards; the same day, at the user's request, it became a standalone radar with no text at all (the risk list with dotted leaders to the blips, "Your watchlist", and "Everything else in the world" were removed) and a touch smaller (26rem), set beside the heading and lede, which centre against it (stacked, it follows the lede): dark glass (62%) so the nebula shows through faintly without overpowering it, two bullseye rings a little brighter than the crosshairs (rim ticks like a clock face were tried and removed at the user's request), the amber watchlist core with four gold stars, specks of dust, three pink blips (risks off the watchlist) spread round the dial at about 212°, 100°, and 332°, and an amber beam that turns once every 9 s, its tail one smooth conic gradient on a div under the SVG (`.sweep__trail`; a tail of SVG slices showed each slice). As the beam passes, the blips, the watchlist's stars, and the dust brighten and then fade; the blips fade almost to nothing, like the background stars (a pink halo that stayed on read as a permanent ring), and each sends out a ring that is gone within about a second (`--r`, on a quicker clock than the core's `--f`) (`.sweep` in landing.js; still under reduced motion). The nebula is a bloom centred on the radar (`body()` in the nebula renderer: a ragged disc, brightest at the radar and thinning outward, its seed 2 picked by rendering several; the old noise mask left a bright column left of the radar that the user disliked), `near()` keeps the cloud filled and the dust lanes thin under it (both reach a set distance in pixels past the rim, not one scaled by the radar, and every nebula's detail keeps one size on screen, `span`: at half screen the old scaling packed in twice the detail and spread the bloom over the text, which looked off), and the band's fade is full from 24% to 80% of its height, so it never sits on bare black. Before the radar, a sparkline, a meter, a "Tripwire" pill, and a label were each tried on the cards and removed at the user's request. The rigor grid is centred like the swans', and since 2026-12-07 so are the thesis (Sputnik and its lines), "What should you do?" (its heading and lede flush with the moons, as the swans' heading is with its cards), and "Here's the plan": each pads its sides to the swans' 76rem column (they used to hug the left edge on wide screens), and the forecast chart's viewBox is cut so its axis labels sit level with the other two charts'. Since 2026-12-10 the engine, "For whatever you need.", "Showing our work.", and the contact section sit in that column too (on wide monitors they hugged the left); their left-hung headings' indent (`--hang`) gives way as the column's margin grows, so laptop screens are unchanged and wide ones are flush. The burst carries a faint black grain (`.hero__stage::after`): on wide monitors the dim outer rays' 8-bit color steps were many pixels wide and read as pixelation; black specks dither them without lifting the black sky (soft-light grayed the sky, the stage being its own blending group). Turning the ray gradients instead of spinning the layer was tried and dropped: it cost a quarter of the frame rate. Split screen (601-1100px): the hero lines scale with the width, and the
  stacked thesis text and Sputnik are larger. Below the hero: fixed starfield canvas (no coloured background glows: the user removed them as
  tints), a faint white pointer glow, aurora-edged card spotlights (`.spot`, `--mx/--my`), headings revealed
  word by word, "what should you do?" (after gray swans) as a moon chart (`.lunes`, heading styled like the other sections), introduced by
  the world-model lines moved from the plan section: the four responses,
  worst to best, waxing from crescent to half, gibbous and full moon on an orbit line (launch enterprise 265, flagged "Best move";
  build hosting 260; launch all four 249, 172-320; delay 154, 148-160); each moon stands alone with no intro and stays short: the action, the figure and "expected revenue", no ranges and no Brazil (the user found more too text-heavy); the best glows. Phases are static SVG paths.
  a nebula behind gray swans (`.nebula`: two gas layers and dark dust lanes from domain-warped
  fractal noise, painted once at low resolution, plus specks; CSS drifts each layer and scroll parts them by depth),
  and "here's the plan." (the old node-link section; since 2026-11-03 its copy is the agent loop, agents sense and act,
  Totality weighs, retasks and rewrites briefs, you sign off, small reversible calls can run on their own, with a
  no button: the user doesn't want links added there), its copy on the right of the constellation Sagittarius (left; stacked, it follows the copy) (`.cst`, static SVG of Stellarium's western stick figure, the
  24 "Sgr" HIP pairs, with SIMBAD J2000 positions and V magnitudes; east left, north up, star size by magnitude;
  over faint field stars; twinkling by dimming their colour (opaque, so the lines meeting under them never show through), lines drawing once in view; bleeds toward the page edge). No text, no cursor
  reaction: the user tried a labelled hub and spoke and a cursor-reactive version first. Nebula layers don't travel or fade: each painted layer is redrawn ~15 times a second through a slow,
  zero-mean undulating displacement field (its own wavelengths and speeds), so wisps sway against each other in
  place. The user rejected rigid drift (read as wind) and twin crossfades (read as fading). No cursor effect on them (the user tried several and removed them). Their fade at top and bottom is painted into the layers (`FADE` in landing.js), not a CSS mask: a trackpad pinch-zoom rescaled the mask out of step with the layers and flashed a line along the cloud's edges. The top bar hides while scrolling down once the hero's bottom edge has passed it and returns on any scroll up. On narrow screens the menu panel drops open from its top edge (a clip-path reveal settling from a few px above, ~0.35s) and folds back up, rather than snapping on and off; the nav leaves its inverted blend while it folds (`is-closing`). The panel is compact, under the menu button at the right, "product demo" and the button centred in one column (full width it stretched the button and stranded the link, the user's note), and the bar frosts while it's open so the close mark shows over the sun. The page closes in a second nebula (`.nebula--close`, same renderer, its own seeds) behind the contact form (beside the heading; since 2026-11-06 compact: no labels above the fields, each field's name
  as its placeholder, "Message (optional)" last, underline fields lit gold on focus; a wide panel under the heading was undone),
  thinning to black before the solid black footer; the user preferred it to a northern-lights effect. Headings are solid moonlight (`--moon`, white for the hero's second line); the user rejected gradient text. Tiles are dark glass (`--card`, part-clear over `--glass` blur, no shadow, no outline), dividers solid hairlines (no dashes), and only the answer is lit: the fused forecast, the best moon, a card's money figure (the overnight card's percentage shares its color); labels such as the mode cards' audience lines stay `--moon-3`. Gray swan cards are written for a first-time reader: a plain headline, one line of why, then a foot with the probability as a large percentage beside a short plain label and "Affects ..." (no jargon like p(...), GNSS or TEU, no "not on your watchlist" pill). "Showing our work." has three tiles: calibration, where skill runs out, and since 2026-12-05 a forecast tile (it replaced "Every claim links to its source", which the user disliked) with horizontal bars (vertical ones were tried and undone), Penumbra against another forecast, taking turns every 6 s, never pausing under the pointer (the user's call) (`CASES` in landing.js); the card is titled "We prove wins above replacement.", the chart titled with the forecast ("Clashes between Pakistan and Afghanistan"), and the foot the date it happened ("Clashes began October 11, 2025. Forecast 40 days before.", none by September 7, 2026 for Bosnia, a NOAA report on August 13, 2026 for El Niño) (the user disliked a fixed "Where we parted from the crowd." title and a pager under it): Pakistan–Afghanistan clashes 40 days out 86% against news-only 32%, a new high representative for Bosnia 40% against the prediction market’s 93%, and El Niño strengthens 69% against news-only 15%. Since 2026-12-09 the tiles are titled "The most accurate model in the business.", "The best engine for every question.", and "Proven wins above replacement." (the user's wording), under the lede "Compared to industry leaders, Penumbra’s models are more accurate, more multipurpose, more interactive — and far more useful." The tiles share subgrid rows, so the first two charts’ baselines and the foot rules line up. `penumbra.js` is a fork of
- Red Sea demo (2026-11-03): a second group in the product nav (`.tabs__group`, "Red Sea demo") testing a calmer,
  leader-first style, because the user found the main tour pages too busy and text-heavy (the power-user detail
  should stay available, but a leader must see at once what's happening, what it hits and how to respond). Three
  layers, each a deliberately different visual take so the user can pick one later and standardize: `redsea.html`
  (at a glance: big numbers, then a three-column board of events, Halvorsen assets and teams joined by curves that
  light up as a chain on hover; stacked, cards name their links), `redsea-report.html` (the narrative, in the
  strategic options memo's shape, on a light page (`.rs-light`, in at a glance's colors; the user doesn't want the dark ground kept by default):
  trend with hover readouts, a drivers tug of war, a real map of the lanes and the Cape detour (land from `assets/js/redsea-map.js`, generated by
  `tools/redsea-map.py` from Natural Earth; lanes are lon/lat sea waypoints in redsea-report.js; the user found an
  unmapped schematic bizarre), and a plan lab
  (`assets/js/redsea-report.js`) where presets A/B/C or any mix of the five moves, the attack chance and the attack
  date redraw the headline numbers, exposure by asset, Gebze's compressor stock, the chance the loss passes each
  amount, all 32 plans by cost and loss left (select a dot to load it) and the section 4 timeline; every change tweens (`tween()`: numbers count,
  bars slide, curves morph, dots glide; the user asked for smooth shifts), and figures draw in as they scroll into view
  (`.rs-anim`, `.is-in`), all off under reduced motion; the user asked
  for more visuals and to explore how each plan changes the landscape) and `redsea-tree.html`
  (the decomposition, with a side panel for resolution criteria and cross-links, a bottom sheet on phones; three views
  over one zoom position, for the user to compare: Cards, one level at a time as a grid of full-size cards you drill
  into (the chance as a number, a plain word and a bar in a warm ramp by probability, yellow to rose-red, the user
  found gray bars dull; each bar is one solid color, not a gradient, its probability's point on the ramp; hatched where declined; easing shown by its tag, not color; how many questions inside, in
  words, no "likeliest"; a chevron and points where the chance moved since yesterday, on some cards only, from the
  generator's `dd`; a key above; a quiet lighter card for the selection; where you are shown as a route line (`.route`): a stop per level with
  its kind, chance and short title, the current one ringed, earlier ones clickable to go up. The user found a strip of
  tick marks, a yellow-and-white selection, an "Up a level" button, a "Back to ..." pill and text crumbs unclear or
  unappealing); Branches, the question, its
  children and one child's children joined by curves, long families folding into "N more"; and List, the outline. The
  user found the list alone boring, and rejected a zoomable icicle because its slim blocks were impossible to click). The user disliked the reference's radial "sonar" style as vibe-coded but
  said its information and connections are right. As of Wed 1 Apr 2026, horizon 1 Oct, matching the lattice.
  Shared: `assets/js/redsea.js` (the only source for events, assets, teams and money: a small exact model, six
  independent events, a loss per asset per event, and moves that cut shares of those losses and overlap rather
  than add; every page computes its figures from `RS.stats()`, so change the model there, not the copy), `assets/css/redsea.css`
  (`.rs` palette: the landing's warm set, amber accent, rose-red loss, pale gold protected; `.rs-light` its
  paper version) and no nebula (space.js skips the haze for these pages). All three are now light, each a different
  take at first (2026-11-03, "don't include the landing page background", so no starfield either), then on 2026-11-04
  all set to at a glance's white gallery at the user's request (same white ground, broadly the same colors): at a glance
  (since 2026-11-05 in the house style instead: body `app house rs rs-glance`, its layer `.house.rs-glance` in
  redsea.css; the facts one white strip, serif titles in title case, tracing lifts the chain's cards and lights its curves red), the report
  (since 2026-11-05 in the house style too: body `app house rs rs-light rs-report`, its layer `.house.rs-report` in
  redsea.css retokens the `--r-*` colors: loss red, protected pale red `#f2b3ab` bars (the user disliked tan; no gold);
  the bottom line, figures, table and off-list cards white cards, the map with no card; the plan lab on the page like
  the other sections (not a card) with its presets, moves, KPIs and figures as white cards; section numbers in the left
  margin from 1100px so title and text share an edge; confidence pills color coded (high green, moderate pale amber,
  recommendation red; on the brief and memo low is red); the timeline's bars red on pale tracks like the loss bars (black read as bland, per-team colors out of
  step); its axis runs six weeks or stretches to keep a June or July attack and the first turned-round ships (the gray
  line, attack + 5 days, now labelled) on the chart; the stepper centered under its choices with no note beside it;
  the off-list sparklines red; once the lab's four figure tiles pass under the top bar they fold into a strip beneath it (`#kbar`, built in
  redsea-report.js, the cream of the agents page's sticky tab bar; each label and figure glides from its tile, FLIP), kept
  in step with the tiles to the foot of the page, with a "Current Plan" button (just that, at the user's request) that
  scrolls back up to the lab, as the agents page's question pill does; the presets styled as the agents page's question
  cards (white, the chosen lifted, the others' text faded to 55%; a cream track for them was tried and undone); the five
  moves as one white list with hairlines and switches (five more cards read as crowded); the signposts in "What Would
  Change Our Minds" numbered in italic DM Serif roman numerals (the report loads the italic); the attack start picked on a
  four-stop line (`.when`, the chosen stop a red dot; a 2x2 grid on gray read poorly); links to the tree as soft `.btn-q`
  buttons under their paragraph (the user dislikes inline links); serif titles in title case, the headline split into a title and a one-line lede, the step's plus black) and the
  tree (since 2026-11-06 in the house style too: body `app house rs rs-tree`, its layer `.house.rs-tree` at the end of
  redsea.css; the question a serif title in title case, the tally one white strip of serif figures, the tools one row
  sharing the body's columns: the view switch a cream track and sliding white pill, then "Search keywords" running to
  the cards' right edge (focus deepens its shadow, no ring: the user disliked the red one), the filters as switches over the panel; every question a white
  card, the chosen one lifted with its kind in red, no ring; chances in serif on a ramp of the house red from pale to deep
  in `ramp()` and `--ramp`, stops packed into the low range so neighbouring odds read apart; the route ink stops with the
  current one red; drawCrumbs() keeps the stops that stay, so the line grows to a new stop and draws back from one that
  goes, and at the top level the route fades and folds away (a fixed-height row was tried and undone); opening a card in Cards grows that card into the "Looking into" spot, and one level up the header
  shrinks back into its grid slot (`runMorph()`: a white shell, `.cd-ghost`, with the old and new contents crossfading
  inside it at their own sizes so the text never rewraps; while it travels the route snaps to its new height rather than
  folding, since chasing a header the route was still pushing made the shell overshoot "Looking into", and the header
  skips its slide-in, which replayed on landing); each level's bars grow in as its cards slide in; the side panel fades out and back in when the question changes, easing to its new height (`showDetail()`, wide screens only); in List a branch drops open and folds shut, `setOpen()` animating the
  group's height around the redraw); all with the black logo. No thin gray outlines ("pencil outlines")
  around cards, buttons or panels on these pages (the user dislikes them, 2026-11-03): a surface stands on its fill or a
  soft shadow; an accent ring is kept only to mark a selection or a traced chain. The tree reads `assets/js/redsea-lattice.js`, generated by
  `tools/redsea-lattice.py` from `references/red-sea-lattice-v0.html`; the reference has no probabilities, so the
  script adds illustrative ones (hand-set for branches and for the nodes the summary cites, which must match
  `redsea.js`) and drops leakage flags, which stay private.
- Policy demo (2026-12-09): `policy.html` + `assets/css/policy.css` + `assets/js/policy.js`, data in `assets/js/policy-data.js`
  (`POLICY`), a third nav group ("Policy demo", "tracker", last in nav.js's ORDER). A US AI regulatory risk tracker for
  Corvane Sciences, a made-up company running autonomous "science factory" labs on licensed foundation models (modelled
  loosely on Lila Sciences, never named), as of Wednesday, December 9, 2026, in the house style (body `app house
  policy-page`). Pending bills, rules, people, events, and every figure are fictional; laws in force (SB 53, AB 2013, the
  RAISE Act, the Texas AI law, SB 6, the December 2025 executive order's DOJ task force) are summarized loosely. 20 measures
  (5 federal, 11 state, 4 local). Each measure's chance is the product of the steps still ahead in its `chain`; its expected
  cost is chance times `cost` ($M in 2027, negative for an opening); laws carry `law: true` and a certain yearly cost.
  Selecting a chain step ("How it passes") assumes it, and every figure redraws. Copy audited 2026-12-09 at the user's request: plain titles, not who/what headers ("Tracked Measures", "Exposure by
  Business Line", "The North Calder Campus", "Relationships", "Incoming Officials", "2027 Calendar"; the panel tabs Status, Path to
  passage, Impact, Stakeholders), no "it" or "they" without a clear subject, state names spelled out in measure names, no
  lowercasing a name to fit a sentence (the matrix hover once read "from the north Calder moratorium"), relationships as No
  contact, Met, Regular contact, Close (not None, Light, Warm, Strong), positions as Supportive, Opposed, Neutral, Undecided.
  Sections: head figures (count on change; the fifth is the week's biggest move in a measure's odds, red when it hurts us and green when it helps, replacing "Stakeholders we know well", which the user disliked),
  1 Bottom Line (key judgments with confidence pills; ranked threats in red and openings in green), 2 Every Measure We
  Track (level and kind filters, search, a tile-grid US map shaded on one red ramp by expected cost or in warm grays by
  count, a Federal button, the list with stage pills and 13-week sparklines, and a measure panel with tabs: where it
  stands, a stage track and trend chart; how it passes, the chain and its consequences; what it does to us, severity by
  asset; who matters, people and quotes), 3 What It Hits (asset by threat matrix on the same red ramp), 4 On the Ground in
  North Calder (the town fight over the compute hall: a timeline, a site plan, a clip whose transcript plays line by line,
  turnout bars and a petition line as two charts, never one dual axis; since 2026-12-12 the petition is projected to the January 26 town meeting, `PETITION_PROJ` with a likely band, against the organizers' goal, `PETITION_GOAL`), (Since 2026-12-09: the Status tab ends in a legislative history, each measure's `past` events running on into its steps still
  ahead; laws in force have no Path to passage or Impact tab but an Operations tab, from `ops`: changes since the law took
  effect, what's coming, the yearly cost by item, compliance risk, business lines, and the compliance owner. The threats and
  openings filter, the map's cost or count switch, and the newsroom's filter were removed at the user's request.)
  5 Relationships (since 2026-12-09 headed by a network card in place of a coverage bar: our team (`TEAM`, avatars in the shared
  palette) with the stakeholders each owns as filled chips and others each knows as outlined ones, those with no owner, and Usual
  Collaborators (`COLLAB`: coalitions, lobbying firms, a pharma partner, the local chamber) with who works with them; a
  filterable stakeholder list and a sticky panel: position, relationship, owner, last contact, our ties (`ties`: who on the team knows them and how), background, ask, next step), 6
  Newsroom ("On the Record" until the user renamed it; cards packed in masonry columns, each to the shortest column in
  reading order, since a grid's rows left gaps under short cards; a clip's transcript eases open and folds shut, `slide()`; statements, releases, op-eds, filings, posts, and video, each with its effect on a measure's odds; each card opens its measure when selected, lifting under the pointer, since "Open the measure" buttons were disliked; its clip plays without opening it), 7 Who's
  Coming In (incoming officials and how each moves the odds), 8 The 2027 Calendar (sessions, deadlines, and each chain
  step as a dot on one Gantt), 9 You Might Also Ask (a "What We Watch" section of source types was removed at the user's request).
  Since 2026-12-09 the page follows the selected measure (the user found the sections a mishmash of unrelated bills and
  wanted a choose-your-own-adventure): everything below the measure panel is scoped to its jurisdiction (`keyOf()`: "US" for
  federal, else the state, with its towns and counties) through `drawScoped()`: the exposure grid keeps every threat and
  business line (a scoped grid was undone at the user's request), with the selected measure's column marked; North Calder shows only for the moratorium, the wetlands appeal,
  the large-load bill, and the lab grant; Relationships lists the measure's own stakeholders (else the jurisdiction's); the
  newsroom shows every statement, the measure's first, then its jurisdiction's, then the rest; the calendar shows every
  jurisdiction, the measure's dots marked (neither is collapsed, the user's call); incoming officials keep that jurisdiction's;
  You Might Also Ask puts its questions (`ASKS[].k`) first; hidden sections drop out and the rest renumber. Choosing a state
  tile or Federal opens its largest measure. Each shortened list has one "Show all" button (stakeholders, earlier history,
  and earlier North Calder events). Once the list scrolls away, a cream strip under
  the top bar (`#ctx`, built like the report's `#kbar`; a floating "Viewing ... Change" pill was disliked) carries the
  measure's name in a white pill that scrolls back to the list, then its jurisdiction, chance, expected cost, and next step. The team network card was too
  busy: it's now one row, "Our team on this measure", an avatar button per teammate covering these stakeholders (selecting
  one drops open whom they own and know) and a "Usual collaborators" button that drops the collaborators open.
  Transitions (audit 2026-12-09, the user's call: every click between items should ease): `swap(el, render)` fades the old
  content out, draws the new, and eases the block to its new height as it fades in (a second click mid-way draws at once);
  it runs the measure panel on a new measure, its tabs, the stakeholder panel, the North Calder views, a teammate's
  relationships, the measure list on a filter change, "Show all" toggles, and every scoped list when the measure changes.
  Sections that come and go fold with `slide()` (`showSec()`; `data-off` drives the renumbering). Selecting a measure moves
  the highlight on the rows, rankings, grid columns, and calendar dots already drawn (`markSel()`), since a redraw snapped
  it; the panel's figures count up when they change.
  State maps (2026-12-12, the user's request): choosing a state tile zooms into that state's own map in the same card: the tile's square, in its color, stretches out into the state's own borders (a `clip-path: polygon()` morph between points round the square and round the state's largest piece, `outlinePts()`, `sqPts()`), its color turning to the land's as it grows (the user's call; holding the tile's color until the end was undone), then the map fades in under it; on the way out the outline shrinks back into the tile (the user disliked the square filling the whole box) (`syncState()`; "All states", the chip's ×, the Federal button, or a click anywhere in the state view outside the state's counties
  zoom back out; on wide screens the card widens while a state is open): its counties (`assets/js/policy-map.js`, generated by
  `tools/policy-map.py` from us-atlas counties-10m, US Census Bureau, public domain; CA, TX, MA, NY, IL, each in its own
  projection), hotspot counties (`HOT`, shaded on the red ramp with a glow sized by heat so small counties still read), and
  pins (`PLACES`): stakeholders' offices colored by stance, our investments (filled, or hollow when planned), and sites
  (votes, hearings, deadlines in ink, protests in red, upcoming ones with a soft pulsing ring). Pins that crowd one spot spread
  apart with a thin line back to the true spot. Layer chips toggle each kind, and hovering one previews it (its pins swell, the rest fade; `data-pv` on `#stm-box`); selecting a pin or hot county opens it under the
  map with its stakeholders (which open in Who Matters) and measures. Pins not tied to the selected measure fade. North Calder
  sits in Worcester County; Pell County is drawn on Callahan County's outline (`GEO_NAME`).
  A Federal block above the state tiles and a Who Matters section with a half-circle vote card for each measure's next
  vote were tried on 2026-12-12 and undone at the user's request (in git history, d903d06).
  Engagement (2026-12-12, replacing Relationships at the user's request; row dividers there and in the lists are straight inset hairlines, `::before`, since a box-shadow on rounded rows curled at the ends): one card for the selected measure (`ENG` in
  policy-data.js) with touchpoints, last contact, stakeholders reached, and opportunities ahead; a timeline from June (older
  touchpoints counted at its left edge) with today marked, what we did in ink, opportunities red (filled when on our plan,
  hollow when open), close dates on a second row; Our History (newest first, four then "Show all") beside Opportunities Ahead
  (radio rows that drop open why, who, and with whom, each with its effect on the chance; one "Add to our plan" or "Take off
  the plan" button at the foot, kept in localStorage `daybreak.policy.eng`). Who Matters follows (the team row and stakeholder
  list as before), and the stakeholder panel lists our engagement with that person across measures.
  Its segmented controls are `.sg` (a cream track and sliding white pill), not `.seg`: app.css's older `.seg` rules gave
  the track a border and styled the pill's span, unseating it. The ranking bars are rounded at both ends (a square start
  read as cut off), and the openings' dollar figures stay black.
- Work (2026-12-10): decisions across the platform are work done with the agents, not a pick-one choice (the user's call:
  real decisions need drafting, emails and calls, checks on the floor, and research, and the pages are one product).
  `assets/js/work.js` + `assets/css/work.css` are shared: `Work.open(task)` slides in a side panel (the page makes room
  on wide screens and keeps what you clicked in place, a scrim on narrow ones; on the agents page it uses the page's own
  drawer through `Work.host()`), with numbered steps of kinds research, doc (markup: struck, added, flagged, and a fix),
  check and approval (an editable message to a named person, who replies), email (an agent's draft, editable, with
  rewrite chips), choose, and link (elsewhere on Penumbra), then "Your call", whose go-ahead stays disabled until the needed
  steps are done. Step states persist in localStorage (`daybreak.work`). Made more reliant on the user's input the same
  day (the user wanted less of a quick sign-off, more of what the agents surface, and outside tools): "What the agents see"
  at the top (Totality's chance for the question behind the decision, a sparkline, the information agents' findings each
  with a red or green effect pill, two shown and the rest with "What would change the call" behind "Show N more";
  `WorkIntel` topics in work-tasks.js, hormuz, sanctions, gebze, redsea, feeders; Agents at Work fills it from the live
  stack); a "set" step of terms as small segmented choices whose values (`{vol}`, `{slots}` ...) flow into every draft
  you haven't edited and into the figures; follow-up chips and your own question under each research answer; each
  flagged clause in a document is Accept or the fix, then "Send the markup"; "Add a step" (your own, given to one of
  the task's agents or people); and the call carries a revisit level (a −/+ stepper on the chance), who's kept in the
  loop (toggle chips, since several can be on), and a note for the record. Every segmented choice in the panel (terms,
  Accept or the fix, who does an added step) has a white pill that slides to the chosen option (`pills()`, `choose()`;
  the user asked that all of them slide); choosing never redraws the step, which would snap it. "Open in" Gmail, Outlook, Google Docs, Word, Slack, or Teams on each draft, and "Keep
  a record in" Google Docs, Google Calendar, or Asana under the call: not connected yet (no integration agreements), so
  each says so in a toast. `assets/js/work-tasks.js` (`WorkTasks(id)`)
  holds tasks shared across pages under one id: the brief's three decisions (`resin-bridge`, `kf-book`, `war-cover`; the
  last two are also the agents queue's q-booking and q-cover, so a decision made in the brief leaves that queue) and the
  memo's four options (`memo-*`). Where they live: the brief's decisions ("Work on it" with a step count; the old Details
  facts move into the panel; Assign or Approve is the call), the memo's Our Options ("Work on it", then "Send to
  workflows"), workflows' Waiting for You (`DW` in team.js; Commit, or past the limit an email to the boss drafted by
  Totality and "Send for approval"), the agents page's Waiting for You tab (`QW`, `workQ()` in agents.js; Approve or Sign
  off, Decline), and Agents at Work's asks. Link steps add `?from=` (a step's `from` beginning ":" is appended to the
  page's), and `Work.arrive(notes)` on the page you land on shows a cream strip under the top bar: "From [page]", a line
  on why you're here, and "Back to [page]" (the system map: brief, memo, workflows, agents, and ask link to one another).
- Your desk (2026-12-10): `desk.html` + `assets/css/desk.css` + `assets/js/desk.js`, data in `assets/js/desk-tasks.js`
  (`DESK`), "desk" in the nav between agents and ask, in the house style (body `app house desk-page`). The user found side
  panels too crunched for substantive work (they're fine for basic agent details and a live feed), so the work that needs
  you gets a page: the queue of what's waiting on the left (cards as the agents page's question cards, ranked by your
  priorities, sideways-scrolling on narrow screens), the chosen work across the rest of the page in parts drawn full width:
  doc (clauses with the contract checker's margin notes, keep or ask for each flagged change, your own comments, then the
  markup's tracked changes), plan (an agent's actions, each marked can or can't be undone, optional ones on switches, approved with one button (a lock 22px
  marks steps that can't be undone, and if any are on, the button asks once more, naming them, with Cancel and Confirm; a
  press-and-hold button was disliked, 2026-12-12), then run one by one) (a switched-off step, and evidence marked out of date or wrong, has a strike that draws through each line, `.strk`, and retracts when switched back; a static line-through was disliked), media (QA Vision's twelve AP-340 lids: a gallery, a scan you play and scrub, marks
  you place, which QA Vision answers, e.g. the sink mark on lid 4 its warpage check missed; agree or overrule each call),
  forecast (Totality's 27%: its engines, evidence to agree with or mark out of date or wrong, what you know, your own chance;
  re-run with your corrections, which flow into the board note's live figures), field (the system's eyes and ears at Khor
  Fakkan: answers, notes, and photos, each with what it changes), thread (Elif's message, the Line Planner's draft reply
  with rewrites, her answer, an optional note to Al Noor), and draft (the board note: paragraphs you edit, the Board
  Writer's suggestions previewed as tracked changes, rewrites on request). Eight tasks; three are the brief's decisions
  (`po`, `divert`, `cover`), and the brief's "Work on it" opens them here (`?task=`, `?from=brief:...`), as do the agents
  queue's booking and cover; the brief reads the desk's state (`daybreak.desk`) for its progress and marks a decision made
  when its desk task is done. Section 2, priorities (drag or arrow keys to reorder) and risk appetite (three pickers), redraws
  what Totality recommends and reorders the queue. The memo, workflows, and the other agent asks still use the side panel.
- Platform (2026-12-30): a fourth nav group, "Platform", for the layer under a real deployment, after the user asked to
  move the demo closer to deployment and implementation, using the better parts of Palantir Foundry as inspiration (the
  2022 Foundry demo and AIP) but not cloning it: each piece leans on what Penumbra does better (forecasts, money, decisions
  as work, agents). The plan, in order: 1 the explorer, 2 lineage ("trace a figure") and a systems page, 3 write-back
  steps and "View as" roles, 4 a rollout page with the track record, 5 automations. The user chose to keep deployment in
  the demo and to name Halvorsen's real systems (SAP S/4HANA, Siemens Opcenter, Kinaxis, Workday, Salesforce, Spire AIS,
  Lloyd's List; customer systems only, never Penumbra's own vendors or methods).
- `assets/js/world.js` (`World`) is the single source for everything Penumbra tracks for Halvorsen: sites, suppliers, routes,
  ports, ships, orders, products, customers, contracts, people, and agents (the agents page's pool, in its order, so each
  keeps its color), their links, the facts on each with the system and time it came from (`SYS`), the work open on each
  across the platform (`WORK`), and the ways around (`WAYS`). Its flow model takes objects offline per question (`off`),
  adds costs outside the flow (`fixed`), and runs stock (`cover`) down day by day through each object's `inputs`; plants
  restart after `ramp` days. Calibrated to the brief: the Hormuz closure costs about $140.7M if it happens, which at 27%
  is the brief's $38.0M expected, split by cause as the brief splits it ($16.9M, $9.8M, $6.7M, $4.5M); products' revenue
  at risk matches the brief's product table, and Jubail force majeure its $3.4M. Products and customers count revenue at
  risk, kept apart from losses. New pages should read objects from it rather than keep their own copies.
- `explore.html` + `assets/css/explore.css` + `assets/js/explore.js` ("explorer"), in the house style: Penumbra's object
  explorer, ordered by what your questions could cost each thing rather than searched cold. 1 How It Connects: the
  network in five columns (suppliers, routes and ports, our sites, products, customers) on one white card, under
  "Expected" or one question's scenario (a cream track): where the question strikes in ink, what runs short on the red
  ramp, the supply it stops in red, the ways around pale; routes and suppliers show what rides on them. 2 Everything We
  Track: the list (search, a kind track, rows ranked by expected loss, the chosen one the pale red wash) beside the
  object's page: figures, What's Ahead (each question's chance, what it would do and when, the loss, Totality's read),
  What It Draws On and What Draws on It, If It Goes Down (1, 3, or 6 weeks and a −/+ nudge, held to repeat), Ways Around,
  Work Under Way (links into the desk, workflows, the brief, the memo), Facts with their source system, a timeline, and
  questions for the Totality engine. People and agents get pages of what they own or watch. `?o=` and `?q=` pick the
  object and question. The brief's section 3 ("See the whole network") and the memo map's places ("Open in the explorer")
  lead in, with `from=brief-map` and `memo-map` strips back. The tabs tighten and scroll rather than push the client name
  off screen now that the nav has four groups.
- Trace a figure (2026-12-30, Platform phase 2): `assets/js/trace.js` + `assets/css/trace.css`. Any element with
  `data-trace="key"` (or a link to `trace:key`) opens a drawer from the right with the tree of where the number comes from,
  down to the system and time it was read, each source's health as a soft pill (green Fresh, amber Late, red Check
  failed), any open problem in amber, and "What it feeds" (decisions and money). Keys: `hormuz-p` (the 27% through the
  three engines and the declined part; nothing on how they're fused), `loss-hormuz` (the $38.0M built live from world.js),
  `protect` (the $25.0M), and `fact:<object>:<n>` for any fact in world.js. `Trace.html(key)` draws it inline. Wired to
  the brief's 27%, $38.0M, and $13.0M, and to every fact row in the explorer. Penumbra's take on lineage: it runs through
  the forecast as well as the business data, and says what a late source did to the figure.
- `connect.html` + `assets/css/connect.css` + `assets/js/connect.js` ("systems"), data in `assets/js/systems.js`
  (`Systems`: `SYSTEMS`, `ISSUES`, `WRITES`), in the house style. Head figures; 1 What Needs Attention (late or failing
  sources: the Spire AIS gap that holds the transit count and widens the Hormuz band, Kinaxis and SAP disagreeing on the
  Dubai DC's stock; what each touches, Totality's handling, fixes as radio rows with one "Make this change"); 2 Connected
  Systems (eleven of Halvorsen's systems, the list beside the chosen one's page: what it supplies, what Penumbra reads,
  what it may write, what rides on it, its owner); 3 Written Back Today (every change in Halvorsen's systems, by which
  agent, within your limits or waiting for you; selecting a row gives Undo, or "Open the decision" for a draft); 4 Trace a
  Figure. Fixes and undos persist in `daybreak.connect`, which trace.js reads so a fixed source stops showing as late.
- Write-back (2026-12-30, Platform phase 3): the desk has a `write` part kind (`R.write`/`H.write` in desk.js; data on
  the part: `sys`, `rec`, `state`, `fields` [field, now, after], `ripple`, `checks`, `after`): the record in Halvorsen's
  system as it is and as it will be (changed values struck through), what else it changes in the other systems, the
  checks it passed (vendor, material, the agent's permission, your limit), then "Write to SAP"; Undo restores the earlier
  version until the next part is done. The Singapore order's step 2 updates SAP draft PO 4500018842 from the 07:30 first
  quote (7,000 t at $1,180) to the agreed terms (4,000 t at $1,215). Written changes go to `daybreak.writes`, which the
  systems page adds to Written Back Today (the draft it replaced reads "Replaced").
- View as and access (2026-12-30, Platform phase 3): `assets/js/roles.js` (`Roles`: `ROLES`, `MARKS`), loaded on every
  product page. Roles: you (COO), Aylin (VP Procurement), Farah (port operations), Hanne (Treasurer), a board observer
  (reads only); markings Commercial, Finance, and Personnel. Viewing as another role (`daybreak.role`) shows a cream
  "Viewing as" strip under the top bar, masks `[data-mark]` figures the role isn't cleared for (a soft hatched block,
  `.is-masked` in base.css), and disables `[data-act]` controls for a role that only reads. On Halvorsen's pages every
  dollar figure in the text counts as Finance and is wrapped and masked as it's drawn (a MutationObserver; SVG charts are
  left alone). `govern.html` + `govern.css` + `govern.js` ("access" in the Platform nav; "governance" didn't fit):
  1 Roles (cards like the agents page's question cards; the panel says what each is cleared for, what's masked page by
  page, and "View as ..."), 2 Markings (where each starts, who's cleared), 3 What Agents May Do (each acting agent's level
  in each system, None, Read, Draft, or Write, and its own spending limit, as sliding tracks), 4 Everything Done Today
  (the audit log, filtered by people, agents, or this page; desk write-backs and changes here are logged; it's section
  5 now, after Standing Rules). State in
  `daybreak.govern`. The tabs tighten below 1560px (bar column gap 1.6rem, tab gap 0.5rem, 0.83rem type) to fit at 1440.
- Standing rules (2026-12-30, Platform phase 5): `assets/js/rules.js`, section 4 of the access page (the nav had no room
  for a page). "When X, then Y": X can be a forecast crossing a level (Hormuz above 35%), a source late, a stock level,
  a price, or a listing. Each has an owner, Ask first or Run on its own (a sliding track), steps marked Draft or Write,
  and "If It Had Been On": the last 90 days (Jul 9 to Oct 6) charted against the level with where it would have fired,
  the level on a −/+ nudge (held to repeat) that replays it. Each rule has a switch in the list. State in
  `daybreak.rules`; changes go to the log through `window.GovLog`.
- `rollout.html` + `rollout.css` + `rollout.js` ("rollout", Platform phase 4), in the house style: Halvorsen's six-week
  rollout, in week 4 (weeks start Sep 14: Connect, First Questions, Agents Report, Agents Draft, Managers' Workflows,
  Agents Act Within Limits). Head figures; 1 The Six Weeks (a track of weeks, done ink, now red, ahead pale; the chosen
  week's panel: what it delivers, what it must prove with each check's status linking to where it's checked, e.g. the
  failing Kinaxis–SAP check on the systems page, and who signs it off); 2 Track Record (twelve resolved questions since
  September 21, Totality's chance a week before against the planners' call, a calibration chart with both, the average
  miss in plain words, and selecting a row says what the forecast changed); 3 Decisions Carried So Far (cost, expected,
  protected so far, status; the resin order joins once it's signed on the desk). Penumbra's take: a rollout is judged by
  forecasts and decisions, not datasets connected. To fit five Platform tabs at 1440 the nav's group labels read "Red
  Sea" and "Policy" (no "demo").
- Checkboxes (2026-11-03): the user found the browser's default boxes dated, so `base.css` draws every
  `input[type="checkbox"]` as a rounded square that fills with the page's control color (`--cb-on`, default
  `--ctl`) and draws a check (`--cb-mark`). But the user prefers switches as a general rule: use the `.switch`
  toggle from `app.css` for a labelled row, or `class="tgl"` on a lone checkbox (the report's moves, the workbench's
  plan table, ask's sources), and keep a plain checkbox only where a switch would look awkward.
- Sliders (2026-11-03): the user found the workbench's sliders not useful, so it has none. In their place a picker (since the 2026-11-12 rebuild, `picker()` and `nudge()` in bench.js with `.pk` and `.nd` in
  bench.css; app.css's `.pick` and `.nudge` remain for older pages): three values that mean something, each with a plain word (Totality's forecast
  and the ends of its error band; shorter, expected, longer; how far a signal moves the forecast), and a −/+ nudge for
  anything between, centred under the choices; holding − or + repeats, faster the longer it's held. The report's plan lab uses the same idea (`.chooser` and `.step`). Prefer it to a slider elsewhere.
- Motion between views: `assets/js/nav.js` (in every page's `<head>`) records which way the clicked page lies in the
  nav order; the new page slides in from that side (cross-document view transitions where supported, with the
  `.bar` held still; otherwise a CSS entrance on `main` and the footer, keyed on `html[data-slide]`). The landing opts out of the view transition
  (`@view-transition { navigation: none }` in landing.css): its nav isn't a `.bar`, so the product bar's snapshot smeared
  over it on the way home; it gets the CSS entrance instead. In the
  workbench, `slideTo()` slides stages, model views and the two modes in sequence order (`.slide-in`/`.slide-out`).
  All of it is off under reduced motion. Between the three Red Sea demo pages the moon crosses instead (2026-11-03, the user's
  idea, "the black sphere is the moon"): a plain black disc wider than the screen (`.moon`, in `redsea.css`; its warm rim glow was
  removed, the crossing being too quick for it) slides over the page from the side the next page lies on, the next page stays dark (`html[data-moon]`)
  until the moon is over it, and the moon slides off the far side as soon as the page is drawn, giving the fonts at most 120ms (the user found it
  lingered), on an exit that starts fast so the page shows at once;
  the next page is prefetched when a pointer goes over its link. The user asked for it fast: 0.2s over, 0.26s off.
  No view transition there.
- `assets/js/app.js` holds the shared helpers (`DB.money`, `DB.toast`, `DB.rng`, range fills).
- Copy (the user's audit, 2026-11-06): plain and human, not punchy. No slogan lines ("Three decisions, not three hundred
  alerts", "We'd rather tell you that than guess"), no "X, not Y" flourishes, and no lists of three in every explanation. Say
  what "it", "each one" or a bare percentage refers to; when a later sentence cites a probability from earlier, name what it's
  the chance of. Spell out figures (a bad case "1 in 20", not P95; "58%", not p 0.58). A change in a chance, or a band around one, is written in % everywhere ("+3% overnight", "±7%"), never pts or points (the user standardized this across the platform, 2026-11-07); resolution criteria in the tree's lattice keep "percentage points", since they define thresholds. Oxford
  commas in every list. US dates: "August 1", "Tuesday, October 6, 2026", "Oct 9" (not "1 August"); the date helpers in
  redsea-report.js, redsea-tree.js and chat.js build them that way. Em dashes are fine; the user wants them kept. Quotes follow the face (2026-11-07): curly quotes and apostrophes in the serif
  (DM Serif Display), straight ones in the sans. The source is written curly everywhere (HTML text and the scripts' display
  strings; tools/redsea-lattice.py curls the lattice's text as it writes it), and a pass at the end of nav.js straightens
  any text that renders in the sans, including text scripts draw later (a MutationObserver) and placeholders. So write new
  copy with curly quotes; straight quotes stay only in code (attributes, selectors, the workbench's code samples). Contractions are welcome where they sound more natural ("It's about even odds", "We'd move"), without
  overdoing it.
- Type: Switzer (Fontshare), self-hosted in `assets/fonts/`, for everything, on a major-third scale; data uses
  tabular figures. JetBrains Mono appears only in the workbench's code, diff and log panels. Labels are sentence
  case, with no all-caps eyebrows, middle-dot meta strings or decorative arrows.
- Landing page: `landing.js` splits every text block below the hero into words that darken, in reading order, as they cross the
  reading line (`.w` / `.w.on`). Tiles (cards, tags, chain rows, bubbles, the form) are never split: each
  fades in whole (`.tile.on`) once its top crosses 85% of the viewport. Unread text color comes from `--unread`.
- Palette tokens: `base.css` holds the landing's (`--void`, `--moon`/`--moon-2`/`--moon-3`, warm accents `--a-pink`
  to `--a-yellow`; money at risk `--loss` rose-red, protected `--safe` pale gold; the landing's Done pill is green at
  the user's request). `app.css`'s `.t-night` swaps in the product tour's logo-spectrum set (see above).

- Landing changes (2026-12-30, the user's list): the mark on the landing is plain white (`.pn .logo`), and every page's
  favicon is the black mark (`assets/img/favicon.svg`, in the build's `FILES`). The engine section is headed "The
  foundation: Best-in-class forecasting." (non-breaking hyphens); its steps say "we split" with no declining, "Three
  engines", and the platform "builds calibrated probabilities with causal chains and error bars". The landing never names
  the engines: they're "Engine 1" (was judgment, peach), "Engine 2" (telemetry, butter), and "Engine 3" (procedure, pink),
  on the split and on the horizon chart alike. (A calibration chart redrawn for the 0.078 Brier score was undone at the
  user's request.) Phones and touch tablets get a lighter page (`lite` in landing.js, the same query at the end of
  landing.css): starfield at 1x with fewer stars at ~10fps, nebulae painted once without their sway, no page grain or
  glass blur, and still constellation stars; the burst's corona loses its blur there, and the rays are drawn on a canvas
  the size of the screen at its own density (`drawRays()` in landing.js, `.eclipse__raycv`; the same colors, sectors,
  thin rays, and falloff as the CSS mask), since phones rastered the CSS layer's conic-gradient mask at low resolution and
  stretched it into stair-steps (references/10179.png); removing its blur and spin didn't help. On phones
  and tablets every section heading sits flush with the gutter (`--hang: 0`; the hang read as a stagger), and nothing
  reads under about 13px on phones.

## Product messaging

Naming: say **Penumbra** for the company and the product (wordmark, titles, footers, the SDK's
`from penumbra import World`, anything the customer uses or buys). Say **the Totality engine** (lowercase "engine")
when the copy describes the model doing analysis: splitting questions, running its three engines, fusing,
forecasting, declining, suggesting, and for the place you ask it questions (the user retired "Ask Penumbra", 2026-11-08:
"Asked by the CEO in the Totality engine"). Tight labels may shorten it to "Totality"
("Totality's read", "How Totality got 27%"). Storage keys and SVG mask IDs say `daybreak` from the first company name; they're internal, so leave them.

Source docs: `references/Decision Model Pitch.docx` (overview) and
`references/Sector-Agnostic Decision Notes.docx` (technical breakdown). The site names three
contributions as things no one else in the field does, in plain language:
1. **Query decomposition:** hard questions are split into forecastable sub-questions; parts with
   no skill at the horizon are declined, not guessed.
2. **Three-class structure:** judgment, telemetry and procedure engines, each with its own horizon of skill.
3. **Forecast fusion:** engine outputs are fused into one calibrated probability with error bars (not averaged).

Keep private: specific models and vendors, fusion and calibration methods, the event-sequence
model, leakage controls, competitor names and patent issues. The Hormuz example's engine figures
(33 / 26 / 22%, fused 27%, one sub-question declined) appear on the brief and the workbench;
keep them in sync. The team page reuses the brief's actions, dates and probabilities, so keep those in sync too. The landing page deliberately spans industries: an automaker's
strike question (engines), a tech company's launch (the moon chart), and mixed-sector gray swans.

## Public website

- Two versions of the landing come from one file. The root `index.html` is the one to edit; served locally it keeps
  its demo links. The public copy, live at **penumbra.co** (2026-12-21; domain at Dynadot, hosted on GitHub Pages from
  the `gh-pages` branch), is built from it by `tools/build-site.py`, which drops anything wrapped in `<!-- demo -->` ...
  `<!-- /demo -->` (the "product demo" link, the footer's demo links, the mockup note), so mark any new demo-only
  element that way. The public form posts to Formspree (`FORMSPREE` in the build script, `data-formspree` on the form);
  the demo's keeps its mockup message. Never put a personal email on the public page.
- Publishing is automatic: `tools/githooks/pre-push` (enabled with `git config core.hooksPath tools/githooks`, set in
  this clone) builds the site from the commit being pushed to `main` and pushes it to `gh-pages` when it changed. A
  new asset the landing uses must be added to `FILES` in the build script (the build fails, and says so, if one is
  missing). `python3 tools/build-site.py` previews the public copy in `site/` (git-ignored).

## Repository

- Remote: https://github.com/garrettwwalker/decision-model-ui-v2 (public), default branch `main`.
- Commit identity is configured per-repo (`git config user.name` / `user.email`), not globally.

## Git workflow

- Commit regularly: make a commit after each logical unit of work rather than batching unrelated changes.
- Push to GitHub (`git push`) after committing so the remote stays current; this is pre-authorized for this repo.
- Write clean commit messages: a concise imperative summary line (≤ 72 chars, e.g. "Add decision tree editor"), optionally followed by a blank line and a short body explaining why.

## Design reference

The user's chosen visual model is `references/convodesign101-full-page.png` (a full-page
capture of convodesign101.xyz, a Framer site). Per §2 of the standards below, match its
direction. Open the image before any UI work; it is 1895×19466, so view it in vertical slices.

**User override (2026-10-16): the Penumbra landing is now the design system for the whole site.** Every page
follows its structure (see Architecture): dark ground, stars, dark glass cards, moonlight type, solid hairlines. The
landing keeps its warm eclipse palette; the product tour uses the logo ring's spectrum with a blue-violet-teal haze. The convodesign capture and the dawn override (2026-10-06) below are history:
keep their composition habits (offset left-hung headlines, narrow reading columns, scroll-read copy on the landing),
not their sky-blue or dawn palette, clouds, pinned paper, tilted notes, cargo tags or dashed dividers.

- **Palette** (sampled from the capture and its CSS):
  - Sky `#33CBEA`: the page ground for nearly the whole scroll
  - Deep sky `#19B5D6`: tone-on-tone text (unread copy, giant watermark section titles)
  - Ink `#000000` / `#131415`: headlines and "read" body copy
  - Cloud white `#FFFFFF`: clouds, speech bubbles, cards, the full-bleed white band
  - Night `#082A38`: the footer; body background is
    `linear-gradient(180deg, #33CBEA 89%, #082A38 94%)` so the page ends in night
  - Night cyan `#0AAED6`-ish: footer headline; soft pink (stamps, stars) as the rare accent
- **Type:** one heavy, tight-tracked geometric grotesk throughout (lowercase display
  headlines like "conversation design", "fixed context"); bold ~28px body set in a narrow
  centered-left column; tiny 11–12px captions. The exact face isn't in the capture.
  Pick a close match (e.g. Satoshi / General Sans Bold) and confirm with the user.
- **Signature moves:**
  - Scroll-driven reading: body copy starts in deep-sky tone-on-tone and turns ink as it's
    read.
  - Soft 3D clouds frame section edges; the sky gives way to a night scene (moon, stars)
    at the footer.
  - Chat-bubble annotations: a small avatar + white speech bubble used as narrator asides.
  - Real UI widgets inline in prose (a "Buttons ↗" chip, a "Sliders" toggle).
  - Collectible objects as content: postage stamps for a timeline, translucent folders for
    resource groups, pinned white note cards for trends.
  - Subtle grain/dot texture over flat color; dashed hairline dividers.
- **Composition:** mostly a narrow column, but offset: left-hung headlines, side notes,
  staggered cards. Keep that asymmetry so it doesn't fall into the centered-everything ban.

## Website Design Standards

This section governs how you build websites in this project. The goal is a site that looks
**deliberately designed by a human studio**, not generated. Every rule below exists to keep
the output from sliding into the default "AI / vibe-coded" look. Follow it on every build.

### 0. The one rule that matters most

If a stranger could glance at the page for two seconds and say "an AI made this," you have
failed, regardless of whether the code works. Distinctiveness and restraint are the job, not
a bonus. When in doubt, make a *specific* choice tied to the subject instead of a safe,
generic one.

### 1. Hard bans (never ship these)

These are the fingerprints of a vibe-coded site. Do not use them.

- **No purple/violet/indigo as the primary brand color.** This is the single biggest tell.
  Avoid `#7c3aed`, `#8b5cf6`, `#a855f7`, `#6366f1` and their neighbors as the dominant hue.
- **No emoji inside headings or section titles** (🚀 ✨ 🔒 etc.). Use real iconography instead.
- **No "Why Choose [Brand]?" sections.** Same for "Transform your X into Y," "Start it. Build
  it. Launch it." and other interchangeable SaaS slogans.
- **No pill-badge clutter** ("99.9% Uptime", "GDPR Compliant", "24/7 Support 🔒") stacked under
  the hero.
- **No default centered-everything layout** with a single column of centered text from top to
  bottom. Use real composition.
- **No raw system font / unstyled Inter** as the entire type system (see §3).
- **No rainbow of soft drop shadows** on every card. Shadow is an accent, not a texture.
- **No "fingernail" accents:** no thick colored stripe down one edge of a card, tile or callout
  (`border-left: 3px solid <accent>` on a rounded, tinted box). Let a card stand on its fill, a full
  hairline outline, an icon or its type instead.

If a design brief or reference *explicitly* asks for one of these (e.g. the client genuinely
wants purple), the brief wins — but confirm it's intentional, and execute it with care so it
still looks designed rather than defaulted.

### 2. Follow the user's references first

If the user provides design examples, screenshots, links, or a brand, **those override
everything below except the hard bans.** Before designing:

1. Identify the reference's palette (pull actual hex values), type style, spacing rhythm,
   and the one signature move that makes it feel like itself.
2. Match that direction. Do not "improve" it toward a generic look.
3. If the reference conflicts with a hard ban (e.g. it's purple), tell the user and ask
   whether to match it or adapt it.

No references provided? Then pin the brief yourself: name the concrete subject, its audience,
and the page's single job, and design specifically for that.

### 3. Typography (always beautiful, always intentional)

Type carries the personality. Never leave it as a default.

- **Pair two faces with intent:** a characterful display/heading face used with restraint,
  plus a clean, legible body face. Optionally a third utility face for captions or data.
- **Avoid the tired defaults** as your whole system: plain Inter, Roboto, Open Sans, system-ui.
  They're fine as a *body* in some briefs, but pair them with a real display face and a
  deliberate scale.
- **Good starting palettes** (mix display + body, pick to fit the subject, not by habit):
  - Editorial / trustworthy: *Fraunces* or *Libre Caslon* display + *Inter Tight* body
  - Modern / technical: *Space Grotesk* or *General Sans* + *IBM Plex Sans*
  - Warm / human: *Bricolage Grotesque* + *Source Serif* body
  - Sharp / premium: *Geist* or *Satoshi* + *Newsreader* for long copy
- **Set a real type scale.** Define explicit sizes, weights, line-heights, and letter-spacing.
  Headlines get tighter leading and tracking; body copy gets generous line-height (~1.5–1.7).
- **Load fonts properly** (self-host or use a reliable CDN), set `font-display: swap`, and
  always declare fallbacks.

### 4. Color

- **Choose a palette of 4–6 named hex values** derived from the subject or reference — not a
  framework default.
- Anchor on a confident neutral base, add **one** disciplined accent, and use it sparingly.
- Ensure text/background contrast meets **WCAG AA** (4.5:1 for body, 3:1 for large text).
- If you want energy, get it from composition, type, and a single bold accent — not from a
  gradient.

### 5. Layout & composition

- The hero is a thesis: open with the most characteristic thing about the subject, not a
  centered slogan + two buttons + stat row.
- Use real composition — asymmetry, an editorial grid, intentional whitespace. Vary section
  rhythm; don't stack identical centered blocks.
- Structural devices (numbers, eyebrows, dividers, labels) must encode something true.
  Don't add `01 / 02 / 03` unless the content is genuinely a sequence.
- Match complexity to the vision: minimal directions need precise spacing and detail;
  maximal directions need committed execution.

### 6. Responsive: desktop AND mobile, every time

Non-negotiable. The site must look intentional at every width.

- Type, spacing, and layout all adapt — don't just let a desktop layout shrink.
- Tap targets ≥ 44×44px; no horizontal scroll; no overlapping or clipped elements on small
  screens.
- Images and media are responsive (`max-width: 100%`, correct aspect ratios, sensible
  `srcset` where relevant).
- Navigation collapses sensibly on mobile (and the mobile menu actually works).

### 7. Quality floor (build this in silently)

- Visible keyboard focus states on all interactive elements.
- Semantic HTML, alt text on meaningful images, labelled form controls.
- Watch CSS specificity — don't let `.section` and element selectors cancel each other's
  padding/margins. Verify spacing actually applies.

### 8. Always check your work when done

After building, **do a real review pass before calling it finished.** Do not just stop when
the code runs.

1. **Screenshot / preview** the page at desktop and mobile widths if the environment allows.
   A picture is worth 1000 tokens.
2. **Run the vibe-code checklist** below. If any box is checked, fix it.
3. **Read your own copy** — does it sound like an interchangeable SaaS template? Rewrite it
   to be specific and plain.
4. **Click through** key interactions (nav, mobile menu, buttons, forms) and confirm they work.
5. Apply Chanel's rule: look at the finished page and remove one thing that isn't earning its
   place.
6. Report back what you checked and what you changed.

#### Vibe-code checklist (every item must be NO)
- [ ] Is purple/violet the dominant color?
- [ ] Are there emoji in headings?
- [ ] Is there a "Why Choose us?" or generic SaaS-slogan section?
- [ ] Is everything centered in one column?
- [ ] Is the type just default Inter/system with no display face?
- [ ] Does any card carry a colored stripe down one edge?
- [ ] Does it break or look unstyled on mobile?

### 9. Process summary

Brainstorm → pin the brief / match the reference → draft a small token system (color, type,
layout, one signature element) → critique the plan against this file (would I produce this for
*any* site? then change it) → build → check your work (§8) → critique again.

Distinctiveness comes from the subject. Restraint makes it look designed. Beautiful type and a
clean responsive build are the floor, not the goal.
