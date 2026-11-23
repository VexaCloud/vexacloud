import * as THREE from 'three';

let _seed = 1;
let _winter = false;

export function setMapSeed(s) {
  _seed = (s >>> 0) || 1;
}

export function setWinterDeko(an) {
  _winter = !!an;
}

export function winterDeko() {
  return _winter;
}

export function rnd() {
  _seed = (_seed * 1664525 + 1013904223) >>> 0;
  return _seed / 4294967296;
}

export function instanzenVerschmelzen(gruppe) {
  const m4 = new THREE.Matrix4();
  const nm = new THREE.Matrix3();
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  const klone = new Map();
  for (const im of [...gruppe.children]) {
    if (!im.isInstancedMesh || !im.visible || Array.isArray(im.material)) continue;
    const g0 = im.geometry;
    const p0 = g0.attributes.position, n0 = g0.attributes.normal, u0 = g0.attributes.uv, i0 = g0.index;
    const nv = p0.count, ni = i0 ? i0.count : nv, n = im.count;
    const pos = new Float32Array(n * nv * 3);
    const nor = n0 ? new Float32Array(n * nv * 3) : null;
    const uv = u0 ? new Float32Array(n * nv * 2) : null;
    const col = im.instanceColor ? new Float32Array(n * nv * 3) : null;
    const idx = n * nv > 65535 ? new Uint32Array(n * ni) : new Uint16Array(n * ni);
    for (let i = 0; i < n; i++) {
      im.getMatrixAt(i, m4);
      nm.getNormalMatrix(m4);
      if (col) im.getColorAt(i, c);
      for (let k = 0; k < nv; k++) {
        const q = (i * nv + k) * 3;
        v.fromBufferAttribute(p0, k).applyMatrix4(m4);
        pos[q] = v.x;
        pos[q + 1] = v.y;
        pos[q + 2] = v.z;
        if (nor) {
          v.fromBufferAttribute(n0, k).applyMatrix3(nm).normalize();
          nor[q] = v.x;
          nor[q + 1] = v.y;
          nor[q + 2] = v.z;
        }
        if (uv) {
          uv[(i * nv + k) * 2] = u0.getX(k);
          uv[(i * nv + k) * 2 + 1] = u0.getY(k);
        }
        if (col) {
          col[q] = c.r;
          col[q + 1] = c.g;
          col[q + 2] = c.b;
        }
      }
      for (let k = 0; k < ni; k++) idx[i * ni + k] = (i0 ? i0.getX(k) : k) + i * nv;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    let mat = im.material;
    if (col && !mat.vertexColors) {
      if (!klone.has(mat)) {
        const k = mat.clone();
        k.vertexColors = true;
        klone.set(mat, k);
      }
      mat = klone.get(mat);
    }
    const m = new THREE.Mesh(g, mat);
    m.userData = im.userData;
    m.renderOrder = im.renderOrder;
    m.castShadow = im.castShadow;
    m.receiveShadow = im.receiveShadow;
    gruppe.remove(im);
    gruppe.add(m);
  }
}

export function createKit() {
  const group = new THREE.Group();
  const collisionMeshes = [];
  const textures = [];

  function canvasTex(w, h, draw, repeatX = 1, repeatY = 1) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    textures.push(t);
    return t;
  }

  function mat(opt) {
    return new THREE.MeshStandardMaterial(
      typeof opt === 'string' ? { color: opt, roughness: 0.9 } : Object.assign({ roughness: 0.9 }, opt)
    );
  }

  function box(x, y, z, w, h, d, material, opts = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    if (opts.ry) m.rotation.y = opts.ry;
    group.add(m);
    if (opts.solid !== false) collisionMeshes.push(m);
    return m;
  }

  function cyl(x, y, z, rTop, rBot, h, material, opts = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, opts.seg || 12), material);
    m.position.set(x, y, z);
    group.add(m);
    if (opts.solid) collisionMeshes.push(m);
    return m;
  }

  function plane(x, y, z, w, h, material, opts = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.position.set(x, y, z);
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.ry) m.rotation.y = opts.ry;
    material.side = THREE.DoubleSide;
    group.add(m);
    if (opts.solid) collisionMeshes.push(m);
    return m;
  }

  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute(
    [-0.16, 0, 0, 0.16, 0, 0, 0, -0.34, 0], 3
  ));
  flagGeo.computeVertexNormals();

  function flagLine(x0, y0, z0, x1, y1, z1, n, colorList) {
    const ropePts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const sag = Math.sin(t * Math.PI) * 0.55;
      const px = x0 + (x1 - x0) * t;
      const py = y0 + (y1 - y0) * t - sag;
      const pz = z0 + (z1 - z0) * t;
      ropePts.push(new THREE.Vector3(px, py, pz));
      if (i < n) {
        const fm = new THREE.Mesh(flagGeo, mat({ color: colorList[i % colorList.length], side: THREE.DoubleSide, roughness: 1 }));
        fm.position.set(px + (x1 - x0) / n / 2, py, pz + (z1 - z0) / n / 2);
        fm.rotation.y = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2;
        group.add(fm);
      }
    }
    const rope = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ropePts),
      new THREE.LineBasicMaterial({ color: 0x4a3a28 })
    );
    group.add(rope);
  }

  function materialSignatur(m, ohneFarbe) {
    const tex = (t) => (t ? t.uuid : '-');
    return [m.type, ohneFarbe ? 'vc' : m.color ? m.color.getHex() : '-', m.emissive ? m.emissive.getHex() : '-', m.emissiveIntensity, m.roughness, m.metalness,
      tex(m.map), tex(m.emissiveMap), tex(m.alphaMap), tex(m.normalMap), m.side, m.flatShading, m.vertexColors, m.depthWrite, m.depthTest,
      m.alphaTest, m.fog, m.wireframe, m.polygonOffset].join('|');
  }

  function geometrienVerschmelzen(liste, farbig) {
    let nV = 0, nI = 0;
    for (const o of liste) { nV += o.geometry.attributes.position.count; nI += o.geometry.index.count; }
    const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uv = new Float32Array(nV * 2);
    const col = farbig ? new Float32Array(nV * 3) : null;
    const idx = nV > 65535 ? new Uint32Array(nI) : new Uint16Array(nI);
    const v = new THREE.Vector3();
    const nm = new THREE.Matrix3();
    let bV = 0, bI = 0;
    for (const o of liste) {
      const g = o.geometry;
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      const f = o.material.color;
      nm.getNormalMatrix(o.matrix);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrix);
        pos[(bV + i) * 3] = v.x; pos[(bV + i) * 3 + 1] = v.y; pos[(bV + i) * 3 + 2] = v.z;
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
        nor[(bV + i) * 3] = v.x; nor[(bV + i) * 3 + 1] = v.y; nor[(bV + i) * 3 + 2] = v.z;
        uv[(bV + i) * 2] = u.getX(i); uv[(bV + i) * 2 + 1] = u.getY(i);
        if (col) { col[(bV + i) * 3] = f.r; col[(bV + i) * 3 + 1] = f.g; col[(bV + i) * 3 + 2] = f.b; }
      }
      for (let i = 0; i < g.index.count; i++) idx[bI + i] = g.index.getX(i) + bV;
      bV += p.count;
      bI += g.index.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    return geo;
  }

  const probeMeshes = [];

  function statikVerschmelzen(farbenBuendeln) {
    const gruppen = new Map();
    group.updateMatrixWorld(true);
    for (const o of group.children) if (o.isMesh && o.visible) probeMeshes.push(o);
    for (const o of group.children) {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.children.length || o.renderOrder || o.userData.einzeln) continue;
      const m = o.material;
      if (Array.isArray(m) || m.transparent || m.opacity < 1) continue;
      const g = o.geometry;
      if (!g.index || !g.attributes.position || !g.attributes.normal || !g.attributes.uv) continue;
      const key = materialSignatur(m, farbenBuendeln && m.color && !m.vertexColors);
      if (!gruppen.has(key)) gruppen.set(key, []);
      gruppen.get(key).push(o);
    }
    for (const liste of gruppen.values()) {
      if (liste.length < 2) continue;
      let mat = liste[0].material;
      const farbig = !!mat.color && liste.some((o) => !o.material.color.equals(mat.color));
      if (farbig) {
        mat = mat.clone();
        mat.color.setRGB(1, 1, 1);
        mat.vertexColors = true;
      }
      const mesh = new THREE.Mesh(geometrienVerschmelzen(liste, farbig), mat);
      for (const o of liste) group.remove(o);
      group.add(mesh);
    }
  }

  function finish(cfg) {
    statikVerschmelzen(cfg.farbenBuendeln);
    group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(group);
    return {
      group,
      colors: cfg.colors,
      name: cfg.name,
      walls: [],
      collisionMeshes,
      probeMeshes,
      bounds,
      navBounds: cfg.playArea,
      spawnPoints: cfg.spawnPoints,
      patrol: cfg.patrol,
      seekerSpawn: cfg.seekerSpawn,
      hideSpots: cfg.hideSpots || [],
      roofY: cfg.roofY,
      kletterY: cfg.kletterY,
      thumb: cfg.thumb,
      textures,
      bg: cfg.bg,
      cached: false,
    };
  }

  return { group, collisionMeshes, textures, canvasTex, mat, box, cyl, plane, flagLine, finish };
}
