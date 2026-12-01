import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function mat(farbe, opt = {}) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: farbe, roughness: 0.85 }, opt));
}

function teil(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  return m;
}

function zufall(start) {
  let s = (start >>> 0) || 1;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function rundTextur(innen, aussen) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(innen, 'rgba(255,255,255,' + aussen + ')');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let glanzTex = null;
let flockenTex = null;

export function verschmelzen(gruppe) {
  gruppe.updateMatrixWorld(true);
  const zurueck = new THREE.Matrix4().copy(gruppe.matrixWorld).invert();
  const nachMat = new Map();
  const alt = [];
  gruppe.traverse((o) => {
    if (!o.isMesh || o.userData.einzeln) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(zurueck, o.matrixWorld));
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!nachMat.has(o.material)) nachMat.set(o.material, []);
    nachMat.get(o.material).push(g);
    alt.push(o);
  });
  for (const o of alt) {
    o.parent.remove(o);
    o.geometry.dispose();
  }
  for (const [material, geos] of nachMat) {
    gruppe.add(new THREE.Mesh(mergeGeometries(geos, false), material));
    for (const g of geos) g.dispose();
  }
  return gruppe;
}

export function glanz(farbe, groesse, staerke) {
  if (!glanzTex) glanzTex = rundTextur(0.22, 0.5);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glanzTex, color: farbe, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: staerke,
  }));
  s.scale.setScalar(groesse);
  s.userData.takt = (zeit) => { s.material.opacity = staerke * (0.9 + 0.1 * Math.sin(zeit * 1.3)); };
  return s;
}

export function leuchtpunkte(punkte, farben, groesse, staerke) {
  const n = punkte.length;
  const pos = new Float32Array(n * 3);
  const farbe = new Float32Array(n * 3);
  const basis = new Float32Array(n * 3);
  const phase = new Float32Array(n);
  const c = new THREE.Color();
  const r = zufall(n * 7 + 3);
  punkte.forEach((p, i) => {
    pos[i * 3] = p.x;
    pos[i * 3 + 1] = p.y;
    pos[i * 3 + 2] = p.z;
    c.setHex(farben[i % farben.length]);
    basis[i * 3] = c.r * staerke;
    basis[i * 3 + 1] = c.g * staerke;
    basis[i * 3 + 2] = c.b * staerke;
    phase[i] = r() * 6.28;
  });
  farbe.set(basis);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(farbe, 3));
  if (!glanzTex) glanzTex = rundTextur(0.22, 0.5);
  const p = new THREE.Points(geo, new THREE.PointsMaterial({
    size: groesse, map: glanzTex, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, sizeAttenuation: true,
  }));
  p.userData.takt = (zeit) => {
    for (let i = 0; i < n; i++) {
      const f = 0.7 + 0.3 * Math.sin(zeit * 2.2 + phase[i]);
      farbe[i * 3] = basis[i * 3] * f;
      farbe[i * 3 + 1] = basis[i * 3 + 1] * f;
      farbe[i * 3 + 2] = basis[i * 3 + 2] * f;
    }
    geo.attributes.color.needsUpdate = true;
  };
  return p;
}

function sternForm(aussen, innen) {
  const f = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? innen : aussen;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i) f.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else f.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  f.closePath();
  return f;
}

