# Redesign v2 · Combat — "Severance is information"

Companion to [redesign_v2.md](./redesign_v2.md). Combat stays one-stick: move,
auto-aim, auto-fire. Everything below changes *what the world does*, not how
you hold the stick.

## 1. Severance 2.0 — where you hit decides what flies off

Today a kill is a kill and the limbs are decoration. v2: the hit *angle* picks
the limb, and the missing limb changes the enemy.

| Hit from… | Severs | Enemy consequence | Spectacle |
|---|---|---|---|
| Behind | head | instant kill, +2 meat, head pickup | head rolls, keeps your headlamp company |
| Flank | arm | shooter loses its gun (melee only), melee loses 50% dmg | arm arcs away, still twitching |
| Ahead of the knee | leg | speed −45%, becomes a crawler, *lower profile in the dark* | it keeps coming. slower. |
| Torso | nothing | +25% meat burst | it just gets angry |

The crawler/light interplay is the cruelest joke in the doc and we love it:
cripple something in the dark and it becomes harder to see. Sever legs for
control or safety, arms for answers, heads for money. The auto-aim picks the
target; *you* pick the angle by where you stand. That is the whole game now.

**Curses of the limbs (DIVISIVE):** some severed limbs are dangerous to touch —
Ticking Thigh (explodes), Hand of Greed (steals 10 meat), Cold Toe (slows you
for 3s). Pickup becomes a read, not a reflex.

## 2. Limb pickups and the limb economy

- **Heads**: meat + score. The only pickup that feeds the Obituary.
- **Arms/legs**: small meat. Also *ammo* for the Bone Dust salvage at capstones.
- **Cursed limbs**: see above.
- **Limb snatchers** (new enemy): runs off with a head you just made. Chase it
  for 3 seconds or lose it. Movement is the skill; this is the skill's boss.

Corpse tax (DIVISIVE): a corpse left on the ground 20s rises as a **Grudge**
walker (half stats, worth nothing, only wants you). The weight rule and the
corpse tax are the same argument at different scales: *nothing is free, not
even what you killed.*

## 3. Light and darkness

Your headlamp is the sun. **Glow** is a stat (radius, today implicit).

- Taking damage flickers the lamp; at <25% HP it dims 30%. Dying light, literal.
- **Shades**: enemies that pause at the edge of your glow and sprint through
  it. You fight them by *moving the light*, which is movement, which is the game.
- **Burn Bright** (boon/curse): +25% damage, −30% glow. Power you can see the
  cost of.
- Blackout events (§5) remove all glow sources but yours for 12 seconds.

The arena is pitch black; the lamp is a budget. Every build answers the
question "what are you willing to fight in the dark to afford?"

## 4. Enemy behaviors (existing types get a job; new types get a personality)

Existing (from `EnemyConfigs.js`): basic, fast, tank, bomber, ranged_1,
ranged_2, boss variants. Their abilities today: melee, explode, shoot, snipe.

| New | Behavior | Counter |
|---|---|---|
| **Flayer** | tries to steal *your* equipped effect (temporarily disables it) | kill fast; effects on ice are safe |
| **Shade** | waits at glow edge, sprints through darkness | keep moving, spend light |
| **Bleeder** | leaves a damage pool where it dies | don't stand in your own harvest |
| **Necromancer** | reanimates corpses (Grudges) before the tax is due | heads first, questions later |
| **Butcher (elite)** | harvests nearby mooks, grows; drops a meat piñata on death | the piñata is the point |
| **Mirror (elite, DIVISIVE)** | copies one of your effects against you | you fight your own build |

Sniper change: a visible telegraph beam (a line of light) before the shot. In a
game about light, "the dark shoots at you" is unfair; "the dark shows you
where it shoots from" is fair and beautiful.

## 5. Wave events (one per wave, weighted; never on wave 1)

| Event | What happens | Why it's fun |
|---|---|---|
| Meat Rain | limbs fall from the sky for 10s | feast, weight rule panics |
| Blackout | all glow but yours, 12s | the game becomes a heart rate |
| Blood Moon | enemies +30% speed, worth ×2 | greed vs fear, live |
| Cattle Truck | a container drops 6 tanks at the gate | a wall of meat |
| Hand Parade | 30 hands crawl at you, harmless, each +1 meat | absurd, delightful |
| Vultures | 10% of unspent meat vanishes at cart close | spend or bleed |
| Torchlight | +50% glow for the wave | mercy, and it teaches the rule |

Events are why the second run of the same node is not the same wave.

## 6. Bosses are appointments, and you schedule their limbs

Bosses have **limb HP** and **head HP**. Sever an arm: its sweep attack is
gone. Sever both legs: it crawls, and its head is suddenly at your knee height.
Take the head: the run's biggest meat piñata in history, Bone Dust, and a
**trophy** (a wearable boss part).

- The Coroner (Final Appointment) harvests *you*: your equipped effects are the
  loot table; his scalps read your build and counter it. You win by taking his
  scalpel hand, at which point the room lights up — the only full-light moment
  in the game, and it means you did it.
- Boss list (v2 starter): The Coroner, Dr. Split, Auntie Vena Cava, The Organ
  Donor, The Long Dark (a darkness itself; bring light, not damage).

## 7. The dead weapon classes come back as weapons

`ChainLightning`, `OrbitalMines`, `SpinningBlades` were never deleted, only
unemployed. They become the weapon archetypes of the offer system:

- **Scythe** (arc, high sever, short reach) — the theme's namesake.
- **Tesla** (ChainLightning) — anti-crowd, loves multi-shot.
- **Mines** (OrbitalMines) — zoning, loves trails.
- **Blades** (SpinningBlades) — orbit body, your own moving dark.
- **Kite gun** (slot 2, today's BackwardProjectile) — stays. It is good.

## Open questions

- Sever-by-angle needs hit data we may not store; prototype the cheapest
  version (relative facing at impact) before the honest one.
- Grudge rising: does corpse tax feel mean at wave 12 or brilliant? Test both.
- Burn Bright trades glow for damage — is that a boon or a curse? (Both. That's
  why it's a Dark Bargain.)
