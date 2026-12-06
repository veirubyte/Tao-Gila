/* game_logic.js — Movement, Input, Dynamic Light Pool, Tactical Battle, Store, Journal, Map, Dual Endings */
(function(){
var G=window.TG,S=G.S;
var stepT=0, lastFrameTime=Date.now(), storeAskIdx=0;

G.calibrateViewport = function(){
  if (!G.cam) return;
  var w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
  var aspect = w / h;
  G.cam.fov = (aspect < 1.0) ? Math.min(84, Math.round(62 / Math.pow(aspect, 0.38))) : 62;
  G.cam.aspect = aspect;
  G.cam.updateProjectionMatrix();

  // Keep held 3D Gasera cleanly visible in lower-right corner across portrait/landscape/desktop
  G._lanternBaseX  = aspect < 0.65 ? 0.115 : aspect < 1.0 ? 0.18 : 0.31;
  G._lanternFlareX = aspect < 0.65 ? 0.055 : aspect < 1.0 ? 0.10 : 0.17;
  G._lanternBaseY  = aspect < 0.75 ? -0.25 : -0.28;
};

G.initGame=function(){
  G.cacheDom();

  G.cam=new THREE.PerspectiveCamera(62,innerWidth/Math.max(1,innerHeight),0.1,260);
  G.cam.position.set(0,G.EYE,4); G.cam.rotation.order='YXZ';
  G.calibrateViewport();
  G.ren=new THREE.WebGLRenderer({antialias:!G.isMobile});
  G.ren.setSize(innerWidth,innerHeight); G.ren.setPixelRatio(Math.min(devicePixelRatio,2));
  G.ren.shadowMap.enabled=true; G.ren.shadowMap.type=THREE.PCFSoftShadowMap;
  G.ren.toneMapping=THREE.ACESFilmicToneMapping; G.ren.toneMappingExposure=G.isMobile?0.94:0.84;
  G.ren.outputEncoding=THREE.sRGBEncoding;
  G.canvasW().appendChild(G.ren.domElement);

  G.buildBedroom(); G.buildTown(); G.buildBattleRoom(); G.buildStore(); G.buildEnding();
  initCompass();

  var loadedSave = G.loadProgress();
  bind();

  if (loadedSave) {
    // Resume directly in Barangay Plaza / near house with saved items & keys
    if (G.monstersDefeated.length > 0) G.firstBattle = false;
    syncWorldStateVisuals();
    G.curScene = G.sceneTown;
    G.cam.position.set(0, G.EYE, 12);
    G.yaw = 0; G.pitch = 0; applyCam();
    G.state = S.TOWN_WALK;
    G.showHUD();
    G.setAmbient(0.04);
    G.setTownAmbience(true);
    toggleWhisper(true);
    if (G.pSign()) G.pSign().style.opacity = '0';
    G.fadeOv().classList.remove('active');
    loop();
  } else {
    G.curScene=G.sceneBed; G.state=S.ANIM;
    G.setAmbient(0.02);
    loop();
    startAwakening();
  }
};

function syncWorldStateVisuals(){
  // Hide collected lore notes, dim used shrines, ignite unlocked mansion braziers
  var ud = G.sceneTown && G.sceneTown.userData;
  if (!ud) return;
  if (ud.loreMeshes) {
    G.loreFound.forEach(function(id){
      if (ud.loreMeshes[id]) ud.loreMeshes[id].grp.visible = false;
    });
  }
  if (ud.shrineMeshes) {
    G.shrinesUsed.forEach(function(id){
      if (ud.shrineMeshes[id] && ud.shrineMeshes[id].halo) ud.shrineMeshes[id].halo.material.opacity = 0.12;
    });
  }
  if (ud.braziers) {
    var guardianCount = G.keysCollected.filter(function(k){ return k !== 'diwata'; }).length;
    for (var i = 0; i < ud.braziers.length; i++) {
      var lit = i < guardianCount;
      ud.braziers[i].lit = lit;
      ud.braziers[i].flame.visible = lit;
      ud.braziers[i].halo.visible = lit;
    }
  }
}

function initCompass(){
  var tr = G.compassTrack(); if (!tr) return;
  var marks = ['H','HS','S','TS','T','TK','K','HK'];
  var html = '';
  for (var rep = 0; rep < 3; rep++) {
    marks.forEach(function(m, idx){
      html += '<span class="cmp-mark' + (idx%2===0?' cardinal':'') + '">' + m + '</span>';
    });
  }
  tr.innerHTML = html;
}

function updateCompass(){
  var tr = G.compassTrack(); if (!tr || !G.hudCompass()) return;
  if (G.state !== S.TOWN_WALK && G.state !== S.TOWN_NEAR) return;
  // yaw=0 faces -Z (North / Hilaga). Increasing yaw turns left (West / Kanluran).
  var deg = ((-G.yaw * 180 / Math.PI) % 360 + 360) % 360;
  var trackW = 8 * 44; // 352px per full 360 cycle
  var centerOffset = 110; // half of #hud-compass width (220px)
  var px = centerOffset - 22 - trackW - (deg / 360) * trackW;
  tr.style.transform = 'translateX(' + px.toFixed(1) + 'px)';
}

function startAwakening(){
  G.trans=true; G.fadeOv().classList.add('active');
  G.cam.position.set(4.2, G.EYE-0.4, 4.2);
  G.yaw=Math.PI/2.5; G.pitch=Math.PI/4;
  applyCam();

  setTimeout(function(){
    G.fadeOv().style.transition='opacity 0.4s';
    G.fadeOv().classList.remove('active');
    snd('step');
    setTimeout(function(){
      G.fadeOv().classList.add('active');
      setTimeout(function(){
        G.fadeOv().style.transition='opacity 1s ease';
        G.fadeOv().classList.remove('active');

        G.camAnim.on=true; G.camAnim.type='wake'; G.camAnim.t=0;
        G.camAnim.sp=G.cam.position.clone();
        G.camAnim.sy=G.yaw; G.camAnim.spitch=G.pitch;

        var sitUp = setInterval(function(){
          G.camAnim.t+=0.02;
          var t = G.camAnim.t;
          if (t > 1) t = 1;
          var easeT = 1 - Math.pow(1 - t, 3);

          var ep=new THREE.Vector3(3.5, G.EYE, 3.5);
          G.cam.position.lerpVectors(G.camAnim.sp,ep,easeT);
          var toTable = Math.atan2(ep.x - G.TBL.x, ep.z - G.TBL.z);
          G.yaw = G.camAnim.sy + (toTable - G.camAnim.sy)*easeT;
          G.pitch = G.camAnim.spitch + (0 - G.camAnim.spitch)*easeT;

          G.cam.rotation.y = G.yaw;
          G.cam.rotation.x = G.pitch;

          if(t>=1){
            clearInterval(sitUp);
            G.camAnim.on=false;
            G.state=S.BED_WALK;
            G.trans=false;
            G.fadeOv().style.transition='opacity 0.6s ease';
          }
        }, 16);
      }, 500);
    }, 200);
  }, 1000);
}

/* ---- MOVEMENT ---- */
function move(){
  if(G.state===S.ANIM||G.state===S.TABLE||G.state===S.BATTLE||G.state===S.STORE||G.state===S.ENDING||G.state===S.DEAD||G.state===S.LORE||G.state===S.ENDING_CHOICE||G.camAnim.on||G.trans)return;
  var cam=G.cam,fwd=new THREE.Vector3();cam.getWorldDirection(fwd);fwd.y=0;fwd.normalize();
  var rt=new THREE.Vector3();rt.crossVectors(fwd,new THREE.Vector3(0,1,0)).normalize();
  var w=false;
  if(G.keys['ArrowUp']||G.keys['w']||G.keys['W']){cam.position.addScaledVector(fwd,G.SPD);w=true;}
  if(G.keys['ArrowDown']||G.keys['s']||G.keys['S']){cam.position.addScaledVector(fwd,-G.SPD);w=true;}
  if(G.keys['ArrowLeft']||G.keys['a']||G.keys['A']){cam.position.addScaledVector(rt,-G.SPD);w=true;}
  if(G.keys['ArrowRight']||G.keys['d']||G.keys['D']){cam.position.addScaledVector(rt,G.SPD);w=true;}

  if(G.curScene===G.sceneBed){
    cam.position.x=Math.max(-5,Math.min(5,cam.position.x));
    cam.position.z=Math.max(-5.5,Math.min(5,cam.position.z));
    var dp=new THREE.Vector2(cam.position.x,cam.position.z);
    if(dp.length()<0.8){dp.normalize().multiplyScalar(0.8);cam.position.x=dp.x;cam.position.z=dp.y;}
  } else if(G.curScene===G.sceneTown){
    cam.position.x=Math.max(-70,Math.min(70,cam.position.x));
    cam.position.z=Math.max(-152,Math.min(26,cam.position.z));
    for(var i=0; i<G.BLDGS.length; i++){
      var b = G.BLDGS[i];
      var bw = b.id==='mansion' ? b.w+6 : b.w;
      var pad = 0.55;
      var minX = b.x - bw/2 - pad, maxX = b.x + bw/2 + pad;
      var minZ = b.z - b.d/2 - pad, maxZ = b.z + b.d/2 + pad;
      if(cam.position.x>minX && cam.position.x<maxX && cam.position.z>minZ && cam.position.z<maxZ){
        var d1=cam.position.x-minX, d2=maxX-cam.position.x, d3=cam.position.z-minZ, d4=maxZ-cam.position.z;
        var m=Math.min(d1,d2,d3,d4);
        if(m===d1) cam.position.x=minX;
        else if(m===d2) cam.position.x=maxX;
        else if(m===d3) cam.position.z=minZ;
        else if(m===d4) cam.position.z=maxZ;
      }
    }
    // Wishing Well & Giant Balete solid cylinders
    [G.WELL_POS, G.BALETE_POS].forEach(function(obs){
      var dx = cam.position.x - obs.x, dz = cam.position.z - obs.z;
      var d = Math.sqrt(dx*dx + dz*dz);
      if (d < obs.r && d > 0.001) {
        cam.position.x = obs.x + (dx/d)*obs.r;
        cam.position.z = obs.z + (dz/d)*obs.r;
      }
    });
    // Trees, boulders, utility poles, carts (solid circles from scene)
    var solids = G.sceneTown.userData.solidObstacles;
    if (solids) {
      for (var so = 0; so < solids.length; so++) {
        var sob = solids[so];
        var sdx = cam.position.x - sob.x, sdz = cam.position.z - sob.z;
        var sd = Math.sqrt(sdx*sdx + sdz*sdz);
        if (sd < sob.r + 0.25 && sd > 0.001) {
          cam.position.x = sob.x + (sdx/sd)*(sob.r + 0.25);
          cam.position.z = sob.z + (sdz/sd)*(sob.r + 0.25);
        }
      }
    }
  }

  if(w){
    G.bobT+=G.BOB_S*0.016; cam.position.y=G.EYE+Math.sin(G.bobT)*G.BOB_A;
    cam.rotation.z=Math.sin(G.bobT*0.5)*G.BOB_R; G.walking=true;
    stepT+=0.016; if(stepT>0.38){snd('step');stepT=0;}
  } else {
    cam.position.y+=(G.EYE-cam.position.y)*0.08; cam.rotation.z*=0.9;
    if(G.walking){G.bobT=0;G.walking=false;stepT=0;}
  }
}
function applyCam(){if(!G.camAnim.on){G.cam.rotation.y=G.yaw;G.cam.rotation.x=G.pitch;}}

/* ---- PROXIMITY ---- */
function checkNear(){
  var cam=G.cam;
  if(G.curScene===G.sceneBed&&G.state<=S.BED_NEAR_D){
    var dT=cam.position.distanceTo(new THREE.Vector3(G.TBL.x,G.EYE,G.TBL.z));
    var dD=cam.position.distanceTo(new THREE.Vector3(G.DOOR.x,G.EYE,G.DOOR.z));

    if(dD < 0.7){
      if(!G.hasCoin) {
        if(G.state!==S.BED_NEAR_D){
          G.state=S.BED_NEAR_D; hide(G.pX());
          if(G.pBldgMsg()) G.pBldgMsg().textContent = "Inspect the table first before stepping outside";
          show(G.pBldg());
        }
      } else if(!G.trans) {
        hide(G.pBldg());
        enterTown(); return;
      }
    } else {
      var targetPos = new THREE.Vector3(G.TBL.x, 0.8, G.TBL.z);
      var dirToT = new THREE.Vector3().subVectors(targetPos, cam.position).normalize();
      var camDir = new THREE.Vector3(); cam.getWorldDirection(camDir);
      var facingT = camDir.dot(dirToT) > 0.65;

      if(dT < 2.6 && facingT && !G.hasCoin){
        if(G.state!==S.BED_NEAR_T){G.state=S.BED_NEAR_T;show(G.pX());hide(G.pBldg());}
      } else {
        if(G.state!==S.BED_WALK){G.state=S.BED_WALK;hide(G.pX());hide(G.pBldg());}
      }
    }
    if(G.pSign())G.pSign().style.opacity=Math.max(0,1-1.5/Math.min(dT,dD));
  }

  if(G.curScene===G.sceneTown&&(G.state===S.TOWN_WALK||G.state===S.TOWN_NEAR)){
    var nearestType=null, nearestObj=null, nd=999;

    // 1. Building doors
    var doors=G.sceneTown.userData.bldgDoors;
    for(var i=0;i<doors.length;i++){
      var d=cam.position.distanceTo(doors[i].pos);
      if(d<G.NEAR_BLDG && d<nd){nd=d; nearestType='bldg'; nearestObj=doors[i];}
    }
    // 2. Unread Lore Pages
    G.LORE_NOTES.forEach(function(ln){
      if(G.loreFound.indexOf(ln.id)>=0) return;
      var d=Math.hypot(cam.position.x-ln.x, cam.position.z-ln.z);
      if(d<G.NEAR_PROP && d<nd){nd=d; nearestType='lore'; nearestObj=ln;}
    });
    // 3. Unused Candle Shrines
    G.SHRINES.forEach(function(sh){
      if(G.shrinesUsed.indexOf(sh.id)>=0) return;
      var d=Math.hypot(cam.position.x-sh.x, cam.position.z-sh.z);
      if(d<G.NEAR_PROP && d<nd){nd=d; nearestType='shrine'; nearestObj=sh;}
    });
    // 4. Town Spirit NPCs
    if (G.NPCS) {
      G.NPCS.forEach(function(npc){
        var d=Math.hypot(cam.position.x-npc.x, cam.position.z-npc.z);
        if(d<G.NEAR_PROP && d<nd){nd=d; nearestType='npc'; nearestObj=npc;}
      });
    }

    if(nearestType==='bldg'){
      var b=nearestObj.data;
      var guardianKeys = G.keysCollected.filter(function(k){return k!=='diwata';}).length;
      var canE=false, msg='';
      if(b.type==='safe') { canE=true; msg='[X] Enter '+b.name; }
      else if(b.type==='store') { canE=true; msg='[X] Enter '+b.name; }
      else if(b.type==='monster') { canE=G.monstersDefeated.indexOf(b.monster)<0; msg=canE?'[X] Confront '+b.name:b.name+' (Cleared)'; }
      else if(b.type==='boss') { canE=guardianKeys>=4; msg=canE?'[X] Enter '+b.name:'Locked — Need '+guardianKeys+'/4 Guardian Keys'; }

      if(nd < 0.7 && canE && !G.trans) {
        G.nearBldgId = nearestObj.id; G.nearLoreId = null; G.nearShrineId = null; G.nearNpcId = null;
        enterBuilding();
        return;
      }
      G.nearBldgId = nearestObj.id; G.nearLoreId = null; G.nearShrineId = null; G.nearNpcId = null;
      G.state = S.TOWN_NEAR;
      if(b.id !== 'home') {
        if(G.pBldgMsg() && G.pBldgMsg().textContent!==msg) G.pBldgMsg().textContent=msg;
        show(G.pBldg());
      } else {
        hide(G.pBldg());
      }
    } else if(nearestType==='lore'){
      G.nearLoreId = nearestObj.id; G.nearBldgId = null; G.nearShrineId = null; G.nearNpcId = null;
      G.state = S.TOWN_NEAR;
      var lmsg = '[X] Read Torn Page: ' + nearestObj.title;
      if(G.pBldgMsg() && G.pBldgMsg().textContent!==lmsg) G.pBldgMsg().textContent=lmsg;
      show(G.pBldg());
    } else if(nearestType==='shrine'){
      G.nearShrineId = nearestObj.id; G.nearBldgId = null; G.nearLoreId = null; G.nearNpcId = null;
      G.state = S.TOWN_NEAR;
      var smsg = '[X] Offer Prayer at ' + nearestObj.name + ' (+2 Pilak, +1 HP)';
      if(G.pBldgMsg() && G.pBldgMsg().textContent!==smsg) G.pBldgMsg().textContent=smsg;
      show(G.pBldg());
    } else if(nearestType==='npc'){
      G.nearNpcId = nearestObj.id; G.nearBldgId = null; G.nearLoreId = null; G.nearShrineId = null;
      G.state = S.TOWN_NEAR;
      var nmsg = '[X] Speak with ' + nearestObj.name;
      if(G.pBldgMsg() && G.pBldgMsg().textContent!==nmsg) G.pBldgMsg().textContent=nmsg;
      show(G.pBldg());
    } else {
      if(G.state===S.TOWN_NEAR){G.state=S.TOWN_WALK;G.nearBldgId=null;G.nearLoreId=null;G.nearShrineId=null;G.nearNpcId=null;hide(G.pBldg());}
    }
  }
}

/* ---- TRANSITIONS ---- */
function startDown(){
  if(G.trans)return; G.trans=true; snd('click');
  G.camAnim.on = true; G.camAnim.t = 0; G.camAnim.type = 'table';
  G.camAnim.sp = G.cam.position.clone();
  G.camAnim.sy = G.yaw; G.camAnim.spitch = G.pitch;
  hide(G.pX());
  G.notePaper().style.backgroundImage = "url('assets/note_tattered.png?v=20261206b')";
  G.notePaper().style.backgroundSize = 'contain';
  G.notePaper().style.backgroundPosition = 'center';
}
function tickDown(){
  if(!G.camAnim.on || G.camAnim.type !== 'table') return;
  G.camAnim.t += 0.008;
  var t = G.camAnim.t < 0.5 ? 4 * G.camAnim.t * G.camAnim.t * G.camAnim.t : 1 - Math.pow(-2 * G.camAnim.t + 2, 3) / 2;
  if(t > 1) t = 1;

  var ep = new THREE.Vector3(0.1, 1.75, 0.0);
  G.cam.position.lerpVectors(G.camAnim.sp, ep, t);
  G.yaw = G.camAnim.sy + (0 - G.camAnim.sy) * t;
  G.pitch = G.camAnim.spitch + (-Math.PI / 2 - G.camAnim.spitch) * t;
  G.cam.rotation.y = G.yaw; G.cam.rotation.x = G.pitch;

  if(t >= 0.8) G.fadeOv().style.opacity = (t - 0.8) / 0.2;

  if(G.camAnim.t >= 1){
    G.camAnim.on = false;
    G.fadeOv().classList.add('active');
    setTimeout(function(){
      G.walkUI().style.display = 'none';
      show(G.noteUI());
      var n3d = G.sceneBed.userData.note3d;
      if(n3d) n3d.visible = false;
      G.state = G.S.TABLE;
      G.noteText().textContent = '';
      show(G.noteDismiss());
      setTimeout(function(){
        G.fadeOv().classList.remove('active');
        G.fadeOv().style.opacity = '';
        G.trans = false;
      }, 400);
    }, 300);
  }
}

function standUp(){
  if(G.trans)return; G.trans=true; snd('click');
  G._paperMoving=false;
  var n3d = G.sceneBed.userData.note3d;
  if(n3d && !G.hasCoin){ n3d.visible=true; n3d.position.set(0.1,0.801,-0.1); n3d.rotation.set(-Math.PI/2,0,-0.05); }
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    hide(G.noteUI()); hide(G.coinAcquiredUI()); G.walkUI().style.display='';
    G.cam.position.set(0,G.EYE,2.0); G.yaw=0; G.pitch=0; G.state=S.BED_WALK;
    setTimeout(function(){
      G.fadeOv().classList.remove('active');
      G.trans=false;
    }, 400);
  }, 400);
}

