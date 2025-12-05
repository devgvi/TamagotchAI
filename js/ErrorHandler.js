/**
 * @fileoverview Centralized error handling and notification system
 * Provides error logging, user notifications, and fallback mode management
 */

/**
 * ErrorHandler class for centralized error management
 * Requirements: 9.1, 9.4, 10.4
 */
class ErrorHandler {
  constructor() {
    /** @type {HTMLElement|null} */
    this.notificationArea = null;
    
    /** @type {boolean} */
    this.fallbackMode = false;
    
    /** @type {Array<string>} */
    this.errorLog = [];
    
    /** @type {number} */
    this.maxLogSize = 100;
    
    this.initializeNotificationArea();
  }

  /**
   * Initialize or find the notification area in the DOM
   * @private
   */
  initializeNotificationArea() {
    this.notificationArea = document.getElementById('notificationArea');
    
    if (!this.notificationArea) {
      // Create notification area if it doesn't exist
      this.notificationArea = document.createElement('div');
      this.notificationArea.id = 'notificationArea';
      this.notificationArea.className = 'notification-area';
      document.body.appendChild(this.notificationArea);
    }
  }

  /**
   * Log error with context information
   * @param {string} context - Context where error occurred
   * @param {Error|string} error - Error object or message
   * @param {Object} additionalInfo - Additional context information
   */
  logError(context, error, additionalInfo = {}) {
    const timestamp = new Date().toISOString();
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : '';
    
    const logEntry = {
      timestamp,
      context,
      message: errorMessage,
      stack: errorStack,
      ...additionalInfo
    };
    
    // Add to error log
    this.errorLog.push(logEntry);
    
    // Trim log if it exceeds max size
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog.shift();
    }
    
