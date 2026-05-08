/* scenes_town.js — 3D Town, Battle Room, Store, Ending Scenes */
(function(){
  var G=window.TG, wt=G.woodTex;

  /* ======== TOWN ======== */
  G.buildTown = function(){
    var sc=new THREE.Scene();
    sc.background=new THREE.Color(0x010101);
    sc.fog=new THREE.FogExp2(0x010101,0.09);
    G.sceneTown=sc;

    // Ground with painted trail via CanvasTexture
    var gCanvas = document.createElement('canvas');
    gCanvas.width = 1024; gCanvas.height = 2048;
    var gCtx = gCanvas.getContext('2d');
    // Base dark mud
    gCtx.fillStyle = '#050403';
    gCtx.fillRect(0, 0, 1024, 2048);
    // Paint the trail
    if (G.TRAIL_POINTS) {
      // Map world coords to canvas: world x [-40,40] -> canvas [0,1024], world z [50,-210] -> canvas [0,2048]
      function wToC(wx, wz) {
        return { cx: (wx + 40) / 80 * 1024, cy: (50 - wz) / 260 * 2048 };
      }
      // Draw a soft wide trail
      gCtx.lineCap = 'round';
      gCtx.lineJoin = 'round';
      // Outer soft glow
      gCtx.strokeStyle = 'rgba(12, 10, 7, 0.5)';
      gCtx.lineWidth = 80;
      gCtx.beginPath();
      var p0 = wToC(G.TRAIL_POINTS[0].x, G.TRAIL_POINTS[0].z);
      gCtx.moveTo(p0.cx, p0.cy);
      for (var i = 1; i < G.TRAIL_POINTS.length; i++) {
        var pi = wToC(G.TRAIL_POINTS[i].x, G.TRAIL_POINTS[i].z);
        gCtx.lineTo(pi.cx, pi.cy);
      }
      gCtx.stroke();
      // Inner lighter path
      gCtx.strokeStyle = 'rgba(16, 13, 9, 0.7)';
      gCtx.lineWidth = 45;
      gCtx.beginPath();
      gCtx.moveTo(p0.cx, p0.cy);
      for (var i = 1; i < G.TRAIL_POINTS.length; i++) {
        var pi = wToC(G.TRAIL_POINTS[i].x, G.TRAIL_POINTS[i].z);
        gCtx.lineTo(pi.cx, pi.cy);
      }
      gCtx.stroke();
      // Center worn line
      gCtx.strokeStyle = 'rgba(20, 16, 11, 0.6)';
      gCtx.lineWidth = 18;
      gCtx.beginPath();
      gCtx.moveTo(p0.cx, p0.cy);
      for (var i = 1; i < G.TRAIL_POINTS.length; i++) {
        var pi = wToC(G.TRAIL_POINTS[i].x, G.TRAIL_POINTS[i].z);
        gCtx.lineTo(pi.cx, pi.cy);
      }
      gCtx.stroke();
    }
    var gTex = new THREE.CanvasTexture(gCanvas);
    gTex.wrapS = THREE.ClampToEdgeWrapping; gTex.wrapT = THREE.ClampToEdgeWrapping;
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 260),
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 1.0 })
    );
    ground.rotation.x = -Math.PI/2; ground.position.set(0, 0, -80); ground.receiveShadow = true; sc.add(ground);

    // Moon
    var moon=new THREE.Mesh(new THREE.SphereGeometry(3,16,16),new THREE.MeshBasicMaterial({color:0x7788aa}));
    moon.position.set(20,40,-60); sc.add(moon);

    // Proximity helper: checks if a point is too close to any building or trail
    function tooCloseToBuilding(px, pz, minDist) {
      for (var i = 0; i < G.BLDGS.length; i++) {
        var b = G.BLDGS[i];
        var dx = px - b.x, dz = pz - b.z;
        if (Math.sqrt(dx*dx + dz*dz) < minDist) return true;
      }
      return false;
    }
    function tooCloseToTrail(px, pz, minDist) {
      if (!G.TRAIL_POINTS) return false;
      for (var i = 0; i < G.TRAIL_POINTS.length; i++) {
        var t = G.TRAIL_POINTS[i];
        var dx = px - t.x, dz = pz - t.z;
        if (Math.sqrt(dx*dx + dz*dz) < minDist) return true;
      }
      return false;
    }

    // Filipino House Builder
    function buildFilipinoHouse(b, g, h) {
      // Materials (Darker, weathered)
      var woodM = new THREE.MeshStandardMaterial({color:0x15100a, roughness:0.95});
      var wallM = new THREE.MeshStandardMaterial({map:wt(256,256,'1a120a'), roughness:0.95});
      var roofM = new THREE.MeshStandardMaterial({color:0x080604, roughness:0.9, bumpMap:wt(128,128,'080604'), bumpScale:0.05});
      
      // Stilts (Uneven and tilted)
      var stiltH = 1.0 + Math.random()*0.2;
      var cx = b.w/2 - 0.2; var cz = b.d/2 - 0.2;
      [[-cx,-cz], [cx,-cz], [-cx,cz], [cx,cz], [0,-cz], [0,cz], [-cx,0], [cx,0]].forEach(function(pos){
        var stilt = mk(new THREE.CylinderGeometry(0.08,0.06,stiltH+0.2,5), woodM, [pos[0], stiltH/2, pos[1]]);
        stilt.rotation.x = (Math.random()-0.5)*0.1;
        stilt.rotation.z = (Math.random()-0.5)*0.1;
        g.add(stilt);
      });

      // Main Floor (Extended for a small porch)
      var pD = 1.0; // porch depth
      g.add(mk(new THREE.BoxGeometry(b.w, 0.1, b.d + pD), woodM, [0, stiltH, pD/2]));

      // Walls
      var wallH = h - stiltH;
      var wy = stiltH + wallH/2;
      g.add(mk(new THREE.BoxGeometry(b.w, wallH, 0.1), wallM, [0, wy, b.d/2])); // Front
      g.add(mk(new THREE.BoxGeometry(b.w, wallH, 0.1), wallM, [0, wy, -b.d/2])); // Back
      g.add(mk(new THREE.BoxGeometry(0.1, wallH, b.d), wallM, [-b.w/2, wy, 0])); // Left
      g.add(mk(new THREE.BoxGeometry(0.1, wallH, b.d), wallM, [b.w/2, wy, 0])); // Right
      
      // Porch roof supports
      g.add(mk(new THREE.CylinderGeometry(0.05,0.05,wallH,5), woodM, [-b.w/2 + 0.2, wy, b.d/2 + pD - 0.2]));
      g.add(mk(new THREE.CylinderGeometry(0.05,0.05,wallH,5), woodM, [b.w/2 - 0.2, wy, b.d/2 + pD - 0.2]));

      // Roof (Gable style with larger overhang)
      var r1 = new THREE.Mesh(new THREE.PlaneGeometry(b.w + 1.8, b.d/1.3 + pD), roofM);
      r1.position.set(0, h + (b.d/4), b.d/4 + pD/2); r1.rotation.x = -Math.PI/2 + 0.5; g.add(r1);
      var r2 = new THREE.Mesh(new THREE.PlaneGeometry(b.w + 1.8, b.d/1.3), roofM);
      r2.position.set(0, h + (b.d/4), -b.d/4); r2.rotation.x = -Math.PI/2 - 0.5; g.add(r2);
      
      // Gable ends (triangles)
      var shape = new THREE.Shape(); shape.moveTo(-b.w/2,0); shape.lineTo(0, b.d/2.2); shape.lineTo(b.w/2,0); shape.lineTo(-b.w/2,0);
      var gableG = new THREE.ShapeGeometry(shape);
      var gableFront = new THREE.Mesh(gableG, wallM); gableFront.position.set(0, h, b.d/2); g.add(gableFront);
      var gableBack = new THREE.Mesh(gableG, wallM); gableBack.position.set(0, h, -b.d/2); gableBack.rotation.y = Math.PI; g.add(gableBack);

      // Windows (Capiz style, broken)
      var winM = new THREE.MeshStandardMaterial({color:0xddaa77, emissive:0x553311, roughness:0.4});
      var win = mk(new THREE.PlaneGeometry(b.w*0.5, 0.8), winM, [0, wy+0.2, b.d/2+0.06]);
      var gridM = new THREE.MeshBasicMaterial({color:0x0a0604});
      win.add(mk(new THREE.PlaneGeometry(b.w*0.5, 0.04), gridM, [0,0,0.01]));
      win.add(mk(new THREE.PlaneGeometry(0.04, 0.8), gridM, [0,0,0.01]));
      win.add(mk(new THREE.PlaneGeometry(0.04, 0.8), gridM, [-b.w*0.15,0,0.01]));
      win.add(mk(new THREE.PlaneGeometry(0.04, 0.8), gridM, [b.w*0.15,0,0.01]));
      g.add(win);

      // Stairs (broken and uneven)
      for(var i=0; i<5; i++){
        var step = mk(new THREE.BoxGeometry(1.0, 0.05, 0.3), woodM, [0, 0.1 + i*0.2, b.d/2 + pD + 0.2 + (4-i)*0.2]);
        step.rotation.z = (Math.random()-0.5)*0.1;
        step.rotation.x = (Math.random()-0.5)*0.1;
        g.add(step);
      }
      
      // Door area (dark opening)
      g.add(mk(new THREE.BoxGeometry(0.8, 1.6, 0.12), new THREE.MeshStandardMaterial({color:0x050302}), [0, stiltH + 0.8, b.d/2 + 0.05]));

      return {wy:wy, win:win};
    }

    // Buildings
    sc.userData.bldgDoors=[];
    G.BLDGS.forEach(function(b){
      var g=new THREE.Group();
      var h=b.id==='mansion'?6:3.8;
      
      var parts;
      if(b.id==='mansion'){
        // Make the mansion much larger and more complex
        parts = buildFilipinoHouse({w:b.w, d:b.d}, g, h);
        var wingL = new THREE.Group(); buildFilipinoHouse({w:3, d:b.d-1}, wingL, h-0.5);
        wingL.position.set(-b.w/2-1.5, 0, 0.5); g.add(wingL);
        var wingR = new THREE.Group(); buildFilipinoHouse({w:3, d:b.d-1}, wingR, h-0.5);
        wingR.position.set(b.w/2+1.5, 0, 0.5); g.add(wingR);
      } else {
        parts = buildFilipinoHouse(b, g, h);
      }

      // Window glow / overrides based on type
      if(b.type==='monster'||b.type==='boss'){
        var mon=G.MON[b.monster||'diwata'];
        var wCol = mon ? mon.color : 0xff0000;
        var wGlow=new THREE.PointLight(wCol,0.8,8);
        wGlow.position.set(0, parts.wy+0.2, b.d/2+0.5); g.add(wGlow);
        g.userData.glow=wGlow; g.userData.monsterId=b.monster||'diwata';
        if(parts.win) parts.win.material.emissive.setHex(wCol);
      }
      
      if(b.type==='store'){
        var sGlow=new THREE.PointLight(0xffaa55,1.0,8); sGlow.position.set(0, parts.wy, b.d/2+1.0); g.add(sGlow);
        // Wide open front window for counter
        g.add(mk(new THREE.BoxGeometry(b.w*0.8, 0.8, 0.8), new THREE.MeshStandardMaterial({color:0x332211}), [0, parts.wy-0.2, b.d/2+0.2]));
        // Remove standard capiz window for store, replace with open hole
        if(parts.win) g.remove(parts.win);
        // Awning
        var awn=new THREE.Mesh(new THREE.PlaneGeometry(b.w+0.8, 1.5),new THREE.MeshStandardMaterial({color:0x882211, side:THREE.DoubleSide}));
        awn.position.set(0, h-0.2, b.d/2+0.8); awn.rotation.x=-0.4; g.add(awn);
      }

      if(b.id==='manananggal') {
        // Chapel Cross
        var crossG = new THREE.Group();
        var cMat = new THREE.MeshBasicMaterial({color:0xffdd88});
        crossG.add(mk(new THREE.BoxGeometry(0.1, 1.2, 0.1), cMat, [0,0,0]));
        crossG.add(mk(new THREE.BoxGeometry(0.8, 0.1, 0.1), cMat, [0,0.2,0]));
        crossG.position.set(0, h + b.d/2 + 0.2, 0);
        g.add(crossG);
        var cGlow = new THREE.PointLight(0xffdd88, 0.8, 6); cGlow.position.copy(crossG.position); g.add(cGlow);
      }

      // Name sign
      if (b.id !== 'home') {
        var nC=document.createElement('canvas'); nC.width=512; nC.height=96;
        var nx=nC.getContext('2d');
        nx.fillStyle='rgba(0,0,0,0.6)'; nx.fillRect(0,0,512,96);
        nx.fillStyle=b.type==='boss'?'#ffcc00':b.type==='store'?'#ffaa55':'#d4a373';
        nx.font='bold 28px sans-serif'; nx.textAlign='center'; nx.textBaseline='middle';
        nx.fillText(b.name,256,48);
        var nTex=new THREE.CanvasTexture(nC);
        var nP=new THREE.Mesh(new THREE.PlaneGeometry(2.2,0.42),new THREE.MeshBasicMaterial({map:nTex,transparent:true,opacity:0.85,depthTest:false}));
        nP.position.set(0, h+0.2, b.d/2+0.8); g.add(nP);
      }

      g.position.set(b.x,0,b.z);
      
      // ROTATION AND DOOR LOGIC
      var doorPos;
      if(b.id === 'mansion') {
        g.rotation.y = 0; // Faces positive Z (player)
        doorPos = new THREE.Vector3(b.x, G.EYE, b.z + b.d/2 + 1);
      } else if(b.id === 'home') {
        g.rotation.y = Math.PI; // Faces negative Z (town)
        // Since group is rotated 180, local +Z is global -Z. 
        doorPos = new THREE.Vector3(0, G.EYE, b.z - b.d/2 - 1);
      } else if(b.x < 0) {
        g.rotation.y = Math.PI/2; // Faces road (+X)
        // Group local +Z is global +X
        doorPos = new THREE.Vector3(b.x + b.d/2 + 1, G.EYE, b.z);
      } else if(b.x > 0) {
        g.rotation.y = -Math.PI/2; // Faces road (-X)
        // Group local +Z is global -X
        doorPos = new THREE.Vector3(b.x - b.d/2 - 1, G.EYE, b.z);
      } else {
        doorPos = new THREE.Vector3(b.x, G.EYE, b.z + b.d/2 + 1);
      }
      
      sc.add(g);
      sc.userData.bldgDoors.push({id:b.id, pos:doorPos, grp:g, data:b});
    });

    // Wooden Poles
    var pM=new THREE.MeshStandardMaterial({color:0x151008, roughness:1.0, bumpMap:wt(128,128,'151008'), bumpScale:0.05});
    for(var i=0;i<12;i++){ // More poles since the town is longer
      var pG = new THREE.Group();
      var pole = mk(new THREE.CylinderGeometry(0.1,0.15, 6, 6), pM, [0,3,0]);
      pole.rotation.x = (Math.random()-0.5)*0.1;
      pole.rotation.z = (Math.random()-0.5)*0.1;
      pG.add(pole);
      if(Math.random()>0.3) pG.add(mk(new THREE.BoxGeometry(2.0, 0.1, 0.1), pM, [0, 5, 0])); // Crossbar sometimes missing
      if(i%3===0){
        // Add a street lamp to some poles
        var ll=new THREE.PointLight(0xff7722,0.6,12); ll.position.set(0.5,4.8,0); pG.add(ll);
        pG.add(mk(new THREE.SphereGeometry(0.1,8,8),new THREE.MeshBasicMaterial({color:0xffaa55}),[0.5,4.9,0]));
      }
      pG.position.set((i%2===0?5:-5), 0, -5-i*14);
      sc.add(pG);
    }

    // Rocks
    var rockM=new THREE.MeshStandardMaterial({color:0x111111, roughness:0.9});
    for(var i=0;i<60;i++){
      var s = 0.2 + Math.random()*0.8;
      var rx = (Math.random()-0.5)*40;
      var rz = 10 - Math.random()*180;
      if (tooCloseToBuilding(rx, rz, 6)) continue;
      var rockGeo = new THREE.DodecahedronGeometry(s, 1);
      var posArray = rockGeo.attributes.position.array;
      for(var j=0; j<posArray.length; j+=3) {
        posArray[j] += (Math.random()-0.5)*s*0.3;
        posArray[j+1] += (Math.random()-0.5)*s*0.3;
        posArray[j+2] += (Math.random()-0.5)*s*0.3;
      }
      var rock = mk(rockGeo, rockM, [rx, s*0.2, rz]);
      rock.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, 0);
      sc.add(rock);
    }

    // Trees (clustered around buildings and along the edges)
    var trM=new THREE.MeshStandardMaterial({color:0x040302,roughness:1});
    var lvM=new THREE.MeshStandardMaterial({color:0x020302,roughness:0.9});
    function spawnTree(tx, tz) {
      var th = 8 + Math.random() * 12;
      var tree = new THREE.Group();
      tree.add(mk(new THREE.CylinderGeometry(0.3,0.7,th,5),trM,[0,th/2,0]));
      tree.add(mk(new THREE.SphereGeometry(3+Math.random()*3,5,5),lvM,[0,th-1,0]));
      tree.add(mk(new THREE.SphereGeometry(2+Math.random()*2,4,4),lvM,[(Math.random()-0.5)*3,th-3,(Math.random()-0.5)*3]));
      tree.position.set(tx, 0, tz);
      tree.rotation.y = Math.random()*Math.PI;
      sc.add(tree);
    }
    
    // Cluster beside buildings (but not overlapping)
    G.BLDGS.forEach(function(b) {
      for(var j=0; j<5; j++) {
        var tx = b.x + (Math.random()>0.5?1:-1) * (b.w/2 + 3 + Math.random()*5);
        var tz = b.z + (Math.random()-0.5)*8;
        if (tooCloseToBuilding(tx, tz, 5)) continue;
        spawnTree(tx, tz);
      }
    });
    // Add random edge trees (further from center, avoiding buildings)
    for(var i=0;i<80;i++){
      var tx = (Math.random()>0.5 ? 1 : -1) * (12 + Math.random() * 15);
      var tz = 10 - Math.random() * 180;
      if (tooCloseToBuilding(tx, tz, 8)) continue;
      if (tooCloseToTrail(tx, tz, 4)) continue;
      spawnTree(tx, tz);
    }

    // Mist/Dust Particles (replaces bright embers)
    var eG=new THREE.BufferGeometry(); var eP=[];
    for(var i=0;i<60;i++) eP.push((Math.random()-0.5)*24, 0.2+Math.random()*3, 10-Math.random()*180);
    eG.setAttribute('position',new THREE.Float32BufferAttribute(eP,3));
    var eM=new THREE.PointsMaterial({color:0x8899aa,size:0.2,transparent:true,opacity:0.3,depthWrite:false});
    var embers=new THREE.Points(eG,eM); sc.add(embers); sc.userData.embers=embers;

    // Lighting - Dark & Moody
    sc.add(new THREE.AmbientLight(0x050810, 0.4));
    var mL=new THREE.DirectionalLight(0x334466, 0.4); mL.position.set(10, 20, -10); sc.add(mL);

    // Player Light (Lantern)
    var playerLight = new THREE.PointLight(0xffaa55, 0.4, 15);
    sc.add(playerLight);
    sc.userData.playerLight = playerLight;

    return sc;
  };

  /* ======== BATTLE ROOM ======== */
  G.buildBattleRoom = function(){
    var sc=new THREE.Scene();
    sc.background=new THREE.Color(0x050505);
    sc.fog=new THREE.FogExp2(0x050505,0.06);
    G.sceneBattle=sc;
    // Simple dark room
    var dm=new THREE.MeshStandardMaterial({color:0x0a0a0a,roughness:1});
    sc.add(mk(new THREE.PlaneGeometry(10,10),dm,[0,0,0],[-Math.PI/2,0,0]));
    [[0,3,-5,0],[5,3,0,-Math.PI/2],[0,3,5,Math.PI],[-5,3,0,Math.PI/2]].forEach(function(p){
      var w=new THREE.Mesh(new THREE.PlaneGeometry(10,6),dm); w.position.set(p[0],p[1],p[2]); w.rotation.y=p[3]; sc.add(w);
    });
    sc.add(mk(new THREE.PlaneGeometry(10,10),dm,[0,6,0],[Math.PI/2,0,0]));
    // Two colored lights (will be changed per monster)
    var l1=new THREE.PointLight(0x8b4513,1,10); l1.position.set(-2,3,-3); sc.add(l1);
    var l2=new THREE.PointLight(0xffaa33,0.6,10); l2.position.set(2,3,3); sc.add(l2);
    sc.add(new THREE.AmbientLight(0x111111,0.15));
    sc.userData.light1=l1; sc.userData.light2=l2;

    // Coin removed from WebGL scene (now rendered in DOM overlay)
    return sc;
  };

  /* ======== STORE ======== */
  G.buildStore = function(){
    var sc=new THREE.Scene();
    sc.background=new THREE.Color(0x0a0806);
    sc.fog=new THREE.FogExp2(0x0a0806,0.04);
    G.sceneStore=sc;
    var wM=new THREE.MeshStandardMaterial({color:0x221810,roughness:0.9});
    // Walls
    sc.add(mk(new THREE.PlaneGeometry(8,5),wM,[0,2.5,-4],[-0,0,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,5),wM,[0,2.5,4],[0,Math.PI,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,5),wM,[-4,2.5,0],[0,Math.PI/2,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,5),wM,[4,2.5,0],[0,-Math.PI/2,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,8),wM,[0,0,0],[-Math.PI/2,0,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,8),wM,[0,5,0],[Math.PI/2,0,0]));
    // Counter
    var ct=wt(256,128,'5a3820');
    sc.add(mk(new THREE.BoxGeometry(4,0.9,0.8),new THREE.MeshStandardMaterial({map:ct,roughness:0.6}),[0,0.45,0]));
    // Shelves
    for(var y=1.5;y<4;y+=0.8){
      sc.add(mk(new THREE.BoxGeometry(3,0.06,0.5),new THREE.MeshStandardMaterial({color:0x3a2518}),[0,y,-3.8]));
      for(var x=-1;x<=1;x+=0.5){
        var item=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,0.25,8),new THREE.MeshStandardMaterial({color:Math.random()>0.5?0x338844:0x884433}));
        item.position.set(x,y+0.18,-3.7); sc.add(item);
      }
    }
    // Bulb
    sc.add(mk(new THREE.SphereGeometry(0.06,8,8),new THREE.MeshBasicMaterial({color:0xffddaa}),[0,4.5,0]));
    var bl=new THREE.PointLight(0xffddaa,0.8,6); bl.position.set(0,4.3,0); sc.add(bl);
    sc.userData.bulb=bl;
    sc.add(new THREE.AmbientLight(0x1a1510,0.2));
    return sc;
  };

  /* ======== ENDING ======== */
  G.buildEnding = function(){
    var sc=new THREE.Scene();
    sc.background=new THREE.Color(0x030303);
    sc.fog=new THREE.FogExp2(0x030303,0.05);
    G.sceneEnd=sc;
    var sM=new THREE.MeshStandardMaterial({color:0x1a1a1a,roughness:0.95});
    sc.add(mk(new THREE.PlaneGeometry(6,6),sM,[0,0,0],[-Math.PI/2,0,0]));
    [[0,2,-3,0],[3,2,0,-Math.PI/2],[0,2,3,Math.PI],[-3,2,0,Math.PI/2]].forEach(function(p){
      sc.add(mk(new THREE.PlaneGeometry(6,4),sM,[p[0],p[1],p[2]],[0,p[3],0]));
    });
    sc.add(mk(new THREE.PlaneGeometry(6,6),sM,[0,4,0],[Math.PI/2,0,0]));
    // Chest
    var chG=new THREE.Group();
    var chM=new THREE.MeshStandardMaterial({color:0x2a1a0a,roughness:0.8});
    var mtM=new THREE.MeshStandardMaterial({color:0x222222,metalness:0.9,roughness:0.3});
    chG.add(mk(new THREE.BoxGeometry(1.2,0.6,0.8),chM,[0,0.3,0]));
    chG.add(mk(new THREE.CylinderGeometry(0.4,0.4,1.2,12,1,false,0,Math.PI),chM,[0,0.6,0],[0,0,Math.PI/2]));
    chG.add(mk(new THREE.BoxGeometry(1.22,0.04,0.82),mtM,[0,0.05,0]));
    chG.add(mk(new THREE.BoxGeometry(1.22,0.04,0.82),mtM,[0,0.55,0]));
    chG.add(mk(new THREE.BoxGeometry(0.12,0.15,0.04),new THREE.MeshStandardMaterial({color:0xaa8844,metalness:0.8}),[0,0.55,0.41]));
    sc.add(chG); sc.userData.chest=chG;
    var cL=new THREE.PointLight(0xffcc00,0,8); cL.position.set(0,1.5,0); sc.add(cL);
    sc.userData.chestLight=cL;
    sc.add(new THREE.AmbientLight(0x111111,0.1));
    var topL = new THREE.PointLight(0x333344,0.3,6); topL.position.set(0,3,0); sc.add(topL);
    return sc;
  };

  function mk(geo,mat,pos,rot){
    var m=new THREE.Mesh(geo,mat);
    if(pos){if(Array.isArray(pos))m.position.set(pos[0],pos[1],pos[2]);else if(pos.isVector3)m.position.copy(pos);}
    if(rot)m.rotation.set(rot[0],rot[1],rot[2]);
    return m;
  }
})();