function pickupCoin(){
  snd('glitch'); snd('correct');
  hide(G.coinPickupUI());
  if(G.sceneBed.userData.coin3d){G.sceneBed.remove(G.sceneBed.userData.coin3d);G.sceneBed.remove(G.sceneBed.userData.coinGlow);if(G.sceneBed.userData.coinHalo)G.sceneBed.remove(G.sceneBed.userData.coinHalo);}
  if(G.sceneBed.userData.lampGroup){G.sceneBed.userData.lampGroup.visible = false;}
  G.hasCoin = true;
  G.hasLantern = true;
  // Map is earned later from Aling Nena (not given for free at the start)
  var caItems = document.getElementById('coin-acquired-items');
  var caDesc = document.getElementById('coin-acquired-desc');
  if (caItems) caItems.innerHTML = 'Barya ng Tadhana &bull; Gasera';
  if (caDesc) {
    caDesc.innerHTML = G.isMobile
      ? 'Follow the overhead wires east to find a survivor\'s lamp. Tap <span style="color:var(--gold);">🏮</span> to raise your Gasera and <span style="color:var(--gold);">📜</span> for your Talaarawan journal.'
      : 'Flip the 1995 coin to banish what lurks in the mist. Follow the overhead wires east to find a survivor\'s lamp. Press <kbd>F</kbd> to raise your Gasera and <kbd>J</kbd> for your Talaarawan.';
  }
  G.showHUD();
  G.saveProgress();
  show(G.coinAcquiredUI());
  initUICoin();
}

var uiCoinScene, uiCoinRen, uiCoinCam, uiCoinMesh, uiCoinGroup, uiCoinAnimId;
function initUICoin(){
  var wrap = G.coinSpinWrap(); if(!wrap) return;
  if(!uiCoinRen){
    uiCoinScene = new THREE.Scene();
    uiCoinCam = new THREE.PerspectiveCamera(45, 1, 0.1, 10);
    uiCoinCam.position.z = 6;
    uiCoinRen = new THREE.WebGLRenderer({alpha:true, antialias:!G.isMobile});
    uiCoinRen.setSize(190, 190); uiCoinRen.setPixelRatio(G.isMobile ? 1 : window.devicePixelRatio);
    uiCoinRen.outputEncoding = THREE.sRGBEncoding;
    wrap.appendChild(uiCoinRen.domElement);

    var tl = new THREE.TextureLoader();
    var cFrontT = tl.load('assets/coin_front.png'); cFrontT.encoding = THREE.sRGBEncoding;
    var cBackT = tl.load('assets/coin_back.png'); cBackT.encoding = THREE.sRGBEncoding;
    var sideM = new THREE.MeshStandardMaterial({ color: 0xb09058, metalness: 0.85, roughness: 0.45 });
    var frontM = new THREE.MeshStandardMaterial({ map: cFrontT, metalness: 0.72, roughness: 0.38 });
    var backM = new THREE.MeshStandardMaterial({ map: cBackT, metalness: 0.72, roughness: 0.38 });

    uiCoinMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.15, 64), [sideM, frontM, backM]);
    uiCoinMesh.rotation.x = Math.PI/2;
    uiCoinGroup = new THREE.Group(); uiCoinGroup.add(uiCoinMesh); uiCoinScene.add(uiCoinGroup);

    // Warm colonial gold & mahogany lights (NO neon cyan/purple!)
    var l1 = new THREE.PointLight(0xffbb44, 1.8, 10); l1.position.set(-2, 2, 3); uiCoinScene.add(l1);
    var l2 = new THREE.PointLight(0xaa3311, 1.4, 10); l2.position.set(2, -2, 3); uiCoinScene.add(l2);
    uiCoinScene.add(new THREE.AmbientLight(0xffffff, 0.45));
  }

  if(uiCoinAnimId) cancelAnimationFrame(uiCoinAnimId);
  var clock = new THREE.Clock();
  (function anim(){
    if(!G.coinAcquiredUI().classList.contains('hidden')){
      uiCoinAnimId = requestAnimationFrame(anim);
      var t = clock.getElapsedTime();
      uiCoinGroup.rotation.y = t * 2.2;
      uiCoinGroup.position.y = Math.sin(t * 1.2) * 0.25;
      uiCoinRen.render(uiCoinScene, uiCoinCam);
    } else {
      uiCoinAnimId = null;
    }
  })();
}

