/**
 * @fileoverview Vision Analyzer using Amazon Bedrock multimodal models
 * Supports multiple models: Claude 3.5 Sonnet, Claude 3 Haiku, etc.
 * Optional MediaPipe Gesture Recognizer for reliable hand gesture detection
 */

/// <reference path="./types.js" />

import { FaceLandmarker, FilesetResolver } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8';
import { GestureRecognizer } from './GestureRecognizer.js';

/**
 * VisionAnalyzer with Amazon Bedrock
 */
class VisionAnalyzerBedrock {
  constructor(errorHandler, config = {}) {
    this.errorHandler = errorHandler;
    
    // Bedrock configuration
    // Use same origin if on same server, otherwise localhost:3000
    const defaultEndpoint = window.location.port === '3000' 
      ? `${window.location.origin}/api/bedrock`
      : 'http://localhost:3000/api/bedrock';
    this.bedrockEndpoint = config.endpoint || defaultEndpoint;
    this.modelKey = config.modelKey || 'sonnet-4.5'; // Model key from config
    this.modelId = config.modelId; // Optional direct model ID
    this.checkInterval = config.checkInterval || 3000; // Default 3 seconds
    
    /** @type {HTMLVideoElement|null} */
    this.videoElement = null;
    
    /** @type {FaceLandmarker|null} MediaPipe for fast expressions */
    this.faceLandmarker = null;
    
    /** @type {GestureRecognizer|null} MediaPipe for hand gestures */
    this.gestureRecognizer = null;
    
    /** @type {boolean} */
    this.useMediaPipeGestures = config.useMediaPipeGestures || false;
    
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

    this.frameCount = 0;
    
    // Available models (matching backend/config.js)
    this.availableModels = {
      'sonnet-4.5': 'us.anthropic.claude-sonnet-4-5-20250929-v1:0',
      'sonnet-3.5': 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      'haiku': 'anthropic.claude-3-haiku-20240307-v1:0',
      'nova2-lite': 'us.amazon.nova-2-lite-v1:0',
      'nova-lite': 'amazon.nova-lite-v1:0',
      'nova-pro': 'amazon.nova-pro-v1:0'
    };
    
    // Set initial model
    if (!this.modelId && this.modelKey) {
      this.modelId = this.availableModels[this.modelKey] || this.availableModels['sonnet-4.5'];
    }
  }

  /**
   * Set the model to use
   */
  setModel(modelKey) {
    if (this.availableModels[modelKey]) {
      this.modelId = this.availableModels[modelKey];
      console.log('Switched to model:', modelKey, this.modelId);
    }
  }

  /**
   * Set check interval in milliseconds
   */
  setCheckInterval(intervalMs) {
    this.checkInterval = intervalMs;
    console.log(`Check interval set to ${intervalMs}ms (${intervalMs/1000}s)`);
  }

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
    console.log('Initializing VisionAnalyzer with Bedrock...');
    
