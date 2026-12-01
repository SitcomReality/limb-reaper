## Overall read

The combat doc has the best material. The economy, meta, and offers docs are mostly the standard roguelite kit with mortuary labels, and together they override your "no meta progression" premise.

## Strongest parts

- **Severing has consequences.** "Arms for answers, legs for control, heads for money" works because it's a rule, not flavor.
- **The Long Dark.** A boss that attacks your light instead of your HP is the best boss concept in the doc.
- **The Coroner's room lighting up** when you win. It's the only payoff beat the doc has.
- **Telegraphed sniper beams** are fair and fit the theme.
- **Shades**, enemies that attack the edge of your light, make the light matter.
- **Capstones tied to severance** (heads that orbit and shoot, blades that drag limbs) are the best card text in the doc.
- **Hand Parade** is the one event that's both funny and mechanically distinct.
- **Craft rules** like no-wall, no consecutive duplicates, free reforge, and "no HUD slot reads `undefined`".
- **Honest flagging.** It marks which ideas it isn't sure about.

## Weakest parts

1. **It contradicts your premise.** Gold Teeth, graves, trophy rack, Second Shift, and the Morgue hub are all meta progression, and they take up a large share of the doc. They're also the most generic layer, the standard roguelite kit since Rogue Legacy. "Graves give +2% meat forever" is a permanent power bonus for failing. The only cheap, non-power piece worth keeping is the Gallery with its limb counters.

2. **The rename test fails almost everywhere.** If you rename a feature back to its generic name and nothing changes, it's a skin:
   - Embalming Table → shop
   - Put it on ice → lock
   - Prime/Choice/Select → rarity
   - Appointment → boss node
   - Night Shift → NG+
   - Obituary → run summary

   The "inspiration" table is this exercise in the doc's own words, and "nothing is copied, the feelings are" doesn't hold, because the mechanics are copied and only the labels are new. The pun names (Auntie Vena Cava, Closing Time) do the same job, with jokes standing in for theme. The prose does it too: "Death is a receipt, not a wall" and "Greed has GPS" sound like design insights but aren't rules.

3. **Light never gets a mechanical job.** The doc says glow is a stat and "darkness is a resource," but never says what glow does. If you can see and shoot equally well at any radius, darkness is a render effect. Something has to be gated by light.

4. **It's one idea repeated as taxes.** The weight rule, vultures, corpse tax, Hand of Greed, Cold Toe, curses, Flayer, and Mirror all say "nothing is free." That's a mood, not a mechanic, and most of it is paid in menu arithmetic. The weight rule also fails on its own numbers: the doc's sketch has you hoarding about 50 meat per wave, which is −2% speed. If the 4.0 in your stats panel is move speed, that's 0.08, imperceptible. Making it perceptible means taxing the one skill the game is built on.

5. **The severance table is hard to read and hard to act on.** Four problems:
   - Zombies chase you, so they almost always face you. "Hit from behind" is the best payoff and the least reachable one.
   - Your Retreat Fire slot shoots backward at things chasing you, so it always hits from the front.
   - "Ahead of the knee" is a height, and the camera is top-down.
   - In a swarm of 40, you won't read which limb flew off in time to act on it.

6. **The new design lives in menus.** Services, ice, banish, reroll, three currencies, a map, and a hub add up to a lot of between-wave systems, while the arena gets a table, some events, and some enemies. The only verb in the arena is still "move."

7. **The numbers contradict each other.**
   - Heads give +2 meat in one doc, +5 in another, and "not meat" in the open questions.
   - Bosses are "every 3rd node" (5 of 15, about 33%) but listed at "~8%".
   - Capstones trigger at 3 effects of a family in one section and at 5 on a weapon in another.
   - Weapon offers are "1 per 3 waves" in one place and "exactly one per forge from wave 3" in another.

8. **The playtest signals reward friction.** "Death screen read time > 10s" and "decision time ≥ 4s" are the opposite of "one more run," where time to restart should be near zero.

## A rewrite: "The Last Sheaf"

### Framing

Limb Reaper already says harvest, and the mortuary is a lateral move to a more generic setting. Real harvest folklore supplies rules instead of puns:

- **Gleaning.** After the reapers, the poor were allowed to gather what was left, and the corners of the field were left uncut on purpose. What you leave behind goes to someone else.
- **The last sheaf.** In many places the last bundle cut was thought to hold the spirit of the crop. In parts of Devon and Cornwall it was called "the neck," held up and cried over, and details vary by region. Nobody wanted to be the one to cut it.
- **Ripeness.** Everything harvested spoils on a clock.

The arena is a field at night, the dead are the crop, and the thing growing in the dark at the edge is made of whatever you didn't bring in.

### The principle: one noun

A strong roguelike is usually made of one object. Here it's the **limb**. It's the upgrade, the contested resource, the clock, the light source, and the boss.

### 1. Limbs are physical, and they ripen

- Each kill leaves one notable limb, the part your weapon cut, and you collect it by walking over it.
- You carry a small satchel of them.
- A limb goes through three states: **fresh** (clean, modest), **ripe** after about 15s (stronger but cursed, and flies start buzzing, so you can find it by sound in the dark), and **spoiled** after about 35s (just meat).
- Whether rot should be weaker or stronger-but-cursed is a playtest question. I lean toward stronger-but-cursed, because it folds your curses into the same object and makes "leave it a bit longer" a real gamble.

### 2. Gleaners and the Heap

