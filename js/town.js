/* =====================================================================
   ARMADILLO (Red Dead Redemption 1) – pueblo construido a partir del mapa.
   Escala del mapa: 0.035 m/px  ->  x=(px-1000)*S , z=(py-615)*S
   Norte = -z. Rotación Y: sur 0, norte π, oeste -π/2, este π/2.
   ===================================================================== */
import * as THREE from 'three';

export function buildTown({ scene, canvasTex, addStaticBox, CONFIG, buildCactus }) {
  const town = {
    buildings: [], props: [], roads: [], rails: [], blockers: [],
    inTown: (x, z, m = 0) => x > -36 - m && x < 35 + m && z > -22.5 - m && z < 21.5 + m,
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const PAL = {
    orange: ['#b8672e', '#a35524'], grey: ['#8a7f72', '#766c60'], brown: ['#5e3f27', '#4a301c'],
    pale: ['#cdb184', '#b79a6a'], roof: ['#55392a', '#3f2a1e'], deck: ['#85623f', '#6a4c30'],
    red: ['#9c4028', '#7a301f'], stone: ['#9a9186', '#7f776c'], iron: ['#3a3a40', '#2a2a30'],
  };
  const texC = {}, matC = {};
  const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
  function plank(kind) {
    if (texC[kind]) return texC[kind];
    const [c1, c2] = PAL[kind];
    return (texC[kind] = canvasTex(512, 512, (g, w, h) => {
      if (kind === 'stone') {                                   // bloques irregulares con mortero
        g.fillStyle = '#6e675d'; g.fillRect(0, 0, w, h);
        for (let y = 0; y < 8; y++) {
          let x = -rnd(0, 40);
          while (x < w) {
            const bw = rnd(60, 110), bh = h / 8 - 5;
            g.fillStyle = shade(Math.random() < .5 ? c1 : c2, rnd(.82, 1.12));
            g.fillRect(x + 2, y * (h / 8) + 2, bw - 4, bh);
            g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 2, y * (h / 8) + 2, bw - 4, 3);
            g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 2, y * (h / 8) + bh - 2, bw - 4, 4);
            x += bw;
          }
        }
        for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(0,0,0,${rnd(.02, .08)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 4)); }
        return;
      }
      if (kind === 'roof') {                                    // tejas de madera escalonadas
        const rows = 10, rh = h / rows;
        for (let r = 0; r < rows; r++) {
          let x = -(r % 2) * 25;
          while (x < w) {
            g.fillStyle = shade(Math.random() < .5 ? c1 : c2, rnd(.75, 1.2));
            g.fillRect(x + 1, r * rh, 48, rh);
            g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, r * rh, 2, rh); g.fillRect(x, r * rh + rh - 4, 50, 4);
            x += 50;
          }
        }
        for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '200,180,140'},.05)`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 5), rnd(1, 3)); }
        return;
      }
      const n = kind === 'deck' ? 8 : 10, ph = h / n;           // tablones verticales/horizontales con vetas, nudos y clavos
      for (let i = 0; i < n; i++) {
        g.fillStyle = shade(i % 2 ? c1 : c2, rnd(.88, 1.1)); g.fillRect(0, i * ph, w, ph);
        for (let k = 0; k < 60; k++) {
          g.fillStyle = `rgba(${Math.random() < .55 ? '0,0,0' : '255,235,200'},${rnd(.03, .09)})`;
          g.fillRect(rnd(0, w), i * ph + rnd(2, ph - 2), rnd(30, 200), 1);
        }
        if (Math.random() < .5) {                               // nudo
          const kx = rnd(30, w - 30), ky = i * ph + ph / 2;
          g.fillStyle = 'rgba(30,18,8,.55)'; g.beginPath(); g.ellipse(kx, ky, rnd(4, 8), rnd(2, 4), 0, 0, 7); g.fill();
          g.strokeStyle = 'rgba(30,18,8,.25)'; g.lineWidth = 1; g.beginPath(); g.ellipse(kx, ky, 12, 6, 0, 0, 7); g.stroke();
        }
        g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, i * ph, w, 3);                    // junta
        g.fillStyle = 'rgba(255,240,210,.12)'; g.fillRect(0, i * ph + 3, w, 2);
        g.fillStyle = 'rgba(20,12,6,.7)';                                                  // clavos
        for (const nx of [14, w - 14]) { g.beginPath(); g.arc(nx, i * ph + ph / 2, 2, 0, 7); g.fill(); }
      }
      for (let k = 0; k < 14; k++) {                            // manchas de lluvia / intemperie
        const sx = rnd(0, w), gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, `rgba(0,0,0,${rnd(.04, .12)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(sx, 0, rnd(4, 18), h);
      }
      for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(235,215,180,${rnd(.04, .14)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(2, 8), rnd(1, 3)); }   // pintura descascarada
    }));
  }
  function mat(kind, rx = 1, ry = 1, tint) {
    const k = kind + rx + '_' + ry + (tint || '');
    if (matC[k]) return matC[k];
    const t = plank(kind).clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
    const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: kind === 'stone' ? 3 : 2, roughness: .95, metalness: 0 });
    if (tint) m.color.set(tint);
    return (matC[k] = m);
  }
  function signMat(text, aspect = 4, bg = '#d9c79c', fg = '#2a1a10') {   // letrero de madera pintado y desgastado
    const h = 192, w = Math.round(h * aspect);
    const t = canvasTex(w, h, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(80,55,30,${rnd(.04, .12)})`; g.fillRect(0, rnd(0, h), w, 1.5); }
      g.strokeStyle = '#4a2f1a'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
      g.strokeStyle = 'rgba(120,80,40,.6)'; g.lineWidth = 3; g.strokeRect(22, 22, w - 44, h - 44);
      g.font = `bold ${text.length > 9 ? 92 : 118}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(text, w / 2 + 4, h / 2 + 8);
      g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 4);
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(217,199,156,${rnd(.15, .6)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 3)); }   // desgaste
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.MeshStandardMaterial({ map: t, roughness: .85 });
  }
  function posterMat() {                                         // cartel de "SE BUSCA"
    const t = canvasTex(256, 360, (g, w, h) => {
      g.fillStyle = '#d8c79a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(110,80,40,${rnd(.03, .12)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(2, 12), rnd(1, 3)); }
      g.fillStyle = '#2a1a10'; g.textAlign = 'center'; g.font = 'bold 54px Georgia, serif'; g.fillText('SE BUSCA', w / 2, 62);
      g.fillStyle = '#8a7350'; g.fillRect(50, 90, w - 100, 150);
      g.fillStyle = '#4a3a28'; g.beginPath(); g.arc(w / 2, 150, 34, 0, 7); g.fill(); g.fillRect(w / 2 - 50, 185, 100, 55);
      g.fillStyle = '#2a1a10'; g.font = 'bold 34px Georgia, serif'; g.fillText('VIVO O MUERTO', w / 2, 285); g.fillText('$ 500', w / 2, 330);
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.MeshStandardMaterial({ map: t, roughness: .9 });
  }
  const winMat = new THREE.MeshStandardMaterial({ color: 0x10151c, roughness: .15, metalness: .6 });
  const litMat = new THREE.MeshStandardMaterial({ color: 0xffc46a, emissive: 0xffa43a, emissiveIntensity: .1 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xffb84d, emissiveIntensity: .1 });
  town.lit = [litMat, lampMat]; town.glows = [];
  const frameMat = mat('brown', 1, 1);
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x24201c, metalness: .7, roughness: .5 });
  const brassM = new THREE.MeshStandardMaterial({ color: 0xc9a441, metalness: .8, roughness: .35 });
  const bx = (w, h, d, m, x, y, z, p) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o;
  };
  const cyl = (rt, rb, h, m, x, y, z, p, seg = 10) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o;
  };
  // resplandor falso (sprite aditivo) que solo se ve de noche; evita gastar luces reales (importante en las Quest)
  const glowTex = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(.35, 'rgba(255,170,70,.45)'); r.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  });
  glowTex.wrapS = glowTex.wrapT = THREE.ClampToEdgeWrapping;
  function glow(parent, x, y, z, size = 2.2, base = .9) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    s.position.set(x, y, z); s.scale.setScalar(size); parent.add(s);
    town.glows.push({ sprite: s, base, ph: rnd(0, 6) });
  }
  function lantern(parent, x, y, z, size = 2.4) {                 // farol colgante
    cyl(.012, .012, .3, ironMat, x, y + .27, z, parent, 5);
    bx(.16, .22, .16, lampMat, x, y, z, parent);
    const c = new THREE.Mesh(new THREE.ConeGeometry(.14, .1, 4), ironMat); c.position.set(x, y + .15, z); c.rotation.y = Math.PI / 4; parent.add(c);
    glow(parent, x, y, z, size);
  }
  function worldPos(o, lx, lz) { const c = Math.cos(o.rot), s = Math.sin(o.rot); return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; }

  /* ---------- Edificio genérico (falso frente, techo de tejas, porche con barandal, ventanas con postigos) ---------- */
  function house(o) {
    const { x, z, w, d, h, rot = 0, wall = 'orange', porch = 0, sign, windows = 2, roofRise = 1.1,
      upperWin = false, lit = true, stone = false, doorX = 0, extras = [] } = o;
    const me = { x, z, rot };
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    const wt = wall === 'stone' ? 'stone' : wall;
    const side = mat(wt, d / 2.4, h / 2.4), front = mat(wt, w / 2.4, h / 2.4), top = mat('roof', 2, 2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, front, front]);
    body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
    // zócalo de piedra y esquineros
    bx(w + .12, .4, d + .12, mat('stone', w / 2, .3), 0, .2, 0, g);
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(.2, h, .2, frameMat, cx * (w / 2 + .01), h / 2, cz * (d / 2 + .01), g);
    // techo a dos aguas con tejas + cumbrera + chimenea
    const sh = new THREE.Shape(); sh.moveTo(-d / 2 - .45, 0); sh.lineTo(0, roofRise); sh.lineTo(d / 2 + .45, 0); sh.lineTo(d / 2 + .45, -.12); sh.lineTo(0, roofRise - .12); sh.lineTo(-d / 2 - .45, -.12); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: w + .6, bevelEnabled: false });
    rg.translate(0, 0, -(w + .6) / 2); rg.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(rg, mat('roof', 4, 2)); roof.position.y = h; roof.castShadow = true; g.add(roof);
    bx(w + .7, .1, .22, frameMat, 0, h + roofRise + .02, 0, g);
    if (extras.includes('chimney') || Math.random() < .35) {
      const cxp = rnd(-w / 3, w / 3);
      bx(.7, roofRise + 1.4, .7, mat('stone', .5, 1), cxp, h + (roofRise + 1.4) / 2 - .1, -d / 4, g);
      bx(.85, .12, .85, mat('stone', .5, .2), cxp, h + roofRise + 1.35, -d / 4, g);
    }
    // falso frente con cornisa y dentículos
    bx(w + .1, .95, .25, mat(wt, w / 2.4, .4), 0, h + .47, d / 2, g);
    bx(w + .45, .16, .5, frameMat, 0, h + 1.0, d / 2 + .05, g);
    const dn = Math.max(4, Math.floor(w / .35)), den = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, .12, .14), frameMat, dn), m4 = new THREE.Matrix4();
    for (let i = 0; i < dn; i++) { m4.makeTranslation(-w / 2 + .2 + i * (w - .4) / (dn - 1), h + .85, d / 2 + .16); den.setMatrixAt(i, m4); }
    g.add(den);
    // puerta con paneles, pomo y dintel
    const fz = d / 2 + .02;
    bx(1.15, .14, .16, frameMat, doorX, 2.18, fz + .05, g);
    bx(1.1, 2.1, .1, mat('brown', 1, 1.2), doorX, 1.05, fz + .03, g);
    for (const py of [.65, 1.6]) bx(.78, .7, .03, mat('brown', .6, .6, 0x8a6a4a), doorX, py + .15, fz + .1, g);
    bx(.05, .05, .06, brassM, doorX + .38, 1.0, fz + .12, g);
    // ventanas con marco, cruceta, alféizar y postigos
    const n = windows, gap = w / (n + 1);
    const win = (wx, wy, litOn, faceZ, parent = g) => {
      bx(1.1, 1.4, .1, frameMat, wx, wy, faceZ + .02, parent);
      bx(.88, 1.15, .12, litOn ? litMat : winMat, wx, wy, faceZ + .05, parent);
      bx(.05, 1.15, .14, frameMat, wx, wy, faceZ + .06, parent); bx(.88, .05, .14, frameMat, wx, wy, faceZ + .06, parent);
      bx(1.3, .1, .22, frameMat, wx, wy - .72, faceZ + .1, parent);
      for (const sx of [-1, 1]) { const sh2 = bx(.42, 1.3, .05, mat(wall === 'brown' ? 'orange' : 'brown', .4, .8), wx + sx * .76, wy, faceZ + .05, parent); sh2.rotation.y = sx * .12; }
    };
    for (let i = 0; i < n; i++) {
      const wx = -w / 2 + gap * (i + 1);
      if (Math.abs(wx - doorX) < 1.5) continue;
      win(wx, 1.65, lit && Math.random() < .55, fz);
      if (upperWin) win(wx, h - 1.5, Math.random() < .5, fz);
    }
    for (const sx of [-1, 1]) for (const k of [-.3, .3]) {          // ventanas laterales
      const sg = new THREE.Group(); sg.position.set(sx * (w / 2), 0, k * d); sg.rotation.y = sx * Math.PI / 2; g.add(sg);
      win(0, 1.7, lit && Math.random() < .4, .0, sg);
    }
    // porche con tablones, postes con ménsulas, barandal con balaustres y techo de tejas
    if (porch > 0) {
      bx(w + .1, .22, porch, mat('deck', w / 2, 1), 0, .11, d / 2 + porch / 2, g);
      bx(w + .1, .1, .12, frameMat, 0, .26, d / 2 + porch - .05, g);
      const lz = d / 2 + porch - .1;
      for (const px of [-w / 2 + .15, w / 2 - .15]) {
        bx(.17, 2.8, .17, frameMat, px, 1.5, lz, g);
        bx(.3, .12, .3, frameMat, px, 2.82, lz, g);
        for (const s of [-1, 1]) { const br = bx(.08, .5, .08, frameMat, px + s * .22, 2.6, lz, g); br.rotation.z = -s * .8; }
        const [wx2, wz2] = worldPos(me, px, lz); addStaticBox(wx2, 1.5, wz2, .2, 1.5, .2, 0);
      }
      const nb = Math.max(4, Math.floor((w - 2.4) / .22)), bal = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .75, .05), frameMat, nb * 2);
      let ci = 0;
      for (let i = 0; i < nb; i++) for (const side2 of [-1, 1]) {
        const bxp = side2 < 0 ? -w / 2 + .4 + i * ((w / 2 - 1.2) / nb) : w / 2 - .4 - i * ((w / 2 - 1.2) / nb);
        m4.makeTranslation(bxp, .65, lz); bal.setMatrixAt(ci++, m4);
      }
      g.add(bal);
      for (const side2 of [-1, 1]) bx(w / 2 - .8, .07, .09, frameMat, side2 * (w / 4 + .3), 1.05, lz, g);
      const pr = bx(w + .5, .12, porch + .6, mat('roof', 3, 1), 0, 3.0, d / 2 + porch / 2 + .1, g); pr.rotation.x = .1;
      lantern(g, -w / 2 + .5, 2.5, lz - .05);
      if (w > 5) lantern(g, w / 2 - .5, 2.5, lz - .05);
      if (extras.includes('bench')) {                                   // banca de madera
        bx(1.4, .08, .4, mat('deck', 1, .4), w / 4, .5, d / 2 + .35, g); bx(1.4, .4, .06, mat('deck', 1, .3), w / 4, .8, d / 2 + .12, g);
        for (const sx of [-.6, .6]) bx(.07, .5, .35, frameMat, w / 4 + sx, .25, d / 2 + .35, g);
      }
    }
    // letrero colgante con cadenas y cartel de "SE BUSCA"
    if (sign) {
      const sw = Math.min(w - .5, 3.8);
      const s = new THREE.Mesh(new THREE.BoxGeometry(sw, .8, .08), [frameMat, frameMat, frameMat, frameMat, signMat(sign, sw / .8), frameMat]);
      const sy = porch > 0 ? 3.55 : h + .45, sz = d / 2 + (porch > 0 ? porch + .35 : .32);
      s.position.set(0, sy, sz); s.castShadow = true; g.add(s);
      for (const sx of [-sw / 2 + .15, sw / 2 - .15]) { bx(.02, .3, .02, ironMat, sx, sy + .55, sz, g); }
    }
    if (extras.includes('poster')) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(.5, .7), posterMat()); pm.position.set(doorX + 1.4, 1.6, fz + .09); pm.rotation.z = rnd(-.08, .08); g.add(pm); }
    if (extras.includes('barrels')) {                                    // barriles junto a la puerta
      for (const [bx0, bz0] of [[-w / 2 + .9, d / 2 + porch + .5], [-w / 2 + 1.6, d / 2 + porch + .35]]) {
        cyl(.33, .3, .75, mat('brown', 1, 1, 0x9a7a54), bx0, .38, bz0, g, 12);
        for (const hy of [.18, .57]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.32, .02, 6, 14), ironMat); r.rotation.x = Math.PI / 2; r.position.set(bx0, hy, bz0); g.add(r); }
        const [bwx, bwz] = worldPos(me, bx0, bz0); addStaticBox(bwx, .38, bwz, .34, .38, .34, 0);
      }
    }
    addStaticBox(x, h / 2, z, ...(Math.abs(Math.sin(rot)) > .5 ? [d / 2, h / 2, w / 2, 0] : [w / 2, h / 2, d / 2, 0]));
    town.buildings.push({ x, z, w, d, rot, porch, kind: wall, stone });
    body.userData.blocker = true; town.blockers.push(body);
    return g;
  }

  /* ---------- SALOON (naranja, dos pisos, balcón, escalera a la izquierda) ---------- */
  function saloon() {
    const x = -12.5, z = -8.3, w = 11, d = 9.6, h = 7, pd = 2.3;
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const side = mat('orange', 4, 3), front = mat('orange', 5, 3), top = mat('roof', 2, 2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, front, front]);
    body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
    town.blockers.push(body);
    const sh = new THREE.Shape(); sh.moveTo(-d / 2 - .3, 0); sh.lineTo(0, 1.4); sh.lineTo(d / 2 + .3, 0); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: w + .6, bevelEnabled: false });
    rg.translate(0, 0, -(w + .6) / 2); rg.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(rg, mat('roof', 4, 3)); roof.position.y = h; roof.castShadow = true; g.add(roof);
    // frontón y cartel
    bx(w + .2, 1.1, .3, mat('orange', 5, .5), 0, h + .55, d / 2, g);
    bx(w + .5, .2, .55, frameMat, 0, h + 1.15, d / 2 + .05, g);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1), signMat('SALOON', 4, '#e9dcbc', '#2a1a10'));
    sg.position.set(0, h + .55, d / 2 + .2); g.add(sg);
    // porche planta baja
    bx(w + .6, .25, pd, mat('deck', 5, 1), 0, .12, d / 2 + pd / 2, g);
    for (let i = 0; i < 5; i++) bx(.2, 3.6, .2, frameMat, -w / 2 + .1 + i * (w - .2) / 4, 1.95, d / 2 + pd - .1, g);
    // balcón (piso 2)
    bx(w + .6, .22, pd, mat('deck', 5, 1), 0, 3.7, d / 2 + pd / 2, g);
    bx(w + .6, .18, .2, frameMat, 0, 3.55, d / 2 + pd - .1, g);
    for (let i = 0; i < 5; i++) bx(.18, 2.7, .18, frameMat, -w / 2 + .1 + i * (w - .2) / 4, 5.05, d / 2 + pd - .1, g);
    bx(w + .6, .2, pd + .3, mat('roof', 5, 1), 0, 6.4, d / 2 + pd / 2, g).rotation.x = .08;
    // barandal con balaustres
    const bal = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .9, .07), frameMat, 34);
    const m4 = new THREE.Matrix4(); let c = 0;
    for (let i = 0; i < 24; i++, c++) { m4.makeTranslation(-w / 2 + .1 + i * (w - .2) / 23, 4.26, d / 2 + pd - .1); bal.setMatrixAt(c, m4); }
    for (let i = 0; i < 5; i++, c++) { m4.makeTranslation(-w / 2 + .1, 4.26, d / 2 + .2 + i * (pd - .3) / 4); bal.setMatrixAt(c, m4); }
    for (let i = 0; i < 5; i++, c++) { m4.makeTranslation(w / 2 - .1, 4.26, d / 2 + .2 + i * (pd - .3) / 4); bal.setMatrixAt(c, m4); }
    bal.count = c; g.add(bal);
    bx(w, .08, .1, frameMat, 0, 4.72, d / 2 + pd - .1, g);
    for (const lx of [-4.6, -1.9, 1.9, 4.6]) { lantern(g, lx, 3.1, d / 2 + pd - .25, 3.2); lantern(g, lx, 6.0, d / 2 + pd - .25, 2.6); }
    for (const wx of [-4, -2.6, 2.6, 4]) glow(g, wx, 1.7, d / 2 + .5, 2.4, .6);
    for (const wx of [-4, -2, 2, 4]) glow(g, wx, 5.2, d / 2 + .5, 2.4, .6);
    for (const wx of [-4, -2.6, 2.6, 4]) { bx(.05, 1.35, .14, frameMat, wx, 1.7, d / 2 + .08, g); bx(.95, .05, .14, frameMat, wx, 1.7, d / 2 + .08, g); bx(1.35, .1, .22, frameMat, wx, 1.0, d / 2 + .12, g); }
    for (const wx of [-4, -2, 0, 2, 4]) { bx(.05, 1.35, .14, frameMat, wx, 5.2, d / 2 + .08, g); bx(.95, .05, .14, frameMat, wx, 5.2, d / 2 + .08, g); bx(1.35, .1, .22, frameMat, wx, 4.5, d / 2 + .12, g); }
    { const dn = 28, den = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .14, .16), frameMat, dn), m4d = new THREE.Matrix4();
      for (let i = 0; i < dn; i++) { m4d.makeTranslation(-w / 2 + .3 + i * (w - .6) / (dn - 1), h + 1.0, d / 2 + .2); den.setMatrixAt(i, m4d); }
      g.add(den); }
    bx(.9, .7, .05, mat('brown', .5, .5, 0x8a6a4a), -.5, 1.6, d / 2 + .1, g); bx(.9, .7, .05, mat('brown', .5, .5, 0x8a6a4a), .5, 1.6, d / 2 + .1, g);   // puertas batientes: parte alta
    // puertas batientes y ventanas
    bx(.9, 1.4, .08, frameMat, -.5, 1.1, d / 2 + .06, g); bx(.9, 1.4, .08, frameMat, .5, 1.1, d / 2 + .06, g);
    for (const wx of [-4, -2.6, 2.6, 4]) { bx(1.1, 1.5, .1, frameMat, wx, 1.7, d / 2 + .03, g); bx(.95, 1.35, .12, litMat, wx, 1.7, d / 2 + .05, g); }
    for (const wx of [-4, -2, 0, 2, 4]) { bx(1.1, 1.5, .1, frameMat, wx, 5.2, d / 2 + .03, g); bx(.95, 1.35, .12, wx === 0 ? winMat : litMat, wx, 5.2, d / 2 + .05, g); }
    // escalera lateral izquierda hacia el balcón
    for (let i = 0; i < 12; i++) bx(1.1, .14, .45, mat('deck', 1, 1), -w / 2 - .9, .3 + i * .3, d / 2 + pd - .6 - i * .17, g);
    bx(.1, 4.2, .1, frameMat, -w / 2 - 1.5, 2, d / 2 + pd - .6, g);
    // colisiones: postes del porche, escalera y barra de amarre
    for (let i = 0; i < 5; i++) addStaticBox(x - w / 2 + .1 + i * (w - .2) / 4, 1.9, z + d / 2 + pd - .1, .22, 1.9, .22, 0);
    addStaticBox(x - w / 2 - .9, .9, z + d / 2 + pd - 2.1, .6, .9, 1.9, 0);
    addStaticBox(x, .5, z + d / 2 + pd + 1.2, 2.6, .5, .12, 0);
    // barra de amarre
    bx(5, .1, .1, frameMat, 0, 1, d / 2 + pd + 1.2, g);
    for (const px of [-2.3, 2.3]) bx(.12, 1, .12, frameMat, px, .5, d / 2 + pd + 1.2, g);
    addStaticBox(x, h / 2, z, w / 2, h / 2, d / 2, 0);
    town.buildings.push({ x, z, w, d, rot: 0, porch: pd, kind: 'orange', big: true });
  }

  /* ---------- Establo / corral norte (tres paredes) ---------- */
  function stable() {
    const x = -15.5, z = -17.9, w = 7.5, d = 5;
    bx(w, 3.2, .3, mat('brown', 3, 1.5), x, 1.6, z - d / 2);
    bx(.3, 3.2, d, mat('brown', 2, 1.5), x - w / 2, 1.6, z);
    bx(.3, 3.2, d, mat('brown', 2, 1.5), x + w / 2, 1.6, z);
    const r = bx(w + .8, .2, d + .8, mat('roof', 3, 2), x, 3.35, z); r.rotation.x = -.08;
    addStaticBox(x, 1.6, z - d / 2, w / 2, 1.6, .15, 0);
    addStaticBox(x - w / 2, 1.6, z, .15, 1.6, d / 2, 0);
    addStaticBox(x + w / 2, 1.6, z, .15, 1.6, d / 2, 0);
    town.props.push({ t: 'box', x, z, w, d });
    // abrevadero
    bx(2.4, .6, .7, mat('brown', 1, 1), x, .3, z + 1.2); addStaticBox(x, .3, z + 1.2, 1.2, .5, .4, 0);
    // valla del corral
    fence(x - 5, z + d / 2 + 1.5, x + 5, z + d / 2 + 1.5, true);
  }

  /* ---------- valla de madera ---------- */
  function fence(x1, z1, x2, z2, collide = true) {
    const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1);
    const n = Math.max(2, Math.round(len / 1.8));
    for (let i = 0; i <= n; i++) bx(.14, 1.3, .14, frameMat, x1 + (x2 - x1) * i / n, .65, z1 + (z2 - z1) * i / n);
    for (const y of [.5, 1.05]) {
      const r = bx(.08, .1, len, frameMat, (x1 + x2) / 2, y, (z1 + z2) / 2); r.rotation.y = ang;
    }
    if (collide) addStaticBox((x1 + x2) / 2, .65, (z1 + z2) / 2, .08, .65, len / 2, ang);
    town.props.push({ t: 'fence', x1, z1, x2, z2 });
  }

  /* ---------- Estación de tren + torre de agua + vía ---------- */
  function station() {
    // plataforma
    bx(6.85, .35, 14, mat('deck', 3, 6), -26.3, .17, -1.6);
    // edificio de la estación (mira al este -> rot -π/2)
    house({ x: -25.9, z: -2.8, w: 5.2, d: 3.4, h: 3.8, rot: -Math.PI / 2, wall: 'pale', porch: 1.2, sign: 'ARMADILLO', windows: 2, roofRise: .9 });
    // techo de andén
    const r = bx(3.2, .15, 13, mat('roof', 2, 4), -28.4, 3.4, -1.6);
    for (const pz of [-7, -2.5, 2, 6]) { bx(.2, 3.3, .2, frameMat, -27.0, 1.7, pz); addStaticBox(-27.0, 1.7, pz, .25, 1.7, .25, 0); }
    town.props.push({ t: 'station' });
  }
  function waterTower(x, z) {
    const wood = mat('brown', 2, 2);
    for (const [dx, dz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) bx(.28, 6.2, .28, wood, x + dx, 3.1, z + dz);
    bx(2.6, .25, 2.6, wood, x, 5.6, z);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.8, 20), new THREE.MeshStandardMaterial({ color: 0x3f6f9a, roughness: .6, metalness: .2 }));
    tank.position.set(x, 7.1, z); tank.castShadow = true; scene.add(tank);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1, 20), mat('roof', 2, 1)); cone.position.set(x, 8.9, z); scene.add(cone);
    addStaticBox(x, 3, z, 1.3, 3, 1.3, 0);
    town.props.push({ t: 'tower', x, z });
  }
  function rails() {
    const rx = -31.85, z0 = -40, z1 = 40;
    bx(1.9, .12, 80, new THREE.MeshStandardMaterial({ color: 0x6f665a, roughness: 1 }), rx, .06, 0);
    for (const dx of [-.72, .72]) bx(.1, .14, 80, new THREE.MeshStandardMaterial({ color: 0x4a4a4f, metalness: .7, roughness: .4 }), rx + dx, .2, 0);
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, .1, .22), frameMat, 100), m4 = new THREE.Matrix4();
    for (let i = 0; i < 100; i++) { m4.makeTranslation(rx, .15, z0 + i * .8); sl.setMatrixAt(i, m4); }
    scene.add(sl);
    town.rails.push({ x: rx, z0, z1 });
  }

  /* ---------- carretas, postes, letrina, plataforma en ruinas ---------- */
  function cart(x, z, rot) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    bx(1.6, .25, 3, mat('brown', 1, 2), 0, .85, 0, g);
    for (const s of [-1, 1]) {
      bx(.08, .5, 3, mat('brown', 1, 2), s * .8, 1.2, 0, g);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .1, 14), mat('brown', 1, 1)); wh.rotation.z = Math.PI / 2;
      wh.position.set(s * .9, .55, .3); wh.castShadow = true; g.add(wh);
    }
    bx(.1, .1, 2, frameMat, 0, .6, 2.2, g);
    addStaticBox(x, .7, z, Math.abs(Math.cos(rot)) * .9 + Math.abs(Math.sin(rot)) * 1.6, .7, Math.abs(Math.cos(rot)) * 1.6 + Math.abs(Math.sin(rot)) * .9, 0);
    town.props.push({ t: 'cart', x, z, rot });
  }
  function poles() {
    const wire = new THREE.LineBasicMaterial({ color: 0x1a1410 });
    const xs = [-24, -10, 4, 18];
    xs.forEach((px, i) => {
      bx(.22, 7.5, .22, frameMat, px, 3.75, 3.2); bx(1.6, .15, .15, frameMat, px, 7, 3.2);
      addStaticBox(px, 3, 3.2, .15, 3, .15, 0);
      if (i < xs.length - 1) for (const o of [-.7, .7]) {
        const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector3(px + (xs[i + 1] - px) * t + o * 0, 7 - Math.sin(t * Math.PI) * .7, 3.2 + o * .0 + o * .1)); }
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
      }
    });
  }
  function outhouse(x, z) {
    bx(1.4, 2.4, 1.4, mat('brown', 1, 1), x, 1.2, z); bx(1.7, .15, 1.7, mat('roof', 1, 1), x, 2.5, z);
    addStaticBox(x, 1.2, z, .7, 1.2, .7, 0); town.props.push({ t: 'box', x, z, w: 1.4, d: 1.4 });
  }
  function ruin(x, z) {
    bx(7, .25, 5, mat('deck', 3, 2), x, .15, z).rotation.z = .04;
    for (const [dx, dz, hh] of [[-3, -2, 2.4], [3, -2, 1.5], [-3, 2, 3], [0, -2.2, 1.2]]) { bx(.22, hh, .22, frameMat, x + dx, hh / 2, z + dz); addStaticBox(x + dx, hh / 2, z + dz, .2, hh / 2, .2, 0); }
    bx(6, .15, .15, frameMat, x, 2.3, z - 2).rotation.z = -.18;
    addStaticBox(x - 3, 1.2, z - 2, .15, 1.2, .15, 0); addStaticBox(x - 3, 1.5, z + 2, .15, 1.5, .15, 0);
    town.props.push({ t: 'ruin', x, z });
  }

  /* ---------- caminos de tierra (decal sobre el suelo) ---------- */
  const ROADS = [
    { w: 8, p: [[-24, 1.9], [-8, 1.9], [10, 1.9], [21, 1.9]] },        // calle principal
    { w: 5, p: [[-31, 1.9], [-24, 1.9]] },                              // acceso a la estación
    { w: 4, p: [[-21, 1.9], [-21.5, 10], [-20, 18.5]] },                // vertical izquierda
    { w: 4, p: [[18.5, 1.9], [18.8, -8], [18, -16]] },                  // vertical derecha (norte)
    { w: 4, p: [[18.5, 1.9], [18.8, 10], [17, 19]] },                   // vertical derecha (sur)
    { w: 4, p: [[-21, 1.9], [-21, -6], [-18, -14], [-4, -14.5], [10, -14], [18, -16]] },
    { w: 4, p: [[-20, 18.5], [-8, 19.5], [6, 19.2], [17, 19]] },
  ];
  town.roads = ROADS;
  function roadDecal() {
    const N = 1024, k = N / 80;
    const tex = canvasTex(N, N, (g) => {
      g.clearRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round';
      for (const r of ROADS) {
        const trace = () => { g.beginPath(); r.p.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x + 40) * k, (z + 40) * k)); };
        g.strokeStyle = 'rgba(120,92,58,.55)'; g.lineWidth = (r.w + 1.6) * k; trace(); g.stroke();
        g.strokeStyle = '#a98a5c'; g.lineWidth = r.w * k; trace(); g.stroke();
      }
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '60,40,20' : '230,200,150'},.07)`; g.fillRect(Math.random() * N, Math.random() * N, 3, 2); }
      g.globalCompositeOperation = 'destination-in';   // recorta el ruido a los caminos
      for (const r of ROADS) { g.beginPath(); r.p.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x + 40) * k, (z + 40) * k)); g.lineWidth = (r.w + 1.6) * k; g.stroke(); }
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({
      map: tex, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = .02; m.receiveShadow = true; scene.add(m);
  }

  /* ---------- vegetación del desierto ---------- */
  function desert() {
    const out = (x, z) => !town.inTown(x, z, 2) && Math.abs(x + 31.85) > 3 && Math.abs(x) < 38.5 && Math.abs(z) < 38.5;
    const scrub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.45, 0), new THREE.MeshStandardMaterial({ color: 0x6f6a3a, roughness: 1, flatShading: true }), 90);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.4, 0), new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 1, flatShading: true }), 40);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const [im, n, y] of [[scrub, 90, .22], [rocks, 40, .15]]) {
      for (let i = 0; i < n; i++) {
        let x, z, t = 0; do { x = rnd(-38, 38); z = rnd(-38, 38); } while (!out(x, z) && ++t < 40);
        const k = rnd(.6, 1.5); e.set(rnd(0, 3), rnd(0, 6), rnd(0, 3)); q.setFromEuler(e);
        m4.compose(p.set(x, y * k, z), q, s.set(k, k * .7, k)); im.setMatrixAt(i, m4);
      }
      im.castShadow = true; scene.add(im);
    }
    [[-36, 15, 1], [-34, -22, 1.1], [30, -26, 1], [33, 24, .9], [0, 32, 1], [-10, 35, 1.1], [16, 33, 1], [36, -8, 1.2],
     [-20, -32, 1], [8, -33, .9], [28, -33, 1], [-35, 31, 1.1], [34, 6, 1], [-6, 28, .9]].forEach(([x, z, k]) => buildCactus(x, z, k));
  }

  /* ---------- Mobiliario de la calle ---------- */
  function streetLamp(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    cyl(.07, .1, 3.6, ironMat, 0, 1.8, 0, g, 8);
    cyl(.17, .21, .35, ironMat, 0, .17, 0, g, 8);
    bx(.8, .06, .06, ironMat, .4, 3.45, 0, g);
    lantern(g, .78, 3.2, 0, 3.4);
    addStaticBox(x, 1.8, z, .14, 1.8, .14, 0);
  }
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xc9a85a, roughness: 1, map: canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c9a85a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? '120,90,30' : '240,215,130'},${rnd(.2, .6)})`; g.lineWidth = 1; g.beginPath(); const sx = rnd(0, w), sy = rnd(0, h); g.moveTo(sx, sy); g.lineTo(sx + rnd(-14, 14), sy + rnd(-3, 3)); g.stroke(); }
  }) });
  function hay(x, z, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    cyl(.5, .5, 1, strawMat, 0, .5, 0, g, 14).rotation.z = Math.PI / 2;
    for (const sx of [-.2, .2]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.5, .012, 5, 16), ironMat); r.rotation.y = Math.PI / 2; r.position.set(sx, .5, 0); g.add(r); }
    addStaticBox(x, .5, z, Math.abs(Math.cos(ry)) * .5 + Math.abs(Math.sin(ry)) * .5, .5, .5, ry);
  }
  function crateStack(x, z, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const cm = mat('deck', 1, 1, 0xc9a070);
    for (const [cx, cy, cz, s] of [[0, .4, 0, .8], [.85, .35, .1, .7], [.2, 1.15, .05, .7]]) {
      bx(s, s, s, cm, cx, cy, cz, g);
      for (const f of [-1, 1]) { bx(s + .02, .06, .03, frameMat, cx, cy, cz + f * (s / 2 + .01), g); bx(.06, s + .02, .03, frameMat, cx, cy, cz + f * (s / 2 + .01), g); }
    }
    addStaticBox(x, .6, z, 1.1, .6, .6, ry);
  }
  function bench(x, z, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    bx(1.6, .08, .45, mat('deck', 1, .4), 0, .5, 0, g); bx(1.6, .4, .06, mat('deck', 1, .3), 0, .85, -.2, g);
    for (const sx of [-.7, .7]) bx(.08, .5, .4, frameMat, sx, .25, 0, g);
    addStaticBox(x, .45, z, Math.abs(Math.cos(ry)) * .8 + Math.abs(Math.sin(ry)) * .25, .45, Math.abs(Math.cos(ry)) * .25 + Math.abs(Math.sin(ry)) * .8, 0);
  }
  function well(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const sm = mat('stone', 1, .6);
    cyl(1, 1.1, .9, sm, 0, .45, 0, g, 16);
    cyl(.8, .8, .05, new THREE.MeshStandardMaterial({ color: 0x0d1a24, roughness: .1, metalness: .5 }), 0, .88, 0, g, 16);
    for (const sx of [-1, 1]) bx(.14, 2.4, .14, frameMat, sx * .95, 1.9, 0, g);
    bx(2.3, .12, .14, frameMat, 0, 3.0, 0, g);
    cyl(.07, .07, 2.1, frameMat, 0, 2.6, 0, g, 6).rotation.z = Math.PI / 2;
    const r1 = bx(1.5, .1, 1.3, mat('roof', 2, 1), -.55, 3.3, 0, g); r1.rotation.z = .5;
    const r2 = bx(1.5, .1, 1.3, mat('roof', 2, 1), .55, 3.3, 0, g); r2.rotation.z = -.5;
    cyl(.18, .14, .28, mat('brown', .5, .5), .3, 1.4, 0, g, 8);
    addStaticBox(x, .6, z, 1.1, .6, 1.1, 0);
  }
  function notice(x, z, ry) {                                     // tablón de avisos con carteles
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    for (const sx of [-.9, .9]) bx(.12, 2.2, .12, frameMat, sx, 1.1, 0, g);
    bx(2.1, 1.2, .06, mat('deck', 1.2, .6), 0, 1.5, 0, g);
    bx(2.3, .1, .14, frameMat, 0, 2.2, 0, g);
    for (const px of [-.6, 0, .6]) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(.45, .65), posterMat()); pm.position.set(px, 1.5, .05); pm.rotation.z = rnd(-.1, .1); g.add(pm); }
    addStaticBox(x, 1.1, z, Math.abs(Math.cos(ry)) * 1 + Math.abs(Math.sin(ry)) * .15, 1.1, Math.abs(Math.cos(ry)) * .15 + Math.abs(Math.sin(ry)) * 1, 0);
  }
  function hitchRail(x, z, ry, len = 3.6) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    bx(len, .1, .1, frameMat, 0, 1, 0, g);
    for (const sx of [-len / 2 + .1, len / 2 - .1]) bx(.12, 1.1, .12, frameMat, sx, .55, 0, g);
    addStaticBox(x, .5, z, Math.abs(Math.cos(ry)) * len / 2 + Math.abs(Math.sin(ry)) * .1, .5, Math.abs(Math.cos(ry)) * .1 + Math.abs(Math.sin(ry)) * len / 2, 0);
  }
  function tufts() {                                              // matas de pasto seco y arbustos
    const N = 900, geo = new THREE.ConeGeometry(.05, .55, 4), m = new THREE.MeshStandardMaterial({ color: 0xb59a52, roughness: 1 });
    const im = new THREE.InstancedMesh(geo, m, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    let i = 0;
    while (i < N) {
      const cx = rnd(-42, 42), cz = rnd(-42, 42);
      if (town.inTown(cx, cz, 1) || Math.abs(cx + 31.85) < 2.5) continue;
      for (let k = 0; k < 9 && i < N; k++, i++) {
        const s = rnd(.6, 1.6);
        e.set(rnd(-.3, .3), rnd(0, 6), rnd(-.3, .3)); q.setFromEuler(e);
        m4.compose(p.set(cx + rnd(-.5, .5), .25 * s, cz + rnd(-.5, .5)), q, sc.set(s, s, s)); im.setMatrixAt(i, m4);
        im.setColorAt(i, col.setHSL(rnd(.1, .15), rnd(.3, .5), rnd(.35, .55)));
      }
    }
    im.receiveShadow = true; scene.add(im);
  }

  /* ---------- CONSTRUCCIÓN ---------- */
  roadDecal();
  rails(); station(); waterTower(-28.2, 3.85); poles();
  saloon(); stable();
  for (const lx of [-18, -6, 6, 17]) { streetLamp(lx, -1.1); streetLamp(lx + 4, 5.1); }
  hay(-9.5, -14.3, .3); hay(-8.6, -13.6, 1.2); hay(-20.8, -17.6, 0); crateStack(-7.0, -14.8, .4); bench(-9.5, -2.4, 0);
  well(15.5, 0.2); notice(7.8, 5.2, Math.PI); hitchRail(-7.0, 5.0, 0); hitchRail(3.0, 5.0, 0); hitchRail(7.6, -2.0, 0, 3);
  // fila norte (miran al sur)
  const N = { rot: 0, porch: 1.05, d: 6.65, z: -6.475 };
  house({ ...N, x: -2.1, w: 5.6, h: 4.0, wall: 'pale', sign: 'GENERAL STORE', extras: ['barrels','poster'], windows: 2 });
  house({ ...N, x: 2.75, w: 3.5, h: 4.2, wall: 'orange', sign: 'BARBER', extras: ['bench','chimney'], windows: 1, doorX: 0.7 });
  house({ ...N, x: 6.55, w: 3.3, h: 3.8, wall: 'brown', sign: 'DOCTOR', extras: ['poster','chimney'], windows: 1, doorX: -.6 });
  house({ ...N, x: 12.5, w: 6.5, h: 4.4, wall: 'grey', sign: 'UNDERTAKER', extras: ['bench','chimney'], windows: 2 });
  house({ x: 14.05, z: -10.95, w: 3.4, d: 2.3, h: 3, wall: 'brown', windows: 0 });
  // casas del este (miran al oeste)
  const E = { rot: -Math.PI / 2, d: 4.8 };
  house({ ...E, x: 24.1, z: -3.7, w: 5.7, d: 5.0, h: 3.8, wall: 'orange', porch: .7, windows: 2 });
  house({ ...E, x: 25.2, z: 1.65, w: 3.3, h: 3.4, wall: 'pale', porch: .7, windows: 1, doorX: .5 });
  house({ ...E, x: 25.2, z: 6.45, w: 4.3, h: 3.6, wall: 'brown', porch: .7, windows: 1, doorX: -.6 });
  // fila sur (miran al norte)
  const Sx = { rot: Math.PI, porch: 1.05 };
  house({ ...Sx, x: -14.5, z: 12.1, w: 6.65, d: 10.4, h: 5.2, wall: 'pale', sign: 'HOTEL', extras: ['bench','poster'], windows: 2, upperWin: true, roofRise: 1.3 });
  house({ ...Sx, x: -6.45, z: 10.75, w: 7.7, d: 8.3, h: 4.0, wall: 'orange', sign: 'GUNSMITH', extras: ['barrels','chimney'], windows: 2 });
  house({ ...Sx, x: 3.15, z: 11.9, w: 7.3, d: 10.6, h: 4.2, wall: 'stone', stone: true, sign: 'SHERIFF', extras: ['poster','bench'], windows: 2, lit: false });
  house({ ...Sx, x: 10.85, z: 10.4, w: 5.6, d: 7.6, h: 3.8, wall: 'brown', sign: 'TELEGRAPH', extras: ['poster','barrels'], windows: 2 });
  // carretas, corral, letrina, ruinas
  cart(-2.1, -14.2, .3); cart(-26.8, 9.1, 1.2); cart(29.1, 8.9, -.5);
  fence(-29.5, 12, -29.5, 20); fence(-29.5, 20, -23.5, 20); fence(-23.5, 12, -23.5, 17);
  outhouse(-8.2, -15.6); ruin(27.5, 15.4);
  tufts();
  desert();
  buildSurroundings({ scene, canvasTex });
  return town;
}

