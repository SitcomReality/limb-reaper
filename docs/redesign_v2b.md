## Overall

There’s a good game in this proposal, but I would **change the implementation order and substantially narrow the first version**.

The distinctive strength is:

> **Positioning causes severing → severing changes the enemy → the player repositions in response.**

That is a compelling combat loop. The weaker material is the surrounding accumulation of currencies, quality tiers, services, taxes, map nodes, and permanent progression. Those aren’t inherently bad, but they’re currently being asked to provide engagement before the distinguishing mechanic has been proven fun.

I’d prototype the combat loop first—not the economy, as currently proposed in [redesign_v2.md:81–89](docs/redesign_v2.md#L81-L89).

## The loop I’d aim for

The strongest version of v2 looks something like:

**Bait an attack → sidestep its recovery → sever an exposed part → enemy behavior changes → decide whether to pursue the dropped limb into darkness → spend the haul on a behavioral upgrade → face a boss that tests the same skills.**

That gives limb pickups, darkness, enemy behaviors, upgrades, and bosses a shared purpose. Several current systems—especially menu services and automatic economic penalties—sit outside that loop rather than strengthening it.

## What I would alter

### 1. Preserve sever-by-angle, but prototype the *control geometry*, not just hit detection

The open question in [redesign_v2_combat.md:112–115](docs/redesign_v2_combat.md#L112-L115) concerns missing hit data, but the larger problem is that continuously chasing, player-facing enemies may never expose their backs. The current enemy movement updates facing toward the player continuously in [EnemyCharacter.js:70–100](js/enemies/core/EnemyCharacter.js#L70-L100).

To make rear severing intentional rather than accidental, enemies need things like:

- attack windups that lock facing;
- limited turning speed;
- recovery windows;
- predictable auto-aim target stickiness.

That creates a readable **bait → sidestep → punish** interaction.

For dense ordinary hordes, I’d consider a simplified hybrid: weapons favor particular parts, while positioning modifies the result. Reserve the full directional anatomy system for elites and bosses, where players can actually read it.

Also specify when nonlethal severing occurs, how repeated arm/leg losses stack, and what AoE, DoT, mines, and chain lightning count as a hit direction.

### 2. Give light exactly one clear gameplay job

“Darkness is a resource” currently isn’t quite true: glow has a radius and modifiers, but no defined spending, depletion, regeneration, or acquisition mechanic. Even Shade counterplay says “spend light” without explaining how in [redesign_v2_combat.md:41–53](docs/redesign_v2_combat.md#L41-L53).

My preferred rule would be:

> **Auto-aim only acquires enemies inside your glow.**

That makes moving the light mechanically meaningful while preserving one-stick controls. Burn Bright then trades acquisition range and reaction time for damage.

I would initially **remove the persistent below-25%-HP dimming**. Combined with enemy pressure and possible encumbrance, it creates a failure spiral: being hurt makes avoiding further hurt harder. Keep hit flicker as feedback, with an accessibility option, rather than another punishment.

### 3. Replace the stack of economic punishments with one contestable threat

Meat weight, Vultures, Hand of Greed, corpse tax, curses, Flayer, and Mirror frequently communicate the same thing: “something you earned will now be taken away.”

Weight is especially problematic because kill income arrives automatically, while the first mid-wave spending opportunity appears at 60% of the wave. Players can therefore become encumbered **before making any hoard-versus-spend decision**. That punishes success rather than creating a choice.

I would:

- cut weight and Vultures from the first prototype;
- keep limb snatchers or Necromancers, because players can pursue, kill, or avoid them;
- A/B one anti-hoarding mechanic later, only if hoarding proves dominant.

If weight survives, attach it to a voluntary decision—such as hauling an optional oversized trophy—or apply it only after a genuine spending opportunity.

I’d also move Vane out of a timed eight-second combat interruption. Either make the cart pause combat and be untimed, or make it a physical interaction in the arena.

### 4. Simplify offers around behavioral identity

Prime/Choice/Select mostly multiplies numerical variants, while the stated pillar says identity should be more than a stat sheet. I’d cut quality rolls initially and retain rarity only if it communicates genuinely different behavior.

Capstones are much better identity devices. I’d use one rule consistently:

- **Three effects in a family:** forge begins favoring that family.
- **Five effects on one weapon:** capstone becomes eligible and remains eligible until taken.

Also avoid making a one-time capstone cost both meat and Bone Dust initially. A player who finally earns their build’s thesis statement shouldn’t miss it because of two independent savings requirements.

Most importantly, define what happens to a paid capstone when the player uses the free reforge or replaces that weapon.

### 5. Make the Coroner answerable through severing

A boss that merely hard-counters the finished build risks making the preceding run feel invalidated.

A better version: the Coroner visibly steals **one** effect, telegraphs its use, and attaches it to a severable body part. The player can remove that part to disable or recover the effect. That makes the climax test the game’s central mechanic rather than arbitrary build suppression.

“The Long Dark” needs a similarly complete alternate ruleset—or should leave the starter boss list. A creature without limbs or a damage-based victory condition currently contradicts the universal boss rules in [redesign_v2_combat.md:87–99](docs/redesign_v2_combat.md#L87-L99).

### 6. Delay most permanent power, but don’t reject meta progression categorically

The map and Morgue are legitimate structures; being familiar doesn’t make them bad. The problem is their timing and incentives. [redesign_v1.md:111–119](docs/redesign_v1.md#L111-L119) says one run should be fun before five runs are—not that meta progression is forbidden.

I’d start persistent progression with:

- horizontal weapon/boon unlocks;
- trophies with one clear ownership rule;
- gallery and records;
- cosmetics.

I’d postpone graves granting permanent meat, Corpse Cache, prestige, and NG+. In particular, repeated early deaths must never be a more efficient progression strategy than attempting a victory.

For the first complete run arc, I’d test **6–9 nodes and roughly 12–20 minutes**, rather than immediately committing to 15 nodes and 25–35 minutes.

## Contradictions worth resolving before implementation

These are rule conflicts, not merely balance concerns:

| Area | Problem |
|---|---|
| **Offer composition** | Weapons are limited to one offer per three waves, but every wave-3+ forge requires exactly one Weapon or Capstone. With no eligible capstone, that rule is often impossible to satisfy. [Offers:10–30](docs/redesign_v2_offers.md#L10-L30) |
| **Capstone triggers** | Three effects of one family and five effects on one weapon are different conditions, especially when families span weapons. [Offers:23–30](docs/redesign_v2_offers.md#L23-L30), [Offers:49–59](docs/redesign_v2_offers.md#L49-L59) |
| **Boss cadence** | Bosses are every third *wave* in one place and every third *node* elsewhere. Nodes 3/6/9/12/15 make bosses 33.3% of a 15-node road, not ~8%. Noncombat nodes also leave the price variable `w` undefined. [Offers:25–28](docs/redesign_v2_offers.md#L25-L28), [Meta:12–21](docs/redesign_v2_meta.md#L12-L21) |
| **Head rewards** | A headshot-sever doubles kill worth, combat grants +2 plus a head pickup, the pickup grants +5, and an open question says heads currently are not meat. Choose one explicit reward equation. [Economy:19–24](docs/redesign_v2_economy.md#L19-L24), [Economy:98–102](docs/redesign_v2_economy.md#L98-L102), [Combat:12–17](docs/redesign_v2_combat.md#L12-L17) |
| **Currency scope** | Teeth “never buy in-run things,” yet buy starting meat and an ice slot. Meat is run-scoped, yet Corpse Cache transfers it into another run. [Economy:8–15](docs/redesign_v2_economy.md#L8-L15), [Economy:81–87](docs/redesign_v2_economy.md#L81-L87), [Meta:34–43](docs/redesign_v2_meta.md#L34-L43) |
| **Bone Dust** | It comes only from elites/bosses, but also from ordinary limb salvage. It is run-scoped but funds post-run trophy crafting without a persistence rule. [Economy:8–15](docs/redesign_v2_economy.md#L8-L15), [Economy:76–79](docs/redesign_v2_economy.md#L76-L79), [Combat:28–32](docs/redesign_v2_combat.md#L28-L32) |
| **Rarity and quality** | Luck and pity still reference uncommon/legendary rarity, while Prime/Choice/Select replaces rarity presentation. Also clarify whether Prime strengthens a curse’s drawback as well as its benefit. [Offers:31–44](docs/redesign_v2_offers.md#L31-L44), [Offers:73–79](docs/redesign_v2_offers.md#L73-L79) |
| **Ice and refunds** | Ice has flat pricing, +50% cart pricing, and “Vane re-raises the price”; thawing is also described as free. “No refunds” conflicts with Select’s refund and the sold-back animation. [Economy:37–40](docs/redesign_v2_economy.md#L37-L40), [Offers:39–44](docs/redesign_v2_offers.md#L39-L44), [Offers:85–88](docs/redesign_v2_offers.md#L85-L88) |
| **Vultures and Shades** | Vultures are both an automatic cart-threshold penalty and a weighted once-per-wave event; Greedy Gait doubles their “damage,” although their defined effect is currency loss. Shades sprint “through the glow” in one section and “through darkness” in another. [Economy:52–69](docs/redesign_v2_economy.md#L52-L69), [Combat:43–47](docs/redesign_v2_combat.md#L43-L47), [Combat:60–64](docs/redesign_v2_combat.md#L60-L64) |
| **Trophies** | Boss heads directly yield trophies, boss parts appear on ice for free, and trophies are crafted with Bone Dust. Equipped trophies disappear on death, but banking happens at a hub reached after death. Choose one acquisition and banking lifecycle. [Combat:87–92](docs/redesign_v2_combat.md#L87-L92), [Offers:27–28](docs/redesign_v2_offers.md#L27-L28), [Meta:46–53](docs/redesign_v2_meta.md#L46-L53) |

A few additional specifications will prevent implementation disputes: purchase limits per forge, prices for Weapons/Perks/Curses, weapon replacement rules, rounding, whether torso rewards occur per hit or per kill, and whether instant-kill rear headshots exclude bosses.

## Recommended revised rollout

1. **Combat/light sandbox:** facing locks, target stickiness, one severable normal enemy, one limb snatcher, lit-target acquisition behind an A/B flag.
2. **One dismemberable boss:** removing an arm changes its safe zones; removing legs changes its movement pattern.
3. **Behavioral builds:** starting weapon/boon identity, effect families, one early capstone.
4. **Economy A/B:** baseline without weight, then one anti-hoarding mechanism at a time.
5. **Short complete road:** a final boss, victory, records, and immediate restart.
6. **Only then:** expanded map, hub, permanent power, NG+, and additional services.

If there's any meta progression, it should be limited to unlocking a few distinctive things like new characters -- a first run on a fresh 'save' should be pretty similar to the 1000th run on the same machine. There shouldn't be a detailed meta economy/currency. 

Finally, I’d treat forge decision time and death-screen reading time as diagnostics, not targets. Four seconds may mean deliberation—or illegible cards; ten seconds may mean engagement—or delayed restart. Better success signals are deliberate flanking, voluntary limb-chasing, players reaching and enjoying capstones, understanding why they died, and choosing to restart immediately.

**The central recommendation is simple: prove that severing and moving the light are fun before building systems whose job is to make another run necessary.**