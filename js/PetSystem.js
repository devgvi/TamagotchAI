/**
 * @fileoverview Pet System core orchestrator for TamagotchAI application
 * Main application controller that manages pet lifecycle and coordinates all subsystems
 */

/// <reference path="./types.js" />

import { StatManager } from './StatManager.js';
import { PersistenceManager } from './PersistenceManager.js';
import { InteractionHandler } from './InteractionHandler.js';
import VisionAnalyzer from './VisionAnalyzer.js';
import PetRenderer from './PetRenderer.js';
import { WebcamManager } from './WebcamManager.js';
import UIFeedback from './UIFeedback.js';
import ErrorHandler from './ErrorHandler.js';
import SpecialEffects from './SpecialEffects.js';
import Achievements from './Achievements.js';
import SoundManager from './SoundManager.js';

/**
 * Load the appropriate VisionAnalyzer based on mode
 */
async function loadVisionAnalyzer(mode, errorHandler) {
    switch (mode) {
        case 'mediapipe':
            const VisionAnalyzerMediaPipe = (await import('./VisionAnalyzer-MediaPipe.js')).default;
            return new VisionAnalyzerMediaPipe(errorHandler);
        case 'bedrock':
            const VisionAnalyzerBedrock = (await import('./VisionAnalyzer-Bedrock.js')).default;
            // Get Bedrock configuration from localStorage
            const bedrockModelKey = localStorage.getItem('bedrockModel') || 'sonnet-4.5';
            const bedrockInterval = parseInt(localStorage.getItem('bedrockInterval') || '3000', 10);
            const useMediaPipeGestures = localStorage.getItem('useMediaPipeGestures') === 'true';
            return new VisionAnalyzerBedrock(errorHandler, {
                modelKey: bedrockModelKey,
                checkInterval: bedrockInterval,
                useMediaPipeGestures: useMediaPipeGestures
            });
        case 'smolvlm':
            const VisionAnalyzerSmolVLM = (await import('./VisionAnalyzer-SmolVLM.js')).default;
            return new VisionAnalyzerSmolVLM(errorHandler);

        case 'original':
        default:
            return new VisionAnalyzer(errorHandler);
    }
}

/**
 * PetSystem class - Main application controller
 * Coordinates all subsystems and manages the pet lifecycle
 */
export class PetSystem {
    constructor(detectionMode = 'original') {
        // Error handler (shared across subsystems)
        this.errorHandler = new ErrorHandler();
        
        // Detection mode
        this.detectionMode = detectionMode;
        
        // Subsystem instances
        this.statManager = null;
        this.persistenceManager = null;
        this.interactionHandler = null;
        this.visionAnalyzer = null;
        this.petRenderer = null;
        this.webcamManager = null;
        this.uiFeedback = null;
        this.specialEffects = null;
        this.achievements = null;
        
        // Current pet state
        /** @type {import('./types.js').PetState | null} */
        this.petState = null;
        
        // Initialization status
        this.isInitialized = false;
        
        // Game loop tracking
        this.isRunning = false;
        this.statDegradationIntervalId = null;
        this.ageIncrementIntervalId = null;
        this.cooldownUpdateIntervalId = null;
        this.lastUpdateTime = Date.now();
        this.lastStatUpdateTime = Date.now();
        this.lastAgeUpdateTime = Date.now();
        
        // Fallback mode flag
        this.fallbackMode = false;
    }

