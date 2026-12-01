/**
 * RunManager
 * The shape of one night: three acts, nine waves, bosses at 3/6/9.
 * Pure data + helpers, so WaveManager, HUD and screens agree on one source.
 */
export const RUN_WAVES = 9;

export const ACTS = [
    { index: 1, name: 'GLEANING', subtitle: 'Cut the field. Learn the dark.', from: 1, to: 3 },
    { index: 2, name: 'RENDERING', subtitle: 'The field cuts back.', from: 4, to: 6 },
    { index: 3, name: 'THE LAST SHEAF', subtitle: 'Something at the edge is made of what you left.', from: 7, to: 9 }
];

const ROMAN = ['', 'I', 'II', 'III'];

export class RunManager {
    static get TOTAL_WAVES() { return RUN_WAVES; }

    static isFinalWave(waveNumber) {
        return waveNumber >= RUN_WAVES;
    }

    static isBossWave(waveNumber) {
        return waveNumber > 0 && waveNumber % 3 === 0;
    }

    static actFor(waveNumber) {
        return ACTS.find(act => waveNumber >= act.from && waveNumber <= act.to) || ACTS[ACTS.length - 1];
    }

    static actLabel(waveNumber) {
        const act = RunManager.actFor(waveNumber);
        return `ACT ${ROMAN[act.index]} — ${act.name}`;
    }

    static bossTypeFor(waveNumber) {
        if (waveNumber === 3) return 'boss';
        if (waveNumber === 6) return 'boss_summoner';
        if (waveNumber >= 9) return 'boss_final';
        return 'boss';
    }

    static bossNameFor(waveNumber) {
        if (waveNumber === 3) return 'The Bone Warden';
        if (waveNumber === 6) return 'The Choir';
        if (waveNumber >= 9) return 'The Last Sheaf';
        return 'Something Old';
    }

    static waveDuration(waveNumber) {
        switch (waveNumber) {
            case 1: return 20;
            case 2: return 30;
            case 3: return 40;
            case 4: return 45;
            case 5: return 48;
            case 6: return 50;
            case 7: return 52;
            case 8: return 55;
            case 9: return 60;
            default: return 60;
        }
    }
}
