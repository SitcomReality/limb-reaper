/**
 * EconomyManager
 * Owns the run's two currencies (meat, bone dust) and the harvest chain.
 * Every reward in the game flows through here so multipliers from omens and
 * relics have exactly one place to apply.
 */
export class EconomyManager {
    constructor(gameManager) {
        this.gm = gameManager;
        this.chainWindow = 2.5;
        this.chainCap = 20;
        this.reset();
    }

    reset() {
        this.meat = 0;
        this.dust = 0;
        this.chain = 0;
        this.chainTimer = 0;
        this.meatEarned = 0;
        this.dustEarned = 0;
        this.headsTaken = 0;
        this.limbsTaken = 0;
    }

    /** +5% meat per chain step, capped at +100%. */
    get chainMultiplier() {
        return 1 + Math.min(this.chain, this.chainCap) * 0.05;
    }

    get meatMultiplier() {
        let mult = 1;
        if (this.gm.omenManager) mult *= this.gm.omenManager.meatMultiplier;
        if (this.gm.relicManager) mult *= this.gm.relicManager.meatMultiplier;
        return mult;
    }

    get headMultiplier() {
        let mult = 1;
        if (this.gm.omenManager) mult *= this.gm.omenManager.headMultiplier;
        if (this.gm.relicManager) mult *= this.gm.relicManager.headMultiplier;
        return mult;
    }

    get pickupRadiusMultiplier() {
        let mult = 1;
        if (this.gm.omenManager) mult *= this.gm.omenManager.pickupRadiusMultiplier;
        if (this.gm.relicManager) mult *= this.gm.relicManager.pickupRadiusMultiplier;
        return mult;
    }

    addMeat(amount, position = null, options = {}) {
        const value = Math.max(0, Math.round(amount));
        if (value <= 0) return 0;

        this.meat += value;
        this.meatEarned += value;
        this.gm.runStatsManager.addMeatCollected(value);

        if (options.popup !== false && position) {
            this.gm.ui?.floatingText?.spawn(`+${value}`, position, {
                color: options.color || '#FFD75E',
                size: options.size || '0.85em',
                duration: 0.8
            });
        }
        return value;
    }

    addDust(amount, position = null) {
        const value = Math.max(0, Math.round(amount));
        if (value <= 0) return 0;

        this.dust += value;
        this.dustEarned += value;

        if (position) {
            this.gm.ui?.floatingText?.spawn(`+${value} DUST`, position, {
                color: '#B9E7FF',
                size: '1.0em',
                duration: 1.2
            });
        }
        return value;
    }

    spendMeat(amount) {
        const cost = Math.max(0, Math.round(amount));
        if (this.meat < cost) return false;
        this.meat -= cost;
        this.gm.runStatsManager.addMeatSpent(cost);
        return true;
    }

    spendDust(amount) {
        const cost = Math.max(0, Math.round(amount));
        if (this.dust < cost) return false;
        this.dust -= cost;
        return true;
    }

    /** Register a kill: chain up, then pay worth-based meat. */
    awardKill(enemy) {
        const worth = enemy?.stats?.worth ?? 10;
        this.advanceChain();

        const base = Math.max(1, Math.round(worth * 0.6));
        const amount = Math.max(1, Math.round(base * this.chainMultiplier * this.meatMultiplier));

        let pos = null;
        if (enemy?.root?.position) {
            pos = enemy.root.position.clone();
            pos.y += 2.6;
        }
        // Keep the floor readable: popups start once a chain is going.
        this.addMeat(amount, pos, {
            popup: this.chain >= 3 || worth >= 50,
            size: this.chain >= 10 ? '1.1em' : '0.85em'
        });
        return amount;
    }

    advanceChain() {
        this.chain = Math.min(this.chainCap, this.chain + 1);
        this.chainTimer = this.chainWindow;
    }

    breakChain() {
        this.chain = 0;
        this.chainTimer = 0;
    }

    awardHead(isBoss = false) {
        const base = isBoss ? 50 : 5;
        const amount = Math.max(1, Math.round(base * this.headMultiplier * this.meatMultiplier));
        this.headsTaken++;
        this.addMeat(amount);
        return amount;
    }

    awardLimb() {
        const amount = Math.max(1, Math.round(2 * this.meatMultiplier));
        this.limbsTaken++;
        this.addMeat(amount);
        return amount;
    }

    awardWaveClear(waveNumber) {
        const amount = Math.round((8 + 3 * waveNumber) * this.meatMultiplier);
        this.addMeat(amount);
        return amount;
    }

    awardBossDust(isFinal = false, position = null) {
        return this.addDust(isFinal ? 5 : 3, position);
    }

    update(delta) {
        if (this.chain <= 0) return;
        this.chainTimer -= delta;
        if (this.chainTimer <= 0) {
            this.breakChain();
        }
    }
}