    try {
      // Optionally load MediaPipe for fast expressions
      if (useMediaPipe) {
        await this._loadMediaPipeFace();
        console.log('MediaPipe enabled for expressions');
      }
      
      // Optionally load MediaPipe Gesture Recognizer
      if (this.useMediaPipeGestures) {
        await this._loadGestureRecognizer();
        console.log('✅ MediaPipe Gesture Recognizer enabled');
      }
      
      // Test Bedrock connection
      await this._testBedrockConnection();
      
      this.isInitialized = true;
      console.log('VisionAnalyzer initialized successfully');
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer.initialize', error);
      throw error;
    }
  }
  
  /**
   * Load MediaPipe Gesture Recognizer
   */
  async _loadGestureRecognizer() {
    try {
      this.gestureRecognizer = new GestureRecognizer();
      await this.gestureRecognizer.initialize();
      this.gestureRecognizer.enable();
    } catch (error) {
      console.warn('⚠️ Failed to load Gesture Recognizer, continuing without it:', error);
      this.gestureRecognizer = null;
    }
  }
  
  /**
   * Enable/disable MediaPipe gesture recognition
   */
  setMediaPipeGestures(enabled) {
    this.useMediaPipeGestures = enabled;
    if (this.gestureRecognizer) {
      if (enabled) {
        this.gestureRecognizer.enable();
      } else {
        this.gestureRecognizer.disable();
      }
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

  async _testBedrockConnection() {
    console.log('Testing Bedrock connection...');
    
    try {
      // Add timeout to prevent hanging
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      const response = await fetch(`${this.bedrockEndpoint}/health`, {
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error('Bedrock endpoint not available');
      }
      
      const data = await response.json();
      console.log('✓ Bedrock connection OK', data);
      
    } catch (error) {
      if (error.name === 'AbortError') {
        console.error('❌ Bedrock connection timeout - backend not responding');
        throw new Error('Bedrock backend timeout. Make sure the backend server is running on http://localhost:3000');
      }
      console.error('❌ Bedrock connection failed:', error.message);
      throw new Error('Bedrock backend not available. Start the backend server: cd backend && npm start');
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
      
      // Check for gestures with MediaPipe (if enabled) - runs every frame
      if (this.gestureRecognizer && this.gestureRecognizer.isEnabled) {
        const timestamp = performance.now();
        const gestures = this.gestureRecognizer.detectGestures(this.videoElement, timestamp);
        
        // Process detected gestures
        for (const gestureData of gestures) {
          this.detectionCallback?.({
            type: 'gesture',
            item: gestureData.gesture,
            confidence: gestureData.confidence,
            timestamp: Date.now(),
            source: 'mediapipe'
          });
        }
      }
      
      // Only use Bedrock for all detections (more accurate)
      // MediaPipe expressions disabled to avoid false positives
      
      // Check with Bedrock based on interval
      const framesPerCheck = Math.ceil((this.checkInterval || 3000) / 500);
      if (this.frameCount % framesPerCheck === 0) {
        await this._detectWithBedrock();
      }
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._processFrame', error);
    }
  }

  async _detectWithBedrock() {
    console.log('🔍 Calling Bedrock for detection...');
    
    try {
      // Capture current frame
      this.canvas.width = this.videoElement.videoWidth;
      this.canvas.height = this.videoElement.videoHeight;
      this.ctx.drawImage(this.videoElement, 0, 0);
      
      // Convert to base64
      const imageBase64 = this.canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
      
      // Call Bedrock API with improved prompt
      const prompt = `Analyze this webcam image carefully and identify what you see.

STEP 1: Look at the image and describe what you see.
STEP 2: Match it to EXACTLY ONE keyword below.

=== FOOD ITEMS (check these FIRST) ===
If you see chocolate/cocoa → answer: chocolate
If you see candy/lollipop/gummy bears → answer: candy  
If you see ice cream/popsicle → answer: icecream
If you see coffee/espresso → answer: coffee
If you see cucumber → answer: cucumber
If you see apple/banana/orange/fruit → answer: fruit
If you see broccoli/carrot/lettuce/vegetables (NOT cucumber) → answer: vegetable
If you see hot sauce/chili/spicy food → answer: spicy
If you see beverage/drink/cup → answer: drink
If you see water bottle → answer: water
If you see sandwich/pizza/burger (and NOT any above) → answer: food

=== OTHER OBJECTS ===
If you see soap/towel/sponge → answer: cleaning
If you see toothbrush → answer: toothbrush
If you see pills/medicine → answer: medicine
If you see toy/ball/stuffed animal → answer: toy

=== HAND GESTURES (be very careful here) ===
If you see EXACTLY 2 fingers up in V shape (index+middle) → answer: peace
If you see closed fist with thumb pointing DOWN → answer: thumbsdown
If you see closed fist with thumb pointing UP → answer: thumbsup
If you see hand waving side to side → answer: wave
If you see arms spread or crossed → answer: hug
If you see hand in petting motion → answer: pet
If you see closed fist (no thumb visible) → answer: rock
If you see flat open hand (all 5 fingers) → answer: paper
If you see 2 fingers in cutting shape → answer: scissors

=== FACIAL EXPRESSIONS ===
If you see smiling face → answer: smile
If you see sad/frowning face → answer: unhappy
If you see puckered lips → answer: kiss
If you see tongue sticking out → answer: tongue

=== DEFAULT ===
If none of the above match → answer: nothing

CRITICAL INSTRUCTIONS:
- Your response must be EXACTLY ONE WORD from the keyword list
- DO NOT write "The image shows..." or any explanation
- DO NOT write "Therefore..." or "The correct keyword is..."
- JUST write the single keyword and NOTHING ELSE
- Example good response: "chocolate"
- Example bad response: "The image shows chocolate, so the answer is chocolate"

Your single-word answer:`;

      const response = await fetch(`${this.bedrockEndpoint}/invoke`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          modelKey: this.modelKey,
          modelId: this.modelId,
          image: imageBase64,
          prompt: prompt
        })
      });
      
      if (!response.ok) {
        throw new Error(`Bedrock API error: ${response.status}`);
      }
      
      const result = await response.json();
      const rawResponse = result.response;
      
      console.log('🤖 Raw Bedrock response:', rawResponse);
      
      // Extract keyword from response (handle various formats)
      let keyword = rawResponse.toLowerCase().trim();
      
      // If response contains multiple words, try to extract the keyword
      const words = keyword.split(/\s+/);
      if (words.length > 1) {
        console.log('⚠️ AI gave explanation instead of keyword, extracting...');
        
        // Look for our keywords in the response (prioritize specific items)
        const validKeywords = [
          // Check specific items FIRST
          'chocolate', 'candy', 'icecream', 'cucumber', 'fruit', 'vegetable',
          'coffee', 'spicy', 'drink', 'water',
          'peace', 'thumbsdown', 'thumbsup', 'tongue',
          'cleaning', 'toothbrush', 'medicine', 'toy',
          'wave', 'hug', 'pet', 'petting', 'stroke',
          'rock', 'paper', 'scissors',
          'smile', 'kiss', 'happy', 'unhappy', 'sad',
          // Generic items LAST
          'food', 'nothing'
        ];
        
        for (const word of words) {
          if (validKeywords.includes(word)) {
            keyword = word;
            console.log('✅ Extracted keyword:', keyword);
            break;
          }
        }
      }
      
      console.log('✅ Parsed keyword:', keyword);
      console.log('📊 Full AI response:', rawResponse);
      
      // Skip if nothing detected
      if (keyword === 'nothing' || keyword === '') {
        console.log('No interaction detected');
        return;
      }
      
      // Map keywords to detection types
      const detectionMap = {
        'food': { type: 'object', item: 'food' },
        'coffee': { type: 'object', item: 'coffee' },
        'icecream': { type: 'object', item: 'icecream' },
        'candy': { type: 'object', item: 'candy' },
        'sugar': { type: 'object', item: 'sugar' },
        'chocolate': { type: 'object', item: 'chocolate' },
        'fruit': { type: 'object', item: 'fruit' },
        'cucumber': { type: 'object', item: 'cucumber' },
        'vegetable': { type: 'object', item: 'vegetable' },
        'spicy': { type: 'object', item: 'spicy' },
        'drink': { type: 'object', item: 'drink' },
        'water': { type: 'object', item: 'water' },
        'cleaning': { type: 'object', item: 'cleaning' },
        'toothbrush': { type: 'object', item: 'cleaning' },
        'medicine': { type: 'object', item: 'medicine' },
        'toy': { type: 'object', item: 'toy' },
        'wave': { type: 'gesture', item: 'wave' },
        'thumbsup': { type: 'gesture', item: 'thumbsup' },
        'thumbsdown': { type: 'gesture', item: 'thumbsdown' },
        'hug': { type: 'gesture', item: 'hug' },
        'pet': { type: 'gesture', item: 'pet' },
        'petting': { type: 'gesture', item: 'pet' },
        'stroke': { type: 'gesture', item: 'pet' },
        'peace': { type: 'gesture', item: 'peace' },
        'victory': { type: 'gesture', item: 'peace' },
        'tongue': { type: 'gesture', item: 'tongue' },
        'rock': { type: 'gesture', item: 'rock' },
        'paper': { type: 'gesture', item: 'paper' },
        'scissors': { type: 'gesture', item: 'scissors' },
        'smile': { type: 'expression', item: 'smile' },
        'kiss': { type: 'expression', item: 'kiss' },
        'happy': { type: 'expression', item: 'smile' },
        'unhappy': { type: 'expression', item: 'sad' },
        'sad': { type: 'expression', item: 'sad' },
        'frown': { type: 'expression', item: 'sad' }
      };
      
      const detection = detectionMap[keyword];
      
      if (!detection) {
        console.log('⚠️ Unknown keyword:', keyword);
        return;
      }
      
      if (this._canDetect(detection.item)) {
        this._recordDetection(detection.item);
        
        console.log('🎯 Detection triggered:', detection);
        
        this.detectionCallback?.({
          type: detection.type,
          item: detection.item,
          confidence: 0.9,
          timestamp: Date.now()
        });
      } else {
        console.log('⏳ Detection on cooldown:', detection.item);
      }
      
    } catch (error) {
      this.errorHandler.logError('VisionAnalyzer._detectWithBedrock', error);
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

export default VisionAnalyzerBedrock;