    // Console log with full context
    console.error(`[${context}] ${errorMessage}`, {
      timestamp,
      additionalInfo,
      stack: errorStack
    });
  }

  /**
   * Display user-friendly error notification
   * @param {string} message - User-friendly error message
   * @param {string} type - Notification type ('error', 'warning', 'info', 'success')
   * @param {number} duration - Duration in milliseconds (0 for persistent)
   */
  showNotification(message, type = 'error', duration = 5000) {
    if (!this.notificationArea) {
      this.initializeNotificationArea();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    // Add icon based on type
    const icons = {
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️',
      success: '✅'
    };
    
    const icon = icons[type] || '';
    notification.innerHTML = `
      <span class="notification-icon">${icon}</span>
      <span class="notification-message">${message}</span>
      <button class="notification-close" aria-label="Close">×</button>
    `;
    
    // Add close button handler
    const closeButton = notification.querySelector('.notification-close');
    closeButton.addEventListener('click', () => {
      notification.remove();
    });
    
    this.notificationArea.appendChild(notification);
    
    // Auto-remove after duration (if not persistent)
    if (duration > 0) {
      setTimeout(() => {
        if (notification.parentNode) {
          notification.classList.add('notification-fade-out');
          setTimeout(() => notification.remove(), 300);
        }
      }, duration);
    }
    
    return notification;
  }

  /**
   * Handle webcam permission denied error
   * Requirement: 9.1, 9.4
   * @returns {Object} Error handling result with fallback instructions
   */
  handleWebcamPermissionDenied() {
    this.logError('WebcamManager', 'Webcam permission denied by user');
    
    const message = 'Camera access denied. Please enable camera permissions in your browser settings to use vision features. You can still interact with your pet using manual controls.';
    this.showNotification(message, 'warning', 10000);
    
    this.fallbackMode = true;
    
    return {
      fallbackMode: true,
      message: 'Manual interaction mode enabled'
    };
  }

  /**
   * Handle webcam device not found error
   * Requirement: 9.4
   * @returns {Object} Error handling result with fallback instructions
   */
  handleWebcamNotFound() {
    this.logError('WebcamManager', 'No webcam device found');
    
    const message = 'No camera detected. Please connect a camera to use vision features, or use manual controls to interact with your pet.';
    this.showNotification(message, 'warning', 10000);
    
    this.fallbackMode = true;
    
    return {
      fallbackMode: true,
      message: 'Manual interaction mode enabled'
    };
  }

  /**
   * Handle model loading timeout error
   * @param {string} modelName - Name of the model that failed to load
   * @returns {Object} Error handling result
   */
  handleModelLoadTimeout(modelName) {
    this.logError('VisionAnalyzer', `Model loading timeout: ${modelName}`, { modelName });
    
    const message = `AI model (${modelName}) is taking too long to load. Vision features may be limited. Please check your internet connection.`;
    this.showNotification(message, 'warning', 8000);
    
    return {
      fallbackMode: true,
      message: `${modelName} model unavailable`
    };
  }

  /**
   * Handle LocalStorage full error with state compression
   * Requirement: 10.4
   * @param {Function} compressionCallback - Callback to compress state
   * @returns {Object} Error handling result
   */
  handleStorageFull(compressionCallback) {
    this.logError('PersistenceManager', 'LocalStorage quota exceeded');
    
    try {
      // Attempt to compress state
      if (typeof compressionCallback === 'function') {
        compressionCallback();
        this.showNotification('Storage optimized to save your pet data.', 'info', 5000);
        return { success: true, compressed: true };
      }
    } catch (compressionError) {
      this.logError('PersistenceManager', 'State compression failed', { error: compressionError });
    }
    
    const message = 'Storage is full. Your pet\'s progress may not be saved. Please clear browser data or use a different browser.';
    this.showNotification(message, 'error', 10000);
    
    return { success: false, compressed: false };
  }

  /**
   * Handle corrupted state error
   * Requirement: 10.4
   * @returns {Object} Error handling result with reset instructions
   */
  handleCorruptedState() {
    this.logError('PersistenceManager', 'Saved state is corrupted');
    
    const message = 'Your saved pet data is corrupted and has been reset. Starting with a new pet.';
    this.showNotification(message, 'warning', 8000);
    
    return {
      resetToDefault: true,
      message: 'State reset to default'
    };
  }

  /**
   * Handle general async operation error
   * @param {string} operation - Name of the operation
   * @param {Error} error - Error object
   * @param {Function} retryCallback - Optional retry callback
   * @returns {Object} Error handling result
   */
  handleAsyncError(operation, error, retryCallback = null) {
    this.logError(operation, error);
    
    const errorName = error.name || 'Error';
    const errorMessage = error.message || 'Unknown error';
    
    let userMessage = `An error occurred during ${operation}: ${errorMessage}`;
    
    // Provide specific guidance for common errors
    if (errorName === 'NetworkError' || errorMessage.includes('network')) {
      userMessage = `Network error during ${operation}. Please check your internet connection.`;
    } else if (errorName === 'TimeoutError' || errorMessage.includes('timeout')) {
      userMessage = `${operation} timed out. Please try again.`;
    }
    
    this.showNotification(userMessage, 'error', 7000);
    
    return {
      success: false,
      error: errorMessage,
      retryAvailable: typeof retryCallback === 'function'
    };
  }

  /**
   * Check if system is in fallback mode
   * @returns {boolean}
   */
  isFallbackMode() {
    return this.fallbackMode;
  }

  /**
   * Enable fallback mode
   * @param {string} reason - Reason for enabling fallback mode
   */
  enableFallbackMode(reason) {
    this.fallbackMode = true;
    this.logError('System', `Fallback mode enabled: ${reason}`);
    this.showNotification('Vision features disabled. Using manual interaction mode.', 'info', 6000);
  }

  /**
   * Get error log
   * @param {number} limit - Maximum number of recent errors to return
   * @returns {Array<Object>}
   */
  getErrorLog(limit = 10) {
    return this.errorLog.slice(-limit);
  }

  /**
   * Clear error log
   */
  clearErrorLog() {
    this.errorLog = [];
  }

  /**
   * Export error log as JSON string
   * @returns {string}
   */
  exportErrorLog() {
    return JSON.stringify(this.errorLog, null, 2);
  }
}

export default ErrorHandler;
