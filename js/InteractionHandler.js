/**
 * @fileoverview Interaction Handler component for TamagotchAI
 * Translates detected objects/gestures into stat modifications and enforces interaction cooldowns
 */

/**
 * @typedef {import('./types.js').Detection} Detection
 * @typedef {import('./types.js').InteractionResult} InteractionResult
 * @typedef {import('./types.js').StatChanges} StatChanges
 */

/**
 * InteractionHandler class
 * Processes detections and returns stat changes with cooldown enforcement
 */
export class InteractionHandler {
    constructor() {
        // Cooldown tracking: maps interaction type to last interaction timestamp
        this.lastInteractionTimes = new Map();
        
        // Special effects system (set externally)
        this.specialEffects = null;
        
        // Achievements system (set externally)
        this.achievements = null;
        
        // Sound manager (set externally)
        this.soundManager = null;
        
        // Cooldown durations in milliseconds for each interaction type
        this.cooldowns = {
            food: 5000,        // 5 seconds
            cleaning: 5000,    // 5 seconds
            medicine: 6000,    // 6 seconds
            wave: 3000,        // 3 seconds
            hug: 4000,         // 4 seconds
            kiss: 4000,        // 4 seconds
            smile: 4000,       // 4 seconds
            unhappy: 4000,     // 4 seconds
            toy: 4000,         // 4 seconds
            pet: 3000,         // 3 seconds
            gesture: 3000      // 3 seconds (for special gestures)
        };
        
        // Stat change mappings for each interaction type
        this.statMappings = {
            // Food items
            food: {
                hunger: -15,
                happiness: 5
            },
            // Cleaning items
            cleaning: {
                cleanliness: 20
            },
            // Medicine
            medicine: {
                health: 15
            },
            // Wave gesture
            wave: {
                happiness: 10,
                hunger: 3,
                boredom: -10
            },
            // Hug gesture
            hug: {
                happiness: 15,
                boredom: -10
            },
            // Kiss gesture
            kiss: {
                happiness: 12
            },
            // Smile expression
            smile: {
                happiness: 8
            },
            // Unhappy expression (might be thumbs down)
            unhappy: {
                happiness: -5
            },
            // Toy (helps with boredom)
            toy: {
                happiness: 20,
                hunger: 2,
                boredom: -25
            },
            // Petting gesture (helps with boredom)
            pet: {
                happiness: 15,
                boredom: -20
            },
            // Generic gesture (for special gestures handled by SpecialEffects)
            gesture: {
                happiness: 10,
                boredom: -10
            }
        };
    }

    /**
     * Set special effects system
     */
    setSpecialEffects(specialEffects) {
        this.specialEffects = specialEffects;
    }
    
    /**
     * Set achievements system
     */
    setAchievements(achievements) {
        this.achievements = achievements;
    }
    
    /**
     * Set sound manager
     */
    setSoundManager(soundManager) {
        this.soundManager = soundManager;
    }
    
