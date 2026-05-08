/* game_logic.js — Movement, Input, Transitions, Battle, Store, Ending, Render Loop */
(function(){
var G=window.TG,S=G.S;
var stepT=0;

G.initGame=function(){
  G.cacheDom();
  
  // Renderer
  G.cam=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,0.1,100);
  G.cam.position.set(0,G.EYE,4); G.cam.rotation.order='YXZ';
  G.ren=new THREE.WebGLRenderer({antialias:true});
  G.ren.setSize(innerWidth,innerHeight); G.ren.setPixelRatio(Math.min(devicePixelRatio,2));
  G.ren.shadowMap.enabled=true; G.ren.shadowMap.type=THREE.PCFSoftShadowMap;
  G.ren.toneMapping=THREE.ACESFilmicToneMapping; G.ren.toneMappingExposure=0.9; G.ren.outputEncoding=THREE.sRGBEncoding;
  G.canvasW().appendChild(G.ren.domElement);

  // Build scenes
  G.buildBedroom(); G.buildTown(); G.buildBattleRoom(); G.buildStore(); G.buildEnding();

  G.curScene=G.sceneBed; G.state=S.ANIM;
  G.setAmbient(0.02);
  bind(); loop();
  startAwakening();
};

function startAwakening(){
  G.trans=true; G.fadeOv().classList.add('active'); // start black
  // Lying in bed looking slightly towards the room
  G.cam.position.set(4.2, G.EYE-0.4, 4.2);
  G.yaw=Math.PI/2.5; G.pitch=Math.PI/4; 
  applyCam();
  
  setTimeout(function(){
    // First blink open
    G.fadeOv().style.transition='opacity 0.4s';
    G.fadeOv().classList.remove('active');
    snd('step'); 
    setTimeout(function(){
      // Blink close
      G.fadeOv().classList.add('active');
      setTimeout(function(){
        // Open eyes and sit up
        G.fadeOv().style.transition='opacity 1s ease';
        G.fadeOv().classList.remove('active');
        
        G.camAnim.on=true; G.camAnim.type='wake'; G.camAnim.t=0;
        G.camAnim.sp=G.cam.position.clone();
        G.camAnim.sy=G.yaw; G.camAnim.spitch=G.pitch;
        
        var sitUp = setInterval(function(){
          G.camAnim.t+=0.02;
          var t = G.camAnim.t;
          if (t > 1) t = 1;
          // easeOutCubic
          var easeT = 1 - Math.pow(1 - t, 3);
          
          var ep=new THREE.Vector3(3.5, G.EYE, 3.5);
          G.cam.position.lerpVectors(G.camAnim.sp,ep,easeT);
          G.yaw = G.camAnim.sy + (-Math.PI/4 - G.camAnim.sy)*easeT; // Look toward center
          G.pitch = G.camAnim.spitch + (0 - G.camAnim.spitch)*easeT;
          
          // Apply rotation directly during interval since applyCam() skips when animating
          G.cam.rotation.y = G.yaw;
          G.cam.rotation.x = G.pitch;

          if(t>=1){ 
            clearInterval(sitUp); 
            G.camAnim.on=false; 
            G.state=S.BED_WALK; 
            G.trans=false; 
            // Restore default fade transition
            G.fadeOv().style.transition='opacity 0.6s ease';
          }
        }, 16);
      }, 500);
    }, 200);
  }, 1000);
}

/* ---- MOVEMENT ---- */
function move(){
  if(G.state===S.ANIM||G.state===S.TABLE||G.state===S.BATTLE||G.state===S.STORE||G.state===S.ENDING||G.state===S.DEAD||G.camAnim.on||G.trans)return;
  var cam=G.cam,fwd=new THREE.Vector3();cam.getWorldDirection(fwd);fwd.y=0;fwd.normalize();
  var rt=new THREE.Vector3();rt.crossVectors(fwd,new THREE.Vector3(0,1,0)).normalize();
  var w=false;
  if(G.keys['ArrowUp']||G.keys['w']||G.keys['W']){cam.position.addScaledVector(fwd,G.SPD);w=true;}
  if(G.keys['ArrowDown']||G.keys['s']||G.keys['S']){cam.position.addScaledVector(fwd,-G.SPD);w=true;}
  if(G.keys['ArrowLeft']||G.keys['a']||G.keys['A']){cam.position.addScaledVector(rt,-G.SPD);w=true;}
  if(G.keys['ArrowRight']||G.keys['d']||G.keys['D']){cam.position.addScaledVector(rt,G.SPD);w=true;}
  // Collision
  if(G.curScene===G.sceneBed){
    cam.position.x=Math.max(-5,Math.min(5,cam.position.x));
    cam.position.z=Math.max(-5.5,Math.min(5,cam.position.z));
    var dp=new THREE.Vector2(cam.position.x,cam.position.z);
    if(dp.length()<0.8){dp.normalize().multiplyScalar(0.8);cam.position.x=dp.x;cam.position.z=dp.y;}
  } else if(G.curScene===G.sceneTown){
    cam.position.x=Math.max(-25,Math.min(25,cam.position.x));
    cam.position.z=Math.max(-180,Math.min(8,cam.position.z));
    for(var i=0; i<G.BLDGS.length; i++){
      var b = G.BLDGS[i];
      var bw = b.id==='mansion' ? b.w+6 : b.w;
      var pad = 0.5;
      var minX = b.x - bw/2 - pad;
      var maxX = b.x + bw/2 + pad;
      var minZ = b.z - b.d/2 - pad;
      var maxZ = b.z + b.d/2 + pad;
      if(cam.position.x>minX && cam.position.x<maxX && cam.position.z>minZ && cam.position.z<maxZ){
        var d1=cam.position.x-minX, d2=maxX-cam.position.x, d3=cam.position.z-minZ, d4=maxZ-cam.position.z;
        var m=Math.min(d1,d2,d3,d4);
        if(m===d1) cam.position.x=minX;
        else if(m===d2) cam.position.x=maxX;
        else if(m===d3) cam.position.z=minZ;
        else if(m===d4) cam.position.z=maxZ;
      }
    }
  }
  // Head bob
  if(w){
    G.bobT+=G.BOB_S*0.016; cam.position.y=G.EYE+Math.sin(G.bobT)*G.BOB_A;
    cam.rotation.z=Math.sin(G.bobT*0.5)*G.BOB_R; G.walking=true;
    stepT+=0.016; if(stepT>0.4){snd('step');stepT=0;}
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
    
    if(dD < 0.6){
      if(!G.hasCoin) {
        if(G.state!==S.BED_NEAR_D){
          G.state=S.BED_NEAR_D; hide(G.pX());
          if(G.pBldgMsg()) G.pBldgMsg().textContent = "You are not yet ready, explore the room first";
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
      var facingT = camDir.dot(dirToT) > 0.7;

      if(dT < 2.5 && facingT && !G.hasCoin){
        if(G.state!==S.BED_NEAR_T){G.state=S.BED_NEAR_T;show(G.pX());hide(G.pBldg());}
      } else {
        if(G.state!==S.BED_WALK){G.state=S.BED_WALK;hide(G.pX());hide(G.pBldg());}
      }
    }
    
    if(G.pSign())G.pSign().style.opacity=Math.max(0,1-1.5/Math.min(dT,dD));
  }
  if(G.curScene===G.sceneTown&&(G.state===S.TOWN_WALK||G.state===S.TOWN_NEAR)){
    var nearest=null,nd=999;
    var doors=G.sceneTown.userData.bldgDoors;
    for(var i=0;i<doors.length;i++){
      var d=cam.position.distanceTo(doors[i].pos);
      if(d<nd){nd=d;nearest=doors[i];}
    }
    if(nearest&&nd<G.NEAR_BLDG){
      var b=nearest.data;
      var canE=false, msg='';
      if(b.type==='safe') { canE=true; msg=b.name; }
      else if(b.type==='store') { canE=!G.storeUsed; msg=canE?b.name:'The store is closed.'; }
      else if(b.type==='monster') { canE=G.monstersDefeated.indexOf(b.monster)<0; msg=canE?b.name:'Cleared.'; }
      else if(b.type==='boss') { canE=G.keysCollected.length>=4; msg=canE?b.name:'Locked. Need '+G.keysCollected.length+'/4 keys.'; }
      
      if(nd < 0.6 && canE && !G.trans) {
        G.nearBldgId = nearest.id;
        enterBuilding();
        return;
      }
      
      if(G.nearBldgId!==nearest.id || (G.pBldgMsg() && G.pBldgMsg().textContent!==msg)){
        G.nearBldgId=nearest.id; G.state=S.TOWN_NEAR;
        if(b.id !== 'home') {
          if(G.pBldgMsg())G.pBldgMsg().textContent=msg;
          show(G.pBldg());
        } else {
          hide(G.pBldg());
        }
      }
    } else {
      if(G.state===S.TOWN_NEAR){G.state=S.TOWN_WALK;G.nearBldgId=null;hide(G.pBldg());}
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
  G.notePaper().style.backgroundImage = 'url(assets/note_tattered.png)';
  G.notePaper().style.backgroundSize = 'cover';
  G.notePaper().style.backgroundPosition = 'center';
}
function tickDown(){
  if(!G.camAnim.on || G.camAnim.type !== 'table') return;
  G.camAnim.t += 0.007; 
  var t = G.camAnim.t < 0.5 ? 4 * G.camAnim.t * G.camAnim.t * G.camAnim.t : 1 - Math.pow(-2 * G.camAnim.t + 2, 3) / 2;
  if(t > 1) t = 1;
  
  var ep = new THREE.Vector3(0.1, 1.75, 0.0);
  G.cam.position.lerpVectors(G.camAnim.sp, ep, t);
  G.yaw   = G.camAnim.sy     + (0    - G.camAnim.sy)     * t;
  G.pitch = G.camAnim.spitch + (-Math.PI / 2 - G.camAnim.spitch) * t;
  G.cam.rotation.y = G.yaw; G.cam.rotation.x = G.pitch;
  
  // Fade to black as we approach the end
  if(t >= 0.8) G.fadeOv().style.opacity = (t - 0.8) / 0.2;
  
  if(G.camAnim.t >= 1){
    G.camAnim.on = false; 
    G.fadeOv().classList.add('active'); // Ensure full black
    setTimeout(function(){
      G.walkUI().style.display = 'none'; 
      show(G.noteUI());
      // Hide 3D note — player is conceptually "holding" it
      var n3d = G.sceneBed.userData.note3d;
      if(n3d) n3d.visible = false;
      G.state = G.S.TABLE;
      G.noteText().textContent = "You are not dreaming. This is Tao-Gila \u2014 a barangay trapped between worlds. The creatures here feed on fear. Only the Barya ng Tadhana \u2014 the Coin of Fate \u2014 can banish them. Find the five keys. Free this place. You are our last hope.";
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
  // Restore 3D note if player backs out via ESC before sliding it
  var n3d = G.sceneBed.userData.note3d;
  if(n3d && !G.hasCoin){ n3d.visible=true; n3d.position.set(0.1,0.801,-0.1); n3d.rotation.set(-Math.PI/2,0,-0.05); }
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    hide(G.noteUI()); hide(G.coinAcquiredUI()); G.walkUI().style.display='';
    // Return player to a position closer to the table (Z=2.0)
    // Set yaw to 0 to face the table/door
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
  if(G.sceneBed.userData.coin3d){G.sceneBed.remove(G.sceneBed.userData.coin3d);G.sceneBed.remove(G.sceneBed.userData.coinGlow);}
  G.showHUD();
  show(G.coinAcquiredUI());
  initUICoin();
  G.hasCoin = true;
}

var uiCoinScene, uiCoinRen, uiCoinCam, uiCoinMesh, uiCoinGroup, uiCoinAnimId;
function initUICoin(){
  var wrap = G.coinSpinWrap(); if(!wrap) return;
  if(!uiCoinRen){
    uiCoinScene = new THREE.Scene();
    uiCoinCam = new THREE.PerspectiveCamera(45, 1, 0.1, 10);
    uiCoinCam.position.z = 6;
    uiCoinRen = new THREE.WebGLRenderer({alpha:true, antialias:true});
    uiCoinRen.setSize(200, 200); uiCoinRen.setPixelRatio(window.devicePixelRatio);
    wrap.appendChild(uiCoinRen.domElement);
    
    var tl = new THREE.TextureLoader();
    var cFrontT = tl.load('assets/coin_front.png'); cFrontT.encoding = THREE.sRGBEncoding;
    var cBackT = tl.load('assets/coin_back.png'); cBackT.encoding = THREE.sRGBEncoding;

    var sideM = new THREE.MeshStandardMaterial({ color: 0x989088, metalness: 0.85, roughness: 0.6 });
    var frontM = new THREE.MeshStandardMaterial({ map: cFrontT, metalness: 0.7, roughness: 0.4 });
    var backM = new THREE.MeshStandardMaterial({ map: cBackT, metalness: 0.7, roughness: 0.4 });
    var mats = [sideM, frontM, backM];
    
    uiCoinMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.15, 64), mats);
    // Orient the mesh locally so faces are vertical
    uiCoinMesh.rotation.x = Math.PI/2;
    
    // Use a Group to handle the world-space flip cleanly
    uiCoinGroup = new THREE.Group();
    uiCoinGroup.add(uiCoinMesh);
    uiCoinScene.add(uiCoinGroup);
    
    var l1 = new THREE.PointLight(0x00f0ff, 1.5, 10); l1.position.set(-2, 2, 3); uiCoinScene.add(l1);
    var l2 = new THREE.PointLight(0x9b30ff, 1.5, 10); l2.position.set(2, -2, 3); uiCoinScene.add(l2);
    uiCoinScene.add(new THREE.AmbientLight(0xffffff, 0.3));
  }

  if(uiCoinAnimId) cancelAnimationFrame(uiCoinAnimId);
  var clock = new THREE.Clock();
  (function anim(){
    if(!G.coinAcquiredUI().classList.contains('hidden')){
      uiCoinAnimId = requestAnimationFrame(anim);
      var t = clock.getElapsedTime();
      // Rotate the GROUP around the vertical Y-axis for a clean left-to-right flip
      uiCoinGroup.rotation.y = t * 2.2; 
      
      // Levitation on the group as well
      uiCoinGroup.position.y = Math.sin(t * 1.2) * 0.25; 
      uiCoinRen.render(uiCoinScene, uiCoinCam);
    } else {
      uiCoinAnimId = null;
    }
  })();
}

var batCoinScene, batCoinRen, batCoinCam, batCoinMesh, batCoinGroup;
function initBattleCoin(){
  var wrap = document.getElementById('battle-coin-wrap'); if(!wrap) return;
  if(!batCoinRen){
    batCoinScene = new THREE.Scene();
    batCoinCam = new THREE.PerspectiveCamera(45, 1, 0.1, 10);
    batCoinCam.position.z = 6;
    batCoinRen = new THREE.WebGLRenderer({alpha:true, antialias:true});
    batCoinRen.setSize(300, 300); batCoinRen.setPixelRatio(window.devicePixelRatio);
    wrap.appendChild(batCoinRen.domElement);
    
    var tl = new THREE.TextureLoader();
    var cFrontT = tl.load('assets/coin_front.png'); cFrontT.encoding = THREE.sRGBEncoding;
    var cBackT = tl.load('assets/coin_back.png'); cBackT.encoding = THREE.sRGBEncoding;

    var sideM = new THREE.MeshStandardMaterial({ color: 0x989088, metalness: 0.85, roughness: 0.6 });
    var frontM = new THREE.MeshStandardMaterial({ map: cFrontT, metalness: 0.7, roughness: 0.4 });
    var backM = new THREE.MeshStandardMaterial({ map: cBackT, metalness: 0.7, roughness: 0.4 });
    var mats = [sideM, frontM, backM];
    
    batCoinMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 64), mats);
    batCoinMesh.rotation.x = Math.PI/2;
    
    batCoinGroup = new THREE.Group();
    batCoinGroup.add(batCoinMesh);
    batCoinScene.add(batCoinGroup);
    
    var l1 = new THREE.PointLight(0x00f0ff, 1.5, 10); l1.position.set(-2, 2, 3); batCoinScene.add(l1);
    var l2 = new THREE.PointLight(0x9b30ff, 1.5, 10); l2.position.set(2, -2, 3); batCoinScene.add(l2);
    batCoinScene.add(new THREE.AmbientLight(0xffffff, 0.3));
  }
  wrap.style.display = 'block';
  batCoinGroup.rotation.set(0,0,0);
  batCoinGroup.position.y = 0;
  batCoinMesh.rotation.x = Math.PI/2;
}
function hideBattleCoin(){
  var wrap = document.getElementById('battle-coin-wrap');
  if(wrap) wrap.style.display = 'none';
}

function movePaperAside(){
  if(G._paperMoving)return; G._paperMoving=true;
  snd('step');
  hide(G.noteDismiss());
  hide(G.noteUI());
  var n = G.sceneBed.userData.note3d;
  if(n){
    // Restore note to its original position and make it visible before animating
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
    G.curScene=G.sceneTown; G.cam.position.set(0,G.EYE,1.0); G.yaw=0; G.pitch=0;
    G.state=S.TOWN_WALK; G.setAmbient(0.04);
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
  if(b.type==='store'){if(G.storeUsed)return; openStore(); return;}
  if(b.type==='monster'){if(G.monstersDefeated.indexOf(b.monster)>=0)return; startBattle(b.monster);return;}
  if(b.type==='boss'){if(G.keysCollected.length<4)return; startBattle('diwata');return;}
}

function enterHouse(){
  if(G.trans)return; G.trans=true; snd('click');
  toggleWhisper(false);
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    G.curScene=G.sceneBed; 
    // Spawn player inside the bedroom, safely out of the auto-exit radius, facing the table
    G.cam.position.set(G.DOOR.x, G.EYE, G.DOOR.z + 1.8); 
    G.yaw=0; G.pitch=0; 
    G.state=S.BED_WALK; G.setAmbient(0.02);
    hide(G.pBldg()); hide(G.pX());
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},600);
  },500);
}

/* ---- BATTLE ---- */
function startBattle(mid){
  G.trans=true; snd('glitch'); toggleWhisper(false);
  G.fadeOv().classList.add('active');
  var mon=G.MON[mid]; G.curMonster=mon; G.monsterHP=mon.hp; G.battleActive=false; G.turnCount=0;
  // Set battle room colors
  if(G.sceneBattle.userData.light1){G.sceneBattle.userData.light1.color.setHex(mon.color);G.sceneBattle.userData.light2.color.setHex(mon.color);}
  setTimeout(function(){
    G.curScene=G.sceneBattle; G.cam.position.set(0,G.EYE,2); G.yaw=0; G.pitch=0;
    G.state=S.BATTLE; hide(G.pBldg()); show(G.battleUI()); 
    // Don't show coin immediately on first battle
    if (G.firstBattle !== undefined) initBattleCoin();
    G.monImg().src=mon.img; G.monName().textContent=mon.name;
    updateMonHP();
    G.typeWrite(G.batText(),mon.open,30,function(){
      if (G.firstBattle === undefined) {
        G.firstBattle = false;
        setTimeout(function(){
          G.typeWrite(G.batText(), "How can I fight such a monster...", 40, function() {
            setTimeout(function(){
              G.typeWrite(G.batText(), "Oh... the coin I picked up earlier is glowing.", 40, function() {
                setTimeout(function(){
                  G.typeWrite(G.batText(), "[Press Space to take out the coin]", 20, function() {
                    G.waitingForCoin = true;
                  });
                }, 800);
              });
            }, 1000);
          });
        }, 1000);
      } else {
        initBattleCoin();
        G.battleActive=true; show(G.batChoices());
      }
    });
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
  },500);
}
function fleeBattle(){
  if(G.trans||G.coinFlipping||!G.curMonster)return;
  if(G.curMonster.isBoss){
    G.typeWrite(G.batText(),"You cannot flee from destiny...",30);
    return;
  }
  G.trans=true; snd('wrong');
  G.takeDmg(1);
  hide(G.battleUI()); hideBattleCoin(); hide(G.batChoices()); hide(G.batResult());
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    G.curScene=G.sceneTown;
    G.cam.position.set(0,G.EYE,G.cam.position.z); G.yaw=0; G.pitch=0;
    // Restore town position near the building
    var mid = G.curMonster.id;
    var b=null;for(var i=0;i<G.BLDGS.length;i++){if(G.BLDGS[i].monster===mid||G.BLDGS[i].id===G.nearBldgId){b=G.BLDGS[i];break;}}
    if(b)G.cam.position.set(b.x,G.EYE,b.z+b.d/2+2);
    G.state=S.TOWN_WALK; G.nearBldgId=null; G.curMonster=null; G.battleActive=false;
    toggleWhisper(true);
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
  },600);
}
function updateMonHP(){
  var h='';for(var i=0;i<G.curMonster.hp;i++)h+='<span class="mh '+(i<G.monsterHP?'alive':'dead')+'">&#9829;</span>';
  G.monHPel().innerHTML=h;
}
function makeChoice(choice){
  if(!G.battleActive||G.trans)return;
  G.battleActive=false; hide(G.batChoices()); snd('flip');
  G.coinFlipping=true; G.coinVel=0.4+Math.random()*0.2; G.coinAngle=0; G.coinPhase=0;
  // Determine result
  var mon=G.curMonster;
  var isEdge=mon.isBoss&&G.turnCount>0&&Math.random()<0.15;
  var actual=Math.random()<0.5?'heads':'tails';
  var correct=!isEdge&&(choice===actual);
  G.coinResult=isEdge?'edge':correct?'correct':'wrong';
  G.coinCB=function(){
    G.coinFlipping=false;
    // Flash result
    G.batResult().textContent=isEdge?'EDGE!':correct?'HIT!':'MISS!';
    G.batResult().className=G.coinResult;
    show(G.batResult());
    snd(correct?'correct':isEdge?'glitch':'wrong');
    if(correct)G.monImg().classList.add('hit');
    setTimeout(function(){
      hide(G.batResult()); G.monImg().classList.remove('hit');
      G.turnCount++;
      if(correct){
        G.monsterHP--;updateMonHP();
        if(G.monsterHP<=0){
          G.typeWrite(G.batText(),mon.death,30,function(){
            setTimeout(function(){winBattle();},1500);
          });
        } else {
          G.typeWrite(G.batText(),mon.dmg[Math.min(G.turnCount-1,mon.dmg.length-1)],30,function(){
            G.battleActive=true;show(G.batChoices());
          });
        }
      } else if(isEdge){
        G.typeWrite(G.batText(),mon.edge||"The coin spins on its edge!",30,function(){
          G.battleActive=true;show(G.batChoices());
        });
      } else {
        startDodgeGame();
      }
    },1200);
  };
}

