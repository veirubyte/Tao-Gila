document.addEventListener("DOMContentLoaded", () => {
    // --- 1. Audio Setup (Web Audio API Synthesizer) ---
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(audioCtx.destination);
    
    let ambientOscillators = [];
    
    function startAmbientDrone() {
        if (ambientOscillators.length > 0) return; // already playing
        if (audioCtx.state === 'suspended') audioCtx.resume();
        
        // Create 4 highly dissonant oscillators for an eerie drone
        const freqs = [55, 58.27, 51.91, 110]; // Dissonant low frequencies
        
        // Add a breathing LFO to modulate filters
        const lfo = audioCtx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.15; // slow breathing rhythm
        const lfoGain = audioCtx.createGain();
        lfoGain.gain.value = 60;
        lfo.connect(lfoGain);
        lfo.start();
        
        freqs.forEach((f, index) => {
            const osc = audioCtx.createOscillator();
            osc.type = index % 2 === 0 ? 'sawtooth' : 'triangle';
            osc.frequency.value = f + (Math.random() * 2 - 1); // slight random detune
            
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 120; // very dark
            filter.Q.value = 5; // add some resonance for character
            
            // Connect LFO to filter frequency for movement
            lfoGain.connect(filter.frequency);
            
            const oscGain = audioCtx.createGain();
            oscGain.gain.value = 0.3; // balance individual oscs
            
            osc.connect(filter);
            filter.connect(oscGain);
            oscGain.connect(masterGain);
            
            osc.start();
            ambientOscillators.push(osc);
        });
        
        // Ghostly Spectral Shimmer (Occurs randomly)
        function playSpectralShimmer() {
            const shimOsc = audioCtx.createOscillator();
            shimOsc.type = 'sine';
            shimOsc.frequency.value = 400 + Math.random() * 800;
            
            const shimGain = audioCtx.createGain();
            const now = audioCtx.currentTime;
            shimGain.gain.setValueAtTime(0, now);
            shimGain.gain.linearRampToValueAtTime(0.05, now + 2); // slow fade in
            shimGain.gain.linearRampToValueAtTime(0, now + 4); // slow fade out
            
            const panner = audioCtx.createPanner();
            panner.setPosition(Math.random() * 2 - 1, 0, 1); // random stereo position
            
            shimOsc.connect(shimGain);
            shimGain.connect(panner);
            panner.connect(masterGain);
            
            shimOsc.start(now);
            shimOsc.stop(now + 4);
            
            // Schedule next shimmer
            setTimeout(playSpectralShimmer, 5000 + Math.random() * 10000);
        }
        playSpectralShimmer();
    }

    function playGlitchSound() {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        
        // Rapid stuttering white noise bursts
        for(let i = 0; i < 4; i++) {
            const bufferSize = audioCtx.sampleRate * 0.1; // short bursts
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let j = 0; j < bufferSize; j++) {
                data[j] = Math.random() * 2 - 1; 
            }
            const noiseSource = audioCtx.createBufferSource();
            noiseSource.buffer = buffer;
            
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 2000;
            
            const glitchGain = audioCtx.createGain();
            let startTime = audioCtx.currentTime + i * 0.08;
            glitchGain.gain.setValueAtTime(1, startTime);
            glitchGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.05);
            
            noiseSource.connect(filter);
            filter.connect(glitchGain);
            glitchGain.connect(audioCtx.destination);
            noiseSource.start(startTime);
        }
        
        // Zapping sine sweep
        const osc = audioCtx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.3);
        
        const zapGain = audioCtx.createGain();
        zapGain.gain.setValueAtTime(0.5, audioCtx.currentTime);
        zapGain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        
        osc.connect(zapGain);
        zapGain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
    }

    // --- 1.1 Unstable Volume Drift ---
    function driftVolume() {
        const drift = 0.4 + Math.random() * 0.2; // drift between 0.4 and 0.6
        masterGain.gain.linearRampToValueAtTime(drift, audioCtx.currentTime + 2);
        setTimeout(driftVolume, 2000 + Math.random() * 3000);
    }
    driftVolume();

    // --- Whisper Audio (handled separately from Web Audio drone) ---
    const whisperAudio = document.getElementById('whisper-audio');
    let whisperStarted = false;

    function startWhisper() {
        if (!whisperAudio || whisperStarted) return;
        // Play a SINGLE sitsit call only (first ~4.4s of the clip), never loop
        whisperAudio.loop = false;
        whisperAudio.currentTime = 0;
        whisperAudio.volume = 0.03;
        const playPromise = whisperAudio.play();
        if (playPromise) {
            playPromise.then(() => {
                whisperStarted = true;
                setTimeout(() => {
                    try { whisperAudio.pause(); whisperAudio.currentTime = 0; } catch (e) {}
                }, 4400);
            }).catch(() => {
                // Blocked by autoplay — will retry on user interaction
                whisperStarted = false;
            });
        }
    }

    // Start drone + attempt whisper
    function initAllAudio() {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().then(() => {
                startAmbientDrone();
                startWhisper();
            });
        } else {
            startAmbientDrone();
            startWhisper();
        }
    }

    // Try auto-start after a short delay
    setTimeout(initAllAudio, 500);

    // Fallback: on first user interaction, retry everything
    const interactionEvents = ['click', 'touchstart', 'keydown'];
    function onFirstInteraction() {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().then(() => {
                startAmbientDrone();
                startWhisper();
            });
        } else {
            startAmbientDrone();
            startWhisper();
        }
        interactionEvents.forEach(evt => {
            document.removeEventListener(evt, onFirstInteraction);
        });
    }
    interactionEvents.forEach(evt => {
        document.addEventListener(evt, onFirstInteraction, { once: true });
    });

    // --- 2. Typed Subtitle Effect ---
    const subtitleText = "Barya ng Tadhana  •  By: Jake Roi Eloreta";
    const subtitleElement = document.getElementById("subtitle-text");
    let charIndex = 0;

    function typeSubtitle() {
        if (charIndex < subtitleText.length) {
            subtitleElement.textContent += subtitleText.charAt(charIndex);
            charIndex++;
            setTimeout(typeSubtitle, 100); // 100ms per char
        }
    }

    // Delay start of typing to allow initial animations
    setTimeout(typeSubtitle, 1500);


    // --- 3. Particle System (Floating Embers) ---
    const canvas = document.getElementById('particle-canvas');
    const ctx = canvas.getContext('2d');
    let particles = [];
    const numParticles = 40;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    class Particle {
        constructor() {
            this.reset();
        }
        reset() {
            this.x = Math.random() * canvas.width;
            this.y = canvas.height + Math.random() * 200; // start below screen
            this.vx = (Math.random() - 0.5) * 0.5; // slow horizontal drift
            this.vy = -Math.random() * 1 - 0.5; // slow upward float
            this.size = Math.random() * 2 + 1;
            this.life = Math.random() * 0.5 + 0.5; // opacity
            
            // Warm firefly gold and ember crimson particles
            const colors = ['rgba(255, 190, 70, ', 'rgba(190, 50, 20, '];
            this.color = colors[Math.floor(Math.random() * colors.length)];
        }
        update() {
            this.x += this.vx;
            this.y += this.vy;
            // Add slight wobble
            this.x += Math.sin(this.y * 0.01) * 0.5;
            
            // fade out near top
            if (this.y < canvas.height * 0.2) {
                this.life -= 0.01;
            }

            if (this.y < 0 || this.life <= 0) {
                this.reset();
            }
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = this.color + this.life + ')';
            ctx.fill();
            // Optional: subtle glow
            ctx.shadowBlur = 5;
            ctx.shadowColor = this.color + '1)';
        }
    }

    for (let i = 0; i < numParticles; i++) {
        particles.push(new Particle());
    }

    function animateParticles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
            p.update();
            p.draw();
        });
        requestAnimationFrame(animateParticles);
    }
    animateParticles();


    // --- 3.5 Three.js Coin Implementation ---
    const coinContainer = document.getElementById('three-coin-container');
    const scene = new THREE.Scene();
    
    // Set up camera
    const camera = new THREE.PerspectiveCamera(45, coinContainer.clientWidth / coinContainer.clientHeight, 0.1, 100);
    camera.position.z = 6;
    
    // Set up renderer
    const isMob = ('ontouchstart' in window && screen.width < 1024);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMob });
    renderer.setSize(coinContainer.clientWidth, coinContainer.clientHeight);
    renderer.setPixelRatio(isMob ? 1 : window.devicePixelRatio);
    renderer.outputEncoding = THREE.sRGBEncoding;
    coinContainer.appendChild(renderer.domElement);
    
    // Load Textures — different front and back
    const textureLoader = new THREE.TextureLoader();
    const coinFrontTexture = textureLoader.load('assets/coin_front.png');
    coinFrontTexture.encoding = THREE.sRGBEncoding;
    const coinBackTexture = textureLoader.load('assets/coin_back.png');
    coinBackTexture.encoding = THREE.sRGBEncoding;
    
    // Create Geometry and Material (Cylinder for a coin)
    const geometry = new THREE.CylinderGeometry(1.8, 1.8, 0.15, 64);
    // Material array: [side, top (front face), bottom (back face)]
    const sideMaterial = new THREE.MeshStandardMaterial({ color: 0x989088, metalness: 0.85, roughness: 0.6 });
    const frontMaterial = new THREE.MeshStandardMaterial({ 
        map: coinFrontTexture, 
        metalness: 0.7, 
        roughness: 0.4 
    });
    const backMaterial = new THREE.MeshStandardMaterial({ 
        map: coinBackTexture, 
        metalness: 0.7, 
        roughness: 0.4 
    });
    const materials = [sideMaterial, frontMaterial, backMaterial];
    
    const coinMesh = new THREE.Mesh(geometry, materials);
    
    // Initial rotation so face is visible
    coinMesh.rotation.x = Math.PI / 2;
    scene.add(coinMesh);
    
    // Lighting — warm colonial gold & blood-mahogany
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);
    
    const goldLight = new THREE.PointLight(0xffbb44, 1.8, 12);
    goldLight.position.set(-2, 2, 3);
    scene.add(goldLight);
    
    const mahoganyLight = new THREE.PointLight(0xaa3311, 1.4, 12);
    mahoganyLight.position.set(2, -2, 3);
    scene.add(mahoganyLight);
    
    let clock = new THREE.Clock();
    let flipVelX = 0;
    let flipVelZ = 0;
    let flipAngleX = 0;
    let flipAngleZ = 0;
    const BASE_TILT = Math.PI / 2;
    let lastMouseX = null;
    let lastMouseY = null;
    
    // Track mouse movement in both directions
    coinContainer.addEventListener('mouseenter', (e) => {
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
    });
    
    coinContainer.addEventListener('mousemove', (e) => {
        if (lastMouseY !== null && lastMouseX !== null) {
            const deltaY = e.clientY - lastMouseY;
            const deltaX = e.clientX - lastMouseX;
            // Gentle nudge from cursor
            flipVelX += deltaY * 0.001;
            flipVelZ -= deltaX * 0.001;
        }
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
    });
    
    coinContainer.addEventListener('mouseleave', () => {
        lastMouseX = null;
        lastMouseY = null;
    });
    
    function animateCoin() {
        requestAnimationFrame(animateCoin);
        const elapsedTime = clock.getElapsedTime();
        
        // Continuous ambient flip motion (gentle)
        flipAngleX += 0.003;
        flipAngleZ += 0.002;
        
        // Apply user velocities on top
        flipAngleX += flipVelX;
        flipAngleZ += flipVelZ;
        
        // Natural air friction on user input only
        flipVelX *= 0.96;
        flipVelZ *= 0.96;
        
        // Kill tiny residual motion
        if (Math.abs(flipVelX) < 0.0005) flipVelX = 0;
        if (Math.abs(flipVelZ) < 0.0005) flipVelZ = 0;
        
        // Apply rotation
        coinMesh.rotation.x = BASE_TILT + flipAngleX;
        coinMesh.rotation.z = flipAngleZ;
        
        // Levitation (floating up and down)
        coinMesh.position.y = Math.sin(elapsedTime * 1.2) * 0.25;
        
        renderer.render(scene, camera);
    }
    animateCoin();
    
    // Handle resize for coin
    window.addEventListener('resize', () => {
        if(coinContainer.clientWidth > 0) {
            camera.aspect = coinContainer.clientWidth / coinContainer.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(coinContainer.clientWidth, coinContainer.clientHeight);
        }
    });


    // --- 4. Mouse Parallax Effect ---
    const bgContainer = document.getElementById('bg-container');
    const holoPanel = document.getElementById('holo-panel');
    
    document.addEventListener('mousemove', (e) => {
        const x = (e.clientX / window.innerWidth) - 0.5;
        const y = (e.clientY / window.innerHeight) - 0.5;

        // Move background slightly opposite to mouse
        bgContainer.style.transform = `translate(${x * -20}px, ${y * -20}px)`;

        // Tilt holographic panel towards mouse
        holoPanel.style.transform = `rotateY(${x * 10}deg) rotateX(${y * -10}deg)`;
    });


    // --- 5. Button Interaction & System Glitch ---
    const initBtn = document.getElementById('init-btn');
    const flashOverlay = document.getElementById('flash');
    const btnText = initBtn.querySelector('.btn-text');

    document.body.addEventListener('click', () => {
        // Prevent multiple triggers
        if (initBtn.style.pointerEvents === 'none') return;

        // Play glitch sound
        playGlitchSound();

        // Add global glitch class to body
        document.body.classList.add('system-glitch');
        
        // Flash effect
        flashOverlay.style.opacity = '1';
        
        // Change button state
        btnText.textContent = "AWAKENING...";
        initBtn.style.pointerEvents = 'none';

        // Recover from flash
        setTimeout(() => {
            flashOverlay.style.opacity = '0';
        }, 150);

        // Remove glitch after short duration
        setTimeout(() => {
            document.body.classList.remove('system-glitch');
        }, 400);

        // Final fade to black after 2 seconds
        setTimeout(() => {
            document.body.style.transition = 'opacity 1s ease';
            document.body.style.opacity = '0';
            
            // Stop audio smoothly
            masterGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1);
            setTimeout(() => {
                ambientOscillators.forEach(osc => {
                    try { osc.stop(); } catch(e){}
                });
                ambientOscillators = [];
                
                const whisperAudio = document.getElementById('whisper-audio');
                if (whisperAudio) {
                    whisperAudio.pause();
                }
                
                // Redirect to the game
                setTimeout(() => {
                    window.location.href = 'game.html';
                }, 500);
            }, 1000);

        }, 2000);
    });

    // --- 6. Random Micro-Glitches ---
    // Occasionally glitch the whole screen slightly for horror effect
    setInterval(() => {
        if(Math.random() > 0.7) {
            holoPanel.style.filter = `hue-rotate(${Math.random() * 90}deg)`;
            setTimeout(() => {
                holoPanel.style.filter = 'none';
            }, 100 + Math.random() * 200);
        }
    }, 4000);

});
