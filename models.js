/* Sáu mô hình 3D. Mỗi mô hình: {root, box:[rộng, cao], view:{yaw,pitch}, update(dt, S), labels(S)} */
(function () {
  const P = Physics, V3 = THREE.Vector3, UP = new V3(0, 1, 0), X = new V3(1, 0, 0), TAU = Math.PI * 2;
  const COL = { a: 0xff5a36, b: 0x35a7ff, p: 0xe46bff, g: 0xb7f03c }, KEY = ['a', 'b', 'p', 'g'], NAME = { a: 'α', b: 'β⁻', p: 'β⁺', g: 'γ' };
  const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .5, metalness: .1 }, o));
  const flat = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c, toneMapped: false }, o));
  const M = { lead: std(0x59616b, { roughness: .55, metalness: .6 }), dark: std(0x1b1e22, { roughness: .8 }), base: std(0xd9d4c7, { roughness: .8 }), rod: std(0xb9bfc4, { metalness: .8, roughness: .3 }), hole: flat(0x0b0c0e) };
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const box = (g, w, h, d, mat, x, y, z) => add(g, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const cyl = (g, r, h, mat, x, y, z) => add(g, new THREE.CylinderGeometry(r, r, h, r > .5 ? 96 : 28), mat, x, y, z);

  function texture(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const trefoil = texture(256, 256, (c, w) => {
    c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, w); c.fillStyle = '#16181b'; c.translate(w / 2, w / 2);
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + Math.PI + i * TAU / 3; c.beginPath(); c.arc(0, 0, 104, a - Math.PI / 6, a + Math.PI / 6); c.arc(0, 0, 32, a + Math.PI / 6, a - Math.PI / 6, true); c.fill(); }
    c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fill();
  });
  // Ghép nhiều hình thành một, có màu đỉnh
  function merge(list) {
    const pos = [], nor = [], col = [], c = new THREE.Color();
    for (const [g0, hex] of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); c.set(hex); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  }
  const ball = (r, x, y, z, d = 2) => new THREE.IcosahedronGeometry(r, d).translate(x, y, z);
  class Wave extends THREE.Curve { getPoint(t, o = new V3()) { const e = Math.sin(Math.PI * t); return o.set((t - .5) * .26, Math.sin(t * TAU * 3) * .034 * e, 0); } }
  const GEO = {
    a: merge([[ball(.03, .019, .019, .019), 0xff5a36], [ball(.03, -.019, -.019, .019), 0xff5a36], [ball(.03, .019, -.019, -.019), 0xd8dde2], [ball(.03, -.019, .019, -.019), 0xd8dde2]]),
    b: merge([[ball(.026, 0, 0, 0), COL.b]]), p: merge([[ball(.026, 0, 0, 0), COL.p]]), g: merge([[new THREE.TubeGeometry(new Wave(), 40, .0075, 5), COL.g]])
  };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), _d = new V3();
  // Đàn hạt cùng loại vẽ bằng InstancedMesh
  class Swarm {
    constructor(type, n, parent) { this.mesh = new THREE.InstancedMesh(GEO[type], type === 'g' ? flat(0xffffff, { vertexColors: true }) : std(0xffffff, { vertexColors: true, roughness: .35 }), n); this.mesh.frustumCulled = false; this.n = n; this.k = 0; parent.add(this.mesh); }
    begin() { this.k = 0; }
    put(x, y, z, dx, dy, dz, s = 1) { if (this.k >= this.n) return; _q.setFromUnitVectors(X, _d.set(dx, dy, dz)); this.mesh.setMatrixAt(this.k++, _m.compose(_p.set(x, y, z), _q, _s.setScalar(s))); }
    end() { this.mesh.count = this.k; this.mesh.instanceMatrix.needsUpdate = true; }
  }
  const swarms = (n, parent) => Object.fromEntries(KEY.map(k => [k, new Swarm(k, n, parent)]));
  class Poly extends THREE.Curve { constructor(p, y0) { super(); this.p = p; this.y0 = y0; } getPoint(t, o = new V3()) { const n = this.p.length / 2 - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), u = f - i, p = this.p; return o.set(p[2 * i] * (1 - u) + p[2 * i + 2] * u, this.y0 + p[2 * i + 1] * (1 - u) + p[2 * i + 3] * u, 0); } getPointAt(t, o) { return this.getPoint(t, o); } }
  function arrow(parent, mat, len = .34, r = .011) {
    const g = new THREE.Group(); cyl(g, r, len - .08, mat, 0, (len - .08) / 2, 0); add(g, new THREE.ConeGeometry(r * 3, .09, 16), mat, 0, len - .045, 0); g.traverse(o => o.renderOrder = 5); parent.add(g);
    g.aim = (x, y, z, dx, dy, dz) => { g.position.set(x, y, z); g.quaternion.setFromUnitVectors(UP, _d.set(dx, dy, dz).normalize()); }; return g;
  }
  function leadBox(g, x, y, w = .7, h = .56, holes = [0]) {                          // x: mặt có lỗ
    box(g, w, h, .56, M.lead, x - w / 2, y, 0); const s = Math.min(.36, h * .7); add(g, new THREE.PlaneGeometry(s, s), new THREE.MeshStandardMaterial({ map: trefoil, roughness: .6 }), x - w / 2 - (h > 1 ? .13 : 0), y, .282);
    for (const q of holes) { const r = add(g, new THREE.TorusGeometry(.045, .014, 10, 28), M.rod, x, y + q, 0); r.rotation.y = Math.PI / 2; const c = add(g, new THREE.CircleGeometry(.044, 24), M.hole, x + .002, y + q, 0); c.rotation.y = Math.PI / 2; }
  }

  // ---------- 1 và 2: lệch trong điện trường, từ trường ----------
  function bend(kind) {
    const root = new THREE.Group(), Y = 1.58, elec = kind === 'e', H = P.HALF;
    box(root, 3.6, .07, .9, M.base, -.35, .035, 0); leadBox(root, P.X0, Y); box(root, .14, Y - .3, .14, M.rod, P.X0 - .35, (Y - .3) / 2 + .02, 0);
    // Màn huỳnh quang cong
    { const n = 64, A = 1.9, pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = -A + 2 * A * i / n; for (const z of [-.2, .2]) pos.push(Math.cos(a) * P.R, Y + Math.sin(a) * P.R, z); if (i < n) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(root, g, std(0xcfe8c4, { side: THREE.DoubleSide, transparent: true, opacity: .42, depthWrite: false }));
      for (const z of [-.2, .2]) { const c = new THREE.TubeGeometry(new (class extends THREE.Curve { getPoint(t, o = new V3()) { const a = -A + 2 * A * t; return o.set(Math.cos(a) * P.R, Y + Math.sin(a) * P.R, z); } })(), 80, .01, 6); add(root, c, M.rod); }
      box(root, .05, .16, .4, M.rod, .3, .15, 0); }
    const fieldG = new THREE.Group(); root.add(fieldG); const arrows = [], fmat = flat(elec ? 0xffe08a : 0x9ff0dc, { transparent: true, opacity: .75 });
    let plates = [], marks, tex = {};
    if (elec) {
      const sign = c => texture(512, 128, (x, w, h) => { x.fillStyle = c === '+' ? '#d8402a' : '#2767c9'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const cx = (i + .5) * w / 6; x.fillRect(cx - 24, h / 2 - 6, 48, 12); if (c === '+') x.fillRect(cx - 6, h / 2 - 24, 12, 48); } });
      tex = { '+': sign('+'), '-': sign('-') };
      for (const s of [1, -1]) { const m = new THREE.MeshStandardMaterial({ map: tex['+'], roughness: .5 }), t = box(root, 1, .1, .5, m, 0, Y + s * (P.GAP + .05), 0); plates.push(t); const r = .3; box(root, .05, .05, r, M.rod, .42 * s, Y + s * (P.GAP + .05), -.25 - r / 2); }
      for (const s of [1, -1]) box(root, .05, Y + .3 - .07 - (s < 0 ? .5 : 0), .05, M.rod, .42 * s, (Y + .3 - (s < 0 ? .5 : 0)) / 2 + .035, -.52);
      for (const x of [-.4, -.2, 0, .2, .4]) for (const z of [-.17, .17]) { const a = arrow(fieldG, fmat, .3, .005); a.userData = [x, z]; arrows.push(a); }
    } else {
      const face = std(0x2767c9, { roughness: .45 }), front = std(0xd8402a, { transparent: true, opacity: .16, depthWrite: false, roughness: .3 }), h = P.POLE * 2;
      box(root, 1, h, .16, face, 0, Y, -.42); const f = box(root, 1, h, .16, front, 0, Y, .42); f.renderOrder = 6;
      const ed = new THREE.LineSegments(new THREE.EdgesGeometry(f.geometry), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7 })); f.add(ed);
      plates = [face, front, ed]; const steel = std(0x7b848c, { metalness: .7, roughness: .4 }); box(root, .5, Y - P.POLE - .05, .12, steel, 0, (Y - P.POLE) / 2 + .03, -.42); box(root, .5, Y - P.POLE - .05, .12, steel, 0, (Y - P.POLE) / 2 + .03, .42); box(root, .5, .12, .96, steel, 0, .13, 0);
      const mk = into => { const t = texture(512, 512, (c, w) => { c.strokeStyle = c.fillStyle = '#eafff8'; c.lineWidth = 7; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const x = (i + .5) * w / 5, y = (j + .5) * w / 6, r = 15; if (into) { c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke(); } else { c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); } } }); return t; };
      tex = { in: mk(true), out: mk(false) }; marks = add(root, new THREE.PlaneGeometry(1, h), new THREE.MeshBasicMaterial({ map: tex.in, transparent: true, depthWrite: false }), 0, Y, -.33);
      for (const x of [-.42, .42]) for (const y of [-.5, .5]) { const a = arrow(fieldG, fmat, .5, .006); a.userData = [x, y]; arrows.push(a); }
    }
    const rays = {}, sw = swarms(14, root), spotG = new THREE.CircleGeometry(.06, 24); let key = '', phase = 0;
    for (const k of KEY) { const tube = add(root, new THREE.BufferGeometry(), flat(COL[k], { transparent: true, opacity: k === 'g' ? .5 : .62, depthWrite: false })); tube.frustumCulled = false; tube.renderOrder = 2; const spot = add(root, spotG, flat(COL[k], { side: THREE.DoubleSide })); rays[k] = { tube, spot, f: arrow(root, flat(0xffffff), .36, .012), v: arrow(root, flat(COL[k]), .36, .012) }; }
    function solve(S) {
      const s = S[kind], id = [s.v, s.k, s.strong].join(); if (id === key) return; key = id;
      const kV = s.v * P.UMAX, B = s.v * (s.strong ? P.BSTRONG : P.BWEAK), on = Math.abs(s.v) > .005, big = s.k && !s.strong;
      for (const k of KEY) {
        const f = elec ? { E: on ? P.fieldE(kV) : 0 } : { B: on ? B : 0 }; f.k = k === 'a' && big ? (elec ? 3 : 20) : 1; const r = rays[k]; r.path = P.path(k, f); r.real = P.path(k, Object.assign({}, f, { k: 1 }));
        const c = new Poly(r.path.pts, Y); r.tube.geometry.dispose(); r.tube.geometry = new THREE.TubeGeometry(c, Math.min(400, Math.ceil(r.path.pts.length / 4)), .011, 6);
        const n = r.path.pts.length, x = r.path.pts[n - 2], y = r.path.pts[n - 1]; r.end = [x, y]; const a = Math.atan2(y, x); r.spot.position.set(Math.cos(a) * (P.R - .012), Y + Math.sin(a) * (P.R - .012), 0); r.spot.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(-Math.cos(a), -Math.sin(a), 0));
        const m = r.path.mid * 2; if (m > 0) { const p = r.path.pts, dx = p[m + 2] - p[m], dy = p[m + 3] - p[m + 1], L = Math.hypot(dx, dy), d = r.path.dir; r.at = [p[m], p[m + 1]]; r.v.aim(p[m], Y + p[m + 1], .02, dx, dy, 0); r.fd = elec ? [0, d] : [-dy / L * d, dx / L * d]; r.f.aim(p[m], Y + p[m + 1], .02, r.fd[0], r.fd[1], 0); }
      }
      fieldG.visible = on;
      if (elec) { plates[0].material.map = tex[on ? s.v > 0 ? '+' : '-' : '+']; plates[1].material.map = tex[on ? s.v > 0 ? '-' : '+' : '+']; for (const p of plates) { p.material.color.set(0xffffff); if (!on) { p.material.map = null; p.material.color.set(0x9aa3aa); } p.material.needsUpdate = true; } const d = s.v > 0 ? -1 : 1; for (const a of arrows) a.aim(a.userData[0], Y - d * .15, a.userData[1], 0, d, 0); }
      else { const into = s.v > 0; plates[1].color.set(into ? 0xe2452d : 0x2f78e8); plates[0].color.set(into ? 0x2456a6 : 0xb03a28); marks.visible = on; marks.material.map = into ? tex.in : tex.out; for (const a of arrows) a.aim(a.userData[0], Y + a.userData[1], into ? .25 : -.25, 0, 0, into ? -1 : 1); }
    }
    return {
      root, rays, box: [3.7, 3.05], view: { yaw: elec ? .3 : .24, pitch: .14 },
      update(dt, S) {
        solve(S); phase += dt; const s = S[kind];
        for (const k of KEY) {
          const r = rays[k], on = S.rays[k], w = sw[k], pts = r.path.pts, n = pts.length / 2 - 1; r.tube.visible = on; r.spot.visible = on && r.path.end === 'screen'; r.f.visible = on && s.vec && r.path.mid > 0; r.v.visible = r.f.visible; w.begin();
          if (on) { const L = n * .004, gap = .42, sp = k === 'a' ? .5 : k === 'g' ? 1.3 : 1.1; for (let q = (phase * sp) % gap; q < L; q += gap) { const i = Math.min(n - 1, Math.floor(q / .004)), dx = pts[2 * i + 2] - pts[2 * i], dy = pts[2 * i + 3] - pts[2 * i + 1], l = Math.hypot(dx, dy); w.put(pts[2 * i], Y + pts[2 * i + 1], 0, dx / l, dy / l, 0); } }
          w.end(); r.spot.scale.setScalar(1 + .12 * Math.sin(phase * 9 + KEY.indexOf(k)));
        }
      },
      labels(S) {
        const s = S[kind], on = Math.abs(s.v) > .005, L = [{ p: [P.X0 - .35, Y + .4, 0], t: 'Hộp chì chứa nguồn', big: true }];
        for (const k of KEY) if (S.rays[k]) { const [x, y] = rays[k].end, l = Math.hypot(x, y), scr = rays[k].path.end === 'screen'; L.push({ p: scr ? [x / l * 1.56, Y + y / l * 1.56, 0] : rays[k].path.end === 'box' ? [x + .1, Y + y + Math.sign(y) * .13, 0] : [x, Y + y * 1.8, 0], t: NAME[k], c: k }); if (s.vec && rays[k].path.mid > 0) L.push({ p: [rays[k].at[0] + rays[k].fd[0] * .44, Y + rays[k].at[1] + rays[k].fd[1] * .44, 0], t: 'F' }); }
        if (on && elec) L.push({ p: [0, Y + .48, 0], t: s.v > 0 ? 'Bản dương' : 'Bản âm' }, { p: [0, Y - .48, 0], t: s.v > 0 ? 'Bản âm' : 'Bản dương' });
        if (on && !elec) L.push({ p: [-.38, Y + .72, .42], t: s.v > 0 ? 'Cực N (trước)' : 'Cực S (trước)' }, { p: [.4, Y - .72, -.42], t: s.v > 0 ? 'Cực S (sau)' : 'Cực N (sau)' });
        return L;
      }
    };
  }

  // ---------- 3: đâm xuyên ----------
  function pierce() {
    const root = new THREE.Group(), YS = { a: 1.5, b: 1, g: .5 }, X1 = -1.35, X2 = 1.75, K = ['a', 'b', 'g']; box(root, 4.3, .07, .9, M.base, 0, .035, 0); leadBox(root, X1, 1, .7, 1.6, [.5, 0, -.5]);
    const paper = std(0xfffdf5, { roughness: .9, side: THREE.DoubleSide }), mats = { paper, al: std(0xc9d2d8, { metalness: .75, roughness: .35, transparent: true, opacity: .82 }), pb: std(0x4b535c, { metalness: .5, roughness: .5, transparent: true, opacity: .82 }) };
    const X0 = { paper: -.75, al: 0, pb: .8 }, W = { paper: t => .02 + t * .1, al: t => .04 + t * .022, pb: t => .05 + t * .0045 }, pl = {};
    for (const m of ['paper', 'al', 'pb']) { pl[m] = box(root, 1, 1.75, .7, mats[m], X0[m], .95, 0); box(root, .34, .06, .8, M.dark, X0[m], .1, 0); }
    const det = {}; for (const k of K) { const c = cyl(root, .13, .3, M.dark, X2 + .15, YS[k], 0); c.rotation.z = Math.PI / 2; const f = add(root, new THREE.CircleGeometry(.115, 28), flat(COL[k]), X2 - .002, YS[k], 0); f.rotation.y = -Math.PI / 2; det[k] = { f, glow: 0 }; }
    box(root, .08, 1.7, .3, M.rod, X2 + .3, .9, 0);
    const sw = swarms(60, root), beam = {}; for (const k of K) { beam[k] = cyl(root, .012, 1, flat(COL[k], { transparent: true, opacity: .4, depthWrite: false }), 0, YS[k], 0); beam[k].rotation.z = Math.PI / 2; }
    const parts = [], flashes = [], fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.05, 1), flat(0xffffff, { transparent: true, opacity: .8, depthWrite: false }), 40); fl.frustumCulled = false; root.add(fl);
    let clock = { a: 0, b: .1, g: .2 }, key = ''; const layers = S => ['paper', 'al', 'pb'].map(m => ({ m, t: S.p[m] }));
    return {
      root, layers, box: [4.7, 1.95], view: { yaw: .32, pitch: .2 }, through: (k, S) => P.through(k, layers(S)),
      update(dt, S) {
        const L = layers(S), id = L.map(l => l.t).join(); if (id !== key) { key = id; for (const l of L) { pl[l.m].visible = l.t > 0; pl[l.m].scale.x = W[l.m](l.t); } parts.length = 0; }
        for (const k of K) {
          clock[k] -= dt; const sp = k === 'a' ? 1.1 : k === 'g' ? 2.4 : 2; if (clock[k] < 0) { clock[k] = .13 + Math.random() * .1; const s = P.stop(k, L); let end = X2; if (s) { const l = L[s.i], w = W[l.m](l.t); end = X0[l.m] - w / 2 + w * s.f; } parts.push({ k, x: X1, end, hit: !s, sp, dy: (Math.random() - .5) * .03, dz: (Math.random() - .5) * .03 }); }
          const T = P.through(k, L); let xe = X2; if (T === 0) for (const l of L) if (l.t > 0 && P.through(k, L.slice(0, L.indexOf(l) + 1)) === 0) { xe = X0[l.m]; break; } beam[k].scale.y = xe - X1; beam[k].position.x = (xe + X1) / 2; beam[k].material.opacity = .4;
          det[k].glow = Math.max(0, det[k].glow - dt * 3); det[k].f.material.color.set(COL[k]).multiplyScalar(.18 + .82 * Math.min(1, det[k].glow)); sw[k].begin();
        }
        for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.x += q.sp * dt; if (q.x >= q.end) { if (q.hit) det[q.k].glow = Math.min(1.3, det[q.k].glow + .7); else flashes.push({ x: q.end, y: YS[q.k] + q.dy, z: q.dz, c: COL[q.k], t: 0 }); parts.splice(i, 1); continue; } sw[q.k].put(q.x, YS[q.k] + q.dy, q.dz, 1, 0, 0); }
        for (const k of K) sw[k].end(); while (flashes.length > 40) flashes.shift(); const c = new THREE.Color();
        for (let i = flashes.length - 1; i >= 0; i--) if ((flashes[i].t += dt * 3) > 1) flashes.splice(i, 1);
        flashes.forEach((f, i) => { fl.setMatrixAt(i, _m.makeScale(1 - f.t, 1 - f.t, 1 - f.t).setPosition(f.x, f.y, f.z)); fl.setColorAt(i, c.set(f.c)); }); fl.count = flashes.length; fl.instanceMatrix.needsUpdate = true; if (fl.instanceColor) fl.instanceColor.needsUpdate = true;
      },
      labels(S) {
        const nf = (x, d = 0) => x.toLocaleString('vi-VN', { maximumFractionDigits: d }), L = K.map(k => ({ p: [X1 - .1, YS[k], .3], t: k === 'b' ? 'β' : NAME[k], c: k }));
        for (const k of K) { const T = P.through(k, layers(S)) * 100; L.push({ p: [X2 + .2, YS[k] + .2, 0], t: T === 0 ? 'bị chặn' : T < 1 ? 'còn dưới 1%' : `còn ${nf(T)}%`, c: k }); }
        if (S.p.paper > 0) L.push({ p: [X0.paper, 1.92, 0], t: `Giấy, ${Math.round(S.p.paper * 10)} tờ` }); if (S.p.al > 0) L.push({ p: [X0.al, 1.92, 0], t: `Nhôm ${nf(S.p.al, 1)} mm` }); if (S.p.pb > 0) L.push({ p: [X0.pb, 1.92, 0], t: `Chì ${nf(S.p.pb)} mm` }); return L;
      }
    };
  }

  // ---------- 4: ion hoá, buồng sương (1 đơn vị = 10 cm) ----------
  function cloud() {
    const root = new THREE.Group(), R = 1.3, Y = .3, H = .34; cyl(root, R + .12, .16, M.dark, 0, .08, 0); const floor = cyl(root, R, .03, flat(0x0a0d11), 0, .17, 0);
    const wall = add(root, new THREE.CylinderGeometry(R + .02, R + .02, H, 72, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .13, roughness: .05, side: THREE.DoubleSide, depthWrite: false }), 0, .17 + H / 2, 0);
    for (const y of [.17, .17 + H]) { const t = add(root, new THREE.TorusGeometry(R + .02, .018, 10, 90), M.rod, 0, y, 0); t.rotation.x = Math.PI / 2; }
    cyl(root, .035, .14, M.rod, 0, .24, 0); const src = add(root, new THREE.SphereGeometry(.05, 20, 14), std(0xffd21f, { emissive: 0x6b5200 }), 0, Y + .02, 0);
    const T = 22, N = 420, geo = new THREE.IcosahedronGeometry(1, 0), mesh = new THREE.InstancedMesh(geo, flat(0xf4f8ff, { transparent: true, opacity: .85 }), T * N); mesh.frustumCulled = false; root.add(mesh);
    const arr = mesh.instanceMatrix.array; for (let i = 0; i < T * N; i++) arr[16 * i + 15] = 1; const tracks = Array.from({ length: T }, () => ({ life: 9, n: 0, size: new Float32Array(N) })), g = () => (Math.random() + Math.random() + Math.random() - 1.5);
    const counts = { a: 0, b: 0, g: 0 }; let next = { a: 0, b: .2, g: .3 }, ti = 0;
    function spawn(k) {
      const id = ti++ % T, t = tracks[id]; let a = Math.random() * TAU, x = 0, z = 0, y = Y + .02, n = 0; t.life = 0; t.k = k; counts[k]++;
      const drop = (x, y, z, s) => { if (n >= N || Math.hypot(x, z) > R - .03) return; const o = 16 * (id * N + n); arr[o + 12] = x; arr[o + 13] = Math.max(.2, y); arr[o + 14] = z; t.size[n++] = s; };
      if (k === 'a') { const L = .41 * (1 + g() * .02), c = Math.cos(a), s = Math.sin(a), tilt = g() * .12; for (let i = 0; i < N; i++) { const f = Math.pow(Math.random(), .85), w = .009 + .006 * f, d = .05 + f * L; drop(c * d - s * g() * w * 1.6, y + tilt * d + g() * w * 1.6, s * d + c * g() * w * 1.6, .007 + Math.random() * .006); } }
      else { let E = 1, len = 0, max = 2.2; if (k === 'g') { const r = R * Math.sqrt(Math.random()) * .85, b = Math.random() * TAU; x = r * Math.cos(b); z = r * Math.sin(b); max = .2 + Math.random() * .3; E = .25; } const st = .0072; while (len < max && n < N && Math.hypot(x, z) < R) { a += g() * (k === 'g' ? .3 : .075); x += Math.cos(a) * st; z += Math.sin(a) * st; y += g() * .003; len += st; if (Math.random() < .62) drop(x + g() * .005, y + g() * .005, z + g() * .005, .0045 + Math.random() * .003); } }
      t.n = n;
    }
    const every = { a: .55, b: .6, g: 1.1 };
    return {
      root, box: [2.95, .55], view: { yaw: 0, pitch: 1.02 }, counts, spawn,
      update(dt, S) {
        for (const k of ['a', 'b', 'g']) if (S.i.ray === k || S.i.ray === 'all') { next[k] -= dt; if (next[k] < 0) { next[k] = every[k] * -Math.log(1 - Math.random() * .95); spawn(k); } }
        for (let j = 0; j < T; j++) { const t = tracks[j]; t.life += dt; const v = Math.min(1, t.life * 5) * Math.max(0, 1 - Math.max(0, t.life - 1.6) / 2.6); for (let i = 0; i < N; i++) { const o = 16 * (j * N + i), s = i < t.n ? t.size[i] * v : 0; arr[o] = arr[o + 5] = arr[o + 10] = s; if (i < t.n) arr[o + 13] = Math.max(.2, arr[o + 13] - dt * .012); } } mesh.instanceMatrix.needsUpdate = true;
      },
      clear() { for (const t of tracks) t.life = 9; counts.a = counts.b = counts.g = 0; },
      labels() { return [{ p: [0, .5, 0], t: 'Nguồn' }, { p: [0, .56, -R], t: 'Buồng sương, đường kính 26 cm', big: true }]; }
    };
  }

  // ---------- 5: máy đếm (thước: 1 đơn vị = 25 cm) ----------
  function geiger() {
    const root = new THREE.Group(), Y = .55, U = 4, bench = new THREE.Group(), src = new THREE.Vector3(0, Y, 0); root.add(bench); cyl(root, .3, .06, M.base, 0, .03, 0); cyl(root, .03, Y, M.rod, 0, Y / 2, 0); add(root, new THREE.SphereGeometry(.075, 24, 18), std(0xffd21f, { emissive: 0x8a6a00 }), 0, Y, 0);
    const ruler = texture(2048, 96, (c, w, h) => { c.fillStyle = '#f6e7b0'; c.fillRect(0, 0, w, h); c.fillStyle = '#16181b'; c.font = '600 44px sans-serif'; c.textAlign = 'center'; for (let i = 0; i <= 100; i++) { const x = 8 + (w - 16) * i / 100, b = i % 10 === 0; c.fillRect(x - 1.5, 0, 3, b ? 34 : i % 5 ? 14 : 24); if (b && i && i < 100) c.fillText(i, x, 82); } });
    box(bench, U + .4, .05, .5, M.base, U / 2, .025, 0); const rl = add(bench, new THREE.PlaneGeometry(U, .19), new THREE.MeshStandardMaterial({ map: ruler, roughness: .8 }), U / 2, .052, .13); rl.rotation.x = -Math.PI / 2;
    const probe = new THREE.Group(); bench.add(probe); { const t = cyl(probe, .1, .5, std(0x30363d, { metalness: .4 }), .25, Y, 0); t.rotation.z = Math.PI / 2; const f = add(probe, new THREE.CircleGeometry(.09, 24), std(0xe9c46a, { metalness: .6 }), -.002, Y, 0); f.rotation.y = -Math.PI / 2; box(probe, .06, Y - .1, .06, M.rod, .25, (Y - .1) / 2 + .02, 0); box(probe, .22, .04, .3, M.dark, .25, .07, 0); }
    const led = add(probe, new THREE.SphereGeometry(.035, 14, 10), flat(0x401010), .4, Y + .11, 0); const shield = box(root, .16, .62, .7, M.lead, .36, Y - .05, 0), foot = box(root, .1, .24, .1, M.rod, .36, .13, 0); shield.visible = foot.visible = false;
    const sw = new Swarm('g', 90, root), ph = []; let flash = 0;
    return {
      root, src, probe, bench, box: [4.6, 1.1], view: { yaw: .12, pitch: .32 }, blink() { flash = 1; },
      blocked: d => d.x > 0 && Math.abs(d.z / d.x) < .35 / .36 && d.y / d.x < .31 / .36,     // hướng d có bị tấm chì che không
      update(dt, S) {
        const pb = S.c.pb; shield.visible = foot.visible = pb; bench.visible = !S.phone; probe.position.x = S.c.r / 25; flash = Math.max(0, flash - dt * 9); led.material.color.setRGB(.2 + flash, .05, .05);
        while (ph.length < 80) { const z = Math.random() * 1.45 - .45, a = Math.random() * TAU, q = Math.sqrt(1 - z * z), d = new V3(q * Math.cos(a), z, q * Math.sin(a)); ph.push({ d, r: Math.random() * (ph.full ? .1 : 2.4), max: 0 }); } ph.full = true;
        sw.begin(); for (let i = ph.length - 1; i >= 0; i--) { const q = ph[i]; q.r += dt * 1.5; if (!q.max) { q.max = 2.6; if (q.d.y < 0) q.max = Math.min(q.max, -Y / q.d.y); if (pb && this.blocked(q.d) && Math.random() < .92) q.max = Math.min(q.max, .36 / q.d.x); } if (q.r > q.max) { ph.splice(i, 1); continue; } sw.put(q.d.x * q.r, Y + q.d.y * q.r, q.d.z * q.r, q.d.x, q.d.y, q.d.z, .8 * Math.min(1, (2.6 - q.r) * 2 + .1)); } sw.end();
      },
      labels(S) { const L = [{ p: [0, Y + .24, 0], t: 'Nguồn γ' }]; if (S.c.pb) L.push({ p: [.36, .98, 0], t: 'Chì 20 mm' }); if (!S.phone) L.push({ p: [S.c.r / 25 + .25, Y + .3, 0], t: `Đầu dò, cách ${S.c.r} cm` }); return L; }
    };
  }

  // ---------- 6: phân rã ----------
  function decay() {
    const root = new THREE.Group(), NX = 10, NY = 5, N0 = NX * NX * NY, s = .215, off = (NX - 1) / 2 * s; cyl(root, 1.62, .07, M.base, 0, .035, 0);
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.082, 2), std(0xffffff, { roughness: .4 }), N0); mesh.frustumCulled = false; root.add(mesh); const heatL = new THREE.PointLight(0xff5a1c, 0, 6); heatL.position.set(0, .15, 0); root.add(heatL); const ring = add(root, new THREE.CircleGeometry(1.35, 48), flat(0xff5a1c, { transparent: true, opacity: 0, depthWrite: false }), 0, .074, 0); ring.rotation.x = -Math.PI / 2;
    const pos = [], gone = new Uint8Array(N0), age = new Float32Array(N0), c = new THREE.Color(), PAR = new THREE.Color(0xffb51f), DAU = new THREE.Color(0x7c8894), WHITE = new THREE.Color(0xffffff); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) for (let k = 0; k < NX; k++) pos.push(i * s - off, .24 + j * s, k * s - off);
    const sw = swarms(120, root), fly = [], m = { root, N0, box: [2.9, 1.35], view: { yaw: .5, pitch: .36 }, N: N0, x: 0, hist: [[0, N0]], clock: 0 };
    m.reset = () => { gone.fill(0); age.fill(9); fly.length = 0; m.N = N0; m.x = 0; m.hist = [[0, N0]]; }; m.reset();
    m.update = (dt, S) => {
      m.clock += dt; const iso = P.ISO[S.d.iso];
      if (S.d.run) { const dx = dt / 6, p = P.chance(dx); m.x += dx; for (let i = 0; i < N0; i++) if (!gone[i] && Math.random() < p) { gone[i] = 1; age[i] = 0; m.N--; const z = Math.random() * 1.2 - .2, a = Math.random() * TAU, q = Math.sqrt(1 - z * z); if (fly.length < 110) fly.push({ k: iso.ray, i, d: [q * Math.cos(a), z, q * Math.sin(a)], r: 0 }); } if (m.x - m.hist[m.hist.length - 1][0] > .02) m.hist.push([m.x, m.N]); if (m.x >= 6 || !m.N) { S.d.run = false; S.d.done = true; } }
      const hot = S.d.hot; heatL.intensity = hot ? 6 : 0; ring.material.opacity = hot ? .55 + .1 * Math.sin(m.clock * 7) : 0; const j = hot ? .026 : .004;
      for (let i = 0; i < N0; i++) { age[i] += dt; const f = Math.max(0, 1 - age[i] * 2.2), t = m.clock * (hot ? 22 : 5) + i * 1.7; mesh.setMatrixAt(i, _m.makeScale(1 + f * .7, 1 + f * .7, 1 + f * .7).setPosition(pos[3 * i] + j * Math.sin(t), pos[3 * i + 1] + j * Math.sin(t * 1.3 + 2), pos[3 * i + 2] + j * Math.cos(t * .9))); mesh.setColorAt(i, gone[i] ? c.copy(DAU).lerp(WHITE, f) : PAR); }
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; for (const k of KEY) sw[k].begin();
      for (let q = fly.length - 1; q >= 0; q--) { const f = fly[q]; f.r += dt * (f.k === 'a' ? 1.1 : 1.8); const lim = f.d[1] < 0 ? Math.min(2, (pos[3 * f.i + 1] - .08) / -f.d[1]) : 2; if (f.r > lim) { fly.splice(q, 1); continue; } sw[f.k].put(pos[3 * f.i] + f.d[0] * f.r, pos[3 * f.i + 1] + f.d[1] * f.r, pos[3 * f.i + 2] + f.d[2] * f.r, ...f.d, 1.3); }
      for (const k of KEY) sw[k].end();
    };
    m.labels = () => []; return m;
  }
  window.Models = { COL, KEY, NAME, make: { e: () => bend('e'), b: () => bend('b'), p: pierce, i: cloud, c: geiger, d: decay } };
})();
