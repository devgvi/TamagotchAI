/**
 * @fileoverview Manages state persistence using LocalStorage
 */

/// <reference path="./types.js" />

import ErrorHandler from './ErrorHandler.js';

export class PersistenceManager {
    constructor(errorHandler = null) {
        this.STORAGE_KEY = 'tamagotchai-state';
        this.COMPRESSED_KEY = 'tamagotchai-state-compressed';
        
        /** @type {ErrorHandler} */
        this.errorHandler = errorHandler || new ErrorHandler();
        
        /** @type {boolean} */
        this.useCompression = false;
    }

    /**
     * Save pet state to LocalStorage
     * Requirement: 10.4
     * @param {import('./types.js').PetState} state - State to save
     * @returns {boolean} Success status
     */
    saveState(state) {
        try {
            const stateData = {
                stats: state.stats,
                age: state.age,
                evolutionStage: state.evolutionStage,
                mood: state.mood,
                lastInteractionTime: state.lastInteractionTime,
                lastSaveTime: Date.now()
            };
            
            const serialized = JSON.stringify(stateData);
            const storageKey = this.useCompression ? this.COMPRESSED_KEY : this.STORAGE_KEY;
            
            try {
                localStorage.setItem(storageKey, serialized);
                return true;
            } catch (storageError) {
                // Check if it's a quota exceeded error
                if (storageError.name === 'QuotaExceededError' || 
                    storageError.code === 22 || 
                    storageError.code === 1014) {
                    
                    this.errorHandler.logError('PersistenceManager.saveState', storageError, {
                        stateSize: serialized.length,
                        useCompression: this.useCompression
                    });
                    
                    // Try compression if not already using it
                    if (!this.useCompression) {
                        const result = this.errorHandler.handleStorageFull(() => {
                            this.compressState(stateData);
                        });
                        
                        if (result.success) {
                            return true;
                        }
                    } else {
                        // Already compressed, can't save
                        this.errorHandler.handleStorageFull(null);
                    }
                    
                    return false;
                }
                throw storageError;
            }
        } catch (error) {
            this.errorHandler.logError('PersistenceManager.saveState', error);
            this.errorHandler.showNotification(
                'Failed to save your pet\'s progress. Your changes may not be saved.',
                'error',
                7000
            );
            return false;
        }
    }
    
    /**
     * Compress and save state by removing unnecessary data
     * Requirement: 10.4
     * @param {Object} stateData - State data to compress
     * @private
     */
    compressState(stateData) {
        try {
            // Create compressed version with rounded stats
            const compressed = {
                s: {
                    h: Math.round(stateData.stats.hunger),
                    hp: Math.round(stateData.stats.happiness),
                    c: Math.round(stateData.stats.cleanliness),
                    hl: Math.round(stateData.stats.health),
                    b: Math.round(stateData.stats.boredom || 20)
                },
                a: stateData.age,
                e: stateData.evolutionStage,
                m: stateData.mood,
                l: stateData.lastInteractionTime,
                t: Date.now()
            };
            
            const serialized = JSON.stringify(compressed);
            localStorage.setItem(this.COMPRESSED_KEY, serialized);
            
            // Remove old uncompressed data
            localStorage.removeItem(this.STORAGE_KEY);
            
            this.useCompression = true;
            console.log('State compressed successfully');
        } catch (error) {
            this.errorHandler.logError('PersistenceManager.compressState', error);
            throw error;
        }
    }
    
    /**
     * Decompress state data
     * @param {Object} compressed - Compressed state data
     * @returns {Object} Decompressed state data
     * @private
     */
    decompressState(compressed) {
        return {
            stats: {
                hunger: compressed.s.h,
                happiness: compressed.s.hp,
                cleanliness: compressed.s.c,
                health: compressed.s.hl,
                boredom: compressed.s.b || 20
            },
            age: compressed.a,
            evolutionStage: compressed.e,
            mood: compressed.m,
            lastInteractionTime: compressed.l,
            lastSaveTime: compressed.t
        };
    }