    /**
     * Initialize the Pet System and all subsystems
     * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 9.1, 10.4
     * @returns {Promise<void>}
     * @throws {Error} If initialization fails
     */
    async initialize() {
        if (this.isInitialized) {
            console.log('PetSystem already initialized');
            return;
        }

        console.log('Initializing Pet System...');

        try {
            // Initialize subsystems with shared error handler
            this.statManager = new StatManager();
            this.persistenceManager = new PersistenceManager(this.errorHandler);
            this.interactionHandler = new InteractionHandler();
            this.petRenderer = new PetRenderer();
            this.webcamManager = new WebcamManager(this.errorHandler);
            this.visionAnalyzer = await loadVisionAnalyzer(this.detectionMode, this.errorHandler);
            this.uiFeedback = new UIFeedback();
            this.specialEffects = new SpecialEffects();
            this.achievements = new Achievements();
            this.soundManager = new SoundManager();

            console.log('Subsystems created with detection mode:', this.detectionMode);
            console.log('✅ SoundManager created:', this.soundManager);
            
            // Wire up special effects and achievements to interaction handler
            console.log('InteractionHandler type:', typeof this.interactionHandler);
            console.log('setSpecialEffects method:', typeof this.interactionHandler?.setSpecialEffects);
            
            if (this.interactionHandler && typeof this.interactionHandler.setSpecialEffects === 'function') {
                this.interactionHandler.setSpecialEffects(this.specialEffects);
                this.interactionHandler.setAchievements(this.achievements);
                this.interactionHandler.setSoundManager(this.soundManager);
                console.log('✅ Wired up special effects and sound to InteractionHandler');
            } else {
                console.warn('⚠️ Could not wire up special effects to InteractionHandler');
            }
            
            // Wire up sound manager to special effects
            if (this.specialEffects && typeof this.specialEffects.setSoundManager === 'function') {
                this.specialEffects.setSoundManager(this.soundManager);
                console.log('✅ Wired up sound manager to SpecialEffects');
            }
            
            // Wire up special effects and achievements to renderer
            if (this.petRenderer && typeof this.petRenderer.setSpecialEffects === 'function') {
                this.petRenderer.setSpecialEffects(this.specialEffects);
                this.petRenderer.setAchievements(this.achievements);
                this.petRenderer.setSoundManager(this.soundManager);
                console.log('✅ Wired up special effects and sound to PetRenderer');
            } else {
                console.warn('⚠️ Could not wire up special effects to PetRenderer');
            }

            // Load saved state or create default state (Requirement 10.4)
            let savedState = null;
            try {
                savedState = this.persistenceManager.loadState();
            } catch (loadError) {
                this.errorHandler.logError('PetSystem.initialize', loadError);
                this.errorHandler.handleCorruptedState();
                savedState = null;
            }
            
            if (savedState) {
                console.log('📦 Loaded saved state:', savedState);
                console.log('📊 Loaded stats:', savedState.stats);
                this.petState = savedState;
                
                // Apply time-based degradation for elapsed time since last session (Requirement 10.5)
                try {
                    const now = Date.now();
                    const elapsedSeconds = (now - savedState.lastInteractionTime) / 1000;
                    
                    if (elapsedSeconds > 60) {
                        console.log(`Applying catch-up degradation for ${elapsedSeconds.toFixed(0)} seconds`);
                        
                        // Apply stat degradation (assume idle during offline time)
                        this.petState.stats = this.statManager.applyTimeDegradation(
                            this.petState.stats,
                            elapsedSeconds,
                            savedState.lastInteractionTime,
                            'idle'
                        );
                        this.petState.stats = this.statManager.updateHealth(
                            this.petState.stats,
                            elapsedSeconds
                        );
                        
                        // Calculate age catch-up (Requirement 8.1)
                        // Age increments every 3600 seconds
                        const ageIncrement = Math.floor(elapsedSeconds / 3600);
                        if (ageIncrement > 0) {
                            this.petState.age += ageIncrement;
                            console.log(`Age incremented by ${ageIncrement} to ${this.petState.age}`);
                        }
                        
                        // Recalculate mood
                        this.petState.mood = this.statManager.calculateMood(this.petState.stats);
                        
                        // Save the updated state
                        this.persistenceManager.saveState(this.petState);
                    }
                } catch (degradationError) {
                    this.errorHandler.logError('PetSystem.initialize', degradationError);
                    // Continue with loaded state even if degradation fails
                }
            } else {
                console.log('No saved state found, creating default state');
                this.petState = this.persistenceManager.getDefaultState();
                console.log('✅ Default state assigned to petState:', this.petState);
                console.log('📊 Stats after assignment:', this.petState.stats);
            }

            // Request webcam access and initialize (Requirement 9.1)
            const videoElement = document.getElementById('webcamVideo');
            if (!videoElement) {
                const error = new Error('Webcam video element not found in DOM');
                this.errorHandler.logError('PetSystem.initialize', error);
                this.errorHandler.showNotification(
                    'UI element missing. Please refresh the page.',
                    'error',
                    8000
                );
                throw error;
            }

            // Try to initialize webcam and vision features
            try {
                await this.webcamManager.initialize(videoElement);
                console.log('Webcam initialized');

                // Initialize Vision Analyzer with video element
                try {
                    await this.visionAnalyzer.initialize(videoElement);
                    console.log('Vision Analyzer initialized');
                } catch (visionError) {
                    this.errorHandler.logError('PetSystem.initialize', visionError);
                    this.fallbackMode = true;
                    
                    // Show specific error message for Bedrock backend issues
                    if (visionError.message.includes('backend') || visionError.message.includes('Bedrock')) {
                        this.errorHandler.showNotification(
                            '⚠️ Backend server not running. Start it with: cd backend && npm start',
                            'error',
                            10000
                        );
                    } else {
                        this.errorHandler.showNotification(
                            'Vision detection failed to initialize. App will run in manual mode.',
                            'warning',
                            6000
                        );
                    }
                    
                    console.warn('Vision Analyzer initialization failed, continuing in fallback mode');
                }
            } catch (webcamError) {
                this.errorHandler.logError('PetSystem.initialize', webcamError);
                this.fallbackMode = true;
                console.warn('Webcam initialization failed, continuing in fallback mode');
            }

            // Render initial state
            try {
                this.petRenderer.render(this.petState);
            } catch (renderError) {
                this.errorHandler.logError('PetSystem.initialize', renderError);
                this.errorHandler.showNotification(
                    'Display error. Some visual elements may not work correctly.',
                    'warning',
                    6000
                );
            }

            this.isInitialized = true;
            console.log('Pet System initialized successfully');
            
            if (this.fallbackMode) {
                this.errorHandler.showNotification(
                    'Running in manual mode. Vision features are disabled.',
                    'info',
                    6000
                );
            }

        } catch (error) {
            this.errorHandler.logError('PetSystem.initialize', error);
            this.errorHandler.showNotification(
                'Failed to initialize the pet system. Please refresh the page.',
                'error',
                10000
            );
            throw new Error(`Pet System initialization failed: ${error.message}`);
        }
    }

