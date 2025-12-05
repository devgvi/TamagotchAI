/**
 * @fileoverview Special Effects and Humor System
 * Handles temporary effects, speech bubbles, and funny interactions
 */

export class SpecialEffects {
  constructor() {
    // Active effects
    this.activeEffects = new Map();
    
    // Speech bubble element
    this.speechBubble = null;
    
    // Sound manager (set externally)
    this.soundManager = null;
    
    // Effect durations (ms)
    this.EFFECT_DURATIONS = {
      sugarRush: 15000,      // 15 seconds
      hiccups: 10000,        // 10 seconds
      hyperactive: 20000,    // 20 seconds (coffee)
      brainFreeze: 5000,     // 5 seconds
      spicy: 8000,           // 8 seconds
      flower: 5000,          // 5 seconds (peace sign)
      crying: 5000,          // 5 seconds (sad reaction)
      blushing: 3000,        // 3 seconds (happy reaction)
      angry: 4000            // 4 seconds (angry reaction)
    };
    
    // Sarcastic comments (general)
    this.sarcasticComments = [
      "Wow, thanks for the bare minimum 🙄",
      "Oh great, you remembered I exist",
      "Finally! I was starting to evolve backwards",
      "Is this thing on? *taps screen*",
      "About time! I was writing my will",
      "Oh look who decided to show up",
      "Better late than never, I guess 😒"
    ];
    
    // Stat-specific sarcastic comments
    this.statSpecificComments = {
      hunger: [
        "🍽️ Oh good, you remembered I need food to exist",
        "Finally! I was about to start eating pixels",
        "Starving here! But sure, take your time 🙄",
        "My stomach was writing angry letters",
        "Food! The thing I've been dreaming about for hours!"
      ],
      health: [
        "💊 Feeling terrible, but thanks for asking... oh wait",
        "Finally noticed I'm sick? How observant 🙄",
        "Oh good, medicine! Only took you forever",
        "I was planning my funeral, but this works too",
        "Wow, healthcare! What a novel concept!"
      ],
      cleanliness: [
        "🧼 Oh great, you noticed the smell",
        "Finally! I was growing my own ecosystem here",
        "Cleaning! What a revolutionary idea 🙄",
        "I was starting to attract flies... ghost flies",
        "About time! I was becoming a biohazard"
      ],
      boredom: [
        "🎮 Oh look, entertainment! I'd forgotten what that was",
        "Finally something to do besides counting pixels",
        "Bored? Me? I was just contemplating existence 🙄",
        "Oh good, you remembered I have a brain",
        "Fun! That thing I vaguely remember from the past"
      ]
    };
    
    // Fun facts (safe, educational, and entertaining)
    this.funFacts = [
      "🐙 Octopuses have three hearts and blue blood!",
      "🌙 A day on Venus is longer than its year!",
      "🐝 Honey never spoils - archaeologists found 3000-year-old honey that's still edible!",
      "🦒 Giraffes have the same number of neck bones as humans: 7!",
      "🌊 The ocean produces over 50% of Earth's oxygen!",
      "🧠 Your brain uses 20% of your body's energy!",
      "⚡ Lightning is 5 times hotter than the sun's surface!",
      "🦋 Butterflies taste with their feet!",
      "🌳 Trees can communicate through underground fungal networks!",
      "🐌 Snails can sleep for up to 3 years!",
      "🎵 Music can help plants grow faster!",
      "🌈 You can't see a full rainbow at ground level - only from the air!",
      "🦎 Some lizards can detach their tails to escape predators!",
      "🌟 There are more stars in the universe than grains of sand on Earth!",
      "🐧 Penguins propose with pebbles!",
      "🦘 Kangaroos can't walk backwards!",
      "🐘 Elephants are the only mammals that can't jump!",
      "🦇 Bats are the only mammals that can fly!",
      "🌺 Bananas are berries, but strawberries aren't!",
      "🦈 Sharks have been around longer than trees!"
    ];
    
    // Last fun fact time
    this.lastFunFactTime = 0;
    this.FUN_FACT_COOLDOWN = 120000; // 2 minutes between facts
    
    // Battery jokes (when hungry)
    this.batteryJokes = [
      "🔋 Low battery: 5% remaining",
      "⚠️ Battery critically low!",
      "🪫 Please charge immediately",
      "💀 Battery: 1% - Send food!",
      "⚡ Power saving mode activated"
    ];
    
    // Initialize speech bubble
    this.initSpeechBubble();
  }
  
