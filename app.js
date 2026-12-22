/* PotongHemat — antarmuka */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const SIZES = { S: { C: 96, L: 68, S: 43, A: 59, N: 38 }, M: { C: 102, L: 70, S: 45, A: 61, N: 39 }, L: { C: 108, L: 72, S: 47, A: 63, N: 40 }, XL: { C: 114, L: 74, S: 49, A: 64, N: 41 }, XXL: { C: 120, L: 76, S: 51, A: 65, N: 42 } };
const MOTIFS = [
  { id: 'polos', label: 'Polos', rep: 0, dir: false, hint: 'Pola boleh dibalik atas-bawah, jadi susunan paling rapat.' },
  { id: 'garis-tegak', label: 'Garis tegak', rep: 2, dir: false, hint: 'Garis searah serat kain. Pola boleh dibalik, tapi pastikan garis simetris.' },
  { id: 'garis-lintang', label: 'Garis melintang', rep: 4, dir: true, hint: 'Semua pola menghadap satu arah. Badan, lengan dan depan disejajarkan pada kelipatan rapor agar garis menyambung.' },
  { id: 'kotak', label: 'Kotak-kotak', rep: 8, dir: true, hint: 'Semua pola searah. Pola utama diletakkan pada kelipatan rapor agar kotak menyambung di sisi dan bahu.' },
  { id: 'gambar', label: 'Foto kain (upload)', rep: 20, dir: false, hint: 'Upload foto motif kain Anda. Centang "kain searah" jika motif punya arah atas-bawah.' },
  { id: 'besar', label: 'Motif besar / searah', rep: 30, dir: true, hint: 'Semua pola searah dan pola utama mulai dari titik motif yang sama. Butuh kain lebih panjang.' }
];
const SNAPM = ['garis-lintang', 'kotak', 'besar'];
const WIDTHS = [90, 110, 115, 120, 135, 150];
const SAMPLE = [
  { name: 'Rok depan', shape: 'trap', w: 48, wb: 62, h: 60, qty: 1, match: true, rot: false },
  { name: 'Rok belakang', shape: 'trap', w: 48, wb: 62, h: 60, qty: 1, match: true, rot: false },
  { name: 'Ban pinggang', shape: 'rect', w: 72, wb: 0, h: 7, qty: 1, match: false, rot: true },
  { name: 'Kantong', shape: 'rect', w: 15, wb: 0, h: 16, qty: 2, match: false, rot: true }
];
const def = () => ({
  W: 115, avail: '', price: '', motif: 'polos', rep: 0, oneWay: false, c1: '#efe6d6', c2: '#2f5d8a',
  mode: 'kemeja', sleeve: 'panjang', size: 'M', m: Object.assign({}, SIZES.M, { As: 24 }), opt: { collar: true, cuff: true, pocket: true }, sets: 1,
  orderName: '', note: '', custom: SAMPLE.map(r => Object.assign({}, r)), follow: true, alignExtra: false, axp: 50, ayp: 50, sym: true, seam: 1.5, gap: 0.5, shrink: 3, rot90: true
});
let autoRot = false, IMG = null, S = def(), token = 0, R = null, tab = 0, sel = null, timer = 0, showWaste = false, copyText = '', showCopy = false;

/* ---------- state helpers ---------- */
function getP(k) { return k.split('.').reduce((o, p) => o[p], S); }
function setP(k, v) { const a = k.split('.'), l = a.pop(); a.reduce((o, p) => o[p], S)[l] = v; }
const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
const r1 = v => Math.round(v * 10) / 10;
const fmtN = n => Math.round(n).toLocaleString('id-ID');
const rp = n => 'Rp ' + fmtN(n);
const motifOf = () => MOTIFS.find(m => m.id === S.motif) || MOTIFS[0];

