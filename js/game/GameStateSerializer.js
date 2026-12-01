/**
 * GameStateSerializer
 * Handles the logic of converting Game/Player state into a saveable JSON object
 * and preparing data for loading. Decouples serialization from GameManager.
 */
export class GameStateSerializer {
    serialize(gameManager, player) {
        if (!player) return null;

        // Ensure stats are up to date
        gameManager.runStatsManager.updateTime();

        // Clean stats to avoid floating point ugliness
        const cleanStats = {};
        if (player.stats) {
            for (const [key, val] of Object.entries(player.stats)) {
                if (typeof val === 'number') {
                    cleanStats[key] = Math.round(val * 1000) / 1000;
                } else {
                    cleanStats[key] = val;
                }
            }
        }

        return {
            saveVersion: 3,
            seed: gameManager.runStatsManager.stats.seed,
            timestamp: Date.now(),
            runId: gameManager.runStatsManager.stats.runId,

            // Core State
            state: gameManager.state,
            waveNumber: gameManager.waveNumber,
            characterType: player.type,

            // Resources
            currentHealth: Math.round(player.currentHealth * 10) / 10,
            meat: gameManager.meat,
            dust: gameManager.dust,
            
            // Stats & Abilities
            stats: cleanStats,
            abilities: player.weapon ? [{
                id: player.weapon.id,
                level: player.weapon.level,
                type: player.weapon.type,
                slot: 0
            }] : [],
            
            // Progression
            upgrades: (gameManager.upgradeManager.appliedUpgrades || []),
            relics: (gameManager.relicManager?.ids || []),
            relicState: (gameManager.relicManager?.serializeState?.() || {}),
            omen: (gameManager.omenManager?.serialize?.() || {}),
            currentOffers: (gameManager.currentOffers || []),

            // Analytics
            runStats: gameManager.runStatsManager.stats
        };
    }

    deserialize(json, gameManager) {
        // Return logic is minimal here as GameManager.loadGame handles the application,
        // but this could handle migrations in the future.
        return json;
    }
}