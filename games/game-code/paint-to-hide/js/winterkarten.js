import * as THREE from 'three';
import { schmuckHelfer, BUNT, WARM } from './schmuck.js';

const anker = (a, b, schritt) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const n = Math.max(1, Math.round(L / schritt));
  const aus = [];
  for (let i = 0; i <= n; i++) aus.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, a[2] + ((b[2] - a[2]) * i) / n]);
  return aus;
};
const zug = (punkte, schritt) => {
  const aus = [];
  for (let i = 0; i < punkte.length - 1; i++) {
    const teil = anker(punkte[i], punkte[i + 1], schritt);
    aus.push(...(i ? teil.slice(1) : teil));
  }
  return aus;
};

const geschenkKreis = (S, cx, cz, rKoll, liste, y = 0, rAst) => {
  if (rAst) {
    S.rolle(cx, y + 0.36 + 0.82, cz, rAst + 0.05, 1.64, { frei: true, keinVersteck: true });
    S.kletterStopp.push(new THREE.Box3(new THREE.Vector3(cx - rAst, y + 0.8, cz - rAst), new THREE.Vector3(cx + rAst, y + 4.5, cz + rAst)));
  }
  for (const [a, b, h, t, farbe, band, auf] of liste) {
    const nx = Math.cos(a), nz = Math.sin(a);
    const rad = rKoll + t / 2 - 0.08;
    const x = cx + nx * rad, z = cz + nz * rad;
    const ry = Math.PI / 2 - a;
    S.geschenk(x, y, z, b, h, t, farbe, band, ry);
    if (auf) S.geschenk(x - nx * 0.08, y + h, z - nz * 0.08, b * 0.62, h * 0.7, t * 0.62, auf[0], auf[1], ry);
    S.spot(x + nx * (t / 2 + 0.36), z + nz * (t / 2 + 0.36), Math.atan2(nx, nz), [farbe, band], 0.74);
    Object.assign(S.verstecke[S.verstecke.length - 1], { snapHoehe: 0.2, streuung: Math.max(0.05, b - 0.4) });
  }
};

export function hafenWinter(K, c) {
  const S = schmuckHelfer(K, 11);

  for (const [cx, cz, , stapel] of c.container) S.schneeDecke(cx, stapel === 2 ? 3.4 : 1.7, cz, 4.3, 1.8);
  for (const [cx, cz, st] of [[-24.6, 15.6, 2], [-19.6, 15.6, 1], [-22.1, 18.8, 1]]) S.schneeDecke(cx, st === 2 ? 3.4 : 1.7, cz, 4.3, 1.8);
  for (const [scx, reihen] of [[-7.5, 3], [-2.5, 2], [2.5, 3]]) S.schneeDecke(scx, 3.45 + (reihen - 1) * 1.15, -12.7, 4.4, 2.9, { berg: 0.08 });
  S.schneeDecke(-3, 2.33, -12.7, 21.2, 3.5, { dicke: 0.03, berg: 0.03, ueber: -0.03 });
  S.schneeDecke(12.5, 2.45, -8.3, 2.6, 1.1);
  S.schneeDecke(11.5, 3.6, 8, 9.6, 8.1, { dicke: 0.05, berg: 0.05 });
  S.schneeDecke(-22.5, 3.6, 8.5, 8.6, 7.4, { dicke: 0.05, berg: 0.05 });
  S.schneeDecke(-13.8, 2.3, 10.6, 4.0, 2.0);
  S.schneeDecke(25.4, 2.3, 17.6, 2.6, 2.2);
  S.schneeDecke(23.4, 2.75, 8.2, 2.45, 7.4);
  S.schneeDecke(23.4, 3.1, 4.0, 2.4, 1.3);
  S.schneeDecke(23.4, 2.6, 2.93, 2.4, 0.85, { ueber: 0.01 });
  S.schneeDecke(23.4, 1.65, 1.9, 2.32, 1.42, { ueber: 0.01, dicke: 0.03, berg: 0.02 });
  S.schneeDecke(-8, 2.9, 17.2, 8.1, 2.6);
  S.schneeDecke(-11.5, 5.225, -12.7, 3.4, 3.2);
  S.schneeDecke(21.2, 3.8, -12.6, 2.4, 2.2);
  S.schneeDecke(22.5, 2.02, -12.6, 6.5, 3.1, { dicke: 0.03, berg: 0.02, ueber: -0.04 });
  S.schneeDecke(-22.0, 2.97, -4, 4.85, 2.5, { dicke: 0.03, berg: 0.03, ueber: -0.02 });
  S.schneeDecke(-21.4, 4.25, -4, 1.8, 1.6);
  S.schneeDecke(12.5, 5.6, -7.4, 0.6, 5.4, { ueber: 0.01, berg: 0.04 });
  S.schneeDecke(12.5, 5.825, -11.9, 0.6, 5.6, { ueber: 0.01, berg: 0.04 });
  S.schneeDecke(21.1, 3.71, -6.3, 4.6, 1.2, { dicke: 0.03, berg: 0.03 });
  for (const tx of [19.6, 22.6]) S.schneeRund(tx, 3.7, -6.3, 1.28, { hoehe: 0.13, seg: 18 });
  for (const bx of [-25, -19, -13, -6, 1, 8, 14, 20, 26]) S.schneeRund(bx, 0.95, -10.32, 0.13, { hoehe: 0.05, seg: 8 });
  S.neu(new THREE.ConeGeometry(0.64, 0.5, 12), S.schneeMat, 7, 2.17, 17.2);

  for (let x = -25.5; x <= 25.5; x += 4.25) S.verwehung(x + S.r() * 1.2, 20.55, 3.2 + S.r() * 1.6, 0.9, 0.09, 0);
  for (let z = -8.5; z <= 18.5; z += 4.5) {
    S.verwehung(-26.65, z + S.r(), 0.9, 3.2 + S.r() * 1.4, 0.09, 0);
    S.verwehung(26.65, z + S.r(), 0.9, 3.2 + S.r() * 1.4, 0.09, 0);
  }
  for (const [x, z, l, b, ry] of [[11.5, 3.75, 8.6, 0.5, 0], [16.4, 8, 0.5, 7.4, 0], [6.6, 10.3, 0.5, 3.2, 0], [-22.5, 4.75, 7.6, 0.5, 0], [-18.15, 10.2, 0.5, 3.4, 0], [-13.8, 9.35, 3.6, 0.5, 0]]) S.verwehung(x, z, l, b, 0.08, ry);
  S.flecken([[-20, -12.0, 1.6, 0.6, 0.3], [-24.2, -13.5, 1.4, 0.6, 0.5], [-17.0, -11.1, 1.0, 0.35, -0.2], [-26.0, -11.3, 0.9, 0.4, 0.4], [13.6, -11.6, 1.5, 0.6, 0.2], [16.2, -12.9, 1.2, 0.5, -0.3], [17.8, -11.3, 0.8, 0.35, 0.6], [12.1, -13.9, 1.1, 0.45, 0.9]], -0.165, '#e2ecf3');

  S.baum(6.6, 2.33, -12.7, { hoehe: 4.2, fest: false, topf: false, schnee: true, kugelFarben: [0xd62b2b, 0xf2b632, 0xe9ecf2], lichtFarben: WARM, sternLeucht: 1.1 });
  S.neu(new THREE.CylinderGeometry(0.04, 0.05, 5.1, 6), S.mat('#8a8a90'), 9.2, 4.85, -12.7);
  S.kette([[10.8, 2.35, -12.7], [9.2, 7.35, -12.7]], { durchhang: 0.05, farben: BUNT, abstand: 0.4 });
  S.kette([[9.2, 7.35, -12.7], [-10.2, 6.85, -12.7]], { durchhang: 0.45, farben: BUNT, abstand: 0.42 });
  S.kette([[-10.2, 6.85, -12.7], [-13.5, 2.35, -12.7]], { durchhang: 0.05, farben: BUNT, abstand: 0.4 });

  const quai = baumMitGeschenken(S, -6.0, 13.6, 3.2, [0xd62b2b, 0x2f6fd6, 0xf2b632, 0xe84393], BUNT);
  geschenkKreis(S, -6.0, 13.6, quai, [
    [0.3, 0.55, 0.42, 0.55, '#d63a3a', '#f2c14e', ['#3a9a52', '#f5f5f2']],
    [1.25, 0.45, 0.32, 0.45, '#2f6fd6', '#f5f5f2'],
    [2.3, 0.6, 0.5, 0.5, '#3a9a52', '#d63a3a'],
    [3.3, 0.5, 0.36, 0.5, '#f2c14e', '#d63a3a'],
    [4.3, 0.55, 0.45, 0.55, '#8a4fd0', '#f2c14e', ['#e84393', '#f5f5f2']],
    [5.3, 0.42, 0.3, 0.42, '#e84393', '#f5f5f2'],
  ], 0, quai / 0.86);

  const band = S.mat('#d42a2a', { roughness: 0.45, metalness: 0.2 });
  K.box(6.8, 0.85, -6.9, 4.32, 1.72, 0.32, band, { solid: false });
  K.box(6.8, 0.85, -6.9, 0.32, 1.72, 1.82, band, { solid: false });
  S.schleife(6.8, 1.72, -6.9, 0, 4.6, '#d42a2a');
  S.block(6.8, 2.08, -6.9, 2.2, 0.78, 0.45, 0);
  S.spot(6.8, -5.55, 0, ['#2e7dd2', '#d42a2a'], 0.78);

  const [gx, gz] = c.fp(0, -1.75);
  S.geschenk(gx, 0.09, gz, 0.62, 0.6, 0.62, '#2f6fd6', '#f2c14e', c.fa);

  S.schneemann(3.0, -1.0, 0.6, { schal: 0xd63a3a });
  c.moewe(3.0, 1.23, -1.0, 0.7);
  S.schneemann(17.0, -1.5, -0.4, { schal: 0x2e9e57 });
  S.schneemann(-14.0, 18.5, 2.6, { schal: 0x2f6fd6, groesse: 0.9 });
  for (const [x, z, ry] of [[8, -10.32, -2.6], [26, -10.32, 1.2]]) S.muetze(x + Math.cos(ry) * 0.15, 0.97 + 0.255, z - Math.sin(ry) * 0.15, 0.55, ry, 0.3);

  S.kranz(27.0, 1.25, -12.6, Math.PI / 2, 0.32);
  S.kranz(-12.6, 1.55, 9.53, Math.PI, 0.26);
  S.kranz(25.4, 1.7, 16.44, Math.PI, 0.26);
  S.kranz(-24.7, 2.55, 4.82, Math.PI, 0.3);
  S.kranz(-20.3, 2.55, 4.82, Math.PI, 0.3);
  S.kranz(12.5, 4.6, -5.52, 0, 0.26);
  S.stern(12.5, 6.5, -9.6, 0.55, 0);

  const pfosten = [];
  for (let x = -27; x <= 27.01; x += 4.5) pfosten.push([x, 2.12, 20.86]);
  S.kette(pfosten, { durchhang: 0.4, abstand: 0.45 });
  for (const sx of [-27.1, 27.1]) {
    const seite = [];
    for (let z = -10.5; z <= 20.6; z += 3.85) seite.push([sx, 2.12, z]);
    S.kette(seite, { durchhang: 0.36, abstand: 0.45 });
  }
  for (const sx of [12.2, 12.8]) {
    S.kette(anker([sx, 5.36, -14.6], [sx, 5.36, -9.2], 1.35), { durchhang: 0.14, farben: WARM, abstand: 0.32 });
    S.kette(anker([sx, 5.1, -9.6], [sx, 5.1, -4.8], 1.2), { durchhang: 0.14, farben: WARM, abstand: 0.32 });
  }
  for (const lz of [-9.3, -4.9]) S.kette([[12.5, 5.0, lz], [12.5, 0.25, lz]], { durchhang: 0, farben: WARM, abstand: 0.3 });
  S.kette(zug([[6.66, 3.36, 12.0], [6.66, 3.36, 3.92], [16.34, 3.36, 3.92], [16.34, 3.36, 12.0]], 1.6), { durchhang: 0.16 });
  S.kette(zug([[-26.8, 3.36, 4.86], [-18.25, 3.36, 4.86], [-18.25, 3.36, 12.2]], 1.6), { durchhang: 0.16, farben: WARM });
  S.kette(anker([-15.8, 2.24, 9.56], [-11.8, 2.24, 9.56], 1.0), { durchhang: 0.1 });
  S.kette(anker([24.1, 2.24, 16.46], [26.7, 2.24, 16.46], 0.9), { durchhang: 0.1 });
  for (const sx of [22.16, 24.64]) S.kette(anker([sx, 2.74, 4.5], [sx, 2.74, 11.9], 1.0), { durchhang: 0.08, abstand: 0.3 });
  S.kette([[22.16, 2.74, 11.9], [24.64, 2.74, 11.9]], { durchhang: 0.08, abstand: 0.3 });
  S.kette([[22.18, 3.08, 3.32], [24.62, 3.08, 3.32]], { durchhang: 0.06, abstand: 0.28, farben: WARM });

  S.schneefall(-27, 27, -14, 21, 0, 10, 1100, { groesse: 0.07 });
  return S;
}