export function baueTannenbaum(o = {}) {
  const s = (o.hoehe || 1.8) / 1.8;
  const r = zufall(o.samen || 11);
  const g = new THREE.Group();
  const takte = [];
  const gruen = [mat(o.gruen || 0x2d7a3c, { flatShading: true }), mat(o.gruen2 || 0x357f40, { flatShading: true })];
  const seg = o.kegelSeg || 10;
  g.add(teil(new THREE.CylinderGeometry(0.07 * s, 0.09 * s, 0.34 * s, o.grob ? 6 : 8), mat(0x6b4428), 0, 0.17 * s, 0));
  if (o.topf !== false) {
    g.add(teil(new THREE.CylinderGeometry(0.21 * s, 0.17 * s, 0.24 * s, 14), mat(o.topfFarbe || 0xc8302e, { roughness: 0.6 }), 0, 0.12 * s, 0));
    g.add(teil(new THREE.CylinderGeometry(0.215 * s, 0.215 * s, 0.035 * s, 14), mat(0xf2c14e, { metalness: 0.35, roughness: 0.35 }), 0, 0.2 * s, 0));
  }
  const stufen = [[0.3, 0.64, 0.72], [0.64, 0.51, 0.62], [0.97, 0.39, 0.54], [1.26, 0.27, 0.48]];
  const radiusBei = (y) => {
    let best = 0;
    for (const [b, rad, h] of stufen) if (y >= b * s && y <= (b + h) * s) best = Math.max(best, rad * s * (1 - (y - b * s) / (h * s)));
    return best;
  };
  const schneeMat = o.schnee ? mat(0xf4f7fd, { flatShading: true }) : null;
  stufen.forEach(([b, rad, h], i) => {
    const kegel = teil(new THREE.ConeGeometry(rad * s, h * s, seg, 1), gruen[i % 2], 0, (b + h / 2) * s, 0);
    kegel.rotation.y = r() * Math.PI;
    g.add(kegel);
    if (schneeMat) {
      const kappe = teil(new THREE.ConeGeometry(rad * s * 0.62, h * s * 0.44, seg, 1, !!o.grob), schneeMat, 0, (b + h * 0.78) * s, 0);
      kappe.rotation.y = kegel.rotation.y;
      g.add(kappe);
    }
  });
  const spitze = (1.26 + 0.48) * s;
  if (o.kugeln !== false) {
    const farben = o.kugelFarben || [0xd62b2b, 0xf2b632, 0x2f6fd6, 0xd9dde6, 0xe84393];
    const kugelMats = farben.map((f) => mat(f, { metalness: 0.35, roughness: 0.25 }));
    const kugelGeo = new THREE.SphereGeometry(0.048 * s, o.grob ? 7 : 10, o.grob ? 5 : 8);
    let n = 0;
    stufen.forEach(([b, rad, h], i) => {
      const anzahl = [7, 6, 5, 4][i];
      for (let k = 0; k < anzahl; k++) {
        const a = (k / anzahl) * Math.PI * 2 + i * 0.7;
        const y = (b + h * 0.16) * s;
        const rr = rad * s * (1 - 0.16) + 0.02 * s;
        g.add(teil(kugelGeo, kugelMats[n++ % kugelMats.length], Math.cos(a) * rr, y - 0.03 * s, Math.sin(a) * rr));
      }
    });
  }
  if (o.lichter !== false) {
    const lichtFarben = o.lichtFarben || [0xffe6a8];
    const lichtMat = mat(lichtFarben[0], { emissive: lichtFarben[0], emissiveIntensity: o.leucht || 1.2, roughness: 0.4 });
    const birne = o.grob ? new THREE.OctahedronGeometry(0.027 * s * (o.lichtGroesse || 1), 0) : new THREE.SphereGeometry(0.022 * s * (o.lichtGroesse || 1), 6, 4);
    const anzahl = o.lichtAnzahl || 34;
    const punkte = [];
    for (let i = 0; i < anzahl; i++) {
      const t = i / (anzahl - 1);
      const y = 0.4 * s + t * (spitze - 0.52 * s);
      const rr = radiusBei(y) + 0.012 * s;
      const a = t * Math.PI * 2 * 4.2;
      const b = teil(birne, lichtMat, Math.cos(a) * rr, y, Math.sin(a) * rr);
      g.add(b);
      punkte.push(b.position.clone());
    }
    if (o.glanz) {
      const lp = leuchtpunkte(punkte, lichtFarben, 0.2 * s, o.glanz);
      g.add(lp);
      takte.push(lp.userData.takt);
    }
    g.userData.lichtPunkte = punkte;
    g.userData.lichtFarben = punkte.map((_, i) => lichtFarben[i % lichtFarben.length]);
  }
  if (o.stern !== false) {
    const sternGeo = new THREE.ExtrudeGeometry(sternForm(0.13 * s, 0.055 * s), { depth: 0.035 * s, bevelEnabled: true, bevelThickness: 0.012 * s, bevelSize: 0.01 * s, bevelSegments: 1 });
    sternGeo.center();
    g.add(teil(sternGeo, mat(0xf7c843, { emissive: 0xf2a91e, emissiveIntensity: o.sternLeucht || 0.6, metalness: 0.4, roughness: 0.3 }), 0, spitze + 0.1 * s, 0));
    if (o.glanz) {
      const sg = glanz(0xffd46b, 0.75 * s, Math.min(1, o.glanz * 1.3));
      sg.position.set(0, spitze + 0.1 * s, 0);
      g.add(sg);
      takte.push(sg.userData.takt);
    }
  }
  verschmelzen(g);
  g.userData.takte = takte;
  g.userData.hoehe = spitze + 0.2 * s;
  return g;
}