    /**
     * Process a detection and return interaction result
     * @param {Detection} detection - The detection to process
     * @returns {InteractionResult} Result with stat changes and success status
     */
    processDetection(detection) {
        // Determine interaction type from detection
        const interactionType = this._getInteractionType(detection);
        
        if (!interactionType) {
            return {
                statChanges: {},
                message: `Unknown detection: ${detection.item}`,
                success: false
            };
        }
        
        // Check if interaction is on cooldown
        if (!this.canInteract(interactionType)) {
            const remainingCooldown = this._getRemainingCooldown(interactionType);
            return {
                statChanges: {},
                message: `Please wait ${Math.ceil(remainingCooldown / 1000)}s before ${interactionType} again`,
                success: false
            };
        }
        
        // Get stat changes for this interaction type
        let statChanges = { ...this.statMappings[interactionType] };
        let message = this._generateMessage(interactionType, detection.item, statChanges);
        
        if (!statChanges) {
            return {
                statChanges: {},
                message: `No stat mapping for: ${interactionType}`,
                success: false
            };
        }
        
        // Play sound for food
        if (interactionType === 'food' && this.soundManager) {
            this.soundManager.playSound('eat');
            
            // Play burp sound after eating (delayed)
            setTimeout(() => {
                if (this.soundManager) {
                    this.soundManager.playSound('burp');
                }
            }, 1500);
        }
        
        // Play sound for cleaning
        if (interactionType === 'cleaning' && this.soundManager) {
            this.soundManager.playSound('clean');
        }
        
        // Check for special food reactions
        if (interactionType === 'food' && this.specialEffects) {
            console.log('🍕 Checking special food reaction for:', detection.item);
            const specialReaction = this.specialEffects.handleFoodReaction(detection.item);
            if (specialReaction) {
                console.log('✨ Special food reaction triggered!', specialReaction);
                // Merge special reaction stats
                statChanges = { ...statChanges, ...specialReaction };
            } else {
                console.log('No special reaction for:', detection.item);
            }
        }
        
        // Check for special gestures
        if (interactionType === 'gesture' && this.specialEffects) {
            console.log('👋 Checking special gesture for:', detection.item);
            const specialGesture = this.specialEffects.handleSpecialGesture(detection.item);
            if (specialGesture) {
                console.log('✨ Special gesture triggered!', specialGesture);
                statChanges = { ...statChanges, ...specialGesture };
            } else {
                console.log('No special gesture for:', detection.item);
            }
        }
        
        // Check for special expressions (like unhappy = thumbs down)
        if ((interactionType === 'smile' || interactionType === 'kiss' || interactionType === 'unhappy') && this.specialEffects) {
            console.log('😊 Checking special expression for:', detection.item);
            const specialExpression = this.specialEffects.handleSpecialExpression(detection.item);
            if (specialExpression) {
                console.log('✨ Special expression triggered!', specialExpression);
                statChanges = { ...statChanges, ...specialExpression };
            }
        }
        
        // Track achievements
        if (this.achievements) {
            this.achievements.trackInteraction();
            
            // Track specific achievements
            if (interactionType === 'food' && detection.item === 'coffee') {
                this.achievements.increment('coffeeAddict');
            }
            if (interactionType === 'food' && (detection.item === 'candy' || detection.item === 'sugar' || detection.item === 'chocolate')) {
                this.achievements.increment('sugarRush');
            }
            if (interactionType === 'cleaning') {
                this.achievements.increment('cleanFreak');
            }
            
            // Check night owl
            this.achievements.checkNightOwl();
        }
        
        // Update last interaction time
        this.lastInteractionTimes.set(interactionType, detection.timestamp);
        
        return {
            statChanges,
            message,
            success: true
        };
    }

    /**
     * Check if an interaction type is available (not on cooldown)
     * @param {string} interactionType - The interaction type to check
     * @returns {boolean} True if interaction is available
     */
    canInteract(interactionType) {
        const lastTime = this.lastInteractionTimes.get(interactionType);
        
        if (!lastTime) {
            return true; // Never interacted before
        }
        
        const cooldown = this.cooldowns[interactionType];
        if (!cooldown) {
            return true; // No cooldown defined
        }
        
        const elapsed = Date.now() - lastTime;
        return elapsed >= cooldown;
    }

    /**
     * Get remaining cooldown time in milliseconds
     * @param {string} interactionType - The interaction type
     * @returns {number} Remaining cooldown in milliseconds (0 if available)
     * @private
     */
    _getRemainingCooldown(interactionType) {
        const lastTime = this.lastInteractionTimes.get(interactionType);
        
        if (!lastTime) {
            return 0;
        }
        
        const cooldown = this.cooldowns[interactionType] || 0;
        const elapsed = Date.now() - lastTime;
        const remaining = cooldown - elapsed;
        
        return Math.max(0, remaining);
    }

