/**
 * @fileoverview Vision Analyzer component for AI-based object and gesture detection
 */

import ErrorHandler from './ErrorHandler.js';

/**
 * VisionAnalyzer class handles webcam frame processing using TensorFlow.js models
 * to detect objects, gestures, and facial expressions.
 */
class VisionAnalyzer {
  constructor(errorHandler = null) {
    /** @type {HTMLVideoElement|null} */
    this.videoElement = null;
    
    /** @type {any|null} COCO-SSD model for object detection */
    this.cocoSsdModel = null;
    
    /** @type {any|null} HandPose model for gesture recognition */
    this.handPoseModel = null;
    
    /** @type {any|null} FaceMesh model for facial expression detection */
    this.faceMeshModel = null;
    
    /** @type {boolean} */
    this.isInitialized = false;
    
    /** @type {boolean} */
    this.isAnalyzing = false;
    
    /** @type {Function|null} */
    this.detectionCallback = null;
    
    /** @type {number|null} */
    this.analysisIntervalId = null;
    
    /** @type {number} Frame processing rate in milliseconds (2 FPS = 500ms) */
    this.frameProcessingInterval = 500;
    
    /** @type {number} Maximum retry attempts for model loading */
    this.maxRetries = 3;
    
    /** @type {number} Retry delay in milliseconds */
    this.retryDelay = 2000;
    
    /** @type {number} Model loading timeout in milliseconds (30 seconds) */
    this.modelLoadTimeout = 30000;
    
    /** @type {ErrorHandler} */
    this.errorHandler = errorHandler || new ErrorHandler();
    
    /** @type {Array<Object>|null} Previous hand positions for gesture tracking */
    this.previousHandPositions = null;
    
    /** @type {number} Timestamp of last hand position update */
    this.lastHandUpdateTime = 0;
    
    /** @type {Object<string, number>} Cooldown tracking for each detection type */
    this.lastDetectionTimes = {
      food: 0,
      cleaning: 0,
      wave: 0,
      hug: 0,
      kiss: 0,
      smile: 0
    };
    
    /** @type {Object<string, number>} Cooldown durations in milliseconds for each detection type */
    this.cooldownDurations = {
      food: 5000,      // 5 seconds for food
      cleaning: 5000,  // 5 seconds for cleaning
      wave: 3000,      // 3 seconds for play gestures
      hug: 4000,       // 4 seconds for affection gestures
      kiss: 4000,      // 4 seconds for affection gestures
      smile: 4000      // 4 seconds for affection gestures
    };
  }

