/* Kiểm tra phần vật lí, không cần trình duyệt: node kiem-tra.js */
const P = require('./physics.js'); let bad = 0; const ok = (c, t) => { console.log((c ? 'ĐẠT  ' : 'HỎNG ') + t); if (!c) bad++; }, near = (a, b, e) => Math.abs(a / b - 1) < e;
const E = P.fieldE(100), e = t => P.path(t, { E }), b = (t, B, k) => P.path(t, { B, k });
ok(e('a').angle < 0 && e('p').angle < 0 && e('b').angle > 0 && e('g').angle === 0, `Điện trường: α ${e('a').angle.toFixed(1)}°, β+ ${e('p').angle.toFixed(1)}° về bản âm; β− ${e('b').angle.toFixed(1)}° về bản dương; γ đi thẳng`);
ok(near(Math.tan(e('a').angle * Math.PI / 180), 2 * E * .2 / (P.RAYS.a.p * P.RAYS.a.beta * 1e6), .02), 'Góc lệch của α khớp công thức qEL/(pv)');
ok(['a', 'b', 'p', 'g'].every(t => e(t).end === 'screen'), 'Ở 100 kV mọi tia vẫn tới màn');
ok(e('a').angle === -P.path('a', { E: -E }).angle, 'Đổi cực thì α lệch ngược lại');
const w = P.BWEAK; ok(b('a', w).angle > 0 && b('p', w).angle > 0 && b('b', w).angle < 0 && b('g', w).angle === 0, `Từ trường 12 mT: α ${b('a', w).angle.toFixed(2)}°, β− ${b('b', w).angle.toFixed(0)}°, γ 0°`);
ok(near(P.radius('b', w), .2425, .01) && near(P.radius('a', .5), .676, .01), `Bán kính: β ở 12 mT ${(P.radius('b', w) * 100).toFixed(1)} cm, α ở 0,5 T ${(P.radius('a', .5) * 100).toFixed(1)} cm`);
ok(near(Math.sin(b('a', .5).angle * Math.PI / 180), .2 / P.radius('a', .5), .02), 'Góc lệch của α khớp sinθ = L/r');
ok(b('b', .5).end === 'box' && b('a', .5).end === 'screen', '0,5 T: β− quay ngược về hộp chì, α vẫn tới màn');
const L = (p, a, c) => [{ m: 'paper', t: p }, { m: 'al', t: a }, { m: 'pb', t: c }], T = P.through;
ok(T('a', L(0, 0, 0)) === 1 && T('a', L(.1, 0, 0)) === 0 && T('b', L(.1, 0, 0)) > .85, 'Một tờ giấy: chặn α, β gần như đi qua');
ok(T('b', L(0, 5, 0)) === 0 && T('g', L(0, 5, 0)) > .88, `Nhôm 5 mm: chặn β (tầm ${(P.RB / 2.7 * 10).toFixed(1)} mm), γ còn ${(T('g', L(0, 5, 0)) * 100).toFixed(0)}%`);
ok(T('g', L(0, 0, 50)) > 0 && T('g', L(0, 0, 50)) < .01, `Chì 50 mm: γ còn ${(T('g', L(0, 0, 50)) * 100).toFixed(2)}%`);
for (const [t, l] of [['b', L(.3, .5, 0)], ['g', L(.1, 5, 10)]]) { let n = 0; for (let i = 0; i < 40000; i++) if (!P.stop(t, l)) n++; ok(Math.abs(n / 40000 - T(t, l)) < .012, `Gieo ngẫu nhiên khớp lí thuyết (${t}): ${(n / 400).toFixed(1)}% và ${(T(t, l) * 100).toFixed(1)}%`); }
ok(near((P.rate(.1) - P.BACK) / (P.rate(.2) - P.BACK), 4, 1e-9), 'Xa gấp 2 thì số đếm giảm 4 lần');
for (const m of [3, 100]) { let s = 0; for (let i = 0; i < 20000; i++) s += P.poisson(m); ok(near(s / 20000, m, .02), `Số đếm Poisson trung bình ${(s / 20000).toFixed(2)} (đặt ${m})`); }
let N = 20000; for (let i = 0; i < 100; i++) { let d = 0; for (let j = 0; j < N; j++) if (Math.random() < P.chance(.02)) d++; N -= d; } ok(near(N, 5000, .06), `Sau 2 chu kì bán rã: còn ${N} trên 20000`);
const D = { a: [4, 2], b: [0, -1], p: [0, 1] }; for (const s of P.ISO) ok(s.A === s.A2 + D[s.ray][0] && s.Z === s.Z2 + D[s.ray][1], `${s.name}: bảo toàn số khối và điện tích`);
process.exit(bad ? 1 : 0);