var batCoinScene, batCoinRen, batCoinCam, batCoinMesh, batCoinGroup;
var coinHoldTime = 0;
function initBattleCoin(){
  var wrap = document.getElementById('battle-coin-wrap'); if(!wrap) return;
  if(!batCoinRen){
    batCoinScene = new THREE.Scene();
    batCoinCam = new THREE.PerspectiveCamera(55, 1, 0.1, 10);
    batCoinCam.position.z = 6;
    batCoinRen = new THREE.WebGLRenderer({alpha:true, antialias:!G.isMobile});
    batCoinRen.setSize(290, 290); batCoinRen.setPixelRatio(G.isMobile ? 1 : window.devicePixelRatio);
    batCoinRen.outputEncoding = THREE.sRGBEncoding;
    wrap.appendChild(batCoinRen.domElement);

    var tl = new THREE.TextureLoader();
    var cFrontT = tl.load('assets/coin_front.png'); cFrontT.encoding = THREE.sRGBEncoding;
    var cBackT = tl.load('assets/coin_back.png'); cBackT.encoding = THREE.sRGBEncoding;
    var sideM = new THREE.MeshStandardMaterial({ color: 0xb09058, metalness: 0.85, roughness: 0.45 });
    var frontM = new THREE.MeshStandardMaterial({ map: cFrontT, metalness: 0.72, roughness: 0.38 });
    var backM = new THREE.MeshStandardMaterial({ map: cBackT, metalness: 0.72, roughness: 0.38 });

    batCoinMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 64), [sideM, frontM, backM]);
    batCoinMesh.rotation.x = Math.PI/2;
    batCoinGroup = new THREE.Group(); batCoinGroup.add(batCoinMesh); batCoinScene.add(batCoinGroup);

    var l1 = new THREE.PointLight(0xffbb44, 1.8, 10); l1.position.set(-2, 2, 3); batCoinScene.add(l1);
    var l2 = new THREE.PointLight(0xaa3311, 1.4, 10); l2.position.set(2, -2, 3); batCoinScene.add(l2);
    batCoinScene.add(new THREE.AmbientLight(0xffffff, 0.45));
  }
  wrap.style.display = 'block';
  batCoinGroup.rotation.set(0,0,0);
  batCoinGroup.position.y = 0;
  batCoinMesh.rotation.x = Math.PI/2;
  coinHoldTime = 0;
}
function hideBattleCoin(){
  var wrap = document.getElementById('battle-coin-wrap');
  if(wrap) wrap.style.display = 'none';
}

function movePaperAside(){
  if(G._paperMoving)return; G._paperMoving=true;
  snd('paper');
  hide(G.noteDismiss());
  hide(G.noteUI());
  var n = G.sceneBed.userData.note3d;
  if(n){
    n.position.set(0.1, 0.801, -0.1);
    n.rotation.set(-Math.PI/2, 0, -0.05);
    n.visible = true;
    var t = 0;
    var slide = setInterval(function(){
      t += 0.04;
      if(t > 1) t = 1;
      n.position.x = 0.1 - (0.6 * t);
      n.rotation.z = -0.05 + (0.4 * t);
      if(t >= 1) {
        clearInterval(slide);
        show(G.coinPickupUI());
      }
    }, 16);
  } else {
    show(G.coinPickupUI());
  }
}

function closeAcquiredUI(){
  hide(document.getElementById('coin-acquired-ui'));
  standUp();
}

function enterTown(){
  if(G.trans)return; G.trans=true; snd('click');
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    syncWorldStateVisuals();
    G.curScene=G.sceneTown; G.cam.position.set(0,G.EYE,12.5); G.yaw=0; G.pitch=0;
    G.state=S.TOWN_WALK; if(G.pSign())G.pSign().style.display='none'; G.setAmbient(0.04); G.setTownAmbience(true);
    G.updateHUD();
    toggleWhisper(true);
    hide(G.pX());
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},600);
  },500);
}

function enterBuilding(){
  if(G.trans||!G.nearBldgId)return;
  var b=null;
  for(var i=0;i<G.BLDGS.length;i++){if(G.BLDGS[i].id===G.nearBldgId){b=G.BLDGS[i];break;}}
  if(!b)return;
  if(b.type==='safe'){ enterHouse(); return; }
  if(b.type==='store'){ openStore(); return; }
  if(b.type==='monster'){ if(G.monstersDefeated.indexOf(b.monster)>=0)return; startBattle(b.monster); return; }
  if(b.type==='boss'){
    var gk = G.keysCollected.filter(function(k){return k!=='diwata';}).length;
    if(gk<4)return;
    startBattle('diwata'); return;
  }
}

function enterHouse(){
  if(G.trans)return; G.trans=true; snd('click');
  toggleWhisper(false); G.setTownAmbience(false);
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    G.curScene=G.sceneBed;
    G.cam.position.set(G.DOOR.x, G.EYE, G.DOOR.z + 1.8);
    G.yaw=0; G.pitch=0;
    G.state=S.BED_WALK; G.setAmbient(0.02); G.updateHUD();
    hide(G.pBldg()); hide(G.pX());
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},600);
  },500);
}

/* ---- LORE JOURNAL & SHRINES ---- */
function openLorePage(id){
  var note = null;
  for (var i = 0; i < G.LORE_NOTES.length; i++) {
    if (G.LORE_NOTES[i].id === id) { note = G.LORE_NOTES[i]; break; }
  }
  if (!note) return;
  var isNew = G.loreFound.indexOf(id) < 0;
  if (isNew) {
    G.loreFound.push(id);
    G.pilak += 1;
    var ud = G.sceneTown && G.sceneTown.userData;
    if (ud && ud.loreMeshes && ud.loreMeshes[id]) ud.loreMeshes[id].grp.visible = false;
    G.updateHUD();
    G.saveProgress();
  }
  snd('paper');
  showLoreModal(id, isNew);
}

function openLoreJournal(){
  if (G.trans || G.state===S.BATTLE || G.state===S.STORE || G.state===S.ENDING || G.state===S.ENDING_CHOICE) return;
  snd('paper');
  var firstId = G.loreFound.length ? G.loreFound[G.loreFound.length - 1] : G.LORE_NOTES[0].id;
  showLoreModal(firstId, false);
}

function showLoreModal(activeId, justFound){
  G._prevStateBeforeLore = (G.state === S.LORE) ? G._prevStateBeforeLore : G.state;
  G.state = S.LORE;
  hide(G.pBldg());

  var listEl = G.loreList();
  if (listEl) {
    listEl.innerHTML = '';
    G.LORE_NOTES.forEach(function(ln, idx){
      var unlocked = G.loreFound.indexOf(ln.id) >= 0;
      var btn = document.createElement('button');
      btn.className = 'lore-tab' + (ln.id === activeId ? ' active' : '') + (!unlocked ? ' locked' : '');
      btn.textContent = unlocked ? ('Page ' + (idx+1)) : '???';
      if (unlocked) {
        btn.onclick = function(){ snd('click'); showLoreModal(ln.id, false); };
      }
      listEl.appendChild(btn);
    });
  }

  var activeNote = null;
  for (var i = 0; i < G.LORE_NOTES.length; i++) {
    if (G.LORE_NOTES[i].id === activeId) { activeNote = G.LORE_NOTES[i]; break; }
  }
  var unlockedActive = activeNote && G.loreFound.indexOf(activeNote.id) >= 0;
  if (unlockedActive) {
    G.loreDate().textContent = activeNote.date + (justFound ? '  •  NEW PAGE FOUND (+1 Pilak)' : '');
    G.loreTitle().textContent = activeNote.title;
    G.loreBody().textContent = activeNote.text;
  } else {
    G.loreDate().textContent = 'Talaarawan ng Tao-Gila';
    G.loreTitle().textContent = 'No Pages Discovered Yet';
    G.loreBody().textContent = 'Search the cursed barangay for glowing torn journal pages on crates and shrines to uncover what happened in October 1995.';
  }
  show(G.loreUI());
}

function closeLoreModal(){
  if (!G.loreUI() || G.loreUI().classList.contains('hidden')) return;
  snd('click');
  hide(G.loreUI());
  G.state = (G._prevStateBeforeLore && G._prevStateBeforeLore !== S.LORE) ? G._prevStateBeforeLore : S.TOWN_WALK;
  G.updateHUD();
}

function useShrine(id){
  if (G.shrinesUsed.indexOf(id) >= 0) return;
  G.shrinesUsed.push(id);
  G.pilak += 2;
  G.heal(1);
  snd('shrine');
  var ud = G.sceneTown && G.sceneTown.userData;
  if (ud && ud.shrineMeshes && ud.shrineMeshes[id] && ud.shrineMeshes[id].halo) {
    ud.shrineMeshes[id].halo.material.opacity = 0.12;
  }
  G.updateHUD();
  G.saveProgress();
  if (G.pBldgMsg()) {
    G.pBldgMsg().textContent = "Shrine blessed you: +2 Pilak & +1 HP";
    show(G.pBldg());
    setTimeout(function(){ if(G.state===S.TOWN_WALK) hide(G.pBldg()); }, 2000);
  }
  G.nearShrineId = null; G.state = S.TOWN_WALK;
}

function openNpcDialogue(id){
  if (G.trans || !G.NPCS) return;
  var npc = null;
  for (var i = 0; i < G.NPCS.length; i++) {
    if (G.NPCS[i].id === id) { npc = G.NPCS[i]; break; }
  }
  if (!npc) return;
  if (G.npcsTalked.indexOf(id) < 0) { G.npcsTalked.push(id); G.saveProgress(); }

  G._npcOpen = true;
  G.state = S.LORE;
  hide(G.pBldg());
  G.updateHUD();
  snd('click');

  var gk = G.keysCollected.filter(function(k){ return k !== 'diwata'; }).length;
  var line = '';
  if (id === 'berto') {
    if (!G.hasMap) {
      line = "Psst... " + G.playerName + "? Is that Ising's grandchild back under this sky? Don't wander blind into the bamboo—follow the overhead wires east toward Aling Nena's glowing sari-sari lamp. She has a hand-drawn map waiting for you.";
    } else if (gk < 4) {
      line = "Good—you carry Nena's map now. Four neighbors still wait in the dark: Teban west in the bamboo, Sister Clara east at the chapel, little Lukas inside the northern school, and old Kanor under the Balete. Stop by the prayer shrines whenever your strength fails.";
    } else {
      line = "Look at the northern hillside—all four braziers burn gold, anak. Walk up the main road to the Stick Mansion and settle October ninety-five.";
    }
  } else if (id === 'elena') {
    if (G.monstersDefeated.indexOf('tiyanak') < 0) {
      line = "Please... don't step into Room Three unprepared. Eight-year-old Lukas stayed behind on that flooded October night so Lola Ising could carry you across the broken bridge. Whatever weeps by Desk Three wears a child's voice—steel your nerves before it deceives your eyes.";
    } else {
      line = "The crying inside the classroom finally stopped... Thank you, " + G.playerName + ". I saw little Lukas pocket his marble and turn toward morning at last. Don't let his courage be forgotten at the Mansion.";
    }
  } else if (id === 'ising') {
    if (gk < 4) {
      line = "Apo... Teban, Clara, Lukas, and Kanor gave up thirty Octobers so you could grow up in daylight. Gather all four brass seals before the Mansion braziers.";
    } else {
      if (G.playerHP < G.maxHP && !G._isingBlessed) {
        G._isingBlessed = true;
        G.heal(2);
        snd('shrine');
      }
      line = "All four braziers blaze bright against this eclipse, " + G.playerName + ". Let what warmth remains in my lantern steady your hand. Step inside the Stick Mansion and bring them home.";
    }
  }

  if (G.npcNameLabel()) G.npcNameLabel().textContent = npc.name;
  show(G.npcUI());
  if (G.npcText()) G.typeWrite(G.npcText(), line, 24);
}

function closeNpcDialogue(){
  if (!G._npcOpen) return;
  snd('click');
  G._npcOpen = false;
  hide(G.npcUI());
  G.nearNpcId = null;
  G.state = S.TOWN_WALK;
  G.updateHUD();
}

/* ---- GASERA LANTERN FLARE ---- */
function toggleGaseraFlare(){
  if (!G.hasLantern || (G.state !== S.TOWN_WALK && G.state !== S.TOWN_NEAR)) return;
  if (G.lanternCooldown > 0) return;
  G.lanternBoost = 5.0;
  G.lanternCooldown = 10.0;
  snd('lantern');
  if (G.hudGasera()) { G.hudGasera().classList.add('flaring'); }
}