    /**
     * Determine interaction type from detection
     * @param {Detection} detection - The detection
     * @returns {string|null} Interaction type or null if unknown
     * @private
     */
    _getInteractionType(detection) {
        const { type, item } = detection;
        
        // Map detection types to interaction types
        if (type === 'object') {
            // Handle different object types
            if (item === 'food' || item === 'coffee' || item === 'icecream' || item === 'candy' || 
                item === 'sugar' || item === 'chocolate' || item === 'fruit' || item === 'cucumber' ||
                item === 'vegetable' || item === 'spicy' || item === 'drink' || item === 'water') {
                return 'food';
            }
            if (item === 'cleaning' || item === 'toothbrush') {
                return 'cleaning';
            }
            if (item === 'medicine') {
                return 'medicine';
            }
            if (item === 'toy') {
                return 'toy';
            }
        }
        
        // Legacy support for old type names
        if (type === 'food') {
            return 'food';
        }
        
        if (type === 'cleaning') {
            return 'cleaning';
        }
        
        if (type === 'gesture') {
            // Map specific gestures
            if (item === 'wave' || item === 'waving') {
                return 'wave';
            }
            if (item === 'hug' || item === 'hugging') {
                return 'hug';
            }
            if (item === 'pet' || item === 'petting' || item === 'stroke' || item === 'stroking') {
                return 'pet';
            }
            // Special gestures - return 'gesture' so they can be handled by SpecialEffects
            if (item === 'peace' || item === 'victory' || item === 'thumbsup' || item === 'thumbsdown' || 
                item === 'tongue' || item === 'rock' || item === 'paper' || item === 'scissors' || item === 'fist') {
                return 'gesture';
            }
        }
        
        if (type === 'expression') {
            // Map specific expressions
            if (item === 'smile' || item === 'smiling') {
                return 'smile';
            }
            if (item === 'kiss' || item === 'kissing') {
                return 'kiss';
            }
            if (item === 'unhappy' || item === 'sad') {
                return 'unhappy'; // Will be handled by SpecialEffects
            }
        }
        
        return null;
    }

    /**
     * Generate user-facing message for interaction
     * @param {string} interactionType - The interaction type
     * @param {string} item - The detected item
     * @param {StatChanges} statChanges - The stat changes
     * @returns {string} User-facing message
     * @private
     */
    _generateMessage(interactionType, item, statChanges) {
        const changes = [];
        
        if (statChanges.hunger !== undefined) {
            const sign = statChanges.hunger > 0 ? '+' : '';
            changes.push(`${sign}${statChanges.hunger} hunger`);
        }
        
        if (statChanges.happiness !== undefined) {
            const sign = statChanges.happiness > 0 ? '+' : '';
            changes.push(`${sign}${statChanges.happiness} happiness`);
        }
        
        if (statChanges.cleanliness !== undefined) {
            const sign = statChanges.cleanliness > 0 ? '+' : '';
            changes.push(`${sign}${statChanges.cleanliness} cleanliness`);
        }
        
        if (statChanges.health !== undefined) {
            const sign = statChanges.health > 0 ? '+' : '';
            changes.push(`${sign}${statChanges.health} health`);
        }
        
        const changesText = changes.join(', ');
        
        // Generate action-specific message
        const actionMessages = {
            food: `Fed ${item}`,
            cleaning: `Cleaned with ${item}`,
            medicine: `Gave medicine`,
            toy: `Played with ${item}`,
            pet: 'Petted the ghost',
            wave: 'Played with wave',
            hug: 'Gave a hug',
            kiss: 'Gave a kiss',
            smile: 'Smiled at pet'
        };
        
        const action = actionMessages[interactionType] || `Interacted with ${item}`;
        
        return `${action} (${changesText})`;
    }

    /**
     * Reset all cooldowns (useful for testing)
     */
    resetCooldowns() {
        this.lastInteractionTimes.clear();
    }
}