    /**
     * Get current pet state
     * @returns {import('./types.js').PetState} Current pet state
     */
    getPetState() {
        if (!this.petState) {
            throw new Error('Pet System not initialized');
        }
        
        // Return a copy to prevent external modifications
        return {
            stats: { ...this.petState.stats },
            age: this.petState.age,
            evolutionStage: this.petState.evolutionStage,
            mood: this.petState.mood,
            lastInteractionTime: this.petState.lastInteractionTime
        };
    }

    /**
     * Update pet state with partial updates
     * @param {Partial<import('./types.js').PetState>} updates - Updates to apply
     * @param {Object} statChanges - Optional stat changes for animation feedback
     */
    updatePetState(updates, statChanges = null) {
        if (!this.petState) {
            throw new Error('Pet System not initialized');
        }

        // Apply updates
        if (updates.stats) {
            this.petState.stats = { ...this.petState.stats, ...updates.stats };
        }
        if (updates.age !== undefined) {
            this.petState.age = updates.age;
        }
        if (updates.evolutionStage !== undefined) {
            this.petState.evolutionStage = updates.evolutionStage;
        }
        if (updates.mood !== undefined) {
            this.petState.mood = updates.mood;
        }
        if (updates.lastInteractionTime !== undefined) {
            this.petState.lastInteractionTime = updates.lastInteractionTime;
        }

        // Recalculate mood after stat changes
        this.petState.mood = this.statManager.calculateMood(this.petState.stats);

        // Re-render with animation if stat changes provided
        this.petRenderer.render(this.petState, statChanges);

        // Save state
        this.persistenceManager.saveState(this.petState);
    }

    /**
     * Start the pet system (game loop and vision analysis)
     * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 8.1
     */
    start() {
        if (!this.isInitialized) {
            throw new Error('Pet System not initialized. Call initialize() first.');
        }

        if (this.isRunning) {
            console.warn('Pet System already running');
            return;
        }

        console.log('Starting Pet System...');

        // Start vision analysis if available
        if (this.visionAnalyzer && this.visionAnalyzer.isReady()) {
            this.visionAnalyzer.startAnalysis((detection) => {
                this.handleDetection(detection);
            });
            console.log('Vision analysis started');
        }

        // Start game loop timers
        this.startGameLoop();

        this.isRunning = true;
        this.lastUpdateTime = Date.now();
        this.lastStatUpdateTime = Date.now();
        this.lastAgeUpdateTime = Date.now();

        console.log('Pet System started');
    }

