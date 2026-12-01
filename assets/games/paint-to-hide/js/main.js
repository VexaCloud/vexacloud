import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildCharacter, CHARAKTERE, GRUNDBILDER } from './character.js';
import { disposeLevel } from './level.js';
import { makeBot, disposeBot, BOT_POSES, makeNameTag, shiftColor } from './bots.js';
import { MAP_BUILDERS } from './maps.js';
import { setMapSeed as seedSetzen, setWinterDeko } from './mapkit.js';
import { baueTannenbaum, baueGeschenk, baueSchneemann, baueLichterkette, baueSchneefall, verschmelzen } from './winter.js';
import { baueSchneekanone, kanonenAufsatz } from './schneekanone.js';
import { atlasTextur, abzeichenTextur, munitionTextur, WINTER_SKINS } from './skins-winter.js';
import { winterAbzeichenUrl } from './abzeichen-winter.js';
import { baueHut } from './huete.js';
import { net, netIsHost, netConnect, netSend, netDisconnect, serverZeit } from './net.js';
import { statZaehle, statSenden, statPlay, statGeraet, statNehmen } from './statistik.js';

const ladeMarken = { modul: performance.now() };
const rundeMarken = {};

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1f2a);

const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 100);
camera.position.set(0, 1.1, 3.4);
scene.add(camera);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.0, 0);
controls.enableDamping = true;
controls.minDistance = 1.5;
controls.maxDistance = 8;
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: null };
window.addEventListener('contextmenu', (e) => {
  if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
});

const hemi = new THREE.HemisphereLight(0xffffff, 0x40465a, 1.1);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(3, 6, 4);
scene.add(key);
const fill = new THREE.DirectionalLight(0xafc4ff, 0.5);
fill.position.set(-4, 2, -3);
scene.add(fill);

function setMatchLighting() {
  hemi.color.setHex(0xffffff);
  hemi.groundColor.setHex(0x9296a0);
  hemi.intensity = 1.8;
  key.color.setHex(0xffffff);
  key.intensity = 0.55;
  key.position.set(3, 6, 4);
  fill.intensity = 0.25;
  setCharShade(CHAR_SHADE_MATCH);
}

function setMenuLighting() {
  hemi.color.setHex(0xffffff);
  hemi.groundColor.setHex(0x40465a);
  hemi.intensity = 1.1;
  key.color.setHex(0xffe2b0);
  key.intensity = 2.1;
  key.position.set(-3.5, 5, 6);
  fill.intensity = 0.5;
  setCharShade(1);
}

let level = null;

const TEX_SIZE = 2048;
let characterMesh = null;

let paintRT = null;
let coverageRT = null;
let stampScene = null;
let stampCamera = null;
let stampMat = null;
let stampMesh = null;

let character = null;

const STAMP_VERT =  `
  attribute vec4 skinIndex;
  attribute vec4 skinWeight;
  uniform mat4 uBones[15];
  varying vec3 vPos;
  varying vec3 vNormal;
  varying float vZelle;
  void main() {
    mat4 skin =
      uBones[int(skinIndex.x)] * skinWeight.x +
      uBones[int(skinIndex.y)] * skinWeight.y +
      uBones[int(skinIndex.z)] * skinWeight.z +
      uBones[int(skinIndex.w)] * skinWeight.w;
    vPos = (skin * vec4(position, 1.0)).xyz;
    vNormal = mat3(skin) * normal;
    vZelle = floor(uv.x * 4.0) + floor(uv.y * 4.0) * 4.0;
    gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
  }
`;

const STAMP_FRAG =  `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying float vZelle;
  uniform vec3  uBrushPos;
  uniform vec3  uBrushNormal;
  uniform float uRadius;
  uniform vec3  uColor;
  uniform vec3  uAchse;
  uniform float uZellen;
  void main() {
    if (uZellen > 0.5 && mod(floor(uZellen / exp2(floor(vZelle + 0.5))), 2.0) < 0.5) discard;
    float d = length((vPos - uBrushPos) * uAchse);
    float a = 1.0 - smoothstep(uRadius * 0.84, uRadius, d);
    if (a <= 0.004) discard;
    if (dot(normalize(vNormal), uBrushNormal) < -0.15) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;
const COVERAGE_FRAG =  `
  void main() { gl_FragColor = vec4(1.0); }
`;

function initCharacter() {
  character = buildCharacter();
  scene.add(character.root);
  characterMesh = character.mesh;
  setupPaintTarget(characterMesh);
  setupPoses();

  document.getElementById('loading').classList.add('hidden');
}

function coverageNeuBerechnen(mesh) {
  stampMesh.geometry = mesh.geometry;
  const covMat = new THREE.ShaderMaterial({
    vertexShader: STAMP_VERT,
    fragmentShader: COVERAGE_FRAG,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  stampMesh.material = covMat;
  renderer.setRenderTarget(coverageRT);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(stampScene, stampCamera);
  renderer.setRenderTarget(null);
  stampMesh.material = stampMat;
  covMat.dispose();
}
function wechsleCharakter(variante) {
  if (!character || character.variante === variante) return;
  const alt = character;
  const neu = buildCharacter(variante);
  neu.root.position.copy(alt.root.position);
  neu.root.rotation.copy(alt.root.rotation);
  const waffeDran = playerGun && playerGun.parent && playerGun.parent !== camera;
  if (waffeDran) {
    detachGun(playerGun);
    playerGun = null;
  }
  scene.remove(alt.root);
  scene.add(neu.root);
  character = neu;
  characterMesh = neu.mesh;
  coverageNeuBerechnen(neu.mesh);
  neu.mesh.material.dispose();
  neu.mesh.material = makePaintableMaterial(paintRT.texture, TEX_SIZE);
  if (phase === 'home') paintRainbow();
  else clearPaint();
  character.setPose(currentPose);
  alt.mesh.geometry.dispose();
  alt.mesh.material.dispose();
  if (alt.mesh.skeleton) alt.mesh.skeleton.dispose();
  if (waffeDran) playerGun = attachGun(character, aktiverSkin());
}
function repairDegenerateUVs(mesh) {
  let geom = mesh.geometry;
  if (geom.index) geom = geom.toNonIndexed();
  const uv = geom.attributes.uv;
  if (!uv) return;
  const triCount = uv.count / 3;
  const MIN_AREA = 1.2 / (TEX_SIZE * TEX_SIZE);

  const bad = [];
  for (let t = 0; t < triCount; t++) {
    const i = t * 3;
    const area = Math.abs(
      (uv.getX(i + 1) - uv.getX(i)) * (uv.getY(i + 2) - uv.getY(i)) -
      (uv.getX(i + 2) - uv.getX(i)) * (uv.getY(i + 1) - uv.getY(i))
    ) / 2;
    if (area < MIN_AREA) bad.push(t);
  }
  if (bad.length === 0) {
    mesh.geometry = geom;
    return;
  }

  const G = 64;
  const occ = new Uint8Array(G * G);
  const badSet = new Set(bad);
  for (let t = 0; t < triCount; t++) {
    if (badSet.has(t)) continue;
    const i = t * 3;
    const us = [uv.getX(i), uv.getX(i + 1), uv.getX(i + 2)];
    const vs = [uv.getY(i), uv.getY(i + 1), uv.getY(i + 2)];
    const x0 = Math.max(0, Math.floor(Math.min(...us) * G));
    const x1 = Math.min(G - 1, Math.floor(Math.max(...us) * G));
    const y0 = Math.max(0, Math.floor(Math.min(...vs) * G));
    const y1 = Math.min(G - 1, Math.floor(Math.max(...vs) * G));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) occ[y * G + x] = 1;
  }
  const free = [];
  for (let cy = 1; cy < G - 1; cy++) {
    for (let cx = 1; cx < G - 1; cx++) {
      let ok = true;
      for (let dy = -1; dy <= 1 && ok; dy++) {
        for (let dx = -1; dx <= 1 && ok; dx++) {
          if (occ[(cy + dy) * G + cx + dx]) ok = false;
        }
      }
      if (ok) free.push([cx, cy]);
    }
  }
  bad.forEach((t, k) => {
    const cell = free[k * 2] || free[k];
    if (!cell) return;
    const [cx, cy] = cell;
    const i = t * 3;
    uv.setXY(i, (cx + 0.2) / G, (cy + 0.2) / G);
    uv.setXY(i + 1, (cx + 0.8) / G, (cy + 0.2) / G);
    uv.setXY(i + 2, (cx + 0.5) / G, (cy + 0.8) / G);
  });
  uv.needsUpdate = true;
  mesh.geometry = geom;
}

function setupPaintTarget(mesh) {
  paintRT = new THREE.WebGLRenderTarget(TEX_SIZE, TEX_SIZE, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
  paintRT.texture.colorSpace = THREE.SRGBColorSpace;

  renderer.setRenderTarget(paintRT);
  renderer.setClearColor(0xffffff, 1);
  renderer.clear();
  renderer.setClearColor(0x000000, 1);
  renderer.setRenderTarget(null);

  stampMat = new THREE.ShaderMaterial({
    vertexShader: STAMP_VERT,
    fragmentShader: STAMP_FRAG,
    uniforms: {
      uBrushPos: { value: new THREE.Vector3() },
      uBrushNormal: { value: new THREE.Vector3(0, 0, 1) },
      uRadius: { value: 0.08 },
      uColor: { value: new THREE.Color(1, 0, 0) },
      uAchse: { value: new THREE.Vector3(1, 1, 1) },
      uZellen: { value: 0 },
      uBones: { value: Array.from({ length: 15 }, () => new THREE.Matrix4()) },
    },
    blending: THREE.NormalBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  stampScene = new THREE.Scene();
  stampMesh = new THREE.Mesh(mesh.geometry, stampMat);
  stampMesh.frustumCulled = false;
  stampScene.add(stampMesh);
  stampCamera = new THREE.Camera();

  coverageRT = new THREE.WebGLRenderTarget(TEX_SIZE, TEX_SIZE, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
  const covMat = new THREE.ShaderMaterial({
    vertexShader: STAMP_VERT,
    fragmentShader: COVERAGE_FRAG,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  stampMesh.material = covMat;
  renderer.setRenderTarget(coverageRT);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(stampScene, stampCamera);
  renderer.setRenderTarget(null);
  stampMesh.material = stampMat;
  covMat.dispose();

  mesh.material = makePaintableMaterial(paintRT.texture, TEX_SIZE);
}

const CHAR_SHADE_MATCH = 0.27;
const CHAR_FLAT_LEVEL = 0.467;

let charShade = 1;
const paintableShaders = [];

function setCharShade(v) {
  charShade = v;
  for (const s of paintableShaders) s.uniforms.uShade.value = v;
}

function makePaintableMaterial(tex, texSize, abdeckung) {
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.7,
    metalness: 0.0,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCoverage = { value: abdeckung || coverageRT.texture };
    shader.uniforms.uTexel = { value: 1 / texSize };
    shader.uniforms.uShade = { value: charShade };
    shader.uniforms.uFlatLevel = { value: CHAR_FLAT_LEVEL };
    paintableShaders.push(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', `
        #include <map_pars_fragment>
        uniform sampler2D uCoverage;
        uniform float uTexel;
        uniform float uShade;
        uniform float uFlatLevel;
      `)
      .replace('#include <map_fragment>', `
        #ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
          if (texture2D( uCoverage, vMapUv ).r < 0.5) {
            float bestD = 99.0;
            for (int dx = -2; dx <= 2; dx++) {
              for (int dy = -2; dy <= 2; dy++) {
                vec2 off = vec2(float(dx), float(dy)) * uTexel;
                if (texture2D( uCoverage, vMapUv + off ).r > 0.5) {
                  float dd = abs(float(dx)) + abs(float(dy));
                  if (dd < bestD) {
                    bestD = dd;
                    sampledDiffuseColor = texture2D( map, vMapUv + off );
                  }
                }
              }
            }
          }
          diffuseColor *= sampledDiffuseColor;
        #endif
      `)
      .replace('#include <opaque_fragment>', `
        #include <opaque_fragment>
        gl_FragColor.rgb = mix(diffuseColor.rgb * uFlatLevel, gl_FragColor.rgb, uShade);
      `);
  };
  return mat;
}

function clearPaint() {
  if (!paintRT) return;
  renderer.setRenderTarget(paintRT);
  renderer.setClearColor(0xffffff, 1);
  renderer.clear();
  renderer.setClearColor(0x000000, 1);
  renderer.setRenderTarget(null);
  grundbildMalen(paintRT, characterMesh, character && character.variante);
}

function grundbildMalen(rt, mesh, variante) {
  const regeln = GRUNDBILDER[variante];
  if (!regeln || !stampMat || !mesh) return;
  const u = stampMat.uniforms;
  stampMesh.geometry = mesh.geometry;
  setIdentityStampBones();
  u.uBrushNormal.value.set(0, 0, 0);
  const prevAutoClear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(rt);
  for (const [zellen, farbe, mitte, radius, achse] of regeln) {
    u.uZellen.value = zellen ? zellen.reduce((m, z) => m + 2 ** z, 0) : 0;
    u.uColor.value.set(farbe);
    u.uRadius.value = radius || 999;
    u.uBrushPos.value.set(mitte ? mitte[0] : 0, mitte ? mitte[1] : 0, mitte ? mitte[2] : 0);
    u.uAchse.value.set(achse ? achse[0] : 1, achse ? achse[1] : 1, achse ? achse[2] : 1);
    renderer.render(stampScene, stampCamera);
  }
  renderer.setRenderTarget(null);
  renderer.autoClear = prevAutoClear;
  u.uZellen.value = 0;
  u.uAchse.value.set(1, 1, 1);
  stampMesh.geometry = characterMesh.geometry;
}

const abdeckungen = new Map();
function abdeckungFuer(mesh, variante) {
  if (!variante || !stampMesh) return null;
  if (abdeckungen.has(variante)) return abdeckungen.get(variante).texture;
  const rt = new THREE.WebGLRenderTarget(1024, 1024, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
  const covMat = new THREE.ShaderMaterial({
    vertexShader: STAMP_VERT,
    fragmentShader: COVERAGE_FRAG,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  stampMesh.geometry = mesh.geometry;
  stampMesh.material = covMat;
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(stampScene, stampCamera);
  renderer.setRenderTarget(null);
  stampMesh.material = stampMat;
  stampMesh.geometry = characterMesh.geometry;
  covMat.dispose();
  abdeckungen.set(variante, rt);
  return rt.texture;
}

const _meshInv = new THREE.Matrix4();
function updateStampBones() {
  const sk = characterMesh.skeleton;
  _meshInv.copy(characterMesh.matrixWorld).invert();
  const arr = stampMat.uniforms.uBones.value;
  for (let i = 0; i < sk.bones.length && i < arr.length; i++) {
    arr[i].copy(_meshInv).multiply(sk.bones[i].matrixWorld).multiply(sk.boneInverses[i]);
  }
}

const rundeFarben = new Set();
const rundePosen = new Set();
let letzterStempelQuest = 0;
function stampAt(restPos, restNormal) {
  if (phase === 'paint') {
    const jetzt = performance.now();
    if (jetzt - letzterStempelQuest > 250) {
      letzterStempelQuest = jetzt;
      questEvent('stamps', 1);
    }
    rundeFarben.add(currentColor);
    questEvent('colorsRound', rundeFarben.size, true);
  }
  updateStampBones();

  stampMat.uniforms.uColor.value.set(currentColor);
  stampMat.uniforms.uRadius.value = brushRadius3D();
  stampMat.uniforms.uBrushPos.value.copy(restPos);
  if (restNormal) stampMat.uniforms.uBrushNormal.value.copy(restNormal);

  const prevAutoClear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(paintRT);
  renderer.render(stampScene, stampCamera);
  renderer.setRenderTarget(null);
  renderer.autoClear = prevAutoClear;
}

function brushRadius3D() {
  return brushSize / 250;
}

function setupPoses() {
  playPose(0, true);
}

let currentPose = 0;
function playPose(index, silent) {
  index = (index + character.poses.length) % character.poses.length;
  character.setPose(index);
  currentPose = index;
  if (!silent && (phase === 'paint' || phase === 'seekWatch')) {
    rundePosen.add(index);
    questEvent('posesRound', rundePosen.size, true);
  }
  if (!silent) toast(character.poses[index].name, 'pose');
}

const raycaster = new THREE.Raycaster();
raycaster.params.Line = { threshold: 0.01 };
raycaster.params.Points = { threshold: 0.01 };
const pointer = new THREE.Vector2();
const _va = new THREE.Vector3();
const _vb = new THREE.Vector3();
const _vc = new THREE.Vector3();

let currentColor = '#e23b3b';
let brushSize = 18;
let isPainting = false;
let eyedropperActive = false;
let lastRestPos = null;

function pointerToNDC(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function raycastCharacter() {
  if (!characterMesh) return null;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObject(characterMesh, true);
  return hits.length && !hits[0].object.userData.prop ? hits[0] : null;
}

function trefferZiel(obj, liste) {
  for (let o = obj; o; o = o.parent) {
    const t = liste.find((x) => x.mesh === o);
    if (t) return t;
  }
  return null;
}

function brushDataFromHit(hit) {
  return {
    pos: characterMesh.worldToLocal(hit.point.clone()),
    normal: hit.face ? hit.face.normal.clone().normalize() : new THREE.Vector3(0, 0, 0),
  };
}

function paintStroke(target, normal) {
  if (!lastRestPos) {
    stampAt(target, normal);
  } else {
    const dist = lastRestPos.distanceTo(target);
    const step = Math.max(brushRadius3D() * 0.4, 1e-4);
    const n = Math.min(Math.ceil(dist / step), 64);
    for (let i = 1; i <= n; i++) {
      stampAt(_va.copy(lastRestPos).lerp(target, i / n), normal);
    }
  }
  lastRestPos = target.clone();
}

function farbZiele() {
  return level && level.probeMeshes && level.probeMeshes.length ? level.probeMeshes : level.group.children;
}

const GITTER_ZELLE = 1.5;
const GITTER_RAND = 0.05;
const gitterSpeicher = [new WeakMap(), new WeakMap()];
const _gitterBox = new THREE.Box3();
function gitterBauen(liste, rek) {
  const zellen = new Map();
  const immer = [];
  liste.forEach((o, i) => {
    if (!o || (rek && o.children && o.children.length)) {
      immer.push(i);
      return;
    }
    o.updateWorldMatrix(true, false);
    if (o.isInstancedMesh) {
      if (!o.boundingBox) o.computeBoundingBox();
      _gitterBox.copy(o.boundingBox).applyMatrix4(o.matrixWorld);
    } else if (o.geometry) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      _gitterBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    } else {
      immer.push(i);
      return;
    }
    if (_gitterBox.isEmpty() || !Number.isFinite(_gitterBox.min.x) || !Number.isFinite(_gitterBox.max.z)) {
      immer.push(i);
      return;
    }
    const x0 = Math.floor((_gitterBox.min.x - GITTER_RAND) / GITTER_ZELLE);
    const x1 = Math.floor((_gitterBox.max.x + GITTER_RAND) / GITTER_ZELLE);
    const z0 = Math.floor((_gitterBox.min.z - GITTER_RAND) / GITTER_ZELLE);
    const z1 = Math.floor((_gitterBox.max.z + GITTER_RAND) / GITTER_ZELLE);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 900) {
      immer.push(i);
      return;
    }
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const k = (x + 5000) * 10000 + (z + 5000);
        let a = zellen.get(k);
        if (!a) zellen.set(k, (a = []));
        a.push(i);
      }
    }
  });
  return { n: liste.length, erstes: liste[0], letztes: liste[liste.length - 1], zellen, immer, marke: new Uint32Array(liste.length), stempel: 0 };
}
function gitterKandidaten(g, liste, ray, near, far) {
  const o = ray.origin;
  const d = ray.direction;
  const ax = o.x + d.x * near;
  const az = o.z + d.z * near;
  const bx = o.x + d.x * far;
  const bz = o.z + d.z * far;
  const x0 = Math.floor((Math.min(ax, bx) - GITTER_RAND) / GITTER_ZELLE);
  const x1 = Math.floor((Math.max(ax, bx) + GITTER_RAND) / GITTER_ZELLE);
  const z0 = Math.floor((Math.min(az, bz) - GITTER_RAND) / GITTER_ZELLE);
  const z1 = Math.floor((Math.max(az, bz) + GITTER_RAND) / GITTER_ZELLE);
  if ((x1 - x0 + 1) * (z1 - z0 + 1) > 1500) return null;
  g.stempel++;
  const idx = [];
  for (const i of g.immer) {
    g.marke[i] = g.stempel;
    idx.push(i);
  }
  for (let x = x0; x <= x1; x++) {
    for (let z = z0; z <= z1; z++) {
      const a = g.zellen.get((x + 5000) * 10000 + (z + 5000));
      if (!a) continue;
      for (const i of a) {
        if (g.marke[i] !== g.stempel) {
          g.marke[i] = g.stempel;
          idx.push(i);
        }
      }
    }
  }
  idx.sort((p, q) => p - q);
  const out = new Array(idx.length);
  for (let k = 0; k < idx.length; k++) out[k] = liste[idx[k]];
  return out;
}
const KACHEL = 2;
const kachelSpeicher = new WeakMap();
const _kachelA = new THREE.Vector3();
const _kachelB = new THREE.Vector3();
const _kachelC = new THREE.Vector3();
const _kachelM = new THREE.Matrix4();
function kachelSchluessel(v) {
  return Math.floor(v.x / KACHEL) * 100000 + Math.floor(v.z / KACHEL);
}
function kachelnBauen(liste) {
  const out = [];
  for (const o of liste) {
    if (!o || o.children.length) {
      out.push(o);
      continue;
    }
    o.updateWorldMatrix(true, false);
    if (o.isInstancedMesh) {
      if (o.count <= 48 || o.morphTexture) {
        out.push(o);
        continue;
      }
      const gruppen = new Map();
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, _kachelM);
        const k = kachelSchluessel(_kachelA.setFromMatrixPosition(_kachelM).applyMatrix4(o.matrixWorld));
        let a = gruppen.get(k);
        if (!a) gruppen.set(k, (a = []));
        a.push(i);
      }
      for (const ids of gruppen.values()) {
        const im = new THREE.InstancedMesh(o.geometry, o.material, ids.length);
        ids.forEach((id, j) => {
          o.getMatrixAt(id, _kachelM);
          im.setMatrixAt(j, _kachelM);
        });
        im.matrixAutoUpdate = false;
        im.matrix.copy(o.matrixWorld);
        im.matrixWorld.copy(o.matrixWorld);
        im.userData = o.userData;
        im.computeBoundingBox();
        im.computeBoundingSphere();
        out.push(im);
      }
      continue;
    }
    const g = o.geometry;
    const pos = g && g.attributes.position;
    const idx = g && g.index;
    const n = pos ? (idx ? idx.count : pos.count) / 3 : 0;
    if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material) || n <= 300 || g.morphAttributes.position || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) {
      out.push(o);
      continue;
    }
    const zellen = new Map();
    for (let t = 0; t < n; t++) {
      const a = idx ? idx.getX(t * 3) : t * 3;
      const b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      _kachelA.fromBufferAttribute(pos, a).add(_kachelB.fromBufferAttribute(pos, b)).add(_kachelC.fromBufferAttribute(pos, c)).divideScalar(3).applyMatrix4(o.matrixWorld);
      const k = kachelSchluessel(_kachelA);
      let z = zellen.get(k);
      if (!z) zellen.set(k, (z = []));
      z.push(a, b, c);
    }
    for (const ix of zellen.values()) {
      const kg = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) kg.setAttribute(name, g.attributes[name]);
      kg.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1));
      kg.boundingBox = new THREE.Box3();
      for (const i of ix) kg.boundingBox.expandByPoint(_kachelA.fromBufferAttribute(pos, i));
      kg.boundingSphere = kg.boundingBox.getBoundingSphere(new THREE.Sphere());
      const km = new THREE.Mesh(kg, o.material);
      km.matrixAutoUpdate = false;
      km.matrix.copy(o.matrixWorld);
      km.matrixWorld.copy(o.matrixWorld);
      km.userData = o.userData;
      out.push(km);
    }
  }
  return out;
}
function kachelListe(liste) {
  let k = kachelSpeicher.get(liste);
  if (!k || k.n !== liste.length || k.erstes !== liste[0] || k.letztes !== liste[liste.length - 1]) {
    k = { n: liste.length, erstes: liste[0], letztes: liste[liste.length - 1], liste: kachelnBauen(liste) };
    kachelSpeicher.set(liste, k);
  }
  return k.liste;
}
function treffer(strahl, liste, rek) {
  if (level && (liste === level.collisionMeshes || liste === level.probeMeshes)) {
    if (liste === level.probeMeshes) liste = kachelListe(liste);
    if (Number.isFinite(strahl.far)) {
      const speicher = gitterSpeicher[rek ? 1 : 0];
      let g = speicher.get(liste);
      if (!g || g.n !== liste.length || g.erstes !== liste[0] || g.letztes !== liste[liste.length - 1]) {
        g = gitterBauen(liste, rek);
        speicher.set(liste, g);
      }
      const kandidaten = gitterKandidaten(g, liste, strahl.ray, strahl.near, strahl.far);
      if (kandidaten) return strahl.intersectObjects(kandidaten, rek);
    }
  }
  return strahl.intersectObjects(liste, rek);
}

function albedoCanvas(tex) {
  if (tex.__alb) return tex.__alb;
  const img = tex.image;
  const cvx = document.createElement('canvas');
  cvx.width = Math.min(img.width || 256, 512);
  cvx.height = Math.min(img.height || 256, 512);
  const g = cvx.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, cvx.width, cvx.height);
  cvx.daten = g.getImageData(0, 0, cvx.width, cvx.height).data;
  tex.__alb = cvx;
  return cvx;
}

function albedoFromHit(h) {
  if (h.object.userData.albedoBei && h.point) {
    const eigen = h.object.userData.albedoBei(h.point);
    if (eigen) return eigen;
  }
  let mat = h.object.material;
  if (Array.isArray(mat)) mat = mat[h.face && h.face.materialIndex != null ? h.face.materialIndex : 0] || null;
  if (mat && mat.transparent && !mat.map && mat.opacity != null && mat.opacity < 0.5) return null;
  if (mat && mat.map && mat.map.image && h.uv) {
    try {
      const cvx = albedoCanvas(mat.map);
      const rep = mat.map.repeat || { x: 1, y: 1 };
      const u = (((h.uv.x * rep.x) % 1) + 1) % 1;
      const v = (((h.uv.y * rep.y) % 1) + 1) % 1;
      const k = (Math.min(cvx.height - 1, Math.floor((1 - v) * cvx.height)) * cvx.width + Math.min(cvx.width - 1, Math.floor(u * cvx.width))) * 4;
      const px = cvx.daten;
      if (px[k + 3] < 60) return null;

      let cr = 1, cg = 1, cb = 1;
      if (mat.color) {
        const sc = mat.color.clone().convertLinearToSRGB();
        cr = sc.r; cg = sc.g; cb = sc.b;
      }
      const mul = (t2, c2) => Math.round(Math.pow(Math.pow(t2 / 255, 2.2) * Math.pow(c2, 2.2), 1 / 2.2) * 255);
      return '#' + [mul(px[k], cr), mul(px[k + 1], cg), mul(px[k + 2], cb)]
        .map((x) => Math.min(255, Math.max(0, x)).toString(16).padStart(2, '0')).join('');
    } catch (err) {}
  }
  if (mat && mat.color && !mat.map) {
    return '#' + mat.color.getHexString();
  }
  return null;
}

const PROBE_SIZE = 32;
const CHAR_LIGHT_FALLBACK = [0.71, 0.71, 0.72];
let probeRT = null;
let probeMat = null;
let probeCam = null;
const _probeBox = new THREE.Box3();
const _probeMid = new THREE.Vector3();
const _probeDir = new THREE.Vector3();

function charLightFactor() {
  if (!characterMesh || !character || !character.root.visible) return CHAR_LIGHT_FALLBACK;
  if (!probeRT) {
    probeRT = new THREE.WebGLRenderTarget(PROBE_SIZE, PROBE_SIZE, { depthBuffer: true, stencilBuffer: false });
    probeRT.texture.colorSpace = THREE.SRGBColorSpace;
    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    white.colorSpace = THREE.SRGBColorSpace;
    white.needsUpdate = true;
    probeMat = makePaintableMaterial(white, TEX_SIZE);
    probeCam = new THREE.PerspectiveCamera(45, 1, 0.05, 100);
  }
  _probeBox.setFromObject(character.root);
  if (_probeBox.isEmpty()) return CHAR_LIGHT_FALLBACK;
  _probeBox.getCenter(_probeMid);
  _probeDir.copy(camera.position).sub(_probeMid);
  if (_probeDir.lengthSq() < 1e-6) _probeDir.set(0, 0, 1);
  _probeDir.normalize();
  probeCam.position.copy(_probeMid).addScaledVector(_probeDir, 4);
  probeCam.lookAt(_probeMid);
  probeCam.updateMatrixWorld(true);

  const prevMat = characterMesh.material;
  const prevBg = scene.background;
  const prevRT = renderer.getRenderTarget();
  const hidden = [];
  for (const ch of scene.children) {
    if (ch === character.root || ch.isLight || ch.isCamera || !ch.visible) continue;
    ch.visible = false;
    hidden.push(ch);
  }
  for (const p of Object.values(character.props || {})) {
    if (!p.visible) continue;
    p.visible = false;
    hidden.push(p);
  }
  const buf = new Uint8Array(PROBE_SIZE * PROBE_SIZE * 4);
  try {
    characterMesh.material = probeMat;
    scene.background = null;
    renderer.setRenderTarget(probeRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, probeCam);
    renderer.readRenderTargetPixels(probeRT, 0, 0, PROBE_SIZE, PROBE_SIZE, buf);
  } finally {
    renderer.setRenderTarget(prevRT);
    renderer.setClearColor(0x000000, 1);
    characterMesh.material = prevMat;
    scene.background = prevBg;
    for (const ch of hidden) ch.visible = true;
  }

  let n = 0, sr = 0, sg = 0, sb = 0;
  for (let i = 0; i < PROBE_SIZE * PROBE_SIZE; i++) {
    if (buf[i * 4 + 3] < 128) continue;
    sr += buf[i * 4]; sg += buf[i * 4 + 1]; sb += buf[i * 4 + 2]; n++;
  }
  if (n < 8) return CHAR_LIGHT_FALLBACK;
  return [sr / n / 255, sg / n / 255, sb / n / 255];
}

function paintToMatch(rgb, f) {
  let v = rgb.map((c, i) => c / Math.max(0.05, f[i]));
  const m = Math.max(v[0], v[1], v[2]);
  if (m > 255) v = v.map((c) => (c * 255) / m);
  return '#' + v.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0')).join('');
}

const WALL_LIGHT_DOWN = 0.32;
const WALL_LIGHT_SIDE = 0.70;
const WALL_LIGHT_UP = 1.30;
const _wandN = new THREE.Vector3();

const _lichtRichtung = new THREE.Vector3();
const _lichtAn = [0, 0, 0];
function matchLichtAn(n) {
  const w = 0.5 * n.y + 0.5;
  const k = Math.max(0, n.dot(_lichtRichtung.copy(key.position).sub(key.target.position).normalize())) * key.intensity;
  const f = Math.max(0, n.dot(_lichtRichtung.copy(fill.position).sub(fill.target.position).normalize())) * fill.intensity;
  const kanal = ['r', 'g', 'b'];
  for (let i = 0; i < 3; i++) {
    const c = kanal[i];
    _lichtAn[i] = ((hemi.groundColor[c] + (hemi.color[c] - hemi.groundColor[c]) * w) * hemi.intensity + key.color[c] * k + fill.color[c] * f) / Math.PI;
  }
  return _lichtAn;
}

function wallLightFactor(ny) {
  if (ny >= 0) return WALL_LIGHT_SIDE + (WALL_LIGHT_UP - WALL_LIGHT_SIDE) * ny;
  return WALL_LIGHT_SIDE + (WALL_LIGHT_SIDE - WALL_LIGHT_DOWN) * ny;
}

function botPaintFromHit(h) {
  const hex = albedoFromHit(h);
  if (!hex) return null;
  let ny = 0;
  _wandN.set(0, 1, 0);
  if (h.face && h.face.normal && h.object) ny = _wandN.copy(h.face.normal).transformDirection(h.object.matrixWorld).y;
  const gebacken = level && level.lichtBei && h.point ? level.lichtBei(h.point, _wandN, h) : null;
  if (gebacken) {
    const unbeleuchtet = h.object && h.object.material && h.object.material.isMeshBasicMaterial;
    const licht = unbeleuchtet ? null : matchLichtAn(_wandN);
    const rgb = [1, 3, 5].map((i, k) => {
      const c = Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2);
      return Math.pow(unbeleuchtet ? c : c * gebacken[k] * licht[k], 1 / 2.2) * 255;
    });
    return paintToMatch(rgb, CHAR_LIGHT_FALLBACK);
  }
  const f = wallLightFactor(ny);
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) * f);
  return paintToMatch(rgb, CHAR_LIGHT_FALLBACK);
}

let pipettenWunsch = null;
function pickColorAt(e) {
  const rect = canvas.getBoundingClientRect();
  const gl = renderer.getContext();
  const bw = renderer.domElement.width;
  const bh = renderer.domElement.height;
  const sx = Math.floor(((e.clientX - rect.left) / rect.width) * bw);
  const sy = Math.floor(((e.clientY - rect.top) / rect.height) * bh);
  const N = 9;
  const x0 = Math.max(0, Math.min(bw - N, sx - (N >> 1)));
  const y0 = Math.max(0, Math.min(bh - N, bh - sy - (N >> 1)));
  const b = new Uint8Array(4 * N * N);
  gl.readPixels(x0, y0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, b);
  const ch = [0, 1, 2].map((k) => {
    const a = [];
    for (let i = 0; i < N * N; i++) a.push(b[i * 4 + k]);
    a.sort((p, q) => p - q);
    return a[a.length >> 1];
  });
  return paintToMatch(ch, charLightFactor());
}

canvas.addEventListener('pointerdown', (e) => {
  if (phase === 'seekPlay') {
    if (look.on) accuse(e);
    return;
  }
  if ((phase !== 'paint' && phase !== 'seekWatch' && phase !== 'lobby') || !paintMode) return;
  if (e.button !== 0) return;
  pointerToNDC(e);

  if (eyedropperActive) {
    pipettenWunsch = { clientX: e.clientX, clientY: e.clientY };
    setEyedropper(false);
    return;
  }

  const hit = raycastCharacter();
  if (hit && hit.uv) {
    isPainting = true;
    controls.enabled = false;
    lastRestPos = null;
    const rd = brushDataFromHit(hit);
    paintStroke(rd.pos, rd.normal);
    netSendStamp(rd.pos, true);
  }
});

window.addEventListener('pointermove', (e) => {
  if (!isPainting) return;
  pointerToNDC(e);
  const hit = raycastCharacter();
  if (hit && hit.uv) {
    const rd = brushDataFromHit(hit);
    paintStroke(rd.pos, rd.normal);
    netSendStamp(rd.pos);
  }
});

function endPaintStroke() {
  isPainting = false;
  lastRestPos = null;
  if (!freecam && !look.on && (phase === 'paint' || phase === 'lobby' || (phase === 'seekWatch' && seek && !seek.spectate))) controls.enabled = true;
}
window.addEventListener('pointerup', endPaintStroke);
window.addEventListener('pointercancel', endPaintStroke);

let toastT = null;
function toast(msg, icon, ms) {
  const el = document.getElementById('toast');
  if (icon) {
    el.innerHTML = '<img class="ticon" src="./assets/' + icon + '_icon.png" alt="" />';
    el.appendChild(document.createTextNode(msg));
  } else {
    el.textContent = msg;
  }
  el.classList.remove('hidden');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.add('hidden'), ms || 1300);
}

let hue = 0, sat = 0.85, val = 0.85;
const wheelCv = document.getElementById('hueWheel');
const wheelCtx = wheelCv.getContext('2d');
const WR = wheelCv.width / 2;

function drawWheel() {
  if (wheelCtx.createConicGradient) {
    const grad = wheelCtx.createConicGradient(0, WR, WR);
    for (let i = 0; i <= 12; i++) grad.addColorStop(i / 12, 'hsl(' + (i * 30) + ',100%,50%)');
    wheelCtx.fillStyle = grad;
    wheelCtx.beginPath();
    wheelCtx.arc(WR, WR, WR - 2, 0, 7);
    wheelCtx.fill();
  } else {
    for (let i = 0; i < 360; i++) {
      wheelCtx.fillStyle = 'hsl(' + i + ',100%,50%)';
      wheelCtx.beginPath();
      wheelCtx.moveTo(WR, WR);
      wheelCtx.arc(WR, WR, WR - 2, ((i - 0.6) * Math.PI) / 180, ((i + 0.6) * Math.PI) / 180);
      wheelCtx.closePath();
      wheelCtx.fill();
    }
  }
  const rad = wheelCtx.createRadialGradient(WR, WR, 0, WR, WR, WR - 2);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  wheelCtx.fillStyle = rad;
  wheelCtx.beginPath();
  wheelCtx.arc(WR, WR, WR - 2, 0, 7);
  wheelCtx.fill();
}
drawWheel();

function hsvToHex(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    const c = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return '#' + f(5) + f(3) + f(1);
}
function hexToHsv(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 0) {
    if (mx === r) h = 60 * (((g - b) / d) % 6);
    else if (mx === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  return { h, s: mx === 0 ? 0 : d / mx, v: mx };
}

function refreshColorUI() {
  currentColor = hsvToHex(hue, sat, val);
  document.getElementById('colorPreview').style.background = currentColor;
  const a = (hue * Math.PI) / 180;
  const r = sat * (WR - 8);
  document.getElementById('wheelMark').style.left = (WR + Math.cos(a) * r) + 'px';
  document.getElementById('wheelMark').style.top = (WR + Math.sin(a) * r) + 'px';
  const sl = document.getElementById('valSlider');
  sl.style.background = 'linear-gradient(to bottom, ' + hsvToHex(hue, sat, 1) + ', #000)';
  document.getElementById('valThumb').style.top = ((1 - val) * (sl.clientHeight - 4) + 2) + 'px';
  document.getElementById('paintHexT').textContent = currentColor.toUpperCase();
  document.getElementById('paintPanel').style.setProperty('--farbe', currentColor);
}

function setColor(hex) {
  const c = hexToHsv(hex);
  hue = c.h; sat = c.s; val = c.v;
  refreshColorUI();
}

function wheelPick(e) {
  const rect = wheelCv.getBoundingClientRect();
  const k = wheelCv.width / (rect.width || wheelCv.width);
  const x = (e.clientX - rect.left) * k - WR;
  const y = (e.clientY - rect.top) * k - WR;
  const d = Math.hypot(x, y);
  hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  sat = Math.min(1, d / (WR - 8));
  refreshColorUI();
}
let wheelDrag = false, valDrag = false;
wheelCv.addEventListener('pointerdown', (e) => { wheelDrag = true; wheelPick(e); });
const valSliderEl = document.getElementById('valSlider');
function valPick(e) {
  const rect = valSliderEl.getBoundingClientRect();
  val = 1 - Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
  refreshColorUI();
}
valSliderEl.addEventListener('pointerdown', (e) => { valDrag = true; valPick(e); });
window.addEventListener('pointermove', (e) => {
  if (wheelDrag) wheelPick(e);
  if (valDrag) valPick(e);
});
function endColorDrag() { wheelDrag = false; valDrag = false; }
window.addEventListener('pointerup', endColorDrag);
window.addEventListener('pointercancel', endColorDrag);

function setEyedropper(on) {
  eyedropperActive = on;
  document.getElementById('pickBtn').classList.toggle('active', on);
  canvas.style.cursor = on ? 'crosshair' : 'default';
}
document.getElementById('pickBtn').addEventListener('click', () => {
  if (!paintMode) togglePaintMode(true);
  setEyedropper(!eyedropperActive);
});
document.getElementById('fillBtn').addEventListener('click', () => {
  fillCharacter();
  if (phase === 'paint') questEvent('fill', 1);
  if (net.online) netSend({ t: 'fill', c: currentColor });
  toast('Filled!', 'fill');
});
document.getElementById('resetBtn').addEventListener('click', () => {
  clearPaint();
  if (youAreSeeker && phase === 'paint') {
    fillCharacter(SEEKER_BODY);
    if (net.online) netSend({ t: 'fill', c: SEEKER_BODY });
  } else if (net.online) netSend({ t: 'clearp' });
  toast('Reset!', 'trash');
});

function fillCharacter(hex) {
  updateStampBones();
  stampMat.uniforms.uColor.value.set(hex || currentColor);
  stampMat.uniforms.uRadius.value = 999;
  stampMat.uniforms.uBrushPos.value.set(0, 0, 0);
  stampMat.uniforms.uBrushNormal.value.set(0, 0, 0);
  const prevAutoClear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(paintRT);
  renderer.render(stampScene, stampCamera);
  renderer.setRenderTarget(null);
  renderer.autoClear = prevAutoClear;
}

const BOT_TEX_SIZE = 512;

function setIdentityStampBones() {
  const arr = stampMat.uniforms.uBones.value;
  for (let i = 0; i < arr.length; i++) arr[i].identity();
}

function initBotSkin(bot, size) {
  if (bot.skinRT) return;
  const texSize = size || BOT_TEX_SIZE;
  bot.skinRT = new THREE.WebGLRenderTarget(texSize, texSize, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
  bot.skinRT.texture.colorSpace = THREE.SRGBColorSpace;
  clearSkinRT(bot);
  bot.mesh.material.dispose();
  bot.mesh.material = makePaintableMaterial(bot.skinRT.texture, texSize, abdeckungFuer(bot.mesh, bot.variante));
}

function setStampBonesFromMesh(mesh) {
  const sk = mesh.skeleton;
  _meshInv.copy(mesh.matrixWorld).invert();
  const arr = stampMat.uniforms.uBones.value;
  for (let i = 0; i < sk.bones.length && i < arr.length; i++) {
    arr[i].copy(_meshInv).multiply(sk.bones[i].matrixWorld).multiply(sk.boneInverses[i]);
  }
}

function botStamp(bot, pos, radius, hex, posed) {
  if (posed) setStampBonesFromMesh(bot.mesh);
  else setIdentityStampBones();
  stampMat.uniforms.uColor.value.set(hex);
  stampMat.uniforms.uRadius.value = radius;
  stampMat.uniforms.uBrushPos.value.copy(pos);
  stampMat.uniforms.uBrushNormal.value.set(0, 0, 0);
  stampMesh.geometry = bot.mesh.geometry;
  const prevAutoClear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(bot.skinRT);
  renderer.render(stampScene, stampCamera);
  renderer.setRenderTarget(null);
  renderer.autoClear = prevAutoClear;
  stampMesh.geometry = characterMesh.geometry;
}

function planBotPaint(bot, colors, spot) {
  initBotSkin(bot);
  const err = (1 - bot.skill) * 0.06;
  bot.fillCol = colors[0];
  bot.filled = false;
  bot.stamps = [];
  if (spot && level && level.collisionMeshes && level.collisionMeshes.length) {
    const offX = (Math.random() - 0.5) * (1 - bot.skill) * 0.15;
    const offY = (Math.random() - 0.5) * (1 - bot.skill) * 0.1;
    let sampleAt;
    if (spot.floor) {
      const dx = -Math.sin(spot.ry), dz = -Math.cos(spot.ry);
      const tx = Math.cos(spot.ry), tz = -Math.sin(spot.ry);
      sampleAt = (gx, gy) => {
        _rayO.set(spot.x + dx * (gy * 0.5 + offY) + tx * (gx * 0.5 + offX), 1.4, spot.z + dz * (gy * 0.5 + offY) + tz * (gx * 0.5 + offX));
        _rayD.set(0, -1, 0);
        colRay.set(_rayO, _rayD);
        colRay.far = 3;
        const hits = treffer(colRay, farbZiele(), true);
        for (const hh of hits) {
          const cc2 = botPaintFromHit(hh);
          if (cc2) return cc2;
        }
        return null;
      };
    } else {
      const by = spot.cy || 0;
      const fy = spot.cy ? spot.ry + Math.PI : spot.ry;
      const cosF = Math.cos(fy), sinF = Math.sin(fy);
      const bx = -Math.sin(spot.ry), bz = -Math.cos(spot.ry);
      sampleAt = (gx, gy) => {
        const sx = gx * 0.5 + offX;
        _rayO.set(spot.x + sx * cosF - bx * 0.45, Math.max(0.05, by + gy * 0.5 + offY), spot.z - sx * sinF - bz * 0.45);
        _rayD.set(bx, 0, bz);
        colRay.set(_rayO, _rayD);
        colRay.far = 2.8;
        const hits = treffer(colRay, farbZiele(), true);
        for (const hh of hits) {
          const cc2 = botPaintFromHit(hh);
          if (cc2) return cc2;
        }
        return null;
      };
    }
    const colorDist = (a, b) => {
      return Math.abs(parseInt(a.slice(1, 3), 16) - parseInt(b.slice(1, 3), 16))
        + Math.abs(parseInt(a.slice(3, 5), 16) - parseInt(b.slice(3, 5), 16))
        + Math.abs(parseInt(a.slice(5, 7), 16) - parseInt(b.slice(5, 7), 16));
    };
    const vd = spot.cy ? -1 : 1;
    const precise = Math.random() < 0.6;
    const wobAmp = precise ? 0.006 : (1 - bot.skill) * 0.06 + 0.03;
    const yJit = precise ? 0 : 0.02;
    let lastCol = colors[0];
    const gxs = [];
    for (let gx = -0.5; gx <= 0.5; gx += 0.04) gxs.push(gx);
    const colCount = new Map();
    let flip = false;
    for (let gy = 0.08; gy <= 1.94; gy += 0.11) {
      const rowC = [];
      for (const gx of gxs) {
        const c = sampleAt(gx, gy);
        if (c) lastCol = c;
        rowC.push(c || lastCol);
      }
      const runs = [];
      let start = 0;
      for (let i = 1; i <= rowC.length; i++) {
        if (i === rowC.length || colorDist(rowC[i], rowC[start]) > 24) {
          runs.push({ s: start, e: i - 1, col: rowC[(start + i - 1) >> 1] });
          start = i;
        }
      }
      const wob = (Math.random() - 0.5) * wobAmp;
      const zBase = (gy > 1.35 ? 0.2 : 0.14) * vd;
      const row = [];
      for (const run of runs) {
        colCount.set(run.col, (colCount.get(run.col) || 0) + (run.e - run.s + 1));
        const col = shiftColor(run.col, err * 0.35);
        const x0 = gxs[run.s];
        const w = (run.e - run.s + 1) * 0.04;
        let r, n;
        if (w <= 0.09) {
          r = 0.07;
          n = 1;
        } else {
          r = Math.min(0.11, w / 2 + 0.02);
          n = Math.max(1, Math.ceil(w / (r * 1.1)));
        }
        for (let k = 0; k < n; k++) {
          const cx = n === 1 ? x0 + w / 2 - 0.02 : x0 + (w - 0.04) * (k / (n - 1));
          const px = cx + wob;
          row.push({ pos: new THREE.Vector3(px, gy + (Math.random() - 0.5) * yJit, zBase), radius: r, col });
          if (Math.abs(px) > 0.26) row.push({ pos: new THREE.Vector3(px, gy, 0), radius: r + 0.02, col });
        }
      }
      row.push({ pos: new THREE.Vector3(-0.55 + wob, gy, 0), radius: 0.15, col: shiftColor(rowC[0], err * 0.35) });
      row.push({ pos: new THREE.Vector3(0.55 + wob, gy, 0), radius: 0.15, col: shiftColor(rowC[rowC.length - 1], err * 0.35) });
      if (flip) row.reverse();
      flip = !flip;
      bot.stamps.push(...row);
      if (bot.stamps.length > 950) break;
    }
    if (precise) {
      for (const cx of [-0.4, -0.2, 0, 0.2, 0.4]) {
        const colC = [];
        const ys = [];
        for (let gy = 0.06; gy <= 1.94; gy += 0.035) {
          const c = sampleAt(cx, gy);
          if (c) lastCol = c;
          colC.push(c || lastCol);
          ys.push(gy);
        }
        let s0 = 0;
        for (let i = 1; i <= colC.length; i++) {
          if (i === colC.length || colorDist(colC[i], colC[s0]) > 24) {
            const h = (i - s0) * 0.035;
            if (h <= 0.1 && s0 > 0 && i < colC.length) {
              const yc = (ys[s0] + ys[i - 1]) / 2;
              const col = shiftColor(colC[(s0 + i - 1) >> 1], err * 0.3);
              const zB = (yc > 1.35 ? 0.2 : 0.14) * vd;
              for (const ox of [-0.08, 0, 0.08]) {
                const px = cx + ox;
                bot.stamps.push({ pos: new THREE.Vector3(px, yc, zB), radius: 0.055, col });
                if (Math.abs(px) > 0.26) bot.stamps.push({ pos: new THREE.Vector3(px, yc, 0), radius: 0.07, col });
              }
            }
            s0 = i;
          }
        }
      }
    }
    let bestN = 0;
    for (const [cc] of colCount) {
      let n = 0;
      for (const [c2, m] of colCount) if (colorDist(cc, c2) <= 40) n += m;
      if (n > bestN) { bestN = n; bot.fillCol = cc; }
    }
  }
  if (!bot.stamps.length && colors.length > 1) {
    const n = Math.round(5 + bot.skill * 9);
    for (let i = 0; i < n; i++) {
      bot.stamps.push({
        pos: new THREE.Vector3((Math.random() - 0.5) * 0.9, Math.random() * 1.9, (Math.random() - 0.5) * 0.6),
        radius: 0.1 + Math.random() * 0.12,
        col: shiftColor(colors[1 + ((Math.random() * (colors.length - 1)) | 0)], err),
      });
    }
  }
  bot.shownStamps = 0;
}

function botFill(bot) {
  if (bot.filled || !bot.fillCol) return;
  bot.filled = true;
  botStamp(bot, new THREE.Vector3(0, 1, 0), 999, bot.fillCol);
  if (net.online && netIsHost() && bot.netId != null) {
    netSend({ t: 'bstamp', id: bot.netId, x: 0, y: 1, z: 0, r: 999, c: bot.fillCol });
  }
}

function setBotPaintProgress(bot, t) {
  if (!bot.stamps) return;
  const target = Math.min(bot.stamps.length, Math.ceil(t * bot.stamps.length));
  for (let i = bot.shownStamps; i < target; i++) {
    const s = bot.stamps[i];
    botStamp(bot, s.pos, s.radius, s.col);
    if (net.online && netIsHost() && bot.netId != null) {
      netSend({ t: 'bstamp', id: bot.netId, x: +s.pos.x.toFixed(3), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(3), r: +s.radius.toFixed(3), c: s.col });
    }
  }
  bot.shownStamps = Math.max(bot.shownStamps, target);
}

function paintBotRandom(bot) {
  const cols = ['#e84393', '#f39c12', '#27ae60', '#2980ef', '#8e44ad', '#16c79a'];
  planBotPaint(bot, [cols[(Math.random() * cols.length) | 0], cols[(Math.random() * cols.length) | 0]]);
  if (Math.random() < 0.6) botFill(bot);
  setBotPaintProgress(bot, 0.4 + Math.random() * 0.6);
}

const keys = {};
let paintMode = false;
const FLOOR = { x0: -11.85, x1: 11.85, z0: -7.85, z1: 7.85 };
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mv = new THREE.Vector3();
const _prevTarget = new THREE.Vector3();

const CHAR_EYE = 0.53;
let velY = 0;
let grounded = true;
let climbing = false;
let climbWall = null;
let climbN = { x: 0, z: 1 };
let climbMissT = 0;
const colRay = new THREE.Raycaster();
colRay.params.Line = { threshold: 0.01 };
colRay.params.Points = { threshold: 0.01 };
const _rayO = new THREE.Vector3();
const _rayD = new THREE.Vector3();
const _hitN = new THREE.Vector3();

function roofLimit() {
  const y = level && (level.kletterY || level.roofY);
  return y ? y - 0.95 : 1e9;
}

function levelBounds() {
  if (level && level.navBounds) return level.navBounds;
  if (level && level.bounds) {
    return { x0: level.bounds.min.x + 0.25, x1: level.bounds.max.x - 0.25, z0: level.bounds.min.z + 0.25, z1: level.bounds.max.z - 0.25 };
  }
  return FLOOR;
}

function groundHeightAt(x, y, z) {
  if (level && level.collisionMeshes) {
    _rayO.set(x, y + 0.8, z);
    _rayD.set(0, -1, 0);
    colRay.set(_rayO, _rayD);
    colRay.far = y + 2.5;
    const hits = treffer(colRay, level.collisionMeshes, false);
    if (hits.length) return hits[0].point.y;
    return 0;
  }
  return 0;
}

const CAM_RAND = 0.32;
const CAM_BODEN = 0.3;
const CAM_MIN = 0.25;
const CAM_FP = 1.15;
const CAM_FP_ZURUECK = 0.35;
let camIchSicht = false;
function freieKameraDistanz(px, py, pz, dx, dy, dz, wunsch, minWert) {
  if (!level || !level.collisionMeshes || !level.collisionMeshes.length) return wunsch;
  _rayO.set(px, py, pz);
  _rayD.set(dx, dy, dz);
  colRay.set(_rayO, _rayD);
  colRay.far = wunsch + CAM_RAND;
  const hits = treffer(colRay, level.collisionMeshes, false);
  if (!hits.length) return wunsch;
  return Math.max(minWert, Math.min(wunsch, hits[0].distance - CAM_RAND));
}

function trampolinKraft(p, gy) {
  if (!level || !level.trampoline) return 0;
  for (const t of level.trampoline) {
    if (Math.abs(gy - t.y) < 0.15 && Math.hypot(p.x - t.x, p.z - t.z) <= t.r) return t.kraft;
  }
  return 0;
}

const _kletterFigur = new THREE.Box3();
const _kletterVersatz = new THREE.Vector3();
function kletterBlockiert(dx, dy, dz) {
  if (!level || !level.kletterStopp || !characterMesh) return false;
  _kletterFigur.setFromObject(characterMesh);
  _kletterFigur.translate(_kletterVersatz.set(dx, dy, dz));
  for (const b of level.kletterStopp) if (b.intersectsBox(_kletterFigur)) return true;
  return false;
}

function collideWalls(p, r, dirX, dirZ) {
  if (!level) return null;
  let contact = null;
  if (level.collisionMeshes) {
    const dirs = [];
    if (dirX !== undefined && (dirX !== 0 || dirZ !== 0)) {
      const dl = Math.hypot(dirX, dirZ) || 1;
      dirs.push([dirX / dl, dirZ / dl]);
    }
    dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
    for (const [ddx, ddz] of dirs) {
      _rayD.set(ddx, 0, ddz);
      _rayO.set(p.x - ddx * 0.1, p.y + 0.3, p.z - ddz * 0.1);
      colRay.set(_rayO, _rayD);
      colRay.far = r + 0.28;
      const hits = treffer(colRay, level.collisionMeshes, false);
      if (!hits.length) continue;
      const h = hits[0];
      _hitN.copy(h.face ? h.face.normal : _rayD.clone().negate());
      _hitN.transformDirection(h.object.matrixWorld);
      if (_hitN.dot(_rayD) > 0) _hitN.negate();
      if (Math.abs(_hitN.y) >= 0.55) continue;
      const nl = Math.hypot(_hitN.x, _hitN.z) || 1;
      const nx = _hitN.x / nl, nz = _hitN.z / nl;
      const dPlane = (p.x - h.point.x) * nx + (p.z - h.point.z) * nz;
      if (dPlane < r) {
        p.x += nx * (r - dPlane);
        p.z += nz * (r - dPlane);
      }
      contact = { nx, nz, wall: { h: level.bounds.max.y }, obj: h.object };
    }
  } else {
    for (const w of level.walls) {
      if (p.y > (w.h || 3)) continue;
      const hx = w.w / 2 + r, hz = w.d / 2 + r;
      const dx = p.x - w.x, dz = p.z - w.z;
      if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
        const px = hx - Math.abs(dx);
        const pz = hz - Math.abs(dz);
        if (px < pz) {
          const s = Math.sign(dx || 1);
          p.x = w.x + s * hx;
          contact = { wall: w, nx: s, nz: 0 };
        } else {
          const s = Math.sign(dz || 1);
          p.z = w.z + s * hz;
          contact = { wall: w, nx: 0, nz: s };
        }
      }
    }
  }
  const B = levelBounds();
  p.x = Math.min(B.x1, Math.max(B.x0, p.x));
  p.z = Math.min(B.z1, Math.max(B.z0, p.z));
  return contact;
}

function canWalk() {
  if (paintMode || wheelOpen) return false;

  if (!document.getElementById('overlay').classList.contains('hidden')) return false;
  if (phase === 'paint' || phase === 'seekPlay' || phase === 'lobby') return true;
  if (phase === 'seekWatch' && seek && !seek.spectate && playerActor && !playerActor.found) return true;
  return false;
}

function attachToWall(contact) {
  if (kletterBlockiert(0, 0, 0)) return;
  const altVelY = velY;
  climbing = true;
  climbWall = contact.wall;
  climbN = { x: contact.nx, z: contact.nz };
  climbMissT = 0;
  velY = 0;
  grounded = false;

  character.root.rotation.x = 0;
  character.root.rotation.y = Math.atan2(-climbN.x, -climbN.z);
  character.setPose(0);
  const q = character.root.position;
  const ax = q.x, ay = q.y, az = q.z;
  if (!snapToWall(q)) {
    climbing = false;
    character.setPose(currentPose);
    return;
  }
  if (level.collisionMeshes && saeule(q) !== null) {
    q.set(ax, ay, az);
    velY = altVelY;
    climbing = false;
    character.setPose(currentPose);
    return;
  }
  questEvent('climb', 1);
  toast(IS_TOUCH ? 'Sticking! Push up to climb · Jump to let go' : 'Sticking! W/S climb · SPACE jump off', 'chameleon');
}

function kanteStattWand(p, h) {
  if (h.face) {
    _hitN.copy(h.face.normal).transformDirection(h.object.matrixWorld);
    if (Math.abs(_hitN.y) >= 0.55) return true;
  }
  if (h.distance < 0.71) return false;
  const gy = groundHeightAt(p.x - climbN.x * 0.32, p.y + 0.7, p.z - climbN.z * 0.32);
  return gy > p.y - 0.75 && gy < p.y + 0.45 && gy < roofLimit();
}

function deckeUeber(p, dy) {
  if (!level || !level.collisionMeshes) return false;
  const trifft = (x, z) => {
    _rayO.set(x, p.y + 0.5, z);
    _rayD.set(0, 1, 0);
    colRay.set(_rayO, _rayD);
    colRay.far = 0.47 + dy;
    return treffer(colRay, level.collisionMeshes, false).length > 0;
  };
  return trifft(p.x, p.z) && trifft(p.x + climbN.x * 0.6, p.z + climbN.z * 0.6);
}

function senkrecht(x, y, z, hoch, laenge) {
  _rayO.set(x, y, z);
  _rayD.set(0, hoch ? 1 : -1, 0);
  colRay.set(_rayO, _rayD);
  colRay.far = laenge;
  const h = treffer(colRay, level.collisionMeshes, false)[0];
  if (!h || !h.face) return null;
  _hitN.copy(h.face.normal).transformDirection(h.object.matrixWorld);
  return (hoch ? -_hitN.y : _hitN.y) > 0.7 ? h.point.y : null;
}

function vorderseite(p, y) {
  _rayO.set(p.x + climbN.x * 0.75, y, p.z + climbN.z * 0.75);
  _rayD.set(-climbN.x, 0, -climbN.z);
  colRay.set(_rayO, _rayD);
  colRay.far = 0.75;
  return treffer(colRay, level.collisionMeshes, false)[0] || null;
}

function saeule(p) {
  const x = p.x - climbN.x * 0.02, z = p.z - climbN.z * 0.02;
  const unten = senkrecht(x, p.y + 0.1, z, true, 0.82);
  if (unten !== null) return unten + 0.015;
  const oben = senkrecht(x, p.y + 0.92, z, false, 0.82);
  return oben !== null ? oben - 0.015 : null;
}

function kanteHochziehen(p) {
  const yu = senkrecht(p.x - climbN.x * 0.02, p.y + 0.1, p.z - climbN.z * 0.02, true, 0.82);
  if (yu === null) return false;
  const h = vorderseite(p, yu + 0.015);
  if (!h || !h.face) return false;
  _hitN.copy(h.face.normal).transformDirection(h.object.matrixWorld);
  if (Math.abs(_hitN.y) > 0.3) return false;
  const s = (h.point.x - p.x) * climbN.x + (h.point.z - p.z) * climbN.z;
  if (s < -0.02 || s > 0.6) return false;
  const tx = h.point.x - climbN.x * 0.15, tz = h.point.z - climbN.z * 0.15;
  _rayO.set(tx, yu + 0.75, tz);
  _rayD.set(0, -1, 0);
  colRay.set(_rayO, _rayD);
  colRay.far = 0.75;
  const oben = treffer(colRay, level.collisionMeshes, false)[0];
  if (!oben || !oben.face) return false;
  _hitN.copy(oben.face.normal).transformDirection(oben.object.matrixWorld);
  if (_hitN.y < 0.55 || oben.point.y >= roofLimit()) return false;
  const gy = oben.point.y;
  _rayO.set(tx, gy + 0.05, tz);
  _rayD.set(0, 1, 0);
  colRay.set(_rayO, _rayD);
  colRay.far = 0.9;
  if (treffer(colRay, level.collisionMeshes, false).length) return false;
  climbing = false;
  character.root.rotation.x = 0;
  character.setPose(currentPose);
  p.set(tx, gy, tz);
  grounded = true;
  velY = 0;
  toast('Mantled up!', 'chameleon');
  return true;
}

function seiteBlockiert(p, dx, dz, schritt) {
  _rayD.set(dx, 0, dz);
  for (const hy of [0.5, 0.7, 0.88]) {
    _rayO.set(p.x - climbN.x * 0.02, p.y + hy, p.z - climbN.z * 0.02);
    colRay.set(_rayO, _rayD);
    colRay.far = 0.1 + schritt;
    if (treffer(colRay, level.collisionMeshes, false).length) return true;
  }
  return false;
}

function kopfStoesst(p, dy) {
  if (!level || !level.collisionMeshes) return false;
  _rayD.set(0, 1, 0);
  for (const [ox, oz] of [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) {
    _rayO.set(p.x + ox, p.y + 0.5, p.z + oz);
    colRay.set(_rayO, _rayD);
    colRay.far = 0.42 + dy;
    if (treffer(colRay, level.collisionMeshes, false).length) return true;
  }
  return false;
}

function snapToWall(p) {
  if (level.collisionMeshes) {
    _rayD.set(-climbN.x, 0, -climbN.z);
    for (const hy of [0.32, 0.1]) {
      _rayO.set(p.x + climbN.x * 0.45, p.y + hy, p.z + climbN.z * 0.45);
      colRay.set(_rayO, _rayD);
      colRay.far = 1.05;
      const hits = treffer(colRay, level.collisionMeshes, false);
      if (hits.length && !(level.kletterKante && kanteStattWand(p, hits[0]))) {
        p.x = hits[0].point.x + climbN.x * 0.06;
        p.z = hits[0].point.z + climbN.z * 0.06;
        return true;
      }
    }
    return false;
  }
  const w = climbWall;
  const off = 0.06;
  if (climbN.x !== 0) {
    p.x = w.x + climbN.x * (w.w / 2 + off);
    p.z = Math.min(w.z + w.d / 2 + 0.1, Math.max(w.z - w.d / 2 - 0.1, p.z));
  } else {
    p.z = w.z + climbN.z * (w.d / 2 + off);
    p.x = Math.min(w.x + w.w / 2 + 0.1, Math.max(w.x - w.w / 2 - 0.1, p.x));
  }
  return true;
}

function mantleFromWall(p) {
  climbing = false;
  character.root.rotation.x = 0;
  character.setPose(currentPose);
  p.x -= climbN.x * 0.32;
  p.z -= climbN.z * 0.32;
  const gy = groundHeightAt(p.x, p.y + 0.7, p.z);
  if (gy > p.y - 0.75 && gy < p.y + 0.45 && gy < roofLimit()) {
    p.y = Math.max(p.y, gy);
    grounded = true;
    velY = 0;
    toast('Mantled up!', 'chameleon');
  } else {
    p.x += climbN.x * 0.42;
    p.z += climbN.z * 0.42;
    grounded = false;
    velY = 0;
  }
}

function detachFromWall(jumpOff) {
  climbing = false;
  character.root.rotation.x = 0;
  character.setPose(currentPose);
  const p = character.root.position;
  if (jumpOff) {
    velY = 3.0;
    p.x += climbN.x * 0.3;
    p.z += climbN.z * 0.3;
    character.root.rotation.y = Math.atan2(climbN.x, climbN.z);
  }
  grounded = false;
}

function doJump() {
  if (freecam) return;
  if (!canWalk() || !character) return;
  if (posLock) setPosLock(false);
  if (climbing) {
    detachFromWall(true);
  } else if (grounded) {
    const p = character.root.position;
    const kraft = trampolinKraft(p, p.y);
    velY = kraft > 0 ? kraft : 3.8;
    grounded = false;
  }
}

function fallenOhneSteuerung(dt) {
  if (grounded || climbing || !level) return;
  if (phase !== 'paint' && phase !== 'seekWatch' && phase !== 'seekPlay' && phase !== 'lobby') return;
  const p = character.root.position;
  const y0 = p.y;
  velY -= 12 * dt;
  if (velY > 0 && kletterBlockiert(0, velY * dt, 0)) velY = 0;
  if (velY > 0 && kopfStoesst(p, velY * dt)) velY = 0;
  p.y += velY * dt;
  const gy = groundHeightAt(p.x, p.y, p.z);
  if (p.y <= gy && gy < roofLimit()) {
    p.y = gy;
    velY = 0;
    grounded = true;
  }
  if (!freecam && (paintMode || wheelOpen)) {
    camera.position.y += p.y - y0;
    controls.target.y += p.y - y0;
  }
}

function updateMovement(dt) {
  if (!character) return;
  if (freecam && (phase === 'paint' || phase === 'seekWatch') && playerActor && !playerActor.found) {
    character.setWalking(0);
    fallenOhneSteuerung(dt);
    const kf = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0);
    const kr = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    const ff = Math.max(-1, Math.min(1, kf + touchF));
    const rr = Math.max(-1, Math.min(1, kr + touchR));
    const cp = Math.cos(look.pitch);
    const fx = -Math.sin(look.yaw) * cp, fy = -Math.sin(look.pitch), fz = -Math.cos(look.yaw) * cp;
    const rx = Math.cos(look.yaw), rz = -Math.sin(look.yaw);
    const fly = 5.5 * dt;
    camera.position.x += (fx * ff + rx * rr) * fly;
    camera.position.y += fy * ff * fly + ((keys[' '] || touchFlyUp) ? 3.5 * dt : 0);
    camera.position.z += (fz * ff + rz * rr) * fly;
    const B = levelBounds();
    camera.position.x = Math.min(B.x1 + 2, Math.max(B.x0 - 2, camera.position.x));
    camera.position.z = Math.min(B.z1 + 2, Math.max(B.z0 - 2, camera.position.z));
    camera.position.y = Math.min(9, Math.max(0.35, camera.position.y));
    return;
  }
  const walkable = canWalk();
  if (!walkable && !climbing) {
    character.setWalking(0);
    fallenOhneSteuerung(dt);
    return;
  }
  const p = character.root.position;
  _prevTarget.set(p.x, p.y + CHAR_EYE, p.z);
  const kf = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0);
  const kr = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
  const f = walkable ? Math.max(-1, Math.min(1, kf + touchF)) : 0;
  const r = walkable ? Math.max(-1, Math.min(1, kr + touchR)) : 0;
  const moving = Math.hypot(f, r) > 0.12;
  if (posLock && moving) setPosLock(false);

  if (climbing) {
    character.setWalking(0);
    const neu = level.collisionMeshes;
    const sx = p.x, sy = p.y, sz = p.z;
    const warFrei = neu && saeule(p) === null;
    const climbSpeed = 1.2 * dt;
    const zielY = Math.min((climbWall.h || 3) - 0.55, roofLimit(), Math.max(0, p.y + f * climbSpeed));
    if (!(zielY > p.y && deckeUeber(p, zielY - p.y)) && !kletterBlockiert(0, zielY - p.y, 0)) p.y = zielY;
    if (r !== 0) {
      const tx = climbN.z, tz = -climbN.x;
      const nx = p.x + tx * r * climbSpeed;
      const nz = p.z + tz * r * climbSpeed;
      if (!kletterBlockiert(nx - p.x, 0, nz - p.z) && (!level.collisionMeshes || !seiteBlockiert(p, tx * Math.sign(r), tz * Math.sign(r), climbSpeed))) {
        p.x = nx;
        p.z = nz;
        collideWalls(p, 0.09, tx * r, tz * r);
      }
    }
    if (!snapToWall(p)) {
      climbMissT += dt;
      if (climbMissT > 0.1) {
        mantleFromWall(p);
        return;
      }
    } else {
      climbMissT = 0;
      if (warFrei && saeule(p) !== null) {
        if (f > 0 && kanteHochziehen(p)) return;
        p.set(sx, sy, sz);
      }
    }
    const gy = groundHeightAt(p.x, p.y + 0.2, p.z);
    if (p.y <= gy + 0.02 && f < 0 && gy < p.y + 0.5) {
      detachFromWall(false);
      p.y = gy;
      grounded = true;
    }
  } else {
    character.setWalking(moving && grounded ? 1 : 0);
    if (moving && grounded) {
      stepT -= dt;
      if (stepT <= 0) {
        playStep();
        stepT = phase === 'seekPlay' ? 0.25 : 0.275;
      }
    } else {
      stepT = 0.12;
    }
    let contact = null;
    if (moving) {
      camera.getWorldDirection(_fwd);
      _fwd.y = 0;
      _fwd.normalize();
      _right.crossVectors(_fwd, new THREE.Vector3(0, 1, 0));
      const speed = phase === 'seekPlay' ? 3.25 : 3.0;
      const mag = Math.min(1, Math.hypot(f, r));
      _mv.set(0, 0, 0).addScaledVector(_fwd, f).addScaledVector(_right, r).normalize().multiplyScalar(speed * dt * mag);
      p.x += _mv.x;
      p.z += _mv.z;
      contact = collideWalls(p, 0.09, _mv.x, _mv.z);
      if (!look.on) {
        const targetRot = Math.atan2(_mv.x, _mv.z);
        let dr = targetRot - character.root.rotation.y;
        while (dr > Math.PI) dr -= Math.PI * 2;
        while (dr < -Math.PI) dr += Math.PI * 2;
        character.root.rotation.y += dr * Math.min(1, dt * 10);
      }
    } else {
      contact = grounded ? collideWalls(p, 0.09) : collideWalls(p, 0.09, Math.sin(character.root.rotation.y), Math.cos(character.root.rotation.y));
    }
    if (!grounded) {
      velY -= 12 * dt;
      if (velY > 0 && kletterBlockiert(0, velY * dt, 0)) velY = 0;
      if (velY > 0 && kopfStoesst(p, velY * dt)) velY = 0;
      p.y += velY * dt;
      const gy = groundHeightAt(p.x, p.y, p.z);
      if (p.y <= gy && gy < roofLimit()) {
        p.y = gy;
        const kraft = trampolinKraft(p, gy);
        if (kraft > 0) {
          velY = kraft;
          grounded = false;
          questEvent('bounce', 1);
        } else {
          velY = 0;
          grounded = true;
        }
      } else if (contact && !(contact.obj && contact.obj.userData.kletterfrei)) {
        attachToWall(contact);
      }
    } else {
      const gy = groundHeightAt(p.x, p.y, p.z);
      if (gy > p.y - 0.45 && gy < roofLimit()) {
        p.y += (gy - p.y) * Math.min(1, dt * 16);
      } else if (gy <= p.y - 0.45) {
        grounded = false;
        velY = 0;
      }
    }
  }

  if ((look.on || phase === 'seekPlay') && !climbing && walkable && !posLock) {
    let dr = look.yaw + Math.PI - character.root.rotation.y;
    while (dr > Math.PI) dr -= Math.PI * 2;
    while (dr < -Math.PI) dr += Math.PI * 2;
    character.root.rotation.y += dr * Math.min(1, dt * 12);
  }

  const nt = new THREE.Vector3(p.x, p.y + CHAR_EYE, p.z);
  camera.position.add(nt.clone().sub(_prevTarget));
  controls.target.copy(nt);
}

let posLock = false;

function seekerWaiting() {
  return net.online && youAreSeeker && phase === 'paint';
}
function gameplayRunning() {
  if (seekerWaiting()) return false;
  return phase === 'paint' || phase === 'seekWatch' || phase === 'seekPlay';
}
function updateLockSuggest() {
  document.getElementById('hkF').classList.toggle('suggest', paintMode && !posLock && !seekerWaiting());
}
function setPosLock(on, silent) {
  if (on !== false && seekerWaiting()) return;
  posLock = on === undefined ? !posLock : on;
  document.getElementById('hkF').classList.toggle('active', posLock);
  updateLockSuggest();
  if (!silent) toast(posLock ? 'Locked in place — look around freely' : 'Unlocked', 'lock');
}

function togglePaintMode(on) {
  if (phase !== 'paint' && phase !== 'seekWatch' && phase !== 'lobby') return;
  if (playerActor && playerActor.found) return;
  if (on !== false && freecam) return;
  paintMode = on === undefined ? !paintMode : on;
  document.getElementById('hkE').classList.toggle('active', paintMode);
  document.getElementById('paintPanel').classList.toggle('hidden', !paintMode);
  toggleEmoteWheel(false);
  updateLockSuggest();
  if (paintMode) releaseLook();
  else requestLook();
  if (paintMode) {
    refreshColorUI();
    malPlatz();
    const p = character.root.position;
    controls.target.set(p.x, p.y + 0.5, p.z);
    controls.minDistance = 0.75;
    controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    toast(IS_TOUCH ? 'Drag on yourself to paint' : 'Left: paint · Right: camera', 'paint');
  } else {
    setEyedropper(false);
    isPainting = false;
    controls.minDistance = 0.9;
    controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: null };
    toast('Walk mode', 'chameleon');
  }
}

function hudBand(links, rechts) {
  const H = window.innerHeight;
  let oben = 8;
  let unten = H - 8;
  for (const id of ['topBar', 'lobbyBar', 'seekerWait', 'hotkeys']) {
    const el = document.getElementById(id);
    if (!el || el.classList.contains('hidden')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || r.right <= links || r.left >= rechts) continue;
    if (r.top < H / 2) oben = Math.max(oben, r.bottom + 6);
    else unten = Math.min(unten, r.top - 6);
  }
  return { oben, unten };
}

function malPlatz() {
  const p = document.getElementById('paintPanel');
  if (p.classList.contains('hidden')) return;
  const W = window.innerWidth;
  const rechts = W < 700 || window.innerHeight < 500 ? 6 : 22;
  p.style.transform = 'none';
  p.style.right = rechts + 'px';
  const pw = p.offsetWidth;
  const ph = p.offsetHeight;
  let s = 0.3;
  let top = 8;
  for (let t = 1; t >= 0.3; t -= 0.01) {
    const b = hudBand(W - rechts - pw * t, W - rechts);
    if (b.unten - b.oben >= ph * t) {
      s = t;
      top = b.oben + (b.unten - b.oben - ph * t) / 2;
      break;
    }
  }
  p.style.top = top.toFixed(1) + 'px';
  p.style.transform = 'scale(' + s.toFixed(3) + ')';
}

function radPlatz() {
  const r = document.getElementById('emoteWheel');
  if (r.classList.contains('hidden')) return;
  const W = window.innerWidth;
  let g = Math.min(470, Math.min(W, window.innerHeight) * 0.84);
  let b = hudBand(W / 2 - g / 2, W / 2 + g / 2);
  g = Math.max(120, Math.min(g, b.unten - b.oben));
  b = hudBand(W / 2 - g / 2, W / 2 + g / 2);
  r.style.width = g + 'px';
  r.style.height = g + 'px';
  r.style.top = ((b.oben + b.unten) / 2).toFixed(1) + 'px';
  r.style.setProperty('--rg', g + 'px');
  r.classList.toggle('klein', g < 300);
}

const look = { on: false, yaw: 0, pitch: 0.28, dist: 2.4 };

function lookEligible() {
  if (paintMode || wheelOpen) return false;
  if (phase === 'paint' || phase === 'lobby' || phase === 'seekPlay') return true;
  if (phase === 'seekWatch' && seek && !seek.spectate && playerActor && !playerActor.found) return true;
  return false;
}

function requestLook() {
  if (IS_TOUCH) return;
  if (!lookEligible() || document.pointerLockElement === canvas) return;
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function releaseLook() {
  look.on = false;
  if (document.pointerLockElement) {
    try { document.exitPointerLock(); } catch (e) {}
  }
}

document.addEventListener('pointerlockchange', () => {
  look.on = document.pointerLockElement === canvas;
  if (look.on && phase === 'home') {
    look.on = false;
    try { document.exitPointerLock(); } catch (e) {}
    controls.enabled = true;
    return;
  }
  if (look.on) {
    if (phase !== 'seekPlay' || gsave.tpSeeker) {
      const t = controls.target;
      const dx = camera.position.x - t.x;
      const dy = camera.position.y - t.y;
      const dz = camera.position.z - t.z;
      look.dist = Math.min(4.2, Math.max(1.2, Math.hypot(dx, dy, dz)));
      look.yaw = Math.atan2(dx, dz);
      look.pitch = Math.asin(Math.min(0.95, Math.max(-0.95, dy / Math.max(look.dist, 0.001))));
    }
    controls.enabled = false;
  } else if (phase === 'paint' || phase === 'lobby' || (phase === 'seekWatch' && seek && !seek.spectate)) {
    controls.enabled = true;
  }
});
document.addEventListener('pointerlockerror', () => {});

canvas.addEventListener('click', () => {
  if (!$('overlay').classList.contains('hidden')) return;
  requestLook();
});

window.addEventListener('mousemove', (e) => {
  if (!look.on) return;
  const sens = gsave.sens || 1;
  look.yaw -= e.movementX * 0.0026 * sens;

  const fpSeek = phase === 'seekPlay' && !gsave.tpSeeker;
  const lo = fpSeek ? -1.35 : -0.45;
  const hi = fpSeek ? 1.35 : 1.25;
  look.pitch = Math.min(hi, Math.max(lo, look.pitch + e.movementY * 0.0022 * sens));
});
window.addEventListener('wheel', (e) => {
  if (!look.on) return;
  look.dist = Math.min(4.2, Math.max(1.2, look.dist + e.deltaY * 0.0022));
}, { passive: true });
window.addEventListener('wheel', (e) => {
  for (let el = e.target; el && el !== document.body; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return;
  }
  e.preventDefault();
}, { passive: false });

function applyLook() {
  if (freecam && (phase === 'paint' || phase === 'seekWatch')) {
    const fcp = Math.cos(look.pitch);
    camera.lookAt(
      camera.position.x - Math.sin(look.yaw) * fcp,
      camera.position.y - Math.sin(look.pitch),
      camera.position.z - Math.cos(look.yaw) * fcp
    );
    return;
  }
  const t = controls.target;
  const cp = Math.cos(look.pitch);
  if (phase === 'seekPlay' && !gsave.tpSeeker) {
    const ey = t.y + 0.29;

    const ox = climbing ? climbN.x * 0.2 : 0;
    const oz = climbing ? climbN.z * 0.2 : 0;
    camera.position.set(t.x + ox, ey, t.z + oz);
    camera.lookAt(
      t.x + ox - Math.sin(look.yaw) * cp,
      ey - Math.sin(look.pitch),
      t.z + oz - Math.cos(look.yaw) * cp
    );
    return;
  }
  let sx = 0, sz = 0;
  const tpSeek = phase === 'seekPlay' && gsave.tpSeeker;
  const dx = Math.sin(look.yaw) * cp;
  const dy = Math.sin(look.pitch);
  const dz = Math.cos(look.yaw) * cp;
  let d = look.dist;
  if (tpSeek) {
    const seite = freieKameraDistanz(t.x, t.y, t.z, Math.cos(look.yaw), 0, -Math.sin(look.yaw), SEEKER_TP_SIDE, 0);
    sx = Math.cos(look.yaw) * seite;
    sz = -Math.sin(look.yaw) * seite;
    d = freieKameraDistanz(t.x + sx, t.y, t.z + sz, dx, dy, dz, look.dist, CAM_MIN);
    if (d < CAM_FP + (camIchSicht ? CAM_FP_ZURUECK : 0)) {
      const ey = t.y + 0.29;
      camIchSicht = true;
      character.root.visible = false;
      camera.position.set(t.x, ey, t.z);
      camera.lookAt(t.x - dx, ey - dy, t.z - dz);
      return;
    }
    camIchSicht = false;
    character.root.visible = true;
  }
  camera.position.set(t.x + sx + dx * d, t.y + dy * d, t.z + sz + dz * d);
  if (tpSeek) {
    const gy = groundHeightAt(camera.position.x, camera.position.y + 0.6, camera.position.z);
    if (gy < t.y && camera.position.y < gy + CAM_BODEN) camera.position.y = gy + CAM_BODEN;
  }
  camera.lookAt(t.x + sx, t.y, t.z + sz);
}

const IS_TOUCH = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
if (IS_TOUCH) document.documentElement.classList.add('touch');
let touchF = 0;
let touchR = 0;
let touchFlyUp = 0;
document.addEventListener('dblclick', (e) => e.preventDefault());

(function initTouch() {
  if (!IS_TOUCH) return;
  const zone = document.getElementById('joyZone');
  const base = document.getElementById('joyBase');
  const knob = document.getElementById('joyKnob');
  let joyId = null, bx = 0, by = 0;
  zone.addEventListener('pointerdown', (e) => {
    if (joyId !== null) return;
    joyId = e.pointerId;
    bx = e.clientX;
    by = e.clientY;
    const zr = zone.getBoundingClientRect();
    base.style.left = (bx - zr.left) + 'px';
    base.style.top = (by - zr.top) + 'px';
    knob.style.transform = 'translate(-50%, -50%)';
    base.classList.remove('hidden');
    zone.setPointerCapture(e.pointerId);
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyId) return;
    let dx = e.clientX - bx, dy = e.clientY - by;
    const d = Math.hypot(dx, dy), max = 52;
    if (d > max) { dx *= max / d; dy *= max / d; }
    knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
    touchR = dx / max;
    touchF = -dy / max;
  });
  const joyEnd = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null;
    touchF = 0;
    touchR = 0;
    base.classList.add('hidden');
  };
  zone.addEventListener('pointerup', joyEnd);
  zone.addEventListener('pointercancel', joyEnd);

  let lookId = null, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if ((phase !== 'seekPlay' && !freecam) || lookId !== null) return;
    lookId = e.pointerId;
    lx = e.clientX;
    ly = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId) return;
    const dx = e.clientX - lx;
    const dy = e.clientY - ly;
    lx = e.clientX;
    ly = e.clientY;
    if (Math.abs(dx) > 90 || Math.abs(dy) > 90) return;
    const s = gsave.sens || 1;
    look.yaw -= dx * 0.0052 * s;
    look.pitch = Math.min(1.35, Math.max(-1.35, look.pitch + dy * 0.0045 * s));
  });
  const lookEnd = (e) => { if (e.pointerId === lookId) lookId = null; };
  window.addEventListener('pointerup', lookEnd);
  window.addEventListener('pointercancel', lookEnd);

  const bj = document.getElementById('btnJump');
  let bjId = null, bjX = 0, bjY = 0;
  bj.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    bjId = e.pointerId;
    bjX = e.clientX;
    bjY = e.clientY;
    if (freecam) touchFlyUp = 1;
    else doJump();
  });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== bjId || lookId !== null) return;
    if (freecam && Math.hypot(e.clientX - bjX, e.clientY - bjY) > 14) {
      touchFlyUp = 0;
      lookId = bjId;
      bjId = null;
      lx = e.clientX;
      ly = e.clientY;
    }
  });
  const bjEnd = (e) => {
    if (e.pointerId !== bjId) return;
    bjId = null;
    touchFlyUp = 0;
  };
  window.addEventListener('pointerup', bjEnd);
  window.addEventListener('pointercancel', bjEnd);
  document.getElementById('btnShoot').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    accuse(null, true);
  });
})();

const brushRange = document.getElementById('brushRange');
function refreshBrushUI() {
  brushSize = Number(brushRange.value);
  const d = Math.round(4 + (brushSize / 40) * 34);
  const dot = document.getElementById('brushDot');
  dot.style.width = d + 'px';
  dot.style.height = d + 'px';
  brushRange.style.setProperty('--p', (((brushRange.value - brushRange.min) / (brushRange.max - brushRange.min)) * 100).toFixed(1) + '%');
}
brushRange.addEventListener('input', refreshBrushUI);
refreshBrushUI();

let wheelOpen = false;

function makePoseThumbs() {
  const size = 128;
  const rt = new THREE.WebGLRenderTarget(size, size);
  const tScene = new THREE.Scene();
  tScene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 1.4));
  const dl = new THREE.DirectionalLight(0xffffff, 1.6);
  dl.position.set(2, 4, 3);
  tScene.add(dl);
  const tChar = buildCharacter();
  tScene.add(tChar.root);
  const tCam = new THREE.PerspectiveCamera(38, 1, 0.1, 10);
  tCam.position.set(0.1, 0.55, 1.6);
  tCam.lookAt(0, 0.4, 0);
  const buf = new Uint8Array(size * size * 4);
  const cv2 = document.createElement('canvas');
  cv2.width = size;
  cv2.height = size;
  const c2 = cv2.getContext('2d');
  const urls = [];
  const prevClear = renderer.getClearColor(new THREE.Color());
  const prevAlpha = renderer.getClearAlpha();
  for (let i = 0; i < tChar.poses.length; i++) {
    tChar.setPose(i);
    tChar.root.rotation.y = tChar.poses[i].vorschau || 0;
    tChar.root.scale.setScalar(0.5 * (tChar.poses[i].vorschauS || 1));
    for (let s = 0; s < 120; s++) tChar.update(1 / 30);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(tScene, tCam);
    renderer.readRenderTargetPixels(rt, 0, 0, size, size, buf);
    const img = c2.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const si = ((size - 1 - y) * size + x) * 4;
        const di = (y * size + x) * 4;
        img.data[di] = Math.round(255 * Math.pow(buf[si] / 255, 0.4545));
        img.data[di + 1] = Math.round(255 * Math.pow(buf[si + 1] / 255, 0.4545));
        img.data[di + 2] = Math.round(255 * Math.pow(buf[si + 2] / 255, 0.4545));
        img.data[di + 3] = buf[si + 3];
      }
    }
    c2.putImageData(img, 0, 0);
    urls.push(cv2.toDataURL());
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(prevClear, prevAlpha);
  rt.dispose();
  tChar.mesh.geometry.dispose();
  tChar.mesh.material.dispose();
  tChar.mesh.skeleton.dispose();
  return urls;
}

let uhrVersatz = 0;
let uhrGeprueft = false;
function jetzt() {
  return Date.now() + uhrVersatz;
}
function uhrStellen(serverZeit) {
  if (!Number.isFinite(serverZeit)) return;
  uhrVersatz = serverZeit - Date.now();
  uhrGeprueft = true;
}

const GKEY = 'paintToHideSave';
let gsave = freshSave();
function saveGame() {
  cloudPersist();
}
const randUser = () => 'User' + ((1000 + Math.random() * 9000) | 0);

function levelInfo(xp) {
  let level = 1;
  let need = 100;
  let rem = Math.max(0, xp || 0);
  while (rem >= need) {
    rem -= need;
    level++;
    need = 100 + (level - 1) * 25;
  }
  return { level, pct: Math.min(99, Math.floor((rem / need) * 100)) };
}

const EMOTE_SLOTS = 5;
const BASE_POSES = [0, 2, 4, 5, 6];
const POSE_UNLOCK = { 1: 3, 3: 5, 7: 8, 8: 12, 9: 17, 10: 25 };

function poseUnlocked(id) {
  if (BASE_POSES.indexOf(id) >= 0) return true;
  const pn = character && character.poses[id] ? character.poses[id].name : null;
  if (pn && kalenderItem('pose', pn)) return passFrei('pose', pn);
  if (pn && passItem('pose', pn)) return passFrei('pose', pn);
  const need = POSE_UNLOCK[id];
  return need !== undefined && levelInfo(gsave.xp).level >= need;
}

function ownedPoses() {
  const total = character ? character.poses.length : 0;
  const out = [];
  for (let id = 0; id < total; id++) if (poseUnlocked(id)) out.push(id);
  return out;
}

function poseSlots() {
  const total = character ? character.poses.length : 0;
  const out = [];
  const nimm = (id) => {
    if (out.length >= EMOTE_SLOTS) return;
    if (typeof id !== 'number' || id < 0 || id >= total) return;
    if (!poseUnlocked(id) || out.indexOf(id) >= 0) return;
    out.push(id);
  };
  if (Array.isArray(gsave.slots)) for (const id of gsave.slots) nimm(id);
  if (out.length) return out;
  for (const id of BASE_POSES) nimm(id);
  return out;
}

let poseThumbCache = null;
const VORSCHAU = new Set(['figur:blocky', 'figur:chunky', 'figur:classic', 'figur:elf', 'figur:gingerbread', 'figur:nutcracker', 'figur:santa', 'figur:snowman', 'hut:beanie', 'hut:elf', 'hut:geweih', 'hut:lebkuchenkrone', 'hut:ohrenschuetzer', 'hut:santa', 'hut:schleife', 'kanone:aurora', 'kanone:bubblegum', 'kanone:candycane', 'kanone:classic', 'kanone:cocoa', 'kanone:crimson', 'kanone:frost', 'kanone:giftwrap', 'kanone:gingerbread', 'kanone:gold', 'kanone:holly', 'kanone:lights', 'kanone:midnight', 'kanone:neon', 'kanone:ocean', 'kanone:ornament', 'kanone:pearl', 'kanone:peppermint', 'kanone:rudolph', 'kanone:santa', 'kanone:snowglobe', 'kanone:snowman', 'kanone:splatter', 'kanone:sunburst', 'kanone:sweater', 'kanone:tinsel', 'kanone:tree', 'karte:airport', 'karte:bricks', 'karte:cinema', 'karte:gallery', 'karte:harbor', 'karte:house', 'karte:lodge', 'karte:market', 'karte:police', 'karte:subway', 'karte:supermarket', 'karte:theater', 'pose:0', 'pose:1', 'pose:10', 'pose:11', 'pose:12', 'pose:13', 'pose:14', 'pose:15', 'pose:16', 'pose:17', 'pose:18', 'pose:19', 'pose:2', 'pose:20', 'pose:21', 'pose:22', 'pose:23', 'pose:24', 'pose:3', 'pose:4', 'pose:5', 'pose:6', 'pose:7', 'pose:8', 'pose:9']);
function vorschauBild(art, name) {
  if (!VORSCHAU.has(art + ':' + name)) return null;
  return './assets/vorschau/' + art + '-' + String(name).toLowerCase().replace(/[^a-z0-9-]+/g, '-') + '.png';
}
function poseThumbs() {
  if (!poseThumbCache) {
    const n = character ? character.poses.length : 0;
    const urls = [];
    for (let i = 0; i < n; i++) urls.push(vorschauBild('pose', i));
    poseThumbCache = n && urls.every(Boolean) ? urls : makePoseThumbs();
  }
  return poseThumbCache;
}

function buildEmoteWheel() {
  const wheel = document.getElementById('emoteWheel');
  const thumbs = poseThumbs();
  const slots = poseSlots();
  const n = slots.length;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 440 440');
  const defs = document.createElementNS(NS, 'defs');
  for (const [id, oben, unten] of [['ewNavy', '#2c3352', '#1b2037'], ['ewLila', '#c58cff', '#8a3ffc'], ['ewGruen', '#2f6b35', '#1c4522']]) {
    const lg = document.createElementNS(NS, 'linearGradient');
    lg.setAttribute('id', id);
    lg.setAttribute('x1', '0');
    lg.setAttribute('y1', '0');
    lg.setAttribute('x2', '0');
    lg.setAttribute('y2', '1');
    for (const [off, farbe] of [['0', oben], ['1', unten]]) {
      const st = document.createElementNS(NS, 'stop');
      st.setAttribute('offset', off);
      st.setAttribute('stop-color', farbe);
      lg.appendChild(st);
    }
    defs.appendChild(lg);
  }
  svg.appendChild(defs);
  const R0 = 96, R1 = 208, C = 220;
  const gap = 2.4;
  const P = (rr, deg) => {
    const a = (deg * Math.PI) / 180;
    return (C + Math.cos(a) * rr).toFixed(1) + ' ' + (C + Math.sin(a) * rr).toFixed(1);
  };
  slots.forEach((poseId, i) => {
    const pose = character.poses[poseId];
    const a0 = (i / n) * 360 - 90 + gap;
    const a1 = ((i + 1) / n) * 360 - 90 - gap;
    const mid = (a0 + a1) / 2;
    const g = document.createElementNS(NS, 'g');
    g.classList.add('ew-seg');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d',
      'M ' + P(R1, a0) +
      ' A ' + R1 + ' ' + R1 + ' 0 0 1 ' + P(R1, a1) +
      ' L ' + P(R0, a1) +
      ' A ' + R0 + ' ' + R0 + ' 0 0 0 ' + P(R0, a0) + ' Z');
    g.appendChild(path);
    const rm = (R0 + R1) / 2;
    const cx2 = C + Math.cos((mid * Math.PI) / 180) * rm;
    const cy2 = C + Math.sin((mid * Math.PI) / 180) * rm;
    const im = document.createElementNS(NS, 'image');
    im.setAttribute('href', thumbs[poseId]);
    im.setAttribute('x', cx2 - 34);
    im.setAttribute('y', cy2 - 42);
    im.setAttribute('width', 68);
    im.setAttribute('height', 68);
    g.appendChild(im);
    const tx = document.createElementNS(NS, 'text');
    tx.setAttribute('x', cx2);
    tx.setAttribute('y', cy2 + 40);
    tx.textContent = pose.name;
    g.appendChild(tx);
    g.addEventListener('click', () => {
      playPose(poseId, true);
      toast(pose.name, 'pose');
      toggleEmoteWheel(false);
    });
    svg.appendChild(g);
  });
  wheel.innerHTML = '';
  wheel.appendChild(svg);
  const mitte = document.createElement('div');
  mitte.className = 'ew-mitte';
  mitte.innerHTML = 'POSES<kbd>' + keyLabel('KeyV', 'V') + '</kbd>';
  wheel.appendChild(mitte);
}

function poseSperre(id) {
  if (poseUnlocked(id)) return null;
  const pn = character.poses[id].name;
  if (passItem('pose', pn)) return 'PASS';
  return POSE_UNLOCK[id] !== undefined ? 'LEVEL ' + POSE_UNLOCK[id] : 'PASS';
}

function sperrSchild(text) {
  const lv = document.createElement('div');
  lv.className = 'inv-lvl';
  const st = document.createElement('img');
  st.src = text === 'PASS' ? './assets/pass.png' : './assets/star_icon.png';
  st.alt = '';
  lv.appendChild(st);
  lv.appendChild(document.createTextNode(text));
  return lv;
}

function invCell(poseId, extra, onClick) {
  const cell = document.createElement('button');
  cell.className = 'inv-cell' + (extra ? ' ' + extra : '');
  if (poseId !== undefined) {
    const im = document.createElement('img');
    im.className = 'pv';
    im.src = poseThumbs()[poseId];
    im.alt = '';
    cell.appendChild(im);
    const sperre = poseSperre(poseId);
    if (sperre) cell.appendChild(sperrSchild(sperre));
    const tx = document.createElement('span');
    tx.textContent = character.poses[poseId].name;
    cell.appendChild(tx);
  }
  if (onClick) cell.addEventListener('click', onClick);
  return cell;
}

let invTab = 'poses';
let invOffen = false;
let invTausch = false;
let invWaffe = null;
const invWahl = { poses: 0, weapons: 'classic', chars: 'classic', hut: null, hutProbe: false };
const WAFFEN_POSE = { name: 'Waffe', rot: { uArmR: [(-32 * Math.PI) / 180, 0, (-30 * Math.PI) / 180], fArmR: [(-92 * Math.PI) / 180, 0, (-30 * Math.PI) / 180] } };
const _invV = new THREE.Vector3();

function setInvTab(tab) {
  invTab = tab;
  invTausch = false;
  for (const b of document.querySelectorAll('.inv-tab')) b.classList.toggle('aktiv', b.dataset.tab === tab);
  $('tabPoses').classList.toggle('hidden', tab !== 'poses');
  $('tabWeapons').classList.toggle('hidden', tab !== 'weapons');
  $('tabChars').classList.toggle('hidden', tab !== 'chars');
  $('tabTags').classList.toggle('hidden', tab !== 'tags');
  renderInventory();
  $('invBody').scrollTop = 0;
  invVorschau();
}

function renderInventory() {
  const raster = $('invGrid');
  const scroll = raster.scrollTop;
  if (invTab === 'weapons') renderWaffen();
  else if (invTab === 'chars') renderCharaktere();
  else if (invTab === 'tags') renderTags();
  else if (character) renderPosen();
  raster.scrollTop = scroll;
  if (invOffen && character) invProbeZeigen();
}

function charakterFrei(name) {
  return name === 'classic' || passFrei('charakter', name);
}

function invWaehlen(tab, wert) {
  if (invWahl[tab] === wert && !(tab === 'chars' && invWahl.hutProbe)) return;
  sClick();
  invWahl[tab] = wert;
  if (tab === 'chars') invWahl.hutProbe = false;
  invTausch = false;
  renderInventory();
  invVorschau();
}

function invHutWaehlen(name) {
  if (invWahl.hutProbe && invWahl.hut === name) return;
  sClick();
  invWahl.hut = name;
  invWahl.hutProbe = true;
  renderInventory();
  invVorschau();
}

function invSlotKlick(i) {
  const cur = poseSlots();
  if (!invTausch) {
    togglePoseSlot(cur[i]);
    return;
  }
  invTausch = false;
  cur[i] = invWahl.poses;
  sClick();
  gsave.slots = cur;
  saveGame();
  buildEmoteWheel();
  renderInventory();
}

function invVorschau() {
  if (!invOffen || !character) return;
  if (phase === 'home') {
    if (invWaffe) {
      detachGun(invWaffe);
      invWaffe = null;
    }
    wechsleCharakter(invTab === 'chars' ? invWahl.chars : gsave.charakter || 'classic');
    if (invTab === 'poses') character.setPose(invWahl.poses);
    else if (invTab === 'weapons') {
      character.setCustomPose(WAFFEN_POSE);
      invWaffe = attachGun(character, skinInfo(invWahl.weapons));
    } else character.setPose(0);
  }
  invProbeZeigen();
}

function invVorschauEnde() {
  invOffen = false;
  invTausch = false;
  if (invWaffe) {
    detachGun(invWaffe);
    invWaffe = null;
  }
  camera.clearViewOffset();
  if (phase === 'home' && character) {
    wechsleCharakter(gsave.charakter || 'classic');
    menuPose();
  }
}

function sperrText(sperre) {
  if (sperre !== 'PASS') return ['Unlocks at <b>' + sperre.replace('LEVEL', 'Level') + '</b>', 'LOCKED', 'aus'];
  return saisonAbholbar() ? ['<b>Season Pass</b> reward', 'GET IN PASS', 'gold'] : ['<b>Season Pass</b> reward', 'LOCKED', 'aus'];
}

function invProbeZeigen() {
  let oben = 'TRYING ON';
  let name = '';
  let text;
  if (invTab === 'poses') {
    const id = invWahl.poses;
    const sperre = poseSperre(id);
    name = character.poses[id].name;
    if (sperre) text = sperrText(sperre);
    else if (poseSlots().indexOf(id) >= 0) text = ['In your emote wheel', 'REMOVE', 'rot'];
    else if (invTausch) text = ['Tap a pose in your wheel to replace it', 'CANCEL', 'grau'];
    else if (poseSlots().length >= EMOTE_SLOTS) text = ['Your emote wheel is full', 'SWAP IN', ''];
    else text = ['Not in your emote wheel', 'ADD TO WHEEL', ''];
  } else if (invTab === 'weapons') {
    const skin = skinInfo(invWahl.weapons);
    name = skin.name;
    if (!skinBesitzt(skin.id)) text = sperrText('PASS');
    else if (aktiverSkin().id === skin.id) text = ['Equipped', 'EQUIPPED', 'gruen'];
    else text = ['Owned', 'EQUIP', ''];
  } else if (invTab === 'chars' && invWahl.hutProbe) {
    const h = invWahl.hut;
    const aktiv = gsave.hut && passFrei('hut', gsave.hut) ? gsave.hut : null;
    name = h ? HUT_NAMEN[h] : 'No Hat';
    if (h && !passFrei('hut', h)) text = sperrText('PASS');
    else if (aktiv === h) text = [h ? 'Equipped' : 'You wear no hat', 'EQUIPPED', 'gruen'];
    else text = [h ? 'Owned' : 'Take your hat off', h ? 'EQUIP' : 'TAKE OFF', ''];
  } else if (invTab === 'chars') {
    name = invWahl.chars;
    if (!charakterFrei(name)) text = sperrText('PASS');
    else if ((gsave.charakter || 'classic') === name) text = ['Equipped', 'EQUIPPED', 'gruen'];
    else text = ['Owned', 'EQUIP', ''];
  } else {
    oben = 'YOUR NAME TAG';
    name = 'Name Tag';
    text = ['Shown above your head in every match', '', ''];
  }
  $('invProbe').dataset.tab = invTab;
  $('invProbeOben').textContent = oben;
  $('invProbeName').textContent = name;
  $('invProbeName').classList.toggle('lang', name.length > 13);
  $('invProbeInfo').innerHTML = text[0];
  const b = $('invProbeBtn');
  b.textContent = text[1];
  b.className = text[2];
  b.disabled = text[2] === 'aus' || text[2] === 'gruen';
  b.classList.toggle('hidden', !text[1]);
  $('invSchild').classList.toggle('an', invTab === 'tags');
  $('invSlots').classList.toggle('tausch', invTausch);
  $('invRadTipp').textContent = invTausch ? 'tap a pose to replace it' : 'tap to remove';
}

function invProbeKlick() {
  if (invTab === 'poses') {
    const id = invWahl.poses;
    if (poseSperre(id)) openPass();
    else if (invTausch || (poseSlots().indexOf(id) < 0 && poseSlots().length >= EMOTE_SLOTS)) {
      invTausch = !invTausch;
      sClick();
      renderInventory();
    } else togglePoseSlot(id);
  } else if (invTab === 'weapons') {
    if (!skinBesitzt(invWahl.weapons)) openPass();
    else skinAusruesten(invWahl.weapons);
  } else if (invTab === 'chars' && invWahl.hutProbe) {
    const h = invWahl.hut;
    if (h && !passFrei('hut', h)) openPass();
    else if ((gsave.hut || null) !== h) {
      sClick();
      gsave.hut = h;
      saveGame();
      renderInventory();
    }
  } else if (invTab === 'chars') {
    const name = invWahl.chars;
    if (!charakterFrei(name)) openPass();
    else if ((gsave.charakter || 'classic') !== name) {
      sClick();
      gsave.charakter = name;
      saveGame();
      renderInventory();
    }
  }
}

function invLayout() {
  if (!invOffen || phase !== 'home' || !character) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const s = parseFloat(document.documentElement.style.getPropertyValue('--is')) || 1;
  const leiste = 600 * s;
  const luecke = w - leiste - 318 * s;
  const oben = luecke < 0.38 * h + 20 * s;
  $('invProbe').classList.toggle('oben', oben);
  const ziel = oben ? leiste + (w - leiste) / 2 : leiste + luecke / 2;
  camera.clearViewOffset();
  controls.update();
  camera.updateMatrixWorld();
  character.root.getWorldPosition(_invV);
  _invV.y += 0.45;
  _invV.project(camera);
  camera.setViewOffset(w, h, Math.round(((_invV.x + 1) / 2) * w - ziel), 0, w, h);
}

function invSchildSetzen() {
  character.bones.head.getWorldPosition(_invV);
  _invV.y += character.hut ? 0.46 : 0.34;
  _invV.project(camera);
  const st = $('invSchild').style;
  st.left = (((_invV.x + 1) / 2) * window.innerWidth).toFixed(1) + 'px';
  st.top = (((1 - _invV.y) / 2) * window.innerHeight).toFixed(1) + 'px';
}

function renderCharaktere() {
  const grid = $('invCharGrid');
  grid.innerHTML = '';
  const thumbs = charakterThumbs();
  const aktiv = gsave.charakter || 'classic';
  let frei = 0;
  let alle = 0;
  for (const name of CHARAKTERE) {
    if (name !== 'classic' && !itemSichtbar('charakter', name)) continue;
    alle++;
    const offen = charakterFrei(name);
    if (offen) frei++;
    const cell = document.createElement('button');
    cell.className = 'inv-cell' + (aktiv === name ? ' on' : '') + (offen ? '' : ' locked') + (invWahl.chars === name && !invWahl.hutProbe ? ' wahl' : '');
    cell.innerHTML = '<img class="pv" src="' + thumbs[name] + '" alt="" />' + (offen ? '' : '<div class="inv-lvl"><img src="./assets/pass.png" alt="" />PASS</div>') + '<span>' + name.charAt(0).toUpperCase() + name.slice(1) + '</span>';
    cell.addEventListener('click', () => invWaehlen('chars', name));
    grid.appendChild(cell);
  }
  $('invCharCount').textContent = frei + ' / ' + alle + ' unlocked';
  renderHuete();
}
function renderHuete() {
  const grid = $('invHutGrid');
  grid.innerHTML = '';
  const liste = HUETE.filter((n) => itemSichtbar('hut', n));
  $('invHutKopf').classList.toggle('hidden', !liste.length);
  grid.classList.toggle('hidden', !liste.length);
  if (!liste.length) return;
  const thumbs = hutThumbs();
  const aktiv = gsave.hut && passFrei('hut', gsave.hut) ? gsave.hut : null;
  let frei = 0;
  for (const name of [null].concat(liste)) {
    const offen = !name || passFrei('hut', name);
    if (name && offen) frei++;
    const cell = document.createElement('button');
    cell.className = 'inv-cell' + (aktiv === name ? ' on' : '') + (offen ? '' : ' locked') + (invWahl.hutProbe && invWahl.hut === name ? ' wahl' : '');
    cell.innerHTML = (name ? '<img class="pv" src="' + thumbs[name] + '" alt="" />' : '<img class="pv inv-ohne" src="./assets/cross_white_icon.png" alt="" />') + (offen ? '' : '<div class="inv-lvl"><img src="./assets/pass.png" alt="" />PASS</div>') + '<span>' + (name ? HUT_NAMEN[name] : 'No Hat') + '</span>';
    cell.addEventListener('click', () => invHutWaehlen(name));
    grid.appendChild(cell);
  }
  $('invHutCount').textContent = frei + ' / ' + liste.length + ' unlocked';
}
function tagChip(text, on, offen, klick, extra) {
  const b = document.createElement('button');
  b.className = 'tag-chip' + (on ? ' on' : '') + (offen ? '' : ' locked') + (extra ? ' ' + extra : '');
  b.innerHTML = text;
  b.addEventListener('click', offen ? () => { sClick(); klick(); saveGame(); renderTags(); } : openPass);
  return b;
}
function renderTags() {
  const k = eigeneKosmetik();
  const st = stilVon(k);
  $('invSchild').innerHTML = '<span class="pv-tag' + (k.titel ? ' pv-titel' : '') + (k.abzeichen ? ' pv-badge' : '') + (st.streifen ? ' pv-streifen' : '') + '" style="--c:' + (st.farbe || '#ffffff') + '"><span class="pv-zeile">' + (k.abzeichen ? abzeichenIco(k.abzeichen) : '') + (k.titel ? '<b>' + passName() + '</b>' : passName()) + '</span>' + (k.titel ? '<small>' + k.titel + '</small>' : '') + '</span>';
  const f = $('tagFarben');
  f.innerHTML = '';
  f.appendChild(tagChip('NONE', !k.farbe, true, () => { gsave.tagFarbe = null; }));
  for (const name of TAG_FARBEN_LISTE.concat(WINTER_FARBEN)) if (itemSichtbar('farbe', name)) f.appendChild(tagChip('', k.farbe === name, passFrei('farbe', name), () => { gsave.tagFarbe = name; }, 'farbe')).style.background = tagFarbeCss(name);
  const t = $('tagTitel');
  t.innerHTML = '';
  t.appendChild(tagChip('NONE', !k.titel, true, () => { gsave.tagTitel = null; }));
  for (const name of TAG_TITEL.concat(WINTER_TITEL)) if (itemSichtbar('titel', name)) t.appendChild(tagChip(name, k.titel === name, passFrei('titel', name), () => { gsave.tagTitel = name; }));
  const a = $('tagAbzeichen');
  a.innerHTML = '';
  a.appendChild(tagChip('NONE', !k.abzeichen, true, () => { gsave.tagAbzeichen = null; }));
  for (const name of TAG_ABZEICHEN.concat(WINTER_ABZEICHEN)) if (itemSichtbar('abzeichen', name)) a.appendChild(tagChip(abzeichenIco(name), k.abzeichen === name, passFrei('abzeichen', name), () => { gsave.tagAbzeichen = name; }, 'abz'));
}
function renderWaffen() {
  const grid = $('invGunGrid');
  grid.innerHTML = '';
  const stufen = passStufen();
  const rang = (sk) => {
    const i = SKINS.indexOf(sk);
    if (i >= 0) return i;
    const st = stufen.findIndex((s) => s.art === 'skin' && s.wert === sk.id);
    return st >= 0 ? 100 + st : 200 + WINTER_SKINS.indexOf(sk);
  };
  const sichtbar = ALLE_SKINS.filter((sk) => sk.pass === saison().nr || skinBesitzt(sk.id)).sort((a, b) => rang(a) - rang(b));
  for (const skin of sichtbar) grid.appendChild(skinZelle(skin));
  const frei = sichtbar.filter((sk) => skinBesitzt(sk.id)).length;
  $('invGunCount').textContent = frei + ' / ' + sichtbar.length + ' unlocked';
}

function renderPosen() {
  const slots = poseSlots();
  const slotBox = $('invSlots');
  const grid = $('invGrid');
  slotBox.innerHTML = '';
  grid.innerHTML = '';
  const reihe = [];
  for (let id = 0; id < character.poses.length; id++) if (itemSichtbar('pose', character.poses[id].name)) reihe.push(id);
  $('invCount').textContent = ownedPoses().length + ' / ' + reihe.length + ' unlocked';

  for (let i = 0; i < EMOTE_SLOTS; i++) {
    const id = slots[i];
    if (id === undefined) slotBox.appendChild(invCell(undefined, 'empty'));
    else slotBox.appendChild(invCell(id, 'on', () => invSlotKlick(i)));
  }

  reihe.sort((a, b) => (POSE_UNLOCK[a] || 0) - (POSE_UNLOCK[b] || 0) || a - b);

  for (const id of reihe) {
    const frei = poseUnlocked(id);
    const drin = slots.indexOf(id) >= 0;
    const klasse = (drin ? 'on' : '') + (frei ? '' : ' locked') + (id === invWahl.poses ? ' wahl' : '');
    grid.appendChild(invCell(id, klasse.trim(), () => invWaehlen('poses', id)));
  }
}

function togglePoseSlot(id) {
  const cur = poseSlots();
  const i = cur.indexOf(id);
  if (i >= 0) {
    if (cur.length <= 1) {
      toast('Keep at least one pose', 'cross');
      return;
    }
    cur.splice(i, 1);
  } else {
    if (cur.length >= EMOTE_SLOTS) {
      toast('Wheel is full - remove one first', 'cross');
      return;
    }
    cur.push(id);
  }
  sClick();
  gsave.slots = cur;
  saveGame();
  buildEmoteWheel();
  renderInventory();
}

function skinBild(skin, klasse) {
  const url = skinThumb(skin);
  if (url) {
    const im = document.createElement('img');
    im.className = klasse + ' pv';
    im.src = url;
    im.alt = '';
    return im;
  }
  const pv = document.createElement('span');
  pv.className = klasse;
  pv.style.background = 'radial-gradient(circle at 32% 28%, #ffffff55, transparent 58%), #' +
    skin.color.toString(16).padStart(6, '0');
  return pv;
}

function skinZelle(skin) {
  const besitzt = skinBesitzt(skin.id);
  const cell = document.createElement('button');
  cell.className = 'inv-cell' + (aktiverSkin().id === skin.id ? ' on' : '') + (besitzt ? '' : ' locked') + (invWahl.weapons === skin.id ? ' wahl' : '');
  cell.appendChild(skinBild(skin, 'skin-pv'));
  if (!besitzt) cell.appendChild(sperrSchild('PASS'));
  const nm = document.createElement('span');
  nm.textContent = skin.name;
  cell.appendChild(nm);
  cell.addEventListener('click', () => invWaehlen('weapons', skin.id));
  return cell;
}

function adVorschau() {
  return cgEnv === 'local';
}

const ABHOLFRIST = 7 * 864e5;
function saisonNachZeit(t) {
  let s = SAISONS[0];
  for (const x of SAISONS) if (t >= x.start) s = x;
  return s;
}
function saison() {
  const s = saisonNachZeit(jetzt());
  const g = SAISONS.find((x) => x.nr === gsave.passSaison);
  return g && g.nr > s.nr ? g : s;
}
function winter() {
  return saison().nr >= 2;
}
function winterLook() {
  const w = winter();
  document.documentElement.classList.toggle('winter', w);
  const logo = document.getElementById('homeLogo');
  const bild = w ? './assets/painttohide-xmas.png' : './assets/painttohide.png';
  if (logo && logo.getAttribute('src') !== bild) logo.setAttribute('src', bild);
}
function setMapSeed(s) {
  seedSetzen(s);
  setWinterDeko(winter());
  winterLook();
}
function passStufen() {
  return saison().stufen;
}
function saisonAktiv() {
  return jetzt() <= saison().ende;
}
function saisonAbholbar() {
  return jetzt() <= saison().ende + ABHOLFRIST;
}
function splatsGutschreiben(n) {
  saisonPruefen();
  if (!saisonAktiv() || !(n > 0)) return 0;
  gsave.passPunkte = (gsave.passPunkte || 0) + n;
  return n;
}
function saisonPruefen() {
  const s = saison();
  if (gsave.passSaison === undefined) {
    gsave.passSaison = s.nr;
    return;
  }
  if (gsave.passSaison >= s.nr) return;
  const alt = SAISONS.find((x) => x.nr === gsave.passSaison);
  let neu = 0;
  if (alt) {
    const bis = passStandFuer(alt, gsave.passPunkte).stufe;
    const geholt = gsave.passGeholt || [];
    for (let nr = 1; nr <= alt.stufen.length; nr++) {
      if (nr > bis && geholt.indexOf(nr) < 0) continue;
      if (!passBesitzt(alt.stufen[nr - 1])) neu++;
      passGewaehren(alt.stufen[nr - 1]);
    }
  }
  gsave.passAbzeichen = { saison: gsave.passSaison, stufe: alt ? passStandFuer(alt, gsave.passPunkte).stufe : 0 };
  gsave.passSaison = s.nr;
  gsave.passPunkte = 0;
  gsave.passGeholt = [];
  saveGame();
  if (neu && alt) toast('Season ' + alt.nr + ' rewards unlocked!', 'star');
}
function muenzenUmrechnen() {
  if (gsave.muenzenUmgerechnet) return;
  const m = Math.max(0, Math.round(gsave.coins || 0));
  const n = Math.floor(m / 2);
  if (n > 0) {
    gsave.passPunkte = (gsave.passPunkte || 0) + n;
    toast(m.toLocaleString('en-US') + ' coins became ' + n.toLocaleString('en-US') + ' Splats', 'star');
  }
  gsave.coins = 0;
  gsave.muenzenUmgerechnet = true;
  saveGame();
}
function datumKurz(ms) {
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
const PASS_S1 = [
  { art: 'farbe', wert: 'blau', name: 'Tag: Blue', icon: './assets/paint_icon.png' },
  { art: 'titel', wert: 'Fresh Paint', name: 'Title: Fresh Paint', icon: './assets/clipboard.png' },
  { art: 'pose', wert: 'Crouch', name: 'Pose: Crouch', icon: './assets/pose_icon.png' },
  { art: 'farbe', wert: 'mint', name: 'Tag: Mint', icon: './assets/paint_icon.png' },
  { art: 'skin', wert: 'ocean', name: 'Skin: Ocean', icon: './assets/shoot_icon.png' },
  { art: 'titel', wert: 'Paint Ghost', name: 'Title: Paint Ghost', icon: './assets/clipboard.png' },
  { art: 'farbe', wert: 'gelb', name: 'Tag: Yellow', icon: './assets/paint_icon.png' },
  { art: 'abzeichen', wert: 'stern', name: 'Badge: Star', icon: './assets/star_icon.png' },
  { art: 'pose', wert: 'Split', name: 'Pose: Split', icon: './assets/pose_icon.png' },
  { art: 'charakter', wert: 'chunky', name: 'Character: Chunky', icon: './assets/chameleon_icon.png' },
  { art: 'farbe', wert: 'lila', name: 'Tag: Purple', icon: './assets/paint_icon.png' },
  { art: 'skin', wert: 'bubblegum', name: 'Skin: Bubblegum', icon: './assets/shoot_icon.png' },
  { art: 'titel', wert: 'Sharp Eye', name: 'Title: Sharp Eye', icon: './assets/clipboard.png' },
  { art: 'pose', wert: 'Wheel', name: 'Pose: Wheel', icon: './assets/pose_icon.png' },
  { art: 'skin', wert: 'crimson', name: 'Skin: Crimson', icon: './assets/shoot_icon.png' },
  { art: 'farbe', wert: 'orange', name: 'Tag: Orange', icon: './assets/paint_icon.png' },
  { art: 'abzeichen', wert: 'pinsel', name: 'Badge: Brush', icon: './assets/brush_icon.png' },
  { art: 'titel', wert: 'Unfindable', name: 'Title: Unfindable', icon: './assets/clipboard.png' },
  { art: 'pose', wert: 'Statue', name: 'Pose: Statue', icon: './assets/pose_icon.png' },
  { art: 'skin', wert: 'midnight', name: 'Skin: Midnight', icon: './assets/shoot_icon.png' },
  { art: 'farbe', wert: 'pink', name: 'Tag: Pink', icon: './assets/paint_icon.png' },
  { art: 'titel', wert: 'Color Master', name: 'Title: Color Master', icon: './assets/clipboard.png' },
  { art: 'abzeichen', wert: 'krone', name: 'Badge: Crown', icon: './assets/crown.png' },
  { art: 'skin', wert: 'splatter', name: 'Skin: Splatter', icon: './assets/shoot_icon.png', exklusiv: true },
  { art: 'charakter', wert: 'blocky', name: 'Character: Blocky', icon: './assets/chameleon_icon.png' },
];
const PASS_S2 = [
  { art: 'hut', wert: 'santa', name: 'Hat: Santa Hat', icon: './assets/chameleon_icon.png' },
  { art: 'farbe', wert: 'schneeweiss', name: 'Tag: Snow White', icon: './assets/paint_icon.png' },
  { art: 'pose', wert: 'Present', name: 'Pose: Present', icon: './assets/pose_icon.png' },
  { art: 'titel', wert: 'Snowflake', name: 'Title: Snowflake', icon: './assets/clipboard.png' },
  { art: 'skin', wert: 'ornament', name: 'Skin: Ornament', icon: './assets/shoot_icon.png' },
  { art: 'abzeichen', wert: 'schneeflocke', name: 'Badge: Snowflake', icon: './assets/star_icon.png' },
  { art: 'farbe', wert: 'weihnachtsrot', name: 'Tag: Holly Red', icon: './assets/paint_icon.png' },
  { art: 'pose', wert: 'Reindeer', name: 'Pose: Reindeer', icon: './assets/pose_icon.png' },
  { art: 'titel', wert: 'Jingle Bell', name: 'Title: Jingle Bell', icon: './assets/clipboard.png' },
  { art: 'skin', wert: 'holly', name: 'Skin: Holly', icon: './assets/shoot_icon.png' },
  { art: 'abzeichen', wert: 'geschenk', name: 'Badge: Gift', icon: './assets/star_icon.png' },
  { art: 'charakter', wert: 'snowman', name: 'Character: Snowman', icon: './assets/chameleon_icon.png' },
  { art: 'skin', wert: 'cocoa', name: 'Skin: Hot Cocoa', icon: './assets/shoot_icon.png' },
  { art: 'titel', wert: 'Secret Santa', name: 'Title: Secret Santa', icon: './assets/clipboard.png' },
  { art: 'pose', wert: 'Sled', name: 'Pose: Sled', icon: './assets/pose_icon.png' },
  { art: 'hut', wert: 'beanie', name: 'Hat: Beanie', icon: './assets/chameleon_icon.png' },
  { art: 'skin', wert: 'giftwrap', name: 'Skin: Gift Wrap', icon: './assets/shoot_icon.png' },
  { art: 'farbe', wert: 'gold', name: 'Tag: Gold', icon: './assets/paint_icon.png' },
  { art: 'titel', wert: 'Silent Night', name: 'Title: Silent Night', icon: './assets/clipboard.png' },
  { art: 'abzeichen', wert: 'tannenbaum', name: 'Badge: Christmas Tree', icon: './assets/star_icon.png' },
  { art: 'pose', wert: 'Ice Skater', name: 'Pose: Ice Skater', icon: './assets/pose_icon.png' },
  { art: 'skin', wert: 'gingerbread', name: 'Skin: Gingerbread', icon: './assets/shoot_icon.png' },
  { art: 'farbe', wert: 'eisblau', name: 'Tag: Ice Blue', icon: './assets/paint_icon.png' },
  { art: 'titel', wert: 'Snow Ghost', name: 'Title: Snow Ghost', icon: './assets/clipboard.png' },
  { art: 'charakter', wert: 'nutcracker', name: 'Character: Nutcracker', icon: './assets/chameleon_icon.png' },
  { art: 'abzeichen', wert: 'zuckerstange', name: 'Badge: Candy Cane', icon: './assets/star_icon.png' },
  { art: 'pose', wert: 'Candle', name: 'Pose: Candle', icon: './assets/pose_icon.png' },
  { art: 'skin', wert: 'snowman', name: 'Skin: Snowman', icon: './assets/shoot_icon.png' },
  { art: 'hut', wert: 'elf', name: 'Hat: Elf Hat', icon: './assets/chameleon_icon.png' },
  { art: 'farbe', wert: 'kakao', name: 'Tag: Cocoa', icon: './assets/paint_icon.png' },
  { art: 'titel', wert: 'Sneaky Elf', name: 'Title: Sneaky Elf', icon: './assets/clipboard.png' },
  { art: 'abzeichen', wert: 'glocke', name: 'Badge: Bell', icon: './assets/star_icon.png' },
  { art: 'pose', wert: 'Wreath', name: 'Pose: Wreath', icon: './assets/pose_icon.png' },
  { art: 'skin', wert: 'snowglobe', name: 'Skin: Snow Globe', icon: './assets/shoot_icon.png' },
  { art: 'abzeichen', wert: 'strumpf', name: 'Badge: Stocking', icon: './assets/star_icon.png' },
  { art: 'titel', wert: 'Naughty List', name: 'Title: Naughty List', icon: './assets/clipboard.png' },
  { art: 'skin', wert: 'santa', name: 'Skin: Santa', icon: './assets/shoot_icon.png' },
  { art: 'charakter', wert: 'elf', name: 'Character: Elf', icon: './assets/chameleon_icon.png' },
  { art: 'pose', wert: 'Caroler', name: 'Pose: Caroler', icon: './assets/pose_icon.png' },
  { art: 'skin', wert: 'tree', name: 'Skin: Christmas Tree', icon: './assets/shoot_icon.png' },
  { art: 'farbe', wert: 'cranberry', name: 'Tag: Cranberry', icon: './assets/paint_icon.png' },
  { art: 'titel', wert: 'Frostbite', name: 'Title: Frostbite', icon: './assets/clipboard.png' },
  { art: 'hut', wert: 'geweih', name: 'Hat: Reindeer Antlers', icon: './assets/chameleon_icon.png' },
  { art: 'abzeichen', wert: 'schneemann', name: 'Badge: Snowman', icon: './assets/star_icon.png' },
  { art: 'pose', wert: 'Tree', name: 'Pose: Tree', icon: './assets/pose_icon.png' },
  { art: 'skin', wert: 'rudolph', name: 'Skin: Rudolph', icon: './assets/shoot_icon.png' },
  { art: 'farbe', wert: 'mitternacht', name: 'Tag: Midnight', icon: './assets/paint_icon.png' },
  { art: 'titel', wert: 'Winter Legend', name: 'Title: Winter Legend', icon: './assets/clipboard.png' },
  { art: 'skin', wert: 'candycane', name: 'Skin: Candy Cane', icon: './assets/shoot_icon.png', exklusiv: true },
  { art: 'charakter', wert: 'gingerbread', name: 'Character: Gingerbread', icon: './assets/chameleon_icon.png' },
];
const SAISONS = [
  { nr: 1, name: 'SEASON ONE', start: 0, ende: Date.UTC(2026, 8, 30, 23, 59, 59), stufen: PASS_S1, kosten: (n) => 150 + (n - 1) * 40 },
  { nr: 2, name: 'CHRISTMAS SEASON', start: Date.UTC(2026, 9, 1), ende: Date.UTC(2027, 0, 6, 23, 59, 59), stufen: PASS_S2, kosten: (n) => Math.min(1000, 150 + (n - 1) * 20) },
];
const PASS_PRO_SEITE = 5;
const TAG_FARBEN = {
  blau: '#4aa8ff', mint: '#5be3a8', gelb: '#ffd93d', lila: '#9b7bff', orange: '#ff9a3c', pink: '#ff5d8f',
  schneeweiss: '#f4f7ff', weihnachtsrot: '#e23b3b', gold: '#d9a43a', eisblau: '#a8e4ff',
  kakao: '#8a5a3b', cranberry: '#9c1f45', mitternacht: '#28306e', candystripe: '#d71f2d',
};
let charThumbCache = null;
function charakterThumbs() {
  if (charThumbCache) return charThumbCache;
  const ausDatei = {};
  if (CHARAKTERE.every((n) => (ausDatei[n] = vorschauBild('figur', n)))) {
    charThumbCache = ausDatei;
    return ausDatei;
  }
  const size = 128;
  const rt = new THREE.WebGLRenderTarget(size, size);
  const tScene = new THREE.Scene();
  tScene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 1.4));
  const dl = new THREE.DirectionalLight(0xffffff, 1.6);
  dl.position.set(2, 4, 3);
  tScene.add(dl);
  const tCam = new THREE.PerspectiveCamera(38, 1, 0.1, 10);
  tCam.position.set(0.1, 0.55, 1.6);
  tCam.lookAt(0, 0.4, 0);
  const buf = new Uint8Array(size * size * 4);
  const cv2 = document.createElement('canvas');
  cv2.width = size;
  cv2.height = size;
  const c2 = cv2.getContext('2d');
  const prevClear = renderer.getClearColor(new THREE.Color());
  const prevAlpha = renderer.getClearAlpha();
  const urls = {};
  for (const name of CHARAKTERE) {
    const tChar = buildCharacter(name);
    tScene.add(tChar.root);
    for (let k = 0; k < 60; k++) tChar.update(1 / 30);
    let grund = null;
    if (GRUNDBILDER[name]) {
      grund = new THREE.WebGLRenderTarget(512, 512, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false });
      grund.texture.colorSpace = THREE.SRGBColorSpace;
      renderer.setRenderTarget(grund);
      renderer.setClearColor(0xffffff, 1);
      renderer.clear();
      grundbildMalen(grund, tChar.mesh, name);
      tChar.mesh.material.dispose();
      tChar.mesh.material = makePaintableMaterial(grund.texture, 512, abdeckungFuer(tChar.mesh, name));
    }
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(tScene, tCam);
    renderer.readRenderTargetPixels(rt, 0, 0, size, size, buf);
    const img = c2.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const si = ((size - 1 - y) * size + x) * 4;
        const di = (y * size + x) * 4;
        img.data[di] = Math.round(255 * Math.pow(buf[si] / 255, 0.4545));
        img.data[di + 1] = Math.round(255 * Math.pow(buf[si + 1] / 255, 0.4545));
        img.data[di + 2] = Math.round(255 * Math.pow(buf[si + 2] / 255, 0.4545));
        img.data[di + 3] = buf[si + 3];
      }
    }
    c2.putImageData(img, 0, 0);
    urls[name] = cv2.toDataURL();
    tScene.remove(tChar.root);
    tChar.mesh.geometry.dispose();
    tChar.mesh.material.dispose();
    tChar.mesh.skeleton.dispose();
    if (grund) grund.dispose();
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(prevClear, prevAlpha);
  rt.dispose();
  charThumbCache = urls;
  return urls;
}
let hutThumbCache = null;
function hutThumbs() {
  if (hutThumbCache) return hutThumbCache;
  const ausDatei = {};
  if (HUETE.every((n) => (ausDatei[n] = vorschauBild('hut', n)))) {
    hutThumbCache = ausDatei;
    return ausDatei;
  }
  const size = 128;
  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
  const tScene = new THREE.Scene();
  tScene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 1.4));
  const dl = new THREE.DirectionalLight(0xffffff, 1.6);
  dl.position.set(2, 4, 3);
  tScene.add(dl);
  const tCam = new THREE.PerspectiveCamera(30, 1, 0.02, 20);
  const buf = new Uint8Array(size * size * 4);
  const cv2 = document.createElement('canvas');
  cv2.width = size;
  cv2.height = size;
  const c2 = cv2.getContext('2d');
  const prevClear = renderer.getClearColor(new THREE.Color());
  const prevAlpha = renderer.getClearAlpha();
  const urls = {};
  const box = new THREE.Box3();
  const mitte = new THREE.Vector3();
  const groesse = new THREE.Vector3();
  for (const name of HUETE) {
    const h = baueHut(name, 'classic');
    if (!h) continue;
    tScene.add(h);
    h.updateMatrixWorld(true);
    box.setFromObject(h);
    box.getCenter(mitte);
    const r = box.getSize(groesse).length() / 2;
    const d = (r / Math.sin((15 * Math.PI) / 180)) * 0.92;
    tCam.position.set(mitte.x + d * 0.35, mitte.y + d * 0.3, mitte.z + d * 0.89);
    tCam.lookAt(mitte);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(tScene, tCam);
    renderer.readRenderTargetPixels(rt, 0, 0, size, size, buf);
    const img = c2.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const si = ((size - 1 - y) * size + x) * 4;
        const di = (y * size + x) * 4;
        img.data[di] = Math.round(255 * Math.pow(buf[si] / 255, 0.4545));
        img.data[di + 1] = Math.round(255 * Math.pow(buf[si + 1] / 255, 0.4545));
        img.data[di + 2] = Math.round(255 * Math.pow(buf[si + 2] / 255, 0.4545));
        img.data[di + 3] = buf[si + 3];
      }
    }
    c2.putImageData(img, 0, 0);
    urls[name] = cv2.toDataURL();
    tScene.remove(h);
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(prevClear, prevAlpha);
  rt.dispose();
  hutThumbCache = urls;
  return urls;
}
function passName() {
  const n = String(gsave.uname || 'You');
  return n.length > 9 ? n.slice(0, 8) + '.' : n;
}
function passVorschau(item) {
  const ersatz = '<img src="' + waffenIcon(item.icon) + '" alt="" />';
  if (item.art === 'pose') {
    const id = character ? character.poses.findIndex((p) => p.name === item.wert) : -1;
    return id >= 0 ? '<img class="pv-thumb" src="' + poseThumbs()[id] + '" alt="" />' : ersatz;
  }
  if (item.art === 'skin') {
    const sk = ALLE_SKINS.find((s) => s.id === item.wert);
    const t = sk && skinThumb(sk);
    return t ? '<img class="pv-thumb" src="' + t + '" alt="" />' : ersatz;
  }
  if (item.art === 'charakter') {
    const t = CHARAKTERE.indexOf(item.wert) >= 0 && charakterThumbs()[item.wert];
    return t ? '<img class="pv-thumb" src="' + t + '" alt="" />' : ersatz;
  }
  if (item.art === 'hut') {
    const t = HUETE.indexOf(item.wert) >= 0 && hutThumbs()[item.wert];
    return t ? '<img class="pv-thumb" src="' + t + '" alt="" />' : ersatz;
  }
  if (item.art === 'farbe') return '<span class="pv-tag' + (item.wert === 'candystripe' ? ' pv-streifen' : '') + '" style="--c:' + TAG_FARBEN[item.wert] + '">' + passName() + '</span>';
  if (item.art === 'titel') return '<span class="pv-tag pv-titel"><b>' + passName() + '</b><small>' + item.wert + '</small></span>';
  if (item.art === 'abzeichen') return '<span class="pv-tag pv-badge"><span class="pv-zeile">' + abzeichenIco(item.wert) + passName() + '</span></span>';
  return '<img src="' + waffenIcon(item.icon) + '" alt="" />';
}
let passSeite = 0;
let passTicker = null;
function passStandFuer(s, punkte) {
  let rest = Math.max(0, punkte || 0);
  let stufe = 0;
  while (stufe < s.stufen.length && rest >= s.kosten(stufe + 1)) {
    rest -= s.kosten(stufe + 1);
    stufe++;
  }
  return { stufe, rest, naechste: stufe < s.stufen.length ? s.kosten(stufe + 1) : 0 };
}
function passStand() {
  return passStandFuer(saison(), gsave.passPunkte);
}
function statKennung() {
  let neu = false;
  if (typeof gsave.sid !== 'string' || !/^[a-z0-9]{8,24}$/.test(gsave.sid)) {
    gsave.sid = (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).replace(/[^a-z0-9]/g, '').slice(0, 14);
    neu = true;
  }
  if (typeof gsave.erstTag !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(gsave.erstTag)) {
    gsave.erstTag = saveScore(gsave) > 0 ? '2000-01-01' : new Date(jetzt()).toISOString().slice(0, 10);
    neu = true;
  }
  if (neu) saveGame();
  return { sid: gsave.sid, pl: statPlay, ko: gsave.erstTag, g: statGeraet(IS_TOUCH), ps: passStand().stufe, z: statNehmen() };
}
function statSkin() {
  const sk = aktiverSkin();
  statZaehle(WINTER_SKINS.some((w) => w.id === sk.id) ? 'skin.' + sk.id : 'skin.normal');
}
setInterval(() => statSenden({ ps: passStand().stufe }), 30000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') statSenden({ ps: passStand().stufe });
});
function passBesitzt(item) {
  return (gsave.passItems || []).indexOf(item.art + ':' + item.wert) >= 0;
}
function passFrei(art, wert) {
  if (passBesitzt({ art, wert })) return true;
  const st = passStufen();
  const g = gsave.passGeholt || [];
  for (let i = 0; i < st.length; i++) if (st[i].art === art && st[i].wert === wert && g.indexOf(i + 1) >= 0) return true;
  return false;
}
function imPass(art, wert) {
  return passStufen().some((st) => st.art === art && st.wert === wert);
}
function passItem(art, wert) {
  return SAISONS.some((s) => s.stufen.some((st) => st.art === art && st.wert === wert));
}
const KALENDER_SACHEN = [
  { art: 'farbe', wert: 'candystripe' }, { art: 'skin', wert: 'frost' }, { art: 'titel', wert: 'Ho Ho Hidden' },
  { art: 'skin', wert: 'tinsel' }, { art: 'abzeichen', wert: 'schlitten' }, { art: 'skin', wert: 'aurora' },
  { art: 'skin', wert: 'sweater' }, { art: 'skin', wert: 'lights' }, { art: 'charakter', wert: 'santa' },
  { art: 'titel', wert: 'Cookie Thief' }, { art: 'titel', wert: 'Holly Jolly' }, { art: 'titel', wert: 'Advent Hunter' },
  { art: 'abzeichen', wert: 'keks' }, { art: 'abzeichen', wert: 'polarstern' },
  { art: 'hut', wert: 'schleife' }, { art: 'hut', wert: 'lebkuchenkrone' }, { art: 'hut', wert: 'ohrenschuetzer' },
  { art: 'skin', wert: 'peppermint' }, { art: 'pose', wert: 'Gift' }, { art: 'pose', wert: 'Rocking Reindeer' },
];
function kalenderItem(art, wert) {
  return KALENDER_SACHEN.some((s) => s.art === art && s.wert === wert);
}
function itemSichtbar(art, wert) {
  if (kalenderItem(art, wert)) return passFrei(art, wert);
  return !passItem(art, wert) || imPass(art, wert) || passFrei(art, wert);
}
function abzeichenIco(name) {
  const url = winterAbzeichenUrl(name);
  return '<i class="pv-ico pv-' + name + '"' + (url ? ' style="background-image:url(' + url + ')"' : '') + '></i>';
}
function tagFarbeCss(name) {
  return name === 'candystripe' ? 'repeating-linear-gradient(45deg, #d71f2d 0 6px, #ffffff 6px 12px)' : TAG_FARBEN[name];
}
function passGewaehren(item) {
  if (item.art === 'skin') {
    if (!gsave.own) gsave.own = [];
    if (gsave.own.indexOf(item.wert) < 0) gsave.own.push(item.wert);
  }
  if (!gsave.passItems) gsave.passItems = [];
  const key = item.art + ':' + item.wert;
  if (gsave.passItems.indexOf(key) < 0) gsave.passItems.push(key);
  if (item.art === 'hut' && !gsave.hut) gsave.hut = item.wert;
}
function passSeiteWaehlen() {
  const s = passStand();
  const geholt = gsave.passGeholt || [];
  let ziel = Math.min(passStufen().length, s.stufe + 1);
  for (let i = 1; i <= s.stufe; i++) if (geholt.indexOf(i) < 0) { ziel = i; break; }
  passSeite = Math.floor((ziel - 1) / PASS_PRO_SEITE);
}
let textMass = null;
function textBreite(el) {
  const cs = getComputedStyle(el);
  if (!textMass) textMass = document.createElement('canvas').getContext('2d');
  textMass.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
  return textMass.measureText(el.textContent).width;
}
function passTimerText() {
  if (!saisonAktiv()) return 'SEASON OVER';
  let ms = Math.max(0, saison().ende - jetzt());
  const d = Math.floor(ms / 864e5);
  ms -= d * 864e5;
  const h = Math.floor(ms / 36e5);
  ms -= h * 36e5;
  return d + 'D ' + h + 'H ' + Math.floor(ms / 6e4) + 'M';
}
function renderPass() {
  const s = passStand();
  const geholt = gsave.passGeholt || [];
  const seiten = Math.ceil(passStufen().length / PASS_PRO_SEITE);
  $('passTimer').textContent = passTimerText();
  $('passFill').style.width = (s.naechste ? Math.round((100 * s.rest) / s.naechste) : 100) + '%';
  $('passSeasonName').textContent = saison().name;
  const balkenLinks = Math.max(190, Math.ceil(20 + textBreite($('passSeasonName')) + 16));
  $('passBar').style.left = balkenLinks + 'px';
  $('passBar').style.width = 550 - balkenLinks + 'px';
  $('passPoints').innerHTML = !saisonAktiv()
    ? (saisonAbholbar() ? 'Claim until ' + datumKurz(saison().ende + ABHOLFRIST) : 'Season over')
    : '<i class="splat"></i>' + (s.naechste ? s.rest + ' / ' + s.naechste + ' to tier ' + (s.stufe + 1) : 'Season complete');
  const box = $('passTiles');
  box.innerHTML = '';
  for (let i = passSeite * PASS_PRO_SEITE; i < (passSeite + 1) * PASS_PRO_SEITE && i < passStufen().length; i++) {
    const nr = i + 1;
    const erreicht = nr <= s.stufe;
    const ist = geholt.indexOf(nr) >= 0;
    const el = document.createElement('div');
    el.className = 'pass-tier ' + (ist ? 'geholt' : erreicht ? 'offen' : 'zu');
    el.innerHTML = '<div class="pass-tile">' + passVorschau(passStufen()[i]) + '<span class="pass-check"></span><span class="pass-lock"></span><span class="pass-stufe">' + nr + '</span></div>'
      + (erreicht && !ist && saisonAbholbar() ? '<button class="pass-claim pass-t" data-nr="' + nr + '">CLAIM</button>' : '<span class="pass-name pass-t">' + passStufen()[i].name + '</span>');
    box.appendChild(el);
  }
  const line = $('passLine');
  line.querySelectorAll('.pass-node').forEach((n) => n.remove());
  for (let k = 0; k < PASS_PRO_SEITE; k++) {
    const nr = passSeite * PASS_PRO_SEITE + k + 1;
    if (nr > passStufen().length) break;
    const n = document.createElement('span');
    n.className = 'pass-node pass-t' + (nr <= s.stufe ? ' erreicht' : '');
    n.style.left = (k * 100) / (PASS_PRO_SEITE - 1) + '%';
    n.textContent = nr;
    line.appendChild(n);
  }
  const inSeite = s.stufe - passSeite * PASS_PRO_SEITE;
  const schritt = 100 / (PASS_PRO_SEITE - 1);
  let fill = 0;
  if (inSeite >= PASS_PRO_SEITE) fill = 100;
  else if (inSeite >= 1) fill = (inSeite - 1) * schritt + schritt * (s.naechste ? s.rest / s.naechste : 1);
  $('passLineFill').style.width = Math.min(100, fill) + '%';
  $('passPage').textContent = 'Page ' + (passSeite + 1) + ' / ' + seiten;
  $('passPrev').disabled = passSeite === 0;
  $('passNext').disabled = passSeite >= seiten - 1;
}
function passWidgetAktualisieren() {
  const s = passStand();
  const geholt = gsave.passGeholt || [];
  let offen = 0;
  if (saisonAbholbar()) for (let i = 1; i <= s.stufe; i++) if (geholt.indexOf(i) < 0) offen++;
  $('passWidgetStufe').textContent = 'TIER ' + s.stufe + '/' + passStufen().length;
  $('passWidgetFill').style.width = (s.naechste && saisonAktiv() ? Math.round((100 * s.rest) / s.naechste) : 100) + '%';
  $('passWidgetText').textContent = !saisonAktiv() ? 'SEASON OVER' : s.naechste ? s.rest + ' / ' + s.naechste : 'COMPLETE';
  const badge = $('passWidgetBadge');
  badge.textContent = offen;
  badge.classList.toggle('hidden', offen === 0);
}
function openPass() {
  sClick();
  passSeiteWaehlen();
  renderPass();
  releaseLook();
  cgGameplayStop();
  show('passCard');
  if (passTicker) clearInterval(passTicker);
  passTicker = setInterval(() => { $('passTimer').textContent = passTimerText(); }, 30000);
}
function closePass() {
  sClick();
  if (passTicker) clearInterval(passTicker);
  passTicker = null;
  show(null);
  if (phase !== 'home') requestLook();
  if (gameplayRunning()) cgGameplayStart();
}
const KALENDER_JAHR = 2026;
const KAL_VORLAUF = 4;
const KALENDER_TUEREN = [
  { art: 'farbe', wert: 'candystripe', name: 'Tag: Candy Stripe' },
  { art: 'titel', wert: 'Cookie Thief', name: 'Title: Cookie Thief' },
  { art: 'skin', wert: 'frost', name: 'Skin: Frost' },
  { art: 'abzeichen', wert: 'keks', name: 'Badge: Cookie' },
  { splats: 400 },
  { art: 'titel', wert: 'Ho Ho Hidden', name: 'Title: Ho Ho Hidden' },
  { art: 'hut', wert: 'ohrenschuetzer', name: 'Hat: Ear Muffs' },
  { art: 'pose', wert: 'Gift', name: 'Pose: Gift' },
  { art: 'skin', wert: 'tinsel', name: 'Skin: Tinsel' },
  { splats: 500 },
  { art: 'titel', wert: 'Holly Jolly', name: 'Title: Holly Jolly' },
  { art: 'abzeichen', wert: 'schlitten', name: 'Badge: Sleigh' },
  { art: 'hut', wert: 'schleife', name: 'Hat: Present Bow' },
  { splats: 600 },
  { art: 'skin', wert: 'aurora', name: 'Skin: Aurora' },
  { art: 'skin', wert: 'peppermint', name: 'Skin: Peppermint' },
  { art: 'abzeichen', wert: 'polarstern', name: 'Badge: North Star' },
  { art: 'skin', wert: 'sweater', name: 'Skin: Ugly Sweater' },
  { splats: 700 },
  { art: 'titel', wert: 'Advent Hunter', name: 'Title: Advent Hunter' },
  { art: 'skin', wert: 'lights', name: 'Skin: Christmas Lights' },
  { art: 'hut', wert: 'lebkuchenkrone', name: 'Hat: Gingerbread Crown' },
  { splats: 800 },
  { art: 'charakter', wert: 'santa', name: 'Character: Santa' },
  { art: 'pose', wert: 'Rocking Reindeer', name: 'Pose: Rocking Reindeer' },
];
const KAL_TUEREN = KALENDER_TUEREN.length;
let kalOffen = false;
let kalAdLaeuft = false;
let kalFrisch = 0;
let kalTag = -1;
let zeitHolenLaeuft = false;

function kalenderDaten() {
  if (!gsave.kalender || gsave.kalender.jahr !== KALENDER_JAHR) gsave.kalender = { jahr: KALENDER_JAHR, frei: [], offen: [] };
  if (!Array.isArray(gsave.kalender.frei)) gsave.kalender.frei = [];
  if (!Array.isArray(gsave.kalender.offen)) gsave.kalender.offen = [];
  return gsave.kalender;
}
function kalenderStand() {
  const k = kalenderDaten();
  const d = new Date(jetzt());
  const bereit = k.frei.filter((n) => k.offen.indexOf(n) < 0).sort((a, b) => a - b);
  let phase = 'aus';
  let heute = 0;
  if (d.getFullYear() === KALENDER_JAHR && d.getMonth() < 11 && winter() && kalStart().tage <= KAL_VORLAUF) phase = 'bald';
  else if (d.getFullYear() === KALENDER_JAHR && d.getMonth() === 11 && d.getDate() <= KAL_TUEREN + 1) {
    phase = 'laeuft';
    heute = d.getDate();
  } else if (bereit.length && winter() && saisonAktiv()) phase = 'nach';
  return { phase, heute, bereit, k, sicher: uhrGeprueft };
}
function tuerZustand(n, st) {
  if (st.k.offen.indexOf(n) >= 0) return 'offen';
  if (st.k.frei.indexOf(n) >= 0) return 'bereit';
  if (st.phase !== 'laeuft') return st.phase === 'nach' ? 'verpasst' : 'zu';
  if (n === st.heute) return 'heute';
  if (n > st.heute) return 'zu';
  if (n === st.heute - 1) return 'gestern';
  return 'verpasst';
}
function kalenderRest() {
  const d = new Date(jetzt());
  let ms = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d;
  const h = Math.floor(ms / 36e5);
  ms -= h * 36e5;
  return h + 'h ' + Math.floor(ms / 6e4) + 'm';
}
function kalenderRunde() {
  const st = kalenderStand();
  if (!st.sicher || st.phase !== 'laeuft' || st.heute > KAL_TUEREN) return;
  if (st.k.frei.indexOf(st.heute) >= 0 || st.k.offen.indexOf(st.heute) >= 0) return;
  st.k.frei.push(st.heute);
  statZaehle('kal.frei');
  toast('Advent door ' + st.heute + ' unlocked! Open it in the menu', 'star', 2600);
}
function kalenderTuerOeffnen(n) {
  const k = kalenderDaten();
  if (k.frei.indexOf(n) < 0 || k.offen.indexOf(n) >= 0) return;
  k.offen.push(n);
  statZaehle('kal.tuer.' + n);
  const t = KALENDER_TUEREN[n - 1];
  if (t.splats) splatsGutschreiben(t.splats);
  else passGewaehren(t);
  saveGame();
  kalFrisch = n;
  sGlocke();
  if (kalOffen) renderKalender();
  kalenderWidgetAktualisieren();
  passWidgetAktualisieren();
  toast(t.splats ? '+' + t.splats + ' Splats' : t.name + ' unlocked!', 'star', 2400);
  if (n >= 24) cgHappy();
}
function kalenderWerbung(n) {
  if (kalAdLaeuft || werbungLaeuft()) return;
  if (adVorschau()) {
    toast('Ads only run on CrazyGames', 'cross');
    return;
  }
  const s = cg();
  if (!s || !adsAllowed() || adsDisabled) {
    toast('No ad available right now', 'cross');
    return;
  }
  kalAdLaeuft = true;
  renderKalender();
  statZaehle('kal.wb.klick');
  s.ad.requestAd('rewarded', {
    adStarted: cgAdPause,
    adFinished: () => {
      kalAdLaeuft = false;
      cgAdResume();
      const st = kalenderStand();
      if (tuerZustand(n, st) !== 'gestern') {
        renderKalender();
        return;
      }
      st.k.frei.push(n);
      kalenderTuerOeffnen(n);
      statZaehle('kal.wb.fertig');
    },
    adError: (err) => {
      kalAdLaeuft = false;
      cgAdResume();
      statZaehle('kal.wb.fehler');
      if (err && err.code === 'adsDisabledBasicLaunch') adsDisabled = true;
      toast('No ad available right now', 'cross');
      renderKalender();
    },
  });
}
const KAL_ART_NAME = { titel: 'TITLE', abzeichen: 'BADGE', farbe: 'TAG COLOR' };
function kalTuerInhalt(t) {
  if (t.splats) return '<span class="kal-splats"><i class="splat"></i><b class="pass-t">' + t.splats + '</b></span>';
  let bild = null;
  if (t.art === 'titel') bild = '<span class="kal-titel pass-t">' + t.wert + '</span>';
  else if (t.art === 'abzeichen') bild = abzeichenIco(t.wert);
  else if (t.art === 'farbe') bild = '<span class="kal-farbe" style="background:' + tagFarbeCss(t.wert) + '"></span>';
  const name = KAL_ART_NAME[t.art] || t.name.replace(/^[^:]+: /, '');
  return '<span class="kal-item' + (t.art === 'titel' ? ' kal-text' : '') + '">' + (bild || passVorschau(t)) + '</span><span class="kal-name pass-t">' + name + '</span>';
}
function kalenderTimerText(st) {
  if (st.phase === 'bald') {
    const s = kalStart();
    return s.tage > 1 ? 'OPENS IN ' + s.tage + ' DAYS' : 'OPENS TOMORROW';
  }
  if (st.phase === 'nach') return 'CALENDAR OVER';
  if (st.heute < KAL_TUEREN) return 'NEXT DOOR IN ' + kalenderRest().toUpperCase();
  return st.heute === KAL_TUEREN ? 'MERRY CHRISTMAS!' : 'LAST DAY';
}
function kalenderHinweis(st) {
  if (st.phase === 'bald') return '25 doors from December 1 to 25: exclusive skins, hats, titles, badges, poses, Santa and big Splat drops!';
  if (st.phase === 'nach') return 'Open the doors you unlocked before the season ends.';
  return 'One present a day: play a round to unwrap it. Missed yesterday? Watch an ad to open it.';
}
const KAL_NORMAL = Array.from({ length: KAL_TUEREN - 1 }, (_, i) => i + 1);
function kalMischen(liste, seed) {
  const a = liste.slice();
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}
function kalLayout() {
  const slots = [];
  const farben = ['rot', 'gruen', 'blau', 'gold', 'silber', 'lila'];
  const muster = ['streifen', 'punkte', 'uni', 'karo'];
  let k = 0;
  const s = 1.25;
  const sk = (x, y, w, h) => ({ x: Math.round(350 + (x - 350) * s), y: Math.round(470 - (470 - y) * s), w: Math.round(w * s), h: Math.round(h * s) });
  const box = (x, y, w, h) => {
    slots.push(Object.assign(sk(x, y, w, h), { form: 'paket ' + farben[(k * 5) % 6] + ' ' + muster[(k * 3) % 4], dreh: ((k * 53) % 7) - 3 }));
    k++;
  };
  for (const x of [103, 189, 431, 517]) box(x, 408, 80, 62);
  for (const x of [106, 192, 428, 514]) box(x, 342, 80, 62);
  for (let i = 0; i < 6; i++) box(119 + i * 78, 282, 72, 56);
  for (let i = 0; i < 5; i++) box(163 + i * 76, 224, 70, 54);
  for (let i = 0; i < 3; i++) box(245 + i * 72, 168, 66, 52);
  for (let i = 0; i < 2; i++) box(287 + i * 66, 116, 60, 48);
  const nummern = kalMischen(KAL_NORMAL, 9001);
  const plaetze = { [KAL_TUEREN]: Object.assign(sk(275, 342, 150, 128), { form: 'paket gold gross riesig' }) };
  slots.forEach((p, i) => { plaetze[nummern[i]] = p; });
  return { b: 700, h: 476, deko: '<i class="ks-boden"></i>', plaetze };
}
function kalHeuteZustand(st) {
  return st.phase === 'laeuft' && st.heute <= KAL_TUEREN ? tuerZustand(st.heute, st) : '';
}
function kalBlase(st, lay) {
  const z = kalHeuteZustand(st);
  if (z !== 'heute' && z !== 'bereit') return '';
  const pl = lay.plaetze[st.heute];
  const unten = pl.y < 90;
  const inhalt = z === 'heute'
    ? '<span class="kbl-text"><b class="pass-t">PLAY 1 ROUND</b><small>to unwrap this present</small></span><button class="kbl-play pass-t" id="kalPlay">PLAY</button>'
    : '<span class="kbl-text"><b class="pass-t">TAP TO UNWRAP!</b></span>';
  return '<div class="kal-blase ' + z + (unten ? ' unten' : '') + '" style="left:' + Math.round(pl.x + pl.w / 2) + 'px;top:' + (unten ? pl.y + pl.h + 12 : pl.y - 12) + 'px">' + inhalt + '</div>';
}
function renderKalender() {
  const st = kalenderStand();
  kalTag = st.heute;
  $('kalTimer').textContent = kalenderTimerText(st);
  $('kalHinweis').textContent = kalenderHinweis(st);
  const lay = kalLayout();
  $('kalCard').style.width = lay.b + 40 + 'px';
  const box = $('kalTueren');
  box.style.width = lay.b + 'px';
  box.style.height = lay.h + 'px';
  box.innerHTML = lay.deko;
  for (let n = 1; n <= KAL_TUEREN; n++) {
    const t = KALENDER_TUEREN[n - 1];
    const frisch = kalFrisch === n;
    const z = frisch ? 'bereit' : tuerZustand(n, st);
    const pl = lay.plaetze[n];
    const gross = n === KAL_TUEREN;
    const el = document.createElement('button');
    el.className = 'kal-tuer ' + z + ' ' + pl.form + (t.splats && !gross ? '' : ' besonders');
    el.style.left = pl.x + 'px';
    el.style.top = pl.y + 'px';
    el.style.width = pl.w + 'px';
    el.style.height = pl.h + 'px';
    if (pl.dreh) el.style.setProperty('--dreh', pl.dreh + 'deg');
    el.dataset.nr = n;
    let label = '';
    if (z === 'bereit') label = 'OPEN!';
    else if (z === 'heute') label = 'PLAY';
    else if (z === 'verpasst') label = 'MISSED';
    else if (z === 'gestern') label = kalAdLaeuft || !st.sicher ? '...' : '<i class="kal-ad"></i>AD';
    el.innerHTML = '<span class="kal-inhalt">' + (z === 'offen' || frisch ? kalTuerInhalt(t) : '') + '</span>'
      + '<span class="kal-fluegel"><i class="kal-schleife"></i><b class="kal-nr pass-t">' + n + '</b>' + (label ? '<span class="kal-label pass-t">' + label + '</span>' : '') + '</span>';
    box.appendChild(el);
    if (frisch) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        el.classList.remove('bereit');
        el.classList.add('offen', 'frisch');
        kalFunken(el);
      }));
    }
  }
  box.insertAdjacentHTML('beforeend', kalBlase(st, lay));
  if (st.phase === 'bald') {
    const s = kalStart();
    box.insertAdjacentHTML('beforeend', '<div class="kal-baldband"><b class="pass-t">OPENS DECEMBER 1</b><span class="pass-t">' + (s.tage > 1 ? s.tage + ' days to go' : 'Tomorrow!') + '</span></div>');
  }
  kalFrisch = 0;
}
function kalFunken(el) {
  const farben = ['#ffe14d', '#ffffff', '#ff5d8f', '#7dff5c', '#5cb8ff'];
  for (let i = 0; i < 14; i++) {
    const f = document.createElement('i');
    f.className = 'kal-funke';
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const w = 46 + Math.random() * 40;
    f.style.setProperty('--dx', (Math.cos(a) * w).toFixed(1) + 'px');
    f.style.setProperty('--dy', (Math.sin(a) * w).toFixed(1) + 'px');
    f.style.background = farben[i % farben.length];
    el.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }
}
let kalBtnStand = '';
function kalBtnNummer(st) {
  if (st.phase === 'bald') return 1;
  if (st.bereit.length) return st.bereit[0];
  return Math.max(1, Math.min(st.heute, KAL_TUEREN));
}
function kalStart() {
  const d = new Date(jetzt());
  const start = new Date(KALENDER_JAHR, 11, 1);
  return {
    ms: Math.max(0, start - d),
    tage: Math.round((start - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5),
  };
}
function kalBtnHtml(st, zeile) {
  const nr = kalBtnNummer(st);
  const badge = '<span class="pw-badge' + (st.bereit.length ? '' : ' hidden') + '" id="kalBadge">' + st.bereit.length + '</span>';
  const titel = '<span class="pw-titel">ADVENT CALENDAR</span>';
  const z = '<span class="kal-zeile" id="kalZeile">' + zeile + '</span>';
  const blatt = '<span class="kb-blatt"><i></i><small>DEC</small><b>' + nr + '</b></span>';
  if (st.phase === 'bald') {
    const ms = kalStart().ms;
    const zwei = (n) => (n < 10 ? '0' : '') + n;
    const zelle = (n, w) => '<span><b>' + zwei(n) + '</b><small>' + w + '</small></span>';
    return blatt + '<span class="pw-text">' + titel + '<span class="kb-uhr">' + zelle(Math.floor(ms / 864e5), 'DAYS') + zelle(Math.floor((ms % 864e5) / 36e5), 'HRS') + zelle(Math.floor((ms % 36e5) / 6e4), 'MIN') + '</span>' + z + '</span><span class="kb-ecke"><b>SOON</b></span>' + badge;
  }
  const offen = st.k.offen.length;
  return blatt + '<span class="pw-text">' + titel + '<span class="kb-balken"><i style="width:' + Math.round((offen / KAL_TUEREN) * 100) + '%"></i><b>' + offen + ' / ' + KAL_TUEREN + ' OPENED</b></span>' + z + '</span>' + badge;
}
function kalenderWidgetAktualisieren() {
  const st = kalenderStand();
  const sichtbar = st.phase !== 'aus';
  $('kalBtn').classList.toggle('hidden', !sichtbar);
  if (!sichtbar) return;
  let zeile;
  if (st.phase === 'bald') zeile = 'until the first door opens';
  else if (st.bereit.length) zeile = (st.bereit.length > 1 ? st.bereit.length + ' doors' : 'Door ' + st.bereit[0]) + ' ready to open!';
  else if (st.phase === 'nach') zeile = 'See you next year!';
  else if (st.heute <= KAL_TUEREN && tuerZustand(st.heute, st) === 'heute') zeile = 'Play a round to unlock door ' + st.heute;
  else if (st.heute > 1 && tuerZustand(st.heute - 1, st) === 'gestern' && st.sicher) zeile = 'Missed door ' + (st.heute - 1) + '? Open it with an ad';
  else if (st.heute < KAL_TUEREN) zeile = 'Next door in ' + kalenderRest();
  else zeile = 'Merry Christmas!';
  const btn = $('kalBtn');
  const html = kalBtnHtml(st, zeile);
  if (html !== kalBtnStand) {
    kalBtnStand = html;
    btn.innerHTML = html;
  }
  btn.className = 'pass-widget kal-widget' + (st.bereit.length ? ' kb-bereit' : st.phase === 'laeuft' && st.heute <= KAL_TUEREN && tuerZustand(st.heute, st) === 'heute' ? ' kb-heute' : '');
}
function zeitHolen() {
  if (zeitHolenLaeuft || new URLSearchParams(location.search).has('map')) return;
  zeitHolenLaeuft = true;
  serverZeit().then((t) => {
    zeitHolenLaeuft = false;
    if (t == null) return;
    const vorher = saison().nr;
    uhrStellen(t);
    if (phase === 'home' && titleGroup && character) {
      if (saison().nr !== vorher) updateHomeStats();
      if (titleWinter !== winter()) buildTitleScene();
    }
    kalenderWidgetAktualisieren();
    if (kalOffen) renderKalender();
  });
}
function openKalender() {
  sClick();
  kalOffen = true;
  renderKalender();
  releaseLook();
  cgGameplayStop();
  show('kalCard');
  if (!uhrGeprueft) zeitHolen();
}
function closeKalender() {
  sClick();
  kalOffen = false;
  show(null);
  if (phase !== 'home') requestLook();
  if (gameplayRunning()) cgGameplayStart();
  kalenderWidgetAktualisieren();
}
function kalenderKlick(e) {
  const el = e.target.closest('.kal-tuer');
  if (!el) return;
  const n = +el.dataset.nr;
  const st = kalenderStand();
  const z = tuerZustand(n, st);
  if (z === 'bereit') kalenderTuerOeffnen(n);
  else if (z === 'gestern') {
    if (st.sicher) kalenderWerbung(n);
  } else if (z === 'heute') {
    sClick();
    toast('Play one round today to unlock door ' + n, 'star', 2000);
  } else if (z === 'zu') {
    sClick();
    toast(st.phase === 'bald' ? 'The calendar opens on December 1' : 'Door ' + n + ' opens on December ' + n, 'star', 1800);
  } else if (z === 'verpasst') {
    sClick();
    toast('This door was missed', 'cross', 1500);
  }
}
setInterval(() => {
  if (phase === 'home') kalenderWidgetAktualisieren();
  if (!kalOffen) return;
  const st = kalenderStand();
  if (st.heute !== kalTag) renderKalender();
  else $('kalTimer').textContent = kalenderTimerText(st);
}, 30000);

function passAbholen(nr) {
  const s = passStand();
  if (nr > s.stufe || !saisonAbholbar()) return;
  if (!gsave.passGeholt) gsave.passGeholt = [];
  if (gsave.passGeholt.indexOf(nr) >= 0) return;
  gsave.passGeholt.push(nr);
  passGewaehren(passStufen()[nr - 1]);
  saveGame();
  sClick();
  toast(passStufen()[nr - 1].name + ' unlocked!', 'chameleon');
  renderPass();
  passWidgetAktualisieren();
}

const QUEST_POOL = [
  { id: 'rounds2', art: 'rounds', name: 'Play 2 Rounds', ziel: 2, punkte: 100 },
  { id: 'stamps20', art: 'stamps', name: 'Paint 20 strokes', ziel: 20, punkte: 100 },
  { id: 'fill2', art: 'fill', name: 'Use Fill 2 times', ziel: 2, punkte: 100 },
  { id: 'poses3', art: 'posesRound', name: 'Strike 3 poses in one round', ziel: 3, punkte: 100 },
  { id: 'climb3', art: 'climb', name: 'Climb 3 walls', ziel: 3, punkte: 100 },
  { id: 'bounce5', art: 'bounce', name: 'Bounce 5 times on a trampoline', ziel: 5, punkte: 100 },
  { id: 'surviveRound60', art: 'surviveRound', name: 'Survive 60s in one round', ziel: 60, punkte: 100 },
  { id: 'playtime300', art: 'playtime', name: 'Play 5 minutes', ziel: 300, punkte: 100 },
  { id: 'colors3', art: 'colorsRound', name: 'Use 3 colors in one round', ziel: 3, punkte: 100 },
  { id: 'rounds3', art: 'rounds', name: 'Play 3 Rounds', ziel: 3, punkte: 200 },
  { id: 'win1', art: 'win', name: 'Win 1 Round', ziel: 1, punkte: 200 },
  { id: 'survive200', art: 'survive', name: 'Survive 200s as a Hider', ziel: 200, punkte: 200 },
  { id: 'full1', art: 'fullRound', name: 'Survive a full round', ziel: 1, punkte: 200 },
  { id: 'colors4', art: 'colorsRound', name: 'Use 4 colors in one round', ziel: 4, punkte: 200 },
  { id: 'stamps60', art: 'stamps', name: 'Paint 60 strokes', ziel: 60, punkte: 200 },
  { id: 'climb8', art: 'climb', name: 'Climb 8 walls', ziel: 8, punkte: 200 },
  { id: 'playtime600', art: 'playtime', name: 'Play 10 minutes', ziel: 600, punkte: 200 },
  { id: 'poses5', art: 'posesRound', name: 'Strike 5 poses in one round', ziel: 5, punkte: 200 },
  { id: 'rounds5', art: 'rounds', name: 'Play 5 Rounds', ziel: 5, punkte: 300 },
  { id: 'win2', art: 'win', name: 'Win 2 Rounds', ziel: 2, punkte: 300 },
  { id: 'survive300', art: 'survive', name: 'Survive 300s as a Hider', ziel: 300, punkte: 300 },
  { id: 'full2', art: 'fullRound', name: 'Survive 2 full rounds', ziel: 2, punkte: 300 },
  { id: 'surviveRound110', art: 'surviveRound', name: 'Survive 110s in one round', ziel: 110, punkte: 300 },
  { id: 'colors6', art: 'colorsRound', name: 'Use 6 colors in one round', ziel: 6, punkte: 300 },
  { id: 'playtime900', art: 'playtime', name: 'Play 15 minutes', ziel: 900, punkte: 300 },
  { id: 'stamps120', art: 'stamps', name: 'Paint 120 strokes', ziel: 120, punkte: 300 },
];
function questZufall(seed) {
  let z = seed | 0;
  return () => {
    z = (z + 0x6d2b79f5) | 0;
    let t = Math.imul(z ^ (z >>> 15), 1 | z);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function questSatzFuer(tag) {
  const r = questZufall(tag * 7919 + 13);
  const satz = [];
  const arten = [];
  for (const p of [100, 200, 300]) {
    const k = QUEST_POOL.filter((q) => q.punkte === p);
    let q = k[Math.floor(r() * k.length)];
    for (let i = 0; i < 6 && arten.indexOf(q.art) >= 0; i++) q = k[Math.floor(r() * k.length)];
    satz.push(q.id);
    arten.push(q.art);
  }
  return satz;
}
function aktiveQuests() {
  const st = questStand();
  return st.questSatz.map((id) => QUEST_POOL.find((q) => q.id === id)).filter(Boolean);
}
function questTag() {
  const d = new Date(jetzt());
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
function questStand() {
  if (gsave.questTag !== questTag()) {
    gsave.questTag = questTag();
    gsave.questFort = {};
    gsave.questFertig = [];
    gsave.questSatz = questSatzFuer(gsave.questTag);
  }
  if (!gsave.questFort) gsave.questFort = {};
  if (!gsave.questFertig) gsave.questFertig = [];
  if (!gsave.questSatz || gsave.questSatz.length !== 3) gsave.questSatz = questSatzFuer(gsave.questTag);
  return gsave;
}
function questEvent(art, wert, maxModus) {
  const st = questStand();
  for (const q of aktiveQuests()) {
    if (q.art !== art || st.questFertig.indexOf(q.id) >= 0) continue;
    const alt = st.questFort[q.id] || 0;
    const neu = Math.min(q.ziel, maxModus ? Math.max(alt, wert) : alt + wert);
    if (neu === alt) continue;
    st.questFort[q.id] = neu;
    if (neu < q.ziel) continue;
    st.questFertig.push(q.id);
    splatsGutschreiben(q.punkte);
    saveGame();
    toast('Quest complete: ' + q.name + '  +' + q.punkte + ' Splats', 'chameleon');
    renderQuests();
  }
}
function questResetText() {
  const d = new Date(jetzt());
  let ms = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d;
  const h = Math.floor(ms / 36e5);
  ms -= h * 36e5;
  const m = Math.floor(ms / 6e4);
  ms -= m * 6e4;
  return 'Reset in: ' + h + 'h ' + m + 'm ' + Math.floor(ms / 1000) + 's';
}
function questFeiern() {
  if (phase !== 'home' || $('homeScreen').classList.contains('hidden')) return;
  const st = questStand();
  if (gsave.questGefeiertTag !== st.questTag || !gsave.questGefeiert) {
    gsave.questGefeiert = [];
    gsave.questGefeiertTag = st.questTag;
  }
  const neu = st.questFertig.filter((id) => gsave.questGefeiert.indexOf(id) < 0);
  if (!neu.length) return;
  neu.forEach((id, k) => {
    gsave.questGefeiert.push(id);
    const i = aktiveQuests().findIndex((q) => q.id === id);
    const row = $('quest' + i);
    if (!row) return;
    setTimeout(() => {
      row.classList.remove('feier');
      void row.offsetWidth;
      row.classList.add('feier');
      splatFlug(row.querySelector('.q-reward'), $('passBtn'));
    }, 400 + k * 700);
  });
  saveGame();
}
function splatFlug(von, nach) {
  if (!von || !nach) return;
  const a = von.getBoundingClientRect();
  const b = nach.getBoundingClientRect();
  const el = document.createElement('i');
  el.className = 'splat splat-flug';
  el.style.left = a.left + a.width / 2 + 'px';
  el.style.top = a.top + a.height / 2 + 'px';
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.transform = 'translate(' + (b.left + b.width / 2 - a.left - a.width / 2) + 'px, ' + (b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(0.5)';
    el.style.opacity = '0';
  });
  setTimeout(() => el.remove(), 1400);
}
function renderQuests() {
  const st = questStand();
  $('questPanel').classList.toggle('saisonEnde', !saisonAktiv());
  const liste = aktiveQuests();
  for (let i = 0; i < liste.length; i++) {
    const q = liste[i];
    const row = $('quest' + i);
    if (!row) continue;
    const wert = Math.floor(Math.min(q.ziel, st.questFort[q.id] || 0));
    const fertig = st.questFertig.indexOf(q.id) >= 0;
    row.classList.toggle('fertig', fertig);
    row.querySelector('.q-name').textContent = q.name;
    row.querySelector('.q-reward').textContent = String(q.punkte);
    row.querySelector('.q-fill').style.width = Math.round((100 * wert) / q.ziel) + '%';
    row.querySelector('.q-bar b').textContent = fertig ? 'DONE' : wert + '/' + q.ziel;
  }
  $('questReset').textContent = questResetText();
  if (phase === 'home') setTimeout(questFeiern, 150);
}

function openInventory() {
  sClick();
  invOffen = true;
  invWahl.poses = poseSlots()[0] || 0;
  invWahl.weapons = aktiverSkin().id;
  invWahl.chars = gsave.charakter || 'classic';
  invWahl.hut = gsave.hut && passFrei('hut', gsave.hut) ? gsave.hut : null;
  invWahl.hutProbe = false;
  if (phase === 'home') menuKamera();
  renderInventory();
  releaseLook();
  cgGameplayStop();
  show('invCard');
  invLayout();
  invVorschau();
}

function closeInventory() {
  sClick();
  show(null);
  if (phase !== 'home') requestLook();
  if (gameplayRunning()) cgGameplayStart();
}

function toggleEmoteWheel(on) {
  if (phase !== 'paint' && phase !== 'seekWatch' && phase !== 'lobby' && on) return;
  if (on !== false && (seekerWaiting() || freecam)) return;
  wheelOpen = on === undefined ? !wheelOpen : on;
  const wheel = document.getElementById('emoteWheel');
  wheel.classList.toggle('hidden', !wheelOpen);
  if (wheelOpen) {
    releaseLook();
    buildEmoteWheel();
    radPlatz();
    const aktiv = poseSlots();
    wheel.querySelectorAll('.ew-seg').forEach((el, i) =>
      el.classList.toggle('current', aktiv[i] === currentPose)
    );
  } else {
    requestLook();
  }
}

let freecam = false;
function toggleFreecam() {
  if (phase !== 'paint' && phase !== 'seekWatch') return;
  if (!playerActor || playerActor.found) return;
  if (seek && seek.spectate) return;
  freecam = !freecam;
  $('hkQ').classList.toggle('active', freecam);
  if (freecam) {
    if (paintMode) togglePaintMode(false);
    toggleEmoteWheel(false);
    setPosLock(false, true);
    if (!look.on) {
      look.yaw = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
      look.pitch = 0.15;
    }
    controls.enabled = false;
    camera.position.y = Math.max(camera.position.y, 1.2);
    toast(IS_TOUCH ? 'Freecam — tap the camera button to return' : 'Freecam — [' + keyLabel('KeyQ', 'Q') + '] to return', 'freecam');
  } else {
    const p = character.root.position;
    controls.target.set(p.x, p.y + CHAR_EYE, p.z);
    if (!look.on) camera.position.set(p.x, p.y + 1.7, p.z + 4.05);
    controls.enabled = !look.on;
    toast('Back to your body', 'chameleon');
  }
}

function keyOf(e) {
  const c = e.code || '';
  if (c.startsWith('Key')) return c.slice(3).toLowerCase();
  if (c.startsWith('Digit')) return c.slice(5);
  if (c.startsWith('Arrow')) return c.toLowerCase();
  if (c === 'Space') return ' ';
  if (c === 'Tab') return 'tab';
  return (e.key || '').toLowerCase();
}
const keyLabels = {};
function keyLabel(code, fallback) {
  return keyLabels[code] || fallback;
}
if (navigator.keyboard && typeof navigator.keyboard.getLayoutMap === 'function') {
  navigator.keyboard.getLayoutMap().then((map) => {
    for (const [code, id] of [['KeyQ', 'hkQ'], ['KeyV', 'hkV'], ['KeyE', 'hkE'], ['KeyF', 'hkF'], ['KeyO', 'hkO']]) {
      const c = map.get(code);
      if (!c || !/^[a-z]$/i.test(c)) continue;
      keyLabels[code] = c.toUpperCase();
      const el = document.querySelector('#' + id + ' .key');
      if (el) el.textContent = keyLabels[code];
    }
  }).catch(() => {});
}

window.addEventListener('keydown', (e) => {
  const k = keyOf(e);
  keys[k] = true;
  if (k === ' ') {
    e.preventDefault();
    doJump();
  }
  if (k === 'tab') e.preventDefault();
  if (k === 'e' && (phase === 'paint' || phase === 'seekWatch' || phase === 'lobby')) togglePaintMode();
  if (k === 'v' && (phase === 'paint' || phase === 'seekWatch' || phase === 'lobby')) toggleEmoteWheel();
  if (k === 'q' && (phase === 'paint' || phase === 'seekWatch')) toggleFreecam();
  if (k === 'f' && (phase === 'paint' || phase === 'seekWatch' || phase === 'lobby')) setPosLock();
  if (k === 'o') toggleSettings();
});
window.addEventListener('keyup', (e) => { keys[keyOf(e)] = false; });

document.getElementById('hkE').addEventListener('click', () => togglePaintMode());
document.getElementById('hkV').addEventListener('click', () => toggleEmoteWheel());
document.getElementById('hkQ').addEventListener('click', toggleFreecam);
document.getElementById('hkF').addEventListener('click', () => setPosLock());

initCharacter();
ladeMarken.figur = performance.now();
buildEmoteWheel();
ladeMarken.posen = performance.now();
setColor(currentColor);

let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}
function blip(freq, dur, type, vol, slide) {
  if (adActive || cgMuted) return;
  const c = audio(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.08, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g); g.connect(c.destination);
  o.start(); o.stop(c.currentTime + dur + 0.02);
}
const sClick = () => blip(600, 0.06, 'triangle', 0.08, 150);
const sJoin = () => { blip(520, 0.07, 'triangle', 0.08); setTimeout(() => blip(780, 0.09, 'triangle', 0.08), 60); };
const sCount = () => blip(700, 0.08, 'square', 0.07);
const sGo = () => blip(1000, 0.18, 'square', 0.08);
const sFoundBot = () => blip(300, 0.25, 'sawtooth', 0.1, -120);
const sCaught = () => { blip(220, 0.3, 'sawtooth', 0.12, -80); setTimeout(() => blip(150, 0.5, 'sawtooth', 0.12, -50), 250); };
const sSurvive = () => { blip(523, 0.1, 'triangle', 0.1); setTimeout(() => blip(659, 0.1, 'triangle', 0.1), 90); setTimeout(() => blip(784, 0.2, 'triangle', 0.11), 180); };
const sMiss = () => blip(180, 0.12, 'square', 0.08, -60);
const sTag = () => { blip(880, 0.08, 'square', 0.09); setTimeout(() => blip(1320, 0.12, 'square', 0.09), 70); };
const sGlocke = () => [1319, 1568, 2093, 2637].forEach((f, i) => setTimeout(() => { blip(f, 0.5, 'sine', 0.07); blip(f * 2.76, 0.25, 'sine', 0.018); }, i * 80));

function sSchnee(c) {
  const dur = 0.2;
  const buf = c.createBuffer(1, (c.sampleRate * dur) | 0, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.2);
  const src = c.createBufferSource();
  src.buffer = buf;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1800, c.currentTime);
  lp.frequency.exponentialRampToValueAtTime(260, c.currentTime + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.7, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.02, c.currentTime + dur);
  src.connect(lp);
  lp.connect(g);
  g.connect(c.destination);
  src.start();
  const o = c.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(55, c.currentTime + 0.12);
  const og = c.createGain();
  og.gain.setValueAtTime(0.35, c.currentTime);
  og.gain.exponentialRampToValueAtTime(0.01, c.currentTime + 0.14);
  o.connect(og);
  og.connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.15);
}

function sShoot() {
  if (adActive || cgMuted) return;
  const c = audio();
  if (!c) return;
  if (winter()) {
    sSchnee(c);
    return;
  }
  const dur = 0.24;
  const buf = c.createBuffer(1, (c.sampleRate * dur) | 0, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.5);
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2600, c.currentTime);
  bp.frequency.exponentialRampToValueAtTime(800, c.currentTime + dur);
  bp.Q.value = 1.1;
  const g = c.createGain();
  g.gain.setValueAtTime(0.55, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.02, c.currentTime + dur);
  src.connect(bp);
  bp.connect(g);
  g.connect(c.destination);
  src.start();
}

let stepBuf = null;
let stepLoading = false;
let stepT = 0;
async function loadStepSound() {
  if (stepBuf || stepLoading || !audio()) return;
  stepLoading = true;
  try {
    const b = await (await fetch('./assets/step_sound.mp3')).arrayBuffer();
    stepBuf = await actx.decodeAudioData(b);
  } catch (e) {}
  stepLoading = false;
}
function playStep() {
  if (adActive || cgMuted || !actx || !stepBuf) return;
  const src = actx.createBufferSource();
  src.buffer = stepBuf;
  src.playbackRate.value = 0.9 + Math.random() * 0.2;
  const g = actx.createGain();
  g.gain.value = 0.3;
  src.connect(g);
  g.connect(actx.destination);
  src.start();
}

let cgReady = false;
let cgUser = null;
let cgEnv = null;
let cgMuted = false;
let adActive = false;
let adsDisabled = false;

function adsAllowed() {
  return cgReady && cgEnv !== 'local' && cgEnv !== 'disabled';
}

function cg() {
  if (cgEnv === 'disabled') return null;
  return (window.CrazyGames && window.CrazyGames.SDK) ? window.CrazyGames.SDK : null;
}
function cgSafe(fn) { const s = cg(); if (s && cgReady) { try { fn(s); } catch (e) {} } }
function cgGameplayStart() { cgSafe((s) => s.game.gameplayStart()); }
function cgGameplayStop() { cgSafe((s) => s.game.gameplayStop()); }
function cgHappy() { cgSafe((s) => s.game.happytime()); }

function netName() {
  return (cgUser && cgUser.username) ? String(cgUser.username).slice(0, 20) : gsave.uname;
}

function freshSave() {
  return { xp: 0, matches: 0, survived: 0, tags: 0, sens: 1, slots: null, coins: 0, own: [], gun: null, tpSeeker: 0, passPunkte: 0, passGeholt: [], questTag: 0, questFort: {}, questFertig: [] };
}

function saveScore(s) {
  return (s && ((s.xp || 0) + (s.matches || 0))) || 0;
}

function mergeList(a, b) {
  const out = Array.isArray(a) ? a.slice() : [];
  if (Array.isArray(b)) for (const v of b) if (out.indexOf(v) < 0) out.push(v);
  return out;
}

function mergeSave(local, cloud) {
  const base = saveScore(cloud) >= saveScore(local) ? cloud : local;
  const out = Object.assign(freshSave(), base);
  out.own = mergeList(local.own, cloud.own);
  out.passItems = mergeList(local.passItems, cloud.passItems);
  out.coins = Math.max(local.coins || 0, cloud.coins || 0);
  out.sid = cloud.sid || local.sid;
  const tage = [cloud.erstTag, local.erstTag].filter((t) => typeof t === 'string' && t).sort();
  if (tage.length) out.erstTag = tage[0];
  if (!out.uname) out.uname = randUser();
  return out;
}
function cloudPersist() {
  cgSafe((s) => {
    if (s.data && typeof s.data.setItem === 'function') s.data.setItem(GKEY, JSON.stringify(gsave));
  });
}
function cloudLoad() {
  const s = cg();
  if (!s || !cgReady || !s.data || typeof s.data.getItem !== 'function') return;
  try {
    const raw = s.data.getItem(GKEY);
    if (!raw) {
      cloudPersist();
      return;
    }
    const cloud = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!cloud || typeof cloud !== 'object') return;
    gsave = mergeSave(gsave, cloud);
    refreshSensUI();
    buildEmoteWheel();
    updateHomeStats();
    cloudPersist();
  } catch (e) {}
}

let freshChecked = false;

function checkFreshPlayer() {
  if (freshChecked) return;
  freshChecked = true;
  if (!gsave.matches && phase === 'home' && $('overlay').classList.contains('hidden')) findMatch();
}

let netRoomId = null;
let lastRoomId = null;
let lastJoinable = null;
let lastRoomSent = null;
let pendingRoom = null;
let netHumans = 0;

const ROOM_MAX = 5;

function roomJoinable() {
  return phase === 'lobby' && netHumans < ROOM_MAX;
}

function refreshInviteBtn() {
  const el = $('inviteBtn');
  if (el) el.classList.toggle('hidden', !net.online || netRoomId == null || !cgReady || !roomJoinable());
}

function cgRoomUpdate() {
  if (!net.online || netRoomId == null) return;
  const joinable = roomJoinable();
  refreshInviteBtn();
  const s = cg();
  if (!s || !cgReady) return;
  if (joinable === lastJoinable && netRoomId === lastRoomSent) return;
  lastJoinable = joinable;
  lastRoomSent = netRoomId;
  try {
    const res = s.game.updateRoom({ roomId: String(netRoomId), isJoinable: joinable, inviteParams: { room: String(netRoomId) } });
    if (res && typeof res.catch === 'function') res.catch(() => {});
  } catch (e) {}
  try {
    if (joinable) s.game.showInviteButton({ room: String(netRoomId) });
    else s.game.hideInviteButton();
  } catch (e) {}
}

function cgRoomLeft() {
  lastJoinable = null;
  lastRoomSent = null;
  netRoomId = null;
  netHumans = 0;
  cgSafe((s) => {
    s.game.leftRoom();
    s.game.hideInviteButton();
  });
}

function doInvite() {
  const s = cg();
  if (!s || !cgReady || netRoomId == null) return;
  let link;
  try { link = s.game.inviteLink({ room: String(netRoomId) }); } catch (e) { return; }
  if (!link) return;
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).catch(() => {});
  sClick();
  toast('Invite link copied!', 'invite');
}

function joinViaInvite(room) {
  if (room == null || isNaN(room)) return;
  pendingRoom = room;
  netDisconnect();
  clearPuppets();
  netRound = null;
  cgRoomLeft();
  findMatch();
}

function cgAdPause() {
  adActive = true;
  if (actx) actx.suspend();
  cgGameplayStop();
}
function cgAdResume() {
  adActive = false;
  if (actx) actx.resume();
  if (gameplayRunning()) cgGameplayStart();
}

function updateCgProfile() {
  const box = $('cgProfile');
  const img = $('cgAvatar');
  const pic = cgUser && cgUser.profilePictureUrl;
  $('cgUsername').textContent = netName();
  if (pic) {
    img.src = pic;
    img.classList.remove('hidden');
  } else {
    img.classList.add('hidden');
  }
  box.classList.remove('hidden');
}

let lobbyAdOn = false;
let lobbyAdIv = 0;

function lobbyAdWanted() {
  if (window.innerWidth < 900 || window.innerHeight < 420) return false;
  if (phase === 'home') return true;
  if (phase === 'lobby' || phase === 'role') return true;
  if (phase === 'paint' && youAreSeeker) return true;
  return false;
}

function lobbyAdOff() {
  document.documentElement.classList.remove('hasad');
  $('lobbyAd').classList.add('hidden');
  lobbyPlatz();
  fitCards();
}

async function lobbyAdRequest() {
  const s = cg();
  if (!lobbyAdMoeglich()) {
    lobbyAdOff();
    return;
  }
  document.documentElement.classList.add('hasad');
  $('lobbyAd').classList.remove('hidden');
  lobbyPlatz();
  fitCards();
  try {
    await s.banner.requestBanner({ id: 'lobbyAd', width: 320, height: 50 });
    if (!lobbyAdWanted()) lobbyAdOff();
  } catch (e) {
    lobbyAdOff();
  }
}

function lobbyAdMoeglich() {
  const s = cg();
  try {
    return !!(s && cgReady && adsAllowed() && s.banner);
  } catch (e) {
    return false;
  }
}

function syncLobbyAd() {
  const want = lobbyAdWanted() && lobbyAdMoeglich();
  if (want === lobbyAdOn) return;
  lobbyAdOn = want;
  clearInterval(lobbyAdIv);
  if (want) {
    lobbyAdRequest();
    lobbyAdIv = setInterval(() => {
      if (lobbyAdWanted()) lobbyAdRequest();
    }, 40000);
  } else {
    lobbyAdOff();
    cgSafe((s) => { if (s.banner) s.banner.clearBanner('lobbyAd'); });
  }
}

function showInterstitial(onDone) {
  const done = onDone || (() => {});
  const s = cg();
  if (s && !adsDisabled && adsAllowed()) {
    s.ad.requestAd('midgame', {
      adStarted: cgAdPause,
      adFinished: () => { cgAdResume(); done(); },
      adError: (err) => {
        cgAdResume();
        if (err && err.code === 'adsDisabledBasicLaunch') adsDisabled = true;
        done();
      },
    });
  } else {
    done();
  }
}

(async () => {
  const s = cg();
  if (!s) return;
  try {
    await s.init();
    try { cgEnv = s.environment; } catch (e) {}
    cgReady = true;
    cgRoomUpdate();
    cgSafe((x) => x.game.loadingStart());
    cgSafe((x) => x.game.loadingStop());
    try { cgUser = await s.user.getUser(); } catch (e) {}
    updateCgProfile();
    cloudLoad();
    try {
      let invRoom = null;
      try {
        const rp = s.game.getInviteParam('room');
        if (rp != null && rp !== '' && isFinite(Number(rp))) invRoom = Number(rp);
      } catch (e) {}
      if (phase === 'home' && invRoom != null) {
        freshChecked = true;
        inviteParamUsed = true;
        joinViaInvite(invRoom);
      } else if (phase === 'home' && s.game.isInstantMultiplayer) {
        freshChecked = true;
        wantPrivate = true;
        findMatch();
      }
    } catch (e) {}
    checkFreshPlayer();
    try {
      s.user.addAuthListener((u) => {
        cgUser = u;
        updateCgProfile();
        cloudLoad();
      });
    } catch (e) {}
    try {
      s.game.addSettingsChangeListener((settings) => {
        if (settings && typeof settings.muteAudio === 'boolean') cgMuted = settings.muteAudio;
      });
    } catch (e) {}
    try {
      s.game.addJoinRoomListener((info) => {
        const raw = info && (info.room != null ? info.room : info.roomId);
        if (raw != null) joinViaInvite(Number(raw));
      });
    } catch (e) {}
  } catch (e) {
    console.log('[PTH] CrazyGames SDK init failed:', e);
  }
})();

const GUN_FIT = { len: 0.62, pos: [0.02, -0.05, 0.12], rotY: 0, scaleMul: 1 };
let gunProto = null;
let gunLaedt = false;
function gunLaden() {
  if (gunProto || gunLaedt) return;
  gunLaedt = true;
  import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().load('./models/water_gun.glb', (g) => {
  const s = g.scene;
  const bb = new THREE.Box3().setFromObject(s);
  const size = bb.getSize(new THREE.Vector3());

  if (size.x >= size.y && size.x >= size.z) s.rotation.y = -Math.PI / 2;
  else if (size.y > size.z) s.rotation.x = Math.PI / 2;
  const wrap = new THREE.Group();
  wrap.add(s);
  const bb2 = new THREE.Box3().setFromObject(wrap);
  const size2 = bb2.getSize(new THREE.Vector3());
  s.scale.multiplyScalar(GUN_FIT.len / (size2.z || 1));
  bb2.setFromObject(wrap);
  const c = bb2.getCenter(new THREE.Vector3());
  s.position.sub(c);
  gunProto = wrap;
  renderSkinAnsichten();
}, undefined, (err) => console.warn('[gun] load failed:', err)), (err) => console.warn('[gun] load failed:', err));
}

const KANONE_FIT = { pos: [0.02, -0.05, 0.12], rotY: 0, scaleMul: 0.85 };
let kanonenProto = null;
function waffenProto() {
  if (!winter()) {
    gunLaden();
    return gunProto;
  }
  if (!kanonenProto) kanonenProto = baueSchneekanone();
  return kanonenProto;
}

function attachGun(char, skin) {
  const proto = waffenProto();
  if (!proto || !char.bones.handR) return null;
  const g = proto.clone(true);
  if (skin) faerbeMit(g, skin);
  const fit = proto === gunProto ? GUN_FIT : KANONE_FIT;
  g.position.set(fit.pos[0], fit.pos[1], fit.pos[2]);
  g.rotation.y = fit.rotY;
  g.scale.setScalar(fit.scaleMul);
  char.bones.handR.add(g);
  return g;
}
function detachGun(g) {
  if (g && g.parent) g.parent.remove(g);
}

const GUN_FIT_FP = { pos: [0.26, -0.2, -0.5], rotY: Math.PI, scale: 0.55 };
const KANONE_FIT_FP = { pos: [0.31, -0.18, -0.62], rotY: Math.PI, scale: 0.38 };
function attachGunFP() {
  const proto = waffenProto();
  if (!proto) return null;
  const g = proto.clone(true);
  faerbeWaffe(g);
  const fit = proto === gunProto ? GUN_FIT_FP : KANONE_FIT_FP;
  g.position.set(fit.pos[0], fit.pos[1], fit.pos[2]);
  g.rotation.y = fit.rotY;
  g.scale.setScalar(fit.scale);
  camera.add(g);
  return g;
}

const SEEKER_BODY = '#23232c';
const SEEKER_TP_SIDE = 0.4;
const UMRANDUNG_PX = 3;
const UMRANDUNG_AUSSEN = '#e0352f';
const UMRANDUNG_INNEN = '#17171d';
const UMRANDUNG_VERT = `
  #include <common>
  #include <skinning_pars_vertex>
  uniform float uK;
  uniform float uPx;
  void main() {
    #include <skinbase_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
    vec3 n = normalize(normalMatrix * objectNormal);
    mv.xyz += n * (-mv.z) * uK * uPx;
    gl_Position = projectionMatrix * mv;
  }
`;
const UMRANDUNG_FRAG = `
  uniform vec3 uColor;
  void main() {
    gl_FragColor = vec4(uColor, 1.0);
    #include <colorspace_fragment>
  }
`;
const umrandungen = [];
function umrandungK() {
  const h = renderer.domElement.clientHeight || renderer.domElement.height || 1;
  return 2 * Math.tan(camera.fov * Math.PI / 360) / h;
}
function umrandungMaterial(hex, px) {
  return new THREE.ShaderMaterial({
    vertexShader: UMRANDUNG_VERT,
    fragmentShader: UMRANDUNG_FRAG,
    uniforms: { uColor: { value: new THREE.Color(hex) }, uK: { value: umrandungK() }, uPx: { value: px } },
    side: THREE.BackSide,
    depthTest: true,
    depthWrite: true,
  });
}
function umrandungAn(actor) {
  if (actor.umrandung || !actor.mesh || !actor.mesh.skeleton) return;
  const mesh = actor.mesh;
  const teile = [];
  for (const [hex, px] of [[UMRANDUNG_INNEN, UMRANDUNG_PX * 0.45], [UMRANDUNG_AUSSEN, UMRANDUNG_PX]]) {
    const h = new THREE.SkinnedMesh(mesh.geometry, umrandungMaterial(hex, px));
    h.bind(mesh.skeleton, mesh.bindMatrix);
    h.frustumCulled = false;
    mesh.add(h);
    teile.push(h);
    umrandungen.push(h);
  }
  actor.umrandung = teile;
}
function umrandungAus(actor) {
  if (!actor || !actor.umrandung) return;
  for (const h of actor.umrandung) {
    if (h.parent) h.parent.remove(h);
    h.material.dispose();
    const i = umrandungen.indexOf(h);
    if (i >= 0) umrandungen.splice(i, 1);
  }
  actor.umrandung = null;
}
function umrandungenAnpassen() {
  const k = umrandungK();
  for (const h of umrandungen) h.material.uniforms.uK.value = k;
}
function applySeekerView() {
  detachGun(playerGun);
  playerGun = null;
  camIchSicht = false;
  if (gsave.tpSeeker) {
    character.root.visible = true;
    playerGun = attachGun(character, aktiverSkin());
    if (look.dist < 1.8) look.dist = 3.0;
    if (look.pitch < -0.45) look.pitch = -0.45;
    if (look.pitch > 1.25) look.pitch = 1.25;
  } else {
    character.root.visible = false;
    playerGun = attachGunFP();
  }
}

const _muzzle = new THREE.Vector3();
function muzzleOf(char) {
  if (char.bones.handR) char.bones.handR.getWorldPosition(_muzzle);
  else char.root.getWorldPosition(_muzzle);
  _muzzle.x += Math.sin(char.root.rotation.y) * 0.2;
  _muzzle.z += Math.cos(char.root.rotation.y) * 0.2;
  return _muzzle;
}

let jets = [];
function waterJet(from, to) {
  const STREAM = 26, SPLASH = 10, N = STREAM + SPLASH;
  const dir = _va.copy(to).sub(from);
  const len = Math.max(dir.length(), 0.001);
  dir.divideScalar(len);
  const pos = new Float32Array(N * 3);
  const vel = [];
  for (let i = 0; i < STREAM; i++) {
    const t = (i / STREAM) * len;
    pos[i * 3] = from.x + dir.x * t + (Math.random() - 0.5) * 0.05;
    pos[i * 3 + 1] = from.y + dir.y * t + (Math.random() - 0.5) * 0.05;
    pos[i * 3 + 2] = from.z + dir.z * t + (Math.random() - 0.5) * 0.05;
    vel.push(new THREE.Vector3(dir.x * (4.5 + Math.random() * 2), dir.y * 4.5 + 0.4, dir.z * (4.5 + Math.random() * 2)));
  }
  for (let i = STREAM; i < N; i++) {
    pos[i * 3] = to.x;
    pos[i * 3 + 1] = to.y;
    pos[i * 3 + 2] = to.z;
    const a = Math.random() * Math.PI * 2;
    vel.push(new THREE.Vector3(Math.cos(a) * (1 + Math.random()), 1.4 + Math.random() * 1.2, Math.sin(a) * (1 + Math.random())));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x55baff, size: 0.075, transparent: true, opacity: 0.95, depthWrite: false }));
  scene.add(m);
  jets.push({ m, vel, t: 0.35 });
}

function schuss(from, to) {
  if (winter()) schneeball(from, to);
  else waterJet(from, to);
}

const schneeBaelle = [];
let schneeKugelGeo = null;
let schneeKugelMat = null;
let flockenTex = null;
function flockenTextur() {
  if (flockenTex) return flockenTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.95)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
  flockenTex = new THREE.CanvasTexture(cv);
  flockenTex.colorSpace = THREE.SRGBColorSpace;
  return flockenTex;
}
function schneeKugelBereit() {
  if (schneeKugelGeo) return;
  schneeKugelGeo = new THREE.SphereGeometry(0.09, 12, 9);
  schneeKugelMat = new THREE.MeshStandardMaterial({ color: 0xf2f8fa, roughness: 0.8, emissive: 0xb4c8d2, emissiveIntensity: 0.45 });
}
function schneeball(from, to) {
  schneeKugelBereit();
  const kugel = new THREE.Mesh(schneeKugelGeo, schneeKugelMat);
  kugel.position.copy(from);
  scene.add(kugel);
  const weg = from.distanceTo(to);
  schneeBaelle.push({ kugel, von: from.clone(), zu: to.clone(), t: 0, dauer: Math.min(0.3, Math.max(0.05, weg / 45)) });
  const N = 16;
  const pos = new Float32Array(N * 3);
  const vel = [];
  for (let i = 0; i < N; i++) {
    const f = 0.25 + 0.75 * (i + 0.5) / N;
    pos[i * 3] = from.x + (to.x - from.x) * f + (Math.random() - 0.5) * 0.06;
    pos[i * 3 + 1] = from.y + (to.y - from.y) * f + (Math.random() - 0.5) * 0.06;
    pos[i * 3 + 2] = from.z + (to.z - from.z) * f + (Math.random() - 0.5) * 0.06;
    vel.push(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.2 + Math.random() * 0.3, (Math.random() - 0.5) * 0.4));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xeef6fa, size: 0.08, map: flockenTextur(), transparent: true, opacity: 0.8, depthWrite: false }));
  scene.add(m);
  jets.push({ m, vel, t: 0.3, d: 0.3, sanft: true });
}

function schneePuff(p) {
  const N = 34;
  const pos = new Float32Array(N * 3);
  const vel = [];
  for (let i = 0; i < N; i++) {
    pos[i * 3] = p.x + (Math.random() - 0.5) * 0.1;
    pos[i * 3 + 1] = p.y + (Math.random() - 0.5) * 0.1;
    pos[i * 3 + 2] = p.z + (Math.random() - 0.5) * 0.1;
    const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * 1.8;
    vel.push(new THREE.Vector3(Math.cos(a) * r, 0.7 + Math.random() * 2.0, Math.sin(a) * r));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xf4f8fa, size: 0.16, map: flockenTextur(), transparent: true, opacity: 0.95, depthWrite: false }));
  scene.add(m);
  jets.push({ m, vel, t: 0.5, d: 0.5 });
}

function updateSchneeBaelle(dt) {
  for (let i = schneeBaelle.length - 1; i >= 0; i--) {
    const b = schneeBaelle[i];
    b.t += dt;
    if (b.t < b.dauer) {
      b.kugel.position.lerpVectors(b.von, b.zu, b.t / b.dauer);
      continue;
    }
    scene.remove(b.kugel);
    schneePuff(b.zu);
    schneeBaelle.splice(i, 1);
  }
}

function updateJets(dt) {
  for (let i = jets.length - 1; i >= 0; i--) {
    const j = jets[i];
    j.t -= dt;
    const p = j.m.geometry.attributes.position;
    for (let k = 0; k < j.vel.length; k++) {
      const v = j.vel[k];
      v.y -= (j.sanft ? 1.5 : 7) * dt;
      p.array[k * 3] += v.x * dt;
      p.array[k * 3 + 1] += v.y * dt;
      p.array[k * 3 + 2] += v.z * dt;
    }
    p.needsUpdate = true;
    j.m.material.opacity = Math.max(0, (j.t / (j.d || 0.35)) * 0.95);
    if (j.t <= 0) {
      scene.remove(j.m);
      j.m.geometry.dispose();
      j.m.material.dispose();
      jets.splice(i, 1);
    }
  }
}

function walkTo(w, tx, tz, speed, dt, radius = 0.5) {
  const p = w.root.position;
  const dx = tx - p.x, dz = tz - p.z;
  const dist = Math.hypot(dx, dz);
  if (dist < radius) {
    w.lastDist = 1e9;
    w.stuckT = 0;
    return 'arrived';
  }
  p.x += (dx / dist) * speed * dt;
  p.z += (dz / dist) * speed * dt;
  collideWalls(p, 0.12, dx / dist, dz / dist);
  const gy = groundHeightAt(p.x, p.y, p.z);
  p.y += (gy - p.y) * Math.min(1, dt * 12);
  const targetRot = Math.atan2(dx, dz);
  let dr = targetRot - w.root.rotation.y;
  while (dr > Math.PI) dr -= Math.PI * 2;
  while (dr < -Math.PI) dr += Math.PI * 2;
  w.root.rotation.y += dr * Math.min(1, dt * 8);
  if (dist > (w.lastDist || 1e9) - 0.02) {
    w.stuckT = (w.stuckT || 0) + dt;
    if (w.stuckT > 1.4) {
      w.stuckT = 0;
      w.lastDist = 1e9;
      const ax = p.x + (dx / dist) * 0.55, az = p.z + (dz / dist) * 0.55;
      const gy2 = groundHeightAt(ax, p.y + 1.6, az);
      if (gy2 > p.y + 0.25 && gy2 < p.y + 1.45 && gy2 < roofLimit()) {
        p.x = ax;
        p.z = az;
        p.y = gy2;
        return 'moving';
      }
      return 'stuck';
    }
  } else {
    w.stuckT = 0;
    w.lastDist = dist;
  }
  return 'moving';
}

let navGraph = null;
let navLevelRef = null;

function navLOS(x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0;
  const d = Math.hypot(dx, dz);
  if (d < 0.01) return true;
  _rayO.set(x0, 0.5, z0);
  _rayD.set(dx / d, 0, dz / d);
  colRay.set(_rayO, _rayD);
  colRay.far = d;
  return treffer(colRay, level.collisionMeshes, false).length === 0;
}

function navLOSBreit(x0, z0, x1, z1) {
  if (!navLOS(x0, z0, x1, z1)) return false;
  const dx = x1 - x0, dz = z1 - z0;
  const d = Math.hypot(dx, dz);
  if (d < 0.01) return true;
  const nx = (-dz / d) * 0.14, nz = (dx / d) * 0.14;
  _rayD.set(dx / d, 0, dz / d);
  for (const s of [0, 1, -1]) {
    _rayO.set(x0 + nx * s, 0.32, z0 + nz * s);
    colRay.set(_rayO, _rayD);
    colRay.far = d;
    if (treffer(colRay, level.collisionMeshes, false).length) return false;
  }
  return true;
}

function navSicht(x0, z0, x1, z1) {
  return level.navBreit ? navLOSBreit(x0, z0, x1, z1) : navLOS(x0, z0, x1, z1);
}

function ensureNav() {
  if (navLevelRef === level) return;
  navLevelRef = level;
  navGraph = null;
  if (!level || !level.patrol || !level.collisionMeshes || !level.collisionMeshes.length) return;
  const nodes = level.patrol.map((p) => ({ x: p[0], z: p[1], edges: [] }));
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (navSicht(nodes[i].x, nodes[i].z, nodes[j].x, nodes[j].z)) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].z - nodes[j].z);
        nodes[i].edges.push({ to: j, d });
        nodes[j].edges.push({ to: i, d });
      }
    }
  }
  navGraph = nodes;
}

function navAnker(x, z) {
  const reihe = navGraph.map((g, i) => [Math.hypot(g.x - x, g.z - z), i]).sort((a, b) => a[0] - b[0]).slice(0, 6);
  for (const r of [0.6, 1.2]) {
    let best = -1, bd = 1e9, punkt = null;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r;
      if (!navSicht(x, z, qx, qz)) continue;
      for (const [, i] of reihe) {
        const g = navGraph[i];
        const d = Math.hypot(g.x - qx, g.z - qz);
        if (d < bd && navSicht(qx, qz, g.x, g.z)) { bd = d; best = i; punkt = [qx, qz]; }
      }
    }
    if (best >= 0) return { i: best, punkt };
  }
  return null;
}

function navPath(sx, sz, tx, tz) {
  ensureNav();
  if (!navGraph || navSicht(sx, sz, tx, tz)) return [[tx, tz]];
  const n = navGraph.length;
  let si = -1, ti = -1, sd = 1e9, td = 1e9;
  let sn = -1, tn = -1, snd = 1e9, tnd = 1e9;
  for (let i = 0; i < n; i++) {
    const g = navGraph[i];
    const ds = Math.hypot(g.x - sx, g.z - sz);
    if (ds < snd) { snd = ds; sn = i; }
    if (ds < sd && navSicht(sx, sz, g.x, g.z)) { sd = ds; si = i; }
    const de = Math.hypot(g.x - tx, g.z - tz);
    if (de < tnd) { tnd = de; tn = i; }
    if (de < td && navSicht(tx, tz, g.x, g.z)) { td = de; ti = i; }
  }
  let startPunkt = null, zielPunkt = null;
  if (si < 0) {
    const a = navAnker(sx, sz);
    if (a) { si = a.i; startPunkt = a.punkt; } else si = sn;
  }
  if (ti < 0) {
    const a = navAnker(tx, tz);
    if (a) { ti = a.i; zielPunkt = a.punkt; } else ti = tn;
  }
  if (si < 0 || ti < 0) return [[tx, tz]];
  const dist = new Array(n).fill(1e18);
  const prev = new Array(n).fill(-1);
  const done = new Array(n).fill(false);
  dist[si] = 0;
  for (;;) {
    let u = -1, best = 1e18;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u < 0 || u === ti) break;
    done[u] = true;
    for (const e of navGraph[u].edges) {
      const nd = dist[u] + e.d;
      if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = u; }
    }
  }
  if (dist[ti] >= 1e18) return [[tx, tz]];
  const knoten = [];
  for (let u = ti; u >= 0; u = prev[u]) knoten.unshift([navGraph[u].x, navGraph[u].z]);
  const path = (startPunkt ? [startPunkt] : []).concat(knoten);
  if (zielPunkt) path.push(zielPunkt);
  path.push([tx, tz]);
  return path;
}

function followPath(w, nav, tx, tz, speed, dt) {
  if (!nav.path || nav.pathTx !== tx || nav.pathTz !== tz) {
    nav.path = navPath(w.root.position.x, w.root.position.z, tx, tz);
    nav.pathTx = tx;
    nav.pathTz = tz;
  }
  const wp = nav.path[0];
  const res = walkTo(w, wp[0], wp[1], speed, dt, level.navBreit && nav.path.length > 1 ? 0.2 : 0.5);
  if (res === 'arrived') {
    nav.path.shift();
    nav.stuckN = 0;
    if (!nav.path.length) {
      nav.path = null;
      return 'arrived';
    }
  } else if (res === 'stuck') {
    nav.path = null;
    nav.stuckN = (nav.stuckN || 0) + 1;
    if (nav.stuckN >= 3) {
      nav.stuckN = 0;
      return 'stuck';
    }
  }
  return 'moving';
}


if (!gsave.uname) {
  gsave.uname = randUser();
  saveGame();
}


const SPLAT_BASIS = 10;
const SPLAT_ZEIT_MAX = 30;
const SPLAT_UEBERLEBT = 10;
const SPLAT_PRO_FANG = 8;
const SPLAT_ALLE = 8;
function splatsTeile(alsSucher, ueberlebt, faenge, sekunden, alle) {
  if (alsSucher) {
    const f = Math.max(0, Math.min(4, faenge || 0));
    return SPLAT_BASIS + ' base + ' + f * SPLAT_PRO_FANG + ' catches' + (alle ? ' + ' + SPLAT_ALLE + ' flawless' : '');
  }
  const zeit = Math.min(SPLAT_ZEIT_MAX, Math.floor((sekunden || 0) / 4));
  return SPLAT_BASIS + ' base + ' + zeit + ' time' + (ueberlebt ? ' + ' + SPLAT_UEBERLEBT + ' survived' : '');
}
function splatsFuerRunde(alsSucher, ueberlebt, faenge, sekunden, alle) {
  if (alsSucher) {
    const f = Math.max(0, Math.min(4, faenge || 0));
    return SPLAT_BASIS + f * SPLAT_PRO_FANG + (alle ? SPLAT_ALLE : 0);
  }
  return SPLAT_BASIS + Math.min(SPLAT_ZEIT_MAX, Math.floor((sekunden || 0) / 4)) + (ueberlebt ? SPLAT_UEBERLEBT : 0);
}

let belohnung = null;
let belohnungGebucht = false;
let verdopplungGeholt = false;

function belohnungZuruecksetzen() {
  belohnung = null;
  belohnungGebucht = false;
}

function belohnungFestlegen(alsSucher, ueberlebt, faenge, alle) {
  if (belohnung) return belohnung;
  verdopplungGeholt = false;
  belohnung = {
    alsSucher: !!alsSucher,
    ueberlebt: !!ueberlebt,
    faenge: Math.max(0, faenge || 0),
    alle: !!alle,
    xp: Math.max(1, Math.round(matchXP)),
    splats: saisonAktiv() ? splatsFuerRunde(alsSucher, ueberlebt, faenge, matchXP, alle) : 0,
    teile: splatsTeile(alsSucher, ueberlebt, faenge, matchXP, alle),
  };
  return belohnung;
}

function belohnungEffektiv() {
  if (!belohnung) return { xp: 0, splats: 0 };
  const f = belohnung.verdoppelt ? 2 : 1;
  return { xp: belohnung.xp * f, splats: belohnung.splats * f };
}

function belohnungGutschreiben() {
  const wert = belohnungEffektiv();
  if (!belohnung || belohnungGebucht) return wert;
  belohnungGebucht = true;
  gsave.matches++;
  questEvent('rounds', 1);
  if (belohnung.alsSucher ? belohnung.alle : belohnung.ueberlebt) questEvent('win', 1);
  if (belohnung.alsSucher) {
    questEvent('catch', belohnung.faenge);
    if (belohnung.alle) questEvent('flawless', 1);
  } else {
    if (belohnung.ueberlebt) questEvent('fullRound', 1);
    questEvent('surviveRound', Math.floor(matchXP), true);
  }
  if (belohnung.ueberlebt) gsave.survived++;
  if (belohnung.alsSucher) gsave.tags += belohnung.faenge;
  kalenderRunde();
  gsave.xp += wert.xp;
  splatsGutschreiben(wert.splats);
  saveGame();
  updateHomeStats();
  return wert;
}

const SKINS = [
  { id: 'classic', name: 'Classic', preis: 0, color: 0xffffff },
  { id: 'ocean', name: 'Ocean', preis: 250, color: 0x2f8fe0, metal: 0.15, rough: 0.5 },
  { id: 'sunburst', name: 'Sunburst', preis: 250, color: 0xff8c1a, metal: 0.15, rough: 0.5 },
  { id: 'bubblegum', name: 'Bubblegum', preis: 450, color: 0xff5fb8, metal: 0.15, rough: 0.5 },
  { id: 'crimson', name: 'Crimson', preis: 700, color: 0xd92b2b, metal: 0.2, rough: 0.42 },
  { id: 'midnight', name: 'Midnight', preis: 900, color: 0x3b3aa8, metal: 0.45, rough: 0.3 },
  { id: 'gold', name: 'Gold', preis: 1500, color: 0xf2b31c, metal: 0.5, rough: 0.22 },
  { id: 'pearl', name: 'Pearl', preis: 0, color: 0xf4f6fa, metal: 0.25, rough: 0.34, exklusiv: true },
  { id: 'neon', name: 'Neon', preis: 0, color: 0x16e8bd, metal: 0.3, rough: 0.3, glow: 0.5, exklusiv: true },
  { id: 'splatter', name: 'Splatter', preis: 0, color: 0xffffff, metal: 0.08, rough: 0.5, exklusiv: true, pass: 1, muster: true },
];

const ALLE_SKINS = SKINS.concat(WINTER_SKINS);

function skinInfo(id) {
  for (const s of ALLE_SKINS) if (s.id === id) return s;
  return SKINS[0];
}

function skinBesitzt(id) {
  if (id === SKINS[0].id) return true;
  return Array.isArray(gsave.own) && gsave.own.indexOf(id) >= 0;
}

function aktiverSkin() {
  return skinBesitzt(gsave.gun) ? skinInfo(gsave.gun) : SKINS[0];
}

const WAFFEN_ICON = './assets/shoot_icon.png';
function waffenIcon(pfad) {
  return winter() && pfad === WAFFEN_ICON ? './assets/shoot_icon_winter.png' : pfad;
}
function waffenName() {
  return winter() ? 'snow cannon' : 'water gun';
}
function waffenAnzeigeSetzen() {
  const icon = waffenIcon(WAFFEN_ICON);
  for (const img of document.querySelectorAll('#btnShoot img, .inv-tab[data-tab="weapons"] img')) img.src = icon;
  $('invGunName').textContent = waffenName().toUpperCase() + 'S';
}

const POSE_MOD = 100;

function skinNummer(id) {
  for (let i = 0; i < SKINS.length; i++) if (SKINS[i].id === id) return i;
  return 0;
}

function skinVonNummer(n) {
  return SKINS[n] || SKINS[0];
}

const TAG_TITEL = ['Fresh Paint', 'Paint Ghost', 'Sharp Eye', 'Unfindable', 'Color Master'];
const TAG_ABZEICHEN = ['stern', 'pinsel', 'krone'];
const TAG_FARBEN_LISTE = ['blau', 'mint', 'gelb', 'lila', 'orange', 'pink'];
function eigeneKosmetik() {
  return { charakter: gsave.charakter || 'classic', farbe: gsave.tagFarbe || null, titel: gsave.tagTitel || null, abzeichen: gsave.tagAbzeichen || null, hut: gsave.hut || null };
}
const HUETE = ['santa', 'beanie', 'elf', 'geweih', 'schleife', 'lebkuchenkrone', 'ohrenschuetzer'];
const HUT_NAMEN = { santa: 'Santa Hat', beanie: 'Beanie', elf: 'Elf Hat', geweih: 'Reindeer Antlers', schleife: 'Present Bow', lebkuchenkrone: 'Gingerbread Crown', ohrenschuetzer: 'Ear Muffs' };
function hutSetzen(ch, name) {
  const aktuell = ch.hut ? ch.hut.userData.hut : null;
  if (aktuell === (name || null)) return;
  if (ch.hut) ch.bones.head.remove(ch.hut);
  ch.hut = name ? baueHut(name, ch.variante) : null;
  if (ch.hut) ch.bones.head.add(ch.hut);
}
function hutInRunde(sucher) {
  return phase === 'home' || phase === 'lobby' || !!sucher;
}
function spielerHut() {
  const probe = invOffen && phase === 'home' && invTab === 'chars';
  if (probe && invWahl.hutProbe) return invWahl.hut;
  const name = gsave.hut && passFrei('hut', gsave.hut) ? gsave.hut : null;
  return hutInRunde(youAreSeeker) ? name : null;
}
function schildUeberHut(a) {
  if (!a.tag) return;
  if (a.tag.userData.y0 === undefined) a.tag.userData.y0 = a.tag.position.y;
  a.tag.position.y = a.tag.userData.y0 + (a.char.hut ? 0.24 : 0);
}
function huetePflegen() {
  if (character) hutSetzen(character, spielerHut());
  for (const p of puppets.values()) {
    hutSetzen(p.char, hutInRunde(phase !== 'lobby' && istSucher(p.netId)) ? p.hut : null);
    schildUeberHut(p);
  }
  for (const b of bots) {
    hutSetzen(b.char, phase === 'lobby' && b.kosmetik ? b.kosmetik.hut : null);
    schildUeberHut(b);
  }
}
const WINTER_FARBEN = ['schneeweiss', 'weihnachtsrot', 'gold', 'eisblau', 'kakao', 'cranberry', 'mitternacht', 'candystripe'];
const WINTER_TITEL = ['Snowflake', 'Jingle Bell', 'Secret Santa', 'Silent Night', 'Snow Ghost', 'Sneaky Elf', 'Naughty List', 'Frostbite', 'Winter Legend', 'Ho Ho Hidden', 'Cookie Thief', 'Holly Jolly', 'Advent Hunter'];
const WINTER_ABZEICHEN = ['schneeflocke', 'geschenk', 'tannenbaum', 'zuckerstange', 'glocke', 'strumpf', 'schneemann', 'schlitten', 'keks', 'polarstern'];
function kosmetik2Code(k, skinId) {
  const s = WINTER_SKINS.findIndex((x) => x.id === skinId) + 1;
  const h = k.hut ? HUETE.indexOf(k.hut) + 1 : 0;
  const f = k.farbe ? WINTER_FARBEN.indexOf(k.farbe) + 1 : 0;
  const ti = k.titel ? WINTER_TITEL.indexOf(k.titel) + 1 : 0;
  const a = k.abzeichen ? WINTER_ABZEICHEN.indexOf(k.abzeichen) + 1 : 0;
  return s + h * 100 + f * 1000 + ti * 10000 + a * 1000000;
}
function kosmetik2AusCode(code) {
  code = code | 0;
  const s = WINTER_SKINS[(code % 100) - 1];
  return {
    skin: s ? s.id : null,
    hut: HUETE[(((code / 100) | 0) % 10) - 1] || null,
    farbe: WINTER_FARBEN[(((code / 1000) | 0) % 10) - 1] || null,
    titel: WINTER_TITEL[(((code / 10000) | 0) % 100) - 1] || null,
    abzeichen: WINTER_ABZEICHEN[(((code / 1000000) | 0) % 100) - 1] || null,
  };
}
function kosmetikMitWinter(p, q) {
  const k = kosmetikAusCode(p);
  const w = kosmetik2AusCode(q);
  if (w.farbe) k.farbe = w.farbe;
  if (w.titel) k.titel = w.titel;
  if (w.abzeichen) k.abzeichen = w.abzeichen;
  k.hut = w.hut;
  return k;
}
function skinAusCodes(p, q) {
  return kosmetik2AusCode(q).skin || skinVonNummer((((p | 0) / POSE_MOD) | 0) % 10).id;
}
function kosmetikCode(k) {
  const c = Math.max(0, CHARAKTERE.indexOf(k.charakter));
  const f = k.farbe ? TAG_FARBEN_LISTE.indexOf(k.farbe) + 1 : 0;
  const t = k.titel ? TAG_TITEL.indexOf(k.titel) + 1 : 0;
  const a = k.abzeichen ? TAG_ABZEICHEN.indexOf(k.abzeichen) + 1 : 0;
  return c * 1000 + f * 10000 + t * 100000 + a * 1000000;
}
function kosmetikAusCode(code) {
  code = code | 0;
  return {
    charakter: CHARAKTERE[((code / 1000) | 0) % 10] || 'classic',
    farbe: TAG_FARBEN_LISTE[(((code / 10000) | 0) % 10) - 1] || null,
    titel: TAG_TITEL[(((code / 100000) | 0) % 10) - 1] || null,
    abzeichen: TAG_ABZEICHEN[(((code / 1000000) | 0) % 10) - 1] || null,
  };
}
function stilVon(k) {
  return { farbe: k.farbe ? TAG_FARBEN[k.farbe] : null, streifen: k.farbe === 'candystripe', titel: k.titel || null, abzeichen: k.abzeichen || null };
}
function botKosmetik() {
  const r = Math.random();
  const w = winter();
  const zufallAus = (liste) => liste[(Math.random() * liste.length) | 0];
  const farben = w ? WINTER_FARBEN.filter((f) => !kalenderItem('farbe', f)) : TAG_FARBEN_LISTE;
  const titel = w ? WINTER_TITEL.filter((x) => !kalenderItem('titel', x)) : TAG_TITEL;
  const abzeichen = w ? WINTER_ABZEICHEN.filter((x) => !kalenderItem('abzeichen', x)) : TAG_ABZEICHEN;
  const winterFigur = w && Math.random() < 0.3 ? zufallAus(['snowman', 'nutcracker', 'elf', 'gingerbread']) : null;
  return {
    charakter: winterFigur || (r < 0.22 ? 'chunky' : r < 0.36 ? 'blocky' : 'classic'),
    farbe: Math.random() < 0.4 ? zufallAus(farben) : null,
    titel: Math.random() < 0.2 ? zufallAus(titel) : null,
    abzeichen: Math.random() < 0.1 ? zufallAus(abzeichen) : null,
    hut: w && Math.random() < 0.35 ? zufallAus(HUETE.filter((h) => !kalenderItem('hut', h))) : null,
  };
}
function botAnlegen(level, skill, name) {
  const k = botKosmetik();
  const b = makeBot(level, skill, name, k.charakter);
  b.kosmetik = k;
  b.stil = stilVon(k);
  return b;
}
function posePaket(pose) {
  return (pose | 0) % POSE_MOD + skinNummer(aktiverSkin().id) * POSE_MOD + kosmetikCode(eigeneKosmetik());
}

function skinAusruesten(id) {
  if (!skinBesitzt(id) || gsave.gun === id) return;
  gsave.gun = id;
  sClick();
  saveGame();
  renderSkinAnsichten();
}

function renderSkinAnsichten() {
  if (!$('invCard').classList.contains('hidden')) renderInventory();
}

let splatterTex = null;
function splatterTextur() {
  if (splatterTex) return splatterTex;
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#ff5d8f';
  c.fillRect(0, 0, 256, 256);
  const farben = ['#4aa8ff', '#ffd93d', '#5be3a8', '#9b7bff', '#ff9a3c', '#f5f1e8'];
  let seed = 7;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 28; i++) {
    const x = r() * 256, y = r() * 256, rad = 7 + r() * 14;
    c.fillStyle = farben[i % farben.length];
    c.beginPath();
    c.arc(x, y, rad, 0, 7);
    c.fill();
    for (let k = 0; k < 5; k++) {
      const a = r() * 6.3, d = rad * (0.9 + r() * 0.8);
      c.beginPath();
      c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rad * 0.22, 0, 7);
      c.fill();
    }
  }
  splatterTex = new THREE.CanvasTexture(cv);
  splatterTex.colorSpace = THREE.SRGBColorSpace;
  splatterTex.wrapS = splatterTex.wrapT = THREE.RepeatWrapping;
  return splatterTex;
}
function teilFaerben(o, t) {
  if (t.aus) {
    o.visible = false;
    return;
  }
  const m = o.material.clone();
  if (t.farbe !== undefined) m.color = new THREE.Color(t.farbe);
  if (t.metal !== undefined) m.metalness = t.metal;
  if (t.rough !== undefined) m.roughness = t.rough;
  if (t.muster) m.map = munitionTextur(t.muster);
  if (t.leucht) {
    m.emissive = new THREE.Color(t.farbe !== undefined ? t.farbe : 0xffffff);
    m.emissiveIntensity = t.leucht;
  }
  o.material = m;
}

function faerbeMit(g, skin) {
  if (skin.id === SKINS[0].id) return;
  const muster = skin.muster === true ? 'splatter' : skin.muster;
  g.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const teil = o.userData.teil;
    if (o.userData.fest) {
      if (skin.abzeichen && teil === 'abzeichen') {
        const m = o.material.clone();
        m.map = abzeichenTextur(skin.abzeichen);
        m.color = new THREE.Color(0xffffff);
        o.material = m;
      } else if (skin.abzeichen && (teil === 'abzeichenRot' || teil === 'abzeichenGelb')) {
        o.visible = false;
      } else if (skin.teile && teil) {
        const t = skin.teile[teil] || (teil === 'abzeichenRing' ? skin.teile.ringe : null);
        if (t) teilFaerben(o, t);
      }
      return;
    }
    const m = o.material.clone();
    if (o.userData.atlas) m.map = muster ? atlasTextur(muster) : null;
    else m.map = muster === 'splatter' ? splatterTextur() : null;
    m.color = new THREE.Color(!o.userData.atlas && skin.ersatz !== undefined ? skin.ersatz : skin.color);
    if (skin.metal !== undefined) m.metalness = skin.metal;
    if (skin.rough !== undefined) m.roughness = skin.rough;
    if (skin.glow !== undefined) {
      m.emissive = new THREE.Color(skin.color);
      m.emissiveIntensity = skin.glow;
    }
    if (skin.leucht && muster && o.userData.atlas) {
      m.emissive = new THREE.Color(0xffffff);
      m.emissiveMap = atlasTextur(muster, true);
      m.emissiveIntensity = skin.leucht;
    }
    o.material = m;
  });
  if (skin.aufsatz && g.userData.kanone && g.children[0]) for (const a of skin.aufsatz) g.children[0].add(kanonenAufsatz(a));
}

function faerbeWaffe(g) {
  faerbeMit(g, aktiverSkin());
}

const skinThumbCache = new Map();
let skinThumbBuehne = null;

function skinThumbBuehneHolen() {
  if (skinThumbBuehne) return skinThumbBuehne;
  const size = 128;
  const tScene = new THREE.Scene();
  tScene.add(new THREE.HemisphereLight(0xffffff, 0x40404a, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(2, 3, 2.5);
  tScene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 1.15);
  fill.position.set(-2.5, 1, -1.5);
  tScene.add(fill);
  const tCam = new THREE.PerspectiveCamera(38, 1, 0.1, 10);
  tCam.position.set(0.94, 0.3, 0.3);
  tCam.lookAt(0, 0, 0);
  const cv2 = document.createElement('canvas');
  cv2.width = size;
  cv2.height = size;
  skinThumbBuehne = { size, rt: new THREE.WebGLRenderTarget(size, size), tScene, tCam, cv2, c2: cv2.getContext('2d'), buf: new Uint8Array(size * size * 4) };
  return skinThumbBuehne;
}

function skinThumb(skin) {
  if (skin && winter()) {
    const u = vorschauBild('kanone', skin.id);
    if (u) return u;
  }
  const proto = waffenProto();
  if (!proto || !skin) return null;
  const schluessel = (proto === gunProto ? 'g:' : 'k:') + skin.id;
  if (skinThumbCache.has(schluessel)) return skinThumbCache.get(schluessel);
  const B = skinThumbBuehneHolen();
  const size = B.size, buf = B.buf;
  const protoMats = [];
  proto.traverse((o) => { if (o.isMesh && o.material) protoMats.push(o.material); });
  const prevClear = renderer.getClearColor(new THREE.Color());
  const prevAlpha = renderer.getClearAlpha();
  const g = proto.clone(true);
  faerbeMit(g, skin);
  B.tScene.add(g);
  renderer.setRenderTarget(B.rt);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(B.tScene, B.tCam);
  renderer.readRenderTargetPixels(B.rt, 0, 0, size, size, buf);
  renderer.setRenderTarget(null);
  renderer.setClearColor(prevClear, prevAlpha);
  B.tScene.remove(g);
  const img = B.c2.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const si = ((size - 1 - y) * size + x) * 4;
      const di = (y * size + x) * 4;
      img.data[di] = Math.round(255 * Math.pow(buf[si] / 255, 0.4545));
      img.data[di + 1] = Math.round(255 * Math.pow(buf[si + 1] / 255, 0.4545));
      img.data[di + 2] = Math.round(255 * Math.pow(buf[si + 2] / 255, 0.4545));
      img.data[di + 3] = buf[si + 3];
    }
  }
  B.c2.putImageData(img, 0, 0);
  const url = B.cv2.toDataURL();
  const weg = (o) => {
    if (o.userData.aufsatz) return;
    if (o.isMesh && o.material && protoMats.indexOf(o.material) < 0) o.material.dispose();
    for (const k of o.children) weg(k);
  };
  weg(g);
  skinThumbCache.set(schluessel, url);
  return url;
}

let letzterXpGewinn = 0;
let letzterSplatGewinn = 0;
let xpVerdoppelt = false;

function zeigeXp(gain, splats) {
  letzterXpGewinn = gain;
  letzterSplatGewinn = splats || 0;
  const li = levelInfo(gsave.xp);
  $('resXp').textContent = '+' + gain + ' XP';
  $('resLevel').textContent = 'LEVEL ' + li.level;
  $('resLevelFill').style.width = li.pct + '%';
  $('resLevelPct').textContent = li.pct + '%';
  $('resSplats').textContent = '+' + letzterSplatGewinn;
  $('resSplatWrap').classList.toggle('hidden', !letzterSplatGewinn);
}

function xpAdAnbieten(gain) {
  const btn = $('adXpBtn');
  xpVerdoppelt = verdopplungGeholt || !!(belohnung && belohnung.verdoppelt);
  btn.classList.remove('laeuft');
  btn.disabled = xpVerdoppelt;
  btn.classList.toggle('hidden', xpVerdoppelt || !(gain > 0 && (adsAllowed() || adVorschau()) && !adsDisabled));
}

function werbungLaeuft() {
  return kalAdLaeuft || ['adXpBtn', 'adCaughtBtn', 'adSeekerBtn', 'adCaughtSeekerBtn'].some((id) => $(id).classList.contains('laeuft'));
}

function sucherAdAnbieten(btn, privat) {
  btn.classList.remove('laeuft');
  btn.disabled = false;
  btn.classList.toggle('hidden', privat || !((adsAllowed() || adVorschau()) && !adsDisabled));
}

function alsSucherSpielen(btn, weiter) {
  if (btn.disabled || werbungLaeuft()) return;
  if (adVorschau()) {
    toast('Ads only run on CrazyGames', 'cross');
    return;
  }
  const s = cg();
  if (!s || !adsAllowed()) return;
  btn.disabled = true;
  btn.classList.add('laeuft');
  s.ad.requestAd('rewarded', {
    adStarted: cgAdPause,
    adFinished: () => {
      btn.classList.remove('laeuft');
      btn.disabled = false;
      cgAdResume();
      weiter();
    },
    adError: (err) => {
      btn.classList.remove('laeuft');
      btn.classList.add('hidden');
      cgAdResume();
      if (err && err.code === 'adsDisabledBasicLaunch') adsDisabled = true;
      toast('No ad available right now', 'cross');
    },
  });
}

function xpVerdoppeln() {
  if (xpVerdoppelt || verdopplungGeholt || letzterXpGewinn <= 0 || werbungLaeuft()) return;
  if (adVorschau()) {
    toast('Ads only run on CrazyGames', 'cross');
    return;
  }
  const s = cg();
  if (!s || !adsAllowed()) return;
  const btn = $('adXpBtn');
  if (btn.disabled) return;
  btn.disabled = true;
  btn.classList.add('laeuft');
  s.ad.requestAd('rewarded', {
    adStarted: cgAdPause,
    adFinished: () => {
      btn.classList.remove('laeuft');
      btn.classList.add('hidden');
      cgAdResume();
      if (xpVerdoppelt) return;
      xpVerdoppelt = true;
      verdopplungGeholt = true;
      const xpBonus = letzterXpGewinn;
      const splatBonus = letzterSplatGewinn;
      gsave.xp += xpBonus;
      splatsGutschreiben(splatBonus);
      saveGame();
      zeigeXp(xpBonus * 2, splatBonus * 2);
      updateHomeStats();
      toast('Rewards doubled', 'star');
    },
    adError: (err) => {
      btn.classList.remove('laeuft');
      btn.classList.add('hidden');
      cgAdResume();
      if (err && err.code === 'adsDisabledBasicLaunch') adsDisabled = true;
    },
  });
}

function resultRow(name, status, you) {
  const bild = status === 'survived' ? 'trophy_icon' : status === 'found' ? 'cross_icon' : 'glasses';
  const label = status === 'survived'
    ? '<span class="ok">Survived</span>'
    : status === 'found'
      ? '<span class="bad">Found</span>'
      : '<span class="neutral">Seeker</span>';
  return '<div class="row2' + (you ? ' you' : '') + '"><span class="ric"><img src="./assets/' + bild + '.png" alt="" /></span><span class="rname">' + name + '</span>' + (you ? '<em class="rdu">YOU</em>' : '') + label + '</div>';
}

let phase = 'home';
let matchXP = 0;
let bots = [];
let lobby = null;
let matchSeekerIdx = 0;
let youAreSeeker = false;
let roleT = 0;
const ROLLE_ONLINE = 2.6;
let paintT = 0;
let seek = null;
let hunt = null;
let playerActor = null;
let seekerBot = null;
let playerGun = null;
const hunterCam = new THREE.PerspectiveCamera(72, 1.5, 0.1, 100);

const SEEK_TIME = 120;
const MAPS = [
  { type: 'kit', builder: 'harbor', name: 'HARBOR' },
  { type: 'kit', builder: 'gallery', name: 'GALLERY' },
  { type: 'kit', builder: 'cinema', name: 'CINEMA' },
  { type: 'kit', builder: 'subway', name: 'SUBWAY', bis: 1 },
  { type: 'kit', builder: 'bricks', name: 'BRICKS' },
  { type: 'kit', builder: 'police', name: 'POLICE STATION' },
  { type: 'kit', builder: 'supermarket', name: 'SUPERMARKET' },
  { type: 'kit', builder: 'market', name: 'CHRISTMAS MARKET', ab: 2 },
  { type: 'kit', builder: 'theater', name: 'NUTCRACKER THEATER', ab: 2 },
  { type: 'kit', builder: 'lodge', name: 'SKI LODGE', ab: 2 },
  { type: 'kit', builder: 'house', name: 'HOUSE', ab: 2 },
  { type: 'kit', builder: 'airport', name: 'AIRPORT', ab: 2 },
];

function kartenPool() {
  const n = saison().nr;
  return MAPS.filter((m) => (m.ab || 1) <= n && (m.bis || n) >= n);
}

function mapCfgFor(name) {
  if (!name) return null;
  const known = MAPS.find((m) => m.builder === name);
  if (known) return known;
  if (MAP_BUILDERS[name] && name !== 'yard') return { type: 'kit', builder: name, name: name.toUpperCase() };
  return null;
}
let matchMapCfg = MAPS[0];
let nextMapPromise = null;
let roundStarting = false;
let wantPrivate = false;
let lastRoomPrivate = false;
let forceNewRoom = false;
let inviteParamUsed = false;
let rejoinAttempt = false;
let sucherWunsch = false;
const $ = (id) => document.getElementById(id);
const CARDS = ['settingsCard', 'invCard', 'roleCard', 'resultCard', 'caughtCard', 'passCard', 'kalCard'];

function fmtT(s) {
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function show(cardId) {
  if (invOffen && cardId !== 'invCard') invVorschauEnde();
  for (const id of CARDS) $(id).classList.toggle('hidden', id !== cardId);
  $('overlay').classList.toggle('hidden', !cardId);
  document.documentElement.classList.toggle('invoffen', cardId === 'invCard');
  $('hotkeys').classList.toggle('ovl', !!cardId);
  $('touchUI').classList.toggle('ovl', !!cardId);
  $('startNowBtn').classList.toggle('ovl', !!cardId);
  if (cardId) requestAnimationFrame(fitCards);
}

const KARTEN_RAND = { resultCard: [28, 28], settingsCard: [28, 28], caughtCard: [28, 28], passCard: [104, 120], kalCard: [24, 24] };
function fitCards() {
  const oben = parseFloat(getComputedStyle($('overlay')).paddingTop) || 0;
  const haube = document.documentElement.classList.contains('winter') ? 52 : 0;
  for (const id in KARTEN_RAND) {
    const el = $(id);
    if (el.classList.contains('hidden')) continue;
    const s = Math.min(
      1,
      (window.innerHeight - oben - 16) / (el.offsetHeight + Math.max(KARTEN_RAND[id][0], haube)),
      (window.innerWidth - 16) / (el.offsetWidth + KARTEN_RAND[id][1])
    );
    el.style.scale = s < 1 ? s.toFixed(3) : '';
  }
}
window.addEventListener('resize', fitCards);

function homeMassstab() {
  const s = Math.max(IS_TOUCH ? 0.68 : 0.5, Math.min(1.5, Math.min(window.innerWidth / 1280, window.innerHeight / 720)));
  const st = $('homeScreen').style;
  st.setProperty('--hs', s.toFixed(3));
  st.setProperty('--hq', (s * (IS_TOUCH ? 1 : 0.9)).toFixed(3));
  st.setProperty('--hp', (s * (IS_TOUCH ? 1 : 0.85)).toFixed(3));
  document.documentElement.style.setProperty('--is', Math.min(s, (0.6 * window.innerWidth) / 600).toFixed(3));
}
window.addEventListener('resize', homeMassstab);
homeMassstab();

function updateHomeStats() {
  saisonPruefen();
  muenzenUmrechnen();
  if (character && phase === 'home') {
    const soll = gsave.charakter || 'classic';
    if (soll !== 'classic' && !passFrei('charakter', soll)) gsave.charakter = 'classic';
    wechsleCharakter(gsave.charakter || 'classic');
  }
  renderQuests();
  const li = levelInfo(gsave.xp);
  $('levelNum').textContent = li.level;
  $('statsMedaille').style.setProperty('--p', li.pct);
  $('xpText').textContent = li.pct + '% to Level ' + (li.level + 1);
  passWidgetAktualisieren();
  kalenderWidgetAktualisieren();
  $('stMatches').textContent = gsave.matches;
  $('stSurvived').textContent = gsave.survived;
  $('stTags').textContent = gsave.tags;
  updateCgProfile();
}

function cleanupMatch() {
  for (const b of bots) {
    scene.remove(b.root);
    disposeBot(b);
  }
  bots = [];
  for (const j of jets) {
    scene.remove(j.m);
    j.m.geometry.dispose();
    j.m.material.dispose();
  }
  jets = [];
  detachGun(playerGun);
  playerGun = null;
  $('lobbyBar').classList.add('hidden');
  $('seekerWait').classList.add('hidden');
  $('hkF').classList.remove('hidden');
  $('hkV').classList.remove('hidden');
  $('hkQ').classList.remove('hidden');
  $('hkE').classList.remove('hidden');
  freecam = false;
  controls.enabled = !look.on;
  $('hkQ').classList.remove('active');
  if (seekerBot) {
    setActorTag(seekerBot, null);
    scene.remove(seekerBot.root);
    umrandungAus(seekerBot);
    if (seekerBot.skinRT) seekerBot.skinRT.dispose();
    seekerBot.mesh.material.dispose();
    seekerBot.mesh.geometry.dispose();
    seekerBot.mesh.skeleton.dispose();
    seekerBot = null;
  }
  for (const sb of seekerBots.values()) {
    setActorTag(sb, null);
    scene.remove(sb.root);
    umrandungAus(sb);
    if (sb.skinRT) sb.skinRT.dispose();
    sb.mesh.material.dispose();
    sb.mesh.geometry.dispose();
    sb.mesh.skeleton.dispose();
  }
  seekerBots.clear();
  botHunt = null;
  seek = null;
  hunt = null;
  playerActor = null;
  paintMode = false;
  setPosLock(false, true);
  toggleEmoteWheel(false);
  $('crosshair').classList.add('hidden');
  character.root.visible = true;
  character.root.rotation.x = 0;
  character.root.position.y = 0;
  character.setWalking(0);
  climbing = false;
  climbWall = null;
  velY = 0;
  grounded = true;
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI;
  controls.minAzimuthAngle = -Infinity;
  controls.maxAzimuthAngle = Infinity;
  controls.maxDistance = 8;
}

function makeSeekerBot() {
  const c = buildCharacter();
  const bot = { char: c, root: c.root, mesh: c.mesh, wpIdx: 0, shootT: 0, spinT: 0, spinDir: 1, invest: null, investT: 999, nav: {} };
  initBotSkin(bot);
  botStamp(bot, _va.set(0, 0, 0), 999, SEEKER_BODY);
  umrandungAn(bot);
  return bot;
}

function killActor(actor, from) {
  actor.found = true;
  if (actor.tag) setActorTag(actor, null);
  if (actor.char) {
    actor.char.setWalking(0);
    actor.char.propsAus();
  }
  if (actor.isPlayer) character.propsAus();
  if (actor.lastPose !== undefined) actor.lastPose = -1;
  actor.root.rotation.x = -Math.PI / 2;
  const ap = actor.root.position;
  ap.y = groundHeightAt(ap.x, ap.y + 0.3, ap.z);
  if (from) schuss(from, ap.clone().setY(ap.y + 0.5));
  sShoot();
  if (actor.isPlayer) {
    climbing = false;
    velY = 0;
    grounded = true;
    paintMode = false;
    isPainting = false;
    updateLockSuggest();
    $('paintPanel').classList.add('hidden');
    $('hkE').classList.remove('active');
    toggleEmoteWheel(false);
    toast((winter() ? 'You got snowballed!' : 'You were soaked!') + ' Spectating the seeker…', 'shoot');
    freecam = false;
    $('hkQ').classList.remove('active');
    releaseLook();
    if (seek) seek.spectate = true;
    controls.enabled = false;
    belohnungFestlegen(false, false, 0);
    zeigeCaughtCard();
  }
}

function caughtWerteZeigen() {
  const w = belohnungEffektiv();
  $('caughtXp').textContent = '+' + w.xp + ' XP';
  $('caughtSplats').textContent = '+' + w.splats;
  $('caughtSplatInfo').textContent = w.splats ? belohnung.teile + (belohnung.verdoppelt ? '  x2' : '') : '';
  $('caughtSplatWrap').classList.toggle('hidden', !w.splats);
}

function zeigeCaughtCard() {
  if (!belohnung) return;
  caughtWerteZeigen();
  const btn = $('adCaughtBtn');
  const schon = verdopplungGeholt || !!belohnung.verdoppelt;
  btn.classList.remove('laeuft');
  btn.disabled = schon;
  btn.classList.toggle('hidden', schon || !((adsAllowed() || adVorschau()) && !adsDisabled));
  sucherAdAnbieten($('adCaughtSeekerBtn'), net.online && net.isPrivate);
  cgGameplayStop();
  show('caughtCard');
}

function caughtCardZu() {
  if ($('caughtCard').classList.contains('hidden')) return;
  show(null);
  if (gameplayRunning()) cgGameplayStart();
}

function caughtVerdoppeln() {
  if (!belohnung || belohnung.verdoppelt || verdopplungGeholt || werbungLaeuft()) return;
  if (adVorschau()) {
    toast('Ads only run on CrazyGames', 'cross');
    return;
  }
  const s = cg();
  if (!s || !adsAllowed()) return;
  const btn = $('adCaughtBtn');
  if (btn.disabled) return;
  btn.disabled = true;
  btn.classList.add('laeuft');
  s.ad.requestAd('rewarded', {
    adStarted: cgAdPause,
    adFinished: () => {
      btn.classList.remove('laeuft');
      btn.classList.add('hidden');
      cgAdResume();
      if (!belohnung || belohnung.verdoppelt) return;
      verdopplungGeholt = true;
      belohnung.verdoppelt = true;
      belohnungGutschreiben();
      caughtWerteZeigen();
      toast('Rewards doubled', 'star');
    },
    adError: (err) => {
      btn.classList.remove('laeuft');
      btn.classList.add('hidden');
      cgAdResume();
      if (err && err.code === 'adsDisabledBasicLaunch') adsDisabled = true;
    },
  });
}

function caughtVerlassen() {
  const warVerdoppelt = verdopplungGeholt || !!(belohnung && belohnung.verdoppelt);
  belohnungGutschreiben();
  caughtCardZu();
  if (warVerdoppelt) goHome();
  else showInterstitial(goHome);
}

function caughtNochmal(alsSucher) {
  belohnungGutschreiben();
  caughtCardZu();
  freshChecked = true;
  wantPrivate = false;
  lastRoomPrivate = false;
  forceNewRoom = true;
  goHome();
  sucherWunsch = !!alsSucher;
  findMatch();
}

function setGameUI(opts) {
  $('topBar').classList.toggle('hidden', !opts.top);
  $('paintPanel').classList.toggle('hidden', !opts.panel);
  $('hotkeys').classList.toggle('hidden', !opts.hotkeys);
}

let zeitPhase = '';
let zeitGesamt = 1;
let zeitWert = -1;
function zeitZeigen(t) {
  const sek = Math.max(0, Math.ceil(t));
  if (phase !== zeitPhase) {
    zeitPhase = phase;
    zeitGesamt = 1;
    zeitWert = -1;
  }
  if (sek === zeitWert) return;
  zeitWert = sek;
  zeitGesamt = Math.max(zeitGesamt, sek);
  $('timeN').textContent = Math.floor(sek / 60) + ':' + String(sek % 60).padStart(2, '0');
  $('timeFill').style.width = ((100 * sek) / zeitGesamt).toFixed(1) + '%';
  $('phaseN').textContent = phase === 'paint' ? 'HIDE & PAINT' : phase === 'seekPlay' ? 'FIND THEM' : playerActor && playerActor.found ? 'SPECTATING' : 'STAY HIDDEN';
  $('topBar').classList.toggle('knapp', sek <= 10);
}

let titleGroup = null;
let titleWinter = false;
let titleTex = null;

function paintSplat(pos, hex, radius) {
  updateStampBones();
  stampMat.uniforms.uColor.value.set(hex);
  stampMat.uniforms.uRadius.value = radius;
  stampMat.uniforms.uBrushPos.value.copy(pos);
  stampMat.uniforms.uBrushNormal.value.set(0, 0, 0);
  const prevAutoClear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(paintRT);
  renderer.render(stampScene, stampCamera);
  renderer.setRenderTarget(null);
  renderer.autoClear = prevAutoClear;
}

function paintRainbow() {
  clearPaint();
  if (GRUNDBILDER[character.variante]) return;
  const cols = winter() ? ['#d93a3a', '#2e9e57', '#f4f7fc', '#f2c14e', '#d93a3a', '#1f7a45', '#3a7bd5', '#2e9e57'] : ['#e84393', '#f39c12', '#27ae60', '#2980ef', '#8e44ad', '#e74c3c', '#16c79a', '#f6c945'];
  for (let i = 0; i < 60; i++) {
    paintSplat(
      new THREE.Vector3((Math.random() - 0.5) * 0.9, Math.random() * 1.9, (Math.random() - 0.5) * 0.55),
      cols[(Math.random() * cols.length) | 0],
      0.2 + Math.random() * 0.18
    );
  }
}

const WINTER_MENUE = {
  himmel: 0x141a33, wand: 'rgba(12, 18, 58, 0.6)', boden: 0x98a4c8, hemi: [0x6b7ec3, 0x1b1f36, 0.65], key: [0x9fb8ff, 0.45], fill: 0.15,
  sonne: [0xcfe0ff, 0.3, 0.7], glanz: 1, leucht: 2.6, flocken: 440, licht: [0xffc48c, 9, 0.75, 1.25, 1.1],
};

function winterTitel(st) {
  const takte = [];
  const schnee = new THREE.Group();
  const schneeMat = new THREE.MeshStandardMaterial({ color: st.boden, roughness: 0.95 });
  for (const [x, z, sx, sy, sz] of [[0.8, -0.12, 4.9, 0.16, 0.34], [0.15, 0.12, 0.95, 0.1, 0.6], [2.5, 0.4, 0.6, 0.08, 0.45], [3.8, 0.8, 0.7, 0.07, 0.45]]) {
    const huegel = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12), schneeMat);
    huegel.scale.set(sx, sy, sz);
    huegel.position.set(x, 0, z);
    schnee.add(huegel);
  }
  titleGroup.add(verschmelzen(schnee));
  const baum = baueTannenbaum({ hoehe: 1.4, glanz: st.glanz * 0.8, leucht: st.leucht, sternLeucht: 0.4 + st.glanz });
  baum.position.set(0.05, 0, -0.1);
  baum.rotation.y = 0.4;
  titleGroup.add(baum);
  takte.push(...baum.userData.takte);
  for (const [x, z, ry, b, h, t, farbe, band] of [
    [-0.3, 0.18, 0.35, 0.24, 0.19, 0.24, 0xd63a3a, 0xf5d36b],
    [0.42, 0.22, -0.4, 0.22, 0.17, 0.22, 0x2e9e57, 0xd63a3a],
    [0.1, 0.36, 0.1, 0.17, 0.14, 0.17, 0x2f6fd6, 0xe3e7ef],
    [-0.52, 0.02, 0.5, 0.14, 0.22, 0.14, 0xf4f7fc, 0xd63a3a],
  ]) {
    const geschenk = baueGeschenk({ b, h, t, farbe, band });
    geschenk.position.set(x, 0, z);
    geschenk.rotation.y = ry;
    titleGroup.add(geschenk);
  }
  const mann = baueSchneemann({ groesse: 0.8 });
  mann.position.set(2.3, 0, 0.35);
  mann.rotation.y = -0.7;
  titleGroup.add(mann);
  for (const [x, z, h, samen] of [[-1.5, 0.9, 0.8, 3], [3.35, -0.05, 1.1, 7], [3.95, 0.6, 0.7, 9]]) {
    const tanne = baueTannenbaum({ hoehe: h, samen, schnee: true, topf: false, kugeln: false, lichter: false, stern: false });
    tanne.position.set(x, 0, z);
    titleGroup.add(tanne);
  }
  const haken = [-1.3, 0.35, 2.0, 3.65, 5.3].map((x) => new THREE.Vector3(x, 2.02, -0.2));
  const kette = baueLichterkette(haken, { durchhang: 0.28, abstand: 0.22, groesse: 0.8, leucht: st.leucht, glanz: st.glanz, glanzGroesse: 0.28 });
  titleGroup.add(kette);
  takte.push(...kette.userData.takte);
  const [lichtFarbe, lichtStaerke, lx, ly, lz] = st.licht;
  const licht = new THREE.PointLight(lichtFarbe, lichtStaerke, 5.5, 2);
  licht.position.set(lx, ly, lz);
  titleGroup.add(licht);
  const flocken = baueSchneefall({ anzahl: st.flocken, min: new THREE.Vector3(-1.4, 0, -0.15), max: new THREE.Vector3(4.4, 2.6, 1.5) });
  titleGroup.add(flocken);
  let zeit = 0;
  titleGroup.userData.tick = (dt) => {
    zeit += dt;
    for (const t of takte) t(zeit);
    flocken.userData.tick(dt);
  };
}

function buildTitleScene() {
  waffenAnzeigeSetzen();
  removeTitleScene();
  titleGroup = new THREE.Group();
  const st = winter() ? WINTER_MENUE : null;
  titleWinter = !!st;
  winterLook();

  const cv2 = document.createElement('canvas');
  cv2.width = 2048;
  cv2.height = 860;
  const c2 = cv2.getContext('2d');
  const rr = (x, y, w, h, r) => {
    c2.beginPath();
    c2.moveTo(x + r, y);
    c2.arcTo(x + w, y, x + w, y + h, r);
    c2.arcTo(x + w, y + h, x, y + h, r);
    c2.arcTo(x, y + h, x, y, r);
    c2.arcTo(x, y, x + w, y, r);
    c2.closePath();
  };
  c2.fillStyle = '#7e523f';
  c2.fillRect(0, 0, 2048, 860);
  const bh = 86;
  const bcols = ['#b0755a', '#a86e54', '#b57a5f', '#9e6750', '#ab7257'];
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let y = -10, row = 0; y < 860; y += bh, row++) {
    let x = row % 2 === 0 ? -40 : -140;
    while (x < 2048) {
      const w = 160 + rnd() * 110;
      rr(x + 6, y + 6, w - 12, bh - 12, 16);
      c2.fillStyle = bcols[(rnd() * bcols.length) | 0];
      c2.fill();

      c2.save();
      c2.clip();
      c2.fillStyle = 'rgba(255,255,255,0.09)';
      c2.fillRect(x, y, w, 22);
      c2.fillStyle = 'rgba(0,0,0,0.10)';
      c2.fillRect(x, y + bh - 24, w, 24);
      c2.restore();
      x += w;
    }
  }

  const PXM = 2048 / 10;
  const W2C = (wx, wy) => [(wx + 4.2) * PXM, 860 - wy * PXM];
  const drawSplat = (wx, wy, wr, col) => {
    const [sx, sy] = W2C(wx, wy);
    const r = wr * PXM;
    c2.fillStyle = col;
    c2.beginPath();
    c2.arc(sx, sy, r * 0.72, 0, 7);
    c2.fill();
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + rnd() * 0.8;
      const d = r * (0.42 + rnd() * 0.36);
      c2.beginPath();
      c2.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.85, r * (0.24 + rnd() * 0.2), 0, 7);
      c2.fill();
    }
    const nd = 3 + ((rnd() * 3) | 0);
    for (let i = 0; i < nd; i++) {
      const dx = sx + (rnd() - 0.5) * r * 1.5;
      const top = sy + r * (0.15 + rnd() * 0.3);
      const len = Math.min(r * (0.7 + rnd() * 1.9), 855 - top);
      const w = r * (0.09 + rnd() * 0.07);
      c2.beginPath();
      c2.moveTo(dx - w, top);
      c2.lineTo(dx - w, top + len);
      c2.arc(dx, top + len, w, Math.PI, 0, true);
      c2.lineTo(dx + w, top);
      c2.closePath();
      c2.fill();
      if (rnd() > 0.45) {
        c2.beginPath();
        c2.arc(dx, Math.min(top + len + w * (2.5 + rnd() * 2.5), 850), w * 1.25, 0, 7);
        c2.fill();
      }
    }
  };
  const kleckse = st ? ['#2e9e57', '#d93a3a', '#2e9e57', '#f2c14e', '#d93a3a'] : ['#7ac943', '#2eb8a8', '#7ac943', '#7d3fb8', '#e84393'];
  drawSplat(-1.35, 0.62, 0.36, kleckse[0]);
  drawSplat(-0.5, 1.42, 0.68, kleckse[1]);
  drawSplat(1.15, 1.15, 0.78, kleckse[2]);
  drawSplat(2.65, 1.3, 0.7, kleckse[3]);
  drawSplat(3.9, 0.8, 0.45, kleckse[4]);
  if (st && st.wand) {
    c2.fillStyle = st.wand;
    c2.fillRect(0, 0, 2048, 860);
  }

  titleTex = new THREE.CanvasTexture(cv2);
  titleTex.colorSpace = THREE.SRGBColorSpace;
  titleTex.generateMipmaps = false;
  titleTex.minFilter = THREE.LinearFilter;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.2), new THREE.MeshStandardMaterial({ map: titleTex, roughness: 1 }));
  wall.position.set(0.8, 2.1, -0.25);
  titleGroup.add(wall);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), new THREE.MeshStandardMaterial({ color: st ? st.boden : 0xd9b483, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0.8, 0, 4.6);
  titleGroup.add(ground);

  const bushMats = [
    new THREE.MeshStandardMaterial({ color: 0x5da03c, roughness: 1, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0x4c8a30, roughness: 1, flatShading: true }),
  ];
  const CLUSTERS = [
    [[-1.15, 0.5, 0.36, 0], [-0.82, 0.62, 0.26, 1], [-1.42, 0.72, 0.2, 1]],
    [[-1.95, 1.1, 0.5, 0], [-1.6, 1.35, 0.3, 1]],
    [[2.35, 0.55, 0.3, 0], [2.62, 0.68, 0.2, 1]],
    [[3.6, 0.9, 0.42, 0], [3.3, 1.05, 0.24, 1]],
  ];
  for (const cluster of st ? [] : CLUSTERS) {
    for (const [bx, bz, s, m] of cluster) {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), bushMats[m]);
      bush.position.set(bx, s * 0.72, bz);
      bush.rotation.y = rnd() * 3;
      titleGroup.add(bush);
    }
  }
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb9a077, roughness: 1, flatShading: true });
  for (const [px, pz, s] of st ? [] : [[-0.35, 0.85, 0.06], [0.15, 1.3, 0.045], [1.9, 0.7, 0.07], [2.05, 1.5, 0.05], [-0.9, 1.6, 0.055]]) {
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), stoneMat);
    st.position.set(px, s * 0.6, pz);
    st.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    titleGroup.add(st);
  }

  setMenuLighting();
  if (st) {
    hemi.color.setHex(st.hemi[0]);
    hemi.groundColor.setHex(st.hemi[1]);
    hemi.intensity = st.hemi[2];
    key.color.setHex(st.key[0]);
    key.intensity = st.key[1];
    fill.intensity = st.fill;
    winterTitel(st);
  } else titleGroup.add(new THREE.HemisphereLight(0xfff3da, 0xcf9c63, 0.55));

  const glowCv = document.createElement('canvas');
  glowCv.width = glowCv.height = 256;
  const gc = glowCv.getContext('2d');
  const grad = gc.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 226, 168, 0.42)');
  grad.addColorStop(1, 'rgba(255, 210, 140, 0)');
  gc.fillStyle = grad;
  gc.fillRect(0, 0, 256, 256);
  const glowTex = new THREE.CanvasTexture(glowCv);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: st ? st.sonne[0] : 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: st ? st.sonne[1] : 0.4 }));
  halo.position.set(-1.7, 2.5, 0.5);
  halo.scale.setScalar(5.5);
  titleGroup.add(halo);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: st ? st.sonne[0] : 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: st ? st.sonne[2] : 0.85 }));
  core.position.set(-2.5, 3.1, 0.65);
  core.scale.setScalar(2.4);
  titleGroup.add(core);

  scene.add(titleGroup);
  scene.background.setHex(st ? st.himmel : 0xa8cae2);

  character.root.visible = true;
  character.root.rotation.x = 0;
  character.root.position.set(1.15, 0, 0.2);
  character.root.rotation.y = -0.32;
  menuPose();
  paintRainbow();

  controls.enabled = true;
  controls.minDistance = 1.4;
  controls.maxDistance = 3.4;
  controls.minAzimuthAngle = -0.45;
  controls.maxAzimuthAngle = 0.4;
  controls.minPolarAngle = 1.15;
  controls.maxPolarAngle = 1.68;
  menuKamera();
}

function menuPose() {
  const D2 = Math.PI / 180;
  character.setCustomPose({ name: 'Chill', rot: {
    head: [0, -10 * D2, -7 * D2],
    chest: [0, 0, 2 * D2],
    uArmL: [-32 * D2, 0, 30 * D2], fArmL: [-92 * D2, 0, 30 * D2],
    uArmR: [-32 * D2, 0, -30 * D2], fArmR: [-92 * D2, 0, -30 * D2],
    thighL: [0, 0, 4 * D2],
    thighR: [-6 * D2, 0, -8 * D2],
  } });
}

function menuKamera() {
  controls.target.set(0.55, 0.8, 0.1);
  camera.position.set(-0.35, 0.66, 2.35);
}

function removeTitleScene() {
  if (!titleGroup) return;
  scene.remove(titleGroup);
  titleGroup.traverse((o) => {
    if (o.isMesh || o.isSprite || o.isPoints) {
      if (o.isMesh || o.isPoints) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
  titleGroup = null;
  titleTex = null;
}

function goHome() {
  releaseLook();
  sucherWunsch = false;
  netDisconnect();
  cgRoomLeft();
  clearPuppets();
  netRound = null;
  cgGameplayStop();
  cleanupMatch();
  vorbauVerwerfen();
  if (level) {
    scene.remove(level.group);
    if (!level.cached) disposeLevel(level);
    level = null;
  }
  phase = 'home';
  setGameUI({});
  updateHomeStats();
  show(null);
  $('homeScreen').classList.remove('hidden');
  $('startNowBtn').classList.add('hidden');
  buildTitleScene();
  releaseLook();
  controls.enabled = true;
  setTimeout(releaseLook, 60);
}

function findMatch() {
  audio();
  loadStepSound();
  sClick();
  cleanupMatch();
  removeTitleScene();
  clearPaint();
  $('homeScreen').classList.add('hidden');
  show(null);
  enterLobbyScene();
  lobby = null;
  netRound = null;
  requestLook();
  if (new URLSearchParams(location.search).has('map')) {
    $('lobbyBar').classList.remove('hidden', 'go');
    startOfflineLobby();
    return;
  }
  lobbyBanner({ label: 'Connecting…' });
  $('lobbyBar').classList.remove('hidden', 'go');
  netDisconnect();
  clearPuppets();
  if (netRoomId != null) cgRoomLeft();
  let room = pendingRoom;
  pendingRoom = null;
  const priv = wantPrivate;
  wantPrivate = false;
  const fresh = forceNewRoom;
  forceNewRoom = false;
  const quiet = rejoinAttempt;
  rejoinAttempt = false;
  if (room == null && !fresh && !inviteParamUsed && cgReady) {
    inviteParamUsed = true;
    try {
      const rp = cg().game.getInviteParam('room');
      if (rp) room = Number(rp);
    } catch (e) {}
  }
  netConnect(netName(), room, onNetMsg, (reason) => {
    if (phase !== 'lobby') return;
    if (room != null && (reason === 'full' || reason === 'started' || reason === 'gone' || reason === 'version')) {
      if (!quiet) toast(reason === 'full' ? 'That room is full' : reason === 'started' ? 'That match already started' : reason === 'version' ? 'That room runs on another game version' : 'That room no longer exists', 'cross');
      pendingRoom = null;
      lastRoomId = null;
      setTimeout(() => {
        if (phase !== 'lobby') return;
        if (priv || lastRoomPrivate) wantPrivate = true;
        findMatch();
      }, 1400);
      return;
    }
    toast('Offline — playing with bots');
    startOfflineLobby();
  }, priv, Object.assign({ k: kartenPool().map((m) => m.builder), s: sucherWunsch && !priv ? 1 : 0 }, statKennung()));
}

const lobbyLevels = {};
function enterLobbyScene() {
  vorbauVerwerfen();
  if (level) {
    scene.remove(level.group);
    if (!level.cached) disposeLevel(level);
  }
  setMapSeed(0x59a2d);
  const lobbyArt = winter() ? 'nordpol' : 'yard';
  if (!lobbyLevels[lobbyArt]) {
    lobbyLevels[lobbyArt] = MAP_BUILDERS[lobbyArt]();
    lobbyLevels[lobbyArt].cached = true;
  }
  level = lobbyLevels[lobbyArt];
  scene.add(level.group);
  scene.background.setHex(level.bg);
  setMatchLighting();
  phase = 'lobby';
  character.root.visible = true;
  const sp0 = level.spawnPoints[0];
  character.root.position.set(sp0[0], 0, sp0[1]);
  character.root.rotation.y = Math.PI;
  playPose(0, true);
  setColor(level.colors[0]);
  paintMode = false;
  $('hkE').classList.remove('active');
  controls.enabled = true;
  controls.minDistance = 1.2;
  look.dist = 4.2;
  controls.target.set(sp0[0], CHAR_EYE, sp0[1]);
  camera.position.set(sp0[0], IS_TOUCH ? 2.3 : 1.7, sp0[1] + (IS_TOUCH ? 5.7 : 4.05));
  setGameUI({ hotkeys: true });
}

const thumbCache = {};

function mapThumb(builder) {
  if (winter()) {
    const u = vorschauBild('karte', builder);
    if (u) return u;
  }
  const schluessel = builder + (winter() ? '*' : '');
  if (thumbCache[schluessel]) return thumbCache[schluessel];
  const build = MAP_BUILDERS[builder];
  if (!build) return null;
  setMapSeed(0x5eed);
  const lvl = build();
  if (lvl.roofY) {
    lvl.group.traverse((o) => {
      if ((o.isMesh && o.position.y > lvl.roofY) || o.isPoints) o.visible = false;
    });
  }
  const tmpScene = new THREE.Scene();
  if (lvl.bg != null) tmpScene.background = new THREE.Color(lvl.bg);
  tmpScene.add(new THREE.HemisphereLight(0xffffff, 0x9296a0, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 0.55);
  key.position.set(5, 12, 7);
  tmpScene.add(key);
  tmpScene.add(lvl.group);
  const cam = new THREE.PerspectiveCamera(54, 224 / 140, 0.1, 400);
  if (lvl.thumb) {
    cam.position.set(lvl.thumb.pos[0], lvl.thumb.pos[1], lvl.thumb.pos[2]);
    cam.lookAt(lvl.thumb.look[0], lvl.thumb.look[1], lvl.thumb.look[2]);
  } else {
    const b = lvl.bounds;
    const cx = (b.min.x + b.max.x) / 2;
    const cz = (b.min.z + b.max.z) / 2;
    const span = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
    cam.position.set(cx + span * 0.34, span * 0.66, cz + span * 0.6);
    cam.lookAt(cx, 0, cz);
  }
  const rt = new THREE.WebGLRenderTarget(224, 140);
  const prevRT = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(tmpScene, cam);
  const px = new Uint8Array(224 * 140 * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, 224, 140, px);
  renderer.setRenderTarget(prevRT);
  const lut = new Uint8Array(256);
  for (let i = 0; i < 256; i++) lut[i] = Math.round(Math.pow(i / 255, 1 / 2.2) * 255);
  for (let i = 0; i < px.length; i += 4) {
    px[i] = lut[px[i]];
    px[i + 1] = lut[px[i + 1]];
    px[i + 2] = lut[px[i + 2]];
  }
  const cv = document.createElement('canvas');
  cv.width = 224;
  cv.height = 140;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(224, 140);
  for (let y = 0; y < 140; y++) {
    img.data.set(px.subarray((139 - y) * 224 * 4, (140 - y) * 224 * 4), y * 224 * 4);
  }
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL();
  rt.dispose();
  for (const t of lvl.textures || []) t.dispose();
  lvl.group.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.dispose) o.material.dispose();
    }
  });
  thumbCache[schluessel] = url;
  return url;
}

function lobbyBanner(o) {
  const cfg = mapCfgFor(o.map);
  $('lobMap').textContent = o.label || (cfg ? cfg.name.split(' ').map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(' ') : 'Random');
  const thumbEl = $('lobThumb');
  if (cfg) {
    if (thumbEl.dataset.b !== cfg.builder) {
      const u = mapThumb(cfg.builder);
      if (u) {
        thumbEl.src = u;
        thumbEl.dataset.b = cfg.builder;
      }
    }
    thumbEl.classList.toggle('hidden', thumbEl.dataset.b !== cfg.builder);
  } else {
    thumbEl.classList.add('hidden');
    thumbEl.dataset.b = '';
  }
  const max = raumGroesse();
  const st = $('lobStatus');
  const countdown = o.cd != null && o.cd > 0;
  st.classList.toggle('cd', countdown);
  st.classList.toggle('bald', countdown && o.cd <= 5.2);
  st.classList.toggle('hidden', !countdown && o.players == null);
  if (countdown) st.innerHTML = '<small>STARTS IN</small><b>' + Math.ceil(o.cd) + 's</b>';
  else if (o.players != null) {
    let punkte = '';
    if (max <= 10) for (let i = 0; i < max; i++) punkte += '<i' + (i < o.players ? ' class="an"' : '') + '></i>';
    st.innerHTML = (punkte ? '<span class="lob-punkte">' + punkte + '</span>' : '') + '<small>' + o.players + '/' + max + ' PLAYERS</small>';
  }
  lobbyPlatz();
}

function lobbyPlatz() {
  const bar = $('lobbyBar');
  let s = 1;
  if (document.documentElement.classList.contains('hasad') && bar.offsetWidth) {
    const platz = (window.innerWidth - 320) / 2 - 28;
    if (bar.offsetWidth > platz) s = Math.max(0.5, platz / bar.offsetWidth);
  }
  bar.style.setProperty('--lb', s.toFixed(3));
  malPlatz();
}

function startOfflineLobby() {
  const queue = [];
  while (queue.length < 4) {
    const n = randUser();
    if (n !== netName() && !queue.includes(n)) queue.push(n);
  }
  const forced = new URLSearchParams(location.search).get('map');
  const pool = kartenPool();
  const mapCfg = mapCfgFor(forced) || pool[(Math.random() * pool.length) | 0];
  lobby = { names: [netName()], queue, t: 0, next: 1.2 + Math.random() * 1.2, countdown: -1, lastN: -1, mapCfg };
  lobbyBanner({ map: mapCfg.builder, players: 1 });
  toast('Warm up! Paint & climb while the lobby fills', 'paint');
}

function spawnLobbyBot(name, idx) {
  const bot = botAnlegen(level, 0.5, name);
  initBotSkin(bot);
  const sp = level.spawnPoints[(idx + 1) % level.spawnPoints.length];
  bot.root.position.set(sp[0], 0, sp[1]);
  bot.root.rotation.y = Math.random() * Math.PI * 2;
  setActorTag(bot, '#ffffff');
  bot.root.add(bot.tag);
  bot.ai = { state: 'lobby', t: 0.5 + Math.random() * 1.5, target: null };
  scene.add(bot.root);
  bots.push(bot);
}

function updateLobbyBots(dt) {
  for (const bot of bots) {
    const ai = bot.ai;
    if (!ai || ai.state !== 'lobby') continue;
    if (ai.target) {
      bot.char.setWalking(1);
      if (walkTo(bot, ai.target[0], ai.target[1], 2.4, dt) !== 'moving') {
        ai.target = null;
        ai.t = 0.8 + Math.random() * 2.2;
        const roll = Math.random();
        if (roll < 0.25) bot.char.setPose(BOT_POSES[(Math.random() * BOT_POSES.length) | 0]);
        else if (roll < 0.5 && !bot.sucherKosmetik) paintBotRandom(bot);
      }
    } else {
      bot.char.setWalking(0);
      ai.t -= dt;
      if (ai.t <= 0) {
        bot.char.setPose(0);
        const wp = level.patrol[(Math.random() * level.patrol.length) | 0];
        ai.target = [wp[0] + (Math.random() - 0.5) * 1.5, wp[1] + (Math.random() - 0.5) * 1.5];
      }
    }
  }
}

function updateLobby(dt) {
  if (!lobby) return;
  if (lobby.countdown < 0) {
    lobby.t += dt;
    if (lobby.t >= lobby.next && lobby.names.length < 5) {
      const name = lobby.queue.shift();
      lobby.names.push(name);
      lobby.next = lobby.t + 1.0 + Math.random() * 1.6;
      sJoin();
      spawnLobbyBot(name, lobby.names.length - 2);
      toast(name + ' joined!', 'private');
      lobbyBanner({ map: lobby.mapCfg.builder, players: lobby.names.length });
    }
    if (lobby.names.length === 5) {
      lobby.countdown = 15;
      lobby.lastN = -1;
      $('lobbyBar').classList.add('go');
    }
  } else {
    lobby.countdown -= dt;
    const n = Math.ceil(lobby.countdown);
    if (n !== lobby.lastN && n > 0) {
      lobby.lastN = n;
      if (n <= 5) sCount();
      lobbyBanner({ map: lobby.mapCfg.builder, players: lobby.names.length, cd: lobby.countdown });
    }
    if (lobby.countdown <= 0) {
      $('lobbyBar').classList.add('hidden');
      assignRoles();
    }
  }
  updateLobbyBots(dt);
}

function roleCardMap(builder) {
  const cfg = builder ? MAPS.find((m) => m.builder === builder) : null;
  const t = $('roleThumb');
  const u = cfg ? mapThumb(cfg.builder) : null;
  if (u) t.src = u;
  t.classList.toggle('hidden', !u);
  $('roleMapName').textContent = cfg ? cfg.name : '';
  $('roleMap').classList.toggle('hidden', !cfg);
}

function rolleTitel(bild, text, dauer) {
  $('roleTitle').innerHTML = '<img src="./assets/' + bild + '.png" alt="" /><b>' + text + '</b>';
  $('roleCard').style.setProperty('--rdauer', dauer + 's');
}

function assignRoles() {
  releaseLook();
  matchSeekerIdx = sucherWunsch ? 0 : (Math.random() * 5) | 0;
  sucherWunsch = false;
  youAreSeeker = matchSeekerIdx === 0;
  phase = 'role';
  roleT = 2.4;
  const card = $('roleCard');
  card.classList.remove('seeker', 'hider');
  card.classList.add(youAreSeeker ? 'seeker' : 'hider');
  if (youAreSeeker) {
    rolleTitel('seeker_icon', 'YOU ARE THE SEEKER', roleT);
    $('roleText').innerHTML = '4 hiders painted themselves into the wall.<br>Find them all before the time runs out!';
  } else {
    rolleTitel('chameleon_icon', 'YOU ARE A HIDER', roleT);
    $('roleText').innerHTML = 'Seeker: <b>' + lobby.names[matchSeekerIdx] + '</b><br>Paint yourself into the wall — 75 seconds!';
  }
  sGo();
  show('roleCard');
  const forced = new URLSearchParams(location.search).get('map');
  const pool = kartenPool();
  matchMapCfg = mapCfgFor(forced) || (lobby && lobby.mapCfg) || pool[(Math.random() * pool.length) | 0];
  roleCardMap(matchMapCfg.builder);
  const cfg = matchMapCfg;
  nextMapPromise = new Promise((ok) => {
    setTimeout(() => {
      if (phase !== 'role' || matchMapCfg !== cfg || cfg.type !== 'kit') return ok(null);
      const t0 = performance.now();
      setMapSeed((Math.random() * 4294967296) >>> 0);
      const lvl = MAP_BUILDERS[cfg.builder]();
      const t1 = performance.now();
      versteckeVorab(lvl);
      const t2 = performance.now();
      shaderVorbereiten(lvl).then(() => {
        vorabZeiten = { map: t1 - t0, verstecke: t2 - t1, shader: performance.now() - t2 };
        ok(lvl);
      });
    }, 400);
  });
}
let vorabZeiten = null;

const shaderHalter = {};
function shaderProben() {
  const g = new THREE.Group();
  const kan = waffenProto();
  if (kan) g.add(kan.clone(true));
  if (characterMesh && characterMesh.skeleton) {
    if (!shaderHalter.umrandung) shaderHalter.umrandung = umrandungMaterial('#e0352f', 3);
    for (const mat of [shaderHalter.umrandung, maskMat]) {
      const m = new THREE.SkinnedMesh(characterMesh.geometry, mat);
      m.bind(characterMesh.skeleton, characterMesh.bindMatrix);
      g.add(m);
    }
  }
  if (winter()) {
    schneeKugelBereit();
    g.add(new THREE.Mesh(schneeKugelGeo, schneeKugelMat));
    if (!shaderHalter.flocken) shaderHalter.flocken = new THREE.PointsMaterial({ color: 0xeef6fa, size: 0.08, map: flockenTextur(), transparent: true, opacity: 0.8, depthWrite: false });
    g.add(new THREE.Points(new THREE.BufferGeometry(), shaderHalter.flocken));
  }
  return g;
}
const TEXTUR_FELDER = ['map', 'alphaMap', 'emissiveMap', 'specularMap', 'normalMap', 'bumpMap', 'aoMap', 'lightMap', 'roughnessMap', 'metalnessMap'];
function texturenVorladen(gruppe) {
  const gesehen = new Set();
  gruppe.traverse((o) => {
    const mats = !o.material ? [] : Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      for (const k of TEXTUR_FELDER) {
        const t = m[k];
        if (t && t.isTexture && !gesehen.has(t)) {
          gesehen.add(t);
          renderer.initTexture(t);
        }
      }
    }
  });
}
function versteckeVorab(lvl) {
  const alt = { level, spotsLevelRef, navGraph, navLevelRef };
  try {
    level = lvl;
    ensureSpots();
    lvl.vorabNav = navLevelRef === lvl ? navGraph : null;
  } catch (err) {
    console.warn('[verstecke]', err);
  } finally {
    level = alt.level;
    spotsLevelRef = alt.spotsLevelRef;
    navGraph = alt.navGraph;
    navLevelRef = alt.navLevelRef;
  }
}
function shaderVorbereiten(lvl) {
  try {
    texturenVorladen(lvl.group);
  } catch (err) {
    console.warn('[texturen]', err);
  }
  const ziele = [lvl.group, shaderProben()];
  if (character) ziele.push(character.root);
  const warten = [];
  try {
    for (const z of ziele) warten.push(renderer.compileAsync(z, camera, scene));
    const alt = renderer.getRenderTarget();
    renderer.setRenderTarget(scanRT);
    try {
      for (const z of ziele) warten.push(renderer.compileAsync(z, hunterCam, scene));
    } finally {
      renderer.setRenderTarget(alt);
    }
  } catch (err) {
    console.warn('[shader]', err);
  }
  return Promise.race([Promise.all(warten), new Promise((ok) => setTimeout(ok, 4000))]).catch(() => {});
}
function sichtbarNachShader(lvl) {
  lvl.group.visible = false;
  shaderVorbereiten(lvl).then(() => {
    if (level !== lvl) return;
    lvl.group.visible = true;
    rundeMarke('shader');
    rundeMarke('fertig');
  });
}
let vorbau = null;
function vorbauVerwerfen() {
  if (!vorbau) return;
  const v = vorbau;
  vorbau = null;
  if (v.level === level) return;
  scene.remove(v.level.group);
  disposeLevel(v.level);
}
function vorbauStarten() {
  vorbauVerwerfen();
  if (!netRound || !MAP_BUILDERS[netRound.map]) return;
  setMapSeed(netRound.seed);
  const lvl = MAP_BUILDERS[netRound.map]();
  lvl.group.visible = false;
  scene.add(lvl.group);
  vorbau = { schluessel: netRound.map + '|' + netRound.seed, level: lvl };
  shaderVorbereiten(lvl);
}

function rundeNeu() {
  for (const k of Object.keys(rundeMarken)) delete rundeMarken[k];
  rundeMarken.t0 = performance.now();
}
function rundeMarke(name) {
  if (rundeMarken.t0 && !rundeMarken[name]) rundeMarken[name] = performance.now();
}

async function startMatchRound() {
  rundeNeu();
  vorbauVerwerfen();
  let newLevel = await nextMapPromise;
  nextMapPromise = null;
  if (newLevel && vorabZeiten) {
    rundeMarken.vorMap = vorabZeiten.map;
    rundeMarken.vorSpots = vorabZeiten.verstecke;
    rundeMarken.vorShader = vorabZeiten.shader;
  }
  vorabZeiten = null;
  if (!newLevel && matchMapCfg.type === 'kit') {
    setMapSeed((Math.random() * 4294967296) >>> 0);
    newLevel = MAP_BUILDERS[matchMapCfg.builder]();
  }
  rundeMarke('map');
  await shaderVorbereiten(newLevel);
  rundeMarke('shader');
  if (phase !== 'role') {
    disposeLevel(newLevel);
    return;
  }
  for (const b of bots) {
    scene.remove(b.root);
    disposeBot(b);
  }
  bots = [];
  if (level) {
    scene.remove(level.group);
    if (!level.cached) disposeLevel(level);
  }
  level = newLevel;
  if (level.vorabNav !== undefined) {
    navGraph = level.vorabNav;
    navLevelRef = level;
    if (level.allSpots) spotsLevelRef = level;
  }
  scene.add(level.group);
  scene.background.setHex(level.bg !== undefined ? level.bg : 0x1b1f2a);
  setMatchLighting();
  matchXP = 0;
  rundeFarben.clear();
  rundePosen.clear();
  belohnungZuruecksetzen();
  const spots = level.spawnPoints.slice();
  for (let i = spots.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  const hiderBotNames = lobby.names.filter((n, i) => i !== matchSeekerIdx && i !== 0);
  if (youAreSeeker) startSeekerRound(spots, hiderBotNames);
  else startHiderRound(spots, hiderBotNames);
}

function spawnBots(names, spots, skillMin, skillMax) {
  names.forEach((name, i) => {
    const bot = botAnlegen(level, skillMin + Math.random() * (skillMax - skillMin), name);
    initBotSkin(bot);
    bot.root.position.set(spots[i][0], spots[i][2] || 0, spots[i][1]);
    bot.root.rotation.y = Math.random() * Math.PI * 2;
    scene.add(bot.root);
    bots.push(bot);
  });
}

let spotsLevelRef = null;

function navReachable(x, z) {
  ensureNav();
  if (!navGraph) return true;
  const reihe = navGraph.map((g) => [(g.x - x) * (g.x - x) + (g.z - z) * (g.z - z), g]).sort((a, b) => a[0] - b[0]);
  for (const [, g] of reihe) {
    if (navLOS(x, z, g.x, g.z)) return true;
  }
  return false;
}

function groundProbe(x, z) {
  _rayO.set(x, 1.4, z);
  _rayD.set(0, -1, 0);
  colRay.set(_rayO, _rayD);
  colRay.far = 4;
  const hits = treffer(colRay, level.collisionMeshes, false);
  return hits.length ? hits[0].point.y : null;
}

function enclosure(x, z, dirs) {
  let n = 0;
  for (const [dx, dz] of dirs) {
    _rayO.set(x, 0.5, z);
    _rayD.set(dx, 0, dz);
    colRay.set(_rayO, _rayD);
    colRay.far = 3.0;
    if (treffer(colRay, level.collisionMeshes, false).length) n++;
  }
  return n;
}

function generateSpots() {
  const out = [];
  const b = levelBounds();
  const dirs = [];
  for (let i = 0; i < 8; i++) dirs.push([Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]);
  for (let x = b.x0 + 0.5; x <= b.x1 - 0.5; x += 1.2) {
    for (let z = b.z0 + 0.5; z <= b.z1 - 0.5; z += 1.2) {
      const gy0 = groundProbe(x, z);
      if (gy0 === null || gy0 > 0.15) continue;
      let wall = null;
      for (const [dx, dz] of dirs) {
        _rayO.set(x, 0.45, z);
        _rayD.set(dx, 0, dz);
        colRay.set(_rayO, _rayD);
        colRay.far = 1.0;
        const h1 = treffer(colRay, level.collisionMeshes, false);
        if (!h1.length || h1[0].object.userData.keinVersteck) continue;
        if (wall && h1[0].distance >= wall.dist) continue;
        _rayO.set(x, 0.85, z);
        colRay.set(_rayO, _rayD);
        colRay.far = h1[0].distance + 0.2;
        if (!treffer(colRay, level.collisionMeshes, false).length) continue;
        _hitN.copy(h1[0].face.normal).transformDirection(h1[0].object.matrixWorld);
        _hitN.y = 0;
        if (_hitN.lengthSq() < 0.5) continue;
        _hitN.normalize();
        wall = { dist: h1[0].distance, px: h1[0].point.x, pz: h1[0].point.z, nx: _hitN.x, nz: _hitN.z, dx, dz, frei: !!h1[0].object.userData.kletterfrei };
      }
      if (wall) {
        const sx = wall.px + wall.nx * 0.35;
        const sz = wall.pz + wall.nz * 0.35;
        if (out.some((o) => !o.floor && Math.hypot(o.x - sx, o.z - sz) < 0.8)) continue;
        const wy = groundProbe(sx, sz);
        if (wy === null || wy > 0.15) continue;
        if (!navReachable(sx, sz)) continue;
        const q = 0.55 + enclosure(sx, sz, dirs) * 0.025;
        const ry = Math.atan2(wall.nx, wall.nz);
        out.push({ x: sx, z: sz, ry, q, gen: 1 });
        let tall = true;
        for (const hy of [1.5, 2.1]) {
          _rayO.set(x, hy, z);
          _rayD.set(wall.dx, 0, wall.dz);
          colRay.set(_rayO, _rayD);
          colRay.far = wall.dist + 0.25;
          if (!treffer(colRay, level.collisionMeshes, false).length) tall = false;
        }
        if (tall && !wall.frei && (!level.roofY || level.roofY > 2.4) && Math.random() < 0.35) {
          out.push({ x: sx, z: sz, ry, cy: 0.7 + Math.random() * 0.45, q: q + 0.08, gen: 1 });
        }
      } else {
        const ry = Math.random() * Math.PI * 2;
        const dx = -Math.sin(ry), dz = -Math.cos(ry);
        const tx = Math.cos(ry), tz = -Math.sin(ry);
        _rayO.set(x, gy0 + 0.3, z);
        _rayD.set(dx, 0, dz);
        colRay.set(_rayO, _rayD);
        colRay.far = 1.1;
        if (treffer(colRay, level.collisionMeshes, false).length) continue;
        let flat = true;
        for (const [ox, oz] of [[dx * 0.5, dz * 0.5], [dx, dz], [tx * 0.25, tz * 0.25], [-tx * 0.25, -tz * 0.25]]) {
          const gyp = groundProbe(x + ox, z + oz);
          if (gyp === null || Math.abs(gyp - gy0) > 0.06) { flat = false; break; }
        }
        if (!flat) continue;
        if (!navReachable(x, z)) continue;
        out.push({ x, z, ry, floor: 1, q: 0.42 + enclosure(x, z, dirs) * 0.035, gen: 1 });
      }
    }
  }
  return out;
}

const spotsCache = new Map();
function spotsImFreien(spots) {
  const seiten = new Map();
  for (const m of level.collisionMeshes || []) {
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (mat && !seiten.has(mat)) {
        seiten.set(mat, mat.side);
        mat.side = THREE.DoubleSide;
      }
    }
  }
  const frei = spots.filter((s) => {
    _rayO.set(s.x, (s.cy || 0) + 0.45, s.z);
    _rayD.set(0, 1, 0);
    colRay.set(_rayO, _rayD);
    colRay.far = 12;
    const h = treffer(colRay, level.collisionMeshes || [], false);
    if (!h.length || !h[0].face) return true;
    return _hitN.copy(h[0].face.normal).transformDirection(h[0].object.matrixWorld).y <= 0.5;
  });
  for (const [mat, side] of seiten) mat.side = side;
  return frei;
}
const _spotLokal = new THREE.Vector3();
function spotsAusserhalbKoerper(spots) {
  const koerper = (level.collisionMeshes || []).filter((m) => m.geometry && (m.geometry.type === 'BoxGeometry' || m.geometry.type === 'CylinderGeometry'));
  for (const m of koerper) m.updateWorldMatrix(true, false);
  const inv = koerper.map((m) => new THREE.Matrix4().copy(m.matrixWorld).invert());
  return spots.filter((s) => {
    for (let i = 0; i < koerper.length; i++) {
      const m = koerper[i];
      _spotLokal.set(s.x, (s.cy || 0) + 0.45, s.z).applyMatrix4(inv[i]);
      const p = m.geometry.parameters;
      if (Math.abs(_spotLokal.y) >= p.height / 2) continue;
      if (m.geometry.type === 'BoxGeometry') {
        if (Math.abs(_spotLokal.x) < p.width / 2 + 0.08 && Math.abs(_spotLokal.z) < p.depth / 2 + 0.08) return false;
      } else if (Math.hypot(_spotLokal.x, _spotLokal.z) < Math.max(p.radiusTop, p.radiusBottom) + 0.08) return false;
    }
    return true;
  });
}

function ensureSpots() {
  if (spotsLevelRef === level) return;
  spotsLevelRef = level;
  const key = (level.name || '?') + (level.winter ? '*' : '');
  if (!spotsCache.has(key)) spotsCache.set(key, spotsAusserhalbKoerper(spotsImFreien(generateSpots())));
  level.allSpots = spotsImFreien(level.hideSpots || []).concat(spotsCache.get(key));
}

function pickWeighted(pool) {
  let tot = 0;
  for (const s of pool) tot += s.q * s.q;
  let r = Math.random() * tot;
  for (const s of pool) {
    r -= s.q * s.q;
    if (r <= 0) return s;
  }
  return pool[pool.length - 1];
}

function spotColors(s) {
  const bx = -Math.sin(s.ry), bz = -Math.cos(s.ry);
  const cols = [];
  const firstAlbedo = (hits) => {
    for (const hh of hits) {
      const c = botPaintFromHit(hh);
      if (c) return c;
    }
    return null;
  };
  if (s.floor) {
    for (const off of [0.15, 0.6]) {
      _rayO.set(s.x + bx * off, 1.4, s.z + bz * off);
      _rayD.set(0, -1, 0);
      colRay.set(_rayO, _rayD);
      colRay.far = 3;
      const c = firstAlbedo(treffer(colRay, farbZiele(), true));
      if (c && !cols.includes(c)) cols.push(c);
    }
    return cols.length ? cols : ['#ffffff'];
  }
  for (const hy of s.cy ? [s.cy + 0.55, s.cy + 0.2] : [0.55, 0.25]) {
    _rayO.set(s.x, hy, s.z);
    _rayD.set(bx, 0, bz);
    colRay.set(_rayO, _rayD);
    colRay.far = 2.2;
    const c = firstAlbedo(treffer(colRay, farbZiele(), true));
    if (c && !cols.includes(c)) cols.push(c);
  }
  for (const c of s.colors || []) {
    if (cols.length < 3 && !cols.includes(c)) cols.push(c);
  }
  return cols.length ? cols : ['#ffffff'];
}

function snapHiderFlush(bot, s) {
  const tryDir = (bx, bz) => {
    for (const hy of s.snapHoehe ? [s.snapHoehe] : [0.5, 0.25]) {
      _rayO.set(s.x - bx * 0.6, hy, s.z - bz * 0.6);
      _rayD.set(bx, 0, bz);
      colRay.set(_rayO, _rayD);
      colRay.far = 3;
      const hits = treffer(colRay, level.collisionMeshes, false);
      if (hits.length) return hits[0];
    }
    return null;
  };
  let bx = -Math.sin(s.ry), bz = -Math.cos(s.ry);
  let h = tryDir(bx, bz);
  if (!h) {
    h = tryDir(-bx, -bz);
    if (h) {
      bx = -bx;
      bz = -bz;
      s.ry = Math.atan2(-bx, -bz);
      bot.root.rotation.y = s.ry;
    }
  }
  if (h) {
    bot.root.position.x = h.point.x - bx * 0.095;
    bot.root.position.z = h.point.z - bz * 0.095;
  }
}

function assignHideSpots() {
  ensureSpots();
  rundeMarke('verstecke');
  let spots = (level.allSpots || level.hideSpots || []).slice();
  const bySkill = bots.slice().sort((a, b) => b.skill - a.skill);
  let floorLeft = Math.min(Math.round(bySkill.length / 2), spots.filter((s) => s.floor).length);
  let remaining = bySkill.length;
  for (const bot of bySkill) {
    let spot = null;
    if (spots.length) {
      const wantFloor = floorLeft > 0 && Math.random() < floorLeft / remaining;
      let pool = spots.filter((s) => !!s.floor === wantFloor);
      if (!pool.length) pool = spots;
      const src = pickWeighted(pool);
      if (src.floor) floorLeft--;
      spots = spots.filter((s) => s !== src && Math.hypot(s.x - src.x, s.z - src.z) > 2.2);
      const tx = Math.cos(src.ry), tz = -Math.sin(src.ry);
      const j = (Math.random() - 0.5) * (src.streuung || (src.cy ? 0.4 : src.gen ? 0.5 : 0.9));
      spot = { x: src.x + tx * j, z: src.z + tz * j, ry: src.ry, colors: src.colors, q: src.q, cy: src.cy, floor: src.floor, snapHoehe: src.snapHoehe };
    }
    remaining--;
    const wander = [];
    const n = 1 + ((Math.random() * 2) | 0);
    const nah = spot ? level.patrol.filter((p) => Math.hypot(p[0] - spot.x, p[1] - spot.z) < 14) : [];
    const wegpunkte = nah.length >= 2 ? nah : level.patrol;
    for (let i = 0; i < n; i++) {
      const wp = wegpunkte[(Math.random() * wegpunkte.length) | 0];
      wander.push([wp[0] + (Math.random() - 0.5) * 1.2, wp[1] + (Math.random() - 0.5) * 1.2]);
    }
    bot.ai = {
      state: 'wander',
      t: 0.4 + Math.random() * 1.6,
      wander,
      spot,
      paintT: 0,
      paintDur: 18 + (1 - bot.skill) * 10,
    };
    planBotPaint(bot, spot ? spotColors(spot) : [level.colors[(Math.random() * level.colors.length) | 0]], spot);
  }
}

function updateHiderBots(dt) {
  for (const bot of bots) {
    const ai = bot.ai;
    if (!ai || ai.state === 'hide' || bot.found) continue;
    if (ai.state === 'wander') {
      if (phase === 'paint' && paintT < 22 && ai.wander.length) {
        ai.wander.length = 0;
        ai.t = 0;
      }
      if (ai.t > 0) {
        ai.t -= dt;
        bot.char.setWalking(0);
        continue;
      }
      const wp = ai.wander[0];
      if (!wp) {
        ai.state = 'goto';
        continue;
      }
      bot.char.setWalking(1);
      if (followPath(bot, ai, wp[0], wp[1], 2.4, dt) !== 'moving') {
        ai.wander.shift();
        ai.t = 0.5 + Math.random() * 1.2;
      }
    } else if (ai.state === 'goto') {
      const s = ai.spot;
      if (!s) {
        ai.state = 'paint';
        continue;
      }
      bot.char.setWalking(1);
      const res = followPath(bot, ai, s.x, s.z, 2.64, dt);
      if (res === 'stuck') {
        ai.wander = [[bot.root.position.x + (Math.random() - 0.5) * 6, bot.root.position.z + (Math.random() - 0.5) * 6]];
        ai.state = 'wander';
        ai.t = 0;
      } else if (res === 'arrived') {
        bot.root.position.set(s.x, groundHeightAt(s.x, bot.root.position.y + 0.5, s.z), s.z);
        if (!s.floor) snapHiderFlush(bot, s);
        bot.root.rotation.y = s.ry + Math.PI;
        bot.char.setWalking(0);
        if (s.cy) {
          ai.state = 'climb';
          bot.char.setPose(0);
          bot.poseIdx = 0;
        } else {
          if (s.floor) {
            bot.root.rotation.y = s.ry;
            bot.poseIdx = 6;
            bot.char.setPose(6);
          }
          ai.state = 'wait';
          ai.t = 0.5 + Math.random() * 1.5;
        }
      }
    } else if (ai.state === 'climb') {
      bot.char.setWalking(0);
      bot.root.position.y = Math.min(ai.spot.cy, bot.root.position.y + dt * 0.7);
      if (bot.root.position.y >= ai.spot.cy - 0.001) {
        ai.state = 'wait';
        ai.t = 0.5 + Math.random() * 1.5;
      }
    } else if (ai.state === 'wait') {
      bot.char.setWalking(0);
      if (phase === 'paint' && paintT < 5) ai.t = Math.min(ai.t, 0.3);
      ai.t -= dt;
      if (ai.t <= 0) {
        botFill(bot);
        ai.state = 'paint';
      }
    } else if (ai.state === 'paint') {
      bot.char.setWalking(0);
      ai.paintT += dt;
      if (phase === 'paint' && ai.paintDur - ai.paintT > paintT - 3) ai.paintDur = ai.paintT + Math.max(0.5, paintT - 3);
      setBotPaintProgress(bot, ai.paintT / ai.paintDur);
      if (ai.paintT >= ai.paintDur) {
        ai.state = 'hide';
        if (ai.spot && !ai.spot.cy && !ai.spot.floor) bot.root.rotation.y = ai.spot.ry;
      }
    }
  }
}

function snapBotToSpot(bot) {
  const s = bot.ai && bot.ai.spot;
  if (s) {
    bot.root.position.set(s.x, s.cy || groundHeightAt(s.x, 1, s.z), s.z);
    if (!s.floor) snapHiderFlush(bot, s);
    bot.root.rotation.y = s.cy ? s.ry + Math.PI : s.ry;
    if (s.cy) {
      bot.char.setPose(0);
      bot.poseIdx = 0;
    } else if (s.floor) {
      bot.poseIdx = 6;
      bot.char.setPose(6);
    }
  }
  botFill(bot);
  setBotPaintProgress(bot, 1);
  if (bot.ai) bot.ai.state = 'hide';
  bot.char.setWalking(0);
}

function placeBotsHidden() {
  assignHideSpots();
  for (const bot of bots) {
    snapBotToSpot(bot);
    for (let i = 0; i < 90; i++) bot.char.update(1 / 30);
  }
}

function startHiderRound(spots, botNames) {
  clearPaint();
  character.root.visible = true;
  character.root.position.set(spots[0][0], spots[0][2] || 0, spots[0][1]);
  character.root.rotation.y = Math.random() * Math.PI * 2;
  playPose(0, true);
  spawnBots(botNames, spots.slice(1), 0.5, 0.95);
  assignHideSpots();
  rundeMarke('bots');
  for (const b of bots) setActorTag(b, '#ffffff');
  playerActor = { root: character.root, mesh: characterMesh, name: netName(), found: false, susp: 0, isPlayer: true };
  setColor(level.colors[0]);
  rundeMarke('fertig');
  paintT = 75;
  phase = 'paint';
  cgGameplayStart();
  paintMode = false;
  $('hkE').classList.remove('active');
  controls.enabled = true;
  controls.minDistance = 1.2;
  look.dist = 4.2;
  controls.target.set(character.root.position.x, CHAR_EYE, character.root.position.z);
  camera.position.set(character.root.position.x, IS_TOUCH ? 2.3 : 1.7, character.root.position.z + (IS_TOUCH ? 5.7 : 4.05));
  show(null);
  setGameUI({ top: true, hotkeys: true });
  $('hidersN').textContent = '4';
  $('huntersN').textContent = '1';
  toast(IS_TOUCH ? 'Find a spot, then tap Paint!' : 'Click to grab the mouse - find a spot, then [' + keyLabel('KeyE', 'E') + '] to paint!', 'paint');
  requestLook();
}

function startSeekWatch() {
  phase = 'seekWatch';

  toggleEmoteWheel(false);
  character.setWalking(0);

  seekerBot = makeSeekerBot();
  seekerBot.root.position.set(level.seekerSpawn[0], level.seekerSpawn[2] || 0, level.seekerSpawn[1]);
  seekerBot.gun = attachGun(seekerBot.char);
  seekerBot.aim = null;
  seekerBot.invest = null;
  seekerBot.name = lobby.names[matchSeekerIdx];
  setActorTag(seekerBot, null);
  scene.add(seekerBot.root);
  sucherBotEinstellen(seekerBot, 0, 1, bots.length);
  seek = {
    actors: [playerActor, ...bots],
    timer: SEEK_TIME,
    scanT: 0.6,
    spectate: false,
    foundCount: 0,
    grace: 2.5,
  };
  for (const a of seek.actors) {
    a.susp = 0;
    a.suspTh = 0.7 + Math.random() * 0.3 + (a.isPlayer ? 0.5 : 0);
  }
  controls.enabled = true;
  setGameUI({ top: true, hotkeys: true });
  toast(lobby.names[matchSeekerIdx] + ' is hunting - keep hiding, you can still move & paint!', 'seeker');
  sBoss3();
  requestLook();
}
const sBoss3 = () => { blip(120, 0.4, 'sawtooth', 0.12, -30); setTimeout(() => blip(95, 0.5, 'sawtooth', 0.11), 220); };

function endHiderRound() {
  releaseLook();
  const survived = !playerActor.found;
  belohnungFestlegen(false, survived, 0);
  const gutschrift = belohnungGutschreiben();
  const xpGain = gutschrift.xp;
  const splatGewinn = gutschrift.splats;
  phase = 'result';
  setGameUI({});
  const card = $('resultCard');
  card.classList.remove('found', 'survived', 'sucher');
  card.classList.add(survived ? 'survived' : 'found');
  $('resultTitleText').textContent = survived ? 'SURVIVED!' : 'CAUGHT!';
  const rows = [playerActor, ...bots].map((a) => resultRow(a.name, a.found ? 'found' : 'survived', a.isPlayer));
  rows.push(resultRow(lobby.names[matchSeekerIdx], 'seeker', false));
  $('resultList').innerHTML = rows.join('');
  zeigeXp(xpGain, splatGewinn);
  xpAdAnbieten(xpGain);
  sucherAdAnbieten($('adSeekerBtn'), false);
  (survived ? sSurvive : sCaught)();
  show('resultCard');
  cgGameplayStop();
  if (survived) cgHappy();
  showInterstitial();
}

function startSeekerRound(spots, botNames) {
  clearPaint();
  fillCharacter(SEEKER_BODY);
  character.root.position.set(level.seekerSpawn[0], 0, level.seekerSpawn[1]);
  character.root.rotation.y = 0;
  character.root.visible = false;
  playPose(0, true);
  spawnBots(botNames, spots, 0.5, 0.95);

  placeBotsHidden();
  rundeMarke('bots');
  rundeMarke('fertig');
  hunt = { time: SEEK_TIME, found: 0, guessCd: 0 };
  phase = 'seekPlay';
  cgGameplayStart();
  controls.enabled = false;
  look.yaw = Math.PI;
  look.pitch = 0;
  look.dist = 3.0;
  applySeekerView();
  controls.target.set(character.root.position.x, CHAR_EYE, character.root.position.z);
  show(null);
  setGameUI({ top: true, hotkeys: true });
  $('hkQ').classList.add('hidden');
  $('hkV').classList.add('hidden');
  $('hkE').classList.add('hidden');
  $('hkF').classList.add('hidden');
  $('crosshair').classList.remove('hidden');
  $('hidersN').textContent = '4';
  $('huntersN').textContent = '1';
  toast(IS_TOUCH ? 'Tap the ' + waffenName() + ' to shoot (1s reload, miss = -3s)' : 'Click to grab the mouse - CLICK shoots (1s reload, miss = -3s)', 'shoot');
  requestLook();
}

function accuse(e, center) {
  if (!hunt || hunt.guessCd > 0) return;
  hunt.guessCd = 1.0;
  if (center || look.on) pointer.set(0, 0);
  else pointerToNDC(e);
  raycaster.setFromCamera(pointer, camera);

  camera.getWorldDirection(_vb);
  let from;
  if (gsave.tpSeeker && character.root.visible) {
    from = new THREE.Vector3().copy(muzzleOf(character));
  } else {
    from = new THREE.Vector3().copy(camera.position).addScaledVector(_vb, 0.4);
    _vc.crossVectors(_vb, camera.up).normalize();
    from.addScaledVector(_vc, 0.2);
    from.y -= 0.12;
  }
  if (net.online) {
    const targets = [];
    for (const p of puppets.values()) {
      if (!p.found && !istSucher(p.netId)) targets.push(p);
    }
    for (const b of bots) if (!b.found) targets.push(b);
    const hits2 = raycaster.intersectObjects(targets.map((t) => t.mesh), true);
    let hitId = -1;
    let end = null;
    if (hits2.length && hits2[0].point.distanceTo(from) < 14) {
      const t = trefferZiel(hits2[0].object, targets);
      if (t && t.netId != null) hitId = t.netId;
      end = hits2[0].point.clone();
    }
    if (!end) {
      const wallHits2 = treffer(raycaster, farbZiele(), true);
      end = wallHits2.length ? wallHits2[0].point.clone() : raycaster.ray.at(12, new THREE.Vector3());
    }
    schuss(from, end);
    sShoot();
    netSend({ t: 'shoot', x: +end.x.toFixed(2), y: +end.y.toFixed(2), z: +end.z.toFixed(2), hit: hitId });
    if (hitId < 0) sMiss();
    return;
  }
  const meshes = bots.filter((b) => !b.found).map((b) => b.mesh);
  const hits = raycaster.intersectObjects(meshes, true);
  if (hits.length && hits[0].point.distanceTo(from) < 14) {
    const bot = trefferZiel(hits[0].object, bots);
    if (bot) {
      killActor(bot, from);
      hunt.found++;
      sTag();
      toast(bot.name + ' eliminated! (' + hunt.found + '/4)', 'shoot');
      $('hidersN').textContent = String(4 - hunt.found);
      if (hunt.found >= 4) endSeekerRound();
      return;
    }
  }
  const wallHits = treffer(raycaster, farbZiele(), true);
  const end = wallHits.length ? wallHits[0].point : raycaster.ray.at(12, new THREE.Vector3());
  schuss(from, end);
  sShoot();
  hunt.time -= 3;
  sMiss();
}

function endSeekerRound() {
  releaseLook();
  const all = hunt.found >= 4;
  belohnungFestlegen(true, false, hunt.found, hunt.found >= 4);
  const gutschrift = belohnungGutschreiben();
  const xpGain = gutschrift.xp;
  const splatGewinn = gutschrift.splats;
  phase = 'result';
  setGameUI({});
  const card = $('resultCard');
  card.classList.remove('found', 'survived', 'sucher');
  card.classList.add(all ? 'survived' : 'found', 'sucher');
  $('resultTitleText').textContent = all ? 'FLAWLESS!' : hunt.found + '/4 FOUND';
  $('crosshair').classList.add('hidden');
  $('resultList').innerHTML = bots.map((b) => resultRow(b.name, b.found ? 'found' : 'survived', false)).join('') + resultRow(gsave.uname, 'seeker', true);
  zeigeXp(xpGain, splatGewinn);
  xpAdAnbieten(xpGain);
  sucherAdAnbieten($('adSeekerBtn'), false);
  (all ? sSurvive : sCaught)();
  show('resultCard');
  cgGameplayStop();
  if (all) cgHappy();
  showInterstitial();
}

const puppets = new Map();
let netRound = null;
let netPhaseEnd = 0;
let netPosT = 0;
let botStreamT = 0;
let netKillsByMe = 0;
const seekerBots = new Map();
let botHunt = null;

function istSucher(id) {
  return !!(netRound && netRound.seekers.indexOf(id) >= 0);
}

function raumGroesse() {
  return netRound && netRound.max ? netRound.max : 5;
}

function versteckerZahl() {
  if (!netRound || !netRound.roster.length) return 4;
  return Math.max(1, netRound.roster.length - netRound.seekers.length);
}

function sucherText(fett) {
  return netRound.seekers.map((id) => (fett ? '<b>' + rosterName(id) + '</b>' : rosterName(id))).join(' & ');
}

function botSucherAktualisieren() {
  netRound.botSeekers = new Set();
  for (const id of netRound.seekers) {
    const e = netRound.roster.find((pl) => pl.id === id);
    if (e && e.bot) netRound.botSeekers.add(id);
  }
}

function sucherKontext() {
  if (phase === 'seekWatch' && seek) return seek;
  if (phase === 'seekPlay') {
    if (!botHunt) botHunt = { actors: [], grace: 2.5, spectate: false };
    return botHunt;
  }
  return null;
}

function suchZieleAktualisieren(ctx) {
  ctx.actors = [];
  if (playerActor && !youAreSeeker) ctx.actors.push(playerActor);
  ctx.actors.push(...bots);
  for (const p of puppets.values()) if (!p.isBot && !p.found && !istSucher(p.netId)) ctx.actors.push(p);
  for (const a of ctx.actors) {
    a.susp = 0;
    a.suspTh = 0.7 + Math.random() * 0.3 + (isHumanActor(a) ? 0.5 : 0);
  }
}

function sucherPuppetHerrichten(p, idx) {
  const sx = level.seekerSpawn[0] + (idx || 0) * 0.7;
  const sz = level.seekerSpawn[1];
  p.root.visible = true;
  p.root.position.set(sx, 0, sz);
  p.buf = { x: sx, y: 0, z: sz, ry: 0, w: 0, p: skinNummer(p.skinId || 'classic') * POSE_MOD, q: kosmetik2Code({}, p.skinId) };
  if (!p.bemalt) botStamp(p, _va.set(0, 0, 0), 999, SEEKER_BODY);
  umrandungAn(p);
  if (!p.gun) p.gun = attachGun(p.char, skinInfo(p.skinId || 'classic'));
  setActorTag(p, null);
}
const lastSentPos = { x: 0, z: 0 };

function rosterName(id) {
  return (netRound && netRound.names[id]) || 'User????';
}
function isHumanActor(a) {
  return a.isPlayer || (a.remote && !a.isBot);
}
function actorNetId(a) {
  return a.isPlayer ? net.myId : a.netId;
}

function clearSkinRT(p) {
  renderer.setRenderTarget(p.skinRT);
  renderer.setClearColor(0xffffff, 1);
  renderer.clear();
  renderer.setClearColor(0x000000, 1);
  renderer.setRenderTarget(null);
  grundbildMalen(p.skinRT, p.mesh, p.variante);
}

function spawnPuppet(id, name, isBot) {
  if (puppets.has(id)) return puppets.get(id);
  const p = makeBot(level, 0.5, name);

  initBotSkin(p, isBot ? BOT_TEX_SIZE : 1024);
  p.netId = id;
  p.remote = true;
  p.isBot = !!isBot;
  p.lastPose = 0;
  p.moveAmt = 0;
  const sp = level && level.spawnPoints[id % level.spawnPoints.length];
  const sx = sp ? sp[0] : 0, sz = sp ? sp[1] : 0;
  p.root.position.set(sx, 0, sz);
  p.buf = { x: sx, y: 0, z: sz, ry: 0, w: 0, p: 0 };
  if (phase === 'lobby') {
    setActorTag(p, '#ffffff');
  }
  scene.add(p.root);
  puppets.set(id, p);
  return p;
}
function removePuppet(id) {
  const p = puppets.get(id);
  if (!p) return;
  scene.remove(p.root);
  umrandungAus(p);
  disposeBot(p);
  puppets.delete(id);
}
function clearPuppets() {
  for (const id of Array.from(puppets.keys())) removePuppet(id);
}

function syncRoster(players) {
  if (!netRound) netRound = { seeker: -1, seekers: [], map: null, names: {}, roster: [], botSeekers: new Set(), alive: 4, max: 5 };
  netRound.roster = players;
  netHumans = players.reduce((n, pl) => n + (pl.bot ? 0 : 1), 0);
  cgRoomUpdate();
  const seen = new Set([net.myId]);
  for (const pl of players) {
    netRound.names[pl.id] = pl.name;
    seen.add(pl.id);
  }

  for (let i = bots.length - 1; i >= 0; i--) {
    const b = bots[i];
    if (b.netId == null) continue;
    const pl = players.find((r) => r.id === b.netId);
    if (!pl || !pl.bot) {
      scene.remove(b.root);
      disposeBot(b);
      bots.splice(i, 1);
    }
  }
  for (const pl of players) {
    if (pl.id === net.myId) continue;
    if (bots.some((b) => b.netId === pl.id)) continue;
    if (seekerBots.has(pl.id)) continue;
    let p = puppets.get(pl.id);
    if (p && p.name !== pl.name) {
      removePuppet(pl.id);
      p = null;
    }
    if (!p) {
      p = spawnPuppet(pl.id, pl.name, pl.bot);
      if (youAreSeeker && (phase === 'role' || phase === 'paint')) p.root.visible = istSucher(pl.id) && !pl.bot;
    }
    p.isBot = pl.bot;
    if (pl.found && !p.found) {
      p.found = true;
      p.root.rotation.x = -Math.PI / 2;
    }
  }
  for (const id of Array.from(puppets.keys())) {
    if (!seen.has(id)) removePuppet(id);
  }

  for (const id of netRound.seekers) {
    if (netRound.botSeekers.has(id)) continue;
    const se = players.find((pl) => pl.id === id);
    if (!se || !se.bot) continue;
    netRound.botSeekers.add(id);
    if (phase === 'seekWatch' || phase === 'seekPlay') {
      toast(rosterName(id) + ' left - a bot hunts on!', 'seeker');
      if (netIsHost()) hostStartBotSeeker(id);
    }
  }
  hostAdoptLobbyBots();
}

function hostAdoptLobbyBots() {
  if (!net.online || !netIsHost() || phase !== 'lobby' || !netRound) return;
  for (const pl of netRound.roster) {
    if (!pl.bot || pl.id === net.myId) continue;
    if (bots.some((b) => b.netId === pl.id)) continue;
    removePuppet(pl.id);
    const bot = botAnlegen(level, 0.5, pl.name);
    initBotSkin(bot);
    bot.netId = pl.id;
    setActorTag(bot, '#ffffff');
    bot.root.add(bot.tag);
    const sp = level.spawnPoints[pl.id % level.spawnPoints.length];
    bot.root.position.set(sp[0], 0, sp[1]);
    bot.root.rotation.y = Math.random() * Math.PI * 2;
    bot.ai = { state: 'lobby', t: 0.5 + Math.random() * 1.5, target: null };
    scene.add(bot.root);
    bots.push(bot);
    sJoin();
  }
}

function updatePuppets(dt) {
  for (const p of puppets.values()) {
    if (p.found) {
      p.char.update(dt);
      continue;
    }
    const b = p.buf, r = p.root.position;
    const prevX = r.x, prevZ = r.z;
    const k = Math.min(1, dt * 12);
    r.x += (b.x - r.x) * k;
    r.y += (b.y - r.y) * k;
    r.z += (b.z - r.z) * k;
    let dr = b.ry - p.root.rotation.y;
    while (dr > Math.PI) dr -= Math.PI * 2;
    while (dr < -Math.PI) dr += Math.PI * 2;
    p.root.rotation.y += dr * k;
    p.moveAmt = Math.hypot(r.x - prevX, r.z - prevZ) / Math.max(dt, 1e-4);
    p.char.setWalking(b.w || p.moveAmt > 0.5 ? 1 : 0);
    const pose = (b.p | 0) % POSE_MOD;
    if (pose !== p.lastPose) {
      p.lastPose = pose;
      p.char.setPose(pose);
    }
    const kc = (((b.p | 0) / 1000) | 0) + ':' + (((b.q | 0) / 100) | 0);
    if (kc !== p.kosmetikCode) {
      p.kosmetikCode = kc;
      const k = kosmetikMitWinter(b.p | 0, b.q | 0);
      if (k.charakter !== p.variante) puppetNeuBauen(p, k.charakter);
      p.stil = stilVon(k);
      p.hut = k.hut;
      if (p.tag) setActorTag(p, p.tagColor);
    }
    const skinId = skinAusCodes(b.p | 0, b.q | 0);
    if (skinId !== p.skinId) {
      p.skinId = skinId;
      if (p.gun) {
        detachGun(p.gun);
        p.gun = attachGun(p.char, skinInfo(skinId));
      }
    }
    p.char.update(dt);
  }
}

function sendMyState(dt) {
  if (!net.online || !character) return;
  if (phase !== 'lobby' && phase !== 'paint' && phase !== 'seekWatch' && phase !== 'seekPlay') return;
  netPosT -= dt;
  if (netPosT > 0) return;
  netPosT = 0.08;
  const p = character.root.position;
  const w = Math.hypot(p.x - lastSentPos.x, p.z - lastSentPos.z) > 0.02 ? 1 : 0;
  lastSentPos.x = p.x;
  lastSentPos.z = p.z;
  netSend({ t: 'pos', x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), ry: +character.root.rotation.y.toFixed(2), w, p: posePaket(currentPose), q: kosmetik2Code(eigeneKosmetik(), aktiverSkin().id) });
}

function streamBots(dt) {
  if (!net.online || !netIsHost()) return;
  if (phase !== 'paint' && phase !== 'seekWatch' && phase !== 'lobby') return;
  botStreamT -= dt;
  if (botStreamT > 0) return;
  botStreamT = 0.12;
  for (const b of bots) {
    if (b.netId == null) continue;
    const r = b.root.position;
    netSend({ t: 'bpos', id: b.netId, x: +r.x.toFixed(2), y: +r.y.toFixed(2), z: +r.z.toFixed(2), ry: +b.root.rotation.y.toFixed(2), w: 0, p: (b.poseIdx | 0) + kosmetikCode(b.kosmetik || {}), q: kosmetik2Code(b.kosmetik || {}, null) });
  }
  for (const [id, sb] of seekerBots) {
    const r = sb.root.position;
    netSend({ t: 'bpos', id, x: +r.x.toFixed(2), y: +r.y.toFixed(2), z: +r.z.toFixed(2), ry: +sb.root.rotation.y.toFixed(2), w: 0, p: 0 });
  }
}

function netSendStamp(pos, strokeStart) {
  if (!net.online) return;
  if (phase !== 'paint' && phase !== 'seekWatch' && phase !== 'lobby') return;
  netSend({ t: 'stamp', x: +pos.x.toFixed(3), y: +pos.y.toFixed(3), z: +pos.z.toFixed(3), r: +brushRadius3D().toFixed(3), c: currentColor, s: strokeStart ? 1 : 0 });
}

function puppetApplyStamp(p, m) {
  const pos = _va.set(m.x, m.y, m.z);
  const posed = !p.isBot;
  if (posed && !m.s && p.lastStamp) {
    const dist = p.lastStamp.distanceTo(pos);
    const step = Math.max(m.r * 0.4, 1e-4);
    const n = Math.min(Math.ceil(dist / step), 64);
    for (let i = 1; i <= n; i++) {
      _vb.copy(p.lastStamp).lerp(pos, i / n);
      botStamp(p, _vb, m.r, m.c, true);
    }
  } else {
    botStamp(p, pos, m.r, m.c, posed);
  }
  if (posed) {
    if (!p.lastStamp) p.lastStamp = new THREE.Vector3();
    p.lastStamp.copy(pos);
  }
}

function actorRootById(id) {
  if (id === net.myId) return character.root;
  if (seekerBots.has(id)) return seekerBots.get(id).root;
  const p = puppets.get(id);
  if (p) return p.root;
  const b = bots.find((x) => x.netId === id);
  return b ? b.root : null;
}

let lastSimT = performance.now();
function bgSim() {
  if (!document.hidden) return;
  const now = performance.now();
  let dt = Math.min((now - lastSimT) / 1000, 0.4);
  lastSimT = now;
  while (dt > 1e-4) {
    const step = Math.min(dt, 0.05);
    bgSimStep(step);
    dt -= step;
  }
}
function bgSimStep(step) {
  if (phase === 'lobby') {
    if (net.online && netIsHost()) updateLobbyBots(step);
  } else if (phase === 'paint') {
    updateHiderBots(step);
    if (net.online && youAreSeeker) updateLobbyBots(step);
  } else if (phase === 'seekWatch' && seek) {
    updateHiderBots(step);
    if (seekerBot || seekerBots.size) updateSeekWatch(step);
  } else if (phase === 'seekPlay' && net.online && netIsHost() && botHunt) {
    botHunt.grace = Math.max(0, botHunt.grace - step);
    for (const sb of seekerBots.values()) sucherBotSchritt(sb, botHunt, step);
  }
  for (const b of bots) b.char.update(step);
  streamBots(step);
}

function onNetMsg(m) {
  bgSim();
  switch (m.t) {
    case 'welcome':
      uhrStellen(m.now);
      netRound = { seeker: -1, seekers: [], map: null, names: {}, roster: [], botSeekers: new Set(), alive: 4, max: 5 };
      netRound.names[net.myId] = netName();
      netRound.max = m.max || (m.f === 2 ? 8 : 5);
      netRoomId = m.room;
      syncRoster(m.players);
      lobbyBanner({ players: m.players.length });
      toast('Online - room #' + m.room, 'private');
      break;
    case 'roster':
      syncRoster(m.players);
      break;
    case 'lobby': {
      if (m.max && netRound) netRound.max = m.max;
      const tot = m.tot != null ? m.tot : m.n;
      if (m.priv) {
        lobbyBanner({ map: m.map, players: tot });
        $('lobbyBar').classList.remove('go');
        const btn = $('startNowBtn');
        if (netIsHost()) {
          btn.classList.remove('hidden');
          btn.disabled = !m.canStart;
          btn.innerHTML = '<img class="sicon" src="./assets/play_icon.png" alt="" />' + (m.canStart ? 'START ROUND' : 'NEED 2 PLAYERS');
        } else {
          btn.classList.add('hidden');
        }
      } else {
        $('startNowBtn').classList.add('hidden');
        lobbyBanner({ map: m.map, players: tot, cd: m.cd });
        $('lobbyBar').classList.toggle('go', m.cd <= 5.2);
      }
      break;
    }
    case 'start':
      uhrStellen(m.now);
      statSkin();
      onlineRoleReveal(Array.isArray(m.seekers) && m.seekers.length ? m.seekers : [m.seeker], m.map, m.seed);
      break;
    case 'phase':
      onNetPhase(m);
      break;
    case 'pos': {
      const p = puppets.get(m.id);
      if (p) {
        p.buf.x = m.x; p.buf.y = m.y; p.buf.z = m.z;
        p.buf.ry = m.ry; p.buf.w = m.w; p.buf.p = m.p; p.buf.q = m.q | 0;
      }
      break;
    }
    case 'stamp': {
      const p = puppets.get(m.id);
      if (p) {
        p.bemalt = true;
        puppetApplyStamp(p, m);
      }
      break;
    }
    case 'fill': {
      const p = puppets.get(m.id);
      if (p) {
        botStamp(p, _va.set(0, 0, 0), 999, m.c);
        p.bemalt = true;
        p.lastStamp = null;
      }
      break;
    }
    case 'clearp': {
      const p = puppets.get(m.id);
      if (p && p.skinRT) {
        clearSkinRT(p);
        p.bemalt = false;
        p.lastStamp = null;
      }
      break;
    }
    case 'host':
      if (netRound && netIsHost() && (phase === 'seekWatch' || phase === 'seekPlay')) {
        for (const id of netRound.botSeekers) hostStartBotSeeker(id);
      }
      break;
    case 'kill':
      onNetKill(m);
      break;
    case 'shot':
      onNetShot(m);
      break;
    case 'dropped':
      toast('Connection lost — press Play to rejoin', 'cross', 2200);
      goHome();
      break;
  }
}

function onlineRoleReveal(seekerIds, mapName, seed) {
  releaseLook();
  sucherWunsch = false;

  paintMode = false;
  isPainting = false;
  $('paintPanel').classList.add('hidden');
  $('hkE').classList.remove('active');
  updateLockSuggest();
  setPosLock(false, true);
  toggleEmoteWheel(false);
  setEyedropper(false);
  $('lobbyBar').classList.add('hidden');
  $('startNowBtn').classList.add('hidden');
  netRound.seekers = seekerIds.slice();
  netRound.seeker = seekerIds[0];
  netRound.map = mapName;
  netRound.seed = (seed >>> 0) || 1;
  netRound.alive = versteckerZahl();
  netKillsByMe = 0;
  botSucherAktualisieren();
  youAreSeeker = istSucher(net.myId);
  phase = 'role';
  roleT = 999;
  const card = $('roleCard');
  card.classList.remove('seeker', 'hider');
  card.classList.add(youAreSeeker ? 'seeker' : 'hider');
  if (youAreSeeker) {
    const partner = netRound.seekers.filter((id) => id !== net.myId).map((id) => '<b>' + rosterName(id) + '</b>').join(' & ');
    rolleTitel('seeker_icon', 'YOU ARE ' + (partner ? 'A SEEKER' : 'THE SEEKER'), ROLLE_ONLINE);
    $('roleText').innerHTML = 'You have to find all ' + versteckerZahl() + ' hiders!' + (partner ? '<br>Hunting together with ' + partner + '.' : '') + '<br>They have 75 seconds to hide and Paint themselves.';
  } else {
    rolleTitel('chameleon_icon', 'YOU ARE A HIDER', ROLLE_ONLINE);
    $('roleText').innerHTML = (netRound.seekers.length > 1 ? 'Seekers: ' : 'Seeker: ') + sucherText(true) + '<br>Paint yourself into the wall — 75 seconds!';
  }
  roleCardMap(mapName);
  sGo();
  show('roleCard');
  cgRoomUpdate();
  if (youAreSeeker) prepareSeekerWait();
  else buildOnlineLevel(mapName);
}

function prepareSeekerWait() {
  for (const b of bots) {
    scene.remove(b.root);
    disposeBot(b);
  }
  bots = [];
  matchXP = 0;
  rundeFarben.clear();
  rundePosen.clear();
  belohnungZuruecksetzen();
  hunt = null;
  seek = null;
  playerActor = null;
  clearPaint();
  for (const p of puppets.values()) {
    const partner = istSucher(p.netId) && p.netId !== net.myId && !p.isBot;
    p.root.visible = partner;
    if (partner) {
      umrandungAn(p);
      setActorTag(p, '#ffffff');
    }
  }
  let platz = 0;
  for (const id of netRound.botSeekers) {
    if (id === net.myId) continue;
    spawnLobbyBot(rosterName(id), platz++);
    const b = bots[bots.length - 1];
    b.sucherKosmetik = true;
    botStamp(b, _va.set(0, 0, 0), 999, SEEKER_BODY);
    umrandungAn(b);
  }
  vorbauStarten();
}

function buildOnlineLevel(mapName) {
  rundeNeu();
  vorbauVerwerfen();
  for (const b of bots) {
    scene.remove(b.root);
    disposeBot(b);
  }
  bots = [];
  if (level) {
    scene.remove(level.group);
    if (!level.cached) disposeLevel(level);
  }
  setMapSeed(netRound.seed);
  level = MAP_BUILDERS[mapName] ? MAP_BUILDERS[mapName]() : MAP_BUILDERS.harbor();
  rundeMarke('map');
  scene.add(level.group);
  sichtbarNachShader(level);
  scene.background.setHex(level.bg !== undefined ? level.bg : 0x1b1f2a);
  setMatchLighting();
  matchXP = 0;
  rundeFarben.clear();
  rundePosen.clear();
  belohnungZuruecksetzen();
  hunt = null;
  seek = null;
  clearPaint();
  const mySp = level.spawnPoints[net.myId % level.spawnPoints.length];
  character.root.position.set(mySp[0], 0, mySp[1]);
  character.root.rotation.y = Math.random() * Math.PI * 2;
  character.root.visible = true;
  playPose(0, true);
  playerActor = { root: character.root, mesh: characterMesh, name: netName(), found: false, susp: 0, isPlayer: true };

  for (const p of puppets.values()) {
    setActorTag(p, '#ffffff');
    p.found = false;
    p.root.rotation.x = 0;
    if (p.skinRT) clearSkinRT(p);
    p.bemalt = false;
    umrandungAus(p);
    const sp = level.spawnPoints[p.netId % level.spawnPoints.length];
    p.root.position.set(sp[0], 0, sp[1]);
    const altP = p.buf ? p.buf.p | 0 : 0;
    p.buf = { x: sp[0], y: 0, z: sp[1], ry: 0, w: 0, p: altP - (altP % POSE_MOD), q: p.buf ? p.buf.q | 0 : 0 };
    p.lastPose = 0;
    p.char.setPose(0);

    p.root.visible = !istSucher(p.netId);
  }

  if (netIsHost()) {
    const rundenLevel = level;
    requestAnimationFrame(() => setTimeout(() => {
      if (!net.online || !netIsHost() || !netRound || level !== rundenLevel || (phase !== 'role' && phase !== 'paint')) return;
      for (const pl of netRound.roster) {
        if (!pl.bot || istSucher(pl.id)) continue;
        removePuppet(pl.id);
        const bot = botAnlegen(level, 0.5 + Math.random() * 0.45, pl.name);
        initBotSkin(bot);
        bot.netId = pl.id;
        const sp = level.spawnPoints[pl.id % level.spawnPoints.length];
        bot.root.position.set(sp[0], 0, sp[1]);
        bot.root.rotation.y = Math.random() * Math.PI * 2;
        setActorTag(bot, '#ffffff');
        scene.add(bot.root);
        bots.push(bot);
      }
      assignHideSpots();
    }, 0));
  }
}

function puppetNeuBauen(p, variante) {
  const pos = p.root.position.clone();
  const ry = p.root.rotation.y;
  const sichtbar = p.root.visible;
  const hatteWaffe = !!p.gun;
  scene.remove(p.root);
  umrandungAus(p);
  if (p.gun) {
    detachGun(p.gun);
    p.gun = null;
  }
  disposeBot(p);
  const c = buildCharacter(variante);
  c.mesh.material.dispose();
  c.mesh.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
  p.char = c;
  p.root = c.root;
  p.mesh = c.mesh;
  p.variante = variante;
  p.tag = null;
  p.skinRT = null;
  p.shownStamps = 0;
  p.lastPose = -1;
  initBotSkin(p, p.isBot ? BOT_TEX_SIZE : 1024);
  p.root.position.copy(pos);
  p.root.rotation.y = ry;
  p.root.visible = sichtbar;
  scene.add(p.root);
  if (p.tagColor) setActorTag(p, p.tagColor);
  if (hatteWaffe) p.gun = attachGun(p.char, skinInfo(p.skinId || 'classic'));
}
function setActorTag(actor, color) {
  actor.tagColor = color;
  if (actor.tag) {
    actor.root.remove(actor.tag);
    actor.tag.material.map.dispose();
    actor.tag.material.dispose();
    actor.tag = null;
  }
  if (color) {
    actor.tag = makeNameTag(actor.name, color, actor.stil);
    actor.root.add(actor.tag);
  }
}

function onNetPhase(m) {
  if (m.tl != null) netPhaseEnd = Date.now() + m.tl * 1000;
  if (m.p === 'paint') {
    phase = 'paint';
    paintT = m.tl;
    $('hidersN').textContent = String(versteckerZahl());
    $('huntersN').textContent = String(Math.max(1, netRound.seekers.length));
    if (youAreSeeker) {
      show(null);
      $('seekerWait').classList.remove('hidden');
      $('seekerWaitN').textContent = Math.ceil(m.tl);
      fillCharacter(SEEKER_BODY);
      netSend({ t: 'fill', c: SEEKER_BODY });
      setGameUI({ hotkeys: true });
      $('hkF').classList.add('hidden');
      $('hkV').classList.add('hidden');
      $('hkQ').classList.add('hidden');
      setColor(level.colors[0]);
      controls.enabled = true;
      controls.minDistance = 1.2;
      toast('Warm up - your hunt starts soon!', 'seeker');
      requestLook();
    } else {
      show(null);
      setGameUI({ top: true, hotkeys: true });
      setColor(level.colors[0]);
      controls.enabled = true;
      controls.minDistance = 1.2;
      look.dist = 4.2;
      const p = character.root.position;
      controls.target.set(p.x, CHAR_EYE, p.z);
      camera.position.set(p.x, IS_TOUCH ? 2.3 : 1.7, p.z + (IS_TOUCH ? 5.7 : 4.05));
      toast(IS_TOUCH ? 'Find a hiding spot - tap Paint!' : 'Find a hiding spot - [' + keyLabel('KeyE', 'E') + '] to paint!', 'paint');
      requestLook();
      cgGameplayStart();
    }
  } else if (m.p === 'seek') {
    onlineSeekStart(m.tl);
  } else if (m.p === 'result') {
    onlineResult(m.players, Array.isArray(m.seekers) && m.seekers.length ? m.seekers : [m.seeker]);
  }
}

function onlineSeekStart(tl) {
  show(null);

  botSucherAktualisieren();
  if (youAreSeeker) {
    $('seekerWait').classList.add('hidden');
    if (paintMode) togglePaintMode(false);
    toggleEmoteWheel(false);
    setEyedropper(false);
    isPainting = false;
    buildSeekerRoundLevel();
    character.root.position.set(level.seekerSpawn[0] + Math.max(0, netRound.seekers.indexOf(net.myId)) * 0.7, 0, level.seekerSpawn[1]);
    character.root.rotation.y = 0;
    character.root.visible = false;
    playPose(0, true);
    hunt = { time: tl, found: 0, guessCd: 0 };
    phase = 'seekPlay';
    controls.enabled = false;
    look.yaw = Math.PI;
    look.pitch = 0;
    look.dist = 3.0;
    applySeekerView();
    controls.target.set(character.root.position.x, CHAR_EYE, character.root.position.z);
    setGameUI({ top: true, hotkeys: true });
    $('hkQ').classList.add('hidden');
    $('hkV').classList.add('hidden');
    $('hkE').classList.add('hidden');
    $('hkF').classList.add('hidden');
    $('crosshair').classList.remove('hidden');
    toast(IS_TOUCH ? 'Hunt them down! Tap the ' + waffenName() + ' - 1s reload' : 'Hunt them down! CLICK shoots - 1s reload', 'shoot');
    requestLook();
    cgGameplayStart();
    netRound.seekers.forEach((id, idx) => {
      if (id === net.myId) return;
      const pp = puppets.get(id);
      if (pp) sucherPuppetHerrichten(pp, idx);
    });
    if (netIsHost()) for (const id of netRound.botSeekers) hostStartBotSeeker(id);
  } else {
    netRound.seekers.forEach((id, idx) => {
      const pp = puppets.get(id);
      if (pp) sucherPuppetHerrichten(pp, idx);
    });
    phase = 'seekWatch';

    toggleEmoteWheel(false);
    character.setWalking(0);
    seek = { actors: [], timer: tl, scanT: 0.6, spectate: false, foundCount: 0, grace: 2.5 };
    if (netIsHost()) for (const id of netRound.botSeekers) hostStartBotSeeker(id);
    controls.enabled = true;
    setGameUI({ top: true, hotkeys: true });
    toast(sucherText(false) + (netRound.seekers.length > 1 ? ' are hunting' : ' is hunting') + ' - keep hiding!', 'seeker');
    sBoss3();
  }
}

function buildSeekerRoundLevel() {
  rundeNeu();
  for (const b of bots) {
    scene.remove(b.root);
    disposeBot(b);
  }
  bots = [];
  const fertig = vorbau && vorbau.schluessel === netRound.map + '|' + netRound.seed ? vorbau.level : null;
  if (fertig) vorbau = null;
  else vorbauVerwerfen();
  if (level) {
    scene.remove(level.group);
    if (!level.cached) disposeLevel(level);
  }
  if (fertig) {
    level = fertig;
    level.group.visible = true;
  } else {
    setMapSeed(netRound.seed);
    level = MAP_BUILDERS[netRound.map] ? MAP_BUILDERS[netRound.map]() : MAP_BUILDERS.harbor();
    scene.add(level.group);
  }
  rundeMarke('map');
  scene.background.setHex(level.bg !== undefined ? level.bg : 0x1b1f2a);
  setMatchLighting();
  for (const p of puppets.values()) {
    p.root.visible = true;
    setActorTag(p, null);
    p.found = false;
    p.root.rotation.x = 0;
    p.root.position.set(p.buf.x, p.buf.y, p.buf.z);
    p.root.rotation.y = p.buf.ry;
  }

  if (netIsHost()) {
    for (const pl of netRound.roster) {
      if (!pl.bot || istSucher(pl.id)) continue;
      removePuppet(pl.id);
      const bot = botAnlegen(level, 0.5 + Math.random() * 0.45, pl.name);
      initBotSkin(bot);
      bot.netId = pl.id;
      scene.add(bot.root);
      bots.push(bot);
    }
    placeBotsHidden();
  }
  rundeMarke('fertig');
}

function hostStartBotSeeker(id) {
  if (seekerBots.has(id) || !netRound || !istSucher(id) || !level) return;
  const ctx = sucherKontext();
  if (!ctx) return;
  const idx = Math.max(0, netRound.seekers.indexOf(id));
  const old = puppets.get(id);
  const sx = old ? old.root.position.x : level.seekerSpawn[0] + idx * 0.7;
  const sz = old ? old.root.position.z : level.seekerSpawn[1];
  removePuppet(id);
  const sb = makeSeekerBot();
  sb.netId = id;
  sb.root.position.set(sx, 0, sz);
  sb.gun = attachGun(sb.char);
  sb.name = rosterName(id);
  setActorTag(sb, null);
  scene.add(sb.root);
  sucherBotEinstellen(sb, idx, netRound.seekers.length, versteckerZahl());
  seekerBots.set(id, sb);
  suchZieleAktualisieren(ctx);
}

function updateSeekWatchRemote(dt) {
  seek.timer -= dt;
  zeitZeigen(seek.timer);
  if (seek.spectate) {
    const sr = actorRootById(netRound.seeker);
    if (sr) {
      const fx = Math.sin(sr.rotation.y), fz = Math.cos(sr.rotation.y);
      const behind = new THREE.Vector3(sr.position.x - fx * 2.1, sr.position.y + 1.3, sr.position.z - fz * 2.1);
      camera.position.lerp(behind, Math.min(1, dt * 4));
      camera.lookAt(sr.position.x, sr.position.y + 0.6, sr.position.z);
    }
  }
}

function onNetKill(m) {
  netRound.alive = Math.max(0, netRound.alive - 1);
  $('hidersN').textContent = String(netRound.alive);
  const shooterRoot = actorRootById(m.by);
  const from = shooterRoot
    ? new THREE.Vector3(shooterRoot.position.x, shooterRoot.position.y + 0.75, shooterRoot.position.z)
    : null;
  if (m.id === net.myId) {
    if (playerActor && !playerActor.found) killActor(playerActor, from);
  } else {
    const p = puppets.get(m.id);
    if (p && !p.found) {
      p.found = true;
      setActorTag(p, null);
      if (p.char) p.char.setWalking(0);
      p.root.rotation.x = -Math.PI / 2;
      p.root.position.y = groundHeightAt(p.root.position.x, p.root.position.y + 0.3, p.root.position.z);
      if (from) schuss(from, p.root.position.clone().setY(p.root.position.y + 0.5));
      sShoot();
    } else {
      const b = bots.find((x) => x.netId === m.id);
      if (b && !b.found) killActor(b, from);
    }
  }
  if (m.by === net.myId) {
    netKillsByMe++;
    if (hunt) hunt.found++;
    sTag();
    toast(rosterName(m.id) + ' eliminated! (' + netKillsByMe + '/' + versteckerZahl() + ')', 'shoot');
  } else if (m.id !== net.myId) {
    if (youAreSeeker && istSucher(m.by)) toast(rosterName(m.id) + ' found by ' + rosterName(m.by) + '! (' + (versteckerZahl() - netRound.alive) + '/' + versteckerZahl() + ')', 'shoot');
    else toast(rosterName(m.id) + ' was found!', 'shoot');
  }
}

function onNetShot(m) {
  if (m.id === net.myId) return;
  const sr = actorRootById(m.id);
  if (!sr) return;
  const from = new THREE.Vector3(sr.position.x, sr.position.y + 0.75, sr.position.z);
  schuss(from, _vb.set(m.x, m.y, m.z));
  sShoot();
}

function onlineResult(players, seekerIds) {
  releaseLook();
  cgGameplayStop();
  const iWasSeeker = seekerIds.indexOf(net.myId) >= 0;
  const survived = !iWasSeeker && playerActor && !playerActor.found;
  const hiders = players.filter((pl) => seekerIds.indexOf(pl.id) < 0);
  const gefunden = hiders.filter((pl) => pl.found).length;
  const allFound = gefunden >= hiders.length;
  belohnungFestlegen(iWasSeeker, survived, netKillsByMe, allFound);
  const gutschrift = belohnungGutschreiben();
  const xpGain = gutschrift.xp;
  const splatGewinn = gutschrift.splats;
  phase = 'result';
  setGameUI({});
  $('crosshair').classList.add('hidden');
  const good = iWasSeeker ? allFound : survived;
  const card = $('resultCard');
  card.classList.remove('found', 'survived', 'sucher');
  card.classList.add(good ? 'survived' : 'found');
  card.classList.toggle('sucher', iWasSeeker);
  $('resultTitleText').textContent = iWasSeeker
    ? (allFound ? 'FLAWLESS!' : gefunden + '/' + hiders.length + ' FOUND')
    : (survived ? 'SURVIVED!' : 'CAUGHT!');
  $('resultList').innerHTML = players.map((pl) => resultRow(pl.name, seekerIds.indexOf(pl.id) >= 0 ? 'seeker' : pl.found ? 'found' : 'survived', pl.id === net.myId)).join('');
  zeigeXp(xpGain, splatGewinn);
  xpAdAnbieten(xpGain);
  sucherAdAnbieten($('adSeekerBtn'), net.isPrivate);
  (good ? sSurvive : sCaught)();
  show('resultCard');
  cleanupMatch();
  lastRoomId = netRoomId;
  lastRoomPrivate = net.isPrivate;
  statSenden({ ps: passStand().stufe }, true);
  netDisconnect();
  cgRoomLeft();
  if (good) cgHappy();
  showInterstitial();
}

$('playBtn').addEventListener('click', () => {
  freshChecked = true;
  wantPrivate = false;
  lastRoomPrivate = false;
  forceNewRoom = true;
  findMatch();
});
$('privateBtn').addEventListener('click', () => {
  freshChecked = true;
  wantPrivate = true;
  lastRoomPrivate = true;
  forceNewRoom = true;
  pendingRoom = null;
  lastRoomId = null;
  findMatch();
});
$('startNowBtn').addEventListener('click', () => {
  if ($('startNowBtn').disabled) return;
  sClick();
  netSend({ t: 'startnow' });
});
function refreshSensUI() {
  $('sensRange').value = Math.round((gsave.sens || 1) * 10);
  $('sensVal').textContent = (gsave.sens || 1).toFixed(1) + 'x';
  sensFuellen();
}
function sensFuellen() {
  const r = $('sensRange');
  r.style.setProperty('--p', (((r.value - r.min) / (r.max - r.min)) * 100).toFixed(1) + '%');
}
function refreshSeekerViewUI() {
  const on = gsave.tpSeeker ? 1 : 0;
  for (const b of document.querySelectorAll('#seekerViewSeg .segbtn')) {
    b.classList.toggle('aktiv', Number(b.dataset.tp) === on);
  }
}
for (const b of document.querySelectorAll('#seekerViewSeg .segbtn')) {
  b.addEventListener('click', () => {
    const v = Number(b.dataset.tp);
    if (v === (gsave.tpSeeker ? 1 : 0)) return;
    sClick();
    gsave.tpSeeker = v;
    saveGame();
    refreshSeekerViewUI();
    if (phase === 'seekPlay') applySeekerView();
  });
}
function openSettings() {
  sClick();
  refreshSensUI();
  refreshSeekerViewUI();
  $('leaveBtn').classList.toggle('hidden', phase === 'home');
  $('resumeTxt').textContent = phase === 'home' ? 'CLOSE' : 'RESUME';
  $('resumeIco').src = phase === 'home' ? './assets/cross_white_icon.png' : './assets/play_icon.png';
  refreshInviteBtn();
  releaseLook();
  cgGameplayStop();
  show('settingsCard');
}
$('hkO').addEventListener('click', openSettings);
$('sensRange').addEventListener('input', () => {
  gsave.sens = Number($('sensRange').value) / 10;
  saveGame();
  $('sensVal').textContent = gsave.sens.toFixed(1) + 'x';
  sensFuellen();
});
$('leaveBtn').addEventListener('click', () => {
  sClick();
  goHome();
});
$('inviteBtn').addEventListener('click', doInvite);
$('adCaughtBtn').addEventListener('click', caughtVerdoppeln);
$('caughtAgainBtn').addEventListener('click', () => { sClick(); caughtNochmal(); });
$('caughtX').addEventListener('click', () => { sClick(); caughtCardZu(); });
$('caughtLeaveBtn').addEventListener('click', () => { sClick(); caughtVerlassen(); });
function closeSettings() {
  sClick();
  show(null);
  if (phase !== 'home') requestLook();
  if (gameplayRunning()) cgGameplayStart();
}
function toggleSettings() {
  if (!$('settingsCard').classList.contains('hidden')) closeSettings();
  else if (phase === 'home' || phase === 'lobby' || phase === 'paint' || phase === 'seekWatch' || phase === 'seekPlay') openSettings();
}
$('settingsX').addEventListener('click', closeSettings);
$('resumeBtn').addEventListener('click', closeSettings);
$('invBtn').addEventListener('click', openInventory);
$('invX').addEventListener('click', closeInventory);
$('invProbeBtn').addEventListener('click', invProbeKlick);
for (const b of document.querySelectorAll('.inv-tab')) {
  b.addEventListener('click', () => { sClick(); setInvTab(b.dataset.tab); });
}
$('passBtn').addEventListener('click', openPass);
document.querySelector('#kalKopfIcon i').style.backgroundImage = 'url(' + winterAbzeichenUrl('geschenk') + ')';
document.documentElement.style.setProperty('--kal-geschenk', 'url(' + winterAbzeichenUrl('geschenk') + ')');
$('kalBtn').addEventListener('click', openKalender);
$('kalX').addEventListener('click', closeKalender);
$('kalTueren').addEventListener('click', kalenderKlick);
$('kalCard').addEventListener('click', (e) => {
  if (!e.target.closest('#kalPlay')) return;
  closeKalender();
  $('playBtn').click();
});
setInterval(() => { if (phase === 'home') $('questReset').textContent = questResetText(); }, 1000);
$('passX').addEventListener('click', closePass);
$('passPrev').addEventListener('click', () => { sClick(); passSeite = Math.max(0, passSeite - 1); renderPass(); });
$('passNext').addEventListener('click', () => { sClick(); passSeite = Math.min(Math.ceil(passStufen().length / PASS_PRO_SEITE) - 1, passSeite + 1); renderPass(); });
$('passTiles').addEventListener('click', (e) => { const b = e.target.closest('.pass-claim'); if (b) passAbholen(+b.dataset.nr); });
$('adXpBtn').addEventListener('click', () => {
  sClick();
  xpVerdoppeln();
});
function nochmalSpielen(alsSucher) {
  netDisconnect();
  cgRoomLeft();
  clearPuppets();
  netRound = null;
  if (pendingRoom == null && lastRoomId != null) pendingRoom = lastRoomId;
  rejoinAttempt = pendingRoom != null;
  if (pendingRoom != null && lastRoomPrivate) wantPrivate = true;
  sucherWunsch = !!alsSucher;
  findMatch();
}
$('againBtn').addEventListener('click', () => nochmalSpielen(false));
$('adSeekerBtn').addEventListener('click', () => {
  sClick();
  alsSucherSpielen($('adSeekerBtn'), () => nochmalSpielen(true));
});
$('adCaughtSeekerBtn').addEventListener('click', () => {
  sClick();
  alsSucherSpielen($('adCaughtSeekerBtn'), () => caughtNochmal(true));
});
$('homeBtn').addEventListener('click', goHome);
updateHomeStats();
goHome();
ladeMarken.menue = performance.now();
setTimeout(checkFreshPlayer, 2500);

const SCAN_W = 160, SCAN_H = 120;
const scanRT = new THREE.WebGLRenderTarget(SCAN_W, SCAN_H);
const maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const blackBg = new THREE.Color(0x000000);

function messeSichtbarkeit(cam, actor, sv, sucher, alle) {
  const nr = ++sv.nr;
  const others = alle.filter((a) => a !== actor);
  const lies = () => renderer.readRenderTargetPixelsAsync(scanRT, 0, 0, SCAN_W, SCAN_H, new Uint8Array(SCAN_W * SCAN_H * 4));
  const sucherSichtbar = sucher.visible;
  sucher.visible = false;
  renderer.setRenderTarget(scanRT);
  renderer.render(scene, cam);
  const pA = lies();
  actor.root.visible = false;
  renderer.render(scene, cam);
  const pB = lies();
  actor.root.visible = true;
  const prevBg = scene.background;
  const prevMat = actor.mesh.material;
  level.group.visible = false;
  for (const o of others) o.root.visible = false;
  scene.background = blackBg;
  actor.mesh.material = maskMat;
  renderer.render(scene, cam);
  const pM = lies();
  actor.mesh.material = prevMat;
  level.group.visible = true;
  for (const o of others) o.root.visible = true;
  scene.background = prevBg;
  renderer.setRenderTarget(null);
  sucher.visible = sucherSichtbar;
  Promise.all([pA, pB, pM]).then(([bufA, bufB, bufM]) => {
    if (sv.nr !== nr || actor.found) return;
    let n = 0, sum = 0;
    for (let i = 0; i < SCAN_W * SCAN_H; i++) {
      if (bufM[i * 4] > 100) {
        const dr = bufA[i * 4] - bufB[i * 4];
        const dg = bufA[i * 4 + 1] - bufB[i * 4 + 1];
        const db = bufA[i * 4 + 2] - bufB[i * 4 + 2];
        sum += Math.sqrt(dr * dr + dg * dg + db * db) / 441.7;
        n++;
      }
    }
    sv.vis = n > 30 ? sum / n : 0;
  }, () => {});
}

const _sbFwd = new THREE.Vector3();
const _toActor = new THREE.Vector3();

function restZeit() {
  if (net.online) return Math.max(0, (netPhaseEnd - Date.now()) / 1000);
  return seek ? Math.max(0, seek.timer) : 999;
}

function naechsterWegpunkt(x, z) {
  let best = 0, bd = 1e9;
  level.patrol.forEach((wp, i) => {
    const d = Math.hypot(wp[0] - x, wp[1] - z);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}

function sucherBotEinstellen(sb, idx, sucherZahl, versteckerZahl) {
  sb.fakeT = 4 + Math.random() * 6;
  sb.investT = 6 + Math.random() * 4;
  sb.investsLeft = Math.min(4, Math.max(2, Math.ceil(versteckerZahl / Math.max(1, sucherZahl))));
  sb.spaetBonus = false;
  sb.sicht = new Map();
  let erste = null;
  for (const o of seekerBots.values()) if (o !== sb) { erste = o; break; }
  sb.richtung = erste ? -erste.richtung : (Math.random() < 0.5 ? 1 : -1);
  const n = level.patrol.length;
  sb.wpIdx = ((naechsterWegpunkt(sb.root.position.x, sb.root.position.z) + ((Math.random() * 3) | 0) * sb.richtung) % n + n) % n;
}

function untersuchungsZiel(sb, ctx) {
  const now = performance.now();
  const menschen = ctx.actors.filter((a) => isHumanActor(a) && !a.found && a.letztPos && now - a.letztBewegt < 15000);
  if (menschen.length && Math.random() < 0.35) {
    const m = menschen[(Math.random() * menschen.length) | 0];
    const x = m.letztPos.x + (Math.random() - 0.5) * 3, z = m.letztPos.z + (Math.random() - 0.5) * 3;
    return navLOS(m.letztPos.x, m.letztPos.z, x, z) ? { x, z } : { x: m.letztPos.x, z: m.letztPos.z };
  }
  const cands = bots.filter((b) => !b.found && (!b.untersuchtVon || b.untersuchtVon === sb));
  if (!cands.length) return null;
  cands.sort((a, b) => a.skill - b.skill);
  const t = Math.random() < 0.6 ? cands[0] : cands[(Math.random() * cands.length) | 0];
  t.untersuchtVon = sb;
  return { x: t.root.position.x, z: t.root.position.z, bot: t };
}

function pickFakeTarget(sb, ctx) {
  const sp = sb.root.position;
  const cands = (level.hideSpots || []).filter((s) => {
    if (Math.hypot(s.x - sp.x, s.z - sp.z) > 9) return false;
    return ctx.actors.every((a) => a.found || Math.hypot(a.root.position.x - s.x, a.root.position.z - s.z) > 2);
  });
  if (!cands.length) return null;
  const s = cands[(Math.random() * cands.length) | 0];
  return { x: s.x, z: s.z };
}

function updateSeekWatch(dt) {
  seek.timer -= dt;
  seek.grace = Math.max(0, seek.grace - dt);
  zeitZeigen(seek.timer);

  if (playerActor && !playerActor.found) {
    const pp = playerActor.root.position;
    const moved = Math.hypot(pp.x - (seek.px !== undefined ? seek.px : pp.x), pp.z - (seek.pz !== undefined ? seek.pz : pp.z));
    playerActor.moveAmt = moved / Math.max(dt, 1e-4);
    seek.px = pp.x;
    seek.pz = pp.z;
  }

  if (!net.online) sucherBotSchritt(seekerBot, seek, dt);
  else for (const sb of seekerBots.values()) sucherBotSchritt(sb, seek, dt);

  if (seek.spectate) {
    const sr = !net.online ? seekerBot.root : actorRootById(netRound.seeker);
    if (sr) {
      const fx = Math.sin(sr.rotation.y), fz = Math.cos(sr.rotation.y);
      const behind = new THREE.Vector3(sr.position.x - fx * 2.1, sr.position.y + 1.3, sr.position.z - fz * 2.1);
      camera.position.lerp(behind, Math.min(1, dt * 4));
      camera.lookAt(sr.position.x, sr.position.y + 0.6, sr.position.z);
    }
  }

  if (!net.online) {
    const alive = seek.actors.filter((a) => !a.found).length;
    if (seek.timer <= 0 || alive === 0) endHiderRound();
  }
}

function sucherBotSchritt(sb, ctx, dt) {
  const sp = sb.root.position;
  const now = performance.now();
  const spaet = restZeit() < 35;
  if (sb.shootT > 0) sb.shootT -= dt;
  sb.investT -= dt;
  if (sb.investsLeft === undefined) sucherBotEinstellen(sb, 0, 1, ctx.actors.length);

  if (sb.aim) {
    sb.char.setWalking(0);
    const tg = sb.aim.actor && !sb.aim.actor.found ? sb.aim.actor.root.position : sb.aim.target;
    const targetRot = Math.atan2(tg.x - sp.x, tg.z - sp.z);
    let dr = targetRot - sb.root.rotation.y;
    while (dr > Math.PI) dr -= Math.PI * 2;
    while (dr < -Math.PI) dr += Math.PI * 2;
    sb.root.rotation.y += dr * Math.min(1, dt * 10);
    sb.aim.t -= dt;
    if (sb.aim.t <= 0 && sb.shootT <= 0) {
      const from = muzzleOf(sb.char).clone();
      const a = sb.aim.actor;
      const weit = a ? Math.hypot(a.root.position.x - sp.x, a.root.position.z - sp.z) : 0;
      let blocked = false;
      if (a && !a.found && level.collisionMeshes) {
        _rayO.set(sp.x, sp.y + 0.75, sp.z);
        _vb.set(a.root.position.x - _rayO.x, a.root.position.y + 0.45 - _rayO.y, a.root.position.z - _rayO.z);
        const shotDist = _vb.length();
        colRay.set(_rayO, _vb.divideScalar(shotDist || 1));
        colRay.far = shotDist;
        const wallHits = treffer(colRay, level.collisionMeshes, false);
        if (wallHits.length && wallHits[0].distance < shotDist - 0.25) blocked = true;
      }
      if (blocked) {
        a.susp = (a.susp || 0) * 0.6;
        sb.aim = null;
      } else if (a && !a.found && sb.aim.hit && weit < 14) {
        if (net.online) {
          netSend({ t: 'bkill', id: actorNetId(a), sid: sb.netId, x: from.x, y: from.y, z: from.z });
        } else {
          killActor(a, from);
          if (!a.isPlayer) {
            ctx.foundCount++;
            toast(a.name + ' was shot!', 'shoot');
          }
          $('hidersN').textContent = String(ctx.actors.filter((x) => !x.found).length);
        }
      } else {
        const jx = tg.x + (Math.random() - 0.5) * 0.9;
        const jz = tg.z + (Math.random() - 0.5) * 0.9;
        const jy = 0.3 + Math.random() * 0.5;
        schuss(from, new THREE.Vector3(jx, jy, jz));
        sShoot();
        if (net.online) netSend({ t: 'bshoot', sid: sb.netId, x: jx, y: jy, z: jz });
        if (a) {
          a.susp = (a.susp || 0) * (isHumanActor(a) ? 0.6 : 0.35);
          if (a.isPlayer && !a.found) toast('The seeker missed you!', 'shoot');
        }
      }
      sb.shootT = 0.9 + Math.random() * 0.4;
      sb.aim = null;
    }
  } else if (sb.invest) {
    sb.char.setWalking(1);
    if (followPath(sb, sb.nav, sb.invest.x, sb.invest.z, 2.88, dt) !== 'moving') {
      if (sb.invest.bot) sb.invest.bot.untersuchtVon = null;
      sb.invest = null;
      sb.spinT = 1.1 + Math.random() * 0.8;
      sb.spinDir = Math.random() < 0.5 ? 1 : -1;
      sb.wpIdx = naechsterWegpunkt(sp.x, sp.z);
    }
  } else if (sb.spinT > 0) {
    sb.spinT -= dt;
    sb.char.setWalking(0);
    sb.root.rotation.y += 2.4 * dt * sb.spinDir;
  } else {
    const n = level.patrol.length;
    const wp = level.patrol[sb.wpIdx];
    sb.char.setWalking(1);
    if (followPath(sb, sb.nav, wp[0], wp[1], 2.64, dt) !== 'moving') {
      const schritt = Math.random() < 0.25 ? 2 : 1;
      sb.wpIdx = ((sb.wpIdx + sb.richtung * schritt) % n + n) % n;
      if (Math.random() < 0.4) {
        sb.spinT = 1.4 + Math.random() * 1.8;
        sb.spinDir = Math.random() < 0.5 ? 1 : -1;
      }
    }

    if (spaet && !sb.spaetBonus) {
      sb.spaetBonus = true;
      sb.investsLeft++;
      sb.investT = Math.min(sb.investT, 2);
    }
    if (sb.investT <= 0 && ctx.grace <= 0 && sb.investsLeft > 0) {
      const ziel = untersuchungsZiel(sb, ctx);
      if (ziel) {
        sb.invest = ziel;
        sb.investsLeft--;
      }
      sb.investT = 9 + Math.random() * 6;
    }

    sb.fakeT -= dt;
    if (sb.fakeT <= 0 && sb.shootT <= 0 && ctx.grace <= 0) {
      if (Math.random() < 0.65) {
        const spot = pickFakeTarget(sb, ctx);
        if (spot) sb.aim = { target: spot, actor: null, hit: false, t: 0.4 + Math.random() * 0.5 };
      }
      sb.fakeT = 5 + Math.random() * 13;
    }
  }
  sb.char.update(dt);

  _sbFwd.set(Math.sin(sb.root.rotation.y), 0, Math.cos(sb.root.rotation.y));
  sb.scanT = (sb.scanT === undefined ? 0.6 : sb.scanT) - dt;
  const doScan = sb.scanT <= 0;
  if (doScan) sb.scanT = 0.5;
  for (const a of ctx.actors) {
    if (a.found) continue;
    const ap = a.root.position;
    _toActor.set(ap.x - sp.x, 0, ap.z - sp.z);
    const dist = _toActor.length();
    const inCone = dist < 12 && dist > 0.3 && _toActor.normalize().dot(_sbFwd) > 0.5;
    const mensch = isHumanActor(a);
    const tempo = a.moveAmt || 0;
    const bewegt = tempo > 0.4;
    if (mensch && bewegt) {
      a.letztBewegt = now;
      a.letztPos = { x: ap.x, z: ap.z };
    }
    let sv = sb.sicht.get(a);
    if (!sv) sb.sicht.set(a, (sv = { nr: 0, vis: 0, verdeckt: false }));
    if (doScan) {
      if (inCone) {
        hunterCam.position.set(sp.x, sp.y + 0.8, sp.z);
        hunterCam.fov = Math.min(72, Math.max(10, (360 / Math.PI) * Math.atan(1.3 / dist)));
        hunterCam.updateProjectionMatrix();
        hunterCam.lookAt(ap.x, ap.y + 0.45, ap.z);
        hunterCam.updateMatrixWorld();
        messeSichtbarkeit(hunterCam, a, sv, sb.root, ctx.actors);
        _rayO.set(sp.x, sp.y + 0.75, sp.z);
        _vb.set(ap.x - _rayO.x, ap.y + 0.45 - _rayO.y, ap.z - _rayO.z);
        const od = _vb.length();
        colRay.set(_rayO, _vb.divideScalar(od || 1));
        colRay.far = od;
        const oh = treffer(colRay, level.collisionMeshes, false);
        sv.verdeckt = !!(oh.length && oh[0].distance < od - 0.3);
      } else {
        sv.nr++;
        sv.vis = 0;
      }
    }

    let rate = mensch ? -0.15 : -0.08;
    if (inCone && !sv.verdeckt && ctx.grace <= 0) {
      const weit = Math.max(0, dist - 4) / 8;
      rate = Math.max(0, sv.vis - 0.05 - 0.05 * weit) * 3.2 * (1 - 0.35 * weit);
      if (mensch && bewegt) rate += (0.6 + 0.9 * Math.min(1, tempo / 3)) * Math.max(0.3, 1 - dist / 12);
      if (!mensch) rate += 0.12 + (1 - a.skill) * (dist < 6 ? 1.0 : 0.5);
      if (dist < 2.5 && sv.vis > 0.02) rate += mensch ? 0.35 : 0.5;
      if (spaet) rate *= 1.3;
    } else if (mensch && tempo > 1.5 && dist < 7 && ctx.grace <= 0) {
      rate = 0.3;
      if (!sb.aim && !sb.invest && Math.random() < dt * 0.8) {
        sb.invest = { x: ap.x + (Math.random() - 0.5) * 2, z: ap.z + (Math.random() - 0.5) * 2 };
      }
    }
    a.susp = Math.min(1.6, Math.max(0, (a.susp || 0) + rate * dt));
    if (!sb.aim && sb.shootT <= 0 && a.susp >= (a.suspTh || 1)) {
      let treffer = mensch && bewegt ? 0.6 : 0.85;
      if (dist > 9) treffer *= 0.75;
      sb.aim = {
        target: { x: ap.x, z: ap.z },
        actor: a,
        hit: Math.random() < treffer,
        t: 0.25 + Math.random() * 0.45,
      };
    }
  }
}

function updateGame(dt) {
  updateJets(dt);
  updateSchneeBaelle(dt);
  if (phase === 'lobby') {
    updateLobby(dt);
    if (net.online && netIsHost()) updateLobbyBots(dt);
  } else if (phase === 'role') {
    if (!net.online) {
      roleT -= dt;
      if (roleT <= 0 && !roundStarting) {
        roundStarting = true;
        startMatchRound().catch((err) => console.error(err)).finally(() => { roundStarting = false; });
      }
    }
  } else if (phase === 'paint') {
    questEvent('playtime', dt);
    if (net.online) paintT = (netPhaseEnd - Date.now()) / 1000;
    else paintT -= dt;
    zeitZeigen(paintT);
    updateHiderBots(dt);
    if (net.online && youAreSeeker) {
      $('seekerWaitN').textContent = Math.max(0, Math.ceil(paintT));
      updateLobbyBots(dt);
    }
    if (!net.online && paintT <= 0) startSeekWatch();
  } else if (phase === 'seekWatch' && seek) {
    if (net.online) seek.timer = (netPhaseEnd - Date.now()) / 1000;
    if (playerActor && !playerActor.found) {
      matchXP += dt;
      questEvent('survive', dt);
      questEvent('playtime', dt);
    }
    updateHiderBots(dt);
    if (seekerBot || seekerBots.size) updateSeekWatch(dt);
    else updateSeekWatchRemote(dt);
  } else if (phase === 'seekPlay' && hunt) {
    if (net.online) hunt.time = (netPhaseEnd - Date.now()) / 1000;
    else hunt.time -= dt;
    if (net.online && netIsHost() && botHunt) {
      botHunt.grace = Math.max(0, botHunt.grace - dt);
      for (const sb of seekerBots.values()) sucherBotSchritt(sb, botHunt, dt);
    }
    matchXP += dt;
    questEvent('playtime', dt);
    hunt.guessCd = Math.max(0, hunt.guessCd - dt);
    $('crosshair').classList.toggle('cool', hunt.guessCd > 0.02);
    zeitZeigen(hunt.time);
    if (!net.online && hunt.time <= 0) endSeekerRound();
  }
}

const camRay = new THREE.Raycaster();
const _camDir = new THREE.Vector3();
let preClampDist = null;
function clampCameraToWalls() {
  if (!level) return;
  const meshes = level.collisionMeshes;
  const list = meshes || level.group.children;
  _camDir.copy(camera.position).sub(controls.target);
  const dist = _camDir.length();
  if (dist < 0.3) return;
  _camDir.divideScalar(dist);
  camRay.set(controls.target, _camDir);
  camRay.far = Math.max(dist, preClampDist || 0);
  const hits = treffer(camRay, list, !meshes);
  if (hits.length && hits[0].distance - 0.12 < dist) {
    if (preClampDist === null) preClampDist = dist;
    const d = Math.max(0.3, hits[0].distance - 0.12);
    camera.position.copy(controls.target).addScaledVector(_camDir, d);
  } else if (preClampDist !== null) {
    const free = hits.length ? hits[0].distance - 0.12 : preClampDist;
    const want = Math.min(preClampDist, free, controls.maxDistance);
    const next = Math.min(want, dist + 0.12);
    camera.position.copy(controls.target).addScaledVector(_camDir, next);
    if (next >= preClampDist - 0.01) preClampDist = null;
  }
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  umrandungenAnpassen();
  invLayout();
  lobbyPlatz();
  radPlatz();
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
const FPS_EL = new URLSearchParams(location.search).has('fps') ? document.getElementById('fps') : null;
if (FPS_EL) FPS_EL.classList.remove('hidden');
const fpsZ = { n: 0, t0: 0, max: 0, js: 0, letzt: 0 };
const gpuZ = { bild: 0, liste: [], summe: 0, n: 0, hinten: 0 };
function gpuMessen() {
  const gl = renderer.getContext();
  if (!gl.fenceSync) return;
  gpuZ.bild++;
  gpuZ.liste.push([gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), gpuZ.bild]);
  while (gpuZ.liste.length) {
    const [f, nr] = gpuZ.liste[0];
    if (gpuZ.liste.length <= 8 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED) break;
    gl.deleteSync(f);
    gpuZ.liste.shift();
    gpuZ.summe += gpuZ.bild - nr;
    gpuZ.n++;
  }
}
function markenText(m, reihe, start) {
  let vorher = m[start] || 0;
  const teile = [];
  for (const [k, name] of reihe) {
    if (!m[k]) continue;
    teile.push(name + ' ' + ((m[k] - vorher) / 1000).toFixed(2));
    vorher = m[k];
  }
  return teile.join('  ');
}
function fpsTakt(ts, start) {
  gpuMessen();
  const jetzt = performance.now();
  const roh = fpsZ.letzt && ts ? ts - fpsZ.letzt : 0;
  fpsZ.letzt = ts || 0;
  fpsZ.n++;
  fpsZ.max = Math.max(fpsZ.max, roh);
  fpsZ.js += jetzt - start;
  if (!fpsZ.t0) fpsZ.t0 = jetzt;
  if (jetzt - fpsZ.t0 < 500) return;
  const sek = (jetzt - fpsZ.t0) / 1000;
  if (gpuZ.n) {
    gpuZ.hinten = gpuZ.summe / gpuZ.n;
    gpuZ.summe = 0;
    gpuZ.n = 0;
  }
  const info = renderer.info.render;
  let text = Math.round(fpsZ.n / sek) + ' FPS   max ' + Math.round(fpsZ.max) + ' ms\nJS ' + (fpsZ.js / fpsZ.n).toFixed(1) + ' ms   GPU lag ' + gpuZ.hinten.toFixed(1) + '\n' + renderer.domElement.width + 'x' + renderer.domElement.height + '   x' + renderer.getPixelRatio().toFixed(2) + '   ' + info.calls + ' calls   ' + Math.round(info.triangles / 1000) + 'k tris\n' + phase + '   programs ' + renderer.info.programs.length;
  text += '\nLoad ' + (ladeMarken.bild ? (ladeMarken.bild / 1000).toFixed(1) + 's   ' : '') + markenText(ladeMarken, [['modul', 'JS'], ['figur', 'Char'], ['posen', 'Poses'], ['menue', 'Menu'], ['bild', 'Frame']], 'nix');
  if (rundeMarken.t0) {
    const ende = rundeMarken.bild || rundeMarken.fertig;
    text += '\nRound ' + (ende ? ((ende - rundeMarken.t0) / 1000).toFixed(2) + 's   ' : '') + markenText(rundeMarken, [['map', 'Map'], ['shader', 'Shader'], ['verstecke', 'Spots'], ['bots', 'Bots'], ['fertig', 'Setup'], ['bild', 'Frame']], 't0');
    if (rundeMarken.vorMap != null) text += '\nDuring role card: Map ' + (rundeMarken.vorMap / 1000).toFixed(2) + '  Spots ' + ((rundeMarken.vorSpots || 0) / 1000).toFixed(2) + '  Shader ' + (rundeMarken.vorShader / 1000).toFixed(2);
  }
  FPS_EL.textContent = text;
  fpsZ.n = 0;
  fpsZ.t0 = jetzt;
  fpsZ.max = 0;
  fpsZ.js = 0;
}

function animate(ts) {
  requestAnimationFrame(animate);
  const bildStart = performance.now();
  lastSimT = performance.now();
  const dt = Math.min(clock.getDelta(), 0.05);
  if (character) character.update(dt);
  for (const b of bots) b.char.update(dt);
  updateMovement(dt);
  updateGame(dt);
  if (titleGroup && titleGroup.userData.tick) titleGroup.userData.tick(dt);
  if (level && level.tick) level.tick(dt);
  syncLobbyAd();
  updatePuppets(dt);
  sendMyState(dt);
  streamBots(dt);
  if (IS_TOUCH) {
    const inGame = phase === 'lobby' || phase === 'paint' || phase === 'seekPlay'
      || (phase === 'seekWatch' && seek && !seek.spectate && playerActor && !playerActor.found);
    $('touchUI').classList.toggle('hidden', !inGame || paintMode || wheelOpen);
    $('btnShoot').classList.toggle('hidden', phase !== 'seekPlay');
    document.documentElement.classList.toggle('seeking', phase === 'seekPlay');
  }
  if (phase === 'seekPlay') {
    applyLook();
  } else if (freecam && (phase === 'paint' || phase === 'seekWatch')) {
    applyLook();
  } else if (look.on && lookEligible()) {
    applyLook();
    clampCameraToWalls();
  } else if (phase === 'paint' || phase === 'home' || phase === 'lobby' || (phase === 'seekWatch' && seek && !seek.spectate)) {
    controls.update();
    if (controls.enabled) clampCameraToWalls();
  }
  if (invOffen && invTab === 'tags' && character) invSchildSetzen();
  huetePflegen();
  renderer.render(scene, camera);
  if (pipettenWunsch) {
    const w = pipettenWunsch;
    pipettenWunsch = null;
    setColor(pickColorAt(w));
  }
  if (!ladeMarken.bild) ladeMarken.bild = performance.now();
  if (rundeMarken.fertig && !rundeMarken.bild) rundeMarke('bild');
  if (FPS_EL) fpsTakt(ts, bildStart);
}
animate();
if (!winter()) gunLaden();
const ungezoomt = () => !window.visualViewport || visualViewport.scale <= 1.01;
for (const art of ['gesturestart', 'gesturechange']) document.addEventListener(art, (e) => { if (ungezoomt()) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && ungezoomt()) e.preventDefault(); }, { passive: false });
let grafikWeg = false;
function grafikNeuLaden() {
  try {
    saveGame();
  } catch (e) {}
  try {
    sessionStorage.setItem('pth_grafikNeu', String(Date.now()));
  } catch (e) {}
  location.reload();
}
function grafikHinweis() {
  if (document.getElementById('grafikWeg')) return;
  const k = document.createElement('button');
  k.id = 'grafikWeg';
  k.textContent = 'Tap to reload the game';
  k.style.cssText = 'position:fixed;inset:0;z-index:99999;border:0;background:#14121a;color:#fff;font:800 22px Arial,sans-serif';
  k.addEventListener('click', grafikNeuLaden);
  document.body.appendChild(k);
}
function grafikPruefen() {
  if (!grafikWeg || document.visibilityState !== 'visible') return;
  let zuletzt = 0;
  try {
    zuletzt = Number(sessionStorage.getItem('pth_grafikNeu')) || 0;
  } catch (e) {}
  if (Date.now() - zuletzt < 30000) grafikHinweis();
  else grafikNeuLaden();
}
canvas.addEventListener('webglcontextlost', () => {
  grafikWeg = true;
  try {
    saveGame();
  } catch (e) {}
  setTimeout(grafikPruefen, 300);
});
canvas.addEventListener('webglcontextrestored', grafikPruefen);
document.addEventListener('visibilitychange', grafikPruefen);
zeitHolen();
