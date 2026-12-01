import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const RENTIER_S = 1.3;
const RENTIER_SITZ = 0.65 * RENTIER_S;
const KUFE_R = 1.2, KUFE_W = 0.5, KUFE_D = 0.034;

const B = {
  hips: 0, chest: 1, head: 2,
  uArmL: 3, fArmL: 4, handL: 5,
  uArmR: 6, fArmR: 7, handR: 8,
  thighL: 9, shinL: 10, footL: 11,
  thighR: 12, shinR: 13, footR: 14,
};
const BONE_NAMES = Object.keys(B);

const J = {
  hips: new THREE.Vector3(0, 0.98, 0),
  chest: new THREE.Vector3(0, 1.125, 0),
  head: new THREE.Vector3(0, 1.40, 0),
  shoulderL: new THREE.Vector3(0.22, 1.285, 0),
  elbowL: new THREE.Vector3(0.294, 1.057, 0),
  wristL: new THREE.Vector3(0.339, 0.801, 0),
  shoulderR: new THREE.Vector3(-0.22, 1.285, 0),
  elbowR: new THREE.Vector3(-0.294, 1.057, 0),
  wristR: new THREE.Vector3(-0.339, 0.801, 0),
  hipL: new THREE.Vector3(0.115, 0.81, 0),
  kneeL: new THREE.Vector3(0.12, 0.44, 0),
  ankleL: new THREE.Vector3(0.125, 0.12, 0),
  hipR: new THREE.Vector3(-0.115, 0.81, 0),
  kneeR: new THREE.Vector3(-0.12, 0.44, 0),
  ankleR: new THREE.Vector3(-0.125, 0.12, 0),
};

const POSES = [
  { name: 'Idle', rot: {} },
  { name: 'T-Pose', rot: { uArmL: [0, 0, 72 * D], uArmR: [0, 0, -72 * D] } },
  { name: 'Arms Up', rot: { uArmL: [0, 0, 158 * D], uArmR: [0, 0, -158 * D] } },
  { name: 'Wave', rot: { uArmR: [0, 0, -122 * D], fArmR: [0, 0, -45 * D], head: [0, 0, 10 * D] } },

  { name: 'Side', hipY: -0.68, rot: { hips: [0, 0, -90 * D], head: [0, 0, 16 * D], uArmL: [0, 0, 163 * D], fArmL: [0, 0, 6 * D], thighL: [0, 0, -8 * D], thighR: [0, 0, 8 * D] } },

  { name: 'Ball', hipY: -0.6, rot: { hips: [52 * D, 0, 0], head: [28 * D, 0, 0], thighL: [-118 * D, 0, 0], thighR: [-118 * D, 0, 0], shinL: [118 * D, 0, 0], shinR: [118 * D, 0, 0], uArmL: [-78 * D, 0, 10 * D], uArmR: [-78 * D, 0, -10 * D], fArmL: [-30 * D, 0, 0], fArmR: [-30 * D, 0, 0] } },

  { name: 'Star', hipY: -0.79, rot: { hips: [-90 * D, 0, 0], uArmL: [0, 0, 72 * D], uArmR: [0, 0, -72 * D], thighL: [0, 0, 22 * D], thighR: [0, 0, -22 * D] } },

  { name: 'Sit', hipY: -0.58, rot: { chest: [-7 * D, 0, 0], head: [4 * D, 0, 0], thighL: [-86 * D, 0, 10 * D], thighR: [-86 * D, 0, -10 * D], shinL: [8 * D, 0, 0], shinR: [8 * D, 0, 0], uArmL: [-6 * D, 0, 12 * D], uArmR: [-6 * D, 0, -12 * D], fArmL: [-14 * D, 0, 0], fArmR: [-14 * D, 0, 0] } },

  { name: 'Lay', hipY: -0.79, rot: { hips: [-90 * D, 0, 0] } },

  { name: 'Handstand', hipY: -0.1, rot: { hips: [180 * D, 0, 0], chest: [10 * D, 0, 0], head: [-46 * D, 0, 0], uArmL: [0, 0, 162 * D], uArmR: [0, 0, -162 * D], fArmL: [0, 0, 8 * D], fArmR: [0, 0, -8 * D], thighL: [-12 * D, 0, 14 * D], thighR: [-12 * D, 0, -14 * D], shinL: [20 * D, 0, 0], shinR: [20 * D, 0, 0] } },

  { name: 'Dab', rot: { chest: [0, -14 * D, 0], head: [34 * D, -18 * D, -16 * D], uArmR: [0, 0, -126 * D], fArmR: [0, 0, -78 * D], uArmL: [0, 0, 152 * D], fArmL: [0, 0, 12 * D], thighL: [0, 0, 7 * D], thighR: [0, 0, -7 * D] } },
  { name: 'Crouch', hipY: -0.56, rot: { chest: [18 * D, 0, 0], head: [-6 * D, 0, 0], thighL: [-90 * D, 0, 8 * D], thighR: [-90 * D, 0, -8 * D], shinL: [110 * D, 0, 0], shinR: [110 * D, 0, 0], uArmL: [-40 * D, 0, 10 * D], uArmR: [-40 * D, 0, -10 * D], fArmL: [-50 * D, 0, 0], fArmR: [-50 * D, 0, 0] } },
  { name: 'Split', hipY: -0.81, rot: { thighL: [0, 0, 90 * D], thighR: [0, 0, -90 * D], uArmL: [0, 0, 75 * D], uArmR: [0, 0, -75 * D], head: [0, 0, 0] } },
  { name: 'Wheel', hipY: -0.34, rot: { hips: [-90 * D, 0, -90 * D], chest: [-40 * D, 0, 0], head: [-30 * D, 0, 0], thighL: [78 * D, 0, 6 * D], thighR: [78 * D, 0, -6 * D], shinL: [-14 * D, 0, 0], shinR: [-14 * D, 0, 0], uArmL: [-40 * D, 0, 168 * D], uArmR: [-40 * D, 0, -168 * D], fArmL: [-10 * D, 0, 0], fArmR: [-10 * D, 0, 0] } },
  { name: 'Statue', rot: { chest: [5 * D, 0, 0], head: [8 * D, 0, -6 * D], uArmR: [-70 * D, 0, -25 * D], fArmR: [-110 * D, 0, 0], uArmL: [-55 * D, 0, 10 * D], fArmL: [-45 * D, 0, -70 * D], thighL: [-12 * D, 0, 0], thighR: [5 * D, 0, 0], hips: [0, 0, -3 * D] } },
  { name: 'Present', hipY: -0.6, rot: { hips: [82 * D, 0, 0], chest: [14 * D, 0, 0], head: [18 * D, 0, 0], thighL: [-128 * D, 0, 7 * D], thighR: [-128 * D, 0, -7 * D], shinL: [138 * D, 0, 0], shinR: [138 * D, 0, 0], uArmL: [-8 * D, 0, 12 * D], uArmR: [-8 * D, 0, -12 * D], fArmL: [-95 * D, 0, 0], fArmR: [-95 * D, 0, 0] } },
  { name: 'Reindeer', hipY: -0.41, rot: { hips: [90 * D, 0, 0], head: [-70 * D, 0, 0], thighL: [-90 * D, 0, 0], thighR: [-90 * D, 0, 0], shinL: [90 * D, 0, 0], shinR: [90 * D, 0, 0], uArmL: [-90 * D, 0, 0], uArmR: [-90 * D, 0, 0] } },
  { name: 'Sled', hipY: -0.735, rot: { hips: [-35 * D, 0, 0], head: [15 * D, 0, 0], thighL: [-90 * D, 0, 4 * D], thighR: [-90 * D, 0, -4 * D], uArmL: [-55 * D, 0, 10 * D], uArmR: [-55 * D, 0, -10 * D] } },
  { name: 'Ice Skater', hipY: -0.055, rot: { hips: [40 * D, 0, 0], head: [-30 * D, 0, 0], thighL: [-40 * D, 0, 0], thighR: [60 * D, 0, 0], uArmL: [0, 0, 80 * D], uArmR: [0, 0, -80 * D] } },
  { name: 'Candle', hipY: -0.315, rot: { hips: [168 * D, 0, 0], chest: [8 * D, 0, 0], head: [85 * D, 0, 0], thighL: [12 * D, 0, 0], thighR: [12 * D, 0, 0], uArmL: [0, 0, 90 * D], uArmR: [0, 0, -90 * D] } },
  { name: 'Wreath', hipY: -0.5, rot: { hips: [0, 0, 90 * D], chest: [45 * D, 0, 0], head: [40 * D, 0, 0], thighL: [-120 * D, 0, 0], thighR: [-110 * D, 0, 0], shinL: [120 * D, 0, 0], shinR: [120 * D, 0, 0], uArmL: [-70 * D, 0, 10 * D], uArmR: [-70 * D, 0, -10 * D], fArmL: [-70 * D, 0, 0], fArmR: [-70 * D, 0, 0] } },
  { name: 'Caroler', hipY: -0.335, rot: { head: [8 * D, 0, 0], thighR: [0, 0, -4 * D], shinR: [90 * D, 0, 0], thighL: [-90 * D, 0, 6 * D], shinL: [90 * D, 0, 0], uArmL: [-35 * D, 0, 15 * D], uArmR: [-35 * D, 0, -15 * D], fArmL: [-80 * D, 0, -25 * D], fArmR: [-80 * D, 0, 25 * D] } },
  { name: 'Tree', hipY: -0.015, rot: { head: [-6 * D, 0, 0], thighL: [0, 0, -3.5 * D], thighR: [0, 0, 3.5 * D], uArmL: [0, 0, 44 * D], uArmR: [0, 0, -44 * D] } },
  { name: 'Gift', prop: 'geschenk', rot: { head: [6 * D, -10 * D, 0], chest: [0, -6 * D, 0], uArmR: [-28 * D, 0, -6 * D], fArmR: [-64 * D, 0, 0], uArmL: [0, 0, 7 * D], fArmL: [-8 * D, 0, 0] } },
  { name: 'Rocking Reindeer', prop: 'schaukelrentier', sitz: RENTIER_SITZ, schaukeln: true, vorschau: 0.7, vorschauS: 0.8, rot: { chest: [8 * D, 0, 0], head: [-8 * D, 0, 0], thighL: [-58 * D, 0, 26 * D], thighR: [-58 * D, 0, -26 * D], shinL: [62 * D, 0, 0], shinR: [62 * D, 0, 0], uArmL: [-48 * D, 0, -4 * D], uArmR: [-48 * D, 0, 4 * D], fArmL: [-12 * D, 0, 0], fArmR: [-12 * D, 0, 0] } },
];

