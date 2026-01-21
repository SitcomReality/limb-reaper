export class AudioManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.buffers = {};
        this.volume = 0.4;
        this.muted = false;
        this.initialized = false;
        
        // Create audio graph
        this.masterGain = this.ctx.createGain();
        this.compressor = this.ctx.createDynamicsCompressor();
        
        // Limiter settings to prevent clipping (grinding noise)
        this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(30, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(12, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.2, this.ctx.currentTime);
        
        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
        this.masterGain.gain.value = this.volume;

        // Voice management
        this.activeVoices = 0;
        this.maxVoices = 32;
        this.lastPlayTimes = {};
        this.throttleTime = 0.04; // 40ms minimum between same sound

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
        
        // Ensure context is running
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        // Voice limiting
        if (this.activeVoices >= this.maxVoices) return;

        // Throttling: prevent same sound from spamming per frame
        const now = this.ctx.currentTime;
        if (this.lastPlayTimes[name] && now - this.lastPlayTimes[name] < this.throttleTime) {
            return;
        }
        this.lastPlayTimes[name] = now;

        const source = this.ctx.createBufferSource();
        source.buffer = this.buffers[name];
        
        // Random pitch variation
        if (pitchVariance > 0) {
            source.playbackRate.value = 1.0 + (Math.random() * pitchVariance * 2 - pitchVariance);
        }
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.value = 1.0; 
        
        source.connect(gainNode);
        gainNode.connect(this.masterGain);
        
        this.activeVoices++;
        source.onended = () => {
            // Explicitly disconnect to help GC and prevent node leakage
            gainNode.disconnect();
            source.disconnect();
            this.activeVoices--;
        };

        source.start(0);
    }

    setVolume(value) {
        this.volume = Math.max(0, Math.min(1, value));
        if (this.masterGain) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.1);
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.masterGain) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.1);
        }
        return this.muted;
    }
}