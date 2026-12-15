import * as THREE from './vendor/three.module.min.js';
import { T } from './i18n.js';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const schwach = matchMedia('(max-width: 820px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (x, a, b) => clamp((x - a) / (b - a));
const glatt = x => x * x * (3 - 2 * x);
const NACHRICHT = 'Silav Serhat!';
let sprache = 'ku';
try { sprache = localStorage.getItem('tekili-ziman') || 'ku'; } catch {  }
function setSprache(s) {
  sprache = T.titel[s] ? s : 'ku';
  document.documentElement.lang = sprache;
  $$('[data-i18n]').forEach(el => { const t = T[el.dataset.i18n]; if (t) el.textContent = t[sprache]; });
  $$('[data-i18n-label]').forEach(el => { const t = T[el.dataset.i18nLabel]; if (t) el.setAttribute('aria-label', t[sprache]); });
  document.title = T.titel[sprache];
  $$('[data-sprache]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sprache === sprache)));
  try { localStorage.setItem('tekili-ziman', sprache); } catch {  }
}
$$('[data-sprache]').forEach(b => b.addEventListener('click', () => setSprache(b.dataset.sprache)));
setSprache(sprache);
function zufall(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = zufall(2630);
const canvas = $('#welt');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !schwach, powerPreference: 'high-performance' });
} catch {
  document.body.classList.add('ohne3d');
  $('#kein3d').hidden = false;
}
const leinwandTextur = (w, h, malen) => { const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const glanz = leinwandTextur(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
let scene, camera, welt = {}, neuZeichnen = true;
if (renderer) bauen();
function bauen() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, schwach ? 1.2 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070d16, 0.012);
  camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.3, 7000);
  const himmelMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uSonne: { value: new THREE.Vector3(0.95, 0.1, -0.35).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uSonne;
      void main(){ float h = clamp(vP.y*0.5+0.5,0.0,1.0);
        vec3 nachtOben = vec3(0.012,0.025,0.06), nachtUnten = vec3(0.10,0.07,0.09);
        vec3 tagOben = vec3(0.16,0.30,0.55), tagUnten = vec3(1.0,0.62,0.36);
        vec3 oben = mix(nachtOben, tagOben, uT), unten = mix(nachtUnten, tagUnten, uT);
        vec3 c = mix(unten, oben, smoothstep(0.42, 0.85, h));
        float s = max(dot(vP, uSonne), 0.0);
        c += uT * (vec3(1.0,0.75,0.45)*pow(s, 64.0)*1.6 + vec3(1.0,0.55,0.3)*pow(s, 6.0)*0.35);
        gl_FragColor = vec4(c,1.0); }`
  });
  welt.himmel = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), himmelMat);
  scene.add(welt.himmel);
  const sternPos = [];
  for (let i = 0; i < (schwach ? 500 : 1400); i++) { const u = R() * Math.PI * 2, v = Math.acos(R() * 0.9); sternPos.push(Math.cos(u) * Math.sin(v) * 4500, Math.cos(v) * 4500, Math.sin(u) * Math.sin(v) * 4500); }
  const sternGeo = new THREE.BufferGeometry(); sternGeo.setAttribute('position', new THREE.Float32BufferAttribute(sternPos, 3));
  welt.sterne = new THREE.Points(sternGeo, new THREE.PointsMaterial({ color: 0xdfeaff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.9, fog: false, depthWrite: false }));
  scene.add(welt.sterne);
  welt.hemi = new THREE.HemisphereLight(0x6a80b0, 0x3a2a1c, 1.1); scene.add(welt.hemi);
  welt.sonne = new THREE.DirectionalLight(0x8fa6d8, 0.6); welt.sonne.position.set(80, 120, 60); scene.add(welt.sonne);
  welt.paris = parisBauen(); scene.add(welt.paris.gruppe);
  welt.wolken = wolkenBauen(); scene.add(welt.wolken);
  welt.amed = amedBauen(); scene.add(welt.amed.gruppe);
  welt.strahl = strahlBauen(); scene.add(welt.strahl.gruppe);
  welt.regen = regenBauen(); scene.add(welt.regen.linien);
  addEventListener('resize', groesse); groesse();
}
function groesse() {
  if (!renderer) return;
  neuZeichnen = true;
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth < innerHeight ? 68 : 55;
  camera.updateProjectionMatrix();
}
function fensterTexturen() {
  const N = 16, Z = 32, an = [];
  const warm = ['#ffd08a', '#ffbf6b', '#ffe3b0', '#f7a95c'];
  for (let i = 0; i < N * N; i++) { const r = R(); an.push(r < 0.2 ? warm[Math.floor(R() * 4)] : r < 0.24 ? '#a9f0d2' : r < 0.3 ? '#6d5a3a' : null); }
  const basis = leinwandTextur(N * Z, N * Z, (g, w) => {
    g.fillStyle = '#2b303a'; g.fillRect(0, 0, w, w);
    for (let y = 0; y < N; y++) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y * Z + Z - 3, w, 3); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { g.fillStyle = '#11161f'; g.fillRect(x * Z + 7, y * Z + 6, Z - 14, Z - 13); if (an[y * N + x]) { g.fillStyle = an[y * N + x]; g.fillRect(x * Z + 8, y * Z + 7, Z - 16, Z - 15); } }
  });
  const leucht = leinwandTextur(N * Z, N * Z, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (an[y * N + x]) { g.fillStyle = an[y * N + x]; g.globalAlpha = an[y * N + x] === '#6d5a3a' ? 0.35 : 1; g.fillRect(x * Z + 8, y * Z + 7, Z - 16, Z - 15); g.globalAlpha = 1; }
  });
  for (const t of [basis, leucht]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  return { basis, leucht };
}
function hausGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const uv = g.attributes.uv, k = 3.2 * 16;
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const j = f * 4 + i; let su, sv;
    if (f === 2 || f === 3) { su = sv = 0.001; } else { su = (f < 2 ? d : w) / k; sv = h / k; }
    uv.setXY(j, uv.getX(j) * su, uv.getY(j) * sv);
  }
  return g;
}
function mensch(farbe, schirm, telefon) {
  const g = new THREE.Group();
  const mantel = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.8 });
  const koerper = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.95, 4, 10), mantel); koerper.position.y = 0.95; g.add(koerper);
  const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.9 })); kopf.position.y = 1.72; g.add(kopf);
  if (schirm) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.32, 12, 1, true), new THREE.MeshStandardMaterial({ color: schirm, roughness: 0.5, side: THREE.DoubleSide }));
    s.position.y = 2.15; g.add(s);
  }
  if (telefon) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.17), new THREE.MeshBasicMaterial({ color: 0xc8ffe6 }));
    t.position.set(0, 1.42, 0.3); t.rotation.x = -0.6; g.add(t);
    const sch = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz, color: 0x7dffc4, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    sch.scale.setScalar(0.9); sch.position.set(0, 1.45, 0.35); g.add(sch);
    g.userData.schein = sch;
  }
  return g;
}
function parisBauen() {
  const gruppe = new THREE.Group();
  const { basis, leucht } = fensterTexturen();
  const hausMats = [0xffffff, 0xe6dccf, 0xcfd8e6, 0xd9cfc4].map(c => new THREE.MeshStandardMaterial({ map: basis, color: c, emissiveMap: leucht, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.82, metalness: 0.08 }));
  const flugLicht = new THREE.SpriteMaterial({ map: glanz, color: 0xff3030, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const reihen = schwach ? 1 : 2;
  for (const seite of [-1, 1]) for (let r = 0; r < reihen; r++) {
    let z = 70;
    while (z > -470) {
      const w = 9 + R() * 12, d = 10 + R() * 8, h = 14 + R() * (r ? 46 : 22) + (R() < 0.08 ? 30 : 0);
      const m = new THREE.Mesh(hausGeo(w, h, d), hausMats[Math.floor(R() * hausMats.length)]);
      m.position.set(seite * (12.5 + d / 2 + r * 18 + R() * 2), 0, z - w / 2);
      m.rotation.y = Math.PI / 2;
      gruppe.add(m);
      if (h > 45) { const f = new THREE.Sprite(flugLicht); f.scale.setScalar(2.2); f.position.set(m.position.x, h + 0.8, m.position.z); gruppe.add(f); }
      z -= w + 0.6 + R() * 2;
    }
  }
  const strasse = new THREE.Mesh(new THREE.PlaneGeometry(24, 700), new THREE.MeshStandardMaterial({ color: 0x0b0f15, roughness: 0.28, metalness: 0.65 }));
  strasse.rotation.x = -Math.PI / 2; strasse.position.z = -200; gruppe.add(strasse);
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(5, 0.2, 700), new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.6, metalness: 0.2 })); g.position.set(s * 9.5, 0.1, -200); gruppe.add(g); }
  const strich = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.18, 3), new THREE.MeshBasicMaterial({ color: 0x8c949e }), 90);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  for (let i = 0; i < 90; i++) { m4.compose(new THREE.Vector3(0, 0.02, 70 - i * 6.5), q, new THREE.Vector3(1, 1, 1)); strich.setMatrixAt(i, m4); }
  gruppe.add(strich);
  const mast = new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.6 });
  const lampenMat = new THREE.SpriteMaterial({ map: glanz, color: 0xffc777, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
  const pfuetze = new THREE.MeshBasicMaterial({ map: glanz, color: 0xffb35c, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let z = 60; z > -460; z -= 24) for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.5, 6), mast); p.position.set(s * 7.4, 3.25, z + (s > 0 ? 12 : 0)); gruppe.add(p);
    const l = new THREE.Sprite(lampenMat); l.scale.setScalar(3.2); l.position.set(s * 7.0, 6.6, p.position.z); gruppe.add(l);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(5, 14), pfuetze); f.rotation.x = -Math.PI / 2; f.position.set(s * 4.5, 0.03, p.position.z); gruppe.add(f);
  }
  const autos = [];
  const karosse = new THREE.MeshStandardMaterial({ color: 0x14181e, roughness: 0.35, metalness: 0.6 });
  for (let i = 0; i < (schwach ? 7 : 14); i++) {
    const g = new THREE.Group();
    const k = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 4.2), karosse); k.position.y = 0.75; g.add(k);
    const entgegen = i % 2 === 0;
    for (const x of [-0.6, 0.6]) {
      const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz, color: entgegen ? 0xeef4ff : 0xff2a2a, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
      l.scale.setScalar(entgegen ? 1.6 : 1.1); l.position.set(x, 0.8, entgegen ? 2.2 : -2.2); g.add(l);
    }
    g.userData = { spur: entgegen ? -3.2 : 3.2, tempo: (entgegen ? 1 : -1) * (11 + R() * 7), z0: R() * 520 };
    gruppe.add(g); autos.push(g);
  }
  const leute = [];
  const farben = [0x2b3240, 0x3a2e2a, 0x20343a, 0x41363a, 0x2d2d2d, 0x37425a];
  const schirme = [0x111317, 0x0a5c46, 0x6b1f1f, 0x1f2f6b, null, null];
  for (let i = 0; i < (schwach ? 18 : 40); i++) {
    const seite = R() < 0.5 ? -1 : 1;
    const m = mensch(farben[i % farben.length], schirme[Math.floor(R() * schirme.length)], R() < 0.35);
    const geht = R() < 0.55;
    m.position.set(seite * (8 + R() * 2.6), 0.2, 60 - R() * 500);
    m.rotation.y = geht ? (R() < 0.5 ? 0 : Math.PI) : -seite * Math.PI / 2 + (R() - 0.5);
    m.userData.geht = geht; m.userData.tempo = 0.9 + R() * 0.6; m.userData.phase = R() * 6;
    gruppe.add(m); leute.push(m);
  }
  const absender = mensch(0x2a3d36, 0x0a5c46, true);
  absender.position.set(7.4, 0.2, -120); absender.rotation.y = -Math.PI / 2 - 0.35;
  absender.userData.schein.material = absender.userData.schein.material.clone();
  gruppe.add(absender);
  const handyLicht = new THREE.PointLight(0x5dffb5, 3, 9, 2); handyLicht.position.set(7.0, 1.6, -120); gruppe.add(handyLicht);
  const kegel = new THREE.SpotLight(0xffc27a, 160, 22, 0.55, 0.6, 1.6); kegel.position.set(8.2, 7.5, -119.5); kegel.target.position.set(7.4, 0, -120);
  gruppe.add(kegel, kegel.target);
  const laterne = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz, color: 0xffc777, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); laterne.scale.setScalar(3.4); laterne.position.set(8.2, 7.6, -119.5); gruppe.add(laterne);
  const mastS = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 7.5, 6), new THREE.MeshStandardMaterial({ color: 0x22262c })); mastS.position.set(8.9, 3.75, -119.5); gruppe.add(mastS);
  for (const x of [-11, 11]) { const w = new THREE.PointLight(0xffb36b, 40, 70, 1.4); w.position.set(x * 0.6, 4, -60); gruppe.add(w); const w2 = w.clone(); w2.position.z = -170; gruppe.add(w2); }
  return { gruppe, autos, leute, absender, handyLicht };
}
function wolkenBauen() {
  const g = new THREE.Group();
  const wolkeTex = leinwandTextur(256, 256, (c, w) => {
    for (let i = 0; i < 18; i++) { const x = 40 + Math.random() * 176, y = 80 + Math.random() * 96, r = 30 + Math.random() * 60; const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(0, 0, w, w); }
  });
  for (let i = 0; i < (schwach ? 45 : 110); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: wolkeTex, color: 0x9aa9c2, transparent: true, opacity: 0.0, depthWrite: false, fog: false }));
    const gr = 120 + R() * 220; s.scale.set(gr * 1.8, gr, 1);
    s.position.set((R() - 0.5) * 1100, 120 + R() * 70, -380 - R() * 900);
    g.add(s);
  }
  return g;
}
function amedBauen() {
  const gruppe = new THREE.Group(); gruppe.position.z = 0;
  const Z = -1640;
  const land = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1400, 120, 70), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const pos = land.geometry.attributes.position, farben = [];
  const gruen = new THREE.Color(0x5f8a3a), ocker = new THREE.Color(0xb8925a), dunkel = new THREE.Color(0x7a6a48), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), d = Math.abs(y);
    const welle = (Math.sin(x * 0.011) + Math.cos(x * 0.004 + y * 0.009)) * 1.6;
    let h = d < 42 ? -3 : y > 0 ? Math.max(0, (d - 42) * 0.1 + welle * 0.6) : Math.max(0, welle * 0.5 + (d - 42) * 0.012);
    pos.setZ(i, h);
    const t = Math.min(1, Math.max(0, (d - 45) / 160));
    c.copy(gruen).lerp(y > 0 ? ocker : dunkel, t); c.offsetHSL(0, 0, (Math.sin(x * 0.07) * Math.cos(y * 0.05)) * 0.03);
    farben.push(c.r, c.g, c.b);
  }
  land.geometry.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
  land.geometry.computeVertexNormals();
  land.rotation.x = -Math.PI / 2; land.position.set(0, -2, Z); gruppe.add(land);
  const fluss = new THREE.Mesh(new THREE.PlaneGeometry(3000, 84), new THREE.MeshStandardMaterial({ color: 0x7fa9b8, emissive: 0x3a5866, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.15 }));
  fluss.rotation.x = -Math.PI / 2; fluss.position.set(0, 0.2, Z); gruppe.add(fluss);
  const krone = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x4f7a32, roughness: 0.9, flatShading: true }), schwach ? 260 : 700);
  const mB = new THREE.Matrix4(), qB = new THREE.Quaternion();
  for (let i = 0; i < krone.count; i++) {
    const seite = R() < 0.7 ? 1 : -1, x = (R() - 0.5) * 1400, abst = 46 + R() * (seite > 0 ? 160 : 60), g = 2.5 + R() * 3.5;
    mB.compose(new THREE.Vector3(x, g * 0.9 - 1, Z + seite * abst), qB, new THREE.Vector3(g, g * 1.1, g)); krone.setMatrixAt(i, mB);
  }
  gruppe.add(krone);
  const basalt = new THREE.MeshStandardMaterial({ color: 0x3a3836, roughness: 0.92 });
  const laenge = 120, bogen = laenge / 10;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(7, 1.4, laenge + 8), basalt); deck.position.set(0, 8.3, Z); gruppe.add(deck);
  const bruestung = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, laenge + 8), basalt);
  for (const s of [-1, 1]) { const b = bruestung.clone(); b.position.set(s * 3.2, 9.4, Z); gruppe.add(b); }
  for (let i = 0; i < 10; i++) {
    const zc = Z - laenge / 2 + bogen * (i + 0.5);
    const form = new THREE.Shape();
    const hw = bogen / 2, r = hw * 0.78;
    form.moveTo(-hw, 0); form.lineTo(-hw, 7.6); form.lineTo(hw, 7.6); form.lineTo(hw, 0); form.lineTo(r, 0);
    form.absarc(0, 0.4, r, 0, Math.PI, false); form.lineTo(-hw, 0);
    const geo = new THREE.ExtrudeGeometry(form, { depth: 6.6, bevelEnabled: false });
    const m = new THREE.Mesh(geo, basalt); m.rotation.y = Math.PI / 2; m.position.set(-3.3, 0, zc); gruppe.add(m);
  }
  const mauerMat = new THREE.MeshStandardMaterial({ color: 0x343238, roughness: 0.95 });
  const mz = Z - 230;
  const mauer = new THREE.Mesh(new THREE.BoxGeometry(900, 18, 8), mauerMat); mauer.position.set(0, 26, mz); gruppe.add(mauer);
  for (let x = -440; x <= 440; x += 55) {
    const t = new THREE.Mesh(R() < 0.5 ? new THREE.CylinderGeometry(7, 8, 30, 14) : new THREE.BoxGeometry(13, 30, 13), mauerMat);
    t.position.set(x, 30, mz + 2); gruppe.add(t);
  }
  const hausMat = new THREE.MeshStandardMaterial({ color: 0xc9a77c, roughness: 0.9 });
  for (let i = 0; i < (schwach ? 70 : 170); i++) {
    const h = 6 + R() * 10, w = 7 + R() * 9;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 7 + R() * 9), hausMat);
    m.position.set((R() - 0.5) * 900, 18 + h / 2, mz - 15 - R() * 260); gruppe.add(m);
  }
  const minarett = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 46, 12), new THREE.MeshStandardMaterial({ color: 0x3a3634, roughness: 0.9 }));
  minarett.position.set(-60, 41, mz - 90); gruppe.add(minarett);
  const empfaenger = mensch(0x5a3f2e, null, true);
  empfaenger.position.set(1.2, 9.0, Z + 6); empfaenger.rotation.y = Math.PI / 2 + 0.4;
  empfaenger.userData.schein.material = empfaenger.userData.schein.material.clone();
  gruppe.add(empfaenger);
  return { gruppe, empfaenger, Z };
}
function strahlBauen() {
  const punkte = [
    [7.05, 1.62, -119.7], [6, 7, -126], [0, 42, -175], [-12, 140, -330], [0, 255, -640],
    [0, 262, -1000], [0, 205, -1300], [14, 70, -1520], [1.6, 10.6, -1633]
  ].map(p => new THREE.Vector3(...p));
  const kurve = new THREE.CatmullRomCurve3(punkte, false, 'catmullrom', 0.35);
  const segs = 600;
  const geo = new THREE.TubeGeometry(kurve, segs, 0.14, 8, false);
  const mat = new THREE.MeshBasicMaterial({ color: 0x3dffa8, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const roehre = new THREE.Mesh(geo, mat);
  const huelle = new THREE.Mesh(new THREE.TubeGeometry(kurve, segs, 0.7, 8, false), new THREE.MeshBasicMaterial({ color: 0x0fa369, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const kopf = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz, color: 0xc8ffe6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const gruppe = new THREE.Group(); gruppe.add(roehre, huelle, kopf);
  const proRing = 8 * 6;
  return { gruppe, kurve, roehre, huelle, kopf, segs, proRing };
}
function regenBauen() {
  const N = schwach ? 1400 : 4200;
  const pos = new Float32Array(N * 6), tempo = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = (R() - 0.5) * 90, y = R() * 45, z = (R() - 0.5) * 130; pos.set([x, y, z, x + 0.05, y + 0.9, z], i * 6); tempo[i] = 26 + R() * 14; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const linien = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xa9c2d8, transparent: true, opacity: 0.32, depthWrite: false }));
  linien.frustumCulled = false;
  return { linien, pos, tempo, N };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FAHRT = [
  [0.00, V(0, 7.5, 70), V(0, 5, -40)],
  [0.10, V(-1.5, 6, 5), V(2, 4, -100)],
  [0.20, V(1.5, 3.6, -84), V(6.5, 2.4, -120)],
  [0.30, V(4.3, 2.05, -115.6), V(7.3, 1.55, -120.2)],
  [0.345, V(2.6, 3.4, -110), V(7.0, 2.2, -121)],
  [0.40, V(-8, 20, -104), V(0, 34, -175)],
  [0.48, V(-28, 118, -250), V(-6, 180, -420)],
  [0.56, V(-10, 300, -560), V(0, 262, -860)],
  [0.66, V(0, 300, -1030), V(6, 190, -1330)],
  [0.74, V(60, 120, -1430), V(0, 14, -1640)],
  [0.81, V(58, 26, -1590), V(0, 9, -1636)],
  [0.87, V(7.5, 11.6, -1626.5), V(1.4, 10.2, -1633.4)],
  [0.94, V(80, 55, -1560), V(0, 12, -1690)],
  [1.00, V(130, 95, -1500), V(0, 16, -1720)]
];
const tmpP = new THREE.Vector3(), tmpL = new THREE.Vector3();
function fahrt(p) {
  let i = 0; while (i < FAHRT.length - 2 && p > FAHRT[i + 1][0]) i++;
  const a = FAHRT[Math.max(0, i - 1)], b = FAHRT[i], c = FAHRT[i + 1], d = FAHRT[Math.min(FAHRT.length - 1, i + 2)];
  const t = glatt(prog(p, b[0], c[0]));
  const cr = (k) => { const p0 = a[k], p1 = b[k], p2 = c[k], p3 = d[k], t2 = t * t, t3 = t2 * t;
    return new THREE.Vector3().addScaledVector(p0, -0.5 * t3 + t2 - 0.5 * t).addScaledVector(p1, 1.5 * t3 - 2.5 * t2 + 1).addScaledVector(p2, -1.5 * t3 + 2 * t2 + 0.5 * t).addScaledVector(p3, 0.5 * t3 - 0.5 * t2); };
  tmpP.copy(cr(1)); tmpL.copy(cr(2));
}
const ton = { an: false };
function tonStarten() {
  if (ton.ctx) { ton.ctx.resume(); return; }
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); ton.ctx = ctx;
  const master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination); ton.master = master;
  const rausch = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  ton.rausch = rausch;
  const schleife = (filter, freq, q, ziel) => { const s = ctx.createBufferSource(); s.buffer = rausch; s.loop = true; const f = ctx.createBiquadFilter(); f.type = filter; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(ziel || master); s.start(); return { g, f }; };
  ton.regen = schleife('bandpass', 2400, 0.5);
  ton.verkehr = schleife('lowpass', 220, 0.7);
  ton.wind = schleife('bandpass', 520, 0.9);
  ton.fluss = schleife('lowpass', 900, 0.5);
  const pad = ctx.createGain(); pad.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; pad.connect(lp).connect(master);
  for (const [f, v] of [[73.42, 0.5], [110, 0.32], [146.83, 0.18]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 8; const g = ctx.createGain(); g.gain.value = v; o.connect(g).connect(pad); o.start(); }
  ton.pad = pad;
  ton.timer = setInterval(() => { if (!ton.an) return; const z = ton.zustand || {}; if (z.paris > 0.3 && Math.random() < 0.35) autoVorbei(z.paris); if (z.amed > 0.4 && Math.random() < 0.4) vogel(z.amed); }, 1300);
}
const jetzt = () => ton.ctx.currentTime;
function huellkurve(g, t0, a, peak, dauer) { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer); }
function rauschStoss(freq, q, dauer, peak, pan = 0, sweep) {
  const c = ton.ctx, s = c.createBufferSource(); s.buffer = ton.rausch; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(), p = c.createStereoPanner(); p.pan.value = pan; s.connect(f).connect(g).connect(p).connect(ton.master);
  const t0 = jetzt(); huellkurve(g, t0, dauer * 0.35, peak, dauer);
  if (sweep) { f.frequency.setValueAtTime(sweep[0], t0); f.frequency.exponentialRampToValueAtTime(sweep[1], t0 + dauer); p.pan.setValueAtTime(-pan || -0.8, t0); p.pan.linearRampToValueAtTime(pan || 0.8, t0 + dauer); }
  s.start(t0); s.stop(t0 + dauer + 0.05);
}
function autoVorbei(st) { rauschStoss(380, 0.7, 3.2, 0.22 * st, 0.9, [260, 520]); }
function vogel(st) { const c = ton.ctx, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); p.pan.value = Math.random() * 1.6 - 0.8; o.connect(g).connect(p).connect(ton.master); const t0 = jetzt(), f = 2600 + Math.random() * 1800; for (let k = 0; k < 3; k++) { o.frequency.setValueAtTime(f, t0 + k * 0.11); o.frequency.exponentialRampToValueAtTime(f * 1.35, t0 + k * 0.11 + 0.07); } huellkurve(g, t0, 0.01, 0.05 * st, 0.4); o.start(t0); o.stop(t0 + 0.45); }
function klick() { if (!ton.an) return; rauschStoss(4200, 2, 0.04, 0.25, -0.2); }
function bam() {
  if (!ton.an) return; const c = ton.ctx, t0 = jetzt();
  const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t0); o.frequency.exponentialRampToValueAtTime(38, t0 + 0.6); o.connect(g).connect(ton.master); huellkurve(g, t0, 0.008, 0.9, 1.2); o.start(t0); o.stop(t0 + 1.3);
  rauschStoss(1800, 0.6, 0.35, 0.5); rauschStoss(900, 0.8, 1.6, 0.28, 0.9, [400, 3000]);
  const s = c.createOscillator(), sg = c.createGain(); s.type = 'triangle'; s.frequency.setValueAtTime(587.33, t0 + 0.05); s.frequency.exponentialRampToValueAtTime(1174.66, t0 + 0.25); s.connect(sg).connect(ton.master); huellkurve(sg, t0 + 0.05, 0.01, 0.12, 0.8); s.start(t0); s.stop(t0 + 1);
}
function ankunft() { if (!ton.an) return; const c = ton.ctx; [[880, 0], [1318.5, 0.13], [1760, 0.26]].forEach(([f, dt]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.connect(g).connect(ton.master); const t0 = jetzt() + dt; huellkurve(g, t0, 0.005, 0.22, 0.9); o.start(t0); o.stop(t0 + 1); }); }
function schluss() {
  if (!ton.an) return; const c = ton.ctx, noten = [293.66, 349.23, 392, 440, 392, 349.23, 311.13, 293.66];
  noten.forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 1800; o.connect(lp).connect(g).connect(ton.master); const t0 = jetzt() + i * 0.22; huellkurve(g, t0, 0.004, 0.16, 0.9); o.start(t0); o.stop(t0 + 1); });
}
function tonMischen(z) {
  if (!ton.ctx || !ton.an) return; const t0 = jetzt(), r = 0.25;
  ton.regen.g.gain.setTargetAtTime(0.32 * z.regen, t0, r);
  ton.verkehr.g.gain.setTargetAtTime(0.42 * z.paris, t0, r);
  ton.wind.g.gain.setTargetAtTime(0.3 * z.flug, t0, r);
  ton.wind.f.frequency.setTargetAtTime(380 + 500 * z.flug, t0, 0.5);
  ton.fluss.g.gain.setTargetAtTime(0.12 * z.amed, t0, r);
  ton.pad.gain.setTargetAtTime(0.045 + 0.05 * z.amed, t0, 0.8);
}
function tonSchalten(an) {
  ton.an = an;
  $('#ton-knopf').setAttribute('aria-pressed', String(an));
  if (an) tonStarten();
  if (ton.master) ton.master.gain.setTargetAtTime(an ? 0.9 : 0, ton.ctx.currentTime, 0.2);
}
$('#ton-knopf').addEventListener('click', () => tonSchalten(!ton.an));
const menue = $('.menue');
if (menue) {
  $$('a', menue).forEach(a => a.addEventListener('click', () => { menue.open = false; }));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menue.open) { menue.open = false; $('summary', menue).focus(); } });
}
const geschichte = $('#geschichte');
let ziel = 0, p = 0, letztesP = 0;
const leiste = $('.leiste');
function lesen() { const h = geschichte.offsetHeight - innerHeight; ziel = clamp((scrollY - geschichte.offsetTop) / Math.max(1, h)); leiste.classList.toggle('fest', geschichte.getBoundingClientRect().bottom < leiste.offsetHeight + 8); }
addEventListener('scroll', lesen, { passive: true }); lesen();
const kapitel = $$('.kap');
const tippText = $('#tipp-text'), geheim = $('#geheimtext'), km = $('#km'), hinweis = $('#hinweis');
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
let getippt = 0, geheimBild = -1, kmText = '', gesendet = false, angekommen = false, geschlossen = false;
function ueberlagerung(p, zeit) {
  for (const k of kapitel) { const an = p >= +k.dataset.von && p < +k.dataset.bis; if (an !== k.classList.contains('an')) k.classList.toggle('an', an); }
  hinweis.classList.toggle('weg', p > 0.015 || scrollY > 24);
  const n = renderer ? Math.round(NACHRICHT.length * prog(p, 0.22, 0.315)) : NACHRICHT.length;
  if (n !== getippt) { if (n > getippt) klick(); getippt = n; tippText.textContent = NACHRICHT.slice(0, n); }
  if (p > 0.345 && p < 0.47) { const f = Math.floor(zeit * 12); if (f !== geheimBild) { geheimBild = f; let s = ''; for (let i = 0; i < 64; i++) s += B64[(i * 7919 + f * 104729 + i * f) % 64]; geheim.textContent = s; } }
  const u = renderer ? prog(p, 0.335, 0.83) : 1;
  const kmNeu = Math.round(3253 * u).toLocaleString(sprache === 'en' ? 'en-US' : 'de-DE');
  if (kmNeu !== kmText) { kmText = kmNeu; km.textContent = kmNeu; }
  if (!gesendet && p >= 0.335) { gesendet = true; bam(); } if (gesendet && p < 0.32) gesendet = false;
  if (!angekommen && p >= 0.83) { angekommen = true; ankunft(); } if (angekommen && p < 0.8) angekommen = false;
  if (!geschlossen && p >= 0.92) { geschlossen = true; schluss(); } if (geschlossen && p < 0.9) geschlossen = false;
}
const uhr = new THREE.Clock();
const nebelNacht = new THREE.Color(0x070d16), nebelTag = new THREE.Color(0xe7a57a), nebelFlug = new THREE.Color(0x3a4a66);
const mondFarbe = new THREE.Color(0x8fa6d8), sonnenFarbe = new THREE.Color(0xffb27a);
let tonWarAn = false, gezeichnetBei = -1;
function bild() {
  requestAnimationFrame(bild);
  const d = Math.min(uhr.getDelta(), 0.05);
  const dt = reduce ? 0 : d, zeit = reduce ? 0 : uhr.elapsedTime;
  p = reduce ? ziel : p + (ziel - p) * (1 - Math.pow(0.0015, d));
  if (Math.abs(ziel - p) < 1e-5) p = ziel;
  const imBild = geschichte.getBoundingClientRect().bottom >= 0;
  if (!imBild && p === letztesP && ton.an === tonWarAn) return;
  letztesP = p; tonWarAn = ton.an;
  ueberlagerung(p, zeit);
  const zustand = { regen: 1 - prog(p, 0.36, 0.46), paris: 1 - prog(p, 0.38, 0.5), flug: prog(p, 0.38, 0.5) * (1 - prog(p, 0.68, 0.76)), amed: prog(p, 0.7, 0.8) };
  ton.zustand = zustand; tonMischen(zustand);
  if (!renderer || !imBild) return;
  if (reduce && p === gezeichnetBei && !neuZeichnen) return;
  gezeichnetBei = p; neuZeichnen = false;
  fahrt(p); camera.position.copy(tmpP); camera.lookAt(tmpL);
  const morgen = glatt(prog(p, 0.5, 0.76));
  welt.himmel.material.uniforms.uT.value = morgen;
  welt.himmel.position.copy(camera.position); welt.sterne.position.copy(camera.position);
  welt.sterne.material.opacity = 0.9 * (1 - morgen);
  scene.fog.color.copy(nebelNacht).lerp(nebelFlug, zustand.flug).lerp(nebelTag, morgen);
  scene.fog.density = 0.012 * (1 - prog(p, 0.36, 0.5)) + 0.0006 * (1 - morgen) + 0.00028 * morgen;
  welt.sonne.color.copy(mondFarbe).lerp(sonnenFarbe, morgen);
  welt.sonne.intensity = 0.55 + 2.3 * morgen;
  welt.sonne.position.set(camera.position.x + 600, camera.position.y + 90 + 120 * morgen, camera.position.z - 200);
  welt.hemi.intensity = 1.1 + 0.3 * morgen;
  welt.hemi.color.set(morgen > 0.5 ? 0xffd9b0 : 0x6a80b0);
  renderer.toneMappingExposure = 1.0 - 0.08 * morgen;
  const B = welt.paris; B.gruppe.visible = p < 0.62;
  if (B.gruppe.visible) {
    for (const a of B.autos) { const u = a.userData; const z = 70 - ((u.z0 + Math.abs(u.tempo) * zeit) % 540); a.position.set(u.spur, 0, u.tempo > 0 ? z : -470 + (70 - z)); a.rotation.y = u.tempo > 0 ? 0 : Math.PI; }
    for (const m of B.leute) if (m.userData.geht) { const u = m.userData; m.position.z += Math.cos(m.rotation.y) * u.tempo * dt * -1; if (m.position.z < -460) m.position.z = 60; if (m.position.z > 62) m.position.z = -455; m.position.y = 0.2 + Math.abs(Math.sin(zeit * 6 * u.tempo + u.phase)) * 0.05; }
    const blitz = prog(p, 0.325, 0.335) * (1 - prog(p, 0.345, 0.38));
    B.absender.userData.schein.scale.setScalar(0.9 + blitz * 7);
    B.absender.userData.schein.material.opacity = 0.6 + blitz * 0.4;
    B.handyLicht.intensity = 1.4 + blitz * 30;
  }
  const Rg = welt.regen; Rg.linien.visible = zustand.regen > 0.01; Rg.linien.material.opacity = 0.32 * zustand.regen;
  if (Rg.linien.visible) {
    const a = Rg.pos;
    if (dt > 0) {
      for (let i = 0; i < Rg.N; i++) { const o = i * 6; let y = a[o + 1] - Rg.tempo[i] * dt; if (y < 0) y += 45; a[o + 1] = y; a[o + 4] = y + 0.9; }
      Rg.linien.geometry.attributes.position.needsUpdate = true;
    }
    Rg.linien.position.set(camera.position.x, Math.max(0, camera.position.y - 20), camera.position.z);
  }
  const wo = prog(p, 0.42, 0.5) * (1 - prog(p, 0.62, 0.68));
  welt.wolken.visible = wo > 0.01;
  for (const s of welt.wolken.children) { s.material.opacity = 0.55 * wo; s.material.color.setRGB(0.22 + 0.75 * morgen, 0.27 + 0.5 * morgen, 0.38 + 0.3 * morgen); }
  welt.amed.gruppe.visible = p > 0.5;
  const S = welt.strahl, u = prog(p, 0.335, 0.83);
  S.gruppe.visible = p > 0.333 && p < 0.97;
  const anzahl = Math.max(0, Math.floor(u * S.segs)) * S.proRing;
  S.roehre.geometry.setDrawRange(0, anzahl); S.huelle.geometry.setDrawRange(0, anzahl);
  S.kurve.getPointAt(Math.min(0.999, u), S.kopf.position);
  S.kopf.scale.setScalar((u > 0.9 ? 1.6 : 3.2) + 1.6 * Math.sin(zeit * 9) ** 2 + (u < 0.04 ? 10 * (1 - u / 0.04) : 0));
  S.roehre.material.opacity = 0.95 * (1 - 0.45 * prog(p, 0.72, 0.8)) * (1 - prog(p, 0.9, 0.97)); S.huelle.material.opacity = 0.22 * (1 - prog(p, 0.74, 0.8));
  const E = welt.amed.empfaenger.userData.schein, an = prog(p, 0.82, 0.84) * (1 - prog(p, 0.93, 0.98));
  E.scale.setScalar(0.9 + an * 6); E.material.opacity = 0.55 + an * 0.45; E.material.color.set(an > 0.5 ? 0xffe08a : 0x7dffc4);
  renderer.render(scene, camera);
}
requestAnimationFrame(bild);
if (!reduce && 'IntersectionObserver' in window) {
  $$('.inhalt h2, .aussage-text p, .aussage-bild, .strahl li, .dl-knoepfe .knopf, .film-reihe figure').forEach((el, i) => { el.classList.add('rise'); el.style.setProperty('--d', `${(i % 3) * 80}ms`); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach(el => io.observe(el));
}
const filme = $$('.film-reihe video');
filme.forEach(v => v.addEventListener('play', () => { filme.forEach(o => { if (o !== v) o.pause(); }); if (ton.an) tonSchalten(false); }));
