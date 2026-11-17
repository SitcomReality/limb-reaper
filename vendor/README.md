# Vendored dependencies

Everything in this directory is checked in so the game runs with the network
off. Nothing here is fetched at runtime.

## three.js

| | |
|---|---|
| File | `three/three.module.js` (ES module build, r160) |
| Version | 0.160.0 |
| Source | https://unpkg.com/three@0.160.0/build/three.module.js |
| License | MIT — `three/LICENSE` |

Loaded through the import map in `index.html` (`"three": "./vendor/three/three.module.js"`).
The map entry for `three/addons/` was dropped: the game never imports an addon.

## nipplejs

| | |
|---|---|
| Files | `nipplejs/{index,manager,collection,nipple,super,utils}.js` |
| Version | 0.10.1 |
| Source | https://registry.npmjs.org/nipplejs/-/nipplejs-0.10.1.tgz (`src/`) |
| License | MIT — `nipplejs/LICENSE` |

The published `src/` build is native ESM already, but its relative imports omit the
`.js` extension (`import Manager from './manager'`), which browsers reject. The
six specifiers were given explicit `.js` extensions; nothing else changed. The UMD
bundle (`dist/nipplejs.js`) was not used — it attaches to `window`, while the game
dynamically imports the module for its default export.

Loaded by `js/input/TouchControls.js` (touch joysticks), which imports
`../../vendor/nipplejs/index.js` and uses the default export's `create()`.