/* =====================================================================
   TERRENO, MESETAS Y ROCAS (ruido procedural)
   ===================================================================== */
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash2(ix, iy) * (1 - u) + hash2(ix + 1, iy) * u) * (1 - v) + (hash2(ix, iy + 1) * (1 - u) + hash2(ix + 1, iy + 1) * u) * v;
}
const fbm2 = (x, y, o = 4) => { let a = .5, v = 0; for (let i = 0; i < o; i++) { v += a * vnoise(x, y); x *= 2.03; y *= 2.03; a *= .5; } return v; };
function vnoise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), u), L(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), u), v),
    L(L(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), u), L(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), u), v), w);
}

// Suelo: arena con manchas de color, dunas lejanas fuera de la cerca y textura con relieve
export function buildGround({ scene, canvasTex, map }) {
  const SIZE = 600, SEG = 160;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
    const dune = THREE.MathUtils.smoothstep(r, 50, 120) * (fbm2(x * .018, z * .018) * 16 + Math.abs(Math.sin(x * .03 + fbm2(z * .02, x * .02) * 4)) * 4);
    pos.setY(i, dune);
    const n1 = fbm2(x * .04 + 9, z * .04), n2 = fbm2(x * .25, z * .25, 3), n3 = fbm2(x * .012 + 4, z * .012);
    const l = .72 + n1 * .5 + n2 * .12;
    col[i * 3] = l * (1 + n3 * .22 - .08); col[i * 3 + 1] = l * (1 - n3 * .04); col[i * 3 + 2] = l * (1 - n3 * .3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  let t = map;
  if (!t) t = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#c9a678'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const l = 30 + Math.random() * 45; g.fillStyle = `hsla(${24 + Math.random() * 14}, 38%, ${l}%, ${.1 + Math.random() * .3})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); }
    for (let i = 0; i < 260; i++) {                                   // grietas y guijarros
      const x = Math.random() * w, y = Math.random() * h;
      g.strokeStyle = `rgba(70,48,28,${.12 + Math.random() * .2})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) g.lineTo(x + (Math.random() - .5) * 40, y + (Math.random() - .5) * 40); g.stroke();
      g.fillStyle = `rgba(${Math.random() < .5 ? '90,70,50' : '220,200,170'},.55)`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2, 0, 0, 7); g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(110, 110); t.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.5, vertexColors: true, roughness: 1, metalness: 0 }));
  mesh.receiveShadow = true; scene.add(mesh);
}

// Roca con ruido y degradado de color (para formaciones del escenario)
export function makeRock(s = 1, color = 0x8a7a68) {
  const geo = new THREE.IcosahedronGeometry(s, 2), pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color(color), seed = Math.random() * 50;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = 1 + (vnoise3(x * 1.3 + seed, y * 1.3, z * 1.3) - .5) * .7 + (vnoise3(x * 4 + seed, y * 4, z * 4) - .5) * .12;
    pos.setXYZ(i, x * k, y * k * .8, z * k);
    const shade = .75 + .35 * ((y / s + 1) / 2) + (vnoise3(x * 6, y * 6, z * 6) - .5) * .2;
    cols[i * 3] = c.r * shade; cols[i * 3 + 1] = c.g * shade; cols[i * 3 + 2] = c.b * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  m.castShadow = m.receiveShadow = true; return m;
}

// Mesetas lejanas con estratos de color y laderas erosionadas
export function buildSurroundings({ scene, canvasTex }) {
  const strata = canvasTex(256, 512, (g, w, h) => {
    const cols = ['#a4573a', '#c0764a', '#d7a06a', '#8d4a35', '#c98f5c', '#b5653f', '#dcb783'];
    let y = 0;
    while (y < h) { const bh = 10 + Math.random() * 38; g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(0, y, w, bh); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y, w, 2); y += bh; }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '60,30,20' : '255,220,170'},${Math.random() * .12})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 6, 1 + Math.random() * 14); }
  });
  strata.wrapS = THREE.RepeatWrapping; strata.repeat.set(3, 1);
  const sideM = new THREE.MeshStandardMaterial({ map: strata, bumpMap: strata, bumpScale: 3, roughness: 1, flatShading: true });
  const topM = new THREE.MeshStandardMaterial({ color: 0xb98e64, roughness: 1 });
  const rnd = (a, b) => a + Math.random() * (b - a);
  function mesa(x, z, rt, rb, h, base = 0) {
    const geo = new THREE.CylinderGeometry(rt, rb, h, 22, 8, false), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i), n = vnoise3(px * .12 + x, py * .1, pz * .12 + z);
      const k = 1 + (n - .5) * .45 * (pos.getY(i) > -h / 2 + .1 ? 1 : .3);
      pos.setXYZ(i, px * k, py, pz * k);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, [sideM, topM, topM]); m.position.set(x, base + h / 2, z); m.rotation.y = Math.random() * 6; m.castShadow = false; scene.add(m);
    return m;
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + rnd(-.15, .15), d = rnd(78, 140), rb = rnd(11, 26), h = rnd(14, 42), x = Math.cos(a) * d, z = Math.sin(a) * d;
    const base = THREE.MathUtils.smoothstep(Math.hypot(x, z), 50, 120) * 6;
    mesa(x, z, rb * rnd(.55, .8), rb, h, base - 2);
    if (Math.random() < .5) mesa(x + rnd(-3, 3), z + rnd(-3, 3), rb * .35, rb * .5, h * rnd(.4, .7), base + h - 3);   // segundo escalón
  }
  for (let i = 0; i < 34; i++) {                                                    // peñascos de transición
    const a = Math.random() * Math.PI * 2, d = rnd(52, 80), r = makeRock(rnd(2.5, 7), 0x9a7a5a);
    r.position.set(Math.cos(a) * d, rnd(0, 1.5), Math.sin(a) * d); r.rotation.y = Math.random() * 6; scene.add(r);
  }
}