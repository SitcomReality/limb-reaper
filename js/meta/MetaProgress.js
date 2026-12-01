/**
 * MetaProgress
 * Persistent progression that never touches in-run power: teeth, records and
 * horizontal unlocks. Stored separately from the run save so deleting a run
 * never deletes a legacy.
 */
const META_KEY = 'limb_reaper_meta_v1';

function defaultMeta() {
    return {
        version: 1,
        teeth: 0,
        runs: 0,
        victories: 0,
        bestWave: 0,
        bestKills: 0,
        totalKills: 0,
        totalMeat: 0,
        totalHeads: 0,
        totalLimbs: 0,
        bosses: 0,
        gallery: {},
        unlocks: { boons: [], relics: [] }
    };
}

export class MetaProgress {
    constructor(storage = null) {
        this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
        this.data = this.load();
    }

    load() {
        if (!this.storage) return defaultMeta();
        try {
            const raw = this.storage.getItem(META_KEY);
            if (!raw) return defaultMeta();
            const parsed = JSON.parse(raw);
            // Shallow merge keeps future fields from wiping old saves.
            const merged = { ...defaultMeta(), ...parsed };
            merged.unlocks = { ...defaultMeta().unlocks, ...(parsed.unlocks || {}) };
            merged.gallery = { ...(parsed.gallery || {}) };
            return merged;
        } catch (e) {
            console.warn('[MetaProgress] Could not read meta save', e);
            return defaultMeta();
        }
    }

    save() {
        if (!this.storage) return;
        try {
            this.storage.setItem(META_KEY, JSON.stringify(this.data));
        } catch (e) {
            console.warn('[MetaProgress] Could not write meta save', e);
        }
    }

    get teeth() { return this.data.teeth || 0; }
    get runs() { return this.data.runs || 0; }
    get victories() { return this.data.victories || 0; }
    get bestWave() { return this.data.bestWave || 0; }

    /** Pay out a finished run and fold it into the records. Returns teeth. */
    recordRun(summary) {
        const waves = Math.max(0, summary.wavesCleared || 0);
        const bosses = Math.max(0, summary.bossesKilled || 0);
        const teeth = waves + bosses * 3 + (summary.victory ? 10 : 0);

        this.data.teeth += teeth;
        this.data.runs += 1;
        if (summary.victory) this.data.victories += 1;
        this.data.bestWave = Math.max(this.data.bestWave, waves);
        this.data.bestKills = Math.max(this.data.bestKills, summary.kills || 0);
        this.data.totalKills += summary.kills || 0;
        this.data.totalMeat += summary.meatCollected || 0;
        this.data.totalHeads += summary.heads || 0;
        this.data.totalLimbs += summary.limbs || 0;
        this.data.bosses += bosses;

        const gallery = summary.gallery || {};
        for (const [type, count] of Object.entries(gallery)) {
            this.data.gallery[type] = (this.data.gallery[type] || 0) + count;
        }

        this.save();
        return teeth;
    }

    hasUnlock(kind, id) {
        return (this.data.unlocks?.[kind] || []).includes(id);
    }

    unlock(kind, id, cost) {
        if (this.hasUnlock(kind, id)) return false;
        if (this.data.teeth < cost) return false;
        this.data.teeth -= cost;
        if (!this.data.unlocks[kind]) this.data.unlocks[kind] = [];
        this.data.unlocks[kind].push(id);
        this.save();
        return true;
    }
}

export { META_KEY };