function syncInputs() {
  $$('[data-k]').forEach(el => {
    const v = getP(el.dataset.k);
    if (el.type === 'checkbox') el.checked = !!v; else if (document.activeElement !== el) el.value = v;
  });
  const arm = $('#armInput'); if (document.activeElement !== arm) arm.value = S.sleeve === 'panjang' ? S.m.A : S.m.As;
  $$('[data-set]').forEach(b => { const [k, v] = b.dataset.set.split('='); b.setAttribute('aria-pressed', String(S[k] === v)); });
  $('#shirtBox').hidden = S.mode !== 'kemeja'; $('#customBox').hidden = S.mode !== 'custom';
  $('#cuffChk').style.display = S.sleeve === 'panjang' ? '' : 'none';
  const mo = motifOf(); $('#motifExtra').style.display = S.motif === 'polos' ? 'none' : '';
  const ow = $('[data-k=oneWay]'); ow.disabled = mo.dir; if (mo.dir) ow.checked = true;
  $('#motifHint').textContent = mo.hint;
  const fb = S.motif === 'gambar' && !!IMG; $('#followBox').hidden = !fb; $('#lnV').style.left = S.axp + '%'; $('#lnH').style.top = S.ayp + '%';
  $('#imgBox').hidden = false; $('#imgHint').hidden = S.motif !== 'gambar'; $('#repLbl').textContent = S.motif === 'gambar' ? 'Lebar foto (ukuran asli)' : 'Jarak ulang motif (rapor)';
  $$('#sizeChips button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.size === S.size)));
  $$('#widthChips button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.w === +S.W)));
  $$('#motifSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === S.motif)));
  const r90 = $('[data-k=rot90]'); r90.disabled = S.motif !== 'polos';
}

function buildStatic() {
  $('#widthChips').innerHTML = WIDTHS.map(w => `<button type="button" data-w="${w}">${w}</button>`).join('');
  $('#sizeChips').innerHTML = Object.keys(SIZES).map(k => `<button type="button" data-size="${k}">${k}</button>`).join('');
  $('#motifSeg').innerHTML = MOTIFS.map(m => `<button type="button" data-m="${m.id}">${m.label}</button>`).join('');
}

function customRowHTML(r, i) {
  const cl = (r.shape === 'trap' ? '' : 'nowb ') + (r.shape === 'circle' ? 'circ' : '');
  return `<div class="crow ${cl}" data-i="${i}">
  <div class="r1"><label>Nama<input type="text" data-f="name" value="${(r.name || '').replace(/"/g, '&quot;')}"></label>
  <label>Bentuk<select data-f="shape"><option value="rect"${r.shape === 'rect' ? ' selected' : ''}>Persegi panjang</option><option value="trap"${r.shape === 'trap' ? ' selected' : ''}>Trapesium</option><option value="circle"${r.shape === 'circle' ? ' selected' : ''}>Lingkaran</option></select></label>
  <button type="button" class="del" data-del="${i}" aria-label="Hapus potongan">✕</button></div>
  <div class="r2"><label>${r.shape === 'trap' ? 'Lebar atas' : r.shape === 'circle' ? 'Diameter' : 'Lebar'}<input type="number" inputmode="decimal" data-f="w" value="${r.w}"></label>
  <label class="wbf">Lebar bawah<input type="number" inputmode="decimal" data-f="wb" value="${r.wb}"></label>
  <label class="hf">Tinggi<input type="number" inputmode="decimal" data-f="h" value="${r.h}"></label>
  <label>Jumlah<input type="number" inputmode="numeric" data-f="qty" value="${r.qty}"></label></div>
  <div class="r3c"><label><input type="checkbox" data-f="match"${r.match ? ' checked' : ''}> cocokkan motif</label><label><input type="checkbox" data-f="rot"${r.rot ? ' checked' : ''}> boleh diputar 90°</label></div></div>`;
}
function renderRows() { $('#customRows').innerHTML = S.custom.map(customRowHTML).join(''); }

/* ---------- events ---------- */
function bind() {
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'armInput') { S.m[S.sleeve === 'panjang' ? 'A' : 'As'] = num(el.value, 0); changed(); return; }
    if (el.dataset.k) {
      const k = el.dataset.k;
      if (k === 'orderName' || k === 'note') { S[k] = el.value; try { window.claude?.hot?.snapshot(() => ({ S })); } catch (e) { } return; }
      setP(k, el.type === 'checkbox' ? el.checked : (el.type === 'number' || el.type === 'range') ? (el.value === '' ? '' : num(el.value, 0)) : el.value);
      if (k.startsWith('m.')) S.size = '';
      changed(el); return;
    }
    const row = el.closest('.crow');
    if (row && el.dataset.f) {
      const r = S.custom[+row.dataset.i], f = el.dataset.f;
      r[f] = el.type === 'checkbox' ? el.checked : (f === 'name' || f === 'shape') ? el.value : num(el.value, 0);
      if (f === 'shape') { renderRows(); }
      changed(el);
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button,tr[data-id],.pc'); if (!b) return;
    if (b.dataset.set) { const [k, v] = b.dataset.set.split('='); S[k] = v; if (k === 'sleeve') { /* nothing */ } changed(); return; }
    if (b.dataset.w) { S.W = +b.dataset.w; changed(); return; }
    if (b.dataset.size) { S.size = b.dataset.size; Object.assign(S.m, SIZES[S.size]); changed(); return; }
    if (b.dataset.m) { S.motif = b.dataset.m; S.rep = motifOf().rep; changed(); return; }
    if (b.dataset.del !== undefined) { S.custom.splice(+b.dataset.del, 1); renderRows(); changed(); return; }
    if (b.id === 'addRow') { S.custom.push({ name: 'Potongan ' + (S.custom.length + 1), shape: 'rect', w: 30, wb: 0, h: 40, qty: 1, match: false, rot: false }); renderRows(); changed(); return; }
    if (b.id === 'sampleRows') { S.custom = SAMPLE.map(r => Object.assign({}, r)); renderRows(); changed(); return; }
    if (b.id === 'deepBtn') { run(9000); return; }
    if (b.dataset.tab !== undefined) { tab = +b.dataset.tab; draw(); return; }
    if (b.dataset.id || b.classList.contains('pc') || b.tagName === 'TR') { const id = b.dataset.id; sel = sel === id ? null : id; hilite(); return; }
    if (b.id === 'copyBtn') { doCopy(); return; }
    if (b.id === 'pdfBtn') { exportPdf(); return; }
    if (b.id === 'pngBtn') { exportPng(); return; }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'autoRot') { autoRot = e.target.checked; View3D.auto(autoRot); return; }
    if (e.target.id === 'imgFile') { loadImg(e.target.files[0]); return; } if (e.target.id === 'wasteTog') { showWaste = e.target.checked; draw(); } });
}

