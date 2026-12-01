# The honest verdict first

This is a well-*organized* document that would produce a *bad game*. It's the most dangerous kind of AI output: internally consistent, performatively self-aware ("nothing is copied; the *feelings* are"), and quietly wrong at the foundation. Let me be specific about where.

## Two contradictions the doc never resolves

**1. You told me "no meta progression." The doc is ~40% meta progression.**
Gold Teeth, the Morgue, the trophy rack, the grisly gallery, the Reaper's Record, graves that grant +2% meat forever, Night Shift NG+, a persistent Corpse Cache. That's not "no meta progression" — that's *Vampire Survivors with extra steps*. Either your constraint is real (then all of that dies) or it isn't (then say so). A design doc that quietly overrides the project's stated identity is worse than no design doc.

**2. You told me "silly." The doc is mortuary-portentous.**
"The Mortuary Road." "The Final Appointment." "The Coroner." "Death is content." A *generated eulogy*. This isn't silly — it's somber and self-important. Your actual game (from the screenshots) is a glowing-head stick figure bouncing around a cobblestone field popping blob-zombies with cartoon sound effects. The doc swapped *fun splode-fest* for *funeral procession*. That's a tonal regression dressed as an upgrade.

# What's genuinely strong (keep, protect)

Don't let my grumpiness bury the real ideas. Three of these are worth building a game around.

| Idea | Why it's real |
|---|---|
| **Severance is information** (hit angle → limb → behavior change) | This is a *mechanic*, not a feature. Positioning becomes decision-making. It's the one thing here that could carry a game. |
| **The crawler/light interplay** (sever legs → lower profile → harder to see in the dark) | Genuinely cruel, genuinely emergent. It's an interaction that *only this game* could produce. The doc is right to love it. |
| **The final boss counters your build** (The Coroner harvests *your* effects) | A boss that reads your run and weaponizes it is a real climax. |
| **"No HUD slot may read `undefined`" / "minute one contains kill + pickup + choice"** | These are falsifiable craft laws. This is what good design-doc writing sounds like. Note the contrast with the rest. |

Everything else is scaffolding around these three.

# What's trite (cut it)

This is where the slop lives. I'll name the tell for each so you can spot it next time.

**The Slay-the-Spire map.** The doc literally writes *"Slay-the-Spire-shaped but mortuary-themed."* That sentence is the whole problem. When a design borrows a skeleton and paints a theme on it, the theme becomes decoration and the design becomes *someone else's game*. A branching node map with 50% combat / 12% market / 10% shrine / 10% mystery / 10% elite is the *most* borrowed structure in modern roguelikes. If you build it, every player's brain will file your game under "another StS clone" in four seconds and you'll never get it back.

**The three-currency trichotomy.** Meat (in-run) / Bone Dust (in-run rare) / Gold Teeth (persistent). This is the universal "one current, one rare, one permanent" table. Every roguelike deckbuilder tutorial makes this exact table. It's not wrong. It's *nothing*.

**Prime / Choice / Select.** This is Common/Uncommon/Rare with meat-grading names. The doc frames it as "makes the same card feel like three cards and costs almost nothing to generate" — that's a confession that it's a cheap multiplier wearing a costume.

**The services row** (heal / banish / reroll / lock). StS's exact shop footer. The doc's own comparison table admits the inspiration.

**Capstones at 5 effects.** Admittedly lifted from a tower game. Fine idea, zero originality.

**"One more run is said at least once per session. Unmeasurable, but you'll hear it."** This is the *thesis statement of AI slop*: an unfalsifiable claim presented as a success metric, delivered with a wink. A design doc that ends its success criteria on "you'll hear it" is a design doc that has stopped thinking.

**The Obituary / generated eulogy as a pillar.** Cute garnish. Elevating it to one of five core "feelings" is the tell of a machine that thinks *novelty of presentation* = *design*. Death screens that generate text are becoming the new "procedural lore."

