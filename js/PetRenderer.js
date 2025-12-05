/**
 * @fileoverview Pet Renderer component for displaying ASCII ghost and stats
 */

/**
 * PetRenderer class responsible for rendering the pet's visual representation
 * and updating the UI with current stats
 */
class PetRenderer {
  /**
   * Creates a new PetRenderer instance
   */
  constructor() {
    console.log('PetRenderer constructor called');
    
    // DOM element references
    this.ghostAscii = document.getElementById('ghostAscii');
    this.hungerBar = document.getElementById('hungerBar');
    this.happinessBar = document.getElementById('happinessBar');
    this.cleanlinessBar = document.getElementById('cleanlinessBar');
    this.healthBar = document.getElementById('healthBar');
    this.boredomBar = document.getElementById('boredomBar');
    this.hungerValue = document.getElementById('hungerValue');
    this.happinessValue = document.getElementById('happinessValue');
    this.cleanlinessValue = document.getElementById('cleanlinessValue');
    this.healthValue = document.getElementById('healthValue');
    this.boredomValue = document.getElementById('boredomValue');
    this.ageValue = document.getElementById('ageValue');
    this.moodValue = document.getElementById('moodValue');
    this.stageValue = document.getElementById('stageValue');
    this.statusIcon = document.getElementById('petStatusIcon');

    console.log('PetRenderer elements:', {
      ghostAscii: this.ghostAscii,
      hungerBar: this.hungerBar,
      ageValue: this.ageValue
    });

    // ASCII ghost designs for all moods and stages
    this.ghostDesigns = this.initializeGhostDesigns();
    
    // Sleep tracking
    this.sleepStartTime = null;
    this.isAsleep = false;
    this.SLEEP_THRESHOLD = 60000; // 1 minute of being sleepy = falls asleep
    
    // Activity system
    this.currentActivity = null;
    this.activityStartTime = null;
    this.activityChangeInterval = null;
    this.position = 'center'; // 'left', 'center', 'right'
    
    // Poop tracking
    this.poopDisplay = document.getElementById('poopDisplay');
    this.poopCount = 0;
    this.lastPoopTime = Date.now();
    
    // Wake-up anger tracking
    this.wakeUpAngryUntil = null;
    
    // Special effects system (set externally)
    this.specialEffects = null;
    
    // Sound manager (set externally)
    this.soundManager = null;
    
    // Mood sound tracking
    this.lastMoodSoundTime = 0;
    this.MOOD_SOUND_INTERVAL = 15000; // Play mood sounds every 15 seconds
    
    // Start autonomous behavior
    this.startAutonomousBehavior();
  }
  
  /**
   * Set special effects system
   */
  setSpecialEffects(specialEffects) {
    this.specialEffects = specialEffects;
  }
  
  /**
   * Set sound manager
   */
  setSoundManager(soundManager) {
    this.soundManager = soundManager;
  }

