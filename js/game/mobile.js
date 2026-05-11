/* mobile.js — Mobile Controls & Optimization (loaded after game_logic.js)
   Only activates when G.isMobile is true. Desktop is completely unaffected. */
(function(){
  var G = window.TG;
  if (!G || !G.isMobile) return;

  /* ========== BODY CLASS ========== */
  document.body.classList.add('is-mobile');

  /* ========== RENDERER OPTIMIZATION ========== */
  // Applied after initGame creates the renderer — we hook DOMContentLoaded
  var origInit = G.initGame;
  G.initGame = function(){
    origInit.call(this);
    // Lower resolution on mobile
    if (G.ren) {
      G.ren.setPixelRatio(1);
      var w = Math.floor(innerWidth * 0.7);
      var h = Math.floor(innerHeight * 0.7);
      G.ren.setSize(w, h, false);
      G.ren.domElement.style.width = '100%';
      G.ren.domElement.style.height = '100%';
      // Reduce shadow maps
      if (G.ren.shadowMap) {
        G.ren.shadowMap.enabled = true;
        // Traverse all scenes to lower shadow map size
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
    }
    // Reduce fog density slightly for perf
    if (G.sceneTown && G.sceneTown.fog) G.sceneTown.fog.density = 0.07;

    // Disable film grain on mobile (GPU expensive)
    var grain = document.getElementById('film-grain');
    if (grain) grain.style.display = 'none';

    // Setup mobile controls after renderer is ready
    setupJoystick();
    setupTouchLook();
    setupActionButtons();
    updateActionButtonVisibility();
  };

  /* ========== VIRTUAL JOYSTICK ========== */
  var joyOuter, joyInner, joyActive = false, joyTouchId = null;
  var joyX = 0, joyY = 0; // Normalized -1 to 1
  var joyRadius = 50;
  var joyCenterX = 0, joyCenterY = 0;

  function setupJoystick(){
    // Create joystick DOM
    joyOuter = document.createElement('div');
    joyOuter.id = 'mobile-joystick';
    joyOuter.innerHTML = '<div id="mobile-joystick-inner"></div>';
    document.getElementById('game-container').appendChild(joyOuter);
    joyInner = document.getElementById('mobile-joystick-inner');

    joyOuter.addEventListener('touchstart', onJoyStart, {passive: false});
    document.addEventListener('touchmove', onJoyMove, {passive: false});
    document.addEventListener('touchend', onJoyEnd, {passive: false});
    document.addEventListener('touchcancel', onJoyEnd, {passive: false});

    // Continuously feed joystick into movement keys
    setInterval(function(){
      var deadzone = 0.15;
      G.keys['w'] = joyY < -deadzone;
      G.keys['s'] = joyY > deadzone;
      G.keys['a'] = joyX < -deadzone;
      G.keys['d'] = joyX > deadzone;
      G.keys['W'] = false; G.keys['S'] = false; G.keys['A'] = false; G.keys['D'] = false;
      G.keys['ArrowUp'] = false; G.keys['ArrowDown'] = false;
      G.keys['ArrowLeft'] = false; G.keys['ArrowRight'] = false;
    }, 16);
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
    joyRadius = rect.width / 2 - 15; // inner radius
    updateJoyPosition(t.clientX, t.clientY);
    G.unlockAudio();
  }

  function onJoyMove(e){
    if (!joyActive) return;
    for (var i = 0; i < e.changedTouches.length; i++){
      if (e.changedTouches[i].identifier === joyTouchId){
        e.preventDefault();
        updateJoyPosition(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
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
        // Clear keys
        G.keys['w'] = false; G.keys['s'] = false;
        G.keys['a'] = false; G.keys['d'] = false;
        return;
      }
    }
  }

  function updateJoyPosition(tx, ty){
    var dx = tx - joyCenterX;
    var dy = ty - joyCenterY;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > joyRadius) {
      dx = (dx / dist) * joyRadius;
      dy = (dy / dist) * joyRadius;
      dist = joyRadius;
    }
    joyX = dx / joyRadius;
    joyY = dy / joyRadius;
    joyInner.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
  }

  /* ========== FULL-SCREEN TOUCH LOOK ========== */
  var lookTouchId = null, lookLastX = 0, lookLastY = 0;
  var LOOK_SENS = 0.004;

  function setupTouchLook(){
    var canvas = G.ren ? G.ren.domElement : null;
    if (!canvas) return;

    canvas.addEventListener('touchstart', function(e){
      // Don't capture if touch is on joystick zone or buttons
      for (var i = 0; i < e.changedTouches.length; i++){
        var t = e.changedTouches[i];
        if (isTouchOnUI(t)) continue;
        if (t.identifier === joyTouchId) continue;
        if (lookTouchId !== null) continue;
        lookTouchId = t.identifier;
        lookLastX = t.clientX;
        lookLastY = t.clientY;
        G.unlockAudio();
      }
    }, {passive: true});

    canvas.addEventListener('touchmove', function(e){
      for (var i = 0; i < e.changedTouches.length; i++){
        var t = e.changedTouches[i];
        if (t.identifier !== lookTouchId) continue;
        var dx = t.clientX - lookLastX;
        var dy = t.clientY - lookLastY;
        G.yaw -= dx * LOOK_SENS;
        G.pitch -= dy * LOOK_SENS;
        G.pitch = Math.max(-1.2, Math.min(1, G.pitch));
        lookLastX = t.clientX;
        lookLastY = t.clientY;
      }
    }, {passive: true});

    canvas.addEventListener('touchend', function(e){
      for (var i = 0; i < e.changedTouches.length; i++){
        if (e.changedTouches[i].identifier === lookTouchId){
          lookTouchId = null;
        }
      }
    }, {passive: true});
    canvas.addEventListener('touchcancel', function(e){
      for (var i = 0; i < e.changedTouches.length; i++){
        if (e.changedTouches[i].identifier === lookTouchId){
          lookTouchId = null;
        }
      }
    }, {passive: true});
  }

  function isTouchOnUI(touch){
    var el = document.elementFromPoint(touch.clientX, touch.clientY);
    if (!el) return false;
    // Check if touch is on any mobile control or UI overlay
    if (el.closest('#mobile-joystick')) return true;
    if (el.closest('#mobile-action-buttons')) return true;
    if (el.closest('#battle-choices')) return true;
    if (el.closest('#store-menu')) return true;
    if (el.closest('#dodge-ui')) return true;
    if (el.closest('#note-dismiss')) return true;
    if (el.closest('#coin-pickup-ui')) return true;
    if (el.closest('#coin-acquired-ui')) return true;
    if (el.closest('#map-acquired-ui')) return true;
    if (el.closest('#coin-instinct-ui')) return true;
    if (el.closest('#map-ui')) return true;
    return false;
  }

  /* ========== MOBILE ACTION BUTTONS ========== */
  var btnInteract, btnBack, btnMap, btnSpace, btnFlee;
  var btnContainer;

  function setupActionButtons(){
    btnContainer = document.createElement('div');
    btnContainer.id = 'mobile-action-buttons';
    btnContainer.innerHTML =
      '<button id="mob-btn-interact" class="mob-btn mob-btn-interact">✕</button>' +
      '<button id="mob-btn-back" class="mob-btn mob-btn-back">◀</button>' +
      '<button id="mob-btn-map" class="mob-btn mob-btn-map hidden">🗺</button>' +
      '<button id="mob-btn-space" class="mob-btn mob-btn-space hidden">⚡</button>' +
      '<button id="mob-btn-flee" class="mob-btn mob-btn-flee hidden">RUN</button>';
    document.getElementById('game-container').appendChild(btnContainer);

    btnInteract = document.getElementById('mob-btn-interact');
    btnBack = document.getElementById('mob-btn-back');
    btnMap = document.getElementById('mob-btn-map');
    btnSpace = document.getElementById('mob-btn-space');
    btnFlee = document.getElementById('mob-btn-flee');

    // Interact button (X key)
    btnInteract.addEventListener('touchstart', function(e){
      e.preventDefault(); e.stopPropagation();
      simulateKey('x');
    }, {passive: false});

    // Back button (ESC key)
    btnBack.addEventListener('touchstart', function(e){
      e.preventDefault(); e.stopPropagation();
      simulateKey('Escape');
    }, {passive: false});

    // Map button (M key)
    btnMap.addEventListener('touchstart', function(e){
      e.preventDefault(); e.stopPropagation();
      simulateKey('m');
    }, {passive: false});

    // Space button (first battle)
    btnSpace.addEventListener('touchstart', function(e){
      e.preventDefault(); e.stopPropagation();
      simulateKeyCode('Space');
    }, {passive: false});

    // Flee button (ESC in battle)
    btnFlee.addEventListener('touchstart', function(e){
      e.preventDefault(); e.stopPropagation();
      simulateKey('Escape');
    }, {passive: false});

    // Poll for visibility updates
    setInterval(updateActionButtonVisibility, 200);
  }

  function simulateKey(key){
    var ev = new KeyboardEvent('keydown', {key: key, bubbles: true});
    window.dispatchEvent(ev);
    setTimeout(function(){
      var evUp = new KeyboardEvent('keyup', {key: key, bubbles: true});
      window.dispatchEvent(evUp);
    }, 100);
  }

  function simulateKeyCode(code){
    var ev = new KeyboardEvent('keydown', {code: code, key: ' ', bubbles: true});
    window.dispatchEvent(ev);
    setTimeout(function(){
      var evUp = new KeyboardEvent('keyup', {code: code, key: ' ', bubbles: true});
      window.dispatchEvent(evUp);
    }, 100);
  }

  function updateActionButtonVisibility(){
    if (!btnInteract) return;
    var S = G.S;
    var st = G.state;

    // Interact button: visible during walk/near states and table state
    var showInteract = (st === S.BED_NEAR_T || st === S.BED_NEAR_D || st === S.TOWN_NEAR || st === S.TABLE);
    btnInteract.classList.toggle('hidden', !showInteract);

    // Back button: visible during table and when map is open
    var mapOpen = G.mapUI && G.mapUI() && !G.mapUI().classList.contains('hidden');
    var showBack = (st === S.TABLE || mapOpen);
    btnBack.classList.toggle('hidden', !showBack);

    // Map button: visible in town when player has map
    var showMap = G.hasMap && (st === S.TOWN_WALK || st === S.TOWN_NEAR);
    btnMap.classList.toggle('hidden', !showMap);

    // Space button: visible during first battle coin prompt
    var showSpace = !!G.waitingForCoin;
    btnSpace.classList.toggle('hidden', !showSpace);

    // Flee button: visible in battle (non-boss)
    var showFlee = (st === S.BATTLE && G.curMonster && !G.curMonster.isBoss && G.battleActive);
    btnFlee.classList.toggle('hidden', !showFlee);
  }

  /* ========== RESIZE HANDLER ========== */
  window.addEventListener('resize', function(){
    if (G.ren) {
      var w = Math.floor(innerWidth * 0.7);
      var h = Math.floor(innerHeight * 0.7);
      G.ren.setSize(w, h, false);
      G.ren.domElement.style.width = '100%';
      G.ren.domElement.style.height = '100%';
    }
  });

})();
