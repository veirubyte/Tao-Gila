/* ============================================================
   TAO-GILA — Horror Director & Jumpscare System
   Handles anticipation dips, monster lunges, zone signature scares,
   3D fog stalkers, lightning/thunder, and low-HP heartbeat.
   ============================================================ */
(function () {
  'use strict';

  var G = window.TG;
  if (!G) return;

  var lastWorldScareAt = 0;
  var lightningTimer = 18;
  var lightningPhase = 0;
  var heartbeatTimer = 0;
  var stalkerSpawnTimer = 8;
  var bedFlickerTimer = 0;
  var scareDimTimer = 0;
  var SITSIT_INTERVAL = 300; // 5 minutes between single sitsit calls
  var sitsitTimer = 300;
  var lastSitsitAt = 0;

  function triggerJumpscare(opts) {
    opts = opts || {};
    var now = Date.now();
    if (!opts.force && now - lastWorldScareAt < 18000) return false;
    if (!opts.force) lastWorldScareAt = now;

    var ov = G.jumpscareOv();
    var img = G.jumpscareImg();
    var claws = G.jumpscareClaws();
    var gc = document.getElementById('game-container');
    if (!ov || !img) return false;

    var type = opts.type || 'lunge';
    var dur = opts.duration || (type === 'lunge' ? 620 : 480);
    var delay = opts.skipAnticipation ? 0 : 180;

    if (delay > 0) scareDimTimer = 0.28;

    setTimeout(function () {
      var monId = opts.monsterId || 'tikbalang';
      if (!opts.monsterId && opts.img) {
        if (opts.img.indexOf('tiyanak') >= 0) monId = 'tiyanak';
        else if (opts.img.indexOf('manananggal') >= 0) monId = 'manananggal';
        else if (opts.img.indexOf('kapre') >= 0) monId = 'kapre';
        else if (opts.img.indexOf('diwata') >= 0) monId = 'diwata';
      }
      if (G.triggerJumpscare3D) G.triggerJumpscare3D(monId, type, dur);
      ov.classList.remove('hidden', 'type-lunge', 'type-peek', 'type-shadow');
      ov.classList.add('active', 'type-' + type);
      if (claws) claws.classList.toggle('hidden', type !== 'lunge');

      if (gc) {
        gc.classList.remove('screen-shake');
        void gc.offsetWidth;
        gc.classList.add('screen-shake');
      }
      if (G.vignetteEl()) G.vignetteEl().classList.add('scare-pulse');

      G.snd(opts.sound || 'jumpscare');

      setTimeout(function () {
        ov.classList.remove('active', 'type-lunge', 'type-peek', 'type-shadow');
        ov.classList.add('hidden');
        if (claws) claws.classList.add('hidden');
        if (G.vignetteEl()) G.vignetteEl().classList.remove('scare-pulse');
        if (G.stopJumpscare3D) G.stopJumpscare3D();
      }, dur);
    }, delay);

    return true;
  }

  function triggerLightning() {
    if (G.curScene !== G.sceneTown) return;
    lightningPhase = 0.36; // drives double flash in update()
    setTimeout(function () {
      if (G.curScene === G.sceneTown) G.snd('thunder');
    }, 550);
  }

  function spawnStalkerNearPlayer() {
    var sc = G.sceneTown;
    if (!sc || !sc.userData || !sc.userData.stalkers || !G.cam) return;
    var pool = sc.userData.stalkers;
    var free = null;
    for (var i = 0; i < pool.length; i++) {
      if (!pool[i].visible) { free = pool[i]; break; }
    }
    if (!free) return;

    // Place 17-24m away off to the flank of camera forward vector
    var fwd = new THREE.Vector3();
    G.cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    var sideAngle = (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.7);
    var dir = fwd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), sideAngle);
    var dist = 17 + Math.random() * 7;
    var sx = Math.max(-65, Math.min(65, G.cam.position.x + dir.x * dist));
    var sz = Math.max(-146, Math.min(22, G.cam.position.z + dir.z * dist));

    free.position.set(sx, 0, sz);
    free.scale.set(1, 1, 1);
    free.userData.life = 9 + Math.random() * 5;
    free.userData.gazeTime = 0;
    free.userData.dissolving = false;
    free.visible = true;
  }

  function updateStalkers(dt) {
    var sc = G.sceneTown;
    if (!sc || !sc.userData || !sc.userData.stalkers || !G.cam) return;
    var pool = sc.userData.stalkers;
    var camDir = new THREE.Vector3();
    G.cam.getWorldDirection(camDir); camDir.y = 0; camDir.normalize();

    for (var i = 0; i < pool.length; i++) {
      var st = pool[i];
      if (!st.visible) continue;

      // Always face player horizontally
      st.lookAt(G.cam.position.x, st.position.y + 1.2, G.cam.position.z);

      if (st.userData.dissolving) {
        st.scale.multiplyScalar(0.88);
        st.position.y += dt * 0.8;
        if (st.scale.x < 0.08) st.visible = false;
        continue;
      }

      st.userData.life -= dt;
      var toSt = new THREE.Vector3(st.position.x - G.cam.position.x, 0, st.position.z - G.cam.position.z);
      var dist = toSt.length();
      var dot = dist > 0.01 ? toSt.normalize().dot(camDir) : 0;

      // Looking straight at it or flaring Gasera dissolves it dramatically
      if (dot > 0.90) st.userData.gazeTime += dt;
      else st.userData.gazeTime = Math.max(0, st.userData.gazeTime - dt * 0.5);

      if (G.lanternBoost > 0 && dist < 28 && dot > 0.75) {
        st.userData.dissolving = true;
        G.snd('paper');
      } else if (st.userData.gazeTime > 0.65 || dist < 8.5 || st.userData.life <= 0) {
        st.userData.dissolving = true;
        if (dist < 14) G.snd('glitch');
      }
    }
  }

  function checkZoneScares() {
    if (G.curScene !== G.sceneTown || !G.cam || G.trans) return;
    var px = G.cam.position.x, pz = G.cam.position.z;
    var st = G.scaresTriggered;

    function distToBldg(id) {
      for (var i = 0; i < G.BLDGS.length; i++) {
        if (G.BLDGS[i].id === id) {
          var dx = px - G.BLDGS[i].x, dz = pz - G.BLDGS[i].z;
          return Math.sqrt(dx * dx + dz * dz);
        }
      }
      return 999;
    }

    // 1. Tiyanak crying lure & peek scare near Abandoned Barrio School
    if (G.monstersDefeated.indexOf('tiyanak') < 0) {
      var dSch = distToBldg('tiyanak');
      if (dSch < 24 && !st.tiyanakCry) {
        st.tiyanakCry = true;
        G.snd('baby_cry');
      }
      if (dSch < 12 && !st.tiyanakPeek) {
        st.tiyanakPeek = true;
        triggerJumpscare({ img: 'assets/monsters/tiyanak.png', type: 'peek', duration: 480, sound: 'jumpscare' });
      }
    }

    // 2. Manananggal wing sweeps & rooftop launch near Lumang Kapilya
    if (G.monstersDefeated.indexOf('manananggal') < 0) {
      var dChap = distToBldg('manananggal');
      if (dChap < 16 && !st.manananggalWing) {
        st.manananggalWing = true;
        G.snd('enter_manananggal');
        scareDimTimer = 0.7;
        var ovM = G.sceneTown && G.sceneTown.userData && G.sceneTown.userData.overworldMonsters && G.sceneTown.userData.overworldMonsters.manananggal;
        if (ovM) ovM.userData.launched = true;
        triggerLightning();
      }
    }

    // 3. Tikbalang hoof-steps & flash near Mang Teban
    if (G.monstersDefeated.indexOf('tikbalang') < 0) {
      var dTik = distToBldg('tikbalang');
      if (dTik < 17 && !st.tikbalangSteps) {
        st.tikbalangSteps = true;
        G.snd('step');
        setTimeout(function () { G.snd('step'); }, 150);
        setTimeout(function () { G.snd('step'); }, 300);
        setTimeout(function () { G.snd('enter_tikbalang'); }, 450);
        triggerLightning();
      }
    }

    // 4. Kapre rumble & Balete eyes near Fisherman's Shack
    if (G.monstersDefeated.indexOf('kapre') < 0) {
      var dKap = distToBldg('kapre');
      if (dKap < 18 && !st.kapreRumble) {
        st.kapreRumble = true;
        G.snd('enter_kapre');
        if (G.sceneTown.userData.baleteEyes) {
          G.sceneTown.userData.baleteEyes.visible = true;
          setTimeout(function () {
            if (G.sceneTown && G.sceneTown.userData.baleteEyes) {
              G.sceneTown.userData.baleteEyes.visible = false;
            }
          }, 3500);
        }
      }
    }
  }

  function update(dt) {
    dt = Math.min(dt || 0.016, 0.1);
    var S = G.S;

    if (scareDimTimer > 0) scareDimTimer = Math.max(0, scareDimTimer - dt);

    // Low-HP heartbeat & crimson vignette pulse
    var vig = G.vignetteEl();
    if (G.playerHP > 0 && G.playerHP <= 3 && (G.state === S.TOWN_WALK || G.state === S.TOWN_NEAR || G.state === S.BATTLE || G.state === S.BED_WALK)) {
      if (vig) vig.classList.add('low-hp');
      heartbeatTimer -= dt;
      if (heartbeatTimer <= 0) {
        heartbeatTimer = 1.35;
        G.snd('heartbeat');
      }
    } else {
      if (vig) vig.classList.remove('low-hp');
      heartbeatTimer = 0;
    }

    // Bedroom post-coin door scare
    if (G.curScene === G.sceneBed && G.hasCoin && !G.scaresTriggered.bedDoor && G.state === S.BED_WALK && !G.trans) {
      if (G.cam && G.cam.position.z < -1.6) {
        G.scaresTriggered.bedDoor = true;
        bedFlickerTimer = 0.9;
        if (G.sceneBed.userData.scareFigure) G.sceneBed.userData.scareFigure.visible = true;
        triggerJumpscare({
          img: 'assets/monsters/tikbalang.png',
          type: 'peek',
          duration: 500,
          sound: 'jumpscare',
          force: true
        });
        setTimeout(function () {
          if (G.sceneBed && G.sceneBed.userData.scareFigure) {
            G.sceneBed.userData.scareFigure.visible = false;
          }
        }, 1800);
      }
    }
    if (bedFlickerTimer > 0) bedFlickerTimer = Math.max(0, bedFlickerTimer - dt);

    // Outdoor Town horror director
    if (G.curScene === G.sceneTown && (G.state === S.TOWN_WALK || G.state === S.TOWN_NEAR)) {
      // Sitsit (whistle): one single call every 5 minutes
      if (G.sitsitAllowed) {
        sitsitTimer -= dt;
        if (sitsitTimer <= 0) {
          sitsitTimer = SITSIT_INTERVAL;
          if (Date.now() - lastSitsitAt >= 295000) {
            lastSitsitAt = Date.now();
            if (G.playSingleSitsit) G.playSingleSitsit();
          }
        }
      }

      // Lightning & Thunder
      lightningTimer -= dt;
      if (lightningTimer <= 0) {
        lightningTimer = 26 + Math.random() * 22;
        triggerLightning();
      }

      if (lightningPhase > 0) {
        lightningPhase = Math.max(0, lightningPhase - dt);
        var ud = G.sceneTown.userData;
        var flashOn = (lightningPhase > 0.27) || (lightningPhase > 0.06 && lightningPhase < 0.20);
        var restMoon = typeof ud.baseMoonIntensity === 'number' ? ud.baseMoonIntensity : (G.isMobile ? 0.048 : 0.030);
        var restBg = typeof ud.baseBgHex === 'number' ? ud.baseBgHex : 0x000102;
        if (ud.moonLight) ud.moonLight.intensity = flashOn ? 2.4 : restMoon;
        if (G.sceneTown.background) G.sceneTown.background.setHex(flashOn ? 0x162232 : restBg);
        if (G.sceneTown.fog && G.sceneTown.fog.color) G.sceneTown.fog.color.setHex(flashOn ? 0x0d1520 : restBg);
      }

      // 3D Fog Stalkers
      stalkerSpawnTimer -= dt;
      if (stalkerSpawnTimer <= 0) {
        stalkerSpawnTimer = 11 + Math.random() * 10;
        spawnStalkerNearPlayer();
      }
      updateStalkers(dt);

      // Zone Signature Scares
      checkZoneScares();
    }
  }

  G.horror = {
    triggerJumpscare: triggerJumpscare,
    triggerLightning: triggerLightning,
    update: update,
    getSitsitState: function () { return { timer: sitsitTimer, interval: SITSIT_INTERVAL }; },
    getDimMultiplier: function () {
      if (scareDimTimer > 0) return 0.15;
      if (bedFlickerTimer > 0) return (Math.sin(bedFlickerTimer * 45) > 0 ? 0.15 : 1.0);
      return 1.0;
    }
  };
})();