export const RESERVE_POSEN = [
  { name: 'Salute', rot: { uArmR: [-30 * D, 0, -95 * D], fArmR: [-20 * D, 0, -135 * D], chest: [0, 0, -4 * D], head: [-6 * D, 0, 0] } },
  { name: 'Bow', hipY: -0.04, rot: { chest: [52 * D, 0, 0], head: [22 * D, 0, 0], uArmL: [28 * D, 0, 18 * D], uArmR: [28 * D, 0, -18 * D], fArmL: [10 * D, 0, 0], fArmR: [10 * D, 0, 0] } },
  { name: 'Superhero', rot: { uArmR: [0, 0, -168 * D], fArmR: [0, 0, -4 * D], uArmL: [0, 0, 58 * D], fArmL: [0, 0, 100 * D], chest: [0, 0, 6 * D], head: [-8 * D, 0, -10 * D] } },
  { name: 'Flex', rot: { uArmL: [0, 0, 98 * D], fArmL: [0, 0, 125 * D], uArmR: [0, 0, -98 * D], fArmR: [0, 0, -125 * D], chest: [-4 * D, 0, 0] } },
];

function atlasUVs(geo, cellIndex) {
  const cx = (cellIndex % 4) * 0.25;
  const cy = Math.floor(cellIndex / 4) * 0.25;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, cx + 0.035 + uv.getX(i) * 0.18, cy + 0.035 + uv.getY(i) * 0.18);
  }
}

function rigidSkin(geo, boneIndex) {
  const n = geo.attributes.position.count;
  const si = new Uint16Array(n * 4);
  const sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    si[i * 4] = boneIndex;
    sw[i * 4] = 1;
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
}

function ball(radius, pos, scale, boneIndex, cellIndex, wSeg = 20, hSeg = 14) {
  const geo = new THREE.SphereGeometry(radius, wSeg, hSeg);
  const m = new THREE.Matrix4().compose(
    pos,
    new THREE.Quaternion(),
    scale || new THREE.Vector3(1, 1, 1)
  );
  geo.applyMatrix4(m);
  rigidSkin(geo, boneIndex);
  atlasUVs(geo, cellIndex);
  return geo;
}

function limb(a, b, radius, boneIndex, cellIndex, radial = 14, caps = 5) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CapsuleGeometry(radius, len, caps, radial);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  geo.applyMatrix4(new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1)));
  rigidSkin(geo, boneIndex);
  atlasUVs(geo, cellIndex);
  return geo;
}

function slab(y0, y1, radius, sx, sz, boneIndex, cellIndex) {
  const geo = new THREE.CapsuleGeometry(radius, y1 - y0, 8, 24);
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(0, (y0 + y1) / 2, 0),
    new THREE.Quaternion(),
    new THREE.Vector3(sx, 1, sz)
  );
  geo.applyMatrix4(m);
  rigidSkin(geo, boneIndex);
  atlasUVs(geo, cellIndex);
  return geo;
}

