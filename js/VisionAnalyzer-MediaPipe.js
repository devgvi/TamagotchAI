/**
 * @fileoverview Vision Analyzer using MediaPipe Face Landmarker for better expression detection
 * Upgraded from TensorFlow FaceMesh to MediaPipe for improved accuracy
 */

/// <reference path="./types.js" />

import { FaceLandmarker, FilesetResolver } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8';

/**
 * VisionAnalyzer class with MediaPipe Face Landmarker
 */
class VisionAnalyzerMediaPipe {
  constructor(errorHandler) {
    this.errorHandler = errorHandler;
    
    /** @type {HTMLVideoElement|null} */
    this.videoElement = null;
    
    /** @type {any|null} COCO-SSD model for object detection */
    this.cocoSsdModel = null;
    
    /** @type {any|null} HandPose model for gesture detection */
    this.handPoseModel = null;
    
    /** @type {FaceLandmarker|null} MediaPipe Face Landmarker */
    this.faceLandmarker = null;
    
    /** @type {boolean} */
    this.isInitialized = false;
    
    /** @type {number|null} */
    this.analysisIntervalId = null;
    
    /** @type {Function|null} */
    this.detectionCallback = null;
    
    // Detection cooldowns (in milliseconds)
    this.lastDetectionTimes = {
      food: 0,
      cleaning: 0,
      wave: 0,
      thumbsup: 0,
      hug: 0,
      kiss: 0,
      smile: 0
    };
    
    this.cooldownDurations = {
      food: 5000,
      cleaning: 5000,
      wave: 3000,
      thumbsup: 3000,
      hug: 4000,
      kiss: 4000,
      smile: 4000
    };

    // Smile detection thresholds (can be adjusted dynamically)
    this.smileThresholds = {
      aspectRatio: 3.5,
      elevation: 3
    };
  }

  /**
   * Initialize the Vision Analyzer with MediaPipe
   */
  async initialize(videoElement) {
    if (this.isInitialized) {
      console.log('VisionAnalyzer already initialized');
      return;
    }

    if (!videoElement) {
      throw new Error('Video element is required');
    }

    this.videoElement = videoElement;
    console.log('Initializing VisionAnalyzer with MediaPipe...');
    
    try {
      // Load models in parallel
      await Promise.all([
        this._loadCocoSsd(),
        this._loadHandPose(),
        this._loadMediaPipeFace()
      ]);
      
      this.isInitialized = true;
      console.log('VisionAnalyzer initialized successfully with MediaPipe');
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer.initialize', error);
      throw error;
    }
  }

  /**
   * Load COCO-SSD model
   */
  async _loadCocoSsd() {
    console.log('Loading COCO-SSD model...');
    this.cocoSsdModel = await cocoSsd.load();
    console.log('COCO-SSD loaded');
  }

  /**
   * Load HandPose model
   */
  async _loadHandPose() {
    console.log('Loading HandPose model...');
    this.handPoseModel = await handpose.load();
    console.log('HandPose loaded');
  }

  /**
   * Load MediaPipe Face Landmarker
   */
  async _loadMediaPipeFace() {
    console.log('Loading MediaPipe Face Landmarker...');
    
    const filesetResolver = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm'
    );
    
