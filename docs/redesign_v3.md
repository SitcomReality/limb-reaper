# Redesign v3 — "The Night Harvest"

Date: 2026-12-01. Status: implemented and verified. This supersedes the v2 plan
where they conflict. The v2 series is kept as the idea archive it is.

## What this pass changes

One run is now a **9-wave night harvest with an ending**. Meat actually drops
when things die, limbs you cut off before death are worth picking up, and the
harvest chain rewards killing fast. Two slots are grown into **effect families
with capstones**; bosses hand over **relics** that change how a run plays; each
wave is preceded by a two-door **omen** choice. Death and victory both pay
**teeth**, which unlock *more things to play with* — never more power.

What v2 got right and we keep: severance should matter, the run needs a visible
end, builds should be behaviour. What v2 got wrong and we cut: the branching
node map, meat weight, vultures, corpse tax, three-tier rarity rolls, banish/ice
services, and any permanent stat power. The loop stays one stick, auto-aim,
auto-fire, 10–15 minutes.

## The loop

```
START → BOON (3 cards; one signature effect)
   └─ WAVE 1..9, three acts
        PLAYING ── wave clear ──► WINNING
          └─ boss wave? ──► RELIC (pick 1 of 3)
        └─ FORGE (effect / temper / heal offers, services, per-slot graft+reforge)
        └─ OMEN (pick 1 of 2 for the next wave)
        └─ WAVE_READY
   ├─ die ──► THE LEDGER (run summary, teeth, records)
   └─ wave 9 boss (The Last Sheaf) ──► VICTORY (teeth, records, new run)
```

## 1. Economy: meat, dust, and the harvest chain

Two run currencies, one persistent currency. Each has one job.

| Currency | Scope | Earned from | Spent on |
|---|---|---|---|
| **Meat** | run | kills, heads, amputated limbs, wave clear | forge offers, heal, reroll, graft, capstones |
| **Bone Dust** | run | main bosses (3), final boss (5), mini-bosses (1) | capstones (2), grafts (1) |
| **Teeth** | permanent | run end: 1/wave + 3/boss + 10/victory | Ossuary unlocks (content, not power) |

**Kill meat is now real.** `EnemyCharacter` has always carried a `worth` stat
that nothing awarded. A kill pays `round(worth × 0.6)` before modifiers.

**Heads are the payday.** Every corpse drops a head worth 5 meat (boss heads
50); every other limb is a 1-meat pickup. Cutting a part off *before* the kill
pays immediately and drops the part where the fight is, so a fight that removes
arms is a fight that pays for itself. This reuses the physics limbs the game
already spawns instead of inventing a pickup item.

**The harvest chain.** Kills within 2.5s of one another build a chain. Each
chain step adds +5% meat, capped at +100% at chain 20. The HUD shows the chain
when it is ≥ 2. This is the combat/economy interaction: the fastest, most
aggressive play is also the richest play.

**Wave clear** pays `8 + 3w` meat. An omen may add or multiply any of this.

**Prices** (meat, wave `w`):

| Sink | Cost |
|---|---|
| Effect card | `30 + 8w` |
| Temper card (stat) | `20 + 5w` |
| Patch-Up (heal 40%) | `16 + 4w` |
| Reroll | `20 + 6w`, ×2 for each extra reroll this forge |
| Graft (random effect into a chosen slot) | 1 Bone Dust |
| Capstone | 2 Bone Dust + `30 + 6w` |

The intent: early waves buy two things; late waves buy two or three, and a
capstone is always a genuine saving decision.

## 2. Builds: three families, capstones, tempers

Eleven effects, three families. Each weapon slot holds up to **4 distinct
effects**.

| Family | Colour | Effects | Behaviour |
|---|---|---|---|
| **PYRE** | orange | Blast (AoE), Cinder (DoT), Firetrail, Ember Pool | area denial, burn, chain explosions |
| **STORM** | cyan | Arc (chain), Static Field (aura), Split Shot (multi) | crowds, arcs, screen-filling shots |
| **REND** | green | Pierce, Bone Tithe (execute), Leech (lifesteal), Harvest Edge (sever bonus) | precision, sustain, more limbs |