function wuerfelUV(geo) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const f = (i / 4) | 0;
    uv.setXY(i, (f % 3) / 3 + uv.getX(i) / 3, Math.floor(f / 3) / 2 + uv.getY(i) / 2);
  }
}
function block(a, b, w, boneIndex, cellIndex) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.BoxGeometry(w, len + w * 0.9, w);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  geo.applyMatrix4(new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1)));
  wuerfelUV(geo);
  rigidSkin(geo, boneIndex);
  atlasUVs(geo, cellIndex);
  return geo;
}
function kasten(x, y, z, w, h, d, boneIndex, cellIndex) {
  const geo = new THREE.BoxGeometry(w, h, d);
  geo.translate(x, y, z);
  wuerfelUV(geo);
  rigidSkin(geo, boneIndex);
  atlasUVs(geo, cellIndex);
  return geo;
}
function rundeTeile(armR, legR, rumpfR, sx, sz, kopfR, kopfY, kopfScale) {
  return [
    slab(0.945, 1.025, rumpfR, sx, sz, B.hips, 0),
    slab(1.045, 1.185, rumpfR, sx, sz, B.chest, 1),
    ball(kopfR, new THREE.Vector3(0, kopfY, 0), kopfScale, B.head, 2, 24, 18),
    limb(J.shoulderL, J.elbowL, armR, B.uArmL, 3),
    limb(J.elbowL, J.wristL, armR, B.fArmL, 4),
    limb(J.shoulderR, J.elbowR, armR, B.uArmR, 5),
    limb(J.elbowR, J.wristR, armR, B.fArmR, 6),
    limb(J.hipL, J.kneeL, legR, B.thighL, 7),
    limb(J.kneeL, J.ankleL, legR, B.shinL, 8),
    limb(J.hipR, J.kneeR, legR, B.thighR, 9),
    limb(J.kneeR, J.ankleR, legR, B.shinR, 10),
  ];
}
function blockTeile() {
  return [
    kasten(0, 0.985, 0, 0.5, 0.3, 0.28, B.hips, 0),
    kasten(0, 1.2, 0, 0.52, 0.36, 0.3, B.chest, 1),
    kasten(0, 1.585, 0, 0.46, 0.46, 0.44, B.head, 2),
    block(J.shoulderL, J.elbowL, 0.16, B.uArmL, 3),
    block(J.elbowL, J.wristL, 0.15, B.fArmL, 4),
    block(J.shoulderR, J.elbowR, 0.16, B.uArmR, 5),
    block(J.elbowR, J.wristR, 0.15, B.fArmR, 6),
    block(J.hipL, J.kneeL, 0.2, B.thighL, 7),
    block(J.kneeL, J.ankleL, 0.19, B.shinL, 8),
    block(J.hipR, J.kneeR, 0.2, B.thighR, 9),
    block(J.kneeR, J.ankleR, 0.19, B.shinR, 10),
  ];
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GELENKE = {
  snowman: {
    hipL: V(0.125, 0.3, 0), kneeL: V(0.13, 0.18, 0.005), ankleL: V(0.135, 0.07, 0.01),
    hipR: V(-0.125, 0.3, 0), kneeR: V(-0.13, 0.18, 0.005), ankleR: V(-0.135, 0.07, 0.01),
  },
};
function teilUV(geo, cellIndex, u0, v0, u1, v1) {
  const cx = (cellIndex % 4) * 0.25;
  const cy = Math.floor(cellIndex / 4) * 0.25;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, cx + 0.035 + (u0 + uv.getX(i) * (u1 - u0)) * 0.18, cy + 0.035 + (v0 + uv.getY(i) * (v1 - v0)) * 0.18);
  }
}
function drehform(profil, a, b, radial, sx, sz) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const pts = profil.map(([s, r]) => new THREE.Vector2(Math.max(0.0001, r), s * len - len / 2));
  const geo = new THREE.LatheGeometry(pts, radial || 18);
  geo.scale(sx || 1, 1, sz || 1);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  geo.applyMatrix4(new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1)));
  return geo;
}
function drehteil(profil, a, b, boneIndex, cellIndex, radial, sx, sz) {
  const geo = drehform(profil, a, b, radial, sx, sz);
  rigidSkin(geo, boneIndex);
  atlasUVs(geo, cellIndex);
  return geo;
}
function flachLimb(a, b, radius, dicke, boneIndex, cellIndex) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CapsuleGeometry(radius, len, 5, 16);
  geo.scale(1, 1, dicke);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  geo.applyMatrix4(new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1)));
  rigidSkin(geo, boneIndex);
  atlasUVs(geo, cellIndex);
  return geo;
}
function mehrteilig(geos, boneIndex, cellIndex) {
  const n = geos.length;
  const spalten = Math.ceil(Math.sqrt(n));
  const zeilen = Math.ceil(n / spalten);
  geos.forEach((g, i) => {
    const sp = i % spalten, ze = Math.floor(i / spalten);
    teilUV(g, cellIndex, sp / spalten + 0.02, ze / zeilen + 0.02, (sp + 1) / spalten - 0.02, (ze + 1) / zeilen - 0.02);
    rigidSkin(g, boneIndex);
  });
  return mergeGeometries(geos, false);
}
function kugelForm(r, pos, scale, w, h) {
  const geo = new THREE.SphereGeometry(r, w || 12, h || 10);
  geo.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion(), scale || new THREE.Vector3(1, 1, 1)));
  return geo;
}
function zickzack(mitte, radius, zacken, hoehe, dicke, achse) {
  const pts = [];
  const n = zacken * 2;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const y = (i % 2 ? 1 : -1) * hoehe;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.1), n * 4, dicke, 6, true);
  if (achse) geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, achse.clone().normalize()));
  geo.translate(mitte.x, mitte.y, mitte.z);
  return geo;
}
function schneemannTeile() {
  const G = Object.assign({}, J, GELENKE.snowman);
  const fuss = [[0, 0], [0.02, 0.062], [0.35, 0.084], [0.72, 0.098], [0.9, 0.09], [1, 0]];
  const finger = (w, s, bone) => mehrteilig([
    drehform([[0, 0.016], [1, 0.006]], w, V(w.x + s * 0.05, w.y - 0.085, w.z + 0.02), 6),
    drehform([[0, 0.014], [1, 0.005]], w, V(w.x + s * 0.085, w.y - 0.05, w.z - 0.02), 6),
    drehform([[0, 0.012], [1, 0.005]], V(w.x + s * 0.01, w.y + 0.07, w.z), V(w.x + s * 0.06, w.y + 0.1, w.z + 0.01), 6),
  ], bone, s > 0 ? 12 : 13);
  return [
    ball(0.38, V(0, 0.53, 0.01), V(1.03, 1.0, 0.95), B.hips, 0, 30, 22),
    ball(0.262, V(0, 1.15, 0), V(1, 0.98, 0.98), B.chest, 1, 26, 18),
    ball(0.21, V(0, 1.6, 0), null, B.head, 2, 24, 18),
    drehteil([[0, 0.034], [0.5, 0.03], [1, 0.026]], J.shoulderL, J.elbowL, B.uArmL, 3, 8),
    drehteil([[0, 0.028], [1, 0.02]], J.elbowL, J.wristL, B.fArmL, 4, 8),
    drehteil([[0, 0.034], [0.5, 0.03], [1, 0.026]], J.shoulderR, J.elbowR, B.uArmR, 5, 8),
    drehteil([[0, 0.028], [1, 0.02]], J.elbowR, J.wristR, B.fArmR, 6, 8),
    limb(G.hipL, G.kneeL, 0.08, B.thighL, 7),
    drehteil(fuss, G.kneeL, V(0.14, 0, 0.04), B.shinL, 8, 16, 1, 1.25),
    limb(G.hipR, G.kneeR, 0.08, B.thighR, 9),
    drehteil(fuss, G.kneeR, V(-0.14, 0, 0.04), B.shinR, 10, 16, 1, 1.25),
    drehteil([[0, 0.036], [0.35, 0.032], [1, 0.004]], V(0, 1.6, 0.19), V(0, 1.59, 0.36), B.head, 11, 12),
    finger(J.wristL, 1, B.fArmL),
    finger(J.wristR, -1, B.fArmR),
  ];
}

