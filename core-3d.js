/* KainKU - pelengkap core.js untuk preview 3D. Muat SETELAH core.js, SEBELUM view3d.js */
(function () {
'use strict';
if (!window.TC || TC.fabricSVG) return; // core.js sudah lengkap: tidak perlu apa-apa

// Ukuran dasar, rumusnya sama dengan shirtGeom/sleevePoly di core.js
TC.shirtGeom = function (M) {
  const C = M.C, d = C / 6 + 6, f = C / 4 + 2.5;
  return { C, d, f, nh: M.N / 5, sh: Math.min(M.S / 2, f - 2), L: M.L + 1, drop: 4.5 };
};
TC.sleeveParams = function (M, short) {
  const g = TC.shirtGeom(M), Bw = M.C / 5 + 3, cap = g.d * 0.62;
  const A = Math.max((short ? M.As : M.A) + 1, cap + 6);
  return { Bw, cap, A, Wr: short ? Math.max(Bw - 3, 10) : 22 };
};

// Catat baju ke berapa untuk tiap potongan
const expand = TC.expand;
TC.expand = function (defs, sets, rules) {
  const out = expand(defs, sets, rules), per = out.length / sets;
  out.forEach((it, i) => { it.set = Math.floor(i / per); });
  return out;
};

// Catat posisi tiap pola di atas kain, supaya motif di 3D pas
function linear(x, y, rot, mirror) {
  if (mirror) x = -x;
  if (rot === 90) return [-y, x];
  if (rot === 180) return [-x, -y];
  if (rot === 270) return [y, -x];
  return [x, y];
}
const finalize = TC.finalize;
TC.finalize = function (name, key, placements, W, seam) {
  const L = finalize(name, key, placements, W, seam);
  const byUid = new Map(placements.map(pl => [pl.inst.uid, pl]));
  L.pieces.forEach(p => {
    const pl = byUid.get(p.uid), it = pl.inst;
    const ex = linear(1, 0, pl.rot, it.mirror), ey = linear(0, 1, pl.rot, it.mirror);
    const o = linear(it.poly[0][0], it.poly[0][1], pl.rot, it.mirror);
    p.defId = it.defId; p.set = it.set; p.local = it.poly;
    p.aff = { a: ex[0], b: ex[1], c: ey[0], d: ey[1], ox: p.pts[0][0] - o[0], oy: p.pts[0][1] - o[1] };
  });
  return L;
};

// Gambar kain polos + motif (tanpa pola) sebagai tekstur 3D
TC.fabricSVG = function (o) {
  const empty = TC.layoutSVG({ length: o.H, pieces: [] }, Object.assign({}, o, { avail: 0, showWaste: false }));
  const defs = empty.match(/<defs>[\s\S]*<\/defs>/)[0];
  const motif = defs.includes('id="mt"') ? `<rect width="${o.W}" height="${o.H}" fill="url(#mt)"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(o.W * o.scale)}" height="${Math.round(o.H * o.scale)}" viewBox="0 0 ${o.W} ${o.H}">${defs}<rect width="${o.W}" height="${o.H}" fill="${o.c1}"/>${motif}</svg>`;
};
})();