**Capstones** unlock when a slot holds **3 effects of one family**. The forge
offers the capstone once, for dust + meat; it is not automatic, so the player
chooses the moment.

| Capstone | Family | Effect |
|---|---|---|
| **CONFLAGRATION** | Pyre | Kills with this slot explode and leave a burning pool |
| **TEMPEST** | Storm | Every 3rd hit with this slot calls a lightning nova (5 targets) |
| **REAPER'S DUE** | Rend | Hits mark targets for 5s; marked targets take +35% damage and pay +15 meat on death |

**Tempers** replace the 75-card rarity lottery. The forge offers fixed,
readable stat cards (`+8% damage`, `+22 max health`, `+0.2 move speed`, …) at a
flat cost. Rarity is reserved for effects' families, where it means something.

**Build-seeking offers.** Effect offers are weighted by the families already on
your weapons (3× weight for a family you have 2+ of, 2× for 1). If a capstone is
eligible, it is added as a card. Duplicates of a card are never offered twice in
one forge.

**Reforge** (free) clears a slot's effects *and* capstone. **Graft** (1 dust)
adds one random effect to a chosen slot, so dust can finish a build the RNG
refused to.

## 3. Relics: what the bosses leave behind

After each main boss, pick **1 of 3 relics** instead of a weapon effect. Relics
are run-long and can bend the build.

| Relic | Effect |
|---|---|
| **Second Heart** | Revive once at 60% HP |
| **Meat Hook** | +50% pickup radius; parts inside 6 units drift to you |
| **Grave Bloom** | Every 10th kill heals 12 HP |
| **Thorn Rosary** | Reflect 120% of damage taken back at the attacker |
| **Butcher's Due** | +40% meat, −15% max HP |
| **Long Thirst** | +5% lifesteal, +1 HP per kill |
| **Widow's Bell** | Heads are worth double and heal 3 |
| **Carrion Burst** | 25% of kills explode for 60 damage |
| **Bone Dice** | First reroll each forge is free; +1 dust per boss |
| **Lamp of the Vigil** | +30% glow intensity, +10% pickup radius |

Some relics are locked behind teeth in the Ossuary. Relics are re-applied on
`CONTINUE`.

## 4. Omens: the two doors

After every forge, choose 1 of 2 omens. It applies to the next wave only.

| Omen | Effect |
|---|---|
| **Blood Moon** | Enemies +30% speed; meat ×1.6 |
| **Lantern Wake** | +60% pickup radius; heads worth double |
| **Cattle Truck** | +8 enemies; meat ×1.35 |
| **Still Air** | Enemies −25% speed; +30% damage |
| **The Tithe** | +2 Bone Dust at wave end; enemies +20% max HP |
| **The Feast** | Heal 30% now; enemies +15% damage |
| **Long Night** | Wave lasts 20s longer; meat ×1.4 |
| **Butcher's Round** | +15% sever chance; enemies +15% speed |

Omens are the run's variety valve: same wave, different fight. They are also
economy choices — greed for meat versus safety.

## 5. Run structure and victory

- **9 waves, 3 acts**: GLEANING (1–3), RENDERING (4–6), THE LAST SHEAF (7–9).
- Boss waves: 3, 6, 9. Wave 9 boss is **The Last Sheaf**, a 1,800 HP composite
  that enrages once at 50% (speed +30%, summons a wave of adds). Collecting its
  head wins the run.
- Normal waves end on the clock; boss waves end when the boss head is collected
  (existing behaviour, kept because carrying the head out is the point).
- **Victory** shows the run summary, teeth earned, and the new records.
- **Death** shows the same ledger. Both buttons start a fresh run.

## 6. Meta progression: the Ossuary

Persistent save: `localStorage['limb_reaper_meta_v1']`.

