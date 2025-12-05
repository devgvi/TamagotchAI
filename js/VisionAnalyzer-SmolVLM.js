/**
 * @fileoverview Vision Analyzer using SmolVLM for intelligent object and gesture detection
 * Combines MediaPipe (expressions) with SmolVLM (objects/gestures)
 */

/// <reference path="./types.js" />

import { FaceLandmarker, FilesetResolver } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8';

/**
 * VisionAnalyzer with SmolVLM integration
 */
class VisionAnalyzerSmolVLM {
  constructor(errorHandler) {
    this.errorHandler = errorHandler;
    
    /** @type {HTMLVideoElement|null} */
    this.videoElement = null;
    
    /** @type {FaceLandmarker|null} MediaPipe Face Landmarker */
    this.faceLandmarker = null;
    
    /** @type {any|null} SmolVLM model */
    this.smolVLM = null;
    
    /** @type {boolean} */
    this.isInitialized = false;
    
    /** @type {number|null} */
    this.analysisIntervalId = null;
    
    /** @type {Function|null} */
    this.detectionCallback = null;
    
    // Canvas for capturing frames
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    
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

    // Frame counter for SmolVLM (process less frequently)
    this.frameCount = 0;
  }

  /**
   * Initialize the Vision Analyzer with SmolVLM
   */
  async initialize(videoElement, useMediaPipe = true) {
    if (this.isInitialized) {
      console.log('VisionAnalyzer already initialized');
      return;
    }

    if (!videoElement) {
      throw new Error('Video element is required');
    }

    this.videoElement = videoElement;
    this.useMediaPipe = useMediaPipe;
    console.log('Initializing VisionAnalyzer with SmolVLM...');
    
    try {
      // Optionally load MediaPipe for expressions (fast and accurate)
      if (useMediaPipe) {
        await this._loadMediaPipeFace();
        console.log('MediaPipe enabled for expressions');
      } else {
        console.log('MediaPipe disabled - SmolVLM only mode');
      }
      
      // Load SmolVLM for objects and gestures (slower but more intelligent)
      await this._loadSmolVLM();
      
      this.isInitialized = true;
      console.log('VisionAnalyzer initialized successfully');
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer.initialize', error);
      throw error;
    }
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
   * Load SmolVLM using Transformers.js
   */
  async _loadSmolVLM() {
    console.log('Loading vision model locally... (this will take 1-2 minutes on first load)');
    
    try {
      // Import Transformers.js dynamically
      const { pipeline, env } = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');
      
      // Configure environment
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      
      console.log('Downloading vision model...');
      
      // Use BLIP for image captioning (publicly available, no auth needed)
      this.smolVLM = await pipeline('image-to-text', 'Xenova/vit-gpt2-image-captioning', {
        device: 'wasm'
      });
      
      console.log('Vision model loaded successfully!');
    } catch (error) {
      console.error('Vision model failed to load:', error);
      this.smolVLM = null;
      throw error;
    }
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
      this.frameCount++;
      
      // Check expressions with MediaPipe if enabled (fast)
      if (this.useMediaPipe && this.faceLandmarker) {
        await this._detectExpressionsMediaPipe();
      }
      
      // Check objects/gestures with SmolVLM every 4 frames (slower, ~2 seconds)
      if (this.smolVLM && this.frameCount % 4 === 0) {
        await this._detectWithSmolVLM();
      }
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._processFrame', error);
    }
  }

  /**
   * Detect objects and gestures using SmolVLM
   */
  async _detectWithSmolVLM() {
    if (!this.smolVLM) return;
    
    try {
      // Capture current frame
      this.canvas.width = this.videoElement.videoWidth;
      this.canvas.height = this.videoElement.videoHeight;
      this.ctx.drawImage(this.videoElement, 0, 0);
      
      // Convert canvas to image for model
      const imageData = this.canvas.toDataURL('image/jpeg', 0.8);
      
      // Get image caption from model
      const result = await this.smolVLM(imageData);
      
      const caption = (result[0]?.generated_text || '').toLowerCase();
      
      console.log('Vision model caption:', caption);
      
      // Parse caption to extract keyword
      const keyword = this._parseCaption(caption);
      
      console.log('SmolVLM detected:', keyword);
      
      // Map keywords to detection types
      const detectionMap = {
        'food': { type: 'object', item: 'food' },
        'drink': { type: 'object', item: 'food' },
        'cleaning': { type: 'object', item: 'cleaning' },
        'medicine': { type: 'object', item: 'cleaning' },
        'wave': { type: 'gesture', item: 'wave' },
        'thumbsup': { type: 'gesture', item: 'thumbsup' },
        'hug': { type: 'gesture', item: 'hug' },
        'smile': { type: 'expression', item: 'smile' },
        'kiss': { type: 'expression', item: 'kiss' },
        'happy': { type: 'expression', item: 'smile' },
        'unhappy': { type: 'expression', item: 'sad' }
      };
      
      const detection = detectionMap[keyword];
      
      if (detection && this._canDetect(detection.item)) {
        this._recordDetection(detection.item);
        
        this.detectionCallback?.({
          type: detection.type,
          item: detection.item,
          confidence: 0.85,
          timestamp: Date.now()
        });
      }
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._detectWithSmolVLM', error);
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
      
      // Detect smile
      const mouthSmileLeft = blendshapes.find(b => b.categoryName === 'mouthSmileLeft')?.score || 0;
      const mouthSmileRight = blendshapes.find(b => b.categoryName === 'mouthSmileRight')?.score || 0;
      const smileScore = (mouthSmileLeft + mouthSmileRight) / 2;
      
      if (window.DEBUG_SMILE) {
        console.log('Smile:', smileScore.toFixed(3));
      }
      
      if (smileScore > 0.5 && this._canDetect('smile')) {
        this._recordDetection('smile');
        this.detectionCallback?.({
          type: 'expression',
          item: 'smile',
          confidence: smileScore,
          timestamp: Date.now()
        });
      }
      
      // Detect kiss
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
   * Parse caption to extract keyword
   */
  _parseCaption(caption) {
    // Look for keywords in the caption
    const keywords = {
      'food': ['food', 'eating', 'apple', 'banana', 'sandwich', 'pizza', 'fruit', 'meal'],
      'drink': ['drink', 'water', 'cup', 'glass', 'bottle', 'beverage'],
      'cleaning': ['clean', 'soap', 'wash', 'towel', 'tissue'],
      'toothbrush': ['toothbrush', 'brush', 'dental'],
      'wave': ['wave', 'waving', 'hand up', 'greeting'],
      'thumbsup': ['thumbs up', 'thumb up', 'like'],
      'hug': ['hug', 'hugging', 'embrace', 'arms crossed'],
      'smile': ['smile', 'smiling', 'happy'],
      'kiss': ['kiss', 'kissing', 'lips']
    };
    
    for (const [key, terms] of Object.entries(keywords)) {
      if (terms.some(term => caption.includes(term))) {
        return key;
      }
    }
    
    return 'nothing';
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

export default VisionAnalyzerSmolVLM;
