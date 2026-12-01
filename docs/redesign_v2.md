# Redesign v2 — "The Mortuary Road"

Date: 2026-11-19. Status: design only, nothing implemented.
Companion docs: [economy](./redesign_v2_economy.md) · [combat](./redesign_v2_combat.md) ·
[offers & UI](./redesign_v2_offers.md) · [meta & victory](./redesign_v2_meta.md).

## The pitch

Limb Reaper is one great mechanic (severing limbs in the dark, lit only by your own
head) wrapped in a tech demo loop. v2 turns the loop into a *game*: a run is a
journey down **The Mortuary Road** — a branching map of appointments, each one a
wave, each wave ending in a decision — and the run ends either at **The Final
Appointment** (a real victory) or at the mortuary's door, richer in teeth and
graves than you died.

The goal is the feeling, not the features: *"I must do another run."*

## The feeling we are designing for

Five hooks, in order of importance. Every idea in the companion docs ladders up
to one of these:

1. **Identity** — your build is a *who*, not a stat sheet. Decided in the first
   60 seconds, reinforced by every offer, visible on your reaper's body.
2. **Tension** — meat is heavy, the dark is hungry, every purchase is a
   betrayal of some other want.
3. **Spectacle** — severing is information: what flies off changes the fight.
   Bosses are dismembered on purpose.
4. **Destination** — you can see the end of the road. Progress has a shape;
   death has a ledger.
5. **Meaning** — death is content: teeth, graves, gallery rows, records.

## Design pillars (carried over and new)

From v1, still law:

- One stick. Movement is the skill; aim and fire are automatic.
- Every wave ends with a decision that changes *how you play*, not just numbers.
- Minute one contains a kill, a pickup, and a choice. First forge ≈ 20s.
- Never ship a HUD slot that can read `undefined`.
- Tune by feel; `WaveManager.waveDuration()` is the dial.

New for v2:

- **Darkness is a resource.** Your headlamp is your only mortgage. Light shrinks,
  spends, and can be traded for power.
- **Meat is a decision.** A currency you must choose to spend is a currency that
  makes you feel clever. A currency that makes you *slow* is a currency that makes
  you feel alive.
- **Severance is information.** Losing an arm is not a cosmetic; it is a
  debuff the enemy has to live with. So do you.
- **Death is content.** Every corpse plants something that outlives the run.

## The loop at a glance

```
THE MORGUE (hub: teeth shop, trophy rack, grisly gallery, records)
  └─ pick your APPOINTMENT route on THE MORTUARY ROAD (branching map)
       └─ NODE: wave (fight) / market / shrine / mystery / elite / boss
            ├─ mid-wave event (blackout, meat rain, vultures…)
            ├─ wave ends → THE EMBALMING TABLE (offers: cards + services)
            └─ next node…
                 ├─ reach THE FINAL APPOINTMENT → kill THE CORONER → victory
                 └─ die → THE LEDGER (teeth, grave, corpse cache) → back to hub
```

## What we digested from the inspiration shots (and how we do it differently)

| Inspiration feeling | Their expression | Ours |
|---|---|---|
| Lock what you love | shop item lock + paid reroll | **Put it on ice**: freeze one offer per node, Vane re-raises the price |
| Build slots you feed | power-up grid + equip slots | **Trophy rack**: 4 boss parts worn on the reaper, each a passive |
| Capstone after 5 upgrades | tower capstone text | **Capstone offers** at 5 effects on a weapon: the weapon becomes a thing |
| Quality tiers | Great/Good quality mods | **Prime / Choice / Select** meat-grading rolls on every card |
| Deck with banish | banish/skip/reroll footer | Services row: banish, reroll, ice, patch-up — all priced in meat |
| Run summary | score + multipliers | **The Obituary**: generated eulogy from your run's gore statistics |

Nothing is copied; the *feelings* are. The screenshots show UIs; we are
designing a world.

## Rollout order (each step playable alone)

0. **Nothing yet.** This doc set is the plan.
1. Economy v1: meat sinks/sources, weight rule, Vane's cart (no map yet).
2. Severance 2.0 + limb pickups + 4 new enemy behaviors (combat doc §1–3).
3. Offers v2: card taxonomy, Prime/Choice/Select, services row, capstones.
4. Light & darkness: glow stat, blackout event, shades.
5. The Mortuary Road + The Final Appointment + The Ledger.
6. The Morgue: teeth shop, trophy rack, gallery, Night Shift (NG+).

## How we'll know it worked (playtest signals)

- Median run length moves from "1 wave" to 6+ nodes; ≥10% of runs reach the
  Final Appointment.
- Forge decision time ≥ 4s on ≥ 80% of waves (the offer was worth thinking
  about) and ≤ 0 free/affordable-option waves.
- Players name their build out loud ("oh this is a *burn bright* run").
- Death screen read time > 10s (they're reading their obituary, grinning).
- "One more run" is said at least once per session. Unmeasurable, but you'll
  hear it.

## Open questions (whole project)

- Is meat weight a delight or an annoyance at 3am? Playtest early, cut fast.
- Do curses (Dark Bargains) belong in a game whose runs are already loss-averse?
- How much map memory do we persist between sessions? (See `SaveManager`
  migration rules — payload shape changes need a migration.)