function nussknackerTeile() {
  const hose = [[0, 0], [0.01, 0.205], [0.75, 0.21], [0.8, 0.225], [0.97, 0.225], [1, 0]];
  const jacke = [[0, 0], [0.02, 0.22], [0.8, 0.237], [0.95, 0.22], [1, 0]];
  const kopf = [[0, 0], [0.02, 0.168], [0.9, 0.172], [1, 0]];
  const hut = [[0, 0], [0.02, 0.172], [0.12, 0.172], [0.14, 0.165], [0.9, 0.168], [0.96, 0.18], [1, 0]];
  return [
    drehteil(hose, V(0, 0.79, 0), V(0, 1.05, 0), B.hips, 0, 22, 1, 0.82),
    drehteil(jacke, V(0, 1.03, 0), V(0, 1.37, 0), B.chest, 1, 22, 1, 0.82),
    drehteil(kopf, V(0, 1.36, 0), V(0, 1.62, 0), B.head, 2, 20),
    drehteil([[0, 0], [0.04, 0.078], [0.96, 0.076], [1, 0]], J.shoulderL, J.elbowL, B.uArmL, 3, 12),
    drehteil([[0, 0], [0.04, 0.072], [0.78, 0.072], [0.8, 0.086], [0.92, 0.086], [1, 0]], J.elbowL, J.wristL, B.fArmL, 4, 12),
    drehteil([[0, 0], [0.04, 0.078], [0.96, 0.076], [1, 0]], J.shoulderR, J.elbowR, B.uArmR, 5, 12),
    drehteil([[0, 0], [0.04, 0.072], [0.78, 0.072], [0.8, 0.086], [0.92, 0.086], [1, 0]], J.elbowR, J.wristR, B.fArmR, 6, 12),
    drehteil([[0, 0], [0.03, 0.095], [0.97, 0.095], [1, 0]], J.hipL, J.kneeL, B.thighL, 7, 12),
    drehteil([[0, 0], [0.02, 0.1], [0.3, 0.102], [0.32, 0.112], [0.94, 0.116], [1, 0]], J.kneeL, V(0.125, 0.02, 0.01), B.shinL, 8, 14),
    drehteil([[0, 0], [0.03, 0.095], [0.97, 0.095], [1, 0]], J.hipR, J.kneeR, B.thighR, 9, 12),
    drehteil([[0, 0], [0.02, 0.1], [0.3, 0.102], [0.32, 0.112], [0.94, 0.116], [1, 0]], J.kneeR, V(-0.125, 0.02, 0.01), B.shinR, 10, 14),
    drehteil(hut, V(0, 1.6, -0.005), V(0, 1.86, -0.005), B.head, 11, 22, 1.07, 1.07),
    kasten(0, 1.405, 0.115, 0.26, 0.1, 0.12, B.head, 12),
    ball(0.036, V(0, 1.5, 0.172), V(1, 1.1, 1), B.head, 13, 12, 10),
    ball(0.08, V(0.225, 1.33, 0), V(1.15, 0.45, 1.05), B.chest, 14, 14, 10),
    ball(0.08, V(-0.225, 1.33, 0), V(1.15, 0.45, 1.05), B.chest, 15, 14, 10),
  ];
}

function rohr(punkte, r0, r1, laenge, rund, form) {
  const kurve = new THREE.CatmullRomCurve3(punkte);
  const geo = new THREE.TubeGeometry(kurve, laenge, 1, rund, false);
  const pos = geo.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i <= laenge; i++) {
    const u = i / laenge;
    kurve.getPointAt(u, p);
    const r = r1 + (r0 - r1) * (form ? form(u) : 1 - u);
    for (let j = 0; j <= rund; j++) {
      const k = i * (rund + 1) + j;
      pos.setXYZ(k, p.x + (pos.getX(k) - p.x) * r, p.y + (pos.getY(k) - p.y) * r, p.z + (pos.getZ(k) - p.z) * r);
    }
  }
  geo.computeVertexNormals();
  return geo;
}
function zacke(x, y, z, a, r, h, kipp) {
  const g = new THREE.ConeGeometry(r, h, 4, 1, true);
  g.rotateX(Math.PI);
  g.translate(0, -h / 2, 0);
  g.scale(1, 1, 0.35);
  g.rotateX(-kipp);
  g.rotateY(a);
  g.translate(x, y, z);
  return g;
}
const EL_SAUM = Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2);
const EL_KRAGEN = Array.from({ length: 10 }, (_, i) => ((i + 0.5) / 10) * Math.PI * 2);
const EL_SX = 1.08, EL_SZ = 0.75;
function elfTeile() {
  const tunika = [[0, 0], [0.02, 0.265], [0.1, 0.25], [0.25, 0.228], [0.42, 0.218], [0.6, 0.222], [0.78, 0.214], [0.9, 0.185], [1, 0]];
  const aermel = [[0, 0], [0.04, 0.088], [0.96, 0.084], [1, 0]];
  const unterarm = [[0, 0], [0.04, 0.081], [0.72, 0.077], [0.78, 0.099], [0.93, 0.099], [1, 0]];
  const strumpfOben = [[0, 0], [0.03, 0.094], [0.97, 0.09], [1, 0]];
  const strumpfUnten = [[0, 0], [0.03, 0.088], [0.97, 0.08], [1, 0]];
  const hand = (w, s) => kugelForm(0.058, V(w.x + s * 0.006, w.y - 0.052, w.z + 0.01), V(0.9, 1.1, 0.8), 12, 10);
  const ohr = (s) => drehform([[0, 0.054], [0.45, 0.045], [1, 0.004]], V(s * 0.195, 1.6, -0.01), V(s * 0.355, 1.73, -0.06), 10, 1, 0.42);
  const schuh = (s, bone, cell) => {
    const x = s * 0.125;
    const pkt = [V(x, 0.075, -0.07), V(x, 0.07, 0.04), V(x, 0.078, 0.14), V(x, 0.12, 0.215), V(x, 0.185, 0.215)];
    return mehrteilig([
      rohr(pkt, 0.08, 0.012, 40, 14, (u) => Math.pow(1 - u, 0.8)),
      kugelForm(0.08, V(x, 0.075, -0.07), V(1, 0.95, 1), 14, 10),
      kugelForm(0.03, V(x, 0.2, 0.21), null, 10, 8),
    ], bone, cell);
  };
  const zacken = EL_SAUM.map((a) => zacke(Math.sin(a) * 0.255 * EL_SX, 0.818, Math.cos(a) * 0.255 * EL_SZ, a, 0.044, 0.078, 0.35))
    .concat(EL_KRAGEN.map((a) => zacke(Math.sin(a) * 0.13, 1.37, Math.cos(a) * 0.13 * 0.8, a, 0.05, 0.095, 1.15)));
  return [
    drehteil([[0, 0], [0.04, 0.2], [0.5, 0.212], [0.96, 0.205], [1, 0]], V(0, 0.74, 0), V(0, 1.0, 0), B.hips, 0, 24, 1.1, 0.78),
    drehteil(tunika, V(0, 0.8, 0), V(0, 1.42, 0), B.chest, 1, 28, EL_SX, EL_SZ),
    ball(0.232, V(0, 1.6, 0), V(1, 1.02, 0.95), B.head, 2, 24, 18),
    drehteil(aermel, J.shoulderL, J.elbowL, B.uArmL, 3, 12),
    mehrteilig([drehform(unterarm, J.elbowL, J.wristL, 12), hand(J.wristL, 1)], B.fArmL, 4),
    drehteil(aermel, J.shoulderR, J.elbowR, B.uArmR, 5, 12),
    mehrteilig([drehform(unterarm, J.elbowR, J.wristR, 12), hand(J.wristR, -1)], B.fArmR, 6),
    drehteil(strumpfOben, J.hipL, J.kneeL, B.thighL, 7, 12),
    drehteil(strumpfUnten, J.kneeL, V(0.125, 0.09, 0), B.shinL, 8, 12),
    drehteil(strumpfOben, J.hipR, J.kneeR, B.thighR, 9, 12),
    drehteil(strumpfUnten, J.kneeR, V(-0.125, 0.09, 0), B.shinR, 10, 12),
    mehrteilig(zacken, B.chest, 11),
    mehrteilig([ohr(-1), ohr(1)], B.head, 12),
    schuh(1, B.shinL, 13),
    schuh(-1, B.shinR, 14),
    ball(0.031, V(0, 1.585, 0.222), V(1, 0.9, 0.9), B.head, 15, 10, 8),
  ];
}

