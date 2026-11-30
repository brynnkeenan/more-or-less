/* More or Less — spinnable furniture models.
   Usage: <canvas class="spin" data-piece="chair"></canvas>  (pieces: dining, chair, dogbed, side, wall, plant)
   Sizes are in inches and are estimates from photos until real design files replace them. */
(function () {
  // ---------- math ----------
  const V = (x, y, z) => [x, y, z];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return mul(a, 1 / l); };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const centroid = vs => mul(vs.reduce((a, b) => add(a, b), [0, 0, 0]), 1 / vs.length);

  // ---------- part builders ----------
  let parts = [];
  function prism(outline, O, U, Vv, N, t0, t1, opt) {
    const n = outline.length, verts = [];
    for (const t of [t0, t1]) for (const [u, v] of outline) verts.push(add(add(add(O, mul(U, u)), mul(Vv, v)), mul(N, t)));
    const faces = [[...Array(n).keys()], [...Array(n).keys()].map(i => n + n - 1 - i)];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push([i, j, n + j, n + i]); }
    parts.push(Object.assign({ verts, faces }, opt));
  }
  function beam(p0, p1, w, t, side, opt) {
    const d = norm(sub(p1, p0)), a = norm(sub(side, mul(d, dot(side, d)))), b = norm(cross(d, a));
    prism([[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]], p0, a, b, d, 0, Math.hypot(...sub(p1, p0)), opt);
  }
  function hexa(v, opt) { parts.push(Object.assign({ verts: v, faces: [[0, 1, 2, 3], [7, 6, 5, 4], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] }, opt)); }
  function box(x0, x1, y0, y1, z0, z1, opt) {
    hexa([V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1)], opt);
  }
  const roundRect = (u0, u1, v0, v1, r, corners = [1, 1, 1, 1], seg = 4) => {
    const pts = [], cs = [[u0, v0, Math.PI], [u1, v0, 1.5 * Math.PI], [u1, v1, 0], [u0, v1, .5 * Math.PI]];
    const ctr = [[u0 + r, v0 + r], [u1 - r, v0 + r], [u1 - r, v1 - r], [u0 + r, v1 - r]];
    for (let k = 0; k < 4; k++) {
      if (!corners[k]) { pts.push([cs[k][0], cs[k][1]]); continue; }
      for (let i = 0; i <= seg; i++) { const a = cs[k][2] + i / seg * Math.PI / 2; pts.push([ctr[k][0] + Math.cos(a) * r, ctr[k][1] + Math.sin(a) * r]); }
    }
    return pts;
  };
  function build(fn) { parts = []; fn(); const out = parts; parts = []; return out; }

  // tapered leg: outer faces plumb, inner faces taper toward the foot
  function taperLeg(sx, sz, LX, LZ, top, w, foot) {
    const ox = sx * LX, oz = sz * LZ, ix = sx * (LX - w), iz = sz * (LZ - w), fx = sx * (LX - foot), fz = sz * (LZ - foot);
    hexa([V(ox, 0, oz), V(fx, 0, oz), V(fx, 0, fz), V(ox, 0, fz), V(ox, top, oz), V(ix, top, oz), V(ix, top, iz), V(ox, top, iz)]);
  }
  // a table: top with a small bevel underneath, aprons, four tapered legs
  function table(o) {
    const { L, D, H, th = .85, over = .6, leg = 1.6, foot = 1.0, apron = 4 } = o;
    const L2 = L / 2, D2 = D / 2, LX = L2 - over, LZ = D2 - over;
    prism(roundRect(-L2, L2, -D2, D2, .3), V(0, 0, 0), X, Z, Y, H - th * .65, H);
    prism(roundRect(-L2 + .45, L2 - .45, -D2 + .45, D2 - .45, .3), V(0, 0, 0), X, Z, Y, H - th, H - th * .65, { tone: 1, skipUp: true });
    const yb = H - th - apron, yt = H - th;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) taperLeg(sx, sz, LX, LZ, yt, leg, foot);
    for (const sz of [-1, 1]) beam(V(-(LX - leg), (yb + yt) / 2, sz * (LZ - .5)), V(LX - leg, (yb + yt) / 2, sz * (LZ - .5)), .75, apron, Z, { skipUp: true });
    for (const sx of [-1, 1]) beam(V(sx * (LX - .5), (yb + yt) / 2, -(LZ - leg)), V(sx * (LX - .5), (yb + yt) / 2, LZ - leg), .75, apron, X, { skipUp: true });
  }
  // a thin dark outline lying on a surface (for the lid on the side table)
  function outlineSquare(cx, cz, s, y) {
    const w = .14, h = .04, o = { col: 'line' };
    box(cx - s / 2, cx + s / 2, y, y + h, cz - s / 2, cz - s / 2 + w, o); box(cx - s / 2, cx + s / 2, y, y + h, cz + s / 2 - w, cz + s / 2, o);
    box(cx - s / 2, cx - s / 2 + w, y, y + h, cz - s / 2, cz + s / 2, o); box(cx + s / 2 - w, cx + s / 2, y, y + h, cz - s / 2, cz + s / 2, o);
  }

  // ---------- the pieces ----------
  const M = { xs: 12.8074, zrf: -19.761, zrt: -9.0244, zff: 22.2426, zft: 13.1817, hA: 26.6, zab: -10.4258, zaf: 16.8451, ysf: 16.3339, zsf: 21.0796, ysr: 13.7836, zsr: -14.6089, xb: 11.1632, ybb: 15.5617, zbb: -5.6, ybt: 34.3506, zbt: -11.9957 };
  const MODELS = {
    // dining table, 60 x 30 x 30: floating top over a reveal, curved knees into the apron
    dining() {
      const TOP = 30, L2 = 35, D2 = 17, LX = 34.65, LZ = 16.65, LEG = 2.1, FOOT = 1.45, AB = 24.6, AT = 28.85;
      prism(roundRect(-L2, L2, -D2, D2, .3), V(0, 0, 0), X, Z, Y, TOP - .72, TOP);
      prism(roundRect(-L2 + .55, L2 - .55, -D2 + .55, D2 - .55, .3), V(0, 0, 0), X, Z, Y, TOP - 1.02, TOP - .72, { tone: 1, skipUp: true });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        taperLeg(sx, sz, LX, LZ, AT, LEG, FOOT);
        const ix = sx * (LX - LEG), iz = sz * (LZ - LEG), ox = sx * LX, oz = sz * LZ, r = 1.7, arc = [[0, 0], [r, 0]];
        for (let i = 1; i <= 6; i++) { const a = Math.PI / 2 + i / 6 * Math.PI / 2; arc.push([r + Math.cos(a) * r, -r + Math.sin(a) * r]); }
        prism(arc, V(ix, AB, 0), mul(X, -sx), Y, Z, Math.min(oz - sz * .15, oz - sz * .95), Math.max(oz - sz * .15, oz - sz * .95), { skipUp: true });
        prism(arc, V(0, AB, iz), mul(Z, -sz), Y, X, Math.min(ox - sx * .15, ox - sx * .95), Math.max(ox - sx * .15, ox - sx * .95), { skipUp: true });
      }
      for (const sz of [-1, 1]) beam(V(-(LX - LEG), (AB + AT) / 2, sz * (LZ - .55)), V(LX - LEG, (AB + AT) / 2, sz * (LZ - .55)), .8, AT - AB, Z, { skipUp: true });
      for (const sx of [-1, 1]) beam(V(sx * (LX - .55), (AB + AT) / 2, -(LZ - LEG)), V(sx * (LX - .55), (AB + AT) / 2, LZ - LEG), .8, AT - AB, X, { skipUp: true });
    },
    // lounge chair (same model as the front-page animation)
    chair() {
      const xs = M.xs, hA = M.hA;
      for (const s of [-1, 1]) {
        beam(V(s * xs, 0, M.zrf), V(s * xs, hA - .7, M.zrt), 1.6, 1.8, X);
        beam(V(s * xs, 0, M.zff), V(s * xs, hA - .7, M.zft), 1.6, 1.8, X);
        prism(roundRect(-1.5, 1.5, M.zab - .6, M.zaf, 1.45), V(s * (xs + .2), 0, 0), X, Z, Y, hA - 1.05, hA);
        const xr = s * (xs - 1.45), r0 = V(xr, M.ysr, M.zsr), r1 = V(xr, M.ysf, M.zsf);
        const dir = norm(sub(r1, r0)), L = Math.hypot(...sub(r1, r0)), up = norm(cross(X, dir));
        prism(roundRect(0, L, -1.6, 1.6, 1.4, [0, 1, 1, 0]), V(xr - .55, r0[1], r0[2]), dir, mul(up, -1), X, 0, 1.1);
      }
      const yAt = z => M.ysr + (M.ysf - M.ysr) * (z - M.zsr) / (M.zsf - M.zsr), xi = M.xs - 1.45 - .55;
      beam(V(-xi, yAt(M.zsf - .6) + .2, M.zsf - .6), V(xi, yAt(M.zsf - .6) + .2, M.zsf - .6), 1.1, 2.4, Z);
      beam(V(-xi, yAt(M.zsr + .6), M.zsr + .6), V(xi, yAt(M.zsr + .6), M.zsr + .6), 1.1, 3.0, Z);
      const n = 11, z0 = M.zsr + 2.6, z1 = M.zsf - 2.2;
      for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * i / (n - 1), y = yAt(z) + 1.15; beam(V(-xi, y, z), V(xi, y, z), 1.5, .8, Z); }
      const O = V(0, M.ybb, M.zbb), topP = V(0, M.ybt, M.zbt), Vb = norm(sub(topP, O)), L = Math.hypot(...sub(topP, O)), Nb = norm(cross(X, Vb));
      const xb = M.xb, sw = 1.5, tr = 2.6, br = 2.0;
      prism(roundRect(-xb - sw / 2, xb + sw / 2, L - tr, L, 1.6, [0, 0, 1, 1]), O, X, Vb, Nb, -1.1, 1.1);
      for (const s of [-1, 1]) prism([[s * xb - sw / 2, 0], [s * xb + sw / 2, 0], [s * xb + sw / 2, L - tr], [s * xb - sw / 2, L - tr]], O, X, Vb, Nb, -1.1, 1.1);
      prism([[-xb + sw / 2, 0], [xb - sw / 2, 0], [xb - sw / 2, br], [-xb + sw / 2, br]], O, X, Vb, Nb, -.9, .9);
      const ns = 9, gap = (2 * xb - sw - ns * .95) / (ns + 1);
      for (let i = 0; i < ns; i++) { const u = -xb + sw / 2 + gap * (i + 1) + .95 * i; prism([[u, br], [u + .95, br], [u + .95, L - tr], [u, L - tr]], O, X, Vb, Nb, -.45, .45); }
      const yS = 20, zS = M.zrf + (M.zrt - M.zrf) * yS / (hA - .7);
      beam(V(-xs, yS, zS), V(xs, yS, zS), 1.2, 2.0, Z);
    },
    // dog bed, about 40 x 30 x 23: two drawers below, a deep scoop in the front wall, a bolster cushion
    dogbed() {
      const W2 = 20, D2 = 15, HB = 11, HT = 23, t = .75, P = 1.75, dip = HB + 2.6;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * W2 - (sx > 0 ? P : 0), sx * W2 + (sx < 0 ? P : 0), 0, HT, sz * D2 - (sz > 0 ? P : 0), sz * D2 + (sz < 0 ? P : 0)); // corner posts
      box(-W2 + P, W2 - P, .3, HB, -D2 + .3, D2 - .6);                                   // drawer case
      box(-W2 + P, W2 - P, .3, 1.4, D2 - .7, D2);                                        // bottom rail
      box(-W2 + P, W2 - P, HB - 1.3, HB, D2 - .7, D2);                                   // rail above the drawers
      box(-.9, .9, 1.4, HB - 1.3, D2 - .7, D2);                                          // middle stile
      for (const s2 of [-1, 1]) {
        const x0 = s2 < 0 ? -W2 + P + .15 : 1.05, x1 = s2 < 0 ? -1.05 : W2 - P - .15;
        box(x0, x1, 1.55, HB - 1.45, D2 - .6, D2 - .15, { tone: 1 });                     // drawer fronts, flush, no pulls
      }
      box(-W2 + P, W2 - P, HB, HT, -D2 + .1, -D2 + .1 + t);                               // back wall
      for (const s2 of [-1, 1]) box(s2 * (W2 - .1) - (s2 > 0 ? t : 0), s2 * (W2 - .1) + (s2 < 0 ? t : 0), HB, HT, -D2 + P, D2 - P); // side walls
      const a = W2 - P - .9, bx = W2 - P - 8.5, rx = a - bx, ry = HT - dip, front = [[-W2 + P, HB], [W2 - P, HB], [W2 - P, HT], [a, HT]];
      for (let i = 1; i <= 10; i++) { const th = -i / 10 * Math.PI / 2; front.push([bx + rx * Math.cos(th), HT + ry * Math.sin(th)]); }
      for (let i = 0; i < 10; i++) { const th = -Math.PI / 2 - i / 10 * Math.PI / 2; front.push([-bx + rx * Math.cos(th), HT + ry * Math.sin(th)]); }
      front.push([-a, HT], [-W2 + P, HT]);
      prism(front, V(0, 0, 0), X, Y, Z, D2 - .95, D2 - .2);                              // front wall with the scoop
      const ix = W2 - P - .9, iz = D2 - P - .9;
      prism(roundRect(-ix, ix, -iz, iz, 2.5), V(0, 0, 0), X, Z, Y, HB + .2, HB + 3.4, { col: 'cushion', inside: 1 });   // cushion pad
      const bw = 4.6, by0 = HB + 2.6, by1 = HB + 8.0, o = { col: 'cushion2', inside: 2 };
      prism(roundRect(-iz, -iz + bw, by0, by1, 2.2, [1, 1, 1, 1], 5), V(0, 0, 0), Z, Y, X, -ix + .2, ix - .2, o);          // bolster along the back, rounded
      for (const s2 of [-1, 1]) prism(roundRect(s2 < 0 ? -ix : ix - bw, s2 < 0 ? -ix + bw : ix, by0, by1 - .6, 2.2, [1, 1, 1, 1], 5), V(0, 0, 0), X, Y, Z, -iz + bw - .8, iz - 1.2, o); // side bolsters
    },
    // side table, about 20 x 20 x 24, with a small lid in the top
    side() { table({ L: 22, D: 20, H: 25, apron: 5.5, over: .9 }); outlineSquare(-5.3, 3.2, 4.4, 25); },
    // wall table, about 36 x 15 x 30
    wall() { table({ L: 40, D: 16, H: 30, apron: 5.5, over: .9, leg: 1.6, foot: 1.0 }); },
    // plant stand / hall console, about 44 x 13 x 34: thick top, wedge legs that narrow toward the floor, two rungs on each end
    plant() {
      const L2 = 22, D2 = 6.5, H = 34, TT = 1.25, XO = L2 - 1.6, LW = 1.1, ZT = D2 - .9, ZTi = ZT - 2.3, ZB = D2 - 2.4, ZBi = ZB - 1.0, YT = H - TT;
      prism(roundRect(-L2, L2, -D2, D2, .25), V(0, 0, 0), X, Z, Y, YT + .25, H);
      prism(roundRect(-L2 + .5, L2 - .5, -D2 + .5, D2 - .5, .25), V(0, 0, 0), X, Z, Y, YT, YT + .25, { tone: 1, skipUp: true });
      const zAt = (zt, zb, y) => zb + (zt - zb) * y / YT;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x0 = sx > 0 ? XO - LW : -XO, x1 = x0 + LW;
        hexa([V(x0, 0, sz * ZB), V(x1, 0, sz * ZB), V(x1, 0, sz * ZBi), V(x0, 0, sz * ZBi), V(x0, YT, sz * ZT), V(x1, YT, sz * ZT), V(x1, YT, sz * ZTi), V(x0, YT, sz * ZTi)]);
      }
      for (const sz of [-1, 1]) box(-XO + LW, XO - LW, YT - 1.6, YT, sz * ZT - (sz > 0 ? .75 : 0), sz * ZT + (sz < 0 ? .75 : 0), { skipUp: true });   // long rails
      for (const sx of [-1, 1]) {
        const x0 = sx > 0 ? XO - LW + .2 : -XO + .2, x1 = x0 + LW - .4;
        box(x0, x1, YT - 1.6, YT, -zAt(ZTi, ZBi, YT - .8), zAt(ZTi, ZBi, YT - .8), { skipUp: true });                                            // end rails
        for (const y of [11, 22]) { const z = zAt(ZTi, ZBi, y + .4) + .1; box(x0, x1, y, y + .8, -z, z); }                                          // rungs
      }
    }
  };

  const geoCache = {};
  function geometry(name) {
    if (geoCache[name]) return geoCache[name];
    const ps = build(MODELS[name]);
    const all = ps.flatMap(p => p.verts), mid = i => (Math.min(...all.map(v => v[i])) + Math.max(...all.map(v => v[i]))) / 2;
    const cx = mid(0), cz = mid(2);
    ps.forEach(p => { p.verts = p.verts.map(v => [v[0] - cx, v[1], v[2] - cz]); });
    const H = Math.max(...all.map(v => v[1])), R = Math.max(...ps.flatMap(p => p.verts.map(v => Math.hypot(v[0], v[2]))));
    return (geoCache[name] = { parts: ps, H, R, hasInside: ps.some(p => p.inside) });
  }

  // ---------- rendering ----------
  const CP = 24 * Math.PI / 180, LIGHT = norm([-.45, .8, .55]);
  const COLS = {
    oak: l => `hsl(31,40%,${49 + l * 31}%)`,
    cushion: l => `hsl(214,16%,${36 + l * 22}%)`,
    cushion2: l => `hsl(214,14%,${44 + l * 20}%)`,
    knob: l => `hsl(28,30%,${30 + l * 16}%)`,
    line: () => `hsl(25,35%,22%)`
  };
  function viewer(cv) {
    const g = geometry(cv.dataset.piece), ctx = cv.getContext('2d');
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let yaw = parseFloat(cv.dataset.yaw || '-0.55'), vel = 0, drag = null, lastX = 0, lastT = 0, visible = false, raf = 0;
    const CD = g.R * 6;
    const CAMPOS = [0, CD * Math.sin(CP), CD * Math.cos(CP)];
    // fit: scale so the piece fills the frame at any angle
    let W = 0, Hh = 0, S = 1, OX = 0, OY = 0;
    function proj(w) {
      const [x, y, z] = w, y2 = (y - g.H * .45) * Math.cos(CP) - z * Math.sin(CP), z2 = (y - g.H * .45) * Math.sin(CP) + z * Math.cos(CP), f = CD / (CD - z2);
      return { x: OX + S * x * f, y: OY - S * y2 * f, z: z2 };
    }
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
      W = cv.width = Math.max(1, Math.round(r.width * dpr)); Hh = cv.height = Math.max(1, Math.round(r.height * dpr));
      const vertSpan = g.H * Math.cos(CP) + 2 * g.R * Math.sin(CP) * 1.05;
      S = Math.min(W * .84 / (2 * g.R * 1.08), Hh * .8 / vertSpan);
      OX = W / 2; OY = Hh / 2 + S * (g.R * Math.sin(CP) * .25);
      draw();
    }
    function draw() {
      if (!W) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, Hh);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const rot = p => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
      // shadow on the floor
      const fc = proj([0, 0, 0]), sr = S * g.R * 1.05;
      ctx.save(); ctx.translate(fc.x, fc.y); ctx.scale(1, Math.sin(CP) * .9);
      const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, sr); gr.addColorStop(0, 'rgba(60,45,30,.22)'); gr.addColorStop(1, 'rgba(60,45,30,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, sr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      const cam = [0, CD * Math.sin(CP) + g.H * .45, CD * Math.cos(CP)];
      const polys = [], ctrZ = proj([0, g.H * .5, 0]).z;
      for (const part of g.parts) {
        const wv = part.verts.map(rot), pv = wv.map(proj), pc = centroid(wv);
        for (const f of part.faces) {
          const v = f.map(i => wv[i]);
          let n = norm(cross(sub(v[1], v[0]), sub(v[2], v[0])));
          const fcn = centroid(v);
          if (dot(n, sub(fcn, pc)) < 0) n = mul(n, -1);
          if (dot(n, sub(cam, fcn)) <= 0) continue;
          if (part.skipUp && n[1] > .9) continue;
          const pts = f.map(i => pv[i]);
          const bias = part.col === 'line' ? 1e6 : 0;
          polys.push({ pts, z: pts.reduce((a, p) => Math.max(a, p.z), -1e9) * .5 + pts.reduce((a, p) => a + p.z, 0) / pts.length * .5 + bias,
            l: Math.max(0, dot(n, LIGHT)) * (part.tone ? .82 : 1), col: part.col || 'oak', band: part.inside ? part.inside : (g.hasInside ? (pts.reduce((a, p) => a + p.z, 0) / pts.length > ctrZ ? 3 : 0) : 0) });
        }
      }
      polys.sort((a, b) => (a.band - b.band) || (a.z - b.z));
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(.8, W / 900);
      for (const p of polys) {
        ctx.beginPath(); p.pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath();
        ctx.fillStyle = COLS[p.col](p.l); ctx.fill();
        ctx.strokeStyle = p.col === 'oak' ? 'rgba(92,62,36,.5)' : (p.col.startsWith('cushion') ? COLS[p.col](p.l) : 'rgba(40,40,50,.35)'); ctx.stroke();
      }
    }
    // no constant spinning: a small nudge the first time the piece comes into view, then it waits for the visitor
    let intro = null, wasOut = true;
    const easeIO = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    function loop(now) {
      raf = 0;
      if (intro && !drag) {
        const k = Math.min(1, (now - intro.t0) / intro.dur);
        yaw = intro.from + intro.turn * Math.sin(Math.PI * easeIO(k));   // turn a little, then settle back
        if (k >= 1) intro = null;
      } else if (!drag) { vel *= .94; yaw += vel; }
      draw();
      if (visible && (drag || intro || Math.abs(vel) > 1e-4)) raf = requestAnimationFrame(loop);
    }
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop); };
    cv.style.touchAction = 'pan-y'; cv.style.cursor = 'grab';
    cv.addEventListener('pointerdown', e => { intro = null; drag = e.pointerId; lastX = e.clientX; lastT = performance.now(); vel = 0; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; kick(); });
    cv.addEventListener('pointermove', e => {
      if (drag !== e.pointerId) return;
      const r = cv.getBoundingClientRect(), dx = (e.clientX - lastX) / r.width * 5.5, now = performance.now();
      yaw += dx; vel = dx / Math.max(1, now - lastT) * 16; lastX = e.clientX; lastT = now;
    });
    const end = e => { if (drag !== e.pointerId) return; drag = null; cv.style.cursor = 'grab'; kick(); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { intro = null; vel = 0; yaw += e.key === 'ArrowLeft' ? -.3 : .3; draw(); e.preventDefault(); } });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cv); else window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) new IntersectionObserver(es => {
      const r = es[0].intersectionRatio; visible = es[0].isIntersecting;
      if (r >= .6 && wasOut && !reduce) { wasOut = false; intro = { t0: performance.now(), from: yaw, turn: .45, dur: 1700 }; }   // once per visit
      if (visible) kick();
    }, { threshold: [0, .05, .3, .6, .8, 1] }).observe(cv);
    else { visible = true; kick(); }
    resize();
    cv.__spin = { setYaw: y => { intro = null; yaw = y; vel = 0; draw(); }, redraw: () => resize() };
  }
  window.MoLSpin = { mount: cv => { if (!cv.__spin) viewer(cv); } };
  function init() { document.querySelectorAll('canvas.spin[data-piece]').forEach(cv => { if (!cv.__spin) viewer(cv); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
