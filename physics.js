/* Vật lí tia phóng xạ. Đơn vị: MeV, MeV/c, mét, tesla, volt. Chạy được cả trên trình duyệt lẫn Node. */
(function (G) {
  const mk = (q, m, K) => { const p = Math.sqrt(K * K + 2 * K * m); return { q, m, K, p, beta: p / (K + m) }; };
  const RAYS = { a: mk(2, 3727.38, 5.5), b: mk(-1, .511, .5), p: mk(1, .511, .5), g: mk(0, 0, .662) };

  // ---------- Lệch trong điện trường, từ trường ----------
  // Mặt phẳng (x, y), gốc ở giữa vùng có trường; 1 đơn vị mô hình = 0,2 m
  const UNIT = .2, HALF = .5, GAP = .2, POLE = .6, R = 1.4, X0 = -1.35, UMAX = 100, BWEAK = .012, BSTRONG = .5;
  const fieldE = kV => -kV * 1e3 / (2 * GAP * UNIT);            // kV > 0: bản trên dương, E hướng xuống
  // f = {E: V/m theo +y, B: T, dương là đi vào mặt giấy (−z), k: hệ số phóng đại lực}
  function path(type, f) {
    const r = RAYS[type], ds = .004, k = f.k || 1, E = f.E || 0, B = f.B || 0, pts = [X0, 0]; let x = X0, y = 0, px = r.p, py = 0, end = 'screen', i0 = -1, i1 = -1;
    for (let n = 1; n < 6000; n++) {
      const inside = Math.abs(x) < HALF && Math.abs(y) < (E ? GAP : POLE);
      if (inside && r.q) {
        if (i0 < 0) i0 = n; i1 = n;
        if (E) { const p = Math.hypot(px, py), b = p / Math.hypot(p, r.m); py += k * r.q * E * 1e-6 / b * ds * UNIT; }
        if (B) { const a = k * 299.792 * r.q * B / r.p * ds * UNIT, c = Math.cos(a), s = Math.sin(a);[px, py] = [px * c - py * s, px * s + py * c]; }
      }
      const p = Math.hypot(px, py); x += px / p * ds; y += py / p * ds; pts.push(x, y);
      if (E && Math.abs(x) < HALF && Math.abs(y) >= GAP) { end = 'plate'; break; }
      if (x < X0) { end = 'box'; break; }
      if (Math.hypot(x, y) >= R) break;
    }
    return { pts, end, angle: Math.atan2(py, px) * 180 / Math.PI, mid: i0 < 0 ? -1 : (i0 + i1) >> 1, dir: Math.sign(r.q * (E || B)) };
  }
  const radius = (type, B) => RAYS[type].q && B ? RAYS[type].p / (299.792 * Math.abs(RAYS[type].q * B)) : Infinity;   // m

  // ---------- Đâm xuyên ----------
  // rho: g/cm³; mu: hệ số hấp thụ của tia gamma 0,662 MeV (1/cm). Bề dày tính bằng mm.
  const MAT = { paper: { rho: .8, mu: .062 }, al: { rho: 2.7, mu: .201 }, pb: { rho: 11.35, mu: 1.25 } };
  const RA = 5e-3, EB = 1.5, RB = .412 * Math.pow(EB, 1.265 - .0954 * Math.log(EB)), MUB = 22 / Math.pow(EB, 1.33);     // g/cm²; β có năng lượng cực đại 1,5 MeV
  const depth = (type, l) => l.t / 10 * (type === 'g' ? MAT[l.m].mu : MAT[l.m].rho);
  const pass = (type, d) => type === 'g' ? Math.exp(-d) : type === 'a' ? (d < RA ? 1 : 0) : d >= RB ? 0 : Math.exp(-MUB * d) * (1 - Math.pow(d / RB, 4));
  const through = (type, layers) => pass(type, layers.reduce((s, l) => s + depth(type, l), 0));
  // Chọn ngẫu nhiên nơi một hạt dừng: {i: lớp, f: phần bề dày đã đi qua}, null nếu hạt xuyên qua hết
  function stop(type, layers, rnd = Math.random) {
    const u = 1 - rnd(); let d;
    if (type === 'g') d = -Math.log(u); else if (type === 'a') d = RA; else { let a = 0, b = RB; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (pass(type, c) > u) a = c; else b = c; } d = a; }
    for (let i = 0; i < layers.length; i++) { const w = depth(type, layers[i]); if (w > 0 && d < w) return { i, f: d / w }; d -= w; }
    return null;
  }

  // ---------- Máy đếm ----------
  const GAMMA1 = 1, BACK = .5;                                  // số đếm mỗi giây ở cách nguồn 1 m; phông nền
  const rate = (r, pbMM = 0) => GAMMA1 / (r * r) * Math.exp(-pbMM / 10 * MAT.pb.mu) + BACK;
  function poisson(m, rnd = Math.random) {
    if (m > 40) { const g = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); return Math.max(0, Math.round(m + g * Math.sqrt(m))); }
    let L = Math.exp(-m), k = 0, p = rnd(); while (p > L) { k++; p *= rnd(); } return k;
  }

  // ---------- Phân rã ----------
  const ISO = [
    { id: 'I', A: 131, Z: 53, sym: 'I', name: 'Iodine-131', T: 8.02, u: 'ngày', ray: 'b', A2: 131, Z2: 54, sym2: 'Xe', use: 'dùng trong chẩn đoán và điều trị tuyến giáp' },
    { id: 'Po', A: 210, Z: 84, sym: 'Po', name: 'Polonium-210', T: 138.4, u: 'ngày', ray: 'a', A2: 206, Z2: 82, sym2: 'Pb', use: 'nguồn phát tia α, rất độc nếu vào cơ thể' },
    { id: 'F', A: 18, Z: 9, sym: 'F', name: 'Fluorine-18', T: 109.8, u: 'phút', ray: 'p', A2: 18, Z2: 8, sym2: 'O', use: 'dùng trong chụp cắt lớp PET' },
    { id: 'C', A: 14, Z: 6, sym: 'C', name: 'Carbon-14', T: 5730, u: 'năm', ray: 'b', A2: 14, Z2: 7, sym2: 'N', use: 'dùng để xác định tuổi cổ vật' }
  ];
  const left = (N0, x) => N0 * Math.pow(2, -x);                 // x = t/T
  const chance = dx => 1 - Math.pow(2, -dx);                    // xác suất một hạt nhân phân rã trong khoảng dx = dt/T

  const P = { RAYS, UNIT, HALF, GAP, POLE, R, X0, UMAX, BWEAK, BSTRONG, fieldE, path, radius, MAT, RA, RB, through, stop, GAMMA1, BACK, rate, poisson, ISO, left, chance };
  if (typeof module !== 'undefined') module.exports = P; else G.Physics = P;
})(this);
