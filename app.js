(function () {
  const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)], V3 = THREE.Vector3, P = Physics, { KEY, NAME } = Models, body = document.body.classList;
  const nf = (x, d = 0) => x.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const press = (b, on) => b.setAttribute('aria-pressed', !!on), html = (e, t) => { if (e._t !== t) { e._t = t; e.innerHTML = t; } };
  const nu = (A, Z, s) => `<span class="nu"><span><i>${A}</i><i>${Z}</i></span>${s}</span>`;
  const S = { m: 'e', mode: '3d', pause: false, names: true, phone: false, rays: { a: true, b: true, p: true, g: true }, e: { v: .8, k: true, vec: false }, b: { v: .8, k: true, vec: false, strong: false }, p: { paper: .1, al: 5, pb: 20 }, i: { ray: 'a' }, c: { r: 20, pb: false, snd: false }, d: { iso: 0, run: false, hot: false, done: false } };
  const CARD = .096;                                           // cạnh ô đen của thẻ đã in, mét
  const XRS = { e: .2, b: .2, p: .18, i: .26, c: .2, d: .22 }, CS = { e: .6, b: .6, p: .55, i: .9, c: .65, d: .8 };

  // ---------- Cảnh ----------
  const view = $('view'), gl = $('gl'), renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0); renderer.xr.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .02, 100);
  {
    const env = new THREE.Scene(), b = (x, y, z, w, h, d, c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); env.add(m); };
    b(0, 0, 0, 30, 30, 30, 0xa4a9ae, .5); b(0, 13, 0, 14, .5, 10, 0xffffff, 6); b(-13, 3, 6, .5, 10, 8, 0xeaf2ff, 3); b(12, 2, 9, .5, 8, 5, 0xfff0dc, 3);
    const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromScene(env, .03).texture; g.dispose();
  }
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(3, 6, 5); scene.add(sun);
  const root = new THREE.Group(); scene.add(root); const made = {}, model = () => made[S.m] || (made[S.m] = Models.make[S.m](), root.add(made[S.m].root), made[S.m]);
  const cam = { yaw: 0, pitch: 0, zoom: 1 }, place = { yaw: 0, size: 1, base: 0 }, card = { pos: new V3(), quat: new THREE.Quaternion(), ok: false }; let xr = null, xrPlaced = false;

  // ---------- Giao diện ----------
  function setModel(m) {
    S.m = m; const cur = model(); for (const k in made) made[k].root.visible = k === m; Object.assign(cam, cur.view, { zoom: 1 });
    all('[data-for]').forEach(e => { e.hidden = !e.dataset.for.split(' ').includes(m); }); all('nav button').forEach(b => { press(b, b.dataset.m === m); if (b.dataset.m === m) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }); $('panel').scrollTop = 0; meas = null; sync(); if (m === 'c') drawC();
  }
  function sync() {
    const s = S[S.m]; $('u').value = Math.round(S.e.v * 100); $('uV').textContent = nf(S.e.v * 100) + ' kV'; $('bf').value = S.b.v; $('bV').textContent = nf(S.b.v * (S.b.strong ? P.BSTRONG * 1000 : P.BWEAK * 1000), S.b.strong ? 0 : 1) + ' mT';
    all('#mag button').forEach(b => press(b, !!+b.dataset.v === S.b.strong)); all('#rays button').forEach(b => press(b, S.rays[b.dataset.k])); all('#pre button').forEach(b => press(b, b.dataset.v === [S.p.paper, S.p.al, S.p.pb].join())); all('#ion button').forEach(b => press(b, b.dataset.v === S.i.ray));
    press($('vec'), s.vec); press($('big'), s.k && !s.strong); $('big').disabled = S.m === 'b' && S.b.strong; press($('names'), S.names); $('play').textContent = S.pause ? 'Chạy tiếp' : 'Tạm dừng';
    [['t0', 'paper'], ['t1', 'al'], ['t2', 'pb']].forEach(([i, k]) => { $(i).value = S.p[k]; }); $('t0V').textContent = S.p.paper ? Math.round(S.p.paper * 10) + ' tờ (' + nf(S.p.paper, 1) + ' mm)' : 'không có'; $('t1V').textContent = S.p.al ? nf(S.p.al, 1) + ' mm' : 'không có'; $('t2V').textContent = S.p.pb ? nf(S.p.pb) + ' mm' : 'không có';
    $('r').value = S.c.r; $('rV').textContent = S.c.r + ' cm'; press($('pb'), S.c.pb); press($('snd'), S.c.snd); press($('phone'), S.phone); if (S.m === 'c') { $('phone').hidden = S.mode === '3d'; $('rTool').hidden = S.phone; }
    $('iso').value = S.d.iso; press($('hot'), S.d.hot); $('go').textContent = S.d.run ? 'Tạm dừng' : S.d.done ? 'Chạy lại' : made.d && made.d.x > 0 ? 'Chạy tiếp' : 'Bắt đầu';
    const big = (S.m === 'e' || S.m === 'b') && s.k && !s.strong && S.rays.a && Math.abs(s.v) > .005; $('scale').hidden = !big; if (big) $('scale').textContent = `Độ lệch tia α được phóng đại ${S.m === 'e' ? 3 : 20} lần`;
    if (S.m === 'p') html($('tP'), '<tr><th>Tia</th><th>Đi qua</th></tr>' + ['a', 'b', 'g'].map(k => { const T = made.p.through(k, S) * 100; return `<tr><td class="${k}">${k === 'b' ? 'β' : NAME[k]}</td><td>${T === 0 ? '0%' : T < 1 ? nf(T, 2) + '%' : nf(T) + '%'}</td></tr>`; }).join(''));
    if (S.m === 'd') { const i = P.ISO[S.d.iso], r = { a: nu(4, 2, 'He'), b: nu(0, '−1', 'e'), p: nu(0, '+1', 'e') }[i.ray]; html($('eq'), nu(i.A, i.Z, i.sym) + '<span>→</span>' + nu(i.A2, i.Z2, i.sym2) + '<span>+</span>' + r); html($('use'), `${i.name} phát tia ${NAME[i.ray]}, chu kì bán rã ${nf(i.T, i.T % 1 ? (i.id === 'I' ? 2 : 1) : 0)} ${i.u}, ${i.use}.${i.ray === 'a' ? '' : ` Khi phân rã còn có hạt ${i.ray === 'b' ? 'phản neutrino' : 'neutrino'}, không vẽ trên hình.`}`); }
  }
  P.ISO.forEach((i, k) => $('iso').append(new Option(i.name, k)));
  const bind = (id, f, ev = 'onclick') => { $(id)[ev] = e => { f(e.target); sync(); }; };
  all('nav button').forEach(b => { b.onclick = () => { const was = xrPlaced; setModel(b.dataset.m); if (S.mode === 'xr') root.visible = xrPlaced = was; }; });
  bind('u', e => S.e.v = e.value / 100, 'oninput'); bind('bf', e => S.b.v = +e.value, 'oninput');
  all('#mag button').forEach(b => b.onclick = () => { S.b.strong = !!+b.dataset.v; sync(); }); all('#rays button').forEach(b => b.onclick = () => { S.rays[b.dataset.k] = !S.rays[b.dataset.k]; sync(); });
  all('#pre button').forEach(b => b.onclick = () => { [S.p.paper, S.p.al, S.p.pb] = b.dataset.v.split(',').map(Number); sync(); }); all('#ion button').forEach(b => b.onclick = () => { S.i.ray = b.dataset.v; made.i.clear(); made.i.spawn(S.i.ray === 'all' ? 'a' : S.i.ray); sync(); });
  bind('t0', e => S.p.paper = +e.value, 'oninput'); bind('t1', e => S.p.al = +e.value, 'oninput'); bind('t2', e => S.p.pb = +e.value, 'oninput');
  bind('vec', () => S[S.m].vec = !S[S.m].vec); bind('big', () => S[S.m].k = !S[S.m].k); bind('names', () => S.names = !S.names); bind('play', () => S.pause = !S.pause); bind('home', home);
  bind('r', e => { S.c.r = +e.value; meas = null; }, 'oninput'); bind('pb', () => { S.c.pb = !S.c.pb; meas = null; }); bind('snd', () => { S.c.snd = !S.c.snd; if (S.c.snd) wake(); }); bind('phone', () => { S.phone = !S.phone; meas = null; if (S.phone) { S.c.snd = true; wake(); if (!anchored()) hint(S.mode === 'xr' ? 'Chạm vào mặt bàn để đặt nguồn trước.' : 'Hướng camera vào thẻ AR để đo khoảng cách.', 4000); } });
  bind('meas', () => { if (!meas) meas = { t: 0, n: 0, r: 0, k: 0 }; }); bind('clr', () => { pts2.length = 0; drawC(); });
  bind('go', () => { if (S.d.done) { made.d.reset(); S.d.done = false; S.d.run = true; } else S.d.run = !S.d.run; }); bind('again', () => { made.d.reset(); S.d.run = S.d.done = false; }); bind('hot', () => S.d.hot = !S.d.hot); bind('iso', e => { S.d.iso = +e.value; made.d.reset(); S.d.run = S.d.done = false; }, 'onchange');
  $('panelBtn').onclick = () => $('panelBtn').setAttribute('aria-expanded', body.toggle('open'));
  let hintT = 0; function hint(t, ms = 0) { const h = $('hint'); if (h.textContent !== t) h.textContent = t; h.hidden = !t; clearTimeout(hintT); if (t && ms) hintT = setTimeout(() => { h.hidden = true; h.textContent = ''; }, ms); }

  // ---------- Máy đếm ----------
  let meas = null, avg = 0, live = 0, phoneR = 0, ac = null, noise = null; const pts2 = [];
  function wake() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (!noise) { noise = ac.createBuffer(1, 400, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < 400; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 60); } } catch (_) { S.c.snd = false; } }
  function click() { if (!S.c.snd || !ac || !noise) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = noise; g.gain.value = .5; s.connect(g).connect(ac.destination); s.start(ac.currentTime + Math.random() * .016); }
  const _a = new V3(), _b = new V3();
  function count(dt) {
    const g = made.c; let r = S.c.r / 100, pb = S.c.pb; phoneR = 0;
    if (S.phone) {                                             // khoảng cách thật từ điện thoại tới nguồn
      if (!anchored()) return; _a.setFromMatrixPosition(viewCam().matrixWorld); _b.copy(g.src).applyMatrix4(root.matrixWorld); r = phoneR = Math.max(.03, _a.distanceTo(_b) * (S.mode === 'card' ? CARD : 1));
      _a.applyMatrix4(root.matrixWorld.clone().invert()).sub(g.src).normalize(); pb = S.c.pb && g.blocked(_a);
    }
    const old = live; live = P.rate(r, pb ? 20 : 0); if (Math.abs(live - old) > .25 * live) avg = live; const n = P.poisson(live * dt); if (n) { g.blink(); for (let i = 0; i < Math.min(n, 3); i++) click(); }
    const w = Math.exp(-dt / 1); avg = avg * w + n / dt * (1 - w);
    if (meas) { meas.t += dt; meas.n += n; meas.r += r * dt; if (pb) meas.k = 1; if (meas.t >= 5) { pts2.push({ r: meas.r / meas.t * 100, n: meas.n / meas.t, c: meas.n, pb: meas.k }); if (pts2.length > 12) pts2.shift(); meas = null; drawC(); } }
  }
  function plot(cv, xm, ym, xt, yt, xl, yl, draw) {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(devicePixelRatio, 2); if (!w) return; cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.scale(k, k); const L = 40, R = 10, T = 22, B = 36, X = x => L + x / xm * (w - L - R), Y = y => h - B - y / ym * (h - T - B);
    c.font = '13px "Be Vietnam Pro",sans-serif'; c.lineWidth = 1; for (const [v, t] of yt) { c.strokeStyle = '#e2e5e7'; c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(w - R, Y(v)); c.stroke(); c.fillStyle = '#555f68'; c.textAlign = 'right'; c.fillText(t, L - 6, Y(v) + 4); } c.textAlign = 'center'; for (const [v, t] of xt) c.fillText(t, Math.min(X(v), w - 12), h - B + 16);
    c.fillText(xl, (L + w) / 2, h - 3); c.textAlign = 'left'; c.fillText(yl, 2, 12); c.save(); c.beginPath(); c.rect(L, T - 6, w - L, h - T - B + 8); c.clip(); draw(c, X, Y); c.restore();
  }
  const line = (c, f, a, b, X, Y) => { c.beginPath(); for (let i = 0; i <= 120; i++) { const x = a + (b - a) * i / 120; c.lineTo(X(x), Y(f(x))); } c.stroke(); };
  function drawC() {
    const top = Math.max(30, ...pts2.map(p => p.n * 1.1)), ym = top > 200 ? 450 : top > 110 ? 200 : top > 30 ? 110 : 30, st = { 450: 100, 200: 50, 110: 25, 30: 10 }[ym], yt = []; for (let y = 0; y <= ym; y += st) yt.push([y, y]);
    plot($('plotC'), 105, ym, [0, 20, 40, 60, 80, 100].map(x => [x, x]), yt, 'Khoảng cách (cm)', 'Số đếm mỗi giây', (c, X, Y) => { c.lineWidth = 2; c.strokeStyle = '#8a939b'; c.setLineDash([5, 4]); line(c, x => P.rate(x / 100), 4, 105, X, Y); c.setLineDash([]); for (const p of pts2) { c.beginPath(); c.arc(X(p.r), Y(p.n), 5, 0, 7); c.fillStyle = p.pb ? '#2c3238' : '#4f7a00'; c.fill(); } });
    html($('tC'), pts2.length ? '<tr><th>Khoảng cách</th><th>Vật chắn</th><th>Đếm trong 5 s</th></tr>' + pts2.map(p => `<tr><td>${nf(p.r)} cm</td><td>${p.pb ? 'Chì' : 'Không'}</td><td>${p.c}</td></tr>`).join('') : '<tr><td>Chưa có số đo. Bấm <b>Đo 5 giây</b>. Đường nét đứt là lí thuyết khi không chắn.</td></tr>');
  }
  function drawD() { const d = made.d, N0 = d.N0; plot($('plotD'), 6, N0 * 1.04, [0, 1, 2, 3, 4, 5, 6].map(x => [x, x ? x + 'T' : 0]), [[0, 0], [125, 125], [250, 250], [500, 500]], 'Thời gian', 'Số hạt nhân còn lại', (c, X, Y) => { c.lineWidth = 2; c.strokeStyle = '#8a939b'; c.setLineDash([5, 4]); line(c, x => P.left(N0, x), 0, 6, X, Y); c.setLineDash([]); c.strokeStyle = '#c4320f'; c.lineWidth = 3; c.beginPath(); for (const [x, n] of d.hist) c.lineTo(X(x), Y(n)); c.lineTo(X(d.x), Y(d.N)); c.stroke(); }); }
  function hud() {
    const m = model(), it = (a, b) => `<span>${a} <b>${b}</b></span>`; let t = '';
    if (S.m === 'e' || S.m === 'b') {
      const rows = KEY.map(k => { const r = m.rays[k].real, A = r.angle, up = A > .005, dn = A < -.005, back = r.end === 'box'; return { k, A, back, side: back ? 'quay ngược lại' : !up && !dn ? 'đi thẳng' : S.m === 'e' ? ((up === (S.e.v > 0)) ? 'về bản dương' : 'về bản âm') : up ? 'lên trên' : 'xuống dưới' }; }), v = S[S.m].v;
      t = Math.abs(v) < .005 ? `<span>Không có ${S.m === 'e' ? 'điện' : 'từ'} trường, các tia đi thẳng</span>` : rows.filter(r => S.rays[r.k]).map(r => it(NAME[r.k], r.back ? 'quay ngược' : nf(Math.abs(r.A), Math.abs(r.A) < 10 && r.k !== 'g' ? 1 : 0) + '°')).join('').replace(/^(?=.)/, '<span>Góc lệch thật:</span>') || '<span>Chọn ít nhất một tia</span>';
      if (S.m === 'e') html($('tE'), '<tr><th>Tia</th><th>Hướng</th><th>Góc lệch thật</th></tr>' + rows.map(r => `<tr><td class="${r.k}">${NAME[r.k]}</td><td>${r.side}</td><td>${nf(Math.abs(r.A), 1)}°</td></tr>`).join(''));
      else { const B = v * (S.b.strong ? P.BSTRONG : P.BWEAK); html($('tB'), '<tr><th>Tia</th><th>Hướng</th><th>Bán kính thật</th></tr>' + rows.map(r => { const R = P.radius(r.k, Math.abs(v) < .005 ? 0 : B); return `<tr><td class="${r.k}">${NAME[r.k]}</td><td>${r.side}</td><td>${R === Infinity ? 'không cong' : R >= 1 ? nf(R, 1) + ' m' : nf(R * 100, 1) + ' cm'}</td></tr>`; }).join('')); }
    } else if (S.m === 'p') { const th = k => m.through(k, S) * 100, f = x => x === 0 ? '0%' : x < 1 ? '<1%'.replace('<', '&lt;') : nf(x) + '%'; t = '<span>Đi qua được:</span>' + it('α', f(th('a'))) + it('β', f(th('b'))) + it('γ', f(th('g'))); }
    else if (S.m === 'i') t = { a: 'Vệt α: đậm, thẳng, ngắn', b: 'Vệt β: mảnh, dài, hơi ngoằn ngoèo', g: 'Tia γ: chỉ thấy vệt electron ngắn bị bật ra', all: 'Tìm vệt đậm của α và vệt mảnh của β' }[S.i.ray].replace(/^/, '<span>') + '</span>';
    else if (S.m === 'c') t = S.phone && !phoneR ? '<span>Chưa xác định được khoảng cách tới nguồn</span>' : `<span class="lead"><b>${nf(avg, avg < 10 ? 1 : 0)}</b> lần/giây</span>` + it('Cách nguồn', nf((phoneR || S.c.r / 100) * 100) + ' cm') + (meas ? it('Đang đo', nf(5 - meas.t, 1) + ' s') : '');
    else { const i = P.ISO[S.d.iso], d = m; t = it('Còn', d.N) + it('Đã phân rã', d.N0 - d.N) + it('t =', nf(d.x, 1) + ' T'); html($('nums'), `<div><dt>Thời gian</dt><dd>${nf(d.x * i.T, d.x * i.T < 100 ? 1 : 0)} ${i.u}</dd></div><div><dt>Còn lại theo lí thuyết</dt><dd>${nf(P.left(d.N0, d.x))}</dd></div><div><dt>Còn lại trong mô hình</dt><dd>${d.N}</dd></div>`); drawD(); }
    html($('live'), t);
  }

  // ---------- Kéo, chụm ----------
  function home() { Object.assign(cam, model().view, { zoom: 1 }); place.yaw = 0; place.size = 1; if (S.mode === 'xr') { xrPlaced = false; root.visible = false; } }
  const pts = new Map(); let moved = 0, pinch = 0; const anchored = () => S.mode === 'xr' ? xrPlaced : S.mode === 'card' && performance.now() - ARKit.cam.seen < 1200;
  const turn = (dx, dy) => { if (S.mode === 'xr' || anchored()) place.yaw += dx; else { cam.yaw -= dx; cam.pitch = clamp(cam.pitch + dy, -.1, 1.5); } }, zoomBy = k => { if (S.mode === 'xr' || anchored()) place.size = clamp(place.size * k, .3, 3); else cam.zoom = clamp(cam.zoom / k, .25, 2.2); };
  view.addEventListener('pointerdown', e => { if (e.target !== gl && e.target !== view) return; try { e.target.setPointerCapture(e.pointerId); } catch (_) { /* con trỏ đã nhả */ } moved = pts.size ? 99 : 0; pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  view.addEventListener('pointermove', e => {
    const a = pts.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1) turn(dx * .008, dy * .008); else { const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoomBy(d / pinch); pinch = d; }
  });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, e => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (t === 'pointerup' && !pts.size && moved < 9 && S.mode === 'xr' && !xrPlaced) putDown(); });
  view.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });

  // ---------- AR ----------
  function setMode(m) {
    S.mode = m; body.toggle('ar', m !== '3d'); body.toggle('cam', m === 'card'); body.toggle('xr', m === 'xr'); body.remove('open'); $('panelBtn').setAttribute('aria-expanded', false); $('arBtn').textContent = m === '3d' ? 'Xem AR' : 'Thoát AR'; $('panelBtn').hidden = m === '3d'; place.yaw = 0; place.size = 1; cam.zoom = 1; S.phone = false; meas = null;
    if (m === '3d') { ARKit.stopCam(); root.visible = true; hint(''); } resize(); sync();
  }
  const fail = t => { $('arErr').textContent = t; if (!$('arDlg').open) $('arDlg').showModal(); };
  $('arBtn').onclick = () => { if (S.mode === 'xr') return xr && xr.end(); if (S.mode === 'card') return setMode('3d'); $('arErr').textContent = ''; $('arDlg').showModal(); }; $('arClose').onclick = () => $('arDlg').close();
  $('goCam').onclick = async () => {
    $('goCam').disabled = true; try { await ARKit.startCam($('cam')); $('arDlg').close(); setMode('card'); hint('Hướng camera vào thẻ AR. Chưa có thẻ thì kéo để xoay mô hình.', 5000); } catch (e) { ARKit.stopCam(); fail(e.message); } $('goCam').disabled = false;
  };
  $('goXR').onclick = async () => {
    $('goXR').disabled = true; $('arDlg').close(); xrPlaced = false;
    try { xr = await ARKit.startXR(renderer, scene, () => { xr = null; xrPlaced = false; setMode('3d'); }); setMode('xr'); root.visible = false; xr.ses.addEventListener('select', () => { if (xr && !xr.overlay && !xrPlaced) putDown(); }); }
    catch (e) { xr = null; setMode('3d'); fail('Không mở được AR đặt bàn trên thiết bị này. Hãy dùng camera và thẻ AR.'); } $('goXR').disabled = false;
  };
  function putDown() { const p = xr && xr.spot(); if (!p) return; const c = new V3().setFromMatrixPosition(viewCam().matrixWorld); root.position.copy(p); place.base = Math.atan2(c.x - p.x, c.z - p.z); place.yaw = 0; xrPlaced = true; root.visible = true; hint('Kéo để xoay, chụm để đổi cỡ.', 4000); }
  ARKit.xrOK().then(ok => { $('xrOpt').hidden = !ok; if (ok) $('goCam').classList.remove('main'); });
  function viewCam() { if (S.mode !== 'xr' || !renderer.xr.isPresenting) return camera; const c = renderer.xr.getCamera(); return c.cameras && c.cameras[0] || c; }

  // ---------- Vẽ ----------
  function resize() { if (renderer.xr.isPresenting) return; const w = view.clientWidth, h = view.clientHeight; if (w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; } if (S.m === 'c') drawC(); }
  new ResizeObserver(resize).observe(view); const aim = new V3(), UP = new V3(0, 1, 0), qy = new THREE.Quaternion();
  function freeCam(fov) {
    root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1); const h = view.clientHeight || 1, a = camera.aspect, k = Math.tan(fov * Math.PI / 360), [bw, bh] = model().box, top = ($('top').offsetHeight + 30) / h, bot = ($('bar').offsetHeight + 20) / h, use = Math.max(.3, 1 - top - bot), sp = Math.abs(Math.sin(cam.pitch)), hh = bh * Math.cos(cam.pitch) + (S.m === 'i' || S.m === 'd' ? bw : .9) * sp;
    const d = Math.max(hh / 2 / (k * use), bw * 1.08 / 2 / (k * a)) * 1.04 * cam.zoom + (S.m === 'i' ? .3 : .5), cp = Math.cos(cam.pitch); aim.set(S.m === 'c' ? 1.9 : S.m === 'e' || S.m === 'b' ? -.25 : 0, bh / 2, 0);
    camera.fov = fov; camera.position.set(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp).multiplyScalar(d).add(aim); camera.lookAt(aim); camera.setViewOffset(1000 * a, 1000, 0, 500 * (bot - top), 1000 * a, 1000); camera.updateProjectionMatrix();
  }
  const divs = [], vp = new THREE.Matrix4(), v = new V3();
  function labels() {
    const L = S.names && root.visible ? model().labels(S).filter(l => !l.big || view.clientWidth > 600) : [], W = view.clientWidth, H = view.clientHeight, c = viewCam(); vp.copy(c.matrixWorld).invert().premultiply(c.projectionMatrix); const got = [];
    L.forEach((l, i) => {
      const d = divs[i] || (divs[i] = $('labels').appendChild(document.createElement('div'))); if (d.textContent !== l.t) d.textContent = l.t; if (d.className !== (l.c || '')) d.className = l.c || ''; v.set(...l.p).applyMatrix4(root.matrixWorld).applyMatrix4(vp); const off = Math.abs(v.z) > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1; d.hidden = off; if (off) return;
      const w = d.offsetWidth, h = d.offsetHeight; got.push({ d, w, h, x: clamp((v.x + 1) / 2 * W - w / 2, 2, W - w - 2), y: (1 - v.y) / 2 * H - h / 2 });
    });
    got.sort((a, b) => a.y - b.y); for (let i = 1; i < got.length; i++) for (let j = 0; j < i; j++) { const a = got[j], b = got[i]; if (a.x < b.x + b.w + 3 && b.x < a.x + a.w + 3 && b.y < a.y + a.h + 2 && b.y > a.y - b.h) b.y = a.y + a.h + 2; }   // đẩy nhãn chồng nhau xuống dưới
    for (const g of got) g.d.style.transform = `translate(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px)`; for (let i = L.length; i < divs.length; i++) divs[i].hidden = true;
  }
  let last = 0, hudT = 0;
  function tick(now, frame) {
    const real = clamp((now - last) / 1000, .001, .5), dt = Math.min(real, .05), m = model(), was = S.d.run; last = now; if (!S.pause || S.m === 'c' || S.m === 'd') m.update(dt, S); else if (S.m === 'e' || S.m === 'b') m.update(0, S); if (was !== S.d.run) sync();
    if (S.mode === 'xr') { if (xr && frame) { const f = xr.frame(frame, xrPlaced); if (!xrPlaced) hint(f ? 'Chạm vào mặt bàn để đặt mô hình.' : 'Đưa điện thoại quét chậm quanh mặt bàn.'); } root.quaternion.setFromAxisAngle(UP, place.base + place.yaw); root.scale.setScalar(XRS[S.m] * place.size); }
    else if (S.mode === 'card') {
      const q = ARKit.track(now), f = ARKit.fovY(view.clientWidth, view.clientHeight); if (q) { if (!card.ok) { card.pos.copy(q.pos); card.quat.copy(q.quat); card.ok = true; } else { card.pos.lerp(q.pos, .4); card.quat.slerp(q.quat, .35); } }
      if (now - ARKit.cam.seen < 1200) { camera.clearViewOffset(); camera.fov = f; camera.position.set(0, 0, 0); camera.quaternion.identity(); camera.updateProjectionMatrix(); root.position.copy(card.pos); root.quaternion.copy(card.quat).multiply(qy.setFromAxisAngle(UP, place.yaw)); root.scale.setScalar(CS[S.m] * place.size); } else { card.ok = false; freeCam(f); }
    } else freeCam(34);
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(); if (S.m === 'c') count(real); renderer.render(scene, camera); labels(); if (now - hudT > 120) { hudT = now; hud(); }
  }
  window.APP = { S, cam, place, made, root, camera, renderer, setModel, setMode, sync, tick, pts2 };
  setModel(/^#[ebpicd]$/.test(location.hash) ? location.hash[1] : 'e'); resize(); drawC(); renderer.setAnimationLoop(tick);
})();
