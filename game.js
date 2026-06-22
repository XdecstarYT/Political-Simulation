/* ============================================================
   POLITILIFE — a BitLife-style political life simulator
   Single-file vanilla JS engine. No dependencies, no build.
   ============================================================ */

/* ---------- Small helpers ---------- */
const $ = (sel) => document.querySelector(sel);
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const chance = (p) => Math.random() < p;
const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const money = (n) => {
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(1)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(1)}M`;
  if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(0)}K`;
  return `${sign}$${a}`;
};

/* ---------- Static content ---------- */
const COUNTRIES = [
  { name: "United States", flag: "🇺🇸" },
  { name: "United Kingdom", flag: "🇬🇧" },
  { name: "Canada", flag: "🇨🇦" },
  { name: "Germany", flag: "🇩🇪" },
  { name: "France", flag: "🇫🇷" },
  { name: "Brazil", flag: "🇧🇷" },
  { name: "India", flag: "🇮🇳" },
  { name: "Japan", flag: "🇯🇵" },
  { name: "Nigeria", flag: "🇳🇬" },
  { name: "Australia", flag: "🇦🇺" },
];

// The political ladder. Each rung has a minimum age, a "difficulty" used in
// election math, and a salary while in office.
const LADDER = [
  { title: "Citizen", office: false },
  { title: "Activist", office: false },
  { title: "City Councillor", office: true, minAge: 21, difficulty: 25, salary: 45000, term: 4 },
  { title: "Mayor", office: true, minAge: 25, difficulty: 40, salary: 95000, term: 4 },
  { title: "State Legislator", office: true, minAge: 25, difficulty: 50, salary: 110000, term: 4 },
  { title: "Governor", office: true, minAge: 30, difficulty: 65, salary: 175000, term: 4 },
  { title: "National Representative", office: true, minAge: 30, difficulty: 70, salary: 175000, term: 2 },
  { title: "Senator", office: true, minAge: 35, difficulty: 80, salary: 195000, term: 6 },
  { title: "Cabinet Minister", office: true, minAge: 40, difficulty: 85, salary: 230000, term: 4 },
  { title: "President", office: true, minAge: 45, difficulty: 95, salary: 400000, term: 4 },
];

const ORIGINS = [
  { label: "Born into a political dynasty", mods: { influence: 25, wealth: 200000, reputation: 10 } },
  { label: "Child of wealthy industrialists", mods: { wealth: 500000, influence: 10 } },
  { label: "Raised by union organizers", mods: { charisma: 12, popularity: 10, integrity: 8 } },
  { label: "Small-town humble beginnings", mods: { integrity: 15, popularity: 8, wealth: -2000 } },
  { label: "Immigrant family, worked twice as hard", mods: { intelligence: 12, integrity: 10, charisma: 6 } },
  { label: "Grew up in foster care", mods: { resilience: 18, integrity: 6, wealth: -3000 } },
  { label: "Academic household, books everywhere", mods: { intelligence: 18, charisma: -4 } },
  { label: "Military family, discipline first", mods: { resilience: 14, reputation: 8, charisma: 4 } },
  { label: "Religious community upbringing", mods: { integrity: 14, popularity: 8 } },
  { label: "Showbiz parents, raised on camera", mods: { charisma: 20, fame: 15, integrity: -5 } },
];

/* ---------- Game state ---------- */
let S = null; // the active save

function freshStats() {
  return {
    charisma: rand(25, 70),
    intelligence: rand(25, 70),
    integrity: rand(30, 75),
    resilience: rand(25, 70),
    health: rand(70, 100),
    happiness: rand(55, 85),
    popularity: rand(10, 30),
    reputation: rand(20, 45),
    fame: rand(0, 8),
  };
}

function newCharacter(name, country, origin, originStats) {
  return {
    name,
    country,
    age: 18,
    alive: true,
    rung: 0, // index into LADDER
    title: "Citizen",
    inOffice: false,
    termLeft: 0,
    wealth: 5000,
    influence: 10,
    approval: 50, // public approval while in/around office (0-100)
    scandals: 0,
    billsPassed: 0,
    electionsWon: 0,
    electionsLost: 0,
    yearsInOffice: 0,
    stats: originStats,
    origin: origin.label,
    married: false,
    children: 0,
    log: [],
    flags: {},
  };
}

/* ============================================================
   START SCREEN
   ============================================================ */
let currentRoll = null;

