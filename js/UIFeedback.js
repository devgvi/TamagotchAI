/**
 * @fileoverview UI Feedback component for animations and visual feedback
 * Handles floating text, stat bar animations, ghost animations, and detection overlays
 */

/**
 * UIFeedback class responsible for all UI animations and visual feedback
 * Requirements: 3.1, 3.2, 4.1, 5.1, 6.1
 */
class UIFeedback {
  /**
   * Creates a new UIFeedback instance
   */
  constructor() {
    // DOM element references
    this.petDisplay = document.getElementById('petDisplay');
    this.feedbackMessage = document.getElementById('feedbackMessage');
    this.detectionCanvas = document.getElementById('detectionCanvas');
    this.webcamVideo = document.getElementById('webcamVideo');
    
    // Canvas context for drawing bounding boxes
    this.canvasContext = this.detectionCanvas ? this.detectionCanvas.getContext('2d') : null;
    
    // Cooldown indicators container
    this.cooldownContainer = null;
    this.initializeCooldownIndicators();
    
    // Animation state
    this.isGhostAnimating = false;
    this.activeFloatingTexts = [];
  }

  /**
   * Initialize cooldown indicators in the UI
   * @private
   */
  initializeCooldownIndicators() {
    // Create cooldown container if it doesn't exist
    let container = document.getElementById('cooldownIndicators');
    if (!container) {
      container = document.createElement('div');
      container.id = 'cooldownIndicators';
      container.className = 'cooldown-indicators';
      
      // Insert after interaction feedback
      const feedbackSection = document.querySelector('.interaction-feedback');
      if (feedbackSection && feedbackSection.parentNode) {
        feedbackSection.parentNode.insertBefore(container, feedbackSection.nextSibling);
      }
    }
    this.cooldownContainer = container;
  }

  /**
   * Show floating text animation for stat changes
   * Requirements: 3.1, 3.2, 4.1, 5.1, 6.1
   * @param {string} text - Text to display (e.g., "+15 hunger")
   * @param {string} color - Color of the text
   */
  showFloatingText(text, color = '#667eea') {
    if (!this.petDisplay) return;

    const floatingText = document.createElement('div');
    floatingText.className = 'floating-text';
    floatingText.textContent = text;
    floatingText.style.color = color;
    
    // Position near the pet display
    const rect = this.petDisplay.getBoundingClientRect();
    floatingText.style.left = `${rect.left + rect.width / 2}px`;
    floatingText.style.top = `${rect.top + 20}px`;
    
    document.body.appendChild(floatingText);
    this.activeFloatingTexts.push(floatingText);

    // Remove after animation completes
    setTimeout(() => {
      floatingText.remove();
      this.activeFloatingTexts = this.activeFloatingTexts.filter(t => t !== floatingText);
    }, 2000);
  }

  /**
   * Animate the ghost when interaction is detected
   * Requirements: 3.1, 4.1, 5.1, 6.1
   * @param {string} animationType - Type of animation ('bounce', 'wiggle', 'happy')
   */
  animateGhost(animationType = 'bounce') {
    if (!this.petDisplay || this.isGhostAnimating) return;

    this.isGhostAnimating = true;
    this.petDisplay.classList.add(`ghost-${animationType}`);

    setTimeout(() => {
      this.petDisplay.classList.remove(`ghost-${animationType}`);
      this.isGhostAnimating = false;
    }, 600);
  }

  /**
   * Display recent interaction message
   * Requirements: 3.1, 3.2, 4.1, 5.1, 6.1
   * @param {string} message - Interaction message to display
   * @param {string} emoji - Optional emoji to display with message
   */
  showInteractionMessage(message, emoji = '') {
    if (!this.feedbackMessage) return;

    const fullMessage = emoji ? `${emoji} ${message}` : message;
    this.feedbackMessage.textContent = fullMessage;
    this.feedbackMessage.classList.add('message-appear');

    // Remove animation class after it completes
    setTimeout(() => {
      this.feedbackMessage.classList.remove('message-appear');
    }, 500);
  }

