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
`~/.dsh/profiles/web/node_modules/.bin/`). Both were verified on 2026-11-18 and
produce the results below. They start and stop their own static server on a free
port, so you do not need one running.

## 1. Static check

```bash
webgame_check
```

Covers: JavaScript syntax, that every local import and asset reference resolves,
JSON validity, external URLs, and the readiness hook.

Last run (2026-11-18): **0 errors, 0 warnings** — 182 files, 117 imports,
17 assets, 0 external references.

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
checks: 19/20 passed, 2 warning(s)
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

So: **19/20 with only that failure is a pass.** Any other failure is real. The
step count grows whenever `webgame.config.json` gains a step — trust the
`checks:` ratio, not the number quoted here.

Artifacts land in `.artifacts/webgame/<timestamp>-limb-reaper/`: `report.json`,
`summary.txt`, the per-step screenshots and `failure.png`.

### Re-running just the gameplay part

`webgame.config.json` always starts from a fresh browser profile, so the save is
empty each run (no `CONTINUE`). To play manually, start a server and open the
page:

```bash
node /home/reality/.dsh/skills/setup-project/scripts/serve.mjs . --port=8181
```

## 3. Manual checklist

Automated coverage stops at "wave 1 is running". Before a release, also check by
hand:

- [ ] Start screen → `NEW GAME` → boon picker (3 cards) → wave-ready → play; no console errors.
- [ ] Movement with WASD/arrows; `Esc` pauses and resumes.
- [ ] Touch device or emulated touch: the nipplejs joystick appears and moves
      the player (this path is **not** covered by the smoke test).
- [ ] Audio fires after the first click (hit, sever, level up).
- [ ] Reach the upgrade screen after a wave and pick an upgrade; the HUD updates.
- [ ] Die once: death spectacle → game-over screen → restart.
- [ ] Reload mid-run: `CONTINUE` restores wave, meat, upgrades.
- [ ] Resize the window: canvas and HUD stay aligned.
- [ ] Serve from a subdirectory (e.g. `/limb-reaper/`): images and audio still load.

## 4. Known gaps

- **No unit tests** for combat maths, wave scheduling, or the save serializer.
  `js/WaveManager.js` and `js/game/GameStateSerializer.js` are pure enough to
  test in Node with small harnesses if that changes.
- **No pixel/visual regression baseline.** `webgame_visual` can create one, but
  nothing is checked in yet, and WebGL rendering differs between GPUs.
- **Firefox only.** `webgame_doctor` reports Playwright as not installed on this
  machine, so Chromium/Safari coverage is manual.
- **Touch input is untested** (no touch device in the harness).
- **The canvas check can never pass** for a WebGL game — see above.