function rollOrigin() {
  const origin = pick(ORIGINS);
  const stats = freshStats();
  // apply stat-type mods (the non-resource ones)
  for (const [k, v] of Object.entries(origin.mods)) {
    if (k in stats) stats[k] = clamp(stats[k] + v);
  }
  currentRoll = { origin, stats };
  renderRoll();
}

function renderRoll() {
  $("#roll-origin").textContent = currentRoll.origin.label;
  const s = currentRoll.stats;
  const pills = [
    ["Charisma", s.charisma],
    ["Smarts", s.intelligence],
    ["Integrity", s.integrity],
    ["Grit", s.resilience],
    ["Health", s.health],
  ];
  $("#roll-pills").innerHTML = pills
    .map(([k, v]) => `<span class="pill">${k} <b>${v}</b></span>`)
    .join("");
}

function initStart() {
  const sel = $("#input-country");
  sel.innerHTML = COUNTRIES.map(
    (c) => `<option value="${c.name}">${c.flag} ${c.name}</option>`
  ).join("");
  rollOrigin();
  $("#btn-reroll").onclick = rollOrigin;
  $("#btn-begin").onclick = beginLife;
  $("#input-name").addEventListener("keydown", (e) => {
    if (e.key === "Enter") beginLife();
  });
}

function beginLife() {
  let name = $("#input-name").value.trim();
  if (!name) name = pick(["Alex Mercer", "Jordan Vale", "Sam Okoye", "Riley Stone", "Casey Lund"]);
  const country = $("#input-country").value;
  S = newCharacter(name, country, currentRoll.origin, currentRoll.stats);
  showScreen("game");
  log(`You were born in ${flagFor(country)} ${country}. ${S.origin}.`, "big");
  log(`At 18, the world is wide open. Your move.`, "");
  renderGame();
  // Apply resource mods from origin now that S exists
  applyOriginResources(currentRoll.origin);
}

function applyOriginResources(origin) {
  for (const [k, v] of Object.entries(origin.mods)) {
    if (k === "wealth") S.wealth += v;
    if (k === "influence") S.influence = clamp(S.influence + v, 0, 999);
  }
  renderResources();
}

/* ============================================================
   RENDERING
   ============================================================ */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $(`#screen-${id}`).classList.add("active");
}

function flagFor(countryName) {
  const c = COUNTRIES.find((x) => x.name === countryName);
  return c ? c.flag : "🏳️";
}

const STAT_VIEW = [
  ["charisma", "Charisma"],
  ["intelligence", "Smarts"],
  ["integrity", "Integrity"],
  ["resilience", "Grit"],
  ["health", "Health"],
  ["happiness", "Happiness"],
  ["popularity", "Popularity"],
  ["reputation", "Reputation"],
];

function barColor(v) {
  if (v >= 66) return "var(--good)";
  if (v >= 33) return "var(--warn)";
  return "var(--bad)";
}

function renderGame() {
  $("#g-name").textContent = S.name;
  $("#g-title").textContent = S.title;
  $("#g-country").textContent = flagFor(S.country) + " " + S.country;
  $("#g-age").textContent = S.age;
  $("#g-avatar").textContent = avatarFor();
  renderStats();
  renderResources();
}

function avatarFor() {
  if (!S.alive) return "⚰️";
  if (S.title === "President") return "🎖️";
  if (S.inOffice) return "🏛️";
  if (S.stats.happiness > 70) return "😎";
  if (S.stats.happiness < 35) return "😟";
  return "🙂";
}

function renderStats() {
  $("#g-stats").innerHTML = STAT_VIEW.map(([k, label]) => {
    const v = Math.round(S.stats[k]);
    return `<div class="stat">
      <div class="stat-top"><span>${label}</span><b>${v}</b></div>
      <div class="bar"><i style="width:${v}%;background:${barColor(v)}"></i></div>
    </div>`;
  }).join("");
}

function renderResources() {
  const items = [
    ["Net Worth", money(S.wealth)],
    ["Influence", S.influence],
    ["Approval", S.inOffice || S.rung >= 2 ? `${Math.round(S.approval)}%` : "—"],
  ];
  $("#g-resources").innerHTML = items
    .map(([k, v]) => `<div class="res"><div class="v">${v}</div><div class="k">${k}</div></div>`)
    .join("");
}