export function baueGeschenk(o = {}) {
  const b = o.b || 0.3;
  const h = o.h || 0.24;
  const t = o.t || 0.3;
  const k = Math.min(b, t);
  const g = new THREE.Group();
  g.add(teil(new THREE.BoxGeometry(b, h, t), mat(o.farbe || 0xd63a3a, { roughness: 0.7 }), 0, h / 2, 0));
  const bandMat = mat(o.band || 0xf5d36b, { metalness: 0.25, roughness: 0.4 });
  g.add(teil(new THREE.BoxGeometry(b + 0.008, h + 0.008, k * 0.15), bandMat, 0, h / 2, 0));
  g.add(teil(new THREE.BoxGeometry(k * 0.15, h + 0.008, t + 0.008), bandMat, 0, h / 2, 0));
  const schlaufe = new THREE.TorusGeometry(k * 0.15, k * 0.045, 6, 14);
  for (const seite of [-1, 1]) {
    const m = teil(schlaufe, bandMat, seite * k * 0.13, h + k * 0.11, 0);
    m.rotation.z = seite * 0.75;
    m.scale.set(1, 0.85, 0.7);
    g.add(m);
  }
  g.add(teil(new THREE.SphereGeometry(k * 0.06, 10, 8), bandMat, 0, h + k * 0.03, 0));
  return verschmelzen(g);
}

export function baueSchneemann(o = {}) {
  const s = o.groesse || 1;
  const gr = !!o.grob;
  const g = new THREE.Group();
  const schnee = mat(0xf4f7fd, { roughness: 0.9, flatShading: true });
  for (const [r, y] of [[0.28, 0.25], [0.2, 0.62], [0.15, 0.9]]) g.add(teil(new THREE.IcosahedronGeometry(r * s, gr ? 1 : 2), schnee, 0, y * s, 0));
  const kohle = mat(0x1d1f26, { roughness: 0.6 });
  const auge = gr ? new THREE.OctahedronGeometry(0.024 * s, 0) : new THREE.SphereGeometry(0.022 * s, 8, 6);
  for (const x of [-0.052, 0.052]) g.add(teil(auge, kohle, x * s, 0.935 * s, 0.132 * s));
  const mundGeo = gr ? new THREE.OctahedronGeometry(0.014 * s, 0) : new THREE.SphereGeometry(0.012 * s, 6, 5);
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.25;
    g.add(teil(mundGeo, kohle, Math.sin(a) * 0.075 * s, (0.848 + a * a * 0.07) * s, 0.138 * s));
  }
  const nase = teil(new THREE.ConeGeometry(0.03 * s, 0.15 * s, gr ? 6 : 10), mat(0xf08a24, { roughness: 0.6 }), 0, 0.895 * s, 0.2 * s);
  nase.rotation.x = Math.PI / 2;
  g.add(nase);
  const knopf = gr ? new THREE.OctahedronGeometry(0.026 * s, 0) : new THREE.SphereGeometry(0.024 * s, 8, 6);
  for (const y of [0.54, 0.62, 0.7]) {
    const dy = (y - 0.62) / 0.2;
    g.add(teil(knopf, kohle, 0, y * s, Math.sqrt(Math.max(0, 1 - dy * dy)) * 0.2 * s + 0.004 * s));
  }
  const schalMat = mat(o.schal || 0xd63a3a, { roughness: 0.8 });
  const schal = teil(new THREE.TorusGeometry(0.135 * s, 0.042 * s, gr ? 5 : 8, gr ? 12 : 18), schalMat, 0, 0.775 * s, 0);
  schal.rotation.x = Math.PI / 2;
  g.add(schal);
  const ende = teil(new THREE.BoxGeometry(0.075 * s, 0.2 * s, 0.03 * s), schalMat, 0.085 * s, 0.69 * s, 0.14 * s);
  ende.rotation.z = 0.22;
  g.add(ende);
  const hut = new THREE.Group();
  const hutMat = mat(0x22242c, { roughness: 0.5 });
  const hs = gr ? 10 : 18;
  hut.add(teil(new THREE.CylinderGeometry(0.165 * s, 0.165 * s, 0.022 * s, hs), hutMat, 0, 0, 0));
  hut.add(teil(new THREE.CylinderGeometry(0.105 * s, 0.11 * s, 0.19 * s, hs), hutMat, 0, 0.1 * s, 0));
  hut.add(teil(new THREE.CylinderGeometry(0.112 * s, 0.112 * s, 0.035 * s, hs), schalMat, 0, 0.03 * s, 0));
  hut.position.set(0.01 * s, 1.03 * s, -0.01 * s);
  hut.rotation.z = -0.14;
  g.add(hut);
  const holz = mat(0x5a3a22, { roughness: 1 });
  for (const seite of [-1, 1]) {
    const arm = new THREE.Group();
    arm.add(teil(new THREE.CylinderGeometry(0.011 * s, 0.014 * s, 0.34 * s, gr ? 4 : 6), holz, 0, 0.17 * s, 0));
    for (const [dy, dz] of [[0.26, 0.5], [0.3, -0.45]]) {
      const zweig = teil(new THREE.CylinderGeometry(0.006 * s, 0.008 * s, 0.09 * s, gr ? 3 : 5), holz, 0, (dy + 0.04) * s, 0);
      zweig.rotation.z = dz;
      zweig.position.x = Math.sin(-dz) * 0.035 * s;
      arm.add(zweig);
    }
    arm.position.set(seite * 0.17 * s, 0.66 * s, 0);
    arm.rotation.z = -seite * 1.05;
    g.add(arm);
  }
  return verschmelzen(g);
}