function baumMitGeschenken(S, x, z, hoehe, kugeln, lichter) {
  const b = S.baum(x, 0, z, { hoehe, topf: false, schnee: true, kugelFarben: kugeln, lichtFarben: lichter, sternLeucht: 1.0 });
  return b.R * 0.86;
}

export function winterBild(c, nr, a, s) {
  const kreis = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const tanne = (x, y, h, f, schnee) => {
    for (let k = 0; k < 3; k++) {
      const yy = y - k * h * 0.28;
      const b = h * (0.42 - k * 0.1);
      c.fillStyle = f;
      c.beginPath(); c.moveTo(x, yy - h * 0.42); c.lineTo(x - b, yy); c.lineTo(x + b, yy); c.closePath(); c.fill();
      if (schnee) { c.fillStyle = schnee; c.beginPath(); c.moveTo(x, yy - h * 0.42); c.lineTo(x - b * 0.35, yy - h * 0.27); c.lineTo(x + b * 0.35, yy - h * 0.27); c.closePath(); c.fill(); }
    }
  };
  const flocken = (n, f) => { c.fillStyle = f; for (let i = 0; i < n; i++) c.fillRect(a + ((i * 37 + 11) % s), a + ((i * 53 + 7) % (s * 0.8)), 2, 2); };
  const himmel = (o, u, bis) => { const g = c.createLinearGradient(0, a, 0, a + s * bis); g.addColorStop(0, o); g.addColorStop(1, u); c.fillStyle = g; c.fillRect(a, a, s, s); };
  if (nr === 0) {
    himmel('#9fc0dc', '#e6eef5', 0.7);
    c.fillStyle = '#f4f7fb'; c.beginPath(); c.moveTo(a, a + 70); c.quadraticCurveTo(a + 30, a + 52, a + 62, a + 66); c.quadraticCurveTo(a + 86, a + 56, a + s, a + 64); c.lineTo(a + s, a + s); c.lineTo(a, a + s); c.fill();
    c.fillStyle = '#d6e2ee'; c.beginPath(); c.moveTo(a, a + 88); c.quadraticCurveTo(a + 50, a + 74, a + s, a + 90); c.lineTo(a + s, a + s); c.lineTo(a, a + s); c.fill();
    for (const [x, y, h] of [[a + 14, a + 74, 30], [a + 26, a + 80, 22], [a + 84, a + 76, 34], [a + 96, a + 82, 24]]) tanne(x, y, h, '#2f5a3a', '#f4f7fb');
    c.fillStyle = '#a8322a'; c.fillRect(a + 46, a + 70, 18, 12);
    c.fillStyle = '#f4f7fb'; c.beginPath(); c.moveTo(a + 43, a + 71); c.lineTo(a + 55, a + 61); c.lineTo(a + 67, a + 71); c.fill();
    c.fillStyle = '#f2c14e'; c.fillRect(a + 51, a + 74, 5, 4);
  } else if (nr === 1) {
    himmel('#2c4470', '#7088b0', 0.75);
    flocken(26, '#e8eef8');
    c.fillStyle = '#eef3f9'; c.fillRect(a, a + 84, s, 20);
    kreis(a + 52, a + 80, 17, '#f4f7fb'); kreis(a + 52, a + 56, 13, '#f4f7fb'); kreis(a + 52, a + 38, 10, '#f4f7fb');
    c.fillStyle = '#1d1f26'; c.fillRect(a + 41, a + 24, 22, 4); c.fillRect(a + 45, a + 10, 14, 15);
    c.fillStyle = '#c4232b'; c.fillRect(a + 45, a + 21, 14, 3); c.fillRect(a + 42, a + 46, 20, 5); c.fillRect(a + 56, a + 50, 5, 12);
    kreis(a + 48, a + 36, 1.6, '#1d1f26'); kreis(a + 56, a + 36, 1.6, '#1d1f26');
    c.fillStyle = '#f08a24'; c.beginPath(); c.moveTo(a + 52, a + 39); c.lineTo(a + 64, a + 41); c.lineTo(a + 52, a + 42); c.fill();
    for (const y of [56, 62, 70]) kreis(a + 52, a + y, 1.6, '#1d1f26');
  } else if (nr === 2) {
    c.fillStyle = '#5a2422'; c.fillRect(a, a, s, s);
    c.fillStyle = '#3e2416'; c.fillRect(a, a + 80, s, 24);
    c.fillStyle = '#2a1a12'; c.fillRect(a + 74, a + 50, 28, 32);
    kreis(a + 88, a + 70, 8, '#f08a3a'); kreis(a + 88, a + 72, 5, '#ffd27a');
    tanne(a + 40, a + 82, 70, '#2f6a3a');
    for (let i = 0; i < 16; i++) kreis(a + 22 + ((i * 29) % 36), a + 30 + ((i * 17) % 46), 2.4, ['#d62b2b', '#f2c14e', '#e9ecf2', '#2f6fd6'][i % 4]);
    c.fillStyle = '#f2c14e'; c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 3 : 7; const w = (i / 10) * Math.PI * 2 - Math.PI / 2; c.lineTo(a + 40 + Math.cos(w) * r, a + 12 + Math.sin(w) * r); }
    c.fill();
    c.fillStyle = '#c4232b'; c.fillRect(a + 22, a + 84, 12, 9); c.fillStyle = '#2f5a3a'; c.fillRect(a + 44, a + 86, 10, 7); c.fillStyle = '#f2c14e'; c.fillRect(a + 27, a + 84, 2, 9); c.fillRect(a + 48, a + 86, 2, 7);
  } else if (nr === 3) {
    himmel('#141c3a', '#2c3c6a', 0.7);
    c.fillStyle = '#f0ecd8'; for (let i = 0; i < 22; i++) c.fillRect(a + ((i * 41 + 5) % s), a + ((i * 23) % 44), 2, 2);
    kreis(a + 82, a + 18, 8, '#f3efd6'); kreis(a + 86, a + 15, 7, '#22305a');
    c.fillStyle = '#e8eef6'; c.beginPath(); c.moveTo(a, a + 76); c.quadraticCurveTo(a + 52, a + 62, a + s, a + 74); c.lineTo(a + s, a + s); c.lineTo(a, a + s); c.fill();
    for (const [x, y, w, h] of [[a + 10, a + 70, 18, 14], [a + 34, a + 64, 16, 18], [a + 58, a + 68, 20, 14], [a + 82, a + 66, 14, 16]]) {
      c.fillStyle = '#3a2c2a'; c.fillRect(x, y, w, h);
      c.fillStyle = '#eef3f9'; c.beginPath(); c.moveTo(x - 3, y + 1); c.lineTo(x + w / 2, y - 9); c.lineTo(x + w + 3, y + 1); c.fill();
      c.fillStyle = '#ffd36a'; c.fillRect(x + 3, y + 4, 4, 4); c.fillRect(x + w - 7, y + 4, 4, 4);
    }
    c.fillStyle = '#3a2c2a'; c.fillRect(a + 39, a + 40, 6, 24);
    c.fillStyle = '#eef3f9'; c.beginPath(); c.moveTo(a + 37, a + 41); c.lineTo(a + 42, a + 30); c.lineTo(a + 47, a + 41); c.fill();
  } else if (nr === 4) {
    c.fillStyle = '#26301f'; c.fillRect(a, a, s, s);
    c.fillStyle = '#a8202a'; c.beginPath(); c.moveTo(a + 18, a + s); c.quadraticCurveTo(a + 52, a + 62, a + 86, a + s); c.fill();
    kreis(a + 52, a + 52, 18, '#eab89a');
    c.fillStyle = '#f5f5f2'; c.beginPath(); c.moveTo(a + 30, a + 54); c.quadraticCurveTo(a + 52, a + 108, a + 74, a + 54); c.quadraticCurveTo(a + 52, a + 70, a + 30, a + 54); c.fill();
    c.fillStyle = '#f5f5f2'; c.fillRect(a + 40, a + 58, 24, 5);
    kreis(a + 45, a + 48, 2, '#2a1a12'); kreis(a + 59, a + 48, 2, '#2a1a12');
    kreis(a + 41, a + 55, 4, 'rgba(230,110,110,0.6)'); kreis(a + 63, a + 55, 4, 'rgba(230,110,110,0.6)');
    c.fillStyle = '#c4232b'; c.beginPath(); c.moveTo(a + 32, a + 40); c.quadraticCurveTo(a + 54, a + 6, a + 82, a + 22); c.lineTo(a + 72, a + 40); c.fill();
    c.fillStyle = '#f5f5f2'; c.fillRect(a + 30, a + 37, 44, 7); kreis(a + 82, a + 24, 5, '#f5f5f2');
  } else {
    himmel('#e8a07a', '#6a4a8a', 0.8);
    c.fillStyle = '#efe6ef'; c.fillRect(a, a + 80, s, 24);
    for (const [x, y, h] of [[a + 8, a + 84, 40], [a + 22, a + 86, 30], [a + 92, a + 84, 42]]) tanne(x, y, h, '#2e3a4a');
    c.fillStyle = '#5a3a26';
    c.fillRect(a + 40, a + 58, 30, 14); c.fillRect(a + 42, a + 70, 4, 14); c.fillRect(a + 48, a + 70, 4, 14); c.fillRect(a + 60, a + 70, 4, 14); c.fillRect(a + 66, a + 70, 4, 14);
    c.fillRect(a + 64, a + 46, 8, 16); c.fillRect(a + 66, a + 40, 12, 8);
    c.strokeStyle = '#5a3a26'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(a + 68, a + 40); c.lineTo(a + 62, a + 28); c.lineTo(a + 58, a + 30); c.moveTo(a + 62, a + 28); c.lineTo(a + 64, a + 22); c.moveTo(a + 74, a + 40); c.lineTo(a + 80, a + 28); c.lineTo(a + 86, a + 30); c.moveTo(a + 80, a + 28); c.lineTo(a + 78, a + 22); c.stroke();
    kreis(a + 79, a + 44, 2, '#d62b2b');
  }
}