function log(text, type = "") {
  S.log.push({ text, type, year: S.age });
  const el = document.createElement("div");
  el.className = "log-entry " + type;
  el.innerHTML = `<span class="yr">${S.age}</span>${text}`;
  $("#g-log").appendChild(el);
  $("#g-log").scrollTop = $("#g-log").scrollHeight;
}

/* ============================================================
   STAT / RESOURCE MUTATION
   ============================================================ */
function adjust(changes) {
  for (const [k, v] of Object.entries(changes)) {
    if (k === "wealth") S.wealth += v;
    else if (k === "influence") S.influence = clamp(S.influence + v, 0, 9999);
    else if (k === "approval") S.approval = clamp(S.approval + v);
    else if (k in S.stats) S.stats[k] = clamp(S.stats[k] + v);
  }
  renderStats();
  renderResources();
  renderGame();
}

/* ============================================================
   AGE UP — the heartbeat of the game
   ============================================================ */
function ageUp() {
  if (!S.alive) return;
  S.age++;

  // Office salary + term countdown
  if (S.inOffice) {
    S.yearsInOffice++;
    S.wealth += LADDER[S.rung].salary;
    S.termLeft--;
    // approval naturally drifts toward 50 (incumbency fatigue / honeymoon fade)
    S.approval += (50 - S.approval) * 0.15;
    if (S.termLeft <= 0) {
      handleTermEnd();
    }
  } else {
    // out of office: slowly earn a modest living
    S.wealth += rand(15000, 35000);
  }

  // Aging affects health
  if (S.age > 50) adjustSilent({ health: -rand(0, 2) });
  if (S.age > 70) adjustSilent({ health: -rand(1, 3) });

  // Happiness drifts down slightly without engagement
  adjustSilent({ happiness: -rand(0, 2) });

  renderGame();

  // Death checks
  if (S.stats.health <= 0 || (S.age > 75 && chance((S.age - 75) * 0.04))) {
    return die(S.age > 75 ? "old age" : "failing health");
  }

  // A yearly event (sometimes nothing happens)
  maybeYearlyEvent();
}

function adjustSilent(changes) {
  for (const [k, v] of Object.entries(changes)) {
    if (k in S.stats) S.stats[k] = clamp(S.stats[k] + v);
    else if (k === "wealth") S.wealth += v;
  }
}

function handleTermEnd() {
  S.inOffice = false;
  const rung = LADDER[S.rung];
  // Re-election attempt at end of term, auto-prompted
  log(`Your term as ${rung.title} has ended.`, "warn");
  setTimeout(() => {
    showEvent({
      emoji: "🗳️",
      title: "End of Term",
      text: `Your time as ${rung.title} is up. Do you run for re-election to keep the seat?`,
      choices: [
        { label: "Run for re-election", fn: () => runElection(S.rung, true) },
        { label: "Step down quietly", fn: () => { log(`You stepped down as ${rung.title}.`, ""); S.title = LADDER[Math.max(0, S.rung - 1)].title; S.rung = Math.max(1, S.rung - 1); renderGame(); } },
      ],
    });
  }, 250);
}

/* ============================================================
   YEARLY RANDOM EVENTS
   ============================================================ */
function maybeYearlyEvent() {
  // ~55% chance something happens each year
  if (!chance(0.55)) return;
  const pool = EVENTS.filter((e) => !e.when || e.when());
  if (!pool.length) return;
  const ev = pick(pool);
  ev.run();
}