  /**
   * Initialize all ASCII ghost designs for different moods and evolution stages
   * @returns {Object} Ghost designs organized by stage and mood
   */
  initializeGhostDesigns() {
    return {
      1: {
        // Stage 1 - Baby Ghost
        happy: `  .--.
 ( ^^ )
  \\  /
   \\/`,
        sad: `  .--.
 ( .. )
  \\  /
   \\/`,
        sick: `  .--.
 ( xx )
  \\  /
   \\/`,
        hungry: `  .--.
 ( oo )
  \\ O/
   \\/`,
        dirty: `  .--.
 ( ~~ )
  \\  /
   \\/`,
        sleepy: `  .--.
 ( -- )
  \\  /
   \\/`,
        bored: `  .--.
 ( .. )
  \\  /
   \\/`,
        playful: `  .--.
 ( oo )
  \\  /
   \\/`,
        neutral: `  .--.
 ( -- )
  \\  /
   \\/`
      },
      2: {
        // Stage 2 - Teen Ghost
        happy: `  .----.
 ( ^  ^ )
 (  \\/  )
  \\    /
   \\  /
    \\/`,
        sad: `  .----.
 ( .  . )
 (  __  )
  \\    /
   \\  /
    \\/`,
        sick: `  .----.
 ( x  x )
 (  ~~  )
  \\    /
   \\  /
    \\/`,
        hungry: `  .----.
 ( O  O )
 (  \\/  )
  \\    /
   \\  /
    \\/`,
        dirty: `  .----.
 ( ~  ~ )
 (  --  )
  \\    /
   \\  /
    \\/`,
        sleepy: `  .----.
 ( -  - )
 (  __  )
  \\    /
   \\  /
    \\/`,
        bored: `  .----.
 ( .  . )
 (      )
  \\    /
   \\  /
    \\/`,
        playful: `  .----.
 ( o  o )
 (  <>  )
  \\    /
   \\  /
    \\/`,
        neutral: `  .----.
 ( -  - )
 (      )
  \\    /
   \\  /
    \\/`
      },
      3: {
        // Stage 3 - Adult Ghost
        happy: `  .------.
 ( ^    ^ )
(    \\/    )
 \\        /
  \\      /
   \\    /
    \\  /
     \\/`,
        sad: `  .------.
 ( .    . )
(    __    )
 \\        /
  \\      /
   \\    /
    \\  /
     \\/`,
        sick: `  .------.
 ( x    x )
(    ~~    )
 \\        /
  \\      /
   \\    /
    \\  /
     \\/`,
        hungry: `  .------.
 ( O    O )
(    \\/    )
 \\   O    /
  \\      /
   \\    /
    \\  /
     \\/`,
        dirty: `  .------.
 ( ~    ~ )
(    --    )
 \\        /
  \\      /
   \\    /
    \\  /
     \\/`,
        sleepy: `  .------.
 ( -    - )
(    __    )
 \\        /
  \\      /
   \\    /
    \\  /
     \\/`,
        bored: `  .------.
 ( .    . )
(          )
 \\        /
  \\      /
   \\    /
    \\  /
     \\/`,
        playful: `  .------.
 ( o    o )
(   <>     )
 \\        /
  \\      /
   \\    /
    \\  /
     \\/`,
        neutral: `  .------.
 ( -    - )
(          )
 \\        /
  \\      /
   \\    /
    \\  /
     \\/`
      }
    };
  }

  /**
   * Get the appropriate ASCII ghost based on mood and evolution stage
   * @param {MoodState} mood - Current mood state
   * @param {number} evolutionStage - Current evolution stage (1-3)
   * @param {Object} stats - Current pet stats (optional, for angry indicator)
   * @returns {string} ASCII art representation of the ghost
   */
  getASCIIGhost(mood, evolutionStage, stats = null) {
    // Validate inputs
    const stage = Math.max(1, Math.min(3, evolutionStage));
    const validMoods = ['happy', 'sad', 'sick', 'hungry', 'dirty', 'sleepy', 'bored', 'playful', 'neutral'];
    const validMood = validMoods.includes(mood) ? mood : 'neutral';

    let ghost = this.ghostDesigns[stage][validMood] || this.ghostDesigns[stage]['neutral'];
    
    // Add angry indicator if any stat is below 10
    if (stats) {
      const isAngry = stats.health < 10 || 
                      stats.hunger > 90 || // hunger is inverted (higher is worse)
                      stats.cleanliness < 10 || 
                      stats.happiness < 10;
      
      if (isAngry) {
        // Add # to the top right of the ghost
        const lines = ghost.split('\n');
        if (lines.length > 0) {
          lines[0] = lines[0] + ' #';
        }
        ghost = lines.join('\n');
      }
    }
    
    return ghost;
  }

