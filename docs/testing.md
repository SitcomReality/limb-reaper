# Testing

There is no unit-test suite in this project. Verification is static analysis
plus a real headless-browser run, both driven by the DSH webgame tools.

From the project root:

```bash
webgame_check    # static analysis
webgame_smoke    # headless Firefox run
```

In a normal terminal the same checks are `webgame-harness check` and
`webgame-harness smoke` (the binary lives in
`~/.dsh/profiles/web/node_modules/.bin/`). Both were verified on 2026-12-01 and
produce the results below. They start and stop their own static server on a free
port, so you do not need one running.

## 1. Static check

```bash
webgame_check
```

Covers: JavaScript syntax, that every local import and asset reference resolves,
JSON validity, external URLs, and the readiness hook.

Last run (2026-12-01): **0 errors, 0 warnings** — 207 files, 157 imports,
23 assets, 0 external references.

## 2. Browser smoke test

`webgame.config.json` defines the run; the harness starts (and stops) its own
server on a free port.

```bash
webgame_smoke
```

What it does, in order:

| Step | Assertion |
|---|---|
| `title` | document title is `Limb Reaper` |
| `start-menu` | `#start-screen` is visible (+ screenshot) |
| `new-game` | clicking `NEW GAME` works |
| `boons` | the boon picker shows three cards (+ screenshot) |
| `pick-boon` | clicking a card applies it and leaves `BOON_SELECT` |
| `wave-ready` | the wave-ready panel appears (+ screenshot) |
| `start-wave` | `START NEXT WAVE` starts the wave |
| `playing` | state is `PLAYING` and the renderer draws >1000 triangles |
| `player-moves` | holding `W` moves `player.root.position` |
| `wave-spawns-enemies` | at least one enemy spawns and the wave timer runs |
| automatic | no page errors, no console errors, no external requests |

### Expected result — read this before judging a red run

```
checks: 20/21 passed, 2 warning(s)
✗ canvas has content: every canvas measured zero painted samples
! canvas[0]: no 2d context
```

That single failure is a **harness limitation, not a game defect**. The check
samples canvases through `getContext('2d')`; the game's main canvas is a WebGL
context, so it reports `no 2d context`. The two 2D overlay canvases
(`#hud-indicator-canvas`, `#floating-text-canvas`) are empty whenever no limb is
off-screen and no damage number is on screen, which is the normal case in a
quiet moment.

The real "is it drawing?" evidence is in the same report:

- `playing` → `{"state":"PLAYING","triangles":4402,"calls":70}`
- `wave-spawns-enemies` → `{"enemies":1,"queued":12,"waveTimer":53}`
- `player-moves` → `{"moved":2.796}`
- `no page errors` / `no console errors` / `no external requests` all pass

So: **20/21 with only that failure is a pass.** Any other failure is real. The
step count grows whenever `webgame.config.json` gains a step — trust the
`checks:` ratio, not the number quoted here.

Artifacts land in `.artifacts/webgame/<timestamp>-limb-reaper/`: `report.json`,
`summary.txt`, the per-step screenshots and `failure.png`.

## 3. The committed loop scenario

`test/v3-loop.mjs` is a real browser scenario for the v3 run loop. It
fast-forwards through a full night and asserts each transition:

1. `NEW GAME` → boon → wave 1.
2. wave clear → `FORGING`; buy a signature effect through the slot overlay.
3. leave the forge → `OMEN_SELECT`; choose a door → `WAVE_READY` → wave 2.
4. wave 3 boss → head collected → `RELIC_SELECT`; take a relic → forge → omen.
5. final boss (The Last Sheaf) enrages → head collected → `VICTORY`.
6. the persistent `limb_reaper_meta_v1` record now has teeth and a victory.

Run it with the DSH tool or the CLI:

```bash
webgame_smoke --scenario test/v3-loop.mjs
# or
node ~/.dsh/profiles/web/node_modules/.bin/webgame-harness run --scenario test/v3-loop.mjs
```

It writes screenshots to `.artifacts/webgame/<timestamp>-limb-reaper/` and ends
in a screenshot of the victory ledger. The only expected failure is the same
WebGL canvas limitation.

Additional ad-hoc scenarios used during the v3 work live under
`.artifacts/verify/` (gitignored): economy, forge/capstone, combat, relics,
omens, Ossuary, death, victory, final boss, continue round-trip and legacy-save
migration.

### Re-running just the gameplay part

`webgame.config.json` always starts from a fresh browser profile, so the save is
empty each run (no `CONTINUE`). To play manually, start a server and open the
page:

```bash
node /home/reality/.dsh/skills/setup-project/scripts/serve.mjs . --port=8181
```

## 4. Manual checklist

The smoke test stops at "wave 1 is running"; `test/v3-loop.mjs` covers the whole
run. Before a release, also check by hand:

- [ ] Start screen → `NEW GAME` → boon picker (3 cards) → wave-ready → play; no console errors.
- [ ] Movement with WASD/arrows; `Esc` pauses and resumes.
- [ ] Touch device or emulated touch: the nipplejs joystick appears and moves
      the player (this path is **not** covered by the smoke test).
- [ ] Audio fires after the first click (hit, sever, level up).
- [ ] Reach the forge after a wave; buy an effect into a slot, a temper, and a heal; reroll/graft/reforge.
- [ ] Reach three effects of one family on one slot; the capstone card appears and costs 2 dust + meat.
- [ ] Choose an omen; the wave-ready panel and HUD show it, and the wave ends cleanly.
- [ ] Beat a boss (wave 3 or 6): collect its head, take one of three relics.
- [ ] Reach wave 9, kill The Last Sheaf (it enrages at 50%) and collect its head: victory ledger.
- [ ] Die once: death spectacle → ledger → new run; teeth are recorded.
- [ ] Visit the Ossuary from the start screen: records, gallery and unlock buttons work; an unlock spends teeth and persists.
- [ ] Reload mid-run: `CONTINUE` restores wave, meat/dust, slot effects + capstones, relics and pending omen without doubling stats.
- [ ] Resize the window: canvas and HUD stay aligned.
- [ ] Serve from a subdirectory (e.g. `/limb-reaper/`): images and audio still load.

## 5. Known gaps

- **No unit tests** for combat maths, wave scheduling, or the save serializer.
  `js/WaveManager.js`, `js/build/*`, `js/meta/MetaProgress.js` and
  `js/game/GameStateSerializer.js` are pure enough to test in Node with small
  harnesses if that changes. `test/v3-loop.mjs` is the integration safety net.
- **No pixel/visual regression baseline.** `webgame_visual` can create one, but
  nothing is checked in yet, and WebGL rendering differs between GPUs.
- **Firefox only.** `webgame_doctor` reports Playwright as not installed on this
  machine, so Chromium/Safari coverage is manual.
- **Touch input is untested** (no touch device in the harness).
- **The canvas check can never pass** for a WebGL game — see above.