const EVENTS = [
  {
    when: () => S.age < 30 && S.rung < 2,
    run: () =>
      showEvent({
        emoji: "🎓",
        title: "A Crossroads",
        text: "A prestigious university offers you a scholarship in political science. Enroll?",
        choices: [
          { label: "Enroll (costs time & money)", fn: () => { adjust({ intelligence: 12, influence: 5, wealth: -15000 }); log("You graduated with honors. Doors are opening.", "good"); } },
          { label: "Skip it, learn on the streets", fn: () => { adjust({ resilience: 8, popularity: 6 }); log("You chose grassroots experience over a degree.", ""); } },
        ],
      }),
  },
  {
    run: () =>
      showEvent({
        emoji: "📰",
        title: "Press Opportunity",
        text: "A journalist wants to feature you in a profile piece. It could raise your name — or invite scrutiny.",
        choices: [
          { label: "Do the interview", fn: () => { if (S.stats.charisma > 50) { adjust({ fame: 12, popularity: 8, reputation: 5 }); log("The profile was glowing. Your star rises.", "good"); } else { adjust({ fame: 6, popularity: -4 }); log("The interview was awkward and got mixed reviews.", "warn"); } } },
          { label: "Decline, stay low-key", fn: () => { adjust({ happiness: 3 }); log("You passed on the spotlight.", ""); } },
        ],
      }),
  },
  {
    when: () => S.inOffice,
    run: () =>
      showEvent({
        emoji: "💼",
        title: "Lobbyist Offer",
        text: "A powerful lobby offers a generous 'donation' in exchange for your vote on their bill.",
        choices: [
          { label: "Take the money 🤫", fn: () => { adjust({ wealth: 250000, influence: 10, integrity: -18 }); S.flags.dirtyMoney = true; if (chance(0.4)) { triggerScandal("Investigators are sniffing around a suspicious donation."); } else { log("You quietly pocketed the donation. No one noticed... yet.", "warn"); } } },
          { label: "Refuse on principle", fn: () => { adjust({ integrity: 12, reputation: 8, approval: 5 }); log("You turned them down. Word of your integrity spreads.", "good"); } },
        ],
      }),
  },
  {
    when: () => !S.married && S.age >= 22,
    run: () =>
      showEvent({
        emoji: "💞",
        title: "Romance",
        text: "You've met someone who makes the long campaign nights bearable. Get serious?",
        choices: [
          { label: "Marry them", fn: () => { S.married = true; adjust({ happiness: 18, popularity: 6 }); log("You got married. A power couple is born.", "good"); } },
          { label: "Focus on your career", fn: () => { adjust({ happiness: -6, influence: 3 }); log("You chose ambition over romance.", ""); } },
        ],
      }),
  },
  {
    when: () => S.married && S.children < 3 && S.age < 50,
    run: () =>
      showEvent({
        emoji: "👶",
        title: "Family",
        text: "Your partner wants to start (or grow) a family.",
        choices: [
          { label: "Have a child", fn: () => { S.children++; adjust({ happiness: 14, popularity: 5, wealth: -20000 }); log(`You welcomed a child. You now have ${S.children}.`, "good"); } },
          { label: "Not now", fn: () => { adjust({ happiness: -4 }); log("You put it off for the campaign trail.", ""); } },
        ],
      }),
  },
  {
    when: () => S.rung >= 2,
    run: () =>
      showEvent({
        emoji: "🔥",
        title: "Hot-Button Issue",
        text: "A divisive issue is dominating the news. Voters demand to know where you stand.",
        choices: [
          { label: "Take a bold stance", fn: () => { if (chance(0.55)) { adjust({ popularity: 12, approval: 8, reputation: 6 }); log("Your courage resonated with the base!", "good"); } else { adjust({ popularity: -10, approval: -6 }); log("Your stance alienated a chunk of voters.", "bad"); } } },
          { label: "Stay diplomatically vague", fn: () => { adjust({ reputation: -3, integrity: -2 }); log("You dodged the question. Pundits called you spineless.", "warn"); } },
        ],
      }),
  },
  {
    run: () =>
      showEvent({
        emoji: "🩺",
        title: "Health Scare",
        text: "After months of stress, your doctor warns you to slow down.",
        choices: [
          { label: "Take a real break", fn: () => { adjust({ health: 15, happiness: 10, influence: -4 }); log("You rested and recovered. Worth it.", "good"); } },
          { label: "Push through it", fn: () => { adjust({ health: -12, influence: 4 }); log("You ignored the warning and kept grinding.", "bad"); } },
        ],
      }),
  },
  {
    when: () => S.influence >= 20,
    run: () =>
      showEvent({
        emoji: "🌍",
        title: "International Summit",
        text: "You're invited to represent your faction at a global summit.",
        choices: [
          { label: "Attend and shine", fn: () => { adjust({ fame: 10, influence: 8, reputation: 7, wealth: -10000 }); log("You made headlines on the world stage.", "good"); } },
          { label: "Send a deputy", fn: () => { adjust({ influence: 2 }); log("You skipped it. A missed opportunity, maybe.", ""); } },
        ],
      }),
  },
];

/* ============================================================
   SCANDALS
   ============================================================ */
