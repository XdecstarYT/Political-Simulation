# 🏛️ POLITILIFE — A Political Life Simulator

A text-based life simulator in the spirit of **BitLife**, but the goal isn't just
to live a life — it's to climb the ladder of power. Start as an 18-year-old
nobody and try to claw your way from local activist all the way to **President**,
one decision (and one scandal) at a time.

Runs entirely in the browser. **No build step, no dependencies.** Just open
`index.html`.

```bash
# from the repo root
open index.html          # macOS
xdg-open index.html      # Linux
# or just double-click index.html
```

---

## 🎮 How to play

1. **Create a life** — pick a name and country, then roll a randomized
   background (a political dynasty, a foster kid, a showbiz upbringing…). Your
   origin sets your starting stats.
2. **Age Up** to advance one year at a time. Each year may bring a random event
   with branching choices.
3. **Take actions** between birthdays:
   - 🗳️ **Run for Office** — launch a campaign for the next rung up.
   - 💰 **Fundraise** — build your campaign war chest (watch for shady donors).
   - 🎤 **Give Speech** — gamble your charisma for popularity.
   - 📜 **Push Policy** — pass populist crowd-pleasers, hard reforms, or donor favors.
   - 🤝 **Network** — earn influence and powerful allies.
   - ❤️ **Personal** — vacations, fitness, charity, or a trip to the casino.
4. **Win elections**, survive **scandals**, manage your **integrity vs. ambition**,
   and see how high you rise before you die — then review your **legacy**.

### The ladder of power
`Citizen → Activist → City Councillor → Mayor → State Legislator → Governor →
National Representative → Senator → Cabinet Minister → President`

### Stats & resources
- **Charisma, Smarts, Integrity, Grit, Health, Happiness, Popularity, Reputation**
- **Net Worth** (campaign war chest + salary), **Influence**, and **Approval**.

Election odds are computed from charisma, popularity, reputation, influence,
approval, war chest, and scandal baggage versus the difficulty of the seat —
so building a balanced candidate matters.

---

## 📁 Project structure

| File | Purpose |
|------|---------|
| `index.html` | Markup + screens (start, game, game-over) |
| `styles.css` | Dark "campaign HQ" theme |
| `game.js` | Full game engine: stats, events, elections, scandals, legacy |

Everything is vanilla HTML/CSS/JS, so it's easy to extend — add new events to
the `EVENTS` array, new offices to `LADDER`, or new origins to `ORIGINS`.

---

## ✨ The improved prompt

The original idea was: *"Make a game like BitLife but for politics."* Here's that
same idea, sharpened into a spec you could hand to any developer or AI:

> **Build a single-page, browser-based political life-simulator game inspired by
> BitLife, called POLITILIFE.**
>
> **Core loop:** The player creates a character (name, country, and a randomized
> "background" that sets starting stats), then advances life one year at a time
> via an "Age Up" button. The objective is to climb a political career ladder —
> from ordinary citizen to President — by winning elections and managing a public
> career.
>
> **Systems to include:**
> 1. **Stats** (0–100): Charisma, Intelligence, Integrity, Resilience, Health,
>    Happiness, Popularity, Reputation. **Resources:** Net Worth (money),
>    Influence, and public Approval.
> 2. **A career ladder** of escalating offices, each with a minimum age, an
>    election difficulty, a salary, and a term length.
> 3. **Elections** with probabilistic outcomes driven by the candidate's stats,
>    war chest, approval, and scandal history versus the seat's difficulty.
>    Include campaign costs, incumbency advantage, terms, and re-election.
> 4. **Player actions** between years: fundraise, give speeches, push legislation
>    (with moral trade-offs), network for influence, and tend to a personal life.
> 5. **Random yearly events** with branching, consequence-bearing choices.
> 6. **A scandal system** — corrupt choices earn money and power but risk public
>    exposure, approval collapse, forced resignation, and lost elections.
> 7. **Death and a legacy/scorecard screen** that grades the life (highest office,
>    elections won/lost, bills passed, integrity, net worth) and assigns a final
>    "legacy tier."
>
> **Tech & UX:** Vanilla HTML/CSS/JavaScript in three files, no dependencies or
> build step. Mobile-friendly single-column layout, dark theme, animated stat
> bars, a scrolling event log, and modal pop-ups for choices. Make the writing
> punchy and a little satirical — every decision should feel like a power move.

---

*A BitLife-style game, but every choice is a power move.*
