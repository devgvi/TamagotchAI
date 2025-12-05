/**
 * @fileoverview Core type definitions for the TamagotchAI System
 */

/**
 * @typedef {Object} PetStats
 * @property {number} hunger - Hunger level (0-100)
 * @property {number} happiness - Happiness level (0-100)
 * @property {number} cleanliness - Cleanliness level (0-100)
 * @property {number} health - Health level (0-100)
 */

/**
 * @typedef {'happy' | 'sad' | 'sick' | 'playful' | 'neutral'} MoodState
 */

/**
 * @typedef {Object} PetState
 * @property {PetStats} stats - Current pet statistics
 * @property {number} age - Pet age in hours
 * @property {number} evolutionStage - Current evolution stage (1-3)
 * @property {MoodState} mood - Current mood state
 * @property {number} lastInteractionTime - Timestamp of last interaction
 */

/**
 * @typedef {'food' | 'cleaning' | 'gesture' | 'expression'} DetectionType
 */

/**
 * @typedef {Object} Detection
 * @property {DetectionType} type - Type of detection
 * @property {string} item - Specific item or gesture detected
 * @property {number} confidence - Detection confidence (0-1)
 * @property {number} timestamp - Detection timestamp
 */

/**
 * @typedef {Object} StatChanges
 * @property {number} [hunger] - Change in hunger stat
 * @property {number} [happiness] - Change in happiness stat
 * @property {number} [cleanliness] - Change in cleanliness stat
 * @property {number} [health] - Change in health stat
 */

/**
 * @typedef {Object} InteractionResult
 * @property {StatChanges} statChanges - Changes to apply to stats
 * @property {string} message - User-facing message about the interaction
 * @property {boolean} success - Whether the interaction was successful
 */

/**
 * @typedef {'normal' | 'neglected'} EvolutionVariant
 */

/**
 * @typedef {Object} EvolutionConfig
 * @property {number} stage - Evolution stage number
 * @property {number} ageThreshold - Minimum age required
 * @property {number} statThreshold - Minimum average stat required
 * @property {EvolutionVariant} variant - Evolution variant type
 */

export {};
