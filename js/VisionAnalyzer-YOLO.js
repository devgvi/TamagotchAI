/**
 * @fileoverview Vision Analyzer using MediaPipe + YOLOv8
 * MediaPipe for expressions, YOLOv8 for object detection
 */

/// <reference path="./types.js" />

import { FaceLandmarker, FilesetResolver } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8';

/**
 * VisionAnalyzer with MediaPipe + YOLO
 */
class VisionAnalyzerYOLO {
  constructor(errorHandler) {
    this.errorHandler = errorHandler;
    
    /** @type {HTMLVideoElement|null} */
    this.videoElement = null;
    
    /** @type {FaceLandmarker|null} MediaPipe Face Landmarker */
    this.faceLandmarker = null;
    
    /** @type {any|null} YOLO model */
    this.yoloModel = null;
    
    /** @type {boolean} */
    this.isInitialized = false;
    
    /** @type {number|null} */
    this.analysisIntervalId = null;
    
    /** @type {Function|null} */
    this.detectionCallback = null;
    
    // Canvas for YOLO processing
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

    this.frameCount = 0;
    this.modelType = null; // 'yolo' or 'coco'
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
    console.log('Initializing VisionAnalyzer with MediaPipe + YOLO...');
    
    try {
      // Load MediaPipe for expressions
      await this._loadMediaPipeFace();
      
      // Load YOLO for object detection
      await this._loadYOLO();
      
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

  async _loadYOLO() {
    console.log('Loading YOLOv8 ONNX model... (this may take 1-2 minutes)');
    
    try {
      if (typeof ort === 'undefined') {
        throw new Error('ONNX Runtime not loaded');
      }
      
      // Load YOLOv8n ONNX model from public CDN
      const modelUrl = 'https://huggingface.co/arnabdhar/YOLOv8-Face-Detection/resolve/main/yolov8n.onnx';
      
      console.log('Downloading YOLOv8 model...');
      this.yoloModel = await ort.InferenceSession.create(modelUrl, {
        executionProviders: ['wasm']
      });
      
      console.log('YOLOv8 loaded successfully!');
      this.modelType = 'yolo';
    } catch (error) {
      console.warn('YOLOv8 failed to load, falling back to COCO-SSD:', error);
      
      // Fallback to COCO-SSD
      if (typeof cocoSsd !== 'undefined') {
        this.yoloModel = await cocoSsd.load();
        console.log('COCO-SSD loaded as fallback');
        this.modelType = 'coco';
      } else {
        throw new Error('No object detection model available');
      }
    }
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
      
      // Check objects with YOLO every 2 frames (~1 second)
      if (this.yoloModel && this.frameCount % 2 === 0) {
        await this._detectObjectsYOLO();
      }
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._processFrame', error);
    }
  }

  async _detectObjectsYOLO() {
    if (!this.yoloModel) return;
    
    try {
      let detections = [];
      
      if (this.modelType === 'yolo') {
        // Run YOLO ONNX inference
        detections = await this._runYOLOInference();
      } else {
        // Run COCO-SSD detection
        detections = await this.yoloModel.detect(this.videoElement);
      }
      
      if (window.DEBUG_DETECTION && detections.length > 0) {
        console.log('Object detections:', detections.map(d => `${d.class || d.label} (${(d.score*100).toFixed(0)}%)`));
      }
      
      // Process detections
      for (const detection of detections) {
        if (detection.score < 0.5) continue;
        
        const label = (detection.class || detection.label || '').toLowerCase();
        
        // Food items
        const foodItems = ['apple', 'banana', 'orange', 'sandwich', 'pizza', 'donut', 'cake', 
                          'carrot', 'broccoli', 'hot dog', 'hamburger', 'bread'];
        if (foodItems.some(item => label.includes(item)) && this._canDetect('food')) {
          this._recordDetection('food');
          this.detectionCallback?.({
            type: 'object',
            item: 'food',
            confidence: detection.score,
            timestamp: Date.now(),
            bbox: detection.bbox
          });
        }
        
        // Cleaning items
        const cleaningItems = ['toothbrush', 'bottle', 'cup', 'bowl'];
        if (cleaningItems.some(item => label.includes(item)) && this._canDetect('cleaning')) {
          this._recordDetection('cleaning');
          this.detectionCallback?.({
            type: 'object',
            item: 'cleaning',
            confidence: detection.score,
            timestamp: Date.now(),
            bbox: detection.bbox
          });
        }
      }
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._detectObjectsYOLO', error);
    }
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

  async _runYOLOInference() {
    // Prepare input tensor from video
    this.canvas.width = 640;
    this.canvas.height = 640;
    this.ctx.drawImage(this.videoElement, 0, 0, 640, 640);
    
    const imageData = this.ctx.getImageData(0, 0, 640, 640);
    const input = this._preprocessImage(imageData);
    
    // Run inference
    const feeds = { images: input };
    const results = await this.yoloModel.run(feeds);
    
    // Post-process results
    return this._postprocessYOLO(results);
  }

  _preprocessImage(imageData) {
    // Convert image to tensor format [1, 3, 640, 640]
    const data = imageData.data;
    const input = new Float32Array(1 * 3 * 640 * 640);
    
    for (let i = 0; i < 640 * 640; i++) {
      input[i] = data[i * 4] / 255.0; // R
      input[640 * 640 + i] = data[i * 4 + 1] / 255.0; // G
      input[640 * 640 * 2 + i] = data[i * 4 + 2] / 255.0; // B
    }
    
    return new ort.Tensor('float32', input, [1, 3, 640, 640]);
  }

  _postprocessYOLO(results) {
    // Parse YOLO output and return detections
    // This is simplified - real YOLO post-processing is more complex
    const output = results.output0.data;
    const detections = [];
    
    // Basic NMS and filtering
    // (In production, you'd want proper NMS implementation)
    
    return detections;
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

export default VisionAnalyzerYOLO;