function lebkuchenTeile() {
  const knoepfe = mehrteilig([
    kugelForm(0.035, V(0, 1.19, 0.158), V(1, 1, 0.55)),
    kugelForm(0.035, V(0, 1.08, 0.158), V(1, 1, 0.55)),
    kugelForm(0.035, V(0, 0.97, 0.15), V(1, 1, 0.55)),
  ], B.chest, 11);
  const gesicht = mehrteilig([
    kugelForm(0.03, V(-0.075, 1.65, 0.145), V(1, 1.2, 0.5)),
    kugelForm(0.03, V(0.075, 1.65, 0.145), V(1, 1.2, 0.5)),
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.08, 1.56, 0.14), V(-0.04, 1.52, 0.147), V(0.04, 1.52, 0.147), V(0.08, 1.56, 0.14)]), 16, 0.014, 6, false),
  ], B.head, 12);
  const gussL = zickzack(V(0, 0, 0), 0.098, 5, 0.022, 0.012, null);
  const gussR = gussL.clone();
  const lage = (geo, a, b, t, bone, cell) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const p = new THREE.Vector3().addVectors(a, d.clone().multiplyScalar(t));
    geo.scale(1, 1, 0.66);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    geo.translate(p.x, p.y, p.z);
    rigidSkin(geo, bone);
    atlasUVs(geo, cell);
    return geo;
  };
  return [
    slab(0.86, 1.02, 0.25, 1.04, 0.62, B.hips, 0),
    slab(1.02, 1.21, 0.26, 1.04, 0.62, B.chest, 1),
    ball(0.25, V(0, 1.6, 0), V(1, 0.98, 0.6), B.head, 2, 24, 18),
    flachLimb(J.shoulderL, J.elbowL, 0.1, 0.64, B.uArmL, 3),
    flachLimb(J.elbowL, J.wristL, 0.098, 0.64, B.fArmL, 4),
    flachLimb(J.shoulderR, J.elbowR, 0.1, 0.64, B.uArmR, 5),
    flachLimb(J.elbowR, J.wristR, 0.098, 0.64, B.fArmR, 6),
    flachLimb(J.hipL, J.kneeL, 0.115, 0.64, B.thighL, 7),
    flachLimb(J.kneeL, J.ankleL, 0.112, 0.64, B.shinL, 8),
    flachLimb(J.hipR, J.kneeR, 0.115, 0.64, B.thighR, 9),
    flachLimb(J.kneeR, J.ankleR, 0.112, 0.64, B.shinR, 10),
    knoepfe,
    gesicht,
    lage(gussL, J.elbowL, J.wristL, 0.72, B.fArmL, 13),
    lage(gussR, J.elbowR, J.wristR, 0.72, B.fArmR, 14),
  ];
}

function santaTeile() {
  const hose = [[0, 0], [0.04, 0.215], [0.45, 0.24], [0.96, 0.232], [1, 0]];
  const mantel = [[0, 0], [0.03, 0.262], [0.12, 0.288], [0.3, 0.302], [0.5, 0.284], [0.68, 0.247], [0.82, 0.214], [0.93, 0.19], [1, 0]];
  const arm = [[0, 0], [0.04, 0.1], [0.96, 0.095], [1, 0]];
  const unterarm = [[0, 0], [0.04, 0.095], [0.72, 0.09], [0.76, 0.125], [0.94, 0.125], [1, 0]];
  const stiefel = [[0, 0], [0.02, 0.105], [0.08, 0.13], [0.2, 0.128], [0.24, 0.108], [0.9, 0.118], [0.97, 0.12], [1, 0]];
  const faeustling = (w, s, bone, cell) => ball(0.066, V(w.x + s * 0.008, w.y - 0.045, w.z + 0.01), V(0.95, 1.1, 0.85), bone, cell, 14, 10);
  return [
    drehteil(hose, V(0, 0.74, 0), V(0, 1.0, 0), B.hips, 0, 26, 1.05, 0.85),
    drehteil(mantel, V(0, 0.855, 0.03), V(0, 1.45, 0), B.chest, 1, 30, 1, 0.9),
    ball(0.215, V(0, 1.6, 0), V(1, 1.02, 0.95), B.head, 2, 24, 18),
    drehteil(arm, J.shoulderL, J.elbowL, B.uArmL, 3, 14),
    drehteil(unterarm, J.elbowL, J.wristL, B.fArmL, 4, 14),
    drehteil(arm, J.shoulderR, J.elbowR, B.uArmR, 5, 14),
    drehteil(unterarm, J.elbowR, J.wristR, B.fArmR, 6, 14),
    drehteil([[0, 0], [0.03, 0.11], [0.97, 0.11], [1, 0]], J.hipL, J.kneeL, B.thighL, 7, 14),
    drehteil(stiefel, V(0.125, 0.02, 0.015), J.kneeL, B.shinL, 8, 16),
    drehteil([[0, 0], [0.03, 0.11], [0.97, 0.11], [1, 0]], J.hipR, J.kneeR, B.thighR, 9, 14),
    drehteil(stiefel, V(-0.125, 0.02, 0.015), J.kneeR, B.shinR, 10, 16),
    ball(0.2, V(0, 1.41, 0.12), V(1.05, 1.0, 0.75), B.head, 11, 22, 16),
    mehrteilig([kugelForm(0.075, V(-0.06, 1.545, 0.215), V(1, 0.45, 0.6)), kugelForm(0.075, V(0.06, 1.545, 0.215), V(1, 0.45, 0.6))], B.head, 12),
    ball(0.042, V(0, 1.6, 0.205), null, B.head, 13, 12, 10),
    faeustling(J.wristL, 1, B.fArmL, 14),
    faeustling(J.wristR, -1, B.fArmR, 15),
  ];
}