/* ---- BATTLE ---- */
function startBattle(mid){
  G.trans=true; snd('glitch'); toggleWhisper(false); G.setTownAmbience(false);
  G.fadeOv().classList.add('active');
  snd('enter_' + mid);
  var mon=G.MON[mid]; G.curMonster=mon; G.monsterHP=mon.hp; G.battleActive=false; G.turnCount=0;
  G.wagerActive=false; G.guaranteedFlip=false; G.calmActive=false; G.bossPhase2=false;

  if(G.sceneBattle.userData.light1){G.sceneBattle.userData.light1.color.setHex(mon.color);G.sceneBattle.userData.light2.color.setHex(0xffaa33);}
  if (G.sceneBattle && G.sceneBattle.userData && G.sceneBattle.userData.monsterMount && G.buildMonsterRig) {
    var mnt = G.sceneBattle.userData.monsterMount;
    while (mnt.children.length) mnt.remove(mnt.children[0]);
    var rig = G.buildMonsterRig(mid, { stageProps: true });
    mnt.add(rig);
    G.sceneBattle.userData.activeMonsterRig = rig;
    if (G.ensureBattleBeam) G.ensureBattleBeam(G.sceneBattle);
    if (G.sceneBattle.userData.rimLight) G.sceneBattle.userData.rimLight.color.setHex(mon.isBoss ? 0xffcc55 : 0xffaa66);
  }
  var bcWrapInit = document.getElementById('battle-coin-wrap');
  if (bcWrapInit) bcWrapInit.classList.add('idle-coin');
  setTimeout(function(){
    G.curScene=G.sceneBattle; G.cam.position.set(0,G.EYE,2); G.yaw=0; G.pitch=0;
    G.state=S.BATTLE; hide(G.pBldg()); if(G.pSign())G.pSign().style.display='none'; show(G.battleUI()); G.updateHUD();
    if (G.firstBattle !== undefined) initBattleCoin();
    G.monName().textContent=mon.name;
    if (G.monsterCurseBanner()) G.monsterCurseBanner().textContent = mon.curseHint || '';
    updateMonHP();
    updateBattleTactics();
    G.typeWrite(G.batText(),mon.name+": "+mon.open,28,function(){
      if (G.firstBattle === undefined) {
        G.firstBattle = false;
        setTimeout(function(){
          G.typeWrite(G.batText(), "The 1995 peso in your coat pocket grows searingly warm against the chill...", 32, function() {
            setTimeout(function(){
              G.typeWrite(G.batText(), "[Press Space to draw the Barya ng Tadhana]", 20, function() {
                G.waitingForCoin = true;
              });
            }, 550);
          });
        }, 700);
      } else {
        initBattleCoin();
        G.battleActive=true; show(G.batChoices()); show(G.battleTactics()); updateBattleTactics();
      }
    });
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
  },500);
}

function updateBattleTactics(){
  if (!G.battleTactics()) return;
  if (G.btnWager()) G.btnWager().classList.toggle('active', G.wagerActive);
  if (G.saltQty()) G.saltQty().textContent = G.saltCount;
  if (G.tabakoQty()) G.tabakoQty().textContent = G.tabakoCount;
  if (G.btnUseSalt()) {
    G.btnUseSalt().classList.toggle('hidden', G.saltCount <= 0);
    G.btnUseSalt().classList.toggle('active', G.guaranteedFlip);
  }
  if (G.btnUseTabako()) {
    G.btnUseTabako().classList.toggle('hidden', G.tabakoCount <= 0);
    G.btnUseTabako().classList.toggle('active', G.calmActive);
  }
}

function toggleWager(){
  if (!G.battleActive || G.trans) return;
  G.wagerActive = !G.wagerActive;
  snd('click');
  updateBattleTactics();
}

function useBattleSalt(){
  if (!G.battleActive || G.trans || G.saltCount <= 0 || G.guaranteedFlip) return;
  G.saltCount--;
  G.guaranteedFlip = true;
  snd('correct');
  G.updateHUD(); G.saveProgress(); updateBattleTactics();
  G.typeWrite(G.batText(), "You scatter Asin at Bawang! Your next coin call is guaranteed to strike true.", 24);
}

function useBattleTabako(){
  if (!G.battleActive || G.trans || G.tabakoCount <= 0 || G.calmActive) return;
  G.tabakoCount--;
  G.calmActive = true;
  snd('shrine');
  G.updateHUD(); G.saveProgress(); updateBattleTactics();
  G.typeWrite(G.batText(), "Fragrant Tabako smoke calms the spirit—curses lifted and +3.5s dodge time this turn!", 24);
}

function fleeBattle(){
  if(G.trans||G.coinFlipping||!G.curMonster)return;
  if(G.curMonster.isBoss){
    G.typeWrite(G.batText(),"You cannot flee from destiny...",30);
    return;
  }
  G.trans=true; snd('wrong');
  var fleeResult = G.takeDmg(1);
  if(fleeResult === 'charm_saved') snd('glitch');
  hide(G.battleUI()); hideBattleCoin(); hide(G.batChoices()); hide(G.battleTactics()); hide(G.batResult());
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    G.curScene=G.sceneTown;
    var mid = G.curMonster.id;
    var b=null;for(var i=0;i<G.BLDGS.length;i++){if(G.BLDGS[i].monster===mid||G.BLDGS[i].id===G.nearBldgId){b=G.BLDGS[i];break;}}
    if(b) {
      var doors = G.sceneTown.userData.bldgDoors;
      var dp = null;
      for (var j=0; j<doors.length; j++) if (doors[j].id===b.id) dp = doors[j].pos;
      if (dp) G.cam.position.set(dp.x, G.EYE, dp.z + (dp.z < b.z ? -1.5 : 1.5));
      else G.cam.position.set(b.x, G.EYE, b.z + b.d/2 + 2.5);
    }
    G.yaw=0; G.pitch=0;
    G.state=S.TOWN_WALK; G.nearBldgId=null; G.curMonster=null; G.battleActive=false; G.updateHUD();
    toggleWhisper(true); G.setTownAmbience(true);
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
  },600);
}

function updateMonHP(){
  var h='';for(var i=0;i<G.curMonster.hp;i++)h+='<span class="mh '+(i<G.monsterHP?'alive':'dead')+'">&#9829;</span>';
  G.monHPel().innerHTML=h;
}

function makeChoice(choice){
  if(!G.battleActive||G.trans)return;
  G.battleActive=false; hide(G.batChoices()); hide(G.battleTactics()); snd('flip');
  var wrap = document.getElementById('battle-coin-wrap');
  if (wrap) wrap.classList.remove('idle-coin');
  G.coinFlipping=true; G.coinVel=0.4+Math.random()*0.2; G.coinAngle=0; G.coinPhase=0;
  G.coinChoice=choice;
  G.coinIsEdge = (!G.guaranteedFlip) && G.curMonster.isBoss && G.turnCount>0 && Math.random()<0.15;
}

/* ---- DODGE MINI-GAME ---- */
function startDodgeGame() {
  var mon = G.curMonster;
  var isWager = G.wagerActive;
  var count = isWager ? 6 : 5;
  var baseTime = G.isMobile ? 4.5 : 8.0;
  if (mon && mon.curse === 'drain' && !G.calmActive) baseTime -= 1.0;
  if (G.calmActive) baseTime += 3.5;

  G.dodgeActive = true;
  G.dodgeMaxTimer = Math.max(3.2, baseTime);
  G.dodgeTimer = G.dodgeMaxTimer;

  var seq = [];
  for (var n = 1; n <= count; n++) seq.push(n);
  G.dodgeTarget = [].concat(seq);
  var scramble = [].concat(seq);

  for (var si = scramble.length - 1; si > 0; si--) {
    var sj = Math.floor(Math.random() * (si + 1));
    var tmp = scramble[si]; scramble[si] = scramble[sj]; scramble[sj] = tmp;
  }

  // Tiyanak / Phase-2 Diwata Decoy Skull tile
  var hasDecoy = !G.calmActive && mon && (mon.curse === 'decoy' || (mon.isBoss && G.bossPhase2));
  if (hasDecoy) {
    var dIdx = Math.floor(Math.random() * (scramble.length + 1));
    scramble.splice(dIdx, 0, '☠');
  }
  G.dodgeSequence = scramble;

  var h2 = document.getElementById('dodge-heading');
  if (h2) h2.textContent = 'DODGE: CLICK 1 → ' + count + ' IN ORDER!' + (hasDecoy ? ' (AVOID ☠!)' : '');

  var useSmoke = !G.calmActive && mon && (mon.curse === 'smoke' || (mon.isBoss && G.bossPhase2));
  var useJitter = !G.calmActive && mon && (mon.curse === 'scramble' || (mon.isBoss && G.bossPhase2));

  var container = G.dodgeTiles(); container.innerHTML = '';
  var tileMap = {};
  scramble.forEach(function(c){
    var tile = document.createElement('div');
    tile.className = 'dodge-tile';
    if (c === '☠') {
      tile.classList.add('decoy');
      tile.textContent = '☠';
    } else {
      tile.textContent = c;
      tileMap[c] = tile;
      if (useSmoke && c > 2) tile.classList.add('smoke-veil');
      if (useJitter) tile.classList.add('jitter');
    }

    tile.onclick = function() {
      if(!G.dodgeActive) return;
      if(c === G.dodgeTarget[0]) {
        G.dodgeTarget.shift(); tile.classList.add('correct'); tile.classList.remove('smoke-veil'); snd('click');
        // Unveil next number in Kapre smoke
        if (useSmoke && G.dodgeTarget.length > 0) {
          var nextUp = tileMap[G.dodgeTarget[0] + 1];
          if (nextUp) nextUp.classList.remove('smoke-veil');
          var curTile = tileMap[G.dodgeTarget[0]];
          if (curTile) curTile.classList.remove('smoke-veil');
        }
        if(G.dodgeTarget.length === 0) dodgeSuccess();
      } else {
        tile.classList.add('wrong'); snd('wrong'); dodgeFail();
      }
    };
    container.appendChild(tile);
  });
  G.dodgeTimerBar().style.width = '100%';
  show(G.dodgeUI());
}

function dodgeSuccess() {
  G.dodgeActive = false; hide(G.dodgeUI()); snd('correct');
  G.wagerActive = false; G.calmActive = false;
  G.typeWrite(G.batText(), "You slip clear as cold claws rake only mist.", 26, function(){
    var w = document.getElementById('battle-coin-wrap'); if (w) w.classList.add('idle-coin');
    G.battleActive=true; show(G.batChoices()); show(G.battleTactics()); updateBattleTactics();
  });
}

function dodgeFail() {
  if(!G.dodgeActive) return;
  G.dodgeActive = false; hide(G.dodgeUI()); snd('player_hit');
  var mon = G.curMonster;

  // Trigger sudden 3D monster lunge & jumpscare!
  var bRig = G.sceneBattle && G.sceneBattle.userData && G.sceneBattle.userData.activeMonsterRig;
  if (bRig && bRig.userData) bRig.userData.lungeT = 0.5;
  if (G.horror && mon) {
    G.horror.triggerJumpscare({ monsterId: mon.id, img: mon.img, type: 'lunge', duration: 540, skipAnticipation: true, force: true });
  }

  // Manananggal life-drain heal on failed dodge
  if (mon && mon.curse === 'drain' && !G.calmActive && G.monsterHP < mon.hp) {
    G.monsterHP = Math.min(mon.hp, G.monsterHP + 1);
    updateMonHP();
  }

  var dmgTaken = G.wagerActive ? 2 : 1;
  G.wagerActive = false; G.calmActive = false;
  var result = G.takeDmg(dmgTaken);

  if(result === 'charm_saved'){
    snd('glitch');
    G.typeWrite(G.batText(), "Your Anting-Anting shatters in golden sparks! It saved your life (+2 HP).", 28, function(){
      G.battleActive=true; show(G.batChoices()); show(G.battleTactics()); updateBattleTactics();
    });
    return;
  }
  if(result === true){playerDeath();return;}
  G.typeWrite(G.batText(), mon.name+": "+mon.taunt[Math.min(G.turnCount-1,mon.taunt.length-1)], 28, function(){
    var w = document.getElementById('battle-coin-wrap'); if (w) w.classList.add('idle-coin');
    G.battleActive=true; show(G.batChoices()); show(G.battleTactics()); updateBattleTactics();
  });
}

function winBattle(){
  var mid = G.curMonster ? G.curMonster.id : null;
  var pilakGain = G.wagerActive ? 3 : 2;
  G.pilak += pilakGain;
  G.wagerActive = false; G.guaranteedFlip = false; G.calmActive = false;
  G.collectKey(mid);
  hide(G.battleUI()); hideBattleCoin(); hide(G.battleTactics()); G.trans=true;
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    syncWorldStateVisuals();
    finishWinBattleReturn(mid);
  },600);
}

function finishWinBattleReturn(mid) {
  G.curScene=G.sceneTown; G.curMonster=null;
  var doors = G.sceneTown.userData.bldgDoors;
  var doorEntry = null;
  for (var i = 0; i < doors.length; i++) if (doors[i].id === mid || doors[i].id === G.nearBldgId) { doorEntry = doors[i]; break; }
  if (doorEntry) {
    G.cam.position.set(doorEntry.pos.x, G.EYE, doorEntry.pos.z + (doorEntry.data.z < 0 && doorEntry.data.x === 0 ? 2 : 0));
  } else {
    G.cam.position.set(0, G.EYE, -22);
  }
  G.yaw=0; G.pitch=0;
  G.state=S.TOWN_WALK; G.nearBldgId=null; G.updateHUD();
  toggleWhisper(true); G.setTownAmbience(true);
  if(G.monstersDefeated.indexOf('diwata')>=0){
    G.curScene=G.sceneEnd; G.cam.position.set(0,G.EYE,2.2); toggleWhisper(false); G.setTownAmbience(false); startEnding();
  }
  setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
}

