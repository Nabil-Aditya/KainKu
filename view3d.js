/* Preview 3D kemeja: pola dibungkus ke badan, motif kain sesuai posisi potongan di atas kain */
(function () {
'use strict';
const V = {};
const U = window.__V3D_URLS || ['https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'];
let ready = null, renderer, scene, camera, controls, group, host, autoRot = false, token = 0, raf = 0;

function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('gagal memuat ' + src)); document.head.appendChild(s); }); }
function ensure() {
  if (!ready) ready = (window.THREE ? Promise.resolve() : loadScript(U[0])).then(() => (THREE.OrbitControls ? 0 : loadScript(U[1])));
  return ready;
}
function init() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 1, 600);
  camera.position.set(0, -32, 190);
  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const d1 = new THREE.DirectionalLight(0xffffff, 0.55); d1.position.set(40, 40, 90); scene.add(d1);
  const d2 = new THREE.DirectionalLight(0xffffff, 0.4); d2.position.set(-40, 10, -90); scene.add(d2);
  group = new THREE.Group(); scene.add(group);
  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, -34, 0); controls.enablePan = false; controls.enableDamping = true; controls.minDistance = 80; controls.maxDistance = 320;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!host || !host.isConnected) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (w && (renderer.domElement.width !== Math.round(w * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(h * renderer.getPixelRatio()))) { renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); }
    controls.autoRotate = autoRot; controls.autoRotateSpeed = 2.2; controls.update();
    renderer.render(scene, camera);
  };
  loop();
}

function geo(local, n, map, aff, W, H) {
  const verts = local.map(p => [p[0], p[1]]);
  let T = THREE.ShapeUtils.triangulateShape(local.map(p => new THREE.Vector2(p[0], p[1])), []);
  for (let it = 0; it < n; it++) {
    const nt = [], mid = new Map();
    const gm = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; let m = mid.get(k); if (m === undefined) { m = verts.length; verts.push([(verts[a][0] + verts[b][0]) / 2, (verts[a][1] + verts[b][1]) / 2]); mid.set(k, m); } return m; };
    for (const [a, b, c] of T) { const ab = gm(a, b), bc = gm(b, c), ca = gm(c, a); nt.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); }
    T = nt;
  }
  const pos = new Float32Array(verts.length * 3), uv = new Float32Array(verts.length * 2);
  verts.forEach((v, i) => {
    const p = map(v[0], v[1]); pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2];
    const fx = aff.ox + aff.a * v[0] + aff.c * v[1], fy = aff.oy + aff.b * v[0] + aff.d * v[1];
    uv[i * 2] = fx / W; uv[i * 2 + 1] = 1 - fy / H;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(T.flat()); g.computeVertexNormals();
  return g;
}

