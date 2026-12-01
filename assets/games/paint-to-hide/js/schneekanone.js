import * as THREE from 'three';
import { verschmelzen } from './winter.js';
import { ATLAS_H, ROHR_H, TANK_H } from './skins-winter.js';

function atlasUV(geo, teil) {
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  geo.computeBoundingBox();
  const y0 = geo.boundingBox.min.y, y1 = geo.boundingBox.max.y;
  for (let i = 0; i < uv.count; i++) {
    const t = (pos.getY(i) - y0) / (y1 - y0);
    const v = teil === 'rohr' ? (TANK_H + 2 + t * (ROHR_H - 4)) / ATLAS_H : (2 + t * (TANK_H - 4)) / ATLAS_H;
    uv.setXY(i, uv.getX(i) * 2, v);
  }
  return geo;
}

export function baueSchneekanone() {
  const koerper = new THREE.Group();
  const eis = new THREE.MeshStandardMaterial({ color: 0x8cc8e6, roughness: 0.42, metalness: 0.05 });
  const ringe = new THREE.MeshStandardMaterial({ color: 0x34326a, roughness: 0.6 });
  const abzeichenRing = new THREE.MeshStandardMaterial({ color: 0x34326a, roughness: 0.6 });
  const gestell = new THREE.MeshStandardMaterial({ color: 0x34326a, roughness: 0.6 });
  const dunkel = new THREE.MeshStandardMaterial({ color: 0x15142a, roughness: 0.8 });
  const schnee = new THREE.MeshStandardMaterial({ color: 0xe6f4f7, roughness: 0.85 });
  const weiss = new THREE.MeshStandardMaterial({ color: 0xf6f5f0, roughness: 0.4 });
  const rot = new THREE.MeshStandardMaterial({ color: 0xe2382a, roughness: 0.5 });
  const gelb = new THREE.MeshStandardMaterial({ color: 0xf7c21a, roughness: 0.5 });

  const teil = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    koerper.add(m);
    return m;
  };
  const laengs = (m) => {
    m.rotation.x = Math.PI / 2;
    return m;
  };
  const quer = (m) => {
    m.rotation.z = Math.PI / 2;
    return m;
  };

  laengs(teil(atlasUV(new THREE.CylinderGeometry(0.05, 0.058, 0.37, 20), 'rohr'), eis, 0, 0.03, 0.125));
  laengs(teil(new THREE.CylinderGeometry(0.063, 0.063, 0.032, 20), ringe, 0, 0.03, -0.06));
  for (const z of [0.12, 0.175, 0.23]) laengs(teil(new THREE.CylinderGeometry(0.059, 0.059, 0.022, 20), ringe, 0, 0.03, z));
  laengs(teil(new THREE.CylinderGeometry(0.056, 0.056, 0.03, 20), ringe, 0, 0.03, 0.296));
  teil(new THREE.CircleGeometry(0.032, 16), dunkel, 0, 0.03, 0.3115);

  laengs(teil(atlasUV(new THREE.CapsuleGeometry(0.072, 0.16, 6, 16), 'tank'), eis, 0, -0.085, -0.13));
  for (const z of [-0.21, -0.05]) laengs(teil(new THREE.CylinderGeometry(0.076, 0.076, 0.022, 18), ringe, 0, -0.085, z));
  teil(new THREE.BoxGeometry(0.086, 0.09, 0.13), gestell, 0, -0.02, -0.075);

  const trichter = teil(new THREE.CylinderGeometry(0.1, 0.062, 0.13, 4, 1), gestell, 0, 0.125, -0.085);
  trichter.rotation.set(-0.22, Math.PI / 4, 0);
  const baelle = [[0, 0.215, -0.1, 0.045], [0.045, 0.2, -0.07, 0.036], [-0.045, 0.205, -0.075, 0.038], [0.035, 0.205, -0.135, 0.037], [-0.04, 0.2, -0.13, 0.035], [0.005, 0.25, -0.12, 0.034]];
  for (const [x, y, z, r] of baelle) teil(new THREE.SphereGeometry(r, 12, 9), schnee, x, y, z);

  for (const s of [-1, 1]) {
    quer(teil(new THREE.CylinderGeometry(0.037, 0.037, 0.012, 18), abzeichenRing, s * 0.068, -0.085, -0.128));
    quer(teil(new THREE.CylinderGeometry(0.029, 0.029, 0.014, 18), weiss, s * 0.07, -0.085, -0.128));
    quer(teil(new THREE.CylinderGeometry(0.015, 0.015, 0.016, 12), rot, s * 0.071, -0.089, -0.128));
    quer(teil(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 10), gelb, s * 0.072, -0.083, -0.128));
  }

  const buegel = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.148, -0.165),
    new THREE.Vector3(0, -0.225, -0.18),
    new THREE.Vector3(0, -0.252, -0.235),
    new THREE.Vector3(0, -0.232, -0.29),
    new THREE.Vector3(0, -0.15, -0.28),
  ]);
  teil(new THREE.TubeGeometry(buegel, 24, 0.016, 8, false), gestell, 0, 0, 0);

  verschmelzen(koerper);
  const TEILE = new Map([[eis, 'koerper'], [ringe, 'ringe'], [gestell, 'gestell'], [dunkel, 'muendung'], [schnee, 'baelle'], [weiss, 'abzeichen'], [abzeichenRing, 'abzeichenRing'], [rot, 'abzeichenRot'], [gelb, 'abzeichenGelb']]);
  for (const m of koerper.children) {
    m.userData.teil = TEILE.get(m.material);
    m.userData.fest = m.material !== eis;
    if (m.material === eis) m.userData.atlas = true;
  }
  const box = new THREE.Box3().setFromObject(koerper);
  const mitte = box.getCenter(new THREE.Vector3());
  koerper.position.sub(mitte);
  const huelle = new THREE.Group();
  huelle.add(koerper);
  huelle.userData.kanone = true;
  return huelle;
}