/* ---- DODGE MINI-GAME ---- */
function startDodgeGame() {
  G.dodgeActive = true; G.dodgeTimer = 3.5;
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  var seq = [];
  while(seq.length < 5) {
    var c = chars[Math.floor(Math.random()*chars.length)];
    if(seq.indexOf(c)===-1) seq.push(c);
  }
  seq.sort(); G.dodgeTarget = [].concat(seq);
  var scramble = [].concat(seq);
  scramble.sort(function(){return Math.random()-0.5;});
  G.dodgeSequence = scramble;

  var container = G.dodgeTiles(); container.innerHTML = '';
  scramble.forEach(function(c){
    var tile = document.createElement('div');
    tile.className = 'dodge-tile'; tile.textContent = c;
    tile.onclick = function() {
      if(!G.dodgeActive) return;
      if(c === G.dodgeTarget[0]) {
        G.dodgeTarget.shift(); tile.classList.add('correct'); snd('click');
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
  G.typeWrite(G.batText(), "Dodged! The beast misses you.", 30, function(){
    G.battleActive=true; show(G.batChoices());
  });
}
function dodgeFail() {
  if(!G.dodgeActive) return;
  G.dodgeActive = false; hide(G.dodgeUI()); snd('wrong');
  var mon = G.curMonster; var dead=G.takeDmg(1);
  if(dead){playerDeath();return;}
  G.typeWrite(G.batText(), mon.taunt[Math.min(G.turnCount-1,mon.taunt.length-1)], 30, function(){
    G.battleActive=true; show(G.batChoices());
  });
}
function winBattle(){
  var mid = G.curMonster ? G.curMonster.id : null;
  G.collectKey(mid);
  hide(G.battleUI()); hideBattleCoin(); G.trans=true;
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    if (mid === 'tikbalang' && !G.hasMap) {
      G.hasMap = true; G.updateHUD();
      show(G.mapAcquiredUI());
      setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
    } else {
      finishWinBattleReturn(mid);
    }
  },600);
}
function finishWinBattleReturn(mid) {
  G.curScene=G.sceneTown; G.curMonster=null;
  G.cam.position.set(0,G.EYE,G.cam.position.z); G.yaw=0; G.pitch=0;
  var b=null;for(var i=0;i<G.BLDGS.length;i++){if(G.BLDGS[i].monster===mid||G.BLDGS[i].id===G.nearBldgId){b=G.BLDGS[i];break;}}
  if(b)G.cam.position.set(b.x,G.EYE,b.z+b.d/2+2);
  else G.cam.position.set(0,G.EYE,0);
  G.state=S.TOWN_WALK; G.nearBldgId=null;
  toggleWhisper(true);
  if(G.monstersDefeated.indexOf('diwata')>=0){
    G.curScene=G.sceneEnd; G.cam.position.set(0,G.EYE,2); toggleWhisper(false); startEnding();
  }
  setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
}
function closeMapAcquired() {
  if(G.trans)return; G.trans=true; snd('click');
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    hide(G.mapAcquiredUI());
    finishWinBattleReturn('tikbalang');
  },500);
}
function playerDeath(){
  G.battleActive=false; hide(G.battleUI()); hideBattleCoin(); hide(G.batChoices());
  G.deathScreen().classList.remove('hidden');
  setTimeout(function(){G.deathScreen().classList.add('visible');},50);
  setTimeout(function(){
    G.resetForDeath(); G.updateHUD();
    G.curScene=G.sceneTown; G.cam.position.set(0,G.EYE,6); G.yaw=Math.PI; G.pitch=0;
    G.state=S.TOWN_WALK; G.curMonster=null; G.nearBldgId=null;
    G.deathScreen().classList.remove('visible');
    toggleWhisper(true);
    setTimeout(function(){G.deathScreen().classList.add('hidden');G.fadeOv().classList.remove('active');G.trans=false;},800);
  },3500);
}

