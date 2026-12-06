/* scenes_bedroom.js — 3D Bedroom Scene Builder (Sawali, Volumetric Moonlight, Gasera & Scare Figure) */
(function(){
  var G = window.TG, wt = G.woodTex;

  G.buildBedroom = function(){
    var sc = new THREE.Scene();
    sc.background = new THREE.Color(0x020204);
    sc.fog = new THREE.FogExp2(0x020204, G.isMobile ? 0.036 : 0.045);
    G.sceneBed = sc;

    // 1. Floor (rich aged wood planks)
    var ft = wt(512,512,'382114'); ft.repeat.set(4,4);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(12,12), new THREE.MeshStandardMaterial({map:ft, bumpMap:ft, bumpScale:0.03, roughness:0.78}));
    floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; sc.add(floor);

    // 2. Walls (woven Filipino sawali texture)
    var sawT = G.sawaliTex(256,256); sawT.repeat.set(3,2);
    var wm = new THREE.MeshStandardMaterial({map:sawT, bumpMap:sawT, bumpScale:0.04, color:0x8c7a68, roughness:0.9});
    var wg = new THREE.PlaneGeometry(12,6);
    [[0,3,-6,0],[6,3,0,-Math.PI/2],[0,3,6,Math.PI],[-6,3,0,Math.PI/2]].forEach(function(p,i){
      if(i===3) return;
      var w=new THREE.Mesh(wg,wm); w.position.set(p[0],p[1],p[2]); w.rotation.y=p[3]; w.receiveShadow=true; sc.add(w);
    });
    var sawSide = G.sawaliTex(256,256); sawSide.repeat.set(1,2);
    var wmSide = new THREE.MeshStandardMaterial({map:sawSide, bumpMap:sawSide, bumpScale:0.04, color:0x8c7a68, roughness:0.9});
    var wLB=new THREE.Mesh(new THREE.PlaneGeometry(4,6),wmSide); wLB.position.set(-6,3,-4); wLB.rotation.y=Math.PI/2; sc.add(wLB);
    var wLF=new THREE.Mesh(new THREE.PlaneGeometry(4,6),wmSide); wLF.position.set(-6,3,4); wLF.rotation.y=Math.PI/2; sc.add(wLF);
    var wLT=new THREE.Mesh(new THREE.PlaneGeometry(4,1.5),wmSide); wLT.position.set(-6,5.25,0); wLT.rotation.y=Math.PI/2; sc.add(wLT);
    var wLBt=new THREE.Mesh(new THREE.PlaneGeometry(4,1),wmSide); wLBt.position.set(-6,0.5,0); wLBt.rotation.y=Math.PI/2; sc.add(wLBt);

    // 3. Ceiling + exposed beams
    var ceilTex = wt(256,256,'1a110a'); ceilTex.repeat.set(3,3);
    var ceil=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.MeshStandardMaterial({map:ceilTex, roughness:0.95}));
    ceil.rotation.x=Math.PI/2; ceil.position.y=6; sc.add(ceil);
    var bm=new THREE.MeshStandardMaterial({map:wt(128,128,'2c180c'), roughness:0.88});
    for(var i=-4;i<=4;i+=4){var b=new THREE.Mesh(new THREE.BoxGeometry(12,0.3,0.3),bm);b.position.set(0,5.85,i);sc.add(b);}

    // Wainscoting panels
    var wpm=new THREE.MeshStandardMaterial({map:wt(256,128,'26180f'), roughness:0.85});
    var wpB=new THREE.Mesh(new THREE.BoxGeometry(12,2,0.08),wpm); wpB.position.set(0,1,-5.96); sc.add(wpB);
    var wpR=new THREE.Mesh(new THREE.BoxGeometry(0.08,2,12),wpm); wpR.position.set(5.96,1,0); sc.add(wpR);
    var wpF=new THREE.Mesh(new THREE.BoxGeometry(12,2,0.08),wpm); wpF.position.set(0,1,5.96); sc.add(wpF);

    // 4. Window + Outside Diorama + Hidden Scare Figure
    var winG=new THREE.Group();
    var frM=new THREE.MeshStandardMaterial({color:0x3a2518,roughness:0.6});
    winG.add(mk(new THREE.BoxGeometry(4,0.15,0.08),frM,[0,1.6,0]));
    winG.add(mk(new THREE.BoxGeometry(4,0.15,0.08),frM,[0,-1.1,0]));
    winG.add(mk(new THREE.BoxGeometry(0.15,2.85,0.08),frM,[-1.9,0.25,0]));
    winG.add(mk(new THREE.BoxGeometry(0.15,2.85,0.08),frM,[1.9,0.25,0]));
    winG.add(mk(new THREE.BoxGeometry(3.8,0.06,0.06),frM,[0,0.25,0]));
    winG.add(mk(new THREE.BoxGeometry(0.06,2.7,0.06),frM,[0,0.25,0]));
    var glass=new THREE.Mesh(new THREE.PlaneGeometry(3.6,2.5),new THREE.MeshStandardMaterial({color:0x0a1520,transparent:true,opacity:0.25}));
    glass.position.set(0,0.25,0); winG.add(glass);

    // Curtains
    var cuG=new THREE.PlaneGeometry(1,2.8,8,4);
    var cA=cuG.attributes.position.array; for(var i=0;i<cA.length;i+=3)cA[i+2]=Math.sin(cA[i]*12)*0.04;
    cuG.computeVertexNormals();
    var cuM=new THREE.MeshStandardMaterial({color:0x5a1622,side:THREE.DoubleSide,roughness:0.9});
    var cL=new THREE.Mesh(cuG,cuM); cL.position.set(-1.3,0.25,0.08); winG.add(cL);
    var cR=new THREE.Mesh(cuG.clone(),cuM); cR.position.set(1.3,0.25,0.08); winG.add(cR);

    // Outside diorama
    var dM=new THREE.Mesh(new THREE.SphereGeometry(1.5,16,16),new THREE.MeshBasicMaterial({color:0xaabbdd}));
    dM.position.set(-3,3,-8); winG.add(dM);
    var moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:0x7799cc, transparent:true, opacity:0.45, blending:THREE.AdditiveBlending, depthWrite:false}));
    moonHalo.scale.set(9,9,1); moonHalo.position.set(-3,3,-7.8); winG.add(moonHalo);

    for(var i=0;i<4;i++){
      var tg=new THREE.Group();
      var trkM=new THREE.MeshStandardMaterial({color:0x0a0705, roughness:1});
      tg.add(mk(new THREE.CylinderGeometry(0.22,0.46,6.5,6),trkM,[0,0,0]));
      [[-0.8,2.4,0.5],[0.9,2.9,-0.4]].forEach(function(bp){
        var lb=mk(new THREE.CylinderGeometry(0.06,0.16,2.6,5),trkM,[bp[0],bp[1],bp[2]]);
        lb.rotation.z=bp[0]<0?0.8:-0.8; tg.add(lb);
      });
      var cnp=new THREE.Mesh(new THREE.IcosahedronGeometry(1.5,0),new THREE.MeshStandardMaterial({color:0x050a05, roughness:1}));
      cnp.position.set(0,3.8,0); cnp.scale.set(1.2,0.7,1.2); tg.add(cnp);
      tg.position.set((Math.random()-0.5)*8,-1.5,-4-Math.random()*2);
      winG.add(tg);
    }

    // Scare Figure outside window (revealed during post-coin scare)
    var scareFig = new THREE.Group();
    var figMat = new THREE.MeshBasicMaterial({color:0x050203});
    scareFig.add(mk(new THREE.CylinderGeometry(0.28,0.45,1.8,8), figMat, [0,-0.2,-0.8]));
    scareFig.add(mk(new THREE.SphereGeometry(0.26,10,10), figMat, [0,0.85,-0.8]));
    var eyeMat = new THREE.MeshBasicMaterial({color:0xff2211});
    scareFig.add(mk(new THREE.SphereGeometry(0.04,8,8), eyeMat, [-0.09,0.88,-0.56]));
    scareFig.add(mk(new THREE.SphereGeometry(0.04,8,8), eyeMat, [0.09,0.88,-0.56]));
    scareFig.visible = false;
    winG.add(scareFig);
    sc.userData.scareFigure = scareFig;

    winG.position.set(-5.9,2.5,0); winG.rotation.y=Math.PI/2; sc.add(winG);

    // Moonlight + Volumetric Moonbeam Shaft + Dust Motes
    var ml=new THREE.SpotLight(0x7799dd, G.isMobile ? 1.25 : 0.95, 16, Math.PI/4, 0.55, 1);
    ml.position.set(-5.2,4.1,0); ml.target.position.set(0.5,0,0);
    ml.castShadow=true; ml.shadow.mapSize.set(G.isMobile?512:1024, G.isMobile?512:1024); ml.shadow.bias=-0.001;
    sc.add(ml); sc.add(ml.target);
    sc.userData.moonSpot = ml;

    var beamMat = new THREE.MeshBasicMaterial({color:0x6688cc, transparent:true, opacity:0.055, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide});
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 2.3, 6.2, 16, 1, true), beamMat);
    beam.position.set(-2.9, 1.85, 0);
    beam.rotation.z = Math.PI / 3.2;
    sc.add(beam);

    var moteGeo = new THREE.BufferGeometry();
    var motePos = [];
    for (var mi=0; mi<28; mi++) {
      motePos.push(-4.5 + Math.random()*5.5, 0.3 + Math.random()*3.2, (Math.random()-0.5)*3.0);
    }
    moteGeo.setAttribute('position', new THREE.Float32BufferAttribute(motePos, 3));
    var motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({color:0xccddee, size:0.045, transparent:true, opacity:0.45, blending:THREE.AdditiveBlending, depthWrite:false}));
    sc.add(motes);
    sc.userData.dustMotes = motes;

    // 5. Door
    var dG=new THREE.Group();
    var dM2=new THREE.MeshStandardMaterial({map:wt(128,256,'24150c'), roughness:0.85});
    dG.add(mk(new THREE.BoxGeometry(1.4,2.6,0.05),dM2,[0,0,0]));
    dG.add(mk(new THREE.BoxGeometry(1,0.9,0.02),new THREE.MeshStandardMaterial({color:0x2b1b11}),[0,0.5,0.03]));
    dG.add(mk(new THREE.BoxGeometry(1,0.9,0.02),new THREE.MeshStandardMaterial({color:0x2b1b11}),[0,-0.5,0.03]));
    dG.add(mk(new THREE.SphereGeometry(0.035,12,12),new THREE.MeshStandardMaterial({color:0xddaa33,metalness:0.85}),[0.55,0,0.04]));
    var dfM=new THREE.MeshStandardMaterial({color:0x1a110a});
    dG.add(mk(new THREE.BoxGeometry(0.08,2.6,0.08),dfM,[-0.75,0,0]));
    dG.add(mk(new THREE.BoxGeometry(0.08,2.6,0.08),dfM,[0.75,0,0]));
    dG.add(mk(new THREE.BoxGeometry(1.6,0.08,0.08),dfM,[0,1.35,0]));
    dG.position.set(0,1.3,-5.92); sc.add(dG);

    // Eerie green glow under door
    var crack=new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.03),new THREE.MeshBasicMaterial({color:0x88ff88}));
    crack.position.set(0,0.015,-5.88); sc.add(crack);
    var dLt=new THREE.PointLight(0x88ff88,0.65,3.5); dLt.position.set(0,0.15,-5.5); sc.add(dLt);
    sc.userData.doorLight = dLt;

    // 6. Table
    var tG=new THREE.Group(); var tt=wt(512,256,'663e22');
    var tm=new THREE.MeshStandardMaterial({map:tt, bumpMap:tt, bumpScale:0.02, roughness:0.5});
    var lm=new THREE.MeshStandardMaterial({color:0x3a2510,roughness:0.6});
    var top=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.06,1.2),tm); top.position.y=0.76; top.castShadow=true; top.receiveShadow=true; tG.add(top);
    [[0,.7,.58,2,.1,.04],[0,.7,-.58,2,.1,.04],[-1,.7,0,.04,.1,1.1],[1,.7,0,.04,.1,1.1]].forEach(function(a){
      tG.add(mk(new THREE.BoxGeometry(a[3],a[4],a[5]),lm,[a[0],a[1],a[2]]));
    });
    [[-1,.35,.55],[1,.35,.55],[-1,.35,-.55],[1,.35,-.55]].forEach(function(p){
      var l=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.7,0.06),lm); l.position.set(p[0],p[1],p[2]); l.castShadow=true; tG.add(l);
    });
    tG.position.copy(G.TBL); sc.add(tG);

    // 7. Chair
    var chG=new THREE.Group(); var cM=new THREE.MeshStandardMaterial({color:0x3a2518,roughness:0.7});
    chG.add(mk(new THREE.BoxGeometry(0.5,0.04,0.5),cM,[0,0.42,0]));
    chG.add(mk(new THREE.BoxGeometry(0.5,0.4,0.04),cM,[0,0.62,-0.23]));
    [[-0.2,0.21,-0.2],[0.2,0.21,-0.2],[-0.2,0.21,0.2],[0.2,0.21,0.2]].forEach(function(p){
      chG.add(mk(new THREE.BoxGeometry(0.04,0.42,0.04),cM,p));
    });
    chG.position.set(0,0,1.2); chG.rotation.y=Math.PI; sc.add(chG);

    // 8. Note
    var noteTex = new THREE.TextureLoader().load('assets/note_tattered.png?v=20261206b');
    noteTex.encoding = THREE.sRGBEncoding;
    noteTex.anisotropy = 16;
    var note=new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.46), new THREE.MeshStandardMaterial({map:noteTex, roughness:0.8, metalness:0.1, transparent:true, alphaTest:0.1}));
    note.rotation.x = -Math.PI/2;
    note.position.set(0.1, 0.801, -0.1);
    note.rotation.z = -0.05;
    sc.add(note);
    sc.userData.note3d = note;

    // 9. Coin (warm colonial gold glow — NO neon cyan!)
    var tl = new THREE.TextureLoader();
    var cFrontT = tl.load('assets/coin_front.png'); cFrontT.encoding = THREE.sRGBEncoding;
    var cBackT = tl.load('assets/coin_back.png'); cBackT.encoding = THREE.sRGBEncoding;
    var sideM = new THREE.MeshStandardMaterial({ color: 0xb09058, metalness: 0.85, roughness: 0.45 });
    var frontM = new THREE.MeshStandardMaterial({ map: cFrontT, metalness: 0.72, roughness: 0.38 });
    var backM = new THREE.MeshStandardMaterial({ map: cBackT, metalness: 0.72, roughness: 0.38 });
    var coin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 32), [sideM, frontM, backM]);
    coin.position.set(0.5, 0.795, -0.1);
    coin.rotation.y = -Math.PI/4;
    sc.add(coin);

    var coinGlow = new THREE.PointLight(0xffbb33, 0.65, 2.5);
    coinGlow.position.set(0.5, 0.88, -0.1);
    sc.add(coinGlow);
    var coinHalo = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:0xffcc44, transparent:true, opacity:0.45, blending:THREE.AdditiveBlending, depthWrite:false}));
    coinHalo.scale.set(0.45, 0.45, 1); coinHalo.position.set(0.5, 0.83, -0.1);
    sc.add(coinHalo);
    sc.userData.coinGlow = coinGlow;
    sc.userData.coinHalo = coinHalo;
    sc.userData.coin3d = coin;

    // 10. Gasera (Oil lamp on table — picked up with coin!)
    var lpG=new THREE.Group();
    lpG.add(mk(new THREE.CylinderGeometry(0.06,0.08,0.08,12),new THREE.MeshStandardMaterial({color:0xb88438,metalness:0.8,roughness:0.3}),[0,0.04,0]));
    lpG.add(mk(new THREE.CylinderGeometry(0.04,0.05,0.14,12),new THREE.MeshStandardMaterial({color:0xffddaa,transparent:true,opacity:0.45,emissive:0xffaa44,emissiveIntensity:0.5}),[0,0.15,0]));
    var flame=new THREE.PointLight(0xffaa44, G.isMobile ? 0.95 : 0.75, 5.5); flame.position.y=0.14; lpG.add(flame);
    var lpHalo = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:0xffaa44, transparent:true, opacity:0.5, blending:THREE.AdditiveBlending, depthWrite:false}));
    lpHalo.scale.set(0.7, 0.7, 1); lpHalo.position.y=0.15; lpG.add(lpHalo);
    lpG.position.set(0.72,0.79,-0.35); sc.add(lpG);
    sc.userData.lampLight=flame;
    sc.userData.lampGroup=lpG;

    // 11. Stacked books
    var bkC=[0x4a2222,0xdcca98,0x111111,0x5a3828];
    for(var i=0;i<4;i++){
      var bk=new THREE.Mesh(new THREE.BoxGeometry(0.18+Math.random()*0.08,0.035,0.25),new THREE.MeshStandardMaterial({color:bkC[i],roughness:0.9}));
      bk.position.set(-0.6,0.8+i*0.035,-0.3); bk.rotation.y=(Math.random()-0.5)*0.4; sc.add(bk);
    }

    // 12. Bed (Papag with Kulambo)
    var bedG=new THREE.Group();
    var bdM=new THREE.MeshStandardMaterial({color:0x3a2518,roughness:0.9});
    bedG.add(mk(new THREE.BoxGeometry(1.8,0.25,2.2),bdM,[0,0.38,0]));
    for(var si=0;si<5;si++){
      bedG.add(mk(new THREE.BoxGeometry(1.7,0.03,0.12),new THREE.MeshStandardMaterial({color:0x2e1d10,roughness:0.95}),[0,0.27,-0.8+si*0.4]));
    }
    var postGeo=new THREE.CylinderGeometry(0.04,0.05,2.4,8);
    [[-0.8,1.2,-1.0],[0.8,1.2,-1.0],[-0.8,1.2,1.0],[0.8,1.2,1.0]].forEach(function(p){
      var post=mk(postGeo,bdM,p);
      post.rotation.x=(Math.random()-0.5)*0.04; post.rotation.z=(Math.random()-0.5)*0.04;
      bedG.add(post);
    });
    bedG.add(mk(new THREE.CylinderGeometry(0.025,0.025,1.6,8),bdM,[0,2.4,-1.0],[0,0,Math.PI/2]));
    bedG.add(mk(new THREE.CylinderGeometry(0.025,0.025,1.6,8),bdM,[0,2.4,1.0],[0,0,Math.PI/2]));
    bedG.add(mk(new THREE.CylinderGeometry(0.025,0.025,2.0,8),bdM,[-0.8,2.4,0],[Math.PI/2,0,0]));
    bedG.add(mk(new THREE.CylinderGeometry(0.025,0.025,2.0,8),bdM,[0.8,2.4,0],[Math.PI/2,0,0]));
    bedG.add(mk(new THREE.CylinderGeometry(0.015,0.015,2.06,6),bdM,[-0.8,1.5,0],[Math.PI/2,0,0]));
    bedG.add(mk(new THREE.CylinderGeometry(0.015,0.015,2.06,6),bdM,[0.8,1.5,0],[Math.PI/2,0,0]));
    bedG.add(mk(new THREE.BoxGeometry(1.5,0.6,0.04),new THREE.MeshStandardMaterial({color:0x2a1a0e,roughness:0.92}),[0,0.8,-0.98]));

    var banigC=document.createElement('canvas'); banigC.width=256; banigC.height=256;
    var bCtx=banigC.getContext('2d');
    bCtx.fillStyle='#4a3620'; bCtx.fillRect(0,0,256,256);
    for(var wy=0;wy<256;wy+=6){for(var wx=0;wx<256;wx+=6){
      bCtx.fillStyle=((Math.floor(wx/6)+Math.floor(wy/6))%2===0)?'#5a4228':'#3a2a18';
      bCtx.fillRect(wx,wy,5,5);
    }}
    bCtx.strokeStyle='#6a4a2a'; bCtx.lineWidth=4; bCtx.strokeRect(8,8,240,240);
    bedG.add(mk(new THREE.BoxGeometry(1.7,0.04,2.1),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(banigC),roughness:0.95}),[0,0.52,0]));

    var pillowGeo=new THREE.SphereGeometry(0.25,12,8); pillowGeo.scale(1.8,0.4,1.0);
    var pillow=new THREE.Mesh(pillowGeo,new THREE.MeshStandardMaterial({color:0x999088,roughness:0.92}));
    pillow.position.set(0,0.6,-0.65); bedG.add(pillow);

    var blanketGeo=new THREE.PlaneGeometry(1.4,1.2,12,8);
    var bArr=blanketGeo.attributes.position.array;
    for(var bi=0;bi<bArr.length;bi+=3){bArr[bi+2]+=Math.sin(bArr[bi]*5)*0.03+Math.cos(bArr[bi+1]*7)*0.02+(Math.random()-0.5)*0.015;}
    blanketGeo.computeVertexNormals();
    var blanket=new THREE.Mesh(blanketGeo,new THREE.MeshStandardMaterial({color:0x443328,roughness:0.95,side:THREE.DoubleSide}));
    blanket.rotation.x=-Math.PI/2+0.05; blanket.position.set(0.1,0.56,0.3); bedG.add(blanket);

    var kulM=new THREE.MeshBasicMaterial({color:0xeeeeee, transparent:true, opacity:0.12, side:THREE.DoubleSide});
    bedG.add(mk(new THREE.BoxGeometry(1.68, 1.9, 2.08), kulM, [0, 1.45, 0]));
    bedG.position.set(4,0,4); bedG.rotation.y=-Math.PI/4; sc.add(bedG);

    // 13. Banig floor mat
    var bnC=document.createElement('canvas'); bnC.width=256; bnC.height=256;
    var bx=bnC.getContext('2d'); bx.fillStyle='#3a2a1a'; bx.fillRect(0,0,256,256);
    for(var y=0;y<256;y+=8){bx.fillStyle=y%16<8?'#2a1e12':'#3a2a1a';bx.fillRect(0,y,256,8);}
    bx.strokeStyle='#5a4428'; bx.lineWidth=3; bx.strokeRect(8,8,240,240);
    var banig=new THREE.Mesh(new THREE.PlaneGeometry(2.5,1.8),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(bnC),roughness:0.95}));
    banig.rotation.x=-Math.PI/2; banig.position.set(0,0.01,0); sc.add(banig);

    // 14. Trunk/Baul
    var trG=new THREE.Group(); var tM=new THREE.MeshStandardMaterial({map:wt(128,128,'26150a'), roughness:0.85});
    var mM=new THREE.MeshStandardMaterial({color:0x222222,metalness:0.9,roughness:0.4});
    trG.add(mk(new THREE.BoxGeometry(1.4,0.7,0.8),tM,[0,0.35,0]));
    trG.add(mk(new THREE.BoxGeometry(1.42,0.04,0.82),mM,[0,0.07,0]));
    trG.add(mk(new THREE.BoxGeometry(1.42,0.04,0.82),mM,[0,0.65,0]));
    var tLid=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.4,1.4,12,1,false,0,Math.PI),tM);
    tLid.rotation.z=Math.PI/2; tLid.position.y=0.7; trG.add(tLid);
    trG.position.set(-4,0,4.5); trG.rotation.y=0.3; sc.add(trG);

    // 15. Bolo/Machete
    var boG=new THREE.Group();
    boG.add(mk(new THREE.BoxGeometry(0.5,0.025,0.06),new THREE.MeshStandardMaterial({color:0x888888,metalness:0.8,roughness:0.3}),[0.15,0,0]));
    boG.add(mk(new THREE.BoxGeometry(0.12,0.03,0.04),new THREE.MeshStandardMaterial({color:0x3a2518}),[-.18,0,0]));
    boG.position.set(5.9,2.5,-3); boG.rotation.z=0.3; sc.add(boG);

    // 16. Dried herbs
    var hbG=new THREE.Group(); var hbM=new THREE.MeshStandardMaterial({color:0x2a1e14});
    for(var i=0;i<4;i++){
      var stem=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.6),hbM);
      stem.position.set((i-1.5)*0.1,0,0); hbG.add(stem);
      var bud=new THREE.Mesh(new THREE.SphereGeometry(0.04,6,6),hbM);
      bud.position.set((i-1.5)*0.1,-0.35,0); hbG.add(bud);
    }
    hbG.position.set(2,5.6,0); sc.add(hbG);

    // 17. Palayok (clay pot)
    var pkG=new THREE.Group();
    var clay=new THREE.MeshStandardMaterial({color:0x6b3a2b,roughness:0.95});
    pkG.add(mk(new THREE.SphereGeometry(0.25,12,12),clay,[0,0.25,0]));
    pkG.add(mk(new THREE.CylinderGeometry(0.1,0.15,0.12,12),clay,[0,0.48,0]));
    pkG.position.set(-4.5,0,-4); sc.add(pkG);

    // 18. Candle cluster
    var wax=new THREE.MeshStandardMaterial({color:0xeeeecc});
    for(var i=0;i<3;i++){
      var ch=0.12+Math.random()*0.15;
      var cd=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,ch),wax);
      cd.position.set(4.5+i*0.08,ch/2,-4.5+(Math.random()-0.5)*0.1); sc.add(cd);
    }
    var cndL=new THREE.PointLight(0xffaa55,0.45,3.5); cndL.position.set(4.5,0.3,-4.5); sc.add(cndL);
    sc.userData.candleLight=cndL;

    // 19. Cobwebs
    var cwM=new THREE.MeshBasicMaterial({color:0x888888,transparent:true,opacity:0.08,side:THREE.DoubleSide});
    [[-5.5,5.5,-5.5],[5.5,5.5,5.5]].forEach(function(p){
      var cw=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),cwM);
      cw.position.set(p[0],p[1],p[2]); cw.rotation.set(0.3,0.5,0); sc.add(cw);
    });

    // 20. Wall cracks
    var crM=new THREE.MeshBasicMaterial({color:0x0a0a0a,transparent:true,opacity:0.35});
    [[2,2.5,-5.98,0],[5.98,3,-1,-Math.PI/2]].forEach(function(p){
      var cr=new THREE.Mesh(new THREE.PlaneGeometry(0.02,1.5),crM);
      cr.position.set(p[0],p[1],p[2]); cr.rotation.y=p[3]; cr.rotation.z=0.2; sc.add(cr);
    });

    // === LIGHTING ===
    sc.add(new THREE.HemisphereLight(0x222f42, 0x0b0705, G.isMobile ? 0.15 : 0.09));
    var key=new THREE.DirectionalLight(0x3a4a68, G.isMobile ? 0.17 : 0.11);
    key.position.set(-3,5,2); key.castShadow=true;
    key.shadow.mapSize.set(G.isMobile?512:1024, G.isMobile?512:1024); key.shadow.camera.near=0.5; key.shadow.camera.far=15;
    key.shadow.camera.left=-6; key.shadow.camera.right=6; key.shadow.camera.top=6; key.shadow.camera.bottom=-6;
    key.shadow.bias=-0.001; sc.add(key);

    // Player Gasera light inside bedroom (activates once picked up from table)
    var bedPlayerLight = new THREE.PointLight(0xffaa44, 0, 9, 1.5);
    bedPlayerLight.position.set(0, G.EYE, 0);
    sc.add(bedPlayerLight);
    sc.userData.bedPlayerLight = bedPlayerLight;

    sc.traverse(function(c){
      if(c.isMesh && c.material && !c.material.transparent && c !== beam){
        c.castShadow=true; c.receiveShadow=true;
      }
    });

    return sc;
  };

  function mk(geo,mat,pos,rot){
    var m=new THREE.Mesh(geo,mat);
    if(pos)m.position.set(pos[0],pos[1],pos[2]);
    if(rot)m.rotation.set(rot[0],rot[1],rot[2]);
    return m;
  }
})();
