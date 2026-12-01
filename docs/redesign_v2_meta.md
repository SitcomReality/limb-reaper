# Redesign v2 · Meta — "The Mortuary Road"

Companion to [redesign_v2.md](./redesign_v2.md). This is the framework the
brief asked for: an overworld, progression tracking, and a victory condition.

## The road

A run is a walk down a branching node map, Slay-the-Spire-shaped but
mortuary-themed: fog ahead, a thin lit path behind you, your headlamp on the
marker. Node types:

| Node | Contents | Frequency |
|---|---|---|
| **Wave** | combat, event, forge | 50% |
| **Market** | Vane's cart, full stock, no fight | 12% |
| **Shrine** | choose one: heal 40% · +max HP · remove a curse · free ice | 10% |
| **Mystery (?)** | gamble: bones, teeth, a limb, a fight, a joke | 10% |
| **Elite** | hard wave, elite enemy, Bone Dust | 10% |
| **Appointment (boss)** | every 3rd node, forced | ~8% |

The road is ~15 nodes; node 15 is **The Final Appointment**. You always see
the next 2 nodes and the boss marker, so every fork is a real choice: market
now or shrine first, elite for dust or wave for safety.

## Victory: The Final Appointment

Kill **The Coroner** (combat doc §6: he harvests your effects, you take his
scalpel hand). Victory screen is **Closing Time**: the Obituary — a generated
eulogy from your run's real numbers ("Here lies a reaper who severed 1,204
limbs, feared 3 hands, and spent 40 meat on a heal they didn't need."), then
teeth, then **Night Shift** (NG+) with a stacking modifier, and the road
regenerates longer and meaner.

## The Ledger (death)

Death is a receipt, not a wall:

- **Gold Teeth** for waves survived, bosses banked, milestones.
- **A Grave** (DIVISIVE): your run plants a headstone in the Morgue garden,
  granting +2% meat forever, cap 7 graves. "Haunted by your own failures" is
  the most honest progression system ever shipped.
- **Corpse Cache** (DIVISIVE): half your banked meat is left at the node where
  you died; the next run can walk to it and collect. Greed has GPS.
- The Obituary, anyway. You died funny; you die informed.

## The Morgue (hub)

- **Teeth catalog** (economy doc): boons, weapons, arenas, cosmetics, the good
  music. Fixed prices forever.
- **Trophy rack**: 4 boss parts, worn on the reaper, each a passive. Crafted
  with Bone Dust; banked trophies survive death, *equipped* ones only while you
  live (DIVISIVE: trophies are heavy, you must bank them at the hub between
  runs — or make them permanent and boring. Test both).
- **Grisly Gallery**: a museum of every limb type severed this run-total, with
  counters. The first time you see "Left Femur — 2,140", you will play again.
- **Reaper's Record**: best wave, fastest appointment, most heads, longest
  blackout survival. Records are the cheapest drug in games; we sell them.
- **Second Shift** (prestige, DIVISIVE): reset teeth for a permanent Mortician's
  Key modifier (e.g., all prices −20%, all enemies +10%). Only after first
  victory. Optional, never required, always tempting.

## Progression tracking UI

- Map: lit path, fog, boss marker, node icons (skull = appointment, lantern =
  market, candle = shrine).
- Run journal: pinned cards from the Embalming Table (offers doc §5).
- Death screen: Ledger + Obituary + graves planted + teeth earned, in one
  scroll-free screen. Reading it should take longer than dying took.

## Why this makes "one more run"

- The road has an end you can see, so a run has a *story shape*, not a
  high-score shape.
- Death pays (teeth), plants (graves), and caches (meat), so loss is never
  empty, but it's never *free* either.
- The Gallery and Records are progress you can *see*, and visible progress is
  the whole trick.

## Open questions

- Node count: 15 nodes feels right; is a run 25–35 minutes? Tune waveDuration
  accordingly, not the other way round.
- Do graves cap at 7 because of UI space or math? Decide before implementing.
- Daily seeded run ("The Parish Picks") is stretch content — nice after
  victory exists, never before.