export function fensterWinter(c, w, h) {
  c.fillStyle = '#3a2a1a';
  c.fillRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 10, 0, h - 10);
  g.addColorStop(0, '#1c2a4a');
  g.addColorStop(1, '#4a6488');
  c.fillStyle = g;
  c.fillRect(10, 10, w - 20, h - 20);
  c.fillStyle = '#f0f4fa';
  for (let i = 0; i < 40; i++) c.fillRect(12 + ((i * 37) % (w - 24)), 12 + ((i * 59) % (h - 24)), 2, 2);
  c.fillStyle = '#3a2a1a';
  c.fillRect(w / 2 - 4, 10, 8, h - 20);
  c.fillRect(10, 56, w - 20, 7);
  c.fillRect(10, 104, w - 20, 7);
  c.fillStyle = '#eef3f9';
  for (const y of [56, 104, h - 10]) {
    for (const [x0, x1] of [[10, w / 2 - 4], [w / 2 + 4, w - 10]]) {
      c.beginPath();
      c.moveTo(x0, y);
      c.quadraticCurveTo(x0 + (x1 - x0) * 0.3, y - 9, (x0 + x1) / 2, y - 6);
      c.quadraticCurveTo(x0 + (x1 - x0) * 0.75, y - 4, x1, y - 8);
      c.lineTo(x1, y);
      c.fill();
    }
  }
  const frost = c.createRadialGradient(10, 10, 0, 10, 10, 26);
  frost.addColorStop(0, 'rgba(235,242,250,0.7)');
  frost.addColorStop(1, 'rgba(235,242,250,0)');
  c.fillStyle = frost;
  c.fillRect(10, 10, 30, 30);
}

export function galerieWinter(K, c) {
  const S = schmuckHelfer(K, 21);
  const b = S.baum(0, 0, -1, { hoehe: 3.5, topf: true, topfFarbe: 0xb8902f, kugelFarben: [0xc4232b, 0xd9b44a, 0xf3eee2, 0x8a1e2b], lichtFarben: WARM, sternLeucht: 1.0 });
  geschenkKreis(S, 0, -1, b.R * 0.86, [
    [0.4, 0.55, 0.42, 0.55, '#a8202a', '#e6c35a', ['#f3eee2', '#a8202a']],
    [1.45, 0.48, 0.34, 0.48, '#e6c35a', '#a8202a'],
    [2.5, 0.6, 0.48, 0.5, '#2f5a3a', '#e6c35a'],
    [3.55, 0.5, 0.36, 0.5, '#f3eee2', '#a8202a', ['#a8202a', '#e6c35a']],
    [4.6, 0.56, 0.44, 0.56, '#7a1a26', '#e6c35a'],
    [5.6, 0.44, 0.3, 0.44, '#e6c35a', '#2f5a3a'],
  ], 0, b.R);
  const tuer = (p, q, o) => S.girlande([p, q], Object.assign({ durchhang: 0.32, dicke: 0.055, kugeln: [0xd9b44a, 0xc4232b], schleifen: '#b3202a' }, o));
  tuer([-2.0, 2.68, -6.93], [2.0, 2.68, -6.93]);
  tuer([-7.97, 2.68, -3.0], [-7.97, 2.68, 1.0], { ry: Math.PI / 2 });
  tuer([7.97, 2.68, -1.0], [7.97, 2.68, 3.0], { ry: Math.PI / 2 });
  for (const x of [-3.8, 3.8]) tuer([x - 0.95, 2.6, 4.82], [x + 0.95, 2.6, 4.82], { durchhang: 0.22 });
  tuer([-2.0, 2.68, -9.97], [2.0, 2.68, -9.97]);
  tuer([-7.0, 2.68, -13.5], [-7.0, 2.68, -11.5], { ry: Math.PI / 2, durchhang: 0.25 });
  tuer([7.0, 2.68, -13.5], [7.0, 2.68, -11.5], { ry: Math.PI / 2, durchhang: 0.25 });
  tuer([-13.5, 2.68, 1.3], [-11.5, 2.68, 1.3], { durchhang: 0.25 });
  tuer([-13.5, 2.68, -3.3], [-11.5, 2.68, -3.3], { durchhang: 0.25 });
  tuer([11.5, 2.68, -1.0], [13.5, 2.68, -1.0], { durchhang: 0.25 });
  tuer([11.5, 2.68, 3.0], [13.5, 2.68, 3.0], { durchhang: 0.25 });
  S.kranz(-7.96, 3.55, -1.0, Math.PI / 2, 0.36);
  S.kranz(7.96, 3.55, 1.0, -Math.PI / 2, 0.36);
  for (const x of [-3.8, 3.8]) S.kranz(x, 3.45, 4.82, Math.PI, 0.32);
  S.kranz(-12.5, 3.6, -3.32, Math.PI, 0.3);
  S.kranz(12.5, 3.6, -0.98, 0, 0.3);
  const swag = (p, q, schritt) => S.girlande(anker(p, q, schritt), { durchhang: 0.2, dicke: 0.045, kugeln: [0xd9b44a, 0xc4232b], kugelAbstand: 0.7 });
  swag([-7.95, 4.15, -6.95], [-2.3, 4.15, -6.95], 1.9);
  swag([2.3, 4.15, -6.95], [7.95, 4.15, -6.95], 1.9);
  swag([-7.95, 4.15, 4.83], [7.95, 4.15, 4.83], 2.0);
  swag([-7.97, 4.05, -6.9], [-7.97, 4.05, -3.2], 1.85);
  swag([-7.97, 4.05, 1.2], [-7.97, 4.05, 4.8], 1.8);
  swag([7.97, 4.05, -6.9], [7.97, 4.05, -1.2], 1.9);
  swag([7.97, 4.05, 3.2], [7.97, 4.05, 4.8], 1.6);
  for (const z of [-4, -1, 2]) S.kette(anker([-7.9, 4.17, z], [7.9, 4.17, z], 1.0), { durchhang: 0.12, farben: WARM, abstand: 0.3 });
  S.kette(anker([-6.9, 4.17, -12.5], [6.9, 4.17, -12.5], 1.0), { durchhang: 0.12, farben: WARM, abstand: 0.3 });
  for (const [x, z] of [[2.2, 12], [-9.4, -12.2], [-15.2, -5.8], [15.5, -13.0]]) S.muetze(x, 1.62, z, 1.3, 0.4, 0.3);
  const ring = S.neu(new THREE.TorusGeometry(0.95, 0.2, 6, 26), S.mat('#2c6b35', { flatShading: true, roughness: 0.9 }), -12.2, 2.2, -9.2);
  ring.rotation.y = 0.6;
  const rc = Math.cos(0.6), rs = Math.sin(0.6);
  const blatt = new THREE.IcosahedronGeometry(1, 0);
  blatt.setIndex([...Array(blatt.attributes.position.count).keys()]);
  for (let k = 0; k < 26; k++) {
    const w = (k / 26) * Math.PI * 2;
    const lx = Math.cos(w) * 0.95, ly = Math.sin(w) * 0.95;
    S.neu(blatt, S.mat(k % 3 ? '#2c6b35' : '#c4232b', { flatShading: true, roughness: 0.8 }), -12.2 + lx * rc + 0.12 * rs, 2.2 + ly, -9.2 - lx * rs + 0.12 * rc, true).scale.setScalar(0.11);
  }
  S.schleife(-12.2 + 0.2 * rs, 1.12, -9.2 + 0.2 * rc, 0.6, 2.2, '#b3202a');
  const gold = S.mat('#e6c35a', { roughness: 0.45, metalness: 0.2 });
  K.box(12.4, 0.5, -8.2, 1.016, 1.016, 0.16, gold, { solid: false });
  K.box(12.4, 0.5, -8.2, 0.16, 1.016, 1.016, gold, { solid: false });
  for (const [x, z] of c.cafeTische) {
    S.neu(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), S.mat('#f3eee2'), x, 0.825, z);
    S.neu(new THREE.ConeGeometry(0.014, 0.035, 6), S.mat('#ffd27a', { emissive: 0xffa040, emissiveIntensity: 1.2 }), x, 0.885, z, true);
    S.leuchten.push([x, 0.89, z, 0xffb050]);
    for (let k = 0; k < 5; k++) {
      const w = (k / 5) * Math.PI * 2;
      S.neu(blatt, S.mat(k % 2 ? '#2c6b35' : '#22572b', { flatShading: true }), x + Math.cos(w) * 0.08, 0.8, z + Math.sin(w) * 0.08, true).scale.setScalar(0.035);
    }
    S.neu(new THREE.SphereGeometry(0.016, 6, 4), S.mat('#c4232b'), x + 0.06, 0.82, z - 0.07, true);
  }
  return S;
}

