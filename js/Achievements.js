/**
 * @fileoverview Achievement System
 * Tracks funny achievements and milestones
 */

export class Achievements {
  constructor() {
    // Load saved achievements
    this.achievements = this.loadAchievements();
    
    // Achievement definitions
    this.definitions = {
      helicopterParent: {
        id: 'helicopterParent',
        name: 'Helicopter Parent',
        description: 'Checked on pet 100 times in 1 hour',
        icon: '🚁',
        unlocked: false,
        counter: 0,
        requirement: 100,
        timeWindow: 3600000 // 1 hour
      },
      neglectful: {
        id: 'neglectful',
        name: 'Neglectful Owner',
        description: 'Let it poop 5 times',
        icon: '💩',
        unlocked: false,
        counter: 0,
        requirement: 5
      },
      gymBro: {
        id: 'gymBro',
        name: 'Gym Bro',
        description: 'Made it run 50 times',
        icon: '💪',
        unlocked: false,
        counter: 0,
        requirement: 50
      },
      bookworm: {
        id: 'bookworm',
        name: 'Bookworm',
        description: 'Reading activity 20 times',
        icon: '📚',
        unlocked: false,
        counter: 0,
        requirement: 20
      },
      partyAnimal: {
        id: 'partyAnimal',
        name: 'Party Animal',
        description: 'Happy for 24 hours straight',
        icon: '🎉',
        unlocked: false,
        startTime: null,
        requirement: 86400000 // 24 hours
      },
      coffeeAddict: {
        id: 'coffeeAddict',
        name: 'Coffee Addict',
        description: 'Fed coffee 10 times',
        icon: '☕',
        unlocked: false,
        counter: 0,
        requirement: 10
      },
      sugarRush: {
        id: 'sugarRush',
        name: 'Sugar Rush',
        description: 'Fed candy 15 times',
        icon: '🍬',
        unlocked: false,
        counter: 0,
        requirement: 15
      },
      cleanFreak: {
        id: 'cleanFreak',
        name: 'Clean Freak',
        description: 'Cleaned before any poop appeared',
        icon: '✨',
        unlocked: false,
        counter: 0,
        requirement: 20
      },
      nightOwl: {
        id: 'nightOwl',
        name: 'Night Owl',
        description: 'Played at 3 AM',
        icon: '🦉',
        unlocked: false
      },
      speedrunner: {
        id: 'speedrunner',
        name: 'Speedrunner',
        description: 'Reached adult stage in under 12 hours',
        icon: '⚡',
        unlocked: false
      }
    };
    
    // Merge saved data with definitions
    this.mergeAchievements();
    
    // Interaction tracking
    this.interactionTimes = [];
  }
  
  /**
   * Load achievements from localStorage
   */
  loadAchievements() {
    try {
      const saved = localStorage.getItem('petAchievements');
      return saved ? JSON.parse(saved) : {};
    } catch (error) {
      console.error('Failed to load achievements:', error);
      return {};
    }
  }
  
  /**
   * Save achievements to localStorage
   */
  saveAchievements() {
    try {
      const toSave = {};
      Object.keys(this.definitions).forEach(key => {
        toSave[key] = {
          unlocked: this.definitions[key].unlocked,
          counter: this.definitions[key].counter || 0,
          startTime: this.definitions[key].startTime || null
        };
      });
      localStorage.setItem('petAchievements', JSON.stringify(toSave));
    } catch (error) {
      console.error('Failed to save achievements:', error);
    }
  }
  
  /**
   * Merge saved achievements with definitions
   */
  mergeAchievements() {
    Object.keys(this.achievements).forEach(key => {
      if (this.definitions[key]) {
        this.definitions[key].unlocked = this.achievements[key].unlocked || false;
        this.definitions[key].counter = this.achievements[key].counter || 0;
        this.definitions[key].startTime = this.achievements[key].startTime || null;
      }
    });
  }
  
  /**
   * Track interaction for helicopter parent achievement
   */
  trackInteraction() {
    const now = Date.now();
    this.interactionTimes.push(now);
    
    // Remove interactions older than 1 hour
    this.interactionTimes = this.interactionTimes.filter(time => 
      now - time < this.definitions.helicopterParent.timeWindow
    );
    
    // Check if achievement unlocked
    if (this.interactionTimes.length >= this.definitions.helicopterParent.requirement) {
      this.unlock('helicopterParent');
    }
  }
  
  /**
   * Increment achievement counter
   */
  increment(achievementId, amount = 1) {
    const achievement = this.definitions[achievementId];
    if (!achievement || achievement.unlocked) return;
    
    achievement.counter = (achievement.counter || 0) + amount;
    
    if (achievement.counter >= achievement.requirement) {
      this.unlock(achievementId);
    }
    
    this.saveAchievements();
  }
  
  /**
   * Start tracking time-based achievement
   */
  startTracking(achievementId) {
    const achievement = this.definitions[achievementId];
    if (!achievement || achievement.unlocked) return;
    
    achievement.startTime = Date.now();
    this.saveAchievements();
  }
  
  /**
   * Stop tracking time-based achievement
   */
  stopTracking(achievementId) {
    const achievement = this.definitions[achievementId];
    if (!achievement) return;
    
    achievement.startTime = null;
    this.saveAchievements();
  }
  
  /**
   * Check time-based achievement
   */
  checkTimeAchievement(achievementId) {
    const achievement = this.definitions[achievementId];
    if (!achievement || achievement.unlocked || !achievement.startTime) return;
    
    const elapsed = Date.now() - achievement.startTime;
    if (elapsed >= achievement.requirement) {
      this.unlock(achievementId);
    }
  }
  
  /**
   * Unlock achievement
   */
  unlock(achievementId) {
    const achievement = this.definitions[achievementId];
    if (!achievement || achievement.unlocked) return;
    
    achievement.unlocked = true;
    this.saveAchievements();
    
    // Show notification
    this.showAchievementNotification(achievement);
    
    console.log(`🏆 Achievement unlocked: ${achievement.name}`);
  }
  
  /**
   * Show achievement notification
   */
  showAchievementNotification(achievement) {
    const notification = document.createElement('div');
    notification.className = 'achievement-notification';
    notification.innerHTML = `
      <div class="achievement-icon">${achievement.icon}</div>
      <div class="achievement-content">
        <div class="achievement-title">Achievement Unlocked!</div>
        <div class="achievement-name">${achievement.name}</div>
        <div class="achievement-desc">${achievement.description}</div>
      </div>
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => notification.classList.add('show'), 100);
    
    // Remove after 5 seconds
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 500);
    }, 5000);
  }
  
  /**
   * Check night owl achievement
   */
  checkNightOwl() {
    const hour = new Date().getHours();
    if (hour === 3 && !this.definitions.nightOwl.unlocked) {
      this.unlock('nightOwl');
    }
  }
  
  /**
   * Get all unlocked achievements
   */
  getUnlocked() {
    return Object.values(this.definitions).filter(a => a.unlocked);
  }
  
  /**
   * Get achievement progress
   */
  getProgress(achievementId) {
    const achievement = this.definitions[achievementId];
    if (!achievement) return 0;
    
    if (achievement.unlocked) return 100;
    if (!achievement.requirement) return 0;
    
    return Math.min(100, (achievement.counter / achievement.requirement) * 100);
  }
  
  /**
   * Reset all achievements (for testing)
   */
  reset() {
    Object.values(this.definitions).forEach(achievement => {
      achievement.unlocked = false;
      achievement.counter = 0;
      achievement.startTime = null;
    });
    this.saveAchievements();
  }
}

export default Achievements;
