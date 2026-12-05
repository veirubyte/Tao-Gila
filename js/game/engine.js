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
  var loreFound = [], shrinesUsed = [], scaresTriggered = {};
  var curMonster = null, monsterHP = 0, bossPhase2 = false;
  var dodgeActive = false, dodgeTimer = 0, dodgeMaxTimer = 8, dodgeSequence = [], dodgeTarget = [];
  var yaw = 0, pitch = 0, bobT = 0, walking = false;
  var keys = {}, drag = false, dx = 0, dy = 0;
  var camAnim = { on:false, t:0, sp:null, sy:0, spitch:0 };
  var trans = false, battleActive = false, turnCount = 0;
  var nearBldgId = null, nearLoreId = null, nearShrineId = null;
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
  var storeUI, storeText, storeMenu, btnHeal, btnCharm, btnLeave, btnSaltStore, btnTabakoStore, btnAskStore;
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
    btnSaltStore=$('btn-salt-store'); btnTabakoStore=$('btn-tabako-store'); btnAskStore=$('btn-ask-store');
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
        shrinesUsed: shrinesUsed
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
  var typeTimer = null, typeIsTyping = false, typeCB = null;
  function typeWrite(el, text, spd, cb) {
    if (!el) return;
    if (typeTimer) clearTimeout(typeTimer); typeIsTyping=true; typeCB=cb; el.textContent=''; var i=0;
    (function tick(){ if(i<text.length){ var ch=text.charAt(i); el.textContent+=ch; i++;
      snd('type'); var delay=spd+(Math.random()*20); if(ch==='.')delay=260;else if(ch===','||ch==='?')delay=160;
      typeTimer=setTimeout(tick,delay);} else { typeIsTyping=false; if(typeCB){var c=typeCB;typeCB=null;c();} }
    })();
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
    var grad=ctx.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,'#d4c9a8'); grad.addColorStop(0.5,'#c4b898'); grad.addColorStop(1,'#b8a880');
    ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=0.15; ctx.fillStyle='#b8a880';
    for(var i=0;i<30;i++){ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*(w*0.05),0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#a09070';
    for(var i=0;i<15;i++){ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*(w*0.025),0,Math.PI*2);ctx.fill();}
    ctx.globalAlpha=1.0;
    return c;
  }

  /* ---------- MONSTERS ---------- */
  var MON = {
    tikbalang:{
      id:'tikbalang', name:'Tikbalang', hp:3, img:'assets/monsters/tikbalang.png',
      loc:'Bahay ni Mang Teban', curse:'scramble',
      curseHint:"CURSE — Guni-Guni: Your senses distort during the dodge!",
      open:"Ha! Another lost soul wandering my bamboo grove. Look around—even the paths belong to me!",
      dmg:[
        "Ngh--! Lucky throw, mortal...",
        "You dare wound Mang Teban's guardian?!",
        "My hooves crack the earth—yet your coin bites deep!"
      ],
      taunt:[
        "Wrong! Turn your shirt inside out if you want to leave!",
        "Round and round in the bamboo you go!",
        "Hah! Even fate mocks your footsteps."
      ],
      death:"No... the illusion breaks... Take my key. Follow the north road—if your mind survives.",
      color:0x8b1a00
    },
    tiyanak:{
      id:'tiyanak', name:'Tiyanak', hp:3, img:'assets/monsters/tiyanak.png',
      loc:'Abandoned Barrio School', curse:'decoy',
      curseHint:"CURSE — Mimicry: Avoid the red skull decoy tile during dodge!",
      open:"...Mama? ...Will you hold me? [jaw unhinges] Or will you FLIP for your life?!",
      dmg:[
        "[screeches] That HURT! Stop playing rough!",
        "Waaah! Bleed for me! ...keep flipping, I DARE you!",
        "My teeth! Why does that old 1995 piso burn?!"
      ],
      taunt:[
        "[giggles] You fell for my cry!",
        "Tee-hee! Don't touch what isn't real!",
        "Stay in Room 3 with me forever!"
      ],
      death:"I just wanted someone to find me in the dark... take the key...",
      color:0x336633
    },
    manananggal:{
      id:'manananggal', name:'Manananggal', hp:4, img:'assets/monsters/manananggal.png',
      loc:'Lumang Kapilya', curse:'drain',
      curseHint:"CURSE — Blood Hunger: Faster strikes; missed dodges heal her +1 HP!",
      open:"Such warm blood beneath the altar... Even the chapel prayers belong to the night now.",
      dmg:[
        "Aagh! My wings--! Salt and silver burn!",
        "The pain only makes me hungrier!",
        "You strike true... let me taste your wrist instead!"
      ],
      taunt:[
        "Wrong choice, darling. Your blood warms my wings!",
        "Mmm... fear and failure heal me!",
        "No dawn will ever reach this chapel!"
      ],
      death:"My wings... torn before sunrise... Take the key from the altar.",
      color:0x770022
    },
    kapre:{
      id:'kapre', name:'Kapre', hp:4, img:'assets/monsters/kapre.png',
      loc:"Fisherman's Shack", curse:'smoke',
      curseHint:"CURSE — Balete Smoke: Dense smoke obscures dodge tiles!",
      open:"You didn't say 'Tabi-tabi po' under my Balete. Let's see if your luck cuts through my smoke.",
      dmg:[
        "Hmph... you've got nerve under that gasera.",
        "That stung. Now the old man is paying attention.",
        "The 1995 pact wasn't meant to be broken by a kid!"
      ],
      taunt:[
        "[laughs deeply] Lost in the cigar haze, bata?",
        "The coin disagrees. Breathe in the ash.",
        "Should have brought Tabako for the guardian."
      ],
      death:"Fair fight, anak. Here's your key. When you face the Diwata... remember what the pages told you.",
      color:0x445511
    },
    diwata:{
      id:'diwata', name:'Diwata ng Dilim', hp:6, img:'assets/monsters/diwata.png',
      loc:'The Stick Mansion', isBoss:true, curse:'diwata',
      curseHint:"BOSS — Eclipse Pact: 15% Edge chance! Blood Eclipse below 4 HP!",
      open:"Four keys in your trembling hand, and still you remember nothing of October 1995. Come—wager your soul.",
      dmg:[
        "Interesting... the cursed 1995 piso still answers your call.",
        "Pain is temporary. The eclipse over Tao-Gila is eternal.",
        "Each wound reminds me why the elders knelt to me!",
        "Your name was written in the ledger long before tonight!",
        "Impossible... the pact is cracking!"
      ],
      taunt:[
        "The coin sees your terror.",
        "Fate is my servant, not yours.",
        "Every wrong guess binds you to the barangay!"
      ],
      phase2:"Enough games! Let the Blood Eclipse swallow your lantern—survive THIS!",
      death:"The coin has judged us both... The chest awaits. Break the 1995 debt—or take it and flee alone.",
      curseLine:"I curse your coin! Let it betray you!",
      edge:"The coin refuses to choose! Flip again!",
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
      title:'I. Ang Unang Gabi (The First Night)',
      date:'Oktubre 31, 1995',
      text:"The eclipse fell at midnight and never lifted. Our elders begged the Diwata ng Dilim for an abundant harvest, sealing the pact with a single 1995 Piso coin. When dawn refused to come, Sitio Tao-Gila vanished from every map. Keep your Gasera raised ([F]) in the dark—its flame forces lurking shadows back into the mist."
    },
    {
      id:'lore_2', x:-2.6, z:-23.0,
      title:'II. Ang Limang Susi (The Five Seals)',
      date:'Nobyembre 1, 1995',
      text:"Four townsfolk tried to carry the curse away—Mang Teban in the west bamboo, the cantor at Lumang Kapilya, a grieving spirit in the schoolyard, and old Kanor beneath the Balete. Now each guards a key to the Stick Mansion. Only Aling Nena keeps her sari-sari lantern lit, trading blessed salt and charms for silver pilak."
    },
    {
      id:'lore_3', x:-28.0, z:-33.0,
      title:'III. Tala ni Mang Teban (Tikbalang)',
      date:'Nobyembre 3, 1995',
      text:"Mang Teban ran into the bamboo grove to guide lost children out, until the mist twisted his shadow into a Tikbalang. His guni-guni scrambles your eyes during a fight—watch the numbers closely when you miss a coin toss, and never rush your clicks."
    },
    {
      id:'lore_4', x:39.0, z:-56.0,
      title:'IV. Kumpisal sa Kapilya (Manananggal)',
      date:'Nobyembre 5, 1995',
      text:"I locked the chapel doors, yet wings still beat above the rafters. She drinks lifeblood whenever a wanderer fails to dodge her claws. Aling Nena swears Asin at Bawang (Blessed Salt) forces the Barya ng Tadhana to strike true before she can heal."
    },
    {
      id:'lore_5', x:-30.0, z:-86.0,
      title:'V. Laruan sa Paaralan (Tiyanak)',
      date:'Nobyembre 7, 1995',
      text:"If you hear a baby crying from the abandoned Barrio School, do not let pity blind you. The Tiyanak hides malice behind innocence—even during a battle dodge, it plants a cursed red skull among your steps. Touching that decoy brings instant agony."
    },
    {
      id:'lore_6', x:26.0, z:-92.0,
      title:'VI. Usok sa Balete (Kapre)',
      date:'Nobyembre 9, 1995',
      text:"Old Kanor still sits high in the Giant Balete beside the creek, his cigar glowing like a coal in the dark. He respects courage and Tabako incense—burning Tabako clears his suffocating smoke and steadies your hands when dodging."
    },
    {
      id:'lore_7', x:-3.5, z:-124.0,
      title:'VII. Ang Huling Taya (The Final Wager)',
      date:'Oktubre 31, ???',
      text:"Wait—the handwriting on this final page is YOURS. You drove back to Sitio Tao-Gila tonight to settle the 1995 blood debt once and for all. When you open the chest inside the Stick Mansion, you can pocket the coin to walk away alone... or shatter it to free every trapped soul."
    }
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
    LORE_NOTES:LORE_NOTES, SHRINES:SHRINES, WELL_POS:WELL_POS, BALETE_POS:BALETE_POS,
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
    btnSaltStore:function(){return btnSaltStore;}, btnTabakoStore:function(){return btnTabakoStore;}, btnAskStore:function(){return btnAskStore;},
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
    typeWrite:typeWrite, updateHUD:updateHUD, showHUD:showHUD, takeDmg:takeDmg, heal:heal,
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
