/**
 * @fileoverview Manages pet statistics, time-based degradation, and mood calculation
 */

/// <reference path="./types.js" />

export class StatManager {
    constructor() {
        // Stat degradation rates (per second) - increased for more noticeable effect
        this.HUNGER_RATE = 8 / 60; // +8 per 60 seconds
        this.CLEANLINESS_RATE = 5 / 60; // -5 per 60 seconds
        this.HAPPINESS_RATE = 10 / 300; // -10 per 300 seconds
        this.HEALTH_DEGRADATION_RATE = 3 / 60; // -3 per 60 seconds
        this.BOREDOM_RATE = 6 / 60; // +6 per 60 seconds
        
        // Thresholds
        this.HUNGER_HEALTH_THRESHOLD = 80;
        this.CLEANLINESS_HEALTH_THRESHOLD = 20;
        
        // Degradation speed multiplier
        this.degradationMultiplier = parseFloat(localStorage.getItem('degradationSpeed')) || 1.0;
    }
    
    /**
     * Set degradation speed multiplier
     */
    setDegradationMultiplier(multiplier) {
        this.degradationMultiplier = multiplier;
        console.log(`Degradation speed: ${multiplier}x`);
    }

    /**
     * Apply stat changes and enforce boundaries
     * @param {import('./types.js').PetStats} stats - Current stats
     * @param {import('./types.js').StatChanges} changes - Changes to apply
     * @returns {import('./types.js').PetStats} Updated stats
     */
    applyStatChanges(stats, changes) {
        const updated = { ...stats };
        
        if (changes.hunger !== undefined) {
            updated.hunger = this.clampStat(stats.hunger + changes.hunger);
        }
        if (changes.happiness !== undefined) {
            updated.happiness = this.clampStat(stats.happiness + changes.happiness);
        }
        if (changes.cleanliness !== undefined) {
            updated.cleanliness = this.clampStat(stats.cleanliness + changes.cleanliness);
        }
        if (changes.health !== undefined) {
            updated.health = this.clampStat(stats.health + changes.health);
        }
        if (changes.boredom !== undefined) {
            updated.boredom = this.clampStat(stats.boredom + changes.boredom);
        }
        
        return updated;
    }

    /**
     * Apply time-based stat degradation
     * @param {import('./types.js').PetStats} stats - Current stats
     * @param {number} elapsedSeconds - Time elapsed since last update
     * @param {number} lastInteractionTime - Timestamp of last interaction
     * @param {string} currentActivity - Current activity name (optional)
     * @returns {import('./types.js').PetStats} Updated stats
     */
    applyTimeDegradation(stats, elapsedSeconds, lastInteractionTime, currentActivity = null) {
        const updated = { ...stats };
        
        // Apply degradation multiplier
        const adjustedSeconds = elapsedSeconds * this.degradationMultiplier;
        
        // Hunger increases over time (Requirement 2.1)
        updated.hunger = this.clampStat(stats.hunger + (this.HUNGER_RATE * adjustedSeconds));
        
        // Cleanliness decreases over time (Requirement 2.2)
        updated.cleanliness = this.clampStat(stats.cleanliness - (this.CLEANLINESS_RATE * adjustedSeconds));
        
        // Happiness decreases if no interaction for 300 seconds (Requirement 2.3)
        const timeSinceInteraction = (Date.now() - lastInteractionTime) / 1000;
        if (timeSinceInteraction >= 300) {
            const happinessDegradation = Math.floor(timeSinceInteraction / 300) * 10 * this.degradationMultiplier;
            updated.happiness = this.clampStat(stats.happiness - happinessDegradation);
        }
        
        // Being hungry decreases happiness
        if (updated.hunger > 70) {
            updated.happiness = this.clampStat(updated.happiness - (1 * adjustedSeconds / 60));
        }
        
        // Being dirty decreases happiness
        if (updated.cleanliness < 30) {
            updated.happiness = this.clampStat(updated.happiness - (1 * adjustedSeconds / 60));
        }
        
        // Boredom increases ONLY when idle/bored (not doing activities)
        const isIdle = !currentActivity || currentActivity === 'idle' || currentActivity === 'bored';
        if (isIdle) {
            updated.boredom = this.clampStat((stats.boredom || 20) + (this.BOREDOM_RATE * adjustedSeconds));
        } else {
            // Doing activities slowly reduces boredom
            updated.boredom = this.clampStat((stats.boredom || 20) - (0.5 * adjustedSeconds / 60));
        }
        
        // High boredom decreases happiness
        if (updated.boredom > 70) {
            updated.happiness = this.clampStat(updated.happiness - (0.5 * adjustedSeconds / 60));
        }
        
        return updated;
    }

    /**
     * Calculate mood based on current stats
     * @param {import('./types.js').PetStats} stats - Current stats
     * @returns {import('./types.js').MoodState} Calculated mood
     */
    calculateMood(stats) {
        // Priority order: sick > hungry > dirty > sleepy > happy > bored
        
        // Sick: Health < 30 (highest priority)
        if (stats.health < 30) {
            return 'sick';
        }
        
        // Hungry: Hunger > 70
        if (stats.hunger > 70) {
            return 'hungry';
        }
        
        // Dirty: Cleanliness < 30
        if (stats.cleanliness < 30) {
            return 'dirty';
        }
        
        // Sleepy: Happiness < 30 AND health < 60
        if (stats.happiness < 30 && stats.health < 60) {
            return 'sleepy';
        }
        
        // Happy: Happiness > 70 AND health > 60 AND hunger < 40 AND boredom < 40
        if (stats.happiness > 70 && stats.health > 60 && stats.hunger < 40 && (stats.boredom || 20) < 40) {
            return 'happy';
        }
        
        // Bored: Boredom > 60 OR happiness < 50
        if ((stats.boredom || 20) > 60 || stats.happiness < 50) {
            return 'bored';
        }
        
        return 'neutral';
    }

    /**
     * Update health based on hunger and cleanliness
     * @param {import('./types.js').PetStats} stats - Current stats
     * @param {number} elapsedSeconds - Time elapsed
     * @returns {import('./types.js').PetStats} Updated stats
     */
    updateHealth(stats, elapsedSeconds) {
        const updated = { ...stats };
        let healthChange = 0;
        
        // Requirement 2.4: Hunger > 80 → health -2 per 60 seconds
        if (stats.hunger > this.HUNGER_HEALTH_THRESHOLD) {
            healthChange -= this.HEALTH_DEGRADATION_RATE * elapsedSeconds;
        }
        
        // Requirement 2.5: Cleanliness < 20 → health -2 per 60 seconds
        if (stats.cleanliness < this.CLEANLINESS_HEALTH_THRESHOLD) {
            healthChange -= this.HEALTH_DEGRADATION_RATE * elapsedSeconds;
        }
        
        // Health recovery: When hunger < 50 AND cleanliness > 50 → health +1 per 60 seconds
        if (stats.hunger < 50 && stats.cleanliness > 50 && stats.health < 100) {
            healthChange += (1 / 60) * elapsedSeconds;
        }
        
        if (healthChange !== 0) {
            updated.health = this.clampStat(stats.health + healthChange);
        }
        
        return updated;
    }

    /**
     * Clamp stat value to valid range (0-100)
     * @param {number} value - Value to clamp
     * @returns {number} Clamped value
     */
    clampStat(value) {
        return Math.max(0, Math.min(100, value));
    }
}