  /**
   * Render the pet state to the DOM
   * @param {PetState} state - Current pet state to render
   * @param {Object} statChanges - Optional stat changes for animation
   */
  render(state, statChanges = null) {
    // Check if any interaction happened (waking up the ghost)
    const wasAsleep = this.isAsleep;
    
    // Check for poop (pass statChanges to detect cleaning)
    this.checkAndDisplayPoop(state.stats, statChanges);
    
    // Check for auto-sleep
    this.checkAutoSleep(state.stats);
    
    // Update sleep state
    this.updateSleepState(state);
    
    // Render ASCII ghost with stats for angry indicator
    let ghost = this.getASCIIGhost(state.mood, state.evolutionStage, state.stats);
    
    // Add Zzz if asleep
    if (this.isAsleep) {
      const lines = ghost.split('\n');
      if (lines.length > 0) {
        lines[0] = lines[0] + '  Zzz';
      }
      ghost = lines.join('\n');
    }
    
    console.log('Rendering ghost:', { mood: state.mood, stage: state.evolutionStage, ghost, element: this.ghostAscii });
    if (this.ghostAscii) {
      this.ghostAscii.textContent = ghost;
      
      // Apply animation classes based on state
      this.ghostAscii.classList.remove('ghost-angry', 'ghost-sleepy', 'ghost-asleep', 'ghost-crying', 'ghost-blushing',
        'ghost-hyperactive', 'ghost-brain-freeze', 'ghost-sugar-rush', 'ghost-spicy', 'ghost-hiccups', 'ghost-flower');
      
      if (this.isAsleep) {
        this.ghostAscii.classList.add('ghost-asleep');
      } else if (state.mood === 'sleepy') {
        this.ghostAscii.classList.add('ghost-sleepy');
      } else if (this.isAngry(state.stats)) {
        this.ghostAscii.classList.add('ghost-angry');
      }
      
      // Play periodic mood sounds
      this.playMoodSound(state.mood);
      
      // Apply special effects
      if (this.specialEffects) {
        const effects = this.specialEffects.getActiveEffects();
        console.log('🎨 Active effects:', effects);
        effects.forEach(effect => {
          const className = `ghost-${effect}`;
          this.ghostAscii.classList.add(className);
          console.log('✅ Applied effect class:', className);
        });
      }
      
      // Update activity display
      this.updateActivityDisplay();
      
      console.log('Ghost rendered successfully');
    } else {
      console.error('ghostAscii element is null!');
    }

    // Update stat bars and values with animation if changes provided
    const shouldAnimate = statChanges !== null;
    
    this.updateStatBar(this.hungerBar, this.hungerValue, state.stats.hunger, shouldAnimate, true); // inverted colors
    this.updateStatBar(this.happinessBar, this.happinessValue, state.stats.happiness, shouldAnimate, false);
    this.updateStatBar(this.cleanlinessBar, this.cleanlinessValue, state.stats.cleanliness, shouldAnimate, false);
    this.updateStatBar(this.healthBar, this.healthValue, state.stats.health, shouldAnimate, false);
    this.updateStatBar(this.boredomBar, this.boredomValue, state.stats.boredom || 20, shouldAnimate, true); // inverted colors

    // Update pet info
    if (this.ageValue) {
      this.ageValue.textContent = `${state.age} ${state.age === 1 ? 'hour' : 'hours'}`;
    }
    if (this.moodValue) {
      this.moodValue.textContent = state.mood;
    }
    if (this.stageValue) {
      this.stageValue.textContent = state.evolutionStage;
    }
    
    // Update status icon
    this.updateStatusIcon(state.stats);
  }

  /**
   * Update the status icon based on pet's most urgent need
   * @param {Object} stats - Pet stats object
   */
  updateStatusIcon(stats) {
    if (!this.statusIcon) return;
    
    // Determine the most urgent need
    const needs = [
      { type: 'health', value: stats.health, icon: '💊', title: 'Sick - Health is low!' },
      { type: 'hunger', value: 100 - stats.hunger, icon: '🍔', title: 'Hungry - Feed me!' }, // Invert hunger (lower is better)
      { type: 'cleanliness', value: stats.cleanliness, icon: '💩', title: 'Dirty - Need cleaning!' },
      { type: 'happiness', value: stats.happiness, icon: '😴', title: 'Bored - Play with me!' }
    ];
    
    // Sort by value (lowest first = most urgent)
    needs.sort((a, b) => a.value - b.value);
    
    const mostUrgent = needs[0];
    
    // If all stats are good (above 60), show happy face
    if (mostUrgent.value >= 60) {
      this.statusIcon.textContent = '😊';
      this.statusIcon.title = 'Happy and healthy!';
      this.statusIcon.style.background = 'rgba(76, 175, 80, 0.2)';
    } else if (mostUrgent.value < 30) {
      // Critical need
      this.statusIcon.textContent = mostUrgent.icon;
      this.statusIcon.title = mostUrgent.title;
      this.statusIcon.style.background = 'rgba(244, 67, 54, 0.2)';
      this.statusIcon.style.animation = 'statusUrgent 1s ease-in-out infinite';
    } else {
      // Moderate need
      this.statusIcon.textContent = mostUrgent.icon;
      this.statusIcon.title = mostUrgent.title;
      this.statusIcon.style.background = 'rgba(255, 193, 7, 0.2)';
      this.statusIcon.style.animation = 'statusPulse 2s ease-in-out infinite';
    }
  }

