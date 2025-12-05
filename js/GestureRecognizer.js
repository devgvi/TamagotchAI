/**
 * @fileoverview MediaPipe Gesture Recognizer for hand gesture detection
 * Provides reliable detection of thumbs up, thumbs down, victory sign, and more
 */

import { GestureRecognizer as MPGestureRecognizer, FilesetResolver } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';

/**
 * GestureRecognizer class using MediaPipe
 * Detects: thumbs_up, thumbs_down, victory (peace sign), pointing_up, closed_fist, open_palm
 */
export class GestureRecognizer {
  constructor() {
    /** @type {MPGestureRecognizer|null} */
    this.gestureRecognizer = null;
    
    /** @type {boolean} */
    this.isInitialized = false;
    
    /** @type {boolean} */
    this.isEnabled = false;
    
    // Last detection times for cooldown
    this.lastDetectionTimes = new Map();
    
    // Cooldown duration (ms)
    this.cooldownDuration = 3000; // 3 seconds
    
    // Gesture mapping to our game gestures
    this.gestureMapping = {
      'Thumb_Up': 'thumbsup',
      'Thumb_Down': 'thumbsdown',
      'Victory': 'peace',
      'ILoveYou': 'rock', // Rock and roll sign
      'Open_Palm': 'wave',
      'Closed_Fist': 'fist'
    };
  }
  
  /**
   * Initialize MediaPipe Gesture Recognizer
   */
  async initialize() {
    if (this.isInitialized) {
      console.log('GestureRecognizer already initialized');
      return;
    }
    
    try {
      console.log('Loading MediaPipe Gesture Recognizer...');
      
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      
      this.gestureRecognizer = await MPGestureRecognizer.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      });
      
      this.isInitialized = true;
      console.log('✅ MediaPipe Gesture Recognizer loaded successfully');
      
    } catch (error) {
      console.error('❌ Failed to load MediaPipe Gesture Recognizer:', error);
      throw error;
    }
  }
  
  /**
   * Enable gesture recognition
   */
  enable() {
    this.isEnabled = true;
    console.log('✅ Gesture recognition enabled');
  }
  
  /**
   * Disable gesture recognition
   */
  disable() {
    this.isEnabled = false;
    console.log('⏸️ Gesture recognition disabled');
  }
  
  /**
   * Detect gestures in video frame
   * @param {HTMLVideoElement} videoElement - Video element to analyze
   * @param {number} timestamp - Current timestamp in ms
   * @returns {Array<{gesture: string, confidence: number}>} Detected gestures
   */
  detectGestures(videoElement, timestamp) {
    if (!this.isInitialized || !this.isEnabled || !this.gestureRecognizer) {
      return [];
    }
    
    try {
      const results = this.gestureRecognizer.recognizeForVideo(videoElement, timestamp);
      
      if (!results.gestures || results.gestures.length === 0) {
        return [];
      }
      
      const detectedGestures = [];
      
      // Process each hand's gestures
      for (let i = 0; i < results.gestures.length; i++) {
        const handGestures = results.gestures[i];
        
        if (handGestures.length === 0) continue;
        
        // Get the top gesture for this hand
        const topGesture = handGestures[0];
        const gestureName = topGesture.categoryName;
        const confidence = topGesture.score;
        
        // Map to our game gesture
        const mappedGesture = this.gestureMapping[gestureName];
        
        if (mappedGesture && confidence > 0.7) {
          // Check cooldown
          if (this._canDetect(mappedGesture)) {
            detectedGestures.push({
              gesture: mappedGesture,
              confidence: confidence,
              originalGesture: gestureName
            });
            
            this._recordDetection(mappedGesture);
            
            console.log(`👋 Detected gesture: ${mappedGesture} (${gestureName}) - ${(confidence * 100).toFixed(0)}%`);
          }
        }
      }
      
      return detectedGestures;
      
    } catch (error) {
      console.error('Error detecting gestures:', error);
      return [];
    }
  }
  
  /**
   * Check if gesture detection is allowed (not in cooldown)
   */
  _canDetect(gesture) {
    const now = Date.now();
    const lastTime = this.lastDetectionTimes.get(gesture) || 0;
    return (now - lastTime) >= this.cooldownDuration;
  }
  
  /**
   * Record detection time for cooldown
   */
  _recordDetection(gesture) {
    this.lastDetectionTimes.set(gesture, Date.now());
  }
  
  /**
   * Check if ready
   */
  isReady() {
    return this.isInitialized;
  }
}

export default GestureRecognizer;