export function kinoLeinwand(c) {
  const bands = ['#2a1a4a', '#4a2260', '#7a2e6a', '#b04468', '#d86a54', '#e8944a'];
  for (let i = 0; i < 6; i++) {
    c.fillStyle = bands[i];
    c.fillRect(0, i * 12, 256, 13);
  }
  c.fillStyle = '#f0ecd8';
  for (let i = 0; i < 22; i++) c.fillRect((i * 37 + 11) % 256, (i * 17) % 44, 2, 2);
  c.fillStyle = '#f3efd6';
  c.beginPath();
  c.arc(198, 26, 19, 0, 7);
  c.fill();
  c.fillStyle = '#2a1a2a';
  const zug = (x, y, k) => {
    c.fillRect(x, y, 18 * k, 5 * k);
    c.beginPath();
    c.moveTo(x + 18 * k, y);
    c.quadraticCurveTo(x + 22 * k, y - 2 * k, x + 21 * k, y - 6 * k);
    c.lineTo(x + 19 * k, y);
    c.fill();
    c.fillRect(x - 2 * k, y + 5 * k, 22 * k, 1.2 * k);
    for (let r = 0; r < 4; r++) {
      const rx = x - 14 * k - r * 12 * k;
      const ry = y - 2 * k - r * 1.5 * k;
      c.fillRect(rx, ry, 9 * k, 3.5 * k);
      c.fillRect(rx + 8 * k, ry - 3 * k, 2 * k, 3.5 * k);
      c.fillRect(rx + 1 * k, ry + 3 * k, 1.2 * k, 3 * k);
      c.fillRect(rx + 7 * k, ry + 3 * k, 1.2 * k, 3 * k);
      c.fillRect(rx + 8.5 * k, ry - 5 * k, 0.8 * k, 2.5 * k);
      c.fillRect(rx + 10 * k, ry - 5 * k, 0.8 * k, 2.5 * k);
      c.fillRect(rx + 9 * k, ry + 1 * k, 5 * k, 0.6 * k);
    }
  };
  zug(196, 27, 1);
  c.fillStyle = '#c4232b';
  c.fillRect(146, 23.2, 3, 3);
  c.fillStyle = '#1a2a3a';
  c.beginPath();
  c.moveTo(0, 96);
  c.lineTo(0, 70);
  c.lineTo(40, 52);
  c.lineTo(78, 74);
  c.lineTo(120, 56);
  c.lineTo(170, 78);
  c.lineTo(214, 62);
  c.lineTo(256, 76);
  c.lineTo(256, 96);
  c.fill();
  c.fillStyle = '#eef3f9';
  for (const [x, y, w] of [[40, 52, 12], [120, 56, 13], [214, 62, 11]]) {
    c.beginPath();
    c.moveTo(x - w, y + w * 0.45);
    c.lineTo(x, y);
    c.lineTo(x + w, y + w * 0.42);
    c.lineTo(x + w * 0.4, y + w * 0.3);
    c.lineTo(x, y + w * 0.5);
    c.lineTo(x - w * 0.4, y + w * 0.32);
    c.fill();
  }
  c.fillStyle = '#e8eef6';
  c.fillRect(0, 86, 256, 10);
  for (const [x, w, h] of [[22, 16, 10], [44, 12, 13], [66, 18, 9], [150, 14, 12], [172, 18, 10], [228, 16, 11]]) {
    c.fillStyle = '#20222e';
    c.fillRect(x, 86 - h, w, h);
    c.fillStyle = '#eef3f9';
    c.beginPath();
    c.moveTo(x - 2, 87 - h);
    c.lineTo(x + w / 2, 80 - h);
    c.lineTo(x + w + 2, 87 - h);
    c.fill();
    c.fillStyle = '#ffd36a';
    c.fillRect(x + 3, 89 - h, 3, 3);
    c.fillRect(x + w - 6, 89 - h, 3, 3);
  }
  c.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 40; i++) c.fillRect((i * 47 + 5) % 256, (i * 29 + 3) % 84, 1.5, 1.5);
}

export function winterPlakat(c, nr, title) {
  const kreis = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  if (nr === 0) {
    c.fillStyle = '#8a1a24'; c.fillRect(8, 8, 112, 132);
    kreis(84, 44, 26, '#f3efd6');
    c.fillStyle = '#2a1416';
    c.fillRect(64, 46, 22, 6); c.fillRect(62, 52, 26, 2);
    for (let r = 0; r < 3; r++) { const x = 48 - r * 13, y = 44 - r * 3; c.fillRect(x, y, 10, 4); c.fillRect(x + 9, y - 4, 2, 5); c.fillRect(x + 1, y + 4, 1.5, 4); c.fillRect(x + 7, y + 4, 1.5, 4); }
    c.fillStyle = '#eef3f9'; c.fillRect(8, 112, 112, 28);
    c.fillStyle = '#c4232b'; c.fillRect(30, 84, 22, 26); kreis(41, 78, 8, '#eab89a');
    c.fillStyle = '#f5f5f2'; c.beginPath(); c.moveTo(33, 80); c.quadraticCurveTo(41, 100, 49, 80); c.fill();
    c.fillStyle = '#1d1f26'; c.fillRect(30, 97, 22, 3); c.fillRect(34, 76, 14, 3);
    c.fillStyle = '#c4232b'; c.beginPath(); c.moveTo(32, 72); c.lineTo(46, 60); c.lineTo(50, 73); c.fill();
    title('SANTA SQUAD', '#1a1a2a', '#f2c14e');
  } else if (nr === 1) {
    c.fillStyle = '#6fa4d8'; c.fillRect(8, 8, 112, 132);
    c.fillStyle = '#f4f7fb'; c.fillRect(8, 116, 112, 24);
    kreis(64, 104, 24, '#f4f7fb'); kreis(64, 70, 18, '#f4f7fb'); kreis(64, 44, 14, '#f4f7fb');
    c.fillStyle = '#1d1f26'; c.fillRect(48, 28, 32, 5); c.fillRect(53, 8, 22, 21);
    c.fillStyle = '#c4232b'; c.fillRect(48, 56, 32, 7); c.fillRect(70, 60, 7, 18);
    kreis(58, 42, 2.2, '#1d1f26'); kreis(70, 42, 2.2, '#1d1f26');
    c.fillStyle = '#f08a24'; c.beginPath(); c.moveTo(64, 46); c.lineTo(80, 49); c.lineTo(64, 50); c.fill();
    c.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) c.fillRect(10 + ((i * 41) % 108), 10 + ((i * 23) % 100), 2, 2);
    title('FROSTY', '#2a4a7a', '#f4f7fb');
  } else if (nr === 2) {
    c.fillStyle = '#1f3a2a'; c.fillRect(8, 8, 112, 132);
    c.fillStyle = '#c4232b'; c.fillRect(46, 58, 36, 44);
    c.fillStyle = '#1d1f26'; c.fillRect(48, 14, 32, 30); c.fillRect(46, 100, 16, 34); c.fillRect(66, 100, 16, 34);
    c.fillStyle = '#e6c35a'; c.fillRect(48, 40, 32, 4); for (const y of [64, 74, 84, 94]) kreis(64, y, 2.5, '#e6c35a');
    c.fillStyle = '#eab89a'; c.fillRect(50, 44, 28, 16);
    c.fillStyle = '#f5f5f2'; c.fillRect(50, 54, 28, 8); c.fillRect(56, 40, 16, 4);
    kreis(58, 48, 2, '#1d1f26'); kreis(70, 48, 2, '#1d1f26');
    c.fillStyle = '#e6c35a'; c.fillRect(84, 50, 4, 60); c.beginPath(); c.moveTo(82, 50); c.lineTo(86, 40); c.lineTo(90, 50); c.fill();
    title('NUTCRACKER', '#5a1018', '#e6c35a');
  } else if (nr === 3) {
    c.fillStyle = '#e8e2c8'; c.fillRect(8, 8, 112, 132);
    c.fillStyle = '#2f8a3a'; c.beginPath(); c.moveTo(24, 110); c.quadraticCurveTo(56, 70, 76, 22); c.quadraticCurveTo(84, 60, 104, 110); c.fill();
    c.fillStyle = '#c4232b'; c.fillRect(20, 104, 88, 14);
    kreis(76, 20, 9, '#f2c14e');
    c.fillStyle = '#eab89a'; c.beginPath(); c.moveTo(16, 126); c.lineTo(8, 112); c.lineTo(22, 120); c.fill(); c.beginPath(); c.moveTo(112, 126); c.lineTo(120, 112); c.lineTo(106, 120); c.fill();
    title('ELF ACADEMY', '#c4232b', '#f3eee2');
  } else if (nr === 4) {
    c.fillStyle = '#141a3a'; c.fillRect(8, 8, 112, 132);
    c.fillStyle = '#f0ecd8'; for (let i = 0; i < 24; i++) c.fillRect(11 + ((i * 31) % 106), 11 + ((i * 19) % 70), 2, 2);
    c.fillStyle = '#eef3f9'; c.beginPath(); c.moveTo(8, 140); c.lineTo(8, 116); c.quadraticCurveTo(64, 98, 120, 116); c.lineTo(120, 140); c.fill();
    for (const [x, w] of [[14, 30], [84, 30]]) { c.fillStyle = '#dfe8f2'; c.fillRect(x, 104, w, 16); c.fillStyle = '#c4d2e2'; for (let k = 0; k < 4; k++) c.fillRect(x + k * 8, 100, 5, 6); }
    for (const [x, y, r] of [[48, 70, 6], [62, 60, 5], [78, 74, 6]]) { kreis(x, y, r, '#f4f7fb'); c.fillStyle = 'rgba(244,247,251,0.45)'; c.fillRect(x - r * 3, y - 1, r * 2.2, 2); }
    title('SNOW WARS', '#0d1226', '#9fd6ff');
  } else {
    c.fillStyle = '#2a1a48'; c.fillRect(8, 8, 112, 132);
    c.fillStyle = '#f2d36a'; c.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 4 : 13; const w = (i / 16) * Math.PI * 2; c.lineTo(64 + Math.cos(w) * r, 36 + Math.sin(w) * r); }
    c.fill();
    c.strokeStyle = 'rgba(242,211,106,0.35)'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { const w = (i / 8) * Math.PI * 2; c.beginPath(); c.moveTo(64 + Math.cos(w) * 16, 36 + Math.sin(w) * 16); c.lineTo(64 + Math.cos(w) * 30, 36 + Math.sin(w) * 30); c.stroke(); }
    c.fillStyle = '#eef3f9'; c.fillRect(8, 118, 112, 22);
    for (const [x, w, h] of [[14, 18, 16], [36, 14, 22], [54, 20, 14], [78, 16, 18], [98, 16, 14]]) {
      c.fillStyle = '#16122a'; c.fillRect(x, 118 - h, w, h);
      c.fillStyle = '#ffd36a'; c.fillRect(x + 4, 122 - h, 3, 3);
    }
    title('SILENT NIGHT', '#141a3a', '#f3eee2');
  }
}

