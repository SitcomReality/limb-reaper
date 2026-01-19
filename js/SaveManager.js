export class SaveManager {
    constructor() {
        this.KEY = 'limb_reaper_save_v1';
    }

    save(gameState) {
        try {
            const json = JSON.stringify(gameState);
            localStorage.setItem(this.KEY, json);
        } catch (e) {
            console.error('Failed to save game', e);
        }
    }

    load() {
        try {
            const json = localStorage.getItem(this.KEY);
            if (!json) return null;
            return JSON.parse(json);
        } catch (e) {
            console.error('Failed to load game', e);
            return null;
        }
    }

    hasSave() {
        return !!localStorage.getItem(this.KEY);
    }

    deleteSave() {
        localStorage.removeItem(this.KEY);
    }
}