function auf(c, r, d) {
  const n = Math.hypot(d[0] / r[0], d[1] / r[1], d[2] / r[2]);
  return [c[0] + d[0] / n, c[1] + d[1] / n, c[2] + d[2] / n];
}
const beide = (fn) => [fn(-1), fn(1)];
const KOHLE = '#1d1d22', SCHNEE = '#f4f8fb', GOLD = '#e8c04a', FELL = '#f8f7f3', SCHWARZ = '#1b1b1f';
const SM_UNTEN = [[0, 0.53, 0.01], [0.391, 0.38, 0.361]];
const SM_MITTE = [[0, 1.15, 0], [0.262, 0.257, 0.257]];
const SM_KOPF = [[0, 1.6, 0], [0.21, 0.21, 0.21]];
const EL_KOPF = [[0, 1.6, 0], [0.232, 0.23664, 0.2204]];
const EL_ROT = '#c8202c', EL_HAUT = '#f1c9a5', EL_HAAR = '#7a4520', EL_WEISS = '#f6f2ea';
const LB_KOPF = [[0, 1.6, 0], [0.25, 0.245, 0.15]];
const SA_KOPF = [[0, 1.6, 0], [0.215, 0.219, 0.204]];
export const GRUNDBILDER = {
  snowman: [
    [null, SCHNEE],
    [[3, 4, 5, 6, 12, 13], '#6b4226'],
    [[11], '#f07b1a'],
    ...beide((s) => [[2], KOHLE, auf(...SM_KOPF, [s * 0.36, 0.3, 1]), 0.03]),
    ...[[-0.3, -0.2], [-0.15, -0.3], [0, -0.33], [0.15, -0.3], [0.3, -0.2]].map(([x, y]) => [[2], KOHLE, auf(...SM_KOPF, [x, y, 1]), 0.017]),
    [[1], KOHLE, auf(...SM_MITTE, [0, 0.12, 1]), 0.036],
    [[0], KOHLE, auf(...SM_UNTEN, [0, 0.5, 1]), 0.04],
    [[0], KOHLE, auf(...SM_UNTEN, [0, 0.05, 1]), 0.04],
  ],
  nutcracker: [
    [[0], '#22306b'],
    [[1, 3, 4, 5, 6], '#b3202a'],
    [[2, 12], '#f1c9a5'],
    [[7, 9], '#f4f1ea'],
    [[8, 10, 11], SCHWARZ],
    [[13], '#e89a8a'],
    [[14, 15], GOLD],
    [[2], '#f4f1ea', [0, 1.5, -0.3], 0.33, [0, 0, 1]],
    ...beide((s) => [[2], SCHWARZ, [s * 0.062, 1.535, 0.158], 0.024]),
    ...beide((s) => [[2], SCHWARZ, [s * 0.065, 1.58, 0.157], 0.02, [0.45, 1.3, 1]]),
    ...beide((s) => [[2], '#ef9a9a', [s * 0.105, 1.475, 0.134], 0.032]),
    [[12], '#3a1d1d', [0, 1.43, 0.175], 0.013, [0.12, 1, 0.6]],
    ...[1.31, 1.24, 1.17].flatMap((y) => beide((s) => [[1], GOLD, [s * 0.07, y, 0.185], 0.019])),
    [[1], SCHWARZ, [0, 1.075, 0], 0.022, [0, 1, 0]],
    [[1], GOLD, [0, 1.075, 0.195], 0.03, [0.8, 1, 1]],
    [[4, 6], GOLD, [0, 0.836, 0], 0.017, [0, 1, 0]],
    [[11], GOLD, [0, 1.635, 0], 0.02, [0, 1, 0]],
    [[11], GOLD, [0, 1.745, 0.18], 0.038],
  ],
  elf: [
    [null, '#1f8a3e'],
    [[2, 12], EL_HAUT],
    [[15], '#eba08e'],
    [[7, 8, 9, 10], EL_WEISS],
    ...[0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8].map((y) => [[7, 8, 9, 10], EL_ROT, [0, y, 0], 0.02, [0, 1, 0]]),
    [[13, 14], '#16612d'],
    ...beide((s) => [[13, 14], '#f2c14e', [s * 0.125, 0.2, 0.21], 0.04]),
    [[11], EL_ROT],
    ...EL_SAUM.filter((a, i) => i % 2).map((a) => [[11], EL_WEISS, [Math.sin(a) * 0.27 * EL_SX, 0.78, Math.cos(a) * 0.27 * EL_SZ], 0.056]),
    [[1], SCHWARZ, [0, 1.0, 0], 0.028, [0, 1, 0]],
    [[1], '#f2c14e', [0, 1.0, 0.168], 0.045, [1, 1.1, 0.6]],
    [[1], SCHWARZ, [0, 1.0, 0.168], 0.022, [1, 1.1, 0.6]],
    [[4, 6], EL_ROT, [0, 0.838, 0], 0.024, [0, 1, 0]],
    ...beide((s) => [[4, 6], EL_HAUT, [s * 0.345, 0.749, 0.01], 0.066]),
    [[2], EL_HAAR, [0, 1.7, -0.18], 0.1, [0.238, 0.385, 0.333]],
    [[2], EL_HAAR, [0, 1.8, 0], 0.055, [0, 1, 0]],
    ...beide((s) => [[2], SCHWARZ, auf(...EL_KOPF, [s * 0.3, 0.2, 1]), 0.024]),
    ...beide((s) => [[2], '#ffffff', auf(...EL_KOPF, [s * 0.3 + 0.03, 0.24, 1]), 0.008]),
    ...beide((s) => [[2], EL_HAAR, auf(...EL_KOPF, [s * 0.3, 0.42, 1]), 0.02, [0.45, 1.3, 1]]),
    ...beide((s) => [[2], '#f2a2a2', auf(...EL_KOPF, [s * 0.52, -0.12, 1]), 0.036]),
    ...[[0.4, -0.03], [0.47, 0], [0.45, -0.08]].flatMap(([x, y]) => beide((s) => [[2], '#b0703f', auf(...EL_KOPF, [s * x, y, 1]), 0.008])),
    ...[-0.2, -0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15, 0.2].map((x) => [[2], '#8a2a2a', auf(...EL_KOPF, [x, -0.3 - 0.08 * (1 - (x / 0.2) ** 2), 1]), 0.011]),
  ],
  gingerbread: [
    [null, '#b5652c'],
    [[11], '#e0303c'],
    [[11], '#2e9e57', [0, 1.08, 0.158], 0.045],
    [[12, 13, 14], '#fffaf2'],
    ...beide((s) => [[2], '#e98a8a', auf(...LB_KOPF, [s * 0.55, -0.2, 1]), 0.035]),
    [[8, 10], '#fffaf2', [0, 0.24, 0], 0.014, [0, 1, 0]],
  ],
  santa: [
    [null, '#c41a24'],
    [[2], '#f1c9a5'],
    [[8, 10, 14, 15], SCHWARZ],
    [[11, 12], FELL],
    [[13], '#e8908a'],
    [[2], FELL, [0, 1.6, -0.3], 0.32, [0, 0, 1]],
    [[2], FELL, [0, 2.0, 0], 0.265, [0, 1, 0]],
    ...beide((s) => [[2], SCHWARZ, auf(...SA_KOPF, [s * 0.33, 0.3, 1]), 0.022]),
    ...beide((s) => [[2], FELL, auf(...SA_KOPF, [s * 0.34, 0.52, 1]), 0.026, [0.5, 1.2, 1]]),
    ...beide((s) => [[2], '#eba0a0', auf(...SA_KOPF, [s * 0.58, 0.02, 1]), 0.035]),
    [[1], FELL, [0, 0.885, 0], 0.032, [0, 1, 0]],
    [[1], FELL, [0, 1.1, 0.26], 0.034, [1, 0, 0.3]],
    [[1], SCHWARZ, [0, 0.985, 0], 0.04, [0, 1, 0]],
    [[1], '#e8b83a', [0, 0.985, 0.29], 0.055, [1, 1.15, 0.6]],
    [[1], SCHWARZ, [0, 0.985, 0.29], 0.027, [1, 1.15, 0.6]],
    [[4, 6], FELL, [0, 0.84, 0], 0.03, [0, 1, 0]],
    [[8, 10], FELL, [0, 0.405, 0], 0.032, [0, 1, 0]],
  ],
};