    /**
     * Start the game loop with timers for stat degradation and age increment
     * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 8.1
     * @private
     */
    startGameLoop() {
        // Timer for stat degradation every 5 seconds for more responsive decay
        this.statDegradationIntervalId = setInterval(() => {
            this.updateStats();
        }, 5000); // 5 seconds

        // Timer for age increment every 3600 seconds (Requirement 8.1)
        this.ageIncrementIntervalId = setInterval(() => {
            this.incrementAge();
        }, 3600000); // 3600 seconds = 1 hour

        // Timer for cooldown indicator updates every second
        this.cooldownUpdateIntervalId = setInterval(() => {
            this.updateCooldownDisplay();
        }, 1000); // 1 second

        console.log('Game loop timers started');
    }

    /**
     * Update stats based on time degradation
     * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
     * @private
     */
    updateStats() {
        if (!this.petState) {
            return;
        }

        try {
            const now = Date.now();
            const elapsedSeconds = (now - this.lastStatUpdateTime) / 1000;

            console.log(`Applying stat degradation for ${elapsedSeconds.toFixed(0)} seconds`);

            // Get current activity from renderer
            const currentActivity = this.petRenderer ? this.petRenderer.getCurrentActivity() : null;

            // Apply time-based degradation (Requirements 2.1, 2.2, 2.3)
            this.petState.stats = this.statManager.applyTimeDegradation(
                this.petState.stats,
                elapsedSeconds,
                this.petState.lastInteractionTime,
                currentActivity
            );

            // Update health based on hunger and cleanliness (Requirements 2.4, 2.5)
            this.petState.stats = this.statManager.updateHealth(
                this.petState.stats,
                elapsedSeconds
            );

            // Recalculate mood (Requirement 7.5)
            this.petState.mood = this.statManager.calculateMood(this.petState.stats);
            
            // Show battery joke if hungry
            if (this.petState.stats.hunger > 70 && this.specialEffects && Math.random() < 0.1) {
                this.specialEffects.showBatteryJoke(this.petState.stats.hunger);
                // Play hungry sound
                if (this.soundManager) {
                    this.soundManager.playSound('hungry');
                }
            }
            
            // Maybe show fun fact when happy (every update cycle = 5 seconds)
            if (this.specialEffects) {
                const showed = this.specialEffects.maybeShowFunFact(this.petState.stats);
                if (showed) {
                    console.log('✅ Fun fact displayed!');
                }
            }
            
            // Track party animal achievement
            if (this.achievements) {
                if (this.petState.mood === 'happy') {
                    if (!this.achievements.definitions.partyAnimal.startTime) {
                        this.achievements.startTracking('partyAnimal');
                    }
                    this.achievements.checkTimeAchievement('partyAnimal');
                } else {
                    this.achievements.stopTracking('partyAnimal');
                }
            }

            // Update last stat update time
            this.lastStatUpdateTime = now;

            // Render updated state
            this.petRenderer.render(this.petState);

            // Save state (Requirement 10.5)
            this.persistenceManager.saveState(this.petState);

            console.log('Stats updated:', this.petState.stats);
        } catch (error) {
            this.errorHandler.logError('PetSystem.updateStats', error);
            // Don't stop the game loop - continue with next update
        }
    }

    /**
     * Increment pet age and check for evolution
     * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5
     * @private
     */
    incrementAge() {
        if (!this.petState) {
            return;
        }

        this.petState.age += 1;
        this.lastAgeUpdateTime = Date.now();

        console.log(`Pet age incremented to ${this.petState.age}`);

        // Check for evolution (Requirements 8.2, 8.3, 8.4, 8.5)
        this.checkEvolution();

        // Render updated state
        this.petRenderer.render(this.petState);

        // Save state
        this.persistenceManager.saveState(this.petState);
    }

