/**
 * @fileoverview Manages webcam access and video stream
 */

/// <reference path="./types.js" />

import ErrorHandler from './ErrorHandler.js';

export class WebcamManager {
    constructor(errorHandler = null) {
        /** @type {MediaStream | null} */
        this.stream = null;
        
        /** @type {HTMLVideoElement | null} */
        this.videoElement = null;
        
        this.isActive = false;
        
        /** @type {ErrorHandler} */
        this.errorHandler = errorHandler || new ErrorHandler();
    }

    /**
     * Request webcam permission and initialize video stream
     * @param {HTMLVideoElement} videoElement - Video element to attach stream to
     * @returns {Promise<void>}
     * @throws {Error} If webcam access fails
     */
    async initialize(videoElement) {
        if (!videoElement) {
            const error = new Error('Video element is required');
            this.errorHandler.logError('WebcamManager.initialize', error);
            throw error;
        }

        this.videoElement = videoElement;

        try {
            // Check if MediaDevices API is available
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                const error = new Error('MediaDevices API not supported in this browser');
                this.errorHandler.logError('WebcamManager.initialize', error, {
                    browser: navigator.userAgent
                });
                this.errorHandler.showNotification(
                    'Your browser does not support camera access. Please use a modern browser like Chrome, Firefox, or Safari.',
                    'error',
                    10000
                );
                throw error;
            }

            // Request webcam access with video constraints
            const constraints = {
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: 'user'
                },
                audio: false
            };

            console.log('Requesting webcam access...');
            
            try {
                this.stream = await navigator.mediaDevices.getUserMedia(constraints);
            } catch (getUserMediaError) {
                // Try with relaxed constraints if initial request fails
                if (getUserMediaError.name === 'OverconstrainedError') {
                    console.log('Retrying with default constraints...');
                    this.stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                } else {
                    throw getUserMediaError;
                }
            }
            
            // Attach stream to video element
            this.videoElement.srcObject = this.stream;
            
            // Wait for video to be ready with timeout
            await Promise.race([
                new Promise((resolve, reject) => {
                    this.videoElement.onloadedmetadata = () => {
                        this.videoElement.play()
                            .then(resolve)
                            .catch(reject);
                    };
                }),
                new Promise((_, reject) => 
                    setTimeout(() => reject(new Error('Video loading timeout')), 10000)
                )
            ]);

            this.isActive = true;
            console.log('Webcam initialized successfully');
            
            // Update webcam status indicator
            const statusIndicator = document.getElementById('webcamStatus');
            if (statusIndicator) {
                statusIndicator.style.color = '#4CAF50';
                statusIndicator.title = 'Camera active';
            }
            
        } catch (error) {
            this.handleWebcamError(error);
            throw error;
        }
    }

    /**
     * Handle webcam access errors
     * Requirements: 9.1, 9.4
     * @param {Error} error - The error that occurred
     * @private
     */
    handleWebcamError(error) {
        this.errorHandler.logError('WebcamManager', error, {
            errorName: error.name,
            errorMessage: error.message
        });

        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
            // Requirement 9.1, 9.4: Handle permission denied
            this.errorHandler.handleWebcamPermissionDenied();
        } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
            // Requirement 9.4: Handle device not found
            this.errorHandler.handleWebcamNotFound();
        } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
            const message = 'Camera is already in use by another application. Please close other apps using the camera and refresh the page.';
            this.errorHandler.showNotification(message, 'error', 10000);
        } else if (error.name === 'OverconstrainedError') {
            const message = 'Camera does not meet requirements. Attempting to use default settings...';
            this.errorHandler.showNotification(message, 'warning', 5000);
        } else if (error.message && error.message.includes('timeout')) {
            const message = 'Camera connection timed out. Please check your camera and try again.';
            this.errorHandler.showNotification(message, 'error', 8000);
        } else {
            const message = `Camera error: ${error.message || 'Unknown error'}. Vision features will be disabled.`;
            this.errorHandler.showNotification(message, 'error', 8000);
        }
    }

    /**
     * Stop the webcam stream
     */
    stop() {
        try {
            if (this.stream) {
                this.stream.getTracks().forEach(track => track.stop());
                this.stream = null;
            }

            if (this.videoElement) {
                this.videoElement.srcObject = null;
            }

            this.isActive = false;
            console.log('Webcam stopped');
        } catch (error) {
            this.errorHandler.logError('WebcamManager.stop', error);
            // Don't throw - stopping should always succeed
        }
    }

    /**
     * Get the video element
     * @returns {HTMLVideoElement | null}
     */
    getVideoElement() {
        return this.videoElement;
    }

    /**
     * Check if webcam is active
     * @returns {boolean}
     */
    isWebcamActive() {
        return this.isActive;
    }

    /**
     * Get current video dimensions
     * @returns {{width: number, height: number}}
     */
    getVideoDimensions() {
        if (!this.videoElement) {
            return { width: 0, height: 0 };
        }

        return {
            width: this.videoElement.videoWidth,
            height: this.videoElement.videoHeight
        };
    }
}