/* ---- STORE ---- */
function openStore(){
  G.trans=true; snd('click'); G.fadeOv().classList.add('active');
  toggleWhisper(false);
  setTimeout(function(){
    G.curScene=G.sceneStore; G.cam.position.set(0,G.EYE,2); G.yaw=0; G.pitch=0;
    G.state=S.STORE; hide(G.pBldg()); show(G.storeUI());
    G.typeWrite(G.storeText(),"Anak, you look tired. Let me help you before you go back out there.",30,function(){
      show(G.storeMenu());
    });
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
  },500);
}
function storeHeal(){
  if(G.playerHP>=G.maxHP){G.typeWrite(G.storeText(),"You're already at full health, anak.",30);return;}
  G.heal(4); snd('correct'); hide(G.storeMenu());
  G.typeWrite(G.storeText(),"Here, drink this. It will restore your strength.",30,function(){show(G.storeMenu());});
}
function storeBuyCharm(){
  if(G.hasCharm){G.typeWrite(G.storeText(),"You already have the charm, anak.",30);return;}
  if(G.playerHP<=2){G.typeWrite(G.storeText(),"You're too weak. I can't take your health, anak.",30);return;}
  G.takeDmg(2); G.hasCharm=true; G.updateHUD(); snd('glitch'); hide(G.storeMenu());
  G.typeWrite(G.storeText(),"This charm will save you once. Use it wisely.",30,function(){show(G.storeMenu());});
}
function leaveStore(){
  G.storeUsed=true; hide(G.storeUI()); hide(G.storeMenu()); G.trans=true;
  G.fadeOv().classList.add('active');
  setTimeout(function(){
    G.curScene=G.sceneTown;
    var b=G.BLDGS[2]; G.cam.position.set(b.x,G.EYE,b.z+b.d/2+2); G.yaw=0; G.pitch=0;
    G.state=S.TOWN_WALK; G.nearBldgId=null;
    toggleWhisper(true);
    setTimeout(function(){G.fadeOv().classList.remove('active');G.trans=false;},400);
  },500);
}

