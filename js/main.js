/**
 * @fileoverview Main entry point for the TamagotchAI application
 */

import { PetSystem } from './PetSystem.js';

// Global pet system instance
let petSystem = null;
window.petSystem = null; // Make it accessible globally

/**
 * Update status banner
 */
function updateStatusBanner(message, type = 'info', hideAfter = 0) {
    const banner = document.getElementById('statusBanner');
    const text = document.getElementById('statusText');
    
    if (!banner || !text) return;
    
    banner.className = `status-banner ${type}`;
    text.textContent = message;
    
    if (type === 'hidden') {
        banner.classList.add('hidden');
    } else {
        banner.classList.remove('hidden');
    }
    
    if (hideAfter > 0) {
        setTimeout(() => {
            banner.classList.add('hidden');
        }, hideAfter);
    }
}

/**
 * Check backend status
 */
async function checkBackendStatus() {
    const backendStatusEl = document.getElementById('backendStatus');
    
    updateStatusBanner('Checking backend connection...', 'info');
    
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        
        // Use same origin if on same server, otherwise localhost:3000
        const healthUrl = window.location.port === '3000'
            ? `${window.location.origin}/api/bedrock/health`
            : 'http://localhost:3000/api/bedrock/health';
        const response = await fetch(healthUrl, {
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
            const data = await response.json();
            
            if (backendStatusEl) {
                backendStatusEl.className = 'backend-status success';
                backendStatusEl.innerHTML = `
                    <span class="status-icon">✓</span>
                    <span class="status-text">Backend connected (${data.region || 'N/A'})</span>
                `;
                backendStatusEl.style.display = 'flex';
            }
            
            updateStatusBanner('✓ Backend connected - AI detection ready!', 'success', 3000);
        } else {
            throw new Error('Backend not responding');
        }
    } catch (error) {
        if (backendStatusEl) {
            backendStatusEl.className = 'backend-status error';
            backendStatusEl.innerHTML = `
                <span class="status-icon">⚠️</span>
                <span class="status-text">Backend offline - Start with: cd backend && npm start</span>
            `;
            backendStatusEl.style.display = 'flex';
        }
        
        updateStatusBanner('⚠️ Backend offline - Start backend for AI detection', 'warning');
    }
}

/**
 * Initialize the application
 */
async function initializeApp() {
    try {
        console.log('Initializing TamagotchAI...');
        
        updateStatusBanner('Initializing camera...', 'info');
        
        // Check backend status first
        await checkBackendStatus();
        
        // Always use Bedrock mode
        const detectionMode = 'bedrock';
        
        // Load saved model preference
        const savedModel = localStorage.getItem('bedrockModel') || 'sonnet-4.5';
        const savedInterval = localStorage.getItem('bedrockInterval') || '3000';
        
        document.getElementById('bedrockModel').value = savedModel;
        document.getElementById('bedrockInterval').value = savedInterval;
        updateModelDescription(savedModel);
        
        updateStatusBanner('Loading AI models...', 'info');
        
        petSystem = new PetSystem(detectionMode);
        window.petSystem = petSystem; // Make globally accessible
        
        await petSystem.initialize();
        
        // Initialize sound manager with saved volume
        if (petSystem.soundManager) {
            const savedVolume = localStorage.getItem('soundVolume') || '30';
            petSystem.soundManager.setVolume(parseInt(savedVolume) / 100);
            console.log('🔊 Sound manager created, volume set to', savedVolume + '%');
            // Sound will auto-initialize on first playSound call
        }
        
        // Add click listener to initialize audio context (Web Audio API requirement)
        document.addEventListener('click', () => {
            if (window.petSystem && window.petSystem.soundManager && !window.petSystem.soundManager.initialized) {
                window.petSystem.soundManager.initialize();
                console.log('🔊 Sound system ready (initialized on user click)');
            }
        }, { once: true });
        
        petSystem.start();
        
        console.log('TamagotchAI initialized successfully!');
        console.log('✅ Sound system available:', !!petSystem.soundManager);
        updateStatusBanner('✓ Ready! Show objects to interact with your pet', 'success', 5000);
        
    } catch (error) {
        console.error('Failed to initialize TamagotchAI:', error);
        updateStatusBanner('✗ Initialization failed: ' + error.message, 'error');
        showNotification('Failed to initialize application: ' + error.message, 'error');
    }
}

/**
 * Update model description
 */