## The tone itself is a red flag

Look at the register: *"the cruelest joke in the doc and we love it"* · *"the most honest progression system ever shipped"* · *"Records are the cheapest drug in games; we sell it"* · *"the piñata is the point."*

That's the breathless self-congratulation you flagged. It *tells* you the idea is brilliant instead of letting the mechanic argue for itself. Good design docs are flat and falsifiable ("at wave 5 you can afford one service and one card, not both" — that's a *good* sentence, buried among the bad ones). When a doc starts congratulating itself, the ideas have stopped earning their keep.

# The deeper problem: system sprawl

Count the systems: Meat · Meat *weight* · Bone Dust · Gold Teeth · Vane's Cart · Vultures event · Corpse Tax · Grudges · Curses/Dark Bargains · Glow stat · Shades · Blackout · Quality tiers · Capstones · Services · Trophy Rack · Graves · Corpse Cache · the map · the hub · NG+.

That's **21+ interacting systems** for a *one-stick, auto-aim, web-based* game with two weapon slots. Every one is "cool in isolation." Together they're an un-tunable, unshippable, un-fun hydra — and you'd spend six months balancing an economy for a game whose core fantasy is *"pop a hundred zombies with a glowing stick."*

The doc is **90% economy and meta, 10% combat feel**. Look at your screenshots. What that game needs is *juice*: impact frames, squash-and-stretch, screen shake, gore particles, satisfying pop audio, readable silhouettes against the dark. Not a map. Not a tooth shop.

**Right order of work:** make one wave feel *incredible* → make 6 waves of escalating absurdity feel like an arc → *then* maybe, a map.

---

# A reframing: absurd, esoteric, and it deepens the core instead of adding to it

Here are three, then I'll build out the one I'd actually ship.

**A. "GHOUL FOOD" — the cursed banquet** *(my pick)*
The apocalypse is over. You are a *death's-head chef streaming a cooking show to demons*. Zombies are *produce*. Severing is *butchery*. The Forge is *the kitchen*. "Meat" is **meat** — literal. Sploding swarms is *prep work*. Light is your *ring light*. Capstones are *signature dishes*. The boss is the **Health Inspector** and the **Yelp Demon**. Tone: loud, gross-out, slapstick, joyful. Reframes every existing system without inventing a new one.

**B. "NIGHT SHIFT" — the Grim Reaper's unpaid intern.** The apocalypse was a *clerical error*. You process souls with paperwork. Sploding zombies = stamping forms. Absurdly bureaucratic and dry. Less visual, but hilarious if you commit.

**C. "FOUND FOOTAGE" — you're being filmed.** A narrator commentates your run and is *sycophantic and wrong* — a direct parody of the very voice in this design doc. Too clever by half, but it's funny that the fix for AI slop is a game that mocks AI slop.

## Building out GHOUL FOOD

### The one mechanic that replaces all 21 systems: **APPLAUSE**

The doc wants "spectacle" as a feeling but has no mechanic for it except a post-hoc eulogy. Give it a *live resource*.

**Demons are watching. Applause is power.** Your damage, move speed, and light radius scale with how *chaotic* the last two seconds were — how many *different* parts were in flight at once, how *big* the chain reactions were, how many enemies you popped in one blast. Style is mechanically rewarded *while you play*, not summarized after you die.

Why this is better than the whole economy:
- It **replaces** Meat weight, the obituary, the gallery, and the records — spectacle *is* the score *and* the feedback *and* the progression meter.
- It makes the core fantasy (*"sploding swarms"*) the literal win condition. Pop a hundred zombies in a chain reaction, the crowd goes wild, you get *stronger*. Kill carefully and quietly, you starve.
- It's computable from what you already have: limbs in flight, particle count, enemies killed within N seconds. No new systems.