export function aufstellerMalen(c) {
  c.clearRect(0, 0, 128, 192);
  const kreis = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  c.fillStyle = '#c4232b';
  c.beginPath(); c.moveTo(34, 160); c.lineTo(40, 76); c.quadraticCurveTo(64, 64, 88, 76); c.lineTo(94, 160); c.fill();
  c.beginPath(); c.moveTo(86, 80); c.lineTo(112, 44); c.lineTo(120, 50); c.lineTo(94, 92); c.fill();
  c.beginPath(); c.moveTo(42, 80); c.lineTo(22, 120); c.lineTo(30, 124); c.lineTo(48, 92); c.fill();
  kreis(116, 44, 8, '#f5f5f2');
  kreis(26, 124, 7, '#f5f5f2');
  c.fillStyle = '#1d1f26'; c.fillRect(36, 118, 56, 9); c.fillRect(38, 158, 22, 12); c.fillRect(68, 158, 22, 12);
  c.fillStyle = '#e6c35a'; c.fillRect(58, 117, 12, 11);
  c.fillStyle = '#f5f5f2'; c.fillRect(34, 150, 60, 8); c.fillRect(62, 76, 4, 42);
  kreis(64, 50, 20, '#eab89a');
  c.fillStyle = '#f5f5f2'; c.beginPath(); c.moveTo(42, 52); c.quadraticCurveTo(64, 104, 86, 52); c.quadraticCurveTo(64, 66, 42, 52); c.fill();
  c.fillRect(52, 56, 24, 5);
  kreis(57, 45, 2.5, '#2a1a12'); kreis(71, 45, 2.5, '#2a1a12');
  kreis(52, 53, 4, 'rgba(230,110,110,0.7)'); kreis(76, 53, 4, 'rgba(230,110,110,0.7)');
  c.fillStyle = '#c4232b'; c.beginPath(); c.moveTo(42, 38); c.quadraticCurveTo(66, 4, 96, 22); c.lineTo(84, 38); c.fill();
  c.fillStyle = '#f5f5f2'; c.fillRect(40, 34, 48, 8); kreis(96, 24, 6, '#f5f5f2');
  c.fillStyle = '#1a1a2a'; c.fillRect(4, 170, 120, 22);
  c.fillStyle = '#f2c14e'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.fillText('SANTA SQUAD', 64, 186);
}

function radiusBaum(s, y) {
  let best = 0;
  for (const [b, rad, h] of [[0.3, 0.64, 0.72], [0.64, 0.51, 0.62], [0.97, 0.39, 0.54], [1.26, 0.27, 0.48]]) if (y >= b * s && y <= (b + h) * s) best = Math.max(best, rad * s * (1 - (y - b * s) / (h * s)));
  return best;
}

const perlenKette = (S, x, y0, z, s, farben, windungen) => {
  const geo = S.mitIndex(new THREE.IcosahedronGeometry(1, 0));
  const L = 0.07;
  let t = 0;
  let k = 0;
  const unten = 0.42 * s, oben = 1.62 * s;
  while (t < 1) {
    const y = unten + t * (oben - unten);
    const r = radiusBaum(s, y) + 0.025;
    const w = t * windungen * Math.PI * 2;
    S.neu(geo, S.mat(farben[k % farben.length], { roughness: 0.8 }), x + Math.cos(w) * r, y0 + y, z + Math.sin(w) * r, true).scale.setScalar(0.034);
    k++;
    t += L / Math.max(0.2, Math.hypot(r * windungen * Math.PI * 2, oben - unten));
  }
};

export function kinoWinter(K, c) {
  const S = schmuckHelfer(K, 31);
  const bz = 19.85;
  const b = S.baum(0, 0, bz, { hoehe: 3.8, topf: false, kugelFarben: [0xc4232b, 0xd9b44a, 0xf3eee2], lichtFarben: WARM, sternLeucht: 1.1 });
  perlenKette(S, 0, 0, bz, b.s, ['#f6ecd0', '#f6ecd0', '#f2e2b4', '#f6ecd0', '#b3202a'], 4.2);
  geschenkKreis(S, 0, bz, b.R * 0.86, [
    [0.3, 0.55, 0.44, 0.55, '#b3202a', '#e6c35a', ['#f3eee2', '#b3202a']],
    [1.35, 0.5, 0.36, 0.5, '#1d1f26', '#e6c35a'],
    [2.4, 0.6, 0.48, 0.5, '#e6c35a', '#b3202a'],
    [3.45, 0.48, 0.34, 0.48, '#f3eee2', '#b3202a', ['#e6c35a', '#1d1f26']],
    [4.5, 0.56, 0.44, 0.56, '#7a1a26', '#e6c35a'],
    [5.55, 0.46, 0.32, 0.46, '#2f5a3a', '#f3eee2'],
  ], 0, b.R);
  const rahmen = (x0, x1, y0, y1, z, abstand) => S.kette([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]], { durchhang: 0, draht: false, farben: [0xffe2a0], abstand });
  rahmen(-3.65, 3.65, 3.98, 5.1, 14.37, 0.24);
  rahmen(-2.42, 2.42, 3.72, 4.68, 3.21, 0.22);
  rahmen(-1.32, 1.32, 3.4, 4.0, 22.7, 0.2);
  for (const [sx, sz] of [[-20, 19], [20, 19], [-9, 16], [9, 16]]) {
    const ring = S.neu(new THREE.TorusGeometry(0.62, 0.08, 5, 22), S.mat('#2c6b35', { flatShading: true, roughness: 0.9 }), sx, 3.02, sz);
    ring.rotation.x = Math.PI / 2;
    const n = 22;
    for (let k = 0; k < n; k++) {
      const w = (k / n) * Math.PI * 2;
      S.neu(S.blattGeo, S.mat(k % 2 ? '#2c6b35' : '#22572b', { flatShading: true }), sx + Math.cos(w) * 0.63, 3.02 + (k % 3 - 1) * 0.03, sz + Math.sin(w) * 0.63, true).scale.setScalar(0.098);
    }
    for (const w of [0.6, 0.6 + Math.PI]) S.schleife(sx + Math.cos(w) * 0.66, 2.86, sz + Math.sin(w) * 0.66, -w + Math.PI / 2, 1.5, '#b3202a');
    const spirale = [];
    for (let k = 0; k <= 36; k++) {
      const w = (k / 36) * Math.PI * 2 * 1.5;
      spirale.push([sx + Math.cos(w) * 0.6, 2.88 - k * 0.016, sz + Math.sin(w) * 0.6]);
    }
    S.kette(spirale, { durchhang: 0, farben: WARM, abstand: 0.2, dicke: 0.008 });
  }
  const swag = (p, q, schritt, o) => S.girlande(anker(p, q, schritt), Object.assign({ durchhang: 0.24, dicke: 0.05, kugeln: [0xd9b44a, 0xc4232b], kugelAbstand: 0.75, lichter: WARM }, o));
  swag([-29.8, 4.75, 14.34], [-6.2, 4.75, 14.34], 2.1);
  swag([6.2, 4.75, 14.34], [29.8, 4.75, 14.34], 2.1);
  swag([-29.8, 4.75, 23.98], [-2.7, 4.75, 23.98], 2.1);
  swag([2.7, 4.75, 23.98], [29.8, 4.75, 23.98], 2.1);
  swag([-16.85, 4.8, 3.19], [-9.1, 4.8, 3.19], 1.9);
  swag([9.1, 4.8, 3.19], [16.85, 4.8, 3.19], 1.9);
  swag([12.24, 1.08, 4.8], [12.24, 1.08, 10.2], 1.35, { durchhang: 0.16, dicke: 0.045, lichter: BUNT });
  swag([-3.2, 1.08, 21.84], [3.2, 1.08, 21.84], 1.6, { durchhang: 0.18, dicke: 0.045, lichter: BUNT });
  S.girlande([[-8.7, 5.08, -14.88], [8.7, 5.08, -14.88]], { durchhang: 0.38, dicke: 0.07, kugeln: [0xd9b44a, 0xc4232b], schleifen: '#b3202a', lichter: WARM });
  for (const sx of [-16.95, 16.95]) S.kette(anker([sx, 4.75, -14.7], [sx, 4.75, 2.7], 1.8), { durchhang: 0.22, farben: WARM, abstand: 0.3 });
  for (const [p, q] of [[[-16.6, 4.95, 4.2], [16.6, 4.95, 13.2]], [[-16.6, 4.95, 13.2], [16.6, 4.95, 4.2]], [[-16.6, 4.95, 8.7], [16.6, 4.95, 8.7]]]) S.kette([p, q], { durchhang: 0.55, abstand: 0.4 });
  S.muetze(15.5, 2.28, 11.5, 2.0, 0.6, 0.3);
  for (const ax of [-15.88, -14.92]) S.muetze(ax, 1.9, 4.6, 1.5, 0.3 + ax * 0.1, 0.35);
  S.kranz(-12.5, 1.15, 11.98, Math.PI, 0.28);
  const auf = K.plane(4.6, 0.97, 4.05, 1.3, 1.95, K.mat({ map: c.aufsteller, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), { ry: -0.35 });
  auf.userData.einzeln = true;
  S.block(4.6, 0.95, 4.05, 1.1, 1.9, 0.12, -0.35);
  const fx = Math.sin(-0.35), fz = Math.cos(-0.35);
  S.spot(4.6 + fx * 0.42, 4.05 + fz * 0.42, -0.35, ['#c4232b', '#f5f5f2'], 0.78);
  return S;
}

