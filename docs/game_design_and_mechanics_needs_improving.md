# Ugh

This could be so much fun...

## Explanation

Development on this project stalled mostly due to indecisiveness, and partly because I was 'vibecoding' it with older AI models that weren't well suited to the task, so I was constantly wrangling with implementing the vague vision I kept revising. The stopping point, and the current status of the game, is mostly technically sound, but is not really a whole lot of fun, and doesn't feel like it would be very exciting to build a character. It's especially awkward at the start because the only way to aim is to walk directly towards or away from an enemy, to shoot the weapons that fire forward or backward. The game is still quite barebones in terms of content, so persisting past the grueling start isn't rewarding and there's no interesting variation in gameplay or variety for possible 'builds'. But the germ of something incredibly fun is here.

I went back and forth on decisions like twin-stick or auto-aim, differing starting classes, how weapons work, when and how different upgrades or items or stats are given or offered or sold and what the costs or requirements are... etc. etc. The project was initially created on WebSim, and the git message history contains portions of my prompts trying to wrangle the AI and revising my decisions.

Could you please have a quick look at what this project is and opine about what direction you think it would be most fun to take it in?

## A possible response

I've now got the full picture: 495 commits of history, the old `/dev/` plans, the live code, and a fresh run (12/13 smoke checks pass; the one failure is the known WebGL-vs-2D-canvas harness limitation). Here's my honest read.

## What's actually here

The germ is real: a dark arena where your head is the light source, you dismember enemies into physics limbs, collect heads/limbs as "meat", and spend it between 60s waves. The tech is sound (pooled FX, 2D-plane collision, saves, balance tooling). The problem is purely that **the loop around that germ was never allowed to settle** -- the git history is a pendulum: 6 classes + unique weapons (v93-123) -> all deleted (v469-487) -> "two mirrored projectile guns + stacking effects". And the screenshot of wave 1 (~6s in) shows the result: a mostly empty arena showing little other than the player and the generic ground texture, a HUD showing `undefined`/`NaN%`, and "WEAPONS: 1" on the wave screen despite two slots.

## The three structural fun-blockers

1. **Aim = walking.** Facing follows movement (`js/PlayerCharacter.js:158`), and the two weapons fire only along the facing axis, forward/backward (`ForwardProjectile.js:42`, `BackwardProjectile.js:33`). Auto-aim exists (`Weapon.js:129 findTarget`) but is gated behind a rare *effect*. So the dodge/kite fantasy of a bullet-heaven is impossible: you must walk *at* things to hurt them.
2. **The first minute might be a boring intro to the gameplay.** Wave 1's first spawn lands ~6.5s in, at a 4.3s interval (`WaveManager.js:17`). Nothing else much happens until the timer expires. But perhaps with better general gameplay, this would feel ideal as an introduction to the mechanics.
3. **Builds are numbers, not identity.** 15 stats (several redundant), 10 flat-stacking effects offered only after boss kills, and both slots are the same projectile mirrored. The history proves this: v469's own commit message says random offerings "don't feel very satisfying."

## The direction I'd take

**A Vampire-Survivors-like reaper: movement-only input, auto-aim, spectacle gore, builds = archetypes not stat cards.** In order:

1. **Auto-aim nearest by default**; facing follows aim. Repurpose slot 2 as a true "kite" weapon firing *away* from the nearest enemy -- keeps Retreat Fire's identity without backward-walking.
2. **Juice minute one**: instant spawns, faster ramp, first upgrade at ~20s. Fix the `undefined`/`NaN` HUD and the empty weapon slots first -- they poison every playtest.
3. **Make effects archetype-defining and offered every wave** (pierce+multi = shotgun, chain+aura = tesla, trail+zone = fire path), with a free effect-replace at the forge to kill lock-in. Your dead `OrbitalMines`/`SpinningBlades`/`ChainLightning` classes are already-written slot behaviors, not deletions.
4. **One run-start boon picker** (3 boons) reusing the dead `CharacterConfigs.js` -- build identity in 10s, without maintaining 6 classes.

**What I'd avoid:** twin-stick manual aim (fights the camera-drag, mobile joystick, and darkness); any more number-tuning passes (v144->v156->v150->v289->v484 is oscillation around a weak core, not balance work); more content before the loop lands.


![Wave 1, ~6s in: empty, dark, HUD showing undefined/NaN](.artifacts/direction-review/20261118-023100-limb-reaper/failure.png)
