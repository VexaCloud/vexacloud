import * as THREE from 'three';
import { leuchtpunkte } from './winter.js';
import { instanzenVerschmelzen } from './mapkit.js';

export function bauHelfer(K, opt = {}) {
  const hex = (f) => '#' + f.toString(16).padStart(6, '0');
  const matCache = new Map();
  const matFor = (col, rough, extra) => {
    const r = rough !== undefined && rough < 0.7 ? 0.5 : 0.9;
    const key = col + '|' + r + '|' + (extra ? JSON.stringify(extra) : '');
    if (!matCache.has(key)) matCache.set(key, K.mat(Object.assign({ color: col, roughness: r }, extra || {})));
    return matCache.get(key);
  };
  const texMat = (tex, extra) => K.mat(Object.assign({ map: tex }, extra));
  const glatt = (t) => {
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    return t;
  };

  const unsichtbar = matFor('#000000');
  const kappe = (x, z, w, d, ry) => {
    K.box(x, 1.3, z, w - 0.02, 0.06, d - 0.02, unsichtbar, { ry }).visible = false;
  };
  const block = (x, y, z, w, h, d, ry, frei) => {
    const m = K.box(x, y, z, w, h, d, unsichtbar, { ry });
    m.visible = false;
    if (frei) m.userData.kletterfrei = true;
    if (y + h / 2 > 1.35 && y - h / 2 < 1.25) kappe(x, z, w, d, ry);
    return m;
  };
  const rolle = (x, y, z, r, h, frei) => {
    const m = K.cyl(x, y, z, r, r, h, unsichtbar, { solid: true, seg: 12 });
    m.visible = false;
    if (frei) m.userData.kletterfrei = true;
    if (y + h / 2 > 1.35 && y - h / 2 < 1.25) {
      const k = K.cyl(x, 1.3, z, r - 0.01, r - 0.01, 0.06, unsichtbar, { solid: true, seg: 12 });
      k.visible = false;
      if (frei) k.userData.kletterfrei = true;
    }
    return m;
  };
  const deko = (x, y, z, w, h, d, mat, ry) => K.box(x, y, z, w, h, d, mat, { solid: false, ry });
  const platz = (cx, cz, ry) => {
    const c = Math.cos(ry), s = Math.sin(ry);
    return (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
  };
  const lokaleUV = (m, skala) => {
    const p = m.geometry.attributes.position;
    const n = m.geometry.attributes.normal;
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, p.getZ(i) / skala, p.getY(i) / skala);
      else if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, p.getX(i) / skala, p.getY(i) / skala);
      else uv.setXY(i, p.getX(i) / skala, p.getZ(i) / skala);
    }
    return m;
  };
  const weltUV = (m, skala) => {
    m.updateMatrixWorld(true);
    const p = m.geometry.attributes.position;
    const n = m.geometry.attributes.normal;
    const uv = m.geometry.attributes.uv;
    const v = new THREE.Vector3();
    const nw = new THREE.Vector3();
    const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      nw.fromBufferAttribute(n, i).applyMatrix3(nm);
      if (Math.abs(nw.x) > 0.5) uv.setXY(i, v.z / skala, v.y / skala);
      else if (Math.abs(nw.z) > 0.5) uv.setXY(i, v.x / skala, v.y / skala);
      else uv.setXY(i, v.x / skala, v.z / skala);
    }
    return m;
  };
  const flach = (gruppe, x, y, z, ry, s) => {
    gruppe.position.set(x, y, z);
    gruppe.rotation.y = ry || 0;
    if (s) gruppe.scale.setScalar(s);
    gruppe.updateMatrixWorld(true);
    gruppe.traverse((o) => {
      if (o.isMesh) {
        const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
        if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
        K.group.add(new THREE.Mesh(g, o.material));
      }
    });
    const liste = [];
    const farben = [];
    const v = new THREE.Vector3();
    for (const [i, p] of (gruppe.userData.lichtPunkte || []).entries()) {
      liste.push(v.copy(p).applyMatrix4(gruppe.matrixWorld).clone());
      farben.push(gruppe.userData.lichtFarben[i]);
    }
    return { liste, farben };
  };
  const flaeche = (x, y, z, w, h, d, mat, zelle, ry) => {
    const z0 = zelle || 0.6;
    const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / z0)), Math.max(1, Math.round(h / z0)), Math.max(1, Math.round(d / z0)));
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    K.group.add(m);
    return m;
  };

  const kletterStopp = [];
  const stoppZone = (cx, cz, ry, lx0, lx1, lz0, lz1, y0, y1) => {
    const c = Math.cos(ry), s = Math.sin(ry);
    const mx = (lx0 + lx1) / 2, mz = (lz0 + lz1) / 2, hx = (lx1 - lx0) / 2, hz = (lz1 - lz0) / 2;
    const ox = cx + mx * c + mz * s, oz = cz - mx * s + mz * c;
    const ac = Math.abs(c), as = Math.abs(s);
    kletterStopp.push({
      intersectsBox: (b) => {
        if (b.max.y < y0 || b.min.y > y1) return false;
        const bx = (b.min.x + b.max.x) / 2 - ox, bz = (b.min.z + b.max.z) / 2 - oz;
        const ex = (b.max.x - b.min.x) / 2, ez = (b.max.z - b.min.z) / 2;
        const lx = bx * c - bz * s, lz = bx * s + bz * c;
        return Math.abs(lx) <= hx + ex * ac + ez * as && Math.abs(lz) <= hz + ex * as + ez * ac;
      },
    });
  };

  const LICHTER = [];
  const licht = (x, y, z, r, farbe, k) => {
    LICHTER.push({ x, y, z, r, r2: r * r, f: [farbe[0] * k, farbe[1] * k, farbe[2] * k], hell: (farbe[0] * 0.3 + farbe[1] * 0.6 + farbe[2] * 0.1) * k });
  };
  const glanzPos = [];
  const glanzFarbe = [];
  const glanzPunkt = (x, y, z, farbe) => {
    glanzPos.push(new THREE.Vector3(x, y, z));
    glanzFarbe.push(farbe);
  };

  const WAREN = {
    quader: { geo: new THREE.BoxGeometry(1, 1, 1) },
    zylinder: { geo: new THREE.CylinderGeometry(1, 1, 1, 8) },
    faden: { geo: new THREE.CylinderGeometry(1, 1, 1, 3, 1, true) },
    kugel: { geo: new THREE.SphereGeometry(1, 8, 6) },
    halbkugel: { geo: new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2) },
    kegel: { geo: new THREE.ConeGeometry(1, 1, 8) },
    ring: { geo: new THREE.TorusGeometry(1, 0.28, 4, 10) },
    birne: { geo: new THREE.OctahedronGeometry(1, 0), mat: new THREE.MeshBasicMaterial({ color: 0xffffff }) },
  };
  const STATISCH = new Set(['zylinder', 'kugel', 'ring', 'quader', 'kegel', 'faden', 'halbkugel']);
  const neueWare = (art, geo, mat, statisch) => {
    WAREN[art] = { geo, mat };
    if (statisch) STATISCH.add(art);
  };
  const ware = (art, x, y, z, sx, sy, sz, farbe, rx = 0, ry = 0, rz = 0) => {
    const w = WAREN[art];
    if (!w.liste) w.liste = [];
    w.liste.push([x, y, z, sx, sy, sz, rx, ry, rz, farbe]);
  };
  const statisch = (geo, x, y, z, sx, sy, sz, mat, rx = 0, ry = 0, rz = 0) => {
    const g = geo.clone();
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz, 'YXZ');
    m.scale.set(sx, sy, sz);
    K.group.add(m);
    return m;
  };
  const birne = (x, y, z, f, s) => {
    const k = s || 1;
    ware('birne', x, y, z, 0.045 * k, 0.065 * k, 0.045 * k, hex(f));
    glanzPunkt(x, y, z, f);
  };

  const AMB = opt.amb || [0.15, 0.18, 0.33];
  const F = [1, 1, 1];
  const LZ = 4;
  const schluessel = (ix, iz) => ix * 1000 + iz;
  const lichtGitter = new Map();
  const schattenGitter = new Map();
  let stand = '';
  const lichtAufbau = () => {
    lichtGitter.clear();
    schattenGitter.clear();
    stand = LICHTER.length + '|' + K.collisionMeshes.length;
    for (const L of LICHTER) {
      for (let ix = Math.floor((L.x - L.r) / LZ); ix <= Math.floor((L.x + L.r) / LZ); ix++) {
        for (let iz = Math.floor((L.z - L.r) / LZ); iz <= Math.floor((L.z + L.r) / LZ); iz++) {
          const k = schluessel(ix, iz);
          if (!lichtGitter.has(k)) lichtGitter.set(k, []);
          lichtGitter.get(k).push(L);
        }
      }
    }
    for (const m of K.collisionMeshes) {
      if (m.userData.grenze || m.userData.ohneSchatten) continue;
      const g = m.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox;
      const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z;
      if (sx > 12 || sz > 12) continue;
      let s;
      const yb = m.position.y + bb.min.y;
      if (g.type === 'CylinderGeometry') s = { rund: true, x: m.position.x, z: m.position.z, r: g.parameters.radiusBottom, yb };
      else {
        const lx = (bb.min.x + bb.max.x) / 2, lz = (bb.min.z + bb.max.z) / 2;
        const ry = m.rotation.y, c = Math.cos(ry), sn = Math.sin(ry);
        s = { rund: false, x: m.position.x + lx * c + lz * sn, z: m.position.z - lx * sn + lz * c, c, s: sn, hx: sx / 2, hz: sz / 2, r: Math.hypot(sx, sz) / 2, yb };
      }
      const R = s.r + 1.2;
      for (let ix = Math.floor((s.x - R) / LZ); ix <= Math.floor((s.x + R) / LZ); ix++) {
        for (let iz = Math.floor((s.z - R) / LZ); iz <= Math.floor((s.z + R) / LZ); iz++) {
          const k = schluessel(ix, iz);
          if (!schattenGitter.has(k)) schattenGitter.set(k, []);
          schattenGitter.get(k).push(s);
        }
      }
    }
  };
  const bake = (px, py, pz, nx, ny, nz, ao, fest) => {
    if (stand !== LICHTER.length + '|' + K.collisionMeshes.length) lichtAufbau();
    let r = 0, g = 0, b = 0, hell = 0;
    const k = schluessel(Math.floor(px / LZ), Math.floor(pz / LZ));
    const liste = lichtGitter.get(k);
    if (liste) {
      for (const L of liste) {
        const dx = L.x - px, dy = L.y - py, dz = L.z - pz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= L.r2) continue;
        const d = Math.sqrt(d2) || 1e-4;
        const w = (1 - d2 / L.r2) * (1 - d2 / L.r2);
        const lam = fest ? 0.8 : Math.max(0, (dx * nx + dy * ny + dz * nz) / d) * 0.65 + 0.35;
        r += L.f[0] * w * lam;
        g += L.f[1] * w * lam;
        b += L.f[2] * w * lam;
        hell += L.hell * w * lam;
      }
    }
    const himmel = (0.8 + 0.2 * ny) * Math.max(0.3, 1 - hell);
    const A = opt.ambBei ? opt.ambBei(px, py, pz) : AMB;
    r += A[0] * himmel;
    g += A[1] * himmel;
    b += A[2] * himmel;
    let dunkel = 1;
    if (ao) {
      const schatten = schattenGitter.get(k);
      if (schatten) {
        let dmin = 9;
        for (const s of schatten) {
          if (Math.abs(py - s.yb) > 0.4) continue;
          let d;
          if (s.rund) d = Math.hypot(px - s.x, pz - s.z) - s.r;
          else {
            const dx = px - s.x, dz = pz - s.z;
            const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
            d = Math.hypot(Math.max(0, Math.abs(lx) - s.hx), Math.max(0, Math.abs(lz) - s.hz));
          }
          if (d < dmin) dmin = d;
        }
        if (dmin < 1.1) { const t = Math.max(0, dmin) / 1.1; dunkel = 0.52 + 0.48 * t * t * (3 - 2 * t); }
      }
    } else if (!fest && ny < 0.6) {
      const boden = opt.bodenBei ? opt.bodenBei(px, py, pz) : 0;
      const h = py - boden;
      if (h >= -0.05 && h < 0.5) dunkel = 0.7 + 0.6 * Math.max(0, h);
    }
    F[0] = Math.min(1.9, r * dunkel);
    F[1] = Math.min(1.6, g * dunkel);
    F[2] = Math.min(1.5, b * dunkel);
    return F;
  };
  const lin = (c) => Math.pow(c / 255, 2.2);
  const srgb = (v) => Math.round(Math.min(1, Math.pow(Math.max(0, v), 1 / 2.2)) * 255);
  const hc = (albedo, x, y, z, ry) => {
    const nx = Math.sin(ry), nz = Math.cos(ry);
    bake(x - nx * 0.3, y, z - nz * 0.3, nx, 0, nz, false, false);
    const r = parseInt(albedo.slice(1, 3), 16), g = parseInt(albedo.slice(3, 5), 16), b = parseInt(albedo.slice(5, 7), 16);
    return '#' + [r, g, b].map((c, k) => Math.min(255, Math.round(srgb(lin(c) * F[k] * 0.45) / 0.711)).toString(16).padStart(2, '0')).join('');
  };
  const HIDE = [];
  const spot = (x, z, ry, albedos, q, cy) => {
    const s = { x, z, ry, colors: albedos.map((a) => hc(a, x, (cy || 0) + 0.8, z, ry)), q };
    if (cy) s.cy = cy;
    HIDE.push(s);
  };

  const abschluss = (cfg) => {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eu = new THREE.Euler();
    const v3 = new THREE.Vector3();
    const sk = new THREE.Vector3();
    const farbe = new THREE.Color();
    const basisCache = new Map();
    const basicFor = (col) => {
      if (!basisCache.has(col)) basisCache.set(col, new THREE.MeshBasicMaterial({ color: col }));
      return basisCache.get(col);
    };
    const mitIndex = (g) => {
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
      return g;
    };
    for (const art of Object.keys(WAREN)) {
      const { geo, liste } = WAREN[art];
      if (!liste || !liste.length) continue;
      const mat = WAREN[art].mat || new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
      if (STATISCH.has(art)) {
        for (const [x, y, z, sx, sy, sz, rx, ry, rz, f] of liste) {
          const m = new THREE.Mesh(mitIndex(geo), WAREN[art].mat && WAREN[art].mat.map ? WAREN[art].mat : WAREN[art].mat && WAREN[art].mat.isMeshBasicMaterial ? basicFor(f) : matFor(f, 0.5));
          m.position.set(x, y, z);
          m.rotation.set(rx, ry, rz, 'YXZ');
          m.scale.set(sx, sy, sz);
          m.userData.art = art;
          K.group.add(m);
        }
        continue;
      }
      const im = new THREE.InstancedMesh(geo, mat, liste.length);
      liste.forEach(([x, y, z, sx, sy, sz, rx, ry, rz, f], i) => {
        eu.set(rx, ry, rz, 'YXZ');
        q.setFromEuler(eu);
        m4.compose(v3.set(x, y, z), q, sk.set(sx, sy, sz));
        im.setMatrixAt(i, m4);
        im.setColorAt(i, farbe.set(f));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      im.userData.art = art;
      K.group.add(im);
    }
    let glanz = null;
    if (glanzPos.length) {
      glanz = leuchtpunkte(glanzPos, glanzFarbe, cfg.glanzGroesse || 0.42, 1.0);
      glanz.frustumCulled = false;
      K.group.add(glanz);
    }

    const kanonMat = new Map();
    const kanon = (m) => {
      const leucht = m.emissive ? Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * m.emissiveIntensity : 0;
      if (leucht > 0.3) {
        const c = m.color.clone().add(m.emissive.clone().multiplyScalar(m.emissiveIntensity));
        c.setRGB(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b));
        return basicFor('#' + c.getHexString());
      }
      const r = m.roughness < 0.7 ? 0.5 : 0.9;
      const me = m.metalness > 0.15 ? 0.3 : 0;
      const key = m.color.getHex() + '|' + r + '|' + me + '|' + m.side;
      if (!kanonMat.has(key)) kanonMat.set(key, K.mat({ color: m.color.clone(), roughness: r, metalness: me, side: m.side }));
      return kanonMat.get(key);
    };
    for (const o of K.group.children) {
      if (!o.isMesh || o.isInstancedMesh || !o.visible || Array.isArray(o.material)) continue;
      const m = o.material;
      if (!m.isMeshStandardMaterial || m.map || m.emissiveMap || m.alphaTest || m.transparent || m.vertexColors) continue;
      if (m.flatShading) {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        g.computeVertexNormals();
        g.setIndex([...Array(g.attributes.position.count).keys()]);
        o.geometry = g;
      }
      o.material = kanon(m);
    }

    const level = K.finish(Object.assign({ farbenBuendeln: true }, cfg, { hideSpots: (cfg.hideSpots || []).concat(HIDE) }));

    const vcKlon = new Map();
    const vcMat = (m) => {
      if (m.vertexColors) return m;
      let k = vcKlon.get(m);
      if (!k) {
        k = m.clone();
        k.vertexColors = true;
        vcKlon.set(m, k);
      }
      return k;
    };
    const pos = new THREE.Vector3();
    const nor = new THREE.Vector3();
    const nm = new THREE.Matrix3();
    const backeMesh = (o) => {
      let g = o.geometry;
      const p = g.attributes.position, n = g.attributes.normal;
      if (!p || !n) return;
      if (g.userData.gebacken) {
        g = g.clone();
        o.geometry = g;
      }
      g.userData.gebacken = true;
      let col = g.attributes.color;
      if (!col || col.itemSize !== 3) {
        col = new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3);
        g.setAttribute('color', col);
      }
      o.updateMatrixWorld(true);
      nm.getNormalMatrix(o.matrixWorld);
      const boden = o.userData.boden;
      for (let i = 0; i < p.count; i++) {
        pos.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        nor.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
        bake(pos.x, pos.y, pos.z, nor.x, nor.y, nor.z, !!boden && nor.y > 0.7, false);
        col.setXYZ(i, col.getX(i) * F[0], col.getY(i) * F[1], col.getZ(i) * F[2]);
      }
      col.needsUpdate = true;
      o.material = Array.isArray(o.material) ? o.material.map(vcMat) : vcMat(o.material);
    };
    const ohneLicht = (m) => !m || m.isMeshBasicMaterial || m.isPointsMaterial || m.isLineBasicMaterial;
    for (const o of level.group.children) {
      if (o.userData.nichtBacken) continue;
      if (o.isInstancedMesh) {
        if (ohneLicht(o.material)) continue;
        const e = o.instanceMatrix.array;
        for (let i = 0; i < o.count; i++) {
          bake(e[i * 16 + 12], e[i * 16 + 13], e[i * 16 + 14], 0, 1, 0, false, true);
          o.getColorAt(i, farbe);
          farbe.r *= F[0];
          farbe.g *= F[1];
          farbe.b *= F[2];
          o.setColorAt(i, farbe);
        }
        o.instanceColor.needsUpdate = true;
      } else if (o.isMesh) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        if (mats.some(ohneLicht)) continue;
        backeMesh(o);
      }
    }
    const ohneProbe = new Set(cfg.ohneProbe || ['birne', 'faden', 'ring']);
    level.probeMeshes = level.probeMeshes.filter((m) => !ohneProbe.has(m.userData.art) && !m.userData.keinProbe);
    instanzenVerschmelzen(level.group);
    level.kletterStopp = kletterStopp;
    level.kletterKante = true;

    const lichtAus = [1, 1, 1];
    const eckeP = new THREE.Vector3();
    const eckeN = new THREE.Vector3();
    const dreieck = new THREE.Triangle();
    const ecken = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const gewicht = new THREE.Vector3();
    const nmEcke = new THREE.Matrix3();
    level.lichtBei = (p, n, h) => {
      const o = h && h.object;
      const g = o && o.geometry;
      if (o && h.face && !o.isInstancedMesh && !o.userData.albedoBei && g && g.attributes.position && g.attributes.normal) {
        nmEcke.getNormalMatrix(o.matrixWorld);
        lichtAus[0] = lichtAus[1] = lichtAus[2] = 0;
        const idx = [h.face.a, h.face.b, h.face.c];
        for (let e = 0; e < 3; e++) ecken[e].fromBufferAttribute(g.attributes.position, idx[e]).applyMatrix4(o.matrixWorld);
        dreieck.set(ecken[0], ecken[1], ecken[2]);
        dreieck.getBarycoord(p, gewicht);
        const w = [gewicht.x, gewicht.y, gewicht.z];
        const boden = !!o.userData.boden;
        for (let e = 0; e < 3; e++) {
          eckeP.copy(ecken[e]);
          eckeN.fromBufferAttribute(g.attributes.normal, idx[e]).applyMatrix3(nmEcke).normalize();
          bake(eckeP.x, eckeP.y, eckeP.z, eckeN.x, eckeN.y, eckeN.z, boden && eckeN.y > 0.7, false);
          for (let k = 0; k < 3; k++) lichtAus[k] += F[k] * w[e];
        }
        return lichtAus;
      }
      bake(p.x, p.y, p.z, n.x, n.y, n.z, n.y > 0.7, false);
      lichtAus[0] = F[0];
      lichtAus[1] = F[1];
      lichtAus[2] = F[2];
      return lichtAus;
    };
    let zeit = 0;
    level.tick = (dt) => {
      zeit += dt;
      if (glanz) glanz.userData.takt(zeit);
      if (cfg.tick) cfg.tick(dt, zeit);
    };
    return level;
  };

  return {
    hex, matFor, texMat, glatt, unsichtbar, block, rolle, deko, platz, lokaleUV, weltUV, flach, flaeche,
    kletterStopp, stoppZone, licht, glanzPunkt, WAREN, neueWare, ware, statisch, birne,
    bake, F, lin, srgb, hc, spot, HIDE, lichtAufbau, abschluss,
  };
}
