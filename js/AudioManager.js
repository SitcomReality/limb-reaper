export class AudioManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.buffers = {};
        this.volume = 0.4;
        this.muted = false;
        this.initialized = false;
        
        // Resume context on first interaction
        const resume = () => {
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            this.initialized = true;
            window.removeEventListener('click', resume);
            window.removeEventListener('touchstart', resume);
            window.removeEventListener('keydown', resume);
        };
        
        window.addEventListener('click', resume);
        window.addEventListener('touchstart', resume);
        window.addEventListener('keydown', resume);

        this.loadSounds();
    }

    async loadSounds() {
        const soundFiles = {
            'hit': 'hit.mp3',
            'sever': 'sever.mp3',
            'explode': 'explode.mp3',
            'shoot_fire': 'shoot_fire.mp3',
            'shoot_ice': 'shoot_ice.mp3',
            'shoot_lightning': 'shoot_lightning.mp3',
            'impact_heavy': 'impact_heavy.mp3',
            'level_up': 'level_up.mp3'
        };

        for (const [name, file] of Object.entries(soundFiles)) {
            try {
                const response = await fetch(file);
                const arrayBuffer = await response.arrayBuffer();
                this.buffers[name] = await this.ctx.decodeAudioData(arrayBuffer);
            } catch (e) {
                console.warn(`Failed to load sound: ${file}`, e);
            }
        }
    }

    playSound(name, pitchVariance = 0.1) {
        if (this.muted || !this.buffers[name]) return;
        
        const source = this.ctx.createBufferSource();
        source.buffer = this.buffers[name];
        
        // Random pitch variation
        if (pitchVariance > 0) {
            source.playbackRate.value = 1.0 + (Math.random() * pitchVariance * 2 - pitchVariance);
        }
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.value = this.volume;
        
        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        source.start(0);
    }

    setVolume(value) {
        this.volume = Math.max(0, Math.min(1, value));
    }

    toggleMute() {
        this.muted = !this.muted;
        return this.muted;
    }
}