function closeInstinctUI() {
  hide(document.getElementById('coin-instinct-ui'));
  snd('click');
  G.battleActive = true; show(G.batChoices()); show(G.battleTactics()); updateBattleTactics();
}

function closeMapAcquired() {
  if(G.trans)return;
  if (G._mapFromStore) {
    G._mapFromStore = false;
    hide(G.mapAcquiredUI());
    snd('click');
    G.state = S.TOWN_WALK;
    G.updateHUD();
    return;
  }
  G.trans=true; snd('click');
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    hide(G.mapAcquiredUI());
    finishWinBattleReturn('tikbalang');
  },500);
}

function playerDeath(){
  G.battleActive=false; hide(G.battleUI()); hideBattleCoin(); hide(G.batChoices()); hide(G.battleTactics()); hide(G.dodgeUI());
  G.dodgeActive = false;
  G.deathScreen().classList.remove('hidden');
  setTimeout(function(){G.deathScreen().classList.add('visible');},50);
  setTimeout(function(){
    G.resetForDeath(); G.updateHUD();
    G.curScene=G.sceneTown; G.cam.position.set(0, G.EYE, 12); G.yaw=0; G.pitch=0;
    G.state=S.TOWN_WALK; G.curMonster=null; G.nearBldgId=null;
    toggleWhisper(true); G.setTownAmbience(true);
    G.deathScreen().classList.remove('visible');
    setTimeout(function(){
      G.deathScreen().classList.add('hidden');
    },800);
  },3000);
}

/* ---- REVISITABLE ALING NENA'S SARI-SARI STORE ---- */
function openStore(){
  G.trans=true; snd('click'); snd('enter_store'); G.fadeOv().classList.add('active');
  toggleWhisper(false); G.setTownAmbience(false);
  setTimeout(function(){
    G.curScene=G.sceneStore; G.cam.position.set(0,1.55,2.15); G.yaw=0; G.pitch=0;
    G.state=S.STORE; hide(G.pBldg()); if(G.pSign())G.pSign().style.display='none'; show(G.storeUI()); G.updateHUD();
    refreshStoreButtons();
    if (G.btnClaimMap()) G.btnClaimMap().classList.toggle('hidden', !!G.hasMap);
    var greeting = !G.hasMap
      ? "Panginoon ko... " + G.playerName + ", Ising's grandchild? You walked right back under this eclipse. Come—take my hand-drawn map before you step out into the mist again."
      : "Step under my bulb and catch your breath, anak. Tell me what you need for the road ahead.";
    G._storeSpeaking = true;
    G.typeWrite(G.storeText(), greeting, 25, function(){
      G._storeSpeaking = false;
      show(G.storeMenu());
    });
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
  },500);
}

function storeClaimMap(){
  if (G.hasMap) return;
  G.hasMap = true;
  snd('shrine');
  G.updateHUD();
  G.saveProgress();
  if (G.btnClaimMap()) G.btnClaimMap().classList.add('hidden');
  var hm = document.getElementById('hud-map');
  if (hm) {
    hm.classList.remove('map-pulse');
    void hm.offsetWidth;
    hm.classList.add('map-pulse');
    setTimeout(function(){ hm.classList.remove('map-pulse'); }, 4500);
  }
  G._storeSpeaking = true;
  G.typeWrite(G.storeText(), "Take this parchment, anak. Every crossroads, chapel, and neighbor's house is inked upon it—open it whenever the fog turns your footsteps around.", 24, function(){
    G._storeSpeaking = false;
  });
}

function refreshStoreButtons(){
  if (G.btnHeal()) {
    G.btnHeal().innerHTML = '&#128167; Tubig Pampagaling <span class="cost">(+4 HP &mdash; ' + (!G.freeHealUsed ? 'FREE first time' : '2 Pilak') + ')</span>';
  }
}

function storeHeal(){
  if(G.playerHP>=G.maxHP){G.typeWrite(G.storeText(),"You're already at full health, anak.",26);return;}
  if(!G.freeHealUsed){
    G.freeHealUsed = true;
    G.heal(4); snd('correct'); G.saveProgress(); refreshStoreButtons();
    G.typeWrite(G.storeText(),"Drink this clean spring water, anak. My treat for the first cup.",26);
  } else if(G.pilak >= 2){
    G.pilak -= 2; G.heal(4); snd('correct'); G.updateHUD(); G.saveProgress();
    G.typeWrite(G.storeText(),"That restores your strength. Be careful out there in the mist.",26);
  } else {
    snd('wrong');
    G.typeWrite(G.storeText(),"You need 2 Pilak for another bottle, anak. Check shrines or lore pages along the road.",26);
  }
}

function storeBuySalt(){
  if(G.pilak < 2){ snd('wrong'); G.typeWrite(G.storeText(),"I am sorry, anak—two silver pilak are needed for a pouch of blessed asin at bawang.",26); return; }
  G.pilak -= 2; G.saltCount += 1; snd('correct'); G.updateHUD(); G.saveProgress();
  G.typeWrite(G.storeText(),"Wrap this coarse asin and bawang close to your pocket. When you face an unquiet spirit, cast it to guide your next toss true.",26);
}

function storeBuyTabako(){
  if(G.pilak < 2){ snd('wrong'); G.typeWrite(G.storeText(),"Bring me two silver pilak for rolled tabako, anak.",26); return; }
  G.pilak -= 2; G.tabakoCount += 1; snd('correct'); G.updateHUD(); G.saveProgress();
  G.typeWrite(G.storeText(),"Keep these dried leaves safe from the mist. Its smoke quiets old curses and clears your head when shadows strike back.",26);
}

function storeBuyCharm(){
  if(G.hasCharm){G.typeWrite(G.storeText(),"You already carry an Anting-Anting, anak.",26);return;}
  if(G.pilak >= 3){
    G.pilak -= 3; G.hasCharm=true; G.updateHUD(); snd('shrine'); G.saveProgress();
    G.typeWrite(G.storeText(),"Keep this Anting-Anting close. It will shatter to save you from death once.",26);
  } else if(G.playerHP > 2){
    G.takeDmg(2); G.hasCharm=true; G.updateHUD(); snd('glitch'); G.saveProgress();
    G.typeWrite(G.storeText(),"No pilak? Then it drinks two drops of your vitality instead... Use it wisely, anak.",26);
  } else {
    snd('wrong');
    G.typeWrite(G.storeText(),"You're too weak and lack 3 Pilak—I can't bind this charm to you yet.",26);
  }
}

var storeLines = [
  "In October ninety-five, four neighbors struck a dark bargain with the Diwata during the storm. Only this little counter remained inside the light.",
  "Whenever the mist presses too tight around your chest, lift your Gasera flame high to push wandering shadows back into the treeline.",
  "Carry blessed salt for Sister Clara inside the cold kapilya, and keep rolled tabako dry for old Kanor under the Balete roots.",
  "Watch the crates and roadside shrines for torn pages of our Talaarawan—they still hold the names October ninety-five tried to erase."
];
function storeAskLore(){
  snd('click');
  var pool = [];
  if (G.monstersDefeated.indexOf('tikbalang') < 0) pool.push("Mang Teban lashed the bamboo fences of this barrio together with his own hands. His mist twists your eyes sideways—steady yourself before each movement.");
  if (G.monstersDefeated.indexOf('manananggal') < 0) pool.push("Poor Kapatid Clara sang beside your sickbed until dawn broke. Carry blessed asin at bawang into Lumang Kapilya—do not give her hunger a single slip.");
  if (G.monstersDefeated.indexOf('tiyanak') < 0) pool.push("Don't follow the weeping inside Room Three—little Lukas gave up his own seat so Ising could cross the flooded bridge. Beware any cruel red deception.");
  if (G.monstersDefeated.indexOf('kapre') < 0) pool.push("Old Kanor rowed Lola Ising across black creek waters in ninety-five. Take rolled tabako beneath his Balete tree so his smoke does not choke your sight.");
  if (!pool.length) pool = storeLines;
  var line = pool[storeAskIdx % pool.length];
  storeAskIdx++;
  G._storeSpeaking = true;
  G.typeWrite(G.storeText(), line, 24, function(){ G._storeSpeaking = false; });
}

function leaveStore(){
  var autoAwardedMap = !G.hasMap;
  if (autoAwardedMap) {
    G.hasMap = true; G.updateHUD(); G.saveProgress(); snd('shrine');
    G._mapFromStore = true;
  }
  hide(G.storeUI()); hide(G.storePortrait()); hide(G.storeMenu()); G.trans=true;
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    G.curScene=G.sceneTown;
    var b=null;for(var si=0;si<G.BLDGS.length;si++){if(G.BLDGS[si].id==='sarisari'){b=G.BLDGS[si];break;}}
    if(b) G.cam.position.set(b.x - b.d/2 - 2.6, G.EYE, b.z);
    G.yaw=Math.PI/2; G.pitch=0;
    G.state=S.TOWN_WALK; G.nearBldgId=null; G.updateHUD();
    toggleWhisper(true); G.setTownAmbience(true);
    setTimeout(function(){
      G.fadeOv().classList.remove('active'); G.trans=false;
      if (autoAwardedMap && G.mapAcquiredUI()) show(G.mapAcquiredUI());
    },400);
  },500);
}

function updateStore(dt){
  if (G.curScene !== G.sceneStore || !G.sceneStore || !G.sceneStore.userData) return;
  if (G.sceneStore.userData.nenaRig && G.animateAlingNena) {
    G.animateAlingNena(G.sceneStore.userData.nenaRig, dt, !!G._storeSpeaking);
  }
}

/* ---- DUAL ENDING SEQUENCE ---- */
function startEnding(){
  G.state=S.ENDING; show(G.endUI()); G.updateHUD();
  if (G.endingChoiceUI()) hide(G.endingChoiceUI());
  var cl=G.sceneEnd.userData.chestLight;
  var t=0;
  var ramp=setInterval(function(){t+=0.025;if(cl)cl.intensity=t*3.2;if(t>=1){clearInterval(ramp);
    G.typeWrite(G.endTyped(),"The rusted iron lock snaps open. Inside lies the 1995 Diwata Ledger—four crossed-out names in dried rain beside a child's fever ward receipt bearing YOUR name: '" + G.playerName + " — spared.'",32,function(){
      setTimeout(function(){
        G.state = S.ENDING_CHOICE;
        G.endTyped().textContent = '';
        show(G.endingChoiceUI());
      }, 1200);
    });
  }},50);
}

function chooseEnding(which){
  if (G.state !== S.ENDING_CHOICE) return;
  G.state = S.ENDING;
  hide(G.endingChoiceUI());
  G.clearProgress();

  var tagEl = document.getElementById('credits-ending-tag');
  if (which === 'shatter') {
    snd('correct'); snd('shrine');
    var trueLib = G.loreFound.length >= 5;
    var msg = trueLib
      ? "You bring the 1995 Piso crashing onto the stone altar. Gold sparks shatter into rising dawn! Across Sitio Tao-Gila, Mang Teban sets down his saw, Kapatid Clara's chapel bell rings once, little Lukas pockets his glass marble, and old Kanor tips his salakot from the creek—all four walking gently into morning sun."
      : "You smash the Barya ng Tadhana upon the ledger. Blinding light tears open the Stick Mansion roof, breaking the thirty-year eclipse over Tao-Gila. Four nameless shadows dissolve into warm wind as sunlight finally touches the mud road.";
    if (tagEl) tagEl.textContent = (trueLib ? "True Ending: Names Remembered (" : "Ending I: Dawn Over Tao-Gila (") + G.loreFound.length + "/7 Pages)";
    G.typeWrite(G.endTyped(), msg, 32, function(){
      setTimeout(function(){
        G.fadeOv().className='active white';
        setTimeout(function(){
          G.endTyped().textContent='';
          if(G.credits()) G.credits().classList.remove('hidden');
          G.fadeOv().className='';
        },1800);
      },1800);
    });
  } else {
    snd('glitch');
    if (G.horror) G.horror.triggerJumpscare({ monsterId:'diwata', img:'assets/monsters/diwata.png', type:'peek', duration:520, skipAnticipation:true, force:true });
    var darkMsg = "You slip the still-warm 1995 peso into your coat and step past the four dead braziers alone. Beyond the rusted highway marker, Lola Ising's photo fades in your wallet—and four familiar voices whisper 'Bakit, apo?' from the fog behind you.";
    if (tagEl) tagEl.textContent = "Ending II: The Debt Remains (" + G.loreFound.length + "/7 Pages)";
    G.typeWrite(G.endTyped(), darkMsg, 34, function(){
      setTimeout(function(){
        G.fadeOv().className='active';
        setTimeout(function(){
          G.endTyped().textContent='';
          if(G.credits()) G.credits().classList.remove('hidden');
          G.fadeOv().className='';
        },1600);
      },1800);
    });
  }
}