function triggerScandal(reason) {
  S.scandals++;
  showEvent({
    emoji: "🚨",
    title: "SCANDAL!",
    text: `${reason} How do you respond?`,
    choices: [
      { label: "Spin it with PR", fn: () => { const cost = 50000 + S.scandals * 25000; if (S.wealth >= cost && chance(0.6)) { adjust({ wealth: -cost, approval: -4, reputation: -3 }); log("Your PR team contained the damage. Costly, but survivable.", "warn"); } else { adjust({ approval: -18, popularity: -14, reputation: -12 }); log("The spin failed. The story blew up.", "bad"); } } },
      { label: "Deny everything", fn: () => { if (S.stats.charisma > 60 && chance(0.5)) { adjust({ approval: -6, integrity: -8 }); log("Your denial held — for now.", "warn"); } else { adjust({ approval: -22, reputation: -16, integrity: -10 }); log("Nobody believed you. Trust collapsed.", "bad"); if (S.inOffice && chance(0.3)) forceResign(); } } },
      { label: "Own it & apologize", fn: () => { adjust({ approval: -8, integrity: 6, popularity: -5 }); log("A sincere apology softened the blow.", "warn"); } },
    ],
  });
}

function forceResign() {
  log(`Under unbearable pressure, you resigned as ${S.title}.`, "bad");
  S.inOffice = false;
  S.termLeft = 0;
  S.rung = Math.max(1, S.rung - 1);
  S.title = LADDER[S.rung].title;
  renderGame();
}

/* ============================================================
   ELECTIONS
   ============================================================ */
function nextWinnableRung() {
  // If in office, you can run for the next rung up; otherwise re-run current or step up
  return Math.min(S.rung + 1, LADDER.length - 1);
}

function startCampaign() {
  if (S.scandals > 2 && chance(0.5)) {
    // heavy baggage warning handled in election math
  }
  const targetIdx = nextWinnableRung();
  const target = LADDER[targetIdx];

  // If you're a Citizen/Activist trying to enter office, target is first office (idx 2)
  let runIdx = targetIdx;
  if (S.rung < 2) runIdx = 2;
  const runTarget = LADDER[runIdx];

  if (S.age < (runTarget.minAge || 0)) {
    return toast(`You must be at least ${runTarget.minAge} to run for ${runTarget.title}.`);
  }

  showEvent({
    emoji: "🗳️",
    title: `Run for ${runTarget.title}?`,
    text: `Launching a campaign costs influence and money. Your odds depend on charisma, popularity, war chest, and reputation. Estimated odds: ${Math.round(winProbability(runIdx) * 100)}%.`,
    choices: [
      { label: `Run (cost: ${money(campaignCost(runIdx))})`, fn: () => runElection(runIdx, false) },
      { label: "Not yet", fn: () => {} },
    ],
  });
}

function campaignCost(idx) {
  return 20000 + LADDER[idx].difficulty * 4000;
}

function winProbability(idx) {
  const t = LADDER[idx];
  const s = S.stats;
  // Base from candidate quality
  let score =
    s.charisma * 0.9 +
    s.popularity * 1.1 +
    s.reputation * 0.7 +
    S.influence * 0.8 +
    (S.approval - 50) * 0.5 +
    s.intelligence * 0.3;
  // War chest matters
  score += Math.min(60, S.wealth / 20000);
  // Scandals hurt
  score -= S.scandals * 12;
  // Incumbency bonus if re-running same rung
  if (S.inOffice && idx === S.rung) score += 20;
  // Difficulty of the seat
  const threshold = 60 + t.difficulty * 1.1;
  const p = 1 / (1 + Math.exp(-(score - threshold) / 18));
  return clamp(p, 0.02, 0.97) ;
}

function runElection(idx, isReelection) {
  const cost = campaignCost(idx);
  if (S.wealth < cost) {
    return toast(`You can't afford the ${money(cost)} campaign. Fundraise first.`);
  }
  const target = LADDER[idx];
  adjust({ wealth: -cost, influence: -3, health: -3, happiness: -3 });

  const p = winProbability(idx);
  log(`You launch a campaign for ${target.title}. (${Math.round(p * 100)}% odds)`, "");

  if (chance(p)) {
    // WIN
    S.electionsWon++;
    S.rung = idx;
    S.title = target.title;
    S.inOffice = true;
    S.termLeft = target.term;
    S.approval = clamp(rand(55, 70));
    adjust({ popularity: 8, reputation: 6, fame: 8, influence: 8, happiness: 12 });
    log(`🎉 VICTORY! You are now ${target.title}!`, "big");
    if (target.title === "President") winPresidency();
  } else {
    // LOSS
    S.electionsLost++;
    adjust({ popularity: -8, reputation: -4, happiness: -14, influence: -2 });
    if (isReelection) {
      S.inOffice = false;
      S.rung = Math.max(1, idx - 1);
      S.title = LADDER[S.rung].title;
      log(`💔 You LOST your re-election bid for ${target.title}.`, "bad");
    } else {
      log(`💔 You LOST the race for ${target.title}. Regroup and try again.`, "bad");
    }
  }
  renderGame();
}

