/* scenes_town.js — Non-Linear Barangay 3D Town, Gasera Rig, Light Pool, Landmarks, Battle, Store, Ending */
(function(){
  var G = window.TG, wt = G.woodTex;

  /* ======== TOWN ======== */
  G.buildTown = function(){
    var sc = new THREE.Scene();
    var baseBgHex = 0x000102;
    var baseFogDensity = G.isMobile ? 0.062 : 0.072;
    sc.background = new THREE.Color(baseBgHex);
    sc.fog = new THREE.FogExp2(baseBgHex, baseFogDensity);
    G.sceneTown = sc;

    // 1. 4-Layer Eclipse Night Sky (Nebula Dome + Twinkling Stars + Cratered Eclipse + Drifting Clouds)
    var skyC = document.createElement('canvas'); skyC.width = 1024; skyC.height = 512;
    var skx = skyC.getContext('2d');
    var skg = skx.createLinearGradient(0, 0, 0, 512);
    skg.addColorStop(0, '#010206'); skg.addColorStop(0.45, '#040711'); skg.addColorStop(0.75, '#08050b'); skg.addColorStop(1, '#000102');
    skx.fillStyle = skg; skx.fillRect(0, 0, 1024, 512);
    // Faint Milky Way stardust band (soft radial washes, zero blocky rectangles)
    for (var mw = 0; mw < 48; mw++) {
      var mx = mw * 22, my = 120 + Math.sin(mw * 0.14) * 55 + (Math.random() - 0.5) * 38;
      var mr = 32 + Math.random() * 44;
      var mg = skx.createRadialGradient(mx, my, 2, mx, my, mr);
      mg.addColorStop(0, 'rgba(32,42,68,0.09)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
      skx.fillStyle = mg; skx.beginPath(); skx.arc(mx, my, mr, 0, Math.PI * 2); skx.fill();
    }
    var skyTex = new THREE.CanvasTexture(skyC); skyTex.encoding = THREE.sRGBEncoding;
    var skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(190, 28, 18),
      new THREE.MeshBasicMaterial({map:skyTex, side:THREE.BackSide, fog:false})
    );
    skyDome.position.set(0, 0, -60);
    sc.add(skyDome);

    // Layer 2: Soft radial star dot texture + 320 field stars & 55 brighter twinkling stars
    var starC = document.createElement('canvas'); starC.width = 32; starC.height = 32;
    (function(){
      var stx = starC.getContext('2d');
      var sg_ = stx.createRadialGradient(16, 16, 0, 16, 16, 16);
      sg_.addColorStop(0, 'rgba(255,255,255,1)');
      sg_.addColorStop(0.35, 'rgba(225,235,255,0.65)');
      sg_.addColorStop(1, 'rgba(0,0,0,0)');
      stx.fillStyle = sg_; stx.fillRect(0, 0, 32, 32);
    })();
    var starTex = new THREE.CanvasTexture(starC); starTex.encoding = THREE.sRGBEncoding;
    function makeStarPoints(count, size, opacity) {
      var g = new THREE.BufferGeometry(), pos = [], col = [];
      var palette = [[0.85, 0.90, 1.0], [1.0, 0.94, 0.82], [0.76, 0.84, 1.0]];
      for (var i = 0; i < count; i++) {
        var phi = Math.random() * Math.PI * 2;
        var y = 16 + Math.random() * 145;
        var rad = Math.sqrt(Math.max(1, 176 * 176 - y * y));
        pos.push(Math.cos(phi) * rad, y, -60 + Math.sin(phi) * rad);
        var c_ = palette[i % palette.length];
        col.push(c_[0], c_[1], c_[2]);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      var pts = new THREE.Points(g, new THREE.PointsMaterial({
        map:starTex, size:size, transparent:true, opacity:opacity,
        vertexColors:THREE.VertexColors, blending:THREE.AdditiveBlending, depthWrite:false, fog:false
      }));
      sc.add(pts);
      return pts;
    }
    makeStarPoints(320, 0.95, 0.65);
    sc.userData.twinkleStars = makeStarPoints(55, 1.85, 0.85);

    // Distant jagged mountain silhouettes around horizon
    var mtM = new THREE.MeshBasicMaterial({color:0x000001, side:THREE.DoubleSide});
    for (var mi = 0; mi < 24; mi++) {
      var ang = (mi / 24) * Math.PI * 2;
      var rad = 148 + Math.random()*15;
      var mh = 18 + Math.random()*22;
      var mt = new THREE.Mesh(new THREE.ConeGeometry(22 + Math.random()*12, mh, 5), mtM);
      mt.position.set(Math.cos(ang)*rad, mh*0.42, -60 + Math.sin(ang)*rad);
      sc.add(mt);
    }

    // Layer 3: Cratered 1995 Total Lunar Eclipse + wispy filigree blood-amber corona & diamond-ring flare
    var craterC = document.createElement('canvas'); craterC.width = 128; craterC.height = 128;
    (function(){
      var cx_ = craterC.getContext('2d');
      cx_.fillStyle = '#030306'; cx_.fillRect(0, 0, 128, 128);
      for (var cr = 0; cr < 28; cr++) {
        cx_.fillStyle = Math.random() > 0.5 ? 'rgba(20,18,28,0.45)' : 'rgba(0,0,0,0.6)';
        cx_.beginPath(); cx_.arc(Math.random()*128, Math.random()*128, 3 + Math.random()*12, 0, Math.PI*2); cx_.fill();
      }
    })();
    var moonTex = new THREE.CanvasTexture(craterC); moonTex.encoding = THREE.sRGBEncoding;
    var moon = new THREE.Mesh(new THREE.SphereGeometry(4.6, 22, 22), new THREE.MeshBasicMaterial({map:moonTex, fog:false}));
    moon.position.set(28, 60, -135); sc.add(moon);

    var corC = document.createElement('canvas'); corC.width = 256; corC.height = 256;
    (function(){
      var rx = corC.getContext('2d');
      var rg = rx.createRadialGradient(128, 128, 42, 128, 128, 126);
      rg.addColorStop(0, 'rgba(0,0,0,0)');
      rg.addColorStop(0.10, 'rgba(215,95,42,0.92)');
      rg.addColorStop(0.24, 'rgba(130,38,18,0.42)');
      rg.addColorStop(0.55, 'rgba(55,14,12,0.14)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      rx.fillStyle = rg; rx.fillRect(0, 0, 256, 256);
      // Wispy filigree plasma streamers around eclipse rim
      for (var ws = 0; ws < 36; ws++) {
        var wa_ = (ws / 36) * Math.PI * 2;
        rx.strokeStyle = 'rgba(210,95,40,' + (0.08 + Math.random()*0.18) + ')';
        rx.lineWidth = 1.5 + Math.random()*2.5;
        rx.beginPath();
        rx.moveTo(128 + Math.cos(wa_)*44, 128 + Math.sin(wa_)*44);
        rx.lineTo(128 + Math.cos(wa_+0.08)*(68+Math.random()*42), 128 + Math.sin(wa_+0.08)*(68+Math.random()*42));
        rx.stroke();
      }
      // Subtle diamond-ring flare on upper-left limb
      var dr = rx.createRadialGradient(96, 94, 1, 96, 94, 24);
      dr.addColorStop(0, 'rgba(255,215,150,0.85)'); dr.addColorStop(0.35, 'rgba(220,105,40,0.35)'); dr.addColorStop(1, 'rgba(0,0,0,0)');
      rx.fillStyle = dr; rx.beginPath(); rx.arc(96, 94, 24, 0, Math.PI*2); rx.fill();
    })();
    var corTex = new THREE.CanvasTexture(corC); corTex.encoding = THREE.sRGBEncoding;
    var coronaPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshBasicMaterial({map:corTex, transparent:true, opacity:0.9, blending:THREE.AdditiveBlending, depthWrite:false, fog:false, side:THREE.DoubleSide})
    );
    coronaPlane.position.copy(moon.position); coronaPlane.lookAt(0, 1.6, 0); sc.add(coronaPlane);
    sc.userData.eclipseCorona = coronaPlane;

    // Layer 4: Slow drifting nocturnal storm clouds across upper sky hemisphere
    var cldC = document.createElement('canvas'); cldC.width = 512; cldC.height = 256;
    (function(){
      var clx = cldC.getContext('2d');
      for (var cl = 0; cl < 42; cl++) {
        var cx2 = Math.random()*512, cy2 = Math.random()*220, cr2 = 28 + Math.random()*65;
        var cg_ = clx.createRadialGradient(cx2, cy2, 4, cx2, cy2, cr2);
        cg_.addColorStop(0, 'rgba(8,12,22,0.55)'); cg_.addColorStop(1, 'rgba(0,0,0,0)');
        clx.fillStyle = cg_; clx.beginPath(); clx.arc(cx2, cy2, cr2, 0, Math.PI*2); clx.fill();
      }
    })();
    var cldTex = new THREE.CanvasTexture(cldC); cldTex.wrapS = cldTex.wrapT = THREE.RepeatWrapping; cldTex.encoding = THREE.sRGBEncoding;
    var skyClouds = new THREE.Mesh(
      new THREE.SphereGeometry(166, 20, 12, 0, Math.PI*2, 0, Math.PI*0.48),
      new THREE.MeshBasicMaterial({map:cldTex, transparent:true, opacity:0.72, side:THREE.BackSide, depthWrite:false, fog:false})
    );
    skyClouds.position.set(0, 0, -60);
    sc.add(skyClouds);
    sc.userData.skyClouds = skyClouds;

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
    gCtx.fillStyle = '#040504';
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

    // Gravel speckle + dual cart-rut lines along roads (reads crisply inside the Gasera pool)
    if (G.ROAD_PATHS) {
      G.ROAD_PATHS.forEach(function(path){
        for (var s = 0; s < path.length - 1; s++) {
          var ax = path[s].x, az = path[s].z, bx2 = path[s+1].x, bz2 = path[s+1].z;
          var segLen = Math.sqrt((bx2-ax)*(bx2-ax) + (bz2-az)*(bz2-az));
          if (segLen < 0.01) continue;
          var nx2 = -(bz2-az)/segLen, nz2 = (bx2-ax)/segLen;
          var nSpk = Math.floor(segLen * 5);
          for (var q = 0; q < nSpk; q++) {
            var tt = Math.random();
            var off = (Math.random()-0.5) * 3.4;
            var sp = wToC(ax + (bx2-ax)*tt + nx2*off, az + (bz2-az)*tt + nz2*off);
            gCtx.fillStyle = Math.random() > 0.5 ? 'rgba(92,70,46,0.35)' : 'rgba(18,12,8,0.45)';
            gCtx.fillRect(sp.cx, sp.cy, (1.5 + Math.random()*3) * scScale, (1.5 + Math.random()*3) * scScale);
          }
          [-0.8, 0.8].forEach(function(rutOff){
            var r0 = wToC(ax + nx2*rutOff, az + nz2*rutOff), r1 = wToC(bx2 + nx2*rutOff, bz2 + nz2*rutOff);
            gCtx.strokeStyle = 'rgba(10,7,4,0.55)'; gCtx.lineWidth = 2.2 * scScale;
            gCtx.beginPath(); gCtx.moveTo(r0.cx, r0.cy); gCtx.lineTo(r1.cx, r1.cy); gCtx.stroke();
          });
        }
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

      // Under-house silong: diagonal bamboo cross-braces + stored clay pot & crate
      mkLimb(g, woodM, -cx, 0.05, cz, cx, stiltH, cz, 0.025, 0.025, 5);
      mkLimb(g, woodM, cx, 0.05, cz, -cx, stiltH, cz, 0.025, 0.025, 5);
      mkLimb(g, woodM, -cx, 0.05, -cz, -cx, stiltH, cz, 0.025, 0.025, 5);
      g.add(mk(new THREE.BoxGeometry(0.45, 0.35, 0.45), woodM, [cx*0.4, 0.2, 0.3], [0, 0.5, 0]));
      g.add(mk(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshStandardMaterial({color:0x6b3a2b, roughness:0.95}), [-cx*0.5, 0.22, 0.1]));
      // Porch step stringers + bamboo handrails
      [-0.58, 0.58].forEach(function(hx){
        mkLimb(g, woodM, hx, 0.5, b.d/2 + pD + 1.0, hx, 1.3, b.d/2 + pD + 0.2, 0.025, 0.025, 5);
        mkLimb(g, woodM, hx, 0.0, b.d/2 + pD + 1.0, hx, 0.55, b.d/2 + pD + 1.0, 0.03, 0.03, 5);
      });
      // Eave fascia trim
      g.add(mk(new THREE.BoxGeometry(b.w + 1.8, 0.1, 0.06), woodM, [0, h + 0.02, b.d/2 + pD + 0.02]));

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
          g.add(mk(new THREE.PlaneGeometry(0.15, 0.25), new THREE.MeshStandardMaterial({color:chiColors[Math.floor(Math.random()*chiColors.length)], roughness:0.7, side:THREE.DoubleSide}), [cx, h-0.62, b.d/2+1.2]));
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
        var nP = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.48), new THREE.MeshStandardMaterial({map:nTex, transparent:true, roughness:0.82, emissive:0x1a1008, emissiveIntensity:0.08}));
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
      {x: -3.8, z: -20, sputter: false, intensity: G.isMobile ? 1.05 : 0.85, dist: 13.5}, // Central Plaza Signpost
      {x:  2.8, z: -78, sputter: true,  intensity: G.isMobile ? 0.78 : 0.62, dist: 11}  // Dying Northern Crossroads bulb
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

    // ===== Environment infrastructure: batched (merged) meshes keep draw calls tiny =====
    sc.userData.solidObstacles = [];
    var featureSpots = [];
    function addObstacle(ox, oz, orad) { sc.userData.solidObstacles.push({x:ox, z:oz, r:orad}); }

    var _tq = new THREE.Quaternion(), _te = new THREE.Euler(), _tup = new THREE.Vector3(0,1,0);
    function lm(px_, py_, pz_, rx_, ry_, rz_, sx_, sy_, sz_, order_) {
      _te.set(rx_||0, ry_||0, rz_||0, order_||'XYZ'); _tq.setFromEuler(_te);
      return new THREE.Matrix4().compose(
        new THREE.Vector3(px_, py_, pz_), _tq.clone(),
        new THREE.Vector3(sx_===undefined?1:sx_, sy_===undefined?1:sy_, sz_===undefined?1:sz_));
    }
    function limbM(x1, y1, z1, x2, y2, z2) {
      var a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
      var d = b.clone().sub(a); var len = Math.max(d.length(), 0.0001);
      var q = new THREE.Quaternion().setFromUnitVectors(_tup, d.normalize());
      return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, len, 1));
    }
    var _cylCache = {};
    function cylG(r1, r2, seg) { // r1 = bottom radius, r2 = top radius, unit height
      var key = r1.toFixed(3) + '_' + r2.toFixed(3) + '_' + seg;
      return _cylCache[key] || (_cylCache[key] = new THREE.CylinderGeometry(r2, r1, 1, seg));
    }
    function hash3(x, y, z) { var s = Math.sin(x*12.9898 + y*78.233 + z*37.719) * 43758.5453; return s - Math.floor(s); }
    function makeBlobGeo(detail, jitter, flatY, minY) {
      var g = new THREE.IcosahedronGeometry(1, detail);
      var p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        var k = 1 + (hash3(x, y, z) - 0.5) * jitter;
        var ny = y * k * flatY;
        p.setXYZ(i, x*k, (minY !== undefined ? Math.max(ny, minY) : ny), z*k);
      }
      g.computeVertexNormals();
      return g;
    }

    function Batch(mat) { this.mat = mat; this.pos = []; this.nor = []; this.uv = []; this.col = []; }
    Batch.prototype.add = function(geo, m, base, color) {
      var g = geo._ni || (geo._ni = geo.index ? geo.toNonIndexed() : geo);
      var m4 = base ? base.clone().multiply(m) : m;
      var nm = new THREE.Matrix3().getNormalMatrix(m4);
      var p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      var v = new THREE.Vector3(), nv = new THREE.Vector3();
      var cr = 1, cg = 1, cb = 1;
      if (color !== undefined) { cr = ((color >> 16) & 255) / 255; cg = ((color >> 8) & 255) / 255; cb = (color & 255) / 255; }
      for (var i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m4);
        this.pos.push(v.x, v.y, v.z);
        if (n) { nv.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(nv.x, nv.y, nv.z); }
        else this.nor.push(0, 1, 0);
        if (u) this.uv.push(u.getX(i), u.getY(i)); else this.uv.push(0, 0);
        this.col.push(cr, cg, cb);
      }
    };
    Batch.prototype.addTri = function(a, b, c, color) {
      var e1 = new THREE.Vector3().subVectors(b, a), e2 = new THREE.Vector3().subVectors(c, a);
      var nrm = new THREE.Vector3().crossVectors(e1, e2).normalize();
      var cr = ((color >> 16) & 255) / 255, cg = ((color >> 8) & 255) / 255, cb = (color & 255) / 255;
      [a, b, c].forEach(function(v) {
        this.pos.push(v.x, v.y, v.z); this.nor.push(nrm.x, nrm.y, nrm.z); this.uv.push(0, 0); this.col.push(cr, cg, cb);
      }, this);
    };
    Batch.prototype.build = function() {
      if (!this.pos.length) return null;
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      return new THREE.Mesh(geo, this.mat);
    };

    // Shared materials
    var barkT = G.barkTex(128, 256), folT = G.foliageTex(128, 128), rockT = G.rockTex(128, 128), bamT = G.bambooTex(64, 128);
    var barkMat = new THREE.MeshStandardMaterial({map:barkT, bumpMap:barkT, bumpScale:0.06, roughness:0.98});
    var foliageMat = new THREE.MeshStandardMaterial({map:folT, bumpMap:folT, bumpScale:0.05, roughness:0.95});
    var palmFrondC = document.createElement('canvas'); palmFrondC.width = 128; palmFrondC.height = 256;
    (function(){
      var pfx = palmFrondC.getContext('2d');
      pfx.fillStyle = '#18240c'; pfx.fillRect(62, 10, 4, 246);
      for (var lf = 0; lf < 26; lf++) {
        var lt = lf / 25, ly = 248 - lt * 234;
        var lw = 56 * Math.sin(Math.pow(lt, 0.72) * Math.PI * 0.94 + 0.12);
        pfx.fillStyle = (lf % 2 === 0) ? '#142810' : '#1d3616';
        pfx.beginPath(); pfx.moveTo(62, ly + 4); pfx.lineTo(62 - lw, ly - 14); pfx.lineTo(62 - lw * 0.82, ly - 18); pfx.lineTo(62, ly - 3); pfx.closePath(); pfx.fill();
        pfx.beginPath(); pfx.moveTo(66, ly + 4); pfx.lineTo(66 + lw, ly - 14); pfx.lineTo(66 + lw * 0.82, ly - 18); pfx.lineTo(66, ly - 3); pfx.closePath(); pfx.fill();
      }
    })();
    var palmFrondTex = new THREE.CanvasTexture(palmFrondC); palmFrondTex.encoding = THREE.sRGBEncoding;
    var frondMat = new THREE.MeshStandardMaterial({map:palmFrondTex, alphaTest:0.4, roughness:0.88, side:THREE.DoubleSide});
    var rockMat = new THREE.MeshStandardMaterial({map:rockT, bumpMap:rockT, bumpScale:0.08, color:0x9a948a, roughness:0.97});
    var envWoodMat = new THREE.MeshStandardMaterial({map:wt(128,128,'2a1a0e'), roughness:0.92});
    var insMat = new THREE.MeshStandardMaterial({color:0x2a2622, roughness:0.5});
    var rustMat = new THREE.MeshStandardMaterial({color:0x4a2a1a, metalness:0.55, roughness:0.82});
    var clayMat = new THREE.MeshStandardMaterial({color:0x6b3a2b, roughness:0.95});
    var darkMat = new THREE.MeshStandardMaterial({color:0x1a1008, roughness:0.85});
    var bambooMat = new THREE.MeshStandardMaterial({map:bamT, roughness:0.8});
    var cableMat = new THREE.MeshStandardMaterial({color:0x0b0c0e, roughness:0.65, metalness:0.35});
    var buntMat = new THREE.MeshStandardMaterial({vertexColors:THREE.VertexColors, roughness:0.9, side:THREE.DoubleSide});
    var grassC = document.createElement('canvas'); grassC.width = 128; grassC.height = 128;
    (function(){
      var gx = grassC.getContext('2d');
      for (var gb = 0; gb < 11; gb++) {
        var x0 = 10 + Math.random()*108, hh = 70 + Math.random()*55, lean = (Math.random()-0.5)*34;
        var gg = gx.createLinearGradient(0, 128, 0, 128 - hh);
        gg.addColorStop(0, '#080f06'); gg.addColorStop(1, '#1f2e13');
        gx.fillStyle = gg;
        gx.beginPath(); gx.moveTo(x0 - 3.5, 128); gx.lineTo(x0 + lean, 128 - hh); gx.lineTo(x0 + 3.5, 128); gx.closePath(); gx.fill();
      }
    })();
    var grassTex = new THREE.CanvasTexture(grassC); grassTex.encoding = THREE.sRGBEncoding;
    var grassMat = new THREE.MeshStandardMaterial({map:grassTex, alphaTest:0.45, side:THREE.DoubleSide, roughness:1});

    var barkB = new Batch(barkMat), foliageB = new Batch(foliageMat), rockB = new Batch(rockMat);
    var woodB = new Batch(envWoodMat), ironB = new Batch(ironM), insB = new Batch(insMat), rustB = new Batch(rustMat);
    var clayB = new Batch(clayMat), darkB = new Batch(darkMat), fenceB = new Batch(bambooMat);
    var grassB = new Batch(grassMat), buntB = new Batch(buntMat), cableB = new Batch(cableMat);

    // Placement helpers (buildings, roads, doors, lore, shrines, well, balete, poles, creek...)
    var CREEK_PTS = [{x:18,z:-126},{x:28,z:-108},{x:33,z:-92},{x:50,z:-82},{x:78,z:-76}];
    function distToPoly(pts, qx, qz) {
      var best = 999;
      for (var i = 0; i < pts.length - 1; i++) {
        var ax = pts[i].x, az = pts[i].z, vx = pts[i+1].x - ax, vz = pts[i+1].z - az;
        var l2 = vx*vx + vz*vz;
        var t = l2 > 0 ? Math.max(0, Math.min(1, ((qx-ax)*vx + (qz-az)*vz)/l2)) : 0;
        var d = Math.sqrt((qx-ax-vx*t)*(qx-ax-vx*t) + (qz-az-vz*t)*(qz-az-vz*t));
        if (d < best) best = d;
      }
      return best;
    }
    function distToCreek(qx, qz) { return distToPoly(CREEK_PTS, qx, qz); }
    G.LORE_NOTES.forEach(function(ln){ featureSpots.push({x:ln.x, z:ln.z, r:2.4}); });
    G.SHRINES.forEach(function(sh){ featureSpots.push({x:sh.x, z:sh.z, r:2.4}); });
    featureSpots.push({x:G.WELL_POS.x, z:G.WELL_POS.z, r:6.6});
    featureSpots.push({x:G.BALETE_POS.x, z:G.BALETE_POS.z, r:5.2});
    featureSpots.push({x:30.5, z:-93.5, r:3.8});   // creek footbridge
    featureSpots.push({x:-31.5, z:-86, r:2.6});    // playground swing
    sc.userData.bldgDoors.forEach(function(dd){ featureSpots.push({x:dd.pos.x, z:dd.pos.z, r:2.6}); });
    function blocked(qx, qz, bldgPad, roadMin, selfR) {
      selfR = selfR || 0.5;
      if (bldgPad > 0 && tooCloseToBuilding(qx, qz, bldgPad)) return true;
      if (roadMin > 0 && distToRoad(qx, qz) < roadMin) return true;
      if (Math.abs(qx) < 2.6 && qz > 7 && qz < 17) return true;          // player spawn lane
      if (Math.abs(qx) < 15 && qz < -125 && qz > -152) return true;       // mansion grounds
      var i, dx, dz;
      for (i = 0; i < featureSpots.length; i++) {
        dx = qx - featureSpots[i].x; dz = qz - featureSpots[i].z;
        if (Math.sqrt(dx*dx + dz*dz) < featureSpots[i].r + selfR) return true;
      }
      var obs = sc.userData.solidObstacles;
      for (i = 0; i < obs.length; i++) {
        dx = qx - obs[i].x; dz = qz - obs[i].z;
        if (Math.sqrt(dx*dx + dz*dz) < obs[i].r + selfR + 0.7) return true;
      }
      return false;
    }

    // ===== Connected utility poles (poste) + sagging catenary wire network =====
    var POLES = [
      {id:'P0', x:-3.2, z:14.5}, {id:'P1', x:-3.4, z:-2.0}, {id:'P2', x:-3.8, z:-20.0, lit:true, xf:true},
      {id:'P3', x:-3.5, z:-48.0, dangle:true}, {id:'P4', x:2.8, z:-78.0, lit:true, xf:true, dangle:true, spark:true},
      {id:'P5', x:3.2, z:-106.0}, {id:'P6', x:-8.2, z:-124.5},
      {id:'W1', x:-18.0, z:-31.5}, {id:'W2', x:-37.5, z:-35.0}, {id:'W3', x:-47.5, z:-58.0, xf:true},
      {id:'W4', x:-43.0, z:-86.0, dangle:true}, {id:'W5', x:-19.5, z:-81.0},
      {id:'E1', x:14.5, z:-22.5}, {id:'E2', x:31.5, z:-36.5}, {id:'E3', x:41.0, z:-59.5, xf:true},
      {id:'E4', x:47.5, z:-81.5}, {id:'E5', x:34.0, z:-95.0}, {id:'E6', x:19.0, z:-84.5}
    ];
    var POLE_CHAINS = [
      ['P0','P1','P2','P3','P4','P5','P6'],
      ['P2','W1','W2','W3','W4','W5','P4'],
      ['P2','E1','E2','E3','E4','E5','E6','P4']
    ];
    var polePos = {};
    POLES.forEach(function(p){ polePos[p.id] = p; });
    POLE_CHAINS.forEach(function(ch){
      ch.forEach(function(id, i){
        var p = polePos[id]; if (p.yaw !== undefined) return;
        var a = polePos[ch[Math.max(0, i-1)]], b = polePos[ch[Math.min(ch.length-1, i+1)]];
        p.yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      });
    });
    var poleArmGeo = new THREE.BoxGeometry(1.3, 0.09, 0.09);
    var pinGeo = new THREE.CylinderGeometry(0.03, 0.035, 0.1, 6);
    var xfGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.68, 10);
    POLES.forEach(function(p){
      addObstacle(p.x, p.z, 0.3);
      featureSpots.push({x:p.x, z:p.z, r:1.2});
      if (!p.lit) {
        var pb = lm(p.x, 0, p.z, (Math.random()-0.5)*0.07, p.yaw, (Math.random()-0.5)*0.07);
        woodB.add(cylG(0.14, 0.09, 7), limbM(0, 0, 0, 0, 5.4, 0), pb);
        woodB.add(poleArmGeo, lm(0, 5.05, 0), pb);
        [-1, 1].forEach(function(s){
          ironB.add(cylG(0.02, 0.02, 4), limbM(s*0.22, 4.62, 0, s*0.6, 5.04, 0), pb);
          insB.add(pinGeo, lm(s*0.45, 5.14, 0), pb);
        });
        insB.add(pinGeo, lm(0, 5.45, 0), pb);
      }
      if (p.xf) {
        var side = p.x > 0 ? -1 : 1;
        rustB.add(xfGeo, lm(p.x + side*0.36, 4.2, p.z));
      }
    });

    function addCable(ax, ay, az, bx_, by_, bz_, sag, rad) {
      var N = 8, prevX = ax, prevY = ay, prevZ = az;
      for (var k = 1; k <= N; k++) {
        var t = k / N;
        var cx_ = ax + (bx_ - ax)*t, cy_ = ay + (by_ - ay)*t - sag*4*t*(1 - t), cz_ = az + (bz_ - az)*t;
        cableB.add(cylG(rad, rad, 3), limbM(prevX, prevY, prevZ, cx_, cy_, cz_));
        prevX = cx_; prevY = cy_; prevZ = cz_;
      }
    }
    POLE_CHAINS.forEach(function(ch){
      for (var ci_ = 0; ci_ < ch.length - 1; ci_++) {
        var a = polePos[ch[ci_]], b = polePos[ch[ci_+1]];
        var ddx = b.x - a.x, ddz = b.z - a.z, dlen = Math.sqrt(ddx*ddx + ddz*ddz);
        var nx_ = -ddz/dlen, nz_ = ddx/dlen;
        var sag = Math.max(0.3, Math.min(1.6, 0.014*dlen + 0.2));
        [-0.45, 0.45].forEach(function(off){
          addCable(a.x + nx_*off, 5.12, a.z + nz_*off, b.x + nx_*off, 5.12, b.z + nz_*off, sag, 0.015);
        });
      }
    });
    // Service drops from poles into houses
    [['P0', 0, 4.1, 16.5], ['E1', 16.5, 4.0, -25.5], ['E3', 43.2, 4.2, -63.0],
     ['W4', -39.5, 4.1, -90.5], ['P6', -2.5, 5.8, -135.5]].forEach(function(sd){
      var pp = polePos[sd[0]];
      var l_ = Math.sqrt((sd[1]-pp.x)*(sd[1]-pp.x) + (sd[3]-pp.z)*(sd[3]-pp.z));
      addCable(pp.x, 5.1, pp.z, sd[1], sd[2], sd[3], Math.min(1.2, 0.015*l_ + 0.25), 0.012);
    });
    // Snapped dangling cables (the P4 one still sparks)
    sc.userData.wireSpark = null;
    POLES.forEach(function(p){
      if (!p.dangle) return;
      var sx_ = p.x + (p.x > 0 ? -0.6 : 0.55), sz_ = p.z;
      var mx_ = sx_ + 0.15*(p.x > 0 ? -1 : 1), ex_ = sx_ + 0.3*(p.x > 0 ? -1 : 1);
      cableB.add(cylG(0.015, 0.015, 3), limbM(sx_, 5.0, sz_, mx_, 3.5, sz_ + 0.2));
      cableB.add(cylG(0.015, 0.015, 3), limbM(mx_, 3.5, sz_ + 0.2, ex_, 1.9, sz_ + 0.5));
      if (p.spark) {
        var sparkSp = new THREE.Sprite(new THREE.SpriteMaterial({
          map:G.glowTex(), color:0x9fd0ff, transparent:true, opacity:0.9,
          blending:THREE.AdditiveBlending, depthWrite:false
        }));
        sparkSp.scale.set(0.8, 0.8, 1); sparkSp.position.set(ex_, 1.95, sz_ + 0.5); sparkSp.visible = false;
        sc.add(sparkSp);
        sc.userData.wireSpark = sparkSp;
      }
    });
    sc.userData.poleCount = POLES.length;

    // 7. District Landmarks
    // A. West Bamboo Grove (Kawayan clumps, each swaying as one merged mesh)
    sc.userData.bamboos = [];
    var leafGeo = new THREE.PlaneGeometry(1.7, 1.0);
    var bambooCulmGeo = cylG(0.085, 0.04, 6);
    var bambooClumps = 0, bamAttempts = 0;
    while (bambooClumps < 10 && bamAttempts < 300) {
      bamAttempts++;
      var bcx = -26 - Math.random()*36, bcz = -24 - Math.random()*58;
      if (blocked(bcx, bcz, 5, 4, 1.2)) continue;
      var culmB = new Batch(bambooMat), leafB = new Batch(grassMat);
      var culms = 4 + ((Math.random()*2)|0);
      for (var cu = 0; cu < culms; cu++) {
        var ca = (cu/culms)*Math.PI*2 + Math.random()*0.8;
        var spread = 0.2 + Math.random()*0.5, ch_ = 7 + Math.random()*5, lean_ = 0.6 + Math.random()*1.5;
        var bx0 = Math.cos(ca)*spread, bz0 = Math.sin(ca)*spread;
        var tx0 = Math.cos(ca)*(spread + lean_), tz0 = Math.sin(ca)*(spread + lean_);
        culmB.add(bambooCulmGeo, limbM(bx0, 0, bz0, tx0, ch_, tz0));
        [0.7, 0.82, 0.94].forEach(function(tt){
          var lx = bx0 + (tx0-bx0)*tt, ly = ch_*tt, lz = bz0 + (tz0-bz0)*tt;
          var ry_ = Math.random()*Math.PI;
          leafB.add(leafGeo, lm(lx, ly, lz, (Math.random()-0.5)*0.5, ry_, 0, 1.3, 1.3, 1.3));
          leafB.add(leafGeo, lm(lx, ly, lz, (Math.random()-0.5)*0.5, ry_ + Math.PI/2, 0, 1.3, 1.3, 1.3));
        });
      }
      var clump = new THREE.Group();
      var cm1 = culmB.build(), cm2 = leafB.build();
      if (cm1) clump.add(cm1);
      if (cm2) clump.add(cm2);
      clump.position.set(bcx, 0, bcz);
      clump.userData.baseRotZ = (Math.random()-0.5)*0.05;
      clump.userData.seed = Math.random()*10;
      sc.add(clump);
      sc.userData.bamboos.push(clump);
      addObstacle(bcx, bcz, 0.7);
      bambooClumps++;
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
      featureSpots.push({x:gx, z:gz, r:1.2});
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
    // Flared buttress root fins
    for (var bf = 0; bf < 6; bf++) {
      var bfa = (bf/6)*Math.PI*2 + 0.3;
      var fin = mk(new THREE.BoxGeometry(1.9, 2.6, 0.28), balMat, [Math.cos(bfa)*1.75, 1.2, Math.sin(bfa)*1.75]);
      fin.rotation.y = -bfa; fin.rotation.z = 0.12;
      balG.add(fin);
    }
    // Hanging aerial roots
    var rootM = new THREE.MeshStandardMaterial({color:0x16100a, roughness:0.95});
    for (var ri = 0; ri < 26; ri++) {
      var ra = (ri/26)*Math.PI*2;
      var rr = 2.0 + Math.random()*2.6;
      var rh = 4 + Math.random()*7;
      balG.add(mk(new THREE.CylinderGeometry(0.03, 0.05, rh, 4), rootM, [Math.cos(ra)*rr, 10 - rh/2, Math.sin(ra)*rr]));
    }
    // Canopy: 5 layered deformed dark volumes
    var balCanopyMat = new THREE.MeshStandardMaterial({map:folT, color:0x667766, roughness:1});
    [[0,14.5,0,6.4],[-4.2,12.8,1.5,4.4],[4.4,13.2,-1.2,4.6],[0.8,16.6,2.2,3.8],[-1.6,12.4,-4.0,4.0]].forEach(function(cv){
      var cmesh = new THREE.Mesh(makeBlobGeo(1, 0.4, 0.72), balCanopyMat);
      cmesh.position.set(cv[0], cv[1], cv[2]); cmesh.scale.set(cv[3], cv[3], cv[3]);
      balG.add(cmesh);
    });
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
      featureSpots.push({x:bp[0], z:bp[1], r:2.4});
      sc.add(bG);
      sc.userData.braziers.push({flame:fl, halo:halo, color:brazColors[idx], x:bp[0], z:bp[1], lit:false});
    });

    // 8. Rebuilt Filipino trees (Acacia/Narra, curved Niyog palm, twisted dead strangler) - merged meshes
    var blobGeos = [makeBlobGeo(1, 0.38, 0.62), makeBlobGeo(1, 0.38, 0.62), makeBlobGeo(1, 0.38, 0.62)];
    var frondGeo = new THREE.PlaneGeometry(1.15, 3.3, 2, 6);
    frondGeo.translate(0, 1.65, 0);
    (function(){
      var fp = frondGeo.attributes.position;
      for (var fi_ = 0; fi_ < fp.count; fi_++) {
        var ft = fp.getY(fi_) / 3.3;
        fp.setZ(fi_, ft*ft*1.55);
      }
      frondGeo.computeVertexNormals();
    })();
    var finGeo = new THREE.BoxGeometry(0.7, 0.9, 0.09);
    var coconutGeo = new THREE.SphereGeometry(0.12, 7, 6);
    var palmCrowns = [];
    sc.userData.palmCrowns = palmCrowns;

    function addAcacia(base) {
      var th = 6.4 + Math.random()*2.6;
      var lx_ = (Math.random()-0.5)*0.9, lz_ = (Math.random()-0.5)*0.9;
      var fins = 3 + ((Math.random()*2)|0);
      for (var f = 0; f < fins; f++) {
        var fa = (f/fins)*Math.PI*2 + Math.random()*0.5;
        barkB.add(finGeo, lm(Math.cos(fa)*0.38, 0.42, Math.sin(fa)*0.38, 0, -fa, 0), base);
      }
      var fy = th*0.58;
      barkB.add(cylG(0.52, 0.34, 7), limbM(0, 0, 0, lx_*0.3, fy, lz_*0.3), base);
      barkB.add(cylG(0.34, 0.2, 7), limbM(lx_*0.3, fy, lz_*0.3, lx_, th, lz_), base);
      var nLimb = 3 + ((Math.random()*2)|0);
      for (var li = 0; li < nLimb; li++) {
        var la = (li/nLimb)*Math.PI*2 + Math.random()*0.7;
        var L = 2.8 + Math.random()*2.2, up = 1.6 + Math.random()*1.2;
        var ex = lx_*0.3 + Math.cos(la)*L, ey = fy + up, ez = lz_*0.3 + Math.sin(la)*L;
        barkB.add(cylG(0.17, 0.07, 5), limbM(lx_*0.3, fy, lz_*0.3, ex, ey, ez), base);
        var mx = (lx_*0.3 + ex)*0.5, my = (fy + ey)*0.5, mz = (lz_*0.3 + ez)*0.5;
        barkB.add(cylG(0.08, 0.04, 5), limbM(mx, my, mz, mx + Math.cos(la+0.6)*1.4, my + 0.9, mz + Math.sin(la+0.6)*1.4), base);
        var cr = 1.9 + Math.random()*1.3;
        foliageB.add(blobGeos[(Math.random()*3)|0], lm(ex, ey + cr*0.35, ez, 0, Math.random()*6.28, 0, cr, cr, cr), base);
        if (Math.random() < 0.6) {
          darkB.add(cylG(0.012, 0.008, 3), limbM(ex + 0.5, ey, ez, ex + 0.55, ey - (1.8 + Math.random()*0.8), ez + 0.1), base);
        }
      }
      var ctr = 2.4 + Math.random()*0.6;
      foliageB.add(blobGeos[(Math.random()*3)|0], lm(lx_, th + 0.7, lz_, 0, Math.random()*6.28, 0, ctr, ctr, ctr), base);
    }

    function addPalm(base, wx, wz, ry, s) {
      var h = 7.5 + Math.random()*3;
      var bend = (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random()*1.4), da = Math.random()*Math.PI*2;
      var bx_ = Math.cos(da)*bend, bz_ = Math.sin(da)*bend;
      var pts = [];
      for (var i = 0; i <= 5; i++) { var t = i/5; pts.push({x:bx_*t*t, y:h*t, z:bz_*t*t}); }
      barkB.add(cylG(0.62, 0.46, 7), limbM(0, 0, 0, 0, 0.5, 0), base);
      for (var j = 0; j < 5; j++) {
        barkB.add(cylG(0.44 - 0.2*(j/5), 0.44 - 0.2*((j+1)/5), 7), limbM(pts[j].x, pts[j].y, pts[j].z, pts[j+1].x, pts[j+1].y, pts[j+1].z), base);
      }
      var top = pts[5];
      var crown = new Batch(frondMat);
      for (var k = 0; k < 11; k++) {
        var a = (k < 5 ? (k/5) : ((k-5)/6 + 0.08))*Math.PI*2 + (Math.random()-0.5)*0.25;
        var pitch = k < 5 ? (Math.PI/2 - (0.52 + Math.random()*0.25)) : (Math.PI/2 - (0.12 + Math.random()*0.22));
        var twist = (k % 2) ? 0.22 : -0.22;
        crown.add(frondGeo, lm(0, 0, 0, pitch, a, twist, 1, 1, 1, 'YXZ'));
      }
      for (var c = 0; c < 3; c++) {
        var ca = c*2.1 + Math.random();
        darkB.add(coconutGeo, lm(top.x + Math.cos(ca)*0.22, top.y - 0.25, top.z + Math.sin(ca)*0.22), base);
      }
      var cm = crown.build();
      var wp = new THREE.Vector3(top.x, top.y + 0.1, top.z).applyMatrix4(base);
      cm.position.copy(wp); cm.rotation.y = ry; cm.scale.set(s, s, s);
      cm.userData.seed = Math.random()*10;
      sc.add(cm); palmCrowns.push(cm);
    }

    function addDeadTree(base) {
      var h = 5.5 + Math.random()*3.5;
      var pts = [{x:0,y:0,z:0}];
      for (var i = 1; i <= 3; i++) pts.push({x:(Math.random()-0.5)*1.4*(i/3), y:h*(i/3), z:(Math.random()-0.5)*1.4*(i/3)});
      var rr = [0.5, 0.38, 0.26, 0.12];
      for (var j = 0; j < 3; j++) barkB.add(cylG(rr[j], rr[j+1], 6), limbM(pts[j].x, pts[j].y, pts[j].z, pts[j+1].x, pts[j+1].y, pts[j+1].z), base);
      for (var r = 0; r < 3; r++) {
        var ra_ = r*2.1 + Math.random();
        barkB.add(cylG(0.18, 0.06, 5), limbM(Math.cos(ra_)*0.2, 0.3, Math.sin(ra_)*0.2, Math.cos(ra_)*1.1, 0.0, Math.sin(ra_)*1.1), base);
      }
      var nb = 4 + ((Math.random()*2)|0);
      for (var b = 0; b < nb; b++) {
        var tt = 0.5 + Math.random()*0.45, seg = Math.min(2, (tt*3)|0), fr = tt*3 - seg;
        var sx = pts[seg].x + (pts[seg+1].x - pts[seg].x)*fr, sy = pts[seg].y + (pts[seg+1].y - pts[seg].y)*fr, sz = pts[seg].z + (pts[seg+1].z - pts[seg].z)*fr;
        var ba = Math.random()*Math.PI*2, bl = 1.6 + Math.random()*1.4;
        var ex = sx + Math.cos(ba)*bl, ey = sy + 0.7 + Math.random()*1.6, ez = sz + Math.sin(ba)*bl;
        barkB.add(cylG(0.12, 0.04, 5), limbM(sx, sy, sz, ex, ey, ez), base);
        for (var tw = 0; tw < 2; tw++) {
          var twa = ba + (tw ? 0.8 : -0.8), twl = 0.8 + Math.random()*0.6;
          barkB.add(cylG(0.04, 0.015, 4), limbM(ex, ey, ez, ex + Math.cos(twa)*twl, ey + 0.4 + Math.random()*0.6, ez + Math.sin(twa)*twl), base);
        }
        if (b < 2 && Math.random() < 0.7) {
          var tr = 0.8 + Math.random()*0.4;
          foliageB.add(blobGeos[(Math.random()*3)|0], lm(ex, ey + 0.2, ez, 0, Math.random()*6.28, 0, tr, tr*0.8, tr), base);
        }
        if (Math.random() < 0.5) darkB.add(cylG(0.012, 0.008, 3), limbM(ex, ey, ez, ex + 0.1, ey - (1.2 + Math.random()), ez), base);
      }
    }

    var treeTarget = G.isMobile ? 48 : 68, treesMade = 0, tAttempts = 0;
    while (treesMade < treeTarget && tAttempts < 1400) {
      tAttempts++;
      var tx = (Math.random()-0.5)*132;
      var tz = 24 - Math.random()*168;
      if (blocked(tx, tz, 6.5, 5.5, 0.8) || distToCreek(tx, tz) < 6) continue;
      var tScale = 0.9 + Math.random()*0.35, tRy = Math.random()*Math.PI*2;
      var tBase = lm(tx, 0, tz, 0, tRy, 0, tScale, tScale, tScale);
      var tRoll = Math.random();
      if (tRoll < 0.45) addAcacia(tBase);
      else if (tRoll < 0.75) addPalm(tBase, tx, tz, tRy, tScale);
      else addDeadTree(tBase);
      addObstacle(tx, tz, 0.55*tScale);
      treesMade++;
    }
    sc.userData.treeCount = treesMade;

    // 8b. Mossy rocks & boulder clusters
    function makeRockGeo() {
      var g = new THREE.DodecahedronGeometry(1, 1);
      var p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        var k = 1 + (hash3(x, y, z) - 0.5) * 0.5;
        p.setXYZ(i, x*k, Math.max(y*k*0.75, -0.28), z*k);
      }
      g.computeVertexNormals();
      return g;
    }
    var rockGeos = [makeRockGeo(), makeRockGeo(), makeRockGeo()];
    function addRock(rx, rz, rs) {
      rockB.add(rockGeos[(Math.random()*3)|0], lm(rx, rs*0.28, rz, (Math.random()-0.5)*0.3, Math.random()*6.28, (Math.random()-0.5)*0.3,
        rs*(0.9 + Math.random()*0.5), rs*(0.7 + Math.random()*0.4), rs*(0.9 + Math.random()*0.5)));
      if (rs >= 0.42) addObstacle(rx, rz, rs*0.95);
    }
    var rocksMade = 0;
    function placeRockCluster(rx, rz, rs) {
      addRock(rx, rz, rs);
      var extra = 1 + ((Math.random()*2)|0);
      for (var e = 0; e < extra; e++) addRock(rx + (Math.random()-0.5)*1.6, rz + (Math.random()-0.5)*1.6, 0.12 + Math.random()*0.16);
      rocksMade++;
    }
    [Math.PI/4, 3*Math.PI/4, 5*Math.PI/4].forEach(function(wa){
      addRock(Math.cos(wa)*1.45, -25 + Math.sin(wa)*1.45, 0.22 + Math.random()*0.10);
    });
    var rockTarget = G.isMobile ? 42 : 64, rAttempts = 0;
    while (rocksMade < rockTarget && rAttempts < 1200) {
      rAttempts++;
      var mode = Math.random(), rpx, rpz, rsize = 0.24 + Math.random()*0.42;
      if (mode < 0.72) {
        var rp = G.ROAD_PATHS[(Math.random()*G.ROAD_PATHS.length)|0];
        var rsi = (Math.random()*(rp.length-1))|0, rt = Math.random();
        var rax = rp[rsi].x, raz = rp[rsi].z, rvx = rp[rsi+1].x - rax, rvz = rp[rsi+1].z - raz, rl = Math.sqrt(rvx*rvx + rvz*rvz) || 1;
        var roff = (Math.random()<0.5 ? -1 : 1) * (3.0 + Math.random()*5.5);
        rpx = rax + rvx*rt + (-rvz/rl)*roff; rpz = raz + rvz*rt + (rvx/rl)*roff;
        if (blocked(rpx, rpz, 0, 3.0, 0.6)) continue;
      } else if (mode < 0.84) {
        var ci = (Math.random()*(CREEK_PTS.length-1))|0, ct = Math.random();
        rpx = CREEK_PTS[ci].x + (CREEK_PTS[ci+1].x - CREEK_PTS[ci].x)*ct + (Math.random()-0.5)*9;
        rpz = CREEK_PTS[ci].z + (CREEK_PTS[ci+1].z - CREEK_PTS[ci].z)*ct + (Math.random()-0.5)*9;
        if (blocked(rpx, rpz, 0, 0, 0.6) || tooCloseToBuilding(rpx, rpz, 4)) continue;
      } else {
        var rb = G.BLDGS[(Math.random()*G.BLDGS.length)|0];
        rpx = rb.x + (Math.random()<0.5 ? -1 : 1)*(rb.w/2 + 0.9 + Math.random()*0.8);
        rpz = rb.z + (Math.random()<0.5 ? -1 : 1)*(rb.d/2 + 0.9 + Math.random()*0.8);
        if (blocked(rpx, rpz, 0, 0, 0.6)) continue;
      }
      placeRockCluster(rpx, rpz, rsize);
    }
    sc.userData.rockCount = rocksMade;

    // 8c. Broken bamboo fences along road shoulders
    var fencesMade = 0, fAttempts = 0;
    while (fencesMade < 10 && fAttempts < 500) {
      fAttempts++;
      var fp_ = G.ROAD_PATHS[(Math.random()*G.ROAD_PATHS.length)|0];
      var fsi = (Math.random()*(fp_.length-1))|0, ft_ = Math.random();
      var fax = fp_[fsi].x, faz = fp_[fsi].z, fvx = fp_[fsi+1].x - fax, fvz = fp_[fsi+1].z - faz, fl = Math.sqrt(fvx*fvx + fvz*fvz);
      if (fl < 6) continue;
      var fdx = fvx/fl, fdz = fvz/fl, foff = (Math.random()<0.5 ? -1 : 1) * (3.6 + Math.random()*0.8);
      var fcx = fax + fvx*ft_ + (-fdz)*foff, fcz = faz + fvz*ft_ + fdx*foff;
      if (blocked(fcx, fcz, 4, 3.0, 2.2)) continue;
      var f0x = fcx - fdx*2.1, f0z = fcz - fdz*2.1, f1x = fcx + fdx*2.1, f1z = fcz + fdz*2.1;
      for (var st = 0; st <= 5; st++) {
        var sx2 = f0x + (f1x - f0x)*(st/5), sz2 = f0z + (f1z - f0z)*(st/5), sh = 1.1 + Math.random()*0.4;
        fenceB.add(cylG(0.05, 0.04, 5), limbM(sx2, 0, sz2, sx2 + (Math.random()-0.5)*0.2, sh, sz2 + (Math.random()-0.5)*0.2));
      }
      [0.35, 0.7, 1.05].forEach(function(ry2){
        var broken = Math.random() < 0.25;
        fenceB.add(cylG(0.03, 0.03, 4), limbM(f0x, ry2, f0z, broken ? fcx : f1x, broken ? ry2 : ry2 + (Math.random()-0.5)*0.1, broken ? fcz : f1z));
        if (broken) fenceB.add(cylG(0.03, 0.03, 4), limbM(fcx, ry2, fcz, f1x, ry2 - 0.55, f1z));
      });
      fencesMade++;
    }

    // 8d. Abandoned kariton carts
    function addKariton(kx, kz, kry) {
      var kb = lm(kx, 0, kz, 0, kry, 0);
      woodB.add(new THREE.BoxGeometry(1.5, 0.08, 1.9), lm(0, 0.55, 0), kb);
      [-0.75, 0.75].forEach(function(sx_){ woodB.add(new THREE.BoxGeometry(0.05, 0.35, 1.9), lm(sx_, 0.78, 0), kb); });
      [-0.95, 0.95].forEach(function(sz_){ woodB.add(new THREE.BoxGeometry(1.5, 0.35, 0.05), lm(0, 0.78, sz_), kb); });
      [-0.85, 0.85].forEach(function(wx_){
        ironB.add(new THREE.TorusGeometry(0.42, 0.04, 6, 14), lm(wx_, 0.46, 0.1, 0, Math.PI/2, 0), kb);
        [0, Math.PI/3, 2*Math.PI/3].forEach(function(sa){ woodB.add(new THREE.BoxGeometry(0.04, 0.84, 0.04), lm(wx_, 0.46, 0.1, sa, 0, 0), kb); });
      });
      [-0.45, 0.45].forEach(function(shx){ woodB.add(new THREE.BoxGeometry(0.06, 0.06, 2.2), lm(shx, 0.4, -2.0, 0.18, 0, 0), kb); });
      woodB.add(new THREE.BoxGeometry(0.5, 0.4, 0.5), lm(0.2, 0.85, 0.3, 0.2, 0.4, 0.15), kb);
      addObstacle(kx, kz, 0.95);
    }
    addKariton(-3.3, 6.2, 0.25);
    addKariton(14.2, -28.5, -0.6);

    // 8e. Rural yard props: bangko, water drums, tapayan jars
    var drumGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12);
    var drumBandGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.05, 12);
    var jarBodyGeo = new THREE.SphereGeometry(0.28, 10, 8);
    var jarNeckGeo = new THREE.CylinderGeometry(0.14, 0.2, 0.14, 10);
    function addDrum(dx_, dz_) {
      rustB.add(drumGeo, lm(dx_, 0.45, dz_));
      rustB.add(drumBandGeo, lm(dx_, 0.25, dz_)); rustB.add(drumBandGeo, lm(dx_, 0.65, dz_));
    }
    function addJar(jx, jz) {
      clayB.add(jarBodyGeo, lm(jx, 0.32, jz, 0, 0, 0, 1, 1.15, 1));
      clayB.add(jarNeckGeo, lm(jx, 0.68, jz));
    }
    function addBangko(bx2, bz2, bry) {
      var bb = lm(bx2, 0, bz2, 0, bry, 0);
      woodB.add(new THREE.BoxGeometry(1.2, 0.06, 0.3), lm(0, 0.45, 0), bb);
      [[-0.5,-0.1],[0.5,-0.1],[-0.5,0.1],[0.5,0.1]].forEach(function(lp){
        woodB.add(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 5), lm(lp[0], 0.225, lp[1]), bb);
      });
    }
    addBangko(15.6, -29.2, Math.PI/2); addDrum(16.8, -23.2); addJar(16.3, -29.8); addJar(17.2, -29.9);
    addDrum(4.2, 16.8); addJar(-3.0, 19.6);
    G.BLDGS.forEach(function(yb){
      if (yb.type !== 'monster') return;
      var sgn = yb.x < 0 ? 1 : -1;
      var fxp = yb.x + sgn*(yb.d/2 + 1.9), fzp = yb.z + (yb.w/2 + 1.0);
      addDrum(fxp, fzp); addJar(fxp + 0.1, fzp - 0.9);
      addBangko(fxp - sgn*0.2, yb.z - (yb.w/2 + 1.2), Math.PI/2);
    });

    // Crooked rusted barangay sign + muted fiesta banderitas
    (function(){
      var sgC = document.createElement('canvas'); sgC.width = 256; sgC.height = 100;
      var sgx = sgC.getContext('2d');
      sgx.fillStyle = '#4a3a2c'; sgx.fillRect(0, 0, 256, 100);
      for (var rs_ = 0; rs_ < 40; rs_++) { sgx.fillStyle = 'rgba(90,40,16,' + (0.12 + Math.random()*0.25) + ')'; sgx.fillRect(Math.random()*256, Math.random()*100, 6 + Math.random()*20, 3 + Math.random()*10); }
      sgx.strokeStyle = '#2a1e14'; sgx.lineWidth = 4; sgx.strokeRect(3, 3, 250, 94);
      sgx.fillStyle = '#c9b79a'; sgx.textAlign = 'center'; sgx.textBaseline = 'middle';
      sgx.font = 'bold 30px "Pirata One", "IM Fell English", serif'; sgx.fillText('SITIO TAO-GILA', 128, 38);
      sgx.font = '22px "Special Elite", monospace'; sgx.fillText('OCT 1995', 128, 74);
      var signTex = new THREE.CanvasTexture(sgC);
      var signGroup = new THREE.Group();
      signGroup.add(mk(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6), envWoodMat, [0, 1.1, 0]));
      var signBoard = mk(new THREE.PlaneGeometry(1.5, 0.6), new THREE.MeshStandardMaterial({map:signTex, roughness:0.7, metalness:0.3}), [0, 1.75, 0.06]);
      signBoard.rotation.z = 0.09; signGroup.add(signBoard);
      var signBack = mk(new THREE.BoxGeometry(1.5, 0.6, 0.04), rustMat, [0, 1.75, 0.02]); signBack.rotation.z = 0.09; signGroup.add(signBack);
      signGroup.position.set(3.1, 0, 9.8); signGroup.rotation.y = 0.15;
      sc.add(signGroup);
      addObstacle(3.1, 9.8, 0.3);
    })();
    var buntColors = [0x2a0a0a, 0x2e2608, 0x0a1a2c, 0x0f200e, 0x200f20];
    function addBunting(ax, ay, az, bx3, by3, bz3, sag) {
      var segs = Math.max(6, Math.round(Math.sqrt((bx3-ax)*(bx3-ax) + (bz3-az)*(bz3-az))/0.55));
      var prev = null;
      for (var k = 0; k <= segs; k++) {
        var t = k/segs;
        var pnt = new THREE.Vector3(ax + (bx3-ax)*t, ay + (by3-ay)*t - sag*4*t*(1-t), az + (bz3-az)*t);
        if (prev) {
          cableB.add(cylG(0.01, 0.01, 3), limbM(prev.x, prev.y, prev.z, pnt.x, pnt.y, pnt.z));
          var along = new THREE.Vector3().subVectors(pnt, prev);
          buntB.addTri(prev.clone(), pnt.clone(), prev.clone().addScaledVector(along, 0.5).add(new THREE.Vector3(0, -0.32, 0)), buntColors[k % buntColors.length]);
        }
        prev = pnt;
      }
    }
    addBunting(-3.8, 4.3, -20.2, 14.5, 4.3, -22.6, 1.4);
    addBunting(14.5, 4.0, -22.6, 15.4, 3.8, -28.6, 0.9);

    // 8f. Roadside talahib grass tufts
    var grassGeo = new THREE.PlaneGeometry(0.9, 1.1);
    var grassTarget = G.isMobile ? 32 : 54, grassMade = 0, gAttempts = 0;
    while (grassMade < grassTarget && gAttempts < 900) {
      gAttempts++;
      var gp = G.ROAD_PATHS[(Math.random()*G.ROAD_PATHS.length)|0];
      var gsi = (Math.random()*(gp.length-1))|0, gt = Math.random();
      var gax = gp[gsi].x, gaz = gp[gsi].z, gvx = gp[gsi+1].x - gax, gvz = gp[gsi+1].z - gaz, gl = Math.sqrt(gvx*gvx + gvz*gvz) || 1;
      var goff = (Math.random()<0.5 ? -1 : 1) * (2.4 + Math.random()*2.6);
      var gpx = gax + gvx*gt + (-gvz/gl)*goff, gpz = gaz + gvz*gt + (gvx/gl)*goff;
      if (blocked(gpx, gpz, 0, 2.2, 0.2)) continue;
      var gsc = 0.9 + Math.random()*0.9, gry = Math.random()*Math.PI;
      grassB.add(grassGeo, lm(gpx, 0.55*gsc, gpz, (Math.random()-0.5)*0.2, gry, 0, gsc, gsc, gsc));
      grassB.add(grassGeo, lm(gpx, 0.55*gsc, gpz, (Math.random()-0.5)*0.2, gry + Math.PI/2, 0, gsc, gsc, gsc));
      grassMade++;
    }

    // Finalize merged environment meshes
    [barkB, foliageB, rockB, woodB, ironB, insB, rustB, clayB, darkB, fenceB, grassB, buntB, cableB].forEach(function(bt){
      var bm_ = bt.build(); if (bm_) { sc.add(bm_); if (bt === cableB) sc.userData.cableMesh = bm_; }
    });

    // 9. Collectible Talaarawan Lore Pages (glowing parchment sheets on crates/posts)
    sc.userData.loreMeshes = {};
    var pageTex = new THREE.TextureLoader().load('assets/note_tattered.png'); pageTex.encoding = THREE.sRGBEncoding;
    var crateM = new THREE.MeshStandardMaterial({map:wt(128,128,'3b2414'), roughness:0.9});
    G.LORE_NOTES.forEach(function(ln){
      var lg = new THREE.Group();
      lg.add(mk(new THREE.BoxGeometry(0.65, 0.55, 0.65), crateM, [0, 0.275, 0]));
      var pg = mk(new THREE.PlaneGeometry(0.42, 0.32), new THREE.MeshStandardMaterial({map:pageTex, roughness:0.85, emissive:0x2a1b08, emissiveIntensity:0.16, side:THREE.DoubleSide}), [0, 0.56, 0], [-Math.PI/2, 0, 0.2]);
      lg.add(pg);
      var glint = new THREE.Sprite(new THREE.SpriteMaterial({
        map:G.glowTex(), color:0xffcc44, transparent:true, opacity:0.38,
        blending:THREE.AdditiveBlending, depthWrite:false
      }));
      glint.scale.set(1.0, 1.0, 1); glint.position.set(0, 0.75, 0);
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

    // 10b. 3D Spirit NPCs (Mang Berto at Plaza Well, Titser Elena, Lola Ising's Echo)
    sc.userData.npcMeshes = {};
    if (G.NPCS && G.buildSpiritNpcRig) {
      G.NPCS.forEach(function(npc){
        var rig = G.buildSpiritNpcRig(npc.role);
        rig.position.set(npc.x, 0, npc.z);
        rig.rotation.y = npc.ry || 0;
        sc.add(rig);
        sc.userData.npcMeshes[npc.id] = rig;
        addObstacle(npc.x, npc.z, 0.45);
        if (npc.id === 'berto' || npc.id === 'ising') {
          registerLightAnchor(npc.x, 1.5, npc.z, npc.id === 'ising' ? 0xffbb55 : 0xffe0a0, 0.55, 7, 'npc', npc.id);
        }
      });
    }

    // 10c. Overworld 3D Monster Silhouettes (perched Kapre, roof Manananggal, bamboo Tikbalang)
    sc.userData.overworldMonsters = {};
    if (G.buildMonsterRig) {
      var ovKap = G.buildMonsterRig('kapre');
      ovKap.scale.setScalar(0.85);
      ovKap.position.set(G.BALETE_POS.x - 1.1, 8.2, G.BALETE_POS.z + 1.3);
      ovKap.rotation.y = -0.6;
      sc.add(ovKap);
      sc.userData.overworldMonsters.kapre = ovKap;

      var ovMana = G.buildMonsterRig('manananggal');
      ovMana.scale.setScalar(0.9);
      ovMana.position.set(45, 6.2, -64);
      ovMana.rotation.y = -Math.PI / 2;
      ovMana.userData.launched = false;
      sc.add(ovMana);
      sc.userData.overworldMonsters.manananggal = ovMana;

      var ovTik = G.buildMonsterRig('tikbalang');
      ovTik.position.set(-38, 0, -49);
      ovTik.rotation.y = 0.6;
      sc.add(ovTik);
      sc.userData.overworldMonsters.tikbalang = ovTik;
    }

    // 11. 3D Stalker Pool (used by Horror Director)
    sc.userData.stalkers = [];
    var stalkerM = new THREE.MeshBasicMaterial({color:0x030305});
    var eyeM = new THREE.MeshBasicMaterial({color:0xff2211});
    for (var ski = 0; ski < 3; ski++) {
      var stG = new THREE.Group();
      var cloakM = new THREE.MeshBasicMaterial({color:0x020204});
      var eyeAmber = new THREE.MeshBasicMaterial({color:0xff4a14});
      stG.add(mk(new THREE.CylinderGeometry(0.12, 0.52, 2.0, 8), cloakM, [0, 1.0, 0]));
      stG.add(mk(new THREE.SphereGeometry(0.3, 8, 8), cloakM, [0, 1.62, 0.12]));
      stG.add(mk(new THREE.SphereGeometry(0.24, 8, 8), cloakM, [0, 1.88, 0.3]));
      [-0.36, 0.36].forEach(function(ax_){
        var arm = mk(new THREE.CylinderGeometry(0.035, 0.055, 1.35, 5), cloakM, [ax_, 1.0, 0.2]);
        arm.rotation.x = -0.18; arm.rotation.z = ax_ < 0 ? 0.12 : -0.12; stG.add(arm);
        for (var cl = -1; cl <= 1; cl++) {
          var claw = mk(new THREE.ConeGeometry(0.012, 0.16, 4), cloakM, [ax_ + cl*0.03, 0.28, 0.3]);
          claw.rotation.x = Math.PI; stG.add(claw);
        }
      });
      stG.add(mk(new THREE.SphereGeometry(0.04, 6, 6), eyeAmber, [-0.09, 1.9, 0.5]));
      stG.add(mk(new THREE.SphereGeometry(0.04, 6, 6), eyeAmber, [0.09, 1.9, 0.5]));
      stG.visible = false;
      sc.add(stG);
      sc.userData.stalkers.push(stG);
    }

    // 12. Sparse Golden Alitaptap (Fireflies)
    var fGeo = new THREE.BufferGeometry(); var fPos = [];
    for (var fi = 0; fi < 14; fi++) {
      fPos.push((Math.random()-0.5)*110, 0.5 + Math.random()*3.5, 22 - Math.random()*165);
    }
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    var fireflies = new THREE.Points(fGeo, new THREE.PointsMaterial({
      color:0xffcc44, size:0.12, transparent:true, opacity:0.22,
      blending:THREE.AdditiveBlending, depthWrite:false
    }));
    sc.add(fireflies); sc.userData.embers = fireflies;

    // 13. Dark Night Baseline & First-Person Held 3D Gasera Rig (Primary Illumination)
    sc.add(new THREE.HemisphereLight(0x0a0e16, 0x020101, G.isMobile ? 0.042 : 0.025));
    var baseMoonInt = G.isMobile ? 0.048 : 0.030;
    var mL = new THREE.DirectionalLight(0x263244, baseMoonInt);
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
    // Stepped brass oil fount + filler cap + burner collar
    lanternHand.add(mk(new THREE.CylinderGeometry(0.055, 0.075, 0.06, 12), brassM, [0, 0, 0]));
    lanternHand.add(mk(new THREE.CylinderGeometry(0.05, 0.058, 0.025, 12), brassM, [0, 0.042, 0]));
    lanternHand.add(mk(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8), brassM, [0.05, 0.03, 0]));
    lanternHand.add(mk(new THREE.CylinderGeometry(0.034, 0.046, 0.022, 10), brassM, [0, 0.062, 0]));
    // Smoked glass chimney + 4 vertical brass guard struts
    lanternHand.add(mk(new THREE.CylinderGeometry(0.038, 0.045, 0.11, 12), glassM, [0, 0.08, 0]));
    for (var gsI = 0; gsI < 4; gsI++) {
      var gsa = gsI*Math.PI/2 + Math.PI/4;
      lanternHand.add(mk(new THREE.CylinderGeometry(0.0035, 0.0035, 0.115, 4), brassM, [Math.cos(gsa)*0.048, 0.085, Math.sin(gsa)*0.048]));
    }
    // Vented top dome + wire bail
    lanternHand.add(mk(new THREE.ConeGeometry(0.06, 0.04, 10), brassM, [0, 0.15, 0]));
    lanternHand.add(mk(new THREE.CylinderGeometry(0.012, 0.016, 0.02, 8), brassM, [0, 0.178, 0]));
    var lBail = mk(new THREE.TorusGeometry(0.052, 0.003, 6, 16, Math.PI), brassM, [0, 0.14, 0]);
    lanternHand.add(lBail);
    // Inner teardrop flame
    var lFlame = mk(new THREE.SphereGeometry(0.014, 8, 8), new THREE.MeshBasicMaterial({color:0xffc24d}), [0, 0.075, 0]);
    lFlame.scale.set(0.8, 1.7, 0.8);
    lanternHand.add(lFlame);
    sc.userData.lanternFlame = lFlame;
    var lHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map:G.glowTex(), color:0xffaa44, transparent:true, opacity:0.55,
      blending:THREE.AdditiveBlending, depthWrite:false
    }));
    lHalo.scale.set(0.35, 0.35, 1); lHalo.position.set(0, 0.08, 0); lanternHand.add(lHalo);
    lanternHand.position.set(0.31, -0.28, -0.48);
    lanternRig.add(lanternHand);

    var lanternPoint = new THREE.PointLight(0xff9d33, G.isMobile ? 2.35 : 1.95, G.isMobile ? 13.5 : 12.0, 1.65);
    lanternPoint.position.set(0.18, -0.1, -0.45);
    lanternRig.add(lanternPoint);

    var lanternSpot = new THREE.SpotLight(0xffc266, G.isMobile ? 3.5 : 2.85, G.isMobile ? 24 : 21, G.isMobile ? Math.PI/2.35 : Math.PI/2.75, 0.86, 1.45);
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
    sc.background = new THREE.Color(0x030203);
    sc.fog = new THREE.FogExp2(0x030203, 0.068);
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

    // Ceiling rafters, ritual floor circle, barred wooden window shutters
    var rafterM = new THREE.MeshStandardMaterial({color:0x1a0f08, roughness:0.9});
    [-3, 0, 3].forEach(function(rz){ sc.add(mk(new THREE.BoxGeometry(10, 0.3, 0.3), rafterM, [0, 5.75, rz])); });
    sc.add(mk(new THREE.RingGeometry(1.85, 2.0, 48), new THREE.MeshBasicMaterial({color:0x4a1010, transparent:true, opacity:0.5, side:THREE.DoubleSide}), [0, 0.02, 0], [-Math.PI/2, 0, 0]));
    [-2.6, 2.6].forEach(function(sx_){
      sc.add(mk(new THREE.BoxGeometry(1.5, 2.0, 0.06), postM, [sx_, 3.2, -4.92]));
      for (var sl = -0.8; sl <= 0.8; sl += 0.27) sc.add(mk(new THREE.BoxGeometry(1.4, 0.05, 0.08), rafterM, [sx_, 3.2 + sl, -4.88]));
    });

    var monsterMount = new THREE.Group();
    monsterMount.position.set(0, 0, -1.85);
    sc.add(monsterMount);
    sc.userData.monsterMount = monsterMount;

    var rimSpot = new THREE.SpotLight(0xffcc88, 1.4, 10, Math.PI / 3, 0.65);
    rimSpot.position.set(0.4, 3.6, 0.4);
    var rimTarget = new THREE.Object3D(); rimTarget.position.set(0, 1.5, -1.85);
    sc.add(rimTarget); rimSpot.target = rimTarget;
    sc.add(rimSpot);
    sc.userData.rimLight = rimSpot;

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
    // Traditional wooden rehas counter grille with center serving window + hanging garlic braids
    var rehasM = new THREE.MeshStandardMaterial({color:0x2a1a0e, roughness:0.8});
    for (var rbx = -2.0; rbx <= 2.01; rbx += 0.4) {
      if (Math.abs(rbx) < 0.35) continue; // center serving window frames Aling Nena cleanly
      sc.add(mk(new THREE.BoxGeometry(0.05, 1.2, 0.05), rehasM, [rbx, 1.5, 0.36]));
    }
    sc.add(mk(new THREE.BoxGeometry(4.2, 0.06, 0.06), rehasM, [0, 2.1, 0.36]));
    var garlicM = new THREE.MeshStandardMaterial({color:0xd8d0b0, roughness:0.9});
    [-1.4, 1.4].forEach(function(gx_){
      sc.add(mk(new THREE.CylinderGeometry(0.01, 0.01, 0.9, 4), rehasM, [gx_, 3.55, -3.3]));
      for (var gk = 0; gk < 5; gk++) sc.add(mk(new THREE.SphereGeometry(0.07, 6, 6), garlicM, [gx_ + (gk%2?0.04:-0.04), 3.2 - gk*0.0 + gk*0.0 - gk*0.04, -3.3]));
    });

    if (G.buildAlingNenaRig) {
      var nenaRig = G.buildAlingNenaRig();
      nenaRig.position.set(0, 0, -0.62);
      sc.add(nenaRig);
      sc.userData.nenaRig = nenaRig;
    }
    var nenaKey = new THREE.PointLight(0xffcc77, 1.0, 5.5);
    nenaKey.position.set(0, 2.2, 1.0);
    sc.add(nenaKey);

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
  function mkLimb(parent, mat, x1, y1, z1, x2, y2, z2, r1, r2, seg) {
    var a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
    var d = b.clone().sub(a), len = Math.max(d.length(), 0.0001);
    var m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, seg || 5), mat);
    m.position.copy(a.clone().add(b).multiplyScalar(0.5));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    parent.add(m);
    return m;
  }
})();