export function bricksHimmel(c) {
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#aebfd2');
  g.addColorStop(1, '#cdd8e4');
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const wolke = (cx, cy, s) => {
    c.fillStyle = '#dde5ee';
    c.beginPath();
    c.ellipse(cx, cy + 6 * s, 36 * s, 12 * s, 0, 0, 7);
    c.fill();
    c.fillStyle = '#eef2f7';
    c.beginPath();
    c.arc(cx - 16 * s, cy, 13 * s, 0, 7);
    c.arc(cx, cy - 7 * s, 17 * s, 0, 7);
    c.arc(cx + 17 * s, cy, 12 * s, 0, 7);
    c.fill();
  };
  wolke(60, 60, 1.2);
  wolke(185, 120, 1.5);
  wolke(95, 205, 1.0);
  wolke(220, 225, 0.9);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) c.fillRect((i * 53 + 17) % 256, (i * 97 + 31) % 256, 2, 2);
}

export function bricksWinter(K, c) {
  const S = schmuckHelfer(K, 41);
  const { brick } = c;
  const PX = -3.2, PZ = -13.6;
  const stufen = [[2.4, 0.25], [1.9, 0.75], [1.4, 1.25], [0.92, 1.75], [0.46, 2.25]];
  for (const [w, y] of stufen) brick(PX, y, PZ, w, 0.5, w, '#2f8a3a');
  const kugelFarben = ['#d93a2a', '#e8c020', '#2a6bd9', '#f0f0ea', '#e8842a'];
  const kugel = new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10);
  let n = 0;
  stufen.slice(0, 4).forEach(([w, y], i) => {
    const anzahl = i < 2 ? 2 : 1;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let k = 0; k < anzahl; k++) {
        const quer = anzahl === 1 ? 0 : (k ? 0.45 : -0.45) * (w / 2.4);
        const m = S.neu(kugel, S.mat(kugelFarben[n++ % kugelFarben.length], { roughness: 0.4 }), PX + nx * (w / 2 + 0.04) + nz * quer, y - 0.02, PZ + nz * (w / 2 + 0.04) + nx * quer);
        if (nx) m.rotation.z = Math.PI / 2;
        else m.rotation.x = Math.PI / 2;
      }
    }
    const h = w / 2 + 0.01;
    S.kette([[PX - h, y + 0.27, PZ - h], [PX + h, y + 0.27, PZ - h], [PX + h, y + 0.27, PZ + h], [PX - h, y + 0.27, PZ + h], [PX - h, y + 0.27, PZ - h]], { durchhang: 0, draht: false, abstand: 0.26 });
  });
  S.stern(PX, 2.95, PZ, 0.36, 0, 0xf6c92a);
  S.block(PX, 2.875, PZ, 0.5, 0.75, 0.14, 0);
  const geschenkStein = (x, z, farbe, band, ry) => {
    brick(x, 0.25, z, 0.8, 0.5, 0.8, farbe, { ry });
    const bm = S.mat(band, { roughness: 0.5 });
    K.box(x, 0.25, z, 0.82, 0.52, 0.14, bm, { ry, solid: false });
    K.box(x, 0.25, z, 0.14, 0.52, 0.82, bm, { ry, solid: false });
    S.schleife(x, 0.56, z, ry, 1.3, band);
    S.block(x, 0.72, z, 0.9, 0.4, 0.3, ry, { frei: true, keinVersteck: true });
  };
  for (const [dx, dz, farbe, band, nx, nz] of [[1.55, 0.3, '#d93a2a', '#f0f0ea', 1, 0], [-1.55, -0.4, '#2a6bd9', '#e8c020', -1, 0], [0.5, 1.55, '#e8c020', '#d93a2a', 0, 1], [-0.3, -1.55, '#e8842a', '#2a6bd9', 0, -1]]) {
    geschenkStein(PX + dx, PZ + dz, farbe, band, nx !== 0 ? Math.PI / 2 : 0);
    S.spot(PX + dx + nx * 0.76, PZ + dz + nz * 0.76, Math.atan2(nx, nz), [farbe, band], 0.74);
  }
  S.spot(PX + 1.56, PZ - 0.85, Math.PI / 2, ['#2f8a3a'], 0.7);
  S.spot(PX - 0.95, PZ + 1.56, 0, ['#2f8a3a'], 0.7);

  const schneemann = (x, z, ry, schal) => {
    const c2 = Math.cos(ry), s2 = Math.sin(ry);
    const vor = (d) => [x + s2 * d, z + c2 * d];
    brick(x, 0.3, z, 1.3, 0.6, 1.3, '#f0f0ea', { ry });
    brick(x, 0.85, z, 1.0, 0.5, 1.0, '#f0f0ea', { ry });
    brick(x, 1.13, z, 1.06, 0.12, 1.06, schal, { ry, studs: false, solid: false });
    brick(x, 1.4, z, 0.7, 0.5, 0.7, '#f0f0ea', { ry, studs: false });
    brick(x, 1.69, z, 0.86, 0.08, 0.86, '#2a2a30', { ry, studs: false, solid: false });
    brick(x, 1.93, z, 0.5, 0.4, 0.5, '#2a2a30', { ry, studs: false });
    const schw = S.mat('#2a2a30', { roughness: 0.5 });
    for (const q of [-0.15, 0.15]) {
      const [ax, az] = vor(0.36);
      K.box(ax + c2 * q, 1.5, az - s2 * q, 0.1, 0.1, 0.04, schw, { ry, solid: false });
    }
    const [nxp, nzp] = vor(0.45);
    const nase = S.neu(new THREE.ConeGeometry(0.06, 0.22, 8), S.mat('#e8842a', { roughness: 0.6 }), nxp, 1.38, nzp);
    nase.rotation.set(Math.PI / 2, ry, 0, 'YXZ');
    for (const y of [0.72, 0.92]) {
      const [bx, bz] = vor(0.51);
      const b = S.neu(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10), schw, bx, y, bz);
      b.rotation.set(Math.PI / 2, ry, 0, 'YXZ');
    }
    const [ex, ez] = vor(0.55);
    K.box(ex + c2 * 0.32, 1.02, ez - s2 * 0.32, 0.16, 0.36, 0.06, S.mat(schal, { roughness: 0.55 }), { ry, solid: false });
    for (const seite of [-1, 1]) {
      const arm = K.box(x + c2 * seite * 0.72, 1.05, z - s2 * seite * 0.72, 0.6, 0.08, 0.08, S.mat('#8a5a2e'), { ry, solid: false });
      arm.rotation.z = seite * 0.5;
      arm.rotation.order = 'YXZ';
    }
  };
  schneemann(1.6, -14.6, -0.5, '#d93a2a');
  schneemann(-9.4, 2.0, 0.6, '#2a6bd9');
  S.spot(1.6 + Math.sin(-0.5) * 1.0, -14.6 + Math.cos(-0.5) * 1.0, -0.5, ['#f0f0ea'], 0.72);

  const dachSchnee = (x, y, z, w, d, rx, rz) => {
    const m = S.neu(new THREE.BoxGeometry(w, 0.06, d), S.schneeMat, x, y, z);
    m.rotation.set(rx || 0, 0, rz || 0);
  };
  dachSchnee(9.5, 2.782, -8.092, 5.62, 2.52, -0.39, 0);
  dachSchnee(9.5, 2.782, -5.708, 5.62, 2.52, 0.39, 0);
  dachSchnee(-20.235, 3.245, -13.5, 3.72, 5.42, 0, 0.42);
  dachSchnee(-16.765, 3.245, -13.5, 3.72, 5.42, 0, -0.42);
  for (const [x, z, w, d] of [[-12.5, 4.7, 5.4, 0.5], [-6.6, 7.2, 0.5, 5.5], [-12.5, 9.7, 5.4, 0.5], [-15.1, 8.2, 0.5, 3.5], [-15.1, 5.6, 0.5, 1.0], [-9.3, 4.7, 0.9, 0.5]]) S.schneeDecke(x, 1.5, z, w, d, { dicke: 0.03, berg: 0.02, ueber: 0.01 });
  S.schneeDecke(17.5, 4.64, -10, 7.2, 5.2, { dicke: 0.04, berg: 0.04, ueber: 0.0 });
  S.schneeDecke(21.6, 2.24, -10, 1.6, 3.4, { dicke: 0.03, berg: 0.03 });
  S.schneeDecke(18.0, 3.35, 6.5, 2.4, 2.4, { dicke: 0.03, berg: 0.03 });
  S.schneeDecke(-20.5, 2.5, 1.3, 2.6, 1.5, { dicke: 0.03, berg: 0.03 });
  for (const [x, y, z, w] of [[-2.2, 0.9, -6.4, 0.9], [0.2, 0.9, -6.3, 0.9]]) S.muetze(x, y + 0.01, z, 2.6, 0.5, 0.35);
  S.muetze(-1.0, 1.66, -6.9, 2.6, -0.4, 0.35);
  for (const [x, z, l, b] of [[0, -17.55, 44, 0.6], [0, 17.55, 44, 0.6]]) for (let i = 0; i < 9; i++) S.verwehung(x - l / 2 + (i + 0.5) * (l / 9), z, l / 9 + 1.2, b, 0.09);
  for (const x of [-22.55, 22.55]) for (let i = 0; i < 8; i++) S.verwehung(x, -17 + (i + 0.5) * (34 / 8), 0.6, 34 / 8 + 1.0, 0.09);

  const zinne = (punkte) => S.kette(punkte, { durchhang: 0.08, abstand: 0.3 });
  zinne(anker([-15.35, 1.52, 4.43], [-9.8, 1.52, 4.43], 0.92));
  zinne(anker([-15.35, 1.52, 9.97], [-9.8, 1.52, 9.97], 0.92));
  zinne(anker([-6.33, 1.52, 4.45], [-6.33, 1.52, 9.95], 0.92));
  S.kette(anker([6.7, 2.18, -9.22], [12.3, 2.18, -9.22], 0.9), { durchhang: 0.1, farben: WARM, abstand: 0.28 });
  S.kette(anker([6.7, 2.18, -4.58], [12.3, 2.18, -4.58], 0.9), { durchhang: 0.1, farben: WARM, abstand: 0.28 });
  S.kette(zug([[14.0, 4.08, -12.5], [21.0, 4.08, -12.5], [21.0, 4.08, -7.5], [14.0, 4.08, -7.5], [14.0, 4.08, -12.5]], 1.2), { durchhang: 0.12, abstand: 0.3 });
  const turm = [];
  for (let k = 0; k <= 60; k++) {
    const w = (k / 60) * Math.PI * 2 * 3.5;
    turm.push([10.5 + Math.cos(w) * 0.66, 3.45 - k * 0.052, 16.2 + Math.sin(w) * 0.66]);
  }
  S.kette(turm, { durchhang: 0, farben: WARM, abstand: 0.25, dicke: 0.008 });
  S.kranz(9.9, 2.0, -4.67, 0, 0.18);
  S.kranz(20.87, 1.55, -8.75, -Math.PI / 2, 0.2);
  S.kranz(-18.5, 2.35, -15.5, 0, 0.26);
  S.schneefall(-22.8, 22.8, -17.8, 17.8, 0, 4.9, 900, { groesse: 0.06 });
  return S;
}