    /**
     * Check if pet should evolve and update evolution stage
     * Requirements: 8.2, 8.3, 8.4, 8.5
     * @private
     */
    checkEvolution() {
        if (!this.petState) {
            return;
        }

        const currentStage = this.petState.evolutionStage;
        const age = this.petState.age;
        const stats = this.petState.stats;

        // Calculate average of all stats (Requirement 8.3)
        const avgStats = (stats.hunger + stats.happiness + stats.cleanliness + stats.health) / 4;
        // Note: Lower hunger is better, so we invert it for the average
        const adjustedAvgStats = ((100 - stats.hunger) + stats.happiness + stats.cleanliness + stats.health) / 4;

        console.log(`Evolution check: age=${age}, stage=${currentStage}, avgStats=${adjustedAvgStats.toFixed(1)}`);

        let newStage = currentStage;
        let variant = 'normal';

        // Check evolution thresholds (Requirements 8.2, 8.4)
        if (age >= 10 && currentStage < 3) {
            // Stage 3 evolution
            if (adjustedAvgStats > 70) {
                newStage = 3;
                variant = 'normal';
            } else if (adjustedAvgStats < 40) {
                newStage = 3;
                variant = 'neglected';
            } else {
                newStage = 3;
                variant = 'normal';
            }
        } else if (age >= 5 && currentStage < 2) {
            // Stage 2 evolution
            if (adjustedAvgStats > 70) {
                newStage = 2;
                variant = 'normal';
            } else if (adjustedAvgStats < 40) {
                newStage = 2;
                variant = 'neglected';
            } else {
                newStage = 2;
                variant = 'normal';
            }
        }

        // Update evolution stage if changed (Requirement 8.5)
        if (newStage !== currentStage) {
            this.petState.evolutionStage = newStage;
            console.log(`Pet evolved to stage ${newStage} (${variant} variant)!`);
            
            // Display evolution notification
            this.displayNotification(
                `🎉 Your pet evolved to stage ${newStage}!`,
                'success'
            );
        }
    }

    /**
     * Stop the pet system (pauses game loop and saves state)
     * Requirement: 10.5
     */
    stop() {
        if (!this.isRunning) {
            return;
        }

        console.log('Stopping Pet System...');

        try {
            // Stop game loop timers
            this.stopGameLoop();

            // Stop vision analysis
            if (this.visionAnalyzer) {
                try {
                    this.visionAnalyzer.stopAnalysis();
                } catch (visionError) {
                    this.errorHandler.logError('PetSystem.stop', visionError);
                }
            }

            // Save final state (Requirement 10.5)
            if (this.petState) {
                try {
                    this.persistenceManager.saveState(this.petState);
                } catch (saveError) {
                    this.errorHandler.logError('PetSystem.stop', saveError);
                    this.errorHandler.showNotification(
                        'Failed to save your pet\'s progress.',
                        'error',
                        5000
                    );
                }
            }

            this.isRunning = false;
            console.log('Pet System stopped');
        } catch (error) {
            this.errorHandler.logError('PetSystem.stop', error);
            this.isRunning = false;
        }
    }

    /**
     * Stop the game loop timers
     * @private
     */
    stopGameLoop() {
        if (this.statDegradationIntervalId) {
            clearInterval(this.statDegradationIntervalId);
            this.statDegradationIntervalId = null;
        }

        if (this.ageIncrementIntervalId) {
            clearInterval(this.ageIncrementIntervalId);
            this.ageIncrementIntervalId = null;
        }

        if (this.cooldownUpdateIntervalId) {
            clearInterval(this.cooldownUpdateIntervalId);
            this.cooldownUpdateIntervalId = null;
        }

        console.log('Game loop timers stopped');
    }