function winPresidency() {
  S.flags.wasPresident = true;
  setTimeout(() => {
    showEvent({
      emoji: "🏛️",
      title: "MR./MADAM PRESIDENT",
      text: "You've reached the summit of power. The whole nation is watching. Lead well — history is being written.",
      choices: [{ label: "Accept the oath", fn: () => log("You were sworn in as President. Your legacy begins now.", "big") }],
    });
  }, 300);
}

/* ============================================================
   ACTIONS
   ============================================================ */
function actCampaign() {
  startCampaign();
}

function actFundraise() {
  if (S.rung < 1 && S.age < 18) return;
  const baseRoll = rand(1, 100);
  const skill = (S.stats.charisma + S.influence + S.stats.reputation) / 3;
  const raised = Math.round((5000 + baseRoll * 800) * (0.5 + skill / 100));
  // small integrity risk if you lean on shady donors
  adjust({ wealth: raised, influence: 2, happiness: -2 });
  log(`You worked the donor circuit and raised ${money(raised)}.`, "good");
  if (chance(0.12)) {
    triggerScandal("A reporter questions where some of your campaign cash came from.");
  }
}

function actSpeech() {
  const roll = S.stats.charisma + rand(-20, 25);
  if (roll > 55) {
    adjust({ popularity: 8, approval: 5, fame: 4, reputation: 3, happiness: 4 });
    log("Your speech electrified the crowd. Standing ovation!", "good");
  } else if (roll > 30) {
    adjust({ popularity: 3, fame: 1 });
    log("A solid, forgettable speech. Polite applause.", "");
  } else {
    adjust({ popularity: -6, approval: -3, happiness: -3 });
    log("You stumbled over your words. The clip is going viral — for the wrong reasons.", "bad");
  }
}

function actLegislate() {
  if (!S.inOffice) {
    return toast("You need to hold office to push legislation. Win an election first.");
  }
  const power = (S.influence + S.stats.intelligence + S.approval) / 3;
  showEvent({
    emoji: "📜",
    title: "Push a Policy",
    text: "What kind of bill do you champion? Bold reforms win loyalty but make enemies.",
    choices: [
      { label: "Popular crowd-pleaser", fn: () => resolveBill(power, "populist") },
      { label: "Tough but necessary reform", fn: () => resolveBill(power, "reform") },
      { label: "Quiet favor for your donors", fn: () => resolveBill(power, "favor") },
    ],
  });
}

function resolveBill(power, kind) {
  const success = chance(clamp(power / 100 + 0.1, 0.1, 0.9));
  if (!success) {
    adjust({ approval: -4, influence: -3, happiness: -4 });
    log("Your bill died in committee. Embarrassing.", "bad");
    return;
  }
  S.billsPassed++;
  if (kind === "populist") {
    adjust({ approval: 12, popularity: 10, reputation: 4 });
    log("Your crowd-pleaser passed! Approval soars.", "good");
  } else if (kind === "reform") {
    adjust({ approval: -5, reputation: 14, integrity: 8, influence: 6 });
    log("A hard reform passed. Painful now, respected later.", "good");
  } else {
    adjust({ wealth: 180000, influence: 10, integrity: -14, approval: -3 });
    log("You slipped a donor favor into law.", "warn");
    if (chance(0.3)) triggerScandal("Watchdogs flag your bill as blatant cronyism.");
  }
}

function actNetwork() {
  const roll = rand(1, 100);
  if (roll > 70) {
    adjust({ influence: 10, reputation: 4 });
    log("You charmed a kingmaker. Powerful new ally secured.", "good");
  } else if (roll > 30) {
    adjust({ influence: 5, popularity: 2 });
    log("You shook hands and traded favors. Slow and steady.", "");
  } else {
    adjust({ influence: 2, happiness: -2 });
    log("A networking event that went nowhere. Stale canapés.", "");
  }
}

