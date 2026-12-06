/* ============================================================
   TAO-GILA ENGINE — Core (Config, State, Save, Audio, Procedural Textures, Data)
   ============================================================ */
(function () {
  'use strict';

  /* ---------- CONFIG ---------- */
  var EYE = 1.6, SPD = 0.044, MSENS = 0.003;
  var BOB_S = 10, BOB_A = 0.032, BOB_R = 0.01;
  var NEAR_TABLE = 3.5, NEAR_DOOR = 2.0, NEAR_BLDG = 3.2, NEAR_PROP = 2.8;
  var SAVE_KEY = 'taoGilaSave_v2';

  /* ---------- STATE ---------- */
  var S = {
    BED_WALK:0, BED_NEAR_T:1, BED_NEAR_D:2, ANIM:3, TABLE:4,
    TOWN_WALK:5, TOWN_NEAR:6, BATTLE:7, STORE:8, ENDING:9, DEAD:10,
    LORE:11, ENDING_CHOICE:12
  };
  var state = S.BED_WALK;
  var playerHP = 10, maxHP = 10, keysCollected = [], monstersDefeated = [];
  var storeUsed = false, freeHealUsed = false;
  var pilak = 2, saltCount = 0, tabakoCount = 0;
  var hasCharm = false, hasCoin = false, hasMap = false, hasLantern = false;
  var lanternBoost = 0, lanternCooldown = 0;
  var wagerActive = false, guaranteedFlip = false, calmActive = false;
  var loreFound = [], shrinesUsed = [], npcsTalked = [], scaresTriggered = {};
  var curMonster = null, monsterHP = 0, bossPhase2 = false;
  var dodgeActive = false, dodgeTimer = 0, dodgeMaxTimer = 8, dodgeSequence = [], dodgeTarget = [];
  var yaw = 0, pitch = 0, bobT = 0, walking = false;
  var keys = {}, drag = false, dx = 0, dy = 0;
  var camAnim = { on:false, t:0, sp:null, sy:0, spitch:0 };
  var trans = false, battleActive = false, turnCount = 0;
  var nearBldgId = null, nearLoreId = null, nearShrineId = null, nearNpcId = null;
  var TBL = new THREE.Vector3(0, 0, 0);
  var DOOR = new THREE.Vector3(0, EYE, -5.5);
  var WELL_POS = { x: 0, z: -25, r: 1.8 };
  var BALETE_POS = { x: 48, z: -104, r: 2.6 };

  /* ---------- THREE ---------- */
  var sceneBed, sceneTown, sceneBattle, sceneStore, sceneEnd;
  var curScene, cam, ren;
  var coinMesh = null, coinFlipping = false, coinVel = 0, coinAngle = 0, coinPhase = 0, coinResult = null, coinCB = null;

  /* ---------- DOM ---------- */
  var canvasW, walkUI, pSign, pX, pBldg, pBldgMsg;
  var hud, hudHP, hudKeys, hudCharm, keyCount, pilakCount, loreCount, hudGasera, hudCompass, compassTrack;
  var noteUI, notePaper, noteText, noteDismiss;
  var battleUI, monImg, monName, monHPel, batText, batChoices, batResult;
  var btnWager, btnUseSalt, btnUseTabako, saltQty, tabakoQty, monsterCurseBanner, battleTactics;
  var storeUI, storeText, storeMenu, btnHeal, btnCharm, btnLeave, btnSaltStore, btnTabakoStore, btnAskStore, btnClaimMap;
  var npcUI, npcNameLabel, npcText, btnNpcClose;
  var endUI, endTyped, credits, creditsCoin, endingChoiceUI, btnEndShatter, btnEndPocket, btnPlayAgain;
  var fadeOv, deathScreen, vignetteEl;
  var coinAcquiredUI, coinSpinWrap;
  var coinPickupUI, btnPickup, btnContinueCoin;
  var btnHeads, btnTails;
  var mapUI, mapAcquiredUI, btnContinueMap;
  var dodgeUI, dodgeTiles, dodgeTimerBar, dodgeTimerText;
  var storePortrait;
  var loreUI, loreTitle, loreDate, loreBody, loreList, btnCloseLore;
  var jumpscareOv, jumpscareImg, jumpscareClaws;

  function $(id) { return document.getElementById(id); }
  function cacheDom() {
    canvasW=$('canvas-wrap'); walkUI=$('walk-ui'); pSign=$('pixel-sign');
    pX=$('prompt-x'); pBldg=$('prompt-building');
    pBldgMsg = pBldg ? pBldg.querySelector('.building-msg') : null;
    hud=$('hud'); hudHP=$('hud-health'); hudKeys=$('hud-keys'); hudCharm=$('hud-charm'); keyCount=$('key-count');
    pilakCount=$('pilak-count'); loreCount=$('lore-count'); hudGasera=$('hud-gasera');
    hudCompass=$('hud-compass'); compassTrack=$('compass-track');
    noteUI=$('note-ui'); notePaper=$('note-paper'); noteText=$('note-text'); noteDismiss=$('note-dismiss');
    battleUI=$('battle-ui'); monImg=$('monster-img'); monName=$('monster-name'); monHPel=$('monster-hp');
    batText=$('battle-text'); batChoices=$('battle-choices'); batResult=$('battle-result');
    battleTactics=$('battle-tactics'); btnWager=$('btn-wager');
    btnUseSalt=$('btn-use-salt'); btnUseTabako=$('btn-use-tabako');
    saltQty=$('salt-qty'); tabakoQty=$('tabako-qty'); monsterCurseBanner=$('monster-curse-banner');
    storeUI=$('store-ui'); storeText=$('store-text'); storeMenu=$('store-menu');
    btnHeal=$('btn-heal'); btnCharm=$('btn-charm'); btnLeave=$('btn-leave');
    btnSaltStore=$('btn-salt-store'); btnTabakoStore=$('btn-tabako-store'); btnAskStore=$('btn-ask-store'); btnClaimMap=$('btn-claim-map');
    npcUI=$('npc-ui'); npcNameLabel=$('npc-name-label'); npcText=$('npc-text'); btnNpcClose=$('btn-npc-close');
    endUI=$('ending-ui'); endTyped=$('ending-typed'); credits=$('credits'); creditsCoin=$('credits-coin');
    endingChoiceUI=$('ending-choice-ui'); btnEndShatter=$('btn-end-shatter'); btnEndPocket=$('btn-end-pocket'); btnPlayAgain=$('btn-play-again');
    fadeOv=$('fade-overlay'); deathScreen=$('death-screen'); vignetteEl=$('vignette');
    coinAcquiredUI=$('coin-acquired-ui'); coinSpinWrap=$('coin-spin-wrap');
    coinPickupUI=$('coin-pickup-ui'); btnPickup=$('btn-pickup'); btnContinueCoin=$('btn-continue-coin');
    btnHeads=$('btn-heads'); btnTails=$('btn-tails');
    mapUI=$('map-ui'); mapAcquiredUI=$('map-acquired-ui'); btnContinueMap=$('btn-continue-map');
    dodgeUI=$('dodge-ui'); dodgeTiles=$('dodge-tiles'); dodgeTimerBar=$('dodge-timer-bar'); dodgeTimerText=$('dodge-timer-text');
    storePortrait=$('store-npc-portrait');
    loreUI=$('lore-ui'); loreTitle=$('lore-title'); loreDate=$('lore-date');
    loreBody=$('lore-body'); loreList=$('lore-list'); btnCloseLore=$('btn-close-lore');
    jumpscareOv=$('jumpscare-overlay'); jumpscareImg=$('jumpscare-img'); jumpscareClaws=$('jumpscare-claws');
  }

  /* ---------- SAVE / LOAD SYSTEM ---------- */
  function saveProgress() {
    try {
      var data = {
        playerHP: playerHP,
        pilak: pilak,
        keysCollected: keysCollected,
        monstersDefeated: monstersDefeated,
        freeHealUsed: freeHealUsed,
        hasCharm: hasCharm,
        hasCoin: hasCoin,
        hasMap: hasMap,
        hasLantern: hasLantern,
        saltCount: saltCount,
        tabakoCount: tabakoCount,
        loreFound: loreFound,
        shrinesUsed: shrinesUsed,
        npcsTalked: npcsTalked
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function loadProgress() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return false;
      if (typeof d.playerHP === 'number') playerHP = Math.max(1, Math.min(maxHP, d.playerHP));
      if (typeof d.pilak === 'number') pilak = Math.max(0, d.pilak);
      if (Array.isArray(d.keysCollected)) keysCollected = d.keysCollected.slice();
      if (Array.isArray(d.monstersDefeated)) monstersDefeated = d.monstersDefeated.slice();
      freeHealUsed = !!d.freeHealUsed;
      hasCharm = !!d.hasCharm;
      hasCoin = !!d.hasCoin;
      hasMap = !!d.hasMap;
      hasLantern = !!d.hasLantern;
      if (typeof d.saltCount === 'number') saltCount = d.saltCount;
      if (typeof d.tabakoCount === 'number') tabakoCount = d.tabakoCount;
      if (Array.isArray(d.loreFound)) loreFound = d.loreFound.slice();
      if (Array.isArray(d.shrinesUsed)) shrinesUsed = d.shrinesUsed.slice();
      if (Array.isArray(d.npcsTalked)) npcsTalked = d.npcsTalked.slice();
      return hasCoin;
    } catch (e) { return false; }
  }

  function clearProgress() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }

  /* ---------- AUDIO ---------- */
  var actx, ambGain, cricketTimer = null, townAmbOn = false;
  function ac() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); return actx; }
  function unlockAudio() { try { if (ac().state==='suspended') ac().resume(); } catch(e){} }

  function initAmbient() {
    var c = ac(); ambGain = c.createGain(); ambGain.gain.value = 0; ambGain.connect(c.destination);
    var buf = c.createBuffer(1, c.sampleRate*5, c.sampleRate);
    var d = buf.getChannelData(0); for (var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    var src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    var filt = c.createBiquadFilter(); filt.type='bandpass'; filt.frequency.value=520; filt.Q.value=3;
    var lfo = c.createOscillator(); lfo.frequency.value=0.25;
    var lg = c.createGain(); lg.gain.value=0.45; lfo.connect(lg.gain); lfo.start();
    src.connect(filt); filt.connect(lg); lg.connect(ambGain); src.start();
  }
  function setAmbient(vol) {
    if (!ambGain) initAmbient();
    if (ambGain) ambGain.gain.setTargetAtTime(vol, ac().currentTime, 1);
  }
  function setTownAmbience(on) {
    townAmbOn = !!on;
    if (on && !cricketTimer) {
      cricketTimer = setInterval(function(){
        if (!townAmbOn || state !== S.TOWN_WALK && state !== S.TOWN_NEAR) return;
        if (Math.random() > 0.7) return;
        try {
          // Quiet rural night rustle (no shrill whistle-like tones)
          var c = ac(); if (c.state === 'suspended') return;
          var now = c.currentTime;
          var nb = c.createBuffer(1, Math.floor(c.sampleRate*0.06), c.sampleRate);
          var nd = nb.getChannelData(0);
          for (var i = 0; i < nd.length; i++) nd[i] = Math.random()*2-1;
          var ns = c.createBufferSource(); ns.buffer = nb;
          var nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 2300 + Math.random()*400; nf.Q.value = 4.5;
          var ng = c.createGain();
          ng.gain.setValueAtTime(0.0001, now);
          ng.gain.linearRampToValueAtTime(0.004, now + 0.015);
          ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
          ns.connect(nf); nf.connect(ng); ng.connect(c.destination); ns.start(now);
        } catch(e){}
      }, 10500);
    }
  }

  function snd(type) {
    try {
      var c=ac(), g, o, s, b, d, f, now=c.currentTime;
      if (type==='step') {
        b=c.createBuffer(1,c.sampleRate*0.05,c.sampleRate); d=b.getChannelData(0);
        for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
        s=c.createBufferSource(); s.buffer=b; f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=600;
        g=c.createGain(); g.gain.setValueAtTime(0.06,now); g.gain.exponentialRampToValueAtTime(0.001,now+0.05);
        s.connect(f); f.connect(g); g.connect(c.destination); s.start(now);
      } else if (type==='click') {
        o=c.createOscillator(); o.frequency.value=600; o.type='sine';
        g=c.createGain(); g.gain.setValueAtTime(0.05,now); g.gain.exponentialRampToValueAtTime(0.001,now+0.05);
        o.connect(g); g.connect(c.destination); o.start(); o.stop(now+0.05);
      } else if (type==='flip') {
        for(var i=0;i<8;i++){o=c.createOscillator();o.type='sine';o.frequency.value=2000+Math.random()*3000;
        g=c.createGain();var t=now+i*0.12;g.gain.setValueAtTime(0.08,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.08);
        o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+0.08);}
      } else if (type==='correct') {
        [800,1200,1600].forEach(function(fr,i){o=c.createOscillator();o.type='sine';o.frequency.value=fr;
        g=c.createGain();var t=now+i*0.1;g.gain.setValueAtTime(0.15,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.2);
        o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+0.2);});
      } else if (type==='coin_beam') {
        [1760, 2640].forEach(function(fr, idx){
          o=c.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(fr, now);
          g=c.createGain(); g.gain.setValueAtTime(idx?0.09:0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now+0.48);
          o.connect(g); g.connect(c.destination); o.start(now); o.stop(now+0.5);
        });
        [440, 554.37, 659.25, 880].forEach(function(fr, idx){
          o=c.createOscillator(); o.type='triangle'; o.frequency.setValueAtTime(fr, now+idx*0.025);
          o.frequency.exponentialRampToValueAtTime(fr*1.04, now+0.55);
          g=c.createGain(); g.gain.setValueAtTime(0.001, now+idx*0.025);
          g.gain.linearRampToValueAtTime(0.11, now+idx*0.025+0.04);
          g.gain.exponentialRampToValueAtTime(0.001, now+0.62);
          o.connect(g); g.connect(c.destination); o.start(now+idx*0.025); o.stop(now+0.64);
        });
        b=c.createBuffer(1, c.sampleRate*0.38, c.sampleRate); d=b.getChannelData(0);
        for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
        s=c.createBufferSource(); s.buffer=b; f=c.createBiquadFilter(); f.type='bandpass';
        f.frequency.setValueAtTime(2800, now); f.frequency.exponentialRampToValueAtTime(750, now+0.36); f.Q.value=1.8;
        g=c.createGain(); g.gain.setValueAtTime(0.24, now); g.gain.exponentialRampToValueAtTime(0.001, now+0.38);
        s.connect(f); f.connect(g); g.connect(c.destination); s.start(now);
      } else if (type==='wrong') {
        o=c.createOscillator();o.type='square';o.frequency.setValueAtTime(400,now);o.frequency.exponentialRampToValueAtTime(100,now+0.3);
        g=c.createGain();g.gain.setValueAtTime(0.2,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.3);
        o.connect(g);g.connect(c.destination);o.start(now);o.stop(now+0.3);
      } else if (type==='glitch') {
        for(var i=0;i<4;i++){b=c.createBuffer(1,c.sampleRate*0.08,c.sampleRate);d=b.getChannelData(0);
        for(var j=0;j<d.length;j++)d[j]=Math.random()*2-1;s=c.createBufferSource();s.buffer=b;
        f=c.createBiquadFilter();f.type='highpass';f.frequency.value=2000;g=c.createGain();
        var t=now+i*0.06;g.gain.setValueAtTime(0.5,t);g.gain.exponentialRampToValueAtTime(0.01,t+0.05);
        s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);}
      } else if (type==='type') {
        o=c.createOscillator();o.type=Math.random()>0.5?'sawtooth':'square';
        o.frequency.setValueAtTime(800+Math.random()*1500,now);o.frequency.exponentialRampToValueAtTime(100,now+0.02);
        g=c.createGain();g.gain.setValueAtTime(0.035,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.02);
        o.connect(g);g.connect(c.destination);o.start(now);o.stop(now+0.02);
      } else if (type==='enter_store') {
        o=c.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(1200,now); o.frequency.exponentialRampToValueAtTime(800,now+0.5);
        g=c.createGain(); g.gain.setValueAtTime(0,now); g.gain.linearRampToValueAtTime(0.1,now+0.05); g.gain.exponentialRampToValueAtTime(0.001,now+1.5);
        o.connect(g); g.connect(c.destination); o.start(now); o.stop(now+1.5);
      } else if (type==='player_hit') {
        o=c.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(150,now); o.frequency.exponentialRampToValueAtTime(20,now+0.3);
        g=c.createGain(); g.gain.setValueAtTime(0.5,now); g.gain.exponentialRampToValueAtTime(0.01,now+0.3);
        o.connect(g); g.connect(c.destination); o.start(now); o.stop(now+0.3);
        b=c.createBuffer(1,c.sampleRate*0.2,c.sampleRate); d=b.getChannelData(0);
        for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
        s=c.createBufferSource(); s.buffer=b; f=c.createBiquadFilter(); f.type='lowpass';
        f.frequency.setValueAtTime(1000,now); f.frequency.exponentialRampToValueAtTime(100,now+0.2);
        var g2=c.createGain(); g2.gain.setValueAtTime(0.3,now); g2.gain.exponentialRampToValueAtTime(0.01,now+0.2);
        s.connect(f); f.connect(g2); g2.connect(c.destination); s.start(now);
      } else if (type==='jumpscare') {
        // Sub-bass slam
        var sub=c.createOscillator(); sub.type='sine';
        sub.frequency.setValueAtTime(140, now); sub.frequency.exponentialRampToValueAtTime(26, now+0.55);
        var subG=c.createGain(); subG.gain.setValueAtTime(0.7, now); subG.gain.exponentialRampToValueAtTime(0.001, now+0.6);
        sub.connect(subG); subG.connect(c.destination); sub.start(now); sub.stop(now+0.6);
        // Dissonant dual-sawtooth screech
        [620, 875].forEach(function(fr, idx){
          var scO=c.createOscillator(); scO.type='sawtooth';
          scO.frequency.setValueAtTime(fr, now); scO.frequency.exponentialRampToValueAtTime(fr*(idx?0.45:0.55), now+0.45);
          var fm=c.createOscillator(); fm.frequency.value=42;
          var fmG=c.createGain(); fmG.gain.value=120; fm.connect(fmG); fmG.connect(scO.frequency);
          var scG=c.createGain(); scG.gain.setValueAtTime(0.28, now); scG.gain.exponentialRampToValueAtTime(0.001, now+0.48);
          scO.connect(scG); scG.connect(c.destination);
          scO.start(now); fm.start(now); scO.stop(now+0.48); fm.stop(now+0.48);
        });
        // Harsh high-pass noise burst
        b=c.createBuffer(1,c.sampleRate*0.45,c.sampleRate); d=b.getChannelData(0);
        for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
        s=c.createBufferSource(); s.buffer=b; f=c.createBiquadFilter(); f.type='highpass'; f.frequency.value=900;
        g=c.createGain(); g.gain.setValueAtTime(0.55,now); g.gain.exponentialRampToValueAtTime(0.001,now+0.45);
        s.connect(f); f.connect(g); g.connect(c.destination); s.start(now);
      } else if (type==='heartbeat') {
        [0, 0.18].forEach(function(off, idx){
          o=c.createOscillator(); o.type='sine';
          var t=now+off;
          o.frequency.setValueAtTime(idx?48:58, t); o.frequency.exponentialRampToValueAtTime(28, t+0.14);
          g=c.createGain(); g.gain.setValueAtTime(idx?0.24:0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t+0.15);
          o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+0.16);
        });
      } else if (type==='thunder') {
        b=c.createBuffer(1,c.sampleRate*2.4,c.sampleRate); d=b.getChannelData(0);
        var last=0;
        for(var i=0;i<d.length;i++){ var w=Math.random()*2-1; last=(last+(0.04*w))/1.04; d[i]=last*4.5; }
        s=c.createBufferSource(); s.buffer=b;
        f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.setValueAtTime(850,now); f.frequency.exponentialRampToValueAtTime(110,now+2.2);
        g=c.createGain(); g.gain.setValueAtTime(0.55,now); g.gain.exponentialRampToValueAtTime(0.001,now+2.3);
        s.connect(f); f.connect(g); g.connect(c.destination); s.start(now);
      } else if (type==='baby_cry') {
        for(var q=0;q<2;q++){
          var t=now+q*0.42;
          o=c.createOscillator(); o.type='triangle';
          o.frequency.setValueAtTime(680,t); o.frequency.linearRampToValueAtTime(1140,t+0.12); o.frequency.exponentialRampToValueAtTime(590,t+0.36);
          f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=950; f.Q.value=4;
          g=c.createGain(); g.gain.setValueAtTime(0.001,t); g.gain.linearRampToValueAtTime(0.16,t+0.06); g.gain.exponentialRampToValueAtTime(0.001,t+0.38);
          o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t+0.39);
        }
      } else if (type==='lantern') {
        b=c.createBuffer(1,c.sampleRate*0.35,c.sampleRate); d=b.getChannelData(0);
        for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
        s=c.createBufferSource(); s.buffer=b; f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=750;
        g=c.createGain(); g.gain.setValueAtTime(0.18,now); g.gain.exponentialRampToValueAtTime(0.001,now+0.35);
        s.connect(f); f.connect(g); g.connect(c.destination); s.start(now);
        [528, 792].forEach(function(fr){
          o=c.createOscillator(); o.type='sine'; o.frequency.value=fr;
          var cg=c.createGain(); cg.gain.setValueAtTime(0.06,now); cg.gain.exponentialRampToValueAtTime(0.001,now+0.5);
          o.connect(cg); cg.connect(c.destination); o.start(now); o.stop(now+0.5);
        });
      } else if (type==='spark') {
        b=c.createBuffer(1,Math.floor(c.sampleRate*0.08),c.sampleRate); d=b.getChannelData(0);
        for(var i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(Math.random()>0.55?1:0.15);
        s=c.createBufferSource(); s.buffer=b; f=c.createBiquadFilter(); f.type='highpass'; f.frequency.value=1800;
        g=c.createGain(); g.gain.setValueAtTime(0.04,now); g.gain.exponentialRampToValueAtTime(0.001,now+0.08);
        s.connect(f); f.connect(g); g.connect(c.destination); s.start(now);
      } else if (type==='shrine') {
        [440, 660, 880].forEach(function(fr, idx){
          o=c.createOscillator(); o.type='sine'; o.frequency.value=fr;
          var t=now+idx*0.14;
          g=c.createGain(); g.gain.setValueAtTime(0.09,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.8);
          o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+0.85);
        });
      } else if (type==='paper') {
        b=c.createBuffer(1,c.sampleRate*0.14,c.sampleRate); d=b.getChannelData(0);
        for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
        s=c.createBufferSource(); s.buffer=b; f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=2200;
        g=c.createGain(); g.gain.setValueAtTime(0.08,now); g.gain.exponentialRampToValueAtTime(0.001,now+0.14);
        s.connect(f); f.connect(g); g.connect(c.destination); s.start(now);
      } else if (type==='enter_tikbalang') {
        o=c.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(800,now); o.frequency.exponentialRampToValueAtTime(300,now+1.5);
        var lfo=c.createOscillator(); lfo.type='sine'; lfo.frequency.value=12;
        var lfoG=c.createGain(); lfoG.gain.value=50; lfo.connect(lfoG); lfoG.connect(o.frequency);
        g=c.createGain(); g.gain.setValueAtTime(0,now); g.gain.linearRampToValueAtTime(0.2,now+0.1); g.gain.exponentialRampToValueAtTime(0.01,now+1.5);
        o.connect(g); g.connect(c.destination); o.start(now); lfo.start(now); o.stop(now+1.5); lfo.stop(now+1.5);
      } else if (type==='hit_tikbalang') {
        o=c.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(900,now); o.frequency.exponentialRampToValueAtTime(200,now+0.4);
        g=c.createGain(); g.gain.setValueAtTime(0.3,now); g.gain.exponentialRampToValueAtTime(0.01,now+0.4);
        o.connect(g); g.connect(c.destination); o.start(now); o.stop(now+0.4);
      } else if (type==='enter_manananggal') {
        for(var k=0;k<3;k++) {
          var t=now+k*0.3; b=c.createBuffer(1,c.sampleRate*0.2,c.sampleRate); d=b.getChannelData(0);
          for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
          s=c.createBufferSource(); s.buffer=b; f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=200;
          var gFlap=c.createGain(); gFlap.gain.setValueAtTime(0,t); gFlap.gain.linearRampToValueAtTime(0.5,t+0.05); gFlap.gain.exponentialRampToValueAtTime(0.01,t+0.2);
          s.connect(f); f.connect(gFlap); gFlap.connect(c.destination); s.start(t);
        }
        o=c.createOscillator(); o.type='square'; o.frequency.setValueAtTime(2000,now+0.5); o.frequency.exponentialRampToValueAtTime(3000,now+1.5);
        g=c.createGain(); g.gain.setValueAtTime(0,now+0.5); g.gain.linearRampToValueAtTime(0.1,now+0.8); g.gain.exponentialRampToValueAtTime(0.01,now+1.5);
        o.connect(g); g.connect(c.destination); o.start(now+0.5); o.stop(now+1.5);
      } else if (type==='hit_manananggal') {
        b=c.createBuffer(1,c.sampleRate*0.5,c.sampleRate); d=b.getChannelData(0);
        for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
        s=c.createBufferSource(); s.buffer=b; f=c.createBiquadFilter(); f.type='highpass'; f.frequency.value=2000;
        g=c.createGain(); g.gain.setValueAtTime(0.4,now); g.gain.exponentialRampToValueAtTime(0.01,now+0.5);
        s.connect(f); f.connect(g); g.connect(c.destination); s.start(now);
      } else if (type==='enter_tiyanak') {
        o=c.createOscillator(); o.type='square'; o.frequency.setValueAtTime(1000,now); o.frequency.linearRampToValueAtTime(1500,now+0.2); o.frequency.linearRampToValueAtTime(800,now+0.6);
        g=c.createGain(); g.gain.setValueAtTime(0,now); g.gain.linearRampToValueAtTime(0.15,now+0.2); g.gain.exponentialRampToValueAtTime(0.01,now+0.6);
        o.connect(g); g.connect(c.destination); o.start(now); o.stop(now+0.6);
      } else if (type==='hit_tiyanak') {
        o=c.createOscillator(); o.type='square'; o.frequency.setValueAtTime(1500,now); o.frequency.exponentialRampToValueAtTime(500,now+0.3);
        g=c.createGain(); g.gain.setValueAtTime(0.2,now); g.gain.exponentialRampToValueAtTime(0.01,now+0.3);
        o.connect(g); g.connect(c.destination); o.start(now); o.stop(now+0.3);
      } else if (type==='enter_kapre') {
        o=c.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(60,now); o.frequency.linearRampToValueAtTime(30,now+1.5);
        g=c.createGain(); g.gain.setValueAtTime(0,now); g.gain.linearRampToValueAtTime(0.3,now+0.2); g.gain.exponentialRampToValueAtTime(0.01,now+1.5);
        f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=300;
        o.connect(f); f.connect(g); g.connect(c.destination); o.start(now); o.stop(now+1.5);
      } else if (type==='hit_kapre') {
        o=c.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(80,now); o.frequency.exponentialRampToValueAtTime(20,now+0.5);
        g=c.createGain(); g.gain.setValueAtTime(0.4,now); g.gain.exponentialRampToValueAtTime(0.01,now+0.5);
        o.connect(g); g.connect(c.destination); o.start(now); o.stop(now+0.5);
      } else if (type==='enter_diwata') {
        [400, 450, 600, 800].forEach(function(fr){
          o=c.createOscillator(); o.type='sine'; o.frequency.value=fr;
          g=c.createGain(); g.gain.setValueAtTime(0,now); g.gain.linearRampToValueAtTime(0.05,now+1.0); g.gain.exponentialRampToValueAtTime(0.001,now+4.0);
          o.connect(g); g.connect(c.destination); o.start(now); o.stop(now+4.0);
        });
      } else if (type==='hit_diwata') {
        [1200, 1500, 1900, 2400].forEach(function(fr){
          o=c.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(fr,now); o.frequency.exponentialRampToValueAtTime(fr*0.5,now+0.5);
          g=c.createGain(); g.gain.setValueAtTime(0.1,now); g.gain.exponentialRampToValueAtTime(0.001,now+0.5);
          o.connect(g); g.connect(c.destination); o.start(now); o.stop(now+0.5);
        });
      }
    } catch(e){}
  }

  /* ---------- DIALOGUE ---------- */
  var typeTimer = null, typeIsTyping = false, typeCB = null, typeEl = null, typeFullText = '';
  function typeWrite(el, text, spd, cb) {
    if (!el) return;
    if (typeTimer) clearTimeout(typeTimer);
    typeEl = el; typeFullText = text; typeIsTyping = true; typeCB = cb; el.textContent = ''; var i = 0;
    (function tick(){ if(i<text.length){ var ch=text.charAt(i); el.textContent+=ch; i++;
      snd('type'); var delay=spd+(Math.random()*18); if(ch==='.')delay=240;else if(ch===','||ch==='?')delay=140;
      typeTimer=setTimeout(tick,delay);} else { typeIsTyping=false; typeTimer=null; if(typeCB){var c=typeCB;typeCB=null;c();} }
    })();
  }
  function isTyping() { return typeIsTyping; }
  function finishTypeWrite() {
    if (!typeIsTyping) return false;
    if (typeTimer) { clearTimeout(typeTimer); typeTimer = null; }
    if (typeEl) typeEl.textContent = typeFullText;
    typeIsTyping = false;
    if (typeCB) { var c = typeCB; typeCB = null; c(); }
    return true;
  }

  /* ---------- HUD ---------- */
  function updateHUD() {
    if (!hudHP) return;
    var h=''; for(var i=0;i<maxHP;i++) h+='<span class="hrt '+(i<playerHP?'full':'empty')+'">&#9829;</span>';
    hudHP.innerHTML=h;
    if(keyCount) keyCount.textContent=Math.min(4, keysCollected.filter(function(k){return k!=='diwata';}).length);
    if(pilakCount) pilakCount.textContent=pilak;
    if(loreCount) loreCount.textContent=loreFound.length;
    if(hudCharm) hudCharm.classList.toggle('hidden',!hasCharm);
    if(hudGasera) hudGasera.classList.toggle('hidden',!hasLantern);
    var hm=$('hud-map'); if(hm) hm.classList.toggle('hidden',!hasMap);
    if(hudCompass) hudCompass.classList.toggle('hidden', state!==S.TOWN_WALK && state!==S.TOWN_NEAR);
    var tch = $('town-controls-hint');
    if (tch) {
      var showTch = (state === S.TOWN_WALK || state === S.TOWN_NEAR) && !isMobileInit;
      tch.classList.toggle('hidden', !showTch);
      if (showTch) {
        tch.innerHTML = '<kbd>WASD</kbd> Walk &bull; <kbd>F</kbd> Gasera &bull; <kbd>J</kbd> Journal' +
          (hasMap ? ' &bull; <span style="color:var(--gold);"><kbd>M</kbd> Toggle Map</span>' : '');
      }
    }
  }
  function showHUD() { if(hud){hud.classList.remove('hidden');updateHUD();} }
  function takeDmg(n) {
    playerHP=Math.max(0,playerHP-n); updateHUD();
    if(playerHP<=0){
      if(hasCharm){
        hasCharm=false; playerHP=2; updateHUD(); saveProgress();
        return 'charm_saved';
      }
      return true;
    }
    return false;
  }
  function heal(n) { playerHP=Math.min(maxHP,playerHP+n); updateHUD(); }

  /* ---------- PROCEDURAL TEXTURES ---------- */
  function woodTex(w, h, hex) {
    var c=document.createElement('canvas'); c.width=w; c.height=h; var ctx=c.getContext('2d');
    var br=parseInt(hex.substring(0,2),16), bg=parseInt(hex.substring(2,4),16), bb=parseInt(hex.substring(4,6),16);
    ctx.fillStyle='#'+hex; ctx.fillRect(0,0,w,h);
    var ph=h/8;
    for(var y=0;y<h;y+=ph){var v=Math.random()*22-11;
      ctx.fillStyle='rgb('+Math.max(0,Math.min(255,Math.round(br+v)))+','+Math.max(0,Math.min(255,Math.round(bg+v*0.7)))+','+Math.max(0,Math.min(255,Math.round(bb+v*0.5)))+')';
      ctx.fillRect(0,y,w,ph-1); ctx.fillStyle='rgba(0,0,0,0.28)'; ctx.fillRect(0,y+ph-1,w,1.5);
      for(var i=0;i<14;i++){var gy=y+Math.random()*ph;ctx.strokeStyle='rgba(0,0,0,'+(0.03+Math.random()*0.07)+')';
        ctx.lineWidth=0.9;ctx.beginPath();for(var px=0;px<w;px+=12)ctx.lineTo(px,gy+Math.sin(px*0.03)*2.2);ctx.stroke();}}
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
  }

  function sawaliTex(w, h) {
    var c=document.createElement('canvas'); c.width=w; c.height=h; var ctx=c.getContext('2d');
    ctx.fillStyle='#24180c'; ctx.fillRect(0,0,w,h);
    var step=16;
    for(var y=0;y<h;y+=step){
      for(var x=0;x<w;x+=step){
        var odd = ((x/step)+(y/step))%2===0;
        var shade = Math.floor(Math.random()*14 - 7);
        ctx.fillStyle = odd ? 'rgb('+(58+shade)+','+(40+shade)+','+(22+shade)+')' : 'rgb('+(40+shade)+','+(26+shade)+','+(13+shade)+')';
        ctx.fillRect(x+1,y+1,step-2,step-2);
        ctx.strokeStyle='rgba(0,0,0,0.35)'; ctx.lineWidth=1;
        ctx.strokeRect(x,y,step,step);
      }
    }
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
  }

  function plasterTex(w, h, hex) {
    var c=document.createElement('canvas'); c.width=w; c.height=h; var ctx=c.getContext('2d');
    ctx.fillStyle='#'+hex; ctx.fillRect(0,0,w,h);
    for(var i=0;i<600;i++){
      var rx=Math.random()*w, ry=Math.random()*h, rs=1+Math.random()*5;
      ctx.fillStyle='rgba(0,0,0,'+(0.04+Math.random()*0.08)+')';
      ctx.fillRect(rx,ry,rs,rs);
    }
    // Damp moss near bottom
    var grad=ctx.createLinearGradient(0,h*0.6,0,h);
    grad.addColorStop(0,'rgba(20,30,15,0)'); grad.addColorStop(1,'rgba(22,34,16,0.45)');
    ctx.fillStyle=grad; ctx.fillRect(0,h*0.6,w,h*0.4);
    // Hairline cracks
    ctx.strokeStyle='rgba(10,8,6,0.45)'; ctx.lineWidth=1.2;
    for(var cr=0;cr<5;cr++){
      ctx.beginPath(); var cx=Math.random()*w, cy=Math.random()*h; ctx.moveTo(cx,cy);
      for(var seg=0;seg<5;seg++){ cx+=(Math.random()-0.5)*36; cy+=10+Math.random()*25; ctx.lineTo(cx,cy); }
      ctx.stroke();
    }
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
  }

  function yeroTex(w, h) {
    var c=document.createElement('canvas'); c.width=w; c.height=h; var ctx=c.getContext('2d');
    ctx.fillStyle='#3b2416'; ctx.fillRect(0,0,w,h);
    for(var x=0;x<w;x+=8){
      ctx.fillStyle = (x/8)%2===0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x,0,4,h);
    }
    for(var r=0;r<12;r++){
      ctx.fillStyle='rgba(92,35,10,'+(0.15+Math.random()*0.25)+')';
      ctx.fillRect(Math.random()*w, Math.random()*h, 6+Math.random()*14, 18+Math.random()*40);
    }
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
  }

  function barkTex(w, h) {
    var c=document.createElement('canvas'); c.width=w; c.height=h; var ctx=c.getContext('2d');
    ctx.fillStyle='#140d08'; ctx.fillRect(0,0,w,h);
    for(var i=0;i<90;i++){
      var x=Math.random()*w;
      ctx.strokeStyle = Math.random()>0.4 ? 'rgba(0,0,0,0.55)' : 'rgba(58,39,24,0.38)';
      ctx.lineWidth = 1 + Math.random()*2.8;
      ctx.beginPath(); ctx.moveTo(x,0);
      for(var y=0;y<=h;y+=14) ctx.lineTo(x + Math.sin(y*0.05+i)*3 + (Math.random()-0.5)*4, y);
      ctx.stroke();
    }
    for(var k=0;k<5;k++){
      ctx.fillStyle='rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.ellipse(Math.random()*w, Math.random()*h*0.8, 3+Math.random()*4, 6+Math.random()*8, 0, 0, Math.PI*2); ctx.fill();
    }
    var mg=ctx.createLinearGradient(0,h*0.75,0,h);
    mg.addColorStop(0,'rgba(16,26,12,0)'); mg.addColorStop(1,'rgba(16,26,12,0.35)');
    ctx.fillStyle=mg; ctx.fillRect(0,h*0.75,w,h*0.25);
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; return t;
  }

  function foliageTex(w, h) {
    var c=document.createElement('canvas'); c.width=w; c.height=h; var ctx=c.getContext('2d');
    ctx.fillStyle='#071106'; ctx.fillRect(0,0,w,h);
    var cols=['#0c1b0a','#162b12','#1f3818','#071106'];
    for(var i=0;i<220;i++){
      ctx.fillStyle=cols[Math.floor(Math.random()*cols.length)];
      ctx.beginPath(); ctx.ellipse(Math.random()*w, Math.random()*h, 3+Math.random()*9, 2+Math.random()*6, Math.random()*Math.PI, 0, Math.PI*2); ctx.fill();
    }
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; return t;
  }

  function rockTex(w, h) {
    var c=document.createElement('canvas'); c.width=w; c.height=h; var ctx=c.getContext('2d');
    ctx.fillStyle='#1c1b19'; ctx.fillRect(0,0,w,h);
    for(var i=0;i<700;i++){
      ctx.fillStyle = Math.random()>0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(75,72,66,0.12)';
      var s=1+Math.random()*3; ctx.fillRect(Math.random()*w, Math.random()*h, s, s);
    }
    ctx.strokeStyle='rgba(0,0,0,0.5)'; ctx.lineWidth=1.2;
    for(var f=0;f<6;f++){
      ctx.beginPath(); var fx=Math.random()*w, fy=Math.random()*h; ctx.moveTo(fx,fy);
      for(var sg=0;sg<5;sg++){ fx+=(Math.random()-0.5)*40; fy+=(Math.random()-0.5)*40; ctx.lineTo(fx,fy); }
      ctx.stroke();
    }
    for(var m=0;m<10;m++){
      ctx.fillStyle='rgba(18,28,14,0.28)';
      ctx.beginPath(); ctx.ellipse(Math.random()*w, Math.random()*h, 6+Math.random()*16, 4+Math.random()*10, Math.random()*3, 0, Math.PI*2); ctx.fill();
    }
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; return t;
  }

  function bambooTex(w, h) {
    var c=document.createElement('canvas'); c.width=w; c.height=h; var ctx=c.getContext('2d');
    ctx.fillStyle='#263618'; ctx.fillRect(0,0,w,h);
    for(var i=0;i<14;i++){
      var y=i*(h/14);
      ctx.fillStyle='rgba(8,12,5,0.75)'; ctx.fillRect(0,y,w,3);
      ctx.fillStyle='rgba(60,76,36,0.25)'; ctx.fillRect(0,y+3,w,2);
    }
    for(var s=0;s<30;s++){ ctx.fillStyle='rgba(0,0,0,0.12)'; ctx.fillRect(Math.random()*w,0,1,h); }
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; return t;
  }

  var _glowTexCache = null;
  function glowTex() {
    if (_glowTexCache) return _glowTexCache;
    var c=document.createElement('canvas'); c.width=128; c.height=128; var ctx=c.getContext('2d');
    var g=ctx.createRadialGradient(64,64,2,64,64,64);
    g.addColorStop(0,'rgba(255,255,255,1)');
    g.addColorStop(0.28,'rgba(255,240,200,0.55)');
    g.addColorStop(0.6,'rgba(255,190,110,0.16)');
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g; ctx.fillRect(0,0,128,128);
    _glowTexCache = new THREE.CanvasTexture(c);
    return _glowTexCache;
  }

  /* ---------- NOTE PAPER TEXTURE ---------- */
  function generateNotePaper(w, h) {
    var c=document.createElement('canvas'); c.width=w; c.height=h;
    var ctx=c.getContext('2d');
    var grad=ctx.createRadialGradient(w*0.5, h*0.5, w*0.12, w*0.5, h*0.5, w*0.72);
    grad.addColorStop(0,'#dfd3b4'); grad.addColorStop(0.68,'#cbb992'); grad.addColorStop(1,'#8c734e');
    ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);
    // Crease lines
    ctx.strokeStyle='rgba(70,45,20,0.16)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0, h*0.5); ctx.lineTo(w, h*0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w*0.5, 0); ctx.lineTo(w*0.5, h); ctx.stroke();
    // Subtle foxing & ink stains
    ctx.globalAlpha=0.14; ctx.fillStyle='#8c724b';
    for(var i=0;i<28;i++){ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*(w*0.045),0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#5c4328';
    for(var i=0;i<14;i++){ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*(w*0.022),0,Math.PI*2);ctx.fill();}
    // Subtle aged sepia ring stain
    ctx.strokeStyle='rgba(80,48,20,0.28)'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(w*0.82, h*0.78, w*0.09, 0, Math.PI*2); ctx.stroke();
    ctx.globalAlpha=1.0;
    ctx.strokeStyle='rgba(45,26,10,0.65)'; ctx.lineWidth=4; ctx.strokeRect(10, 10, w-20, h-20);
    return c;
  }

  /* ---------- MONSTERS ("ANG UTANG NG 1995") ---------- */
  var MON = {
    tikbalang:{
      id:'tikbalang', name:'Tikbalang — Mang Teban', hp:3, img:'assets/monsters/tikbalang.png',
      loc:'Bahay ni Mang Teban', curse:'scramble',
      curseHint:"CURSE — Guni-Guni: Your vision scrambles during the dodge!",
      open:"Tabi... You crossed the boundary stones, child. Thirty rains I turned every stranger's footsteps backward through these bamboo stalks. Why does your lamp smell like Ising's house?",
      dmg:[
        "That 1995 brass... Wait. I carried a burning infant wrapped in Ising's blanket down this very mud trail.",
        "Don't look at my face, apo. The bridle pulls tighter whenever someone speaks my human name.",
        "Strike once more... My knees are tired of running these dark loops."
      ],
      taunt:[
        "Turn your collar inside out—every trail in Tao-Gila bends back to me.",
        "Go back to the highway while your breath is still warm.",
        "The bamboo listens to her, bata. Even your shadow loses north out here."
      ],
      death:"The rope around my throat finally slackens... Salamat, anak. Tell Nena my saw and bolo can rest under the stairs. Take my seal.",
      color:0x8b1a00
    },
    tiyanak:{
      id:'tiyanak', name:'Tiyanak — Bunso Lukas', hp:3, img:'assets/monsters/tiyanak.png',
      loc:'Abandoned Barrio School', curse:'decoy',
      curseHint:"CURSE — Mimicry: Avoid the crimson skull decoy tile during dodge!",
      open:"Ate...? Kuya...? The floodwater is creeping under the classroom door. Come sit at Desk Three before the bell rings.",
      dmg:[
        "Stop shining that coin at me... Wait—you are the child Lola Ising hid beneath her raincoat...",
        "Mama promised someone would fetch us once the bridge was mended. Why did nobody come for thirty Octobers?",
        "It is so cold beneath the floorboards, po. Please don't leave me in the dark again."
      ],
      taunt:[
        "You came closer because a child was crying—they always do.",
        "Wrong step, kuya. Nobody gets dismissed from Room Three.",
        "Put out that Gasera! The light burns my eyes!"
      ],
      death:"The rain outside the window finally stopped... Keep my glass marble safe, ha? Here—take the schoolhouse seal.",
      color:0x336633
    },
    manananggal:{
      id:'manananggal', name:'Manananggal — Kapatid Clara', hp:4, img:'assets/monsters/manananggal.png',
      loc:'Lumang Kapilya', curse:'drain',
      curseHint:"CURSE — Blood Hunger: Shorter dodge timer; misses heal her +1 HP!",
      open:"No novena rises past that black moon anymore. Stay beneath the rafters, child—thirty years without dawn leaves an awful hunger under this roof.",
      dmg:[
        "Salt and warm brass... Panginoon ko, I know those eyes. I sang the Pasyon beside your cradle when the fever took you.",
        "Burn this hunger out of me, anak. Don't pity what the eclipse tore in half.",
        "Did Ising truly make it across the swollen creek with you that night?"
      ],
      taunt:[
        "The wax on the altar ran dry long ago—only living pulse warms these stones.",
        "Your heartbeat echoes louder than the rusted chapel bell.",
        "Four of us knelt in the mud so one small child could see November morning."
      ],
      death:"Pull the shawl over my shoulders, apo... For the first time since ninety-five, the choir loft is quiet. Take my seal.",
      color:0x770022
    },
    kapre:{
      id:'kapre', name:'Kapre — Mang Kanor', hp:4, img:'assets/monsters/kapre.png',
      loc:"Fisherman's Shack", curse:'smoke',
      curseHint:"CURSE — Balete Smoke: Rolling tobacco smoke veils dodge tiles!",
      open:"Tabi-tabi po. Nobody steps across these Balete roots unannounced. The last living soul I let pass this creek was old Ising clutching a fevered infant.",
      dmg:[
        "Steady wrist on that peso... Hmph. You have Ising's stubborn jaw after all.",
        "Heavy metal, isn't it? Four neighbors signed their evenings away on that little coin.",
        "The smoke is finally parting around the branches. Finish the throw, bata."
      ],
      taunt:[
        "Choking on dry ash already? Respect the old tree when the wind shifts.",
        "A wise visitor brings rolled tabako before waking an old boatman.",
        "You had a whole life out in the sun—foolish child, walking back into the fog."
      ],
      death:"My cigar has gone cold at last... We rowed you out so you would live, apo. Take this fourth seal up the hill and end it.",
      color:0x445511
    },
    diwata:{
      id:'diwata', name:'Diwata ng Dilim', hp:6, img:'assets/monsters/diwata.png',
      loc:'The Stick Mansion', isBoss:true, curse:'diwata',
      curseHint:"BOSS — Eclipse Pact: 15% Coin Edge chance! Blood Eclipse below 4 HP!",
      open:"Four seals broken... So the fevered infant walks back into my valley on two legs. Teban, Clara, Lukas, and Kanor traded their tomorrows for your breath. Have you come to return what is mine?",
      dmg:[
        "You turn my own brass against its maker? Bold, for a life bought on credit.",
        "They knelt willingly on my wet steps in ninety-five. Not one of them wept when the sun went black.",
        "Thirty years of quiet obedience—and one mortal lantern dares crack the ink?",
        "Ising's blood refuses to forget. Even ash remembers who kept it warm.",
        "Impossible. A bargain etched in eclipse stone does not fracture."
      ],
      taunt:[
        "Heads spared your cradle; Tails keeps their bones beneath my roots.",
        "The living world paved over Tao-Gila decades ago. Nobody outside remembers their names.",
        "Set down the Gasera, debtor. The dark is gentler when you stop fighting it."
      ],
      phase2:"Look up at the black crown of the sky. Every breath you drew beyond that highway was borrowed from their graves.",
      death:"My crown splits into cold ash... Open the iron chest behind me, child of Ising. Shatter the coin to give them sunrise—or slip it in your coat and leave them to the mist.",
      curseLine:"Fate bends against the debtor! Watch the edge!",
      edge:"The peso stands trembling on its rim between the living and the dead. Toss it again.",
      color:0x3b0055
    }
  };

  /* ---------- NON-LINEAR BARANGAY BUILDINGS & ROADS ---------- */
  var BLDGS = [
    {id:'home',        x:0,   z:18,   w:4.4, d:3.4, name:"Your House",               type:'safe',    icon:'house'},
    {id:'sarisari',    x:18,  z:-26,  w:4.2, d:3.2, name:"Aling Nena's Sari-Sari",   type:'store',   icon:'store'},
    {id:'tikbalang',   x:-42, z:-38,  w:4.4, d:3.4, name:"Bahay ni Mang Teban",      type:'monster', monster:'tikbalang',   icon:'hut'},
    {id:'manananggal', x:45,  z:-64,  w:5.0, d:4.0, name:"Lumang Kapilya",           type:'monster', monster:'manananggal', icon:'cross'},
    {id:'tiyanak',     x:-38, z:-92,  w:5.2, d:3.8, name:"Abandoned Barrio School",  type:'monster', monster:'tiyanak',     icon:'school'},
    {id:'kapre',       x:38,  z:-98,  w:4.4, d:3.4, name:"Fisherman's Shack",        type:'monster', monster:'kapre',       icon:'shack'},
    {id:'mansion',     x:0,   z:-138, w:7.0, d:5.0, name:"The Stick Mansion",        type:'boss',    icon:'mansion'}
  ];

  // Connected road network: Spine + West Loop + East Loop + Plaza Hub
  var ROAD_PATHS = [
    // Central Spine: Home -> Plaza -> North Crossroads -> Stick Mansion
    [ {x:0, z:18}, {x:0, z:4}, {x:0, z:-12}, {x:0, z:-25}, {x:0, z:-52}, {x:0, z:-78}, {x:0, z:-108}, {x:0, z:-134} ],
    // West Bamboo Loop: Plaza -> Mang Teban -> Barrio School -> North Crossroads
    [ {x:0, z:-25}, {x:-16, z:-28}, {x:-32, z:-34}, {x:-42, z:-38}, {x:-44, z:-64}, {x:-42, z:-82}, {x:-38, z:-92}, {x:-20, z:-84}, {x:0, z:-78} ],
    // East Chapel & Balete Loop: Plaza -> Sari-Sari -> Kapilya -> Fisherman's Shack -> North Crossroads
    [ {x:0, z:-25}, {x:18, z:-26}, {x:32, z:-40}, {x:45, z:-64}, {x:44, z:-82}, {x:38, z:-98}, {x:20, z:-88}, {x:0, z:-78} ]
  ];
  var TRAIL_POINTS = ROAD_PATHS[0];

  /* ---------- COLLECTIBLE TALAARAWAN LORE NOTES ---------- */
  var LORE_NOTES = [
    {
      id:'lore_1', x:2.4, z:13.0,
      title:"I. Gabi ng Lagnat (Lola Ising's Note)",
      date:'Oktubre 31, 1995',
      text:"Rain swallowed every dirt path when your fever spiked past midnight. Four neighbors carried torches onto the Mansion steps to strike the Diwata's bargain—buying time for me to carry you beyond the flooded creek. Hold your Gasera flame high when shadows gather near the bamboo."
    },
    {
      id:'lore_2', x:-2.6, z:-23.0,
      title:"II. Talaan ng Sari-Sari (Aling Nena's Ledger)",
      date:'Nobyembre 1, 1995',
      text:"Only my sari-sari corner kept an oil wick burning when the eclipse refused to lift. Four seals lock the Stick Mansion gates—Mang Teban in the west bamboo, Kapatid Clara at Lumang Kapilya, little Lukas in Room 3, and Mang Kanor by the creek. Follow the wires east to my stall for my map and supplies."
    },
    {
      id:'lore_3', x:-28.0, z:-33.0,
      title:'III. Pangako sa Kawayan (Mang Teban)',
      date:'Nobyembre 3, 1995',
      text:"I carried Ising's bundle through the bamboo until my knees gave out, then turned back to face what was following us. Whenever the path seems to twist in circles, steady your breathing and count every step from the beginning."
    },
    {
      id:'lore_4', x:39.0, z:-56.0,
      title:'IV. Kumpisal sa Altar (Kapatid na Clara)',
      date:'Nobyembre 5, 1995',
      text:"I barred the chapel shutters and sang Pasyon until my voice tore in two. Silence turns the blood cold inside these walls, and every hesitation feeds the hunger in the loft. Keep Aling Nena's blessed asin and bawang close before you light the nave."
    },
    {
      id:'lore_5', x:-30.0, z:-86.0,
      title:'V. Liham ni Titser Elena (Bunso Lukas)',
      date:'Nobyembre 7, 1995',
      text:"Little Lukas hid his glass marble inside Desk Three and promised not to cry while Ising crossed the wooden bridge. Now something wearing his voice weeps in the dark room—offering false warmth and cruel decoys. Never answer what cries behind locked shutters."
    },
    {
      id:'lore_6', x:26.0, z:-92.0,
      title:'VI. Huling Bangka sa Balete (Mang Kanor)',
      date:'Nobyembre 9, 1995',
      text:"Kanor rowed Ising and the sick child across the black creek with rolled tabako between his teeth, then sat beneath the Balete roots to honor his share. Freshly lit tabako smoke calms the old boatman's ash before his shadow closes in."
    },
    {
      id:'lore_7', x:-3.5, z:-124.0,
      title:'VII. Utang na Loob (Thirty Years Later)',
      date:'Oktubre 31, Kasalukuyan',
      text:"The ink on this torn page is still wet—your own handwriting from tonight. Lola Ising passed before dawn, whispering four names: Teban, Clara, Lukas, and Kanor. Open the Stick Mansion chest and settle what October 1995 left unfinished."
    }
  ];

  /* ---------- TOWN SPIRIT NPCs ---------- */
  var NPCS = [
    { id:'berto', name:'Mang Berto (Tanod Spirit)',     x:-2.1,  z:-22.8, ry:0.55, role:'tanod' },
    { id:'elena', name:'Titser Elena (School Spirit)',  x:-24.5, z:-79.5, ry:0.40, role:'teacher' },
    { id:'ising', name:"Lola Ising's Echo",             x:2.6,   z:-125.5, ry:-0.30, role:'lola' }
  ];

  /* ---------- ROADSIDE CANDLE SHRINES ---------- */
  var SHRINES = [
    { id:'shrine_plaza',  x:3.2,   z:-22.5, name:'Plaza Candle Shrine' },
    { id:'shrine_west',   x:-43.5, z:-62.0, name:'Bamboo Grove Shrine' },
    { id:'shrine_east',   x:35.0,  z:-43.0, name:'Chapel Crossroads Shrine' },
    { id:'shrine_north',  x:3.2,   z:-80.0, name:'Northern Boundary Shrine' }
  ];

  /* ---------- AUTHORITATIVE MOBILE DETECTION (available before scene builds) ---------- */
  var isMobileInit = (function(){
    var hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    var sw = (typeof screen !== 'undefined') ? Math.min(screen.width, screen.height) : window.innerWidth;
    var iw = Math.min(window.innerWidth, window.innerHeight);
    var narrow = (sw < 900) || (iw < 900);
    var mobileUA = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
    return !!(hasTouch && (narrow || mobileUA));
  })();

  /* ---------- EXPOSE GLOBAL TG ---------- */
  window.TG = {
    S:S, MON:MON, BLDGS:BLDGS, ROAD_PATHS:ROAD_PATHS, TRAIL_POINTS:TRAIL_POINTS,
    LORE_NOTES:LORE_NOTES, NPCS:NPCS, SHRINES:SHRINES, WELL_POS:WELL_POS, BALETE_POS:BALETE_POS,
    EYE:EYE, SPD:SPD, MSENS:MSENS, BOB_S:BOB_S, BOB_A:BOB_A, BOB_R:BOB_R,
    NEAR_TABLE:NEAR_TABLE, NEAR_DOOR:NEAR_DOOR, NEAR_BLDG:NEAR_BLDG, NEAR_PROP:NEAR_PROP,
    TBL:TBL, DOOR:DOOR,

    // State
    get state(){return state;}, set state(v){state=v;},
    get playerHP(){return playerHP;}, set playerHP(v){playerHP=v;},
    get maxHP(){return maxHP;},
    get keysCollected(){return keysCollected;},
    get monstersDefeated(){return monstersDefeated;},
    get storeUsed(){return storeUsed;}, set storeUsed(v){storeUsed=v;},
    get freeHealUsed(){return freeHealUsed;}, set freeHealUsed(v){freeHealUsed=v;},
    get pilak(){return pilak;}, set pilak(v){pilak=v;},
    get saltCount(){return saltCount;}, set saltCount(v){saltCount=v;},
    get tabakoCount(){return tabakoCount;}, set tabakoCount(v){tabakoCount=v;},
    get hasCharm(){return hasCharm;}, set hasCharm(v){hasCharm=v;},
    get hasCoin(){return hasCoin;}, set hasCoin(v){hasCoin=v;},
    get hasMap(){return hasMap;}, set hasMap(v){hasMap=v;},
    get hasLantern(){return hasLantern;}, set hasLantern(v){hasLantern=v;},
    get lanternBoost(){return lanternBoost;}, set lanternBoost(v){lanternBoost=v;},
    get lanternCooldown(){return lanternCooldown;}, set lanternCooldown(v){lanternCooldown=v;},
    get wagerActive(){return wagerActive;}, set wagerActive(v){wagerActive=v;},
    get guaranteedFlip(){return guaranteedFlip;}, set guaranteedFlip(v){guaranteedFlip=v;},
    get calmActive(){return calmActive;}, set calmActive(v){calmActive=v;},
    get loreFound(){return loreFound;},
    get shrinesUsed(){return shrinesUsed;},
    get npcsTalked(){return npcsTalked;},
    get scaresTriggered(){return scaresTriggered;},
    get playerName(){ return sessionStorage.getItem('taoGilaPlayerName') || 'Wanderer'; },
    get curMonster(){return curMonster;}, set curMonster(v){curMonster=v;},
    get monsterHP(){return monsterHP;}, set monsterHP(v){monsterHP=v;},
    get bossPhase2(){return bossPhase2;}, set bossPhase2(v){bossPhase2=v;},
    get trans(){return trans;}, set trans(v){trans=v;},
    get battleActive(){return battleActive;}, set battleActive(v){battleActive=v;},
    get turnCount(){return turnCount;}, set turnCount(v){turnCount=v;},
    get nearBldgId(){return nearBldgId;}, set nearBldgId(v){nearBldgId=v;},
    get nearLoreId(){return nearLoreId;}, set nearLoreId(v){nearLoreId=v;},
    get nearShrineId(){return nearShrineId;}, set nearShrineId(v){nearShrineId=v;},
    get nearNpcId(){return nearNpcId;}, set nearNpcId(v){nearNpcId=v;},
    get dodgeActive(){return dodgeActive;}, set dodgeActive(v){dodgeActive=v;},
    get dodgeTimer(){return dodgeTimer;}, set dodgeTimer(v){dodgeTimer=v;},
    get dodgeMaxTimer(){return dodgeMaxTimer;}, set dodgeMaxTimer(v){dodgeMaxTimer=v;},
    get dodgeSequence(){return dodgeSequence;}, set dodgeSequence(v){dodgeSequence=v;},
    get dodgeTarget(){return dodgeTarget;}, set dodgeTarget(v){dodgeTarget=v;},
    get yaw(){return yaw;}, set yaw(v){yaw=v;},
    get pitch(){return pitch;}, set pitch(v){pitch=v;},
    get bobT(){return bobT;}, set bobT(v){bobT=v;},
    get walking(){return walking;}, set walking(v){walking=v;},
    get camAnim(){return camAnim;},
    get coinMesh(){return coinMesh;}, set coinMesh(v){coinMesh=v;},
    get coinFlipping(){return coinFlipping;}, set coinFlipping(v){coinFlipping=v;},
    get coinVel(){return coinVel;}, set coinVel(v){coinVel=v;},
    get coinAngle(){return coinAngle;}, set coinAngle(v){coinAngle=v;},
    get coinPhase(){return coinPhase;}, set coinPhase(v){coinPhase=v;},
    get coinResult(){return coinResult;}, set coinResult(v){coinResult=v;},
    get coinCB(){return coinCB;}, set coinCB(v){coinCB=v;},
    keys:keys, drag:drag, isMobile:isMobileInit,
    get dx(){return dx;}, set dx(v){dx=v;},
    get dy(){return dy;}, set dy(v){dy=v;},

    // Scenes
    get sceneBed(){return sceneBed;}, set sceneBed(v){sceneBed=v;},
    get sceneTown(){return sceneTown;}, set sceneTown(v){sceneTown=v;},
    get sceneBattle(){return sceneBattle;}, set sceneBattle(v){sceneBattle=v;},
    get sceneStore(){return sceneStore;}, set sceneStore(v){sceneStore=v;},
    get sceneEnd(){return sceneEnd;}, set sceneEnd(v){sceneEnd=v;},
    get curScene(){return curScene;}, set curScene(v){curScene=v;},
    get cam(){return cam;}, set cam(v){cam=v;},
    get ren(){return ren;}, set ren(v){ren=v;},

    // DOM Getters
    canvasW:function(){return canvasW;},
    fadeOv:function(){return fadeOv;}, deathScreen:function(){return deathScreen;}, vignetteEl:function(){return vignetteEl;},
    walkUI:function(){return walkUI;}, pSign:function(){return pSign;},
    pX:function(){return pX;}, pBldg:function(){return pBldg;}, pBldgMsg:function(){return pBldgMsg;},
    hudCompass:function(){return hudCompass;}, compassTrack:function(){return compassTrack;},
    hudGasera:function(){return hudGasera;},
    noteUI:function(){return noteUI;}, notePaper:function(){return notePaper;}, noteText:function(){return noteText;}, noteDismiss:function(){return noteDismiss;},
    battleUI:function(){return battleUI;}, monImg:function(){return monImg;}, monName:function(){return monName;},
    monHPel:function(){return monHPel;}, batText:function(){return batText;}, batChoices:function(){return batChoices;},
    batResult:function(){return batResult;},
    battleTactics:function(){return battleTactics;}, btnWager:function(){return btnWager;},
    btnUseSalt:function(){return btnUseSalt;}, btnUseTabako:function(){return btnUseTabako;},
    saltQty:function(){return saltQty;}, tabakoQty:function(){return tabakoQty;},
    monsterCurseBanner:function(){return monsterCurseBanner;},
    storeUI:function(){return storeUI;}, storeText:function(){return storeText;}, storeMenu:function(){return storeMenu;},
    btnHeal:function(){return btnHeal;}, btnCharm:function(){return btnCharm;}, btnLeave:function(){return btnLeave;},
    btnSaltStore:function(){return btnSaltStore;}, btnTabakoStore:function(){return btnTabakoStore;}, btnAskStore:function(){return btnAskStore;}, btnClaimMap:function(){return btnClaimMap;},
    npcUI:function(){return npcUI;}, npcNameLabel:function(){return npcNameLabel;}, npcText:function(){return npcText;}, btnNpcClose:function(){return btnNpcClose;},
    endUI:function(){return endUI;}, endTyped:function(){return endTyped;}, credits:function(){return credits;},
    creditsCoin:function(){return creditsCoin;},
    endingChoiceUI:function(){return endingChoiceUI;}, btnEndShatter:function(){return btnEndShatter;},
    btnEndPocket:function(){return btnEndPocket;}, btnPlayAgain:function(){return btnPlayAgain;},
    coinAcquiredUI:function(){return coinAcquiredUI;}, coinSpinWrap:function(){return coinSpinWrap;},
    coinPickupUI:function(){return coinPickupUI;},
    btnPickup:function(){return btnPickup;}, btnContinueCoin:function(){return btnContinueCoin;},
    btnHeads:function(){return btnHeads;}, btnTails:function(){return btnTails;},
    mapUI:function(){return mapUI;}, mapAcquiredUI:function(){return mapAcquiredUI;}, btnContinueMap:function(){return btnContinueMap;},
    dodgeUI:function(){return dodgeUI;}, dodgeTiles:function(){return dodgeTiles;},
    dodgeTimerBar:function(){return dodgeTimerBar;}, dodgeTimerText:function(){return dodgeTimerText;},
    storePortrait:function(){return storePortrait;},
    loreUI:function(){return loreUI;}, loreTitle:function(){return loreTitle;},
    loreDate:function(){return loreDate;}, loreBody:function(){return loreBody;},
    loreList:function(){return loreList;}, btnCloseLore:function(){return btnCloseLore;},
    jumpscareOv:function(){return jumpscareOv;}, jumpscareImg:function(){return jumpscareImg;}, jumpscareClaws:function(){return jumpscareClaws;},

    // Functions
    ac:ac, unlockAudio:unlockAudio, snd:snd, setAmbient:setAmbient, setTownAmbience:setTownAmbience,
    typeWrite:typeWrite, isTyping:isTyping, finishTypeWrite:finishTypeWrite, updateHUD:updateHUD, showHUD:showHUD, takeDmg:takeDmg, heal:heal,
    woodTex:woodTex, sawaliTex:sawaliTex, plasterTex:plasterTex, yeroTex:yeroTex, barkTex:barkTex, glowTex:glowTex,
    foliageTex:foliageTex, rockTex:rockTex, bambooTex:bambooTex,
    cacheDom:cacheDom, generateNotePaper:generateNotePaper,
    saveProgress:saveProgress, loadProgress:loadProgress, clearProgress:clearProgress,
    collectKey: function(id) {
      if(keysCollected.indexOf(id)<0) keysCollected.push(id);
      if(monstersDefeated.indexOf(id)<0) monstersDefeated.push(id);
      updateHUD();
      saveProgress();
    },
    resetForDeath: function() {
      playerHP=maxHP; curMonster=null; nearBldgId=null; wagerActive=false; guaranteedFlip=false; calmActive=false; bossPhase2=false;
      saveProgress();
    }
  };
})();