export function baueLichterkette(punkte, o = {}) {
  const g = new THREE.Group();
  const kurve = [];
  for (let i = 0; i < punkte.length - 1; i++) {
    const a = punkte[i];
    const b = punkte[i + 1];
    for (let j = i ? 1 : 0; j <= 12; j++) {
      const t = j / 12;
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      p.y -= (o.durchhang || 0.3) * Math.sin(Math.PI * t);
      kurve.push(p);
    }
  }
  const pfad = new THREE.CatmullRomCurve3(kurve);
  const gs = o.groesse || 1;
  g.add(new THREE.Mesh(new THREE.TubeGeometry(pfad, kurve.length * 3, 0.007, 5, false), mat(0x23402b, { roughness: 0.7 })));
  const farben = o.farben || [0xff4d4d, 0xffd34d, 0x4dc3ff, 0x5ce07a, 0xff7ae0];
  const birnenMats = farben.map((f) => mat(f, { emissive: f, emissiveIntensity: o.leucht || 1, roughness: 0.35 }));
  const fassung = mat(0x23402b, { roughness: 0.7 });
  const birneGeo = new THREE.SphereGeometry(0.03 * gs, 7, 5);
  birneGeo.scale(1, 1.4, 1);
  const fassungGeo = new THREE.CylinderGeometry(0.014 * gs, 0.016 * gs, 0.03 * gs, 6);
  const anzahl = Math.max(2, Math.floor(pfad.getLength() / (o.abstand || 0.22)));
  const leucht = [];
  const leuchtFarben = [];
  for (let k = 1; k < anzahl; k++) {
    const p = pfad.getPointAt(k / anzahl);
    const f = k % farben.length;
    g.add(teil(fassungGeo, fassung, p.x, p.y - 0.018 * gs, p.z + 0.004));
    g.add(teil(birneGeo, birnenMats[f], p.x, p.y - 0.058 * gs, p.z + 0.006));
    leucht.push(new THREE.Vector3(p.x, p.y - 0.058 * gs, p.z + 0.03));
    leuchtFarben.push(farben[f]);
  }
  verschmelzen(g);
  g.userData.takte = [];
  g.userData.lichtPunkte = leucht;
  g.userData.lichtFarben = leuchtFarben;
  if (o.glanz) {
    const lp = leuchtpunkte(leucht, leuchtFarben, o.glanzGroesse || 0.3, o.glanz);
    g.add(lp);
    g.userData.takte.push(lp.userData.takt);
  }
  return g;
}

