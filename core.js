/* PotongHemat — inti perhitungan: pola kemeja, penyusunan (nesting) dan gambar SVG */
(function (root) {
'use strict';
const TC = {};
const PI = Math.PI;
const nextTick = () => new Promise(r => setTimeout(r, 0));
const now = () => Date.now();

TC.rng = function (a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};

/* ---------- geometri ---------- */
function bez2(p0, p1, p2, n) {
  const o = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    o.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
  }
  return o;
}
function signedArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function polyArea(p) { return Math.abs(signedArea(p)); }
function polyPerim(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
function bboxOf(p) {
  let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
  for (const q of p) { if (q[0] < minx) minx = q[0]; if (q[0] > maxx) maxx = q[0]; if (q[1] < miny) miny = q[1]; if (q[1] > maxy) maxy = q[1]; }
  return { minx, miny, maxx, maxy, w: maxx - minx, h: maxy - miny };
}
function offsetPoly(p, d) {
  const n = p.length, sa = signedArea(p), out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
    let e1x = b[0] - a[0], e1y = b[1] - a[1], e2x = c[0] - b[0], e2y = c[1] - b[1];
    const l1 = Math.hypot(e1x, e1y), l2 = Math.hypot(e2x, e2y);
    if (l1 < 1e-9 || l2 < 1e-9) { out.push([b[0], b[1]]); continue; }
    e1x /= l1; e1y /= l1; e2x /= l2; e2y /= l2;
    const n1 = sa > 0 ? [e1y, -e1x] : [-e1y, e1x], n2 = sa > 0 ? [e2y, -e2x] : [-e2y, e2x];
    const vx = n1[0] + n2[0], vy = n1[1] + n2[1], lv = Math.hypot(vx, vy), dot = n1[0] * n2[0] + n1[1] * n2[1];
    if (lv < 1e-9) { out.push([b[0] + n1[0] * d, b[1] + n1[1] * d]); continue; }
    let k = d / (1 + dot);
    if (lv * k > 1.45 * d) k = 1.45 * d / lv;
    out.push([b[0] + vx * k, b[1] + vy * k]);
  }
  return out;
}
function makeXf(poly, rot, mirror) {
  const f = pt => {
    let x = pt[0], y = pt[1]; if (mirror) x = -x;
    switch (rot) { case 90: return [-y, x]; case 180: return [-x, -y]; case 270: return [y, -x]; default: return [x, y]; }
  };
  const raw = poly.map(f), b = bboxOf(raw);
  return {
    pts: raw.map(q => [q[0] - b.minx, q[1] - b.miny]), w: b.w, h: b.h,
    map: pt => { const q = f(pt); return [q[0] - b.minx, q[1] - b.miny]; }
  };
}

/* ---------- pola ---------- */
function symFull(R) {
  const out = R.map(p => [p[0], p[1]]);
  for (let i = R.length - 2; i >= 1; i--) out.push([-R[i][0], R[i][1]]);
  return out;
}
function shirtGeom(M) {
  const C = M.C, d = C / 6 + 6, f = C / 4 + 2.5;
  return { C, d, f, nh: M.N / 5, sh: Math.min(M.S / 2, f - 2), L: M.L + 1, drop: 4.5 };
}
function backPoly(M) {
  const g = shirtGeom(M), half = g.f, bn = 2;
  const R = [[0, bn]];
  R.push(...bez2([0, bn], [g.nh * 0.6, bn], [g.nh, 0], 6));
  R.push([g.sh, g.drop]);
  R.push(...bez2([g.sh, g.drop], [g.sh - 1.5, g.drop + g.d * 0.55], [half, g.drop + g.d], 8));
  R.push([half + 1, g.L - 4]);
  R.push(...bez2([half + 1, g.L - 4], [half * 0.6, g.L + 0.4], [0, g.L], 8));
  return symFull(R);
}
function frontPoly(M) {
  const g = shirtGeom(M), cf = 3, Wf = g.f + cf, nd = M.N / 5 + 2;
  const p = [[0, nd], [cf, nd]];
  p.push(...bez2([cf, nd], [cf + g.nh * 0.15, nd * 0.35], [cf + g.nh, 0], 8));
  p.push([cf + g.sh, g.drop]);
  p.push(...bez2([cf + g.sh, g.drop], [cf + g.sh - 2, g.drop + g.d * 0.5], [Wf, g.drop + g.d], 8));
  p.push([Wf + 1, g.L - 4]);
  p.push(...bez2([Wf + 1, g.L - 4], [Wf * 0.6, g.L + 0.4], [0, g.L], 8));
  return p;
}
function sleevePoly(M, short) {
  const g = shirtGeom(M), Bw = M.C / 5 + 3, cap = g.d * 0.62;
  const A = Math.max((short ? M.As : M.A) + 1, cap + 6);
  const Wr = short ? Math.max(Bw - 3, 10) : 22, mid = Bw / 2;
  const p = [[0, cap]];
  p.push(...bez2([0, cap], [Bw * 0.1, cap * 0.12], [mid, 0], 8));
  p.push(...bez2([mid, 0], [Bw * 0.9, cap * 0.12], [Bw, cap], 8));
  p.push([mid + Wr / 2, A], [mid - Wr / 2, A]);
  return p;
}
const COL = { back: '#2f8f83', front: '#4f67d6', sleeve: '#e0775a', collar: '#e0a82e', small: '#6aa84f' };
TC.COLORS = ['#2f8f83', '#4f67d6', '#e0775a', '#e0a82e', '#6aa84f', '#b261c4', '#d9568a', '#3a9bd1'];

TC.shirtDefs = function (M, o) {
  const short = o.sleeve === 'pendek', N = M.N, defs = [];
  defs.push({ id: 'back', name: 'Badan belakang', short: 'Belakang', poly: backPoly(M), qty: 1, pair: false, match: true, rot90ok: false, color: COL.back });
  defs.push({ id: 'front', name: 'Badan depan', short: 'Depan', poly: frontPoly(M), qty: 2, pair: true, match: true, rot90ok: false, color: COL.front });
  defs.push({ id: 'sleeve', name: 'Lengan', short: 'Lengan', poly: sleevePoly(M, short), qty: 2, pair: true, match: true, rot90ok: false, color: COL.sleeve });
  if (o.collar) {
    const Lc = N + 4, Ls = N + 3.5;
    defs.push({ id: 'collar', name: 'Kerah', short: 'Kerah', poly: [[2, 0], [Lc - 2, 0], [Lc, 7], [0, 7]], qty: 2, pair: false, match: false, rot90ok: true, color: COL.collar });
    defs.push({ id: 'stand', name: 'Tiang kerah', short: 'Tiang', poly: [[0, 0], [Ls, 0], [Ls - 1, 4], [1, 4]], qty: 2, pair: false, match: false, rot90ok: true, color: COL.collar });
  }
  if (o.cuff && !short) {
    defs.push({ id: 'cuff', name: 'Manset', short: 'Manset', poly: [[0, 0], [25, 0], [25, 7], [0, 7]], qty: 4, pair: false, match: false, rot90ok: true, color: COL.small });
    defs.push({ id: 'plk', name: 'Plaket lengan', short: 'Plaket', poly: [[0, 0], [3.5, 0], [3.5, 16], [0, 16]], qty: 2, pair: false, match: false, rot90ok: true, color: COL.small });
  }
  if (o.pocket) defs.push({ id: 'pocket', name: 'Kantong dada', short: 'Kantong', poly: [[0, 0], [13, 0], [13, 13], [6.5, 16], [0, 13]], qty: 1, pair: false, match: false, rot90ok: true, color: COL.small });
  return defs;
};

TC.customDefs = function (rows) {
  const defs = [];
  rows.forEach((r, i) => {
    const w = +r.w || 0, h = +r.h || 0, qty = Math.max(1, Math.round(+r.qty || 1));
    let poly;
    if (r.shape === 'circle') {
      if (w <= 0) return;
      poly = []; for (let k = 0; k < 40; k++) { const a = k / 40 * 2 * PI; poly.push([w / 2 + w / 2 * Math.cos(a), w / 2 + w / 2 * Math.sin(a)]); }
    } else if (r.shape === 'trap') {
      const wb = +r.wb || w; if (w <= 0 || h <= 0) return;
      const m = Math.max(w, wb);
      poly = [[(m - w) / 2, 0], [(m + w) / 2, 0], [(m + wb) / 2, h], [(m - wb) / 2, h]];
    } else { if (w <= 0 || h <= 0) return; poly = [[0, 0], [w, 0], [w, h], [0, h]]; }
    const nm = (r.name || '').trim() || ('Potongan ' + (i + 1));
    defs.push({ id: 'c' + i, name: nm, short: nm.length > 9 ? nm.slice(0, 8) + '…' : nm, poly, qty, pair: false, match: !!r.match, rot90ok: !!r.rot, color: TC.COLORS[i % TC.COLORS.length] });
  });
  return defs;
};

TC.expand = function (defs, sets, rules) {
  const out = []; let uid = 0;
  for (let s = 0; s < sets; s++) {
    for (const d of defs) {
      for (let q = 0; q < d.qty; q++) {
        const mirror = d.pair && q % 2 === 1;
        let nm = d.name;
        if (d.pair) nm += q % 2 ? ' kiri' : ' kanan'; else if (d.qty > 1) nm += ' ' + (q + 1);
        if (sets > 1) nm += ' · baju ' + (s + 1);
        const rots = rules.oneWay ? [0] : (rules.rot90 && d.rot90ok ? [0, 90, 180, 270] : [0, 180]);
        out.push({ uid: ++uid, defId: d.id, def: d, name: nm, short: d.short, color: d.color, poly: d.poly, mirror, rots,
          snap: rules.snap > 0 && d.match, A: polyArea(d.poly), P: polyPerim(d.poly), bb: bboxOf(d.poly) });
      }
    }
  }
  return out;
};

TC.precheck = function (insts, W, seam) {
  const errs = [], seen = {};
  for (const it of insts) {
    let minw = 1e9;
    for (const r of it.rots) { const xf = makeXf(it.poly, r, it.mirror); minw = Math.min(minw, xf.w); }
    if (minw + 2 * seam > W + 1e-6 && !seen[it.defId]) { seen[it.defId] = 1; errs.push({ name: it.def.name, need: Math.ceil(minw + 2 * seam) }); }
  }
  return errs;
};

/* ---------- raster mask ---------- */
function pip(x, y, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], b = p[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function segD2(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = ax + t * dx - px, qy = ay + t * dy - py; return qx * qx + qy * qy;
}
function buildMask(pts, w, h, dm, cs) {
  const wc = Math.ceil((w + 2 * dm) / cs), hc = Math.ceil((h + 2 * dm) / cs), mw = (wc + 31) >> 5;
  const rows = new Uint32Array(hc * mw), n = pts.length, dm2 = dm * dm;
  for (let j = 0; j < hc; j++) {
    const y = (j + 0.5) * cs - dm;
    for (let i = 0; i < wc; i++) {
      const x = (i + 0.5) * cs - dm;
      if (x < -dm || x > w + dm || y < -dm || y > h + dm) continue;
      let on = pip(x, y, pts);
      if (!on) {
        for (let e = 0, f = n - 1; e < n; f = e++) {
          const a = pts[e], b = pts[f];
          if ((x < Math.min(a[0], b[0]) - dm) || (x > Math.max(a[0], b[0]) + dm) || (y < Math.min(a[1], b[1]) - dm) || (y > Math.max(a[1], b[1]) + dm)) continue;
          if (segD2(x, y, a[0], a[1], b[0], b[1]) <= dm2) { on = true; break; }
        }
      }
      if (on) rows[j * mw + (i >> 5)] |= (1 << (i & 31));
    }
  }
  return { wc, hc, mw, rows, sh: new Array(32), pw: w, ph: h };
}
function shifted(o, s) {
  if (o.sh[s]) return o.sh[s];
  const mw1 = o.mw + 1, out = new Uint32Array(o.hc * mw1);
  for (let r = 0; r < o.hc; r++) for (let k = 0; k < o.mw; k++) {
    const v = o.rows[r * o.mw + k]; if (!v) continue;
    if (s === 0) out[r * mw1 + k] |= v;
    else { out[r * mw1 + k] |= (v << s) >>> 0; out[r * mw1 + k + 1] |= (v >>> (32 - s)); }
  }
  return (o.sh[s] = out);
}
function firstFit(g, o, y0, y1, snap) {
  const data = g.data, GWw = g.GWw, rows = o.hc, mw1 = o.mw + 1, maxX = g.GW - o.wc;
  if (maxX < 0) return null;
  for (let y = y0; y <= y1; y++) {
    if (snap && !snap(y)) continue;
    for (let x = 0; x <= maxX; x++) {
      const s = x & 31, sh = o.sh[s] || shifted(o, s), wo = x >> 5;
      let ok = true;
      for (let r = 0; r < rows && ok; r++) {
        const gb = (y + r) * GWw + wo, mb = r * mw1;
        for (let k = 0; k < mw1; k++) if (data[gb + k] & sh[mb + k]) { ok = false; break; }
      }
      if (ok) return [x, y];
    }
  }
  return null;
}
function mark(g, o, x, y) {
  const s = x & 31, sh = shifted(o, s), wo = x >> 5, mw1 = o.mw + 1;
  for (let r = 0; r < o.hc; r++) for (let k = 0; k < mw1; k++) g.data[(y + r) * g.GWw + wo + k] |= sh[r * mw1 + k];
}

/* ---------- finalisasi hasil layout ---------- */
TC.finalize = function (name, key, placements, W, seam) {
  const pieces = []; let length = 0, cutArea = 0;
  placements.forEach((pl, idx) => {
    const it = pl.inst, xf = makeXf(it.poly, pl.rot, it.mirror);
    const pts = xf.pts.map(p => [p[0] + pl.px, p[1] + pl.py]);
    const cut = offsetPoly(pts, seam), bb = bboxOf(cut), bl = it.bb;
    const cx = (bl.minx + bl.maxx) / 2, gl = [bl.miny + 0.2 * bl.h, bl.miny + 0.8 * bl.h];
    const g = gl.map(y => { const q = xf.map([cx, y]); return [q[0] + pl.px, q[1] + pl.py]; });
    const ts = Math.min(1.6, bl.h * 0.2, bl.w * 0.2), ty = bl.miny + Math.max(bl.h * 0.14, ts * 1.2);
    const tri = [[cx, ty - ts], [cx - 0.8 * ts, ty + 0.8 * ts], [cx + 0.8 * ts, ty + 0.8 * ts]].map(p => { const q = xf.map(p); return [q[0] + pl.px, q[1] + pl.py]; });
    const pb = bboxOf(pts);
    length = Math.max(length, bb.maxy);
    cutArea += polyArea(cut);
    pieces.push({ n: idx + 1, uid: it.uid, name: it.name, short: it.short, color: it.color, pts, cut, rot: pl.rot, mirror: it.mirror,
      x: bb.minx, y: bb.miny, cw: bb.w, ch: bb.h, grain: g, tri, lab: { cx: (pb.minx + pb.maxx) / 2, cy: (pb.miny + pb.maxy) / 2, w: pb.w, h: pb.h }, snap: it.snap });
  });
  pieces.sort((a, b) => a.y - b.y || a.x - b.x).forEach((p, i) => { p.n = i + 1; });
  return { key, name, pieces, length, cutArea, W, eff: cutArea / (W * length) };
};

/* ---------- susunan baris (shelf) ---------- */
TC.shelf = function (insts, W, seam, gap, opt) {
  const rep = opt.snap || 0;
  const items = [];
  for (const it of insts) {
    let ors = it.rots.map(r => { const xf = makeXf(it.poly, r, it.mirror); return { r, w: xf.w + 2 * seam, h: xf.h + 2 * seam }; }).filter(o => o.w <= W + 1e-6);
    if (!ors.length) return null;
    const o = opt.sort ? ors.reduce((a, b) => (b.h < a.h - 1e-6 || (Math.abs(b.h - a.h) < 1e-6 && b.w < a.w)) ? b : a) : ors[0];
    items.push({ it, o });
  }
  if (opt.sort) items.sort((a, b) => b.o.h - a.o.h || b.o.w - a.o.w);
  const shelves = [];
  for (const m of items) {
    let s = null;
    if (opt.sort) { for (const sh of shelves) if (sh.x + m.o.w <= W + 1e-6) { s = sh; break; } }
    else { const l = shelves[shelves.length - 1]; if (l && l.x + m.o.w <= W + 1e-6) s = l; }
    if (!s) { s = { x: 0, h: 0, list: [] }; shelves.push(s); }
    m.cx = s.x; s.x += m.o.w + gap; s.h = Math.max(s.h, m.o.h); s.list.push(m);
  }
  const pls = []; let y = 0;
  for (const s of shelves) {
    if (rep) y = Math.ceil((y + seam) / rep - 1e-9) * rep - seam;
    for (const m of s.list) pls.push({ inst: m.it, rot: m.o.r, px: m.cx + seam, py: y + seam });
    y += s.h + gap;
  }
  return TC.finalize(opt.name, opt.key, pls, W, seam);
};

/* ---------- optimasi nesting ---------- */
TC.optimize = async function (op) {
  const { W, seam, gap, cs, insts } = op;
  const dm = seam + gap / 2 + 0.5 * cs, extra = dm - seam;
  const GW = Math.floor((W + 2 * extra) / cs), GWw = ((GW + 31) >> 5) + 2;
  const cache = new Map();
  for (const it of insts) {
    it.orients = it.rots.map(r => {
      const k = it.defId + (it.mirror ? 'm' : 'n') + r; let o = cache.get(k);
      if (!o) { const xf = makeXf(it.poly, r, it.mirror); o = buildMask(xf.pts, xf.w, xf.h, dm, cs); o.rot = r; cache.set(k, o); }
      return o;
    }).filter(o => o.wc <= GW);
    if (!it.orients.length) return null;
  }
  const R = Math.ceil((op.maxLen + 2 * extra) / cs) + 6;
  let bestCells = Math.ceil((op.maxLen + 2 * extra) / cs) + 1, best = null;
  const rnd = TC.rng(op.seed || 12345), t0 = now();
  const snapFn = it => {
    if (!it.snap) return null; const rep = op.snap;
    return y => { const v = y * cs + seam, m = ((v % rep) + rep) % rep; return Math.min(m, rep - m) <= cs / 2 + 1e-6; };
  };
  const keys = [it => it.A, it => it.bb.h, it => it.P, it => it.bb.w];
  let trial = 0;
  while (true) {
    if (trial >= (op.minTrials || 4) && now() - t0 > op.budget) break;
    if (trial >= (op.maxTrials || 400)) break;
    if (op.cancelled && op.cancelled()) return null;
    const noise = trial < 4 ? 0 : 0.15 + (trial % 7) * 0.12, kf = keys[trial < 4 ? trial : (trial % 3 === 0 ? 1 : 0)];
    const order = insts.map(it => ({ it, k: kf(it) * (1 + (rnd() - 0.5) * noise) })).sort((a, b) => b.k - a.k).map(x => x.it);
    const mode = trial % 3 === 2 ? 1 : 0;
    const g = { data: new Uint32Array(R * GWw), GW, GWw, R };
    const pls = []; let cells = 0, fail = false;
    for (const it of order) {
      const snap = snapFn(it); let pick = null;
      for (const o of it.orients) {
        let yMax = Math.min(R - o.hc, bestCells - o.hc);
        if (pick) yMax = Math.min(yMax, mode === 0 ? pick.bottom - o.hc : pick.y);
        if (yMax < 0) continue;
        const f = firstFit(g, o, 0, yMax, snap);
        if (!f) continue;
        const cand = { o, x: f[0], y: f[1], bottom: f[1] + o.hc };
        if (!pick || (mode === 0 ? (cand.bottom < pick.bottom || (cand.bottom === pick.bottom && cand.x < pick.x)) : (cand.y < pick.y || (cand.y === pick.y && cand.x < pick.x)))) pick = cand;
      }
      if (!pick) { fail = true; break; }
      mark(g, pick.o, pick.x, pick.y);
      pls.push({ inst: it, rot: pick.o.rot, px: pick.x * cs + seam, py: pick.y * cs + seam });
      if (pick.bottom > cells) cells = pick.bottom;
    }
    if (!fail && cells < bestCells) { bestCells = cells; best = pls; if (op.onProgress) op.onProgress(trial, (cells * cs - 2 * extra)); }
    trial++;
    await nextTick();
  }
  op.trials = trial;
  if (!best) return null;
  return TC.finalize(op.name || 'Susunan terhemat', op.key || 'nest', best, W, seam);
};

/* ---------- gambar SVG ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f1 = v => (Math.round(v * 100) / 100);
const ptsStr = p => p.map(q => f1(q[0]) + ',' + f1(q[1])).join(' ');
TC.fmt = f1;

function motifDefs(o) {
  const r = Math.max(+o.rep || 4, 1.2), c = o.c2;
  switch (o.motif) {
    case 'gambar': { if (!o.img) return ''; const hh = r * (o.imgAsp || 1); return `<pattern id="mt" width="${r}" height="${f1(hh)}" patternUnits="userSpaceOnUse"><image href="${o.img}" width="${r}" height="${f1(hh)}" preserveAspectRatio="none"/></pattern>`; }
    case 'garis-tegak': return `<pattern id="mt" width="${r}" height="${r}" patternUnits="userSpaceOnUse"><rect width="${r * 0.34}" height="${r}" fill="${c}" opacity=".5"/></pattern>`;
    case 'garis-lintang': return `<pattern id="mt" width="${r}" height="${r}" patternUnits="userSpaceOnUse"><rect width="${r}" height="${r * 0.34}" fill="${c}" opacity=".5"/></pattern>`;
    case 'kotak': return `<pattern id="mt" width="${r}" height="${r}" patternUnits="userSpaceOnUse"><rect width="${r * 0.3}" height="${r}" fill="${c}" opacity=".38"/><rect width="${r}" height="${r * 0.3}" fill="${c}" opacity=".38"/><rect x="${r * 0.62}" width="${r * 0.05}" height="${r}" fill="${c}" opacity=".35"/><rect y="${r * 0.62}" width="${r}" height="${r * 0.05}" fill="${c}" opacity=".35"/></pattern>`;
    case 'besar': {
      const q = r / 2, e = (a) => `<ellipse cx="${q}" cy="${q - r * 0.17}" rx="${r * 0.06}" ry="${r * 0.13}" transform="rotate(${a} ${q} ${q})" fill="${c}" opacity=".7"/>`;
      return `<pattern id="mt" width="${r}" height="${r}" patternUnits="userSpaceOnUse"><circle cx="${q}" cy="${q}" r="${r * 0.07}" fill="${c}" opacity=".8"/>${e(0)}${e(90)}${e(180)}${e(270)}${e(45)}${e(135)}${e(225)}${e(315)}<circle cx="0" cy="0" r="${r * 0.05}" fill="${c}" opacity=".6"/><circle cx="${r}" cy="0" r="${r * 0.05}" fill="${c}" opacity=".6"/><circle cx="0" cy="${r}" r="${r * 0.05}" fill="${c}" opacity=".6"/><circle cx="${r}" cy="${r}" r="${r * 0.05}" fill="${c}" opacity=".6"/></pattern>`;
    }
  }
  return '';
}

TC.layoutSVG = function (L, o) {
  const W = o.W, len = Math.max(L.length, 1), avail = o.avail > 0 ? o.avail : 0, H = Math.max(len, avail);
  const vx = -9, vy = -9, vw = W + 13, vh = H + 15;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="100%" font-family="Plus Jakarta Sans,system-ui,sans-serif" role="img" aria-label="Susunan potongan pola di atas kain">`;
  s += `<defs>${motifDefs(o)}<pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="#fbe9e5"/><line x1="0" y1="0" x2="0" y2="3" stroke="#e7a99c" stroke-width="0.9"/></pattern></defs>`;
  const showW = !!o.showWaste;
  s += `<rect x="0" y="0" width="${W}" height="${H}" fill="${showW ? 'url(#hatch)' : o.c1}"/>`;
  if (!showW && o.motif !== 'polos' && (o.motif !== 'gambar' || o.img)) s += `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#mt)"/>`;
  // penggaris
  const tickStep = 10, labStep = W > 90 ? 20 : 10;
  for (let x = 0; x <= W + 0.01; x += tickStep) {
    s += `<line x1="${x}" y1="-2.4" x2="${x}" y2="0" stroke="#7c8794" stroke-width=".25"/>`;
    if (x % labStep === 0) s += `<text x="${x}" y="-3.2" font-size="2.6" fill="#7c8794" text-anchor="middle">${x}</text>`;
  }
  for (let y = 0; y <= H + 0.01; y += tickStep) {
    s += `<line x1="-2.4" y1="${y}" x2="0" y2="${y}" stroke="#7c8794" stroke-width=".25"/>`;
    if (y % 20 === 0) s += `<text x="-3.2" y="${y + 0.9}" font-size="2.6" fill="#7c8794" text-anchor="end">${y}</text>`;
  }
  s += `<text x="${W / 2}" y="-6.2" font-size="3" font-weight="700" fill="#4b5663" text-anchor="middle">lebar kain ${f1(W)} cm →</text>`;
  const op = showW ? 1 : (o.opacity || 0.66);
  for (const p of L.pieces) {
    const lab = p.lab, fsn = Math.max(1.8, Math.min(3.4, Math.min(lab.w, lab.h) * 0.4));
    const fsName = Math.min(lab.w / (p.short.length * 0.62), lab.h * 0.22, 2.9);
    s += `<g class="pc" data-id="${p.uid}"><title>${esc(p.n + '. ' + p.name)} — ${f1(p.cw)}×${f1(p.ch)} cm</title>`;
    s += `<polygon class="cut" points="${ptsStr(p.cut)}" fill="${p.color}" fill-opacity="${op}" stroke="#1f2a37" stroke-width=".35" stroke-linejoin="round"/>`;
    s += `<polygon points="${ptsStr(p.pts)}" fill="none" stroke="#1f2a37" stroke-opacity=".75" stroke-width=".2" stroke-dasharray="1.1 .8"/>`;
    if (Math.min(lab.w, lab.h) > 11) s += `<line x1="${f1(p.grain[0][0])}" y1="${f1(p.grain[0][1])}" x2="${f1(p.grain[1][0])}" y2="${f1(p.grain[1][1])}" stroke="#1f2a37" stroke-opacity=".6" stroke-width=".22"/>`;
    s += `<polygon points="${ptsStr(p.tri)}" fill="#1f2a37" fill-opacity=".75"/>`;
    const tx = f1(lab.cx), ty = f1(lab.cy), sty = `paint-order="stroke" stroke="#fff" stroke-width=".7" stroke-linejoin="round"`;
    if (fsName >= 1.5 && Math.min(lab.w, lab.h) > 9) {
      s += `<text x="${tx}" y="${f1(lab.cy - fsName * 0.1)}" font-size="${f1(fsName)}" font-weight="700" fill="#1f2a37" text-anchor="middle" ${sty}>${esc(p.short)}</text>`;
      s += `<text x="${tx}" y="${f1(lab.cy + fsName * 1.15)}" font-size="${f1(fsName * 0.9)}" fill="#1f2a37" text-anchor="middle" ${sty}>#${p.n}</text>`;
    } else s += `<text x="${tx}" y="${f1(lab.cy + fsn * 0.35)}" font-size="${f1(fsn)}" font-weight="700" fill="#1f2a37" text-anchor="middle" ${sty}>${p.n}</text>`;
    s += `</g>`;
  }
  s += `<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#5b6572" stroke-width=".5"/>`;
  s += `<line x1="0" y1="${f1(len)}" x2="${W}" y2="${f1(len)}" stroke="#c0392b" stroke-width=".45" stroke-dasharray="2 1.2"/>`;
  s += `<text x="${W - 1}" y="${f1(len + 3.6)}" font-size="2.9" font-weight="700" fill="#c0392b" text-anchor="end">gunting di sini · ${Math.ceil(len)} cm</text>`;
  if (avail && avail < len - 0.5) {
    s += `<line x1="0" y1="${avail}" x2="${W}" y2="${avail}" stroke="#7a1d12" stroke-width=".6"/><rect x="0" y="${avail}" width="${W}" height="${f1(len - avail)}" fill="#c0392b" opacity=".14"/>`;
    s += `<text x="2" y="${avail - 1}" font-size="2.9" font-weight="700" fill="#7a1d12">batas kain kamu ${avail} cm</text>`;
  } else if (avail && avail > len + 0.5) {
    s += `<text x="${W / 2}" y="${f1(len + (avail - len) / 2)}" font-size="3.2" font-weight="700" fill="#2e7d5b" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width=".8">sisa kain utuh ${Math.floor(avail - len)} cm</text>`;
  }
  return s + '</svg>';
};

TC.thumbSVG = function (def) {
  const b = bboxOf(def.poly), pad = Math.max(b.w, b.h) * 0.06;
  const p = def.poly.map(q => [q[0] - b.minx + pad, q[1] - b.miny + pad]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(b.w + 2 * pad)} ${f1(b.h + 2 * pad)}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"><polygon points="${ptsStr(p)}" fill="${def.color}" fill-opacity=".7" stroke="#1f2a37" stroke-width="${f1(Math.max(b.w, b.h) * 0.018)}" stroke-linejoin="round"/></svg>`;
};
TC.bbox = bboxOf; TC.polyArea = polyArea;

if (typeof module !== 'undefined' && module.exports) module.exports = TC; else root.TC = TC;
})(typeof window !== 'undefined' ? window : globalThis);
