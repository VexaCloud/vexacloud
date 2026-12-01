import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, rnd, instanzenVerschmelzen } from './mapkit.js';
import { baueTannenbaum, baueSchneemann, baueKranz, baueSchneefall, leuchtpunkte } from './winter.js';

export function buildMarketMap() {
  const K = createKit();
  const XW = 21;
  const ZN = -16;
  const ZS = 12.3;
  const STEG = { x0: 6.5, x1: 9.0, z0: 11.6, z1: 19.5 };
  const CX = 0;
  const CZ = -1;

  const rr = (c, x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };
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
  const WARM = [1.0, 0.64, 0.26];
  const FEUER = [1.2, 0.55, 0.14];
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
    zylinder: { geo: new THREE.CylinderGeometry(1, 1, 1, 6) },
    faden: { geo: new THREE.CylinderGeometry(1, 1, 1, 3, 1, true) },
    kugel: { geo: new THREE.SphereGeometry(1, 6, 4) },
    halbkugel: { geo: new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2) },
    kegel: { geo: new THREE.ConeGeometry(1, 1, 8) },
    ring: { geo: new THREE.TorusGeometry(1, 0.28, 3, 8) },
    nadel: { geo: new THREE.OctahedronGeometry(1, 0), mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }) },
    birne: { geo: new THREE.OctahedronGeometry(1, 0), mat: new THREE.MeshBasicMaterial({ color: 0xffffff }) },
    zapfen: { geo: new THREE.ConeGeometry(1, 1, 5, 1, true), mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, emissive: 0x9fc4ff, emissiveIntensity: 0.16 }) },
    tanne: { geo: new THREE.ConeGeometry(1, 1, 7), mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }) },
    tanneOffen: { geo: new THREE.ConeGeometry(1, 1, 7, 1, true) },
    fels: { geo: new THREE.IcosahedronGeometry(1, 0), mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }) },
  };
  const herzForm = new THREE.Shape();
  herzForm.moveTo(0, -0.5);
  herzForm.bezierCurveTo(-0.15, -0.3, -0.5, -0.1, -0.5, 0.18);
  herzForm.bezierCurveTo(-0.5, 0.42, -0.25, 0.52, 0, 0.3);
  herzForm.bezierCurveTo(0.25, 0.52, 0.5, 0.42, 0.5, 0.18);
  herzForm.bezierCurveTo(0.5, -0.1, 0.15, -0.3, 0, -0.5);
  const herzGeo = new THREE.ExtrudeGeometry(herzForm, { depth: 0.12, bevelEnabled: false, curveSegments: 6 });
  herzGeo.translate(0, 0, -0.06);
  WAREN.herz = { geo: herzGeo };
  const prismaForm = new THREE.Shape();
  prismaForm.moveTo(-0.5, 0);
  prismaForm.lineTo(0.5, 0);
  prismaForm.lineTo(0, 0.6);
  prismaForm.closePath();
  const prismaGeo = new THREE.ExtrudeGeometry(prismaForm, { depth: 1, bevelEnabled: false });
  prismaGeo.translate(0, 0, -0.5);
  WAREN.prisma = { geo: prismaGeo };
  const sternForm = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.42 : 1;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i) sternForm.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else sternForm.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  sternForm.closePath();
  const sternGeo = new THREE.ExtrudeGeometry(sternForm, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 1 });
  sternGeo.center();
  WAREN.stern = { geo: sternGeo, mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0xffb830, emissiveIntensity: 0.55 }) };
  const mannKopf = new THREE.Shape();
  mannKopf.absarc(0, 0.72, 0.2, 0, Math.PI * 2, false);
  const mannKoerper = new THREE.Shape();
  mannKoerper.moveTo(-0.14, 0.56);
  mannKoerper.lineTo(-0.42, 0.5);
  mannKoerper.quadraticCurveTo(-0.52, 0.42, -0.42, 0.34);
  mannKoerper.lineTo(-0.18, 0.3);
  mannKoerper.lineTo(-0.3, -0.36);
  mannKoerper.quadraticCurveTo(-0.26, -0.48, -0.12, -0.42);
  mannKoerper.lineTo(0, -0.06);
  mannKoerper.lineTo(0.12, -0.42);
  mannKoerper.quadraticCurveTo(0.26, -0.48, 0.3, -0.36);
  mannKoerper.lineTo(0.18, 0.3);
  mannKoerper.lineTo(0.42, 0.34);
  mannKoerper.quadraticCurveTo(0.52, 0.42, 0.42, 0.5);
  mannKoerper.lineTo(0.14, 0.56);
  mannKoerper.closePath();
  const mannGeo = new THREE.ExtrudeGeometry([mannKopf, mannKoerper], { depth: 0.1, bevelEnabled: false, curveSegments: 8 });
  mannGeo.translate(0, 0, -0.05);
  WAREN.mann = { geo: mannGeo };
  WAREN.glocke = {
    geo: new THREE.LatheGeometry([
      new THREE.Vector2(0, 0.62), new THREE.Vector2(0.12, 0.6), new THREE.Vector2(0.2, 0.5), new THREE.Vector2(0.24, 0.3),
      new THREE.Vector2(0.3, 0.12), new THREE.Vector2(0.42, 0.02), new THREE.Vector2(0.4, 0), new THREE.Vector2(0, 0),
    ], 12),
    mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.2, emissive: 0x3a2800, emissiveIntensity: 0.6 }),
  };
  const zuckerTex = glatt(K.canvasTex(64, 16, (c) => {
    c.fillStyle = '#f7f3ee';
    c.fillRect(0, 0, 64, 16);
    c.fillStyle = '#d42a2a';
    for (let i = -1; i < 5; i++) {
      c.beginPath();
      c.moveTo(i * 16, 16);
      c.lineTo(i * 16 + 7, 16);
      c.lineTo(i * 16 + 15, 0);
      c.lineTo(i * 16 + 8, 0);
      c.closePath();
      c.fill();
    }
  }, 3, 1));
  const stangeKurve = new THREE.CurvePath();
  stangeKurve.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.8, 0)));
  stangeKurve.add(new THREE.CubicBezierCurve3(new THREE.Vector3(0, 0.8, 0), new THREE.Vector3(0, 1.05, 0), new THREE.Vector3(0.28, 1.05, 0), new THREE.Vector3(0.28, 0.85, 0)));
  WAREN.stange = { geo: new THREE.TubeGeometry(stangeKurve, 10, 0.05, 5, false), mat: new THREE.MeshStandardMaterial({ map: zuckerTex, roughness: 0.4 }) };
  WAREN.tanneOffen.mat = WAREN.tanne.mat;
  for (const art of Object.keys(WAREN)) {
    WAREN[art].liste = [];
    if (!WAREN[art].mat) WAREN[art].mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  }
  const ware = (art, x, y, z, sx, sy, sz, farbe, rx = 0, ry = 0, rz = 0) => {
    WAREN[art].liste.push([x, y, z, sx, sy, sz, rx, ry, rz, farbe]);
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
  const WARME_KETTE = [0xffd89a, 0xffe9c0, 0xffc56a, 0xffd89a, 0xff8a5c];
  const birne = (x, y, z, f, s) => {
    const k = s || 1;
    ware('birne', x, y, z, 0.045 * k, 0.065 * k, 0.045 * k, hex(f));
    glanzPunkt(x, y, z, f);
  };

  const schneeTex = glatt(K.canvasTex(256, 256, (c) => {
    c.fillStyle = '#eef2f8';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) {
      const x = rnd() * 256, y = rnd() * 256, r = 18 + rnd() * 40, dunkel = rnd() > 0.5;
      for (const [dx, dy] of [[0, 0], [-256, 0], [256, 0], [0, -256], [0, 256]]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, dunkel ? 'rgba(204,214,232,0.55)' : 'rgba(255,255,255,0.65)');
        g.addColorStop(1, 'rgba(238,242,248,0)');
        c.fillStyle = g;
        c.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
      }
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(186,202,228,0.6)';
      c.fillRect(rnd() * 256, rnd() * 256, 1, 1);
    }
  }));
  const steinTex = glatt(K.canvasTex(256, 256, (c) => {
    c.fillStyle = '#4f4841';
    c.fillRect(0, 0, 256, 256);
    const reihen = 12;
    const hoch = 256 / reihen;
    for (let r = 0; r < reihen; r++) {
      let x = r % 2 ? -9 : -2;
      while (x < 256) {
        const w = 17 + rnd() * 10;
        const g = 0.8 + rnd() * 0.35;
        for (const dx of [-256, 0, 256]) {
          c.fillStyle = 'rgb(' + ((134 * g) | 0) + ',' + ((123 * g) | 0) + ',' + ((110 * g) | 0) + ')';
          rr(c, x + dx + 1.5, r * hoch + 1.5, w - 3, hoch - 3, 5);
          c.fill();
          c.fillStyle = 'rgba(255,240,220,0.13)';
          c.fillRect(x + dx + 4, r * hoch + 3, w - 8, 2);
          c.fillStyle = 'rgba(0,0,0,0.13)';
          c.fillRect(x + dx + 3, r * hoch + hoch - 5, w - 6, 2);
        }
        x += w;
      }
    }
    for (let i = 0; i < 11; i++) {
      const x = rnd() * 256, y = rnd() * 256, r = 12 + rnd() * 22;
      for (const [dx, dy] of [[0, 0], [-256, 0], [256, 0], [0, -256], [0, 256]]) {
        const g = c.createRadialGradient(x + dx, y + dy, r * 0.2, x + dx, y + dy, r);
        g.addColorStop(0, 'rgba(240,244,250,0.92)');
        g.addColorStop(0.6, 'rgba(234,239,247,0.6)');
        g.addColorStop(1, 'rgba(234,239,247,0)');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x + dx, y + dy, r, r * (0.5 + rnd() * 0.4), rnd() * 3, 0, 7);
        c.fill();
      }
    }
  }));
  const balkenTex = glatt(K.canvasTex(256, 256, (c) => {
    for (let i = 0; i < 8; i++) {
      const y = i * 32;
      const g = 0.84 + rnd() * 0.22;
      const f = (k) => 'rgb(' + ((126 * g * k) | 0) + ',' + ((80 * g * k) | 0) + ',' + ((46 * g * k) | 0) + ')';
      const grad = c.createLinearGradient(0, y, 0, y + 32);
      grad.addColorStop(0, f(0.7));
      grad.addColorStop(0.25, f(1.08));
      grad.addColorStop(0.6, f(1.0));
      grad.addColorStop(1, f(0.6));
      c.fillStyle = grad;
      c.fillRect(0, y, 256, 32);
      c.fillStyle = 'rgba(40,22,10,0.28)';
      for (let k = 0; k < 14; k++) c.fillRect(rnd() * 256, y + 6 + rnd() * 20, 20 + rnd() * 50, 1);
      c.fillStyle = 'rgba(40,22,10,0.35)';
      for (let k = 0; k < 2; k++) {
        c.beginPath();
        c.ellipse(rnd() * 256, y + 10 + rnd() * 12, 4, 2.5, 0, 0, 7);
        c.fill();
      }
      c.fillStyle = '#d8c6a2';
      c.fillRect(0, y + 29, 256, 3);
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(0, y + 28, 256, 1);
    }
  }));
  const brettTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 6; i++) {
      const g = 0.85 + rnd() * 0.2;
      c.fillStyle = 'rgb(' + ((124 * g) | 0) + ',' + ((82 * g) | 0) + ',' + ((50 * g) | 0) + ')';
      c.fillRect(i * 21.33, 0, 21.33, 128);
      c.fillStyle = 'rgba(40,22,10,0.22)';
      for (let k = 0; k < 8; k++) c.fillRect(i * 21.33 + 3 + rnd() * 15, rnd() * 128, 1, 10 + rnd() * 30);
      c.fillStyle = '#3a2414';
      c.fillRect(i * 21.33, 0, 2, 128);
    }
  }));
  const steinwandTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#3f4148';
    c.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 6; r++) {
      let x = (r % 2) * -10;
      while (x < 128) {
        const w = 18 + rnd() * 16;
        const g = 0.85 + rnd() * 0.3;
        c.fillStyle = 'rgb(' + ((112 * g) | 0) + ',' + ((114 * g) | 0) + ',' + ((122 * g) | 0) + ')';
        rr(c, x + 1.5, r * 21.3 + 1.5, w - 3, 18, 6);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.1)';
        c.fillRect(x + 4, r * 21.3 + 3, w - 8, 2);
        x += w;
      }
    }
  }));
  const holzTex = glatt(K.canvasTex(64, 64, (c) => {
    for (let i = 0; i < 4; i++) {
      const g = 0.86 + rnd() * 0.14;
      c.fillStyle = 'rgb(' + ((150 * g) | 0) + ',' + ((100 * g) | 0) + ',' + ((64 * g) | 0) + ')';
      c.fillRect(i * 16, 0, 16, 64);
      c.fillStyle = 'rgba(0,0,0,0.1)';
      for (let k = 0; k < 6; k++) c.fillRect(i * 16 + 2 + rnd() * 11, rnd() * 64, 1, 6 + rnd() * 14);
      c.fillStyle = '#5a3a24';
      c.fillRect(i * 16, 0, 1, 64);
    }
  }));
  const wasserTex = glatt(K.canvasTex(256, 256, (c) => {
    c.fillStyle = '#1b2f55';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {
      const y = rnd() * 256, x = rnd() * 256, l = 30 + rnd() * 80;
      c.strokeStyle = rnd() > 0.35 ? 'rgba(120,152,205,0.16)' : 'rgba(8,16,34,0.3)';
      c.lineWidth = 1 + rnd() * 1.5;
      c.beginPath();
      for (const dx of [-256, 0, 256]) {
        c.moveTo(x + dx, y);
        c.quadraticCurveTo(x + dx + l / 2, y + (rnd() - 0.5) * 6, x + dx + l, y);
      }
      c.stroke();
    }
  }));
  const himmelTex = K.canvasTex(1024, 320, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 320);
    g.addColorStop(0, '#04071a');
    g.addColorStop(0.48, '#0a1030');
    g.addColorStop(0.76, '#1a2552');
    g.addColorStop(0.855, '#22306a');
    g.addColorStop(0.97, '#10183a');
    g.addColorStop(1, '#0d1434');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 320);
    for (let i = 0; i < 520; i++) {
      const x = rnd() * 1024, y = Math.pow(rnd(), 1.4) * 235, h = rnd();
      c.fillStyle = h > 0.9 ? '#fff4c8' : h > 0.55 ? '#e4ecff' : 'rgba(210,222,255,0.55)';
      const s = h > 0.95 ? 2 : 1;
      c.fillRect(x | 0, y | 0, s, s);
    }
    for (let i = 0; i < 14; i++) {
      const x = rnd() * 1024, y = rnd() * 200;
      const gl = c.createRadialGradient(x, y, 0, x, y, 6);
      gl.addColorStop(0, 'rgba(255,250,230,0.95)');
      gl.addColorStop(1, 'rgba(255,250,230,0)');
      c.fillStyle = gl;
      c.fillRect(x - 6, y - 6, 12, 12);
    }
    const mx = 205, my = 150;
    const halo = c.createRadialGradient(mx, my, 10, mx, my, 70);
    halo.addColorStop(0, 'rgba(220,230,255,0.35)');
    halo.addColorStop(1, 'rgba(220,230,255,0)');
    c.fillStyle = halo;
    c.fillRect(mx - 70, my - 70, 140, 140);
    c.fillStyle = '#f4f1e2';
    c.beginPath();
    c.arc(mx, my, 13, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(190,190,176,0.45)';
    for (const [dx, dy, r] of [[-4, -3, 3], [4, 2, 2.2], [-1, 5, 1.8]]) {
      c.beginPath();
      c.arc(mx + dx, my + dy, r, 0, 7);
      c.fill();
    }
  });
  himmelTex.magFilter = THREE.LinearFilter;
  himmelTex.minFilter = THREE.LinearFilter;
  const fensterTex = glatt(K.canvasTex(64, 80, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 80);
    g.addColorStop(0, '#ffd68a');
    g.addColorStop(1, '#ff9a3c');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 80);
    c.fillStyle = '#9a2228';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(20, 0);
    c.quadraticCurveTo(8, 34, 14, 80);
    c.lineTo(0, 80);
    c.fill();
    c.beginPath();
    c.moveTo(64, 0);
    c.lineTo(44, 0);
    c.quadraticCurveTo(56, 34, 50, 80);
    c.lineTo(64, 80);
    c.fill();
    c.fillStyle = '#2a1a0c';
    c.fillRect(30, 0, 4, 80);
    c.fillRect(0, 34, 64, 4);
  }));
  const holzMat = texMat(holzTex, { roughness: 0.9 });
  const balkenMat = texMat(balkenTex, { roughness: 0.92 });
  const brettMat = texMat(brettTex, { roughness: 0.9 });
  const steinwandMat = texMat(steinwandTex, { roughness: 0.95 });
  const holzDunkelMat = matFor('#5e3b25', 0.9);
  const thekeMat = matFor('#a8784c', 0.8);
  const schneeMat = matFor('#f2f6fc', 0.95);
  const goldMat = matFor('#e8b942', 0.35, { metalness: 0.3 });
  const eisenMat = matFor('#23302a', 0.5);
  const lichtWarm = new THREE.MeshStandardMaterial({ color: 0x3a2412, emissive: 0xffa84a, emissiveIntensity: 0.6, roughness: 1 });
  const glasMat = new THREE.MeshStandardMaterial({ color: 0x1a0f06, emissive: 0xffffff, emissiveMap: fensterTex, emissiveIntensity: 1.0, roughness: 0.6 });
  const lampenGlas = new THREE.MeshBasicMaterial({ color: 0xffd98a });

  const SCHILDER = ["PEGGY'S CRÊPES", 'GINGERBREAD', 'ORNAMENTS', 'CANDLES', 'WOODEN TOYS', 'SWEETS', 'ROASTED NUTS', 'HOT COCOA', "SANTA'S WORKSHOP", 'CHRISTMAS MARKET'];
  const SCHILD_ZEILEN = Math.ceil(SCHILDER.length / 2);
  const EXTRA_Y = SCHILD_ZEILEN * 96;
  const ATLAS_H = EXTRA_Y + 160;
  const schildTex = K.canvasTex(1024, ATLAS_H, (c) => {
    c.clearRect(0, 0, 1024, ATLAS_H);
    SCHILDER.forEach((t, i) => {
      const x = (i % 2) * 512, y = Math.floor(i / 2) * 96;
      const peggy = i === 0, rot = i >= 8;
      c.fillStyle = peggy ? '#8a2f4a' : rot ? '#6b1f24' : '#4a2e1c';
      rr(c, x + 6, y + 6, 500, 84, 16);
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = peggy ? '#f6c9d6' : rot ? '#f2c14e' : '#c89a5a';
      rr(c, x + 13, y + 13, 486, 70, 10);
      c.stroke();
      c.fillStyle = peggy ? '#fff2f6' : '#f6e7c8';
      const maxB = peggy ? 380 : 450;
      c.font = 'bold 46px Georgia, "Times New Roman", serif';
      const breite = c.measureText(t).width;
      if (breite > maxB) c.font = 'bold ' + Math.floor((46 * maxB) / breite) + 'px Georgia, "Times New Roman", serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t, x + 256, y + 50);
      if (peggy) {
        c.fillStyle = '#f6c9d6';
        for (const hx of [x + 40, x + 472]) {
          c.beginPath();
          c.moveTo(hx, y + 60);
          c.bezierCurveTo(hx - 14, y + 48, hx - 10, y + 34, hx, y + 41);
          c.bezierCurveTo(hx + 10, y + 34, hx + 14, y + 48, hx, y + 60);
          c.fill();
        }
      }
    });
    c.save();
    c.translate(0, EXTRA_Y);
    c.fillStyle = '#6b4a30';
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = '#23302a';
    c.fillRect(8, 8, 240, 112);
    c.fillStyle = '#f2f0e6';
    c.font = 'bold 22px Georgia, serif';
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillText('HOT COCOA', 22, 40);
    c.fillText('MARSHMALLOWS', 22, 72);
    c.fillText('COOKIES', 22, 104);
    c.textAlign = 'right';
    c.fillStyle = '#f2c14e';
    c.fillText('2.50', 234, 40);
    c.fillText('0.50', 234, 72);
    c.fillText('1.00', 234, 104);
    c.restore();
    for (let k = 0; k < 2; k++) {
      c.save();
      c.translate(256 + k * 128, EXTRA_Y);
      c.fillStyle = '#6b4a30';
      c.fillRect(0, 0, 128, 160);
      c.fillStyle = '#1f2a24';
      c.fillRect(8, 8, 112, 144);
      c.fillStyle = '#f4f0e4';
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.font = 'bold 19px Georgia, serif';
      c.fillText(k ? 'SWEET' : 'HOT', 64, 38);
      c.fillText(k ? 'CRÊPES' : 'COCOA', 64, 62);
      c.fillStyle = '#f2c14e';
      c.font = 'bold 24px Georgia, serif';
      c.fillText(k ? '3.50' : '2.50', 64, 136);
      c.strokeStyle = k ? '#f6c9d6' : '#e8e0d0';
      c.lineWidth = 3;
      c.beginPath();
      if (k) {
        c.moveTo(44, 80);
        c.lineTo(84, 80);
        c.lineTo(64, 112);
        c.closePath();
        c.moveTo(48, 86);
        c.quadraticCurveTo(64, 94, 80, 86);
      } else {
        c.rect(50, 80, 26, 28);
        c.moveTo(76, 86);
        c.arc(80, 94, 8, -1.2, 1.2);
      }
      c.stroke();
      c.restore();
    }
    c.save();
    c.translate(512, EXTRA_Y);
    c.fillStyle = '#f2d08a';
    c.beginPath();
    c.arc(32, 32, 30, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(176,112,48,0.55)';
    for (let i = 0; i < 18; i++) {
      const a2 = rnd() * 6.28, d2 = rnd() * 24;
      c.beginPath();
      c.arc(32 + Math.cos(a2) * d2, 32 + Math.sin(a2) * d2, 1.5 + rnd() * 2, 0, 7);
      c.fill();
    }
    c.strokeStyle = '#5a2e14';
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      c.moveTo(10, 14 + i * 7);
      c.lineTo(54, 20 + i * 7);
    }
    c.stroke();
    for (const [bx, by] of [[22, 30], [38, 24], [34, 42]]) {
      c.fillStyle = '#d62b3a';
      c.beginPath();
      c.arc(bx, by, 5, 0, 7);
      c.fill();
      c.fillStyle = '#fbe3e6';
      c.beginPath();
      c.arc(bx, by, 2, 0, 7);
      c.fill();
    }
    c.restore();
  });
  glatt(schildTex);
  schildTex.wrapS = schildTex.wrapT = THREE.ClampToEdgeWrapping;
  const schildMat = texMat(schildTex, { emissive: 0xffffff, emissiveMap: schildTex, emissiveIntensity: 0.3, alphaTest: 0.5 });
  const atlasUV = (g, x0, y0, w, h) => {
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (x0 + uv.getX(k) * w) / 1024, 1 - (y0 + (1 - uv.getY(k)) * h) / ATLAS_H);
    return g;
  };
  const schildPlane = (x, y, z, w, h, ry, i) => {
    const m = new THREE.Mesh(atlasUV(new THREE.PlaneGeometry(w, h), (i % 2) * 512, Math.floor(i / 2) * 96, 512, 96), schildMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    K.group.add(m);
    return m;
  };
  const lebkuchenTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#a0612f';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < 90; i++) c.fillRect(rnd() * 128, rnd() * 128, 2, 2);
    c.fillStyle = 'rgba(255,220,170,0.12)';
    for (let i = 0; i < 50; i++) c.fillRect(rnd() * 128, rnd() * 128, 2, 1);
    c.strokeStyle = '#fbf7ef';
    c.lineWidth = 4;
    c.beginPath();
    for (let x = 0; x < 128; x += 16) {
      c.moveTo(x, 6);
      c.quadraticCurveTo(x + 8, 18, x + 16, 6);
    }
    c.stroke();
    c.fillStyle = '#fbf7ef';
    for (let x = 8; x < 128; x += 16) {
      c.beginPath();
      c.arc(x, 20, 2.5, 0, 7);
      c.fill();
    }
  }, 2, 2));
  const zuckergussTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#f7f3ee';
    c.fillRect(0, 0, 128, 128);
    const f = ['#e84393', '#2e9e57', '#f2c14e', '#6c9bd6', '#d62b2b'];
    for (let i = 0; i < 26; i++) {
      c.fillStyle = f[i % f.length];
      c.beginPath();
      c.arc(rnd() * 128, rnd() * 128, 3 + rnd() * 2, 0, 7);
      c.fill();
    }
  }, 2, 2));
  const stoffTex = K.canvasTex(192, 128, (c) => {
    c.clearRect(0, 0, 192, 128);
    for (const [y0, farbe] of [[0, '#c9302c'], [32, '#2e7d3c']]) {
      for (let i = 0; i < 12; i++) {
        c.fillStyle = i % 2 ? '#f7f3ee' : farbe;
        c.fillRect(i * 16, y0, 16, 32);
      }
    }
    for (const [y0, farbe] of [[64, '#c9302c'], [96, '#2e7d3c']]) {
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i % 2 ? '#f7f3ee' : farbe;
        c.fillRect(i * 32, y0, 32, 17);
        c.beginPath();
        c.arc(i * 32 + 16, y0 + 16, 16, 0, Math.PI);
        c.fill();
      }
    }
  });
  stoffTex.wrapT = THREE.ClampToEdgeWrapping;
  const stoffMat = K.mat({ map: stoffTex, roughness: 0.8, alphaTest: 0.5, side: THREE.DoubleSide });
  const markisenMat = stoffMat;
  const behangMat = stoffMat;
  const band = (v, zeile) => 1 - (zeile * 32 + 0.5 + (1 - v) * 31) / 128;
  const markiseUV = (g, art) => {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.999, band(uv.getY(i), art === 'gruen' ? 1 : 0));
    return g;
  };
  const behangUV = (g, art) => {
    const uv = g.attributes.uv;
    const breite = g.parameters && g.parameters.width ? g.parameters.width : 2.6;
    const kacheln = Math.max(1, Math.round((breite / 2.6) * 2));
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * kacheln, band(uv.getY(i), art === 'rot' ? 2 : 3));
    return g;
  };
  const rundTex = glatt(K.canvasTex(32, 32, (c) => {
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.clearRect(0, 0, 32, 32);
    c.fillStyle = g;
    c.fillRect(0, 0, 32, 32);
  }));

  const huegel = (x, z) => {
    const ax = Math.max(0, Math.abs(x) - XW), an = Math.max(0, ZN - z);
    const d = Math.max(ax, an);
    if (d <= 0) return 0;
    const wellen = (Math.sin(x * 0.31 + z * 0.12) + Math.cos(z * 0.37 - x * 0.08)) * 0.22;
    return Math.min(3.2, d * 0.2 + d * d * 0.014) + wellen * Math.min(1, d / 4);
  };
  const ufer = (x) => 13.9 + 0.55 * Math.sin(x * 0.23) + 0.3 * Math.sin(x * 0.61 + 1.3);
  const bodenHoehe = (x, z) => {
    let y = huegel(x, z);
    const u = ufer(x);
    if (z > u - 0.6) {
      const t = Math.min(1, (z - (u - 0.6)) / 1.4);
      y = y * (1 - t) - 1.1 * t;
    }
    if (z > 44) y = Math.max(y, -1.1 + Math.min(4.5, (z - 44) * 0.42) + Math.sin(x * 0.2) * 0.6 * Math.min(1, (z - 44) / 6));
    return y;
  };
  const WEGE = [
    [1.3, -8.5, 1.3, -16.5, 3.6],
    [6.0, -5.8, 10.8, -7.6, 2.6],
    [-6.5, -8.5, -9.5, -11.2, 2.8],
    [4.5, 6.5, 7.75, 12.6, 3.0],
    [-9.5, 0.5, -15.6, 0.8, 2.2],
    [-9.5, 6.5, -14.0, 8.2, 2.2],
    [8.5, 5.0, 13.8, 7.8, 2.2],
    [-9.5, -4.5, -14.2, -7.4, 2.2],
    [10.5, -2.0, 15.6, -2.6, 2.4],
  ];
  const strecke = (x, z, ax, az, bx, bz) => {
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  };
  const platzMaske = (x, z) => {
    const ex = (x - CX) / 12.6, ez = (z - CZ) / 9.6;
    const wob = Math.sin(x * 0.7) * 0.25 + Math.cos(z * 0.9 + x * 0.3) * 0.25;
    let m = (1 - Math.hypot(ex, ez)) * 9.6 + wob;
    for (const [ax, az, bx, bz, w] of WEGE) m = Math.max(m, w / 2 - strecke(x, z, ax, az, bx, bz) + wob * 0.6);
    return Math.max(0, Math.min(1, 0.5 + m / 0.9));
  };
  const gitter = (x0, x1, z0, z1, schritt, hoeheFn, weglassen) => {
    const nx = Math.round((x1 - x0) / schritt), nz = Math.round((z1 - z0) / schritt);
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        const x = x0 + i * schritt, z = z0 + j * schritt;
        pos.push(x, hoeheFn(x, z), z);
        uv.push(x / 4, -z / 4);
      }
    }
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        if (weglassen && weglassen(x0 + i * schritt, z0 + j * schritt, schritt)) continue;
        const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const LK_X0 = -24, LK_Z0 = -17, LK_W = 192, LK_H = 128, LK_S = 0.25;
  const lichtDaten = new Uint8Array(LK_W * LK_H * 4);
  const lichtKarte = new THREE.DataTexture(lichtDaten, LK_W, LK_H, THREE.RGBAFormat);
  lichtKarte.magFilter = THREE.LinearFilter;
  lichtKarte.minFilter = THREE.LinearMipmapLinearFilter;
  lichtKarte.generateMipmaps = true;
  K.textures.push(lichtKarte);
  const bodenMat = new THREE.MeshStandardMaterial({ map: schneeTex, roughness: 0.95 });
  bodenMat.onBeforeCompile = (sh) => {
    sh.uniforms.uStein = { value: steinTex };
    sh.uniforms.uLicht = { value: lichtKarte };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWelt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWelt = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uStein;\nuniform sampler2D uLicht;\nvarying vec2 vWelt;')
      .replace('#include <map_fragment>', [
        'vec4 lk = texture2D( uLicht, ( vWelt - vec2( ' + LK_X0.toFixed(1) + ', ' + LK_Z0.toFixed(1) + ' ) ) / vec2( ' + (LK_W * LK_S).toFixed(1) + ', ' + (LK_H * LK_S).toFixed(1) + ' ) );',
        'vec4 schneeF = texture2D( map, vMapUv );',
        'vec4 steinF = texture2D( uStein, vWelt / 2.4 );',
        'float kante = clamp( lk.a + ( schneeF.r - 0.85 ) * 3.0, 0.0, 1.0 );',
        'diffuseColor *= mix( schneeF, steinF, smoothstep( 0.3, 0.7, kante ) );',
        'diffuseColor.rgb *= lk.rgb * 2.0;',
      ].join('\n'));
  };
  bodenMat.customProgramCacheKey = () => 'marktboden2';
  const raster = (x0, x1, z0, z1, nx, nz, hoeheFn) => {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz;
        pos.push(x, hoeheFn(x, z), z);
        uv.push(x / 4, -z / 4);
      }
    }
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a2 = j * (nx + 1) + i, b2 = a2 + 1, c2 = a2 + nx + 1, d2 = c2 + 1;
        idx.push(a2, c2, b2, b2, c2, d2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const bodenTeile = [
    new THREE.Mesh(raster(-21.3, 21.3, -16.3, 12.2, 1, 1, () => -0.008), bodenMat),
    new THREE.Mesh(raster(-24, 24, 12.0, 15.0, 64, 6, bodenHoehe), bodenMat),
  ];
  for (const t of bodenTeile) K.group.add(t);
  const bodenKoll = K.box(0, -0.05, (ZN + ZS) / 2, 2 * XW + 1, 0.1, ZS - ZN + 1, unsichtbar);
  bodenKoll.visible = false;
  bodenKoll.userData.grenze = true;
  const aussenMat = new THREE.MeshStandardMaterial({ map: schneeTex, vertexColors: true, roughness: 0.97 });
  const aussen = new THREE.Mesh(gitter(-61, 61.5, -51, 74, 2.5, (x, z) => bodenHoehe(x, z) - 0.04, (x, z, s) => (x >= -21 && x + s <= 21 && z >= -16 && z + s <= 13) || Math.max(bodenHoehe(x, z), bodenHoehe(x + s, z), bodenHoehe(x, z + s), bodenHoehe(x + s, z + s)) < -0.62), aussenMat);
  K.group.add(aussen);
  const wasserGeo = new THREE.PlaneGeometry(130, 60, 40, 18);
  wasserGeo.rotateX(-Math.PI / 2);
  wasserGeo.translate(0, -0.45, 42);
  const wuv = wasserGeo.attributes.uv;
  for (let i = 0; i < wuv.count; i++) wuv.setXY(i, wuv.getX(i) * 16, wuv.getY(i) * 7.5);
  const wasser = new THREE.Mesh(wasserGeo, texMat(wasserTex, { roughness: 0.3, metalness: 0.05 }));
  K.group.add(wasser);
  const kuppel = new THREE.Mesh(new THREE.SphereGeometry(66, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshBasicMaterial({ map: himmelTex, side: THREE.BackSide }));
  kuppel.position.set(0, -6, 6);
  kuppel.renderOrder = 1;
  K.group.add(kuppel);

  const grenze = (x, z, w, d) => {
    const m = K.box(x, 7, z, w, 14, d, unsichtbar);
    m.visible = false;
    m.userData.kletterfrei = true;
    m.userData.grenze = true;
    m.userData.keinVersteck = true;
  };
  grenze(0, ZN - 0.15, 2 * XW + 0.6, 0.3);
  grenze(-XW - 0.15, (ZN + ZS) / 2, 0.3, ZS - ZN + 0.6);
  grenze(XW + 0.15, (ZN + ZS) / 2, 0.3, ZS - ZN + 0.6);
  grenze((-XW - 0.3 + STEG.x0 - 0.05) / 2, ZS + 0.15, STEG.x0 - 0.05 + XW + 0.3, 0.3);
  grenze((STEG.x1 + 0.05 + XW + 0.3) / 2, ZS + 0.15, XW + 0.3 - STEG.x1 - 0.05, 0.3);
  grenze(STEG.x0 - 0.2, (ZS + STEG.z1 + 0.3) / 2, 0.3, STEG.z1 + 0.3 - ZS);
  grenze(STEG.x1 + 0.2, (ZS + STEG.z1 + 0.3) / 2, 0.3, STEG.z1 + 0.3 - ZS);
  grenze((STEG.x0 + STEG.x1) / 2, STEG.z1 + 0.15, STEG.x1 - STEG.x0 + 0.6, 0.3);

  const zaunMat = matFor('#5e3b25', 0.9);
  const zaun = (ax, az, bx, bz, lichter) => {
    const lang = Math.hypot(bx - ax, bz - az);
    const ry = Math.atan2(bx - ax, bz - az) - Math.PI / 2;
    const n = Math.max(1, Math.round(lang / 1.6));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      K.box(x, 0.5, z, 0.12, 1.0, 0.12, zaunMat, { ry, solid: false });
      K.box(x, 1.03, z, 0.16, 0.07, 0.16, schneeMat, { ry, solid: false });
    }
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    for (const y of [0.42, 0.82]) K.box(mx, y, mz, lang, 0.09, 0.06, zaunMat, { ry, solid: false });
    K.box(mx, 0.88, mz, lang, 0.04, 0.1, schneeMat, { ry, solid: false });
    block(mx, 0.5, mz, lang + 0.06, 1.0, 0.12, ry, true);
    if (lichter) {
      const k = Math.floor(lang / 0.45);
      for (let i = 1; i < k; i++) {
        const t = i / k;
        birne(ax + (bx - ax) * t, 0.97 - Math.sin(t * Math.PI * n) * 0.05, az + (bz - az) * t, WARME_KETTE[i % WARME_KETTE.length], 0.8);
      }
    }
  };
  for (const [ax, bx] of [[-21.05, -12.05], [-11.95, -3.05], [-2.95, 6.3], [9.2, 14.95], [15.05, 21.05]]) zaun(ax, ZS - 0.06, bx, ZS - 0.06, ax > -4 && ax < 12);

  const rauchQuellen = [];
  const dach = (cx, cz, ry, spanne, tiefe, traufe, neigung, o = {}) => {
    const T = platz(cx, cz, ry);
    const halb = spanne / 2;
    const ue = o.ue !== undefined ? o.ue : 0.45;
    const ug = o.ug !== undefined ? o.ug : 0.35;
    const first = traufe + halb * neigung;
    const w = Math.atan(neigung);
    const aussenX = halb + ue;
    const laenge = aussenX / Math.cos(w) + 0.14;
    const tief = tiefe + 2 * ug;
    const dMat = matFor(o.farbe || '#4a3326', 0.9);
    for (const s of [-1, 1]) {
      const mx = (s * aussenX) / 2, my = first - (neigung * aussenX) / 2;
      const [x, z] = T(mx, 0);
      const platte = new THREE.Mesh(new THREE.BoxGeometry(laenge, 0.16, tief), dMat);
      platte.position.set(x, my, z);
      platte.rotation.set(0, ry, -s * w, 'YXZ');
      K.group.add(platte);
      const [sx, sz] = T(mx + s * Math.sin(w) * 0.19, 0);
      const decke = new THREE.Mesh(new THREE.BoxGeometry(laenge - 0.02, 0.24, tief - 0.04), schneeMat);
      decke.position.set(sx, my + Math.cos(w) * 0.19, sz);
      decke.rotation.copy(platte.rotation);
      K.group.add(decke);
      const ey = first - neigung * aussenX + 0.12;
      const [rx, rz] = T(s * (aussenX - 0.03), 0);
      const wulst = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, tief - 0.04, 8), schneeMat);
      wulst.position.set(rx, ey, rz);
      wulst.rotation.set(Math.PI / 2, ry, 0, 'YXZ');
      K.group.add(wulst);
      const n = Math.floor(tief / 0.24);
      for (let k = 0; k < n; k++) {
        const lz = -tief / 2 + 0.12 + k * 0.24;
        const [ix, iz] = T(s * (aussenX - 0.06), lz);
        const l = 0.1 + rnd() * 0.3;
        ware('zapfen', ix, ey - 0.1 - l / 2, iz, 0.028, l, 0.028, '#eaf4ff', Math.PI);
      }
    }
    const [fx, fz] = T(0, 0);
    const firstWulst = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, tief, 8), schneeMat);
    firstWulst.position.set(fx, first + 0.22, fz);
    firstWulst.rotation.set(Math.PI / 2, ry, 0, 'YXZ');
    K.group.add(firstWulst);
    const form = new THREE.Shape();
    form.moveTo(-halb, traufe);
    form.lineTo(halb, traufe);
    form.lineTo(0, first - 0.04);
    form.closePath();
    const gg = new THREE.ShapeGeometry(form);
    const guv = gg.attributes.uv, gp = gg.attributes.position;
    for (let k = 0; k < gp.count; k++) guv.setXY(k, gp.getX(k) / 1.2, gp.getY(k) / 1.2);
    for (const s of [-1, 1]) {
      const [gx, gz] = T(0, (s * tiefe) / 2);
      const m = new THREE.Mesh(gg, o.giebelMat || brettMat);
      m.position.set(gx, 0, gz);
      m.rotation.y = ry + (s < 0 ? Math.PI : 0);
      K.group.add(m);
    }
    const yU = first - neigung * aussenX - 0.1;
    const prisma = new THREE.Shape();
    prisma.moveTo(-aussenX, yU);
    prisma.lineTo(aussenX, yU);
    prisma.lineTo(aussenX, yU + 0.5);
    prisma.lineTo(0, first + 0.42);
    prisma.lineTo(-aussenX, yU + 0.5);
    prisma.closePath();
    const pg = new THREE.ExtrudeGeometry(prisma, { depth: tief, bevelEnabled: false });
    pg.translate(0, 0, -tief / 2);
    const koll = new THREE.Mesh(pg, unsichtbar);
    koll.position.set(cx, 0, cz);
    koll.rotation.y = ry;
    koll.visible = false;
    K.group.add(koll);
    K.collisionMeshes.push(koll);
    return { first, T };
  };

  const fenster = (x, y, z, ry, bw, bh, laden) => {
    const F = platz(x, z, ry);
    const teil = (lx, ly, lz, w, h, d, mat) => { const [px, pz] = F(lx, lz); K.box(px, y + ly, pz, w, h, d, mat, { ry, solid: false }); };
    teil(0, 0, 0.02, bw, bh, 0.05, glasMat);
    const rahmen = matFor('#ece1c8', 0.8);
    teil(0, bh / 2 + 0.04, 0.04, bw + 0.16, 0.08, 0.08, rahmen);
    teil(0, -bh / 2 - 0.04, 0.04, bw + 0.16, 0.08, 0.08, rahmen);
    for (const s of [-1, 1]) teil(s * (bw / 2 + 0.04), 0, 0.04, 0.08, bh, 0.08, rahmen);
    teil(0, -bh / 2 - 0.1, 0.1, bw + 0.28, 0.06, 0.2, schneeMat);
    if (laden) for (const s of [-1, 1]) teil(s * (bw / 2 + 0.28), 0, 0.03, 0.34, bh + 0.08, 0.05, matFor(laden, 0.85));
    const [lx, lz] = F(0, 0.9);
    licht(lx, y, lz, 4.0, WARM, 0.62);
  };
  const tuer = (x, z, ry, breite, farbe, kranz) => {
    const F = platz(x, z, ry);
    const [dx, dz] = F(0, 0.04);
    K.box(dx, 1.03, dz, breite, 2.06, 0.08, matFor(farbe, 0.8), { ry });
    const rahmen = matFor('#ece1c8', 0.8);
    for (const s of [-1, 1]) {
      const [rx, rz] = F(s * (breite / 2 + 0.05), 0.06);
      K.box(rx, 1.07, rz, 0.1, 2.14, 0.1, rahmen, { ry, solid: false });
    }
    const [ox, oz] = F(0, 0.06);
    K.box(ox, 2.16, oz, breite + 0.2, 0.1, 0.1, rahmen, { ry, solid: false });
    const [kx, kz] = F(breite * 0.32, 0.1);
    ware('kugel', kx, 1.02, kz, 0.04, 0.04, 0.04, '#e8b942');
    if (kranz) {
      const [wx, wz] = F(0, 0.12);
      flach(baueKranz({ radius: 0.25, grob: true }), wx, 1.58, wz, ry);
      stoppZone(x, z, ry, -0.34, 0.34, 0, 0.45, 1.3, 3.4);
    }
    const [sx, sz] = F(0, 0.35);
    K.box(sx, 0.04, sz, breite + 0.4, 0.08, 0.5, steinwandMat, { ry, solid: false });
    const [lx, lz] = F(breite / 2 + 0.42, 0.14);
    K.box(lx, 2.1, lz, 0.2, 0.3, 0.2, eisenMat, { ry, solid: false });
    stoppZone(x, z, ry, breite / 2 + 0.22, breite / 2 + 0.62, 0, 0.4, 1.9, 3.4);
    K.box(lx, 2.1, lz, 0.14, 0.22, 0.21, lampenGlas, { ry, solid: false });
    glanzPunkt(lx, 2.1, lz, 0xffc766);
    const [ax, az] = F(0, 1.0);
    licht(ax, 2.0, az, 5.0, WARM, 0.95);
  };

  const kabine = (o) => {
    const { x: cx, z: cz, ry, w, d } = o;
    const traufe = o.traufe || 2.8;
    const T = platz(cx, cz, ry);
    const WS = 0.3;
    const wand = (lx, lz, bw, bd) => {
      const [x, z] = T(lx, lz);
      lokaleUV(K.box(x, traufe / 2, z, bw, traufe, bd, balkenMat, { ry }), 2.0);
    };
    wand(0, d / 2 - WS / 2, w, WS);
    wand(0, -d / 2 + WS / 2, w, WS);
    for (const s of [-1, 1]) wand(s * (w / 2 - WS / 2), 0, WS, d - 2 * WS);
    const [bx, bz] = T(0, 0);
    lokaleUV(K.box(bx, 0.18, bz, w + 0.12, 0.36, d + 0.12, steinwandMat, { ry, solid: false }), 1.0);
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      for (let y = 0.52, k = 0; y < traufe - 0.1; y += 0.25, k++) {
        const quer = k % 2 === 0;
        const [ex, ez] = T(sx * (w / 2 - 0.05) + (quer ? sx * 0.12 : 0), sz * (d / 2 - 0.05) + (quer ? 0 : sz * 0.12));
        ware('zylinder', ex, y, ez, 0.13, 0.42, 0.13, k % 2 ? '#8a5a36' : '#7a4c2c', quer ? 0 : Math.PI / 2, ry, quer ? Math.PI / 2 : 0);
      }
    }
    const neigung = o.neigung || 0.85;
    const r = o.quer ? dach(cx, cz, ry + Math.PI / 2, d, w, traufe, neigung, o.dach || {}) : dach(cx, cz, ry, w, d, traufe, neigung, o.dach || {});
    if (o.schorn) {
      const [lx, lz] = o.schorn;
      const quer = o.quer ? Math.abs(lz) : Math.abs(lx);
      const dachY = r.first - neigung * quer + 0.25;
      const [kx, kz] = T(lx, lz);
      lokaleUV(K.box(kx, dachY + 0.1, kz, 0.62, 1.8, 0.62, steinwandMat, { ry, solid: false }), 1.0);
      K.box(kx, dachY + 1.04, kz, 0.74, 0.1, 0.74, matFor('#2e3036', 0.8), { ry, solid: false });
      K.box(kx, dachY + 1.12, kz, 0.66, 0.08, 0.66, schneeMat, { ry, solid: false });
      block(kx, dachY + 0.1, kz, 0.62, 1.8, 0.62, ry, false);
      rauchQuellen.push({ x: kx, y: dachY + 1.2, z: kz });
    }
    return { T, traufe, first: r.first };
  };

  const kapelle = (cx, cz) => {
    const w = 5.2, d = 7.4, traufe = 3.4;
    const T = platz(cx, cz, 0);
    const wandMat = texMat(brettTex, { roughness: 0.9, color: 0xc49a7a });
    const wand = (lx, lz, bw, bd) => {
      const [x, z] = T(lx, lz);
      lokaleUV(K.box(x, traufe / 2, z, bw, traufe, bd, wandMat), 1.2);
    };
    wand(0, d / 2 - 0.15, w, 0.3);
    wand(0, -d / 2 + 0.15, w, 0.3);
    for (const s of [-1, 1]) wand(s * (w / 2 - 0.15), 0, 0.3, d - 0.6);
    lokaleUV(K.box(cx, 0.2, cz, w + 0.14, 0.4, d + 0.14, steinwandMat, { solid: false }), 1.0);
    const r = dach(cx, cz, 0, w, d, traufe, 1.15, { farbe: '#3d2a22', giebelMat: wandMat, ue: 0.4 });
    lokaleUV(K.box(cx, 0.15, cz + d / 2 + 0.25, 2.4, 0.3, 0.5, steinwandMat), 1.0);
    lokaleUV(K.box(cx, 0.075, cz + d / 2 + 0.75, 2.4, 0.15, 0.5, steinwandMat), 1.0);
    for (const [z, y] of [[cz + d / 2 + 0.49, 0.31], [cz + d / 2 + 0.99, 0.16]]) K.box(cx, y, z, 2.4, 0.03, 0.04, schneeMat, { solid: false });
    const tz = cz + d / 2 + 0.04;
    K.box(cx, 0.3 + 1.15, tz, 1.4, 2.3, 0.08, matFor('#6b2a22', 0.8));
    const bogenG = new THREE.CircleGeometry(0.7, 16, 0, Math.PI);
    const bogen = new THREE.Mesh(bogenG, matFor('#6b2a22', 0.8));
    bogen.position.set(cx, 2.6, tz + 0.041);
    K.group.add(bogen);
    K.box(cx, 1.45, tz + 0.05, 0.04, 2.3, 0.04, matFor('#3a1a12', 0.8), { solid: false });
    flach(baueKranz({ radius: 0.28, grob: true }), cx, 2.25, tz + 0.1, 0);
    stoppZone(cx, tz, 0, -0.4, 0.4, 0, 0.45, 1.9, 3.4);
    licht(cx, 2.2, cz + d / 2 + 1.2, 4.5, WARM, 0.7);
    const rose = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), glasMat);
    rose.position.set(cx, traufe + 1.25, cz + d / 2 + 0.01);
    K.group.add(rose);
    const roseRahmen = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.06, 6, 24), matFor('#ece1c8', 0.8));
    roseRahmen.position.set(cx, traufe + 1.25, cz + d / 2 + 0.03);
    K.group.add(roseRahmen);
    licht(cx, traufe + 1.25, cz + d / 2 + 1.0, 4.0, WARM, 0.5);
    const halbG = new THREE.CircleGeometry(0.28, 12, 0, Math.PI);
    for (const s of [-1, 1]) {
      for (const lz of [-2.2, 0, 2.2]) {
        const x = cx + s * (w / 2 + 0.02);
        fenster(x, 1.85, cz + lz, (s * Math.PI) / 2, 0.56, 1.2, null);
        const kopf = new THREE.Mesh(halbG, glasMat);
        kopf.position.set(x + s * 0.045, 2.45, cz + lz);
        kopf.rotation.y = (s * Math.PI) / 2;
        K.group.add(kopf);
      }
    }
    const turmZ = cz + d / 2 - 1.3;
    const turmY0 = r.first - 1.0;
    lokaleUV(K.box(cx, turmY0 + 1.3, turmZ, 1.7, 2.6, 1.7, wandMat, { solid: false }), 1.2);
    for (const [ox, oz, ry] of [[0, 0.86, 0], [0, -0.86, Math.PI], [0.86, 0, Math.PI / 2], [-0.86, 0, -Math.PI / 2]]) {
      K.box(cx + ox, turmY0 + 1.75, turmZ + oz, 0.62, 0.95, 0.04, matFor('#1d1410', 0.9), { ry, solid: false });
    }
    statisch(WAREN.glocke.geo, cx, turmY0 + 1.42, turmZ, 0.85, 0.85, 0.85, goldMat);
    K.box(cx, turmY0 + 2.66, turmZ, 1.9, 0.12, 1.9, matFor('#3d2a22', 0.9), { solid: false });
    const spitze = new THREE.Mesh(new THREE.ConeGeometry(1.32, 2.8, 4), matFor('#3d2a22', 0.9));
    spitze.position.set(cx, turmY0 + 4.12, turmZ);
    spitze.rotation.y = Math.PI / 4;
    K.group.add(spitze);
    const spitzeSchnee = new THREE.Mesh(new THREE.ConeGeometry(1.36, 1.5, 4), schneeMat);
    spitzeSchnee.position.set(cx, turmY0 + 3.45, turmZ);
    spitzeSchnee.rotation.y = Math.PI / 4;
    K.group.add(spitzeSchnee);
    ware('stern', cx, turmY0 + 5.85, turmZ, 0.42, 0.42, 0.42, '#ffd24a');
    glanzPunkt(cx, turmY0 + 5.85, turmZ + 0.3, 0xffd46b);
    glanzPunkt(cx, turmY0 + 5.85, turmZ - 0.3, 0xffd46b);
    stoppZone(cx, cz, 0, -w / 2 - 0.6, w / 2 + 0.6, -d / 2 - 0.6, d / 2 + 0.6, 3.1, 14);
  };

  const GESCHENKE = [];
  const geschenk = (x, y, z, b, h, t, ry, farbe, band) => {
    GESCHENKE.push([x, y, z, b, h, t, ry, farbe, band]);
  };

  kabine({ x: -9.5, z: -13.5, ry: 0, w: 8.0, d: 5.0, traufe: 3.2, quer: true, neigung: 0.8, schorn: [2.3, -1.2] });
  tuer(-9.5, -11.0, 0, 1.3, '#2f5a3a', true);
  schildPlane(-9.5, 2.45, -10.94, 2.9, 0.3625, 0, 8);
  fenster(-12.2, 1.35, -11.0, 0, 1.7, 1.05, null);
  fenster(-6.8, 1.45, -11.0, 0, 0.8, 0.95, '#2f5a3a');
  {
    const markise = new THREE.Mesh(markiseUV(new THREE.BoxGeometry(2.3, 0.03, 0.8), 'gruen'), markisenMat);
    markise.position.set(-12.2, 2.3, -10.62);
    markise.rotation.set(0.42, 0, 0, 'YXZ');
    K.group.add(markise);
    const v = new THREE.Mesh(behangUV(new THREE.PlaneGeometry(2.3, 0.22), 'gruen'), behangMat);
    v.position.set(-12.2, 2.05, -10.25);
    K.group.add(v);
    K.box(-12.2, 0.72, -10.72, 1.9, 0.06, 0.5, thekeMat, { solid: false });
    for (const [lx, f] of [[-12.85, '#c0392b'], [-12.2, '#2f6fd6'], [-11.55, '#2e7d3c']]) {
      ware('zylinder', lx, 0.86, -10.72, 0.09, 0.2, 0.09, f);
      ware('kugel', lx, 1.02, -10.72, 0.07, 0.07, 0.07, '#f1c9a5');
      ware('zylinder', lx, 1.14, -10.72, 0.06, 0.14, 0.06, '#1f2126');
    }
    block(-12.2, 0.36, -10.78, 1.9, 0.72, 0.6, 0, false);
  }
  for (const s of [-1, 1]) fenster(-9.5 + s * 4.02, 1.5, -13.8, (s * Math.PI) / 2, 0.8, 0.95, '#2f5a3a');
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < 8 - r; i++) ware('zylinder', -5.12, 0.12 + r * 0.2, -15.85 + i * 0.22 + r * 0.11, 0.1, 0.62, 0.1, i % 2 ? '#8a5a36' : '#7a4c2c', Math.PI / 2, Math.PI / 2);
  }
  block(-5.25, 0.42, -15.1, 0.7, 0.84, 1.9, 0, false);

  kapelle(10.8, -12.3);

  kabine({ x: -16.2, z: 8.2, ry: Math.PI / 2, w: 5.0, d: 4.4, traufe: 2.7, schorn: [-1.3, -0.9] });
  tuer(-13.98, 8.9, Math.PI / 2, 1.0, '#8a2a2a', true);
  fenster(-13.98, 1.5, 7.0, Math.PI / 2, 0.8, 0.9, '#2f5a3a');
  fenster(-16.2, 1.5, 5.68, Math.PI, 0.8, 0.9, '#2f5a3a');
  fenster(-16.2, 1.5, 10.72, 0, 0.8, 0.9, '#2f5a3a');
  kabine({ x: 16.0, z: 7.8, ry: -Math.PI / 2, w: 5.0, d: 4.4, traufe: 2.7, schorn: [1.2, -0.9] });
  tuer(13.78, 7.1, -Math.PI / 2, 1.0, '#2f4a6a', true);
  fenster(13.78, 1.5, 8.9, -Math.PI / 2, 0.8, 0.9, '#8a2a2a');
  fenster(16.0, 1.5, 5.28, Math.PI, 0.8, 0.9, '#8a2a2a');
  {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 16), matFor('#e8e2d6', 0.6));
    ring.position.set(13.7, 1.75, 9.9);
    ring.rotation.y = -Math.PI / 2;
    K.group.add(ring);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      ware('quader', 13.68, 1.75 + Math.sin(a) * 0.3, 9.9 + Math.cos(a) * 0.3, 0.05, 0.12, 0.12, '#c9302c', a, -Math.PI / 2);
    }
    for (const s of [-1, 1]) ware('quader', 13.72, 1.45, 6.2 + s * 0.12, 0.05, 1.7, 0.1, '#8a5a36', s * 0.25, -Math.PI / 2);
  }

  const bude = (b) => {
    const w = b.w || 3.0;
    const d = b.d || 2.2;
    const ry = b.ry;
    const W = platz(b.x, b.z, ry);
    const P = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, y, z]; };
    const teil = (lx, y, lz, bw, bh, bd, mat, solid, uvSkala) => {
      const [x, z] = W(lx, lz);
      const m = K.box(x, y, z, bw, bh, bd, mat, { ry, solid });
      if (uvSkala) lokaleUV(m, uvSkala);
      return m;
    };
    teil(0, 0.06, 0, w, 0.12, d, holzMat, true, 0.8);
    teil(0, 1.37, -d / 2 + 0.05, w, 2.5, 0.1, holzMat, true, 0.8);
    for (const seite of [-1, 1]) {
      const lx = seite * (w / 2 - 0.05);
      if (seite === b.tuer) {
        const tz0 = -d * 0.31, tz1 = tz0 + 0.8;
        teil(lx, 1.37, (-d / 2 + tz0) / 2, 0.1, 2.5, tz0 + d / 2, holzMat, true, 0.8);
        teil(lx, 1.37, (tz1 + d / 2) / 2, 0.1, 2.5, d / 2 - tz1, holzMat, true, 0.8);
        teil(lx, 2.37, (tz0 + tz1) / 2, 0.1, 0.5, 0.8, holzMat, true, 0.8);
      } else {
        teil(lx, 1.37, 0, 0.1, 2.5, d, holzMat, true, 0.8);
      }
      teil(seite * (w / 2 - 0.04), 1.37, d / 2 - 0.04, 0.12, 2.5, 0.12, holzDunkelMat, false);
    }
    teil(0, 0.65, d / 2 - 0.3, w - 0.16, 1.06, 0.45, holzMat, true, 0.8);
    teil(0, 1.21, d / 2 - 0.27, w - 0.1, 0.06, 0.6, thekeMat, false);
    teil(0, 0.63, d / 2 - 0.063, w - 0.34, 0.74, 0.02, matFor(b.farbe, 0.85), false);
    for (const y of [0.25, 1.01]) teil(0, y, d / 2 - 0.06, w - 0.3, 0.05, 0.025, matFor('#f1ede4', 0.8), false);
    teil(0, 1.62, -d / 2 + 0.105, w - 0.3, 0.9, 0.01, lichtWarm, false);
    teil(0, 2.29, d / 2 - 0.05, w, 0.36, 0.1, holzDunkelMat, true);
    const [sx, sz] = W(0, d / 2 + 0.006);
    const sb = Math.min(w - 0.3, 2.8);
    schildPlane(sx, 2.29, sz, sb, sb / 8, ry, b.schild);
    const lenZ = d / 2 + 0.35;
    const steig = 0.68;
    const winkel = Math.atan2(steig, lenZ);
    const laenge = Math.hypot(lenZ, steig);
    const markise = b.dach === 'rot' || b.dach === 'gruen';
    const bDach = markise ? markisenMat : matFor(b.dach, 0.9);
    for (const seite of [-1, 1]) {
      const [x, z] = W(0, (seite * lenZ) / 2);
      const ebenenGeo = new THREE.BoxGeometry(w + 0.4, 0.08, laenge);
      const ebene = new THREE.Mesh(markise ? markiseUV(ebenenGeo, b.dach) : ebenenGeo, bDach);
      ebene.position.set(x, 2.62 + steig / 2, z);
      ebene.rotation.set(seite * winkel, ry, 0, 'YXZ');
      K.group.add(ebene);
      if (!markise) {
        const nz = seite * Math.sin(winkel) * 0.09;
        const [xs, zs] = W(0, (seite * lenZ) / 2 + nz);
        const decke = new THREE.Mesh(new THREE.BoxGeometry(w + 0.46, 0.1, laenge + 0.03), schneeMat);
        decke.position.set(xs, 2.62 + steig / 2 + Math.cos(winkel) * 0.09, zs);
        decke.rotation.copy(ebene.rotation);
        K.group.add(decke);
      } else {
        const [vx, vz] = W(0, seite * (lenZ + 0.004));
        const v = new THREE.Mesh(behangUV(new THREE.PlaneGeometry(w + 0.4, 0.3), b.dach), behangMat);
        v.position.set(vx, 2.47, vz);
        v.rotation.y = ry + (seite < 0 ? Math.PI : 0);
        K.group.add(v);
      }
    }
    const giebel = new THREE.Shape();
    const yKante = 2.62 + steig * (1 - d / 2 / lenZ);
    giebel.moveTo(-d / 2, 2.62);
    giebel.lineTo(d / 2, 2.62);
    giebel.lineTo(d / 2, yKante);
    giebel.lineTo(0, 2.62 + steig);
    giebel.lineTo(-d / 2, yKante);
    giebel.closePath();
    const giebelGeo = new THREE.ShapeGeometry(giebel);
    giebelGeo.rotateY(Math.PI / 2);
    for (const seite of [-1, 1]) {
      const [x, z] = W(seite * (w / 2 - 0.05), 0);
      const m = new THREE.Mesh(giebelGeo, matFor('#6b4428', 0.9, { side: THREE.DoubleSide }));
      m.position.set(x, 0, z);
      m.rotation.y = ry;
      K.group.add(m);
    }
    const prisma = new THREE.Shape();
    prisma.moveTo(-lenZ, 2.62);
    prisma.lineTo(lenZ, 2.62);
    prisma.lineTo(lenZ, 2.76);
    prisma.lineTo(0, 2.62 + steig + 0.15);
    prisma.lineTo(-lenZ, 2.76);
    prisma.closePath();
    const prismaG = new THREE.ExtrudeGeometry(prisma, { depth: w + 0.4, bevelEnabled: false });
    prismaG.rotateY(Math.PI / 2);
    prismaG.translate(-(w + 0.4) / 2, 0, 0);
    const dachKoll = new THREE.Mesh(prismaG, unsichtbar);
    dachKoll.position.set(b.x, 0, b.z);
    dachKoll.rotation.y = ry;
    dachKoll.visible = false;
    K.group.add(dachKoll);
    K.collisionMeshes.push(dachKoll);
    stoppZone(b.x, b.z, ry, -w / 2 + 0.35, w / 2 - 0.35, -d / 2 + 0.35, d / 2 - 0.56, 1.75, 2.6);
    stoppZone(b.x, b.z, ry, -w / 2 + 0.35, w / 2 - 0.35, d / 2 - 0.56, d / 2 - 0.05, 2.2, 2.6);
    for (const seite of [-1, 1]) {
      const zRand = seite * (lenZ - 0.04);
      const n = Math.round((w + 0.3) / 0.075);
      for (let i = 0; i <= n; i++) {
        const lx = -w / 2 - 0.15 + (i / n) * (w + 0.3);
        const durch = Math.sin(((lx + w / 2 + 0.15) / ((w + 0.3) / 3)) * Math.PI);
        if (!markise) {
          const [x, z] = W(lx, zRand);
          const s = 0.07 + rnd() * 0.03;
          ware('nadel', x, 2.66 - Math.abs(durch) * 0.07 + (rnd() - 0.5) * 0.03, z, s, s, s, i % 3 ? '#2c6e3a' : '#357f45', rnd() * 3, rnd() * 3, rnd() * 3);
        }
        if (i % 4 === 2) {
          const [bx, bz] = W(lx, zRand + seite * 0.05);
          birne(bx, (markise ? 2.28 : 2.6) - Math.abs(durch) * 0.07, bz, WARME_KETTE[((i / 4) | 0) % WARME_KETTE.length], 0.75);
        }
      }
    }
    for (const y of [1.42, 1.86]) teil(0, y, -d / 2 + 0.3, w - 0.24, 0.04, 0.4, holzDunkelMat, false);
    WARENBAU[b.waren](P, w, d, ry);
    if (b.figur) figurBau[b.figur](P, ry);
    const [ix, iz] = W(0, 0);
    ware('birne', ix, 2.25, iz, 0.07, 0.09, 0.07, '#ffe0a0');
    glanzPunkt(ix, 2.25, iz, 0xffd08a);
    const [lx, lz] = W(0, d / 2 + 0.9);
    licht(lx, 1.8, lz, 6.0, WARM, 1.1);
    licht(ix, 2.0, iz, 2.6, WARM, 0.55);
    if (b.tafel !== undefined) {
      const [tx, tz] = W(w / 2 - 0.2, d / 2 + 0.75);
      for (const s of [-1, 1]) {
        const brett = new THREE.Mesh(atlasUV(new THREE.BoxGeometry(0.5, 0.72, 0.03), 256 + b.tafel * 128, EXTRA_Y, 128, 160), schildMat);
        const [bx, bz] = platz(tx, tz, ry)(0, s * 0.11);
        brett.position.set(bx, 0.35, bz);
        brett.rotation.set(-0.3, ry + (s < 0 ? Math.PI : 0), 0, 'YXZ');
        K.group.add(brett);
      }
      block(tx, 0.36, tz, 0.56, 0.72, 0.46, ry, true);
    }
  };

  const figurBau = {
    nussknacker: (P, ry) => {
      const y0 = 3.42;
      const [nx, , nz] = P(0, 0, 0);
      block(nx, 3.95, nz, 0.36, 1.2, 0.36, ry, true);
      for (const lx of [-0.07, 0.07]) ware('zylinder', ...P(lx, y0 + 0.14, 0), 0.05, 0.28, 0.05, '#1f2126');
      ware('zylinder', ...P(0, y0 + 0.44, 0), 0.13, 0.34, 0.12, '#c0392b');
      ware('zylinder', ...P(0, y0 + 0.38, 0), 0.135, 0.04, 0.125, '#e8b942');
      ware('kugel', ...P(0, y0 + 0.7, 0), 0.1, 0.11, 0.1, '#f1c9a5');
      ware('quader', ...P(0, y0 + 0.66, 0.08), 0.13, 0.06, 0.03, '#f4efe4', 0, ry);
      ware('zylinder', ...P(0, y0 + 0.9, 0), 0.09, 0.22, 0.09, '#1f2126');
      ware('zylinder', ...P(0, y0 + 0.81, 0), 0.093, 0.035, 0.093, '#e8b942');
      ware('kugel', ...P(0, y0 + 1.03, 0), 0.04, 0.06, 0.04, '#c0392b');
    },
    lebkuchenmann: (P, ry) => {
      const [nx, , nz] = P(0, 0, 0.05);
      block(nx, 3.95, nz, 0.86, 1.15, 0.32, ry, true);
      statisch(WAREN.mann.geo, ...P(0, 3.95, 0.05), 0.75, 0.75, 1.3, matFor('#a0612f', 0.6), 0, ry);
      statisch(WAREN.mann.geo, ...P(0, 3.95, 0.02), 0.82, 0.82, 0.6, matFor('#fbf7ef', 0.6), 0, ry);
      for (const [lx, ly] of [[-0.06, 0.74], [0.06, 0.74], [0, 0.3], [0, 0.14]]) ware('kugel', ...P(lx * 0.75, 3.95 + ly * 0.75, 0.13), 0.03, 0.03, 0.02, ly > 0.5 ? '#2b1a10' : '#d62b2b');
    },
    herz: (P, ry) => {
      const [nx, , nz] = P(0, 0, 0.05);
      block(nx, 3.95, nz, 1.06, 1.1, 0.36, ry, true);
      ware('faden', ...P(0, 3.45, 0.05), 0.03, 0.2, 0.03, '#5e3b25');
      ware('herz', ...P(0, 3.98, 0.03), 1.0, 1.0, 1.0, '#fbf7ef', 0, ry);
      ware('herz', ...P(0, 3.98, 0.08), 0.84, 0.84, 1.0, '#e8799a', 0, ry);
      const streusel = ['#fbf7ef', '#f2c14e', '#6c9bd6', '#2e9e57'];
      for (let k = 0; k < 14; k++) {
        const lx = (rnd() - 0.5) * 0.5, ly = (rnd() - 0.5) * 0.4 + 0.05;
        ware('quader', ...P(lx, 3.98 + ly, 0.145), 0.05, 0.016, 0.01, streusel[k % streusel.length], 0, ry, rnd() * 3);
      }
      const [x, y, z] = P(0, 4.0, 0.35);
      glanzPunkt(x, y, z, 0xff9ab8);
    },
    zuckerstange: (P, ry) => {
      const [nx, , nz] = P(0, 0, 0.05);
      block(nx, 3.9, nz, 1.0, 1.1, 0.32, ry, true);
      for (const s of [-1, 1]) ware('stange', ...P(s * 0.3, 3.36, 0.05), 1.5, 1.0, 1.5, '#ffffff', 0, ry + (s < 0 ? Math.PI : 0), 0.35);
    },
  };

  const WARENBAU = {
    crepes: (P, w, d, ry) => {
      for (const [tx, belag] of [[-0.9, '#e8b96a'], [-0.25, '#f3dfae']]) {
        ware('zylinder', ...P(tx, 1.265, d / 2 - 0.3), 0.2, 0.05, 0.2, '#2b2d33');
        ware('zylinder', ...P(tx, 1.3, d / 2 - 0.3), 0.26, 0.025, 0.26, '#3a3d45');
        ware('zylinder', ...P(tx, 1.318, d / 2 - 0.3), 0.23, 0.01, 0.23, belag);
      }
      ware('zylinder', ...P(0.35, 1.3, d / 2 - 0.34), 0.13, 0.12, 0.13, '#f4efe4');
      ware('zylinder', ...P(0.35, 1.365, d / 2 - 0.34), 0.11, 0.01, 0.11, '#f3dfae');
      ware('faden', ...P(0.42, 1.42, d / 2 - 0.34), 0.012, 0.3, 0.012, '#8a8f99', 0.5, ry, 0.3);
      for (let i = 0; i < 4; i++) {
        const lx = 0.72 + (i % 2) * 0.16, lz = d / 2 - 0.42 + Math.floor(i / 2) * 0.16;
        ware('kegel', ...P(lx, 1.36, lz), 0.06, 0.2, 0.06, '#f4efe4', Math.PI);
        ware('kegel', ...P(lx, 1.42, lz), 0.065, 0.1, 0.065, '#e8b96a', Math.PI);
        ware('kugel', ...P(lx, 1.49, lz), 0.035, 0.03, 0.035, i % 2 ? '#d62b3a' : '#5a2e14');
      }
      for (const y of [1.44, 1.88]) {
        for (let i = 0; i < 6; i++) {
          const lx = -w / 2 + 0.4 + i * ((w - 0.8) / 5);
          const art = (i + (y > 1.6 ? 1 : 0)) % 3;
          if (art === 0) {
            ware('zylinder', ...P(lx, y + 0.07, -d / 2 + 0.3), 0.08, 0.12, 0.08, '#5a2e14');
            ware('zylinder', ...P(lx, y + 0.14, -d / 2 + 0.3), 0.083, 0.03, 0.083, '#f4efe4');
          } else if (art === 1) {
            ware('quader', ...P(lx, y + 0.05, -d / 2 + 0.3), 0.18, 0.06, 0.12, '#f0e2c4', 0, ry);
            for (let k = 0; k < 5; k++) ware('kugel', ...P(lx - 0.06 + (k % 3) * 0.06, y + 0.1, -d / 2 + 0.27 + Math.floor(k / 3) * 0.06), 0.03, 0.035, 0.03, '#d62b3a');
          } else {
            for (const off of [-0.05, 0.05]) ware('zylinder', ...P(lx + off, y + 0.08, -d / 2 + 0.3), 0.025, 0.16, 0.025, '#f2c94e', 0, ry, 0.5);
          }
        }
      }
      for (let i = 0; i < 7; i++) {
        const lx = -w / 2 + 0.45 + i * ((w - 0.9) / 6);
        const y = 1.86 - (i % 2) * 0.05;
        ware('quader', ...P(lx, y, d / 2 - 0.16), 0.12, 0.16, 0.05, ['#f6c9d6', '#fff2d6', '#d6ecff'][i % 3], 0, ry);
        ware('faden', ...P(lx, (y + 0.08 + 2.11) / 2, d / 2 - 0.16), 0.004, 2.11 - y - 0.08, 0.004, '#e8e2d0');
      }
      const [bx, , bz] = P(-w / 2 - 0.1, 0, d / 2 + 0.07);
      const keks = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 20), matFor('#c9954f', 0.8));
      keks.position.set(bx, 2.29, bz);
      keks.rotation.set(Math.PI / 2, ry, 0, 'YXZ');
      K.group.add(keks);
      const [fx, , fz] = P(-w / 2 - 0.1, 0, d / 2 + 0.1);
      const gesicht = new THREE.Mesh(atlasUV(new THREE.CircleGeometry(0.235, 20), 512, EXTRA_Y, 64, 64), schildMat);
      gesicht.position.set(fx, 2.29, fz);
      gesicht.rotation.y = ry;
      K.group.add(gesicht);
    },
    lebkuchen: (P, w, d, ry) => {
      for (let i = 0; i < 8; i++) {
        const lx = -w / 2 + 0.35 + i * ((w - 0.7) / 7);
        const s = 0.2 + (i % 3) * 0.04;
        const y = 1.84 - (i % 2) * 0.1;
        ware('faden', ...P(lx, (y + 0.3 * s + 2.11) / 2, d / 2 - 0.13), 0.004, 2.11 - y - 0.3 * s, 0.004, '#c9302c');
        ware('herz', ...P(lx, y, d / 2 - 0.14), s * 1.18, s * 1.18, 0.6, '#f4efe4', 0, ry);
        ware('herz', ...P(lx, y, d / 2 - 0.12), s, s, 0.9, i % 2 ? '#9a5b2e' : '#8a4f26', 0, ry);
      }
      for (const [lx, f] of [[-0.95, '#9a5b2e'], [0.05, '#8a4f26'], [1.0, '#a4663a']]) {
        ware('quader', ...P(lx, 1.33, d / 2 - 0.3), 0.3, 0.18, 0.24, f, 0, ry);
        statisch(WAREN.prisma.geo, ...P(lx, 1.42, d / 2 - 0.3), 0.36, 0.28, 0.3, matFor('#f4efe4', 0.6), 0, ry + Math.PI / 2);
        ware('quader', ...P(lx, 1.3, d / 2 - 0.175), 0.07, 0.11, 0.01, '#5a3218', 0, ry);
      }
      for (const y of [1.44, 1.88]) {
        for (let i = 0; i < 7; i++) {
          const lx = -w / 2 + 0.35 + i * ((w - 0.7) / 6);
          for (let k = 0; k < 3; k++) ware('zylinder', ...P(lx, y + 0.02 + k * 0.025, -d / 2 + 0.3), 0.09, 0.02, 0.09, k % 2 ? '#8a4f26' : '#a4663a');
        }
      }
    },
    kugeln: (P, w, d, ry) => {
      const kf = ['#d62b2b', '#f2b632', '#2f6fd6', '#d9dde6', '#e84393', '#2e9e57', '#8a3ffc'];
      for (let s = 0; s < 3; s++) ware('quader', ...P(0, 1.28 + s * 0.08, d / 2 - 0.16 - s * 0.13), w - 0.4, 0.08 + s * 0.16, 0.13, '#5e3b25', 0, ry);
      let n = 0;
      for (let s = 0; s < 3; s++) {
        for (let i = 0; i < 11; i++) {
          const lx = -w / 2 + 0.34 + i * ((w - 0.68) / 10);
          ware('kugel', ...P(lx, 1.28 + s * 0.16 + 0.1, d / 2 - 0.16 - s * 0.13), 0.055, 0.055, 0.055, kf[n++ % kf.length]);
        }
      }
      for (const y of [1.44, 1.88]) {
        for (let i = 0; i < 9; i++) {
          const lx = -w / 2 + 0.32 + i * ((w - 0.64) / 8);
          ware('kugel', ...P(lx, y + 0.07, -d / 2 + 0.3), 0.065, 0.065, 0.065, kf[n++ % kf.length]);
        }
      }
      for (let i = 0; i < 9; i++) {
        const lx = -w / 2 + 0.3 + i * ((w - 0.6) / 8);
        const y = 1.88 - (i % 3) * 0.08;
        ware('kugel', ...P(lx, y, d / 2 - 0.14), 0.07, 0.07, 0.07, kf[(i * 3) % kf.length]);
        ware('faden', ...P(lx, (y + 2.11) / 2, d / 2 - 0.14), 0.004, 2.11 - y, 0.004, '#e8e2d0');
      }
    },
    kerzen: (P, w, d, ry) => {
      const kf = ['#d62b2b', '#f4efe4', '#f2b632', '#2e7d3c', '#6c9bd6'];
      let n = 0;
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < 9; i++) {
          const lx = -w / 2 + 0.3 + i * ((w - 0.6) / 8);
          const h = 0.12 + ((i * 7 + r * 3) % 5) * 0.045;
          const lz = d / 2 - 0.42 + r * 0.2;
          ware('zylinder', ...P(lx, 1.24 + h / 2, lz), 0.035, h, 0.035, kf[n++ % kf.length]);
          ware('birne', ...P(lx, 1.24 + h + 0.03, lz), 0.014, 0.05, 0.014, '#ffcf5a');
        }
      }
      for (const y of [1.44, 1.88]) {
        for (let i = 0; i < 8; i++) {
          const lx = -w / 2 + 0.35 + i * ((w - 0.7) / 7);
          const h = 0.1 + (i % 3) * 0.06;
          ware('zylinder', ...P(lx, y + 0.02 + h / 2, -d / 2 + 0.3), 0.05, h, 0.05, kf[n++ % kf.length]);
        }
      }
      for (let i = 0; i < 4; i++) {
        const lx = -w / 2 + 0.5 + i * ((w - 1.0) / 3);
        ware('quader', ...P(lx, 1.88, d / 2 - 0.14), 0.16, 0.2, 0.16, '#2b2d33', 0, ry);
        ware('quader', ...P(lx, 1.88, d / 2 - 0.14), 0.12, 0.14, 0.17, '#ffd98a', 0, ry);
        ware('faden', ...P(lx, 2.045, d / 2 - 0.14), 0.006, 0.13, 0.006, '#2b2d33');
      }
    },
    spielzeug: (P, w, d, ry) => {
      for (const lx of [-0.95, 0, 0.95]) {
        const lz = d / 2 - 0.3;
        ware('quader', ...P(lx - 0.035, 1.3, lz), 0.05, 0.12, 0.06, '#1f2126', 0, ry);
        ware('quader', ...P(lx + 0.035, 1.3, lz), 0.05, 0.12, 0.06, '#1f2126', 0, ry);
        ware('zylinder', ...P(lx, 1.44, lz), 0.075, 0.18, 0.075, lx < 0 ? '#c0392b' : lx > 0 ? '#2e5a8a' : '#2e7d3c');
        ware('zylinder', ...P(lx, 1.5, lz), 0.078, 0.02, 0.078, '#e8b942');
        ware('kugel', ...P(lx, 1.6, lz), 0.065, 0.07, 0.065, '#f1c9a5');
        ware('quader', ...P(lx, 1.59, lz + 0.055), 0.07, 0.02, 0.02, '#f4efe4', 0, ry);
        ware('zylinder', ...P(lx, 1.72, lz), 0.06, 0.14, 0.06, '#1f2126');
        ware('zylinder', ...P(lx, 1.66, lz), 0.064, 0.02, 0.064, '#e8b942');
      }
      for (const [y, versatz] of [[1.44, 0], [1.88, 0.3]]) {
        for (let z = 0; z < 3; z++) {
          const lx = -0.95 + z * 0.95 + versatz * (z - 1);
          const lz = -d / 2 + 0.3;
          const farbe = ['#c0392b', '#2f6fd6', '#f2b632'][(z + (y > 1.6 ? 1 : 0)) % 3];
          ware('quader', ...P(lx - 0.1, y + 0.07, lz), 0.18, 0.1, 0.12, farbe, 0, ry);
          ware('quader', ...P(lx + 0.1, y + 0.1, lz), 0.16, 0.16, 0.12, '#2e7d3c', 0, ry);
          ware('zylinder', ...P(lx + 0.16, y + 0.21, lz), 0.03, 0.08, 0.03, '#1f2126');
          for (const wx of [-0.16, -0.04, 0.06, 0.16]) ware('zylinder', ...P(lx + wx, y + 0.045, lz + 0.065), 0.04, 0.02, 0.04, '#1f2126', Math.PI / 2, ry);
        }
      }
      for (let i = 0; i < 6; i++) {
        const lx = -w / 2 + 0.45 + i * ((w - 0.9) / 5);
        ware('kegel', ...P(lx, 1.87, d / 2 - 0.14), 0.07, 0.14, 0.07, ['#d62b2b', '#f2b632', '#2f6fd6', '#2e9e57'][i % 4], Math.PI);
        ware('faden', ...P(lx, 2.03, d / 2 - 0.14), 0.006, 0.18, 0.006, '#e8e2d0');
      }
    },
    suess: (P, w, d, ry) => {
      for (const lx of [-1.05, -0.35, 0.35, 1.05]) {
        const lz = d / 2 - 0.3;
        ware('zylinder', ...P(lx, 1.33, lz), 0.13, 0.18, 0.13, '#dfe9f2');
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          ware('stange', ...P(lx + Math.cos(a) * 0.06, 1.3, lz + Math.sin(a) * 0.06), 0.9, 0.34, 0.9, '#ffffff', 0, ry + a);
        }
      }
      const lol = ['#e84393', '#f2b632', '#2e9e57', '#6c9bd6', '#d62b2b'];
      for (const y of [1.44, 1.88]) {
        for (let i = 0; i < 8; i++) {
          const lx = -w / 2 + 0.32 + i * ((w - 0.64) / 7);
          ware('faden', ...P(lx, y + 0.12, -d / 2 + 0.3), 0.006, 0.2, 0.006, '#f4efe4');
          ware('zylinder', ...P(lx, y + 0.24, -d / 2 + 0.3), 0.075, 0.02, 0.075, lol[(i + (y > 1.6 ? 2 : 0)) % lol.length], Math.PI / 2, ry);
        }
      }
      for (let i = 0; i < 8; i++) {
        const lx = -w / 2 + 0.35 + i * ((w - 0.7) / 7);
        ware('stange', ...P(lx, 1.7 + (i % 2) * 0.06, d / 2 - 0.14), 0.9, 0.36, 0.9, '#ffffff', 0, ry + (i % 2 ? 0 : Math.PI));
      }
    },
    kakao: (P, w, d, ry) => {
      const mf = ['#d62b2b', '#f4efe4', '#2e7d3c', '#f2b632'];
      let n = 0;
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < 11; i++) {
          const lx = -w / 2 + 1.25 + i * 0.3;
          const lz = d / 2 - 0.42 + r * 0.2;
          if (lx > w / 2 - 0.3) continue;
          ware('zylinder', ...P(lx, 1.3, lz), 0.05, 0.12, 0.05, mf[n++ % mf.length]);
          ware('ring', ...P(lx + 0.055, 1.3, lz), 0.03, 0.03, 0.03, mf[(n + 3) % mf.length], 0, ry);
          if ((i + r) % 3 === 0) ware('kugel', ...P(lx, 1.37, lz), 0.045, 0.03, 0.045, '#fbf7ef');
        }
      }
      ware('zylinder', ...P(-w / 2 + 0.72, 1.46, d / 2 - 0.32), 0.28, 0.44, 0.28, '#3a3d45');
      const [kx, , kz] = P(-w / 2 + 0.72, 0, d / 2 - 0.32);
      rolle(kx, 1.57, kz, 0.3, 0.66, true);
      ware('zylinder', ...P(-w / 2 + 0.72, 1.69, d / 2 - 0.32), 0.3, 0.03, 0.3, '#2b2d33');
      ware('kugel', ...P(-w / 2 + 0.72, 1.72, d / 2 - 0.32), 0.05, 0.05, 0.05, '#e8b942');
      for (const y of [1.44, 1.88]) {
        for (let i = 0; i < 10; i++) {
          const lx = -w / 2 + 0.4 + i * ((w - 0.8) / 9);
          ware('zylinder', ...P(lx, y + 0.08, -d / 2 + 0.3), 0.055, 0.12, 0.055, mf[n++ % mf.length]);
        }
      }
      const [tx, , tz] = P(0.9, 0, -d / 2 + 0.12);
      const tafel = new THREE.Mesh(atlasUV(new THREE.PlaneGeometry(1.1, 0.55), 0, EXTRA_Y, 256, 128), schildMat);
      tafel.position.set(tx, 2.2, tz);
      tafel.rotation.y = ry;
      K.group.add(tafel);
    },
  };

  const budeBei = (x, z) => Math.atan2(-(x - CX), -(z - CZ));
  const BUDEN = [
    { x: -9.2, z: -2.8, tuer: 1, schild: 0, waren: 'crepes', dach: 'rot', farbe: '#8a2f4a', figur: 'herz', tafel: 1 },
    { x: -4.2, z: -7.6, ry: Math.PI / 2, tuer: -1, schild: 1, waren: 'lebkuchen', dach: '#7a3b2e', farbe: '#7a3b2e', figur: 'lebkuchenmann' },
    { x: 4.6, z: -8.0, ry: -Math.PI / 2, tuer: 1, schild: 2, waren: 'kugeln', dach: 'gruen', farbe: '#2f5d45' },
    { x: 8.2, z: -4.5, w: 3.4, tuer: -1, schild: 7, waren: 'kakao', dach: '#2f5d45', farbe: '#2f5d45', tafel: 0 },
    { x: 8.9, z: 1.4, tuer: 1, schild: 3, waren: 'kerzen', dach: 'rot', farbe: '#7a3b2e' },
    { x: 4.0, z: 5.3, tuer: -1, schild: 5, waren: 'suess', dach: 'gruen', farbe: '#8a2f4a', figur: 'zuckerstange' },
    { x: -8.2, z: 2.5, tuer: -1, schild: 4, waren: 'spielzeug', dach: '#8a2f4a', farbe: '#2f5d45', figur: 'nussknacker' },
  ];
  for (const b of BUDEN) {
    if (b.ry === undefined) b.ry = budeBei(b.x, b.z);
    bude(b);
  }

  const wagen = (cx, cz, ry) => {
    const W = platz(cx, cz, ry);
    const P = (lx, y, lz) => { const [x, z] = W(lx, lz); return [x, y, z]; };
    const teil = (lx, y, lz, bw, bh, bd, mat, uv) => {
      const [x, z] = W(lx, lz);
      const m = K.box(x, y, z, bw, bh, bd, mat, { ry, solid: false });
      if (uv) lokaleUV(m, uv);
      return m;
    };
    teil(0, 0.98, 0, 2.2, 0.9, 1.2, holzMat, 0.8);
    teil(0, 1.46, 0, 2.3, 0.06, 1.3, thekeMat);
    teil(0, 0.98, 0.605, 2.0, 0.7, 0.02, matFor('#b8262c', 0.8));
    const [sx, sz] = W(0, 0.62);
    schildPlane(sx, 1.02, sz, 1.8, 0.225, ry, 6);
    for (const wx of [-0.72, 0.72]) {
      for (const s of [-1, 1]) {
        const [x, z] = W(wx, s * 0.66);
        const rad = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 4, 14), matFor('#3a2414', 0.8));
        rad.position.set(x, 0.45, z);
        rad.rotation.y = ry;
        K.group.add(rad);
        ware('zylinder', x, 0.45, z, 0.08, 0.14, 0.08, '#e8b942', Math.PI / 2, ry);
        for (let k = 0; k < 3; k++) ware('quader', x, 0.45, z, 0.035, 0.78, 0.035, '#5e3b25', 0, ry, (k * Math.PI) / 3);
      }
    }
    for (const [px, pz] of [[-1.05, -0.55], [1.05, -0.55], [-1.05, 0.55], [1.05, 0.55]]) {
      const [x, z] = W(px, pz);
      ware('zylinder', x, 2.0, z, 0.035, 1.1, 0.035, '#5e3b25');
    }
    const lenZ = 0.85, steig = 0.32, winkel = Math.atan2(steig, lenZ), laenge = Math.hypot(lenZ, steig);
    for (const seite of [-1, 1]) {
      const [x, z] = W(0, (seite * lenZ) / 2);
      const ebene = new THREE.Mesh(markiseUV(new THREE.BoxGeometry(2.6, 0.05, laenge), 'rot'), markisenMat);
      ebene.position.set(x, 2.55 + steig / 2, z);
      ebene.rotation.set(seite * winkel, ry, 0, 'YXZ');
      K.group.add(ebene);
      const [vx, vz] = W(0, seite * (lenZ + 0.004));
      const v = new THREE.Mesh(behangUV(new THREE.PlaneGeometry(2.6, 0.26), 'rot'), behangMat);
      v.position.set(vx, 2.42, vz);
      v.rotation.y = ry + (seite < 0 ? Math.PI : 0);
      K.group.add(v);
      for (let k = 0; k < 8; k++) {
        const [bx, bz] = W(-1.15 + k * 0.33, seite * (lenZ + 0.05));
        birne(bx, 2.27, bz, WARME_KETTE[k % WARME_KETTE.length], 0.7);
      }
    }
    ware('zylinder', ...P(-0.55, 1.62, 0), 0.26, 0.26, 0.26, '#2b2d33');
    const [tx, , tz] = P(-0.55, 0, 0);
    rolle(tx, 1.88, tz, 0.28, 0.84, true);
    ware('kugel', ...P(-0.55, 1.76, 0), 0.22, 0.05, 0.22, '#8a5226');
    for (let k = 0; k < 12; k++) ware('kugel', ...P(-0.55 + (rnd() - 0.5) * 0.3, 1.79, (rnd() - 0.5) * 0.3), 0.035, 0.025, 0.035, k % 2 ? '#c98a4a' : '#9a6232');
    for (let i = 0; i < 6; i++) {
      const lx = 0.15 + (i % 3) * 0.28, lz = -0.2 + Math.floor(i / 3) * 0.3;
      ware('kegel', ...P(lx, 1.6, lz), 0.07, 0.24, 0.07, i % 2 ? '#f4efe4' : '#d8c29a', Math.PI);
      ware('kugel', ...P(lx, 1.72, lz), 0.06, 0.03, 0.06, '#b87a45');
    }
    for (const s of [-1, 1]) {
      const [x, z] = W(1.55, s * 0.4);
      ware('zylinder', x, 0.62, z, 0.03, 1.0, 0.03, '#5e3b25', 0, ry, 1.1);
    }
    const [gx, , gz] = P(-0.55, 0, 0);
    glanzPunkt(gx, 1.85, gz, 0xff9a4a);
    const [lx, lz] = W(0, 1.3);
    licht(lx, 1.8, lz, 5.0, WARM, 0.9);
    block(cx, 0.73, cz, 2.3, 1.46, 1.3, ry, false);
    stoppZone(cx, cz, ry, -1.2, 1.2, -0.7, 0.7, 2.3, 3.2);
  };
  const wagenPos = [-3.6, 5.5];
  wagen(wagenPos[0], wagenPos[1], budeBei(wagenPos[0], wagenPos[1]));

  const baum = baueTannenbaum({ hoehe: 6.8, topf: false, grob: true, leucht: 2.2, lichtAnzahl: 110, sternLeucht: 1.4, lichtFarben: [0xffe2a0, 0xffd27a, 0xffe9c0], kugelFarben: [0xd62b2b, 0xf2b632, 0xd62b2b, 0xe9e2d0, 0xb3202a] });
  const bl = flach(baum, CX, 0, CZ, 0.3);
  bl.liste.forEach((p, i) => glanzPunkt(p.x, p.y, p.z, bl.farben[i]));
  glanzPunkt(CX, 6.95, CZ, 0xffd46b);
  glanzPunkt(CX, 6.85, CZ, 0xffd46b);
  rolle(CX, 1.5, CZ, 2.0, 3.0, true);
  licht(CX, 2.6, CZ, 10, [1.2, 0.86, 0.46], 0.9);
  for (let i = 0; i < 20; i++) {
    if (i === 15 || i === 5) continue;
    const a0 = (i / 20) * Math.PI * 2, a1 = ((i + 1) / 20) * Math.PI * 2;
    const r = 3.4;
    const ax = CX + Math.cos(a0) * r, az = CZ + Math.sin(a0) * r, bx = CX + Math.cos(a1) * r, bz = CZ + Math.sin(a1) * r;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, lang = Math.hypot(bx - ax, bz - az);
    const ry = Math.atan2(bx - ax, bz - az) - Math.PI / 2;
    const pfosten = [[ax, az]];
    if (i === 4 || i === 14) pfosten.push([bx, bz]);
    for (const [px, pz] of pfosten) {
      K.box(px, 0.38, pz, 0.1, 0.76, 0.1, zaunMat, { solid: false });
      K.box(px, 0.79, pz, 0.14, 0.06, 0.14, schneeMat, { solid: false });
    }
    for (const y of [0.3, 0.62]) K.box(mx, y, mz, lang + 0.04, 0.07, 0.05, zaunMat, { ry, solid: false });
    K.box(mx, 0.67, mz, lang, 0.03, 0.08, schneeMat, { ry, solid: false });
    block(mx, 0.38, mz, lang + 0.1, 0.76, 0.1, ry, true);
  }
  for (const [a, farben] of [[0.6, ['#d62b2b', '#f2c14e']], [2.1, ['#2e7d3c', '#d62b2b']], [3.9, ['#2f6fd6', '#f4efe4']], [5.35, ['#f4efe4', '#d62b2b']]]) {
    const x = CX + Math.cos(a) * 2.5, z = CZ + Math.sin(a) * 2.5;
    geschenk(x, 0, z, 0.52, 0.4, 0.52, a, farben[0], farben[1]);
    geschenk(x + Math.cos(a + 1.6) * 0.44, 0, z + Math.sin(a + 1.6) * 0.44, 0.36, 0.28, 0.36, a + 0.5, farben[1], farben[0]);
    geschenk(x, 0.4, z, 0.32, 0.26, 0.32, a + 0.8, '#8a3ffc', '#f2c14e');
    block(CX + Math.cos(a) * 2.305 - Math.sin(a) * 0.15, 0.33, CZ + Math.sin(a) * 2.305 + Math.cos(a) * 0.15, 1.11, 0.66, 1.2, -a, true);
  }

  const drehteile = [];
  const buntVerschmelzen = (gruppe) => {
    gruppe.updateMatrixWorld(true);
    const zurueck = new THREE.Matrix4().copy(gruppe.matrixWorld).invert();
    const geos = [];
    const alt = [];
    gruppe.traverse((o) => {
      if (!o.isMesh) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(zurueck, o.matrixWorld));
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
      const c = o.material.color;
      const farben = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < farben.length; i += 3) { farben[i] = c.r; farben[i + 1] = c.g; farben[i + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(farben, 3));
      geos.push(g);
      alt.push(o);
    });
    for (const o of alt) o.parent.remove(o);
    gruppe.add(new THREE.Mesh(mergeGeometries(geos, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })));
    for (const g of geos) g.dispose();
  };
  const pyramide = (cx, cz) => {
    const holz = matFor('#6b4428', 0.8);
    const hell = matFor('#f1e2c4', 0.7);
    const rot = matFor('#9a2a2a', 0.7);
    K.cyl(cx, 0.14, cz, 2.5, 2.6, 0.28, holz, { solid: true, seg: 8 });
    K.cyl(cx, 0.2, cz, 2.63, 2.63, 0.06, goldMat, { seg: 8 });
    const stufen = [[0.28, 2.4, 2.15, 2.4], [2.52, 4.1, 1.6, 1.85], [4.22, 5.5, 1.05, 1.3]];
    for (const [y0, y1, rp, rt] of stufen) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = cx + Math.cos(a) * rp, pz = cz + Math.sin(a) * rp;
        K.cyl(px, (y0 + y1) / 2, pz, 0.06, 0.07, y1 - y0, hell, { seg: 6 });
        K.cyl(px, y0 + 0.08, pz, 0.1, 0.1, 0.16, goldMat, { seg: 6 });
        K.cyl(px, y1 - 0.08, pz, 0.1, 0.1, 0.16, goldMat, { seg: 6 });
      }
      K.cyl(cx, y1 + 0.06, cz, rt, rt, 0.12, rot, { seg: 8 });
      K.cyl(cx, y1 + 0.13, cz, rt + 0.02, rt + 0.02, 0.04, goldMat, { seg: 8 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const kx = cx + Math.cos(a) * (rt - 0.12), kz = cz + Math.sin(a) * (rt - 0.12);
        ware('zylinder', kx, y1 + 0.33, kz, 0.05, 0.36, 0.05, '#f7f3ee');
        ware('birne', kx, y1 + 0.56, kz, 0.03, 0.1, 0.03, '#ffcf5a');
        glanzPunkt(kx, y1 + 0.58, kz, 0xffc766);
      }
    }
    K.cyl(cx, 3.415, cz, 0.24, 0.3, 6.27, holz, { seg: 10 });
    rolle(cx, 1.34, cz, 0.3, 2.12, true);
    const teil = (gruppe, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); gruppe.add(m); return m; };
    const kugelG = new THREE.SphereGeometry(1, 7, 5);
    const zylG = new THREE.CylinderGeometry(1, 1, 1, 7);
    const kegelG = new THREE.ConeGeometry(1, 1, 7);
    const f = { rot: matFor('#c0392b', 0.6), weiss: matFor('#f4efe4', 0.7), haut: matFor('#f1c9a5', 0.7), schwarz: matFor('#1f2126', 0.6), braun: matFor('#8a5a36', 0.8), gruen: matFor('#2d7a3c', 0.8), orange: matFor('#f08a24', 0.6) };
    const figur = (g, art) => {
      if (art === 0) {
        teil(g, zylG, f.schwarz, 0, 0.1, 0).scale.set(0.12, 0.2, 0.1);
        teil(g, zylG, f.rot, 0, 0.4, 0).scale.set(0.16, 0.42, 0.14);
        teil(g, zylG, goldMat, 0, 0.24, 0).scale.set(0.165, 0.04, 0.145);
        teil(g, kugelG, f.haut, 0, 0.7, 0).scale.set(0.11, 0.12, 0.11);
        teil(g, kugelG, f.weiss, 0, 0.64, 0.05).scale.set(0.1, 0.07, 0.07);
        teil(g, zylG, f.schwarz, 0, 0.92, 0).scale.set(0.1, 0.26, 0.1);
      } else if (art === 1) {
        teil(g, kugelG, f.rot, 0, 0.32, 0).scale.set(0.22, 0.28, 0.2);
        teil(g, zylG, f.schwarz, 0, 0.32, 0).scale.set(0.225, 0.05, 0.205);
        teil(g, kugelG, f.haut, 0, 0.66, 0).scale.set(0.12, 0.13, 0.12);
        teil(g, kugelG, f.weiss, 0, 0.6, 0.07).scale.set(0.11, 0.11, 0.07);
        teil(g, kegelG, f.rot, 0, 0.9, 0).scale.set(0.12, 0.28, 0.12);
        teil(g, kugelG, f.weiss, 0, 1.05, 0).scale.set(0.04, 0.04, 0.04);
      } else if (art === 2) {
        teil(g, kugelG, f.braun, 0, 0.42, 0).scale.set(0.13, 0.14, 0.3);
        teil(g, zylG, f.braun, 0, 0.62, 0.22).scale.set(0.06, 0.28, 0.06);
        teil(g, kugelG, f.braun, 0, 0.78, 0.28).scale.set(0.07, 0.07, 0.11);
        teil(g, kugelG, f.rot, 0, 0.78, 0.39).scale.set(0.03, 0.03, 0.03);
        for (const s of [-1, 1]) teil(g, zylG, goldMat, s * 0.07, 0.92, 0.24).scale.set(0.015, 0.22, 0.015);
        for (const [lx, lz] of [[-0.06, 0.18], [0.06, 0.18], [-0.06, -0.18], [0.06, -0.18]]) teil(g, zylG, f.braun, lx, 0.15, lz).scale.set(0.025, 0.3, 0.025);
      } else if (art === 3) {
        teil(g, kegelG, f.gruen, 0, 0.42, 0).scale.set(0.24, 0.62, 0.24);
        teil(g, kegelG, f.gruen, 0, 0.66, 0).scale.set(0.17, 0.44, 0.17);
        teil(g, kugelG, goldMat, 0, 0.92, 0).scale.set(0.05, 0.05, 0.05);
      } else {
        teil(g, kugelG, f.weiss, 0, 0.22, 0).scale.set(0.22, 0.22, 0.22);
        teil(g, kugelG, f.weiss, 0, 0.55, 0).scale.set(0.16, 0.16, 0.16);
        teil(g, kugelG, f.weiss, 0, 0.8, 0).scale.set(0.12, 0.12, 0.12);
        const nase = teil(g, kegelG, f.orange, 0, 0.8, 0.15);
        nase.rotation.x = Math.PI / 2;
        nase.scale.set(0.03, 0.1, 0.03);
        teil(g, zylG, f.schwarz, 0, 0.97, 0).scale.set(0.09, 0.14, 0.09);
        teil(g, zylG, f.rot, 0, 0.69, 0).scale.set(0.14, 0.04, 0.14);
      }
    };
    const dreh = new THREE.Group();
    dreh.position.set(cx, 0, cz);
    const teller = (y, r, arten, s, scheibe) => {
      const g = new THREE.Group();
      g.position.set(0, y, 0);
      if (scheibe) teil(g, new THREE.CylinderGeometry(scheibe, scheibe, 0.05, 16), matFor('#8a5a36', 0.7), 0, 0.025, 0);
      const bodenY = scheibe ? 0.05 : 0;
      arten.forEach((art, i) => {
        const a = (i / arten.length) * Math.PI * 2;
        const fg = new THREE.Group();
        fg.position.set(Math.cos(a) * r, bodenY, Math.sin(a) * r);
        fg.rotation.y = art === 2 ? Math.PI - a : Math.PI / 2 - a;
        fg.scale.setScalar(s);
        figur(fg, art);
        g.add(fg);
      });
      dreh.add(g);
    };
    teller(0.28, 1.45, [0, 1, 2, 4, 0, 1, 2, 4], 1.0, 1.95);
    teller(2.52, 1.05, [2, 3, 2, 3, 2, 3], 0.75);
    teller(4.22, 0.62, [3, 3, 3, 3], 0.6);
    const propeller = new THREE.Group();
    propeller.position.set(0, 6.55, 0);
    teil(propeller, zylG, holz, 0, 0, 0).scale.set(0.3, 0.25, 0.3);
    teil(propeller, kugelG, goldMat, 0, 0.3, 0).scale.set(0.18, 0.18, 0.18);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const blatt = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.42), hell);
      blatt.position.set(Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15);
      blatt.rotation.set(0.42, -a, 0, 'YXZ');
      propeller.add(blatt);
    }
    dreh.add(propeller);
    buntVerschmelzen(dreh);
    K.group.add(dreh);
    drehteile.push(dreh);
    stoppZone(cx, cz, 0, -2.7, 2.7, -2.7, 2.7, 2.1, 8);
    licht(cx, 3.2, cz, 5.5, [1.0, 0.7, 0.4], 0.8);
  };
  pyramide(-16.5, -8.5);

  const lebkuchenhaus = (cx, cz, ry) => {
    const T = platz(cx, cz, ry);
    const P = (lx, y, lz) => { const [x, z] = T(lx, lz); return [x, y, z]; };
    const B = 4.4, D = 3.6, H = 2.7, WS = 0.22, TUER = 1.3;
    const wandMat = K.mat({ map: lebkuchenTex, roughness: 0.9 });
    const guss = matFor('#fbf7ef', 0.6);
    const teil = (lx, y, lz, w, h, d, mat, solid, uv) => {
      const [x, z] = T(lx, lz);
      const m = K.box(x, y, z, w, h, d, mat, { ry, solid });
      if (uv) lokaleUV(m, uv);
      return m;
    };
    teil(0, 0.05, 0, B, 0.1, D, matFor('#7a4520', 0.9), true);
    teil(0, H / 2, -D / 2 + WS / 2, B, H, WS, wandMat, true, 2.2);
    for (const s of [-1, 1]) teil(s * (B / 2 - WS / 2), H / 2, 0, WS, H, D, wandMat, true, 2.2);
    const seg = (B - TUER) / 2;
    for (const s of [-1, 1]) teil(s * (TUER / 2 + seg / 2), H / 2, D / 2 - WS / 2, seg, H, WS, wandMat, true, 2.2);
    teil(0, H - 0.3, D / 2 - WS / 2, TUER, 0.6, WS, wandMat, true, 2.2);
    for (const [lx, y, lz, w, h, d] of [
      [0, 0.07, D / 2 + 0.02, B + 0.08, 0.14, 0.08], [0, H - 0.03, D / 2 + 0.02, B + 0.08, 0.1, 0.08],
      [-B / 2 - 0.01, H / 2, D / 2 + 0.01, 0.1, H, 0.1], [B / 2 + 0.01, H / 2, D / 2 + 0.01, 0.1, H, 0.1],
      [-B / 2 - 0.01, H / 2, -D / 2 - 0.01, 0.1, H, 0.1], [B / 2 + 0.01, H / 2, -D / 2 - 0.01, 0.1, H, 0.1],
      [-TUER / 2 - 0.03, (H - 0.6) / 2, D / 2 + 0.01, 0.08, H - 0.6, 0.06], [TUER / 2 + 0.03, (H - 0.6) / 2, D / 2 + 0.01, 0.08, H - 0.6, 0.06],
      [0, H - 0.63, D / 2 + 0.01, TUER + 0.14, 0.08, 0.06],
    ]) teil(lx, y, lz, w, h, d, guss, false);
    const fensterMatL = new THREE.MeshBasicMaterial({ color: 0xffc766 });
    const rahmenGeo = new THREE.TorusGeometry(0.36, 0.06, 4, 14);
    const fensterGeo = new THREE.CircleGeometry(0.34, 14);
    const rundfenster = (lx, lz, dreh) => {
      const [fx, fz] = T(lx, lz);
      const fm = new THREE.Mesh(fensterGeo, fensterMatL);
      fm.position.set(fx, 1.55, fz);
      fm.rotation.y = ry + dreh;
      K.group.add(fm);
      const rm = new THREE.Mesh(rahmenGeo, guss);
      rm.position.set(fx, 1.55, fz);
      rm.rotation.y = ry + dreh;
      K.group.add(rm);
      glanzPunkt(fx, 1.55, fz, 0xffc766);
      const [ax, az] = platz(fx, fz, ry + dreh)(0, 0.9);
      licht(ax, 1.55, az, 3.2, WARM, 0.45);
    };
    for (const s of [-1, 1]) {
      rundfenster(s * 1.43, D / 2 + 0.012, 0);
      rundfenster(s * (B / 2 + 0.012), 0.2, (s * Math.PI) / 2);
      const [kx, kz] = T(s * 0.95, D / 2 + 0.12);
      ware('stange', kx, 0, kz, 2.2, 1.9, 2.2, '#ffffff', 0, ry + (s > 0 ? Math.PI : 0));
      const [kbx, kbz] = T(s * 0.95, D / 2 + 0.145);
      block(kbx, 0.95, kbz, 0.34, 1.9, 0.29, ry, true);
    }
    const lenX = B / 2 + 0.4;
    const steig = 1.45;
    const winkel = Math.atan2(steig, lenX);
    const laenge = Math.hypot(lenX, steig) + 0.05;
    const gussMat = K.mat({ map: zuckergussTex, roughness: 0.55 });
    for (const s of [-1, 1]) {
      const [x, z] = T((s * lenX) / 2, 0);
      const dachM = new THREE.Mesh(new THREE.BoxGeometry(laenge, 0.24, D + 0.7), gussMat);
      dachM.position.set(x, H + steig / 2 - 0.1, z);
      dachM.rotation.set(0, ry, -s * winkel, 'YXZ');
      K.group.add(dachM);
      for (let k = 0; k < 10; k++) {
        const lz = -D / 2 - 0.3 + (k / 9) * (D + 0.6);
        const [gx, gz] = T(s * (lenX - 0.02), lz);
        ware('kegel', gx, H - 0.26, gz, 0.07, 0.24, 0.07, '#fbf7ef', Math.PI);
      }
    }
    const giebelF = new THREE.Shape();
    giebelF.moveTo(-B / 2, H);
    giebelF.lineTo(B / 2, H);
    giebelF.lineTo(0, H + (B / 2) * (steig / lenX) - 0.03);
    giebelF.closePath();
    const gGeo = new THREE.ShapeGeometry(giebelF);
    const gUV = gGeo.attributes.uv;
    const gPos = gGeo.attributes.position;
    for (let k = 0; k < gPos.count; k++) gUV.setXY(k, gPos.getX(k) / 2.2, gPos.getY(k) / 2.2);
    const giebelMat = K.mat({ map: lebkuchenTex, roughness: 0.9, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const [x, z] = T(0, s * (D / 2 - 0.01));
      const m = new THREE.Mesh(gGeo, giebelMat);
      m.position.set(x, 0, z);
      m.rotation.y = ry;
      K.group.add(m);
    }
    const bonbons = ['#e84393', '#2e9e57', '#f2c14e', '#6c9bd6', '#d62b2b'];
    for (let k = 0; k < 12; k++) {
      const lz = -D / 2 - 0.2 + (k / 11) * (D + 0.4);
      ware('kugel', ...P(0, H + steig + 0.17, lz), 0.14, 0.12, 0.14, bonbons[k % bonbons.length]);
    }
    const [ksx, ksz] = T(1.1, -0.6);
    const schlot = K.box(ksx, 3.95, ksz, 0.5, 1.1, 0.5, wandMat, { ry });
    schlot.userData.kletterfrei = true;
    lokaleUV(schlot, 2.2);
    K.box(ksx, 4.55, ksz, 0.62, 0.14, 0.62, guss, { ry, solid: false });
    rauchQuellen.push({ x: ksx, y: 4.65, z: ksz });
    const prisma = new THREE.Shape();
    prisma.moveTo(-lenX, 2.55);
    prisma.lineTo(lenX, 2.55);
    prisma.lineTo(lenX, 2.72);
    prisma.lineTo(0, H + steig + 0.05);
    prisma.lineTo(-lenX, 2.72);
    prisma.closePath();
    const pG = new THREE.ExtrudeGeometry(prisma, { depth: D + 0.7, bevelEnabled: false });
    pG.translate(0, 0, -(D + 0.7) / 2);
    const dachKoll = new THREE.Mesh(pG, unsichtbar);
    dachKoll.position.set(cx, 0, cz);
    dachKoll.rotation.y = ry;
    dachKoll.visible = false;
    K.group.add(dachKoll);
    K.collisionMeshes.push(dachKoll);
    stoppZone(cx, cz, ry, -B / 2 + 0.25, B / 2 - 0.25, -D / 2 + 0.25, D / 2 - 0.25, 1.75, H - 0.02);
    const [fx, fz] = T(0, -D / 2 + 0.4);
    const kamin = K.box(fx, 0.45, fz, 1.3, 0.9, 0.5, wandMat, { ry, solid: false });
    lokaleUV(kamin, 2.2);
    K.box(...P(0, 0.93, -D / 2 + 0.38), 1.44, 0.08, 0.6, guss, { ry, solid: false });
    K.box(...P(0, 0.4, -D / 2 + 0.64), 0.7, 0.5, 0.02, new THREE.MeshBasicMaterial({ color: 0xff9a4a }), { ry, solid: false });
    glanzPunkt(...P(0, 0.42, -D / 2 + 0.75), 0xff9a4a);
    const [ix, iz] = T(0, 0);
    licht(ix, 1.2, iz, 3.0, FEUER, 0.9);
    block(fx, 0.47, fz, 1.3, 0.94, 0.5, ry, false);
    const [tx, tz] = T(-1.1, 0.3);
    ware('zylinder', tx, 0.72, tz, 0.42, 0.06, 0.42, '#7a4520');
    ware('zylinder', tx, 0.4, tz, 0.07, 0.6, 0.07, '#5a3218');
    ware('zylinder', tx, 0.79, tz, 0.08, 0.1, 0.08, '#d62b2b');
    block(tx, 0.375, tz, 0.84, 0.75, 0.84, ry, false);
    for (let k = 0; k < 5; k++) {
      const [x, z] = T(((k % 3) - 1) * 0.45, D / 2 + 0.55 + k * 0.4);
      ware('zylinder', x, 0.015, z, 0.2, 0.03, 0.2, bonbons[k % bonbons.length]);
    }
    for (const [lx, lz, fl] of [[-2.0, 2.5, '#e84393'], [1.9, 2.8, '#6c9bd6'], [-1.6, 3.4, '#f2c14e']]) {
      const [x, z] = T(lx, lz);
      ware('faden', x, 0.6, z, 0.035, 1.2, 0.035, '#f4efe4');
      ware('zylinder', x, 1.35, z, 0.3, 0.07, 0.3, fl, Math.PI / 2, ry);
      ware('zylinder', x, 1.35, z, 0.18, 0.075, 0.18, '#fbf7ef', Math.PI / 2, ry);
    }
  };
  lebkuchenhaus(-17.4, 0.8, Math.PI / 2);

  const rentierSchlitten = (cx, cz, ry) => {
    const T = platz(cx, cz, ry);
    const P = (lx, y, lz) => { const [x, z] = T(lx, lz); return [x, y, z]; };
    const profil = new THREE.Shape();
    profil.moveTo(-1.25, 0.35);
    profil.bezierCurveTo(-1.45, 0.8, -1.45, 1.35, -1.2, 1.5);
    profil.lineTo(-0.95, 1.45);
    profil.bezierCurveTo(-0.9, 1.1, -0.6, 0.95, -0.2, 0.95);
    profil.lineTo(0.55, 0.95);
    profil.bezierCurveTo(0.95, 0.95, 1.05, 1.35, 1.3, 1.5);
    profil.bezierCurveTo(1.55, 1.62, 1.62, 1.35, 1.42, 1.25);
    profil.bezierCurveTo(1.3, 0.9, 1.25, 0.55, 1.05, 0.35);
    profil.closePath();
    const koerperG = new THREE.ExtrudeGeometry(profil, { depth: 1.3, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: 6 });
    koerperG.translate(0, 0, -0.65);
    const koerper = new THREE.Mesh(koerperG, matFor('#b8262c', 0.5));
    koerper.position.set(cx, 0, cz);
    koerper.rotation.y = ry;
    K.group.add(koerper);
    const [sx, sz] = T(-0.25, 0);
    K.box(sx, 0.98, sz, 1.3, 0.1, 1.24, matFor('#7a1b21', 0.9), { ry, solid: false });
    for (const s of [-1, 1]) {
      const [lx, lz] = T(0.1, s * 0.69);
      K.box(lx, 1.12, lz, 2.2, 0.06, 0.03, goldMat, { ry, solid: false });
    }
    for (const s of [-1, 1]) {
      const kufe = new THREE.CurvePath();
      kufe.add(new THREE.LineCurve3(new THREE.Vector3(-1.5, 0.06, 0), new THREE.Vector3(1.2, 0.06, 0)));
      kufe.add(new THREE.CubicBezierCurve3(new THREE.Vector3(1.2, 0.06, 0), new THREE.Vector3(1.75, 0.06, 0), new THREE.Vector3(1.9, 0.55, 0), new THREE.Vector3(1.6, 0.6, 0)));
      const km = new THREE.Mesh(new THREE.TubeGeometry(kufe, 12, 0.04, 5, false), goldMat);
      const [kx, kz] = T(0, s * 0.58);
      km.position.set(kx, 0, kz);
      km.rotation.y = ry;
      K.group.add(km);
      for (const lx of [-0.9, 0, 0.8]) ware('zylinder', ...P(lx, 0.2, s * 0.58), 0.03, 0.3, 0.03, '#e8b942');
    }
    ware('kugel', ...P(-0.5, 1.45, 0.2), 0.42, 0.52, 0.4, '#8a6a44');
    ware('kugel', ...P(-0.5, 1.95, 0.2), 0.12, 0.09, 0.12, '#6b4f30');
    ware('kugel', ...P(-0.45, 1.35, -0.32), 0.34, 0.42, 0.32, '#c0392b');
    const [gx, gz] = T(0.28, 0.22);
    geschenk(gx, 0.97, gz, 0.34, 0.3, 0.34, ry + 0.3, '#2e7d3c', '#f2c14e');
    const [g2x, g2z] = T(0.22, -0.3);
    geschenk(g2x, 0.97, g2z, 0.28, 0.24, 0.28, ry - 0.2, '#2f6fd6', '#f4efe4');
    const B2 = (lx, y, len, h) => { const [x, z] = T(lx, 0); block(x, y, z, len, h, 1.45, ry, false); };
    B2(0.085, 0.475, 3.07, 0.95);
    B2(-1.2, 1.225, 0.5, 0.55);
    B2(-0.5, 1.425, 0.9, 0.95);
    B2(1.085, 1.285, 1.07, 0.67);
    const rentier = (lx, lz, roteNase) => {
      const Q = (x, y, z) => P(lx + x, y, lz + z);
      const braun = '#8a5a36';
      ware('kugel', ...Q(0, 0.98, 0), 0.52, 0.3, 0.25, braun, 0, ry);
      ware('kugel', ...Q(0.4, 1.08, 0), 0.2, 0.24, 0.2, '#f1e2c4', 0, ry);
      ware('quader', ...Q(0.5, 1.3, 0), 0.16, 0.44, 0.16, braun, 0, ry, -0.5);
      ware('kugel', ...Q(0.68, 1.55, 0), 0.19, 0.12, 0.12, braun, 0, ry);
      ware('kugel', ...Q(0.86, 1.52, 0), 0.06, 0.06, 0.06, roteNase ? '#ff2a2a' : '#1f2126');
      if (roteNase) glanzPunkt(...Q(0.9, 1.52, 0), 0xff4a3a);
      for (const s of [-1, 1]) {
        ware('kegel', ...Q(0.62, 1.66, s * 0.08), 0.04, 0.12, 0.03, braun, 0, ry, -s * 0.8);
        ware('zylinder', ...Q(0.6, 1.83, s * 0.1), 0.02, 0.36, 0.02, '#d8b88a', s * 0.35, ry, 0.2);
        ware('zylinder', ...Q(0.64, 1.95, s * 0.2), 0.016, 0.2, 0.016, '#d8b88a', s * 0.9, ry, 0.2);
        ware('zylinder', ...Q(0.72, 1.9, s * 0.12), 0.016, 0.16, 0.016, '#d8b88a', 0, ry, -0.6);
        ware('quader', ...Q(0.05, 1.0, s * 0.25), 0.1, 0.34, 0.02, '#c0392b', 0, ry);
        ware('kugel', ...Q(0.3, 1.18, s * 0.17), 0.04, 0.04, 0.04, '#e8b942');
      }
      for (const [x, z, kipp] of [[0.32, -0.12, -0.25], [0.32, 0.12, 0.1], [-0.36, -0.12, 0.2], [-0.36, 0.12, -0.15]]) {
        ware('zylinder', ...Q(x, 0.46, z), 0.04, 0.72, 0.04, braun, 0, ry, kipp);
        ware('zylinder', ...Q(x + Math.sin(kipp) * 0.36, 0.06, z), 0.05, 0.08, 0.05, '#2b1a10');
      }
      ware('kugel', ...Q(-0.52, 1.08, 0), 0.07, 0.07, 0.06, '#f4efe4');
    };
    rentier(2.6, -0.42, false);
    rentier(2.6, 0.42, false);
    rentier(4.1, -0.42, true);
    rentier(4.1, 0.42, false);
    const [rx, rz] = T(3.35, 0);
    block(rx, 0.62, rz, 2.65, 1.24, 1.34, ry, false);
    for (const s of [-1, 1]) {
      const [ax, az] = T(1.4, s * 0.3);
      const [bx2, bz2] = T(4.3, s * 0.3);
      ware('faden', (ax + bx2) / 2, 1.0, (az + bz2) / 2, 0.012, Math.hypot(bx2 - ax, bz2 - az), 0.012, '#6b3e22', 0, ry, Math.PI / 2);
    }
  };
  rentierSchlitten(17.0, -2.5, Math.PI / 2);

  const riesenGeschenk = (x, z, b, h, ry, farbe, band, oben) => {
    geschenk(x, 0, z, b, h, b, ry, farbe, band);
    block(x, h / 2, z, b, h, b, ry, false);
    if (oben) {
      const [b2, h2, ry2, f2, band2] = oben;
      geschenk(x, h, z, b2, h2, b2, ry2, f2, band2);
      block(x, h + h2 / 2, z, b2, h2, b2, ry2, false);
    }
  };
  riesenGeschenk(-3.6, -12.8, 1.1, 0.9, 0.3, '#c0392b', '#f2c14e', [0.6, 0.5, -0.2, '#2e7d3c', '#f4efe4']);
  riesenGeschenk(-2.2, -14.6, 0.75, 0.65, -0.4, '#2f6fd6', '#f4efe4');

  const tasse = (x, z, ry) => {
    const rot = matFor('#c0392b', 0.45);
    K.cyl(x, 0.55, z, 0.52, 0.46, 1.1, rot, { seg: 20 });
    K.cyl(x, 0.62, z, 0.508, 0.5, 0.16, matFor('#f4efe4', 0.6), { seg: 20 });
    K.cyl(x, 1.07, z, 0.47, 0.47, 0.04, matFor('#5a3218', 0.7), { seg: 20 });
    statisch(WAREN.halbkugel.geo, x, 1.07, z, 0.34, 0.26, 0.34, matFor('#fbf7ef', 0.6));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3;
      ware('quader', x + Math.cos(a) * 0.33, 1.13, z + Math.sin(a) * 0.33, 0.12, 0.11, 0.12, k % 2 ? '#fbf7ef' : '#f6c9d6', 0, a);
    }
    const T = platz(x, z, ry);
    const [hx, hz] = T(0.5, 0);
    const henkel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 16, Math.PI), rot);
    henkel.position.set(hx, 0.6, hz);
    henkel.rotation.set(0, ry, -Math.PI / 2, 'YXZ');
    K.group.add(henkel);
    const [hbx, hbz] = T(0.66, 0);
    block(hbx, 0.6, hbz, 0.34, 0.66, 0.16, ry, true);
    const [sx, sz] = T(-0.15, 0.12);
    ware('stange', sx, 0.95, sz, 1.4, 0.85, 1.4, '#ffffff', 0.25, ry + 2.2, 0.15);
    rolle(x, 0.55, z, 0.52, 1.1, false);
  };
  {
    const b = BUDEN[3];
    const [mx, mz] = platz(b.x, b.z, b.ry)(2.55, 0.9);
    tasse(mx, mz, b.ry);
  }

  const tisch = (x, z) => {
    K.cyl(x, 0.02, z, 0.28, 0.3, 0.04, matFor('#2b2d33', 0.6), { seg: 14 });
    K.cyl(x, 0.54, z, 0.05, 0.05, 1.0, matFor('#2b2d33', 0.6));
    K.cyl(x, 1.05, z, 0.46, 0.46, 0.05, holzMat, { seg: 18 });
    K.cyl(x, 0.99, z, 0.47, 0.47, 0.14, matFor('#b8262c', 0.9), { seg: 18 });
    rolle(x, 0.54, z, 0.47, 1.08, false);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + x;
      ware('zylinder', x + Math.cos(a) * 0.22, 1.13, z + Math.sin(a) * 0.22, 0.05, 0.11, 0.05, ['#d62b2b', '#f4efe4', '#2e7d3c'][k]);
    }
  };
  {
    const b = BUDEN[3];
    const W = platz(b.x, b.z, b.ry);
    for (const [lx, lz] of [[0.3, 3.2], [2.4, 2.6]]) {
      const [x, z] = W(lx, lz);
      tisch(x, z);
    }
  }

  const laterne = (x, z) => {
    K.cyl(x, 0.15, z, 0.16, 0.2, 0.3, eisenMat, { seg: 6 });
    K.cyl(x, 1.75, z, 0.055, 0.055, 3.0, eisenMat, { seg: 6 });
    K.box(x, 3.3, z, 0.3, 0.42, 0.3, eisenMat, { solid: false });
    K.box(x, 3.3, z, 0.24, 0.34, 0.31, lampenGlas, { solid: false });
    K.box(x, 3.3, z, 0.31, 0.34, 0.24, lampenGlas, { solid: false });
    K.cyl(x, 3.6, z, 0.02, 0.26, 0.2, eisenMat, { seg: 6 });
    K.cyl(x, 3.66, z, 0.01, 0.2, 0.1, schneeMat, { seg: 6 });
    for (let k = 0; k < 10; k++) {
      const a = k * 1.3, y = 1.2 + k * 0.16;
      const s = 0.07 + rnd() * 0.03;
      ware('nadel', x + Math.cos(a) * 0.09, y, z + Math.sin(a) * 0.09, s, s, s, k % 3 ? '#2c6e3a' : '#357f45', rnd() * 3, rnd() * 3, rnd() * 3);
    }
    for (const s of [-1, 1]) ware('ring', x + s * 0.07, 2.08, z + 0.07, 0.07, 0.05, 0.05, '#d62b2b', 0, 0.78, s * 0.8);
    ware('quader', x, 1.96, z + 0.09, 0.04, 0.2, 0.02, '#d62b2b', 0, 0.78);
    glanzPunkt(x, 3.3, z, 0xffc766);
    licht(x, 3.2, z, 7.6, WARM, 1.15);
    rolle(x, 1.7, z, 0.12, 3.4, true);
  };
  const LAT = {
    a36: [10.0, 4.6], a78: [2.6, 8.4], a100: [-2.2, 8.5], a174: [-12.3, 0.0], a208: [-10.9, -5.5],
    a250: [-4.2, -10.0], a290: [4.4, -10.3], a317: [8.9, -7.5], a356: [12.4, -1.7],
    stegW: [5.9, 11.5], stegO: [9.6, 11.5], endeW: [STEG.x0 - 0.05, 18.9], endeO: [STEG.x1 + 0.05, 18.9], kapelle: [12.9, -7.4],
  };
  for (const k of Object.keys(LAT)) laterne(LAT[k][0], LAT[k][1]);

  const kette = (ax, ay, az, bx, by, bz, durchhang, abstand, groesse) => {
    const p = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t - durchhang * Math.sin(Math.PI * t), az + (bz - az) * t];
    const laenge = Math.hypot(bx - ax, by - ay, bz - az);
    const anzahl = Math.max(2, Math.floor(laenge / abstand));
    for (let k = 1; k < anzahl; k++) {
      const [x, y, z] = p(k / anzahl);
      birne(x, y - 0.07, z, WARME_KETTE[k % WARME_KETTE.length], groesse || 1);
    }
    return p;
  };
  const latKette = (a, b, durch) => kette(LAT[a][0], 3.5, LAT[a][1], LAT[b][0], 3.5, LAT[b][1], durch || 0.55, 0.42, 1.0);
  for (const [a, b] of [['a36', 'a78'], ['a78', 'a100'], ['a174', 'a208'], ['a208', 'a250'], ['a290', 'a317'], ['a317', 'a356'], ['a356', 'a36'], ['stegW', 'endeW'], ['stegO', 'endeO'], ['a317', 'kapelle']]) latKette(a, b);
  for (const k of ['a36', 'a100', 'a174', 'a250', 'a356']) kette(CX, 6.1, CZ, LAT[k][0], 3.5, LAT[k][1], 0.7, 0.5, 1.05);

  const torbogen = (cx, cz, breite) => {
    for (const s of [-1, 1]) {
      const x = cx + (s * breite) / 2;
      K.cyl(x, 1.9, cz, 0.17, 0.2, 3.8, matFor('#6b4428', 0.9), { seg: 10 });
      K.cyl(x, 3.83, cz, 0.21, 0.21, 0.08, schneeMat, { seg: 10 });
      rolle(x, 1.9, cz, 0.2, 3.8, true);
    }
    K.box(cx, 3.62, cz, breite + 0.7, 0.26, 0.3, matFor('#5e3b25', 0.9), { solid: false });
    K.box(cx, 3.79, cz, breite + 0.74, 0.08, 0.36, schneeMat, { solid: false });
    for (const s of [-1, 1]) {
      schildPlane(cx, 3.08, cz + s * 0.03, 3.0, 0.375, s > 0 ? 0 : Math.PI, 9);
      for (const k of [-1, 1]) ware('faden', cx + k * 1.3, 3.36, cz, 0.012, 0.2, 0.012, '#2b2d33');
    }
    K.box(cx, 3.08, cz, 3.0, 0.36, 0.04, matFor('#6b1f24', 0.8), { solid: false });
    const n = 44;
    for (let i = 0; i <= n; i++) {
      const lx = -breite / 2 - 0.3 + (i / n) * (breite + 0.6);
      const durch = Math.sin((i / n) * Math.PI * 3);
      for (const dz of [-0.17, 0.17]) {
        const s = 0.1 + rnd() * 0.04;
        ware('nadel', cx + lx, 3.5 - Math.abs(durch) * 0.12, cz + dz, s, s, s, i % 3 ? '#2c6e3a' : '#357f45', rnd() * 3, rnd() * 3, rnd() * 3);
      }
      if (i % 3 === 1) for (const dz of [-0.22, 0.22]) birne(cx + lx, 3.4 - Math.abs(durch) * 0.12, cz + dz, WARME_KETTE[i % WARME_KETTE.length], 1.1);
    }
    ware('stern', cx, 4.25, cz, 0.42, 0.42, 0.42, '#ffd24a');
    glanzPunkt(cx, 4.25, cz + 0.3, 0xffd46b);
    glanzPunkt(cx, 4.25, cz - 0.3, 0xffd46b);
    licht(cx, 3.3, cz, 4.5, WARM, 0.55);
  };
  torbogen(1.3, -10.6, 4.2);

  const feuerTeile = [];
  const funkenQuelle = [-7.2, 0.5, 8.4];
  const feuerstelle = (cx, cz) => {
    for (let k = 0; k < 13; k++) {
      const a = (k / 13) * Math.PI * 2;
      const s = 0.2 + rnd() * 0.08;
      ware('kugel', cx + Math.cos(a) * 0.72, s * 0.6, cz + Math.sin(a) * 0.72, s, s * 0.8, s, '#7b7f88', rnd() * 3, rnd() * 3, rnd() * 3);
    }
    ware('zylinder', cx, 0.03, cz, 0.62, 0.05, 0.62, '#2a2420');
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI + 0.3;
      ware('zylinder', cx + Math.cos(a) * 0.1, 0.16, cz + Math.sin(a) * 0.1, 0.07, 0.9, 0.07, '#5e3b25', Math.PI / 2 - 0.3, a + Math.PI / 2);
    }
    const g = new THREE.Group();
    g.position.set(cx, 0.1, cz);
    const glut = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), new THREE.MeshBasicMaterial({ color: 0xff5a10 }));
    glut.rotation.x = -Math.PI / 2;
    glut.position.set(cx, 0.12, cz);
    K.group.add(glut);
    const flammen = [];
    const fc = new THREE.Color();
    for (const [r, h, farbe, dx, dz] of [
      [0.34, 0.95, 0xff5a12, 0, 0], [0.26, 0.75, 0xff8a24, 0.12, -0.08], [0.24, 0.7, 0xff7a1c, -0.14, 0.1], [0.2, 0.62, 0xff9a30, 0.05, 0.16],
      [0.18, 0.55, 0xffb040, -0.08, -0.14], [0.16, 0.6, 0xffd060, 0.02, 0.02], [0.1, 0.42, 0xfff0b0, 0, 0],
    ]) {
      const kg = new THREE.ConeGeometry(r, h, 7, 1, true).toNonIndexed();
      kg.translate(dx, h / 2, dz);
      fc.setHex(farbe);
      const n = kg.attributes.position.count;
      const cols = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { cols[i * 3] = fc.r; cols[i * 3 + 1] = fc.g; cols[i * 3 + 2] = fc.b; }
      kg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      kg.deleteAttribute('uv');
      flammen.push(kg);
    }
    const flammenMesh = new THREE.Mesh(mergeGeometries(flammen, false), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    flammenMesh.userData.basis = 1;
    g.add(flammenMesh);
    feuerTeile.push(flammenMesh);
    K.group.add(g);
    glanzPunkt(cx, 0.35, cz, 0xff8a2a);
    glanzPunkt(cx, 0.6, cz, 0xffa040);
    glanzPunkt(cx + 0.2, 0.45, cz, 0xff7a20);
    glanzPunkt(cx - 0.2, 0.45, cz + 0.1, 0xff9a30);
    licht(cx, 0.8, cz, 8.2, FEUER, 1.7);
    rolle(cx, 0.5, cz, 0.9, 1.0, true);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const x = cx + Math.cos(a) * 2.05, z = cz + Math.sin(a) * 2.05;
      const ry = -a;
      const T = platz(x, z, ry);
      K.cyl(x, 0.3, z, 0.21, 0.21, 1.5, matFor('#7a4c2c', 0.9), { seg: 9 }).rotation.set(Math.PI / 2, ry, 0, 'YXZ');
      const [sx, sz] = T(0, 0);
      K.box(sx, 0.5, sz, 0.18, 0.05, 1.3, schneeMat, { ry, solid: false });
      block(x, 0.26, z, 0.44, 0.52, 1.5, ry, false);
    }
  };
  feuerstelle(-7.2, 8.4);

  const steg = () => {
    const { x0, x1, z0, z1 } = STEG;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const deck = K.box(cx, 0.08, cz, x1 - x0, 0.12, z1 - z0, holzMat);
    const uv = deck.geometry.attributes.uv, p = deck.geometry.attributes.position, n = deck.geometry.attributes.normal;
    for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, p.getZ(i) / 0.9, p.getX(i) / 0.9);
    for (const x of [x0 + 0.08, x1 - 0.08]) K.box(x, 0.145, cz, 0.12, 0.01, z1 - z0 - 0.1, schneeMat, { solid: false });
    const seilMat = matFor('#c9b48a', 0.9);
    for (const x of [x0 - 0.02, x1 + 0.02]) {
      const pfosten = [];
      for (let z = 12.6; z <= z1 + 0.01; z += 1.72) {
        K.cyl(x, -0.25, z, 0.1, 0.11, 1.9, holzDunkelMat, { seg: 8 });
        K.cyl(x, 0.72, z, 0.12, 0.12, 0.06, schneeMat, { seg: 8 });
        pfosten.push(z);
      }
      const kurve = [];
      for (let i = 0; i < pfosten.length - 1; i++) {
        for (let k = 0; k < 6; k++) {
          const t = k / 6;
          kurve.push(new THREE.Vector3(x, 0.6 - Math.sin(t * Math.PI) * 0.14, pfosten[i] + (pfosten[i + 1] - pfosten[i]) * t));
        }
      }
      kurve.push(new THREE.Vector3(x, 0.6, pfosten[pfosten.length - 1]));
      K.group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kurve), kurve.length, 0.022, 4, false), seilMat));
    }
    for (const z of [13.2, 16.3]) {
      K.cyl(cx, -0.5, z, 0.12, 0.12, 1.2, holzDunkelMat, { seg: 8 });
    }
    kiste(x0 + 0.33, 15.2, 0, [[0.8, 0.7, 0.8, 0], [0.62, 0.5, 0.62, 0.3]]);
    fass(x1 - 0.7, 16.9);
    bank(cx, z1 - 0.62, Math.PI);
    block(cx, 0.5, z1 - 0.17, x1 - x0 + 0.1, 1.0, 0.46, 0, true);
    for (const s of [-1, 1]) block(cx + s * 1.06, 0.5, z1 - 0.55, 0.52, 1.0, 0.3, 0, true);
    boot(10.5, 17.6, 0.12);
  };
  const boot = (bx, bz, ry) => {
    const form = new THREE.Shape();
    form.moveTo(-1.35, 0.25);
    form.quadraticCurveTo(-1.2, -0.3, -0.6, -0.35);
    form.lineTo(0.7, -0.35);
    form.quadraticCurveTo(1.3, -0.3, 1.55, 0.3);
    form.lineTo(-1.35, 0.25);
    const g = new THREE.ExtrudeGeometry(form, { depth: 1.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1, curveSegments: 8 });
    g.translate(0, 0, -0.55);
    const rumpf = new THREE.Mesh(g, matFor('#7a4a2a', 0.8));
    rumpf.position.set(bx, -0.36, bz);
    rumpf.rotation.y = ry + Math.PI / 2;
    K.group.add(rumpf);
    const T = platz(bx, bz, ry + Math.PI / 2);
    const [ix, iz] = T(0.05, 0);
    K.box(ix, -0.13, iz, 2.4, 0.06, 0.95, schneeMat, { ry: ry + Math.PI / 2, solid: false });
    for (const lx of [-0.5, 0.45]) {
      const [sx, sz] = T(lx, 0);
      K.box(sx, -0.08, sz, 0.16, 0.06, 1.0, holzDunkelMat, { ry: ry + Math.PI / 2, solid: false });
    }
    const [rx, rz] = T(0.2, 0.3);
    ware('zylinder', rx, -0.05, rz, 0.025, 2.0, 0.025, '#8a6a44', Math.PI / 2 - 0.1, ry + Math.PI / 2 + 0.3);
  };

  const bank = (x, z, ry) => {
    const T = platz(x, z, ry);
    const teilB = (lx, y, lz, w, h, d, mat, kipp) => {
      const [px, pz] = T(lx, lz);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(px, y, pz);
      m.rotation.set(kipp || 0, ry, 0, 'YXZ');
      K.group.add(m);
    };
    teilB(0, 0.45, 0, 1.6, 0.06, 0.46, holzMat);
    teilB(0, 0.76, -0.24, 1.6, 0.42, 0.05, holzMat, -0.15);
    teilB(0, 0.5, 0.02, 1.5, 0.05, 0.4, schneeMat);
    for (const s of [-1, 1]) teilB(s * 0.68, 0.22, 0, 0.07, 0.44, 0.42, eisenMat);
    block(x, 0.24, z, 1.6, 0.48, 0.48, ry, false);
  };
  const kiste = (x, z, ry, stapel) => {
    let y = 0;
    for (const [w, h, d, dry] of stapel) {
      const m = K.box(x, y + h / 2, z, w, h, d, holzMat, { ry: ry + dry, solid: false });
      lokaleUV(m, 0.8);
      for (const s of [-1, 1]) K.box(x, y + h / 2, z, w + 0.02, 0.06, d + 0.02, holzDunkelMat, { ry: ry + dry, solid: false }).position.y = y + h / 2 + s * (h / 2 - 0.05);
      y += h;
    }
    const [w0, , d0] = stapel[0];
    block(x, y / 2, z, w0, y, d0, ry, false);
    deko(x, y + 0.03, z, stapel[stapel.length - 1][0] - 0.06, 0.06, stapel[stapel.length - 1][2] - 0.06, schneeMat, ry + stapel[stapel.length - 1][3]);
  };
  const fass = (x, z) => {
    K.cyl(x, 0.45, z, 0.36, 0.33, 0.9, holzMat, { seg: 10 });
    for (const y of [0.18, 0.72]) K.cyl(x, y, z, 0.37, 0.37, 0.05, matFor('#3a3d45', 0.5), { seg: 10 });
    K.cyl(x, 0.915, z, 0.34, 0.34, 0.04, schneeMat, { seg: 10 });
    rolle(x, 0.45, z, 0.37, 0.9, false);
  };
  steg();

  const schlitten = (x, z, ry) => {
    const T = platz(x, z, ry);
    for (const s of [-1, 1]) {
      const kufe = new THREE.CurvePath();
      kufe.add(new THREE.LineCurve3(new THREE.Vector3(-0.55, 0.04, 0), new THREE.Vector3(0.45, 0.04, 0)));
      kufe.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.45, 0.04, 0), new THREE.Vector3(0.75, 0.04, 0), new THREE.Vector3(0.68, 0.34, 0)));
      const km = new THREE.Mesh(new THREE.TubeGeometry(kufe, 8, 0.03, 4, false), matFor('#b8262c', 0.6));
      const [kx, kz] = T(0, s * 0.22);
      km.position.set(kx, 0, kz);
      km.rotation.y = ry;
      K.group.add(km);
      for (const lx of [-0.4, 0.25]) {
        const [px, pz] = T(lx, s * 0.22);
        ware('zylinder', px, 0.14, pz, 0.025, 0.2, 0.025, '#b8262c');
      }
    }
    for (let k = 0; k < 4; k++) {
      const [px, pz] = T(-0.45 + k * 0.28, 0);
      K.box(px, 0.27, pz, 0.22, 0.04, 0.56, holzMat, { ry, solid: false });
    }
    const [sx, sz] = T(-0.03, 0);
    K.box(sx, 0.3, sz, 0.9, 0.03, 0.46, schneeMat, { ry, solid: false });
    block(x, 0.16, z, 1.2, 0.32, 0.52, ry, false);
  };
  schlitten(5.9, -13.4, 0.5);
  schlitten(12.1, 10.9, -0.4);
  schlitten(-12.4, 11.3, 2.6);

  kiste(-0.8, 7.4, 0.2, [[0.7, 0.6, 0.7, 0]]);
  fass(-5.6, 3.1);
  for (const b of [BUDEN[0], BUDEN[4], BUDEN[6]]) {
    const [x, z] = platz(b.x, b.z, b.ry)(-b.tuer * ((b.w || 3.0) / 2 + 0.7), -0.5);
    fass(x, z);
  }
  {
    const b = BUDEN[2];
    const W = platz(b.x, b.z, b.ry);
    const [x, z] = W(1.0, -1.85);
    kiste(x, z, b.ry, [[0.8, 0.7, 0.7, 0], [0.64, 0.5, 0.6, 0.25]]);
  }
  kiste(19.3, 9.5, 0.3, [[0.9, 0.8, 0.9, 0], [0.7, 0.6, 0.7, -0.2]]);
  fass(19.4, 6.0);
  fass(18.9, 4.8);

  for (const [x, z, s, ry, schal] of [[-12.3, 5.2, 1.0, 1.9, 0xd63a3a], [14.6, -6.9, 0.9, -1.1, 0x2e7d3c], [-3.4, -14.9, 0.75, 0.4, 0x2f6fd6], [19.4, 11.0, 0.8, -2.0, 0xd63a3a]]) {
    flach(baueSchneemann({ groesse: s, schal, grob: true }), x, 0, z, ry);
    rolle(x, 0.55 * s, z, 0.3 * s, 1.1 * s, true);
  }

  for (const [x, z, h, samen] of [[-19.4, -14.3, 3.2, 7], [19.3, -14.3, 3.4, 3], [-19.6, 10.9, 2.8, 11], [15.6, -14.9, 2.6, 13], [4.6, -14.9, 2.4, 17], [-0.6, -15.0, 2.2, 19], [19.5, 3.0, 2.6, 23], [-19.9, -4.2, 2.4, 29]]) {
    flach(baueTannenbaum({ hoehe: h, samen, schnee: true, topf: false, kugeln: false, lichter: false, stern: false, grob: true, kegelSeg: 7 }), x, 0, z, samen);
    rolle(x, 1.3, z, Math.min(1.05, (0.55 * h) / 1.8), 2.6, true);
  }

  for (const [x, z, sx, sz] of [[-20.2, -15.2, 1.1, 0.8], [20.2, -15.2, 1.1, 0.8], [-20.3, 12.0, 1.0, 0.6], [20.3, 12.0, 1.0, 0.6], [-5.0, -15.6, 1.2, 0.5], [6.8, -15.6, 1.4, 0.5], [-20.5, 5.0, 0.5, 1.4], [20.5, -9.0, 0.5, 1.6], [13.5, 12.0, 1.2, 0.4], [-8.0, 12.0, 1.6, 0.4]]) {
    const huegelM = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2), schneeMat);
    huegelM.scale.set(sx, 0.24, sz);
    huegelM.position.set(x, 0, z);
    K.group.add(huegelM);
    block(x, 0.12, z, sx * 1.5, 0.24, sz * 1.5, 0, false);
  }

  const waldTanne = (x, z, h, schnee) => {
    const y0 = bodenHoehe(x, z);
    ware('tanneOffen', x, y0 + h * 0.07, z, h * 0.045, h * 0.14, h * 0.045, '#3e2a1c');
    const gruen = ['#1f4a2e', '#24553a', '#1b4028'][(rnd() * 3) | 0];
    for (let k = 0; k < 3; k++) {
      const hb = h * (0.46 - k * 0.08), r = h * (0.29 - k * 0.07), yb = y0 + h * (0.12 + k * 0.25);
      const dreh = rnd() * 6;
      ware('tanne', x, yb + hb / 2, z, r, hb, r, gruen, 0, dreh);
      if (schnee) ware('tanneOffen', x, yb + hb * 0.68, z, r * 0.64, hb * 0.42, r * 0.64, '#eef2f8', 0, dreh + 0.4);
    }
  };
  const wald = (x0, x1, z0, z1, abstand, hMin, hMax, ohneSchnee) => {
    for (let x = x0; x <= x1; x += abstand) {
      for (let z = z0; z <= z1; z += abstand) {
        const px = x + (rnd() - 0.5) * abstand * 0.8, pz = z + (rnd() - 0.5) * abstand * 0.8;
        if (rnd() < 0.12) continue;
        if (pz > ufer(px) - 1.0 && pz < 44) continue;
        if (Math.abs(px) < XW + 0.9 && pz > ZN - 0.9 && pz < 44) continue;
        const h = hMin + rnd() * (hMax - hMin);
        const schnee = !ohneSchnee && rnd() < 0.85;
        const r0 = h * 0.29;
        let qx = px, qz = pz;
        if (pz < 44 && pz > ZN - 0.1 - r0 && Math.abs(px) < XW + 0.1 + r0) {
          if (pz > ZN - 0.9) qx = Math.sign(px) * (XW + 0.1 + r0);
          else qz = ZN - 0.1 - r0;
        }
        waldTanne(qx, qz, h, schnee);
      }
    }
  };
  wald(-35.4, 35, -26.4, -17.2, 3.3, 4.5, 9);
  wald(-32.1, -22.1, -17, 13, 3.3, 4, 8.5);
  wald(22.1, 32.2, -17, 13, 3.3, 4, 8.5);
  wald(-48, 48, 48, 60, 4.4, 5, 10, true);
  for (const [hx, hz, hr] of [[-14, 52, 0.3], [-9, 53.5, -0.2], [6, 51.5, 0.1], [22, 53, -0.3]]) {
    const y = bodenHoehe(hx, hz);
    K.box(hx, y + 1.0, hz, 3.2, 2.0, 2.6, matFor('#3a2a22', 0.9), { ry: hr, solid: false });
    K.box(hx, y + 2.45, hz, 3.5, 0.9, 2.9, schneeMat, { ry: hr, solid: false });
    const T = platz(hx, hz, hr);
    for (const lx of [-0.7, 0.7]) {
      const [fx, fz] = T(lx, -1.31);
      K.box(fx, y + 1.1, fz, 0.5, 0.55, 0.02, lampenGlas, { ry: hr, solid: false });
    }
    glanzPunkt(hx, y + 1.1, hz - 1.4, 0xffc070);
  }
  for (let i = 0; i < 26; i++) {
    const x = (rnd() - 0.5) * 60, z = 15 + rnd() * 26;
    if (x > 4 && x < 12 && z < 22) continue;
    const r = 0.5 + rnd() * 1.4;
    ware('zylinder', x, -0.42, z, r, 0.12, r * (0.7 + rnd() * 0.4), '#dde7f4', 0, rnd() * 3);
  }
  for (let i = 0; i < 26; i++) {
    const x = -30 + i * 2.4 + (rnd() - 0.5) * 1.2;
    if (x > 4.5 && x < 11) continue;
    const z = ufer(x) - 0.3 + (rnd() - 0.5) * 0.6;
    if (z < ZS + 0.5) continue;
    const s = 0.3 + rnd() * 0.55;
    const y = bodenHoehe(x, z);
    ware('fels', x, y + s * 0.3, z, s, s * 0.7, s * 0.9, '#6f7682', rnd() * 3, rnd() * 3, rnd() * 3);
    ware('fels', x, y + s * 0.62, z, s * 0.8, s * 0.3, s * 0.72, '#eef2f8', rnd() * 3, rnd() * 3, rnd() * 3);
  }
  for (let i = 0; i < 22; i++) {
    const seite = i % 3;
    const x = seite === 0 ? -22 - rnd() * 3 : seite === 1 ? 22 + rnd() * 3 : (rnd() - 0.5) * 40;
    const z = seite === 2 ? -17 - rnd() * 3 : -14 + rnd() * 24;
    if (z > ufer(x) - 1.2) continue;
    const s = 0.4 + rnd() * 0.8;
    const y = bodenHoehe(x, z);
    ware('fels', x, y + s * 0.25, z, s, s * 0.75, s * 0.9, '#666d79', rnd() * 3, rnd() * 3, rnd() * 3);
    ware('fels', x, y + s * 0.6, z, s * 0.82, s * 0.32, s * 0.74, '#eef2f8', rnd() * 3, rnd() * 3, rnd() * 3);
  }

  for (const [x, y, z, b, h, t, ry, farbe, band] of GESCHENKE) {
    const k = Math.min(b, t);
    ware('quader', x, y + h / 2, z, b, h, t, farbe, 0, ry);
    ware('quader', x, y + h / 2, z, b + 0.012, h + 0.012, k * 0.16, band, 0, ry);
    ware('quader', x, y + h / 2, z, k * 0.16, h + 0.012, t + 0.012, band, 0, ry);
    const T = platz(x, z, ry);
    for (const s of [-1, 1]) {
      const [bx, bz] = T(s * k * 0.13, 0);
      ware('ring', bx, y + h + k * 0.1, bz, k * 0.14, k * 0.12, k * 0.14, band, 0, ry, s * 0.75);
    }
  }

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
  const herzGrob = new THREE.ExtrudeGeometry(herzForm, { depth: 0.12, bevelEnabled: false, curveSegments: 3 });
  herzGrob.translate(0, 0, -0.06);
  const stangeGrob = new THREE.TubeGeometry(stangeKurve, 8, 0.05, 4, false);
  const zylFein = new THREE.CylinderGeometry(1, 1, 1, 14);
  const STATISCH = new Set(['zylinder', 'kugel', 'ring', 'quader', 'herz', 'kegel', 'faden', 'stern', 'stange']);
  for (const art of Object.keys(WAREN)) {
    const { geo, mat, liste } = WAREN[art];
    if (!liste.length) continue;
    if (STATISCH.has(art)) {
      for (const [x, y, z, sx, sy, sz, rx, ry, rz, f] of liste) {
        const gross = Math.max(sx, sy);
        const breit = Math.max(sx, sz);
        const g = art === 'herz' && gross < 0.6 ? herzGrob : art === 'stange' && gross < 1.2 ? stangeGrob : art === 'zylinder' && breit >= 0.15 && breit <= 0.45 ? zylFein : geo;
        const m = new THREE.Mesh(mitIndex(g), art === 'stange' ? mat : art === 'stern' ? basicFor(f) : matFor(f, 0.5));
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
  const glanz = leuchtpunkte(glanzPos, glanzFarbe, 0.42, 1.0);
  glanz.frustumCulled = false;
  K.group.add(glanz);
  const schnee = baueSchneefall({ anzahl: 1000, min: new THREE.Vector3(-XW, 0, ZN), max: new THREE.Vector3(XW, 9, ZS + 7), groesse: 0.06, deckkraft: 0.85, samen: 5 });
  K.group.add(schnee);

  const RAUCH_PRO = 14;
  const rauchN = rauchQuellen.length * RAUCH_PRO;
  const rPos = new Float32Array(rauchN * 3);
  const rFarbe = new Float32Array(rauchN * 3);
  const rAlter = new Float32Array(rauchN);
  for (let i = 0; i < rauchN; i++) rAlter[i] = (i % RAUCH_PRO) * (4.5 / RAUCH_PRO);
  const rauchGeo = new THREE.BufferGeometry();
  rauchGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  rauchGeo.setAttribute('color', new THREE.BufferAttribute(rFarbe, 3));
  const rauch = new THREE.Points(rauchGeo, new THREE.PointsMaterial({ size: 1.2, map: rundTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  rauch.frustumCulled = false;
  K.group.add(rauch);
  const FUNKEN = 22;
  const fkPos = new Float32Array(FUNKEN * 3);
  const fkFarbe = new Float32Array(FUNKEN * 3);
  const fkAlter = new Float32Array(FUNKEN);
  const fkRichtung = new Float32Array(FUNKEN * 2);
  for (let i = 0; i < FUNKEN; i++) {
    fkAlter[i] = rnd() * 1.4;
    fkRichtung[i * 2] = (rnd() - 0.5) * 0.5;
    fkRichtung[i * 2 + 1] = (rnd() - 0.5) * 0.5;
  }
  const funkenGeo = new THREE.BufferGeometry();
  funkenGeo.setAttribute('position', new THREE.BufferAttribute(fkPos, 3));
  funkenGeo.setAttribute('color', new THREE.BufferAttribute(fkFarbe, 3));
  const funken = new THREE.Points(funkenGeo, new THREE.PointsMaterial({ size: 0.09, map: rundTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  funken.frustumCulled = false;
  K.group.add(funken);
  const partikelTick = (dt) => {
    for (let i = 0; i < rauchN; i++) {
      const q2 = rauchQuellen[(i / RAUCH_PRO) | 0];
      rAlter[i] += dt;
      if (rAlter[i] > 4.5) rAlter[i] -= 4.5;
      const t = rAlter[i] / 4.5;
      rPos[i * 3] = q2.x + t * 1.3 + Math.sin(t * 5 + i) * 0.12;
      rPos[i * 3 + 1] = q2.y + t * 2.8;
      rPos[i * 3 + 2] = q2.z + Math.cos(t * 4 + i) * 0.14;
      const k = Math.min(1, t * 5) * (1 - t) * 0.3;
      rFarbe[i * 3] = k * 0.8;
      rFarbe[i * 3 + 1] = k * 0.85;
      rFarbe[i * 3 + 2] = k;
    }
    rauchGeo.attributes.position.needsUpdate = true;
    rauchGeo.attributes.color.needsUpdate = true;
    for (let i = 0; i < FUNKEN; i++) {
      fkAlter[i] += dt;
      if (fkAlter[i] > 1.4) {
        fkAlter[i] -= 1.4;
        fkRichtung[i * 2] = (Math.random() - 0.5) * 0.5;
        fkRichtung[i * 2 + 1] = (Math.random() - 0.5) * 0.5;
      }
      const t = fkAlter[i] / 1.4;
      fkPos[i * 3] = funkenQuelle[0] + fkRichtung[i * 2] * t;
      fkPos[i * 3 + 1] = funkenQuelle[1] + t * 1.6;
      fkPos[i * 3 + 2] = funkenQuelle[2] + fkRichtung[i * 2 + 1] * t;
      const k = (1 - t) * 1.2;
      fkFarbe[i * 3] = k;
      fkFarbe[i * 3 + 1] = k * 0.55;
      fkFarbe[i * 3 + 2] = k * 0.15;
    }
    funkenGeo.attributes.position.needsUpdate = true;
    funkenGeo.attributes.color.needsUpdate = true;
  };

  const LZ = 4;
  const lichtGitter = new Map();
  const schluessel = (ix, iz) => ix * 1000 + iz;
  for (const L of LICHTER) {
    for (let ix = Math.floor((L.x - L.r) / LZ); ix <= Math.floor((L.x + L.r) / LZ); ix++) {
      for (let iz = Math.floor((L.z - L.r) / LZ); iz <= Math.floor((L.z + L.r) / LZ); iz++) {
        const k = schluessel(ix, iz);
        if (!lichtGitter.has(k)) lichtGitter.set(k, []);
        lichtGitter.get(k).push(L);
      }
    }
  }
  const SCHATTEN = [];
  const schattenGitter = new Map();
  for (const m of K.collisionMeshes) {
    if (m.userData.grenze) continue;
    const g = m.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox;
    if (m.position.y + bb.min.y > 0.35) continue;
    const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z;
    if (sx > 25 || sz > 25) continue;
    let s;
    if (g.type === 'CylinderGeometry') s = { rund: true, x: m.position.x, z: m.position.z, r: g.parameters.radiusBottom };
    else {
      const lx = (bb.min.x + bb.max.x) / 2, lz = (bb.min.z + bb.max.z) / 2;
      const ry = m.rotation.y, c = Math.cos(ry), sn = Math.sin(ry);
      s = { rund: false, x: m.position.x + lx * c + lz * sn, z: m.position.z - lx * sn + lz * c, c, s: sn, hx: sx / 2, hz: sz / 2, r: Math.hypot(sx, sz) / 2 };
    }
    SCHATTEN.push(s);
    const R = s.r + 1.2;
    for (let ix = Math.floor((s.x - R) / LZ); ix <= Math.floor((s.x + R) / LZ); ix++) {
      for (let iz = Math.floor((s.z - R) / LZ); iz <= Math.floor((s.z + R) / LZ); iz++) {
        const k = schluessel(ix, iz);
        if (!schattenGitter.has(k)) schattenGitter.set(k, []);
        schattenGitter.get(k).push(s);
      }
    }
  }
  const AMB = [0.15, 0.18, 0.33];
  const F = [1, 1, 1];
  const bake = (px, py, pz, nx, ny, nz, ao, fest) => {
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
    r += AMB[0] * himmel;
    g += AMB[1] * himmel;
    b += AMB[2] * himmel;
    let dunkel = 1;
    if (ao) {
      const schatten = schattenGitter.get(k);
      if (schatten) {
        let dmin = 9;
        for (const s of schatten) {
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
    } else if (!fest && py < 0.5 && ny < 0.6) dunkel = 0.7 + 0.6 * py;
    const weite = Math.hypot(px - CX, pz - (CZ + 3));
    if (weite > 30) {
      const t = Math.min(1, (weite - 30) / 32);
      r *= 1 - 0.5 * t;
      g *= 1 - 0.45 * t;
      b *= 1 - 0.3 * t;
    }
    F[0] = Math.min(1.9, r * dunkel);
    F[1] = Math.min(1.6, g * dunkel);
    F[2] = Math.min(1.5, b * dunkel);
    return F;
  };
  for (let j = 0; j < LK_H; j++) {
    for (let i = 0; i < LK_W; i++) {
      const x = LK_X0 + (i + 0.5) * LK_S, z = LK_Z0 + (j + 0.5) * LK_S;
      bake(x, bodenHoehe(x, z), z, 0, 1, 0, true, false);
      const o = (j * LK_W + i) * 4;
      lichtDaten[o] = Math.min(255, F[0] * 127.5);
      lichtDaten[o + 1] = Math.min(255, F[1] * 127.5);
      lichtDaten[o + 2] = Math.min(255, F[2] * 127.5);
      lichtDaten[o + 3] = platzMaske(x, z) * 255;
    }
  }
  lichtKarte.needsUpdate = true;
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
  for (const b of BUDEN) {
    const W = platz(b.x, b.z, b.ry);
    const d = b.d || 2.2;
    const [x, z] = W(0, 0.25);
    spot(x, z, b.ry, ['#96643f', '#5e3b25'], 0.8);
    const [x2, z2] = W(0.5, -d / 2 - 0.42);
    spot(x2, z2, b.ry + Math.PI, ['#96643f'], 0.68);
  }
  const LK = platz(-17.4, 0.8, Math.PI / 2);
  const lk = (lx, lz, ry, q) => { const [x, z] = LK(lx, lz); spot(x, z, ry, ['#a0612f', '#fbf7ef'], q); };
  lk(1.2, -0.9, Math.PI / 2, 0.84);
  lk(1.6, 2.05, Math.PI / 2, 0.78);
  lk(-1.6, 2.05, Math.PI / 2, 0.78);
  lk(2.45, 0.4, Math.PI, 0.76);
  lk(-2.45, -0.4, 0, 0.76);
  spot(-7.6, -10.7, 0, ['#7e5232'], 0.76);
  spot(-13.2, -10.7, 0, ['#7e5232'], 0.72);
  spot(-5.25, -13.4, Math.PI / 2, ['#7e5232'], 0.72);
  spot(-13.75, -13.6, -Math.PI / 2, ['#7e5232'], 0.72);
  spot(7.9, -11.5, -Math.PI / 2, ['#a47a58'], 0.74);
  spot(13.7, -11.5, Math.PI / 2, ['#a47a58'], 0.74);
  spot(-13.7, 6.4, Math.PI / 2, ['#7e5232'], 0.76);
  spot(-16.2, 5.4, Math.PI, ['#7e5232'], 0.74);
  spot(13.5, 9.6, -Math.PI / 2, ['#7e5232'], 0.76);
  spot(16.0, 5.0, Math.PI, ['#7e5232'], 0.74);
  spot(16.2, -0.6, -Math.PI / 2, ['#8a5a36'], 0.82);
  spot(19.5, -5.4, Math.PI / 2, ['#8a5a36'], 0.78);
  spot(16.2, -2.6, -Math.PI / 2, ['#b8262c'], 0.8);
  spot(-3.6, -12.05, 0, ['#c0392b', '#f2c14e'], 0.8);
  spot(STEG.x0 + 0.95, 15.2, Math.PI / 2, ['#96643f'], 0.76);
  spot(STEG.x1 - 0.95, 16.9, -Math.PI / 2, ['#96643f'], 0.74);
  spot(-16.5, -5.6, 0, ['#6b4428', '#9a2a2a'], 0.72);
  spot(1.9, 1.4, 0.8, ['#d62b2b', '#f2c14e'], 0.76);
  spot(-2.0, -3.3, 3.9, ['#2f6fd6', '#f4efe4'], 0.74);

  const patrol = [
    [CX + 4.3, CZ], [CX + 3.04, CZ + 3.04], [CX, CZ + 4.3], [CX - 3.04, CZ + 3.04], [CX - 4.3, CZ], [CX - 3.04, CZ - 3.04], [CX, CZ - 4.3], [CX + 3.04, CZ - 3.04],
    [1.3, -13.6], [1.3, -10.6], [-2.6, -13.0], [5.6, -12.0], [-2.6, -8.8], [6.4, -9.4],
    [-9.5, -9.9], [-12.7, -9.9], [-16.5, -4.9], [-20.05, -8.5], [-16.5, -12.6],
    [-13.0, -3.0], [-13.2, 3.4], [-17.4, -2.6], [-17.4, 4.35], [-20.1, 0.8],
    [-12.6, 8.2], [-16.2, 11.5], [-19.7, 8.2],
    [-7.2, 5.2], [-10.4, 8.4], [-7.2, 11.6], [-4.0, 8.4],
    [-0.5, 10.8], [3.2, 10.8], [7.75, 11.2], [7.75, 13.5], [7.75, 16.2], [7.75, 18.4],
    [11.0, 9.0], [12.4, 7.8], [16.0, 4.3], [16.0, 11.4], [19.6, 7.8],
    [12.8, 1.2], [14.8, -2.5], [19.2, -2.5], [15.2, -8.6], [18.6, -8.6], [15.2, -12.5], [18.2, -13.1],
    [10.8, -6.8],
  ];
  for (const b of BUDEN) {
    const W = platz(b.x, b.z, b.ry);
    const d = b.d || 2.2;
    patrol.push(W(0, d / 2 + 1.35), W(0, -d / 2 - 1.25));
  }
  const spawnPoints = [
    [CX + 4.3, CZ, 0], [CX - 4.3, CZ, 0], [CX, CZ + 4.3, 0], [CX, CZ - 4.3, 0], [CX + 3.04, CZ + 3.04, 0], [CX - 3.04, CZ - 3.04, 0],
    [-2.6, -13.0, 0], [5.6, -12.0, 0], [-9.5, -9.9, 0], [-13.0, -3.0, 0], [-13.2, 3.4, 0], [-12.6, 8.2, 0],
    [-10.4, 8.4, 0], [-0.5, 10.8, 0], [3.2, 10.8, 0], [7.75, 16.2, 0], [11.0, 9.0, 0], [16.0, 4.3, 0],
    [12.8, 1.2, 0], [15.2, -8.6, 0], [10.8, -6.8, 0], [-16.5, -4.9, 0], [-17.4, 4.35, 0], [19.2, -2.5, 0],
  ];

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
  const level = K.finish({
    name: 'CHRISTMAS MARKET',
    farbenBuendeln: true,
    bg: 0x0a1026,
    roofY: 14.1,
    thumb: { pos: [12, 8, 12], look: [0, 1, -1] },
    colors: [hc('#eef2f8', 2, 0, 3, 0), hc('#7e5232', -7.6, 1, -10.7, 0), '#c0392b', '#2e7d3c', '#f2c14e', hc('#a0612f', -15.5, 1, 0.8, Math.PI / 2), hc('#c49a7a', 7.9, 1, -11.5, -Math.PI / 2)],
    playArea: { x0: -XW + 0.2, x1: XW - 0.2, z0: ZN + 0.2, z1: STEG.z1 - 0.2 },
    spawnPoints,
    patrol,
    seekerSpawn: [1.3, -13.6, 0],
    hideSpots: HIDE,
  });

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
  const backeMesh = (o, feste) => {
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
    for (let i = 0; i < p.count; i++) {
      pos.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      nor.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      if (feste) bake(feste.x, feste.y, feste.z, 0, 1, 0, false, true);
      else bake(pos.x, pos.y, pos.z, nor.x, nor.y, nor.z, false, false);
      col.setXYZ(i, col.getX(i) * F[0], col.getY(i) * F[1], col.getZ(i) * F[2]);
    }
    col.needsUpdate = true;
    o.material = Array.isArray(o.material) ? o.material.map(vcMat) : vcMat(o.material);
  };
  const ohneLicht = (m) => !m || m.isMeshBasicMaterial || m.isPointsMaterial || m.isLineBasicMaterial;
  for (const o of level.group.children) {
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
      if (mats.some(ohneLicht) || o.material === bodenMat) continue;
      backeMesh(o, null);
    } else if (o.isGroup && drehteile.includes(o)) {
      o.traverse((c) => { if (c.isMesh && !ohneLicht(c.material)) backeMesh(c, { x: o.position.x, y: 1.6, z: o.position.z }); });
    }
  }

  const OHNE_PROBE = new Set(['tanne', 'tanneOffen', 'fels', 'birne', 'nadel', 'faden', 'zapfen', 'ring', 'herz', 'stern', 'stange']);
  level.probeMeshes = level.probeMeshes.filter((m) => !OHNE_PROBE.has(m.userData.art) && m !== kuppel && m !== aussen && m !== wasser);
  instanzenVerschmelzen(level.group);
  level.kletterStopp = kletterStopp;
  level.kletterKante = true;
  let schneeDaten = null, steinDaten = null;
  const lesen = (tex) => tex.image.getContext('2d').getImageData(0, 0, tex.image.width, tex.image.height).data;
  const texel = (daten, u, v) => {
    const mx = Math.floor((((u % 1) + 1) % 1) * 256);
    const my = Math.floor((1 - (((v % 1) + 1) % 1)) * 256);
    const summe = [0, 0, 0];
    for (let dy = -6; dy <= 6; dy += 6) {
      for (let dx = -6; dx <= 6; dx += 6) {
        const i = ((((my + dy) & 255) * 256) + ((mx + dx) & 255)) * 4;
        for (let k = 0; k < 3; k++) summe[k] += lin(daten[i + k]);
      }
    }
    return summe.map((w) => srgb(w / 9));
  };
  const albedoBoden = (p) => {
    if (!schneeDaten) {
      schneeDaten = lesen(schneeTex);
      steinDaten = lesen(steinTex);
    }
    const sn = texel(schneeDaten, p.x / 4, -p.z / 4);
    const st = texel(steinDaten, p.x / 2.4, p.z / 2.4);
    const kante = Math.max(0, Math.min(1, platzMaske(p.x, p.z) + (sn[0] / 255 - 0.85) * 3));
    const t0 = Math.max(0, Math.min(1, (kante - 0.3) / 0.4));
    const t = t0 * t0 * (3 - 2 * t0);
    return '#' + [0, 1, 2].map((k) => srgb(lin(sn[k]) * (1 - t) + lin(st[k]) * t).toString(16).padStart(2, '0')).join('');
  };
  for (const t of bodenTeile) t.userData.albedoBei = albedoBoden;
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
      for (let e = 0; e < 3; e++) {
        eckeP.copy(ecken[e]);
        eckeN.fromBufferAttribute(g.attributes.normal, idx[e]).applyMatrix3(nmEcke).normalize();
        bake(eckeP.x, eckeP.y, eckeP.z, eckeN.x, eckeN.y, eckeN.z, false, false);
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
    for (const g of drehteile) g.rotation.y += 0.45 * dt;
    schnee.userData.tick(dt);
    glanz.userData.takt(zeit);
    partikelTick(dt);
    for (const m of feuerTeile) {
      m.scale.y = 0.84 + 0.14 * Math.sin(zeit * 9) + 0.07 * Math.sin(zeit * 23);
      m.scale.x = m.scale.z = 1 + 0.05 * Math.sin(zeit * 13 + 1);
      m.rotation.y += dt * 0.9;
    }
  };
  return level;
}