export function baueKranz(o = {}) {
  const rad = o.radius || 0.26;
  const gr = !!o.grob;
  const g = new THREE.Group();
  const gruen = mat(0x2b7438, { flatShading: true });
  const dunkel = mat(0x225f2d, { flatShading: true });
  g.add(teil(new THREE.TorusGeometry(rad, rad * 0.3, gr ? 5 : 7, gr ? 14 : 22), gruen));
  const r = zufall(o.samen || 3);
  const blatt = new THREE.IcosahedronGeometry(rad * 0.17, 0);
  const blaetter = gr ? 12 : 22;
  for (let i = 0; i < blaetter; i++) {
    const a = (i / blaetter) * Math.PI * 2;
    const rr = rad + (r() - 0.5) * rad * 0.28;
    const m = teil(blatt, i % 2 ? gruen : dunkel, Math.cos(a) * rr, Math.sin(a) * rr, rad * 0.14);
    m.rotation.set(r() * 3, r() * 3, r() * 3);
    g.add(m);
  }
  const beere = gr ? new THREE.OctahedronGeometry(rad * 0.09, 0) : new THREE.SphereGeometry(rad * 0.08, 5, 4);
  const beerenMat = mat(0xd62b2b, { roughness: 0.35 });
  const beeren = gr ? 8 : 12;
  for (let i = 0; i < beeren; i++) {
    const a = (i / beeren) * Math.PI * 2 + 0.3;
    g.add(teil(beere, beerenMat, Math.cos(a) * rad * 1.05, Math.sin(a) * rad * 1.05, rad * 0.3));
  }
  const schleife = mat(0xd63a3a, { roughness: 0.55 });
  const schlaufe = new THREE.TorusGeometry(rad * 0.2, rad * 0.06, gr ? 4 : 6, gr ? 8 : 14);
  for (const seite of [-1, 1]) {
    const m = teil(schlaufe, schleife, seite * rad * 0.2, -rad * 0.95, rad * 0.3);
    m.rotation.z = seite * 1.1;
    m.scale.set(1, 0.75, 0.6);
    g.add(m);
    const band = teil(new THREE.BoxGeometry(rad * 0.1, rad * 0.5, rad * 0.04), schleife, seite * rad * 0.12, -rad * 1.28, rad * 0.3);
    band.rotation.z = seite * 0.3;
    g.add(band);
  }
  g.add(teil(new THREE.SphereGeometry(rad * 0.09, gr ? 6 : 10, gr ? 4 : 8), schleife, 0, -rad * 0.97, rad * 0.32));
  return verschmelzen(g);
}

export function baueSchneefall(o = {}) {
  const anzahl = o.anzahl || 360;
  const min = o.min || new THREE.Vector3(-2, 0, -0.2);
  const max = o.max || new THREE.Vector3(4, 3, 1.6);
  const pos = new Float32Array(anzahl * 3);
  const tempo = new Float32Array(anzahl);
  const phase = new Float32Array(anzahl);
  const r = zufall(o.samen || 21);
  const neu = (i, oben) => {
    pos[i * 3] = min.x + r() * (max.x - min.x);
    pos[i * 3 + 1] = oben ? max.y : min.y + r() * (max.y - min.y);
    pos[i * 3 + 2] = min.z + r() * (max.z - min.z);
    tempo[i] = 0.22 + r() * 0.3;
    phase[i] = r() * 6.28;
  };
  for (let i = 0; i < anzahl; i++) neu(i, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (!flockenTex) flockenTex = rundTextur(0.45, 0.75);
  const punkte = new THREE.Points(geo, new THREE.PointsMaterial({
    size: o.groesse || 0.035, map: flockenTex, color: 0xffffff, transparent: true, depthWrite: false, opacity: o.deckkraft || 0.9, sizeAttenuation: true,
  }));
  punkte.frustumCulled = false;
  let zeit = 0;
  punkte.userData.tick = (dt) => {
    zeit += dt;
    for (let i = 0; i < anzahl; i++) {
      pos[i * 3 + 1] -= tempo[i] * dt;
      pos[i * 3] += Math.sin(zeit * 0.9 + phase[i]) * 0.12 * dt;
      if (pos[i * 3 + 1] < min.y) neu(i, true);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return punkte;
}