function changed() { syncInputs(); schedule(); try { window.claude?.hot?.snapshot(() => ({ S })); } catch (e) { } }
function schedule() {
  clearTimeout(timer); token++;
  $('#busy').hidden = false; $('#busyTxt').textContent = 'Menghitung susunan…';
  timer = setTimeout(() => run(2200), 500);
}

/* ---------- perhitungan ---------- */
function rules() {
  const mo = motifOf(), rep = S.motif === 'polos' ? 0 : (num(S.rep, 0) > 0 ? num(S.rep, 0) : mo.rep);
  const follow = S.motif === 'gambar' && !!IMG && S.follow && rep > 1;
  const align = follow ? { repX: rep, repY: rep * IMG.asp, ax: S.axp / 100 * rep, ay: S.ayp / 100 * rep * IMG.asp, sym: !!S.sym } : null;
  return { align, alignExtra: !!S.alignExtra, oneWay: !!(S.oneWay || mo.dir || follow), rot90: S.motif === 'polos' && !!S.rot90, snap: !follow && (SNAPM.includes(S.motif) || (S.motif === 'gambar' && S.oneWay)) && rep >= 2 ? (S.motif === 'gambar' && IMG ? rep * IMG.asp : rep) : 0, rep };
}
function buildDefs() {
  if (S.mode === 'custom') return TC.customDefs(S.custom);
  const m = {}; for (const k in S.m) m[k] = num(S.m[k], 0);
  if (m.C < 40 || m.L < 20 || m.S < 20 || m.N < 20) return [];
  return TC.shirtDefs(m, { sleeve: S.sleeve, collar: S.opt.collar, cuff: S.opt.cuff, pocket: S.opt.pocket });
}

async function run(budget) {
  const my = ++token; clearTimeout(timer);
  $('#busy').hidden = false; $('#busyTxt').textContent = budget > 5000 ? 'Mencari susunan lebih hemat…' : 'Menghitung susunan…';
  await new Promise(r => setTimeout(r, 30));
  const W = Math.max(30, num(S.W, 115)), seam = Math.max(0, num(S.seam, 1.5)), gap = Math.max(0, num(S.gap, 0.5));
  const sets = Math.min(10, Math.max(1, Math.round(num(S.sets, 1)))), rl = rules(), defs = buildDefs();
  if (!defs.length) { R = { error: 'Lengkapi ukuran dulu. Isi lebar dan tinggi potongan, atau ukuran kemeja.' }; finish(my); return; }
  const insts = TC.expand(defs, sets, rl);
  const errs = TC.precheck(insts, W, seam);
  if (errs.length) { R = { error: 'Kain terlalu sempit. ' + errs.map(e => `${e.name} butuh lebar kain minimal ${e.need} cm`).join('; ') + '.' }; finish(my); return; }
  const naive = TC.shelf(insts, W, seam, gap, { sort: false, name: 'Susunan biasa', key: 'naive', snap: rl.snap });
  const shelf = TC.shelf(insts, W, seam, gap, { sort: true, name: 'Susunan baris', key: 'shelf', snap: rl.snap });
  const cs = insts.length > 70 ? 2 : 1, seed = Date.now() % 100000, can = () => my !== token;
  let layouts, rec = 0, followErr = false;
  if (rl.align) {
    const nf = await TC.optimize({ W, seam, gap, cs, insts, snap: 0, align: rl.align, maxLen: naive.length * 2 + 150, budget: budget * 0.6, seed, cancelled: can, minTrials: 4 });
    if (my !== token) return;
    const insts2 = TC.expand(defs, sets, Object.assign({}, rl, { align: null }));
    const fr = await TC.optimize({ W, seam, gap, cs, insts: insts2, snap: 0, maxLen: Math.min(naive.length, shelf.length), budget: budget * 0.4, seed, cancelled: can, minTrials: 4 });
    if (my !== token) return;
    if (nf) { nf.name = 'Ikuti motif'; nf.key = 'follow'; } if (fr) fr.name = 'Paling hemat (motif bebas)'; shelf.name = 'Susunan baris (motif bebas)';
    followErr = !nf; layouts = [nf, fr, shelf, naive].filter(Boolean); rec = 0;
  } else {
    const nest = await TC.optimize({ W, seam, gap, cs, insts, snap: rl.snap, maxLen: Math.min(naive.length, shelf.length), budget, seed, cancelled: can, minTrials: 4 });
    if (my !== token) return;
    if (nest) nest.name = 'Susunan terhemat';
    layouts = [nest, shelf, naive].filter(Boolean);
    layouts.forEach((l, i) => { if (l.length < layouts[rec].length - 0.01) rec = i; });
  }
  R = { layouts, rec, defs, sets, W, rl, naiveLen: naive.length, followErr };
  if (tab >= layouts.length || budget > 5000) tab = rec;
  finish(my);
}
function finish(my) { if (my !== token) return; $('#busy').hidden = true; sel = null; draw(); }