/* ---- ENDING ---- */
function startEnding(){
  G.state=S.ENDING; show(G.endUI());
  var cl=G.sceneEnd.userData.chestLight;
  var t=0;
  var ramp=setInterval(function(){t+=0.02;if(cl)cl.intensity=t*3;if(t>=1){clearInterval(ramp);
    G.typeWrite(G.endTyped(),"The chest opens. A blinding light erupts. The darkness recedes. Tao-Gila is free. And somewhere, faintly, you hear the sound of a coin landing... heads.",40,function(){
      setTimeout(function(){
        G.fadeOv().className='active white';
        setTimeout(function(){
          G.endTyped().textContent='';
          if(G.credits)G.credits().classList.remove('hidden');
          G.fadeOv().className='';
        },2000);
      },2000);
    });
  }},50);
}

/* ---- UPDATES ---- */
function updateBedroom(){
  if(G.curScene!==G.sceneBed)return;
  var t=Date.now()*0.01,ud=G.sceneBed.userData;
  if(ud.lampLight)ud.lampLight.intensity=0.4+Math.sin(t)*0.1+Math.sin(t*2.3)*0.08;
  if(ud.candleLight)ud.candleLight.intensity=0.25+Math.sin(t*1.5+1)*0.08;
  if(ud.coinGlow)ud.coinGlow.intensity=0.4+Math.sin(t*0.5)*0.2;
}
function updateTown(){
  if(G.curScene!==G.sceneTown)return;
  var t=Date.now()*0.01,ud=G.sceneTown.userData;
  if(ud.playerLight) {
    ud.playerLight.position.copy(G.cam.position);
    ud.playerLight.position.y += Math.sin(t*0.5)*0.03; // slight flicker
  }
  if(ud.lamps)for(var i=0;i<ud.lamps.length;i++)ud.lamps[i].intensity=0.5+Math.sin(t+i)*0.12;
  if(ud.embers){
    var p=ud.embers.geometry.attributes.position.array;
    for(var i=0;i<p.length;i+=3){p[i]+=Math.sin(t*0.1+i)*0.003;p[i+1]+=0.003;if(p[i+1]>4)p[i+1]=0.5;p[i+2]+=Math.cos(t*0.1+i)*0.002;}
    ud.embers.geometry.attributes.position.needsUpdate=true;
    ud.embers.material.opacity=0.4+Math.sin(t*0.5)*0.2;
  }
}
function updateBattle(){
  if(!batCoinGroup)return;
  var cg=batCoinGroup;
  if(G.coinFlipping){
    G.coinAngle+=G.coinVel; G.coinVel*=0.985; G.coinPhase+=0.016;
    cg.rotation.x=G.coinAngle;
    cg.position.y=2+Math.sin(G.coinPhase*3)*0.5*(1-G.coinPhase*0.3);
    if(G.coinVel<0.02){
      G.coinFlipping=false;
      cg.rotation.x=G.coinResult==='correct'?0:Math.PI;
      if(G.coinResult==='edge') cg.rotation.x=Math.PI/2;
      if(G.coinCB){var cb=G.coinCB;G.coinCB=null;cb();}
    }
  } else {
    cg.rotation.y+=0.01; cg.position.y=Math.sin(Date.now()*0.002)*0.1;
  }
  if(batCoinRen) batCoinRen.render(batCoinScene, batCoinCam);
}

