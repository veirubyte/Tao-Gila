/* ============================================================
   TAO-GILA — 3D Monsters, Sacred Coin Beam VFX, 3D Aling Nena,
   3D Spirit NPCs & Zero-Context 3D Jumpscare Stage
   ============================================================ */
(function () {
    'use strict';

    var G = window.TG;
    if (!G) return;

    var UP = new THREE.Vector3(0, 1, 0);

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
            ctx.fillStyle = tone === 'pale' ? '#857d72' : tone === 'bark' ? '#241811' : '#2c1d16';
            ctx.fillRect(0, 0, w, h);
            for (var i = 0; i < 180; i++) {
                ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.24)' : 'rgba(105,82,64,0.14)';
                ctx.beginPath();
                ctx.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 1 + Math.random() * 4, Math.random() * 3, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.strokeStyle = tone === 'pale' ? 'rgba(95,24,30,0.36)' : 'rgba(110,16,12,0.34)';
            ctx.lineWidth = 1.2;
            for (var v = 0; v < 12; v++) {
                ctx.beginPath(); var vx = Math.random() * w, vy = Math.random() * h; ctx.moveTo(vx, vy);
                for (var s = 0; s < 5; s++) { vx += (Math.random() - 0.5) * 26; vy += (Math.random() - 0.5) * 26; ctx.lineTo(vx, vy); }
                ctx.stroke();
            }
        });
    }

    function boneTex() {
        return makeTex('bone', 128, 128, function (ctx, w, h) {
            ctx.fillStyle = '#c2b08e'; ctx.fillRect(0, 0, w, h);
            for (var i = 0; i < 100; i++) {
                ctx.fillStyle = 'rgba(40,26,12,' + (0.06 + Math.random() * 0.14) + ')';
                ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 2 + Math.random() * 14);
            }
            ctx.strokeStyle = 'rgba(20,10,5,0.48)'; ctx.lineWidth = 1.1;
            for (var f = 0; f < 7; f++) {
                ctx.beginPath(); var fx = Math.random() * w, fy = Math.random() * h; ctx.moveTo(fx, fy);
                for (var k = 0; k < 4; k++) { fx += (Math.random() - 0.5) * 24; fy += (Math.random() - 0.5) * 24; ctx.lineTo(fx, fy); }
                ctx.stroke();
            }
        });
    }

    function wingTex() {
        return makeTex('wing', 128, 128, function (ctx, w, h) {
            var g = ctx.createLinearGradient(0, 0, w, h);
            g.addColorStop(0, '#3e0c14'); g.addColorStop(1, '#150408');
            ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(145,28,36,0.46)'; ctx.lineWidth = 1.5;
            for (var v = 0; v < 12; v++) {
                ctx.beginPath(); ctx.moveTo(0, (v / 12) * h);
                ctx.quadraticCurveTo(w * 0.5, (v / 12) * h + (Math.random() - 0.5) * 26, w, Math.random() * h);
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
            for (var d = 0; d < 90; d++) {
                ctx.fillStyle = 'rgba(0,0,0,0.18)';
                ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 2 + Math.random() * 5);
            }
        });
    }

    /* ---------- GEOMETRY & SCULPTING HELPERS ---------- */
    function addM(parent, geo, mat, pos, rot, scl) {
        var m = new THREE.Mesh(geo, mat);
        if (pos) m.position.set(pos[0], pos[1], pos[2]);
        if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
        if (scl) m.scale.set(scl[0], scl[1], scl[2]);
        parent.add(m);
        return m;
    }

    function sculptGeo(geo, fn) {
        var pos = geo.attributes.position;
        var v = new THREE.Vector3();
        for (var i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i);
            fn(v, i);
            pos.setXYZ(i, v.x, v.y, v.z);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        return geo;
    }

    function addLimb(parent, p1, p2, r1, r2, mat, jointR, seg) {
        var a = new THREE.Vector3(p1[0], p1[1], p1[2]);
        var b = new THREE.Vector3(p2[0], p2[1], p2[2]);
        var d = b.clone().sub(a);
        var len = Math.max(d.length(), 0.0001);
        var m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, seg || 8), mat);
        m.position.copy(a.clone().add(b).multiplyScalar(0.5));
        m.quaternion.setFromUnitVectors(UP, d.normalize());
        parent.add(m);
        if (jointR && jointR > 0) {
            addM(parent, new THREE.SphereGeometry(jointR, 8, 8), mat, p1);
        }
        return m;
    }

    function addEye(parent, x, y, z, color, size, noGlow) {
        var r = size || 0.04;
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

    function addClawHand(parent, wristPos, mat, boneM, palmR, count, len, fingerPitch) {
        var hand = new THREE.Group();
        hand.position.set(wristPos[0], wristPos[1], wristPos[2]);
        addM(hand, new THREE.SphereGeometry(palmR, 8, 7), mat, [0, 0, 0], [0, 0, 0], [1.05, 0.7, 1.2]);
        var n = count || 4, cl = len || 0.16, fp = fingerPitch !== undefined ? fingerPitch : 0.75;
        for (var i = 0; i < n; i++) {
            var frac = n === 1 ? 0 : (i / (n - 1) - 0.5);
            var ox = frac * palmR * 2.1;
            var oz = palmR * 0.45 - Math.abs(frac) * palmR * 0.25;
            addM(hand, new THREE.CylinderGeometry(palmR * 0.26, palmR * 0.18, cl * 0.52, 5), mat, [ox, -cl * 0.18, oz], [fp * 0.5, 0, frac * 0.2]);
            addM(hand, new THREE.ConeGeometry(palmR * 0.22, cl * 0.65, 5), boneM, [ox * 1.1, -cl * 0.52, oz + 0.045], [Math.PI * fp, 0, frac * 0.25]);
        }
        parent.add(hand);
        return hand;
    }

    function makeBatWingShape(span, chord, sideSign) {
        var s = sideSign;
        var sh = new THREE.Shape();
        sh.moveTo(0, 0);
        sh.lineTo(s * span * 0.45, chord * 0.24);
        sh.lineTo(s * span, chord * 0.08);
        sh.quadraticCurveTo(s * span * 0.84, -chord * 0.44, s * span * 0.68, -chord * 0.66);
        sh.quadraticCurveTo(s * span * 0.50, -chord * 0.34, s * span * 0.35, -chord * 0.68);
        sh.quadraticCurveTo(s * span * 0.18, -chord * 0.38, 0, -chord * 0.56);
        sh.closePath();
        return new THREE.ShapeGeometry(sh, 8);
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
            heartY: 1.65,
            elapsed: 0,
            recoilT: 0,
            lungeT: 0
        };
        root.userData = ud;

        var bTex = boneTex();
        var boneM = new THREE.MeshStandardMaterial({ map: bTex, bumpMap: bTex, bumpScale: 0.025, roughness: 0.68 });
        var toothGeo = new THREE.ConeGeometry(0.015, 0.056, 5);

        if (id === 'tikbalang') {
            ud.heartY = 1.62;
            var hDark = hideTex('dark');
            var skinM = new THREE.MeshStandardMaterial({ map: hDark, bumpMap: hDark, bumpScale: 0.032, roughness: 0.86 });
            var hoofM = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.38, metalness: 0.32 });
            var ropeM = new THREE.MeshStandardMaterial({ map: clothTex('#523d22', '#261a0c'), roughness: 0.96 });
            var ragM = new THREE.MeshStandardMaterial({ map: clothTex('#26140c', '#120905'), roughness: 0.95, side: THREE.DoubleSide });
            ud.hitFlashMats.push(skinM, boneM);

            // Digitigrade reverse-hock equine legs & cloven hooves
            [-0.24, 0.24].forEach(function (lx) {
                var sx = lx > 0 ? 0.03 : -0.03;
                addLimb(root, [lx, 1.12, 0.02], [lx + sx, 0.72, 0.14], 0.115, 0.088, skinM, 0.105, 8);
                addLimb(root, [lx + sx, 0.72, 0.14], [lx + sx * 1.2, 0.38, -0.11], 0.082, 0.056, skinM, 0.075, 7);
                addLimb(root, [lx + sx * 1.2, 0.38, -0.11], [lx + sx * 0.5, 0.11, 0.03], 0.052, 0.044, skinM, 0.055, 7);
                addM(root, new THREE.CylinderGeometry(0.052, 0.074, 0.11, 8), hoofM, [lx + sx * 0.4, 0.055, 0.04]);
            });

            // Pelvis & frayed tapis loincloth
            addM(root, new THREE.CylinderGeometry(0.23, 0.18, 0.26, 9), ragM, [0, 1.14, 0.01]);
            for (var lp = 0; lp < 6; lp++) {
                var ang = (lp / 6) * Math.PI * 2;
                addM(root, new THREE.PlaneGeometry(0.24, 0.44), ragM, [Math.sin(ang) * 0.19, 0.92, Math.cos(ang) * 0.17], [0.14, ang, 0]);
            }

            // Sculpted gaunt ribcage torso + natural sloped trapezius shoulders (no sharp wedge!)
            ud.torso.position.set(0, 1.24, 0);
            root.add(ud.torso);
            var chestGeo = sculptGeo(new THREE.CylinderGeometry(0.28, 0.18, 0.76, 16, 8), function (v) {
                var h = (v.y + 0.38) / 0.76;
                var taperTop = h > 0.78 ? (1.0 - (h - 0.78) * 1.45) : 1.0;
                var waist = 1.0 - 0.22 * Math.sin(h * Math.PI * 0.85);
                var latFlare = Math.sin(h * Math.PI) * 0.28;
                v.x *= (0.76 + latFlare) * waist * taperTop;
                v.z *= (0.72 + Math.sin(h * Math.PI) * 0.22) * taperTop;
                if (v.z < -0.05 && Math.abs(v.x) < 0.06) v.z -= 0.045;
            });
            addM(ud.torso, chestGeo, skinM, [0, 0.38, 0], [0.18, 0, 0]);
            // Arched muscular neck connecting torso cleanly to skull
            addLimb(ud.torso, [0, 0.66, 0.02], [0, 0.90, 0.14], 0.125, 0.098, skinM, 0.11, 9);
            [-0.23, 0.23].forEach(function (sx) {
                addM(ud.torso, new THREE.SphereGeometry(0.11, 10, 9), skinM, [sx, 0.65, 0.04], [0, 0, 0], [1.05, 0.92, 0.95]);
            });
            for (var rb = 0; rb < 5; rb++) {
                addM(ud.torso, new THREE.TorusGeometry(0.215 - rb * 0.015, 0.018, 6, 12, Math.PI * 1.15), boneM,
                    [0, 0.56 - rb * 0.085, 0.075], [Math.PI / 2 + 0.12, 0, Math.PI * 0.92]);
            }
            for (var sp = 0; sp < 6; sp++) {
                addM(ud.torso, new THREE.ConeGeometry(0.032, 0.12, 5), boneM, [0, 0.68 - sp * 0.1, -0.17 - sp * 0.01], [-0.95, 0, 0]);
            }
            // Hemp collar & broken halter
            addM(ud.torso, new THREE.TorusGeometry(0.18, 0.03, 7, 16), ropeM, [0, 0.74, 0.04], [Math.PI / 2 + 0.2, 0, 0]);

            // Jointed asymmetrical clawed arms posed with raised menacing forearms visible above dialogue
            ud.armL.position.set(-0.27, 0.65, 0.05);
            ud.armR.position.set(0.27, 0.65, 0.05);
            ud.torso.add(ud.armL); ud.torso.add(ud.armR);
            [ud.armL, ud.armR].forEach(function (ag, idx) {
                var s = idx ? 1 : -1;
                var elbow = [s * 0.15, -0.34, 0.10];
                var wrist = [s * 0.09, -0.60, 0.38];
                addLimb(ag, [0, 0, 0], elbow, 0.082, 0.058, skinM, 0.085, 7);
                addLimb(ag, elbow, wrist, 0.056, 0.042, skinM, 0.058, 7);
                addClawHand(ag, wrist, skinM, boneM, 0.052, 4, 0.20, 0.85);
            });

            // Sculpted equine cranium + hinged jaw (angled 3/4 so snout silhouette reads dramatically!)
            var head = new THREE.Group();
            head.position.set(0, 0.88, 0.15);
            head.rotation.set(0.12, 0.34, 0);
            ud.torso.add(head);
            ud.head = head;
            var skullGeo = sculptGeo(new THREE.SphereGeometry(0.24, 16, 14), function (v) {
                v.x *= 0.68;
                v.y *= 0.86;
                if (v.z > 0.04) {
                    var ext = v.z - 0.04;
                    v.z += ext * 1.45;
                    v.y -= ext * 0.42;
                    v.x *= Math.max(0.45, 1.0 - ext * 0.85);
                }
                // Orbital hollows
                if (v.z > 0.02 && v.z < 0.16 && Math.abs(v.x) > 0.08 && v.y > 0.01) {
                    v.x *= 0.88;
                }
                // Flared muzzle nostrils
                if (v.z > 0.36 && Math.abs(v.x) > 0.05) v.x *= 1.18;
            });
            addM(head, skullGeo, skinM, [0, 0.05, 0.10]);
            // Cheekbone ridges & brow
            [-0.10, 0.10].forEach(function (cx) {
                addM(head, new THREE.ConeGeometry(0.055, 0.26, 5), skinM, [cx, 0.29, -0.02], [-0.15, 0, cx > 0 ? -0.22 : 0.22]);
                addM(head, new THREE.SphereGeometry(0.05, 7, 7), skinM, [cx * 1.05, 0.03, 0.18], [0, 0, 0], [0.9, 0.7, 1.6]);
            });
            for (var mn = 0; mn < 9; mn++) {
                addM(head, new THREE.ConeGeometry(0.045, 0.22, 4), hoofM,
                    [(mn % 2 ? 0.02 : -0.02), 0.24 - mn * 0.075, -0.10 - mn * 0.025], [-0.85, 0, (mn % 2 ? 0.15 : -0.15)]);
            }
            var jaw = new THREE.Group();
            jaw.position.set(0, -0.05, 0.12);
            var jawGeo = sculptGeo(new THREE.SphereGeometry(0.16, 12, 8), function (v) {
                v.x *= 0.56; v.y *= 0.38; v.z = v.z * 1.65 + 0.16;
            });
            addM(jaw, jawGeo, boneM, [0, -0.02, 0.02]);
            for (var tk = 0; tk < 5; tk++) {
                addM(jaw, toothGeo, boneM, [-0.055 + tk * 0.027, 0.03, 0.24 + (tk === 2 ? 0.04 : 0)], [0, 0, 0]);
                addM(head, toothGeo, boneM, [-0.055 + tk * 0.027, -0.05, 0.34 + (tk === 2 ? 0.04 : 0)], [Math.PI, 0, 0]);
            }
            head.add(jaw);
            ud.jaw = jaw;
            ud.eyes.push(addEye(head, -0.095, 0.085, 0.22, 0xff2a14, 0.042, opts.noGlow));
            ud.eyes.push(addEye(head, 0.095, 0.085, 0.22, 0xff2a14, 0.042, opts.noGlow));

            if (opts.stageProps) {
                var bamM = new THREE.MeshStandardMaterial({ color: 0x1b2612, roughness: 0.9 });
                [[-1.65, -0.25, 0.08], [-1.35, 0.45, -0.06], [1.65, -0.2, -0.07], [1.38, 0.48, 0.05]].forEach(function (bp) {
                    addM(root, new THREE.CylinderGeometry(0.055, 0.07, 3.0, 6), bamM, [bp[0], 1.5, bp[1]], [0, 0, bp[2]]);
                });
            }

        } else if (id === 'tiyanak') {
            ud.heartY = 1.35;
            var hPale = hideTex('pale');
            var ashM = new THREE.MeshStandardMaterial({ map: hPale, bumpMap: hPale, bumpScale: 0.028, color: 0x9aa28e, roughness: 0.84 });
            var deskWoodM = new THREE.MeshStandardMaterial({ color: 0x3b2413, roughness: 0.88 });
            var darkWoodM = new THREE.MeshStandardMaterial({ color: 0x241509, roughness: 0.92 });
            var lampinM = new THREE.MeshStandardMaterial({ map: clothTex('#54483a', '#4d0a0c'), roughness: 0.95, side: THREE.DoubleSide });
            ud.hitFlashMats.push(ashM);

            // Weathered Barrio School wooden desk pedestal (y = 0..0.82)
            addM(root, new THREE.BoxGeometry(1.22, 0.065, 0.74), deskWoodM, [0, 0.82, 0]);
            addM(root, new THREE.BoxGeometry(1.08, 0.24, 0.60), darkWoodM, [0, 0.66, 0]);
            [[-0.51, -0.29], [0.51, -0.29], [-0.51, 0.29], [0.51, 0.29]].forEach(function (lp) {
                addM(root, new THREE.BoxGeometry(0.065, 0.80, 0.065), darkWoodM, [lp[0], 0.40, lp[1]]);
            });
            // Glinting glass marble (holen) & chalk on desk top
            var marbleMat = new THREE.MeshStandardMaterial({ color: 0x55d4ff, emissive: 0x114466, roughness: 0.15, metalness: 0.2 });
            addM(root, new THREE.SphereGeometry(0.032, 10, 10), marbleMat, [-0.38, 0.88, 0.26]);
            addM(root, new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6), boneM, [0.40, 0.865, 0.22], [0, 0.5, Math.PI / 2]);

            if (opts.stageProps) {
                addM(root, new THREE.BoxGeometry(0.45, 0.58, 0.03), darkWoodM, [-0.72, 0.29, 0.28], [-0.22, 0.4, 0.12]);
            }

            // Hunched feral spine-ridged child figure (y = 0.86..1.98)
            ud.torso.position.set(0, 0.92, 0.0);
            root.add(ud.torso);
            var tTorsoGeo = sculptGeo(new THREE.SphereGeometry(0.24, 14, 12), function (v) {
                v.y *= 1.32; v.z *= 0.88;
                if (v.z < -0.04 && Math.abs(v.x) < 0.06) v.z -= 0.06;
            });
            addM(ud.torso, tTorsoGeo, lampinM, [0, 0.25, 0], [0.30, 0, 0]);
            for (var sp2 = 0; sp2 < 4; sp2++) {
                addM(ud.torso, new THREE.ConeGeometry(0.022, 0.075, 4), boneM, [0, 0.46 - sp2 * 0.09, -0.14 - sp2 * 0.02], [-1.05, 0, 0]);
            }
            // Crouched jointed hind legs gripping desk edges
            [-0.22, 0.22].forEach(function (lx) {
                var sx = lx > 0 ? 0.08 : -0.08;
                addLimb(ud.torso, [lx * 0.6, 0.04, -0.02], [lx + sx, 0.24, 0.14], 0.065, 0.048, ashM, 0.06, 7);
                addLimb(ud.torso, [lx + sx, 0.24, 0.14], [lx, -0.05, 0.28], 0.048, 0.036, ashM, 0.048, 7);
                addClawHand(ud.torso, [lx, -0.06, 0.30], ashM, boneM, 0.038, 3, 0.11, 0.95);
            });

            // Spindly jointed arms gripping desk front
            ud.armL.position.set(-0.24, 0.42, 0.06);
            ud.armR.position.set(0.24, 0.42, 0.06);
            ud.torso.add(ud.armL); ud.torso.add(ud.armR);
            [ud.armL, ud.armR].forEach(function (ag, idx) {
                var s = idx ? 1 : -1;
                var elbow = [s * 0.14, -0.10, 0.08];
                var wrist = [s * 0.06, -0.44, 0.28];
                addLimb(ag, [0, 0, 0], elbow, 0.052, 0.038, ashM, 0.052, 7);
                addLimb(ag, elbow, wrist, 0.038, 0.028, ashM, 0.04, 7);
                addClawHand(ag, wrist, ashM, boneM, 0.042, 4, 0.15, 0.88);
            });

            // Oversized cracked infant skull & wide fang jaw
            var head = new THREE.Group();
            head.position.set(0, 0.62, 0.10);
            ud.torso.add(head);
            ud.head = head;
            var tSkull = sculptGeo(new THREE.SphereGeometry(0.26, 16, 14), function (v) {
                v.x *= 1.04; v.y *= 1.12; v.z *= 1.06;
                if (v.y < -0.04 && Math.abs(v.x) > 0.08) v.x *= 0.85;
                if (v.y > 0.08 && Math.abs(v.x) < 0.08 && v.z > 0.16) v.z += 0.03;
            });
            addM(head, tSkull, ashM, [0, 0.12, 0]);
            var hairMatT = new THREE.MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.95 });
            for (var wh = 0; wh < 5; wh++) {
                addM(head, new THREE.ConeGeometry(0.022, 0.20, 4), hairMatT, [-0.10 + wh * 0.05, 0.34, -0.03], [-0.4, 0, (wh - 2) * 0.3]);
            }
            var jaw = new THREE.Group();
            jaw.position.set(0, -0.01, 0.12);
            var tJawGeo = sculptGeo(new THREE.SphereGeometry(0.17, 12, 8), function (v) {
                v.x *= 1.05; v.y *= 0.44; v.z = v.z * 0.85 + 0.05;
            });
            addM(jaw, tJawGeo, ashM, [0, -0.05, 0.04]);
            for (var ti = 0; ti < 7; ti++) {
                addM(jaw, toothGeo, boneM, [-0.105 + ti * 0.035, 0.01, 0.16], [0, 0, 0]);
                addM(head, toothGeo, boneM, [-0.105 + ti * 0.035, 0.01, 0.24], [Math.PI, 0, 0]);
            }
            head.add(jaw);
            ud.jaw = jaw;
            ud.eyes.push(addEye(head, -0.095, 0.14, 0.24, 0x66ff33, 0.046, opts.noGlow));
            ud.eyes.push(addEye(head, 0.095, 0.14, 0.24, 0xff2211, 0.046, opts.noGlow));

        } else if (id === 'manananggal') {
            ud.baseY = 1.48;
            ud.heartY = 1.72;
            root.position.y = ud.baseY;
            var hPale2 = hideTex('pale');
            var wTex = wingTex();
            var paleM = new THREE.MeshStandardMaterial({ map: hPale2, bumpMap: hPale2, bumpScale: 0.03, color: 0x8f837b, roughness: 0.80 });
            var camisaM = new THREE.MeshStandardMaterial({ map: clothTex('#2e251e', '#4f0c12'), roughness: 0.92, side: THREE.DoubleSide });
            var hairM = new THREE.MeshStandardMaterial({ color: 0x0a0809, roughness: 0.95, side: THREE.DoubleSide });
            var wingM = new THREE.MeshStandardMaterial({ map: wTex, bumpMap: wTex, bumpScale: 0.025, roughness: 0.74, side: THREE.DoubleSide });
            var visceraM = new THREE.MeshStandardMaterial({ color: 0x660b14, roughness: 0.36 });
            ud.hitFlashMats.push(paleM, wingM);

            ud.torso.position.set(0, 0, 0);
            root.add(ud.torso);
            var mTorsoGeo = sculptGeo(new THREE.CylinderGeometry(0.24, 0.16, 0.64, 12, 5), function (v) {
                var h = (v.y + 0.32) / 0.64;
                v.x *= 0.88 + h * 0.25;
                v.z *= 0.78 + Math.sin(h * Math.PI) * 0.15;
            });
            addM(ud.torso, mTorsoGeo, camisaM, [0, 0.24, 0], [0.16, 0, 0]);
            for (var mrb = 0; mrb < 3; mrb++) {
                addM(ud.torso, new THREE.TorusGeometry(0.16 - mrb * 0.015, 0.014, 5, 10, Math.PI), boneM, [0, 0.12 - mrb * 0.06, 0.06], [Math.PI / 2, 0, Math.PI]);
            }

            // Severed lumbar spine & 9 trailing viscera tendrils below waist
            ud.extra.tendrils = [];
            for (var tr = 0; tr < 9; tr++) {
                var tg = new THREE.Group();
                var ang = (tr / 9) * Math.PI * 2;
                tg.position.set(Math.cos(ang) * 0.12, -0.05, Math.sin(ang) * 0.09);
                var segLen = 0.26 + (tr % 3) * 0.09;
                addM(tg, new THREE.CylinderGeometry(0.026, 0.014, segLen, 6), tr === 0 ? boneM : visceraM, [0, -segLen * 0.5, 0]);
                addM(tg, new THREE.CylinderGeometry(0.014, 0.006, segLen * 0.9, 5), visceraM, [0, -segLen * 1.4, 0.04], [0.22, 0, 0]);
                ud.torso.add(tg);
                ud.extra.tendrils.push(tg);
            }

            // Sculpted gaunt skull, flowing hair swirls & flickering tongue
            var head = new THREE.Group();
            head.position.set(0, 0.68, 0.12);
            ud.torso.add(head);
            ud.head = head;
            var mHeadGeo = sculptGeo(new THREE.SphereGeometry(0.19, 14, 12), function (v) {
                v.x *= 0.86; v.y *= 1.18; v.z *= 0.94;
                if (v.y < 0.0 && Math.abs(v.x) > 0.06) v.x *= 0.78;
            });
            addM(head, mHeadGeo, paleM, [0, 0.06, 0]);
            for (var hr = 0; hr < 11; hr++) {
                var hx = -0.18 + hr * 0.036;
                var hBlade = new THREE.PlaneGeometry(0.075, 0.68, 1, 4);
                sculptGeo(hBlade, function (v) {
                    var t = (0.34 - v.y) / 0.68;
                    v.z -= t * t * 0.22;
                    v.x *= Math.max(0.25, 1 - t * 0.5);
                });
                addM(head, hBlade, hairM, [hx, -0.06, -0.10], [0.20, 0, (hr - 5) * 0.09]);
            }
            var tongue = addM(head, new THREE.CylinderGeometry(0.015, 0.006, 0.58, 6), visceraM, [0, -0.17, 0.21], [Math.PI * 0.42, 0, 0]);
            ud.extra.tongue = tongue;
            ud.eyes.push(addEye(head, -0.072, 0.09, 0.17, 0xff1e2a, 0.036, opts.noGlow));
            ud.eyes.push(addEye(head, 0.072, 0.09, 0.17, 0xff1e2a, 0.036, opts.noGlow));

            // Reaching jointed arms
            ud.armL.position.set(-0.25, 0.48, 0.06);
            ud.armR.position.set(0.25, 0.48, 0.06);
            ud.torso.add(ud.armL); ud.torso.add(ud.armR);
            [ud.armL, ud.armR].forEach(function (ag, idx) {
                var s = idx ? 1 : -1;
                var elbow = [s * 0.14, -0.16, 0.16];
                var wrist = [s * 0.22, -0.26, 0.42];
                addLimb(ag, [0, 0, 0], elbow, 0.052, 0.038, paleM, 0.052, 7);
                addLimb(ag, elbow, wrist, 0.038, 0.028, paleM, 0.04, 7);
                addClawHand(ag, wrist, paleM, boneM, 0.038, 4, 0.16, 0.72);
            });

            // 2-Joint Articulated Scalloped ShapeGeometry Bat Wings
            ud.wingL.position.set(-0.18, 0.46, -0.11);
            ud.wingR.position.set(0.18, 0.46, -0.11);
            ud.torso.add(ud.wingL); ud.torso.add(ud.wingR);
            ud.extra.foreWings = [];
            [ud.wingL, ud.wingR].forEach(function (wg, idx) {
                var s = idx ? 1 : -1;
                // Inner arm wing
                var innerShape = new THREE.Shape();
                innerShape.moveTo(0, 0);
                innerShape.lineTo(s * 0.72, 0.24);
                innerShape.lineTo(s * 0.76, -0.58);
                innerShape.quadraticCurveTo(s * 0.36, -0.34, 0, -0.56);
                innerShape.closePath();
                addM(wg, new THREE.ShapeGeometry(innerShape, 6), wingM, [0, 0, -0.02]);
                addLimb(wg, [0, 0, 0], [s * 0.72, 0.24, -0.01], 0.034, 0.024, boneM, 0.036, 6);

                // Outer articulated wrist + 4 finger spars
                var fore = new THREE.Group();
                fore.position.set(s * 0.72, 0.24, -0.01);
                var outerGeo = makeBatWingShape(1.12, 0.94, s);
                addM(fore, outerGeo, wingM, [0, 0, 0]);
                // Hooked wing-thumb claw
                addM(fore, new THREE.ConeGeometry(0.02, 0.14, 5), boneM, [s * 0.03, 0.08, 0.02], [0, 0, s * -0.25]);
                // Radiating wing-finger bones
                [[s * 1.12, 0.08, 0.01], [s * 0.78, -0.60, 0.01], [s * 0.40, -0.62, 0.01], [s * 0.04, -0.78, 0.01]].forEach(function (tip) {
                    addLimb(fore, [0, 0, 0], tip, 0.022, 0.008, boneM, 0.024, 5);
                });
                wg.add(fore);
                ud.extra.foreWings.push({ grp: fore, side: s });
            });

            if (opts.stageProps) {
                var altarM = new THREE.MeshStandardMaterial({ color: 0x262020, roughness: 0.92 });
                addM(root, new THREE.BoxGeometry(1.5, 0.56, 0.7), altarM, [0, -1.20, -0.1]);
                addM(root, new THREE.CylinderGeometry(0.04, 0.05, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0xddd4b4 }), [-0.55, -0.80, -0.1]);
                addM(root, new THREE.CylinderGeometry(0.04, 0.05, 0.20, 8), new THREE.MeshStandardMaterial({ color: 0xddd4b4 }), [0.52, -0.82, -0.05]);
            }

        } else if (id === 'kapre') {
            ud.heartY = 1.82;
            var hBark = hideTex('bark');
            var barkSkinM = new THREE.MeshStandardMaterial({ map: hBark, bumpMap: hBark, bumpScale: 0.045, roughness: 0.94 });
            var mossM = new THREE.MeshStandardMaterial({ color: 0x1e2c15, roughness: 0.96 });
            var hairKMat = new THREE.MeshStandardMaterial({ color: 0x0d0a08, roughness: 0.98 });
            var wrapM = new THREE.MeshStandardMaterial({ map: clothTex('#212a18', '#15180d'), roughness: 0.95 });
            ud.hitFlashMats.push(barkSkinM);

            // Muscular pillared bark legs + gnarled bare 4-toed feet
            [-0.31, 0.31].forEach(function (lx) {
                addLimb(root, [lx * 0.9, 1.12, 0], [lx, 0.56, 0.06], 0.21, 0.16, barkSkinM, 0.18, 9);
                addLimb(root, [lx, 0.56, 0.06], [lx, 0.10, 0.0], 0.16, 0.14, barkSkinM, 0.15, 8);
                addM(root, new THREE.SphereGeometry(0.15, 8, 7), barkSkinM, [lx, 0.08, 0.08], [0, 0, 0], [1.0, 0.55, 1.5]);
                for (var toe = 0; toe < 4; toe++) {
                    addM(root, new THREE.ConeGeometry(0.025, 0.09, 5), boneM, [lx - 0.09 + toe * 0.06, 0.045, 0.24], [Math.PI * 0.52, 0, 0]);
                }
            });
            addM(root, new THREE.CylinderGeometry(0.42, 0.36, 0.38, 10), wrapM, [0, 1.12, 0]);

            // Broad sculpted bark-and-moss V-tapered torso with natural rounded traps & shoulders
            ud.torso.position.set(0, 1.26, 0);
            root.add(ud.torso);
            var kTorsoGeo = sculptGeo(new THREE.CylinderGeometry(0.48, 0.34, 0.98, 16, 8), function (v) {
                var h = (v.y + 0.49) / 0.98;
                var roundCap = h > 0.80 ? (1.0 - (h - 0.80) * 1.45) : 1.0;
                var trapCurve = 0.86 + Math.sin(h * Math.PI * 0.92) * 0.34;
                v.x *= trapCurve * roundCap;
                v.z *= (0.85 + Math.sin(h * Math.PI) * 0.22) * roundCap;
                if (v.z > 0.1 && h > 0.48) v.z += 0.09 * Math.cos(v.x * 2.4);
            });
            addM(ud.torso, kTorsoGeo, barkSkinM, [0, 0.49, 0], [0.08, 0, 0]);
            [-0.44, 0.44].forEach(function (sx) {
                addM(ud.torso, new THREE.SphereGeometry(0.20, 10, 9), barkSkinM, [sx, 0.84, 0.03], [0, 0, 0], [1.05, 0.92, 0.95]);
                addM(ud.torso, new THREE.SphereGeometry(0.11, 7, 7), mossM, [sx * 0.82, 0.93, -0.02]);
            });
            addM(ud.torso, new THREE.TorusGeometry(0.39, 0.042, 6, 16), mossM, [0, 0.54, 0.02], [0.4, 0, 0.65]);

            // Craggy sculpted face, heavy brow ridge & multi-strand tangled beard
            var head = new THREE.Group();
            head.position.set(0, 1.08, 0.08);
            ud.torso.add(head);
            ud.head = head;
            var kSkullGeo = sculptGeo(new THREE.SphereGeometry(0.31, 14, 12), function (v) {
                v.x *= 0.94; v.y *= 1.08; v.z *= 1.04;
                if (v.z > 0.14 && v.y > 0.06 && v.y < 0.22) v.z += 0.09; // heavy brow
                if (v.z > 0.20 && v.y > -0.04 && v.y < 0.08 && Math.abs(v.x) < 0.08) v.z += 0.08; // broad nose
            });
            addM(head, kSkullGeo, barkSkinM, [0, 0.10, 0]);
            for (var sh = 0; sh < 7; sh++) {
                var bx = -0.15 + sh * 0.05;
                addM(head, new THREE.ConeGeometry(0.052, 0.34 + (sh % 2) * 0.08, 5), hairKMat, [bx, -0.14, 0.22 - Math.abs(bx) * 0.3], [Math.PI - 0.12, 0, (sh - 3) * 0.1]);
            }
            for (var sh2 = 0; sh2 < 7; sh2++) {
                addM(head, new THREE.ConeGeometry(0.08, 0.26, 5), hairKMat, [-0.18 + sh2 * 0.06, 0.36, -0.06], [-0.45, 0, (sh2 - 3) * 0.18]);
            }
            ud.eyes.push(addEye(head, -0.105, 0.12, 0.28, 0xff8822, 0.046, opts.noGlow));
            ud.eyes.push(addEye(head, 0.105, 0.12, 0.28, 0xff8822, 0.046, opts.noGlow));

            // Thick jointed arms + 5-fingered gnarled hands
            ud.armL.position.set(-0.60, 0.86, 0.04);
            ud.armR.position.set(0.60, 0.86, 0.04);
            ud.torso.add(ud.armL); ud.torso.add(ud.armR);
            var elbowL = [-0.12, -0.44, 0.10], wristL = [-0.16, -0.82, 0.32];
            addLimb(ud.armL, [0, 0, 0], elbowL, 0.145, 0.115, barkSkinM, 0.14, 8);
            addLimb(ud.armL, elbowL, wristL, 0.11, 0.088, barkSkinM, 0.11, 8);
            addClawHand(ud.armL, wristL, barkSkinM, boneM, 0.095, 5, 0.18, 0.85);
            // Knotted Balete branch held in left hand
            addM(ud.armL, new THREE.CylinderGeometry(0.032, 0.055, 0.95, 6), mossM, [-0.18, -0.92, 0.42], [1.2, 0, 0.15]);

            var elbowR = [0.10, -0.40, 0.18], wristR = [-0.08, -0.52, 0.56];
            addLimb(ud.armR, [0, 0, 0], elbowR, 0.145, 0.115, barkSkinM, 0.14, 8);
            addLimb(ud.armR, elbowR, wristR, 0.11, 0.088, barkSkinM, 0.11, 8);
            addClawHand(ud.armR, wristR, barkSkinM, boneM, 0.09, 5, 0.16, 0.58);

            // Giant smoldering rolled Tabako cigar + ember + rising smoke puffs
            addM(ud.armR, new THREE.CylinderGeometry(0.052, 0.062, 0.62, 9), new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.9 }), [-0.08, -0.44, 0.78], [Math.PI * 0.42, 0, 0.26]);
            var emberTip = addM(ud.armR, new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4500 }), [-0.15, -0.37, 1.07]);
            ud.extra.ember = emberTip;
            if (!opts.noGlow && G.glowTex) {
                var eh = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.glowTex(), color: 0xff5511, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
                eh.scale.set(0.65, 0.65, 1); emberTip.add(eh);
                var emberPt = new THREE.PointLight(0xff6618, 1.35, 2.6);
                emberTip.add(emberPt);
            }
            var smokePuffs = [];
            var smokeMat = new THREE.MeshBasicMaterial({ color: 0x767c76, transparent: true, opacity: 0.16, depthWrite: false });
            for (var sp3 = 0; sp3 < 5; sp3++) {
                smokePuffs.push(addM(ud.armR, new THREE.SphereGeometry(0.048 + sp3 * 0.015, 7, 7), smokeMat, [-0.15 + sp3 * 0.05, -0.24 + sp3 * 0.18, 1.06]));
            }
            ud.extra.smoke = smokePuffs;

            if (opts.stageProps) {
                for (var rt = 0; rt < 4; rt++) {
                    var ra = (rt / 4) * Math.PI * 2 + 0.5;
                    var pMid = [Math.cos(ra) * 0.95, 0.07, Math.sin(ra) * 0.90];
                    addLimb(root, [Math.cos(ra) * 0.35, 0.16, Math.sin(ra) * 0.35], pMid, 0.11, 0.07, barkSkinM, 0.07, 6);
                    addLimb(root, pMid, [Math.cos(ra + 0.18) * 1.45, 0.01, Math.sin(ra + 0.18) * 1.35], 0.068, 0.03, barkSkinM, 0.055, 6);
                }
            }

        } else {
            // Diwata ng Dilim — sculpted Filipiniana terno deity with kintsugi obsidian mask & dual rotating sun halos
            ud.baseY = 1.12;
            ud.heartY = 1.75;
            root.position.y = ud.baseY;
            var gownM = new THREE.MeshStandardMaterial({ map: clothTex('#150a1e', '#3a2410'), roughness: 0.76, side: THREE.DoubleSide });
            var maskM = new THREE.MeshStandardMaterial({ color: 0x1b1522, roughness: 0.28, metalness: 0.48 });
            var goldM = new THREE.MeshStandardMaterial({ color: 0xd4a440, metalness: 0.88, roughness: 0.24, emissive: 0x3b2204, emissiveIntensity: 0.45 });
            var hairD = new THREE.MeshStandardMaterial({ color: 0x09070b, roughness: 0.9, side: THREE.DoubleSide });
            ud.hitFlashMats.push(maskM, gownM);

            ud.torso.position.set(0, 0, 0);
            root.add(ud.torso);

            // Layered Filipiniana saya gown + pleated hem petals + panuelo collar + mariposa butterfly sleeves
            var skirtGeo = sculptGeo(new THREE.CylinderGeometry(0.20, 0.62, 1.38, 16, 6, true), function (v, i) {
                var ang = Math.atan2(v.x, v.z);
                if (v.y < 0.2) {
                    var fl = Math.sin(ang * 8) * 0.065;
                    v.x += Math.sin(ang) * fl;
                    v.z += Math.cos(ang) * fl;
                }
            });
            addM(ud.torso, skirtGeo, gownM, [0, -0.02, 0]);
            // Layered sheer tapis overskirt & golden embroidered sash
            addM(ud.torso, new THREE.CylinderGeometry(0.18, 0.40, 0.58, 12, 1, true), new THREE.MeshStandardMaterial({ map: clothTex('#26121e', '#5a3614'), roughness: 0.8, side: THREE.DoubleSide }), [0, 0.36, 0]);
            addM(ud.torso, new THREE.CylinderGeometry(0.17, 0.16, 0.48, 10), gownM, [0, 0.72, 0]);
            addM(ud.torso, new THREE.TorusGeometry(0.24, 0.028, 7, 16), goldM, [0, 0.90, 0.02], [Math.PI / 2 - 0.16, 0, 0]);
            [-0.33, 0.33].forEach(function (sx) {
                var sleeve = sculptGeo(new THREE.CylinderGeometry(0.24, 0.11, 0.38, 12), function (v) {
                    v.z *= 0.38;
                    if (v.y > 0.05) v.x *= 1.15;
                });
                addM(ud.torso, sleeve, gownM, [sx, 0.96, 0], [0, 0, sx > 0 ? -0.38 : 0.38]);
                addM(ud.torso, new THREE.TorusGeometry(0.21, 0.015, 6, 14), goldM, [sx, 0.96, 0.02], [0, 0, sx > 0 ? -0.38 : 0.38], [1, 1.12, 0.42]);
            });

            ud.armL.position.set(-0.28, 0.84, 0.06);
            ud.armR.position.set(0.28, 0.84, 0.06);
            ud.torso.add(ud.armL); ud.torso.add(ud.armR);
            [ud.armL, ud.armR].forEach(function (ag, idx) {
                var s = idx ? 1 : -1;
                var elbow = [s * 0.10, -0.22, 0.10];
                var wrist = [s * 0.18, -0.44, 0.28];
                addLimb(ag, [0, 0, 0], elbow, 0.044, 0.035, maskM, 0.045, 7);
                addLimb(ag, elbow, wrist, 0.035, 0.026, maskM, 0.036, 7);
                addClawHand(ag, wrist, maskM, goldM, 0.036, 4, 0.14, 0.72);
            });

            // Sculpted kintsugi obsidian face mask, swirling hair & ornate dual eclipse corona + payneta
            var head = new THREE.Group();
            head.position.set(0, 1.14, 0.04);
            ud.torso.add(head);
            ud.head = head;
            var dMaskGeo = sculptGeo(new THREE.SphereGeometry(0.185, 14, 12), function (v) {
                v.x *= 0.84; v.y *= 1.22; v.z *= 0.90;
                if (v.y < -0.05 && Math.abs(v.x) > 0.05) v.x *= 0.78;
            });
            addM(head, dMaskGeo, maskM, [0, 0.04, 0]);
            var kintsugiMats = [];
            [[-0.055, 0.02, 0.155, -0.24], [0.055, 0.02, 0.155, 0.24], [0, -0.08, 0.16, 0.12]].forEach(function (kp) {
                var km = goldM.clone();
                kintsugiMats.push(km);
                addM(head, new THREE.BoxGeometry(0.015, 0.15, 0.018), km, [kp[0], kp[1], kp[2]], [0, 0, kp[3]]);
            });
            ud.extra.kintsugiMats = kintsugiMats;

            for (var dh = 0; dh < 10; dh++) {
                var a = (dh / 10) * Math.PI - Math.PI * 0.5;
                addM(head, new THREE.PlaneGeometry(0.075, 0.52), hairD, [Math.sin(a) * 0.16, -0.04, -0.10], [0.22, a * 0.4, a * 0.35]);
            }
            ud.eyes.push(addEye(head, -0.062, 0.065, 0.16, 0xffcc44, 0.034, opts.noGlow));
            ud.eyes.push(addEye(head, 0.062, 0.065, 0.16, 0xffcc44, 0.034, opts.noGlow));

            var crown = new THREE.Group();
            crown.position.set(0, 0.16, -0.14);
            addM(crown, new THREE.TorusGeometry(0.46, 0.022, 8, 28), goldM, [0, 0, 0]);
            for (var sp4 = 0; sp4 < 12; sp4++) {
                var sa = (sp4 / 12) * Math.PI * 2;
                addM(crown, new THREE.ConeGeometry(0.028, 0.25, 5), goldM, [Math.cos(sa) * 0.56, Math.sin(sa) * 0.56, 0], [0, 0, sa - Math.PI / 2]);
            }
            var innerCrown = new THREE.Group();
            addM(innerCrown, new THREE.TorusGeometry(0.32, 0.014, 6, 20), goldM, [0, 0, 0.02]);
            crown.add(innerCrown);
            head.add(crown);
            ud.extra.crown = crown;
            ud.extra.innerCrown = innerCrown;
            ud.extra.goldMat = goldM;

            var shards = [];
            for (var sh3 = 0; sh3 < 4; sh3++) {
                var sm = new THREE.MeshStandardMaterial({ color: 0xd4a440, emissive: 0x661a00, emissiveIntensity: 0.72, roughness: 0.32 });
                var shard = addM(ud.torso, new THREE.OctahedronGeometry(0.095, 0), sm, [0, 0.72, 0]);
                shards.push({ mesh: shard, mat: sm, offset: (sh3 / 4) * Math.PI * 2 });
            }
            ud.extra.shards = shards;

            if (opts.stageProps) {
                var daisM = new THREE.MeshStandardMaterial({ color: 0x161218, roughness: 0.75 });
                addM(root, new THREE.CylinderGeometry(1.15, 1.32, 0.22, 8), daisM, [0, -1.01, 0]);
                addM(root, new THREE.CylinderGeometry(0.88, 1.0, 0.18, 8), daisM, [0, -0.84, 0]);
            }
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

        if (ud.recoilT > 0) {
            ud.recoilT = Math.max(0, ud.recoilT - dt);
            var k = ud.recoilT / 0.65;
            rig.position.z = -0.42 * Math.sin(k * Math.PI);
            if (ud.torso) ud.torso.rotation.x = -0.32 * Math.sin(k * Math.PI);
            ud.hitFlashMats.forEach(function (m) {
                if (m.emissive) {
                    m.emissive.setHex(k > 0.15 ? 0x662c0c : 0x000000);
                    m.emissiveIntensity = k > 0.15 ? 0.58 : 0;
                }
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
            ud.hitFlashMats.forEach(function (m) {
                if (m.emissiveIntensity) { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; }
            });
        }

        if (ud.id === 'tikbalang') {
            ud.torso.position.y = 1.24 + Math.sin(t * 2.2) * 0.03;
            if (ud.head) ud.head.rotation.z = Math.sin(t * 1.1) * 0.06;
            if (ud.jaw && ud.lungeT <= 0) ud.jaw.rotation.x = 0.08 + Math.max(0, Math.sin(t * 3.1)) * 0.18;
            ud.armL.rotation.z = Math.sin(t * 1.5) * 0.08;
            ud.armR.rotation.z = -Math.sin(t * 1.5) * 0.08;
        } else if (ud.id === 'tiyanak') {
            if (ud.head) {
                ud.head.rotation.z = Math.sin(t * 2.7) * 0.14 + (Math.sin(t * 19) > 0.94 ? 0.28 : 0);
                ud.head.rotation.y = Math.sin(t * 1.3) * 0.2;
            }
            if (ud.jaw && ud.lungeT <= 0) ud.jaw.rotation.x = 0.24 + Math.abs(Math.sin(t * 4.5)) * 0.28;
            ud.armL.rotation.x = Math.sin(t * 3.6) * 0.14;
            ud.armR.rotation.x = -Math.sin(t * 3.6) * 0.14;
        } else if (ud.id === 'manananggal') {
            rig.position.y = ud.baseY + Math.sin(t * 2.4) * 0.11;
            var flap = Math.sin(t * 4.2) * 0.42;
            ud.wingL.rotation.y = -0.18 + flap;
            ud.wingR.rotation.y = 0.18 - flap;
            if (ud.extra.foreWings) {
                var fold = Math.sin(t * 4.2 - 0.55) * 0.34;
                ud.extra.foreWings.forEach(function (fw) { fw.grp.rotation.y = fw.side * (0.28 - fold); });
            }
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
                    var ph = (t * 0.5 + i * 0.2) % 1;
                    pf.position.y = -0.25 + ph * 0.72;
                    pf.position.x = -0.12 + ph * 0.34 + Math.sin(t * 2 + i) * 0.05;
                    pf.scale.setScalar(0.6 + ph * 1.05);
                });
            }
        } else if (ud.id === 'diwata') {
            var p2 = !!opts.phase2;
            rig.position.y = ud.baseY + Math.sin(t * (p2 ? 3.2 : 1.7)) * 0.1;
            if (ud.extra.crown) ud.extra.crown.rotation.z = t * (p2 ? 1.4 : 0.35);
            if (ud.extra.innerCrown) ud.extra.innerCrown.rotation.z = -t * (p2 ? 2.1 : 0.55);
            if (ud.extra.kintsugiMats) {
                ud.extra.kintsugiMats.forEach(function (km) {
                    km.color.setHex(p2 ? 0xff2233 : 0xd4a440);
                    km.emissive.setHex(p2 ? 0xaa0011 : 0x3b2204);
                });
            }
            if (ud.extra.shards) {
                ud.extra.shards.forEach(function (sh) {
                    var a = t * (p2 ? 2.8 : 1.15) + sh.offset;
                    sh.mesh.position.set(Math.cos(a) * 0.78, 0.78 + Math.sin(a * 2) * 0.14, Math.sin(a) * 0.44);
                    sh.mesh.rotation.y = a;
                    sh.mat.color.setHex(p2 ? 0xff2233 : 0xd4a440);
                    sh.mat.emissive.setHex(p2 ? 0xaa0011 : 0x661a00);
                });
            }
        }
    };

    /* ---------- 3D SACRED COIN BEAM VFX (SINAG NG BARYA) ---------- */
    G.ensureBattleBeam = function (sc) {
        if (!sc) return null;
        if (!sc.userData) sc.userData = {};
        if (sc.userData.beamState) return sc.userData.beamState;

        var beamGroup = new THREE.Group();
        beamGroup.visible = false;

        // Positioned at beam midpoint, oriented via quaternion.setFromUnitVectors(UP, dir)
        var shaft = new THREE.Group();
        beamGroup.add(shaft);

        var coreMat = new THREE.MeshBasicMaterial({
            color: 0xffffff, transparent: true, opacity: 1.0,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        var coreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1, 12, 1, true), coreMat);
        shaft.add(coreMesh);

        var coronaMat = new THREE.MeshBasicMaterial({
            color: 0xffaa22, transparent: true, opacity: 0.78,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        var coronaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.40, 1, 14, 1, true), coronaMat);
        shaft.add(coronaMesh);

        var ringMat = new THREE.MeshBasicMaterial({
            color: 0xffdf77, transparent: true, opacity: 0.98,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        var travelRing = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.036, 8, 24), ringMat);
        travelRing.rotation.x = Math.PI / 2;
        shaft.add(travelRing);

        // Impact burst on enemy chest
        var impactGroup = new THREE.Group();
        beamGroup.add(impactGroup);

        var shockMat = new THREE.MeshBasicMaterial({
            color: 0xffe484, transparent: true, opacity: 0.95,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        var shockRing = new THREE.Mesh(new THREE.RingGeometry(0.20, 0.38, 28), shockMat);
        impactGroup.add(shockRing);

        var flashSprite = null;
        if (G.glowTex) {
            flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({
                map: G.glowTex(), color: 0xffdf77, transparent: true, opacity: 1.0,
                blending: THREE.AdditiveBlending, depthWrite: false
            }));
            impactGroup.add(flashSprite);
        }

        var SPARK_COUNT = 28;
        var sparkPos = new Float32Array(SPARK_COUNT * 3);
        var sparkVels = [];
        for (var i = 0; i < SPARK_COUNT; i++) {
            sparkVels.push([0, 0, 0]);
        }
        var sparkGeo = new THREE.BufferGeometry();
        sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
        var sparkMat = new THREE.PointsMaterial({
            color: 0xffe066, size: 0.22, transparent: true, opacity: 1.0,
            blending: THREE.AdditiveBlending, depthWrite: false
        });
        var sparkPoints = new THREE.Points(sparkGeo, sparkMat);
        impactGroup.add(sparkPoints);

        var beamLight = new THREE.PointLight(0xffdd77, 0, 16, 1.35);
        beamGroup.add(beamLight);

        sc.add(beamGroup);

        var st = {
            active: false,
            elapsed: 0,
            startedAt: 0,
            dur: 0.75,
            length: 3.1,
            maxLight: 6.4,
            wager: false,
            group: beamGroup,
            shaft: shaft,
            coreMesh: coreMesh,
            coreMat: coreMat,
            coronaMesh: coronaMesh,
            coronaMat: coronaMat,
            travelRing: travelRing,
            ringMat: ringMat,
            impactGroup: impactGroup,
            shockRing: shockRing,
            shockMat: shockMat,
            flashSprite: flashSprite,
            sparkGeo: sparkGeo,
            sparkPos: sparkPos,
            sparkVels: sparkVels,
            sparkMat: sparkMat,
            beamLight: beamLight
        };
        sc.userData.beamState = st;
        return st;
    };

    G.triggerBattleBeam = function (sc, targetRig, opts) {
        var st = G.ensureBattleBeam(sc);
        if (!st) return;
        opts = opts || {};
        var isWager = !!opts.wager;
        var heartY = (targetRig && targetRig.userData && typeof targetRig.userData.heartY === 'number')
            ? targetRig.userData.heartY : 1.65;

        // Fire diagonally from right-hand coin foreground across unobstructed arena into monster chest
        var origin = new THREE.Vector3(0.48, 1.34, 1.08);
        var target = new THREE.Vector3(0, heartY + 0.14, -1.60);
        var dir = target.clone().sub(origin);
        var len = Math.max(0.1, dir.length());
        var mid = origin.clone().add(target).multiplyScalar(0.5);

        st.length = len;
        st.wager = isWager;
        st.dur = 0.75;
        st.elapsed = 0;
        st.maxLight = isWager ? 9.0 : 6.4;
        st.startedAt = Date.now();
        st.active = true;

        st.shaft.position.copy(mid);
        st.shaft.quaternion.setFromUnitVectors(UP, dir.normalize());

        st.coronaMat.color.setHex(isWager ? 0xff5518 : 0xffaa22);
        st.shockMat.color.setHex(isWager ? 0xff7722 : 0xffe484);
        st.sparkMat.color.setHex(isWager ? 0xff8833 : 0xffe066);
        st.beamLight.color.setHex(isWager ? 0xffaa44 : 0xffdd77);
        st.beamLight.position.set(0, heartY + 0.14, -1.05);

        st.impactGroup.position.copy(target);
        st.shockRing.rotation.set(0, 0, 0);

        for (var i = 0; i < st.sparkVels.length; i++) {
            var a = Math.random() * Math.PI * 2;
            var el = (Math.random() - 0.35) * 1.4;
            var spd = 1.8 + Math.random() * 2.8;
            st.sparkVels[i][0] = Math.cos(a) * Math.cos(el) * spd;
            st.sparkVels[i][1] = Math.sin(el) * spd + 0.4;
            st.sparkVels[i][2] = Math.sin(a) * Math.cos(el) * spd * 0.65;
            st.sparkPos[i * 3] = 0;
            st.sparkPos[i * 3 + 1] = 0;
            st.sparkPos[i * 3 + 2] = 0;
        }
        st.sparkGeo.attributes.position.needsUpdate = true;

        st.group.visible = true;
        G.updateBattleBeam(sc, 0.016);
    };

    G.isBattleBeamActive = function (sc) {
        return !!(sc && sc.userData && sc.userData.beamState && sc.userData.beamState.active);
    };

    G.updateBattleBeam = function (sc, dt) {
        if (!sc || !sc.userData || !sc.userData.beamState) return;
        var st = sc.userData.beamState;
        if (!st.active) return;

        var step = Math.min(0.05, Math.max(0.008, dt || 0.016));
        st.elapsed += step;
        var wallElapsed = (Date.now() - st.startedAt) / 1000;
        if (st.elapsed >= st.dur || wallElapsed > 2.6) {
            st.active = false;
            st.group.visible = false;
            st.beamLight.intensity = 0;
            return;
        }

        var u = Math.min(1, st.elapsed / st.dur);
        var env = u < 0.22 ? 1.0 : Math.pow(Math.max(0, 1 - (u - 0.22) / 0.78), 1.25);
        var wagerScale = st.wager ? 1.35 : 1.0;
        var widthMult = (0.65 + 0.65 * env) * wagerScale;

        st.coreMesh.scale.set(widthMult, st.length, widthMult);
        st.coronaMesh.scale.set(widthMult * 1.15, st.length, widthMult * 1.15);
        st.coreMat.opacity = Math.min(1, env * 1.15);
        st.coronaMat.opacity = env * 0.72;

        // Traveling ring streaks diagonally from coin to chest along +Y of shaft
        var ru = Math.min(1, st.elapsed / 0.26);
        st.travelRing.position.set(0, -st.length * 0.5 + ru * st.length, 0);
        st.travelRing.scale.setScalar((1.0 + ru * 0.9) * wagerScale);
        st.ringMat.opacity = ru < 1 ? (1 - ru * 0.3) : 0;

        // Impact flash & expanding shockwave
        var impU = Math.min(1, st.elapsed / 0.58);
        var shockScale = (0.7 + impU * 3.8) * wagerScale;
        st.shockRing.scale.setScalar(shockScale);
        st.shockMat.opacity = Math.max(0, (1 - impU) * 0.95);
        if (st.flashSprite) {
            var fs = (1.6 + env * 2.2) * wagerScale;
            st.flashSprite.scale.set(fs, fs, 1);
            st.flashSprite.material.opacity = Math.min(1, env * 0.98);
        }

        for (var i = 0; i < st.sparkVels.length; i++) {
            st.sparkVels[i][1] -= 3.2 * step;
            st.sparkPos[i * 3] += st.sparkVels[i][0] * step;
            st.sparkPos[i * 3 + 1] += st.sparkVels[i][1] * step;
            st.sparkPos[i * 3 + 2] += st.sparkVels[i][2] * step;
        }
        st.sparkGeo.attributes.position.needsUpdate = true;
        st.sparkMat.opacity = Math.max(0, 1 - u * 1.05);

        st.beamLight.intensity = st.maxLight * env;
    };

    /* ---------- 3D ALING NENA (STORE) ---------- */
    G.buildAlingNenaRig = function () {
        var root = new THREE.Group();
        var skinM = new THREE.MeshStandardMaterial({ color: 0x8d6346, roughness: 0.78 });
        var hairM = new THREE.MeshStandardMaterial({ color: 0x8f8c86, roughness: 0.92 });
        var kimonaM = new THREE.MeshStandardMaterial({ map: clothTex('#5a321a', '#8f5f36'), roughness: 0.9 });
        var shawlM = new THREE.MeshStandardMaterial({ map: clothTex('#6a1818', '#b8883a'), roughness: 0.88 });
        var charmM = new THREE.MeshStandardMaterial({ color: 0xffbb44, emissive: 0xaa5500, emissiveIntensity: 0.8, roughness: 0.3 });

        addM(root, new THREE.CylinderGeometry(0.24, 0.32, 1.0, 10), kimonaM, [0, 0.5, 0]);
        var torso = new THREE.Group();
        torso.position.set(0, 1.0, 0);
        root.add(torso);
        addM(torso, new THREE.CylinderGeometry(0.2, 0.25, 0.48, 10), kimonaM, [0, 0.24, 0]);
        addM(torso, new THREE.TorusGeometry(0.21, 0.06, 8, 14), shawlM, [0, 0.42, 0.01], [Math.PI / 2.2, 0, 0]);

        var head = new THREE.Group();
        head.position.set(0, 0.62, 0.02);
        torso.add(head);
        addM(head, new THREE.SphereGeometry(0.155, 14, 12), skinM, [0, 0.04, 0], [0, 0, 0], [0.92, 1.08, 0.98]);
        addM(head, new THREE.SphereGeometry(0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairM, [0, 0.06, -0.02], [-0.25, 0, 0]);
        addM(head, new THREE.SphereGeometry(0.085, 10, 8), hairM, [0, 0.13, -0.15]);
        addM(head, new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xbfc4c9 }), [-0.055, 0.05, 0.138]);
        addM(head, new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0x1e130c }), [0.055, 0.05, 0.138]);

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
            addM(body, new THREE.ConeGeometry(0.34, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0x5c4224, roughness: 0.9 }), [0, 1.54, 0]);
            addM(body, new THREE.CylinderGeometry(0.02, 0.025, 0.72, 6), cloakM, [0.28, 0.95, 0.15], [0.25, 0, 0]);
            addEye(body, 0.28, 1.28, 0.25, 0xffaa44, 0.032, false);
        } else if (role === 'teacher') {
            addM(body, new THREE.SphereGeometry(0.075, 8, 8), cloakM, [0, 1.42, -0.14]);
            addM(body, new THREE.BoxGeometry(0.24, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: 0xb8a27a, roughness: 0.85 }), [-0.22, 0.95, 0.16], [0.4, 0.2, 0]);
        } else {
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