    /**
     * Load pet state from LocalStorage
     * Requirement: 10.4
     * @returns {import('./types.js').PetState | null} Loaded state or null if load fails
     */
    loadState() {
        try {
            // Try loading compressed state first
            let serialized = localStorage.getItem(this.COMPRESSED_KEY);
            let isCompressed = false;
            
            if (serialized) {
                isCompressed = true;
                this.useCompression = true;
            } else {
                // Fall back to uncompressed state
                serialized = localStorage.getItem(this.STORAGE_KEY);
            }
            
            if (!serialized) {
                return null;
            }
            
            let parsed;
            try {
                parsed = JSON.parse(serialized);
            } catch (parseError) {
                // Corrupted JSON
                this.errorHandler.logError('PersistenceManager.loadState', parseError, {
                    dataLength: serialized.length,
                    isCompressed
                });
                this.errorHandler.handleCorruptedState();
                this.clearState();
                return null;
            }
            
            // Decompress if needed
            if (isCompressed) {
                try {
                    parsed = this.decompressState(parsed);
                } catch (decompressError) {
                    this.errorHandler.logError('PersistenceManager.loadState', decompressError);
                    this.errorHandler.handleCorruptedState();
                    this.clearState();
                    return null;
                }
            }
            
            // Validate the loaded state (now auto-fixes missing/invalid values)
            if (!this.validateState(parsed)) {
                console.error('State validation failed after auto-fix attempts:', parsed);
                this.errorHandler.logError('PersistenceManager.loadState', 'State validation failed', {
                    state: parsed
                });
                this.errorHandler.handleCorruptedState();
                this.clearState();
                return null;
            }
            
            console.log('State validated and auto-fixed if needed');
            
            console.log('State loaded successfully', isCompressed ? '(compressed)' : '(uncompressed)');
            
            return {
                stats: parsed.stats,
                age: parsed.age,
                evolutionStage: parsed.evolutionStage,
                mood: parsed.mood,
                lastInteractionTime: parsed.lastInteractionTime
            };
        } catch (error) {
            this.errorHandler.logError('PersistenceManager.loadState', error);
            this.errorHandler.showNotification(
                'Failed to load saved pet data. Starting with a new pet.',
                'warning',
                6000
            );
            return null;
        }
    }

    /**
     * Validate state structure and values
     * @param {any} state - State to validate
     * @returns {boolean} Whether state is valid
     */
    validateState(state) {
        // Check required fields exist
        if (!state || typeof state !== 'object') {
            return false;
        }
        
        if (!state.stats || typeof state.stats !== 'object') {
            return false;
        }
        
        // Validate stats object has required fields (with defaults for missing ones)
        const requiredStats = {
            hunger: 20,
            happiness: 80,
            cleanliness: 80,
            health: 100,
            boredom: 20
        };
        
        for (const [stat, defaultValue] of Object.entries(requiredStats)) {
            // Add missing stat with default value
            if (typeof state.stats[stat] !== 'number') {
                state.stats[stat] = defaultValue;
            }
            // Check stat is in valid range (0-100)
            if (state.stats[stat] < 0 || state.stats[stat] > 100) {
                state.stats[stat] = Math.max(0, Math.min(100, state.stats[stat]));
            }
        }
        
        // Validate other required fields
        if (typeof state.age !== 'number' || state.age < 0) {
            return false;
        }
        
        if (typeof state.evolutionStage !== 'number' || 
            state.evolutionStage < 1 || state.evolutionStage > 3) {
            return false;
        }
        
        const validMoods = ['happy', 'sad', 'sick', 'hungry', 'dirty', 'sleepy', 'bored', 'playful', 'neutral'];
        if (!validMoods.includes(state.mood)) {
            // Fix invalid mood instead of rejecting
            state.mood = 'neutral';
        }
        
        if (typeof state.lastInteractionTime !== 'number' || state.lastInteractionTime < 0) {
            return false;
        }
        
        return true;
    }

    /**
     * Clear saved state from LocalStorage
     * @returns {boolean} Success status
     */
    clearState() {
        try {
            localStorage.removeItem(this.STORAGE_KEY);
            localStorage.removeItem(this.COMPRESSED_KEY);
            this.useCompression = false;
            console.log('State cleared successfully');
            return true;
        } catch (error) {
            this.errorHandler.logError('PersistenceManager.clearState', error);
            return false;
        }
    }

    /**
     * Get default pet state
     * @returns {import('./types.js').PetState} Default state
     */
    getDefaultState() {
        // Generate random stats: 50 + random for good stats, 50 - random for bad stats
        // Random range: 0-30 for variation
        const randomVariation = () => Math.floor(Math.random() * 31); // 0-30
        
        const hunger = 50 - randomVariation(); // 20-50 (lower is better)
        const happiness = 50 + randomVariation(); // 50-80 (higher is better)
        const cleanliness = 50 + randomVariation(); // 50-80 (higher is better)
        const health = 50 + randomVariation(); // 50-80 (higher is better)
        const boredom = 50 - randomVariation(); // 20-50 (lower is better)
        
        console.log('🎲 Generating random default state (50 ± random)...');
        console.log('  Hunger:', hunger, '(50 - random)');
        console.log('  Happiness:', happiness, '(50 + random)');
        console.log('  Cleanliness:', cleanliness, '(50 + random)');
        console.log('  Health:', health, '(50 + random)');
        console.log('  Boredom:', boredom, '(50 - random)');
        
        const defaultState = {
            stats: {
                hunger: hunger,
                happiness: happiness,
                cleanliness: cleanliness,
                health: health,
                boredom: boredom
            },
            age: 0,
            evolutionStage: 1,
            mood: 'happy',
            lastInteractionTime: Date.now()
        };
        
        console.log('✅ Final default state:', defaultState);
        return defaultState;
    }
}