  /**
   * Set sound manager
   */
  setSoundManager(soundManager) {
    this.soundManager = soundManager;
  }
  
  /**
   * Initialize speech bubble element
   */
  initSpeechBubble() {
    this.speechBubble = document.getElementById('speechBubble');
    if (!this.speechBubble) {
      this.speechBubble = document.createElement('div');
      this.speechBubble.id = 'speechBubble';
      this.speechBubble.className = 'speech-bubble';
      const ghostContainer = document.querySelector('.ghost-container');
      if (ghostContainer) {
        ghostContainer.appendChild(this.speechBubble);
        console.log('✅ Speech bubble created and added to DOM');
      } else {
        console.error('❌ Ghost container not found! Speech bubbles won\'t work');
      }
    } else {
      console.log('✅ Speech bubble element found');
    }
  }
  
  /**
   * Show speech bubble with text
   */
  showSpeechBubble(text, duration = 3000) {
    if (!this.speechBubble) {
      console.warn('Speech bubble not initialized, trying to create it...');
      this.initSpeechBubble();
      if (!this.speechBubble) return;
    }
    
    console.log('💬 Showing speech bubble:', text);
    this.speechBubble.textContent = text;
    this.speechBubble.style.display = 'block';
    this.speechBubble.classList.add('speech-bubble-show');
    
    setTimeout(() => {
      this.speechBubble.classList.remove('speech-bubble-show');
      setTimeout(() => {
        if (this.speechBubble) {
          this.speechBubble.style.display = 'none';
        }
      }, 300);
    }, duration);
  }
  
  /**
   * Show random sarcastic comment (general or stat-specific)
   */
  showSarcasticComment(specificStat = null) {
    let comment;
    
    if (specificStat && this.statSpecificComments[specificStat]) {
      // Show stat-specific sarcastic comment
      const comments = this.statSpecificComments[specificStat];
      comment = comments[Math.floor(Math.random() * comments.length)];
      console.log(`😏 Showing ${specificStat}-specific sarcastic comment:`, comment);
    } else {
      // Show general sarcastic comment
      comment = this.sarcasticComments[Math.floor(Math.random() * this.sarcasticComments.length)];
      console.log('😏 Showing general sarcastic comment:', comment);
    }
    
    this.showSpeechBubble(comment, 4000);
  }
  
  /**
   * Show random fun fact
   */
  showFunFact() {
    const now = Date.now();
    
    // Check cooldown
    if (now - this.lastFunFactTime < this.FUN_FACT_COOLDOWN) {
      console.log('🤓 Fun fact on cooldown');
      return false;
    }
    
    const fact = this.funFacts[Math.floor(Math.random() * this.funFacts.length)];
    this.showSpeechBubble(`Did you know? ${fact}`, 6000);
    this.lastFunFactTime = now;
    console.log('🤓 Showed fun fact:', fact);
    return true;
  }
  
  /**
   * Show battery joke when hungry
   */
  showBatteryJoke(hungerLevel) {
    const index = Math.min(Math.floor(hungerLevel / 20), this.batteryJokes.length - 1);
    const joke = this.batteryJokes[index];
    this.showSpeechBubble(joke, 3000);
  }
  
  /**
   * Apply special effect
   */
  applyEffect(effectName, duration = null) {
    const effectDuration = duration || this.EFFECT_DURATIONS[effectName] || 5000;
    
    this.activeEffects.set(effectName, {
      startTime: Date.now(),
      duration: effectDuration
    });
    
    console.log(`Applied effect: ${effectName} for ${effectDuration}ms`);
    
    // Auto-remove after duration
    setTimeout(() => {
      this.removeEffect(effectName);
    }, effectDuration);
  }
  
  /**
   * Remove effect
   */
  removeEffect(effectName) {
    this.activeEffects.delete(effectName);
    console.log(`Removed effect: ${effectName}`);
  }
  
  /**
   * Check if effect is active
   */
  hasEffect(effectName) {
    return this.activeEffects.has(effectName);
  }
  