  /**
   * Update cooldown indicators for interaction types
   * Requirements: 3.1, 4.1, 5.1, 6.1
   * @param {Object} cooldowns - Object with interaction types and their cooldown status
   */
  updateCooldownIndicators(cooldowns) {
    if (!this.cooldownContainer) return;

    // Clear existing indicators
    this.cooldownContainer.innerHTML = '';

    // Create indicator for each interaction type
    const interactionTypes = [
      { type: 'food', label: '🍎 Food', color: '#2ecc71' },
      { type: 'cleaning', label: '🧼 Clean', color: '#3498db' },
      { type: 'play', label: '👋 Play', color: '#f39c12' },
      { type: 'affection', label: '💖 Love', color: '#e74c3c' }
    ];

    interactionTypes.forEach(({ type, label, color }) => {
      const indicator = document.createElement('div');
      indicator.className = 'cooldown-indicator';
      
      const isReady = cooldowns[type] === true;
      const cooldownTime = typeof cooldowns[type] === 'number' ? cooldowns[type] : 0;
      
      if (isReady) {
        indicator.classList.add('ready');
        indicator.style.borderColor = color;
      } else {
        indicator.classList.add('cooldown');
      }
      
      indicator.innerHTML = `
        <span class="cooldown-label">${label}</span>
        ${!isReady && cooldownTime > 0 ? `<span class="cooldown-time">${cooldownTime}s</span>` : ''}
      `;
      
      this.cooldownContainer.appendChild(indicator);
    });
  }

  /**
   * Draw bounding boxes around detected objects in webcam feed
   * Requirements: 3.1, 4.1, 5.1, 6.1
   * @param {Array} detections - Array of detection objects with bounding box info
   */
  drawDetectionBoxes(detections) {
    if (!this.canvasContext || !this.detectionCanvas || !this.webcamVideo) return;

    // Resize canvas to match video dimensions
    const videoWidth = this.webcamVideo.videoWidth;
    const videoHeight = this.webcamVideo.videoHeight;
    
    if (videoWidth && videoHeight) {
      this.detectionCanvas.width = videoWidth;
      this.detectionCanvas.height = videoHeight;
    }

    // Clear previous drawings
    this.canvasContext.clearRect(0, 0, this.detectionCanvas.width, this.detectionCanvas.height);

    // Draw each detection
    detections.forEach(detection => {
      if (!detection.bbox) return;

      const [x, y, width, height] = detection.bbox;
      
      // Determine color based on detection type
      let color = '#667eea';
      if (detection.type === 'food') color = '#2ecc71';
      else if (detection.type === 'cleaning') color = '#3498db';
      else if (detection.type === 'gesture') color = '#f39c12';
      else if (detection.type === 'expression') color = '#e74c3c';

      // Draw bounding box
      this.canvasContext.strokeStyle = color;
      this.canvasContext.lineWidth = 3;
      this.canvasContext.strokeRect(x, y, width, height);

      // Draw label background
      const label = `${detection.item} (${Math.round(detection.confidence * 100)}%)`;
      this.canvasContext.font = '16px Arial';
      const textWidth = this.canvasContext.measureText(label).width;
      
      this.canvasContext.fillStyle = color;
      this.canvasContext.fillRect(x, y - 25, textWidth + 10, 25);

      // Draw label text
      this.canvasContext.fillStyle = '#ffffff';
      this.canvasContext.fillText(label, x + 5, y - 7);
    });
  }

  /**
   * Clear detection boxes from canvas
   */
  clearDetectionBoxes() {
    if (!this.canvasContext || !this.detectionCanvas) return;
    this.canvasContext.clearRect(0, 0, this.detectionCanvas.width, this.detectionCanvas.height);
  }

  /**
   * Show stat change with appropriate animation and feedback
   * Requirements: 3.1, 3.2, 4.1, 5.1, 6.1
   * @param {Object} statChanges - Object with stat changes
   * @param {string} interactionType - Type of interaction
   */
  showStatChangeFeedback(statChanges, interactionType) {
    // Determine animation type based on interaction
    let animationType = 'bounce';
    if (interactionType === 'food') animationType = 'bounce';
    else if (interactionType === 'cleaning') animationType = 'wiggle';
    else if (interactionType === 'play' || interactionType === 'affection') animationType = 'happy';

    // Animate ghost
    this.animateGhost(animationType);

    // Show floating text for each stat change
    const statColors = {
      hunger: '#e74c3c',
      happiness: '#f39c12',
      cleanliness: '#3498db',
      health: '#2ecc71'
    };

    let yOffset = 0;
    Object.entries(statChanges).forEach(([stat, value]) => {
      if (value !== 0) {
        const sign = value > 0 ? '+' : '';
        const text = `${sign}${value} ${stat}`;
        const color = statColors[stat] || '#667eea';
        
        // Stagger floating texts vertically
        setTimeout(() => {
          this.showFloatingText(text, color);
        }, yOffset * 100);
        yOffset++;
      }
    });
  }

  /**
   * Cleanup method to remove all active animations
   */
  cleanup() {
    // Remove all floating texts
    this.activeFloatingTexts.forEach(text => text.remove());
    this.activeFloatingTexts = [];
    
    // Clear detection boxes
    this.clearDetectionBoxes();
    
    // Clear feedback message
    if (this.feedbackMessage) {
      this.feedbackMessage.textContent = '';
    }
  }
}

export default UIFeedback;
