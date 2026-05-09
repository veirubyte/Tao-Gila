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
      // Pseudo-noise function for trail edge irregularity
      function noise1D(t) {
        return Math.sin(t*2.1)*0.4 + Math.sin(t*5.7)*0.3 + Math.sin(t*11.3)*0.2 + Math.sin(t*23.1)*0.1;
      }
      
      gCtx.lineCap = 'round';
      gCtx.lineJoin = 'round';
      
      // Draw irregular trail edges — multiple offset passes
      for (var pass = 0; pass < 3; pass++) {
        var widths = [85, 50, 20];
        var colors = ['rgba(12, 10, 7, 0.5)', 'rgba(16, 13, 9, 0.7)', 'rgba(20, 16, 11, 0.6)'];
        var noiseScale = [15, 8, 3];
        gCtx.strokeStyle = colors[pass];
        gCtx.lineWidth = widths[pass];
        gCtx.beginPath();
        var p0 = wToC(G.TRAIL_POINTS[0].x, G.TRAIL_POINTS[0].z);
        gCtx.moveTo(p0.cx, p0.cy);
        for (var i = 1; i < G.TRAIL_POINTS.length; i++) {
          var pi = wToC(G.TRAIL_POINTS[i].x, G.TRAIL_POINTS[i].z);
          // Add noise offsets to each point
          var nx = noise1D(i * 3.7 + pass) * noiseScale[pass];
          var ny = noise1D(i * 2.3 + pass * 5) * noiseScale[pass];
          gCtx.lineTo(pi.cx + nx, pi.cy + ny);
        }
        gCtx.stroke();
      }
      
      // Dirt patches along trail edges
      for (var dp = 0; dp < 40; dp++) {
        var segIdx = Math.floor(Math.random() * (G.TRAIL_POINTS.length - 1));
        var t = Math.random();
        var ax = G.TRAIL_POINTS[segIdx].x, az = G.TRAIL_POINTS[segIdx].z;
        var bx = G.TRAIL_POINTS[segIdx+1].x, bz = G.TRAIL_POINTS[segIdx+1].z;
        var px = ax + (bx - ax) * t + (Math.random() - 0.5) * 8;
        var pz = az + (bz - az) * t + (Math.random() - 0.5) * 8;
        var cp = wToC(px, pz);
        var dirtR = 5 + Math.random() * 15;
        gCtx.fillStyle = 'rgba(' + (10 + Math.floor(Math.random()*8)) + ',' + (8 + Math.floor(Math.random()*6)) + ',' + (5 + Math.floor(Math.random()*4)) + ',0.4)';
        gCtx.beginPath();
        // Irregular blob shape
        for (var a = 0; a < Math.PI * 2; a += 0.3) {
          var r = dirtR * (0.7 + noise1D(a * 5 + dp) * 0.5);
          var bx2 = cp.cx + Math.cos(a) * r;
          var by2 = cp.cy + Math.sin(a) * r;
          if (a === 0) gCtx.moveTo(bx2, by2);
          else gCtx.lineTo(bx2, by2);
        }
        gCtx.closePath();
        gCtx.fill();
      }
      
      // Puddle stains on canvas (dark wet spots)
      for (var pu = 0; pu < 15; pu++) {
        var segIdx2 = Math.floor(Math.random() * (G.TRAIL_POINTS.length - 1));
        var t2 = Math.random();
        var a2x = G.TRAIL_POINTS[segIdx2].x, a2z = G.TRAIL_POINTS[segIdx2].z;
        var b2x = G.TRAIL_POINTS[segIdx2+1].x, b2z = G.TRAIL_POINTS[segIdx2+1].z;
        var ppx = a2x + (b2x - a2x) * t2 + (Math.random() - 0.5) * 4;
        var ppz = a2z + (b2z - a2z) * t2 + (Math.random() - 0.5) * 4;
        var cpp = wToC(ppx, ppz);
        var pudRx = 8 + Math.random() * 18;
        var pudRy = 5 + Math.random() * 10;
        gCtx.fillStyle = 'rgba(5, 8, 12, 0.5)';
        gCtx.beginPath();
        gCtx.ellipse(cpp.cx, cpp.cy, pudRx, pudRy, Math.random() * Math.PI, 0, Math.PI * 2);
        gCtx.fill();
        // Subtle highlight rim
        gCtx.strokeStyle = 'rgba(20, 25, 35, 0.3)';
        gCtx.lineWidth = 1;
        gCtx.stroke();
      }
    }
    var gTex = new THREE.CanvasTexture(gCanvas);
    gTex.wrapS = THREE.ClampToEdgeWrapping; gTex.wrapT = THREE.ClampToEdgeWrapping;
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 260),
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 1.0 })
    );
    ground.rotation.x = -Math.PI/2; ground.position.set(0, 0, -80); ground.receiveShadow = true; sc.add(ground);

    // 3D Puddle meshes along trail
    if (G.TRAIL_POINTS) {
      var pudM = new THREE.MeshStandardMaterial({color:0x060a10, metalness:0.85, roughness:0.15, transparent:true, opacity:0.7});
      for (var pi3 = 0; pi3 < 10; pi3++) {
        var sIdx = Math.floor(Math.random() * (G.TRAIL_POINTS.length - 1));
        var tt = Math.random();
        var ptA = G.TRAIL_POINTS[sIdx], ptB = G.TRAIL_POINTS[sIdx + 1];
        var pudX = ptA.x + (ptB.x - ptA.x) * tt + (Math.random() - 0.5) * 3;
        var pudZ = ptA.z + (ptB.z - ptA.z) * tt + (Math.random() - 0.5) * 3;
        if (tooCloseToBuilding(pudX, pudZ, 5)) continue;
        var pudGeo = new THREE.CircleGeometry(0.3 + Math.random() * 0.6, 12);
        pudGeo.scale(1.0, 0.6 + Math.random() * 0.4, 1.0);
        var pudMesh = new THREE.Mesh(pudGeo, pudM);
        pudMesh.rotation.x = -Math.PI / 2;
        pudMesh.position.set(pudX, 0.005, pudZ);
        pudMesh.rotation.z = Math.random() * Math.PI;
        sc.add(pudMesh);
      }
    }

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
    // Helper: distance from point to nearest trail segment
    function distToTrail(px, pz) {
      if (!G.TRAIL_POINTS) return 999;
      var minD = 999;
      for (var i = 0; i < G.TRAIL_POINTS.length; i++) {
        var t = G.TRAIL_POINTS[i];
        var d = Math.sqrt((px-t.x)*(px-t.x) + (pz-t.z)*(pz-t.z));
        if (d < minD) minD = d;
      }
      return minD;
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

      // Hybrid Walls (Concrete bottom for store/mansion)
      var wallH = h - stiltH;
      var wy = stiltH + wallH/2;
      var useConcrete = (b.type === 'store' || b.id === 'mansion');
      var concreteM = new THREE.MeshStandardMaterial({color:0x3a3530, roughness:1.0, bumpMap:wt(128,128,'3a3530'), bumpScale:0.2});
      
      if(useConcrete) {
        var cH = wallH/2;
        g.add(mk(new THREE.BoxGeometry(b.w, cH, 0.1), concreteM, [0, stiltH + cH/2, b.d/2]));
        g.add(mk(new THREE.BoxGeometry(b.w, cH, 0.1), concreteM, [0, stiltH + cH/2, -b.d/2]));
        g.add(mk(new THREE.BoxGeometry(0.1, cH, b.d), concreteM, [-b.w/2, stiltH + cH/2, 0]));
        g.add(mk(new THREE.BoxGeometry(0.1, cH, b.d), concreteM, [b.w/2, stiltH + cH/2, 0]));
        
        g.add(mk(new THREE.BoxGeometry(b.w, cH, 0.1), wallM, [0, wy + cH/2, b.d/2]));
        g.add(mk(new THREE.BoxGeometry(b.w, cH, 0.1), wallM, [0, wy + cH/2, -b.d/2]));
        g.add(mk(new THREE.BoxGeometry(0.1, cH, b.d), wallM, [-b.w/2, wy + cH/2, 0]));
        g.add(mk(new THREE.BoxGeometry(0.1, cH, b.d), wallM, [b.w/2, wy + cH/2, 0]));
      } else {
        g.add(mk(new THREE.BoxGeometry(b.w, wallH, 0.1), wallM, [0, wy, b.d/2])); // Front
        g.add(mk(new THREE.BoxGeometry(b.w, wallH, 0.1), wallM, [0, wy, -b.d/2])); // Back
        g.add(mk(new THREE.BoxGeometry(0.1, wallH, b.d), wallM, [-b.w/2, wy, 0])); // Left
        g.add(mk(new THREE.BoxGeometry(0.1, wallH, b.d), wallM, [b.w/2, wy, 0])); // Right
      }

      // Silong Clutter
      if(!useConcrete) {
        var silongG = new THREE.Group();
        // Firewood stack
        var fwM = new THREE.MeshStandardMaterial({color:0x22150d, roughness:0.9});
        for(var fx=0; fx<4; fx++) {
          for(var fy=0; fy<3; fy++) {
            if(Math.random()>0.3) {
              var log = mk(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 5), fwM, [fx*0.15 - 0.3, fy*0.12 + 0.06, 0]);
              log.rotation.x = Math.PI/2;
              log.rotation.y = (Math.random()-0.5)*0.1;
              silongG.add(log);
            }
          }
        }
        silongG.position.set(-b.w/4, 0, 0);
        // Old crate
        var crateM = new THREE.MeshStandardMaterial({color:0x3a2518, roughness:0.9});
        silongG.add(mk(new THREE.BoxGeometry(0.6, 0.5, 0.6), crateM, [b.w/2, 0.25, 0]));
        g.add(silongG);
      }
      
      // Porch roof supports
      g.add(mk(new THREE.CylinderGeometry(0.05,0.05,wallH,5), woodM, [-b.w/2 + 0.2, wy, b.d/2 + pD - 0.2]));
      g.add(mk(new THREE.CylinderGeometry(0.05,0.05,wallH,5), woodM, [b.w/2 - 0.2, wy, b.d/2 + pD - 0.2]));

      // Roof (Corrugated Yero style)
      var yeroM = new THREE.MeshStandardMaterial({color:0x4a2511, roughness:0.8, metalness:0.3, bumpMap:wt(128,128,'4a2511'), bumpScale:0.1});
      var r1 = new THREE.Mesh(new THREE.PlaneGeometry(b.w + 1.8, b.d/1.3 + pD), yeroM);
      r1.position.set(0, h + (b.d/4), b.d/4 + pD/2); r1.rotation.x = -Math.PI/2 + 0.5; g.add(r1);
      var r2 = new THREE.Mesh(new THREE.PlaneGeometry(b.w + 1.8, b.d/1.3), yeroM);
      r2.position.set(0, h + (b.d/4), -b.d/4); r2.rotation.x = -Math.PI/2 - 0.5; g.add(r2);
      
      // Gable ends (triangles)
      var shape = new THREE.Shape(); shape.moveTo(-b.w/2,0); shape.lineTo(0, b.d/2.2); shape.lineTo(b.w/2,0); shape.lineTo(-b.w/2,0);
      var gableG = new THREE.ShapeGeometry(shape);
      var gableFront = new THREE.Mesh(gableG, wallM); gableFront.position.set(0, h, b.d/2); g.add(gableFront);
      var gableBack = new THREE.Mesh(gableG, wallM); gableBack.position.set(0, h, -b.d/2); gableBack.rotation.y = Math.PI; g.add(gableBack);

      // Windows (Jalousie slats, broken/missing)
      var win = new THREE.Group();
      win.position.set(0, wy+0.2, b.d/2+0.06);
      var slatM = new THREE.MeshStandardMaterial({color:0x1a2a3a, transparent:true, opacity:0.6, roughness:0.2});
      for(var sy=-0.35; sy<=0.35; sy+=0.15){
        if(Math.random()>0.2) { // Some slats missing
          var slat = mk(new THREE.PlaneGeometry(b.w*0.45, 0.12), slatM, [0, sy, 0]);
          slat.rotation.x = -0.2; // tilted jalousie
          win.add(slat);
        }
      }
      var frM = new THREE.MeshBasicMaterial({color:0x0a0604});
      win.add(mk(new THREE.PlaneGeometry(0.06, 0.8), frM, [-b.w*0.25, 0, 0]));
      win.add(mk(new THREE.PlaneGeometry(0.06, 0.8), frM, [b.w*0.25, 0, 0]));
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
      // Interior blocking wall (prevents seeing into empty building)
      g.add(mk(new THREE.PlaneGeometry(b.w, h), new THREE.MeshStandardMaterial({color:0x030201, side:THREE.DoubleSide}), [0, h/2, b.d/2 - 0.3]));
      // Interior floor (dark)
      g.add(mk(new THREE.PlaneGeometry(b.w, b.d), new THREE.MeshStandardMaterial({color:0x030201}), [0, stiltH + 0.05, 0], [-Math.PI/2, 0, 0]));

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
        if(parts.win) {
          parts.win.children.forEach(function(c){
            if(c.material && c.material.emissive) c.material.emissive.setHex(wCol);
          });
        }
      }
      
      if(b.type==='store'){
        var sGlow=new THREE.PointLight(0xffaa55,1.0,8); sGlow.position.set(0, parts.wy, b.d/2+1.0); g.add(sGlow);
        // Wide open front window for counter
        g.add(mk(new THREE.BoxGeometry(b.w*0.8, 0.8, 0.8), new THREE.MeshStandardMaterial({color:0x332211}), [0, parts.wy-0.2, b.d/2+0.2]));
        // Bottles on counter
        var botM = new THREE.MeshStandardMaterial({color:0x112211, transparent:true, opacity:0.7, roughness:0.2});
        for(var i=0; i<3; i++) {
          g.add(mk(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6), botM, [-0.5 + i*0.15, parts.wy + 0.3, b.d/2+0.2]));
        }
        // Remove standard window
        if(parts.win) g.remove(parts.win);
        // Awning (corrugated metal)
        var awn=new THREE.Mesh(new THREE.PlaneGeometry(b.w+0.8, 1.5),new THREE.MeshStandardMaterial({color:0x4a2511, roughness:0.8, metalness:0.3, bumpMap:wt(128,128,'4a2511'), bumpScale:0.1, side:THREE.DoubleSide}));
        awn.position.set(0, h-0.2, b.d/2+0.8); awn.rotation.x=-0.4; g.add(awn);
        // Hanging Chichirya
        var chiColors = [0xaa4422, 0xddaa22, 0x4466aa];
        for(var cx=-1.5; cx<=1.5; cx+=0.4) {
          var chiM = new THREE.MeshBasicMaterial({color:chiColors[Math.floor(Math.random()*chiColors.length)], side:THREE.DoubleSide});
          var chi = mk(new THREE.PlaneGeometry(0.15, 0.25), chiM, [cx, h-0.6, b.d/2+1.2]);
          chi.rotation.y = (Math.random()-0.5)*0.5;
          g.add(chi);
        }
        // Wooden Bench outside
        var benchG = new THREE.Group();
        var benchM = new THREE.MeshStandardMaterial({color:0x2a1a0a, roughness:0.9});
        benchG.add(mk(new THREE.BoxGeometry(1.5, 0.05, 0.4), benchM, [0, 0.4, 0])); // Seat
        benchG.add(mk(new THREE.BoxGeometry(0.05, 0.4, 0.35), benchM, [-0.6, 0.2, 0])); // Legs
        benchG.add(mk(new THREE.BoxGeometry(0.05, 0.4, 0.35), benchM, [0.6, 0.2, 0]));
        benchG.position.set(1.5, 0, b.d/2 + 1.5);
        benchG.rotation.y = 0.2;
        g.add(benchG);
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

    // Wooden Poles & Power Lines
    var pM=new THREE.MeshStandardMaterial({color:0x151008, roughness:1.0, bumpMap:wt(128,128,'151008'), bumpScale:0.05});
    var polePositions = [];
    for(var i=0;i<12;i++){ 
      var pG = new THREE.Group();
      var pole = mk(new THREE.CylinderGeometry(0.1,0.15, 6, 6), pM, [0,3,0]);
      pole.rotation.x = (Math.random()-0.5)*0.1;
      pole.rotation.z = (Math.random()-0.5)*0.1;
      pG.add(pole);
      if(Math.random()>0.3) pG.add(mk(new THREE.BoxGeometry(2.0, 0.1, 0.1), pM, [0, 5, 0])); // Crossbar
      if(i%3===0){
        var ll=new THREE.PointLight(0xff7722,0.6,12); ll.position.set(0.5,4.8,0); pG.add(ll);
        pG.add(mk(new THREE.SphereGeometry(0.1,8,8),new THREE.MeshBasicMaterial({color:0xffaa55}),[0.5,4.9,0]));
      }
      var px = (i%2===0?5:-5);
      var pz = -5-i*14;
      pG.position.set(px, 0, pz);
      sc.add(pG);
      polePositions.push({x: px, y: 5.1, z: pz}); // Attach point for wires
    }
    
    // Power Lines (drooping cables)
    var wireM = new THREE.MeshBasicMaterial({color:0x050403});
    for(var i=0; i<polePositions.length-1; i++) {
      var p1 = polePositions[i], p2 = polePositions[i+1];
      var dist = Math.sqrt((p2.x-p1.x)**2 + (p2.z-p1.z)**2);
      
      // Calculate drooping curve using multiple segments
      var curveP = [];
      for(var c=0; c<=10; c++){
        var t = c/10;
        var cx = p1.x + (p2.x-p1.x)*t;
        var cz = p1.z + (p2.z-p1.z)*t;
        // Parabolic droop
        var droop = Math.sin(t * Math.PI) * 1.5;
        var cy = p1.y + (p2.y-p1.y)*t - droop;
        curveP.push(new THREE.Vector3(cx,cy,cz));
      }
      var curvePath = new THREE.CatmullRomCurve3(curveP);
      var tubeG = new THREE.TubeGeometry(curvePath, 10, 0.02, 4, false);
      sc.add(new THREE.Mesh(tubeG, wireM));
      
      // Double wire occasionally
      if(Math.random()>0.5) {
        var droop2 = Math.sin(0.5 * Math.PI) * 2.0;
        var tubeG2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(p1.x, p1.y-0.2, p1.z),
          new THREE.Vector3(p1.x+(p2.x-p1.x)*0.5, p1.y-droop2, p1.z+(p2.z-p1.z)*0.5),
          new THREE.Vector3(p2.x, p2.y-0.2, p2.z)
        ]), 10, 0.015, 4, false);
        sc.add(new THREE.Mesh(tubeG2, wireM));
      }
    }

    // Rocks — clustered along trail edges with larger boulders at trail bends
    for(var i=0;i<16;i++){
      var s, rx, rz;
      if (i < 100) {
        // Most rocks cluster near the trail
        var segIdx = Math.floor(Math.random() * (G.TRAIL_POINTS.length - 1));
        var tt = Math.random();
        var ptA = G.TRAIL_POINTS[segIdx], ptB = G.TRAIL_POINTS[segIdx + 1];
        rx = ptA.x + (ptB.x - ptA.x) * tt + (Math.random() - 0.5) * 10;
        rz = ptA.z + (ptB.z - ptA.z) * tt + (Math.random() - 0.5) * 10;
        s = 0.1 + Math.random() * 0.2;
      } else {
        // Some scattered far from trail
        rx = (Math.random()-0.5)*40;
        rz = 10 - Math.random()*180;
        s = 0.15 + Math.random() * 0.25;
      }
      if (tooCloseToBuilding(rx, rz, 5)) continue;
      // Larger boulders at trail bends (near trail points directly)
      var dtt = distToTrail(rx, rz);
      if (dtt < 3 && Math.random() > 0.7) s = 0.4 + Math.random() * 0.6;
      
      // Grey or dark brown stones
      var rockColor = Math.random() > 0.5 ? 
        0x3a3a3a + Math.floor(Math.random() * 0x222222) : // Grey
        0x3a2e24 + Math.floor(Math.random() * 0x111111);  // Brown
      var rockM2 = new THREE.MeshStandardMaterial({color:rockColor, roughness:0.9});
      var rockGeo = new THREE.DodecahedronGeometry(s, 1);
      var posArray = rockGeo.attributes.position.array;
      for(var j=0; j<posArray.length; j+=3) {
        posArray[j] += (Math.random()-0.5)*s*0.35;
        posArray[j+1] += (Math.random()-0.5)*s*0.3;
        posArray[j+2] += (Math.random()-0.5)*s*0.35;
      }
      var rock = mk(rockGeo, rockM2, [rx, s*0.3, rz]);
      rock.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, 0);
      sc.add(rock);
    }

    // Road debris — small visible rocks directly on the trail
    for(var rd=0;rd<40;rd++){
      var rSegIdx = Math.floor(Math.random() * (G.TRAIL_POINTS.length - 1));
      var rtt = Math.random();
      var rptA = G.TRAIL_POINTS[rSegIdx], rptB = G.TRAIL_POINTS[rSegIdx + 1];
      var rdx = rptA.x + (rptB.x - rptA.x) * rtt + (Math.random() - 0.5) * 3;
      var rdz = rptA.z + (rptB.z - rptA.z) * rtt + (Math.random() - 0.5) * 3;
      if (tooCloseToBuilding(rdx, rdz, 4)) continue;
      var rds = 0.05 + Math.random() * 0.1;
      var rdColor = Math.random() > 0.5 ? 0x404040 : 0x3d3126;
      var rdMat = new THREE.MeshStandardMaterial({color:rdColor, roughness:0.9});
      var rdGeo = new THREE.DodecahedronGeometry(rds, 0);
      var rdRock = mk(rdGeo, rdMat, [rdx, rds*0.4, rdz]);
      rdRock.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, 0);
      sc.add(rdRock);
    }

    function spawnExactly(count, spawnFunc) {
      var spawned = 0;
      var attempts = 0;
      while(spawned < count && attempts < 200) {
        attempts++;
        var tx = (Math.random()>0.5 ? 1 : -1) * (5 + Math.random()*25);
        var tz = 10 - Math.random() * 180;
        if (tooCloseToBuilding(tx, tz, 3) || tooCloseToTrail(tx, tz, 5)) continue;
        spawnFunc(tx, tz);
        spawned++;
      }
    }

    // Sampayan (Clotheslines with hanging faded clothes)
    var clothColors = [0x554444, 0x3a4a5a, 0x6a5a4a, 0x4a4a4a, 0x221111];
    var lineM = new THREE.MeshBasicMaterial({color:0x111111});
    for(var i=0; i<6; i++) {
      var bldgData = sc.userData.bldgDoors[Math.floor(Math.random() * sc.userData.bldgDoors.length)];
      var fb = bldgData.data;
      var grp = bldgData.grp;
      
      // Local coordinate placement (side or back of house)
      var localX = (Math.random()>0.5 ? 1 : -1) * (fb.w/2 + 2 + Math.random()*1);
      var localZ = (Math.random()-0.5) * fb.d - 1.0; // slightly biased to the back
      
      var sampG = new THREE.Group();
      // Poles
      sampG.add(mk(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 4), pM, [-2, 1.25, 0]));
      sampG.add(mk(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 4), pM, [2, 1.25, 0]));
      // Line
      sampG.add(mk(new THREE.CylinderGeometry(0.01, 0.01, 4, 3), lineM, [0, 2.4, 0], [0, 0, Math.PI/2]));
      
      // Clothes
      var numCl = 2 + Math.floor(Math.random()*3);
      for(var cl=0; cl<numCl; cl++) {
        var clM = new THREE.MeshStandardMaterial({color:clothColors[Math.floor(Math.random()*clothColors.length)], roughness:1.0, side:THREE.DoubleSide});
        var cloth = mk(new THREE.PlaneGeometry(0.4+Math.random()*0.3, 0.6+Math.random()*0.5), clM, [-1.5 + cl*0.8 + Math.random()*0.3, 1.9, 0]);
        // Slight wind flutter rotation
        cloth.rotation.x = (Math.random()-0.5)*0.3;
        sampG.add(cloth);
      }
      
      sampG.position.set(localX, 0, localZ);
      sampG.rotation.y = Math.random() * Math.PI; // Random local rotation
      grp.add(sampG);
    }

    // Water Drums (Tambol) near houses
    var drumColors = [0x1a2a3a, 0x4a2a1a, 0x222222]; // Faded blue, rust, dark grey
    for(var i=0; i<8; i++) {
      var bldgData = sc.userData.bldgDoors[Math.floor(Math.random() * sc.userData.bldgDoors.length)];
      var fb = bldgData.data;
      var grp = bldgData.grp;
      
      // Place in local coordinates to properly avoid stairs and account for rotation
      // Side of the house: x = +/- (b.w/2 + 0.6), z = random along depth
      var localX = (Math.random()>0.5 ? 1 : -1) * (fb.w/2 + 0.6 + Math.random()*0.4);
      var localZ = (Math.random()-0.5) * fb.d;
      
      var drumM = new THREE.MeshStandardMaterial({color:drumColors[Math.floor(Math.random()*drumColors.length)], roughness:0.7, metalness:0.4});
      var drum = new THREE.Group();
      drum.add(mk(new THREE.CylinderGeometry(0.4, 0.4, 1.2, 12), drumM, [0, 0.6, 0]));
      drum.add(mk(new THREE.TorusGeometry(0.4, 0.03, 4, 12), drumM, [0, 0.3, 0], [Math.PI/2, 0, 0]));
      drum.add(mk(new THREE.TorusGeometry(0.4, 0.03, 4, 12), drumM, [0, 0.9, 0], [Math.PI/2, 0, 0]));
      drum.position.set(localX, 0, localZ);
      // Sometimes tilted
      if(Math.random()>0.7) {
        drum.rotation.z = Math.PI/2;
        drum.position.y = 0.4;
      }
      grp.add(drum);
    }

    // Scattered Old Tires & Cinder Blocks
    var tireM = new THREE.MeshStandardMaterial({color:0x0d0d0d, roughness:0.9});
    var cinderM = new THREE.MeshStandardMaterial({color:0x4a4540, roughness:1.0, bumpMap:wt(128,128,'4a4540'), bumpScale:0.1});
    spawnExactly(15, function(tx, tz){
      if(Math.random() > 0.5) {
        // Tire
        var tire = mk(new THREE.TorusGeometry(0.35, 0.12, 8, 16), tireM, [tx, 0.1, tz]);
        if(Math.random() > 0.5) {
          tire.rotation.x = Math.PI/2; // flat
          tire.position.y = 0.12;
        } else {
          tire.rotation.y = Math.random()*Math.PI; // standing but sunk
        }
        sc.add(tire);
      } else {
        // Cinder block pile
        var pile = new THREE.Group();
        for(var ci=0; ci<3; ci++) {
          var block = mk(new THREE.BoxGeometry(0.4, 0.2, 0.2), cinderM, [(Math.random()-0.5)*0.2, 0.1+ci*0.2, (Math.random()-0.5)*0.2]);
          block.rotation.y = (Math.random()-0.5)*0.5;
          pile.add(block);
        }
        pile.position.set(tx, 0, tz);
        sc.add(pile);
      }
    });

    // Overturned Kariton (Wooden Pushcart)
    (function(){
      var segIdx = Math.floor(G.TRAIL_POINTS.length * 0.5);
      var pt = G.TRAIL_POINTS[segIdx];
      var cx = pt.x + (pt.x > 0 ? -4 : 4);
      var cz = pt.z;
      if(!tooCloseToBuilding(cx, cz, 4)){
        var karG = new THREE.Group();
        var kM = new THREE.MeshStandardMaterial({color:0x22110a, roughness:0.95});
        // Body
        karG.add(mk(new THREE.BoxGeometry(1.6, 0.1, 1.2), kM, [0, 0.4, 0]));
        // Sides
        karG.add(mk(new THREE.BoxGeometry(1.6, 0.4, 0.05), kM, [0, 0.6, 0.6]));
        karG.add(mk(new THREE.BoxGeometry(1.6, 0.4, 0.05), kM, [0, 0.6, -0.6]));
        karG.add(mk(new THREE.BoxGeometry(0.05, 0.4, 1.2), kM, [-0.8, 0.6, 0]));
        // Handles
        karG.add(mk(new THREE.BoxGeometry(0.6, 0.05, 0.05), kM, [1.1, 0.4, 0.5]));
        karG.add(mk(new THREE.BoxGeometry(0.6, 0.05, 0.05), kM, [1.1, 0.4, -0.5]));
        // Wheels
        var kwM = new THREE.MeshStandardMaterial({color:0x111111, roughness:0.9});
        karG.add(mk(new THREE.TorusGeometry(0.25, 0.05, 6, 12), kwM, [0, 0.25, 0.65], [Math.PI/2, 0, 0]));
        karG.add(mk(new THREE.TorusGeometry(0.25, 0.05, 6, 12), kwM, [0, 0.25, -0.65], [Math.PI/2, 0, 0]));
        
        karG.position.set(cx, 0, cz);
        karG.rotation.y = Math.random() * Math.PI;
        karG.rotation.z = 0.5; // Overturned
        sc.add(karG);
      }
    })();
    
    // Trashcans (exactly 4, near road)
    var tcanM = new THREE.MeshStandardMaterial({color:0x333333, roughness:0.7, metalness:0.3});
    var tcans = [];
    for(var i=0; i<4; i++){
      var segIdx = Math.floor(Math.random() * (G.TRAIL_POINTS.length - 1));
      var tt = Math.random();
      var ptA = G.TRAIL_POINTS[segIdx], ptB = G.TRAIL_POINTS[segIdx + 1];
      var tx = ptA.x + (ptB.x - ptA.x) * tt + (Math.random() > 0.5 ? 1 : -1) * (2.5 + Math.random() * 1.5);
      var tz = ptA.z + (ptB.z - ptA.z) * tt + (Math.random() - 0.5) * 2;
      
      var tcan = new THREE.Group();
      tcan.add(mk(new THREE.CylinderGeometry(0.3, 0.25, 0.8, 8), tcanM, [0, 0.4, 0]));
      tcan.add(mk(new THREE.TorusGeometry(0.32, 0.03, 4, 8), tcanM, [0, 0.8, 0], [Math.PI/2, 0, 0]));
      tcan.position.set(tx, 0, tz);
      sc.add(tcan);
      tcans.push({x: tx, z: tz});
    }

    // Full Trashbags (exactly 2, near trashcans)
    var tbagM = new THREE.MeshStandardMaterial({color:0x080808, roughness:0.9});
    for(var i=0; i<2; i++){
      var parentCan = tcans[i % tcans.length];
      var tx = parentCan.x + (Math.random() > 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.5);
      var tz = parentCan.z + (Math.random() > 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.5);
      
      var tbag = new THREE.Group();
      tbag.add(mk(new THREE.SphereGeometry(0.4, 6, 6), tbagM, [0, 0.3, 0]));
      tbag.add(mk(new THREE.ConeGeometry(0.15, 0.2, 4), tbagM, [0, 0.7, 0]));
      tbag.position.set(tx, 0, tz);
      tbag.rotation.y = Math.random() * Math.PI;
      sc.add(tbag);
    }

    // Trees (tall trunks, bare without foliage)
    var trM=new THREE.MeshStandardMaterial({color:0x0a0705,roughness:1});
    function spawnTree(tx, tz) {
      var th = 8 + Math.random() * 12;
      var tree = new THREE.Group();
      tree.add(mk(new THREE.CylinderGeometry(0.3,0.7,th,5),trM,[0,th/2,0]));
      // Foliage clusters ("bushes" on trees) removed
      tree.position.set(tx, 0, tz);
      tree.rotation.y = Math.random()*Math.PI;
      sc.add(tree);
    }
    
    // Cluster beside buildings (but not overlapping)
    G.BLDGS.forEach(function(b) {
      if(Math.random() > 0.5) { // Only half the buildings get a tree
        var tx = b.x + (Math.random()>0.5?1:-1) * (b.w/2 + 3 + Math.random()*5);
        var tz = b.z + (Math.random()-0.5)*8;
        if (!tooCloseToBuilding(tx, tz, 5) && !tooCloseToTrail(tx, tz, 8)) {
          spawnTree(tx, tz);
        }
      }
    });
    // Add random edge trees (further from center, avoiding buildings)
    for(var i=0;i<15;i++){
      var tx = (Math.random()>0.5 ? 1 : -1) * (12 + Math.random() * 15);
      var tz = 10 - Math.random() * 180;
      if (tooCloseToBuilding(tx, tz, 8)) continue;
      if (tooCloseToTrail(tx, tz, 8)) continue;
      spawnTree(tx, tz);
    }

    // Scattered trash left and right
    var trashColors = [0xdddddd, 0xaaaaaa, 0x99aabb, 0xd0c0a0];
    spawnExactly(25, function(tx, tz){
      var tcol = trashColors[Math.floor(Math.random()*trashColors.length)];
      var trashMat = new THREE.MeshStandardMaterial({color:tcol, roughness:1, side:THREE.DoubleSide});
      var ts = 0.1 + Math.random()*0.15;
      var trash = new THREE.Mesh(new THREE.PlaneGeometry(ts, ts*(1+Math.random())), trashMat);
      trash.position.set(tx, 0.01, tz);
      trash.rotation.x = -Math.PI/2 + (Math.random()-0.5)*0.1;
      trash.rotation.z = Math.random()*Math.PI*2;
      sc.add(trash);
    });

    // Fallen branches scattered on the ground
    var branchM = new THREE.MeshStandardMaterial({color:0x120c06, roughness:1.0});
    for(var bi=0; bi<40; bi++){
      var bSegIdx = Math.floor(Math.random() * (G.TRAIL_POINTS.length - 1));
      var btt = Math.random();
      var bptA = G.TRAIL_POINTS[bSegIdx], bptB = G.TRAIL_POINTS[bSegIdx + 1];
      var bx2 = bptA.x + (bptB.x - bptA.x) * btt + (Math.random() - 0.5) * 12;
      var bz2 = bptA.z + (bptB.z - bptA.z) * btt + (Math.random() - 0.5) * 12;
      if (tooCloseToBuilding(bx2, bz2, 4)) continue;
      var bLen = 0.4 + Math.random() * 1.2;
      var bThick = 0.02 + Math.random() * 0.04;
      var branch = new THREE.Group();
      // Main stick
      branch.add(mk(new THREE.CylinderGeometry(bThick, bThick*0.6, bLen, 4), branchM, [0, bThick, 0]));
      // Fork / offshoot on some
      if(Math.random() > 0.5) {
        var forkLen = bLen * 0.4;
        var fork = mk(new THREE.CylinderGeometry(bThick*0.5, bThick*0.3, forkLen, 3), branchM, [bLen*0.2, bThick+0.02, 0]);
        fork.rotation.z = 0.4 + Math.random()*0.6;
        branch.add(fork);
      }
      branch.position.set(bx2, 0, bz2);
      branch.rotation.y = Math.random() * Math.PI * 2;
      branch.rotation.z = (Math.random()-0.5)*0.3; // Slightly tilted
      // Lay flat on the ground
      branch.rotation.x = Math.PI/2 + (Math.random()-0.5)*0.2;
      sc.add(branch);
    }

    // Dead leaf clusters ("bushes" on ground) removed to maintain barren aesthetic

    // Fallen logs (larger ground obstacles)
    var logM = new THREE.MeshStandardMaterial({color:0x0e0906, roughness:0.95});
    for(var fli=0; fli<8; fli++){
      var flSegIdx = Math.floor(Math.random() * (G.TRAIL_POINTS.length - 1));
      var fltt = Math.random();
      var flA = G.TRAIL_POINTS[flSegIdx], flB = G.TRAIL_POINTS[flSegIdx + 1];
      var flx = flA.x + (flB.x - flA.x) * fltt + (Math.random()-0.5) * 14;
      var flz = flA.z + (flB.z - flA.z) * fltt + (Math.random()-0.5) * 14;
      if (tooCloseToBuilding(flx, flz, 6)) continue;
      if (distToTrail(flx, flz) < 3) continue; // Don't block the path
      var logLen = 1.5 + Math.random()*2.5;
      var logRad = 0.12 + Math.random()*0.15;
      var log = mk(new THREE.CylinderGeometry(logRad, logRad*1.1, logLen, 6), logM, [flx, logRad, flz]);
      log.rotation.z = Math.PI/2; // Lay on side
      log.rotation.y = Math.random()*Math.PI;
      sc.add(log);
    }

    // Broken Tricycle (roadside prop)
    (function(){
      var segIdx = Math.floor(G.TRAIL_POINTS.length * 0.35);
      var pt = G.TRAIL_POINTS[segIdx];
      var triX = pt.x + (pt.x > 0 ? 5 : -5);
      var triZ = pt.z;
      if(!tooCloseToBuilding(triX, triZ, 4)){
        var triG = new THREE.Group();
        var rustM = new THREE.MeshStandardMaterial({color:0x2a1a10, metalness:0.5, roughness:0.8});
        var darkM = new THREE.MeshStandardMaterial({color:0x0a0806, roughness:0.9});
        // Frame
        triG.add(mk(new THREE.CylinderGeometry(0.04,0.04,2.0,5), rustM, [0,0.5,0], [0,0,Math.PI/2]));
        triG.add(mk(new THREE.CylinderGeometry(0.04,0.04,1.5,5), rustM, [-0.6,0.8,0], [0,0,0.6]));
        triG.add(mk(new THREE.CylinderGeometry(0.04,0.04,1.2,5), rustM, [0.4,0.5,-0.4], [Math.PI/2,0,0]));
        // Wheels (2 back, 1 front - all flat/tilted)
        triG.add(mk(new THREE.TorusGeometry(0.25,0.04,6,12), darkM, [-1.0,0.25,0.3], [Math.PI/2+0.15,0,0]));
        triG.add(mk(new THREE.TorusGeometry(0.25,0.04,6,12), darkM, [-1.0,0.25,-0.3], [Math.PI/2-0.1,0,0]));
        triG.add(mk(new THREE.TorusGeometry(0.3,0.04,6,12), darkM, [1.0,0.3,0], [Math.PI/2,0.2,0]));
        // Passenger box (battered)
        triG.add(mk(new THREE.BoxGeometry(1.0,0.8,0.9), darkM, [-0.5,0.7,0]));
        // Handlebars
        triG.add(mk(new THREE.CylinderGeometry(0.02,0.02,0.5,4), rustM, [0.9,1.0,0], [0,0,Math.PI/2]));
        triG.position.set(triX, 0, triZ);
        triG.rotation.y = Math.random() * Math.PI;
        triG.rotation.z = 0.1; // slightly tilted over
        sc.add(triG);
      }
    })();

    // Fallen Sign Posts (3 scattered)
    var signWood = new THREE.MeshStandardMaterial({color:0x15100a, roughness:0.95});
    var signBoard = new THREE.MeshStandardMaterial({color:0x1a1208, roughness:0.9});
    for(var si=0; si<3; si++){
      var sSegIdx = Math.floor(Math.random() * (G.TRAIL_POINTS.length - 1));
      var stt = Math.random();
      var sA = G.TRAIL_POINTS[sSegIdx], sB = G.TRAIL_POINTS[sSegIdx + 1];
      var sx = sA.x + (sB.x - sA.x) * stt + (Math.random() > 0.5 ? 1 : -1) * (4 + Math.random() * 4);
      var sz = sA.z + (sB.z - sA.z) * stt;
      if(tooCloseToBuilding(sx, sz, 5)) continue;
      var signG = new THREE.Group();
      // Post (tilted/fallen)
      signG.add(mk(new THREE.CylinderGeometry(0.06,0.08,2.5,5), signWood, [0,1.25,0]));
      // Board
      signG.add(mk(new THREE.BoxGeometry(0.8,0.4,0.04), signBoard, [0,2.2,0]));
      signG.position.set(sx, 0, sz);
      signG.rotation.z = 0.3 + Math.random() * 0.5; // leaning
      signG.rotation.y = Math.random() * Math.PI;
      sc.add(signG);
    }

    // Overturned Wooden Cart
    (function(){
      var segIdx = Math.floor(G.TRAIL_POINTS.length * 0.6);
      var pt = G.TRAIL_POINTS[segIdx];
      var cartX = pt.x + (pt.x > 0 ? -6 : 6);
      var cartZ = pt.z + (Math.random()-0.5) * 4;
      if(!tooCloseToBuilding(cartX, cartZ, 5)){
        var cartG = new THREE.Group();
        var cartWood = new THREE.MeshStandardMaterial({color:0x1a1008, roughness:0.9});
        // Cart body (overturned)
        cartG.add(mk(new THREE.BoxGeometry(1.8,0.08,1.0), cartWood, [0,0.5,0]));
        cartG.add(mk(new THREE.BoxGeometry(1.8,0.5,0.06), cartWood, [0,0.75,0.47]));
        cartG.add(mk(new THREE.BoxGeometry(1.8,0.5,0.06), cartWood, [0,0.75,-0.47]));
        cartG.add(mk(new THREE.BoxGeometry(0.06,0.5,1.0), cartWood, [0.87,0.75,0]));
        cartG.add(mk(new THREE.BoxGeometry(0.06,0.5,1.0), cartWood, [-0.87,0.75,0]));
        // Wheels
        var wheelM = new THREE.MeshStandardMaterial({color:0x222222, roughness:0.8});
        cartG.add(mk(new THREE.TorusGeometry(0.3,0.04,6,12), wheelM, [0.9,0.3,0.55], [Math.PI/2,0,0]));
        cartG.add(mk(new THREE.TorusGeometry(0.3,0.04,6,12), wheelM, [-0.9,0.3,0.55], [Math.PI/2,0,0]));
        // Handle
        cartG.add(mk(new THREE.CylinderGeometry(0.03,0.03,1.5,4), cartWood, [0,0.5,1.2], [Math.PI/2,0,0]));
        cartG.position.set(cartX, 0, cartZ);
        cartG.rotation.y = Math.random() * Math.PI;
        cartG.rotation.z = 0.4; // tipped over
        sc.add(cartG);
      }
    })();

    // Broken Fence Segments (near buildings)
    var fenceM = new THREE.MeshStandardMaterial({color:0x151008, roughness:0.95});
    for(var fi=0; fi<5; fi++){
      var fb = G.BLDGS[Math.floor(Math.random() * G.BLDGS.length)];
      var fx = fb.x + (Math.random() > 0.5 ? 1 : -1) * (fb.w/2 + 2 + Math.random()*2);
      var fz = fb.z + (Math.random()-0.5) * 4;
      if(tooCloseToTrail(fx, fz, 3)) continue;
      var fenceG = new THREE.Group();
      var pickets = 3 + Math.floor(Math.random()*3);
      for(var fp=0; fp<pickets; fp++){
        var ph = 0.6 + Math.random()*0.4;
        var picket = mk(new THREE.BoxGeometry(0.06, ph, 0.04), fenceM, [fp*0.2, ph/2, 0]);
        picket.rotation.z = (Math.random()-0.5)*0.15;
        fenceG.add(picket);
      }
      // Horizontal rails (some missing)
      if(Math.random()>0.3) fenceG.add(mk(new THREE.BoxGeometry(pickets*0.2, 0.04, 0.04), fenceM, [pickets*0.1-0.1, 0.3, 0]));
      if(Math.random()>0.5) fenceG.add(mk(new THREE.BoxGeometry(pickets*0.2, 0.04, 0.04), fenceM, [pickets*0.1-0.1, 0.7, 0]));
      fenceG.position.set(fx, 0, fz);
      fenceG.rotation.y = Math.random() * Math.PI;
      sc.add(fenceG);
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
        var item=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,0.25,8),new THREE.MeshStandardMaterial({color:Math.random()>0.5?0x553311:0x884433}));
        item.position.set(x,y+0.18,-3.7); sc.add(item);
      }
    }
    // Bulb
    sc.add(mk(new THREE.SphereGeometry(0.06,8,8),new THREE.MeshBasicMaterial({color:0xffddaa}),[0,4.5,0]));
    var bl=new THREE.PointLight(0xffddaa,0.8,6); bl.position.set(0,4.3,0); sc.add(bl);
    sc.userData.bulb=bl;
    sc.add(new THREE.AmbientLight(0x1a1510,0.2));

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