    /**
     * Handle detection from Vision Analyzer
     * @param {import('./types.js').Detection} detection - Detection from vision system
     * @private
     */
    handleDetection(detection) {
        if (!this.petState) {
            return;
        }

        console.log('Detection received:', detection);

        // Draw bounding box for detection
        if (detection.bbox && this.uiFeedback) {
            this.uiFeedback.drawDetectionBoxes([detection]);
            
            // Clear bounding box after 1 second
            setTimeout(() => {
                this.uiFeedback.clearDetectionBoxes();
            }, 1000);
        }

        // Check if ghost was sleeping and got woken up
        const wakeUpPenalty = this.petRenderer.checkWakeUp();
        
        // Check if should show sarcastic comment (stat-specific)
        if (this.specialEffects) {
            const timeSinceLastInteraction = Date.now() - this.petState.lastInteractionTime;
            console.log('⏰ Time since last interaction:', Math.floor(timeSinceLastInteraction / 1000), 'seconds');
            console.log('📊 Current stats:', this.petState.stats);
            
            const sarcasticStat = this.specialEffects.shouldBeSarcastic(this.petState.stats, timeSinceLastInteraction);
            if (sarcasticStat) {
                console.log('😏 Showing sarcastic comment about:', sarcasticStat);
                this.specialEffects.showSarcasticComment(sarcasticStat);
            } else {
                console.log('😊 Not sarcastic this time');
            }
        }
        
        // Process detection through interaction handler
        const result = this.interactionHandler.processDetection(detection);

        if (result.success) {
            console.log('Interaction successful:', result.message);
            console.log('Stat changes:', result.statChanges);
            console.log('Stats before:', JSON.parse(JSON.stringify(this.petState.stats)));

            // Apply stat changes
            this.petState.stats = this.statManager.applyStatChanges(
                this.petState.stats,
                result.statChanges
            );
            
            // Apply wake-up penalty if ghost was sleeping
            if (wakeUpPenalty) {
                this.petState.stats = this.statManager.applyStatChanges(
                    this.petState.stats,
                    wakeUpPenalty
                );
                // Show wake-up message
                this.displayNotification(wakeUpPenalty.message, 'warning');
            }

            console.log('Stats after:', JSON.parse(JSON.stringify(this.petState.stats)));

            // Update last interaction time
            this.petState.lastInteractionTime = Date.now();

            // Recalculate mood
            this.petState.mood = this.statManager.calculateMood(this.petState.stats);
            console.log('New mood:', this.petState.mood);

            // Show UI feedback for stat changes
            if (this.uiFeedback) {
                // Determine interaction type for animation
                let interactionType = 'food';
                if (detection.type === 'cleaning') interactionType = 'cleaning';
                else if (detection.type === 'gesture') interactionType = 'play';
                else if (detection.type === 'expression') interactionType = 'affection';
                
                this.uiFeedback.showStatChangeFeedback(result.statChanges, interactionType);
                
                // Show interaction message with emoji
                const emojis = {
                    food: '🍎',
                    cleaning: '🧼',
                    play: '👋',
                    affection: '💖'
                };
                this.uiFeedback.showInteractionMessage(result.message, emojis[interactionType]);
            }

            // Render updated state
            this.petRenderer.render(this.petState, result.statChanges);

            // Save state
            this.persistenceManager.saveState(this.petState);

            // Display notification
            this.displayNotification(result.message, 'success');
        } else {
            console.log('Interaction failed:', result.message);
        }
    }

    /**
     * Update cooldown display indicators
     * @private
     */
    updateCooldownDisplay() {
        if (!this.uiFeedback || !this.interactionHandler) {
            return;
        }

        const now = Date.now();
        const cooldowns = {
            food: this.interactionHandler.canInteract('food'),
            cleaning: this.interactionHandler.canInteract('cleaning'),
            play: this.interactionHandler.canInteract('play'),
            affection: this.interactionHandler.canInteract('affection')
        };

        // Calculate remaining cooldown times
        const cooldownTimes = {};
        ['food', 'cleaning', 'play', 'affection'].forEach(type => {
            if (!cooldowns[type]) {
                const lastTime = this.interactionHandler.lastInteractionTimes[type] || 0;
                const cooldownDuration = this.interactionHandler.cooldowns[type] || 5000;
                const elapsed = now - lastTime;
                const remaining = Math.ceil((cooldownDuration - elapsed) / 1000);
                cooldownTimes[type] = Math.max(0, remaining);
            } else {
                cooldownTimes[type] = true;
            }
        });

        this.uiFeedback.updateCooldownIndicators(cooldownTimes);
    }

    /**
     * Display notification message in UI
     * @param {string} message - Message to display
     * @param {string} type - Notification type ('success', 'warning', 'error')
     * @private
     */
    displayNotification(message, type = 'info') {
        const notificationArea = document.getElementById('notificationArea');
        if (!notificationArea) {
            console.warn('Notification area not found in DOM');
            return;
        }

        // Limit to 3 notifications max
        while (notificationArea.children.length >= 3) {
            notificationArea.removeChild(notificationArea.firstChild);
        }

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notificationArea.appendChild(notification);

        // Fade out after 4 seconds, remove after 5 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
        }, 4000);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }

    /**
     * Cleanup and shutdown the system
     */
    shutdown() {
        console.log('Shutting down Pet System...');

        try {
            this.stop();

            // Stop webcam
            if (this.webcamManager) {
                try {
                    this.webcamManager.stop();
                } catch (webcamError) {
                    this.errorHandler.logError('PetSystem.shutdown', webcamError);
                }
            }

            this.isInitialized = false;
            console.log('Pet System shutdown complete');
        } catch (error) {
            this.errorHandler.logError('PetSystem.shutdown', error);
            this.isInitialized = false;
        }
    }
}