/* ---- INPUT ---- */
function bind(){
  window.addEventListener('keydown',function(e){
    G.keys[e.key]=true; G.unlockAudio();
    if(e.key==='x'||e.key==='X'){
      // Bedroom: table inspect
      if(G.state===S.BED_NEAR_T&&!G.trans)startDown();
      // Bedroom: door enter
      else if(G.state===S.BED_NEAR_D&&!G.trans)enterTown();
      // Town: building enter
      else if(G.state===S.TOWN_NEAR&&!G.trans)enterBuilding();
      // Table: move paper aside (when dismiss button is visible)
      else if(G.state===S.TABLE&&!G.trans){
        var nd=G.noteDismiss();
        if(nd&&!nd.classList.contains('hidden')){movePaperAside();return;}
        var pu=G.coinPickupUI();
        if(pu&&!pu.classList.contains('hidden')){pickupCoin();return;}
        var ca=document.getElementById('coin-acquired-ui');
        if(ca&&!ca.classList.contains('hidden')){closeAcquiredUI();return;}
      }
    }
    if((e.key==='m'||e.key==='M') && G.hasMap && (G.state===S.TOWN_WALK||G.state===S.TOWN_NEAR)){
      var m = G.mapUI(); 
      if(m) {
        m.classList.toggle('hidden');
        if (!m.classList.contains('hidden')) drawMap();
      }
    }
    if(e.code==='Space' && G.waitingForCoin){
      G.waitingForCoin = false;
      snd('click');
      initBattleCoin();
      G.batText().innerHTML = '';
      G.battleActive = true; show(G.batChoices());
    }
    if(e.key==='Escape'){
      if(G.mapUI() && !G.mapUI().classList.contains('hidden')) { G.mapUI().classList.add('hidden'); }
      else if(G.state===S.TABLE&&!G.trans)standUp();
      else if(G.state===S.BATTLE&&!G.trans)fleeBattle();
    }
    if(e.key==='1'&&G.state===S.BATTLE&&G.battleActive)makeChoice('heads');
    if(e.key==='2'&&G.state===S.BATTLE&&G.battleActive)makeChoice('tails');
  });
  window.addEventListener('keyup',function(e){G.keys[e.key]=false;});
  // Mouse look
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
  window.addEventListener('resize',function(){G.cam.aspect=innerWidth/innerHeight;G.cam.updateProjectionMatrix();G.ren.setSize(innerWidth,innerHeight);});
  
  // Button clicks (mouse)
  if(G.btnHeads()) G.btnHeads().addEventListener('click',function(){if(G.battleActive)makeChoice('heads');});
  if(G.btnTails()) G.btnTails().addEventListener('click',function(){if(G.battleActive)makeChoice('tails');});
  if(G.noteDismiss()) G.noteDismiss().addEventListener('click',function(){if(G.state===S.TABLE&&!G.trans)movePaperAside();});
  if(G.btnPickup()) G.btnPickup().addEventListener('click',function(){if(!G.trans)pickupCoin();});
  if(G.btnContinueCoin()) G.btnContinueCoin().addEventListener('click',function(){if(!G.trans)closeAcquiredUI();});
  if(G.btnContinueMap()) G.btnContinueMap().addEventListener('click',function(){if(!G.trans)closeMapAcquired();});
  if(G.btnHeal()) G.btnHeal().addEventListener('click',storeHeal);
  if(G.btnCharm()) G.btnCharm().addEventListener('click',storeBuyCharm);
  if(G.btnLeave()) G.btnLeave().addEventListener('click',leaveStore);
  
  // Prompt clicks (mouse interaction)
  if(G.pX()) G.pX().addEventListener('click', function(){
    if(G.state===S.BED_NEAR_T&&!G.trans) startDown();
  });
  if(G.pBldg()) G.pBldg().addEventListener('click', function(){
    if(G.state===S.TOWN_NEAR&&!G.trans) enterBuilding();
  });
}