  /**
   * Update a stat bar and its value display
   * @param {HTMLElement} barElement - The stat bar fill element
   * @param {HTMLElement} valueElement - The stat value text element
   * @param {number} value - The stat value (0-100)
   * @param {boolean} animate - Whether to animate the change
   * @param {boolean} invertColors - Whether to invert color logic (for hunger where high = bad)
   */
  updateStatBar(barElement, valueElement, value, animate = false, invertColors = false) {
    if (barElement) {
      const clampedValue = Math.max(0, Math.min(100, value));
      barElement.style.width = `${clampedValue}%`;
      
      // Update color based on value (inverted for hunger)
      const effectiveValue = invertColors ? (100 - clampedValue) : clampedValue;
      
      if (effectiveValue < 30) {
        barElement.style.background = 'linear-gradient(90deg, #e74c3c, #c0392b)';
      } else if (effectiveValue < 60) {
        barElement.style.background = 'linear-gradient(90deg, #f39c12, #e67e22)';
      } else {
        barElement.style.background = 'linear-gradient(90deg, #667eea, #764ba2)';
      }

      // Add pulse animation if stat changed
      if (animate && barElement.parentElement) {
        barElement.parentElement.classList.add('stat-change');
        setTimeout(() => {
          barElement.parentElement.classList.remove('stat-change');
        }, 500);
      }
    }
    
    if (valueElement) {
      valueElement.textContent = Math.round(value);
    }
  }
  
  /**
   * Check if pet is angry (any stat critically low or just woken up)
   * @param {Object} stats - Pet stats
   * @returns {boolean} True if angry
   */
  isAngry(stats) {
    // Check if still angry from being woken up
    if (this.wakeUpAngryUntil && Date.now() < this.wakeUpAngryUntil) {
      return true;
    }
    
    return stats.health < 10 || 
           stats.hunger > 90 || 
           stats.cleanliness < 10 || 
           stats.happiness < 10;
  }
  
  /**
   * Update sleep state based on mood
   * @param {PetState} state - Current pet state
   */
  updateSleepState(state) {
    const now = Date.now();
    
    // If mood is sleepy, start tracking sleep time
    if (state.mood === 'sleepy') {
      if (!this.sleepStartTime) {
        this.sleepStartTime = now;
      }
      
      // Check if enough time has passed to fall asleep
      const sleepDuration = now - this.sleepStartTime;
      if (sleepDuration >= this.SLEEP_THRESHOLD && !this.isAsleep) {
        this.isAsleep = true;
        this.currentActivity = null; // Stop activities when asleep
        this.updateActivityIcon();
        
        // Play snore sound when falling asleep
        if (this.soundManager) {
          this.soundManager.playSound('snore');
        }
      }
    } else {
      // Reset sleep tracking if mood changes
      this.sleepStartTime = null;
      this.isAsleep = false;
    }
  }
  
  /**
   * Check if ghost was woken up and return anger penalty
   * @returns {Object|null} Stat changes if woken up, null otherwise
   */
  checkWakeUp() {
    if (this.isAsleep) {
      // Ghost was woken up - make it angry!
      this.isAsleep = false;
      this.sleepStartTime = null;
      
      // Set wake-up anger timer (angry for 10 seconds)
      this.wakeUpAngryUntil = Date.now() + 10000;
      
      return {
        happiness: -25,
        hunger: 15, // Waking up makes it hungry!
        message: '😠 You woke me up! I was sleeping! Now I\'m HUNGRY!'
      };
    }
    return null;
  }
  
  /**
   * Start autonomous behavior system
   */
  startAutonomousBehavior() {
    // Change activity every 10-30 seconds
    const changeActivity = () => {
      this.chooseNewActivity();
      const nextChange = 10000 + Math.random() * 20000; // 10-30 seconds
      this.activityChangeInterval = setTimeout(changeActivity, nextChange);
    };
    
    // Start first activity
    changeActivity();
  }
  
  /**
   * Set achievements system
   */
  setAchievements(achievements) {
    this.achievements = achievements;
  }
  