- **Gleaners** are enemies that run between limbs, pick them up, and carry them off into the dark.
- They deposit them in **the Heap**, a growing mound at the arena's edge that you glimpse at the border of your light. The Heap works as the HUD, the clock, and the destination in one object, with no map needed.
- This replaces the corpse tax, the Necromancer, and the limb snatcher with one behavior. You chase limbs to upgrade and to deny the Heap, and chasing them takes you into the dark.

### 3. The weapon decides the cut, and the cut decides the upgrade

- Each weapon severs a fixed part by default: Retreat Fire takes legs, Hunter Bolt takes arms, and the Scythe takes heads and uses angle. That's legible, and it means a build is a harvesting policy.
- The forge offers **grafts from the parts you actually collected** instead of random effect cards. Your existing effect catalog gets a `source` enemy and a `part`, so effects are distributed across the roster and offered conditionally.
- The reaper's body becomes the build screen. Arms are the two attack slots, legs are movement, the head is the lamp, and the torso holds organs. You see your build on the model.

| Part | Example | Rule change, not just a number |
|---|---|---|
| Arm | Spitter's arm | Slot lobs shots to where the target is heading and leaves puddles |
| Arm | Gleaner's hook | Limbs severed by this slot fly to you |
| Arm | A hand | Slot spawns a crawling hand that bites. Retrieve it if it dies |
| Leg | Heron leg | Shots only pierce while you're standing still |
| Leg | Hound leg | Speed builds in a straight line and resets on a sharp turn |
| Head | Cone head | Your light is a beam in your move direction, so you're blind behind and Retreat Fire becomes blind fire |
| Torso | Bloat sac | Damage is paid from carried meat before HP, so the hoard is armor |

- Wearing 3 parts from one enemy family changes your silhouette and adds a set rule. That's your capstone idea, driven by what you wear.
- On the UI, a body diagram can replace the 13-icon stat grid, and rarity should show once per card instead of three times (border, label, and title prefix).

### 4. Light is meat

- Your light radius is a function of the meat you carry, with a floor so you're never blind and a diminishing cap.
- Weapons only acquire **lit** targets. That gives light a mechanical job.
- Buying something visibly dims the world, and the forge screen darkens as you spend. This replaces the weight rule with a cost you can see.
- Each wave becomes a rhythm: you start dim and brighten as you kill. The choice at the forge is to spend and start the next wave blind but strong, or hoard and start safe but weaker.
- **Moths** are enemies that drain your light, replacing the abstract vultures tax.
- Severed heads glow for about 20s, so you paint a lit territory as you fight. Gleaners carrying them off dims the field again.
- Risks: it can snowball within a wave, and it can hurt readability. The floor, the cap, and the moths are your tuning dials.

### 5. Replace passive taxes with creatures

Vultures, weight, corpse tax, and Hand of Greed are rules the player can't touch. Moths, Gleaners, and the Heap are things you can shoot or avoid. A loss caused by a creature feels like part of the fight, while a loss caused by a spreadsheet feels like a tax.

### 6. Bosses and the ending

- When the Heap passes a threshold, it sheds a **Champion**, a composite built from the actual limbs it holds, with each limb's attacks. Bosses are earned by neglect, not scheduled.
- Leaving limbs is a legitimate greed strategy: more bosses and rarer parts, at higher risk. Clean play gets a smaller Heap, slower pressure, and fewer rare parts.
- The Heap stands up as **The Last Sheaf** at wave 10, or earlier if it fills. Strip its limbs to expose the neck, then cut it.
- On victory, every head you didn't lose to a Gleaner lights up at once, so the arena shows how tidy you were. That keeps the doc's best beat, the room lighting up.
- The Long Dark survives as an optional boss or omen.

### 7. Omens instead of a map

After each wave, offer two doors, each with a visible rule change for the next wave. A few examples:
- **Fog:** half light, limbs worth double.
- **Hand Parade:** harmless crawling hands, big meat.
- **Lanterns:** every enemy head glows, so the field darkens as you win.
- **Weeping:** enemies freeze while lit and sprint in the dark.

This keeps "every wave ends in a decision" and cuts the dead time of a 15-node map.

### 8. Progression without meta power

- **In-run:** your body fills with patchwork parts, and the Heap grows in the dark.
- **Persistent:** only records, a specimen codex that fills the first time you graft each part, and the Gallery counters.
- If you want unlocks, they can only add variety, such as alternate starting lamps. No unlock may make a run strictly easier.

### Keep and cut

- **Keep:** severance consequences, Shades, sniper beams, Hand Parade, Blackout, the Long Dark, no-wall and no-duplicate rules, free reforge, the Gallery.
- **Cut:** Gold Teeth, graves, Corpse Cache, trophy rack, Second Shift, the node map, Prime/Choice/Select, banish, ice, the weight rule, vultures, and Flayer and Mirror (they do the same trick, and Gleaners cover it).

## Build order with kill-gates

1. Make limbs physical with a satchel and ripening, and change nothing else. **Gate:** do you run toward limbs voluntarily? If not, stop here.
2. Add Gleaners and the visible Heap at the edge of the light.
3. Replace random effect cards with graft offers and the body diagram. Keep the stat cards.
4. Link light to meat, with targeting restricted to lit enemies behind a one-line flag so you can A/B it.
5. Add Champions and the Last Sheaf, built from the Heap's contents.
6. Add omens.

I haven't played the game and I'm working from screenshots and the doc. Light-as-meat in particular is a hypothesis. I'm also an LLM, so apply the rename test to my ideas as well: if a feature survives being renamed back to "shop" or "rarity" unchanged, it isn't doing any work.