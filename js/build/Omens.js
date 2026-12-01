/**
 * Omens — the two doors before every wave.
 * One is chosen after the forge and applies to the next wave only. Omens are
 * the run's variety valve: same wave, different fight, different pay.
 */
export const OMENS = {
    blood_moon: {
        id: 'blood_moon',
        name: 'Blood Moon',
        description: 'Enemies move 30% faster. Meat ×1.6.',
        color: '#FF5555',
        icon: '/img/icons/ui/skull_cream.png',
        mods: { enemySpeedMult: 1.3, meatMult: 1.6 }
    },
    lantern_wake: {
        id: 'lantern_wake',
        name: 'Lantern Wake',
        description: '+60% pickup radius. Heads are worth double.',
        color: '#FFD75E',
        icon: '/img/icons/magnet.png',
        mods: { pickupRadiusMult: 1.6, headMult: 2 }
    },
    cattle_truck: {
        id: 'cattle_truck',
        name: 'Cattle Truck',
        description: 'Eight more enemies. Meat ×1.35.',
        color: '#FF9A6A',
        icon: '/img/icons/ui/meatchunk.png',
        mods: { spawnBonus: 8, meatMult: 1.35 }
    },
    still_air: {
        id: 'still_air',
        name: 'Still Air',
        description: 'Enemies move 25% slower but hit 30% harder.',
        color: '#B9E7FF',
        icon: '/img/icons/cloud.png',
        mods: { enemySpeedMult: 0.75, enemyDamageMult: 1.3 }
    },
    the_tithe: {
        id: 'the_tithe',
        name: 'The Tithe',
        description: '+2 Bone Dust when the wave ends. Enemies have +20% health.',
        color: '#8CFF5A',
        icon: '/img/icons/ui/skull_cream.png',
        mods: { dustBonus: 2, enemyHealthMult: 1.2 }
    },
    the_feast: {
        id: 'the_feast',
        name: 'The Feast',
        description: 'Heal 30% now. Enemies hit 15% harder.',
        color: '#B7FF8C',
        icon: '/img/icons/heart.png',
        mods: { healStart: 0.3, enemyDamageMult: 1.15 }
    },
    long_night: {
        id: 'long_night',
        name: 'Long Night',
        description: 'The wave lasts 20s longer. Meat ×1.4.',
        color: '#8E9BFF',
        icon: '/img/icons/clock_red.png',
        mods: { durationBonus: 20, meatMult: 1.4 }
    },
    butchers_round: {
        id: 'butchers_round',
        name: "Butcher's Round",
        description: '+15% sever chance. Enemies move 15% faster.',
        color: '#FF7A2E',
        icon: '/img/icons/sword.png',
        mods: { severBonus: 0.15, enemySpeedMult: 1.15 }
    }
};

export function omenById(id) {
    return OMENS[id] || null;
}

export function pickOmens(count = 2) {
    const all = Object.values(OMENS);
    for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
    }
    return all.slice(0, count);
}