  /**
   * Choose a new random activity
   */
  chooseNewActivity() {
    const activities = [
      { name: 'reading', icon: '📖', duration: 15000 },
      { name: 'gaming', icon: '🎮', duration: 20000 },
      { name: 'running', icon: '🏃', duration: 10000, scrolling: true },
      { name: 'music', icon: '🎵', duration: 15000 },
      { name: 'dreaming', icon: '💭', duration: 12000 },
      { name: 'bored', icon: '😑', duration: 8000 },
      { name: 'wandering', icon: '🚶', duration: 8000 },
      { name: 'idle', icon: '', duration: 5000 }
    ];
    
    // Don't do activities if asleep
    if (this.isAsleep) {
      this.currentActivity = null;
      return;
    }
    
    // Choose random activity
    const activity = activities[Math.floor(Math.random() * activities.length)];
    this.currentActivity = activity;
    this.activityStartTime = Date.now();
    
    // Play sounds for certain activities
    if (this.soundManager) {
      switch (activity.name) {
        case 'running':
          this.soundManager.playSound('bounce');
          break;
        case 'gaming':
          this.soundManager.playSound('chirp');
          break;
        case 'bored':
          this.soundManager.playSound('yawn');
          break;
        case 'bathing':
          this.soundManager.playSound('splash');
          break;
      }
    }
    
    // For scrolling activities (running), start from one side and move to the other
    if (activity.scrolling) {
      // Randomly choose direction
      if (Math.random() > 0.5) {
        this.startScrolling('right', 'left');
      } else {
        this.startScrolling('left', 'right');
      }
    } else {
      // Choose a new random position (different from current if possible)
      const positions = ['left', 'center', 'right'];
      const availablePositions = positions.filter(p => p !== this.position);
      if (availablePositions.length > 0 && Math.random() > 0.3) {
        // 70% chance to move to a different position
        this.position = availablePositions[Math.floor(Math.random() * availablePositions.length)];
      } else {
        // 30% chance to stay or pick any position
        this.position = positions[Math.floor(Math.random() * positions.length)];
      }
    }
    
    console.log(`Ghost is now ${activity.name} at ${this.position}`);
    
    // Track achievements
    if (this.achievements) {
      if (activity.name === 'reading') {
        this.achievements.increment('bookworm');
      }
      if (activity.name === 'running') {
        this.achievements.increment('gymBro');
        // Play exercise sound
        if (this.soundManager) {
          this.soundManager.playSound('exercise');
        }
      }
    }
    
    // Update ghost display
    this.updateActivityDisplay();
  }
  
  /**
   * Update the activity display
   */
  updateActivityDisplay() {
    if (!this.ghostAscii) return;
    
    // Apply position class
    this.ghostAscii.classList.remove('ghost-left', 'ghost-center', 'ghost-right');
    this.ghostAscii.classList.add(`ghost-${this.position}`);
    
    // Apply activity class
    this.ghostAscii.classList.remove('ghost-running', 'ghost-reading', 'ghost-gaming', 'ghost-wandering');
    if (this.currentActivity) {
      if (this.currentActivity.name === 'running') {
        this.ghostAscii.classList.add('ghost-running');
      } else if (this.currentActivity.name === 'reading') {
        this.ghostAscii.classList.add('ghost-reading');
      } else if (this.currentActivity.name === 'gaming') {
        this.ghostAscii.classList.add('ghost-gaming');
      } else if (this.currentActivity.name === 'wandering') {
        this.ghostAscii.classList.add('ghost-wandering');
      }
    }
    
    // Update activity icon display
    this.updateActivityIcon();
  }
  
  /**
   * Update activity icon next to ghost
   */
  updateActivityIcon() {
    // Find or create activity icon element
    let activityIcon = document.getElementById('ghostActivityIcon');
    if (!activityIcon) {
      activityIcon = document.createElement('div');
      activityIcon.id = 'ghostActivityIcon';
      activityIcon.className = 'ghost-activity-icon';
      if (this.ghostAscii && this.ghostAscii.parentElement) {
        this.ghostAscii.parentElement.appendChild(activityIcon);
      }
    }
    
    if (this.currentActivity && this.currentActivity.icon) {
      activityIcon.textContent = this.currentActivity.icon;
      activityIcon.style.display = 'block';
    } else {
      activityIcon.style.display = 'none';
    }
  }
  