    this.faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
        delegate: 'GPU'
      },
      outputFaceBlendshapes: true,
      runningMode: 'VIDEO',
      numFaces: 1
    });
    
    console.log('MediaPipe Face Landmarker loaded');
  }

  /**
   * Start analysis loop
   */
  startAnalysis(callback) {
    if (!this.isInitialized) {
      throw new Error('VisionAnalyzer not initialized');
    }

    this.detectionCallback = callback;
    
    // Process frames at 2 FPS
    this.analysisIntervalId = setInterval(() => {
      this._processFrame();
    }, 500);
    
    console.log('Vision analysis started');
  }

  /**
   * Stop analysis loop
   */
  stopAnalysis() {
    if (this.analysisIntervalId) {
      clearInterval(this.analysisIntervalId);
      this.analysisIntervalId = null;
    }
    console.log('Vision analysis stopped');
  }

  /**
   * Process a single frame
   */
  async _processFrame() {
    try {
      if (window.DEBUG_DETECTION) {
        console.log('Processing frame...', {
          hasCocoSsd: !!this.cocoSsdModel,
          hasHandPose: !!this.handPoseModel,
          hasFaceLandmarker: !!this.faceLandmarker
        });
      }
      
      await Promise.all([
        this._detectObjects(),
        this._detectGestures(),
        this._detectExpressionsMediaPipe()
      ]);
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._processFrame', error);
    }
  }

  /**
   * Detect objects using COCO-SSD
   */
  async _detectObjects() {
    if (!this.cocoSsdModel) {
      if (window.DEBUG_DETECTION) console.log('No COCO-SSD model');
      return;
    }
    
    try {
      const predictions = await this.cocoSsdModel.detect(this.videoElement);
      
      if (window.DEBUG_DETECTION && predictions.length > 0) {
        console.log('COCO-SSD predictions:', predictions.map(p => `${p.class} (${(p.score*100).toFixed(0)}%)`));
      }
      
      for (const prediction of predictions) {
        if (prediction.score < 0.6) continue;
        
        const item = prediction.class.toLowerCase();
        
        // Check for food items
        const foodItems = ['apple', 'banana', 'orange', 'sandwich', 'pizza', 'donut', 'cake', 'carrot', 'broccoli', 'hot dog'];
        if (foodItems.includes(item) && this._canDetect('food')) {
          this._recordDetection('food');
          this.detectionCallback?.({
            type: 'object',
            item: 'food',
            confidence: prediction.score,
            timestamp: Date.now(),
            bbox: prediction.bbox
          });
        }
        
        // Check for cleaning items
        const cleaningItems = ['toothbrush', 'bottle', 'cup'];
        if (cleaningItems.includes(item) && this._canDetect('cleaning')) {
          this._recordDetection('cleaning');
          this.detectionCallback?.({
            type: 'object',
            item: 'cleaning',
            confidence: prediction.score,
            timestamp: Date.now(),
            bbox: prediction.bbox
          });
        }
      }
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._detectObjects', error);
    }
  }

  /**
   * Detect gestures using HandPose
   */
  async _detectGestures() {
    if (!this.handPoseModel) {
      if (window.DEBUG_DETECTION) console.log('No HandPose model');
      return;
    }
    
    try {
      const predictions = await this.handPoseModel.estimate(this.videoElement);
      
      if (window.DEBUG_DETECTION) {
        console.log('HandPose predictions:', predictions.length, 'hands detected');
      }
      
      if (predictions.length === 0) return;
      
      // Check for hug gesture (both hands visible and close together)
      if (predictions.length >= 2 && this._detectHug(predictions) && this._canDetect('hug')) {
        this._recordDetection('hug');
        this.detectionCallback?.({
          type: 'gesture',
          item: 'hug',
          confidence: 0.85,
          timestamp: Date.now()
        });
        return; // Don't check other gestures if hugging
      }
      
      const hand = predictions[0];
      
      // Detect wave (hand moving side to side)
      if (this._detectWave(hand) && this._canDetect('wave')) {
        this._recordDetection('wave');
        this.detectionCallback?.({
          type: 'gesture',
          item: 'wave',
          confidence: 0.8,
          timestamp: Date.now()
        });
      }
      
      // Detect thumbs up
      if (this._detectThumbsUp(hand) && this._canDetect('thumbsup')) {
        this._recordDetection('thumbsup');
        this.detectionCallback?.({
          type: 'gesture',
          item: 'thumbsup',
          confidence: 0.8,
          timestamp: Date.now()
        });
      }
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._detectGestures', error);
    }
  }

  /**
   * Detect expressions using MediaPipe Face Landmarker
   */
  async _detectExpressionsMediaPipe() {
    if (!this.faceLandmarker) return;
    
    try {
      const startTimeMs = performance.now();
      const results = await this.faceLandmarker.detectForVideo(this.videoElement, startTimeMs);
      
      if (!results.faceBlendshapes || results.faceBlendshapes.length === 0) return;
      
      const blendshapes = results.faceBlendshapes[0].categories;
      
      // MediaPipe provides blendshapes for various expressions
      // Find smile-related blendshapes
      const mouthSmileLeft = blendshapes.find(b => b.categoryName === 'mouthSmileLeft')?.score || 0;
      const mouthSmileRight = blendshapes.find(b => b.categoryName === 'mouthSmileRight')?.score || 0;
      const smileScore = (mouthSmileLeft + mouthSmileRight) / 2;
      
      // Debug logging
      if (window.DEBUG_SMILE) {
        console.log('MediaPipe Smile:', {
          smileScore: smileScore.toFixed(3),
          left: mouthSmileLeft.toFixed(3),
          right: mouthSmileRight.toFixed(3)
        });
      }
      
      // Detect smile (threshold can be adjusted)
      if (smileScore > 0.5 && this._canDetect('smile')) {
        this._recordDetection('smile');
        this.detectionCallback?.({
          type: 'expression',
          item: 'smile',
          confidence: smileScore,
          timestamp: Date.now()
        });
      }
      
      // Detect kiss (mouth pucker)
      const mouthPucker = blendshapes.find(b => b.categoryName === 'mouthPucker')?.score || 0;
      if (mouthPucker > 0.6 && this._canDetect('kiss')) {
        this._recordDetection('kiss');
        this.detectionCallback?.({
          type: 'expression',
          item: 'kiss',
          confidence: mouthPucker,
          timestamp: Date.now()
        });
      }
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._detectExpressionsMediaPipe', error);
    }
  }

  /**
   * Detect hug gesture (both hands visible and close together)
   */
  _detectHug(hands) {
    if (hands.length < 2) return false;
    
    const hand1Wrist = hands[0].landmarks[0];
    const hand2Wrist = hands[1].landmarks[0];
    
    // Calculate distance between wrists
    const distance = Math.sqrt(
      Math.pow(hand1Wrist[0] - hand2Wrist[0], 2) +
      Math.pow(hand1Wrist[1] - hand2Wrist[1], 2)
    );
    
    // If hands are close together (crossed arms), it's a hug
    return distance < 150;
  }

  /**
   * Detect wave gesture
   */
  _detectWave(hand) {
    // Simple wave detection: fingers extended
    const landmarks = hand.landmarks;
    const wrist = landmarks[0];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    
    const indexExtended = indexTip[1] < wrist[1];
    const middleExtended = middleTip[1] < wrist[1];
    
    return indexExtended && middleExtended;
  }

  /**
   * Detect thumbs up gesture
   */
  _detectThumbsUp(hand) {
    const landmarks = hand.landmarks;
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    
    // Thumb up: thumb tip higher than index tip
    return thumbTip[1] < indexTip[1] - 50;
  }

  /**
   * Check if detection is allowed (not in cooldown)
   */
  _canDetect(item) {
    const now = Date.now();
    const lastTime = this.lastDetectionTimes[item] || 0;
    const cooldown = this.cooldownDurations[item] || 5000;
    return (now - lastTime) >= cooldown;
  }

  /**
   * Record detection time
   */
  _recordDetection(item) {
    this.lastDetectionTimes[item] = Date.now();
  }

  /**
   * Check if analyzer is ready
   */
  isReady() {
    return this.isInitialized;
  }
}

export default VisionAnalyzerMediaPipe;
