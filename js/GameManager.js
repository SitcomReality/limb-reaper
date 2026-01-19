export class GameManager {
    constructor() {
        this.state = 'CHARACTER_SELECT'; // CHARACTER_SELECT, PLAYING, WAVE_COMPLETE, UPGRADING, GAME_OVER
        this.waveNumber = 0;
        this.killCount = 0;
        this.selectedCharacter = null;
        this.isPaused = false;
        this.waveStartTime = 0;
    }

    setState(newState) {
        this.state = newState;
        this.onStateChange?.(newState);
    }

    startWave() {
        this.waveNumber++;
        this.waveStartTime = performance.now();
        this.setState('PLAYING');
    }

    completeWave() {
        this.setState('WAVE_COMPLETE');
    }

    gameOver() {
        this.setState('GAME_OVER');
    }

    incrementKills() {
        this.killCount++;
    }
}