  /**
   * Start scrolling animation from one side to another
   * @param {string} from - Starting position ('left' or 'right')
   * @param {string} to - Ending position ('left' or 'right')
   */
  startScrolling(from, to) {
    if (!this.ghostAscii) return;
    
    // Set starting position
    this.position = from;
    this.scrollDirection = to;
    this.updateActivityDisplay();
    
    // Apply flip if running left
    if (to === 'left') {
      this.ghostAscii.classList.add('ghost-running-left');
    } else {
      this.ghostAscii.classList.remove('ghost-running-left');
    }
    
    // Calculate scroll distance and duration
    const duration = this.currentActivity.duration || 10000;
    const startPos = from === 'left' ? -100 : 100;
    const endPos = to === 'left' ? -100 : 100;
    
    // Animate scrolling
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease in-out function
      const easeProgress = progress < 0.5 
        ? 2 * progress * progress 
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      
      const currentPos = startPos + (endPos - startPos) * easeProgress;
      
      if (this.ghostAscii) {
        this.ghostAscii.style.marginLeft = `${currentPos}px`;
      }
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        // Finished scrolling
        this.position = to;
        if (this.ghostAscii) {
          this.ghostAscii.classList.remove('ghost-running-left');
        }
      }
    };
    
    requestAnimationFrame(animate);
  }
  
  /**
   * Check if ghost needs to poop and display it
   * @param {Object} stats - Current pet stats
   * @param {Object} statChanges - Stat changes from interactions
   */
  checkAndDisplayPoop(stats, statChanges = null) {
    if (!this.poopDisplay) return;
    
    // If cleanliness is low and enough time has passed, add poop
    if (stats.cleanliness < 30) {
      const timeSinceLastPoop = Date.now() - this.lastPoopTime;
      const poopInterval = 30000; // 30 seconds
      
      if (timeSinceLastPoop > poopInterval && this.poopCount < 5) {
        this.addPoop();
        this.lastPoopTime = Date.now();
      }
    }
    
    // Clean up poop when cleaning interaction happens
    if (statChanges && statChanges.cleanliness && statChanges.cleanliness > 0 && this.poopCount > 0) {
      this.clearPoop();
    }
  }
  
  /**
   * Add a poop to the display
   */
  addPoop() {
    if (!this.poopDisplay) return;
    
    const poop = document.createElement('span');
    poop.className = 'poop-item';
    poop.textContent = '💩';
    this.poopDisplay.appendChild(poop);
    this.poopCount++;
    
    // Track achievement
    if (this.achievements) {
      this.achievements.increment('neglectful');
    }
    
    console.log('💩 Ghost pooped! Cleanliness is low!');
  }
  
  /**
   * Clear all poop from display
   */
  clearPoop() {
    if (!this.poopDisplay) return;
    
    this.poopDisplay.innerHTML = '';
    this.poopCount = 0;
    console.log('✨ Poop cleaned up!');
  }
  
  /**
   * Check if ghost should go to sleep
   * @param {Object} stats - Current pet stats
   * @returns {boolean} True if ghost went to sleep
   */
  checkAutoSleep(stats) {
    // If very sleepy (happiness < 20 and health < 40), force sleep
    if (stats.happiness < 20 && stats.health < 40 && !this.isAsleep) {
      console.log('😴 Ghost is exhausted and going to sleep...');
      this.isAsleep = true;
      this.sleepStartTime = Date.now();
      return true;
    }
    return false;
  }
  
  /**
   * Play mood-based sounds periodically
   * @param {string} mood - Current mood
   */
  playMoodSound(mood) {
    if (!this.soundManager) return;
    
    const now = Date.now();
    if (now - this.lastMoodSoundTime < this.MOOD_SOUND_INTERVAL) {
      return; // Too soon
    }
    
    // Play sounds based on mood with some randomness
    const shouldPlay = Math.random() < 0.3; // 30% chance
    if (!shouldPlay) return;
    
    this.lastMoodSoundTime = now;
    
    switch (mood) {
      case 'sick':
        // Randomly cough or sneeze
        if (Math.random() < 0.5) {
          this.soundManager.playSound('cough');
        } else {
          this.soundManager.playSound('sneeze');
        }
        break;
      case 'sleepy':
        this.soundManager.playSound('yawn');
        break;
      case 'bored':
        this.soundManager.playSound('yawn');
        break;
      case 'hungry':
        this.soundManager.playSound('hungry');
        break;
    }
  }
  
  /**
   * Get current activity name
   * @returns {string|null} Current activity name
   */
  getCurrentActivity() {
    return this.currentActivity ? this.currentActivity.name : null;
  }
  
  /**
   * Stop autonomous behavior (cleanup)
   */
  stopAutonomousBehavior() {
    if (this.activityChangeInterval) {
      clearTimeout(this.activityChangeInterval);
      this.activityChangeInterval = null;
    }
  }
}

export default PetRenderer;