**The judge:** a **Yelp Demon** appears mid-wave, *rates your last splode out of five skulls*, and hands you a buff or a mocking debuff. Now the game has a *character* who watches you, and your run has an audience. This is your "identity," "spectacle," and "meaning" pillars solved with one funny, emergent mechanic instead of three meta-currencies.

### Upgrades that are verbs, not numbers

Kill "+8% splash damage." Kill "Range Modifier +6%." Those are spreadsheet cells. Write upgrades that create *situations*:

| Upgrade | What it does | Why it's interesting |
|---|---|---|
| **The Pass** | Severed parts slide toward you along the floor — *and* slide toward enemies when you're facing away | You manage a magnet you can't fully control |
| **Mise en place** | Parts you don't collect *pile up*; you can detonate the whole pile at once | Turns cleanup into a stored nuke. Hoard or harvest? |
| **Flambé** | Your headlamp leaves a fire trail where you walk; crossers ignite | Movement *is* the weapon — deepens the one-stick skill |
| **Family Meal** | Power scales with *variety* of zombie types sploded this wave, not count | Punishes farming one spawn; rewards going everywhere |
| **Overseasoning** | Stack one effect past 5 and it *backfires spectacularly* | Rewards restraint *or* rewards going all-in on absurdity. Either way it's funny |
| **Ring Light** | Throw your headlamp as a grenade; your body keeps fighting *blind* | Huge risk, huge spectacle, and it *literally* weaponizes the core light mechanic |

Capstones become **knife cuts**: *Tournée*, *Chiffonade*, *Brunoise*, *Julienne* — each a distinct weapon behavior. Cooking-technique names for a death's-head chef is exactly the kind of esoteric commitment that makes a game memorable instead of "another StS."

### Progression without meta-progression: **the run is a three-act meal**

Since you don't want persistent unlocks, the *arc* has to carry progression:

1. **Amuse-bouche** (waves 1–3): small plate, small crowd, learn the sever angles. High Applause is easy — the game flatters you.
2. **Main Course** (waves 4–7): the swarm thickens, variety demands come in, the Yelp Demon starts nitpicking. Applause gets *harder* to earn.
3. **The Critic** (final): the Health Inspector *shuts down your kitchen* — he steals your best effect and uses it on you (keep this from the doc; it's the best boss idea here) — and the Yelp Demon is *in the room, rating the fight live*. Win by serving a five-skull splode while crippled.

The *ending* varies with your Applause grade: a triumphal banquet, a lukewarm "solid effort," or a **kitchen fire** where the demons boo you out of Hell. Legible, variable, replayable — and **nothing persists between runs**, which is exactly what you asked for.

### What "compelling progression" actually means here

Not a shop. The game **notices your build and builds the run around it** — taunts you, counters you, tempts you with the exact card that would break your own rule. The progress is *self-knowledge across runs* ("I always over-stack Flambé and burn") rather than *stat accumulation*. That's a harder game to build but a far more interesting one to play, and it's the only form of "progression" compatible with "no meta progression."

---

# Concrete next steps (in order)

1. **Delete the map, the hub, the currencies, and the meta.** All of it. Slay-the-Spire architecture will not save a game whose core loop isn't fun yet.
2. **Juice wave 1 until it feels incredible.** Screen shake, gore splatter, a *pop* that shakes the controller, limbs with physics that ricochet. Your screenshots show a clean but *dry* arena. Combat feel is the product.
3. **Build Severance-is-information for real** (hit angle → limb → behavior). This is your one original mechanic. Prototype the cheap version (relative facing at impact) *this week*.
4. **Build one silly character** (the Yelp Demon) and make Applause a real, visible, live meter.
5. **Write your design docs in a flat, falsifiable register.** Ban "we love it," "the most honest ever," "you'll hear it." Every claim should be something a playtest could *disprove*. If you can't imagine the playtest that kills the idea, the idea isn't designed yet — it's *admired*.

Your game is a glowing-head stick figure exploding zombies in the dark. That's *fun*. The Mortuary Road wants to embalm it. Make the food fight instead.