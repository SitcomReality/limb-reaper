# Provenance

## The project

| | |
|---|---|
| Name | Limb Reaper |
| Author / owner | SitcomReality |
| Upstream | https://github.com/SitcomReality/limb-reaper |
| Published build | https://sitcomreality.github.io/limb-reaper/ |
| Local setup performed | 2026-11-18 |
| Packaging | static files, no build step (no `package.json`, no lockfile) |

Code, images and text in this repository are treated as open source, public
domain, or © SitcomReality, per the project owner's standing policy. The
exceptions are the audio files and the vendored libraries below.

## Vendored libraries

Everything the page loads at runtime is served from this repository; there are
no CDN, font-CDN, analytics or telemetry requests left. `webgame_check` reports
**0 external references**.

| Library | Version | Source | Licence | Local copy | Modifications |
|---|---|---|---|---|---|
| three.js | 0.160.0 (r160) | `https://unpkg.com/three@0.160.0/build/three.module.js` | MIT (`vendor/three/LICENSE`) | `vendor/three/three.module.js` | none |
| nipplejs | 0.10.1 | `https://registry.npmjs.org/nipplejs/-/nipplejs-0.10.1.tgz` (`src/`) | MIT (`vendor/nipplejs/LICENSE`) | `vendor/nipplejs/{index,manager,collection,nipple,super,utils}.js` | relative import specifiers given explicit `.js` extensions (see `vendor/README.md`) |

The npm tarball was used only as the transport for the sources; nothing is
installed and there is no `node_modules`.

## Fonts

Self-hosted as woff2 in `assets/fonts/`, declared in `styles/fonts.css` with
`font-display: swap`.

| Family | Weights/styles | Files | Source | Licence |
|---|---|---|---|---|
| Fredoka One | 400 | `fredokaone-latin.woff2` | `https://fonts.gstatic.com/s/fredokaone/v15/k3kUo8kEI-tA1RRcTZGmTlHGCac.woff2` | SIL OFL 1.1 — `assets/fonts/OFL-FredokaOne.txt` (© 2016 The Fredoka Project Authors) |
| Luckiest Guy | 400 | `luckiestguy-latin.woff2`, `luckiestguy-latin-ext.woff2` | `https://fonts.gstatic.com/s/luckiestguy/v25/…` | Apache 2.0 — `assets/fonts/LICENSE-LuckiestGuy.txt` |

Both licences permit redistribution; they are kept beside the files they cover.

## External connections removed during setup

| What | Was | Now |
|---|---|---|
| three.js import map | `https://esm.sh/three@0.160.0` + a `three/addons/` prefix | `./vendor/three/three.module.js`; the unused `three/addons/` entry was dropped |
| nipplejs (touch joystick) | `await import('https://esm.sh/nipplejs@0.10.1')` in `js/input/TouchControls.js:17` | `await import('../../vendor/nipplejs/index.js')` |
| Fredoka One + Luckiest Guy | `@import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Luckiest+Guy…')` in `styles/base.css:2` | `@font-face` in `styles/fonts.css`, imported by `styles.css` |
| Noto Sans | `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans…')` in `styles.css:2` | removed — no CSS rule referenced `Noto Sans` |
| Favicon | none (browser requested `/favicon.ico`, 404) | `<link rel="icon" href="./img/icons/ui/skull_white.png">` in `index.html` |

### Telemetry / de-instrumentation

No analytics or telemetry code is present in the working tree: no beacons, no
`sendBeacon`, no third-party scripts, no keys or DSNs.

Upstream history shows a Cloudflare Insights beacon was added and later removed
by the project owner in commit `5240a8a` ("Remove Cloudflare Insights script",
2026-04-09, one line deleted from `index.html`). Nothing was re-added during
setup, and nothing was removed from the game to satisfy the offline check.

The only remaining `https://` string outside `vendor/` is a comment in
`js/utils/AssetManager.js:7` that documents the GitHub Pages URL; it is never
fetched.

## Unresolved non-image assets

These need a source and a licence **before the project is published or
redistributed**. "Unknown" is recorded rather than guessed.

| Asset | Where it came from | Licence | Action needed |
|---|---|---|---|
| `hit.mp3` | shipped with the project; no source recorded | unknown | identify the recording/source, or replace with a CC0 sound |
| `sever.mp3` | shipped with the project; no source recorded | unknown | same |
| `explode.mp3` | shipped with the project; no source recorded | unknown | same |
| `impact_heavy.mp3` | shipped with the project; no source recorded | unknown | same |
| `level_up.mp3` | shipped with the project; no source recorded | unknown | same |
| `shoot_fire.mp3` | shipped with the project; no source recorded | unknown | same |
| `shoot_ice.mp3` | shipped with the project; no source recorded | unknown | same |
| `shoot_lightning.mp3` | shipped with the project; no source recorded | unknown | same |
| `asset_name.mp3` | shipped with the project; unused by any code (see `docs/known-issues.md` L1) | unknown | confirm whether it is a duplicate of `shoot_fire.mp3`; delete or document |

## Images

`img/` (logo, backgrounds, textures, icons) is treated as project artwork owned
by SitcomReality and is not listed as unresolved. If any of it was sourced from
a third party, that is not recorded in the repository and should be added here.