# Redesign v2 · Offers & UI — "The Embalming Table"

Companion to [redesign_v2.md](./redesign_v2.md). The forge exists; this doc
decides *what* it offers, *how* it prices, and *how it looks*. Code it lives
near: `js/UpgradeManager.js` (`getRandomUpgrades`, `offeredCosts`,
`appliedUpgrades`), `js/ui/UpgradeScreen.js`, `styles/screens/upgrade.css`.

## 1. Card taxonomy

| Type | What it is | Rarity behavior |
|---|---|---|
| **Boon** | run-start archetype (exists today as `Boons.js`) | fixed 3-pick, 10s |
| **Weapon** | a slot behavior (Scythe, Tesla, Mines, Blades, Kite gun) | uncommon+ only, 1 per 3 waves max |
| **Effect** | today's `WEAPON_EFFECTS` (pierce, chain, aura…) | every forge, 2 offers (v1 law) |
| **Perk** | passive, run-long (magnetism, lifesteal, glow control…) | scales with `STAT_DEFINITIONS` |
| **Curse** | Dark Bargain: power now, a wound forever (DIVISIVE) | appears from wave 4; always 1 per forge max |
| **Service** | not a card: heal / banish / reroll / ice / reforge | always available, priced |

A curse must be *tempting*, not stupid. Template: "+30% damage; your glow
shrinks 40%." "Meat is 2× heavier; +1 teeth on death." The wound is the price
and the joke at once.

## 2. Offer composition rules

- Wave 1–2: stats + effects only. Identity forms before it is named.
- Wave 3+: exactly one Weapon or Capstone offer per forge.
- Every 3rd wave (boss wave): the boss's own part is on ice for free if you
  kill it — trophies are *taken*, never bought.
- **Build-seeking:** if 3+ effects of one family are applied, the forge offers
  that family's capstone (below). The table notices what you're becoming.
- **Pity timer:** no legendary in 5 waves ⇒ next forge guarantees one. Luck
  stat only bends rarity odds (today's multipliers, keep).
- **No duplicates of the same card twice in a row.** Ever.
- **No-wall law:** every forge has at least one option costing 0 meat (reforge
  row, or a free common). A player who can afford nothing must still choose.

## 3. Prime / Choice / Select (quality rolls)

Every card rolls a quality (meat-grading names, because of course):

- **Prime** (+30–50% numbers): gold trim, sizzling sound.
- **Choice** (base): white trim, today's behavior.
- **Select** (−15% numbers, +50% meat refund on take): grey trim, the
  bargain-bin joke. Taking Select is a decision, which is the point.

Quality makes the same card feel like three cards and costs almost nothing to
generate.

## 4. Capstones (the "5 upgrades later" moment)

After 5 effects on one weapon, the capstone offer appears once: the weapon
becomes a *thing*. Examples:

- Scythe 5 → **The Reaper's Due**: severed heads orbit you and shoot.
- Tesla 5 → **Saint Tesla**: chains bounce 3× and leave light (glow +20%).
- Mines 5 → **The Orchard**: mines sprout into Bleeder pools.
- Blades 5 → **Carousel**: blades drag severed limbs through the arena.

Capstones cost Bone Dust 3 + meat. They are the run's thesis statement.

## 5. The table (UI)

Layout, top to bottom:

```
      THE EMBALMING TABLE          ← lit by YOUR headlamp, not UI light
  [ signature strip: 2 effect offers + reforge row per slot ]   (v1 layout kept)
  [ card ] [ card ] [ card ]      ← weapon / perk / curse, Prime–Select trim
  services: Patch-Up | Banish | Reroll | Ice | (Reforge is already free)
  [ PINNED JOURNAL: the run's cards so far, tiny, bottom edge ]
```

Presentation rules:

- **The lamp lights the table.** Cards beyond your glow are dim; hover raises
  them into the light. The forge is the one place the dark is polite.
- Card entrance: flip, meat-thud sound, floating "+12 meat" when sold back.
- Rarity color = meat grade (Prime gold / Choice white / Select grey), replacing
  today's green/cyan/magenta, which the HUD already has opinions about.
- **Journal pin:** taken cards pin to the bottom edge; the run's build is
  readable at a glance. No HUD slot may read `undefined` (v1 law 4).
- Curses carry a visible wound icon on the reaper model (a limp, a dimmer lamp)
  so the cost is *worn*, not buried in a tooltip.

## 6. Services pricing (meat, wave `w`)

Patch-Up 40% heal: `12 + 3w` · Banish: `15 + 2w` · Reroll: `20 + 3w`, ×2 each
time this wave · Ice (freeze one offer for later): `25 + 4w`, thaws for free.

The design target: at wave 5 you can afford *one* service and *one* card, not
both comfortably. That arithmetic is the economy's heartbeat.

## 7. Save/continue compatibility

`appliedUpgrades` must record type + quality + slot for every taken card, or
`reapplyUpgrades()` will silently rebuild yesterday's build. Curses especially:
a wound that doesn't persist is a wound that didn't happen. Migration note in
`SaveManager` — payload shape changes require one (see `docs/known-issues.md`).

## Open questions

- Does the lamp-lit table slow down reading? (Dim cards may need a hover delay.)
- Capstone at 5 effects is a guess; 4 might land the thesis one wave sooner.
- Should Select's refund be meat, or a free Banish?