const PROP_MATS = new Map();
function propMat(hex, rough, metal) {
  const k = hex + '|' + rough + '|' + metal;
  if (!PROP_MATS.has(k)) PROP_MATS.set(k, new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal }));
  return PROP_MATS.get(k);
}
function propSammler() {
  const teile = new Map();
  return {
    add(geo, hex, rough = 0.6, metal = 0) {
      const k = hex + '|' + rough + '|' + metal;
      if (!teile.has(k)) teile.set(k, []);
      teile.get(k).push(geo);
    },
    fertig() {
      const g = new THREE.Group();
      for (const [k, geos] of teile) {
        const [hex, rough, metal] = k.split('|').map(Number);
        const m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos, false) : geos[0], propMat(hex, rough, metal));
        m.userData.prop = true;
        g.add(m);
      }
      g.userData.prop = true;
      return g;
    },
  };
}
function stab(a, b, r0, r1) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r1 === undefined ? r0 : r1, r0, d.length(), 10);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}
function ei(pos, r, drehX, w, h) {
  const g = new THREE.SphereGeometry(1, w || 16, h || 12);
  g.scale(r[0], r[1], r[2]);
  if (drehX) g.rotateX(drehX);
  g.translate(pos.x, pos.y, pos.z);
  return g;
}
function geschenkBauen() {
  const t = propSammler();
  const b = 0.2, h = 0.17;
  const ROT = 0xd8262f, GOLD = 0xf5c542;
  t.add(new THREE.BoxGeometry(b, h, b).translate(0, h / 2, 0), ROT, 0.55, 0);
  t.add(new THREE.BoxGeometry(b + 0.008, h + 0.008, 0.044).translate(0, h / 2, 0), GOLD, 0.35, 0.3);
  t.add(new THREE.BoxGeometry(0.044, h + 0.008, b + 0.008).translate(0, h / 2, 0), GOLD, 0.35, 0.3);
  for (const s of [-1, 1]) {
    const schlaufe = new THREE.TorusGeometry(0.04, 0.014, 8, 18);
    schlaufe.scale(1.2, 0.85, 1);
    schlaufe.rotateZ(-s * 0.5);
    schlaufe.translate(s * 0.045, h + 0.038, 0);
    t.add(schlaufe, GOLD, 0.35, 0.3);
  }
  t.add(ei(V(0, h + 0.018, 0), [0.026, 0.022, 0.026], 0, 12, 10), GOLD, 0.35, 0.3);
  return t.fertig();
}
function rentierBauen() {
  const t = propSammler();
  const HOLZ = 0xc8894f, DUNKEL = 0x6b4226, ROT = 0xc42630, GOLD = 0xf3c444, WEISS = 0xf3ece0, SCHWARZ = 0x1b1512;
  const kufeY = (z) => KUFE_R + KUFE_D - Math.sqrt(KUFE_R * KUFE_R - z * z);
  const kz = KUFE_R * Math.sin(KUFE_W);
  for (const s of [-1, 1]) {
    const kufe = new THREE.TorusGeometry(KUFE_R, KUFE_D, 8, 48, 2 * KUFE_W);
    kufe.rotateZ(-Math.PI / 2 - KUFE_W);
    kufe.rotateY(Math.PI / 2);
    kufe.translate(s * 0.2, KUFE_R + KUFE_D, 0);
    t.add(kufe, ROT, 0.45);
    for (const e of [-1, 1]) t.add(ei(V(s * 0.2, kufeY(kz), e * kz), [0.044, 0.044, 0.044], 0, 10, 8), ROT, 0.45);
    for (const e of [-1, 1]) t.add(stab(V(s * 0.2, kufeY(0.3) + 0.02, e * 0.3), V(s * 0.1, RENTIER_SITZ / RENTIER_S - 0.2, e * 0.2), 0.032, 0.036), HOLZ, 0.6);
  }
  for (const e of [-1, 1]) t.add(stab(V(-0.22, kufeY(kz - 0.12), e * (kz - 0.12)), V(0.22, kufeY(kz - 0.12), e * (kz - 0.12)), 0.022), ROT, 0.45);
  const y = RENTIER_SITZ / RENTIER_S;
  t.add(ei(V(0, y - 0.16, 0), [0.135, 0.125, 0.33], 0, 22, 16), HOLZ, 0.6);
  t.add(ei(V(0, y - 0.11, -0.03), [0.15, 0.09, 0.18], 0, 20, 14), ROT, 0.5);
  t.add(ei(V(0, y - 0.04, -0.04), [0.12, 0.04, 0.15], 0, 18, 12), 0x8f1a22, 0.55);
  t.add(stab(V(0, y - 0.13, 0.22), V(0, y + 0.15, 0.36), 0.085, 0.068), HOLZ, 0.6);
  t.add(ei(V(0, y + 0.19, 0.43), [0.085, 0.085, 0.15], 0.35, 20, 14), HOLZ, 0.6);
  t.add(ei(V(0, y + 0.14, 0.575), [0.042, 0.042, 0.042], 0, 14, 10), 0xe0242c, 0.35);
  for (const s of [-1, 1]) {
    t.add(ei(V(s * 0.07, y + 0.225, 0.475), [0.02, 0.022, 0.02], 0, 10, 8), SCHWARZ, 0.3);
    const ohr = ei(V(0, 0, 0), [0.02, 0.05, 0.035], 0, 10, 8);
    ohr.rotateZ(-s * 0.9);
    ohr.translate(s * 0.095, y + 0.25, 0.385);
    t.add(ohr, HOLZ, 0.6);
    const a0 = V(s * 0.04, y + 0.26, 0.39), a1 = V(s * 0.12, y + 0.35, 0.36), a2 = V(s * 0.21, y + 0.42, 0.33);
    t.add(stab(a0, a1, 0.019, 0.016), DUNKEL, 0.7);
    t.add(stab(a1, a2, 0.016, 0.011), DUNKEL, 0.7);
    t.add(ei(a1, [0.017, 0.017, 0.017], 0, 8, 6), DUNKEL, 0.7);
    t.add(stab(V(s * 0.095, y + 0.32, 0.37), V(s * 0.08, y + 0.41, 0.41), 0.013, 0.009), DUNKEL, 0.7);
    t.add(stab(V(s * 0.165, y + 0.385, 0.345), V(s * 0.155, y + 0.46, 0.375), 0.012, 0.008), DUNKEL, 0.7);
    t.add(ei(V(s * 0.22, y + 0.15, 0.33), [0.032, 0.032, 0.032], 0, 10, 8), ROT, 0.45);
  }
  t.add(stab(V(-0.22, y + 0.15, 0.33), V(0.22, y + 0.15, 0.33), 0.02), DUNKEL, 0.6);
  const kragen = new THREE.TorusGeometry(0.083, 0.018, 8, 22);
  kragen.rotateX(Math.PI / 2 + 0.46);
  kragen.translate(0, y - 0.07, 0.255);
  t.add(kragen, ROT, 0.5);
  t.add(ei(V(0, y - 0.115, 0.335), [0.03, 0.03, 0.03], 0, 12, 10), GOLD, 0.3, 0.4);
  t.add(ei(V(0, y - 0.13, -0.33), [0.045, 0.055, 0.04], -0.5, 12, 10), WEISS, 0.8);
  const g = t.fertig();
  for (const m of g.children) m.geometry.scale(RENTIER_S, RENTIER_S, RENTIER_S);
  return g;
}
const PROP_BAUER = { geschenk: geschenkBauen, schaukelrentier: rentierBauen };
const PROP_PROTOS = {};
function propKlon(name) {
  if (!PROP_PROTOS[name]) PROP_PROTOS[name] = PROP_BAUER[name]();
  return PROP_PROTOS[name].clone();
}

const WINTER_TEILE = { snowman: schneemannTeile, nutcracker: nussknackerTeile, elf: elfTeile, gingerbread: lebkuchenTeile, santa: santaTeile };
const SITZ_TIEFE = { snowman: 0.17 };
const erdungCache = new Map();