export function flockeMalen(c) {
  c.clearRect(0, 0, 64, 64);
  c.translate(32, 32);
  c.strokeStyle = '#ffffff';
  c.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    c.save();
    c.rotate((k / 6) * Math.PI * 2);
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -26);
    c.stroke();
    c.lineWidth = 3;
    for (const [y, l] of [[-12, 8], [-20, 6]]) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(-l, y - l);
      c.moveTo(0, y);
      c.lineTo(l, y - l);
      c.stroke();
    }
    c.restore();
  }
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(0, 0, 5, 0, 7);
  c.fill();
  c.setTransform(1, 0, 0, 1, 0, 0);
}

export function bannerMalen(c) {
  c.fillStyle = '#b3202a';
  c.fillRect(0, 0, 256, 48);
  c.fillStyle = '#e6c35a';
  c.fillRect(0, 0, 256, 4);
  c.fillRect(0, 44, 256, 4);
  for (let x = 6; x < 256; x += 22) {
    c.beginPath();
    c.arc(x, 4, 3, 0, 7);
    c.fill();
  }
  c.fillStyle = '#ffffff';
  c.font = 'bold 26px sans-serif';
  c.textAlign = 'center';
  c.fillText('HAPPY HOLIDAYS', 128, 34);
}

export function zettelMalen(c) {
  c.fillStyle = '#f4efe2';
  c.fillRect(0, 0, 64, 80);
  c.fillStyle = '#b3202a';
  c.fillRect(0, 0, 64, 18);
  c.fillStyle = '#ffffff';
  c.font = 'bold 9px sans-serif';
  c.textAlign = 'center';
  c.fillText('SECRET', 32, 8);
  c.fillText('SANTA', 32, 16);
  c.fillStyle = '#55606b';
  for (let i = 0; i < 6; i++) c.fillRect(8, 26 + i * 8, 30 + ((i * 13) % 18), 3);
  c.fillStyle = '#2e9e57';
  c.fillRect(48, 60, 10, 10);
}

export function polizeiWinter(K, c) {
  const S = schmuckHelfer(K, 51);
  const bx = -3.4, bz = 10.4;
  const b = S.baum(bx, 0, bz, { hoehe: 2.8, topf: true, topfFarbe: 0x1e4f8a, kugelFarben: [0x2f6fd6, 0xd9dde6, 0xffffff, 0x1e4f8a], lichtFarben: [0x8fc4ff, 0xffffff], sternLeucht: 1.1 });
  geschenkKreis(S, bx, bz, b.R * 0.86, [
    [0.5, 0.5, 0.4, 0.5, '#1e4f8a', '#e6c35a', ['#d9dde6', '#1e4f8a']],
    [1.6, 0.45, 0.32, 0.45, '#b03030', '#f4f4f0'],
    [2.7, 0.55, 0.44, 0.5, '#d9dde6', '#1e4f8a'],
    [3.8, 0.46, 0.34, 0.46, '#e8b820', '#1e4f8a'],
    [4.9, 0.52, 0.4, 0.52, '#3e8a4e', '#f4f4f0', ['#b03030', '#e6c35a']],
  ], 0, b.R);
  const rot = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  const papier = [['#b03030', '#f4f4f0'], ['#1e4f8a', '#e6c35a'], ['#3e8a4e', '#d9dde6'], ['#e8b820', '#b03030']];
  c.tische.forEach(([x, z], i) => {
    const [gx, gz] = rot(x, z, 0, 0.55, -0.25);
    const [f, band] = papier[i % papier.length];
    S.geschenk(gx, 0.805, gz, 0.3, 0.24, 0.3, f, band, 0.3 * (i % 3), { schleifeGross: 1.2 });
  });
  for (const [p, q, farbe] of [
    [[-16.8, 3.18, -14.1], [2.8, 3.18, -3.6], '#d8b84a'],
    [[-16.8, 3.18, -3.6], [2.8, 3.18, -14.1], '#c9ced6'],
    [[-16.8, 3.18, -8.8], [2.8, 3.18, -8.8], '#c43a3a'],
    [[-6.5, 3.18, -14.1], [-6.5, 3.18, -3.6], '#3a7fd4'],
  ]) S.lametta([p, q], { farbe, durchhang: 0.45 });
  for (const [p, q, farbe] of [
    [[-16.8, 3.18, -3.2], [16.8, 3.18, 1.0], '#d8b84a'],
    [[-16.8, 3.18, 1.0], [16.8, 3.18, -3.2], '#3a7fd4'],
  ]) S.lametta([p, q], { farbe, durchhang: 0.35 });
  const ringe = ['#c43a3a', '#2e9e57', '#e8b820', '#3a7fd4', '#f4f4f0'];
  S.papierkette([[-5.8, 3.2, 1.4], [16.8, 3.2, 14.1]], ringe, { durchhang: 0.55 });
  S.papierkette([[-5.8, 3.2, 14.1], [16.8, 3.2, 1.4]], ringe, { durchhang: 0.55 });
  const flockenMat = K.mat({ map: c.flocke, alphaTest: 0.4, color: '#f7fbff' });
  for (const [x, y, z, ry, s] of [
    [-15.0, 2.6, -14.28, 0, 0.5], [-8.8, 2.45, -14.28, 0, 0.42], [-1.6, 2.7, -14.28, 0, 0.5], [0.4, 2.35, -14.28, 0, 0.36],
    [-16.98, 2.5, -7.0, Math.PI / 2, 0.46], [-16.98, 2.7, -12.8, Math.PI / 2, 0.38],
    [-4.0, 2.4, 14.28, Math.PI, 0.5], [8.0, 2.5, 14.28, Math.PI, 0.46], [13.6, 2.3, 14.28, Math.PI, 0.5], [9.6, 2.75, 14.28, Math.PI, 0.34],
    [16.98, 2.5, 4.6, -Math.PI / 2, 0.48], [16.98, 2.7, 11.6, -Math.PI / 2, 0.4],
  ]) {
    K.plane(x, y, z, s, s, flockenMat, { ry });
  }
  K.plane(-1.9, 2.92, 1.335, 3.2, 0.6, K.mat({ map: c.banner }), {});
  K.plane(-4.65, 1.72, -14.214, 0.32, 0.4, K.mat({ map: c.zettel }), {});
  S.girlande(anker([-1.25, 1.08, 6.7], [5.65, 1.08, 6.7], 1.4), { durchhang: 0.16, dicke: 0.045, lichter: [0x8fc4ff, 0xffffff], kugeln: [0x2f6fd6, 0xd9dde6] });
  S.kranz(2.2, 0.72, 6.57, 0, 0.22);
  S.baum(5.4, 0, -13.5, { hoehe: 0.9, topf: true, topfFarbe: 0x7d848c, kugeln: false, lichter: false, stern: false, fest: true });
  S.neu(new THREE.SphereGeometry(0.045, 8, 6), S.mat('#c43a3a', { metalness: 0.3, roughness: 0.3 }), 5.53, 0.48, -13.37);
  for (const [x0, x1] of [[3.2, 7.6], [7.8, 12.3], [12.5, 16.95]]) S.kette(anker([x0, 3.3, -6.54], [x1, 3.3, -6.54], 0.9), { durchhang: 0.14, farben: BUNT, abstand: 0.3 });
  const [kx, kz] = rot(22.4, 9.8, Math.PI, 0.3, 0);
  const holz = S.mat('#6b4428', { roughness: 0.9 });
  for (const seite of [-1, 1]) {
    const ax = kx, az = kz + seite * 0.42;
    const stange = S.neu(new THREE.CylinderGeometry(0.03, 0.035, 0.5, 6), holz, ax, 1.64, az);
    stange.rotation.x = seite * 0.25;
    S.block(ax, 1.66, az + seite * 0.04, 0.16, 0.54, 0.2, 0, { frei: true });
    for (const [dy, dz, l] of [[0.1, 0.12, 0.2], [0.2, -0.1, 0.18]]) {
      const zweig = S.neu(new THREE.CylinderGeometry(0.022, 0.026, l, 6), holz, ax + (dz > 0 ? 0.06 : -0.05), 1.64 + dy, az + seite * (0.08 + dy * 0.2));
      zweig.rotation.z = dz > 0 ? -0.9 : 0.9;
    }
  }
  const [nx, nz] = rot(22.4, 9.8, Math.PI, 2.07, 0);
  S.neu(new THREE.SphereGeometry(0.12, 12, 8), S.mat('#e02020', { emissive: 0xff2020, emissiveIntensity: 0.5, roughness: 0.4 }), nx, 0.78, nz);
  S.block(nx + 0.01, 0.46, nz, 0.28, 0.92, 0.27, 0);
  S.leuchten.push([nx, 0.78, nz, 0xff3030]);
  S.kranz(nx + 0.03, 0.52, nz, -Math.PI / 2, 0.16);
  S.muetze(-19.2, 2.15, 4.2, 2.4, 0.5, 0.3);
  S.kette(anker([26.9, 3.05, -13.9], [26.9, 3.05, 13.9], 1.5), { durchhang: 0.2, farben: BUNT, abstand: 0.4 });
  S.kette(anker([17.32, 3.05, -13.9], [17.32, 3.05, -5.0], 1.5), { durchhang: 0.2, farben: [0x8fc4ff, 0xffffff], abstand: 0.4 });
  for (const [gx, gz, f, band] of [[-24.6, -7.7, '#b03030', '#e6c35a'], [-24.05, -7.55, '#1e4f8a', '#f4f4f0'], [-24.35, -7.9, '#3e8a4e', '#b03030']]) S.geschenk(gx, 0, gz, 0.4, 0.34, 0.4, f, band, gx * 3, { fest: false });
  S.block(-24.33, 0.2, -7.72, 0.95, 0.4, 0.75, 0);
  return S;
}