function updateModelDescription(modelKey) {
    const descriptions = {
        'sonnet-4.5': '<strong>🏆 Claude Sonnet 4.5:</strong> Latest and most capable model. Best accuracy for all detections.',
        'sonnet-3.5': '<strong>⭐ Claude Sonnet 3.5:</strong> Previous generation, still excellent quality and accuracy.',
        'haiku': '<strong>⚡ Claude Haiku:</strong> Fast and cost-effective. Good balance of speed and accuracy.',
        'nova2-lite': '<strong>🚀 Nova 2 Lite:</strong> Fastest model with lowest cost. Great for real-time detection.',
        'nova-lite': '<strong>Nova Lite (v1):</strong> Previous generation Nova. Fast and affordable.',
        'nova-pro': '<strong>Nova Pro:</strong> Balanced performance between speed and accuracy.'
    };
    const descEl = document.getElementById('modelDescription');
    if (descEl) {
        descEl.innerHTML = descriptions[modelKey] || descriptions['sonnet-4.5'];
    }
}

// Handle model and configuration changes
document.addEventListener('DOMContentLoaded', () => {
    const bedrockModel = document.getElementById('bedrockModel');
    const bedrockInterval = document.getElementById('bedrockInterval');
    const useMediaPipeGestures = document.getElementById('useMediaPipeGestures');
    const degradationSpeed = document.getElementById('degradationSpeed');
    const degradationSpeedValue = document.getElementById('degradationSpeedValue');
    const resetPetBtn = document.getElementById('resetPetBtn');
    
    if (bedrockModel) {
        // Save model selection on change
        bedrockModel.addEventListener('change', (e) => {
            const newModel = e.target.value;
            localStorage.setItem('bedrockModel', newModel);
            updateModelDescription(newModel);
            showNotification('Model changed to ' + newModel + '. Refresh the page to apply.', 'info');
        });
    }
    
    if (bedrockInterval) {
        // Save interval on change
        bedrockInterval.addEventListener('change', (e) => {
            const newInterval = e.target.value;
            localStorage.setItem('bedrockInterval', newInterval);
            showNotification('Detection interval changed to ' + newInterval + 'ms. Refresh to apply.', 'info');
        });
    }
    
    if (useMediaPipeGestures) {
        // Load saved preference
        const savedPref = localStorage.getItem('useMediaPipeGestures') === 'true';
        useMediaPipeGestures.checked = savedPref;
        
        // Save preference on change
        useMediaPipeGestures.addEventListener('change', (e) => {
            const enabled = e.target.checked;
            localStorage.setItem('useMediaPipeGestures', enabled);
            
            // Apply to running pet system
            if (window.petSystem && window.petSystem.visionAnalyzer && 
                typeof window.petSystem.visionAnalyzer.setMediaPipeGestures === 'function') {
                window.petSystem.visionAnalyzer.setMediaPipeGestures(enabled);
                showNotification(
                    enabled ? '✅ MediaPipe gestures enabled!' : '⏸️ MediaPipe gestures disabled',
                    'info'
                );
            } else {
                showNotification('Refresh the page to apply gesture settings', 'info');
            }
        });
    }
    
    if (degradationSpeed && degradationSpeedValue) {
        // Load saved speed
        const savedSpeed = localStorage.getItem('degradationSpeed') || '1';
        degradationSpeed.value = savedSpeed;
        degradationSpeedValue.textContent = savedSpeed;
        
        // Update display and save on change
        degradationSpeed.addEventListener('input', (e) => {
            const speed = e.target.value;
            degradationSpeedValue.textContent = speed;
            localStorage.setItem('degradationSpeed', speed);
            
            // Apply to running pet system
            if (window.petSystem && window.petSystem.statManager) {
                window.petSystem.statManager.setDegradationMultiplier(parseFloat(speed));
            }
            
            showNotification(`Stat decay speed: ${speed}x`, 'info');
        });
    }
    
    const savePetBtn = document.getElementById('savePetBtn');
    const soundVolume = document.getElementById('soundVolume');
    const soundVolumeValue = document.getElementById('soundVolumeValue');
    const testSoundBtn = document.getElementById('testSoundBtn');
    
    if (soundVolume && soundVolumeValue) {
        // Load saved volume
        const savedVolume = localStorage.getItem('soundVolume') || '30';
        soundVolume.value = savedVolume;
        soundVolumeValue.textContent = savedVolume;
        
        // Update volume on change
        soundVolume.addEventListener('input', (e) => {
            const volume = e.target.value;
            soundVolumeValue.textContent = volume;
            localStorage.setItem('soundVolume', volume);
            
            // Apply to sound manager
            if (window.petSystem && window.petSystem.soundManager) {
                window.petSystem.soundManager.setVolume(volume / 100);
            }
            
            if (volume === '0') {
                showNotification('🔇 Sounds muted', 'info');
            } else {
                showNotification(`🔊 Volume: ${volume}%`, 'info');
            }
        });
    }
    
    if (testSoundBtn) {
        // Test sound button
        testSoundBtn.addEventListener('click', () => {
            console.log('Test sound button clicked');
            console.log('window.petSystem:', window.petSystem);
            console.log('soundManager:', window.petSystem?.soundManager);
            
            if (window.petSystem && window.petSystem.soundManager) {
                try {
                    window.petSystem.soundManager.initialize(); // Ensure initialized
                    window.petSystem.soundManager.playSound('happy');
                    showNotification('🔊 Playing test sound!', 'info');
                    console.log('✅ Test sound played');
                } catch (error) {
                    console.error('❌ Error playing sound:', error);
                    showNotification('❌ Error: ' + error.message, 'error');
                }
            } else {
                console.warn('⚠️ Sound system not available');
                console.log('Waiting for pet system to initialize...');
                showNotification('⚠️ Please wait for the game to fully load', 'warning');
            }
        });
    }
    
    const testFunFactBtn = document.getElementById('testFunFactBtn');
    if (testFunFactBtn) {
        // Test fun fact button
        testFunFactBtn.addEventListener('click', () => {
            console.log('Test fun fact button clicked');
            if (window.petSystem && window.petSystem.specialEffects) {
                const showed = window.petSystem.specialEffects.showFunFact();
                if (showed) {
                    showNotification('🤓 Fun fact displayed!', 'success');
                } else {
                    showNotification('⏰ Fun fact on cooldown (2 min between facts)', 'warning');
                }
            } else {
                showNotification('⚠️ Please wait for the game to fully load', 'warning');
            }
        });
    }
    
    // Camera visibility toggle
    const toggleCameraVisibilityBtn = document.getElementById('toggleCameraVisibility');
    const webcamContainer = document.getElementById('webcamContainer');
    if (toggleCameraVisibilityBtn && webcamContainer) {
        toggleCameraVisibilityBtn.addEventListener('click', () => {
            webcamContainer.classList.toggle('hidden');
            const isHidden = webcamContainer.classList.contains('hidden');
            toggleCameraVisibilityBtn.textContent = isHidden ? '👁️‍🗨️' : '👁️';
            toggleCameraVisibilityBtn.title = isHidden ? 'Show camera preview' : 'Hide camera preview';
            
            // Save preference
            localStorage.setItem('cameraPreviewHidden', isHidden);
        });
        
        // Load saved preference
        const savedHidden = localStorage.getItem('cameraPreviewHidden') === 'true';
        if (savedHidden) {
            webcamContainer.classList.add('hidden');
            toggleCameraVisibilityBtn.textContent = '👁️‍🗨️';
            toggleCameraVisibilityBtn.title = 'Show camera preview';
        }
    }
    
    // Camera size toggle
    const toggleCameraBtn = document.getElementById('toggleCameraSize');
    if (toggleCameraBtn && webcamContainer) {
        toggleCameraBtn.addEventListener('click', () => {
            webcamContainer.classList.toggle('large');
            const isLarge = webcamContainer.classList.contains('large');
            toggleCameraBtn.title = isLarge ? 'Make camera smaller' : 'Make camera larger';
        });
    }
    
    if (savePetBtn) {
        // Manual save button
        savePetBtn.addEventListener('click', () => {
            if (window.petSystem && window.petSystem.petState) {
                console.log('💾 Saving state:', window.petSystem.petState);
                const success = window.petSystem.persistenceManager.saveState(window.petSystem.petState);
                if (success) {
                    showNotification('✅ Progress saved successfully!', 'success');
                    console.log('✅ State saved to localStorage');
                    
                    // Verify it was saved
                    const saved = localStorage.getItem('ai-vision-pet-state') || localStorage.getItem('ai-vision-pet-state-compressed');
                    console.log('📦 Saved data length:', saved?.length || 0);
                } else {
                    showNotification('❌ Failed to save progress', 'error');
                    console.error('❌ Save failed');
                }
            } else {
                showNotification('⚠️ No pet to save yet', 'warning');
                console.warn('⚠️ Pet system or state not available');
            }
        });
    }
    
    if (resetPetBtn) {
        // Reset pet to default state
        resetPetBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to reset your pet? This will delete all progress and start fresh.')) {
                localStorage.removeItem('petState');
                showNotification('Pet reset! Refreshing page...', 'success');
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            }
        });
    }
});

/**
 * Show notification to user
 * @param {string} message - Notification message
 * @param {string} type - Notification type (error, success, info)
 */
function showNotification(message, type = 'info') {
    const notificationArea = document.getElementById('notificationArea');
    if (!notificationArea) return;
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    notificationArea.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (petSystem) {
        petSystem.stop();
    }
});

// Export for debugging
window.petSystem = petSystem;