  /**
   * Get all active effects
   */
  getActiveEffects() {
    return Array.from(this.activeEffects.keys());
  }
  
  /**
   * Handle special food reactions
   */
  handleFoodReaction(foodType) {
    switch (foodType) {
      case 'coffee':
        this.applyEffect('hyperactive');
        this.showSpeechBubble('☕ ZOOM ZOOM! *vibrates*', 3000);
        return { happiness: 15, hunger: -10, boredom: -20 };
        
      case 'icecream':
      case 'ice':
        this.applyEffect('brainFreeze');
        this.showSpeechBubble('🥶 BRAIN FREEZE! Aaahhh!', 3000);
        return { happiness: 25, hunger: -15 }; // LOVES ice cream!
        
      case 'candy':
      case 'sugar':
        this.applyEffect('sugarRush');
        this.showSpeechBubble('🍬 SUGAR RUSH! Wheeeee!', 3000);
        return { happiness: 25, hunger: -10, boredom: -15 }; // LOVES candy!
        
      case 'chocolate':
        this.applyEffect('sugarRush');
        this.showSpeechBubble('🍫 OMG CHOCOLATE! Best day ever!', 3000);
        return { happiness: 30, hunger: -12, boredom: -20 }; // LOVES chocolate most!
        
      case 'fruit':
      case 'apple':
      case 'banana':
        this.showSpeechBubble('🍎 Mmm, tasty and healthy!', 3000);
        return { happiness: 15, hunger: -15, health: 5 }; // Likes fruit
        
      case 'cucumber':
        this.showSpeechBubble('🥒 My favorite veggie! Yum!', 3000);
        return { happiness: 20, hunger: -12 }; // Loves cucumber!
        
      case 'vegetable':
      case 'veggie':
      case 'broccoli':
      case 'carrot':
        this.showSpeechBubble('🥦 Ugh, vegetables... Do I have to?', 3000);
        return { happiness: -5, hunger: -10 }; // Dislikes veggies
        
      case 'spicy':
      case 'hot':
      case 'pepper':
        this.applyEffect('spicy');
        this.showSpeechBubble('🔥 HOT HOT HOT! *breathes fire*', 3000);
        return { happiness: 5, hunger: -15 };
        
      case 'drink':
      case 'water':
        // Random chance of hiccups
        if (Math.random() < 0.3) {
          this.applyEffect('hiccups');
          this.showSpeechBubble('*hic* Oops! *hic*', 3000);
        }
        return { hunger: -8 };
        
      default:
        return null;
    }
  }
  
  /**
   * Handle special gestures
   */
  handleSpecialGesture(gesture) {
    switch (gesture) {
      case 'thumbsup':
        this.applyEffect('blushing', 3000);
        this.showSpeechBubble('👍 Thanks! You\'re awesome too! 😊', 3000);
        if (this.soundManager) this.soundManager.playSound('happy');
        return { happiness: 15, boredom: -10, emotion: 'blush' };
        
      case 'peace':
      case 'victory':
        this.applyEffect('blushing', 3000);
        this.applyEffect('flower', 5000); // Show flower for peace sign
        this.showSpeechBubble('✌️ Peace out, dude! 🌼', 3000);
        return { happiness: 15, boredom: -10, emotion: 'blush' };
        
      case 'thumbsdown':
        // First show angry for 2 seconds, then cry
        this.applyEffect('angry', 2000);
        if (this.soundManager) this.soundManager.playSound('angry');
        const insults = [
          '😢 ########! That hurt...',
          '😭 Oh ####! Why?!',
          '😢 #### you too! *sniff*',
          '😭 Well ####! That\'s mean!',
          '😢 ########! I thought we were friends!'
        ];
        const insult = insults[Math.floor(Math.random() * insults.length)];
        this.showSpeechBubble(insult, 4000);
        
        // After 2 seconds, switch to crying
        setTimeout(() => {
          this.applyEffect('crying', 3000);
          if (this.soundManager) this.soundManager.playSound('sad');
        }, 2000);
        
        return { happiness: -15, emotion: 'angry' }; // Start with angry
        
      case 'wave':
        this.applyEffect('blushing', 2000);
        this.showSpeechBubble('👋 Hey there! Nice to see you! 😊', 3000);
        return { happiness: 12, boredom: -10, emotion: 'blush' };
        
      case 'fist':
        this.applyEffect('blushing', 3000);
        this.showSpeechBubble('👊 Fist bump! Yeah! 😎', 3000);
        return { happiness: 15, boredom: -12, emotion: 'blush' };
        
      case 'tongue':
        this.applyEffect('angry', 4000);
        const angryResponses = [
          '😠 ####! Don\'t mock me!',
          '😡 ########! That\'s rude!',
          '😠 Oh ####! Two can play that game! 😛'
        ];
        const response = angryResponses[Math.floor(Math.random() * angryResponses.length)];
        this.showSpeechBubble(response, 3000);
        return { happiness: -5, emotion: 'angry' };
        
      case 'rock':
      case 'paper':
      case 'scissors':
        const choices = ['rock', 'paper', 'scissors'];
        const ghostChoice = choices[Math.floor(Math.random() * 3)];
        this.showSpeechBubble(`I choose ${ghostChoice}! 🎮`, 3000);
        return { happiness: 12, boredom: -15 };
        
      default:
        return null;
    }
  }
  