/* ---- SCENE UPDATES & DYNAMIC LIGHT POOL ---- */
function updateBedroom(){
  if(G.curScene!==G.sceneBed)return;
  var t=Date.now()*0.01,ud=G.sceneBed.userData;
  var dim = G.horror ? G.horror.getDimMultiplier() : 1.0;
  if(ud.lampLight)ud.lampLight.intensity=(0.72+Math.sin(t)*0.12+Math.sin(t*2.3)*0.08)*dim;
  if(ud.candleLight)ud.candleLight.intensity=(0.4+Math.sin(t*1.5+1)*0.1)*dim;
  if(ud.coinGlow)ud.coinGlow.intensity=(0.6+Math.sin(t*0.5)*0.2)*dim;
  if(ud.bedPlayerLight){
    ud.bedPlayerLight.position.copy(G.cam.position);
    ud.bedPlayerLight.intensity = G.hasLantern ? (G.isMobile ? 1.35 : 1.05) * dim : 0;
  }
  if(ud.dustMotes){
    var p=ud.dustMotes.geometry.attributes.position.array;
    for(var i=0;i<p.length;i+=3){p[i+1]+=Math.sin(t*0.05+i)*0.0012;}
    ud.dustMotes.geometry.attributes.position.needsUpdate=true;
  }
}

function updateTown(dt){
  if(G.curScene!==G.sceneTown)return;
  var t=Date.now()*0.01, ud=G.sceneTown.userData;
  var dim = G.horror ? G.horror.getDimMultiplier() : 1.0;

  // Gasera Boost / Cooldown timers
  if (G.lanternBoost > 0) {
    G.lanternBoost = Math.max(0, G.lanternBoost - dt);
    if (G.lanternBoost <= 0 && G.hudGasera()) G.hudGasera().classList.remove('flaring');
  }
  if (G.lanternCooldown > 0) {
    G.lanternCooldown = Math.max(0, G.lanternCooldown - dt);
    if (G.hudGasera()) G.hudGasera().classList.toggle('cooldown', G.lanternCooldown > 0 && G.lanternBoost <= 0);
  }

  // Sync Held 3D Gasera Rig to Camera
  var flare = G.lanternBoost > 0 ? 1 : 0;
  if (ud.lanternRig) {
    ud.lanternRig.position.copy(G.cam.position);
    ud.lanternRig.quaternion.copy(G.cam.quaternion);

    if (ud.lanternHand) {
      var baseX = G._lanternBaseX || 0.31;
      var flareX = G._lanternFlareX || 0.17;
      var baseY = G._lanternBaseY || -0.28;
      var tx = flare ? flareX : baseX;
      var ty = (flare ? (baseY + 0.13) : baseY) + (G.walking ? Math.sin(G.bobT)*0.015 : Math.sin(t*0.2)*0.006);
      var tz = flare ? -0.42 : -0.48;
      ud.lanternHand.position.x += (tx - ud.lanternHand.position.x)*0.14;
      ud.lanternHand.position.y += (ty - ud.lanternHand.position.y)*0.14;
      ud.lanternHand.position.z += (tz - ud.lanternHand.position.z)*0.14;
    }
    var flick = 1 + Math.sin(t*0.8)*0.06 + Math.sin(t*2.1)*0.04;
    if (ud.lanternFlame) {
      var fl = 1 + Math.sin(t*1.7)*0.12 + Math.sin(t*4.3)*0.08;
      ud.lanternFlame.scale.set(0.8, 1.7*fl*(flare?1.25:1), 0.8);
    }
    if (ud.lanternHand) {
      // Gentle inertial sway when turning the camera
      var dyaw = G.yaw - (ud._lastYaw === undefined ? G.yaw : ud._lastYaw);
      ud._lastYaw = G.yaw;
      var swayT = Math.max(-0.35, Math.min(0.35, -dyaw*6));
      ud.lanternHand.rotation.z += (swayT - ud.lanternHand.rotation.z)*0.12;
    }
    if (ud.lanternPoint) {
      var basePt = G.isMobile ? 2.35 : 1.95;
      ud.lanternPoint.intensity = (flare ? basePt*1.55 : basePt) * flick * dim;
      ud.lanternPoint.distance = flare ? 21 : (G.isMobile ? 13.5 : 12.0);
    }
    if (ud.lanternSpot) {
      var baseSp = G.isMobile ? 3.5 : 2.85;
      ud.lanternSpot.intensity = (flare ? baseSp*1.6 : baseSp) * flick * dim;
      ud.lanternSpot.distance = flare ? 36 : (G.isMobile ? 24 : 21);
    }
    if (ud.lanternHalo) {
      ud.lanternHalo.material.opacity = (flare ? 0.85 : 0.55) * dim;
    }
  }

  // Palm crowns sway, snapped power-line sparks
  if (ud.palmCrowns) {
    for (var pci = 0; pci < ud.palmCrowns.length; pci++) {
      var pcm = ud.palmCrowns[pci];
      pcm.rotation.z = Math.sin(t*0.3 + pcm.userData.seed)*0.03;
      pcm.rotation.x = Math.cos(t*0.25 + pcm.userData.seed)*0.02;
    }
  }
  if (ud.wireSpark) {
    ud.sparkT = (ud.sparkT === undefined ? 7.5 : ud.sparkT) - dt;
    if (ud.sparkT <= 0) {
      ud.sparkT = 6.5 + Math.random()*2;
      var sdx2 = G.cam.position.x - ud.wireSpark.position.x, sdz2 = G.cam.position.z - ud.wireSpark.position.z;
      if (Math.sqrt(sdx2*sdx2 + sdz2*sdz2) < 18) {
        ud.wireSpark.visible = true; ud.sparkOn = 0.12;
        G.snd('spark');
      }
    }
    if (ud.sparkOn > 0) {
      ud.sparkOn -= dt;
      if (ud.sparkOn <= 0) ud.wireSpark.visible = false;
    }
  }

  // Smoothly push back fog when Gasera flare is active
  if (G.sceneTown.fog && typeof ud.baseFogDensity === 'number') {
    var targetFog = flare ? ud.baseFogDensity * 0.62 : ud.baseFogDensity;
    G.sceneTown.fog.density += (targetFog - G.sceneTown.fog.density) * 0.12;
  }

  // Dynamic 6-PointLight Pool: snap to 6 nearest streetlamps/landmarks/shrines
  if (ud.lightPool && ud.lightAnchors) {
    var px = G.cam.position.x, pz = G.cam.position.z;
    var anchors = ud.lightAnchors;
    var ranked = [];
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      if (a.kind === 'shrine' && G.shrinesUsed.indexOf(a.id) >= 0) continue;
      var dx = a.x - px, dz = a.z - pz;
      var d2 = dx*dx + dz*dz;
      if (d2 < 2400) ranked.push({a:a, d2:d2});
    }
    ranked.sort(function(u, v){ return u.d2 - v.d2; });
    for (var p = 0; p < ud.lightPool.length; p++) {
      var lt = ud.lightPool[p];
      if (p < ranked.length) {
        var r = ranked[p].a;
        var sp = r.sputter ? (Math.sin(t * 3.7) > -0.65 ? 0.85 : 0.18) : 1.0;
        lt.position.set(r.x, r.y, r.z);
        lt.color.setHex(r.color);
        lt.distance = r.distance;
        lt.intensity = r.intensity * (0.88 + Math.sin(t*0.6 + r.seed)*0.12) * sp * dim;
      } else {
        lt.intensity = 0;
      }
    }
  }

  // 4-Layer Sky Animation (cloud drift, corona pulse, star twinkle), Spirit NPCs & Overworld Monsters
  if (ud.skyClouds) ud.skyClouds.rotation.y += dt * 0.008;
  if (ud.eclipseCorona && ud.eclipseCorona.material) {
    ud.eclipseCorona.material.opacity = 0.84 + Math.sin(t * 0.35) * 0.08;
  }
  if (ud.twinkleStars && ud.twinkleStars.material) {
    ud.twinkleStars.material.opacity = 0.72 + Math.sin(t * 0.9) * 0.16;
  }
  if (ud.npcMeshes && G.animateSpiritNpc) {
    for (var nk in ud.npcMeshes) {
      if (Object.prototype.hasOwnProperty.call(ud.npcMeshes, nk)) {
        G.animateSpiritNpc(ud.npcMeshes[nk], dt);
      }
    }
  }
  if (ud.overworldMonsters && G.animateMonsterRig) {
    var ov = ud.overworldMonsters;
    if (ov.kapre) {
      ov.kapre.visible = G.monstersDefeated.indexOf('kapre') < 0;
      if (ov.kapre.visible) G.animateMonsterRig(ov.kapre, dt);
    }
    if (ov.manananggal) {
      var mDef = G.monstersDefeated.indexOf('manananggal') >= 0;
      if (mDef) {
        ov.manananggal.visible = false;
      } else if (ov.manananggal.userData.launched) {
        ov.manananggal.position.y += dt * 11;
        ov.manananggal.position.z -= dt * 5;
        G.animateMonsterRig(ov.manananggal, dt * 2.2);
        if (ov.manananggal.position.y > 26) ov.manananggal.visible = false;
      } else {
        ov.manananggal.visible = true;
        G.animateMonsterRig(ov.manananggal, dt);
      }
    }
    if (ov.tikbalang && ov.tikbalang.visible) {
      if (G.monstersDefeated.indexOf('tikbalang') >= 0) {
        ov.tikbalang.visible = false;
      } else {
        var tkDx = G.cam.position.x - ov.tikbalang.position.x, tkDz = G.cam.position.z - ov.tikbalang.position.z;
        var tkDist = Math.sqrt(tkDx * tkDx + tkDz * tkDz);
        if (tkDist < 13 || (flare && tkDist < 22)) {
          ov.tikbalang.visible = false;
          snd('paper');
        } else {
          G.animateMonsterRig(ov.tikbalang, dt);
        }
      }
    }
  }

  // Swaying bamboo, creaking swing, fireflies
  if (ud.bamboos) {
    for (var bi = 0; bi < ud.bamboos.length; bi++) {
      var bm = ud.bamboos[bi];
      bm.rotation.z = bm.userData.baseRotZ + Math.sin(t*0.25 + bm.userData.seed)*0.035;
    }
  }
  if (ud.swingPivot) {
    ud.swingPivot.rotation.x = Math.sin(t*0.22) * 0.14;
  }
  if(ud.embers){
    var ep=ud.embers.geometry.attributes.position.array;
    for(var i=0;i<ep.length;i+=3){ep[i]+=Math.sin(t*0.1+i)*0.004;ep[i+1]+=Math.cos(t*0.08+i)*0.003;if(ep[i+1]>4.2)ep[i+1]=0.6;}
    ud.embers.geometry.attributes.position.needsUpdate=true;
    ud.embers.material.opacity=0.45+Math.sin(t*0.4)*0.2;
  }
}

