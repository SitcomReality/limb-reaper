# Redesign v2 · Economy — "Meat is a decision"

Companion to [redesign_v2.md](./redesign_v2.md). All numbers are starting dials,
tuned by feel per v1 rule 5 — the wave budget stays the master dial.

## Three currencies, three jobs

| Currency | Scope | Earned | Spent on | Feels like |
|---|---|---|---|---|
| **Meat** | in-run | kills, limb pickups, events | forge effects, heal, services, Vane's cart | cash in your pocket, heavy |
| **Bone Dust** | in-run | elites, boss limbs, capstone salvage | capstones, trophy crafting | the good stuff, rare |
| **Gold Teeth** | persistent | death, victories, milestones | Morgue shop: boons, weapons, arenas, cosmetics | your legacy |

Rule: one currency per scope. Meat never buys permanent things; teeth never
buy in-run things. Two scopes, no leakage, no inflation between them.

## Meat: sources and sinks (wave `w` dials)

Income (a basic walker is worth 10 today; keep that base):

| Source | Amount |
|---|---|
| Kill | enemy `worth` (10–30), ×2 on headshot-sever |
| Head pickup | +5, and heads are the *only* pickup that also feeds the score |
| Wave-clear bonus | `6 + 2w` |
| Mid-wave event | 0–150 (see combat doc §5) |
| Elite / boss | 50–200 + Bone Dust |

Sink (starting dials):

| Sink | Cost |
|---|---|
| Forge effect card | `(20 + 3w) × (1 + 0.2w)` (today's formula, keep) |
| Forge stat card | `10 + 2w` |
| Patch-Up (heal 40%) | `12 + 3w` |
| Reforge slot | free (v1 law: experimenting is reversible) |
| Banish a card | `15 + 2w` |
| Reroll a card | `20 + 3w`, ×2 each reroll this wave |
| Put it on ice (lock) | `25 + 4w`, holds until you thaw it |
| Vane's cart item | `30 + 5w`…`90 + 10w` by tier |
| Capstone offer | Bone Dust 3 + meat `40 + 5w` |

Break-even sketch: wave 3 clears ≈ 14 kills × 12 avg + bonus ≈ 175 meat against
~75–150 of sensible spend. That leaves ~50 meat of *deliberate* hoard each wave
— exactly the amount the weight rule (below) makes you feel.

## The weight rule (DIVISIVE)

Carried meat slows you: each 50 unspent meat = −2% move speed, capped at −15%.
Meat you *own* is meat you *drag*. Effects:

- Spending is relief, not loss. The forge becomes a joy.
- Hoarding is a real build ("Greedy Gait" boon removes the penalty but doubles
  vulture damage — see below).
- The HUD shows a tiny ham icon next to the meat counter when encumbered.

If playtesting says it annoys, the fallback is "interest": unspent meat earns
+5%/wave under the Usurer boon instead. Same tension, gentler.

## Vane's cart (mid-wave market)

Once per wave, at ~60% of the wave clock, **Uncle Vane** rolls his cart through
the dark behind a paper lantern. Three items, 8 seconds, then he leaves.

- Stock: one effect, one perk, one oddity (cursed limb, torch, meat lump).
- Ice rule: one cart item per node can be frozen for later at +50%.
- Vultures (DIVISIVE event): if you own >150 meat when the cart leaves, a
  swarm takes 10%. Meat you refused to spend is meat you lose. The cart and the
  weight rule are the same argument, shouted.

## Anti-inflation

- Prices scale with `w`, income scales with kill count and `worth` drift. Both
  are exponential-ish; watch the ratio `income / effect cost` and keep it
  between 2.5 and 4 for waves 3–8.
- No meat ever leaves the run early: no "sell stats", no refunds. Reforges are
  free because *indecision is the tax we already charge*.
- Bone Dust cannot be bought with meat, only taken from elites/bosses. It stays
  rare or capstones stop meaning anything.

## Gold Teeth (persistent)

Earn: 1 per boss limb banked, 5 per victory, 1 per 3 waves survived (paid at
death), bonus for obituary milestones ("first decapitation", "10,000 limbs").
Spend (Morgue catalog, examples): new boon 40 · new weapon 60 · new arena 30 ·
"start with 50 meat" 25 · "extra ice slot" 35 · cosmetic hat 15 · "the good
music" 50. Teeth prices are *fixed forever*; that stability is the point.

## What this fixes about the current loop

- Today the forge is the only sink and healing is free-ish (a health card among
  stats). Now healing competes with power at every node, and meat has a
  *physical* opinion about being carried.
- Today a wave's economy is "kill things, get 4 cards and 2 effects." Now it is
  kill → hoard or spend → cart temptation → event taxes → forge decision, with
  teeth waiting at the end of the road no matter how it ends.

## Open questions

- Does the weight rule survive mobile playtests (one stick, sweaty thumbs)?
- Should heads, the score-feeding pickup, *also* be meat? (Current design: no.)
- Capstones costing Bone Dust *and* meat: is that two taxes on one card?