/* ---------- tampilan hasil ---------- */
const rotTxt = r => r === 0 ? '↑ normal' : r === 180 ? '↓ dibalik' : '→ miring';
function draw() {
  const out = $('#out');
  $('#exportBox').hidden = true;
  if (!R) { out.innerHTML = '<div class="empty">Isi data di kiri, hasil muncul di sini.</div>'; return; }
  if (R.error) { out.innerHTML = `<div class="banner warn">${R.error}</div>`; return; }
  const L = R.layouts[tab], price = num(S.price, 0), avail = num(S.avail, 0), shr = num(S.shrink, 0);
  const buy = Math.ceil(L.length * (1 + shr / 100) / 5) * 5, save = R.naiveLen - L.length, savePct = save / R.naiveLen * 100;
  let h = '';
  if (R.followErr) h += '<div class="banner warn">Susunan yang mengikuti motif belum ditemukan. Coba kain lebih lebar, atau matikan "Potong ikuti motif".</div>';
  if (R.rl.align && L.key === 'follow') { const fr = R.layouts.find(l => l.key === 'nest'); if (fr) h += `<div class="banner info">Mengikuti motif butuh sekitar ${Math.max(0, Math.round(L.length - fr.length))} cm lebih panjang dibanding susunan paling hemat. Itu harga agar motif jatuh pas di dada dan tengah baju.</div>`; }
  if (avail > 0) {
    h += buy <= avail ? `<div class="banner ok">Kain ${avail} cm cukup. Sisa utuh sekitar ${Math.floor(avail - buy)} cm.</div>`
      : `<div class="banner warn">Kain ${avail} cm kurang ${Math.ceil(buy - avail)} cm untuk susunan ini (sudah termasuk cadangan susut ${shr}%).</div>`;
  }
  h += `<div class="stats">
    <div class="stat hero"><span>Kain yang dibeli</span><strong>${(buy / 100).toLocaleString('id-ID', { minimumFractionDigits: 2 })} m</strong><em>${Math.ceil(L.length)} cm terpakai + cadangan ${shr}%</em></div>
    <div class="stat"><span>Kain terpakai</span><strong>${(L.eff * 100).toFixed(0)}%</strong><em>terbuang ${(100 - L.eff * 100).toFixed(0)}%</em></div>
    <div class="stat ${save > 0.5 ? 'good' : ''}"><span>Hemat vs susunan biasa</span><strong>${save > 0.5 ? Math.round(save) + ' cm' : '—'}</strong><em>${save > 0.5 ? savePct.toFixed(0) + '% lebih pendek' + (price ? ' · ' + rp(save * price / 100) : '') : 'sudah sama'}</em></div>
    ${price ? `<div class="stat"><span>Perkiraan biaya kain</span><strong>${rp(buy * price / 100)}</strong><em>${fmtN(price)}/m × ${(buy / 100).toFixed(2)} m</em></div>` : ''}
  </div>`;
  h += '<div class="tabs">' + R.layouts.map((l, i) => `<button type="button" class="tab" data-tab="${i}" aria-pressed="${i === tab}">${i === R.rec ? '<span class="bdg">REKOMENDASI</span>' : ''}<b>${l.name}</b><span>${Math.ceil(l.length)} cm · terpakai ${(l.eff * 100).toFixed(0)}%</span></button>`).join('') + '</div>';
  h += `<div class="panel"><div class="bar"><h3>Hasil potongan di atas kain</h3><label class="tog"><input type="checkbox" id="wasteTog" ${showWaste ? 'checked' : ''}> Tampilkan sisa kain</label></div>
    <div class="canvas">${TC.layoutSVG(L, { W: R.W, motif: S.motif, rep: R.rl.rep, img: IMG && IMG.url, imgAsp: IMG && IMG.asp, c1: S.c1, c2: S.c2, avail, showWaste, align: R.rl.align })}</div>
    <div class="legend"><span class="l1">garis potong (sudah + kampuh ${num(S.seam, 1.5)} cm)</span><span class="l2">garis jahit</span><span class="l3">bagian atas pola</span></div></div>`;
  h += `<div class="panel"><div class="bar"><h3>Posisi tiap potongan</h3><button type="button" class="copyBtn" id="copyBtn">Salin ringkasan</button></div>
    <div class="scroll"><table class="tbl"><thead><tr><th>#</th><th>Potongan</th><th>Ukuran potong</th><th>Dari kiri</th><th>Dari ujung</th><th>Arah</th></tr></thead><tbody>
    ${L.pieces.map(p => `<tr data-id="${p.uid}"><td>${p.n}</td><td><i class="dot" style="background:${p.color}"></i>${p.name}</td><td>${r1(p.cw)}×${r1(p.ch)}</td><td>${Math.round(p.x)} cm</td><td>${Math.round(p.y)} cm</td><td>${rotTxt(p.rot)}</td></tr>`).join('')}
    </tbody></table></div>
    ${showCopy ? `<textarea class="copybox" readonly id="copyArea">${copyText}</textarea>` : ''}</div>`;
  if (S.mode === 'kemeja') h += `<div class="panel"><div class="bar"><h3>Preview 3D (baju pertama)</h3><label class="tog"><input type="checkbox" id="autoRot" ${autoRot ? 'checked' : ''}> Putar otomatis</label></div><div class="v3d" id="v3d"></div><p class="hint">Seret untuk memutar, cubit atau scroll untuk zoom. Motif di baju mengikuti posisi tiap pola di atas kain. Bentuk 3D hanya gambaran kasar, bukan simulasi kain.</p></div>`;
  const tips = tipsFor(L);
  h += `<div class="panel"><h3>Catatan potong</h3><ul class="tips">${tips.map(t => `<li>${t}</li>`).join('')}</ul></div>`;
  h += `<div class="panel"><h3>Pola yang dipakai</h3><div class="pat">${R.defs.map(d => { const b = TC.bbox(d.poly); return `<div><span class="th">${TC.thumbSVG(d)}</span><b>${d.name}</b><span>${Math.round(b.w)}×${Math.round(b.h)} cm · ${d.qty * R.sets} pcs</span></div>`; }).join('')}</div></div>`;
  out.innerHTML = h;
  $('#exportBox').hidden = false;
  copyText = summary(L, buy);
  if (S.mode === 'kemeja' && !window.View3D) { const v = $('#v3d'); if (v) v.innerHTML = '<div class="v3msg">Preview 3D belum aktif: file view3d.js tidak ditemukan di folder aplikasi.</div>'; }
  if (S.mode === 'kemeja' && window.View3D) {
    const M = {}; for (const k in S.m) M[k] = num(S.m[k], 0);
    View3D.show($('#v3d'), { pieces: L.pieces, M, short: S.sleeve === 'pendek', W: R.W, H: Math.ceil(L.length) + 2, fabric: { motif: S.motif, rep: R.rl.rep, c1: S.c1, c2: S.c2, img: IMG && IMG.url, imgAsp: IMG && IMG.asp } });
  }
  hilite();
}
function tipsFor(L) {
  const tips = [];
  if (R.rl.align) tips.push('Mode ikuti motif: garis oranye di gambar adalah garis tengah dan titik utama motif. Tengah belakang, tengah depan, tengah lengan dan kantong dipasang tepat di garis itu, toleransi sekitar 0,5 cm.');
  if (R.rl.oneWay) tips.push('Kain searah: semua pola menghadap atas. Segitiga kecil di pola menandai bagian atas.');
  if (R.rl.snap) tips.push(`Pola utama (belakang, depan, lengan) diletakkan pada kelipatan ${R.rl.rep} cm agar motif menyambung. Toleransi geser sekitar 1 cm, cocokkan kembali saat menggunting.`);
  if (L.pieces.some(p => p.rot === 90 || p.rot === 270)) tips.push('Beberapa potongan kecil diputar 90 derajat (benang serong). Cocok untuk manset, kantong dan kerah yang dilapisi.');
  tips.push('Posisi diukur dari tepi kiri kain dan ujung atas kain ke sudut kiri atas garis potong tiap pola.');
  tips.push('Cek lagi lebar kain sebenarnya di antara tepi kain (pinggir), jangan hitung bagian yang berlubang.');
  return tips;
}
function hilite() {
  $$('.pc').forEach(g => g.classList.toggle('sel', g.dataset.id === sel));
  $$('.tbl tbody tr').forEach(t => t.classList.toggle('sel', t.dataset.id === sel));
}
function summary(L, buy) {
  const lines = [`KainKU - ${L.name}`, `Lebar kain ${R.W} cm, panjang dipakai ${Math.ceil(L.length)} cm (beli ${buy} cm), terpakai ${(L.eff * 100).toFixed(0)}%`, ''];
  L.pieces.forEach(p => lines.push(`${p.n}. ${p.name}: ${r1(p.cw)}x${r1(p.ch)} cm, kiri ${Math.round(p.x)} cm, atas ${Math.round(p.y)} cm, ${rotTxt(p.rot)}`));
  return lines.join('\n');
}
async function doCopy() {
  try { await navigator.clipboard.writeText(copyText); $('#copyBtn').textContent = 'Tersalin ✓'; setTimeout(() => { const b = $('#copyBtn'); if (b) b.textContent = 'Salin ringkasan'; }, 1500); }
  catch (e) { showCopy = true; draw(); const a = $('#copyArea'); if (a) { a.focus(); a.select(); } }
}