  /**
   * Handle special expressions (for when gestures are detected as expressions)
   */
  handleSpecialExpression(expression) {
    switch (expression) {
      case 'unhappy':
      case 'sad':
        // This might be thumbs down detected as unhappy
        this.showSpeechBubble('😢 Aww, don\'t be sad! Or... are you giving me thumbs down?', 3000);
        return { happiness: -5 }; // Less penalty than direct thumbs down
        
      default:
        return null;
    }
  }
  
  /**
   * Check if should show sarcastic comment and determine which stat to complain about
   * Returns the stat name if sarcastic, null otherwise
   */
  shouldBeSarcastic(stats, timeSinceLastInteraction) {
    const longTime = timeSinceLastInteraction > 60000; // 1 minute
    
    if (!longTime) {
      console.log('🤔 Not enough time passed for sarcasm');
      return null;
    }
    
    // Check which stats are critically low
    const criticalStats = [];
    if (stats.hunger > 70) criticalStats.push('hunger');
    if (stats.health < 30) criticalStats.push('health');
    if (stats.cleanliness < 30) criticalStats.push('cleanliness');
    if (stats.boredom > 70) criticalStats.push('boredom');
    
    console.log('🤔 Sarcasm check:', { 
      criticalStats, 
      longTime, 
      timeSinceLastInteraction: Math.floor(timeSinceLastInteraction / 1000) + 's' 
    });
    
    // If any stat is critical and random chance, return a random critical stat
    if (criticalStats.length > 0 && Math.random() < 0.7) {
      const chosenStat = criticalStats[Math.floor(Math.random() * criticalStats.length)];
      console.log('😏 Will be sarcastic about:', chosenStat);
      return chosenStat;
    }
    
    return null;
  }
  
  /**
   * Maybe show a fun fact (random chance when pet is happy)
   */
  maybeShowFunFact(stats) {
    // Only show fun facts when ALL stats are above average
    const allStatsGood = 
      stats.hunger < 50 &&        // Low hunger is good (inverted)
      stats.happiness > 50 &&     // High happiness is good
      stats.cleanliness > 50 &&   // High cleanliness is good
      stats.health > 50 &&        // High health is good
      (stats.boredom === undefined || stats.boredom < 50); // Low boredom is good (inverted)
    
    const randomChance = Math.random() < 0.8; // 80% chance when conditions met
    
    console.log('🤓 Fun fact check:', {
      allStatsGood,
      randomChance,
      hunger: stats.hunger + ' (need < 50)',
      happiness: stats.happiness + ' (need > 50)',
      cleanliness: stats.cleanliness + ' (need > 50)',
      health: stats.health + ' (need > 50)',
      boredom: (stats.boredom || 0) + ' (need < 50)'
    });
    
    if (allStatsGood && randomChance) {
      console.log('✅ Conditions met! Showing fun fact...');
      return this.showFunFact();
    } else {
      if (!allStatsGood) {
        console.log('❌ Stats not good enough for fun fact');
      } else {
        console.log('❌ Random chance failed (20% chance to skip)');
      }
    }
    
    return false;
  }
}

export default SpecialEffects;
