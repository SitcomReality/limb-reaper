/**
 * RunStatsManager
 * Manages the collection and tracking of statistics for the current run.
 */
export class RunStatsManager {
    constructor() {
        this.currentStats = this.createEmptyStats();
    }

    createEmptyStats() {
        return {
            runId: Math.random().toString(36).substr(2, 9),
            startTime: Date.now(),
            timeElapsed: 0,
            totalDamageDealt: 0,
            totalDamageTaken: 0,
            meatCollected: 0,
            meatSpent: 0,
            rerollsUsed: 0,
            closestCallHealth: Infinity,
            waveStats: [], // { wave, kills, time, damageTaken }
            kills: 0,
            bossesKilled: 0,
            gallery: {},
            seed: Math.floor(Math.random() * 1000000)
        };
    }

    reset() {
        this.currentStats = this.createEmptyStats();
    }

    updateTime() {
        this.currentStats.timeElapsed = (Date.now() - this.currentStats.startTime) / 1000;
    }

    addDamageDealt(amount) {
        this.currentStats.totalDamageDealt += amount;
    }

    addDamageTaken(amount, currentHealth) {
        this.currentStats.totalDamageTaken += amount;
        if (currentHealth < this.currentStats.closestCallHealth) {
            this.currentStats.closestCallHealth = currentHealth;
        }
    }

    addKill(enemyType = 'unknown') {
        this.currentStats.kills++;
        if (!this.currentStats.gallery) this.currentStats.gallery = {};
        this.currentStats.gallery[enemyType] = (this.currentStats.gallery[enemyType] || 0) + 1;
    }

    addBossKill() {
        this.currentStats.bossesKilled = (this.currentStats.bossesKilled || 0) + 1;
    }

    addMeatCollected(amount) {
        this.currentStats.meatCollected += amount;
    }

    addMeatSpent(amount) {
        this.currentStats.meatSpent += amount;
    }

    recordReroll() {
        this.currentStats.rerollsUsed++;
    }

    get stats() {
        return this.currentStats;
    }

    set stats(data) {
        this.currentStats = data;
    }
}