function analyze(cv) {
  const w = 96, h = Math.max(8, Math.round(96 * cv.height / cv.width)), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(cv, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11);
  let best = 1e9, bk = 0, sum = 0;
  for (let k = 0; k < 2 * w; k++) {
    let s = 0; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) s += Math.abs(g[yy * w + xx] - g[yy * w + (((k - xx) % w) + w) % w]);
    s /= w * h; sum += s; if (s < best) { best = s; bk = k; }
  }
  const sym = 1 - best / (sum / (2 * w) || 1);
  const en = new Float32Array(h);
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) en[yy] += Math.abs(g[yy * w + xx] - g[yy * w + (xx + 1) % w]) + Math.abs(g[yy * w + xx] - g[((yy + 1) % h) * w + xx]);
  let bs = -1, by = 0;
  for (let yy = 0; yy < h; yy++) { let s = 0; for (let k = -3; k <= 3; k++) s += en[(yy + k + h) % h]; if (s > bs) { bs = s; by = yy; } }
  S.axp = Math.round((((bk + 1) / (2 * w)) * 100) % 100 * 2) / 2; S.ayp = Math.round((by + 0.5) / h * 1000) / 10; S.sym = sym > 0.3; S.follow = true;
  $('#autoNote').textContent = `Terdeteksi otomatis: ${S.sym ? 'motif simetris' : 'motif kurang simetris'} (skor ${Math.round(sym * 100)}%). Geser garis oranye kalau kurang pas.`;
}
function loadImg(file) {
  if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 480 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      if (S.motif !== 'gambar') { S.motif = 'gambar'; S.rep = 20; }
      IMG = { url: cv.toDataURL('image/jpeg', 0.85), asp: cv.height / cv.width };
      analyze(cv);
      const p = $('#imgPrev'); p.src = IMG.url; p.hidden = false;
      changed();
    };
    im.src = fr.result;
  };
  fr.readAsDataURL(file);
}


