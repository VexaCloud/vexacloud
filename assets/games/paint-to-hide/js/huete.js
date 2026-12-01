import * as THREE from 'three';

const TAU = Math.PI * 2;
const v = (x, y, z) => new THREE.Vector3(x, y, z);

function mat(farbe, rough, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: farbe, roughness: rough }, extra || {}));
}

function verjuengt(kurve, r0, r1, laenge, rund, form) {
  const geo = new THREE.TubeGeometry(kurve, laenge, 1, rund, false);
  const pos = geo.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i <= laenge; i++) {
    const u = i / laenge;
    kurve.getPointAt(u, p);
    const f = form ? form(u) : 1 - u;
    const r = r1 + (r0 - r1) * f;
    for (let j = 0; j <= rund; j++) {
      const k = i * (rund + 1) + j;
      pos.setXYZ(k, p.x + (pos.getX(k) - p.x) * r, p.y + (pos.getY(k) - p.y) * r, p.z + (pos.getZ(k) - p.z) * r);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function flauschig(radius, detail, staerke, seed) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  let s = seed || 7;
  const zz = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const merk = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = pos.getX(i).toFixed(4) + ',' + pos.getY(i).toFixed(4) + ',' + pos.getZ(i).toFixed(4);
    if (!merk.has(key)) merk.set(key, 1 + (zz() - 0.5) * staerke);
    const f = merk.get(key);
    pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f);
  }
  geo.computeVertexNormals();
  return geo;
}