export const CHARAKTERE = ['classic', 'chunky', 'blocky', 'snowman', 'nutcracker', 'elf', 'gingerbread', 'santa'];
export function buildCharacter(variante) {
  const parts = WINTER_TEILE[variante] ? WINTER_TEILE[variante]()
    : variante === 'blocky' ? blockTeile()
    : variante === 'chunky' ? rundeTeile(0.115, 0.135, 0.29, 1.12, 0.7, 0.285, 1.575, new THREE.Vector3(1.0, 0.98, 0.94))
    : rundeTeile(0.085, 0.105, 0.24, 1.05, 0.55, 0.25, 1.585, new THREE.Vector3(0.95, 1.04, 0.88));
  const merged = mergeGeometries(parts, false);
  merged.computeBoundingSphere();

  const G = GELENKE[variante] ? Object.assign({}, J, GELENKE[variante]) : J;
  const bonePos = {
    hips: G.hips, chest: G.chest, head: G.head,
    uArmL: G.shoulderL, fArmL: G.elbowL, handL: G.wristL,
    uArmR: G.shoulderR, fArmR: G.elbowR, handR: G.wristR,
    thighL: G.hipL, shinL: G.kneeL, footL: G.ankleL,
    thighR: G.hipR, shinR: G.kneeR, footR: G.ankleR,
  };
  const parent = {
    chest: 'hips', head: 'chest',
    uArmL: 'chest', fArmL: 'uArmL', handL: 'fArmL',
    uArmR: 'chest', fArmR: 'uArmR', handR: 'fArmR',
    thighL: 'hips', shinL: 'thighL', footL: 'shinL',
    thighR: 'hips', shinR: 'thighR', footR: 'shinR',
  };
  const bones = {};
  const boneList = [];
  for (const name of BONE_NAMES) {
    const bn = new THREE.Bone();
    bn.name = name;
    const p = parent[name];
    bn.position.copy(bonePos[name]);
    if (p) {
      bn.position.sub(bonePos[p]);
      bones[p].add(bn);
    }
    bones[name] = bn;
    boneList.push(bn);
  }

  const mesh = new THREE.SkinnedMesh(merged, new THREE.MeshStandardMaterial({ color: 0xffffff }));
  mesh.frustumCulled = false;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.7);
  mesh.add(bones.hips);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(boneList));

  const root = new THREE.Group();
  root.add(mesh);
  root.scale.setScalar(0.5);

  const targetQuat = {};
  const _e = new THREE.Euler();
  const _wq = new THREE.Quaternion();
  for (const name of BONE_NAMES) targetQuat[name] = new THREE.Quaternion();
  let targetHipY = bonePos.hips.y;
  const baseHipY = bonePos.hips.y;
  let walkAmt = 0;
  let walkT = 0;

  const _erdV = new THREE.Vector3();
  function erdungFuer(pose) {
    const sitz = pose.sitz;
    if (sitz === undefined && !WINTER_TEILE[variante]) return 0;
    const key = variante + ':' + (pose.name || '');
    if (erdungCache.has(key)) return erdungCache.get(key);
    const altQ = BONE_NAMES.map((n) => bones[n].quaternion.clone());
    const altY = bones.hips.position.y;
    for (const name of BONE_NAMES) {
      const r = pose.rot[name];
      if (r) bones[name].quaternion.setFromEuler(_e.set(r[0], r[1], r[2]));
      else bones[name].quaternion.identity();
    }
    bones.hips.position.y = baseHipY + (pose.hipY || 0);
    const eltern = mesh.parent;
    mesh.parent = null;
    mesh.updateMatrixWorld(true);
    const pos = mesh.geometry.attributes.position;
    const si = mesh.geometry.attributes.skinIndex;
    let minY = Infinity;
    for (let i = 0; i < pos.count; i++) {
      if (sitz !== undefined && si.getX(i) !== B.hips) continue;
      mesh.getVertexPosition(i, _erdV);
      if (_erdV.y < minY) minY = _erdV.y;
    }
    mesh.parent = eltern;
    BONE_NAMES.forEach((n, i) => bones[n].quaternion.copy(altQ[i]));
    bones.hips.position.y = altY;
    mesh.updateMatrixWorld(true);
    const wert = Number.isFinite(minY) ? (sitz !== undefined ? sitz - (SITZ_TIEFE[variante] || 0) : 0) - minY : 0;
    erdungCache.set(key, wert);
    return wert;
  }

  const props = {};
  let propName = null;
  let schaukeln = false;
  let schaukelT = 0;
  let schaukelA = 0;
  let geschenkHalt = null;
  const _hq = new THREE.Quaternion();
  const _hv = new THREE.Vector3();
  const KETTE_R = ['hips', 'chest', 'uArmR', 'fArmR', 'handR'];
  function geschenkHaltFinden() {
    const pos = mesh.geometry.attributes.position;
    const si = mesh.geometry.attributes.skinIndex;
    const w = bonePos.handR;
    const dir = new THREE.Vector3().subVectors(w, bonePos.fArmR).normalize();
    const arm = [];
    let ende = 0;
    for (let i = 0; i < pos.count; i++) {
      const b = si.getX(i);
      if (b !== B.fArmR && b !== B.handR) continue;
      _hv.fromBufferAttribute(pos, i).sub(w);
      const l = _hv.dot(dir);
      if (l > ende) ende = l;
      arm.push(l, _hv.z);
    }
    const mitte = Math.max(0, ende - 0.035);
    let oben = 0;
    for (let i = 0; i < arm.length; i += 2) if (Math.abs(arm[i] - mitte) < 0.07 && arm[i + 1] > oben) oben = arm[i + 1];
    return { punkt: dir.multiplyScalar(mitte), oben };
  }
  function propAnlegen(name) {
    const p = propKlon(name);
    p.visible = false;
    p.userData.s = 0;
    if (name === 'geschenk') {
      if (!geschenkHalt) geschenkHalt = geschenkHaltFinden();
      bones.handR.add(p);
    } else mesh.add(p);
    props[name] = p;
  }

  function applyPose(pose) {
    for (const name of BONE_NAMES) {
      const r = pose.rot[name];
      if (r) targetQuat[name].setFromEuler(_e.set(r[0], r[1], r[2]));
      else targetQuat[name].identity();
    }
    targetHipY = baseHipY + (pose.hipY || 0) + erdungFuer(pose);
    propName = pose.prop || null;
    if (propName && !props[propName]) propAnlegen(propName);
    schaukeln = !!pose.schaukeln;
    if (schaukeln && mesh.rotation.x === 0) schaukelT = 0;
  }

  function setPose(index) {
    applyPose(POSES[(index + POSES.length) % POSES.length]);
  }

  function setCustomPose(pose) {
    applyPose(pose);
  }

  function propsAus() {
    propName = null;
    schaukeln = false;
  }

  function setWalking(amt) {
    walkAmt = amt;
  }

  const WALK_SWING = {
    thighL: 1, thighR: -1, uArmL: -0.55, uArmR: 0.55,
  };

  function update(dt) {
    const k = 1 - Math.exp(-9 * dt);
    if (walkAmt > 0.05) walkT += dt * 10.2;
    const swing = Math.sin(walkT) * 0.55 * walkAmt;
    for (const name of BONE_NAMES) {
      let tq = targetQuat[name];
      if (walkAmt > 0.05) {
        if (WALK_SWING[name] !== undefined) {
          tq = _wq.setFromEuler(_e.set(swing * WALK_SWING[name], 0, 0));
        } else if (name === 'shinL') {
          tq = _wq.setFromEuler(_e.set(Math.max(0, Math.sin(walkT + 0.9)) * 0.7 * walkAmt, 0, 0));
        } else if (name === 'shinR') {
          tq = _wq.setFromEuler(_e.set(Math.max(0, Math.sin(walkT + Math.PI + 0.9)) * 0.7 * walkAmt, 0, 0));
        }
      }
      bones[name].quaternion.slerp(tq, k);
    }
    const hy = walkAmt > 0.05 ? baseHipY + Math.abs(Math.sin(walkT)) * 0.04 : targetHipY;
    bones.hips.position.y += (hy - bones.hips.position.y) * k;

    const steht = walkAmt <= 0.05;
    const kp = 1 - Math.exp(-12 * dt);
    for (const name in props) {
      const p = props[name];
      const frei = name !== 'geschenk' || bones.handR.children.length === 1;
      const ziel = name === propName && steht && frei ? 1 : 0;
      const s = p.userData.s + (ziel - p.userData.s) * kp;
      p.userData.s = ziel === 0 && s < 0.01 ? 0 : s;
      p.visible = p.userData.s > 0;
      if (p.visible) p.scale.setScalar(p.userData.s);
    }
    const g = props.geschenk;
    if (g && g.visible) {
      _hq.identity();
      for (const n of KETTE_R) _hq.multiply(bones[n].quaternion);
      _hq.invert();
      g.quaternion.copy(_hq);
      g.position.copy(geschenkHalt.punkt).add(_hv.set(0, geschenkHalt.oben, 0).applyQuaternion(_hq));
    }
    const sz = schaukeln && steht ? 1 : 0;
    schaukelA += (sz - schaukelA) * k;
    if (sz) schaukelT += dt;
    const huelle = Math.exp(-schaukelT / 1.5);
    if (schaukelA < 0.002 || huelle < 0.02) {
      if (sz === 0) schaukelT = 0;
      if (mesh.rotation.x !== 0) {
        mesh.rotation.x = 0;
        mesh.position.set(0, 0, 0);
      }
    } else {
      const w = Math.sin(schaukelT * 3.1) * 0.13 * schaukelA * huelle;
      const m = (KUFE_R + KUFE_D) * RENTIER_S;
      mesh.rotation.x = w;
      mesh.position.set(0, m * (1 - Math.cos(w)), m * (w - Math.sin(w)));
    }
  }

  setPose(0);

  return { root, mesh, bones, props, poses: POSES, setPose, setCustomPose, propsAus, setWalking, update, variante: variante || 'classic' };
}
