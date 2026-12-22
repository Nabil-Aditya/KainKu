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
  custom: SAMPLE.map(r => Object.assign({}, r)), seam: 1.5, gap: 0.5, shrink: 3, rot90: true
});
let IMG = null, S = def(), token = 0, R = null, tab = 0, sel = null, timer = 0, showWaste = false, copyText = '', showCopy = false;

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
      setP(k, el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? '' : num(el.value, 0)) : el.value);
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
    if (b.id === 'copyBtn') { doCopy(); }
  });
  document.addEventListener('change', e => {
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
  return { oneWay: !!(S.oneWay || mo.dir), rot90: S.motif === 'polos' && !!S.rot90, snap: (SNAPM.includes(S.motif) || (S.motif === 'gambar' && S.oneWay)) && rep >= 2 ? (S.motif === 'gambar' && IMG ? rep * IMG.asp : rep) : 0, rep };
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
  const cs = insts.length > 70 ? 2 : 1;
  const nest = await TC.optimize({ W, seam, gap, cs, insts, snap: rl.snap, maxLen: Math.min(naive.length, shelf.length), budget, seed: Date.now() % 100000, cancelled: () => my !== token, minTrials: 4 });
  if (my !== token) return;
  if (nest) nest.name = 'Susunan terhemat';
  const layouts = [nest, shelf, naive].filter(Boolean);
  let rec = 0; layouts.forEach((l, i) => { if (l.length < layouts[rec].length - 0.01) rec = i; });
  R = { layouts, rec, defs, sets, W, rl, naiveLen: naive.length };
  if (tab >= layouts.length || budget > 5000) tab = rec;
  finish(my);
}
function finish(my) { if (my !== token) return; $('#busy').hidden = true; sel = null; draw(); }

/* ---------- tampilan hasil ---------- */
const rotTxt = r => r === 0 ? '↑ normal' : r === 180 ? '↓ dibalik' : '→ miring';
function draw() {
  const out = $('#out');
  if (!R) { out.innerHTML = '<div class="empty">Isi data di kiri, hasil muncul di sini.</div>'; return; }
  if (R.error) { out.innerHTML = `<div class="banner warn">${R.error}</div>`; return; }
  const L = R.layouts[tab], price = num(S.price, 0), avail = num(S.avail, 0), shr = num(S.shrink, 0);
  const buy = Math.ceil(L.length * (1 + shr / 100) / 5) * 5, save = R.naiveLen - L.length, savePct = save / R.naiveLen * 100;
  let h = '';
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
    <div class="canvas">${TC.layoutSVG(L, { W: R.W, motif: S.motif, rep: R.rl.rep, img: IMG && IMG.url, imgAsp: IMG && IMG.asp, c1: S.c1, c2: S.c2, avail, showWaste })}</div>
    <div class="legend"><span class="l1">garis potong (sudah + kampuh ${num(S.seam, 1.5)} cm)</span><span class="l2">garis jahit</span><span class="l3">bagian atas pola</span></div></div>`;
  h += `<div class="panel"><div class="bar"><h3>Posisi tiap potongan</h3><button type="button" class="copyBtn" id="copyBtn">Salin ringkasan</button></div>
    <div class="scroll"><table class="tbl"><thead><tr><th>#</th><th>Potongan</th><th>Ukuran potong</th><th>Dari kiri</th><th>Dari ujung</th><th>Arah</th></tr></thead><tbody>
    ${L.pieces.map(p => `<tr data-id="${p.uid}"><td>${p.n}</td><td><i class="dot" style="background:${p.color}"></i>${p.name}</td><td>${r1(p.cw)}×${r1(p.ch)}</td><td>${Math.round(p.x)} cm</td><td>${Math.round(p.y)} cm</td><td>${rotTxt(p.rot)}</td></tr>`).join('')}
    </tbody></table></div>
    ${showCopy ? `<textarea class="copybox" readonly id="copyArea">${copyText}</textarea>` : ''}</div>`;
  const tips = [];
  if (R.rl.oneWay) tips.push('Kain searah: semua pola menghadap atas. Segitiga kecil di pola menandai bagian atas.');
  if (R.rl.snap) tips.push(`Pola utama (belakang, depan, lengan) diletakkan pada kelipatan ${R.rl.rep} cm agar motif menyambung. Toleransi geser sekitar 1 cm, cocokkan kembali saat menggunting.`);
  if (L.pieces.some(p => p.rot === 90 || p.rot === 270)) tips.push('Beberapa potongan kecil diputar 90° (benang serong). Cocok untuk manset, kantong dan kerah yang dilapisi.');
  tips.push('Posisi diukur dari tepi kiri kain dan ujung atas kain ke sudut kiri atas garis potong tiap pola.');
  tips.push('Cek lagi lebar kain sebenarnya di antara tepi kain (pinggir), jangan hitung bagian yang berlubang.');
  h += `<div class="panel"><h3>Catatan potong</h3><ul class="tips">${tips.map(t => `<li>${t}</li>`).join('')}</ul></div>`;
  h += `<div class="panel"><h3>Pola yang dipakai</h3><div class="pat">${R.defs.map(d => { const b = TC.bbox(d.poly); return `<div><span class="th">${TC.thumbSVG(d)}</span><b>${d.name}</b><span>${Math.round(b.w)}×${Math.round(b.h)} cm · ${d.qty * R.sets} pcs</span></div>`; }).join('')}</div></div>`;
  out.innerHTML = h;
  copyText = summary(L, buy);
  hilite();
}
function hilite() {
  $$('.pc').forEach(g => g.classList.toggle('sel', g.dataset.id === sel));
  $$('.tbl tbody tr').forEach(t => t.classList.toggle('sel', t.dataset.id === sel));
}
function summary(L, buy) {
  const lines = [`PotongHemat — ${L.name}`, `Lebar kain ${R.W} cm, panjang dipakai ${Math.ceil(L.length)} cm (beli ${buy} cm), terpakai ${(L.eff * 100).toFixed(0)}%`, ''];
  L.pieces.forEach(p => lines.push(`${p.n}. ${p.name}: ${r1(p.cw)}x${r1(p.ch)} cm, kiri ${Math.round(p.x)} cm, atas ${Math.round(p.y)} cm, ${rotTxt(p.rot)}`));
  return lines.join('\n');
}
async function doCopy() {
  try { await navigator.clipboard.writeText(copyText); $('#copyBtn').textContent = 'Tersalin ✓'; setTimeout(() => { const b = $('#copyBtn'); if (b) b.textContent = 'Salin ringkasan'; }, 1500); }
  catch (e) { showCopy = true; draw(); const a = $('#copyArea'); if (a) { a.focus(); a.select(); } }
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
      const p = $('#imgPrev'); p.src = IMG.url; p.hidden = false;
      changed();
    };
    im.src = fr.result;
  };
  fr.readAsDataURL(file);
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