function build(ctx, tex) {
  while (group.children.length) { const m = group.children.pop(); m.geometry.dispose(); m.material.dispose(); }
  const M = ctx.M, g = TC.shirtGeom(M), sp = TC.sleeveParams(M, ctx.short);
  const r = (M.C + 10) / (2 * Math.PI), rx = 1.16 * r, rz = 0.84 * r, cf = 3, PI2 = Math.PI * 2, al = 10 * Math.PI / 180;
  const nrx = 8.6, nrz = 7;
  const shX = rx * Math.sin(g.sh / r) - 2.5, shY = -(g.drop + 1.5);
  const ord = {};
  for (const p of ctx.pieces) {
    if (p.set !== 0) continue;
    const k = ord[p.defId] = (ord[p.defId] === undefined ? 0 : ord[p.defId] + 1), s = p.mirror ? -1 : 1;
    let map = null, n = 4;
    const arm = (side, ly) => { // titik pada sumbu lengan
      const d = [side * Math.sin(al), -Math.cos(al)];
      return [side * shX + d[0] * ly, shY + d[1] * ly, d];
    };
    if (p.defId === 'back') map = (x, y) => { const f = x / r; return [-rx * Math.sin(f) * 0.995, -y, -rz * Math.cos(f) * 0.995]; };
    else if (p.defId === 'front') { const o = p.mirror ? 0.35 : 0; map = (x, y) => { const f = (x - cf) / r; return [s * (rx + o) * Math.sin(f), -y, (rz + o) * Math.cos(f)]; }; }
    else if (p.defId === 'sleeve') {
      map = (x, y) => {
        let w = sp.Bw, xl = 0;
        if (y >= sp.cap) { const fr = Math.min(1, (y - sp.cap) / (sp.A - sp.cap)); w = sp.Bw - (sp.Bw - sp.Wr) * fr; xl = (sp.Bw - w) / 2; }
        const ph = PI2 * ((x - xl) / w - 0.5), rho = w / PI2, c = arm(s, y), d = c[2];
        const n0 = [s * Math.cos(al), Math.sin(al)], b = -s;
        return [c[0] + rho * n0[0] * Math.cos(ph), c[1] + rho * n0[1] * Math.cos(ph), rho * b * Math.sin(ph)];
      };
    } else if (p.defId === 'collar' || p.defId === 'stand') {
      const Lc = p.defId === 'collar' ? M.N + 4 : M.N + 3.5, off = p.defId === 'collar' ? 0.7 + 0.3 * k : 0.1 + 0.3 * k, top = p.defId === 'collar' ? 3.4 : 2.6; n = 3;
      map = (x, y) => { const f = PI2 * (x / Lc - 0.5), sc = 1 + 0.02 * y; return [-(nrx + off) * sc * Math.sin(f), top - y, -(nrz + off) * sc * Math.cos(f)]; };
    } else if (p.defId === 'cuff') {
      const sd = k < 2 ? 1 : -1, off = 0.25 * (k % 2); n = 3;
      map = (x, y) => { const f = PI2 * (x / 25 - 0.5), c = arm(sd, sp.A + y), rho = 25 / PI2 + off, n0 = [sd * Math.cos(al), Math.sin(al)]; return [c[0] + rho * n0[0] * Math.cos(f), c[1] + rho * n0[1] * Math.cos(f), rho * -sd * Math.sin(f)]; };
    } else if (p.defId === 'pocket') {
      n = 3; map = (x, y) => { const f = (4 + x) / r; return [rx * 1.004 * Math.sin(f), -(17 + y), rz * 1.004 * Math.cos(f)]; };
    }
    if (!map) continue;
    const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1 });
    group.add(new THREE.Mesh(geo(p.local, n, map, p.aff, ctx.W, ctx.H), mat));
  }
}

V.auto = v => { autoRot = !!v; };
V.show = async function (container, ctx) {
  const my = ++token; host = container;
  container.innerHTML = '<div class="v3msg">Memuat preview 3D…</div>';
  try { await ensure(); } catch (e) { if (my === token) container.innerHTML = '<div class="v3msg">Preview 3D tidak bisa dimuat. Pastikan terhubung ke internet.</div>'; return; }
  if (my !== token) return;
  try {
    if (!renderer) init();
    container.innerHTML = ''; container.appendChild(renderer.domElement);
    const sc = Math.min(10, 2048 / Math.max(ctx.W, ctx.H));
    const im = new Image();
    im.onload = () => {
      if (my !== token) return;
      const cv = document.createElement('canvas'); cv.width = Math.round(ctx.W * sc); cv.height = Math.round(ctx.H * sc);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
      build(ctx, tex);
    };
    im.onerror = () => { if (my === token) container.innerHTML = '<div class="v3msg">Tekstur kain gagal dibuat.</div>'; };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(TC.fabricSVG({ W: ctx.W, H: ctx.H, scale: sc, motif: ctx.fabric.motif, rep: ctx.fabric.rep, c1: ctx.fabric.c1, c2: ctx.fabric.c2, img: ctx.fabric.img, imgAsp: ctx.fabric.imgAsp }));
  } catch (e) { container.innerHTML = '<div class="v3msg">Preview 3D tidak didukung di perangkat ini.</div>'; }
};
window.View3D = V;
})();