- **Teeth**: 1 per wave survived + 3 per boss killed + 10 on victory. Paid on
  both death and victory. Never spendable on in-run power.
- **Unlocks**: boons and relics, horizontal only. A fresh save starts with 4 of
  7 boons and 6 of 10 relics; the rest are bought with teeth. No unlock makes a
  run stronger, only different.
- **Records**: runs, victories, best wave, best kills, total kills, total meat,
  total limbs harvested. Shown in the Ossuary.
- **Gallery**: per-enemy-type kill counts, so the collection grows while you
  play. (This is the one v2 idea that survives unchanged.)

## 7. Combat feel changes

- **Wounds are information.** Lose a leg: 40% slower (both: 70% slower). Lose an
  arm: 35% weaker melee (both: 65%). Ranged enemies lose their shot when both
  arms are gone. Bosses are subject to the same rules.
- **Combo feedback**: chain counter, gold meat popups, and a small screen-edge
  pulse at chain 10+.
- **Final boss beat**: at 50% HP it enrages, the arena flashes, and it summons.
- **Sniper telegraph**: a visible beam before the shot (fairness fix).

## 8. Deliberately not built

No branching node map, no hub, no meat weight, no corpse tax, no vultures, no
Prime/Choice/Select, no banish, no ice, no grave/corpse-cache, no NG+, no
permanent stat power. Those are interesting arguments, not this game's loop.

## 9. Completion checklist (this is the definition of done)

- [x] Kill meat, head/limb pickups, wave bonus, harvest chain all award through
      one `EconomyManager`; HUD shows meat, dust, chain.
- [x] 9-wave run with three acts, boss waves at 3/6/9, final boss, victory state
      and victory screen.
- [x] Death and victory both award teeth and update persistent records.
- [x] Effect families, capstones, capped slots, family-weighted offers, temper
      cards, free reforge and dust graft all work from the forge UI.
- [x] Boss relic choice works and relic effects are observable and persisted.
- [x] Omen choice works, applies its modifiers for one wave, and is persisted.
- [x] Ossuary screen: teeth, records, gallery, boon/relic unlocks.
- [x] Wounding consequences and sniper telegraph are in.
- [x] Save migration: old v1/v2 run saves load with sane defaults instead of
      crashing; new fields round-trip through CONTINUE.
- [x] `webgame_check` 0 errors / 0 warnings; `webgame_smoke` 20/21 (known canvas
      limitation); a committed scenario covers the new loop end to end.
- [x] `docs/` and `AGENTS.md` describe the actual game; commits are layered and
      each one leaves a playable tree.

## 10. Verification (2026-12-01)

- `webgame_check`: 0 errors, 0 warnings (207 files, 157 imports, 23 assets).
- `webgame_smoke`: 20/21, only the known WebGL-vs-2D-canvas check.
- `test/v3-loop.mjs`: full boon → forge → omen → boss relic → final boss →
  victory → teeth run; all game assertions pass.
- Ad-hoc browser scenarios (gitignored under `.artifacts/verify/`) verified:
  kill/limb/chain economy, forge purchases + capstone combat (Pyre pool, Storm
  nova, Rend mark), relic combat (Second Heart, Bone Dice), omen modifiers and
  cleanup, Ossuary unlocks, death/victory ledgers, final-boss enrage, CONTINUE
  round-trip (stats not doubled) and legacy v2 save migration.
- Tuning datapoint from a stationary wave-1 run: 9 kills, 100 meat, 3 heads,
  3 limbs collected. That buys one effect + one temper + heal, or two effects —
  the intended early tension.

## 11. Tuning questions to answer in playtests

- Is chain meat legible at 20 enemies on screen, or is the floating text noise?
- Is 3 effects the right capstone trigger, or one wave too late?
- Does the omen choice read as a decision or as a chore between waves?
- Are two purchases per forge enough to make a build feel authored by wave 6?
- Does the Last Sheaf's enrage read, or does it just feel like more HP?
