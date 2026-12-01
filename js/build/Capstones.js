/**
 * Capstones
 * The payoff for committing a weapon slot to one family. Bought at the forge
 * for bone dust + meat; carried by the weapon and consumed by CombatHandler.
 */
export const CAPSTONES = {
    pyre: {
        id: 'capstone_pyre',
        family: 'pyre',
        name: 'CONFLAGRATION',
        description: 'Kills with this weapon burst into fire and leave a burning pool.',
        dustCost: 2,
        meatBase: 30,
        meatPerWave: 6
    },
    storm: {
        id: 'capstone_storm',
        family: 'storm',
        name: 'TEMPEST',
        description: 'Every 3rd hit with this weapon calls a five-target lightning nova.',
        dustCost: 2,
        meatBase: 30,
        meatPerWave: 6
    },
    rend: {
        id: 'capstone_rend',
        family: 'rend',
        name: "REAPER'S DUE",
        description: 'Hits mark targets for 5s: +35% damage taken and +15 meat on death.',
        dustCost: 2,
        meatBase: 30,
        meatPerWave: 6
    }
};

export function capstoneForFamily(family) {
    return CAPSTONES[family] || null;
}

export function capstoneOffer(family, waveNumber) {
    const capstone = CAPSTONES[family];
    if (!capstone) return null;
    return {
        ...capstone,
        type: 'capstone',
        actualCost: Math.floor(capstone.meatBase + capstone.meatPerWave * waveNumber),
        dustCost: capstone.dustCost
    };
}
