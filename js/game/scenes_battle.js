/* ============================================================
   TAO-GILA — 3D Monsters, 3D Aling Nena, 3D Spirit NPCs & 3D Jumpscare Stage
   Replaces static 2D portraits/posters with sculpted, animated Three.js rigs.
   Zero extra WebGL contexts: 3D jumpscares share G.ren via clearDepth().
   ============================================================ */
(function () {
  'use strict';

  var G = window.TG;
  if (!G) return;

  /* ---------- CACHED PROCEDURAL TEXTURES ---------- */
  var _tex = {};
  function makeTex(key, w, h, drawFn) {
    if (_tex[key]) return _tex[key];
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    _tex[key] = t;
    return t;
  }

  function hideTex(tone) {
    return makeTex('hide_' + (tone || 'dark'), 128, 128, function (ctx, w, h) {
      ctx.fillStyle = tone === 'pale' ? '#7a7268' : tone === 'bark' ? '#241811' : '#2b1e18';
      ctx.fillRect(0, 0, w, h);
      for (var i = 0; i < 160; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(95,72,56,0.12)';
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 1 + Math.random() * 4, Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(110,16,12,0.34)'; ctx.lineWidth = 1.2;
      for (var v = 0; v < 9; v++) {
        ctx.beginPath(); var vx = Math.random() * w, vy = Math.random() * h; ctx.moveTo(vx, vy);
        for (var s = 0; s < 5; s++) { vx += (Math.random() - 0.5) * 26; vy += (Math.random() - 0.5) * 26; ctx.lineTo(vx, vy); }
        ctx.stroke();
      }
    });
  }

  function boneTex() {
    return makeTex('bone', 128, 128, function (ctx, w, h) {
      ctx.fillStyle = '#c2b08e'; ctx.fillRect(0, 0, w, h);
      for (var i = 0; i < 90; i++) {
        ctx.fillStyle = 'rgba(40,26,12,' + (0.06 + Math.random() * 0.14) + ')';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 2 + Math.random() * 14);
      }
      ctx.strokeStyle = 'rgba(20,10,5,0.45)'; ctx.lineWidth = 1.1;
      for (var f = 0; f < 6; f++) {
        ctx.beginPath(); var fx = Math.random() * w, fy = Math.random() * h; ctx.moveTo(fx, fy);
        for (var k = 0; k < 4; k++) { fx += (Math.random() - 0.5) * 24; fy += (Math.random() - 0.5) * 24; ctx.lineTo(fx, fy); }
        ctx.stroke();
      }
    });
  }

  function wingTex() {
    return makeTex('wing', 128, 128, function (ctx, w, h) {
      var g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#360a10'); g.addColorStop(1, '#140407');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(130,20,28,0.42)'; ctx.lineWidth = 1.6;
      for (var v = 0; v < 10; v++) {
        ctx.beginPath(); ctx.moveTo(0, (v / 10) * h);
        ctx.quadraticCurveTo(w * 0.5, (v / 10) * h + (Math.random() - 0.5) * 28, w, Math.random() * h);
        ctx.stroke();
      }
    });
  }

  function clothTex(hexA, hexB) {
    return makeTex('cloth_' + hexA + '_' + hexB, 128, 128, function (ctx, w, h) {
      ctx.fillStyle = hexA; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = hexB;
      for (var y = 0; y < h; y += 8) ctx.fillRect(0, y, w, 2);
      for (var x = 0; x < w; x += 8) ctx.fillRect(x, 0, 2, h);
      for (var d = 0; d < 80; d++) {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 2 + Math.random() * 5);
      }
    });
  }

  function addM(parent, geo, mat, pos, rot, scl) {
    var m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scl) m.scale.set(scl[0], scl[1], scl[2]);
    parent.add(m);
    return m;
  }

  function addEye(parent, x, y, z, color, size, noGlow) {
    var r = size || 0.042;
    var mat = new THREE.MeshBasicMaterial({ color: color });
    var orb = addM(parent, new THREE.SphereGeometry(r, 8, 8), mat, [x, y, z]);
    if (!noGlow && G.glowTex) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: G.glowTex(), color: color, transparent: true, opacity: 0.72,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      sp.scale.set(r * 7.5, r * 7.5, 1);
      orb.add(sp);
    }
    return orb;
  }

  function addClawHand(armGroup, mat, yEnd, count, len) {
    var n = count || 4, cl = len || 0.16;
    for (var i = 0; i < n; i++) {
      var ox = (i - (n - 1) / 2) * 0.042;
      addM(armGroup, new THREE.ConeGeometry(0.015, cl, 5), mat, [ox, yEnd - cl * 0.4, 0.04], [Math.PI * 0.88, 0, 0]);
    }
  }

  /* ---------- SCULPTED 3D MONSTER BUILDER ---------- */
  G.buildMonsterRig = function (id, opts) {
    opts = opts || {};
    var root = new THREE.Group();
    var ud = {
      id: id,
      head: null,
      jaw: null,
      torso: new THREE.Group(),
      armL: new THREE.Group(),
      armR: new THREE.Group(),
      wingL: new THREE.Group(),
      wingR: new THREE.Group(),
      eyes: [],
      extra: {},
      hitFlashMats: [],
      baseY: 0,
      elapsed: 0,
      recoilT: 0,
      lungeT: 0
    };
    root.userData = ud;

    var boneM = new THREE.MeshStandardMaterial({ map: boneTex(), roughness: 0.72 });
    var toothGeo = new THREE.ConeGeometry(0.016, 0.06, 5);

    if (id === 'tikbalang') {
      var skinM = new THREE.MeshStandardMaterial({ map: hideTex('dark'), roughness: 0.88 });
      var hoofM = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.45, metalness: 0.25 });
      var ragM = new THREE.MeshStandardMaterial({ map: clothTex('#28160c', '#140b06'), roughness: 0.95, side: THREE.DoubleSide });
      ud.hitFlashMats.push(skinM, boneM);

      // Reverse-hock legs & cloven hooves
      [-0.24, 0.24].forEach(function (lx) {
        addM(root, new THREE.CylinderGeometry(0.11, 0.08, 0.56, 7), skinM, [lx, 0.88, -0.05], [-0.42, 0, 0]);
        addM(root, new THREE.CylinderGeometry(0.075, 0.055, 0.58, 7), skinM, [lx, 0.44, -0.14], [0.46, 0, 0]);
        addM(root, new THREE.CylinderGeometry(0.06, 0.08, 0.14, 7), hoofM, [lx, 0.07, 0.04]);
      });

      // Pelvis & tattered cloth
      addM(root, new THREE.CylinderGeometry(0.24, 0.2, 0.26, 8), ragM, [0, 1.12, 0]);
      addM(root, new THREE.ConeGeometry(0.32, 0.55, 7, 1, true), ragM, [0, 0.88, 0]);

      // Lean ribbed torso perched in unobstructed viewport center (y = 1.15..1.95)
      ud.torso.position.set(0, 1.25, 0);
      root.add(ud.torso);
      addM(ud.torso, new THREE.CylinderGeometry(0.32, 0.21, 0.72, 9), skinM, [0, 0.36, 0], [0.16, 0, 0]);
      for (var rb = 0; rb < 4; rb++) {
        addM(ud.torso, new THREE.TorusGeometry(0.22 - rb * 0.015, 0.022, 5, 10, Math.PI * 1.15), boneM,
          [0, 0.5 - rb * 0.09, 0.08], [Math.PI / 2, 0, Math.PI * 0.92]);
      }

      // Long clawed arms
      ud.armL.position.set(-0.38, 0.65, 0.05);
      ud.armR.position.set(0.38, 0.65, 0.05);
      ud.torso.add(ud.armL); ud.torso.add(ud.armR);
      [ud.armL, ud.armR].forEach(function (ag, idx) {
        var s = idx ? 1 : -1;
        addM(ag, new THREE.CylinderGeometry(0.075, 0.055, 0.65, 6), skinM, [s * 0.06, -0.3, 0.08], [-0.22, 0, s * 0.15]);
        addM(ag, new THREE.CylinderGeometry(0.055, 0.04, 0.68, 6), skinM, [s * 0.11, -0.82, 0.22], [-0.45, 0, 0]);
        addClawHand(ag, boneM, -1.12, 4, 0.18);
      });

      // Elongated equine skull, tall ears, dark mane & hinged toothed jaw
      var head = new THREE.Group();
      head.position.set(0, 0.84, 0.14);
      ud.torso.add(head);
      ud.head = head;
      addM(head, new THREE.BoxGeometry(0.3, 0.32, 0.42), skinM, [0, 0.05, 0.05]);
      addM(head, new THREE.BoxGeometry(0.22, 0.18, 0.48), skinM, [0, 0.02, 0.34], [0.22, 0, 0]);
      [-0.12, 0.12].forEach(function (ex) {
        addM(head, new THREE.ConeGeometry(0.06, 0.34, 5), skinM, [ex, 0.32, -0.02], [-0.15, 0, ex > 0 ? -0.22 : 0.22]);
      });
      for (var mn = 0; mn < 6; mn++) {
        addM(head, new THREE.ConeGeometry(0.05, 0.22, 4), hoofM, [0, 0.24 - mn * 0.09, -0.16 - mn * 0.03], [-0.8, 0, 0]);
      }
      var jaw = new THREE.Group();
      jaw.position.set(0, -0.06, 0.18);
      addM(jaw, new THREE.BoxGeometry(0.18, 0.09, 0.38), boneM, [0, -0.04, 0.18]);
      for (var t = 0; t < 4; t++) {
        addM(jaw, toothGeo, boneM, [-0.05 + t * 0.035, 0.02, 0.3], [0, 0, 0]);
      }
      head.add(jaw);
      ud.jaw = jaw;
      ud.eyes.push(addEye(head, -0.1, 0.09, 0.24, 0xff2a14, 0.044, opts.noGlow));
      ud.eyes.push(addEye(head, 0.1, 0.09, 0.24, 0xff2a14, 0.044, opts.noGlow));

    } else if (id === 'tiyanak') {
      var ashM = new THREE.MeshStandardMaterial({ map: hideTex('pale'), color: 0x9aa28e, roughness: 0.85 });
      var deskWoodM = new THREE.MeshStandardMaterial({ color: 0x382212, roughness: 0.88 });
      var lampinM = new THREE.MeshStandardMaterial({ map: clothTex('#54483a', '#4a0b0b'), roughness: 0.95, side: THREE.DoubleSide });
      ud.hitFlashMats.push(ashM);

      // Barrio school wooden desk pedestal (y = 0..0.82)
      addM(root, new THREE.BoxGeometry(1.18, 0.07, 0.72), deskWoodM, [0, 0.82, 0]);
      addM(root, new THREE.BoxGeometry(1.06, 0.26, 0.58), deskWoodM, [0, 0.65, 0]);
      [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]].forEach(function (lp) {
        addM(root, new THREE.BoxGeometry(0.06, 0.8, 0.06), deskWoodM, [lp[0], 0.4, lp[1]]);
      });

      // Perched spider-like child figure (y = 0.85..2.05)
      ud.torso.position.set(0, 0.92, 0.02);
      root.add(ud.torso);
      addM(ud.torso, new THREE.SphereGeometry(0.24, 10, 8), lampinM, [0, 0.25, 0], [0.25, 0, 0], [1, 1.25, 0.9]);
      [-0.24, 0.24].forEach(function (lx) {
        addM(ud.torso, new THREE.CylinderGeometry(0.05, 0.04, 0.4, 6), ashM, [lx, 0.08, 0.15], [1.1, 0, lx > 0 ? -0.45 : 0.45]);
      });

      ud.armL.position.set(-0.26, 0.42, 0.05);
      ud.armR.position.set(0.26, 0.42, 0.05);
      ud.torso.add(ud.armL); ud.torso.add(ud.armR);
      [ud.armL, ud.armR].forEach(function (ag, idx) {
        var s = idx ? 1 : -1;
        addM(ag, new THREE.CylinderGeometry(0.05, 0.038, 0.42, 6), ashM, [s * 0.08, -0.18, 0.12], [-0.5, 0, s * 0.3]);
        addClawHand(ag, boneM, -0.36, 4, 0.13);
      });

      // Oversized cracked infant skull & wide fang jaw
      var head = new THREE.Group();
      head.position.set(0, 0.64, 0.08);
      ud.torso.add(head);
      ud.head = head;
      addM(head, new THREE.SphereGeometry(0.27, 14, 12), ashM, [0, 0.12, 0], [0, 0, 0], [1.02, 1.08, 1.05]);
      var jaw = new THREE.Group();
      jaw.position.set(0, -0.02, 0.12);
      addM(jaw, new THREE.BoxGeometry(0.28, 0.1, 0.22), ashM, [0, -0.06, 0.06]);
      for (var ti = 0; ti < 6; ti++) {
        addM(jaw, toothGeo, boneM, [-0.1 + ti * 0.04, 0.01, 0.15], [0, 0, 0]);
        addM(head, toothGeo, boneM, [-0.1 + ti * 0.04, 0.0, 0.24], [Math.PI, 0, 0]);
      }
      head.add(jaw);
      ud.jaw = jaw;
      ud.eyes.push(addEye(head, -0.095, 0.13, 0.24, 0x66ff33, 0.046, opts.noGlow));
      ud.eyes.push(addEye(head, 0.095, 0.13, 0.24, 0xff2211, 0.046, opts.noGlow));

    } else if (id === 'manananggal') {
      ud.baseY = 1.48;
      root.position.y = ud.baseY;
      var paleM = new THREE.MeshStandardMaterial({ map: hideTex('pale'), color: 0x8f837b, roughness: 0.82 });
      var camisaM = new THREE.MeshStandardMaterial({ map: clothTex('#2e251e', '#4f0c12'), roughness: 0.92, side: THREE.DoubleSide });
      var hairM = new THREE.MeshStandardMaterial({ color: 0x0a0809, roughness: 0.95, side: THREE.DoubleSide });
      var wingM = new THREE.MeshStandardMaterial({ map: wingTex(), roughness: 0.78, side: THREE.DoubleSide });
      var visceraM = new THREE.MeshStandardMaterial({ color: 0x5c0910, roughness: 0.45 });
      ud.hitFlashMats.push(paleM, wingM);

      ud.torso.position.set(0, 0, 0);
      root.add(ud.torso);
      addM(ud.torso, new THREE.CylinderGeometry(0.24, 0.18, 0.62, 8), camisaM, [0, 0.25, 0], [0.18, 0, 0]);

      // Dangling severed spine & viscera tendrils below waist
      ud.extra.tendrils = [];
      for (var tr = 0; tr < 7; tr++) {
        var tg = new THREE.Group();
        var ang = (tr / 7) * Math.PI * 2;
        tg.position.set(Math.cos(ang) * 0.11, -0.05, Math.sin(ang) * 0.09);
        addM(tg, new THREE.CylinderGeometry(0.025, 0.01, 0.58 + (tr % 3) * 0.18, 5), tr === 0 ? boneM : visceraM, [0, -0.32, 0]);
        ud.torso.add(tg);
        ud.extra.tendrils.push(tg);
      }

      // Head, flowing hair & flicking tongue
      var head = new THREE.Group();
      head.position.set(0, 0.68, 0.12);
      ud.torso.add(head);
      ud.head = head;
      addM(head, new THREE.SphereGeometry(0.2, 12, 10), paleM, [0, 0.06, 0], [0, 0, 0], [0.9, 1.15, 0.95]);
      for (var hr = 0; hr < 6; hr++) {
        addM(head, new THREE.BoxGeometry(0.08, 0.58, 0.03), hairM, [-0.15 + hr * 0.06, -0.05, -0.12], [0.22, 0, (hr - 2.5) * 0.08]);
      }
      var tongue = addM(head, new THREE.CylinderGeometry(0.016, 0.008, 0.55, 6), visceraM, [0, -0.18, 0.22], [Math.PI * 0.42, 0, 0]);
      ud.extra.tongue = tongue;
      ud.eyes.push(addEye(head, -0.075, 0.09, 0.17, 0xff1e2a, 0.036, opts.noGlow));
      ud.eyes.push(addEye(head, 0.075, 0.09, 0.17, 0xff1e2a, 0.036, opts.noGlow));

      // Outstretched clawed arms
      ud.armL.position.set(-0.26, 0.48, 0.06);
      ud.armR.position.set(0.26, 0.48, 0.06);
      ud.torso.add(ud.armL); ud.torso.add(ud.armR);
      [ud.armL, ud.armR].forEach(function (ag, idx) {
        var s = idx ? 1 : -1;
        addM(ag, new THREE.CylinderGeometry(0.05, 0.035, 0.58, 6), paleM, [s * 0.14, -0.15, 0.22], [-0.85, 0, s * 0.3]);
        addClawHand(ag, boneM, -0.34, 4, 0.16);
      });

      // Articulated bat wings (~3.2m span)
      ud.wingL.position.set(-0.18, 0.44, -0.12);
      ud.wingR.position.set(0.18, 0.44, -0.12);
      ud.torso.add(ud.wingL); ud.torso.add(ud.wingR);
      [ud.wingL, ud.wingR].forEach(function (wg, idx) {
        var s = idx ? 1 : -1;
        addM(wg, new THREE.PlaneGeometry(1.45, 0.95), wingM, [s * 0.72, 0.04, -0.1], [0.08, s * 0.18, 0]);
        addM(wg, new THREE.PlaneGeometry(0.8, 0.65), wingM, [s * 1.38, 0.16, -0.18], [0.1, s * 0.32, s * -0.3]);
        addM(wg, new THREE.CylinderGeometry(0.03, 0.018, 1.5, 5), boneM, [s * 0.72, 0.44, -0.06], [0, 0, s * -Math.PI / 2]);
        addM(wg, new THREE.CylinderGeometry(0.024, 0.014, 0.92, 5), boneM, [s * 1.44, 0.1, -0.12], [0, 0, s * -0.18]);
      });

    } else if (id === 'kapre') {
      var barkSkinM = new THREE.MeshStandardMaterial({ map: hideTex('bark'), roughness: 0.94 });
      var beardM = new THREE.MeshStandardMaterial({ color: 0x0c0907, roughness: 0.98 });
      var wrapM = new THREE.MeshStandardMaterial({ map: clothTex('#212a18', '#15180d'), roughness: 0.95 });
      ud.hitFlashMats.push(barkSkinM);

      // Massive legs & torso (2.68m silhouette)
      [-0.3, 0.3].forEach(function (lx) {
        addM(root, new THREE.CylinderGeometry(0.18, 0.22, 1.08, 8), barkSkinM, [lx, 0.54, 0]);
      });
      addM(root, new THREE.CylinderGeometry(0.4, 0.36, 0.36, 8), wrapM, [0, 1.1, 0]);

      ud.torso.position.set(0, 1.24, 0);
      root.add(ud.torso);
      addM(ud.torso, new THREE.CylinderGeometry(0.56, 0.38, 0.96, 10), barkSkinM, [0, 0.48, 0], [0.08, 0, 0]);
      [-0.44, 0.44].forEach(function (sx) {
        addM(ud.torso, new THREE.DodecahedronGeometry(0.24, 0), barkSkinM, [sx, 0.88, 0]);
      });

      // Heavy head, thick brow, wild beard
      var head = new THREE.Group();
      head.position.set(0, 1.08, 0.08);
      ud.torso.add(head);
      ud.head = head;
      addM(head, new THREE.DodecahedronGeometry(0.31, 1), barkSkinM, [0, 0.1, 0]);
      addM(head, new THREE.BoxGeometry(0.42, 0.09, 0.16), barkSkinM, [0, 0.2, 0.22]);
      addM(head, new THREE.ConeGeometry(0.26, 0.45, 7), beardM, [0, -0.14, 0.14], [Math.PI, 0, 0]);
      ud.eyes.push(addEye(head, -0.11, 0.13, 0.26, 0xff8822, 0.046, opts.noGlow));
      ud.eyes.push(addEye(head, 0.11, 0.13, 0.26, 0xff8822, 0.046, opts.noGlow));

      // Giant forearms & rolled glowing Tabako cigar + rising smoke
      ud.armL.position.set(-0.6, 0.84, 0.05);
      ud.armR.position.set(0.6, 0.84, 0.05);
      ud.torso.add(ud.armL); ud.torso.add(ud.armR);
      addM(ud.armL, new THREE.CylinderGeometry(0.14, 0.11, 0.72, 7), barkSkinM, [-0.08, -0.34, 0.06], [-0.25, 0, 0.15]);
      addM(ud.armL, new THREE.CylinderGeometry(0.11, 0.09, 0.65, 7), barkSkinM, [-0.14, -0.82, 0.26], [-0.6, 0, 0]);

      addM(ud.armR, new THREE.CylinderGeometry(0.14, 0.11, 0.68, 7), barkSkinM, [0.06, -0.3, 0.15], [-0.5, 0, -0.1]);
      addM(ud.armR, new THREE.CylinderGeometry(0.11, 0.09, 0.58, 7), barkSkinM, [-0.04, -0.52, 0.42], [-1.35, 0, 0.25]);
      // Giant cigar
      addM(ud.armR, new THREE.CylinderGeometry(0.05, 0.06, 0.58, 8), new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.9 }), [-0.08, -0.44, 0.72], [Math.PI * 0.42, 0, 0.3]);
      var emberMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });
      var emberTip = addM(ud.armR, new THREE.SphereGeometry(0.062, 8, 8), emberMat, [-0.14, -0.38, 1.0]);
      ud.extra.ember = emberTip;
      if (!opts.noGlow && G.glowTex) {
        var eh = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.glowTex(), color: 0xff5511, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
        eh.scale.set(0.6, 0.6, 1); emberTip.add(eh);
      }
      var smokePuffs = [];
      var smokeMat = new THREE.MeshBasicMaterial({ color: 0x6b706a, transparent: true, opacity: 0.26, depthWrite: false });
      for (var sp = 0; sp < 4; sp++) {
        var pf = addM(ud.armR, new THREE.SphereGeometry(0.09 + sp * 0.03, 7, 7), smokeMat, [-0.14, -0.25 + sp * 0.22, 1.0]);
        smokePuffs.push(pf);
      }
      ud.extra.smoke = smokePuffs;

    } else {
      // Diwata ng Dilim — floating Filipiniana terno deity with eclipsed-sun crown & orbiting seals
      ud.baseY = 1.15;
      root.position.y = ud.baseY;
      var gownM = new THREE.MeshStandardMaterial({ map: clothTex('#150a1e', '#3a2410'), roughness: 0.78, side: THREE.DoubleSide });
      var maskM = new THREE.MeshStandardMaterial({ color: 0x1e1824, roughness: 0.35, metalness: 0.4 });
      var goldM = new THREE.MeshStandardMaterial({ color: 0xd4a440, metalness: 0.88, roughness: 0.26, emissive: 0x3b2204, emissiveIntensity: 0.45 });
      ud.hitFlashMats.push(maskM, gownM);

      ud.torso.position.set(0, 0, 0);
      root.add(ud.torso);
      // Flowing terno gown & iconic tall butterfly sleeves
      addM(ud.torso, new THREE.ConeGeometry(0.55, 1.45, 12, 1, true), gownM, [0, -0.05, 0]);
      addM(ud.torso, new THREE.CylinderGeometry(0.18, 0.16, 0.56, 9), gownM, [0, 0.68, 0]);
      [-0.32, 0.32].forEach(function (sx) {
        addM(ud.torso, new THREE.CylinderGeometry(0.2, 0.12, 0.32, 8), gownM, [sx, 0.94, 0], [0, 0, sx > 0 ? -0.42 : 0.42], [1, 1, 0.45]);
        addM(ud.torso, new THREE.TorusGeometry(0.19, 0.015, 6, 12), goldM, [sx, 0.94, 0.05], [0, 0, 0], [1, 1.1, 0.4]);
      });

      ud.armL.position.set(-0.28, 0.82, 0.06);
      ud.armR.position.set(0.28, 0.82, 0.06);
      ud.torso.add(ud.armL); ud.torso.add(ud.armR);
      [ud.armL, ud.armR].forEach(function (ag, idx) {
        var s = idx ? 1 : -1;
        addM(ag, new THREE.CylinderGeometry(0.04, 0.03, 0.52, 6), maskM, [s * 0.12, -0.22, 0.18], [-0.7, 0, s * 0.2]);
        addClawHand(ag, goldM, -0.44, 4, 0.14);
      });

      // Cracked obsidian-gold mask head & eclipsed-sun halo crown
      var head = new THREE.Group();
      head.position.set(0, 1.12, 0.04);
      ud.torso.add(head);
      ud.head = head;
      addM(head, new THREE.SphereGeometry(0.19, 12, 12), maskM, [0, 0.04, 0], [0, 0, 0], [0.85, 1.2, 0.9]);
      addM(head, new THREE.BoxGeometry(0.018, 0.16, 0.02), goldM, [-0.05, 0.02, 0.16], [0, 0, -0.22]);
      addM(head, new THREE.BoxGeometry(0.018, 0.16, 0.02), goldM, [0.05, 0.02, 0.16], [0, 0, 0.22]);
      ud.eyes.push(addEye(head, -0.065, 0.06, 0.16, 0xffcc44, 0.034, opts.noGlow));
      ud.eyes.push(addEye(head, 0.065, 0.06, 0.16, 0xffcc44, 0.034, opts.noGlow));

      var crown = new THREE.Group();
      crown.position.set(0, 0.14, -0.14);
      addM(crown, new THREE.TorusGeometry(0.46, 0.022, 8, 24), goldM, [0, 0, 0]);
      for (var sp = 0; sp < 10; sp++) {
        var sa = (sp / 10) * Math.PI * 2;
        addM(crown, new THREE.ConeGeometry(0.028, 0.24, 5), goldM, [Math.cos(sa) * 0.56, Math.sin(sa) * 0.56, 0], [0, 0, sa - Math.PI / 2]);
      }
      head.add(crown);
      ud.extra.crown = crown;
      ud.extra.goldMat = goldM;

      // 4 orbiting cursed seal shards
      var shards = [];
      for (var sh = 0; sh < 4; sh++) {
        var sm = new THREE.MeshStandardMaterial({ color: 0xd4a440, emissive: 0x661a00, emissiveIntensity: 0.7, roughness: 0.35 });
        var shard = addM(ud.torso, new THREE.OctahedronGeometry(0.09, 0), sm, [0, 0.7, 0]);
        shards.push({ mesh: shard, mat: sm, offset: (sh / 4) * Math.PI * 2 });
      }
      ud.extra.shards = shards;
    }

    return root;
  };

  /* ---------- MONSTER ANIMATION LOOP ---------- */
  G.animateMonsterRig = function (rig, dt, opts) {
    if (!rig || !rig.userData) return;
    opts = opts || {};
    var ud = rig.userData;
    ud.elapsed += dt;
    var t = ud.elapsed;

    // Hit flash & knockback recoil
    if (ud.recoilT > 0) {
      ud.recoilT = Math.max(0, ud.recoilT - dt);
      var k = ud.recoilT / 0.45;
      rig.position.z = -0.35 * Math.sin(k * Math.PI);
      if (ud.torso) ud.torso.rotation.x = -0.28 * Math.sin(k * Math.PI);
      ud.hitFlashMats.forEach(function (m) {
        if (m.emissive) { m.emissive.setHex(k > 0.2 ? 0x662208 : 0x000000); m.emissiveIntensity = k > 0.2 ? 0.9 : 0; }
      });
    } else if (ud.lungeT > 0) {
      ud.lungeT = Math.max(0, ud.lungeT - dt);
      var lk = ud.lungeT / 0.5;
      rig.position.z = 1.15 * Math.sin(lk * Math.PI);
      if (ud.jaw) ud.jaw.rotation.x = 0.65 * Math.sin(lk * Math.PI);
      if (ud.armL) ud.armL.rotation.x = -0.75 * Math.sin(lk * Math.PI);
      if (ud.armR) ud.armR.rotation.x = -0.75 * Math.sin(lk * Math.PI);
    } else {
      rig.position.z += (0 - rig.position.z) * 0.15;
      if (ud.torso) ud.torso.rotation.x += (0 - ud.torso.rotation.x) * 0.15;
    }

    // Species-specific idle motion
    if (ud.id === 'tikbalang') {
      ud.torso.position.y = 1.25 + Math.sin(t * 2.2) * 0.03;
      if (ud.head) ud.head.rotation.z = Math.sin(t * 1.1) * 0.06;
      if (ud.jaw && ud.lungeT <= 0) ud.jaw.rotation.x = 0.08 + Math.max(0, Math.sin(t * 3.1)) * 0.16;
      ud.armL.rotation.z = Math.sin(t * 1.5) * 0.08;
      ud.armR.rotation.z = -Math.sin(t * 1.5) * 0.08;
    } else if (ud.id === 'tiyanak') {
      if (ud.head) {
        ud.head.rotation.z = Math.sin(t * 2.7) * 0.14 + (Math.sin(t * 19) > 0.94 ? 0.28 : 0);
        ud.head.rotation.y = Math.sin(t * 1.3) * 0.2;
      }
      if (ud.jaw && ud.lungeT <= 0) ud.jaw.rotation.x = 0.25 + Math.abs(Math.sin(t * 4.5)) * 0.25;
      ud.armL.rotation.x = Math.sin(t * 3.6) * 0.15;
      ud.armR.rotation.x = -Math.sin(t * 3.6) * 0.15;
    } else if (ud.id === 'manananggal') {
      rig.position.y = ud.baseY + Math.sin(t * 2.4) * 0.11;
      var flap = Math.sin(t * 4.2) * 0.45;
      ud.wingL.rotation.y = -0.2 + flap;
      ud.wingR.rotation.y = 0.2 - flap;
      if (ud.head) ud.head.rotation.z = Math.sin(t * 1.4) * 0.09;
      if (ud.extra.tongue) ud.extra.tongue.scale.y = 0.85 + Math.sin(t * 7) * 0.35;
      if (ud.extra.tendrils) {
        ud.extra.tendrils.forEach(function (tg, i) { tg.rotation.x = Math.sin(t * 2.8 + i) * 0.22; });
      }
    } else if (ud.id === 'kapre') {
      ud.torso.scale.set(1 + Math.sin(t * 1.4) * 0.02, 1, 1 + Math.sin(t * 1.4) * 0.02);
      if (ud.head) ud.head.rotation.y = Math.sin(t * 0.7) * 0.14;
      if (ud.extra.smoke) {
        ud.extra.smoke.forEach(function (pf, i) {
          var ph = (t * 0.55 + i * 0.25) % 1;
          pf.position.y = -0.25 + ph * 0.95;
          pf.position.x = -0.14 + Math.sin(t * 2 + i) * 0.08;
          pf.scale.setScalar(0.8 + ph * 1.4);
        });
      }
    } else if (ud.id === 'diwata') {
      var p2 = !!opts.phase2;
      rig.position.y = ud.baseY + Math.sin(t * (p2 ? 3.2 : 1.7)) * 0.1;
      if (ud.extra.crown) ud.extra.crown.rotation.z = t * (p2 ? 1.4 : 0.35);
      if (ud.extra.shards) {
        ud.extra.shards.forEach(function (sh) {
          var a = t * (p2 ? 2.8 : 1.15) + sh.offset;
          sh.mesh.position.set(Math.cos(a) * 0.76, 0.78 + Math.sin(a * 2) * 0.14, Math.sin(a) * 0.42);
          sh.mesh.rotation.y = a;
          sh.mat.color.setHex(p2 ? 0xff2233 : 0xd4a440);
          sh.mat.emissive.setHex(p2 ? 0xaa0011 : 0x661a00);
        });
      }
    }
  };

  /* ---------- 3D ALING NENA (STORE) ---------- */
  G.buildAlingNenaRig = function () {
    var root = new THREE.Group();
    var skinM = new THREE.MeshStandardMaterial({ color: 0x8d6346, roughness: 0.78 });
    var hairM = new THREE.MeshStandardMaterial({ color: 0x8f8c86, roughness: 0.92 });
    var kimonaM = new THREE.MeshStandardMaterial({ map: clothTex('#5a321a', '#8f5f36'), roughness: 0.9 });
    var shawlM = new THREE.MeshStandardMaterial({ map: clothTex('#6a1818', '#b8883a'), roughness: 0.88 });
    var charmM = new THREE.MeshStandardMaterial({ color: 0xffbb44, emissive: 0xaa5500, emissiveIntensity: 0.8, roughness: 0.3 });

    // Lower torso behind counter + kimona upper body
    addM(root, new THREE.CylinderGeometry(0.24, 0.32, 1.0, 10), kimonaM, [0, 0.5, 0]);
    var torso = new THREE.Group();
    torso.position.set(0, 1.0, 0);
    root.add(torso);
    addM(torso, new THREE.CylinderGeometry(0.2, 0.25, 0.48, 10), kimonaM, [0, 0.24, 0]);
    // Draped alampay shawl over shoulders
    addM(torso, new THREE.TorusGeometry(0.21, 0.06, 8, 14), shawlM, [0, 0.42, 0.01], [Math.PI / 2.2, 0, 0]);

    // Head, serene elderly features, grey bun (pusod), one milky blind eye
    var head = new THREE.Group();
    head.position.set(0, 0.62, 0.02);
    torso.add(head);
    addM(head, new THREE.SphereGeometry(0.155, 14, 12), skinM, [0, 0.04, 0], [0, 0, 0], [0.92, 1.08, 0.98]);
    addM(head, new THREE.SphereGeometry(0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairM, [0, 0.06, -0.02], [-0.25, 0, 0]);
    addM(head, new THREE.SphereGeometry(0.085, 10, 8), hairM, [0, 0.13, -0.15]);
    // Eyes (left milky cataract eye, right warm dark eye)
    addM(head, new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xbfc4c9 }), [-0.055, 0.05, 0.138]);
    addM(head, new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0x1e130c }), [0.055, 0.05, 0.138]);

    // Arms & glowing Anting-Anting oil phial resting over counter
    var armL = new THREE.Group(); armL.position.set(-0.24, 0.38, 0);
    var armR = new THREE.Group(); armR.position.set(0.24, 0.38, 0);
    torso.add(armL); torso.add(armR);
    addM(armL, new THREE.CylinderGeometry(0.045, 0.038, 0.34, 7), kimonaM, [0.02, -0.15, 0.06], [-0.4, 0, 0.1]);
    addM(armR, new THREE.CylinderGeometry(0.045, 0.038, 0.34, 7), kimonaM, [-0.02, -0.14, 0.12], [-0.85, 0, -0.1]);
    addM(armR, new THREE.CylinderGeometry(0.035, 0.045, 0.12, 8), charmM, [-0.05, -0.22, 0.28]);

    root.userData = { torso: torso, head: head, armR: armR, elapsed: 0 };
    return root;
  };

  G.animateAlingNena = function (rig, dt, speaking) {
    if (!rig || !rig.userData) return;
    var ud = rig.userData;
    ud.elapsed += dt;
    var t = ud.elapsed;
    ud.torso.position.y = 1.0 + Math.sin(t * 1.6) * 0.012;
    ud.head.rotation.x = speaking ? Math.sin(t * 4.5) * 0.07 : Math.sin(t * 1.1) * 0.03;
    ud.head.rotation.y = Math.sin(t * 0.8) * 0.1;
    ud.armR.rotation.x = speaking ? Math.sin(t * 3.4) * 0.12 : 0;
  };

  /* ---------- 3D TOWN SPIRIT NPC RIGS ---------- */
  G.buildSpiritNpcRig = function (role) {
    var root = new THREE.Group();
    var glowCol = role === 'lola' ? 0xffbb55 : role === 'teacher' ? 0x99ccbb : 0xc8b482;
    var auraM = new THREE.MeshStandardMaterial({
      color: glowCol, emissive: glowCol, emissiveIntensity: 0.32,
      transparent: true, opacity: 0.82, roughness: 0.65
    });
    var cloakM = new THREE.MeshStandardMaterial({
      color: role === 'tanod' ? 0x2a241b : role === 'teacher' ? 0x262e30 : 0x1f1916,
      emissive: glowCol, emissiveIntensity: 0.14, transparent: true, opacity: 0.88, roughness: 0.85
    });
    var body = new THREE.Group();
    root.add(body);

    addM(body, new THREE.ConeGeometry(0.32, 1.18, 9), cloakM, [0, 0.65, 0]);
    addM(body, new THREE.SphereGeometry(0.14, 10, 10), auraM, [0, 1.38, 0]);
    addEye(body, -0.045, 1.4, 0.12, glowCol, 0.018, false);
    addEye(body, 0.045, 1.4, 0.12, glowCol, 0.018, false);

    if (role === 'tanod') {
      // Salakot hat + baton lantern
      addM(body, new THREE.ConeGeometry(0.34, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0x5c4224, roughness: 0.9 }), [0, 1.54, 0]);
      addM(body, new THREE.CylinderGeometry(0.02, 0.025, 0.72, 6), cloakM, [0.28, 0.95, 0.15], [0.25, 0, 0]);
      addEye(body, 0.28, 1.28, 0.25, 0xffaa44, 0.032, false);
    } else if (role === 'teacher') {
      // Hair bun & school roll book
      addM(body, new THREE.SphereGeometry(0.075, 8, 8), cloakM, [0, 1.42, -0.14]);
      addM(body, new THREE.BoxGeometry(0.24, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: 0xb8a27a, roughness: 0.85 }), [-0.22, 0.95, 0.16], [0.4, 0.2, 0]);
    } else {
      // Lola Ising hooded veil & prayer beads ember
      addM(body, new THREE.ConeGeometry(0.24, 0.34, 8), cloakM, [0, 1.42, -0.02]);
      addEye(body, 0, 1.02, 0.22, 0xffcc66, 0.028, false);
    }

    if (G.glowTex) {
      var wisp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: G.glowTex(), color: glowCol, transparent: true, opacity: 0.26,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      wisp.scale.set(1.5, 2.2, 1); wisp.position.set(0, 1.05, 0);
      body.add(wisp);
    }

    root.userData = { body: body, role: role, elapsed: Math.random() * 10 };
    return root;
  };

  G.animateSpiritNpc = function (rig, dt) {
    if (!rig || !rig.userData || !rig.userData.body) return;
    var ud = rig.userData;
    ud.elapsed += dt;
    ud.body.position.y = Math.sin(ud.elapsed * 2.1) * 0.06;
  };

  /* ---------- ZERO-EXTRA-CONTEXT 3D JUMPSCARE STAGE ---------- */
  var jsScene = null, jsCam = null, jsMount = null, jsKeyLight = null;
  var jsCache = {};
  var jsState = { active: false, t: 0, startedAt: 0, dur: 0.55, type: 'lunge', monId: 'tikbalang', rig: null };

  function ensureJumpscareStage() {
    if (jsScene) return;
    jsScene = new THREE.Scene();
    jsCam = new THREE.PerspectiveCamera(56, innerWidth / Math.max(1, innerHeight), 0.05, 20);
    jsCam.position.set(0, 1.65, 0);
    jsMount = new THREE.Group();
    jsScene.add(jsMount);

    jsKeyLight = new THREE.PointLight(0xff3318, 3.6, 12);
    jsKeyLight.position.set(0.2, 2.0, -0.35);
    jsScene.add(jsKeyLight);
    var rim = new THREE.DirectionalLight(0x882244, 1.4);
    rim.position.set(-1.5, 2.5, 0.5);
    jsScene.add(rim);
    jsScene.add(new THREE.AmbientLight(0x28080a, 0.7));
    G.sceneJumpscare = jsScene;
    G.camJumpscare = jsCam;
  }

  G.triggerJumpscare3D = function (monId, type, durMs) {
    if (!G.ren) return;
    ensureJumpscareStage();
    monId = (monId && G.MON && G.MON[monId]) ? monId : 'tikbalang';
    if (!jsCache[monId]) {
      jsCache[monId] = G.buildMonsterRig(monId, { noGlow: true });
    }
    while (jsMount.children.length) jsMount.remove(jsMount.children[0]);
    var rig = jsCache[monId];
    jsMount.add(rig);

    // Align monster's face cleanly to jsCam (y = 1.65)
    var focusY = (monId === 'tiyanak') ? 1.52 : (monId === 'manananggal') ? 2.05 : (monId === 'diwata') ? 2.15 : 2.18;
    rig.position.set(0, 1.65 - focusY + (rig.userData.baseY || 0), 0);
    rig.rotation.set(0, 0, 0);

    jsState.active = true;
    jsState.t = 0;
    jsState.startedAt = Date.now();
    jsState.dur = Math.max(0.25, (durMs || 520) / 1000);
    jsState.type = type || 'lunge';
    jsState.monId = monId;
    jsState.rig = rig;
    if (jsKeyLight) jsKeyLight.color.setHex(type === 'shadow' ? 0x6688aa : 0xff2a14);
  };

  G.isJumpscare3DActive = function () { return !!jsState.active; };
  G.stopJumpscare3D = function () { jsState.active = false; };

  G.renderJumpscare3D = function (dt) {
    if (!jsState.active || !G.ren || !jsScene || !jsCam) return;
    jsState.t = (Date.now() - jsState.startedAt) / 1000;
    var u = Math.min(1, jsState.t / jsState.dur);
    if (u >= 1) { jsState.active = false; return; }

    var ease = 1 - Math.pow(1 - u, 3);
    jsCam.aspect = innerWidth / Math.max(1, innerHeight);
    jsCam.updateProjectionMatrix();

    jsMount.position.z = -2.65 + ease * 1.65;
    jsCam.position.x = (Math.random() - 0.5) * 0.08 * (1 - u * 0.4);
    jsCam.position.y = 1.65 + (Math.random() - 0.5) * 0.08 * (1 - u * 0.4);
    jsCam.rotation.z = Math.sin(u * 26) * 0.07;

    if (jsState.rig) {
      G.animateMonsterRig(jsState.rig, dt * 2.2, { phase2: jsState.monId === 'diwata' });
      var ud = jsState.rig.userData;
      if (ud.jaw) ud.jaw.rotation.x = 0.5 + Math.sin(u * 28) * 0.35;
      if (ud.armL) ud.armL.rotation.x = -0.75;
      if (ud.armR) ud.armR.rotation.x = -0.75;
    }
    G.ren.render(jsScene, jsCam);
  };
})();