export function stangeMalen(c, x, y, w, h) {
  for (let k = 0; k < 2; k++) {
    const sx = x + w * (0.32 + k * 0.38);
    const r = Math.max(2, w * 0.14);
    const top = y + h * 0.32;
    c.lineCap = 'round';
    c.lineWidth = Math.max(2, w * 0.16);
    c.strokeStyle = '#f7f4ee';
    c.beginPath();
    c.moveTo(sx, y + h);
    c.lineTo(sx, top);
    c.arc(sx - r, top, r, 0, Math.PI, true);
    c.stroke();
    c.strokeStyle = '#d42a2a';
    c.lineWidth = 1.4;
    for (let yy = top + 2; yy < y + h - 1; yy += 4) {
      c.beginPath();
      c.moveTo(sx - c.lineWidth * 0.9, yy + 1.5);
      c.lineTo(sx + c.lineWidth * 0.9, yy - 1.5);
      c.stroke();
    }
  }
}

export function aktionWinter(c) {
  c.fillStyle = '#1f6a3a';
  c.fillRect(0, 0, 128, 48);
  c.fillStyle = '#d42a2a';
  c.beginPath();
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * Math.PI * 2;
    const r = k % 2 ? 13 : 20;
    c.lineTo(26 + Math.cos(a) * r, 24 + Math.sin(a) * r);
  }
  c.fill();
  c.fillStyle = '#ffffff';
  c.font = 'bold 20px sans-serif';
  c.textAlign = 'center';
  c.fillText('%', 26, 31);
  c.fillStyle = '#f3eee2';
  c.fillRect(54, 12, 60, 9);
  c.fillStyle = '#e6c35a';
  c.fillRect(54, 28, 44, 7);
  c.strokeStyle = '#e6c35a';
  c.lineWidth = 3;
  c.strokeRect(1.5, 1.5, 125, 45);
}

export function aussenWinter(c) {
  const g = c.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#a9bccf');
  g.addColorStop(0.55, '#dce5ee');
  g.addColorStop(0.56, '#e8edf3');
  g.addColorStop(1, '#d3dbe5');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 64);
  for (let x = 0; x < 128; x += 10) {
    c.fillStyle = '#3d6a48';
    c.beginPath();
    c.arc(x + 5, 35, 7, 0, 7);
    c.fill();
    c.fillStyle = '#f3f6fa';
    c.beginPath();
    c.arc(x + 5, 31, 5, Math.PI, 0);
    c.fill();
  }
  c.fillStyle = 'rgba(120,130,145,0.45)';
  for (const y of [50, 56]) c.fillRect(0, y, 128, 2);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 30; i++) c.fillRect((i * 43 + 7) % 128, (i * 29 + 3) % 48, 1.5, 1.5);
  c.fillStyle = 'rgba(255,255,255,0.25)';
  c.fillRect(0, 0, 128, 64);
  c.fillStyle = '#4a4e54';
  c.fillRect(0, 0, 128, 3);
  c.fillRect(0, 61, 128, 3);
  c.fillRect(0, 0, 3, 64);
  c.fillRect(125, 0, 3, 64);
  c.fillRect(63, 0, 2, 64);
}

const rolleMalen = (grund, muster) => (c) => {
  c.fillStyle = grund;
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = muster;
  for (let y = 4; y < 64; y += 14) {
    for (let x = (y / 14) % 2 ? 9 : 2; x < 64; x += 14) {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 2 : 5;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        c.lineTo(x + 3 + Math.cos(a) * r, y + 3 + Math.sin(a) * r);
      }
      c.fill();
    }
  }
};

export function supermarktWinter(K, c) {
  const S = schmuckHelfer(K, 61);
  const bx = -12.8, bz = 13.8;
  const b = S.baum(bx, 0, bz, { hoehe: 3.4, topf: false, kugelFarben: [0xd42a2a, 0xf4c430, 0x3a7fd4, 0x48a84e, 0xf07aa8], lichtFarben: BUNT, sternLeucht: 1.1 });
  geschenkKreis(S, bx, bz, b.R * 0.86, [
    [0.4, 0.55, 0.42, 0.55, '#e0433a', '#f4c430', ['#3a7fd4', '#ffffff']],
    [1.5, 0.48, 0.34, 0.48, '#48a84e', '#e0433a'],
    [2.6, 0.6, 0.48, 0.5, '#f4c430', '#3a7fd4'],
    [3.7, 0.5, 0.36, 0.5, '#8a55c8', '#f4c430'],
    [4.8, 0.56, 0.44, 0.56, '#3a7fd4', '#ffffff', ['#e0433a', '#f4c430']],
    [5.8, 0.44, 0.3, 0.44, '#f07aa8', '#ffffff'],
  ], 0, b.R);
  S.baum(-8.5, 1.25, 6.6, { hoehe: 1.3, topf: false, kugelFarben: [0xd42a2a, 0xf4c430], lichtFarben: WARM, keinVersteck: true });
  const rollen = [K.canvasTex(64, 64, rolleMalen('#c4232b', '#f3eee2')), K.canvasTex(64, 64, rolleMalen('#1f6a3a', '#e6c35a')), K.canvasTex(64, 64, rolleMalen('#2a5aa8', '#ffffff')), K.canvasTex(64, 64, rolleMalen('#e6c35a', '#c4232b'))];
  const rollenMat = rollen.map((t) => K.mat({ map: t, roughness: 0.6 }));
  const rollGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 10);
  for (let i = 0; i < 18; i++) {
    const h = 0.75 + S.r() * 0.4;
    const m = S.neu(rollGeo, rollenMat[i % 4], 11.45 + (i % 6) * 0.22, 0.35 + h / 2, 6.33 + Math.floor(i / 6) * 0.27);
    m.scale.y = h;
    m.rotation.z = (S.r() - 0.5) * 0.12;
  }
  S.block(12.0, 1.0, 6.6, 1.4, 0.6, 0.9, 0, { keinVersteck: true });
  const kugelGeo = new THREE.SphereGeometry(1, 14, 10);
  const fadenMat = S.mat('#d9d9d9', { roughness: 0.5 });
  const farben = ['#d42a2a', '#e6c35a', '#2e9e57', '#c9ced6', '#3a7fd4'];
  let k = 0;
  const kugel = (x, z, y, r) => {
    S.neu(kugelGeo, S.mat(farben[k % farben.length], { roughness: 0.25, metalness: 0.45 }), x, y, z).scale.setScalar(r);
    S.neu(new THREE.CylinderGeometry(0.012, 0.012, 5.0 - y - r, 4), fadenMat, x, (5.0 + y + r) / 2, z, true);
    S.neu(new THREE.CylinderGeometry(r * 0.25, r * 0.25, r * 0.2, 8), S.mat('#c9a04a', { metalness: 0.6, roughness: 0.3 }), x, y + r * 0.98, z, true);
    k++;
  };
  for (const ax of [-12.8, -8.5, -4.5, -0.5, 3.5, 7.5, 12.0]) {
    kugel(ax, -5.5 + (k % 2) * 0.6, 3.9 + (k % 3) * 0.12, 0.26);
    kugel(ax, 1.4 - (k % 2) * 0.5, 4.0 - (k % 3) * 0.1, 0.3);
  }
  for (const x of [-16, -6, 4, 14]) kugel(x, 8.1, 3.95, 0.34);
  S.girlande(anker([-22.8, 2.62, -14.86], [12.7, 2.62, -14.86], 2.25), { durchhang: 0.22, dicke: 0.05, lichter: BUNT, kugeln: [0xd42a2a, 0xe6c35a] });
  S.girlande(anker([-22.8, 3.08, 15.95], [-3.3, 3.08, 15.95], 2.2), { durchhang: 0.24, dicke: 0.05, lichter: WARM, kugeln: [0xd42a2a, 0xe6c35a] });
  S.girlande(anker([3.3, 3.08, 15.95], [22.8, 3.08, 15.95], 2.2), { durchhang: 0.24, dicke: 0.05, lichter: WARM, kugeln: [0xd42a2a, 0xe6c35a] });
  S.girlande([[-3.0, 2.86, 15.95], [3.0, 2.86, 15.95]], { durchhang: 0.18, dicke: 0.055, lichter: BUNT, schleifen: '#c4232b' });
  for (const kx of c.kassen) S.muetze(kx - 0.35, 2.4, 12.02, 1.25, 0.6, 0.35);
  S.flecken([[-0.6, 15.3, 0.22, 0.12, 0.2], [0.5, 15.0, 0.2, 0.1, -0.3], [-0.2, 14.5, 0.16, 0.09, 0.4], [0.9, 14.2, 0.14, 0.08, 0.1], [-1.3, 14.8, 0.18, 0.1, -0.2], [1.6, 15.4, 0.2, 0.11, 0.5], [-1.9, 15.5, 0.15, 0.08, 0.3]], 0.02, '#eef2f7');
  S.kranz(18.98, 0.72, 11.8, -Math.PI / 2, 0.22);
  S.kranz(12.83, 3.25, -11.2, -Math.PI / 2, 0.3);
  S.kranz(19.5, 3.25, -6.83, 0, 0.3);
  return S;
}