/* ---- RENDER LOOP ---- */
function loop(){
  requestAnimationFrame(loop);
  move(); applyCam(); checkNear(); tickDown();
  updateBedroom(); updateTown(); updateBattle();
  if(G.dodgeActive) {
    G.dodgeTimer -= 0.016;
    if(G.dodgeTimerBar()) G.dodgeTimerBar().style.width = Math.max(0, (G.dodgeTimer/3.5)*100) + '%';
    if(G.dodgeTimer <= 0) dodgeFail();
  }
  if(G.curScene&&G.cam&&G.ren)G.ren.render(G.curScene,G.cam);
}

function snd(t){G.snd(t);}
function show(el){if(el)el.classList.remove('hidden');}
function hide(el){if(el)el.classList.add('hidden');}

function toggleWhisper(play) {
  var w = document.getElementById('whisper-audio');
  if(!w) return;
  if(play) {
    w.volume = 0.015;
    w.play().catch(function(){});
  } else {
    w.pause();
  }
}

function drawMap() {
  var canvas = document.getElementById('map-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var w = canvas.width;
  var h = canvas.height;
  
  var grad = ctx.createLinearGradient(0,0,w,h);
  grad.addColorStop(0,'#d4c9a8'); grad.addColorStop(0.5,'#c4b898'); grad.addColorStop(1,'#b8a880');
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,w,h);
  
  ctx.strokeStyle = 'rgba(0,0,0,0.1)';
  ctx.lineWidth = 1;
  for(var i=0; i<w; i+=40) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,h); ctx.stroke(); }
  for(var i=0; i<h; i+=40) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(w,i); ctx.stroke(); }

  function mX(x) { return 300 + x * 10; }
  function mY(z) { return 100 + (10 - z) * 3; }

  if (G.TRAIL_POINTS) {
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(92, 26, 6, 0.4)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var pts = G.TRAIL_POINTS;
    ctx.moveTo(mX(pts[0].x), mY(pts[0].z));
    for(var j=1; j<pts.length; j++) {
      ctx.lineTo(mX(pts[j].x), mY(pts[j].z));
    }
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  G.BLDGS.forEach(function(b) {
    var bx = mX(b.x);
    var by = mY(b.z);
    
    ctx.fillStyle = '#111';
    ctx.font = '24px sans-serif';
    var icon = '🏠';
    if (b.icon === 'hut') icon = '🛖';
    else if (b.icon === 'store') icon = '🏪';
    else if (b.icon === 'school') icon = '🏫';
    else if (b.icon === 'cross') icon = '⛪';
    else if (b.icon === 'shack') icon = '🏚️';
    else if (b.icon === 'mansion') icon = '🏰';
    
    if (b.type === 'monster' && G.monstersDefeated.indexOf(b.monster) >= 0) {
      icon = '✅';
    }
    if (b.type === 'boss' && G.keysCollected.length < 4) {
      icon = '🔒';
    }
    
    ctx.fillText(icon, bx, by);
    
    ctx.font = '14px var(--title)';
    ctx.fillStyle = '#222';
    ctx.fillText(b.name, bx, by + 20);
  });
  
  var px = mX(G.cam.position.x);
  var py = mY(G.cam.position.z);
  ctx.fillStyle = '#ff0000';
  ctx.font = '24px sans-serif';
  ctx.fillText('📍', px, py - 10);
  
  ctx.font = '20px var(--title)';
  ctx.fillStyle = '#333';
  ctx.fillText('N', 50, 50);
  ctx.beginPath(); ctx.moveTo(50, 60); ctx.lineTo(50, 80); ctx.stroke();
}

document.addEventListener('DOMContentLoaded',G.initGame);
})();