function strickTextur(bahnen, breite, hoehe) {
  const cv = document.createElement('canvas');
  cv.width = breite;
  cv.height = hoehe;
  const c = cv.getContext('2d');
  const m = 8;
  const zeilen = hoehe / m, spalten = breite / m;
  for (let r = 0; r < zeilen; r++) {
    const farbeAn = bahnen(r, zeilen);
    for (let s = 0; s < spalten; s++) {
      const f = typeof farbeAn === 'function' ? farbeAn(s) : farbeAn;
      const x = s * m, y = r * m;
      c.fillStyle = f;
      c.fillRect(x, y, m, m);
      c.strokeStyle = 'rgba(0,0,0,0.2)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x + 0.6, y + 0.8);
      c.lineTo(x + 4, y + 7.2);
      c.lineTo(x + 7.4, y + 0.8);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.15)';
      c.beginPath();
      c.moveTo(x + 1.8, y + 0.8);
      c.lineTo(x + 4, y + 5.2);
      c.lineTo(x + 6.2, y + 0.8);
      c.stroke();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function rippenTextur(farbe, rille) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 32;
  const c = cv.getContext('2d');
  c.fillStyle = farbe;
  c.fillRect(0, 0, 256, 32);
  for (let x = 0; x < 256; x += 8) {
    c.fillStyle = rille;
    c.fillRect(x, 0, 2, 32);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.fillRect(x + 3, 0, 2, 32);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

const BAUER = {
  santa() {
    const g = new THREE.Group();
    const rot = mat(0xc41a24, 0.82);
    const weiss = mat(0xf8f7f3, 1);
    const kurve = new THREE.CatmullRomCurve3([v(0, 0, 0), v(0, 0.14, -0.01), v(0.01, 0.27, -0.05), v(0.07, 0.36, -0.12), v(0.15, 0.37, -0.2), v(0.21, 0.3, -0.25)]);
    g.add(new THREE.Mesh(verjuengt(kurve, 0.205, 0.028, 48, 22, (u) => Math.pow(1 - u, 0.85)), rot));
    const krempe = new THREE.Mesh(flauschigRing(0.205, 0.056), weiss);
    g.add(krempe);
    const bommel = new THREE.Mesh(flauschig(0.068, 2, 0.16, 11), weiss);
    bommel.position.copy(kurve.getPointAt(1));
    g.add(bommel);
    g.userData.hoehe = 0.12;
    return g;
  },
  beanie() {
    const g = new THREE.Group();
    const WEISS = '#f4efe6', ROT = '#c2182a', GRUEN = '#1f7a45';
    const muster = ['..W..W..', '.WWW.WWW', '..W..W..'];
    const dome = strickTextur((r, n) => {
      if (r >= 4 && r <= 6) return (s) => (muster[r - 4][s % 8] === 'W' ? WEISS : ROT);
      if (r === 3 || r === 7) return WEISS;
      if (r >= 10 && r <= 11) return (s) => ((s + r) % 2 ? GRUEN : WEISS);
      return ROT;
    }, 256, 128);
    const kuppel = new THREE.Mesh(new THREE.SphereGeometry(0.236, 40, 20, 0, TAU, 0, Math.PI * 0.56), mat(0xffffff, 0.95, { map: dome }));
    kuppel.scale.set(1, 1.08, 1);
    kuppel.position.y = 0.03;
    g.add(kuppel);
    const krempe = new THREE.Mesh(new THREE.CylinderGeometry(0.247, 0.243, 0.11, 48, 1, true), mat(0xffffff, 0.95, { map: rippenTextur('#f4efe6', 'rgba(150,20,30,0.35)'), side: THREE.DoubleSide }));
    krempe.position.y = 0.02;
    g.add(krempe);
    const rand = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.012, 8, 48), mat(0xf4efe6, 0.95));
    rand.rotation.x = Math.PI / 2;
    rand.position.y = 0.075;
    g.add(rand);
    const bommel = new THREE.Mesh(flauschig(0.078, 2, 0.2, 5), mat(0xc2182a, 1));
    bommel.position.y = 0.3;
    g.add(bommel);
    g.userData.hoehe = 0.04;
    return g;
  },
  elf() {
    const g = new THREE.Group();
    const gruen = mat(0x1f8a3e, 0.8);
    const rot = mat(0xc41a24, 0.75);
    const gold = mat(0xf2c14e, 0.3, { metalness: 0.6 });
    const kurve = new THREE.CatmullRomCurve3([v(0, 0, 0), v(0, 0.18, 0), v(0.0, 0.36, -0.02), v(0.02, 0.5, 0.03), v(0.06, 0.56, 0.12), v(0.1, 0.52, 0.19)]);
    g.add(new THREE.Mesh(verjuengt(kurve, 0.2, 0.018, 56, 22, (u) => Math.pow(1 - u, 1.1)), gruen));
    const manschette = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.214, 0.075, 44, 1, true), mat(0xc41a24, 0.75, { side: THREE.DoubleSide }));
    manschette.position.y = 0.005;
    g.add(manschette);
    const zipfel = new THREE.ConeGeometry(0.045, 0.1, 4, 1);
    zipfel.rotateX(Math.PI);
    zipfel.scale(1, 1, 0.35);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const z = new THREE.Mesh(zipfel, i % 2 ? rot : mat(0xf8f7f3, 0.9));
      z.position.set(Math.sin(a) * 0.222, -0.075, Math.cos(a) * 0.222);
      z.rotation.y = a;
      g.add(z);
    }
    const glocke = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), gold);
    const spitze = kurve.getPointAt(1);
    glocke.position.set(spitze.x, spitze.y - 0.03, spitze.z + 0.01);
    g.add(glocke);
    const schlitz = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 16), mat(0x6b4a0c, 0.6));
    schlitz.position.set(spitze.x, spitze.y - 0.052, spitze.z + 0.01);
    schlitz.rotation.x = Math.PI / 2;
    g.add(schlitz);
    g.userData.hoehe = 0.13;
    return g;
  },
  geweih() {
    const g = new THREE.Group();
    const band = mat(0x8e1520, 0.6);
    const horn = mat(0xc79a63, 0.75);
    const fell = mat(0x8a5a36, 0.95);
    const bogen = [];
    for (let i = 0; i <= 24; i++) {
      const a = -0.25 + (i / 24) * (Math.PI + 0.5);
      bogen.push(v(Math.cos(a) * 0.25, Math.sin(a) * 0.272, 0));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bogen), 48, 0.017, 8, false), band));
    for (const s of [-1, 1]) {
      const stange = new THREE.CatmullRomCurve3([v(s * 0.12, 0.225, 0), v(s * 0.16, 0.33, -0.01), v(s * 0.21, 0.44, 0.0), v(s * 0.3, 0.52, 0.03)]);
      g.add(new THREE.Mesh(verjuengt(stange, 0.027, 0.012, 20, 10), horn));
      const zinken = [[0.35, s * 0.08, 0.1, 0.02], [0.6, s * 0.03, 0.12, 0.05], [0.8, s * 0.11, 0.06, -0.03]];
      for (const [u, dx, dy, dz] of zinken) {
        const a = stange.getPointAt(u);
        const z = new THREE.CatmullRomCurve3([a, v(a.x + dx * 0.5, a.y + dy * 0.6, a.z + dz * 0.5), v(a.x + dx, a.y + dy, a.z + dz)]);
        g.add(new THREE.Mesh(verjuengt(z, 0.017, 0.008, 10, 8), horn));
      }
      const ohr = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), fell);
      ohr.scale.set(0.55, 1.1, 0.3);
      ohr.position.set(s * 0.215, 0.1, 0.02);
      ohr.rotation.z = -s * 0.9;
      g.add(ohr);
      const innen = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), mat(0xf0c0b0, 0.9));
      innen.scale.set(0.5, 1.0, 0.2);
      innen.position.set(s * 0.218, 0.1, 0.035);
      innen.rotation.z = -s * 0.9;
      g.add(innen);
    }
    g.userData.hoehe = 0.0;
    return g;
  },
  schleife() {
    const g = new THREE.Group();
    const rot = mat(0xd61a2a, 0.32, { metalness: 0.08 });
    const dunkel = mat(0xa8121f, 0.4);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.214, 0.22, 0.07, 44, 1, true), mat(0xd61a2a, 0.32, { metalness: 0.08, side: THREE.DoubleSide })));
    const knoten = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 12), rot);
    knoten.scale.set(1, 0.85, 0.85);
    knoten.position.set(0, 0.215, 0.03);
    g.add(knoten);
    for (const s of [-1, 1]) {
      const schlaufe = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.03, 12, 28), rot);
      schlaufe.scale.set(1.25, 0.8, 0.5);
      schlaufe.position.set(s * 0.1, 0.24, 0.02);
      schlaufe.rotation.z = s * 0.38;
      g.add(schlaufe);
      const ende = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.012), dunkel);
      ende.position.set(s * 0.055, 0.14, 0.07);
      ende.rotation.z = s * 0.5;
      ende.rotation.x = -0.25;
      g.add(ende);
    }
    g.userData.hoehe = 0.1;
    return g;
  },
  lebkuchenkrone() {
    const g = new THREE.Group();
    const teig = mat(0xb8712f, 0.85);
    const guss = mat(0xfffaf2, 0.6);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.218, 0.085, 44, 1, true), mat(0xb8712f, 0.85, { side: THREE.DoubleSide })));
    const spitze = new THREE.ConeGeometry(0.05, 0.11, 4, 1);
    spitze.scale(1, 1, 0.45);
    const bonbons = [0xe0303c, 0x2e9e57, 0xf2c14e, 0x2f6fd6, 0xe0303c, 0x8a3fd6];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const z = new THREE.Mesh(spitze, teig);
      z.position.set(Math.sin(a) * 0.212, 0.097, Math.cos(a) * 0.212);
      z.rotation.y = a;
      g.add(z);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), mat(bonbons[i], 0.25));
      b.position.set(Math.sin(a) * 0.212, 0.158, Math.cos(a) * 0.212);
      g.add(b);
    }
    const punkte = [];
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * TAU;
      punkte.push(v(Math.sin(a) * 0.222, (i % 2 ? 1 : -1) * 0.018, Math.cos(a) * 0.222));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte, true, 'catmullrom', 0.2), 144, 0.008, 6, true), guss));
    const mitte = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), mat(0xe0303c, 0.22));
    mitte.position.set(0, 0, 0.222);
    g.add(mitte);
    g.userData.hoehe = 0.11;
    return g;
  },
  ohrenschuetzer() {
    const g = new THREE.Group();
    const buegel = new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.021, 8, 40, Math.PI), mat(0xc41a24, 0.45));
    g.add(buegel);
    for (const s of [-1, 1]) {
      const kappe = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 20), mat(0xc41a24, 0.45));
      kappe.rotation.z = Math.PI / 2;
      kappe.position.set(s * 0.236, 0, 0);
      g.add(kappe);
      const muschel = new THREE.Mesh(flauschig(0.092, 2, 0.28, s > 0 ? 17 : 23), mat(0xf8f7f3, 1));
      muschel.scale.set(0.55, 1, 1);
      muschel.position.set(s * 0.268, 0, 0);
      g.add(muschel);
    }
    g.userData.hoehe = 0;
    return g;
  },
};

