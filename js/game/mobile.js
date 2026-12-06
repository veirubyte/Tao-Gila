/* mobile.js — Mobile Controls & Optimization (loaded after game_logic.js)
   Only activates on touch devices. Desktop is completely unaffected.
   Uses its own DOMContentLoaded listener that runs AFTER initGame finishes. */
(function(){
  'use strict';
  var G = window.TG;
  if (!G) return;

  /* ========== RELIABLE MOBILE DETECTION ========== */
  var isMobile = (function(){
    if (typeof G.isMobile === 'boolean') return G.isMobile;
    var hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    var narrow = (Math.min(screen.width, screen.height) < 900);
    var mobileUA = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    return hasTouch && (narrow || mobileUA);
  })();

  // Update the engine flag
  G.isMobile = isMobile;
  if (!isMobile) return;

  /* ========== BODY CLASS ========== */
  document.body.classList.add('is-mobile');

  /* ========== WAIT FOR GAME TO INITIALIZE ========== */
  // We use a polling approach since DOMContentLoaded reference was already captured
  // by game_logic.js. We wait until G.ren exists (renderer created by initGame).
  function whenReady(cb){
    if (G.ren) { cb(); return; }
    var poll = setInterval(function(){
      if (G.ren) { clearInterval(poll); cb(); }
    }, 50);
  }

  whenReady(function(){

    /* ========== RENDERER OPTIMIZATION ========== */
    G.ren.setPixelRatio(1);
    var scale = 0.78;
    var w = Math.floor(innerWidth * scale);
    var h = Math.floor(innerHeight * scale);
    G.ren.setSize(w, h, false);
    G.ren.domElement.style.width = '100%';
    G.ren.domElement.style.height = '100%';
    if (G.calibrateViewport) G.calibrateViewport();

    // Disable antialias-like expensive features
    if (G.ren.shadowMap) {
      [G.sceneBed, G.sceneTown, G.sceneBattle, G.sceneStore, G.sceneEnd].forEach(function(sc){
        if (!sc) return;
        sc.traverse(function(obj){
          if (obj.isLight && obj.shadow && obj.shadow.mapSize) {
            obj.shadow.mapSize.set(512, 512);
            if (obj.shadow.map) { obj.shadow.map.dispose(); obj.shadow.map = null; }
          }
        });
      });
    }

    // Preserve dark atmospheric fog density defined in scenes_town.js
    if (G.sceneTown && G.sceneTown.fog && G.sceneTown.userData && G.sceneTown.userData.baseFogDensity) {
      G.sceneTown.fog.density = G.sceneTown.userData.baseFogDensity;
    }

    // Disable film grain (expensive on mobile GPU)
    var grain = document.getElementById('film-grain');
    if (grain) grain.style.display = 'none';

    // Setup all mobile controls
    setupJoystick();
    setupTouchLook();
    setupActionButtons();
    setupHintOverlay();
    setupContextHint();
    setupMobileTextOverrides();

    // Override resize & orientationchange to maintain lower resolution and calibrate frustum
    function handleMobileResize(){
      if (G.ren) {
        var rw = Math.floor(innerWidth * scale);
        var rh = Math.floor(innerHeight * scale);
        G.ren.setSize(rw, rh, false);
        G.ren.domElement.style.width = '100%';
        G.ren.domElement.style.height = '100%';
      }
      if (G.calibrateViewport) G.calibrateViewport();
    }
    window.addEventListener('resize', handleMobileResize);
    window.addEventListener('orientationchange', function(){ setTimeout(handleMobileResize, 120); });
  });

  /* ========== VIRTUAL JOYSTICK ========== */
  var joyOuter, joyInner, joyActive = false, joyTouchId = null;
  var joyX = 0, joyY = 0;
  var joyRadius = 50;
  var joyCenterX = 0, joyCenterY = 0;

  function setupJoystick(){
    joyOuter = document.createElement('div');
    joyOuter.id = 'mobile-joystick';
    joyOuter.innerHTML = '<div id="mobile-joystick-inner"></div>';
    document.getElementById('game-container').appendChild(joyOuter);
    joyInner = document.getElementById('mobile-joystick-inner');

    joyOuter.addEventListener('touchstart', onJoyStart, {passive: false});
    document.addEventListener('touchmove', onJoyMove, {passive: false});
    document.addEventListener('touchend', onJoyEnd, {passive: false});
    document.addEventListener('touchcancel', onJoyEnd, {passive: false});

    // Feed joystick state into engine keys every frame
    function feedKeys(){
      if (!joyActive) { requestAnimationFrame(feedKeys); return; }
      var dz = 0.15;
      G.keys['w'] = joyY < -dz;
      G.keys['s'] = joyY > dz;
      G.keys['a'] = joyX < -dz;
      G.keys['d'] = joyX > dz;
      requestAnimationFrame(feedKeys);
    }
    feedKeys();
  }

  function onJoyStart(e){
    e.preventDefault();
    e.stopPropagation();
    if (joyActive) return;
    var t = e.changedTouches[0];
    joyActive = true;
    joyTouchId = t.identifier;
    var rect = joyOuter.getBoundingClientRect();
    joyCenterX = rect.left + rect.width / 2;
    joyCenterY = rect.top + rect.height / 2;
    joyRadius = rect.width / 2 - 15;
    updateJoyPos(t.clientX, t.clientY);
    try { G.unlockAudio(); } catch(ex){}
  }

  function onJoyMove(e){
    if (!joyActive) return;
    for (var i = 0; i < e.changedTouches.length; i++){
      if (e.changedTouches[i].identifier === joyTouchId){
        e.preventDefault();
        updateJoyPos(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
        return;
      }
    }
  }

  function onJoyEnd(e){
    for (var i = 0; i < e.changedTouches.length; i++){
      if (e.changedTouches[i].identifier === joyTouchId){
        joyActive = false;
        joyTouchId = null;
        joyX = 0; joyY = 0;
        joyInner.style.transform = 'translate(-50%, -50%)';
        G.keys['w'] = false; G.keys['s'] = false;
        G.keys['a'] = false; G.keys['d'] = false;
        return;
      }
    }
  }

  function updateJoyPos(tx, ty){
    var dx = tx - joyCenterX;
    var dy = ty - joyCenterY;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > joyRadius) {
      dx = (dx / dist) * joyRadius;
      dy = (dy / dist) * joyRadius;
    }
    joyX = dx / joyRadius;
    joyY = dy / joyRadius;
    joyInner.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
  }

  /* ========== FULL-SCREEN TOUCH LOOK ========== */
  var lookTouchId = null, lookLastX = 0, lookLastY = 0;
  var LOOK_SENS = 0.004;

  function setupTouchLook(){
    var el = document.getElementById('game-container');

    el.addEventListener('touchstart', function(e){
      for (var i = 0; i < e.changedTouches.length; i++){
        var t = e.changedTouches[i];
        if (t.identifier === joyTouchId) continue;
        if (lookTouchId !== null) continue;
        if (isTouchOnUI(t)) continue;
        lookTouchId = t.identifier;
        lookLastX = t.clientX;
        lookLastY = t.clientY;
        try { G.unlockAudio(); } catch(ex){}
      }
    }, {passive: true});

    el.addEventListener('touchmove', function(e){
      for (var i = 0; i < e.changedTouches.length; i++){
        var t = e.changedTouches[i];
        if (t.identifier !== lookTouchId) continue;
        var ddx = t.clientX - lookLastX;
        var ddy = t.clientY - lookLastY;
        G.yaw -= ddx * LOOK_SENS;
        G.pitch -= ddy * LOOK_SENS;
        G.pitch = Math.max(-1.2, Math.min(1, G.pitch));
        lookLastX = t.clientX;
        lookLastY = t.clientY;
      }
    }, {passive: true});

    el.addEventListener('touchend', releaseLook, {passive: true});
    el.addEventListener('touchcancel', releaseLook, {passive: true});
  }

  function releaseLook(e){
    for (var i = 0; i < e.changedTouches.length; i++){
      if (e.changedTouches[i].identifier === lookTouchId){
        lookTouchId = null;
      }
    }
  }

  function isTouchOnUI(touch){
    var el = document.elementFromPoint(touch.clientX, touch.clientY);
    if (!el) return false;
    return !!(
      el.closest('#mobile-joystick') ||
      el.closest('#mobile-action-buttons') ||
      el.closest('.mob-btn') ||
      el.closest('#battle-choices') ||
      el.closest('#battle-tactics') ||
      el.closest('#store-menu') ||
      el.closest('#dodge-ui') ||
      el.closest('#lore-ui') ||
      el.closest('#npc-ui') ||
      el.closest('#btn-npc-close') ||
      el.closest('#ending-choice-ui') ||
      el.closest('#note-dismiss') ||
      el.closest('#btn-pickup') ||
      el.closest('#btn-continue-coin') ||
      el.closest('#btn-continue-map') ||
      el.closest('#btn-continue-instinct') ||
      el.closest('#coin-pickup-ui') ||
      el.closest('#coin-acquired-ui') ||
      el.closest('#map-acquired-ui') ||
      el.closest('#coin-instinct-ui') ||
      el.closest('#map-ui')
    );
  }

  /* ========== MOBILE ACTION BUTTONS ========== */
  var btnInteract, btnBack, btnMap, btnFlee, btnGasera, btnLore;

  function setupActionButtons(){
    var container = document.createElement('div');
    container.id = 'mobile-action-buttons';
    container.innerHTML =
      '<button id="mob-btn-interact" class="mob-btn mob-btn-interact" aria-label="Interact">✕</button>' +
      '<button id="mob-btn-back" class="mob-btn mob-btn-back" aria-label="Back">◀</button>' +
      '<button id="mob-btn-map" class="mob-btn mob-btn-map hidden" aria-label="Map">🗺</button>' +
      '<button id="mob-btn-lore" class="mob-btn mob-btn-lore hidden" aria-label="Journal">📜</button>' +
      '<button id="mob-btn-gasera" class="mob-btn mob-btn-gasera hidden" aria-label="Raise Gasera">🏮</button>' +
      '<button id="mob-btn-flee" class="mob-btn mob-btn-flee hidden" aria-label="Flee">RUN</button>';
    document.getElementById('game-container').appendChild(container);

    btnInteract = document.getElementById('mob-btn-interact');
    btnBack = document.getElementById('mob-btn-back');
    btnMap = document.getElementById('mob-btn-map');
    btnLore = document.getElementById('mob-btn-lore');
    btnGasera = document.getElementById('mob-btn-gasera');
    btnFlee = document.getElementById('mob-btn-flee');

    // Custom wire for interact because its key changes
    btnInteract.addEventListener('touchstart', function(e){
      e.preventDefault(); e.stopPropagation();
      if (G.waitingForCoin) {
        fireKey(' ');
      } else {
        fireKey('x');
      }
    }, {passive: false});

    wire(btnBack, 'Escape');
    wire(btnMap, 'm');
    wire(btnLore, 'j');
    wire(btnGasera, 'f');
    wire(btnFlee, 'Escape');

    // Tailor minimum touch heights per button category so battle tactics and store grid stay compact
    document.querySelectorAll('.choice-btn').forEach(function(b){ b.style.minHeight = '46px'; b.style.touchAction = 'manipulation'; });
    document.querySelectorAll('.tactic-btn').forEach(function(b){ b.style.minHeight = '32px'; b.style.touchAction = 'manipulation'; });
    document.querySelectorAll('.store-btn').forEach(function(b){ b.style.minHeight = '40px'; b.style.touchAction = 'manipulation'; });
    document.querySelectorAll('#note-dismiss, #btn-pickup, #btn-continue-coin, #btn-continue-map, #btn-continue-instinct, #btn-close-lore').forEach(function(b){
      b.style.minHeight = '44px';
      b.style.touchAction = 'manipulation';
    });

    // Poll button visibility
    setInterval(updateButtons, 150);
  }

  function wire(btn, key){
    btn.addEventListener('touchstart', function(e){
      e.preventDefault(); e.stopPropagation();
      fireKey(key);
    }, {passive: false});
  }

  function fireKey(key){
    var opts = {key: key, bubbles: true, cancelable: true};
    if (key === ' ') opts.code = 'Space';
    window.dispatchEvent(new KeyboardEvent('keydown', opts));
    setTimeout(function(){
      window.dispatchEvent(new KeyboardEvent('keyup', opts));
    }, 80);
  }

  function updateButtons(){
    if (!btnInteract) return;
    var S = G.S, st = G.state;

    // Interact: near table, near door, near building, table interactions, coin/map acquire overlays
    var coinPickup = G.coinPickupUI && G.coinPickupUI() && !G.coinPickupUI().classList.contains('hidden');
    var coinAcq = G.coinAcquiredUI && G.coinAcquiredUI() && !G.coinAcquiredUI().classList.contains('hidden');
    var mapAcq = G.mapAcquiredUI && G.mapAcquiredUI() && !G.mapAcquiredUI().classList.contains('hidden');
    var instNote = document.getElementById('coin-instinct-ui');
    var instOpen = instNote && !instNote.classList.contains('hidden');
    var noteDismissEl = G.noteDismiss && G.noteDismiss();
    var noteOpen = noteDismissEl && !noteDismissEl.classList.contains('hidden');
    var showInteract = (
      st === S.BED_NEAR_T || st === S.BED_NEAR_D || st === S.TOWN_NEAR || st === S.LORE ||
      G._npcOpen || (st === S.TABLE && (noteOpen || coinPickup || coinAcq)) ||
      mapAcq || instOpen
    );

    // Also show interact if waiting for coin (Space key)
    if (G.waitingForCoin) showInteract = false; // use separate space logic
    
    btnInteract.classList.toggle('hidden', !showInteract);

    // Joystick visibility: only show when walking/near something
    var showJoy = (
      st === S.BED_WALK || st === S.BED_NEAR_T || st === S.BED_NEAR_D ||
      st === S.TOWN_WALK || st === S.TOWN_NEAR
    );
    var joyEl = document.getElementById('mobile-joystick');
    if (joyEl) joyEl.style.display = showJoy ? 'block' : 'none';

    // Back: table (ESC), map open, or journal open
    var mapEl = G.mapUI && G.mapUI();
    var mapOpen = mapEl && !mapEl.classList.contains('hidden');
    var showBack = (st === S.TABLE || mapOpen || st === S.LORE || !!G._npcOpen);
    btnBack.classList.toggle('hidden', !showBack);

    // Map, Lore Journal, Gasera Flare: town walk/near
    var showMap = G.hasMap && (st === S.TOWN_WALK || st === S.TOWN_NEAR);
    btnMap.classList.toggle('hidden', !showMap);
    if (btnLore) btnLore.classList.toggle('hidden', !(G.hasCoin && (st === S.TOWN_WALK || st === S.TOWN_NEAR || st === S.LORE)));
    if (btnGasera) {
      btnGasera.classList.toggle('hidden', !(G.hasLantern && (st === S.TOWN_WALK || st === S.TOWN_NEAR)));
      btnGasera.style.opacity = (G.lanternCooldown > 0 && G.lanternBoost <= 0) ? '0.45' : '1';
    }

    // Flee: battle (non-boss)
    var showFlee = (st === S.BATTLE && G.curMonster && !G.curMonster.isBoss && G.battleActive);
    btnFlee.classList.toggle('hidden', !showFlee);

    // For "waiting for coin" state, fire space via interact button label change
    if (G.waitingForCoin) {
      btnInteract.classList.remove('hidden');
      btnInteract.textContent = '⚡';
    } else {
      btnInteract.textContent = '✕';
    }

    // Update context hint
    updateContextHint(st, S);
  }

  /* ========== MOBILE HINT OVERLAY (Fix #2) ========== */
  var hintOverlay = null;
  var hintShown = false;

  function setupHintOverlay(){
    hintOverlay = document.createElement('div');
    hintOverlay.id = 'mobile-hint-overlay';
    hintOverlay.innerHTML =
      '<div class="hint-line">Drag screen to <span class="hint-icon">look around</span></div>' +
      '<div class="hint-line">Use <span class="hint-icon">joystick</span> to walk</div>' +
      '<div class="hint-line">Tap <span class="hint-icon">✕</span> near objects to interact</div>';
    document.getElementById('game-container').appendChild(hintOverlay);

    // Watch for the bedroom walk state to show the hint
    var hintPoll = setInterval(function(){
      if (G.state === G.S.BED_WALK && !hintShown && !G.trans) {
        hintShown = true;
        clearInterval(hintPoll);
        // Show hint
        hintOverlay.style.display = '';
        // Auto-fade after 5 seconds
        setTimeout(function(){
          hintOverlay.classList.add('fade-out');
          setTimeout(function(){
            hintOverlay.style.display = 'none';
          }, 1600);
        }, 5000);
      }
    }, 200);
  }

  /* ========== MOBILE CONTEXT HINT (Fix #2 continued) ========== */
  var contextHint = null;
  var lastContextMsg = '';

  function setupContextHint(){
    contextHint = document.createElement('div');
    contextHint.id = 'mobile-context-hint';
    document.getElementById('game-container').appendChild(contextHint);
  }

  function updateContextHint(st, S){
    if (!contextHint) return;
    var msg = '';

    if (st === S.BED_NEAR_T && !G.hasCoin) {
      msg = 'Tap ✕ to read note';
    } else if (st === S.BED_NEAR_D) {
      if (!G.hasCoin) {
        msg = 'Explore first';
      } else {
        msg = 'Entering town...';
      }
    } else if (st === S.TOWN_NEAR) {
      if (G.nearNpcId) msg = 'Tap ✕ to speak';
      else if (G.nearLoreId) msg = 'Tap ✕ to read page';
      else if (G.nearShrineId) msg = 'Tap ✕ to pray';
      else msg = 'Tap ✕ to enter';
    }

    if (msg !== lastContextMsg) {
      lastContextMsg = msg;
      if (msg) {
        contextHint.textContent = msg;
        contextHint.classList.add('visible');
      } else {
        contextHint.classList.remove('visible');
      }
    }
  }

  /* ========== MOBILE TEXT OVERRIDES (Fix #5) ========== */
  function setupMobileTextOverrides(){
    // Override the typeWrite function to replace keyboard shortcuts with touch cues
    var origTypeWrite = G.typeWrite;
    G.typeWrite = function(el, text, spd, cb){
      text = text.replace('[Press Space to take out the coin]', '[Tap ⚡ to take out the coin]');
      text = text.replace('Press Space', 'Tap ⚡');
      text = text.replace('press M', 'tap 🗺');
      text = text.replace('Press M', 'Tap 🗺');
      text = text.replace(/\[M\]/g, '[🗺]');
      text = text.replace(/\[F\]/g, '🏮');
      text = text.replace(/\[J\]/g, '📜');
      text = text.replace(/\[3\]/g, 'Blessed Salt');
      text = text.replace(/\[4\]/g, 'Tabako');
      return origTypeWrite.call(G, el, text, spd, cb);
    };

    var coinPs = document.querySelectorAll('#coin-acquired-ui p');
    if (coinPs && coinPs.length > 1) {
      coinPs[1].innerHTML = 'Follow the overhead wires to the Plaza and seek a survivor\'s lantern. Tap <span style="color:var(--gold);">🏮</span> to flare your Gasera and <span style="color:var(--gold);">📜</span> for your Talaarawan journal.';
    }

    // Map acquired UI text
    var mapAcqText = document.querySelector('#map-acquired-ui p');
    if (mapAcqText) {
      mapAcqText.innerHTML = 'You can now tap <span style="color:var(--gold);">🗺</span> to view the town map.';
    }

    // Map close hint (already hidden on mobile via .hint-sm, but fix text anyway)
    var mapCloseHint = document.querySelector('#map-ui .hint-sm');
    if (mapCloseHint) {
      mapCloseHint.innerHTML = 'Tap <span style="color:var(--gold);">◀</span> or <span style="color:var(--gold);">🗺</span> to close';
    }
  }

  /* ========== COIN RENDERER FIX (Fix #4) ========== */
  // Override the coin spin wrapper sizing after coin acquired screen shows
  var coinFixPoll = setInterval(function(){
    ['coin-spin-wrap', 'battle-coin-wrap'].forEach(function(id){
      var wrap = document.getElementById(id);
      if (!wrap) return;
      var canvas = wrap.querySelector('canvas');
      if (canvas) {
        // Resize the Three.js canvas to match the mobile container size
        var size = Math.min(wrap.clientWidth, wrap.clientHeight);
        if (size > 0 && size < 300) {
          canvas.style.width = size + 'px';
          canvas.style.height = size + 'px';
        }
      }
    });
  }, 500);

})();