function actLife() {
  showEvent({
    emoji: "❤️",
    title: "Personal Life",
    text: "Even politicians need a life outside the chamber. What do you do this year?",
    choices: [
      { label: "Vacation (−$ +happiness)", fn: () => { adjust({ wealth: -15000, happiness: 16, health: 6 }); log("You took a real vacation and recharged.", "good"); } },
      { label: "Work out & eat right", fn: () => { adjust({ health: 12, happiness: 4 }); log("You got into the best shape of your life.", "good"); } },
      { label: "Donate to charity", fn: () => { const d = Math.min(S.wealth, rand(20000, 80000)); adjust({ wealth: -d, reputation: 8, popularity: 6, integrity: 5 }); log(`You donated ${money(d)} to charity. The public noticed.`, "good"); } },
      { label: "Gamble for a thrill", fn: () => { if (chance(0.45)) { const w = rand(30000, 200000); adjust({ wealth: w, happiness: 8 }); log(`You won ${money(w)} at the casino!`, "good"); } else { const l = Math.min(S.wealth, rand(20000, 120000)); adjust({ wealth: -l, happiness: -8 }); log(`You lost ${money(l)} gambling. Ouch.`, "bad"); } } },
    ],
  });
}

/* ============================================================
   EVENT MODAL
   ============================================================ */
function showEvent({ emoji, title, text, choices }) {
  $("#event-emoji").textContent = emoji;
  $("#event-title").textContent = title;
  $("#event-text").textContent = text;
  const box = $("#event-choices");
  box.innerHTML = "";
  choices.forEach((c) => {
    const b = document.createElement("button");
    b.className = "btn btn-block";
    b.textContent = c.label;
    b.onclick = () => {
      hideEvent();
      c.fn();
    };
    box.appendChild(b);
  });
  $("#g-event").classList.remove("hidden");
}
function hideEvent() {
  $("#g-event").classList.add("hidden");
}

function toast(msg) {
  log(msg, "warn");
}

/* ============================================================
   DEATH / GAME OVER
   ============================================================ */
function die(cause) {
  S.alive = false;
  log(`You died of ${cause} at age ${S.age}.`, "big");
  renderGame();
  setTimeout(showGameOver, 400);
}

function legacyTier() {
  if (S.flags.wasPresident) return { emoji: "🏆", t: "LEGENDARY STATESPERSON", d: "You reached the highest office in the land. Statues will be built." };
  if (S.rung >= 7) return { emoji: "🎖️", t: "POWER BROKER", d: "You shaped a generation of policy from the upper echelons." };
  if (S.rung >= 4) return { emoji: "🏛️", t: "RESPECTED LEADER", d: "You governed and left your mark on the region." };
  if (S.rung >= 2) return { emoji: "📋", t: "LOCAL LEGEND", d: "You served your community in office. A worthy life." };
  return { emoji: "🌱", t: "PRIVATE CITIZEN", d: "Your political dreams stayed dreams — but life went on." };
}

function showGameOver() {
  const tier = legacyTier();
  $("#over-emoji").textContent = tier.emoji;
  $("#over-title").textContent = tier.t;
  $("#over-text").textContent = tier.d;
  const rows = [
    ["Highest office", S.flags.wasPresident ? "President" : S.title],
    ["Elections won", S.electionsWon],
    ["Elections lost", S.electionsLost],
    ["Bills passed", S.billsPassed],
    ["Years in office", S.yearsInOffice],
    ["Scandals survived", S.scandals],
    ["Final net worth", money(S.wealth)],
    ["Final integrity", Math.round(S.stats.integrity)],
    ["Died at age", S.age],
  ];
  $("#over-legacy").innerHTML = rows
    .map(([k, v]) => `<div class="row"><span>${k}</span><b>${v}</b></div>`)
    .join("");
  showScreen("over");
}

/* ============================================================
   WIRING
   ============================================================ */
function initGameControls() {
  $("#btn-age").onclick = ageUp;
  $("#btn-restart").onclick = () => { showScreen("start"); initStart(); };
  $("#btn-again").onclick = () => { showScreen("start"); initStart(); };
  document.querySelectorAll("[data-action]").forEach((b) => {
    b.onclick = () => {
      const a = b.dataset.action;
      ({ campaign: actCampaign, fundraise: actFundraise, speech: actSpeech, legislate: actLegislate, network: actNetwork, life: actLife }[a])();
    };
  });
}

window.addEventListener("DOMContentLoaded", () => {
  initStart();
  initGameControls();
});