function flauschigRing(r, dicke) {
  const geo = new THREE.TorusGeometry(r, dicke, 14, 48);
  const pos = geo.attributes.position;
  let s = 3;
  const zz = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const merk = new Map();
  const mitte = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const key = x.toFixed(4) + ',' + y.toFixed(4) + ',' + z.toFixed(4);
    if (!merk.has(key)) merk.set(key, 1 + (zz() - 0.5) * 0.35);
    const a = Math.atan2(y, x);
    mitte.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    const f = merk.get(key);
    pos.setXYZ(i, mitte.x + (x - mitte.x) * f, mitte.y + (y - mitte.y) * f, z * f);
  }
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export const HUT_FIT = {
  classic: { y: 0.185, s: [1, 1, 0.93] },
  chunky: { y: 0.175, s: [1.2, 1.07, 1.14] },
  blocky: { y: 0.185, s: [1.42, 1, 1.42], extra: 0.09, geweih: { s: [1.1, 0.86, 1.0], extra: 0 }, ohrenschuetzer: { s: [0.98, 1.02, 1.0], extra: 0 } },
  snowman: { y: 0.2, s: [0.9, 0.82, 0.9] },
  nutcracker: { y: 0.4, s: [0.85, 0.8, 0.85], geweih: { y: 0.16, s: [0.75, 0.62, 0.75] }, ohrenschuetzer: { y: 0.1, s: [0.78, 0.75, 0.78] } },
  elf: { y: 0.22, s: [0.99, 0.92, 0.97] },
  gingerbread: { y: 0.2, s: [1.06, 0.95, 0.66] },
  santa: { y: 0.21, s: [0.92, 0.85, 0.9] },
};

const cache = new Map();
const keinStrahl = () => {};

export function baueHut(name, variante) {
  if (!BAUER[name]) return null;
  if (!cache.has(name)) cache.set(name, BAUER[name]());
  const vorlage = cache.get(name);
  const basis = HUT_FIT[variante] || HUT_FIT.classic;
  const fit = Object.assign({}, basis, basis[name] || {});
  const aussen = new THREE.Group();
  const innen = vorlage.clone(true);
  innen.traverse((o) => { if (o.isMesh) o.raycast = keinStrahl; });
  innen.scale.set(fit.s[0], fit.s[1], fit.s[2]);
  innen.position.y = fit.y + (vorlage.userData.hoehe || 0) * fit.s[1] + (fit.extra || 0);
  aussen.add(innen);
  aussen.userData.hut = name;
  return aussen;
}

export const HUT_NAMEN = Object.keys(BAUER);
