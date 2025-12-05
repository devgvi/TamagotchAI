/**
 * @fileoverview Vision Analyzer using Hugging Face Inference API
 * Uses SmolVLM via API for better detection without local model loading
 */

/// <reference path="./types.js" />

import { FaceLandmarker, FilesetResolver } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8';

/**
 * VisionAnalyzer with Hugging Face API
 */
class VisionAnalyzerHuggingFace {
  constructor(errorHandler, apiKey = null) {
    this.errorHandler = errorHandler;
    this.apiKey = apiKey; // Optional: for higher rate limits
    
    /** @type {HTMLVideoElement|null} */
    this.videoElement = null;
    
    /** @type {FaceLandmarker|null} MediaPipe Face Landmarker */
    this.faceLandmarker = null;
    
    /** @type {boolean} */
    this.isInitialized = false;
    
    /** @type {number|null} */
    this.analysisIntervalId = null;
    
    /** @type {Function|null} */
    this.detectionCallback = null;
    
    // Canvas for capturing frames
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    
    // Detection cooldowns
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

    // Frame counter
    this.frameCount = 0;
    
    // API endpoint
    this.apiEndpoint = 'https://api-inference.huggingface.co/models/HuggingFaceTB/SmolVLM-Instruct';
  }

  async initialize(videoElement) {
    if (this.isInitialized) {
      console.log('VisionAnalyzer already initialized');
      return;
    }

    if (!videoElement) {
      throw new Error('Video element is required');
    }

    this.videoElement = videoElement;
    console.log('Initializing VisionAnalyzer with Hugging Face API...');
    
    try {
      // Load MediaPipe for expressions (fast and accurate)
      await this._loadMediaPipeFace();
      
      // Test API connection
      console.log('Hugging Face API ready (no model download needed)');
      
      this.isInitialized = true;
      console.log('VisionAnalyzer initialized successfully');
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer.initialize', error);
      throw error;
    }
  }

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

  stopAnalysis() {
    if (this.analysisIntervalId) {
      clearInterval(this.analysisIntervalId);
      this.analysisIntervalId = null;
    }
    console.log('Vision analysis stopped');
  }

  async _processFrame() {
    try {
      this.frameCount++;
      
      // Always check expressions (fast)
      await this._detectExpressionsMediaPipe();
      
      // Check objects/gestures with API every 4 frames (~2 seconds)
      if (this.frameCount % 4 === 0) {
        await this._detectWithAPI();
      }
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._processFrame', error);
    }
  }

  async _detectWithAPI() {
    try {
      // Capture current frame
      this.canvas.width = this.videoElement.videoWidth;
      this.canvas.height = this.videoElement.videoHeight;
      this.ctx.drawImage(this.videoElement, 0, 0);
      
      // Convert to blob
      const blob = await new Promise(resolve => this.canvas.toBlob(resolve, 'image/jpeg', 0.8));
      
      // Call Hugging Face API
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
      }
      
      const prompt = "What do you see? Choose ONE: happy, unhappy, kiss, smile, hug, wave, thumbsup, food, drink, cleaning, toothbrush, medicine, nothing. Answer with just the keyword.";
      
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          inputs: {
            image: await this._blobToBase64(blob),
            question: prompt
          }
        })
      });
      
      if (!response.ok) {
        console.warn('API request failed:', response.status);
        return;
      }
      
      const result = await response.json();
      const keyword = result[0]?.generated_text?.toLowerCase().trim() || 'nothing';
      
      console.log('HuggingFace API detected:', keyword);
      
      // Map keywords to detection types
      const detectionMap = {
        'food': { type: 'object', item: 'food' },
        'drink': { type: 'object', item: 'food' },
        'cleaning': { type: 'object', item: 'cleaning' },
        'toothbrush': { type: 'object', item: 'cleaning' },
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
      this.errorHandler.logError('VisionAnalyzer._detectWithAPI', error);
    }
  }

  async _blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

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

  _canDetect(item) {
    const now = Date.now();
    const lastTime = this.lastDetectionTimes[item] || 0;
    const cooldown = this.cooldownDurations[item] || 5000;
    return (now - lastTime) >= cooldown;
  }

  _recordDetection(item) {
    this.lastDetectionTimes[item] = Date.now();
  }

  isReady() {
    return this.isInitialized;
  }
}

export default VisionAnalyzerHuggingFace;