const aufsatzCache = new Map();

function mat(farbe, rough, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: farbe, roughness: rough }, extra || {}));
}

function sternForm(ra, ri) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? ri : ra, a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

function blattForm(l, w) {
  const s = new THREE.Shape();
  const P = [[0, 0], [0.2, 1], [0.36, 0.5], [0.54, 1], [0.7, 0.5], [0.86, 0.85], [1, 0], [0.86, -0.85], [0.7, -0.5], [0.54, -1], [0.36, -0.5], [0.2, -1]];
  s.moveTo(0, 0);
  for (let i = 1; i <= P.length; i++) {
    const p = P[i % P.length], q = P[i - 1];
    s.quadraticCurveTo(((p[0] + q[0]) / 2) * l, ((p[1] + q[1]) / 2) * w * 0.45, p[0] * l, p[1] * w);
  }
  return s;
}

const AUFSAETZE = {
  eiszapfen() {
    const g = new THREE.Group();
    const m = mat(0xcdeefe, 0.1, { metalness: 0.1, emissive: 0x8fd8ff, emissiveIntensity: 0.35 });
    for (const [z, r, h] of [[0.01, 0.011, 0.05], [0.07, 0.014, 0.075], [0.13, 0.01, 0.045], [0.19, 0.013, 0.065], [0.25, 0.009, 0.04]]) {
      const rad = 0.058 - ((z + 0.06) / 0.37) * 0.008;
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), m);
      c.rotation.x = Math.PI;
      c.position.set(0, 0.03 - rad - h / 2 + 0.004, z);
      g.add(c);
    }
    return g;
  },
  stechpalme() {
    const g = new THREE.Group();
    const blatt = new THREE.ExtrudeGeometry(blattForm(0.06, 0.022), { depth: 0.004, bevelEnabled: false });
    for (const [w, f] of [[0.5, 0x2f8a4a], [2.6, 0x24783d]]) {
      const b = new THREE.Mesh(blatt, mat(f, 0.45));
      b.rotation.z = w;
      g.add(b);
    }
    const beere = new THREE.SphereGeometry(0.011, 10, 8);
    for (const [x, y] of [[-0.008, 0.004], [0.008, 0.006], [0, -0.008]]) {
      const b = new THREE.Mesh(beere, mat(0xd3223a, 0.3));
      b.position.set(x, y, 0.008);
      g.add(b);
    }
    g.position.set(0, 0.215, -0.035);
    g.rotation.x = -0.5;
    return g;
  },
  glaskuppel() {
    const g = new THREE.Group();
    const kuppel = new THREE.Mesh(new THREE.SphereGeometry(0.078, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0xe8f6ff, 0.05, { metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false }));
    g.add(kuppel);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.007, 8, 28), mat(0xd9b24c, 0.25, { metalness: 0.6 }));
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    const boden = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 24), mat(0xf6fbff, 0.9));
    boden.position.y = 0.004;
    g.add(boden);
    const baum = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.07, 10), mat(0x2e8b4f, 0.7));
    baum.position.y = 0.045;
    g.add(baum);
    const spitze = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), mat(0xf2c14e, 0.3, { emissive: 0xffcc55, emissiveIntensity: 0.6 }));
    spitze.position.y = 0.082;
    g.add(spitze);
    const flocke = new THREE.SphereGeometry(0.0045, 6, 4);
    const weiss = mat(0xffffff, 0.8);
    for (const [x, y, z] of [[-0.04, 0.05, 0.02], [0.035, 0.06, -0.02], [0.02, 0.03, 0.045], [-0.03, 0.035, -0.04], [0.045, 0.035, 0.03], [-0.015, 0.065, -0.045], [0.01, 0.075, 0.03]]) {
      const f = new THREE.Mesh(flocke, weiss);
      f.position.set(x, y, z);
      g.add(f);
    }
    g.position.set(0, 0.188, -0.099);
    g.rotation.x = -0.22;
    return g;
  },
  weihnachtsmuetze() {
    const g = new THREE.Group();
    const weiss = mat(0xf4f4f1, 1);
    const kegel = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.14, 18), mat(0xc1121f, 0.8));
    kegel.position.y = 0.075;
    g.add(kegel);
    const krempe = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.02, 10, 24), weiss);
    krempe.rotation.x = Math.PI / 2;
    krempe.position.y = 0.012;
    g.add(krempe);
    const bommel = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), weiss);
    bommel.position.y = 0.15;
    g.add(bommel);
    g.position.set(0, 0.19, -0.1);
    g.rotation.set(-0.22, 0, 0.32);
    return g;
  },
  zylinderhut() {
    const g = new THREE.Group();
    const schwarz = mat(0x1b1b1f, 0.5);
    const krempe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.008, 28), schwarz);
    krempe.position.y = 0.004;
    g.add(krempe);
    const krone = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.09, 28), schwarz);
    krone.position.y = 0.053;
    g.add(krone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0575, 0.0575, 0.016, 28), mat(0xd62b2b, 0.5));
    band.position.y = 0.018;
    g.add(band);
    g.position.set(0, 0.19, -0.1);
    g.rotation.set(-0.22, 0, 0.14);
    return g;
  },
  karotte() {
    const k = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.085, 12), mat(0xf07b1a, 0.6));
    k.rotation.x = Math.PI / 2;
    k.position.set(0, 0.03, 0.3115 + 0.0425);
    const g = new THREE.Group();
    g.add(k);
    return g;
  },
  schleife() {
    const g = new THREE.Group();
    const rot = mat(0xd62839, 0.35);
    const schlaufe = new THREE.TorusGeometry(0.028, 0.011, 8, 20);
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(schlaufe, rot);
      l.position.set(s * 0.03, 0.008, 0);
      l.rotation.z = s * 0.35;
      l.scale.set(1.3, 0.8, 1);
      g.add(l);
      const ende = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.05, 0.006), rot);
      ende.position.set(s * 0.014, -0.028, 0);
      ende.rotation.z = s * 0.35;
      g.add(ende);
    }
    const knoten = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), rot);
    knoten.scale.set(1, 0.9, 0.8);
    g.add(knoten);
    g.position.set(0, 0.275, -0.07);
    return g;
  },
  geweih() {
    const g = new THREE.Group();
    const hell = mat(0xd8b88a, 0.7);
    for (const s of [-1, 1]) {
      const seite = new THREE.Group();
      const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.14, 7), hell);
      stange.position.y = 0.07;
      seite.add(stange);
      for (const [y, w, l] of [[0.05, 0.9, 0.06], [0.1, 0.8, 0.05], [0.13, -0.7, 0.035]]) {
        const zinke = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, l, 6), hell);
        zinke.position.set(0, y + (Math.cos(w) * l) / 2, (Math.sin(w) * l) / 2);
        zinke.rotation.x = w;
        seite.add(zinke);
      }
      seite.position.set(s * 0.05, 0.2, -0.12);
      seite.rotation.set(-0.35, 0, -s * 0.55);
      g.add(seite);
    }
    return g;
  },
  nase() {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), mat(0xe3122b, 0.3, { emissive: 0xff1a2e, emissiveIntensity: 0.9 }));
    n.position.set(0, 0.03, 0.3115 + 0.016);
    const g = new THREE.Group();
    g.add(n);
    return g;
  },
  stern() {
    const g = new THREE.Group();
    const gold = mat(0xf2c14e, 0.3, { metalness: 0.4, emissive: 0xffcf4d, emissiveIntensity: 0.45 });
    const geo = new THREE.ExtrudeGeometry(sternForm(0.045, 0.019), { depth: 0.01, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1 });
    geo.translate(0, 0, -0.005);
    const s = new THREE.Mesh(geo, gold);
    s.position.y = 0.05;
    g.add(s);
    const stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6), gold);
    stiel.position.y = 0.012;
    g.add(stiel);
    g.position.set(0, 0.262, -0.11);
    return g;
  },
};

export function kanonenAufsatz(name) {
  if (!aufsatzCache.has(name)) aufsatzCache.set(name, (AUFSAETZE[name] || AUFSAETZE.stern)());
  const g = aufsatzCache.get(name).clone(true);
  g.userData.aufsatz = true;
  return g;
}
