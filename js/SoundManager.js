/**
 * @fileoverview Sound Manager for TamagotchAI
 * Generates funny sounds using Web Audio API
 */

export class SoundManager {
  constructor() {
    // Audio context
    this.audioContext = null;
    this.isEnabled = true;
    this.volume = 0.3; // Default volume (0-1)
    
    // Initialize audio context on first user interaction
    this.initialized = false;
    
    // Sound cooldowns to prevent spam
    this.lastSoundTimes = new Map();
    this.soundCooldown = 2000; // 2 seconds between same sounds
  }
  
  /**
   * Initialize audio context (must be called after user interaction)
   */
  initialize() {
    if (this.initialized) return;
    
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.initialized = true;
      console.log('🔊 Sound system initialized');
    } catch (error) {
      console.warn('⚠️ Web Audio API not supported:', error);
      this.isEnabled = false;
    }
  }
  
  /**
   * Check if sound can be played (cooldown)
   */
  canPlaySound(soundName) {
    const now = Date.now();
    const lastTime = this.lastSoundTimes.get(soundName) || 0;
    return (now - lastTime) >= this.soundCooldown;
  }
  
  /**
   * Record sound play time
   */
  recordSound(soundName) {
    this.lastSoundTimes.set(soundName, Date.now());
  }
  
  /**
   * Play a sound
   */
  playSound(soundName) {
    if (!this.isEnabled || !this.initialized) {
      this.initialize(); // Try to initialize
      if (!this.initialized) return;
    }
    
    if (!this.canPlaySound(soundName)) {
      return; // On cooldown
    }
    
    this.recordSound(soundName);
    
    switch (soundName) {
      case 'hungry':
        this.playHungrySound();
        break;
      case 'angry':
        this.playAngrySound();
        break;
      case 'exercise':
        this.playExerciseSound();
        break;
      case 'happy':
        this.playHappySound();
        break;
      case 'sad':
        this.playSadSound();
        break;
      case 'eat':
        this.playEatSound();
        break;
      case 'clean':
        this.playCleanSound();
        break;
      case 'sleep':
        this.playSleepSound();
        break;
      case 'hug':
        this.playHugSound();
        break;
      case 'kiss':
        this.playKissSound();
        break;
      case 'medicine':
        this.playMedicineSound();
        break;
      case 'toy':
        this.playToySound();
        break;
      case 'love':
        this.playLoveSound();
        break;
      case 'giggle':
        this.playGiggleSound();
        break;
      case 'purr':
        this.playPurrSound();
        break;
      case 'yawn':
        this.playYawnSound();
        break;
      case 'sneeze':
        this.playSneezeSound();
        break;
      case 'cough':
        this.playCoughSound();
        break;
      case 'burp':
        this.playBurpSound();
        break;
      case 'snore':
        this.playSnoreSound();
        break;
      case 'chirp':
        this.playChirpSound();
        break;
      case 'bounce':
        this.playBounceSound();
        break;
      case 'splash':
        this.playSplashSound();
        break;
      default:
        console.warn('Unknown sound:', soundName);
    }
  }
  
  /**
   * Hungry sound - stomach growl
   */
  playHungrySound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create oscillator for growl
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    // Growling frequency sweep
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.3);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.6);
    
    osc.type = 'sawtooth';
    
    // Volume envelope
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.3, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
    
    osc.start(now);
    osc.stop(now + 0.6);
  }
  
  /**
   * Angry sound - aggressive beep
   */
  playAngrySound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create two oscillators for harsh sound
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.frequency.setValueAtTime(200 + i * 100, now);
      osc.frequency.linearRampToValueAtTime(150 + i * 100, now + 0.1);
      
      osc.type = 'square';
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(this.volume * 0.2, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      
      osc.start(now);
      osc.stop(now + 0.15);
    }
  }
  
  /**
   * Exercise sound - bouncy running
   */
  playExerciseSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create bouncy footstep sounds
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const startTime = now + i * 0.15;
      
      osc.frequency.setValueAtTime(150, startTime);
      osc.frequency.exponentialRampToValueAtTime(80, startTime + 0.05);
      
      osc.type = 'sine';
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(this.volume * 0.25, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.08);
      
      osc.start(startTime);
      osc.stop(startTime + 0.08);
    }
  }
  
  /**
   * Happy sound - cheerful chirp
   */
  playHappySound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    // Happy ascending chirp
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.1);
    
    osc.type = 'sine';
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.3, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    
    osc.start(now);
    osc.stop(now + 0.15);
  }
  
  /**
   * Sad sound - descending whimper
   */
  playSadSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    // Sad descending tone
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.4);
    
    osc.type = 'sine';
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.25, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    
    osc.start(now);
    osc.stop(now + 0.4);
  }
  
  /**
   * Eat sound - munching
   */
  playEatSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create munching sounds
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const startTime = now + i * 0.12;
      
      osc.frequency.setValueAtTime(200, startTime);
      osc.type = 'square';
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(this.volume * 0.15, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.08);
      
      osc.start(startTime);
      osc.stop(startTime + 0.08);
    }
  }
  
  /**
   * Clean sound - sparkle
   */
  playCleanSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create sparkle effect
    const frequencies = [800, 1000, 1200];
    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const startTime = now + i * 0.05;
      
      osc.frequency.setValueAtTime(freq, startTime);
      osc.type = 'sine';
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(this.volume * 0.2, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);
      
      osc.start(startTime);
      osc.stop(startTime + 0.1);
    });
  }
  
  /**
   * Sleep sound - gentle snore
   */
  playSleepSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    // Gentle snoring sound
    osc.frequency.setValueAtTime(100, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.3);
    osc.frequency.linearRampToValueAtTime(100, now + 0.6);
    
    osc.type = 'triangle';
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.15, now + 0.1);
    gain.gain.linearRampToValueAtTime(this.volume * 0.15, now + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
    
    osc.start(now);
    osc.stop(now + 0.6);
  }
  
  /**
   * Yawn sound - tired stretching sound
   */
  playYawnSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create yawning sound with descending pitch
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.8);
    
    osc.type = 'sine';
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.2, now + 0.2);
    gain.gain.linearRampToValueAtTime(this.volume * 0.2, now + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.9);
    
    osc.start(now);
    osc.stop(now + 0.9);
  }
  
  /**
   * Sneeze sound - quick explosive sound
   */
  playSneezeSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create sneeze with noise burst
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.frequency.setValueAtTime(1000, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
    
    osc.type = 'sawtooth';
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.4, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    
    osc.start(now);
    osc.stop(now + 0.2);
  }
  
  /**
   * Cough sound - rough throat clearing
   */
  playCoughSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create coughing sound with two bursts
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const startTime = now + i * 0.15;
      
      osc.frequency.setValueAtTime(250, startTime);
      osc.frequency.exponentialRampToValueAtTime(150, startTime + 0.1);
      
      osc.type = 'sawtooth';
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(this.volume * 0.3, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.12);
      
      osc.start(startTime);
      osc.stop(startTime + 0.12);
    }
  }
  
  /**
   * Burp sound - comedic belch
   */
  playBurpSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create burping sound with low rumble
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.1);
    osc.frequency.linearRampToValueAtTime(60, now + 0.3);
    
    osc.type = 'sawtooth';
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.25, now + 0.05);
    gain.gain.linearRampToValueAtTime(this.volume * 0.2, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
    
    osc.start(now);
    osc.stop(now + 0.35);
  }
  
  /**
   * Snore sound - rhythmic sleeping sound
   */
  playSnoreSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create snoring sound with rhythm
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const startTime = now + i * 0.3;
      
      osc.frequency.setValueAtTime(90, startTime);
      osc.frequency.linearRampToValueAtTime(110, startTime + 0.15);
      osc.frequency.linearRampToValueAtTime(90, startTime + 0.25);
      
      osc.type = 'triangle';
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(this.volume * 0.18, startTime + 0.05);
      gain.gain.linearRampToValueAtTime(this.volume * 0.18, startTime + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.28);
      
      osc.start(startTime);
      osc.stop(startTime + 0.28);
    }
  }
  
  /**
   * Chirp sound - cute bird-like sound
   */
  playChirpSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create chirping sound
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.1);
    
    osc.type = 'sine';
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.3, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
    
    osc.start(now);
    osc.stop(now + 0.12);
  }
  
  /**
   * Bounce sound - springy boing
   */
  playBounceSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create bouncing sound
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
    
    osc.type = 'square';
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.25, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
    
    osc.start(now);
    osc.stop(now + 0.18);
  }
  
  /**
   * Splash sound - water splash
   */
  playSplashSound() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create splashing sound with noise
    for (let i = 0; i < 5; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const startTime = now + i * 0.03;
      const freq = 300 + Math.random() * 400;
      
      osc.frequency.setValueAtTime(freq, startTime);
      osc.type = 'sawtooth';
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(this.volume * 0.15, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.08);
      
      osc.start(startTime);
      osc.stop(startTime + 0.08);
    }
  }
  
  /**
   * Enable/disable sounds
   */
  setEnabled(enabled) {
    this.isEnabled = enabled;
    console.log(`🔊 Sounds ${enabled ? 'enabled' : 'disabled'}`);
  }
  
  /**
   * Set volume (0-1)
   */
  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    console.log(`🔊 Volume set to ${(this.volume * 100).toFixed(0)}%`);
  }
}

export default SoundManager;
