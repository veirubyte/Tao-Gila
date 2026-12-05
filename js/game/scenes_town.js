/* scenes_town.js — Non-Linear Barangay 3D Town, Gasera Rig, Light Pool, Landmarks, Battle, Store, Ending */
(function(){
  var G = window.TG, wt = G.woodTex;

  /* ======== TOWN ======== */
  G.buildTown = function(){
    var sc = new THREE.Scene();
    var baseBgHex = 0x010204;
    var baseFogDensity = G.isMobile ? 0.046 : 0.052;
    sc.background = new THREE.Color(baseBgHex);
    sc.fog = new THREE.FogExp2(baseBgHex, baseFogDensity);
    G.sceneTown = sc;

    // 1. Sky Dome + Horizon Mountains + Moon
    var skyC = document.createElement('canvas'); skyC.width = 512; skyC.height = 256;
    var skx = skyC.getContext('2d');
    var skg = skx.createLinearGradient(0, 0, 0, 256);
    skg.addColorStop(0, '#010204'); skg.addColorStop(0.55, '#02050a'); skg.addColorStop(1, '#010204');
    skx.fillStyle = skg; skx.fillRect(0, 0, 512, 256);
    for (var si = 0; si < 180; si++) {
      skx.fillStyle = 'rgba(200,220,255,' + (0.08 + Math.random()*0.25) + ')';
      skx.fillRect(Math.random()*512, Math.random()*140, 1.3, 1.3);
    }
    var skyTex = new THREE.CanvasTexture(skyC);
    var skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(190, 24, 16),
      new THREE.MeshBasicMaterial({map:skyTex, side:THREE.BackSide, fog:false})
    );
    skyDome.position.set(0, 0, -60);
    sc.add(skyDome);

    // Distant jagged mountain silhouettes around horizon
    var mtM = new THREE.MeshBasicMaterial({color:0x010102, side:THREE.DoubleSide});
    for (var mi = 0; mi < 24; mi++) {
      var ang = (mi / 24) * Math.PI * 2;
      var rad = 148 + Math.random()*15;
      var mh = 18 + Math.random()*22;
      var mt = new THREE.Mesh(new THREE.ConeGeometry(22 + Math.random()*12, mh, 5), mtM);
      mt.position.set(Math.cos(ang)*rad, mh*0.42, -60 + Math.sin(ang)*rad);
      sc.add(mt);
    }

    // Muted Moon + Faint Halo
    var moon = new THREE.Mesh(new THREE.SphereGeometry(4.5, 20, 20), new THREE.MeshBasicMaterial({color:0x8899aa, fog:false}));
    moon.position.set(28, 56, -135); sc.add(moon);
    var moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map:G.glowTex(), color:0x445577, transparent:true, opacity:0.16,
      blending:THREE.AdditiveBlending, depthWrite:false, fog:false
    }));
    moonHalo.scale.set(22, 22, 1); moonHalo.position.copy(moon.position); sc.add(moonHalo);

    // 2. Ground with Painted Non-Linear Road Network, Plaza Cobbles & Creek
    var cSize = G.isMobile ? 1024 : 2048;
    var gCanvas = document.createElement('canvas'); gCanvas.width = cSize; gCanvas.height = cSize;
    var gCtx = gCanvas.getContext('2d');
    // World X [-90, 90] (w=180), World Z [45, -165] (h=210)
    function wToC(wx, wz) {
      return { cx: ((wx + 90) / 180) * cSize, cy: ((45 - wz) / 210) * cSize };
    }
    var scScale = cSize / 1024;

    // Pitch-dark off-road earth + warm brown road contrast under Gasera beam
    gCtx.fillStyle = '#060705';
    gCtx.fillRect(0, 0, cSize, cSize);
    for (var gr = 0; gr < 1400; gr++) {
      gCtx.fillStyle = Math.random() > 0.5 ? 'rgba(14,16,10,0.35)' : 'rgba(10,8,6,0.4)';
      gCtx.fillRect(Math.random()*cSize, Math.random()*cSize, (4+Math.random()*10)*scScale, (4+Math.random()*10)*scScale);
    }

    // Paint NE Creek ribbon (passes near Fisherman's Shack)
    gCtx.save();
    gCtx.lineCap = 'round'; gCtx.lineJoin = 'round';
    gCtx.strokeStyle = '#060f18'; gCtx.lineWidth = 44 * scScale;
    gCtx.beginPath();
    var cPts = [{x:18,z:-126},{x:28,z:-108},{x:33,z:-92},{x:50,z:-82},{x:78,z:-76}];
    var cp0 = wToC(cPts[0].x, cPts[0].z); gCtx.moveTo(cp0.cx, cp0.cy);
    for (var ci = 1; ci < cPts.length; ci++) { var cpi = wToC(cPts[ci].x, cPts[ci].z); gCtx.lineTo(cpi.cx, cpi.cy); }
    gCtx.stroke();
    gCtx.strokeStyle = 'rgba(28,50,72,0.42)'; gCtx.lineWidth = 22 * scScale;
    gCtx.stroke();
    gCtx.restore();

    // Paint all road paths (warm brown contrast for Gasera beam, dark outside light range)
    gCtx.lineCap = 'round'; gCtx.lineJoin = 'round';
    if (G.ROAD_PATHS) {
      G.ROAD_PATHS.forEach(function(path){
        [
          {w: 36*scScale, col: 'rgba(34, 25, 16, 0.82)'},
          {w: 22*scScale, col: 'rgba(48, 35, 22, 0.88)'},
          {w: 10*scScale, col: 'rgba(62, 46, 30, 0.70)'}
        ].forEach(function(pass){
          gCtx.strokeStyle = pass.col;
          gCtx.lineWidth = pass.w;
          gCtx.beginPath();
          var p0 = wToC(path[0].x, path[0].z);
          gCtx.moveTo(p0.cx, p0.cy);
          for (var i = 1; i < path.length; i++) {
            var pi = wToC(path[i].x, path[i].z);
            gCtx.lineTo(pi.cx, pi.cy);
          }
          gCtx.stroke();
        });
      });
    }

    // Paint Central Plaza stone circle at (0, -25)
    var plC = wToC(0, -25);
    gCtx.fillStyle = 'rgba(52, 42, 32, 0.9)';
    gCtx.beginPath(); gCtx.arc(plC.cx, plC.cy, 44 * scScale, 0, Math.PI * 2); gCtx.fill();
    gCtx.strokeStyle = 'rgba(22, 16, 12, 0.8)'; gCtx.lineWidth = 3 * scScale; gCtx.stroke();

    // Paint puddles along roads
    for (var pu = 0; pu < 26; pu++) {
      var rp = G.ROAD_PATHS[pu % G.ROAD_PATHS.length];
      var sIdx = Math.floor(Math.random() * (rp.length - 1));
      var t2 = Math.random();
      var px = rp[sIdx].x + (rp[sIdx+1].x - rp[sIdx].x) * t2 + (Math.random()-0.5)*3;
      var pz = rp[sIdx].z + (rp[sIdx+1].z - rp[sIdx].z) * t2 + (Math.random()-0.5)*3;
      var cpp = wToC(px, pz);
      gCtx.fillStyle = 'rgba(10, 16, 24, 0.65)';
      gCtx.beginPath();
      gCtx.ellipse(cpp.cx, cpp.cy, (5+Math.random()*9)*scScale, (3+Math.random()*6)*scScale, Math.random()*Math.PI, 0, Math.PI*2);
      gCtx.fill();
    }

    var gTex = new THREE.CanvasTexture(gCanvas);
    gTex.wrapS = THREE.ClampToEdgeWrapping; gTex.wrapT = THREE.ClampToEdgeWrapping;
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 210),
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.96, metalness: 0.04 })
    );
    ground.rotation.x = -Math.PI/2; ground.position.set(0, 0, -60); ground.receiveShadow = true; sc.add(ground);

    // Subtle reflective creek water plane
    var creekWater = new THREE.Mesh(
      new THREE.PlaneGeometry(68, 46),
      new THREE.MeshStandardMaterial({color:0x091a26, metalness:0.85, roughness:0.15, transparent:true, opacity:0.65})
    );
    creekWater.rotation.x = -Math.PI/2; creekWater.rotation.z = -0.35;
    creekWater.position.set(44, 0.02, -92);
    sc.add(creekWater);

    // Wooden Footbridge over creek near Fisherman's Shack (around x=31, z=-94)
    var brG = new THREE.Group();
    var brWood = new THREE.MeshStandardMaterial({map:wt(128,128,'3a2415'), roughness:0.88});
    for (var bpi = -4; bpi <= 4; bpi++) {
      brG.add(mk(new THREE.BoxGeometry(0.45, 0.08, 2.2), brWood, [bpi*0.52, 0.25 + Math.cos(bpi*0.3)*0.12, 0]));
    }
    [-1.0, 1.0].forEach(function(rz){
      brG.add(mk(new THREE.BoxGeometry(4.6, 0.06, 0.06), brWood, [0, 0.95, rz]));
      [-2.0, 0, 2.0].forEach(function(rx){
        brG.add(mk(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 6), brWood, [rx, 0.5, rz]));
      });
    });
    brG.position.set(30.5, 0, -93.5); brG.rotation.y = 0.25;
    sc.add(brG);

    // Helpers
    function tooCloseToBuilding(px, pz, minDist) {
      for (var i = 0; i < G.BLDGS.length; i++) {
        var b = G.BLDGS[i];
        var dx = px - b.x, dz = pz - b.z;
        if (Math.sqrt(dx*dx + dz*dz) < minDist) return true;
      }
      return false;
    }
    function distToRoad(px, pz) {
      var minD = 999;
      for (var p = 0; p < G.ROAD_PATHS.length; p++) {
        var path = G.ROAD_PATHS[p];
        for (var i = 0; i < path.length - 1; i++) {
          var ax = path[i].x, az = path[i].z, bx = path[i+1].x, bz = path[i+1].z;
          var vx = bx - ax, vz = bz - az;
          var len2 = vx*vx + vz*vz;
          var t = len2 > 0 ? Math.max(0, Math.min(1, ((px-ax)*vx + (pz-az)*vz)/len2)) : 0;
          var cx = ax + vx*t, cz = az + vz*t;
          var d = Math.sqrt((px-cx)*(px-cx) + (pz-cz)*(pz-cz));
          if (d < minD) minD = d;
        }
      }
      return minD;
    }

    // Dynamic PointLight Anchors + Pool (6 real PointLights keep mobile WebGL 100% safe!)
    sc.userData.lightAnchors = [];
    sc.userData.lightPool = [];
    for (var lpi = 0; lpi < 6; lpi++) {
      var poolLt = new THREE.PointLight(0xffaa44, 0, 22, 1.5);
      poolLt.position.set(0, -50, 0);
      sc.add(poolLt);
      sc.userData.lightPool.push(poolLt);
    }
    function registerLightAnchor(x, y, z, color, intensity, distance, kind, refId, sputter) {
      sc.userData.lightAnchors.push({
        x:x, y:y, z:z, color:color, intensity:intensity, distance:distance,
        seed:Math.random()*20, kind:kind||'lamp', id:refId||null, sputter:!!sputter
      });
    }

    // 3. Filipino House Builder (sawali upper, weathered plaster lower, yero roof)
    var sawaliMatTex = G.sawaliTex(256, 256);
    var plasterMatTex = G.plasterTex(256, 256, '4a4238');
    var yeroMatTex = G.yeroTex(256, 256);
    var woodWallTex = wt(256, 256, '2d1b0e');

    function buildFilipinoHouse(b, g, h) {
      var woodM = new THREE.MeshStandardMaterial({map:wt(128,128,'26170c'), roughness:0.9});
      var wallM = new THREE.MeshStandardMaterial({map:sawaliMatTex, bumpMap:sawaliMatTex, bumpScale:0.04, color:0xb09b82, roughness:0.92});
      var woodWallM = new THREE.MeshStandardMaterial({map:woodWallTex, roughness:0.9});
      var concreteM = new THREE.MeshStandardMaterial({map:plasterMatTex, bumpMap:plasterMatTex, bumpScale:0.06, roughness:0.95});
      var yeroM = new THREE.MeshStandardMaterial({map:yeroMatTex, bumpMap:yeroMatTex, bumpScale:0.05, roughness:0.72, metalness:0.35});

      var stiltH = 1.0;
      var cx = b.w/2 - 0.22, cz = b.d/2 - 0.22;
      [[-cx,-cz], [cx,-cz], [-cx,cz], [cx,cz], [0,-cz], [0,cz], [-cx,0], [cx,0]].forEach(function(pos){
        var stilt = mk(new THREE.CylinderGeometry(0.08,0.06,stiltH+0.2,6), woodM, [pos[0], stiltH/2, pos[1]]);
        stilt.rotation.x = (Math.random()-0.5)*0.07;
        stilt.rotation.z = (Math.random()-0.5)*0.07;
        g.add(stilt);
      });

      var pD = 1.1;
      g.add(mk(new THREE.BoxGeometry(b.w, 0.12, b.d + pD), woodM, [0, stiltH, pD/2]));

      var wallH = h - stiltH;
      var wy = stiltH + wallH/2;
      var useConcrete = (b.type === 'store' || b.id === 'mansion' || b.id === 'manananggal' || b.id === 'tiyanak');

      if (useConcrete) {
        var cH = wallH * 0.48;
        var uH = wallH - cH;
        g.add(mk(new THREE.BoxGeometry(b.w, cH, 0.12), concreteM, [0, stiltH + cH/2, b.d/2]));
        g.add(mk(new THREE.BoxGeometry(b.w, cH, 0.12), concreteM, [0, stiltH + cH/2, -b.d/2]));
        g.add(mk(new THREE.BoxGeometry(0.12, cH, b.d), concreteM, [-b.w/2, stiltH + cH/2, 0]));
        g.add(mk(new THREE.BoxGeometry(0.12, cH, b.d), concreteM, [b.w/2, stiltH + cH/2, 0]));

        var uMat = b.id === 'mansion' ? woodWallM : wallM;
        g.add(mk(new THREE.BoxGeometry(b.w, uH, 0.1), uMat, [0, stiltH + cH + uH/2, b.d/2]));
        g.add(mk(new THREE.BoxGeometry(b.w, uH, 0.1), uMat, [0, stiltH + cH + uH/2, -b.d/2]));
        g.add(mk(new THREE.BoxGeometry(0.1, uH, b.d), uMat, [-b.w/2, stiltH + cH + uH/2, 0]));
        g.add(mk(new THREE.BoxGeometry(0.1, uH, b.d), uMat, [b.w/2, stiltH + cH + uH/2, 0]));
      } else {
        g.add(mk(new THREE.BoxGeometry(b.w, wallH, 0.1), wallM, [0, wy, b.d/2]));
        g.add(mk(new THREE.BoxGeometry(b.w, wallH, 0.1), wallM, [0, wy, -b.d/2]));
        g.add(mk(new THREE.BoxGeometry(0.1, wallH, b.d), wallM, [-b.w/2, wy, 0]));
        g.add(mk(new THREE.BoxGeometry(0.1, wallH, b.d), wallM, [b.w/2, wy, 0]));
      }

      // Porch roof supports
      g.add(mk(new THREE.CylinderGeometry(0.055,0.055,wallH,6), woodM, [-b.w/2 + 0.2, wy, b.d/2 + pD - 0.2]));
      g.add(mk(new THREE.CylinderGeometry(0.055,0.055,wallH,6), woodM, [b.w/2 - 0.2, wy, b.d/2 + pD - 0.2]));

      // Corrugated Yero Roof
      var r1 = new THREE.Mesh(new THREE.PlaneGeometry(b.w + 1.8, b.d/1.3 + pD), yeroM);
      r1.position.set(0, h + (b.d/4), b.d/4 + pD/2); r1.rotation.x = -Math.PI/2 + 0.5; g.add(r1);
      var r2 = new THREE.Mesh(new THREE.PlaneGeometry(b.w + 1.8, b.d/1.3), yeroM);
      r2.position.set(0, h + (b.d/4), -b.d/4); r2.rotation.x = -Math.PI/2 - 0.5; g.add(r2);

      var shape = new THREE.Shape(); shape.moveTo(-b.w/2,0); shape.lineTo(0, b.d/2.2); shape.lineTo(b.w/2,0); shape.lineTo(-b.w/2,0);
      var gableG = new THREE.ShapeGeometry(shape);
      var gableFront = new THREE.Mesh(gableG, woodWallM); gableFront.position.set(0, h, b.d/2); g.add(gableFront);
      var gableBack = new THREE.Mesh(gableG, woodWallM); gableBack.position.set(0, h, -b.d/2); gableBack.rotation.y = Math.PI; g.add(gableBack);

      // Jalousie windows
      var win = new THREE.Group();
      win.position.set(0, wy+0.25, b.d/2+0.07);
      var wCol = (b.type==='monster'||b.type==='boss') ? (G.MON[b.monster||'diwata'].color) : 0x223344;
      var slatM = new THREE.MeshStandardMaterial({
        color:0x1a2430, emissive:wCol, emissiveIntensity:(b.type==='monster'||b.type==='boss')?0.35:0.12,
        transparent:true, opacity:0.75, roughness:0.3
      });
      for(var sy=-0.35; sy<=0.35; sy+=0.15){
        if(Math.random()>0.15) {
          var slat = mk(new THREE.PlaneGeometry(b.w*0.42, 0.12), slatM, [0, sy, 0]);
          slat.rotation.x = -0.2;
          win.add(slat);
        }
      }
      g.add(win);

      // Porch steps
      for(var si=0; si<5; si++){
        var step = mk(new THREE.BoxGeometry(1.05, 0.06, 0.3), woodM, [0, 0.1 + si*0.2, b.d/2 + pD + 0.2 + (4-si)*0.2]);
        g.add(step);
      }

      // Doorway
      g.add(mk(new THREE.BoxGeometry(0.85, 1.7, 0.14), new THREE.MeshStandardMaterial({color:0x050302}), [0, stiltH + 0.85, b.d/2 + 0.05]));
      g.add(mk(new THREE.PlaneGeometry(b.w, h), new THREE.MeshStandardMaterial({color:0x030201, side:THREE.DoubleSide}), [0, h/2, b.d/2 - 0.3]));

      return {wy:wy, win:win};
    }

    // 4. Spawn Buildings + Landmark Details
    sc.userData.bldgDoors = [];
    sc.userData.braziers = [];

    G.BLDGS.forEach(function(b){
      var g = new THREE.Group();
      var h = b.id==='mansion' ? 6.2 : 3.9;
      var parts;

      if (b.id === 'mansion') {
        parts = buildFilipinoHouse({w:b.w, d:b.d}, g, h);
        var wingL = new THREE.Group(); buildFilipinoHouse({w:3.2, d:b.d-1}, wingL, h-0.6);
        wingL.position.set(-b.w/2-1.6, 0, 0.5); g.add(wingL);
        var wingR = new THREE.Group(); buildFilipinoHouse({w:3.2, d:b.d-1}, wingR, h-0.6);
        wingR.position.set(b.w/2+1.6, 0, 0.5); g.add(wingR);
      } else {
        parts = buildFilipinoHouse(b, g, h);
      }

      // Store details (Aling Nena's Sari-Sari Store — warm beacon)
      if (b.type === 'store') {
        g.add(mk(new THREE.BoxGeometry(b.w*0.8, 0.8, 0.8), new THREE.MeshStandardMaterial({color:0x3d2817}), [0, parts.wy-0.2, b.d/2+0.2]));
        var awn = new THREE.Mesh(new THREE.PlaneGeometry(b.w+0.8, 1.5), new THREE.MeshStandardMaterial({map:yeroMatTex, roughness:0.75, side:THREE.DoubleSide}));
        awn.position.set(0, h-0.2, b.d/2+0.8); awn.rotation.x=-0.4; g.add(awn);
        var chiColors = [0xcc5522, 0xeebb22, 0x4477aa];
        for (var cx=-1.4; cx<=1.4; cx+=0.38) {
          g.add(mk(new THREE.PlaneGeometry(0.15, 0.25), new THREE.MeshBasicMaterial({color:chiColors[Math.floor(Math.random()*chiColors.length)], side:THREE.DoubleSide}), [cx, h-0.62, b.d/2+1.2]));
        }
        var sHalo = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:0xffaa44, transparent:true, opacity:0.45, blending:THREE.AdditiveBlending, depthWrite:false}));
        sHalo.scale.set(3.0, 3.0, 1); sHalo.position.set(0, parts.wy+0.4, b.d/2+1.1); g.add(sHalo);
      }

      if (b.id === 'manananggal') {
        var crossG = new THREE.Group();
        var cMat = new THREE.MeshBasicMaterial({color:0xffdd88});
        crossG.add(mk(new THREE.BoxGeometry(0.12, 1.4, 0.12), cMat, [0,0,0]));
        crossG.add(mk(new THREE.BoxGeometry(0.9, 0.12, 0.12), cMat, [0,0.25,0]));
        crossG.position.set(0, h + b.d/2 + 0.3, 0);
        g.add(crossG);
        var crHalo = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:0xffcc66, transparent:true, opacity:0.4, blending:THREE.AdditiveBlending, depthWrite:false}));
        crHalo.scale.set(2.8, 2.8, 1); crHalo.position.copy(crossG.position); g.add(crHalo);
      }

      // Colonial-styled Name Sign (NO sans-serif!)
      if (b.id !== 'home') {
        var nC = document.createElement('canvas'); nC.width = 512; nC.height = 96;
        var nx = nC.getContext('2d');
        nx.fillStyle = 'rgba(12, 8, 5, 0.85)'; nx.fillRect(0, 0, 512, 96);
        nx.strokeStyle = b.type==='boss'?'#ffcc00':'#8b4513'; nx.lineWidth = 4; nx.strokeRect(4,4,504,88);
        nx.fillStyle = b.type==='boss'?'#ffcc00':b.type==='store'?'#ffaa33':'#e8dcc8';
        nx.font = 'bold 30px "Pirata One", "IM Fell English", serif';
        nx.textAlign = 'center'; nx.textBaseline = 'middle';
        nx.fillText(b.name, 256, 48);
        var nTex = new THREE.CanvasTexture(nC);
        var nP = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.48), new THREE.MeshBasicMaterial({map:nTex, transparent:true, opacity:0.92}));
        nP.position.set(0, h + 0.25, b.d/2 + 0.85); g.add(nP);
      }

      g.position.set(b.x, 0, b.z);

      var doorPos;
      if (b.id === 'mansion') {
        g.rotation.y = 0;
        doorPos = new THREE.Vector3(b.x, G.EYE, b.z + b.d/2 + 1.4);
      } else if (b.id === 'home') {
        g.rotation.y = Math.PI;
        doorPos = new THREE.Vector3(0, G.EYE, b.z - b.d/2 - 1.4);
      } else if (b.x < 0) {
        g.rotation.y = Math.PI/2;
        doorPos = new THREE.Vector3(b.x + b.d/2 + 1.4, G.EYE, b.z);
      } else if (b.x > 0) {
        g.rotation.y = -Math.PI/2;
        doorPos = new THREE.Vector3(b.x - b.d/2 - 1.4, G.EYE, b.z);
      } else {
        doorPos = new THREE.Vector3(b.x, G.EYE, b.z + b.d/2 + 1.4);
      }

      // Register localized dynamic point light anchor near building front
      if (b.type === 'store') {
        registerLightAnchor(doorPos.x, 2.8, doorPos.z, 0xffaa44, 1.15, 14, 'store');
      } else if (b.type === 'monster' || b.type === 'boss') {
        var mon = G.MON[b.monster || 'diwata'];
        registerLightAnchor(doorPos.x, 2.8, doorPos.z, mon ? mon.color : 0x8b1a00, 0.85, 11, 'bldg');
      }

      sc.add(g);
      sc.userData.bldgDoors.push({id:b.id, pos:doorPos, grp:g, data:b});
    });

    // 5. Central Plaza: Stone Wishing Well & 4-Way Directional Signpost
    var wellG = new THREE.Group();
    var stoneM = new THREE.MeshStandardMaterial({map:plasterMatTex, roughness:0.92});
    wellG.add(mk(new THREE.CylinderGeometry(1.1, 1.2, 1.0, 14, 1, true), stoneM, [0, 0.5, 0]));
    wellG.add(mk(new THREE.TorusGeometry(1.1, 0.14, 8, 16), stoneM, [0, 1.0, 0], [Math.PI/2, 0, 0]));
    wellG.add(mk(new THREE.CircleGeometry(1.0, 12), new THREE.MeshBasicMaterial({color:0x04070c}), [0, 0.3, 0], [-Math.PI/2, 0, 0]));
    wellG.add(mk(new THREE.CylinderGeometry(0.06,0.06,2.2,6), new THREE.MeshStandardMaterial({color:0x3a2518}), [-0.95, 1.4, 0]));
    wellG.add(mk(new THREE.CylinderGeometry(0.06,0.06,2.2,6), new THREE.MeshStandardMaterial({color:0x3a2518}), [0.95, 1.4, 0]));
    wellG.add(mk(new THREE.ConeGeometry(1.45, 0.75, 4), new THREE.MeshStandardMaterial({map:yeroMatTex, roughness:0.85}), [0, 2.75, 0], [0, Math.PI/4, 0]));
    wellG.position.set(G.WELL_POS.x, 0, G.WELL_POS.z);
    sc.add(wellG);

    // 4-Way Wooden Signpost at Plaza edge (-4, -18)
    var postG = new THREE.Group();
    var pWood = new THREE.MeshStandardMaterial({map:wt(128,128,'2a180d'), roughness:0.9});
    postG.add(mk(new THREE.CylinderGeometry(0.09, 0.12, 3.2, 6), pWood, [0, 1.6, 0]));
    function makeDirBoard(label, yOff, rotY) {
      var bc = document.createElement('canvas'); bc.width = 512; bc.height = 96;
      var bx = bc.getContext('2d');
      bx.fillStyle = '#2b1a0e'; bx.fillRect(0, 0, 512, 96);
      bx.strokeStyle = '#d4a373'; bx.lineWidth = 4; bx.strokeRect(4,4,504,88);
      bx.fillStyle = '#ffcc00'; bx.font = '26px "Special Elite", monospace';
      bx.textAlign = 'center'; bx.textBaseline = 'middle';
      bx.fillText(label, 256, 48);
      var bMat = new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(bc), roughness:0.8});
      var board = mk(new THREE.BoxGeometry(2.1, 0.38, 0.07), bMat, [0, yOff, 0], [0, rotY, 0]);
      postG.add(board);
    }
    makeDirBoard('<-- K: Mang Teban / Paaralan', 2.8, 0.15);
    makeDirBoard('S: Sari-Sari / Kapilya -->', 2.35, -0.15);
    makeDirBoard('^ H: The Stick Mansion (4 Keys)', 1.9, 0);
    postG.position.set(-4.2, 0, -17.5);
    sc.add(postG);

    // 6. Streetlamps (90% reduction: 18 -> 2 sparse working lamps + 10 unlit dead utility poles)
    var pM = new THREE.MeshStandardMaterial({map:wt(128,128,'22160c'), roughness:0.95});
    var ironM = new THREE.MeshStandardMaterial({color:0x1e1e1e, metalness:0.75, roughness:0.5});
    var coneGeo = new THREE.ConeGeometry(3.2, 4.8, 14, 1, true);
    var coneMat = new THREE.MeshBasicMaterial({
      color:0xffaa44, transparent:true, opacity:0.045,
      blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide
    });
    var lampSpots = [
      {x: -3.8, z: -20, sputter: false, intensity: G.isMobile ? 1.35 : 1.1, dist: 16}, // Central Plaza Signpost
      {x:  2.8, z: -78, sputter: true,  intensity: G.isMobile ? 0.95 : 0.8, dist: 13}  // Dying Northern Crossroads bulb
    ];
    sc.userData.lampGlows = [];
    lampSpots.forEach(function(lp){
      var lg = new THREE.Group();
      lg.add(mk(new THREE.CylinderGeometry(0.08, 0.13, 5.2, 6), pM, [0, 2.6, 0]));
      lg.add(mk(new THREE.BoxGeometry(0.9, 0.08, 0.08), ironM, [0.35, 4.95, 0]));
      var bulb = mk(new THREE.SphereGeometry(0.13, 10, 10), new THREE.MeshBasicMaterial({color:0xffcc66}), [0.75, 4.82, 0]);
      lg.add(bulb);
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map:G.glowTex(), color:0xffaa44, transparent:true, opacity:0.5,
        blending:THREE.AdditiveBlending, depthWrite:false
      }));
      halo.scale.set(2.2, 2.2, 1); halo.position.set(0.75, 4.82, 0); lg.add(halo);
      var cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(0.75, 2.35, 0); lg.add(cone);
      lg.position.set(lp.x, 0, lp.z);
      lg.rotation.y = lp.x > 0 ? Math.PI : 0;
      sc.add(lg);

      var worldBulbX = lp.x + (lp.x > 0 ? -0.75 : 0.75);
      registerLightAnchor(worldBulbX, 4.6, lp.z, 0xffaa44, lp.intensity, lp.dist, 'lamp', null, lp.sputter);
      sc.userData.lampGlows.push(halo);
    });

    // Dead unlit wooden utility poles (silhouettes caught in Gasera beam)
    var deadPoleSpots = [
      {x:-2.8, z:8}, {x:-24, z:-29}, {x:-45, z:-52}, {x:-40, z:-78}, {x:-18, z:-83},
      {x:26, z:-35}, {x:43, z:-54}, {x:45, z:-80}, {x:22, z:-87}, {x:-3.0, z:-108}
    ];
    deadPoleSpots.forEach(function(dp){
      var dg = new THREE.Group();
      dg.add(mk(new THREE.CylinderGeometry(0.08, 0.13, 5.2, 6), pM, [0, 2.6, 0]));
      dg.add(mk(new THREE.BoxGeometry(1.1, 0.08, 0.08), pM, [0, 4.9, 0]));
      dg.position.set(dp.x, 0, dp.z);
      dg.rotation.z = (Math.random()-0.5)*0.06;
      sc.add(dg);
    });

    // 7. District Landmarks
    // A. West Bamboo Grove (swaying stalks)
    sc.userData.bamboos = [];
    var bamM = new THREE.MeshStandardMaterial({color:0x2b361a, roughness:0.75});
    for (var bi = 0; bi < 42; bi++) {
      var bx = -26 - Math.random()*36;
      var bz = -24 - Math.random()*58;
      if (tooCloseToBuilding(bx, bz, 5) || distToRoad(bx, bz) < 4) continue;
      var bh = 7 + Math.random()*6;
      var bStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, bh, 5), bamM);
      bStalk.position.set(bx, bh/2, bz);
      bStalk.userData.baseRotZ = (Math.random()-0.5)*0.12;
      bStalk.userData.seed = Math.random()*10;
      sc.add(bStalk);
      sc.userData.bamboos.push(bStalk);
    }

    // B. East Chapel Graveyard (crooked stone crosses & grave candles)
    var crossMat = new THREE.MeshStandardMaterial({map:plasterMatTex, roughness:0.95});
    for (var gi = 0; gi < 10; gi++) {
      var gx = 36 + Math.random()*18;
      var gz = -48 - Math.random()*24;
      if (tooCloseToBuilding(gx, gz, 5) || distToRoad(gx, gz) < 3.5) continue;
      var grG = new THREE.Group();
      grG.add(mk(new THREE.BoxGeometry(0.16, 1.1, 0.12), crossMat, [0, 0.55, 0]));
      grG.add(mk(new THREE.BoxGeometry(0.55, 0.14, 0.12), crossMat, [0, 0.8, 0]));
      grG.position.set(gx, 0, gz);
      grG.rotation.z = (Math.random()-0.5)*0.22;
      grG.rotation.y = (Math.random()-0.5)*0.4;
      sc.add(grG);
    }

    // C. NW Barrio School Playground Swing (creaking gently)
    var swG = new THREE.Group();
    var rustM = new THREE.MeshStandardMaterial({color:0x422618, metalness:0.6, roughness:0.8});
    swG.add(mk(new THREE.CylinderGeometry(0.05,0.05,2.8,6), rustM, [-1.2, 1.35, 0], [0,0,-0.2]));
    swG.add(mk(new THREE.CylinderGeometry(0.05,0.05,2.8,6), rustM, [1.2, 1.35, 0], [0,0,0.2]));
    swG.add(mk(new THREE.CylinderGeometry(0.05,0.05,2.2,6), rustM, [0, 2.65, 0], [0,0,Math.PI/2]));
    var seatPivot = new THREE.Group(); seatPivot.position.set(0, 2.65, 0);
    seatPivot.add(mk(new THREE.CylinderGeometry(0.015,0.015,1.8,4), rustM, [-0.35, -0.9, 0]));
    seatPivot.add(mk(new THREE.CylinderGeometry(0.015,0.015,1.8,4), rustM, [0.35, -0.9, 0]));
    seatPivot.add(mk(new THREE.BoxGeometry(0.85, 0.05, 0.28), pM, [0, -1.8, 0]));
    swG.add(seatPivot);
    swG.position.set(-31.5, 0, -86); swG.rotation.y = 0.5;
    sc.add(swG);
    sc.userData.swingPivot = seatPivot;

    // D. NE Colossal Ancient Balete Tree + Glowing Cigar Ember + Scare Eyes
    var balG = new THREE.Group();
    var balMat = new THREE.MeshStandardMaterial({map:G.barkTex(256,256), roughness:0.95});
    balG.add(mk(new THREE.CylinderGeometry(1.3, 2.3, 14, 8), balMat, [0, 7, 0]));
    [[-2.2,11,0.8, 0.5], [2.4,10.5,-0.9, -0.55], [0.5,12,2.2, -0.4], [-1.5,12,-2.1, 0.45]].forEach(function(br){
      var limb = mk(new THREE.CylinderGeometry(0.35, 0.7, 7, 6), balMat, [br[0], br[1], br[2]]);
      limb.rotation.z = br[3]; limb.rotation.x = br[3]*0.5;
      balG.add(limb);
    });
    // Hanging aerial roots
    var rootM = new THREE.MeshStandardMaterial({color:0x16100a, roughness:0.95});
    for (var ri = 0; ri < 18; ri++) {
      var ra = (ri/18)*Math.PI*2;
      var rr = 2.0 + Math.random()*2.4;
      var rh = 5 + Math.random()*5;
      balG.add(mk(new THREE.CylinderGeometry(0.03, 0.05, rh, 4), rootM, [Math.cos(ra)*rr, 10 - rh/2, Math.sin(ra)*rr]));
    }
    // Canopy dark silhouette
    balG.add(mk(new THREE.DodecahedronGeometry(6.5, 1), new THREE.MeshStandardMaterial({color:0x0b120b, roughness:1}), [0, 14.5, 0]));
    // Kapre glowing cigar ember high in branches
    var emberDot = mk(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({color:0xff4411}), [-1.5, 10.5, 1.6]);
    balG.add(emberDot);
    var emberHalo = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:0xff4411, transparent:true, opacity:0.65, blending:THREE.AdditiveBlending, depthWrite:false}));
    emberHalo.scale.set(2.2, 2.2, 1); emberHalo.position.copy(emberDot.position); balG.add(emberHalo);

    var balEyes = new THREE.Group();
    var redEyeM = new THREE.MeshBasicMaterial({color:0xff1100});
    balEyes.add(mk(new THREE.SphereGeometry(0.12, 8, 8), redEyeM, [-0.25, 0, 0]));
    balEyes.add(mk(new THREE.SphereGeometry(0.12, 8, 8), redEyeM, [0.25, 0, 0]));
    balEyes.position.set(-1.3, 11.1, 1.8);
    balEyes.visible = false;
    balG.add(balEyes);
    sc.userData.baleteEyes = balEyes;

    balG.position.set(G.BALETE_POS.x, 0, G.BALETE_POS.z);
    sc.add(balG);

    // E. 4 Mansion Ritual Key Braziers (ignite as keys are collected)
    var brazPos = [[-4.8, -128], [4.8, -128], [-6.8, -132], [6.8, -132]];
    var brazColors = [0xff4422, 0x44cc55, 0xdd3366, 0x99cc22];
    brazPos.forEach(function(bp, idx){
      var bG = new THREE.Group();
      bG.add(mk(new THREE.CylinderGeometry(0.35, 0.48, 1.4, 8), stoneM, [0, 0.7, 0]));
      bG.add(mk(new THREE.CylinderGeometry(0.5, 0.35, 0.25, 8), ironM, [0, 1.5, 0]));
      var fl = mk(new THREE.ConeGeometry(0.24, 0.55, 6), new THREE.MeshBasicMaterial({color:brazColors[idx]}), [0, 1.85, 0]);
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:brazColors[idx], transparent:true, opacity:0.7, blending:THREE.AdditiveBlending, depthWrite:false}));
      halo.scale.set(2.4, 2.4, 1); halo.position.set(0, 1.85, 0);
      fl.visible = false; halo.visible = false;
      bG.add(fl); bG.add(halo);
      bG.position.set(bp[0], 0, bp[1]);
      sc.add(bG);
      sc.userData.braziers.push({flame:fl, halo:halo, color:brazColors[idx], x:bp[0], z:bp[1], lit:false});
    });

    // 8. Gnarled Multi-Branch Trees around Districts (replacing plain poles)
    var trM = new THREE.MeshStandardMaterial({map:G.barkTex(128,256), roughness:0.98});
    function spawnTree(tx, tz) {
      var th = 7 + Math.random()*7;
      var tree = new THREE.Group();
      tree.add(mk(new THREE.CylinderGeometry(0.22, 0.55, th, 6), trM, [0, th/2, 0]));
      var branches = 3 + Math.floor(Math.random()*3);
      for (var br = 0; br < branches; br++) {
        var bLen = 2.5 + Math.random()*2.5;
        var ang = (br/branches)*Math.PI*2 + Math.random()*0.6;
        var limb = mk(new THREE.CylinderGeometry(0.05, 0.16, bLen, 5), trM, [Math.cos(ang)*bLen*0.35, th*0.72 + Math.random()*1.5, Math.sin(ang)*bLen*0.35]);
        limb.rotation.z = Math.cos(ang) * 0.75;
        limb.rotation.x = Math.sin(ang) * 0.75;
        tree.add(limb);
      }
      tree.position.set(tx, 0, tz);
      tree.rotation.y = Math.random()*Math.PI*2;
      sc.add(tree);
    }
    for (var ti = 0; ti < 65; ti++) {
      var tx = (Math.random()-0.5)*132;
      var tz = 24 - Math.random()*168;
      if (tooCloseToBuilding(tx, tz, 6.5) || distToRoad(tx, tz) < 5.5) continue;
      spawnTree(tx, tz);
    }

    // 9. Collectible Talaarawan Lore Pages (glowing parchment sheets on crates/posts)
    sc.userData.loreMeshes = {};
    var pageTex = new THREE.TextureLoader().load('assets/note_tattered.png'); pageTex.encoding = THREE.sRGBEncoding;
    var crateM = new THREE.MeshStandardMaterial({map:wt(128,128,'3b2414'), roughness:0.9});
    G.LORE_NOTES.forEach(function(ln){
      var lg = new THREE.Group();
      lg.add(mk(new THREE.BoxGeometry(0.65, 0.55, 0.65), crateM, [0, 0.275, 0]));
      var pg = mk(new THREE.PlaneGeometry(0.42, 0.32), new THREE.MeshBasicMaterial({map:pageTex, side:THREE.DoubleSide}), [0, 0.56, 0], [-Math.PI/2, 0, 0.2]);
      lg.add(pg);
      var glint = new THREE.Sprite(new THREE.SpriteMaterial({
        map:G.glowTex(), color:0xffcc44, transparent:true, opacity:0.65,
        blending:THREE.AdditiveBlending, depthWrite:false
      }));
      glint.scale.set(1.4, 1.4, 1); glint.position.set(0, 0.75, 0);
      lg.add(glint);
      lg.position.set(ln.x, 0, ln.z);
      sc.add(lg);
      sc.userData.loreMeshes[ln.id] = {grp:lg, glint:glint};
    });

    // 10. Roadside Candle Shrines
    sc.userData.shrineMeshes = {};
    var shrineWoodM = new THREE.MeshStandardMaterial({map:woodWallTex, roughness:0.9});
    var waxM = new THREE.MeshStandardMaterial({color:0xf2e8cf});
    G.SHRINES.forEach(function(sh){
      var sg = new THREE.Group();
      sg.add(mk(new THREE.BoxGeometry(0.75, 0.85, 0.75), stoneM, [0, 0.425, 0]));
      sg.add(mk(new THREE.BoxGeometry(0.1, 0.7, 0.1), shrineWoodM, [0, 1.15, -0.15]));
      sg.add(mk(new THREE.BoxGeometry(0.42, 0.08, 0.1), shrineWoodM, [0, 1.28, -0.15]));
      [-0.18, 0, 0.18].forEach(function(cx){
        sg.add(mk(new THREE.CylinderGeometry(0.03, 0.035, 0.16, 6), waxM, [cx, 0.93, 0.15]));
        sg.add(mk(new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({color:0xffbb44}), [cx, 1.04, 0.15]));
      });
      var sHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map:G.glowTex(), color:0xffaa44, transparent:true, opacity:0.6,
        blending:THREE.AdditiveBlending, depthWrite:false
      }));
      sHalo.scale.set(2.0, 2.0, 1); sHalo.position.set(0, 1.1, 0.15); sg.add(sHalo);
      sg.position.set(sh.x, 0, sh.z);
      sc.add(sg);
      sc.userData.shrineMeshes[sh.id] = {grp:sg, halo:sHalo};
      registerLightAnchor(sh.x, 1.4, sh.z, 0xffaa44, 0.7, 9, 'shrine', sh.id);
    });

    // 11. 3D Stalker Pool (used by Horror Director)
    sc.userData.stalkers = [];
    var stalkerM = new THREE.MeshBasicMaterial({color:0x030305});
    var eyeM = new THREE.MeshBasicMaterial({color:0xff2211});
    for (var ski = 0; ski < 3; ski++) {
      var stG = new THREE.Group();
      stG.add(mk(new THREE.CylinderGeometry(0.24, 0.42, 2.1, 7), stalkerM, [0, 1.05, 0]));
      stG.add(mk(new THREE.SphereGeometry(0.25, 8, 8), stalkerM, [0, 2.25, 0]));
      stG.add(mk(new THREE.SphereGeometry(0.045, 6, 6), eyeM, [-0.08, 2.28, 0.22]));
      stG.add(mk(new THREE.SphereGeometry(0.045, 6, 6), eyeM, [0.08, 2.28, 0.22]));
      stG.visible = false;
      sc.add(stG);
      sc.userData.stalkers.push(stG);
    }

    // 12. Sparse Golden Alitaptap (Fireflies)
    var fGeo = new THREE.BufferGeometry(); var fPos = [];
    for (var fi = 0; fi < 26; fi++) {
      fPos.push((Math.random()-0.5)*110, 0.5 + Math.random()*3.5, 22 - Math.random()*165);
    }
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    var fireflies = new THREE.Points(fGeo, new THREE.PointsMaterial({
      color:0xffcc44, size:0.14, transparent:true, opacity:0.32,
      blending:THREE.AdditiveBlending, depthWrite:false
    }));
    sc.add(fireflies); sc.userData.embers = fireflies;

    // 13. Dark Night Baseline & First-Person Held 3D Gasera Rig (Primary Illumination)
    sc.add(new THREE.HemisphereLight(0x101824, 0x040302, G.isMobile ? 0.13 : 0.09));
    var baseMoonInt = G.isMobile ? 0.14 : 0.10;
    var mL = new THREE.DirectionalLight(0x3b5068, baseMoonInt);
    mL.position.set(25, 45, -35); sc.add(mL);
    sc.userData.moonLight = mL;
    sc.userData.baseMoonIntensity = baseMoonInt;
    sc.userData.baseFogDensity = baseFogDensity;
    sc.userData.baseBgHex = baseBgHex;

    // Held Gasera Rig (lives in sceneTown, synced to camera position + quaternion)
    var lanternRig = new THREE.Group();
    var lanternHand = new THREE.Group();
    var brassM = new THREE.MeshStandardMaterial({color:0xb88438, metalness:0.85, roughness:0.3});
    var glassM = new THREE.MeshStandardMaterial({color:0xffddaa, transparent:true, opacity:0.42, emissive:0xffaa44, emissiveIntensity:0.6});
    lanternHand.add(mk(new THREE.CylinderGeometry(0.055, 0.075, 0.06, 10), brassM, [0, 0, 0]));
    lanternHand.add(mk(new THREE.CylinderGeometry(0.038, 0.045, 0.11, 10), glassM, [0, 0.08, 0]));
    lanternHand.add(mk(new THREE.ConeGeometry(0.06, 0.04, 10), brassM, [0, 0.15, 0]));
    lanternHand.add(mk(new THREE.SphereGeometry(0.018, 6, 6), new THREE.MeshBasicMaterial({color:0xffeeaa}), [0, 0.07, 0]));
    var lHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map:G.glowTex(), color:0xffaa44, transparent:true, opacity:0.55,
      blending:THREE.AdditiveBlending, depthWrite:false
    }));
    lHalo.scale.set(0.35, 0.35, 1); lHalo.position.set(0, 0.08, 0); lanternHand.add(lHalo);
    lanternHand.position.set(0.31, -0.28, -0.48);
    lanternRig.add(lanternHand);

    var lanternPoint = new THREE.PointLight(0xffa83b, G.isMobile ? 2.2 : 1.75, G.isMobile ? 16 : 14, 1.45);
    lanternPoint.position.set(0.18, -0.1, -0.45);
    lanternRig.add(lanternPoint);

    var lanternSpot = new THREE.SpotLight(0xffc670, G.isMobile ? 3.2 : 2.5, G.isMobile ? 28 : 25, G.isMobile ? Math.PI/2.25 : Math.PI/2.55, 0.82, 1.25);
    lanternSpot.position.set(0.12, -0.1, -0.35);
    var lanternTarget = new THREE.Object3D();
    lanternTarget.position.set(0, -0.22, -12);
    lanternRig.add(lanternTarget);
    lanternSpot.target = lanternTarget;
    lanternRig.add(lanternSpot);

    sc.add(lanternRig);
    sc.userData.lanternRig = lanternRig;
    sc.userData.lanternHand = lanternHand;
    sc.userData.lanternHalo = lHalo;
    sc.userData.lanternPoint = lanternPoint;
    sc.userData.lanternSpot = lanternSpot;

    return sc;
  };

  /* ======== BATTLE ROOM ======== */
  G.buildBattleRoom = function(){
    var sc = new THREE.Scene();
    sc.background = new THREE.Color(0x060405);
    sc.fog = new THREE.FogExp2(0x060405, 0.055);
    G.sceneBattle = sc;

    var floorT = wt(256,256,'26160d'); floorT.repeat.set(3,3);
    var wallT = G.sawaliTex(256,256); wallT.repeat.set(3,2);
    var flM = new THREE.MeshStandardMaterial({map:floorT, roughness:0.85});
    var wlM = new THREE.MeshStandardMaterial({map:wallT, color:0x776655, roughness:0.92});
    sc.add(mk(new THREE.PlaneGeometry(10,10), flM, [0,0,0], [-Math.PI/2,0,0]));
    [[0,3,-5,0],[5,3,0,-Math.PI/2],[0,3,5,Math.PI],[-5,3,0,Math.PI/2]].forEach(function(p){
      sc.add(mk(new THREE.PlaneGeometry(10,6), wlM, [p[0],p[1],p[2]], [0,p[3],0]));
    });
    sc.add(mk(new THREE.PlaneGeometry(10,10), new THREE.MeshStandardMaterial({color:0x0a0705}), [0,6,0], [Math.PI/2,0,0]));

    // Corner timber posts + floor candles
    var postM = new THREE.MeshStandardMaterial({color:0x22140a, roughness:0.9});
    [[-4.6,-4.6],[4.6,-4.6],[-4.6,4.6],[4.6,4.6]].forEach(function(p){
      sc.add(mk(new THREE.BoxGeometry(0.28, 6, 0.28), postM, [p[0], 3, p[1]]));
    });
    var waxM = new THREE.MeshStandardMaterial({color:0xeee2c0});
    [[-2.2,-2.5],[2.2,-2.5],[-1.5,-3.6],[1.5,-3.6]].forEach(function(p){
      sc.add(mk(new THREE.CylinderGeometry(0.05,0.06,0.28,8), waxM, [p[0],0.14,p[1]]));
      var cHalo = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:0xffaa44, transparent:true, opacity:0.65, blending:THREE.AdditiveBlending, depthWrite:false}));
      cHalo.scale.set(0.9,0.9,1); cHalo.position.set(p[0], 0.34, p[1]); sc.add(cHalo);
    });

    var l1 = new THREE.PointLight(0x8b4513, 1.5, 12); l1.position.set(-2,3.2,-2.5); sc.add(l1);
    var l2 = new THREE.PointLight(0xffaa33, 0.9, 12); l2.position.set(2,3.0,2.5); sc.add(l2);
    sc.add(new THREE.AmbientLight(0x1a1410, 0.35));
    sc.userData.light1 = l1; sc.userData.light2 = l2;
    return sc;
  };

  /* ======== STORE ======== */
  G.buildStore = function(){
    var sc = new THREE.Scene();
    sc.background = new THREE.Color(0x0c0805);
    sc.fog = new THREE.FogExp2(0x0c0805, 0.035);
    G.sceneStore = sc;

    var sawT = G.sawaliTex(256,256); sawT.repeat.set(2,1);
    var wM = new THREE.MeshStandardMaterial({map:sawT, color:0x99846c, roughness:0.9});
    var fM = new THREE.MeshStandardMaterial({map:wt(256,256,'301c0f'), roughness:0.85});
    sc.add(mk(new THREE.PlaneGeometry(8,5), wM, [0,2.5,-4], [0,0,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,5), wM, [0,2.5,4], [0,Math.PI,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,5), wM, [-4,2.5,0], [0,Math.PI/2,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,5), wM, [4,2.5,0], [0,-Math.PI/2,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,8), fM, [0,0,0], [-Math.PI/2,0,0]));
    sc.add(mk(new THREE.PlaneGeometry(8,8), fM, [0,5,0], [Math.PI/2,0,0]));

    var ct = wt(256,128,'663e22');
    sc.add(mk(new THREE.BoxGeometry(4.2,0.9,0.8), new THREE.MeshStandardMaterial({map:ct,roughness:0.6}), [0,0.45,0]));

    for(var y=1.5; y<4; y+=0.8){
      sc.add(mk(new THREE.BoxGeometry(3.4,0.06,0.5), new THREE.MeshStandardMaterial({color:0x3a2518}), [0,y,-3.75]));
      for(var x=-1.2; x<=1.2; x+=0.48){
        var item = new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,0.25,8), new THREE.MeshStandardMaterial({color:Math.random()>0.5?0x663a16:0x884433}));
        item.position.set(x, y+0.18, -3.7); sc.add(item);
      }
    }
    sc.add(mk(new THREE.SphereGeometry(0.08,8,8), new THREE.MeshBasicMaterial({color:0xffddaa}), [0,4.5,0]));
    var bulbHalo = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:0xffbb55, transparent:true, opacity:0.65, blending:THREE.AdditiveBlending, depthWrite:false}));
    bulbHalo.scale.set(2.2,2.2,1); bulbHalo.position.set(0,4.5,0); sc.add(bulbHalo);
    var bl = new THREE.PointLight(0xffcc88, 1.35, 9); bl.position.set(0,4.2,0.5); sc.add(bl);
    sc.userData.bulb = bl;
    sc.add(new THREE.AmbientLight(0x281e14, 0.4));
    return sc;
  };

  /* ======== ENDING ======== */
  G.buildEnding = function(){
    var sc = new THREE.Scene();
    sc.background = new THREE.Color(0x040304);
    sc.fog = new THREE.FogExp2(0x040304, 0.045);
    G.sceneEnd = sc;

    var sM = new THREE.MeshStandardMaterial({map:G.plasterTex(256,256,'2a221b'), roughness:0.9});
    sc.add(mk(new THREE.PlaneGeometry(7,7), new THREE.MeshStandardMaterial({map:wt(256,256,'28180e'),roughness:0.85}), [0,0,0], [-Math.PI/2,0,0]));
    [[0,2,-3.5,0],[3.5,2,0,-Math.PI/2],[0,2,3.5,Math.PI],[-3.5,2,0,Math.PI/2]].forEach(function(p){
      sc.add(mk(new THREE.PlaneGeometry(7,4), sM, [p[0],p[1],p[2]], [0,p[3],0]));
    });
    sc.add(mk(new THREE.PlaneGeometry(7,7), sM, [0,4,0], [Math.PI/2,0,0]));

    // Ring of 8 ritual candles around the chest
    var waxM = new THREE.MeshStandardMaterial({color:0xeee2c0});
    for (var ci = 0; ci < 8; ci++) {
      var a = (ci/8)*Math.PI*2;
      var cx = Math.cos(a)*1.6, cz = Math.sin(a)*1.6;
      sc.add(mk(new THREE.CylinderGeometry(0.045,0.055,0.22,8), waxM, [cx,0.11,cz]));
      var h = new THREE.Sprite(new THREE.SpriteMaterial({map:G.glowTex(), color:0xffbb44, transparent:true, opacity:0.6, blending:THREE.AdditiveBlending, depthWrite:false}));
      h.scale.set(0.8,0.8,1); h.position.set(cx, 0.28, cz); sc.add(h);
    }

    var chG = new THREE.Group();
    var chM = new THREE.MeshStandardMaterial({map:wt(128,128,'3a2210'), roughness:0.75});
    var mtM = new THREE.MeshStandardMaterial({color:0x222222, metalness:0.9, roughness:0.3});
    chG.add(mk(new THREE.BoxGeometry(1.2,0.6,0.8), chM, [0,0.3,0]));
    chG.add(mk(new THREE.CylinderGeometry(0.4,0.4,1.2,12,1,false,0,Math.PI), chM, [0,0.6,0], [0,0,Math.PI/2]));
    chG.add(mk(new THREE.BoxGeometry(1.22,0.04,0.82), mtM, [0,0.05,0]));
    chG.add(mk(new THREE.BoxGeometry(1.22,0.04,0.82), mtM, [0,0.55,0]));
    chG.add(mk(new THREE.BoxGeometry(0.12,0.15,0.04), new THREE.MeshStandardMaterial({color:0xd4a344,metalness:0.85}), [0,0.55,0.41]));
    sc.add(chG); sc.userData.chest = chG;

    var cL = new THREE.PointLight(0xffcc00, 0.4, 9); cL.position.set(0,1.5,0.2); sc.add(cL);
    sc.userData.chestLight = cL;
    sc.add(new THREE.AmbientLight(0x1a1510, 0.3));
    var topL = new THREE.PointLight(0x554433, 0.5, 7); topL.position.set(0,3,0.5); sc.add(topL);
    return sc;
  };

  function mk(geo,mat,pos,rot){
    var m = new THREE.Mesh(geo, mat);
    if (pos) { if (Array.isArray(pos)) m.position.set(pos[0],pos[1],pos[2]); else if (pos.isVector3) m.position.copy(pos); }
    if (rot) m.rotation.set(rot[0],rot[1],rot[2]);
    return m;
  }
})();