var lastCoinFace = 0;
var coinLanding = false, coinLandTarget = 0, coinLandStart = 0, coinLandT = 0;
function updateBattle(dt){
  if (G.curScene === G.sceneBattle && G.sceneBattle && G.sceneBattle.userData) {
    if (G.sceneBattle.userData.activeMonsterRig && G.animateMonsterRig) {
      G.animateMonsterRig(G.sceneBattle.userData.activeMonsterRig, dt || 0.016, { phase2: G.bossPhase2 });
    }
    if (G.updateBattleBeam) {
      G.updateBattleBeam(G.sceneBattle, dt || 0.016);
    }
  }
  if(!batCoinGroup)return;
  var cg=batCoinGroup;
  if(G.coinFlipping){
    G.coinAngle+=G.coinVel; G.coinVel*=0.985; G.coinPhase+=0.016;
    cg.rotation.x=G.coinAngle;
    cg.position.y=1.0+Math.sin(G.coinPhase*3)*0.4*(1-G.coinPhase*0.3);
    if(G.coinVel<0.02){
      G.coinFlipping=false;
      var rawAngle = G.coinAngle % (Math.PI*2);
      if(rawAngle < 0) rawAngle += Math.PI*2;

      var isEdge = G.coinIsEdge;
      var actual, correct;

      if(isEdge) {
        coinLandTarget = Math.PI/2;
        actual = 'edge';
        correct = false;
        G.coinResult = 'edge';
      } else if(G.guaranteedFlip) {
        actual = G.coinChoice;
        coinLandTarget = (actual === 'heads') ? 0 : Math.PI;
        correct = true;
        G.coinResult = 'correct';
        G.guaranteedFlip = false;
      } else {
        if(rawAngle < Math.PI/2 || rawAngle > Math.PI*3/2) {
          coinLandTarget = 0; actual = 'heads';
        } else {
          coinLandTarget = Math.PI; actual = 'tails';
        }
        correct = (G.coinChoice === actual);
        G.coinResult = correct ? 'correct' : 'wrong';
      }

      if(!isEdge) lastCoinFace = coinLandTarget;
      coinLanding = true; coinLandStart = G.coinAngle; coinLandT = 0;

      var mon = G.curMonster;
      G.coinCB = function(){
        var bcEl = document.getElementById('battle-coin-wrap');
        if (bcEl) bcEl.classList.remove('beam-firing');
        G.batResult().textContent = isEdge ? 'EDGE!' : correct ? 'HIT!' : 'MISS!';
        G.batResult().className = G.coinResult;
        show(G.batResult());
        snd(correct ? 'coin_beam' : isEdge ? 'glitch' : 'wrong');
        if(correct) {
          if (bcEl) bcEl.classList.add('idle-coin');
          var bRigHit = G.sceneBattle && G.sceneBattle.userData && G.sceneBattle.userData.activeMonsterRig;
          if (G.triggerBattleBeam) G.triggerBattleBeam(G.sceneBattle, bRigHit, { wager: G.wagerActive });
          if (bRigHit && bRigHit.userData) bRigHit.userData.recoilT = 0.65;
          var gcEl = document.getElementById('game-container');
          if (gcEl) { gcEl.classList.remove('screen-shake'); void gcEl.offsetWidth; gcEl.classList.add('screen-shake'); }
          setTimeout(function(){ if (mon) snd('hit_' + mon.id); }, 120);
        }
        setTimeout(function(){
          hide(G.batResult());
          G.turnCount++;
          if(correct){
            var dmgDealt = G.wagerActive ? 2 : 1;
            G.monsterHP = Math.max(0, G.monsterHP - dmgDealt);
            updateMonHP();
            if(G.monsterHP<=0){
              G.typeWrite(G.batText(), mon.name+": "+mon.death, 28, function(){
                setTimeout(function(){ winBattle(); }, 1300);
              });
            } else {
              G.wagerActive = false; G.calmActive = false;
              if (mon.isBoss && G.monsterHP <= 3 && !G.bossPhase2) {
                G.bossPhase2 = true;
                if (G.horror) G.horror.triggerJumpscare({ img:mon.img, type:'peek', duration:450, skipAnticipation:true, force:true });
                if (G.monsterCurseBanner()) G.monsterCurseBanner().textContent = "PHASE 2 — BLOOD ECLIPSE: All Curses Unleashed!";
                G.typeWrite(G.batText(), mon.name+": "+mon.phase2, 26, function(){
                  var w = document.getElementById('battle-coin-wrap'); if (w) w.classList.add('idle-coin');
                  G.battleActive=true; show(G.batChoices()); show(G.battleTactics()); updateBattleTactics();
                });
              } else {
                G.typeWrite(G.batText(), mon.name+": "+mon.dmg[Math.min(G.turnCount-1,mon.dmg.length-1)], 28, function(){
                  var w = document.getElementById('battle-coin-wrap'); if (w) w.classList.add('idle-coin');
                  G.battleActive=true; show(G.batChoices()); show(G.battleTactics()); updateBattleTactics();
                });
              }
            }
          } else if(isEdge){
            G.wagerActive = false; G.calmActive = false;
            G.typeWrite(G.batText(), mon.name+": "+(mon.edge||"The coin spins on its edge!"), 28, function(){
              var w = document.getElementById('battle-coin-wrap'); if (w) w.classList.add('idle-coin');
              G.battleActive=true; show(G.batChoices()); show(G.battleTactics()); updateBattleTactics();
            });
          } else {
            startDodgeGame();
          }
        }, 1100);
      };
    }
  } else if(coinLanding){
    coinLandT += 0.04;
    if(coinLandT >= 1) coinLandT = 1;
    var ease = 1 - Math.pow(1 - coinLandT, 3);
    var fullRots = Math.floor(coinLandStart / (Math.PI*2));
    var snapTarget = fullRots * Math.PI*2 + coinLandTarget;
    if(snapTarget < coinLandStart) snapTarget += Math.PI*2;

    cg.rotation.x = coinLandStart + (snapTarget - coinLandStart) * ease;
    cg.rotation.y = 0; cg.rotation.z = 0;
    cg.position.y = cg.position.y * (1 - ease);

    if(coinLandT >= 1){
      coinLanding = false;
      cg.rotation.x = coinLandTarget;
      cg.position.y = 0;
      coinHoldTime = 0.34;
      if (G.coinResult === 'correct') {
        var bcGlow = document.getElementById('battle-coin-wrap');
        if (bcGlow) bcGlow.classList.add('beam-firing');
      }
    }
  } else if(coinHoldTime>0){
    coinHoldTime-=0.016;
    if(coinHoldTime<=0){
      coinHoldTime=0;
      if(G.coinCB){var cb=G.coinCB;G.coinCB=null;cb();}
    }
  } else {
    cg.rotation.set(lastCoinFace, 0, 0);
    batCoinMesh.rotation.x = Math.PI/2;
    cg.position.y=Math.sin(Date.now()*0.002)*0.1;
  }
  if(batCoinRen) batCoinRen.render(batCoinScene, batCoinCam);
}

/* ---- INPUT ---- */
function bind(){
  window.addEventListener('keydown',function(e){
    G.keys[e.key]=true; G.unlockAudio();
    if(e.key==='x'||e.key==='X'){
      if(G._npcOpen){closeNpcDialogue();return;}
      if(G.state===S.LORE){closeLoreModal();return;}
      var ma=document.getElementById('map-acquired-ui');
      if(ma&&!ma.classList.contains('hidden')){closeMapAcquired();return;}
      var inst=document.getElementById('coin-instinct-ui');
      if(inst&&!inst.classList.contains('hidden')){closeInstinctUI();return;}
      if(G.state===S.BED_NEAR_T&&!G.trans)startDown();
      else if(G.state===S.BED_NEAR_D&&!G.trans)enterTown();
      else if(G.state===S.TOWN_NEAR&&!G.trans){
        if(G.nearNpcId) openNpcDialogue(G.nearNpcId);
        else if(G.nearLoreId) openLorePage(G.nearLoreId);
        else if(G.nearShrineId) useShrine(G.nearShrineId);
        else enterBuilding();
      }
      else if(G.state===S.TABLE&&!G.trans){
        var nd=G.noteDismiss();
        if(nd&&!nd.classList.contains('hidden')){movePaperAside();return;}
        var pu=G.coinPickupUI();
        if(pu&&!pu.classList.contains('hidden')){pickupCoin();return;}
        var ca=document.getElementById('coin-acquired-ui');
        if(ca&&!ca.classList.contains('hidden')){closeAcquiredUI();return;}
      }
    }
    if((e.key==='m'||e.key==='M') && (G.state===S.TOWN_WALK||G.state===S.TOWN_NEAR||G.state===S.STORE)){
      toggleTownMap();
    }
    if((e.key==='j'||e.key==='J') && G.hasCoin && !G._npcOpen){
      if(G.state===S.LORE) closeLoreModal();
      else openLoreJournal();
    }
    if((e.key==='f'||e.key==='F') && G.hasLantern){
      toggleGaseraFlare();
    }
    if(e.code==='Space' && G.waitingForCoin){
      G.waitingForCoin = false;
      snd('click');
      initBattleCoin();
      G.batText().innerHTML = '';
      show(document.getElementById('coin-instinct-ui'));
    }
    if(e.key==='Escape'){
      if(G._npcOpen) { closeNpcDialogue(); }
      else if(G.state===S.LORE) { closeLoreModal(); }
      else if(G.mapUI() && !G.mapUI().classList.contains('hidden')) { G.mapUI().classList.add('hidden'); }
      else if(G.state===S.TABLE&&!G.trans) standUp();
      else if(G.state===S.BATTLE&&!G.trans) fleeBattle();
    }
    if(G.state===S.BATTLE&&G.battleActive){
      if(e.key==='1') makeChoice('heads');
      if(e.key==='2') makeChoice('tails');
      if(e.key==='w'||e.key==='W') toggleWager();
      if(e.key==='3') useBattleSalt();
      if(e.key==='4') useBattleTabako();
    }
    if(G.state===S.ENDING_CHOICE){
      if(e.key==='1') chooseEnding('shatter');
      if(e.key==='2') chooseEnding('pocket');
    }
  });
  window.addEventListener('keyup',function(e){G.keys[e.key]=false;});

  G.ren.domElement.addEventListener('mousedown',function(e){
    G.unlockAudio();
    if(G.state<=S.BED_NEAR_D||G.state===S.TOWN_WALK||G.state===S.TOWN_NEAR){G.drag=true;G.dx=e.clientX;G.dy=e.clientY;G.ren.domElement.style.cursor='grabbing';}
  });
  window.addEventListener('mousemove',function(e){
    if(!G.drag)return;
    G.yaw-=(e.clientX-G.dx)*G.MSENS; G.pitch-=(e.clientY-G.dy)*G.MSENS;
    G.pitch=Math.max(-1.2,Math.min(1,G.pitch)); G.dx=e.clientX; G.dy=e.clientY;
  });
  window.addEventListener('mouseup',function(){G.drag=false;if(G.ren)G.ren.domElement.style.cursor='';});
  window.addEventListener('resize',function(){if(!G.isMobile){G.calibrateViewport();G.ren.setSize(innerWidth,innerHeight);}});
  window.addEventListener('orientationchange',function(){setTimeout(function(){G.calibrateViewport();if(!G.isMobile&&G.ren)G.ren.setSize(innerWidth,innerHeight);},120);});

  if(G.btnHeads()) G.btnHeads().addEventListener('click',function(){if(G.battleActive)makeChoice('heads');});
  if(G.btnTails()) G.btnTails().addEventListener('click',function(){if(G.battleActive)makeChoice('tails');});
  if(G.btnWager()) G.btnWager().addEventListener('click',toggleWager);
  if(G.btnUseSalt()) G.btnUseSalt().addEventListener('click',useBattleSalt);
  if(G.btnUseTabako()) G.btnUseTabako().addEventListener('click',useBattleTabako);

  if(G.noteDismiss()) G.noteDismiss().addEventListener('click',function(){if(G.state===S.TABLE&&!G.trans)movePaperAside();});
  if(G.btnPickup()) G.btnPickup().addEventListener('click',function(){if(!G.trans)pickupCoin();});
  if(G.btnContinueCoin()) G.btnContinueCoin().addEventListener('click',function(){if(!G.trans)closeAcquiredUI();});
  if(G.btnContinueMap()) G.btnContinueMap().addEventListener('click',function(){if(!G.trans)closeMapAcquired();});
  var btnInst=document.getElementById('btn-continue-instinct');
  if(btnInst) btnInst.addEventListener('click',function(){closeInstinctUI();});

  if(G.btnClaimMap()) G.btnClaimMap().addEventListener('click',storeClaimMap);
  if(G.btnNpcClose()) G.btnNpcClose().addEventListener('click',closeNpcDialogue);
  if(G.btnHeal()) G.btnHeal().addEventListener('click',storeHeal);
  if(G.btnSaltStore()) G.btnSaltStore().addEventListener('click',storeBuySalt);
  if(G.btnTabakoStore()) G.btnTabakoStore().addEventListener('click',storeBuyTabako);
  if(G.btnCharm()) G.btnCharm().addEventListener('click',storeBuyCharm);
  if(G.btnAskStore()) G.btnAskStore().addEventListener('click',storeAskLore);
  if(G.btnLeave()) G.btnLeave().addEventListener('click',leaveStore);

  if(G.btnCloseLore()) G.btnCloseLore().addEventListener('click',closeLoreModal);
  var hudLore = document.getElementById('hud-lore');
  if(hudLore) hudLore.addEventListener('click', function(){ if(G.hasCoin) openLoreJournal(); });
  var hudMapEl = document.getElementById('hud-map');
  if(hudMapEl) hudMapEl.addEventListener('click', toggleTownMap);
  var btnCloseMap = document.getElementById('btn-close-map');
  if(btnCloseMap) btnCloseMap.addEventListener('click', function(){ if(G.mapUI()) G.mapUI().classList.add('hidden'); });
  if(G.mapUI()) G.mapUI().addEventListener('click', function(ev){ if(ev.target === G.mapUI()) G.mapUI().classList.add('hidden'); });
  if(G.hudGasera()) G.hudGasera().addEventListener('click', toggleGaseraFlare);

  if(G.btnEndShatter()) G.btnEndShatter().addEventListener('click',function(){chooseEnding('shatter');});
  if(G.btnEndPocket()) G.btnEndPocket().addEventListener('click',function(){chooseEnding('pocket');});
  if(G.btnPlayAgain()) G.btnPlayAgain().addEventListener('click',function(){
    G.clearProgress();
    window.location.href = 'index.html';
  });

  ['battle-dialogue', 'store-dialogue', 'npc-dialogue-box', 'ending-text-box'].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', function(){ if (G.finishTypeWrite) G.finishTypeWrite(); });
  });

  if(G.pX()) G.pX().addEventListener('click', function(){
    if(G.state===S.BED_NEAR_T&&!G.trans) startDown();
  });
  if(G.pBldg()) G.pBldg().addEventListener('click', function(){
    if(G.state===S.TOWN_NEAR&&!G.trans){
      if(G.nearNpcId) openNpcDialogue(G.nearNpcId);
      else if(G.nearLoreId) openLorePage(G.nearLoreId);
      else if(G.nearShrineId) useShrine(G.nearShrineId);
      else enterBuilding();
    }
  });
}

