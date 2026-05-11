/* ============================================================
   TAO-GILA ENGINE — Part 1: Core (Config, State, Audio, Textures, Init)
   ============================================================ */
(function () {
  'use strict';

  /* ---------- CONFIG ---------- */
  var EYE = 1.6, SPD = 0.035, MSENS = 0.003;
  var BOB_S = 10, BOB_A = 0.032, BOB_R = 0.01;
  var NEAR_TABLE = 3.5, NEAR_DOOR = 2.0, NEAR_BLDG = 3.0;

  /* ---------- STATE ---------- */
  var S = { BED_WALK:0, BED_NEAR_T:1, BED_NEAR_D:2, ANIM:3, TABLE:4, TOWN_WALK:5, TOWN_NEAR:6, BATTLE:7, STORE:8, ENDING:9, DEAD:10 };
  var state = S.BED_WALK;
  var playerHP = 10, maxHP = 10, keysCollected = [], monstersDefeated = [];
  var storeUsed = false, hasCharm = false, hasCoin = false, hasMap = false, curMonster = null, monsterHP = 0;
  var dodgeActive = false, dodgeTimer = 0, dodgeSequence = [], dodgeTarget = [];
  var yaw = 0, pitch = 0, bobT = 0, walking = false;
  var keys = {}, drag = false, dx = 0, dy = 0;
  var camAnim = { on:false, t:0, sp:null, sy:0, spitch:0 };
  var trans = false, battleActive = false, turnCount = 0;
  var nearBldgId = null;
  var TBL = new THREE.Vector3(0, 0, 0);
  var DOOR = new THREE.Vector3(0, EYE, -5.5);

  /* ---------- THREE ---------- */
  var sceneBed, sceneTown, sceneBattle, sceneStore, sceneEnd;
  var curScene, cam, ren;
  var coinMesh = null, coinFlipping = false, coinVel = 0, coinAngle = 0, coinPhase = 0, coinResult = null, coinCB = null;

  /* ---------- DOM ---------- */
  var canvasW, walkUI, pSign, pX, pBldg, pBldgMsg;
  var hud, hudHP, hudKeys, hudCharm, keyCount;
  var noteUI, notePaper, noteText, noteDismiss;
  var battleUI, monImg, monName, monHPel, batText, batChoices, batResult;
  var storeUI, storeText, storeMenu;
  var endUI, endTyped, credits, creditsCoin;
  var fadeOv, deathScreen;
  var coinAcquiredUI, coinSpinWrap;
  var coinPickupUI, btnPickup, btnContinueCoin, btnHeal, btnCharm, btnLeave;
  var btnHeads, btnTails;
  var mapUI, mapAcquiredUI, btnContinueMap;
  var dodgeUI, dodgeTiles, dodgeTimerBar, dodgeTimerText;
  var storePortrait;

  function $(id) { return document.getElementById(id); }
  function cacheDom() {
    canvasW=$('canvas-wrap'); walkUI=$('walk-ui'); pSign=$('pixel-sign');
    pX=$('prompt-x'); pBldg=$('prompt-building');
    pBldgMsg = pBldg ? pBldg.querySelector('.building-msg') : null;
    hud=$('hud'); hudHP=$('hud-health'); hudKeys=$('hud-keys'); hudCharm=$('hud-charm'); keyCount=$('key-count');
    noteUI=$('note-ui'); notePaper=$('note-paper'); noteText=$('note-text'); noteDismiss=$('note-dismiss');
    battleUI=$('battle-ui'); monImg=$('monster-img'); monName=$('monster-name'); monHPel=$('monster-hp');
    batText=$('battle-text'); batChoices=$('battle-choices'); batResult=$('battle-result');
    storeUI=$('store-ui'); storeText=$('store-text'); storeMenu=$('store-menu');
    endUI=$('ending-ui'); endTyped=$('ending-typed'); credits=$('credits'); creditsCoin=$('credits-coin');
    fadeOv=$('fade-overlay'); deathScreen=$('death-screen');
    coinAcquiredUI=$('coin-acquired-ui'); coinSpinWrap=$('coin-spin-wrap');
    coinPickupUI=$('coin-pickup-ui'); btnPickup=$('btn-pickup'); btnContinueCoin=$('btn-continue-coin');
    btnHeal=$('btn-heal'); btnCharm=$('btn-charm'); btnLeave=$('btn-leave');
    btnHeads=$('btn-heads'); btnTails=$('btn-tails');
    mapUI=$('map-ui'); mapAcquiredUI=$('map-acquired-ui'); btnContinueMap=$('btn-continue-map');
    dodgeUI=$('dodge-ui'); dodgeTiles=$('dodge-tiles'); dodgeTimerBar=$('dodge-timer-bar'); dodgeTimerText=$('dodge-timer-text');
    storePortrait=$('store-npc-portrait');
  }

  /* ---------- AUDIO ---------- */
  var actx, ambGain;
  function ac() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); return actx; }
  function unlockAudio() { try { if (ac().state==='suspended') ac().resume(); } catch(e){} }

  function initAmbient() {
    var c = ac(); ambGain = c.createGain(); ambGain.gain.value = 0; ambGain.connect(c.destination);
    var buf = c.createBuffer(1, c.sampleRate*5, c.sampleRate);
    var d = buf.getChannelData(0); for (var i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    var src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    var filt = c.createBiquadFilter(); filt.type='bandpass'; filt.frequency.value=6500; filt.Q.value=15;
    var lfo = c.createOscillator(); lfo.frequency.value=15;
    var lg = c.createGain(); lg.gain.value=0.5; lfo.connect(lg.gain); lfo.start();
    src.connect(filt); filt.connect(lg); lg.connect(ambGain); src.start();
  }
  function setAmbient(vol) {
    if (!ambGain) initAmbient();
    if (ambGain) ambGain.gain.setTargetAtTime(vol, ac().currentTime, 1);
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
        g=c.createGain();g.gain.setValueAtTime(0.04,now);g.gain.exponentialRampToValueAtTime(0.001,now+0.02);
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
    if (typeTimer) clearTimeout(typeTimer); typeIsTyping=true; typeCB=cb; el.textContent=''; var i=0;
    (function tick(){ if(i<text.length){ var ch=text.charAt(i); el.textContent+=ch; i++;
      snd('type'); var delay=spd+(Math.random()*20); if(ch==='.')delay=300;else if(ch===','||ch==='?')delay=200;
      typeTimer=setTimeout(tick,delay);} else { typeIsTyping=false; if(typeCB){var c=typeCB;typeCB=null;c();} }
    })();
  }

  /* ---------- HUD ---------- */
  function updateHUD() {
    if (!hudHP) return;
    var h=''; for(var i=0;i<maxHP;i++) h+='<span class="hrt '+(i<playerHP?'full':'empty')+'">&#9829;</span>';
    hudHP.innerHTML=h;
    if(keyCount) keyCount.textContent=keysCollected.length;
    if(hudCharm) hudCharm.classList.toggle('hidden',!hasCharm);
    var hm=$('hud-map'); if(hm) hm.classList.toggle('hidden',!hasMap);
  }
  function showHUD() { if(hud){hud.classList.remove('hidden');updateHUD();} }
  function takeDmg(n) {
    playerHP=Math.max(0,playerHP-n); updateHUD();
    if(playerHP<=0){
      if(hasCharm){
        hasCharm=false; playerHP=1; updateHUD();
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
    for(var y=0;y<h;y+=ph){var v=Math.random()*18-9;
      ctx.fillStyle='rgb('+Math.round(br+v)+','+Math.round(bg+v*0.7)+','+Math.round(bb+v*0.5)+')';
      ctx.fillRect(0,y,w,ph-1); ctx.fillStyle='rgba(0,0,0,0.2)'; ctx.fillRect(0,y+ph-1,w,1);
      for(var i=0;i<12;i++){var gy=y+Math.random()*ph;ctx.strokeStyle='rgba(0,0,0,'+(Math.random()*0.05)+')';
        ctx.lineWidth=0.8;ctx.beginPath();for(var px=0;px<w;px+=15)ctx.lineTo(px,gy+Math.sin(px*0.03)*2);ctx.stroke();}}
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
  }

  /* ---------- NOTE PAPER TEXTURE (shared by 3D mesh + reading UI) ---------- */
  function generateNotePaper(w, h) {
    var c=document.createElement('canvas'); c.width=w; c.height=h;
    var ctx=c.getContext('2d');
    // Gradient parchment background
    var grad=ctx.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,'#d4c9a8'); grad.addColorStop(0.5,'#c4b898'); grad.addColorStop(1,'#b8a880');
    ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);
    // Subtle circular water-stains
    ctx.globalAlpha=0.15;
    ctx.fillStyle='#b8a880';
    for(var i=0;i<30;i++){ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*(w*0.05),0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#a09070';
    for(var i=0;i<15;i++){ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*(w*0.025),0,Math.PI*2);ctx.fill();}
    ctx.globalAlpha=1.0;
    return c;
  }

  /* ---------- MONSTERS ---------- */
  var MON = {
    tikbalang:{id:'tikbalang',name:'Tikbalang',hp:2,img:'assets/monsters/tikbalang.png',loc:'Bahay ni Mang Teban',
      open:"Ha! Another lost soul. You think anything can stop ME? Nothing can stop me!",
      dmg:["Ngh--! Lucky throw...","You dare wound me?!"],
      taunt:["Wrong! The coin knows you're weak.","Pathetic.","Hah! Even fate is against you."],
      death:"No... impossible... The key is yours. But the others won't fall so easily.",color:0x8b0000},
    tiyanak:{id:'tiyanak',name:'Tiyanak',hp:2,img:'assets/monsters/tiyanak.png',loc:'Abandoned School',
      open:"...help me... Will you hold me? [laughs] Or will you FLIP for your life?",
      dmg:["[screeches] That HURT!","Waaah! Stop it! ...keep going. I DARE you."],
      taunt:["[giggles] Wrong guess!","Tee-hee! You're so bad at this!"],
      death:"I just wanted someone to play with... take the key...",color:0x336633},
    manananggal:{id:'manananggal',name:'Manananggal',hp:2,img:'assets/monsters/manananggal.png',loc:'Old Chapel',
      open:"Such warm blood... I can smell your fear. Let's play.",
      dmg:["Aagh! My wings--!","The pain only makes me hungrier!"],
      taunt:["Wrong choice, darling.","Mmm... fear and failure."],
      death:"My wings... I can't fly... Take the key.",color:0x660033},
    kapre:{id:'kapre',name:'Kapre',hp:2,img:'assets/monsters/kapre.png',loc:"Fisherman's Shack",
      open:"You woke me from a good smoke. This better be worth it.",
      dmg:["Not bad... you got spirit.","That stung. Now I'm paying attention."],
      taunt:["[laughs deeply] Wrong.","The coin disagrees."],
      death:"Fair fight. Here's your key. The one in the mansion... be careful.",color:0x334400},
    diwata:{id:'diwata',name:'Diwata ng Dilim',hp:5,img:'assets/monsters/diwata.png',loc:'The Stick Mansion',isBoss:true,
      open:"You collect keys as if doors lead somewhere. Do you even remember home?",
      dmg:["Interesting... the coin responds to you.","Pain is temporary. Darkness is eternal.","Each wound makes me more certain..."],
      taunt:["The coin sees through you.","Fate is not your ally.","Every wrong guess pulls you deeper."],
      death:"The coin has chosen. The door is yours. But Tao-Gila never truly lets go.",
      curse:"I curse your coin! Let it betray you!", edge:"The coin refuses to choose!",color:0x220044},
  };

  /* ---------- BUILDINGS ---------- */
  var BLDGS = [
    {id:'home', x:0, z:5, w:4, d:3, name:"Your House", type:'safe', icon:'house'},
    {id:'tikbalang', x:-12, z:-20, w:4, d:3, name:"Bahay ni Mang Teban", type:'monster', monster:'tikbalang', icon:'hut'},
    {id:'manananggal', x:10, z:-45, w:4, d:3, name:"Old Chapel", type:'monster', monster:'manananggal', icon:'cross'},
    {id:'tiyanak', x:-15, z:-70, w:4, d:3, name:"Abandoned School", type:'monster', monster:'tiyanak', icon:'school'},
    {id:'sarisari', x:8, z:-95, w:4, d:3, name:"Sari-Sari Store", type:'store', icon:'store'},
    {id:'kapre', x:-10, z:-120, w:4, d:3, name:"Fisherman's Shack", type:'monster', monster:'kapre', icon:'shack'},
    {id:'mansion', x:0, z:-155, w:6, d:4, name:"The Stick Mansion", type:'boss', icon:'mansion'},
  ];

  var TRAIL_POINTS = [
    {x:0, z:5}, {x:0, z:-5}, {x:-5, z:-15}, {x:-10, z:-20},
    {x:-5, z:-30}, {x:5, z:-40}, {x:8, z:-45},
    {x:5, z:-55}, {x:-5, z:-65}, {x:-12, z:-70},
    {x:-5, z:-80}, {x:5, z:-90}, {x:6, z:-95},
    {x:0, z:-105}, {x:-5, z:-115}, {x:-8, z:-120},
    {x:-2, z:-135}, {x:0, z:-145}, {x:0, z:-155}
  ];

  // Expose to window for Part 2/3
  window.TG = {
    S:S, MON:MON, BLDGS:BLDGS, TRAIL_POINTS:TRAIL_POINTS, EYE:EYE, SPD:SPD, MSENS:MSENS, BOB_S:BOB_S, BOB_A:BOB_A, BOB_R:BOB_R,
    NEAR_TABLE:NEAR_TABLE, NEAR_DOOR:NEAR_DOOR, NEAR_BLDG:NEAR_BLDG, TBL:TBL, DOOR:DOOR,
    // State
    get state(){return state;}, set state(v){state=v;},
    get playerHP(){return playerHP;}, set playerHP(v){playerHP=v;},
    get maxHP(){return maxHP;},
    get keysCollected(){return keysCollected;},
    get monstersDefeated(){return monstersDefeated;},
    get storeUsed(){return storeUsed;}, set storeUsed(v){storeUsed=v;},
    get hasCharm(){return hasCharm;}, set hasCharm(v){hasCharm=v;},
    get hasCoin(){return hasCoin;}, set hasCoin(v){hasCoin=v;},
    get hasMap(){return hasMap;}, set hasMap(v){hasMap=v;},
    get playerName(){ return sessionStorage.getItem('taoGilaPlayerName') || 'Wanderer'; },
    get curMonster(){return curMonster;}, set curMonster(v){curMonster=v;},
    get monsterHP(){return monsterHP;}, set monsterHP(v){monsterHP=v;},
    get trans(){return trans;}, set trans(v){trans=v;},
    get battleActive(){return battleActive;}, set battleActive(v){battleActive=v;},
    get turnCount(){return turnCount;}, set turnCount(v){turnCount=v;},
    get nearBldgId(){return nearBldgId;}, set nearBldgId(v){nearBldgId=v;},
    get dodgeActive(){return dodgeActive;}, set dodgeActive(v){dodgeActive=v;},
    get dodgeTimer(){return dodgeTimer;}, set dodgeTimer(v){dodgeTimer=v;},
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
    keys:keys, drag:drag, isMobile:('ontouchstart' in window && screen.width < 1024),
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
    // DOM
    canvasW:function(){return canvasW;},
    fadeOv:function(){return fadeOv;}, deathScreen:function(){return deathScreen;},
    walkUI:function(){return walkUI;}, pSign:function(){return pSign;},
    pX:function(){return pX;}, pBldg:function(){return pBldg;}, pBldgMsg:function(){return pBldgMsg;},
    noteUI:function(){return noteUI;}, notePaper:function(){return notePaper;}, noteText:function(){return noteText;}, noteDismiss:function(){return noteDismiss;},
    battleUI:function(){return battleUI;}, monImg:function(){return monImg;}, monName:function(){return monName;},
    monHPel:function(){return monHPel;}, batText:function(){return batText;}, batChoices:function(){return batChoices;},
    batResult:function(){return batResult;},
    storeUI:function(){return storeUI;}, storeText:function(){return storeText;}, storeMenu:function(){return storeMenu;},
    endUI:function(){return endUI;}, endTyped:function(){return endTyped;}, credits:function(){return credits;},
    creditsCoin:function(){return creditsCoin;},
    coinAcquiredUI:function(){return coinAcquiredUI;},
    coinSpinWrap:function(){return coinSpinWrap;},
    coinPickupUI:function(){return coinPickupUI;},
    btnPickup:function(){return btnPickup;}, btnContinueCoin:function(){return btnContinueCoin;},
    btnHeal:function(){return btnHeal;}, btnCharm:function(){return btnCharm;}, btnLeave:function(){return btnLeave;},
    btnHeads:function(){return btnHeads;}, btnTails:function(){return btnTails;},
    mapUI:function(){return mapUI;}, mapAcquiredUI:function(){return mapAcquiredUI;}, btnContinueMap:function(){return btnContinueMap;},
    dodgeUI:function(){return dodgeUI;}, dodgeTiles:function(){return dodgeTiles;}, dodgeTimerBar:function(){return dodgeTimerBar;}, dodgeTimerText:function(){return dodgeTimerText;},
    storePortrait:function(){return storePortrait;},
    // Functions
    ac:ac, unlockAudio:unlockAudio, snd:snd, setAmbient:setAmbient,
    typeWrite:typeWrite, updateHUD:updateHUD, showHUD:showHUD, takeDmg:takeDmg, heal:heal,
    woodTex:woodTex, cacheDom:cacheDom, generateNotePaper:generateNotePaper,
    collectKey: function(id) {
      if(keysCollected.indexOf(id)<0) keysCollected.push(id);
      if(monstersDefeated.indexOf(id)<0) monstersDefeated.push(id);
      updateHUD();
    },
    resetForDeath: function() { playerHP=maxHP; curMonster=null; nearBldgId=null; },
  };
})();