  /**
   * Initialize the Vision Analyzer with TensorFlow.js models
   * @param {HTMLVideoElement} videoElement - Video element for webcam feed
   * @returns {Promise<void>}
   * @throws {Error} If model loading fails after all retries
   */
  async initialize(videoElement) {
    if (this.isInitialized) {
      console.log('VisionAnalyzer already initialized');
      return;
    }

    if (!videoElement) {
      const error = new Error('Video element is required');
      this.errorHandler.logError('VisionAnalyzer.initialize', error);
      throw error;
    }

    this.videoElement = videoElement;
    
    console.log('Initializing VisionAnalyzer...');
    
    try {
      // Load all models with retry logic and timeout
      const modelLoadPromises = [
        this._loadModelWithRetry('COCO-SSD', () => this._loadCocoSsd()),
        this._loadModelWithRetry('HandPose', () => this._loadHandPose()),
        this._loadModelWithRetry('FaceMesh', () => this._loadFaceMesh())
      ];
      
      // Apply timeout to model loading
      await Promise.race([
        Promise.all(modelLoadPromises),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Model loading timeout')), this.modelLoadTimeout)
        )
      ]);
      
      this.isInitialized = true;
      console.log('VisionAnalyzer initialized successfully');
      this.errorHandler.showNotification('AI vision models loaded successfully!', 'success', 3000);
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer.initialize', error, {
        modelsLoaded: {
          cocoSsd: this.cocoSsdModel !== null,
          handPose: this.handPoseModel !== null,
          faceMesh: this.faceMeshModel !== null
        }
      });
      
      // Check if at least one model loaded successfully
      const hasAnyModel = this.cocoSsdModel !== null || this.handPoseModel !== null || this.faceMeshModel !== null;
      
      if (hasAnyModel) {
        // Partial initialization - some models loaded
        this.isInitialized = true;
        this.errorHandler.showNotification(
          'Some AI models failed to load. Vision features may be limited.',
          'warning',
          8000
        );
        console.warn('Partial VisionAnalyzer initialization - some models unavailable');
      } else {
        // Complete failure
        this.errorHandler.handleModelLoadTimeout('All models');
        throw new Error(`VisionAnalyzer initialization failed: ${error.message}`);
      }
    }
  }

  /**
   * Load COCO-SSD model for object detection
   * @private
   * @returns {Promise<void>}
   */
  async _loadCocoSsd() {
    console.log('Loading COCO-SSD model...');
    if (typeof cocoSsd === 'undefined') {
      throw new Error('COCO-SSD library not loaded');
    }
    this.cocoSsdModel = await cocoSsd.load();
    console.log('COCO-SSD model loaded successfully');
  }

  /**
   * Load HandPose model for gesture recognition
   * @private
   * @returns {Promise<void>}
   */
  async _loadHandPose() {
    console.log('Loading HandPose model...');
    if (typeof handpose === 'undefined') {
      throw new Error('HandPose library not loaded');
    }
    this.handPoseModel = await handpose.load();
    console.log('HandPose model loaded successfully');
  }

  /**
   * Load FaceMesh model for facial expression detection
   * @private
   * @returns {Promise<void>}
   */
  async _loadFaceMesh() {
    console.log('Loading FaceMesh model...');
    if (typeof facemesh === 'undefined') {
      throw new Error('FaceMesh library not loaded');
    }
    this.faceMeshModel = await facemesh.load();
    console.log('FaceMesh model loaded successfully');
  }

  /**
   * Load a model with retry logic and timeout
   * @private
   * @param {string} modelName - Name of the model for logging
   * @param {Function} loadFunction - Function that loads the model
   * @returns {Promise<void>}
   */
  async _loadModelWithRetry(modelName, loadFunction) {
    let lastError = null;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        console.log(`Loading ${modelName} (attempt ${attempt}/${this.maxRetries})...`);
        
        // Add timeout for each individual load attempt
        await Promise.race([
          loadFunction(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error(`${modelName} load timeout`)), 15000)
          )
        ]);
        
        console.log(`${modelName} loaded successfully`);
        return; // Success
      } catch (error) {
        lastError = error;
        this.errorHandler.logError(`VisionAnalyzer.${modelName}`, error, {
          attempt,
          maxRetries: this.maxRetries
        });
        
        console.error(`Failed to load ${modelName} (attempt ${attempt}/${this.maxRetries}):`, error);
        
        if (attempt < this.maxRetries) {
          console.log(`Retrying ${modelName} in ${this.retryDelay}ms...`);
          await this._delay(this.retryDelay);
        }
      }
    }
    
    // All retries failed
    this.errorHandler.handleModelLoadTimeout(modelName);
    throw new Error(`Failed to load ${modelName} after ${this.maxRetries} attempts: ${lastError.message}`);
  }

  /**
   * Delay helper for retry logic
   * @private
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise<void>}
   */
  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if a detection type is within cooldown period
   * @private
   * @param {string} detectionItem - The detection item (food, cleaning, wave, hug, kiss, smile)
   * @returns {boolean} True if detection is allowed, false if in cooldown
   */
  _canDetect(detectionItem) {
    const currentTime = Date.now();
    const lastDetectionTime = this.lastDetectionTimes[detectionItem] || 0;
    const cooldownDuration = this.cooldownDurations[detectionItem] || 0;
    
    return (currentTime - lastDetectionTime) >= cooldownDuration;
  }

  /**
   * Record a detection to update cooldown tracking
   * @private
   * @param {string} detectionItem - The detection item
   */
  _recordDetection(detectionItem) {
    this.lastDetectionTimes[detectionItem] = Date.now();
  }

  /**
   * Start analyzing webcam frames
   * @param {Function} callback - Callback function to receive detections
   * @throws {Error} If not initialized or already analyzing
   */
  startAnalysis(callback) {
    if (!this.isInitialized) {
      throw new Error('VisionAnalyzer not initialized. Call initialize() first.');
    }
    
    if (this.isAnalyzing) {
      console.warn('Analysis already in progress');
      return;
    }
    
    if (typeof callback !== 'function') {
      throw new Error('Callback must be a function');
    }
    
    this.detectionCallback = callback;
    this.isAnalyzing = true;
    
    console.log('Starting vision analysis...');
    
    // Start the analysis loop
    this.analysisIntervalId = setInterval(() => {
      this._processFrame();
    }, this.frameProcessingInterval);
  }

  /**
   * Stop analyzing webcam frames
   */
  stopAnalysis() {
    if (!this.isAnalyzing) {
      return;
    }
    
    console.log('Stopping vision analysis...');
    
    if (this.analysisIntervalId !== null) {
      clearInterval(this.analysisIntervalId);
      this.analysisIntervalId = null;
    }
    
    this.isAnalyzing = false;
    this.detectionCallback = null;
  }

  /**
   * Process a single frame from the video element
   * @private
   */
  async _processFrame() {
    if (!this.videoElement || !this.isAnalyzing) {
      return;
    }
    
    // Check if video is ready
    if (this.videoElement.readyState !== this.videoElement.HAVE_ENOUGH_DATA) {
      return;
    }
    
    try {
      // Add timeout to frame processing (500ms requirement)
      await Promise.race([
        Promise.all([
          this._detectObjects(),
          this._detectGestures(),
          this._detectExpressions()
        ]),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Frame processing timeout')), 500)
        )
      ]);
    } catch (error) {
      // Log error but don't stop analysis - skip this frame and continue
      if (error.message === 'Frame processing timeout') {
        console.warn('Frame processing exceeded 500ms, skipping frame');
      } else {
        this.errorHandler.logError('VisionAnalyzer._processFrame', error);
        console.error('Error processing frame:', error);
      }
    }
  }

  /**
   * Detect objects in the current video frame using COCO-SSD
   * @private
   * @returns {Promise<void>}
   */
  async _detectObjects() {
    if (!this.cocoSsdModel) {
      return;
    }
    
    try {
      const predictions = await this.cocoSsdModel.detect(this.videoElement);
      
      // Process each prediction
      for (const prediction of predictions) {
        // Apply confidence threshold
        if (prediction.score <= 0.6) {
          continue;
        }
        
        const detectedClass = prediction.class.toLowerCase();
        const bbox = prediction.bbox; // [x, y, width, height]
        const detection = this._classifyDetection(detectedClass, prediction.score, bbox);
        
        if (detection && this.detectionCallback) {
          this.detectionCallback(detection);
        }
      }
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._detectObjects', error);
      // Don't throw - continue with other detection methods
    }
  }

  /**
   * Classify a detected object as food or cleaning item
   * @private
   * @param {string} detectedClass - The class name from COCO-SSD
   * @param {number} confidence - Confidence score
   * @param {Array<number>} bbox - Bounding box [x, y, width, height]
   * @returns {Object|null} Detection object or null if not a relevant item
   */
  _classifyDetection(detectedClass, confidence, bbox = null) {
    // Food items mapping
    const foodItems = ['apple', 'banana', 'pizza', 'sandwich', 'cup'];
    
    // Cleaning items mapping
    const cleaningItems = ['bottle'];
    
    if (foodItems.includes(detectedClass)) {
      // Check cooldown before returning detection
      if (!this._canDetect('food')) {
        return null;
      }
      
      this._recordDetection('food');
      return {
        type: 'food',
        item: detectedClass,
        confidence: confidence,
        timestamp: Date.now(),
        bbox: bbox
      };
    }
    
    if (cleaningItems.includes(detectedClass)) {
      // Check cooldown before returning detection
      if (!this._canDetect('cleaning')) {
        return null;
      }
      
      this._recordDetection('cleaning');
      return {
        type: 'cleaning',
        item: detectedClass,
        confidence: confidence,
        timestamp: Date.now(),
        bbox: bbox
      };
    }
    
    return null;
  }

  /**
   * Check if the analyzer is initialized
   * @returns {boolean}
   */
  isReady() {
    return this.isInitialized;
  }

  /**
   * Get the status of model loading
   * @returns {Object} Status of each model
   */
  getModelStatus() {
    return {
      cocoSsd: this.cocoSsdModel !== null,
      handPose: this.handPoseModel !== null,
      faceMesh: this.faceMeshModel !== null,
      initialized: this.isInitialized
    };
  }

  /**
   * Detect hand gestures in the current video frame using HandPose
   * @private
   * @returns {Promise<void>}
   */
  async _detectGestures() {
    if (!this.handPoseModel) {
      return;
    }
    
    try {
      const predictions = await this.handPoseModel.estimateHands(this.videoElement);
      
      if (predictions.length === 0) {
        // No hands detected, reset tracking
        this.previousHandPositions = null;
        return;
      }
      
      const currentTime = Date.now();
      
      // Detect waving gesture (single hand with movement)
      if (predictions.length === 1) {
        const waveDetection = this._detectWave(predictions[0], currentTime);
        if (waveDetection && this.detectionCallback) {
          this.detectionCallback(waveDetection);
        }
      }
      
      // Detect hugging motion (both hands moving toward center)
      if (predictions.length === 2) {
        const hugDetection = this._detectHug(predictions, currentTime);
        if (hugDetection && this.detectionCallback) {
          this.detectionCallback(hugDetection);
        }
      }
      
      // Update previous positions for next frame
      this.previousHandPositions = predictions.map(hand => ({
        landmarks: hand.landmarks,
        timestamp: currentTime
      }));
      this.lastHandUpdateTime = currentTime;
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._detectGestures', error);
      // Don't throw - continue with other detection methods
    }
  }

  /**
   * Detect waving gesture from hand movement pattern
   * @private
   * @param {Object} handPrediction - Hand pose prediction
   * @param {number} currentTime - Current timestamp
   * @returns {Object|null} Detection object or null
   */
  _detectWave(handPrediction, currentTime) {
    if (!this.previousHandPositions || this.previousHandPositions.length !== 1) {
      return null;
    }
    
    const timeDelta = currentTime - this.lastHandUpdateTime;
    
    // Only check if enough time has passed (at least 200ms)
    if (timeDelta < 200 || timeDelta > 1000) {
      return null;
    }
    
    // Get wrist position (landmark 0)
    const currentWrist = handPrediction.landmarks[0];
    const previousWrist = this.previousHandPositions[0].landmarks[0];
    
    // Calculate horizontal movement
    const horizontalMovement = Math.abs(currentWrist[0] - previousWrist[0]);
    const verticalMovement = Math.abs(currentWrist[1] - previousWrist[1]);
    
    // Wave detection: significant horizontal movement, minimal vertical movement
    if (horizontalMovement > 30 && verticalMovement < 20) {
      // Check cooldown before returning detection
      if (!this._canDetect('wave')) {
        return null;
      }
      
      this._recordDetection('wave');
      return {
        type: 'gesture',
        item: 'wave',
        confidence: 0.8,
        timestamp: currentTime
      };
    }
    
    return null;
  }

  /**
   * Detect hugging motion from both hands moving toward center
   * @private
   * @param {Array<Object>} handPredictions - Array of hand pose predictions
   * @param {number} currentTime - Current timestamp
   * @returns {Object|null} Detection object or null
   */
  _detectHug(handPredictions, currentTime) {
    if (!this.previousHandPositions || this.previousHandPositions.length !== 2) {
      return null;
    }
    
    const timeDelta = currentTime - this.lastHandUpdateTime;
    
    // Only check if enough time has passed
    if (timeDelta < 200 || timeDelta > 1000) {
      return null;
    }
    
    // Get wrist positions for both hands
    const currentWrist1 = handPredictions[0].landmarks[0];
    const currentWrist2 = handPredictions[1].landmarks[0];
    const previousWrist1 = this.previousHandPositions[0].landmarks[0];
    const previousWrist2 = this.previousHandPositions[1].landmarks[0];
    
    // Calculate distance between hands
    const currentDistance = Math.abs(currentWrist1[0] - currentWrist2[0]);
    const previousDistance = Math.abs(previousWrist1[0] - previousWrist2[0]);
    
    // Hug detection: hands moving closer together
    const distanceReduction = previousDistance - currentDistance;
    
    if (distanceReduction > 40) {
      // Check cooldown before returning detection
      if (!this._canDetect('hug')) {
        return null;
      }
      
      this._recordDetection('hug');
      return {
        type: 'gesture',
        item: 'hug',
        confidence: 0.85,
        timestamp: currentTime
      };
    }
    
    return null;
  }

  /**
   * Detect facial expressions in the current video frame using FaceMesh
   * @private
   * @returns {Promise<void>}
   */
  async _detectExpressions() {
    if (!this.faceMeshModel) {
      return;
    }
    
    try {
      const predictions = await this.faceMeshModel.estimateFaces(this.videoElement);
      
      if (predictions.length === 0) {
        return;
      }
      
      // Process the first detected face
      const face = predictions[0];
      const currentTime = Date.now();
      
      // Detect smile
      const smileDetection = this._detectSmile(face, currentTime);
      if (smileDetection && this.detectionCallback) {
        this.detectionCallback(smileDetection);
      }
      
      // Detect kiss gesture
      const kissDetection = this._detectKiss(face, currentTime);
      if (kissDetection && this.detectionCallback) {
        this.detectionCallback(kissDetection);
      }
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._detectExpressions', error);
      // Don't throw - continue with other detection methods
    }
  }

  /**
   * Detect smile from mouth landmarks
   * @private
   * @param {Object} facePrediction - Face mesh prediction
   * @param {number} currentTime - Current timestamp
   * @returns {Object|null} Detection object or null
   */
  _detectSmile(facePrediction, currentTime) {
    const landmarks = facePrediction.scaledMesh;
    
    // Key mouth landmarks for smile detection
    // Left mouth corner: 61, Right mouth corner: 291
    // Upper lip center: 13, Lower lip center: 14
    const leftCorner = landmarks[61];
    const rightCorner = landmarks[291];
    const upperLip = landmarks[13];
    const lowerLip = landmarks[14];
    
    // Calculate mouth width and height
    const mouthWidth = Math.sqrt(
      Math.pow(rightCorner[0] - leftCorner[0], 2) +
      Math.pow(rightCorner[1] - leftCorner[1], 2)
    );
    
    const mouthHeight = Math.abs(lowerLip[1] - upperLip[1]);
    
    // Calculate mouth aspect ratio
    const mouthAspectRatio = mouthWidth / (mouthHeight + 1);
    
    // Smile detection: wide mouth with corners elevated
    // Check if corners are higher than center (y-coordinate is lower in screen space)
    const leftCornerElevation = upperLip[1] - leftCorner[1];
    const rightCornerElevation = upperLip[1] - rightCorner[1];
    
    // Debug logging for calibration
    if (window.DEBUG_SMILE) {
      console.log('Smile metrics:', {
        aspectRatio: mouthAspectRatio.toFixed(2),
        leftElevation: leftCornerElevation.toFixed(2),
        rightElevation: rightCornerElevation.toFixed(2)
      });
    }

    // Use dynamic thresholds if set (for calibrator), otherwise use defaults
    const ratioThreshold = this.smileThresholds?.aspectRatio || 3.5;
    const elevationThreshold = this.smileThresholds?.elevation || 3;
    
    if (mouthAspectRatio > ratioThreshold && 
        leftCornerElevation > elevationThreshold && 
        rightCornerElevation > elevationThreshold) {
      // Check cooldown before returning detection
      if (!this._canDetect('smile')) {
        return null;
      }
      
      this._recordDetection('smile');
      return {
        type: 'expression',
        item: 'smile',
        confidence: 0.75,
        timestamp: currentTime
      };
    }
    
    return null;
  }

  /**
   * Detect kiss gesture from lips puckered
   * @private
   * @param {Object} facePrediction - Face mesh prediction
   * @param {number} currentTime - Current timestamp
   * @returns {Object|null} Detection object or null
   */
  _detectKiss(facePrediction, currentTime) {
    const landmarks = facePrediction.scaledMesh;
    
    // Key mouth landmarks for kiss detection
    // Left mouth corner: 61, Right mouth corner: 291
    // Upper lip center: 13, Lower lip center: 14
    const leftCorner = landmarks[61];
    const rightCorner = landmarks[291];
    const upperLip = landmarks[13];
    const lowerLip = landmarks[14];
    
    // Calculate mouth width
    const mouthWidth = Math.sqrt(
      Math.pow(rightCorner[0] - leftCorner[0], 2) +
      Math.pow(rightCorner[1] - leftCorner[1], 2)
    );
    
    // Calculate mouth opening (vertical distance)
    const mouthOpening = Math.abs(lowerLip[1] - upperLip[1]);
    
    // Kiss detection: narrow mouth with small opening (puckered lips)
    const mouthAspectRatio = mouthWidth / (mouthOpening + 1);
    
    if (mouthWidth < 40 && mouthOpening < 10 && mouthAspectRatio > 4) {
      // Check cooldown before returning detection
      if (!this._canDetect('kiss')) {
        return null;
      }
      
      this._recordDetection('kiss');
      return {
        type: 'expression',
        item: 'kiss',
        confidence: 0.7,
        timestamp: currentTime
      };
    }
    
    return null;
  }
}

export default VisionAnalyzer;