/* ---- RENDER LOOP ---- */
function loop(){
  requestAnimationFrame(loop);
  var now = Date.now();
  var dt = Math.min((now - lastFrameTime) / 1000, 0.1);
  lastFrameTime = now;

  move(); applyCam(); checkNear(); tickDown();
  updateBedroom(); updateTown(dt); updateBattle(dt); updateStore(dt); updateCompass();
  if (G.horror) G.horror.update(dt);

  if(G.dodgeActive) {
    G.dodgeTimer -= dt;
    if(G.dodgeTimerBar()) G.dodgeTimerBar().style.width = Math.max(0, (G.dodgeTimer / G.dodgeMaxTimer)*100) + '%';
    if(G.dodgeTimer <= 0) dodgeFail();
  }
  if(G.curScene&&G.cam&&G.ren) {
    var jsOn = G.isJumpscare3DActive && G.isJumpscare3DActive();
    if (jsOn) {
      G.ren.autoClear = false;
      G.ren.clear();
      G.ren.render(G.curScene, G.cam);
      G.ren.clearDepth();
      G.renderJumpscare3D(dt);
      G.ren.autoClear = true;
    } else {
      G.ren.render(G.curScene, G.cam);
    }
  }
}

function snd(t){G.snd(t);}
function show(el){if(el)el.classList.remove('hidden');}
function hide(el){if(el)el.classList.add('hidden');}

/* Sitsit (whistle): never loops. toggleWhisper only arms/disarms it; the
   Horror Director fires ONE single call every 5 minutes via G.playSingleSitsit(). */
var sitsitStopTimer = null;
G.sitsitAllowed = false;
function toggleWhisper(play) {
  G.sitsitAllowed = !!play;
  if (play) return;
  var w = document.getElementById('whisper-audio');
  if (sitsitStopTimer) { clearTimeout(sitsitStopTimer); sitsitStopTimer = null; }
  if (!w) return;
  try { if (typeof w.pause === 'function') w.pause(); w.currentTime = 0; } catch(e){}
}
G.playSingleSitsit = function() {
  var w = document.getElementById('whisper-audio');
  if (!w) return;
  if (sitsitStopTimer) { clearTimeout(sitsitStopTimer); sitsitStopTimer = null; }
  try {
    w.loop = false; w.currentTime = 0; w.volume = 0.045;
    var p = w.play();
    if (p && p.catch) p.catch(function(){});
  } catch(e){}
  sitsitStopTimer = setTimeout(function(){
    try { w.pause(); w.currentTime = 0; } catch(e){}
    sitsitStopTimer = null;
  }, 4400);
};

function toggleTownMap(){
  if (G.state !== S.TOWN_WALK && G.state !== S.TOWN_NEAR && G.state !== S.STORE) return;
  if (!G.hasMap) {
    if (G.pBldgMsg() && G.state !== S.STORE) {
      G.pBldgMsg().textContent = "No map yet — follow the east wires to Aling Nena's Sari-Sari";
      show(G.pBldg());
      setTimeout(function(){ if(!G.nearBldgId && !G.nearLoreId && !G.nearShrineId && !G.nearNpcId) hide(G.pBldg()); }, 2200);
    }
    return;
  }
  var m = G.mapUI();
  if (m) {
    m.classList.toggle('hidden');
    if (!m.classList.contains('hidden')) drawMap();
  }
}

/* ---- NON-LINEAR PARCHMENT MAP ---- */
function drawMap() {
  var canvas = document.getElementById('map-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var w = canvas.width, h = canvas.height;

  // Parchment background
  var grad = ctx.createLinearGradient(0,0,w,h);
  grad.addColorStop(0,'#c4a97d'); grad.addColorStop(0.5,'#b09262'); grad.addColorStop(1,'#96784c');
  ctx.fillStyle = grad; ctx.fillRect(0,0,w,h);

  for(var sp=0;sp<600;sp++){
    ctx.fillStyle='rgba(50,32,16,'+(0.04+Math.random()*0.09)+')';
    ctx.fillRect(Math.random()*w,Math.random()*h,2,2);
  }
  ctx.strokeStyle='rgba(80,60,30,0.14)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(0,h*0.33); ctx.lineTo(w,h*0.33); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0,h*0.66); ctx.lineTo(w,h*0.66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w*0.5,0); ctx.lineTo(w*0.5,h); ctx.stroke();

  // Title
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle='#2a1a08';
  ctx.font='bold 28px "Pirata One", serif';
  ctx.fillText('MAPA NG TAO-GILA', w/2, 38);
  ctx.font='italic 14px "IM Fell English", serif';
  ctx.fillText('— Non-Linear Barangay Map —', w/2, 60);
  ctx.strokeStyle='#3a2010'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(w/2-130,74); ctx.lineTo(w/2+130,74); ctx.stroke();

  // Coordinate mapping: X [-72, 72] -> [55, 645], Z [-145 (North/H), 25 (South/T)] -> [110, 722]
  function mX(x) { return 350 + x * 4.1; }
  function mY(z) { return 110 + (z + 145) * 3.6; }

  // Creek ribbon
  ctx.save();
  ctx.strokeStyle='rgba(36, 76, 104, 0.55)'; ctx.lineWidth=12; ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.beginPath();
  var cPts = [{x:18,z:-126},{x:28,z:-108},{x:33,z:-92},{x:50,z:-82},{x:66,z:-76}];
  ctx.moveTo(mX(cPts[0].x), mY(cPts[0].z));
  for(var ci=1;ci<cPts.length;ci++) ctx.lineTo(mX(cPts[ci].x), mY(cPts[ci].z));
  ctx.stroke(); ctx.restore();

  // Road Network
  if (G.ROAD_PATHS) {
    G.ROAD_PATHS.forEach(function(pts){
      ctx.beginPath(); ctx.strokeStyle='rgba(40,20,8,0.22)'; ctx.lineWidth=11; ctx.lineCap='round'; ctx.lineJoin='round';
      ctx.moveTo(mX(pts[0].x)+2, mY(pts[0].z)+2);
      for(var j=1;j<pts.length;j++) ctx.lineTo(mX(pts[j].x)+2, mY(pts[j].z)+2);
      ctx.stroke();

      ctx.beginPath(); ctx.strokeStyle='#3a2010'; ctx.lineWidth=7;
      ctx.moveTo(mX(pts[0].x), mY(pts[0].z));
      for(var j=1;j<pts.length;j++) ctx.lineTo(mX(pts[j].x), mY(pts[j].z));
      ctx.stroke();
    });
  }

  // Plaza circle
  ctx.fillStyle='#5c4128';
  ctx.beginPath(); ctx.arc(mX(0), mY(-25), 11, 0, Math.PI*2); ctx.fill();

  // Lore page '?' markers
  G.LORE_NOTES.forEach(function(ln){
    var found = G.loreFound.indexOf(ln.id) >= 0;
    ctx.font = 'bold 12px "Special Elite", monospace';
    ctx.fillStyle = found ? 'rgba(60,40,20,0.45)' : '#7a3300';
    ctx.fillText(found ? '✓' : '?', mX(ln.x), mY(ln.z));
  });

  // Shrines
  G.SHRINES.forEach(function(sh){
    var used = G.shrinesUsed.indexOf(sh.id) >= 0;
    ctx.fillStyle = used ? 'rgba(60,40,20,0.4)' : '#aa6600';
    ctx.beginPath(); ctx.arc(mX(sh.x), mY(sh.z), 4, 0, Math.PI*2); ctx.fill();
  });

  // Buildings
  var guardianCount = G.keysCollected.filter(function(k){return k!=='diwata';}).length;
  G.BLDGS.forEach(function(b) {
    var bx = mX(b.x), by = mY(b.z);
    var cleared = b.type==='monster' && G.monstersDefeated.indexOf(b.monster)>=0;
    var locked = b.type==='boss' && guardianCount < 4;

    ctx.save(); ctx.translate(bx, by);
    ctx.strokeStyle='#2a1808'; ctx.fillStyle='#2a1808'; ctx.lineWidth=1.7; ctx.lineCap='round';

    if (cleared) {
      ctx.beginPath(); ctx.arc(0,-2,7,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-7,6); ctx.lineTo(7,-4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7,6); ctx.lineTo(-7,-4); ctx.stroke();
    } else if (locked) {
      ctx.beginPath(); ctx.rect(-6,-2,12,9); ctx.stroke();
      ctx.beginPath(); ctx.arc(0,-4,5,Math.PI,0); ctx.stroke();
    } else if (b.icon==='store') {
      ctx.fillStyle='#8b4513'; ctx.beginPath(); ctx.rect(-9,-5,18,10); ctx.stroke();
      ctx.fillText('★', 0, 0);
    } else if (b.icon==='mansion') {
      ctx.beginPath(); ctx.rect(-13,-4,26,12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-13,-4); ctx.lineTo(0,-12); ctx.lineTo(13,-4); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-9,5); ctx.lineTo(-9,-3); ctx.lineTo(0,-10); ctx.lineTo(9,-3); ctx.lineTo(9,5); ctx.closePath(); ctx.stroke();
    }
    ctx.restore();

    ctx.font='italic 11px "IM Fell English", serif';
    ctx.fillStyle='#2a1a08';
    ctx.fillText(b.name, bx, by + 17);
  });

  // Rotating Player Directional Arrow
  var px = mX(G.cam.position.x), py = mY(G.cam.position.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-G.yaw);
  ctx.fillStyle='#8b0000'; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5;
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.font='bold 11px "IM Fell English", serif'; ctx.fillStyle='#8b0000';
  ctx.fillText('Ikaw', px, py + 17);

  // Compass Rose & Signature
  var cx2=68, cy2=h-68;
  ctx.strokeStyle='#3a2010'; ctx.fillStyle='#3a2010'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(cx2,cy2-22); ctx.lineTo(cx2,cy2+22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx2-22,cy2); ctx.lineTo(cx2+22,cy2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx2,cy2,17,0,Math.PI*2); ctx.stroke();
  ctx.font='bold 12px "Pirata One", serif';
  ctx.fillText('H',cx2,cy2-30); ctx.fillText('T',cx2,cy2+32);
  ctx.fillText('S',cx2+28,cy2); ctx.fillText('K',cx2-28,cy2);

  // Friendly Spirit NPC diamonds + Aling Nena
  var npcMarkers = [{x:18, z:-26}];
  if (G.NPCS) G.NPCS.forEach(function(n){ npcMarkers.push(n); });
  npcMarkers.forEach(function(fn){
    var fx = mX(fn.x), fy = mY(fn.z);
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.PI/4);
    ctx.fillStyle = '#ffcc00'; ctx.fillRect(-4, -4, 8, 8);
    ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 1.2; ctx.strokeRect(-4, -4, 8, 8);
    ctx.restore();
  });
  ctx.textAlign='right'; ctx.font='italic 11px "IM Fell English", serif'; ctx.fillStyle='rgba(42,26,8,0.82)';
  ctx.fillText('★ Sari-Sari   ◆ Spirit   ● Shrine   ? Lore Page', w-28, h-42);
  ctx.font='italic 12px "IM Fell English", serif';
  ctx.fillText('Iginuhit ni Aling Nena • Oktubre 1995', w-28, h-24);
}

document.addEventListener('DOMContentLoaded',G.initGame);
})();