/* ---------- ekspor ---------- */
const NAVY = [26, 67, 99], RED = [211, 47, 47], GREY = [95, 111, 127], INK = [28, 39, 51];
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rotPdf = r => r === 0 ? 'normal' : r === 180 ? 'dibalik 180' : 'miring 90';
const exMsg = t => { const e = $('#exportMsg'); if (e) e.textContent = t; };
function svgOpts() { return { W: R.W, motif: S.motif, rep: R.rl.rep, img: IMG && IMG.url, imgAsp: IMG && IMG.asp, c1: S.c1, c2: S.c2, avail: num(S.avail, 0), showWaste: false, align: R.rl.align }; }
function raster(L, px, head) {
  const svg = TC.layoutSVG(L, svgOpts()), vb = svg.match(/viewBox="([-\d. ]+)"/)[1].split(' ').map(Number);
  const H = Math.round(px * vb[3] / vb[2]), hh = head ? Math.round(px * 0.13) : 0;
  const s = svg.replace('width="100%"', `width="${px}" height="${H}"`);
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = px; c.height = H + hh;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      if (head) {
        const f = Math.round(px * 0.045); g.textBaseline = 'alphabetic'; g.font = `800 ${f}px "Plus Jakarta Sans",Arial,sans-serif`;
        g.fillStyle = '#1A4363'; g.fillText('Kain', 24, f * 1.3); const w = g.measureText('Kain').width; g.fillStyle = '#D32F2F'; g.fillText('KU', 24 + w, f * 1.3);
        g.font = `600 ${Math.round(f * 0.42)}px Arial,sans-serif`; g.fillStyle = '#5f6f7f'; head.forEach((t, i) => g.fillText(t, 24, f * 1.3 + (i + 1) * f * 0.52));
      }
      g.drawImage(im, 0, hh, px, H); res({ url: c.toDataURL('image/png'), w: c.width, h: c.height });
    };
    im.onerror = () => rej(new Error('gambar'));
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  });
}
function saveUrl(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
const fileBase = () => 'KainKU-' + ((S.orderName || 'susunan-potong').trim().replace(/[^\w\-]+/g, '-').replace(/^-+|-+$/g, '') || 'susunan-potong');
function info(L) {
  const buy = Math.ceil(L.length * (1 + num(S.shrink, 0) / 100) / 5) * 5, price = num(S.price, 0), mo = motifOf();
  const m = S.m, arm = S.sleeve === 'panjang' ? m.A : m.As;
  const cloth = (S.mode === 'kemeja' ? `Kemeja lengan ${S.sleeve}${S.size ? ', ukuran ' + S.size : ''} (dada ${m.C}, panjang ${m.L}, bahu ${m.S}, lengan ${arm}, leher ${m.N} cm)` : `Custom ukuran, ${R.defs.length} jenis potongan`);
  const rows = [['Susunan', L.name], ['Jumlah', R.sets + (S.mode === 'kemeja' ? ' baju' : ' set')], ['Lebar kain', R.W + ' cm'], ['Motif kain', mo.label + (R.rl.rep ? ', ulang ' + R.rl.rep + ' cm' : '')],
    ['Panjang terpakai', Math.ceil(L.length) + ' cm'], ['Panjang dibeli', buy + ' cm (cadangan ' + num(S.shrink, 0) + '%)'], ['Kain terpakai', (L.eff * 100).toFixed(0) + '%, terbuang ' + (100 - L.eff * 100).toFixed(0) + '%']];
  if (price) rows.push(['Perkiraan biaya', 'Rp ' + fmtN(buy * price / 100)]);
  return { rows, cloth, buy };
}
async function exportPng() {
  try {
    const L = R.layouts[tab], inf = info(L); exMsg('Menyiapkan gambar...');
    const head = [(S.orderName || 'Susunan potong kain') + ' - ' + L.name, `Lebar kain ${R.W} cm, panjang ${Math.ceil(L.length)} cm, terpakai ${(L.eff * 100).toFixed(0)}%`];
    const r = await raster(L, 1400, head); saveUrl(r.url, fileBase() + '.png');
    exMsg('Gambar siap. Jika tidak terunduh, buka aplikasi langsung di browser biasa.');
  } catch (e) { exMsg('Gagal membuat gambar.'); }
}
function loadJsPdf() {
  if (window.jspdf) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = window.__JSPDF_URL || 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = res; s.onerror = () => rej(new Error('jsPDF')); document.head.appendChild(s); });
}
async function exportPdf() {
  try {
    exMsg('Menyiapkan PDF...');
    const L = R.layouts[tab], inf = info(L), tips = tipsFor(L);
    await loadJsPdf(); const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const PW = 210, PH = 297, M = 14, CW = PW - 2 * M; let y = M, pages = 1;
    const T = (t, x, yy, o) => doc.text(String(t), x, yy, o);
    const font = (st, sz, col) => { doc.setFont('helvetica', st); doc.setFontSize(sz); doc.setTextColor(...col); };
    const foot = () => { font('normal', 8, GREY); T('Dibuat dengan KainKU. Pola kemeja adalah pola dasar perkiraan, cek ulang sebelum menggunting kain.', M, PH - 8); };
    const newPage = () => { doc.addPage(); pages++; y = M; };
    // kop
    font('bold', 22, NAVY); T('Kain', M, y + 7); const kw = doc.getTextWidth('Kain'); doc.setTextColor(...RED); T('KU', M + kw, y + 7);
    font('normal', 10, GREY); T('Lembar susunan potong kain', M, y + 13);
    T(new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), PW - M, y + 7, { align: 'right' });
    if (S.orderName) { font('bold', 11, NAVY); T(doc.splitTextToSize(S.orderName, 90)[0], PW - M, y + 13, { align: 'right' }); }
    y += 18; doc.setDrawColor(...NAVY); doc.setLineWidth(0.6); doc.line(M, y, PW - M, y); y += 6;
    // ringkasan
    inf.rows.forEach((r, i) => {
      const x = M + (i % 2) * (CW / 2), yy = y + Math.floor(i / 2) * 10;
      font('normal', 8, GREY); T(r[0], x, yy); font('bold', 10, INK); T(doc.splitTextToSize(r[1], CW / 2 - 4)[0], x, yy + 4.6);
    });
    y += Math.ceil(inf.rows.length / 2) * 10;
    font('normal', 8, GREY); T('Pakaian', M, y); font('bold', 9.5, INK); const cl = doc.splitTextToSize(inf.cloth, CW); T(cl, M, y + 4.6); y += 4.6 + cl.length * 4.4 + 3;
    // gambar
    const img = await raster(L, 1500, null), ar = img.h / img.w;
    let availH = PH - 16 - y, w = Math.min(CW, availH / ar);
    if (w < 105) { foot(); newPage(); availH = PH - 16 - y - 6; w = Math.min(CW, availH / ar); }
    const h = w * ar; doc.addImage(img.url, 'PNG', M + (CW - w) / 2, y, w, h); y += h + 4;
    font('normal', 8, GREY); T(`Garis tegas = garis potong (kampuh ${num(S.seam, 1.5)} cm). Garis putus = garis jahit. Segitiga = bagian atas pola. Angka = nomor di tabel.`, M, y);
    foot();
    // tabel
    newPage(); font('bold', 13, NAVY); T('Posisi tiap potongan', M, y + 5); y += 9;
    font('normal', 8, GREY); T('Ukur dari tepi kiri kain dan dari ujung atas kain, ke sudut kiri atas garis potong. Beri centang jika sudah dipotong.', M, y); y += 5;
    const cols = [[M + 1, 'No'], [M + 12, 'Potongan'], [M + 80, 'Ukuran (cm)'], [M + 106, 'Dari kiri'], [M + 128, 'Dari ujung'], [M + 151, 'Arah'], [PW - M - 6, 'Ok']];
    const head = () => { doc.setFillColor(...NAVY); doc.rect(M, y, CW, 7, 'F'); font('bold', 8.5, [255, 255, 255]); cols.forEach(c => T(c[1], c[0], y + 4.8)); y += 7; };
    head();
    L.pieces.forEach((p, i) => {
      if (y > PH - 22) { foot(); newPage(); head(); }
      if (i % 2) { doc.setFillColor(243, 246, 249); doc.rect(M, y, CW, 7, 'F'); }
      font('normal', 9, INK); T(p.n, cols[0][0], y + 4.8);
      doc.setFillColor(...hexRgb(p.color)); doc.rect(cols[1][0], y + 1.8, 3, 3, 'F'); T(doc.splitTextToSize(p.name, 62)[0], cols[1][0] + 5, y + 4.8);
      T(r1(p.cw) + ' x ' + r1(p.ch), cols[2][0], y + 4.8); T(Math.round(p.x) + ' cm', cols[3][0], y + 4.8); T(Math.round(p.y) + ' cm', cols[4][0], y + 4.8); T(rotPdf(p.rot), cols[5][0], y + 4.8);
      doc.setDrawColor(...GREY); doc.setLineWidth(0.3); doc.rect(cols[6][0], y + 1.6, 3.6, 3.6); y += 7;
    });
    // catatan
    const need = 20 + tips.length * 6 + (S.note ? 22 : 0) + 38;
    if (y + need > PH - 14) { foot(); newPage(); } else y += 6;
    font('bold', 12, NAVY); T('Catatan potong', M, y + 4); y += 9; font('normal', 9, INK);
    tips.forEach(t => { const ls = doc.splitTextToSize(t, CW - 5); T('-', M, y); T(ls, M + 4, y); y += ls.length * 4.2 + 1.6; });
    if (S.note && S.note.trim()) { y += 3; font('bold', 11, NAVY); T('Catatan dari pemesan', M, y + 3); y += 8; font('normal', 9.5, INK); const ls = doc.splitTextToSize(S.note.trim(), CW); ls.forEach(l => { if (y > PH - 16) { foot(); newPage(); } T(l, M, y); y += 4.8; }); }
    y += 4; if (y > PH - 50) { foot(); newPage(); }
    font('bold', 11, NAVY); T('Catatan tukang potong', M, y + 3); y += 8; doc.setDrawColor(200, 208, 216); doc.setLineWidth(0.25);
    for (let k = 0; k < 5 && y < PH - 16; k++) { doc.line(M, y + 5, PW - M, y + 5); y += 8; }
    foot();
    for (let p = 1; p <= pages; p++) { doc.setPage(p); font('normal', 8, GREY); T(`Hal ${p}/${pages}`, PW - M, PH - 8, { align: 'right' }); }
    doc.save(fileBase() + '.pdf');
    exMsg('PDF siap. Jika tidak terunduh, buka aplikasi langsung di browser biasa.');
  } catch (e) { exMsg('Gagal membuat PDF. Pastikan terhubung ke internet.'); console.error(e); }
}

/* ---------- mulai ---------- */
function start(data) {
  if (data && data.S) { const d = def(); S = Object.assign(d, data.S); S.m = Object.assign(d.m, data.S.m); S.opt = Object.assign(d.opt, data.S.opt); }
  S.rep = S.rep || motifOf().rep;
  buildStatic(); renderRows(); bind(); syncInputs();
  try { window.claude?.hot?.snapshot(() => ({ S })); } catch (e) { }
  draw(); run(2200);
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
})();