document.addEventListener("DOMContentLoaded", () => {
    
    // --- 1. Audio Setup ---
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    // Wind Ambience
    const windGain = audioCtx.createGain();
    windGain.gain.value = 0; // Start silent
    windGain.connect(audioCtx.destination);
    
    let windSource = null;
    
    function startWind() {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        
        // Create brown noise for wind
        const bufferSize = audioCtx.sampleRate * 2;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + (0.02 * white)) / 1.02; // brown noise
            lastOut = data[i];
            data[i] *= 3.5; // compensate volume
        }
        
        windSource = audioCtx.createBufferSource();
        windSource.buffer = buffer;
        windSource.loop = true;
        
        // Lowpass filter for muffled wind sound
        const windFilter = audioCtx.createBiquadFilter();
        windFilter.type = 'lowpass';
        windFilter.frequency.value = 400;
        
        // Tremolo for howling effect
        const tremoloNode = audioCtx.createGain();
        const lfo = audioCtx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.5; // slow howl
        const lfoGain = audioCtx.createGain();
        lfoGain.gain.value = 0.5;
        lfo.connect(lfoGain);
        lfoGain.connect(tremoloNode.gain);
        lfo.start();
        
        windSource.connect(windFilter);
        windFilter.connect(tremoloNode);
        tremoloNode.connect(windGain);
        
        windSource.start();
        
        // Fade in
        windGain.gain.linearRampToValueAtTime(0.8, audioCtx.currentTime + 3);
    }

    function stopWind() {
        windGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 1);
        setTimeout(() => {
            if (windSource) windSource.stop();
        }, 1000);
    }

    // Glitchy Typing Sound (short metallic/noise burst)
    function playTypeSound() {
        if (audioCtx.state === 'suspended') return;
        
        // 1. Oscillator for the "beep"
        const osc = audioCtx.createOscillator();
        const oscGain = audioCtx.createGain();
        osc.type = Math.random() > 0.5 ? 'sawtooth' : 'square'; // random harshness
        
        // Random pitch for glitchy feel
        const baseFreq = 800 + Math.random() * 2000;
        osc.frequency.setValueAtTime(baseFreq, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.03);
        
        oscGain.gain.setValueAtTime(0.05 + Math.random() * 0.05, audioCtx.currentTime);
        oscGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
        
        osc.connect(oscGain);
        oscGain.connect(audioCtx.destination);
        
        // 2. Short burst of white noise for the "static" tick
        const bufferSize = audioCtx.sampleRate * 0.02; // very short
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;
        
        const noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.02);
        
        noise.connect(noiseGain);
        noiseGain.connect(audioCtx.destination);
        
        // Start both
        osc.start();
        osc.stop(audioCtx.currentTime + 0.03);
        noise.start();
    }
    
    // Glitch Sound
    function playGlitchSound() {
        if (audioCtx.state === 'suspended') return;
        
        // Rapid stuttering white noise bursts
        for(let i = 0; i < 5; i++) {
            const bufferSize = audioCtx.sampleRate * 0.08; // short bursts
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let j = 0; j < bufferSize; j++) {
                data[j] = Math.random() * 2 - 1; 
            }
            const noiseSource = audioCtx.createBufferSource();
            noiseSource.buffer = buffer;
            
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 1500 + Math.random() * 1000;
            
            const glitchGain = audioCtx.createGain();
            let startTime = audioCtx.currentTime + i * 0.06;
            glitchGain.gain.setValueAtTime(1, startTime);
            glitchGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.05);
            
            noiseSource.connect(filter);
            filter.connect(glitchGain);
            glitchGain.connect(audioCtx.destination);
            noiseSource.start(startTime);
        }
        
        // Harsh digital sweep
        const osc = audioCtx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(2000, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.4);
        
        const zapGain = audioCtx.createGain();
        zapGain.gain.setValueAtTime(0.6, audioCtx.currentTime);
        zapGain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        
        osc.connect(zapGain);
        zapGain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);
    }


    // --- 2. Phase Management ---
    
    // Phase 1: Cold Open
    setTimeout(() => {
        document.getElementById('initial-blackout').style.opacity = '0';
    }, 500);

    // Delayed prompt appearance (3 seconds after start)
    setTimeout(() => {
        const pickupPrompt = document.getElementById('pickup-prompt');
        if (pickupPrompt) pickupPrompt.classList.add('visible');
    }, 3500);

    // Any click on the body before the phone is picked up ensures audio is unlocked
    document.body.addEventListener('click', () => {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().then(() => {
                if (!windSource) startWind();
            });
        }
    }, { once: true });
    
    // Auto start wind if browser allows, otherwise click listener catches it
    startWind();


    // Phase 2 & 3: Phone Discovery & Pickup
    const phoneContainer = document.getElementById('phone-container');
    const phoneScreen = document.getElementById('phone-screen');
    const typedElement = document.getElementById('typed-message');
    const proceedPrompt = document.getElementById('proceed-prompt');
    const flashOverlay = document.getElementById('flash');
    
    let message = "Lola Ising's last voice note is waiting...";
    let charIndex = 0;
    let isTypingMessage = false;
    let typeTimer = null;
    let phonePickedUp = false;
    let phoneTurnedOn = false;
    
    phoneContainer.addEventListener('click', (e) => {
        e.stopPropagation(); // prevent body click
        if (phonePickedUp) return;
        phonePickedUp = true;
        
        // Ensure audio
        if (audioCtx.state === 'suspended') audioCtx.resume();
        
        // Animate phone "pickup"
        phoneContainer.classList.add('picked-up');
        
        // Fade out wind
        stopWind();
        
        // Show screen overlay
        setTimeout(() => {
            phoneScreen.classList.remove('hidden');
            
            if (!phoneTurnedOn) {
                const turnOnPrompt = document.getElementById('turn-on-prompt');
                const powerButton = document.getElementById('power-button');
                if (turnOnPrompt) turnOnPrompt.classList.remove('hidden');
                if (powerButton) powerButton.classList.add('pulse');
            }
        }, 800);
    });
    
    // Power button interaction
    const powerButton = document.getElementById('power-button');
    const turnOnPrompt = document.getElementById('turn-on-prompt');
    const messageContainer = document.getElementById('message-container');
    const statusBar = document.getElementById('phone-status-bar');
    const footerMeta = document.getElementById('phone-footer-meta');
    
    if (powerButton) {
        powerButton.addEventListener('click', (e) => {
            e.stopPropagation();
            if (phoneTurnedOn) return;
            phoneTurnedOn = true;
            
            // Remove prompt and pulse
            powerButton.classList.remove('pulse');
            if (turnOnPrompt) turnOnPrompt.classList.add('hidden');
            
            // Play an initial beep
            playTypeSound();
            
            // Show loading spinner
            const spinner = document.getElementById('loading-spinner');
            if (spinner) {
                spinner.classList.remove('hidden');
            }
            
            // Wait for loading to finish
            setTimeout(() => {
                if (spinner) {
                    spinner.classList.add('hidden');
                }
                if (statusBar) statusBar.classList.remove('hidden');
                if (footerMeta) footerMeta.classList.remove('hidden');
                
                // Show name input after spinner
                setTimeout(() => {
                    const nameContainer = document.getElementById('name-input-container');
                    const nameInput = document.getElementById('player-name-input');
                    const nameSubmitBtn = document.getElementById('name-submit-btn');
                    
                    if (nameContainer) nameContainer.classList.remove('hidden');
                    if (nameInput) {
                        setTimeout(() => nameInput.focus(), 100);
                    }
                    
                    function submitName() {
                        const name = nameInput ? nameInput.value.trim() : '';
                        if (!name) {
                            // Shake the input if empty
                            if (nameInput) {
                                nameInput.style.borderColor = 'rgba(255, 80, 80, 0.6)';
                                nameInput.style.animation = 'heavy-glitch 0.2s';
                                setTimeout(() => {
                                    nameInput.style.borderColor = '';
                                    nameInput.style.animation = '';
                                    nameInput.focus();
                                }, 300);
                            }
                            return;
                        }
                        
                        // Clear previous run checkpoint when starting fresh from prologue
                        try { localStorage.removeItem('taoGilaSave_v2'); } catch (err) {}

                        // Store the name
                        sessionStorage.setItem('taoGilaPlayerName', name);
                        playTypeSound();
                        
                        // Hide name input
                        if (nameContainer) nameContainer.classList.add('hidden');
                        
                        // Build the personalized message from Lola Ising
                        message = name + ", if this old phone still lights up past the highway marker, listen carefully. On October 31, 1995, four neighbors stayed behind in the dark of Tao-Gila so I could carry you out alive through the flood. Don't let that eclipse keep their souls, apo.";

                        // Fade in screen content and start typing
                        setTimeout(() => {
                            if (messageContainer) {
                                messageContainer.style.opacity = '1';
                            }
                            playTypeSound();
                            setTimeout(typeMessage, 400);
                        }, 500);
                    }
                    
                    if (nameSubmitBtn) {
                        nameSubmitBtn.addEventListener('click', (ev) => {
                            ev.stopPropagation();
                            submitName();
                        });
                    }
                    if (nameInput) {
                        nameInput.addEventListener('keydown', (ev) => {
                            if (ev.key === 'Enter') {
                                ev.preventDefault();
                                submitName();
                            }
                        });
                    }
                }, 500);
            }, 2000); // 2s loading duration
            
            powerButton.style.pointerEvents = 'none';
        });
    }
    
    
    // Phase 3: Typing the message
    function finishTypingEarly() {
        if (!isTypingMessage) return;
        isTypingMessage = false;
        if (typeTimer) { clearTimeout(typeTimer); typeTimer = null; }
        typedElement.textContent = message;
        charIndex = message.length;
        setTimeout(() => {
            proceedPrompt.classList.remove('hidden');
        }, 350);
    }

    if (phoneScreen) {
        phoneScreen.addEventListener('click', () => {
            if (isTypingMessage) finishTypingEarly();
        });
    }

    function typeMessage() {
        isTypingMessage = true;
        if (charIndex < message.length) {
            const char = message.charAt(charIndex);
            typedElement.textContent += char;
            charIndex++;
            
            // Play sound if not space
            if (char !== ' ') {
                playTypeSound();
            }
            
            // Determine delay for dramatic pacing
            let delay = 42 + Math.random() * 38;
            
            if (char === '.') {
                delay = 320;
            } else if (char === ',' || char === '?') {
                delay = 220;
            }
            
            typeTimer = setTimeout(typeMessage, delay);
        } else {
            isTypingMessage = false;
            typeTimer = null;
            setTimeout(() => {
                proceedPrompt.classList.remove('hidden');
            }, 900);
        }
    }
    
    // Low sub-bass thud for transition
    function playSubThud() {
        if (audioCtx.state === 'suspended') return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
        gain.gain.setValueAtTime(0.6, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.6);
    }

    // Phase 4 & 5: Proceed & Transition
    proceedPrompt.addEventListener('click', (e) => {
        e.stopPropagation();
        
        playGlitchSound();
        playSubThud();
        
        document.body.classList.add('system-glitch');
        flashOverlay.style.background = 'radial-gradient(circle, rgba(255,170,51,0.9) 0%, rgba(139,0,0,0.95) 100%)';
        flashOverlay.style.opacity = '1';
        proceedPrompt.style.pointerEvents = 'none';
        
        setTimeout(() => {
            flashOverlay.style.opacity = '0';
        }, 180);
        
        setTimeout(() => {
            document.body.style.transition = 'opacity 1s ease';
            document.body.style.opacity = '0';
            
            // Redirect to Initialize System screen (now loading.html)
            setTimeout(() => {
                window.location.href = 'loading.html';
            }, 1000);
        }, 500);
    });

});
