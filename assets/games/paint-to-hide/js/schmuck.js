import * as THREE from 'three';
import { baueTannenbaum, baueSchneemann, baueKranz, baueSchneefall, leuchtpunkte } from './winter.js';

export const BUNT = [0xff4d4d, 0xffd34d, 0x4dc3ff, 0x5ce07a, 0xff7ae0];
export const WARM = [0xffe2a0];

export function zufall(start) {
  let s = (start >>> 0) || 1;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

export function schneeMalen(c, w, h, o = {}) {
  const z = zufall(o.samen || 5);
  c.globalAlpha = o.deckung === undefined ? 1 : o.deckung;
  c.fillStyle = o.basis || '#e6ebf2';
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;
  for (let i = 0; i < (w * h) / 60; i++) {
    c.fillStyle = 'rgba(90,110,140,' + (z() * 0.07).toFixed(3) + ')';
    c.fillRect((z() * w) | 0, (z() * h) | 0, 2 + ((z() * 3) | 0), 2);
  }
  for (let i = 0; i < (w * h) / 300; i++) {
    c.fillStyle = 'rgba(255,255,255,' + (0.5 + z() * 0.5).toFixed(2) + ')';
    c.fillRect((z() * w) | 0, (z() * h) | 0, 1, 1);
  }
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

export function schmuckHelfer(K, samen = 7) {
  const r = zufall(samen);
  const mats = new Map();
  const klasse = (o) => {
    if (o.emissive !== undefined || o.map) return o;
    const glanz = (o.metalness || 0) >= 0.3;
    o.roughness = glanz ? 0.3 : o.roughness < 0.7 ? 0.5 : 0.9;
    o.metalness = glanz ? 0.45 : 0;
    return o;
  };
  const mat = (farbe, opt) => {
    const o = klasse(Object.assign({ roughness: 0.85 }, opt || {}));
    const key = farbe + '|' + JSON.stringify(o);
    if (!mats.has(key)) mats.set(key, K.mat(Object.assign({ color: farbe }, o)));
    return mats.get(key);
  };
  const kanonisch = (m) => {
    if (!m || !m.isMeshStandardMaterial || m.map || m.transparent || m.emissive.getHex() !== 0) return m;
    const o = { roughness: m.roughness, metalness: m.metalness };
    if (m.flatShading) o.flatShading = true;
    if (m.side !== THREE.FrontSide) o.side = m.side;
    if (m.vertexColors) o.vertexColors = true;
    return mat('#' + m.color.getHexString(), o);
  };
  const unsichtbar = mat('#000000');
  const SCHNEE = '#eef3f9';
  const schneeMat = mat(SCHNEE, { roughness: 1 });
  const birnen = [];
  const leuchten = [];
  const ticks = [];
  const takte = [];
  const nachher = [];
  const verstecke = [];
  const kletterStopp = [];

  const mitIndex = (g) => {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    return g;
  };
  const neu = (geo, material, x = 0, y = 0, z = 0, klein) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (klein) m.userData.keinProbe = true;
    K.group.add(m);
    return m;
  };

  const einsetzen = (gruppe, x, y, z, ry, s, klein) => {
    gruppe.position.set(x, y, z);
    gruppe.rotation.set(0, ry || 0, 0);
    if (s) gruppe.scale.setScalar(s);
    gruppe.updateMatrixWorld(true);
    gruppe.traverse((o) => {
      if (!o.isMesh) return;
      const m = new THREE.Mesh(mitIndex(o.geometry.clone().applyMatrix4(o.matrixWorld)), Array.isArray(o.material) ? o.material : kanonisch(o.material));
      if (klein) m.userData.keinProbe = true;
      K.group.add(m);
    });
    const v = new THREE.Vector3();
    (gruppe.userData.lichtPunkte || []).forEach((p, i) => {
      v.copy(p).applyMatrix4(gruppe.matrixWorld);
      leuchten.push([v.x, v.y, v.z, gruppe.userData.lichtFarben[i]]);
    });
  };

  const block = (x, y, z, w, h, d, ry, o = {}) => {
    const m = K.box(x, y, z, w, h, d, unsichtbar, { ry });
    m.visible = false;
    if (o.frei) m.userData.kletterfrei = true;
    if (o.keinVersteck) m.userData.keinVersteck = true;
    return m;
  };
  const rolle = (x, y, z, rad, h, o = {}) => {
    const m = K.cyl(x, y, z, rad, rad, h, unsichtbar, { solid: true, seg: 14 });
    m.visible = false;
    if (o.frei) m.userData.kletterfrei = true;
    if (o.keinVersteck) m.userData.keinVersteck = true;
    return m;
  };

  const baum = (x, y, z, o = {}) => {
    const h = o.hoehe || 2.6;
    const s = h / 1.8;
    const g = baueTannenbaum(Object.assign({ grob: true, kegelSeg: 9, lichtAnzahl: Math.round(26 * s), samen: Math.round(x * 13 + z * 7) }, o, { hoehe: h, glanz: 0 }));
    einsetzen(g, x, y, z, o.ry || 0);
    const R = 0.64 * s;
    if (o.fest !== false) rolle(x, y + h * 0.28, z, o.radius || R * 0.86, h * 0.56, { frei: true, keinVersteck: o.keinVersteck });
    return { R, h: g.userData.hoehe, s };
  };

  const schlaufeGeo = new THREE.TorusGeometry(1, 0.32, 4, 8);
  const knotenGeo = mitIndex(new THREE.OctahedronGeometry(1, 0));
  const schleife = (x, y, z, ry, s, farbe) => {
    const m = mat(farbe, { roughness: 0.45, metalness: 0.2 });
    const c = Math.cos(ry), sn = Math.sin(ry);
    for (const seite of [-1, 1]) {
      const t = neu(schlaufeGeo, m, x + c * seite * 0.13 * s, y + 0.05 * s, z - sn * seite * 0.13 * s, true);
      t.rotation.set(0, ry, seite * 0.3, 'YXZ');
      t.scale.set(0.14 * s, 0.065 * s, 0.07 * s);
      const ende = neu(knotenGeo, m, x + c * seite * 0.09 * s, y + 0.012 * s, z - sn * seite * 0.09 * s + 0.0, true);
      ende.rotation.set(0, ry + seite * 0.5, 0, 'YXZ');
      ende.scale.set(0.12 * s, 0.012 * s, 0.035 * s);
    }
    neu(knotenGeo, m, x, y + 0.035 * s, z, true).scale.set(0.05 * s, 0.045 * s, 0.05 * s);
  };

  const geschenk = (x, y, z, b, h, t, farbe, band, ry = 0, o = {}) => {
    const body = K.box(x, y + h / 2, z, b, h, t, mat(farbe, { roughness: 0.7 }), { ry, solid: o.fest !== false });
    const bm = mat(band, { roughness: 0.45, metalness: 0.2 });
    const k = Math.min(b, t);
    K.box(x, y + h / 2, z, b + 0.014, h + 0.014, k * 0.16, bm, { ry, solid: false });
    K.box(x, y + h / 2, z, k * 0.16, h + 0.014, t + 0.014, bm, { ry, solid: false });
    if (o.schleife !== false) schleife(x, y + h, z, ry, k * (o.schleifeGross || 1.1), band);
    return body;
  };

  const schneemann = (x, z, ry, o = {}) => {
    const s = o.groesse || 1;
    const g = baueSchneemann({ groesse: s, schal: o.schal || 0xd63a3a, grob: true });
    einsetzen(g, x, o.y || 0, z, ry);
    if (o.fest !== false) rolle(x, (o.y || 0) + 0.62 * s, z, 0.3 * s, 1.24 * s, { frei: true });
  };

  const kranz = (x, y, z, ry, rad, samen2) => {
    einsetzen(baueKranz({ radius: rad || 0.3, grob: true, samen: samen2 || Math.round(x * 3 + z) }), x, y, z, ry, 0, true);
  };

  const pfadVon = (punkte, durchhang, n) => {
    const kurve = [];
    for (let i = 0; i < punkte.length - 1; i++) {
      const a = new THREE.Vector3(...punkte[i]);
      const b = new THREE.Vector3(...punkte[i + 1]);
      const m = n || Math.max(4, Math.ceil(a.distanceTo(b) / 0.4));
      for (let j = i ? 1 : 0; j <= m; j++) {
        const t = j / m;
        const p = new THREE.Vector3().lerpVectors(a, b, t);
        p.y -= durchhang * Math.sin(Math.PI * t);
        kurve.push(p);
      }
    }
    return new THREE.CatmullRomCurve3(kurve);
  };

  const kette = (punkte, o = {}) => {
    const pfad = pfadVon(punkte, o.durchhang === undefined ? 0.25 : o.durchhang);
    const L = pfad.getLength();
    if (o.draht !== false) neu(new THREE.TubeGeometry(pfad, Math.max(4, Math.ceil(L * 2.5)), o.dicke || 0.012, 3, false), mat(o.drahtFarbe || '#24382a', { roughness: 0.7 }), 0, 0, 0, true);
    const farben = o.farben || BUNT;
    const n = Math.max(2, Math.floor(L / (o.abstand || 0.42)));
    for (let k = 0; k < n; k++) {
      const p = pfad.getPointAt((k + 0.5) / n);
      birnen.push([p.x, p.y - 0.035 * (o.groesse || 1), p.z, farben[k % farben.length], o.groesse || 1]);
    }
    return pfad;
  };

  const blattGeo = mitIndex(new THREE.OctahedronGeometry(1, 0));
  const kugelGeo = new THREE.SphereGeometry(1, 6, 4);
  const girlande = (punkte, o = {}) => {
    const pfad = pfadVon(punkte, o.durchhang === undefined ? 0.3 : o.durchhang);
    const L = pfad.getLength();
    const d = o.dicke || 0.05;
    const g1 = mat(o.gruen || '#2c6b35', { flatShading: true, roughness: 0.9 });
    const g2 = mat(o.gruen2 || '#22572b', { flatShading: true, roughness: 0.9 });
    neu(new THREE.TubeGeometry(pfad, Math.max(4, Math.ceil(L * 5)), d, 5, false), g1, 0, 0, 0, true);
    const n = Math.floor(L / (d * 1.9));
    for (let k = 0; k <= n; k++) {
      const p = pfad.getPointAt(k / Math.max(1, n));
      const b = neu(blattGeo, k % 2 ? g1 : g2, p.x + (r() - 0.5) * d, p.y + (r() - 0.5) * d, p.z + (r() - 0.5) * d, true);
      b.scale.setScalar(d * (1.2 + r() * 0.45));
      b.rotation.set(r() * 3, r() * 3, r() * 3);
    }
    if (o.kugeln) {
      const km = o.kugeln.map((f) => mat(f, { roughness: 0.3, metalness: 0.35 }));
      const m = Math.floor(L / (o.kugelAbstand || 0.55));
      for (let k = 1; k < m; k++) {
        const p = pfad.getPointAt(k / m);
        neu(kugelGeo, km[k % km.length], p.x, p.y - d * 1.1, p.z, true).scale.setScalar(o.kugelGroesse || 0.04);
      }
    }
    if (o.lichter) {
      const m = Math.floor(L / 0.32);
      for (let k = 0; k < m; k++) {
        const p = pfad.getPointAt((k + 0.5) / m);
        birnen.push([p.x + (r() - 0.5) * d, p.y + d * 0.6, p.z + (r() - 0.5) * d, o.lichter[k % o.lichter.length], 0.7]);
      }
    }
    if (o.schleifen) for (const p of [punkte[0], punkte[punkte.length - 1]]) schleife(p[0], p[1] - 0.12, p[2], o.ry || 0, 1.6, o.schleifen);
    return pfad;
  };

  const lametta = (punkte, o = {}) => {
    const pfad = pfadVon(punkte, o.durchhang === undefined ? 0.35 : o.durchhang);
    const L = pfad.getLength();
    const m = mat(o.farbe || '#d8b84a', { roughness: 0.25, metalness: 0.6 });
    neu(new THREE.TubeGeometry(pfad, Math.max(4, Math.ceil(L * 4)), 0.016, 4, false), m, 0, 0, 0, true);
    const n = Math.floor(L / 0.075);
    for (let k = 0; k <= n; k++) {
      const p = pfad.getPointAt(k / Math.max(1, n));
      const b = neu(knotenGeo, m, p.x, p.y, p.z, true);
      b.scale.set(0.05, 0.02, 0.05);
      b.rotation.set(r() * 3, r() * 3, r() * 3);
    }
    return pfad;
  };

  const papierkette = (punkte, farben, o = {}) => {
    const pfad = pfadVon(punkte, o.durchhang === undefined ? 0.3 : o.durchhang);
    const L = pfad.getLength();
    const ringGeo = new THREE.CylinderGeometry(1, 1, 0.44, 6, 1, true).rotateX(Math.PI / 2);
    const n = Math.floor(L / 0.105);
    const t = new THREE.Vector3();
    for (let k = 0; k <= n; k++) {
      const u = k / Math.max(1, n);
      const p = pfad.getPointAt(u);
      pfad.getTangentAt(u, t);
      const ring = neu(ringGeo, mat(farben[k % farben.length], { roughness: 0.9, side: THREE.DoubleSide }), p.x, p.y, p.z, true);
      ring.scale.set(0.07, 0.05, 0.07);
      ring.lookAt(p.x + t.x, p.y + t.y, p.z + t.z);
      ring.rotateY(Math.PI / 2);
      if (k % 2) ring.rotateX(Math.PI / 2);
    }
  };

  const muetze = (x, y, z, s, ry = 0, kipp = 0.25) => {
    const g = new THREE.Group();
    const rot = mat('#d52b2b', { roughness: 0.75 });
    const weiss = mat('#f5f5f2', { roughness: 0.95 });
    const kegel = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 9), rot);
    kegel.position.set(0.02, 0.12, 0);
    kegel.rotation.z = -kipp;
    g.add(kegel);
    const rand = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 5, 12), weiss);
    rand.rotation.x = Math.PI / 2;
    g.add(rand);
    const bommel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), weiss);
    bommel.position.set(0.02 + Math.sin(kipp) * 0.24, 0.235, 0);
    g.add(bommel);
    einsetzen(g, x, y, z, ry, s, true);
    block(x, y + 0.14 * s, z, 0.26 * s, 0.3 * s, 0.26 * s, ry, { frei: true, keinVersteck: true });
  };

  const schneeDecke = (x, yTop, z, w, d, o = {}) => {
    const t = o.dicke || 0.05;
    const u = o.ueber === undefined ? 0.03 : o.ueber;
    const berg = o.berg === undefined ? 0.05 : o.berg;
    const W = w + 2 * u, D = d + 2 * u;
    const g = new THREE.BoxGeometry(W, t, D, Math.max(2, Math.round(W / 0.45)), 1, Math.max(2, Math.round(D / 0.45)));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) <= 0) continue;
      const ex = 1 - Math.pow(Math.abs(p.getX(i)) / (W / 2), 4);
      const ez = 1 - Math.pow(Math.abs(p.getZ(i)) / (D / 2), 4);
      p.setY(i, p.getY(i) + berg * Math.max(0, Math.min(ex, ez)) * (0.85 + r() * 0.3));
    }
    g.computeVertexNormals();
    const m = neu(g, schneeMat, x, yTop + t / 2 - 0.004, z);
    m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    return m;
  };

  const schneeRund = (x, yTop, z, rad, o = {}) => {
    const h = o.hoehe || Math.min(0.12, rad * 0.35);
    const m = neu(new THREE.SphereGeometry(1, o.seg || 14, 4, 0, Math.PI * 2, 0, Math.PI / 2), schneeMat, x, yTop - 0.004, z);
    m.scale.set(rad + (o.ueber === undefined ? 0.02 : o.ueber), h, rad + (o.ueber === undefined ? 0.02 : o.ueber));
    return m;
  };

  const verwehung = (x, z, laenge, breite, hoehe, ry = 0, y = 0) => {
    const m = neu(new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), schneeMat, x, y, z);
    m.scale.set(laenge / 2, hoehe, breite / 2);
    m.rotation.y = ry;
    return m;
  };

  const flecken = (liste, y = 0.016, farbe) => {
    const pos = [];
    const idx = [];
    for (const [x, z, rx, rz, ry] of liste) {
      const n = 14;
      const basis = pos.length / 3;
      pos.push(x, y, z);
      const c = Math.cos(ry || 0), s = Math.sin(ry || 0);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const f = 0.78 + r() * 0.4;
        const lx = Math.cos(a) * rx * f, lz = Math.sin(a) * rz * f;
        pos.push(x + lx * c + lz * s, y, z - lx * s + lz * c);
      }
      for (let k = 0; k < n; k++) idx.push(basis, basis + 1 + ((k + 1) % n), basis + 1 + k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(idx);
    return neu(g, farbe ? mat(farbe, { roughness: 1 }) : schneeMat);
  };

  const zapfenGeo = new THREE.ConeGeometry(1, 1, 5);
  const eisMat = mat('#dcecf7', { roughness: 0.2, metalness: 0.1 });
  const eiszapfen = (x0, z0, x1, z1, y, abstand = 0.22, laenge = 0.28) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.floor(L / abstand));
    for (let k = 0; k <= n; k++) {
      if (r() < 0.25) continue;
      const t = k / n;
      const l = laenge * (0.35 + r() * 0.65);
      const m = neu(zapfenGeo, eisMat, x0 + (x1 - x0) * t, y - l / 2, z0 + (z1 - z0) * t, true);
      m.scale.set(0.022 + r() * 0.012, l, 0.022 + r() * 0.012);
      m.rotation.x = Math.PI;
    }
  };

  const stern = (x, y, z, rad, ry = 0, farbe = 0xf7c843) => {
    const g = mitIndex(new THREE.ExtrudeGeometry(sternForm(rad, rad * 0.45), { depth: rad * 0.25, bevelEnabled: true, bevelThickness: rad * 0.08, bevelSize: rad * 0.06, bevelSegments: 1 }));
    g.center();
    const m = neu(g, mat('#' + new THREE.Color(farbe).getHexString(), { emissive: farbe, emissiveIntensity: 0.7, metalness: 0.3, roughness: 0.35 }), x, y, z);
    m.rotation.y = ry;
    leuchten.push([x, y, z, farbe, 3.2 * rad]);
    return m;
  };

  const schneefall = (x0, x1, z0, z1, y0, y1, anzahl, o = {}) => {
    nachher.push((level) => {
      const p = baueSchneefall({ anzahl, min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1), groesse: o.groesse || 0.06, deckkraft: o.deckkraft || 0.85, samen: o.samen || 23 });
      level.group.add(p);
      ticks.push(p.userData.tick);
    });
  };

  const spot = (x, z, ry, farben, q, cy) => {
    const s = { x, z, ry, colors: farben, q: q || 0.72 };
    if (cy) s.cy = cy;
    verstecke.push(s);
  };

  const abschluss = (level, o = {}) => {
    if (birnen.length) {
      const ecken = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
      const flaechen = [0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 4, 3, 0, 1, 3, 4, 5, 3, 1, 0, 3, 5];
      const pos = new Float32Array(birnen.length * 18);
      const col = new Float32Array(birnen.length * 18);
      const idx = new Uint32Array(birnen.length * 24);
      const c = new THREE.Color();
      birnen.forEach(([x, y, z, f, s], i) => {
        c.setHex(f);
        ecken.forEach(([ex, ey, ez], k) => {
          const q = (i * 6 + k) * 3;
          pos[q] = x + ex * 0.042 * s;
          pos[q + 1] = y + ey * 0.06 * s;
          pos[q + 2] = z + ez * 0.042 * s;
          col[q] = c.r;
          col[q + 1] = c.g;
          col[q + 2] = c.b;
        });
        flaechen.forEach((e, k) => { idx[i * 24 + k] = i * 6 + e; });
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      level.group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })));
    }
    const alle = birnen.map(([x, y, z, f]) => [x, y, z, f]).concat(leuchten);
    if (alle.length && o.glanz !== 0) {
      const lp = leuchtpunkte(alle.map(([x, y, z]) => new THREE.Vector3(x, y, z)), alle.map((a) => a[3]), o.glanzGroesse || 0.34, o.glanz || 0.75);
      lp.frustumCulled = false;
      level.group.add(lp);
      takte.push(lp.userData.takt);
    }
    for (const f of nachher) f(level);
    level.probeMeshes = level.probeMeshes.filter((m) => !m.userData.keinProbe);
    if (kletterStopp.length) level.kletterStopp = (level.kletterStopp || []).concat(kletterStopp);
    if (o.bg !== undefined) level.bg = o.bg;
    let zeit = 0;
    const alt = level.tick;
    level.tick = (dt) => {
      zeit += dt;
      for (const t of ticks) t(dt);
      for (const t of takte) t(zeit);
      if (alt) alt(dt);
    };
    level.winter = true;
    return level;
  };

  return {
    r, mat, unsichtbar, SCHNEE, schneeMat, neu, einsetzen, mitIndex, blattGeo, block, rolle, baum, schleife, geschenk, schneemann, kranz,
    pfadVon, kette, girlande, lametta, papierkette, muetze, schneeDecke, schneeRund, verwehung, flecken, eiszapfen, stern,
    schneefall, spot, verstecke, kletterStopp, birnen, leuchten, abschluss,
  };
}
