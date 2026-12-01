/**
 * AssetManager
 *
 * Central module for resolving asset paths and managing image preloading.
 *
 * Because this game is hosted on GitHub Pages under a subdirectory
 * (e.g. https://sitcomreality.github.io/limb-reaper/), absolute paths
 * like "/img/..." would resolve to the wrong location. This module
 * detects the project root from its own URL so that img() returns the
 * correct fully-qualified URL regardless of hosting location.
 */

// Compute the project root by walking two levels up from this file's URL.
// js/utils/AssetManager.js  →  js/utils/  →  js/  →  <root>/
const _base = new URL('../..', import.meta.url).href.replace(/\/$/, '');

/**
 * Resolve a root-relative asset path to a fully-qualified URL.
 *
 * @param {string} path - A root-relative path like '/img/icons/ui/skull_cream.png'
 * @returns {string} Fully-resolved URL string
 */
export function img(path) {
    return _base + path;
}

// ─── Preloader ────────────────────────────────────────────────────────────────

/** Images preloaded before the start menu is shown. */
const STARTUP_IMAGES = [
    '/img/limbreaper.jpg',
    '/img/icons/ui/skull_cream.png',
    '/img/icons/ui/skull_white.png',
    '/img/icons/ui/cog.png',
    '/img/icons/ui/meatchunk.png',
    '/img/icons/ui/arrow_up_green.png',
    '/img/icons/ui/x_red.png',
    '/img/icons/ui/music_on.png',
    '/img/icons/ui/music_off.png',
    '/img/icons/ui/stats.png',
    '/img/icons/ui/axe.png',
    '/img/icons/heart.png',
    '/img/icons/bicep.png',
];

/**
 * Preload a list of image paths, reporting progress to an optional overlay.
 *
 * @param {ReturnType<typeof createLoadingOverlay>|null} overlay
 * @param {string[]} [paths]
 * @returns {Promise<void>}
 */
export function preload(overlay = null, paths = STARTUP_IMAGES) {
    let loaded = 0;
    const total = paths.length;
    return Promise.all(paths.map(path => new Promise(resolve => {
        const image = new Image();
        image.onload = image.onerror = () => {
            loaded++;
            if (overlay) overlay.setProgress((loaded / total) * 100);
            resolve();
        };
        image.src = img(path);
    })));
}

// ─── Loading Overlay ──────────────────────────────────────────────────────────

/**
 * Create and immediately display a full-screen loading overlay.
 *
 * @returns {{ setProgress: (pct: number) => void, remove: () => void }}
 */
export function createLoadingOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'loading-overlay';
    Object.assign(overlay.style, {
        position: 'fixed',
        inset: '0',
        background: '#0a0a0a',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: '9999',
        fontFamily: 'monospace',
        color: '#e74c3c',
        gap: '12px',
    });

    const label = document.createElement('div');
    label.textContent = 'LOADING...';
    Object.assign(label.style, { fontSize: '1.4em', letterSpacing: '4px' });

    const barTrack = document.createElement('div');
    Object.assign(barTrack.style, {
        width: '200px',
        height: '4px',
        background: '#222',
        borderRadius: '2px',
        overflow: 'hidden',
    });

    const barFill = document.createElement('div');
    Object.assign(barFill.style, {
        height: '100%',
        background: '#e74c3c',
        width: '0%',
        transition: 'width 0.15s ease',
    });

    barTrack.appendChild(barFill);
    overlay.appendChild(label);
    overlay.appendChild(barTrack);
    document.body.appendChild(overlay);

    return {
        setProgress(pct) {
            barFill.style.width = `${Math.round(pct)}%`;
        },
        remove() {
            overlay.style.pointerEvents = 'none';
            overlay.style.transition = 'opacity 0.3s';
            overlay.style.opacity = '0';
            setTimeout(() => overlay.remove(), 300);
            // Failsafe: guarantee the boot overlay leaves the DOM even if
            // timers or the compositor stall (e.g. throttled headless runs).
            setTimeout(() => { if (overlay.isConnected) overlay.remove(); }, 2000);
        },
    };
}
