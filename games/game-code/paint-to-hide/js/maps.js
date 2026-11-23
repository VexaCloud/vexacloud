import * as THREE from 'three';
import { createKit, rnd, winterDeko } from './mapkit.js';
import { buildNordpolMap } from './nordpol.js';
import { schneeMalen } from './schmuck.js';
import { hafenWinter, galerieWinter, winterBild, fensterWinter, kinoWinter, kinoLeinwand, winterPlakat, aufstellerMalen, bricksWinter, bricksHimmel, polizeiWinter, flockeMalen, bannerMalen, zettelMalen, supermarktWinter, stangeMalen, aktionWinter, aussenWinter } from './winterkarten.js';
import { buildMarketMap } from './weihnachtsmarkt.js';
import { buildTheaterMap } from './theater.js';
import { buildLodgeMap } from './skihuette.js';
import { buildHouseMap } from './haus.js';
import { buildAirportMap } from './flughafen.js';

export function buildHarborMap() {
  const K = createKit();
  const W = winterDeko();

  const concreteTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#c9c6bf';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 300; i++) {
      c.fillStyle = 'rgba(0,0,0,' + rnd() * 0.08 + ')';
      c.fillRect((rnd() * 128) | 0, (rnd() * 128) | 0, 3, 3);
    }
    c.strokeStyle = 'rgba(0,0,0,0.16)';
    c.beginPath();
    c.moveTo(0, 64);
    c.lineTo(128, 64);
    c.moveTo(64, 0);
    c.lineTo(64, 128);
    c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.1)';
    c.beginPath();
    c.moveTo(12, 20);
    c.lineTo(48, 44);
    c.lineTo(60, 90);
    c.stroke();
    if (W) schneeMalen(c, 128, 128, { basis: '#e3e8ef', deckung: 0.9, samen: 3 });
  }, 19, 12);

  const waterTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#1e4e66';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = 'rgba(180,220,235,0.35)';
    c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const y = 8 + i * 14 + (i % 3) * 4;
      c.beginPath();
      for (let x = 0; x <= 128; x += 8) {
        const wy = y + Math.sin((x + i * 30) * 0.12) * 3;
        if (x === 0) c.moveTo(x, wy);
        else c.lineTo(x, wy);
      }
      c.stroke();
    }
  }, 8, 2);

  const corrTex = K.canvasTex(128, 64, (c) => {
    for (let x = 0; x < 128; x += 8) {
      c.fillStyle = x % 16 === 0 ? '#ffffff' : '#c8c8c8';
      c.fillRect(x, 0, 8, 64);
      c.fillStyle = 'rgba(255,255,255,0.25)';
      c.fillRect(x, 0, 2, 64);
      c.fillStyle = 'rgba(0,0,0,0.2)';
      c.fillRect(x + 6, 0, 2, 64);
    }
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.fillRect(0, 0, 128, 3);
    c.fillRect(0, 61, 128, 3);
    for (let i = 0; i < 7; i++) {
      c.fillStyle = 'rgba(120,70,30,' + (0.1 + rnd() * 0.15) + ')';
      c.beginPath();
      c.arc((rnd() * 124) | 0, (rnd() * 60) | 0, 2 + rnd() * 4, 0, 7);
      c.fill();
    }
  }, 3, 1);

  const chainTex = K.canvasTex(64, 64, (c) => {
    c.clearRect(0, 0, 64, 64);
    c.strokeStyle = 'rgba(60,64,70,0.9)';
    c.lineWidth = 2;
    for (let i = -64; i < 64; i += 16) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 64, 64);
      c.stroke();
      c.beginPath();
      c.moveTo(i + 64, 0);
      c.lineTo(i, 64);
      c.stroke();
    }
    c.fillStyle = '#3c4046';
    c.fillRect(0, 0, 64, 4);
  }, 9, 1);

  const kaiTex = K.canvasTex(128, 32, (c) => {
    c.fillStyle = '#8a8a90';
    c.fillRect(0, 0, 128, 32);
    for (let x = 0; x < 128; x += 16) {
      c.fillStyle = (x / 16) % 2 === 0 ? '#e8c020' : '#22242a';
      c.fillRect(x, 0, 16, 10);
    }
  }, 8, 1);

  const hullTex = K.canvasTex(128, 64, (c) => {
    c.fillStyle = '#7a2530';
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = '#2e3238';
    c.fillRect(0, 0, 128, 18);
    c.fillStyle = 'rgba(0,0,0,0.15)';
    for (let x = 8; x < 128; x += 24) c.fillRect(x, 18, 3, 46);
    c.fillStyle = '#5a1a24';
    c.fillRect(0, 56, 128, 8);
  }, 4, 1);

  K.box(0, -0.05, 5.3, 54.6, 0.1, 31.2, K.mat({ map: concreteTex }));
  K.plane(0, -0.18, -12.6, 54.6, 4.4, K.mat({ map: waterTex }), { rx: -Math.PI / 2 });
  K.box(0, 0.2, -10.55, 54.6, 0.5, 0.35, K.mat({ map: kaiTex }));

  const bollardMat = K.mat('#22242a');
  for (const bx of [-25, -19, -13, -6, 1, 8, 14, 20, 26]) {
    K.cyl(bx, 0.55, -10.32, 0.13, 0.16, 0.5, bollardMat, { solid: true });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), bollardMat);
    cap.position.set(bx, 0.82, -10.32);
    K.group.add(cap);
  }

  const hullMat = K.mat({ map: hullTex });
  const shipWhite = K.mat('#e8e6e0');
  const deckMat = K.mat('#3c4046');
  K.box(-3, 1.0, -12.7, 21, 2.4, 3.4, hullMat, { solid: false });
  const bowA = K.box(9.2, 1.0, -12.05, 3.4, 2.4, 1.75, hullMat, { solid: false, ry: 0.5 });
  const bowB = K.box(9.2, 1.0, -13.35, 3.4, 2.4, 1.75, hullMat, { solid: false, ry: -0.5 });
  K.box(-3, 2.26, -12.7, 21.2, 0.14, 3.5, deckMat, { solid: false });
  const nameTex = K.canvasTex(128, 32, (c) => {
    c.clearRect(0, 0, 128, 32);
    c.fillStyle = '#f0f0ea';
    c.font = 'bold 17px sans-serif';
    c.textAlign = 'center';
    c.fillText('MS PAINTY', 64, 22);
  });
  K.plane(6.2, 1.6, -10.97, 2.6, 0.65, K.mat({ map: nameTex, transparent: true, alphaTest: 0.15 }), { solid: false });

  const shipCols = ['#c73a2a', '#2e7dd2', '#e0a32e', '#3e9e4f', '#37b6c4'];
  let sci = 0;
  for (const [scx, rows] of [[-7.5, 3], [-2.5, 2], [2.5, 3]]) {
    for (let r = 0; r < rows; r++) {
      K.box(scx, 2.9 + r * 1.15, -12.7, 4.4, 1.1, 2.9, K.mat({ map: corrTex, color: shipCols[(sci + r) % 5] }), { solid: false });
    }
    sci += 2;
  }
  K.box(-11.5, 3.4, -12.7, 3.0, 2.2, 3.0, shipWhite, { solid: false });
  K.box(-11.5, 4.85, -12.7, 3.4, 0.75, 3.2, shipWhite, { solid: false });
  K.plane(-9.78, 4.85, -12.7, 3.0, 0.5, K.mat('#1a2026'), { ry: Math.PI / 2, solid: false });
  K.box(-12.3, 5.85, -12.7, 0.8, 1.3, 0.8, K.mat('#c73a2a'));
  K.box(-12.3, 6.55, -12.7, 0.85, 0.25, 0.85, K.mat('#22242a'), { solid: false });
  K.cyl(-10.2, 6.0, -12.7, 0.03, 0.03, 1.6, K.mat('#8a8a90'));
  const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), K.mat({ color: '#ffe9c0', emissive: 0xffd9a0, emissiveIntensity: 1.1 }));
  mastLight.position.set(-10.2, 6.85, -12.7);
  K.group.add(mastLight);

  const craneMat = K.mat('#e0632e');
  K.box(12.5, 2.6, -9.6, 0.55, 5.2, 0.55, craneMat);
  K.box(12.5, 2.6, -5.2, 0.55, 5.2, 0.55, craneMat);
  K.box(12.5, 5.35, -7.4, 0.6, 0.5, 5.4, craneMat, { solid: false });
  K.box(12.5, 5.6, -11.9, 0.6, 0.45, 5.6, craneMat, { solid: false });
  K.box(12.5, 4.6, -6.1, 1.1, 1.0, 1.1, K.mat('#3c4046'), { solid: false });
  K.plane(12.5, 4.6, -6.63, 0.9, 0.6, K.mat('#1a2026'), { ry: Math.PI, solid: false });
  K.cyl(12.5, 3.6, -8.3, 0.025, 0.025, 3.4, K.mat('#22242a'));
  K.box(12.5, 1.9, -8.3, 2.6, 1.1, 1.1, K.mat({ map: corrTex, color: '#8b5fd9' }));

  const chainMat = K.mat({ map: chainTex, transparent: true, alphaTest: 0.15 });
  K.plane(0, 1.1, 20.9, 54.4, 2.2, chainMat, { solid: true });
  K.plane(-27.15, 1.1, 5.2, 31.4, 2.2, chainMat, { ry: Math.PI / 2, solid: true });
  K.plane(27.15, 1.1, 5.2, 31.4, 2.2, chainMat, { ry: Math.PI / 2, solid: true });
  const postMat = K.mat('#3c4046');
  for (let x = -27; x <= 27; x += 4.5) K.cyl(x, 1.1, 20.9, 0.05, 0.05, 2.3, postMat);
  for (let z = -10.5; z <= 20.5; z += 3.85) {
    K.cyl(-27.15, 1.1, z, 0.05, 0.05, 2.3, postMat);
    K.cyl(27.15, 1.1, z, 0.05, 0.05, 2.3, postMat);
  }

  const barrierTex = K.canvasTex(128, 16, (c) => {
    for (let x = 0; x < 128; x += 16) {
      c.fillStyle = (x / 16) % 2 === 0 ? '#c73a2a' : '#f0f0ea';
      c.fillRect(x, 0, 16, 16);
    }
  }, 2, 1);

  const CONTAINERS = [
    [-14.3, -6.5, '#c73a2a', 2],
    [-9.7, -6.5, '#2e7dd2', 1],
    [-5.1, -6.5, '#e0a32e', 2],
    [-12.0, -2.1, '#3e9e4f', 1],
    [-7.4, -2.1, '#37b6c4', 2],
    [-14.3, 2.3, '#8b5fd9', 1],
    [-9.7, 2.3, '#c73a2a', 1],
    [2.2, -6.9, '#3e9e4f', 2],
    [6.8, -6.9, '#2e7dd2', 1],
  ];
  for (const [cx, cz, col, stack] of CONTAINERS) {
    K.box(cx, 0.85, cz, 4.3, 1.7, 1.8, K.mat({ map: corrTex, color: col }), {});
    if (stack === 2) {
      const col2 = CONTAINERS[(rnd() * CONTAINERS.length) | 0][2];
      K.box(cx, 2.55, cz, 4.3, 1.7, 1.8, K.mat({ map: corrTex, color: col2 }), {});
    }
  }

  const wallCorr = K.mat({ map: corrTex, color: '#b8bcc2' });
  K.box(11.5, 1.7, 4.15, 9.4, 3.4, 0.25, wallCorr);
  K.box(11.5, 1.7, 11.85, 9.4, 3.4, 0.25, wallCorr);
  K.box(16.15, 1.7, 8, 0.25, 3.4, 7.95, wallCorr);
  K.box(6.85, 1.7, 10.05, 0.25, 3.4, 3.85, wallCorr);
  K.box(6.85, 2.95, 6.15, 0.25, 0.9, 4.0, wallCorr);
  K.box(11.5, 3.5, 8, 9.6, 0.2, 8.1, K.mat('#8a8e94'));
  const shelfSteel = K.mat('#4a5560');
  const boardMat = K.mat('#8a6a3a');
  for (const sz of [5.95, 9.6]) {
    K.box(14.9, 0.95, sz, 0.6, 1.9, 2.73, shelfSteel).visible = false;
    K.box(14.9, 0.95, sz - 1.32, 0.6, 1.9, 0.09, shelfSteel);
    K.box(14.9, 0.95, sz + 1.32, 0.6, 1.9, 0.09, shelfSteel);
    for (const by of [0.34, 0.98, 1.62]) {
      K.box(14.9, by, sz, 0.6, 0.06, 2.6, boardMat, { solid: false });
    }
    K.box(14.9, 0.56, sz - 0.7, 0.48, 0.42, 0.5, K.mat('#a97b4a'), { solid: false });
    K.box(14.9, 0.53, sz + 0.35, 0.44, 0.36, 0.72, K.mat('#8a6a3a'), { solid: false });
    K.box(14.9, 1.2, sz + 0.6, 0.46, 0.4, 0.48, K.mat('#2e7dd2'), { solid: false });
    const sack = K.cyl(14.9, 1.14, sz - 0.6, 0.16, 0.16, 0.7, K.mat('#d9c9a8'));
    sack.rotation.x = Math.PI / 2;
    K.box(14.9, 1.78, sz, 0.42, 0.26, 0.6, K.mat('#c9a87a'), { solid: false });
  }
  for (const [kbx, kby, kbz, kbr] of [[13.9, 0.36, 11.55, 0], [13.2, 0.36, 11.55, 0], [13.55, 1.02, 11.55, 0]]) {
    K.box(kbx, kby, kbz, 0.72, 0.7, 0.72, K.mat('#a97b4a'), { ry: kbr });
    K.box(kbx, kby + 0.39, kbz, 0.74, 0.08, 0.74, K.mat('#c9a87a'), { ry: kbr, solid: false });
  }
  for (const [sgx, sgy, sgz] of [[8.2, 0.2, 4.9], [8.9, 0.2, 5.15], [8.55, 0.58, 5.0]]) {
    const sack2 = K.cyl(sgx, sgy, sgz, 0.21, 0.21, 0.85, K.mat('#d9c9a8'));
    sack2.rotation.z = Math.PI / 2;
    sack2.rotation.y = 0.35;
  }
  K.box(8.55, 0.4, 5.05, 1.7, 0.8, 0.85, K.mat('#d9c9a8')).visible = false;
  K.cyl(8.4, 0.5, 6.6, 0.36, 0.36, 1.0, K.mat('#2e7dd2'), { solid: true });
  K.cyl(9.4, 0.5, 6.3, 0.36, 0.36, 1.0, K.mat('#e0a32e'), { solid: true });
  K.box(12.5, 0.1, 7.6, 1.6, 0.2, 1.2, K.mat('#8a5a2e'));
  K.box(12.5, 0.55, 7.6, 1.3, 0.7, 1.0, K.mat('#8a6a3a'));

  K.box(-13.8, 1.15, 10.6, 4.0, 2.3, 2.0, K.mat({ map: corrTex, color: '#eef0f2' }));
  K.plane(-12.6, 1.0, 9.57, 0.9, 1.9, K.mat('#3c4046'));
  K.plane(-14.8, 1.3, 9.57, 1.3, 0.9, K.mat('#63d0e8'));
  const officeTex = K.canvasTex(96, 24, (c) => {
    c.fillStyle = '#22242a';
    c.fillRect(0, 0, 96, 24);
    c.fillStyle = '#e8c020';
    c.font = 'bold 14px sans-serif';
    c.textAlign = 'center';
    c.fillText('OFFICE', 48, 17);
  });
  K.plane(-13.8, 2.05, 9.57, 1.8, 0.45, K.mat({ map: officeTex }), { ry: Math.PI });

  const fa = 0.6;
  const fc = Math.cos(fa);
  const fsn = Math.sin(fa);
  const fp = (ox, oz) => [1.8 + ox * fc + oz * fsn, 6.2 - ox * fsn + oz * fc];
  const forkMat = K.mat('#d97b29');
  const darkFm = K.mat('#22242a');
  const steelFm = K.mat('#8a8e94');
  K.box(1.8, 0.44, 6.2, 1.05, 0.52, 1.7, forkMat, { ry: fa });
  const [cwx, cwz] = fp(0, 0.95);
  K.box(cwx, 0.58, cwz, 0.95, 0.62, 0.5, forkMat, { ry: fa });
  const [stx, stz] = fp(0, 0.3);
  K.box(stx, 0.86, stz, 0.5, 0.32, 0.45, darkFm, { ry: fa, solid: false });
  for (const [pox, poz] of [[-0.44, -0.55], [0.44, -0.55], [-0.44, 0.62], [0.44, 0.62]]) {
    const [ppx, ppz] = fp(pox, poz);
    K.box(ppx, 1.28, ppz, 0.07, 1.25, 0.07, darkFm, { ry: fa, solid: false });
  }
  const [rfx, rfz] = fp(0, 0.03);
  K.box(rfx, 1.93, rfz, 1.02, 0.08, 1.35, darkFm, { ry: fa, solid: false });
  for (const mox of [-0.3, 0.3]) {
    const [mmx, mmz] = fp(mox, -0.88);
    K.box(mmx, 0.95, mmz, 0.09, 1.9, 0.09, K.mat('#5a626a'), { ry: fa });
  }
  const [cbx, cbz] = fp(0, -0.88);
  K.box(cbx, 1.62, cbz, 0.66, 0.09, 0.08, K.mat('#5a626a'), { ry: fa, solid: false });
  for (const gox of [-0.24, 0.24]) {
    const [zfx, zfz] = fp(gox, -1.6);
    K.box(zfx, 0.06, zfz, 0.13, 0.06, 1.05, steelFm, { ry: fa });
    const [vfx, vfz] = fp(gox, -1.1);
    K.box(vfx, 0.3, vfz, 0.13, 0.55, 0.06, steelFm, { ry: fa, solid: false });
  }
  for (const [wox, woz, wr] of [[-0.56, -0.55, 0.26], [0.56, -0.55, 0.26], [-0.5, 0.72, 0.2], [0.5, 0.72, 0.2]]) {
    const [wwx, wwz] = fp(wox, woz);
    const tire2 = K.cyl(wwx, wr, wwz, wr, wr, 0.17, darkFm);
    tire2.rotation.y = fa;
    tire2.rotation.z = Math.PI / 2;
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), K.mat({ color: '#f0a03a', emissive: 0xf0a03a, emissiveIntensity: 1.0 }));
  const [bcx, bcz] = fp(0, 0.03);
  beacon.position.set(bcx, 2.03, bcz);
  K.group.add(beacon);

  const spoolWood = K.mat('#a97b4a');
  const spoolDark = K.mat('#7a5230');
  K.cyl(-3.5, 0.07, 9.8, 0.78, 0.78, 0.14, spoolWood, { solid: true, seg: 16 });
  K.cyl(-3.5, 0.4, 9.8, 0.32, 0.32, 0.52, spoolDark, { solid: true, seg: 12 });
  K.cyl(-3.5, 0.73, 9.8, 0.78, 0.78, 0.14, spoolWood, { solid: true, seg: 16 });


  for (const [bx, bz, col] of [[5.6, 1.8, '#e0a32e'], [6.5, 2.25, '#2e7dd2'], [5.95, 0.8, '#c73a2a'], [-16.0, -8.9, '#3e9e4f']]) {
    K.cyl(bx, 0.5, bz, 0.36, 0.36, 1.0, K.mat(col), { solid: true });
  }
  const spilled = K.cyl(-14.85, 0.36, -9.4, 0.36, 0.36, 1.0, K.mat('#e0a32e'), { solid: true });
  spilled.rotation.z = Math.PI / 2;

  for (const [cx3, cz3] of [[-1.5, 2.8], [0.2, -2.4]]) {
    K.cyl(cx3, 0.22, cz3, 0.04, 0.2, 0.44, K.mat('#e0632e'), { seg: 8, solid: true });
    K.cyl(cx3, 0.36, cz3, 0.035, 0.05, 0.1, K.mat('#f0ead8'));
  }

  for (const [mx, mz] of [[16.4, -9.5], [-16.4, 4.5]]) {
    K.cyl(mx, 2.2, mz, 0.09, 0.12, 4.4, K.mat('#3c4046'), { solid: true });
    K.box(mx - (mx > 0 ? 0.45 : -0.45), 4.35, mz, 0.9, 0.1, 0.1, K.mat('#3c4046'), { solid: false });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), K.mat({ color: '#fff2cc', emissive: 0xfff2cc, emissiveIntensity: 0.9 }));
    lamp.position.set(mx - (mx > 0 ? 0.85 : -0.85), 4.28, mz);
    K.group.add(lamp);
  }

  const lineMat = K.mat('#e8c020');
  K.plane(-9.7, 0.014, -4.3, 14, 0.14, lineMat, { rx: -Math.PI / 2 });
  K.plane(-9.7, 0.014, 0.1, 14, 0.14, lineMat, { rx: -Math.PI / 2 });
  K.plane(0, 0.014, 10.3, 0.14, 5, lineMat, { rx: -Math.PI / 2 });
  for (const [zx0, zz0, zw, zd] of [[-2.6, -8.4, 0.14, 3.6], [3.2, -8.4, 0.14, 3.6], [0.3, -6.55, 5.6, 0.14], [0.3, -10.15, 5.6, 0.14]]) {
    K.plane(zx0, 0.014, zz0, zw, zd, lineMat, { rx: -Math.PI / 2 });
  }
  const drainTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#4a4e54';
    c.beginPath();
    c.arc(32, 32, 30, 0, 7);
    c.fill();
    c.strokeStyle = '#2e3238';
    c.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(12, 16 + i * 8);
      c.lineTo(52, 16 + i * 8);
      c.stroke();
    }
  });
  K.plane(-4.5, 0.013, 4.5, 0.9, 0.9, K.mat({ map: drainTex, transparent: true, alphaTest: 0.4 }), { rx: -Math.PI / 2 });
  K.plane(4.8, 0.013, 9.8, 0.9, 0.9, K.mat({ map: drainTex, transparent: true, alphaTest: 0.4 }), { rx: -Math.PI / 2 });

  const verschmelzen = (teile) => {
    const pos = [], nor = [], uv = [], idx = [];
    let basis = 0;
    for (const g of teile) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u.getX(i), u.getY(i)); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + basis);
      else for (let i = 0; i < p.count; i++) idx.push(i + basis);
      basis += p.count;
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  };
  const addM = (geo, mat, solid) => { const m = new THREE.Mesh(geo, mat); K.group.add(m); if (solid) K.collisionMeshes.push(m); return m; };
  const tugHull = K.mat({ map: hullTex, color: '#6aa0d8' });
  K.box(22.5, 0.9, -12.6, 6.4, 2.0, 3.0, tugHull, { solid: false });
  K.box(26.0, 0.9, -12.1, 1.8, 2.0, 1.5, tugHull, { solid: false, ry: 0.55 });
  K.box(26.0, 0.9, -13.1, 1.8, 2.0, 1.5, tugHull, { solid: false, ry: -0.55 });
  K.box(22.5, 1.96, -12.6, 6.5, 0.12, 3.1, deckMat, { solid: false });
  K.box(21.2, 2.9, -12.6, 2.4, 1.8, 2.2, shipWhite);
  K.plane(22.42, 3.0, -12.6, 2.0, 0.6, K.mat('#1a2026'), { ry: Math.PI / 2, solid: false });
  K.box(19.6, 2.9, -12.6, 0.7, 1.7, 0.7, K.mat('#c73a2a'));
  K.box(19.6, 3.8, -12.6, 0.75, 0.2, 0.75, K.mat('#22242a'));
  const reifen = [];
  for (const rx of [20.2, 21.6, 23.0, 24.4]) reifen.push(new THREE.TorusGeometry(0.32, 0.12, 8, 14).translate(rx, 1.0, -11.05));
  addM(verschmelzen(reifen), K.mat('#22242a'), false);
  const tugTex = K.canvasTex(128, 32, (c) => { c.clearRect(0, 0, 128, 32); c.fillStyle = '#f0f0ea'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('TUG 7', 64, 23); });
  K.plane(23.4, 1.5, -11.08, 2.2, 0.55, K.mat({ map: tugTex, transparent: true, alphaTest: 0.15 }), { solid: false });
  const tankMat = K.mat('#e8e6e0');
  const bandMat = K.mat('#c73a2a');
  for (const tx of [19.6, 22.6]) {
    K.cyl(tx, 1.7, -6.3, 1.25, 1.25, 3.4, tankMat, { solid: true, seg: 20 }).userData.kletterfrei = true;
    K.cyl(tx, 2.2, -6.3, 1.27, 1.27, 0.5, bandMat, { solid: false, seg: 20 });
    K.cyl(tx, 3.55, -6.3, 1.28, 1.28, 0.3, K.mat('#8a8e94'), { solid: false, seg: 20 });
    K.cyl(tx, 0.25, -6.3, 1.35, 1.35, 0.5, K.mat('#8a8a90'), { solid: true, seg: 20 }).userData.kletterfrei = true;
  }
  K.box(21.1, 3.65, -6.3, 4.6, 0.12, 1.2, K.mat('#8a8e94'), { solid: false });
  K.cyl(21.1, 1.3, -4.7, 0.05, 0.05, 2.6, K.mat('#3c4046'), { solid: false });
  K.box(24.9, 0.75, -3.6, 0.7, 1.5, 0.5, K.mat('#c73a2a'));
  K.plane(24.9, 1.05, -3.34, 0.5, 0.5, K.mat('#22242a'), { solid: false });
  K.cyl(24.9, 1.55, -3.6, 0.03, 0.03, 0.05, K.mat('#22242a'), { solid: false });
  const dieselTex = K.canvasTex(96, 24, (c) => { c.fillStyle = '#22242a'; c.fillRect(0, 0, 96, 24); c.fillStyle = '#e8c020'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('DIESEL', 48, 17); });
  K.plane(21.1, 3.95, -5.68, 2.2, 0.5, K.mat({ map: dieselTex }), { solid: false });
  const cabMat = K.mat({ color: '#2e7dd2', roughness: 0.45, metalness: 0.1 });
  const glasMat = K.mat({ color: '#a9d8f5', roughness: 0.1, metalness: 0.2 });
  const chromMat = K.mat({ color: '#e8e8ec', metalness: 0.7, roughness: 0.25 });
  K.box(23.4, 0.25, 3.15, 2.4, 0.5, 3.9, K.mat('#22242a'));
  K.box(23.4, 1.55, 3.6, 2.4, 2.1, 2.2, cabMat);
  K.box(23.4, 2.85, 4.0, 2.4, 0.5, 1.3, cabMat);
  K.box(23.4, 1.05, 1.9, 2.3, 1.1, 1.4, cabMat);
  K.box(23.4, 1.62, 1.9, 2.32, 0.06, 1.42, K.mat('#1f5fa8'), { solid: false });
  K.box(23.4, 2.05, 2.48, 2.2, 0.85, 0.05, glasMat, { solid: false });
  K.plane(22.19, 2.05, 3.3, 0.9, 0.7, glasMat, { ry: -Math.PI / 2, solid: false });
  K.plane(24.61, 2.05, 3.3, 0.9, 0.7, glasMat, { ry: Math.PI / 2, solid: false });
  K.box(22.2, 1.2, 3.9, 0.04, 1.4, 1.2, K.mat('#1f5fa8'), { solid: false });
  K.box(24.6, 1.2, 3.9, 0.04, 1.4, 1.2, K.mat('#1f5fa8'), { solid: false });
  K.box(23.4, 1.05, 1.18, 1.6, 0.7, 0.06, K.mat('#2e3238'), { solid: false });
  K.box(23.4, 0.55, 1.12, 2.4, 0.25, 0.2, chromMat, { solid: false });
  for (const dx of [-0.85, 0.85]) {
    const sch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), K.mat({ color: '#fff6d0', emissive: 0xffe9a0, emissiveIntensity: 1.2 }));
    sch.position.set(23.4 + dx, 0.95, 1.16);
    K.group.add(sch);
    K.box(23.4 + dx * 1.55, 2.1, 2.55, 0.08, 0.4, 0.22, K.mat('#22242a'), { solid: false });
    K.box(23.4 + dx * 1.55, 2.1, 2.7, 0.3, 0.04, 0.04, K.mat('#22242a'), { solid: false });
  }
  K.cyl(24.75, 2.3, 4.55, 0.07, 0.07, 2.2, chromMat, { solid: false });
  for (const dx of [-0.6, 0, 0.6]) {
    const dl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), K.mat({ color: '#ffb347', emissive: 0xff9a2a, emissiveIntensity: 1.0 }));
    dl.position.set(23.4 + dx, 2.65, 2.55);
    K.group.add(dl);
  }
  K.box(22.15, 0.55, 3.9, 0.3, 0.06, 0.6, K.mat('#8a8e94'), { solid: false });
  K.box(24.65, 0.55, 3.9, 0.3, 0.06, 0.6, K.mat('#8a8e94'), { solid: false });
  K.cyl(23.4, 0.45, 5.4, 0.35, 0.35, 1.4, K.mat('#8a8e94'), { solid: false }).rotation.z = Math.PI / 2;
  K.box(23.4, 0.55, 8.2, 2.5, 0.35, 8.4, K.mat('#3c4046'));
  K.box(23.4, 0.2, 8.2, 2.5, 0.4, 8.4, K.mat('#3c4046')).visible = false;
  K.box(23.4, 0.25, 12.35, 2.4, 0.25, 0.14, K.mat('#22242a'), { solid: false });
  K.box(23.4, 1.75, 8.2, 2.45, 2.0, 7.4, K.mat({ map: corrTex, color: '#37b6c4' }));
  K.box(23.4, 0.6, 12.35, 2.5, 0.16, 0.16, K.mat('#c73a2a'), { solid: false });
  const lkwRaeder = [];
  for (const [rx, rz] of [[22.25, 2.1], [24.55, 2.1], [22.25, 4.6], [24.55, 4.6], [22.2, 9.0], [24.6, 9.0], [22.2, 10.6], [24.6, 10.6]]) lkwRaeder.push(new THREE.CylinderGeometry(0.5, 0.5, 0.45, 14).rotateZ(Math.PI / 2).translate(rx, 0.5, rz));
  for (const [rx, rz] of [[22.05, 2.1], [24.75, 2.1], [22.05, 4.6], [24.75, 4.6]]) lkwRaeder.push(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10).rotateZ(Math.PI / 2).translate(rx, 0.5, rz));
  addM(verschmelzen(lkwRaeder), K.mat('#22242a'), true);
  const palMat = K.mat('#a97b4a');
  for (const [px, pz, n, ry] of [[19.2, 9.5, 5, 0], [19.2, 12.0, 3, 0.3], [19.0, 6.6, 8, -0.2]]) {
    for (let i = 0; i < n; i++) K.box(px, 0.08 + i * 0.16, pz, 1.2, 0.14, 1.0, palMat, { ry, solid: false });
    K.box(px, n * 0.08, pz, 1.2, n * 0.16, 1.0, palMat, { ry }).visible = false;
  }
  K.box(25.4, 1.15, 17.6, 2.6, 2.3, 2.2, K.mat({ map: corrTex, color: '#eef0f2' }));
  K.plane(25.4, 1.0, 16.48, 0.8, 1.9, K.mat('#3c4046'), { solid: false });
  K.plane(24.5, 1.4, 16.48, 0.7, 0.8, K.mat('#63d0e8'), { solid: false });
  const zollTex = K.canvasTex(96, 24, (c) => { c.fillStyle = '#22242a'; c.fillRect(0, 0, 96, 24); c.fillStyle = '#e8c020'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.fillText('CUSTOMS', 48, 17); });
  K.plane(25.4, 2.05, 16.48, 1.6, 0.42, K.mat({ map: zollTex }), { ry: Math.PI, solid: false });
  const bootHull = K.mat({ map: hullTex, color: '#e8e6e0' });
  for (const [bx, bz] of [[-24.5, -5.4], [-20.5, -5.4], [-24.5, -2.6], [-20.5, -2.6]]) K.box(bx, 0.35, bz, 0.8, 0.7, 0.8, K.mat('#8a6a3a'));
  const rumpfForm = (s) => { const f = new THREE.Shape(); f.moveTo(-3.0 * s, -1.3 * s); f.lineTo(2.0 * s, -1.3 * s); f.lineTo(3.4 * s, 0); f.lineTo(2.0 * s, 1.3 * s); f.lineTo(-3.0 * s, 1.3 * s); f.closePath(); return f; };
  const rumpfTeil = (s, y0, h, mat, solid) => { const g = new THREE.ExtrudeGeometry(rumpfForm(s), { depth: h, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.rotateY(Math.PI); g.translate(-22.5, y0 + h, -4); return addM(g, mat, solid); };
  rumpfTeil(1.0, 0.75, 1.75, K.mat('#7a2530'), true);
  rumpfTeil(1.03, 2.45, 0.42, K.mat('#2e3238'), true);
  rumpfTeil(0.97, 2.87, 0.1, deckMat, true);
  K.box(-22.5, 0.38, -4, 6.0, 0.76, 2.4, K.mat('#22242a')).visible = false;
  K.box(-22.5, 0.78, -4, 5.4, 0.1, 0.5, K.mat('#22242a'), { solid: false });
  K.box(-21.4, 3.6, -4, 1.8, 1.3, 1.6, shipWhite);
  K.plane(-20.49, 3.7, -4, 1.4, 0.5, K.mat('#1a2026'), { ry: Math.PI / 2, solid: false });
  K.box(-23.6, 3.4, -4, 0.5, 0.9, 0.5, K.mat('#c73a2a'));
  const werkstattWand = K.mat({ map: corrTex, color: '#8a8e94' });
  K.box(-22.5, 1.7, 5.0, 8.4, 3.4, 0.25, werkstattWand);
  K.box(-26.6, 1.7, 8.5, 0.25, 3.4, 7.2, werkstattWand);
  K.box(-18.4, 1.7, 10.2, 0.25, 3.4, 3.8, werkstattWand);
  K.box(-18.4, 2.95, 6.65, 0.25, 0.9, 3.3, werkstattWand);
  K.box(-22.5, 3.5, 8.5, 8.6, 0.2, 7.4, K.mat('#6a6e74'));
  K.box(-22.5, 1.7, 12.0, 8.4, 3.4, 0.25, werkstattWand);
  const werkTex = K.canvasTex(96, 24, (c) => { c.fillStyle = '#22242a'; c.fillRect(0, 0, 96, 24); c.fillStyle = '#e8c020'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillText('WORKSHOP', 48, 17); });
  K.plane(-22.5, 2.6, 4.86, 2.4, 0.5, K.mat({ map: werkTex }), { ry: Math.PI, solid: false });
  K.box(-25.0, 0.45, 7.5, 2.2, 0.9, 0.9, K.mat('#8a6a3a'));
  K.box(-25.0, 0.93, 7.5, 2.3, 0.08, 1.0, K.mat('#5a626a'), { solid: false });
  K.box(-25.4, 1.08, 7.3, 0.4, 0.22, 0.3, K.mat('#c73a2a'), { solid: false });
  K.box(-24.7, 1.06, 7.7, 0.5, 0.18, 0.2, K.mat('#e0a32e'), { solid: false });
  K.box(-25.9, 0.8, 11.7, 1.2, 1.6, 0.4, K.mat('#c73a2a'));
  K.box(-24.65, 0.6, 11.0, 1.4, 1.2, 1.0, K.mat('#e0632e'));
  K.box(-24.65, 1.28, 11.0, 1.45, 0.16, 1.05, K.mat('#22242a'), { solid: false });
  K.cyl(-20.2, 0.7, 10.8, 0.6, 0.6, 0.35, K.mat('#8a6a3a'), { solid: true, seg: 14 });
  K.cyl(-20.2, 0.35, 10.8, 0.6, 0.6, 0.35, K.mat('#a97b4a'), { solid: true, seg: 14 });
  for (const [dx, dz, col] of [[-21.5, 7.3, '#3e9e4f'], [-20.5, 7.4, '#2e7dd2'], [-21.0, 6.35, '#e0a32e']]) K.cyl(dx, 0.5, dz, 0.36, 0.36, 1.0, K.mat(col), { solid: true });
  const anker = new THREE.Mesh(verschmelzen([new THREE.TorusGeometry(0.7, 0.14, 8, 18).translate(0, 0.9, 0), new THREE.BoxGeometry(0.22, 1.9, 0.22).translate(0, 1.6, 0), new THREE.BoxGeometry(1.4, 0.2, 0.22).translate(0, 2.4, 0)]), K.mat('#3c4046'));
  anker.position.set(-25.8, 0, -8.6);
  anker.rotation.y = 0.5;
  K.group.add(anker);
  K.collisionMeshes.push(anker);
  const seile = [];
  for (let i = 0; i < 3; i++) seile.push(new THREE.TorusGeometry(0.55, 0.16, 8, 20).rotateX(Math.PI / 2).translate(-19.5, 0.18 + i * 0.32, -8.3));
  addM(verschmelzen(seile), K.mat('#c9a87a'), true);
  for (const [cx, cz, col, st] of [[-24.6, 15.6, '#8b5fd9', 2], [-19.6, 15.6, '#e0a32e', 1], [-22.1, 18.8, '#3e9e4f', 1]]) {
    K.box(cx, 0.85, cz, 4.3, 1.7, 1.8, K.mat({ map: corrTex, color: col }), {});
    if (st === 2) K.box(cx, 2.55, cz, 4.3, 1.7, 1.8, K.mat({ map: corrTex, color: '#2e7dd2' }), {});
  }
  const schienen = [];
  for (const sz of [16.5, 17.9]) schienen.push(new THREE.BoxGeometry(34, 0.12, 0.12).translate(-2, 0.06, sz));
  for (let x = -18.5; x <= 14.5; x += 0.9) schienen.push(new THREE.BoxGeometry(0.28, 0.06, 2.2).translate(x, 0.03, 17.2));
  addM(verschmelzen(schienen), K.mat('#4a4e54'), false);
  K.box(-8, 1.6, 17.2, 8.0, 2.4, 2.5, K.mat({ map: corrTex, color: '#7a2530' }));
  K.box(-8, 0.35, 17.2, 8.0, 0.25, 2.2, K.mat('#22242a'));
  K.box(-8, 0.2, 17.2, 8.0, 0.4, 2.5, K.mat('#22242a')).visible = false;
  K.box(-8, 2.85, 17.2, 8.0, 0.1, 2.5, K.mat('#3c4046'));
  const wagenTex = K.canvasTex(128, 32, (c) => { c.clearRect(0, 0, 128, 32); c.fillStyle = '#f0f0ea'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.fillText('PTH CARGO', 64, 22); });
  K.plane(-8, 1.9, 15.92, 3.4, 0.7, K.mat({ map: wagenTex, transparent: true, alphaTest: 0.15 }), { ry: Math.PI, solid: false });
  const wagenRaeder = [];
  for (const [rx, rz] of [[-11, 16.5], [-5, 16.5], [-11, 17.9], [-5, 17.9], [4, 16.5], [10, 16.5], [4, 17.9], [10, 17.9]]) wagenRaeder.push(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 12).rotateZ(Math.PI / 2).translate(rx, 0.42, rz));
  addM(verschmelzen(wagenRaeder), K.mat('#22242a'), true);
  K.box(7, 0.9, 17.2, 8.0, 1.2, 2.5, K.mat({ map: corrTex, color: '#3c4046' }));
  K.box(7, 0.35, 17.2, 8.0, 0.25, 2.2, K.mat('#22242a'));
  K.box(7, 0.15, 17.2, 8.0, 0.3, 2.5, K.mat('#22242a')).visible = false;
  const kies = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.9, 12), K.mat('#8a8a90'));
  kies.position.set(7, 1.95, 17.2);
  K.group.add(kies);
  K.collisionMeshes.push(kies);
  K.box(16.8, 1.15, 14.0, 1.1, 2.3, 1.1, K.mat('#2e7dd2'));
  K.box(16.8, 2.35, 14.0, 1.2, 0.1, 1.2, K.mat('#e8e6e0'), { solid: false });
  K.box(2.5, 0.45, 15.2, 1.8, 0.1, 0.5, K.mat('#8a6a3a'));
  K.box(2.5, 0.22, 15.2, 1.6, 0.34, 0.1, K.mat('#3c4046'), { solid: false });
  for (const lx of [-9.7, 21.0, -22.5]) K.plane(lx, 0.014, 14.2, 0.14, 1.6, lineMat, { rx: -Math.PI / 2 });
  const moeweWeiss = K.mat('#f4f4f0');
  const moeweGrau = K.mat('#9a9ea4');
  const moewe = (x, y, z, ry) => {
    const koerper = [new THREE.SphereGeometry(0.11, 10, 8).scale(1.5, 0.9, 1).translate(0, 0.1, 0), new THREE.SphereGeometry(0.07, 8, 6).translate(0.15, 0.2, 0), new THREE.BoxGeometry(0.05, 0.02, 0.06).translate(-0.19, 0.12, 0)];
    const g = addM(verschmelzen(koerper), moeweWeiss, false);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    const fluegel = [new THREE.BoxGeometry(0.22, 0.02, 0.12).translate(-0.04, 0.16, 0.09), new THREE.BoxGeometry(0.22, 0.02, 0.12).translate(-0.04, 0.16, -0.09), new THREE.BoxGeometry(0.1, 0.02, 0.06).translate(-0.2, 0.15, 0)];
    const f = addM(verschmelzen(fluegel), moeweGrau, false);
    f.position.set(x, y, z);
    f.rotation.y = ry;
    const schnabel = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 6).rotateZ(-Math.PI / 2), K.mat('#f0a03a'));
    schnabel.position.set(x + Math.cos(ry) * 0.24, y + 0.2, z - Math.sin(ry) * 0.24);
    schnabel.rotation.y = ry;
    K.group.add(schnabel);
  };
  moewe(-19, 0.97, -10.32, 0.4);
  moewe(8, 0.97, -10.32, -2.6);
  moewe(26, 0.97, -10.32, 1.2);
  moewe(-17, 3.72, -11.5, 2.2);
  moewe(-3.2, 2.35, 5.6, 0.8);
  moewe(11.5, 3.62, 8.0, -0.9);
  const pfuetzen = [];
  for (const [px, pz, sx, sz] of [[-4, -3.2, 1.6, 1.0], [6.5, 10.2, 1.2, 0.8], [-20.5, 2.2, 1.9, 1.3], [18.5, -1.5, 1.4, 0.9], [2, 14.2, 2.2, 1.1], [-13, 18.6, 1.3, 0.9], [23, 15.5, 1.5, 1.0]]) pfuetzen.push(new THREE.CircleGeometry(1, 20).scale(sx, sz, 1).rotateX(-Math.PI / 2).translate(px, 0.012, pz));
  addM(verschmelzen(pfuetzen), K.mat(W ? { color: '#bcd3e2', transparent: true, opacity: 0.75, roughness: 0.08, metalness: 0.25 } : { color: '#4a6272', transparent: true, opacity: 0.38, roughness: 0.15, metalness: 0.2 }), false);
  const bandPfosten = [];
  for (const [bx, bz] of [[-26.6, -6.9], [-22.5, -6.9], [-18.4, -6.9], [-18.4, -1.1], [-22.5, -1.1], [-26.6, -1.1]]) bandPfosten.push(new THREE.CylinderGeometry(0.03, 0.04, 0.95, 6).translate(bx, 0.48, bz));
  addM(verschmelzen(bandPfosten), K.mat('#e0632e'), false);
  const band = [];
  band.push(new THREE.BoxGeometry(8.2, 0.12, 0.03).translate(-22.5, 0.86, -6.9));
  band.push(new THREE.BoxGeometry(8.2, 0.12, 0.03).translate(-22.5, 0.86, -1.1));
  band.push(new THREE.BoxGeometry(0.03, 0.12, 5.8).translate(-18.4, 0.86, -4.0));
  addM(verschmelzen(band), K.mat({ map: barrierTex }), false);
  const kreide = K.mat({ color: '#f4f4f0', transparent: true, opacity: 0.8 });
  for (const kz of [5.0, 7.6, 10.2]) K.plane(20.4, 0.015, kz, 2.4, 0.1, kreide, { rx: -Math.PI / 2 });
  K.plane(19.2, 0.015, 7.6, 0.1, 5.3, kreide, { rx: -Math.PI / 2 });
  const stoppTex = K.canvasTex(128, 32, (c) => { c.clearRect(0, 0, 128, 32); c.fillStyle = '#f4f4f0'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText('STOP', 64, 26); });
  K.plane(22.4, 0.016, 14.2, 2.0, 0.5, K.mat({ map: stoppTex, transparent: true, alphaTest: 0.2 }), { rx: -Math.PI / 2 });
  K.plane(22.4, 0.015, 13.6, 2.6, 0.12, kreide, { rx: -Math.PI / 2 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 8, 18), K.mat('#e0632e'));
  ring.position.set(-27.05, 1.35, -4);
  ring.rotation.y = Math.PI / 2;
  K.group.add(ring);
  const winterS = W ? hafenWinter(K, { container: CONTAINERS, moewe, fp, fa }) : null;

  const level = K.finish({
    name: 'HARBOR',
    farbenBuendeln: true,
    bg: W ? 0xb9c8d6 : 0x9fc8e8,
    thumb: { pos: [3.5, 3.0, 8.5], look: [-7, 1.0, -9] },
    colors: ['#c9c6bf', '#c73a2a', '#2e7dd2', '#e0a32e', '#3e9e4f', '#37b6c4', '#3c4046'],
    playArea: { x0: -26.8, x1: 26.8, z0: -10.0, z1: 20.5 },
    spawnPoints: [
      [-15.5, -8.1, 0], [-4, -9, 0], [10, -9, 0], [15, -2, 0],
      [12, 1.5, 0], [11.5, 8, 0], [4, 11, 0], [-4, 11.5, 0],
      [-10, 8, 0], [-16, 0, 0], [-11.5, -4.3, 0], [0, 0.5, 0],
      [4.5, -4, 0], [-6, 4.5, 0],
      [21, -9, 0], [25.5, 5, 0], [19, 13, 0], [-23, -8.5, 0], [-21, 8, 0], [-24, 13, 0],
      [-14, 15, 0], [0, 15.5, 0], [12, 19.5, 0], [24, 19.5, 0],
    ],
    patrol: [
      [0, 11.5], [-8, 10], [-13.5, 7.8], [-16, 1], [-11.9, -4.3], [-11.9, 0.1],
      [-7, -4.3], [-15.2, -8.0], [-7, -8.8], [0.3, -8.4], [4.5, -4], [10, -8.8],
      [12.5, -3], [12.5, 1.5], [8.5, 8], [12.5, 9.4], [8.5, 8], [5, 5],
      [0, 2], [-4, 6.5],
      [20, -9], [25, -8.5], [25.5, 0], [20.5, 4], [20.4, 13.6], [24, 14.5], [19, 18.5],
      [-21.6, -7.2], [-19, -1], [-24, 0.5], [-20, 8.5], [-24.5, 12], [-19, 18.5],
      [-2, 15], [5, 15], [12, 19.6], [22, 19.6], [-25.6, 19.0], [-25.0, 17.1], [-18.6, 17.1], [-11, 15], [14.5, 15],
    ],
    seekerSpawn: [0, 12, 0],
    hideSpots: [
      { x: -14.3, z: -5.1, ry: 0, colors: ['#c73a2a'], q: 0.82 },
      { x: -7.4, z: -0.7, ry: 0, colors: ['#37b6c4'], q: 0.8 },
      { x: -9.7, z: 3.7, ry: 0, colors: ['#c73a2a'], q: 0.78 },
      { x: 2.2, z: -5.5, ry: 0, colors: ['#3e9e4f'], q: 0.8 },
      { x: -5.1, z: -7.9, ry: Math.PI, colors: ['#e0a32e'], q: 0.78 },
      { x: -9.7, z: -5.1, ry: 0, colors: ['#2e7dd2'], q: 0.72 },
      { x: 6.8, z: -5.5, ry: 0, colors: ['#2e7dd2'], q: 0.72 },
      { x: -12.0, z: -0.7, ry: 0, colors: ['#3e9e4f'], q: 0.7 },
      { x: 14.8, z: 7.75, ry: Math.PI, colors: ['#6b4522', '#a97b4a'], q: 0.8 },
      { x: 9.2, z: 9.3, ry: Math.PI, colors: ['#d97b29'], q: 0.75 },
      { x: 15.6, z: 5.2, ry: -Math.PI / 2, colors: ['#b8bcc2'], q: 0.7 },
      { x: -13.8, z: 11.9, ry: Math.PI, colors: ['#eef0f2'], q: 0.72 },
      { x: -3.5, z: 9.0, ry: 0, colors: ['#a97b4a'], q: 0.7 },
      { x: 2.6, z: 6.9, ry: Math.PI, colors: ['#d97b29'], q: 0.68 },
      { x: 12.2, z: -8.9, ry: Math.PI / 2, colors: ['#e0632e'], q: 0.7 },
      { x: 0.3, z: -8.4, ry: Math.PI / 2, floor: 1, colors: ['#c9c6bf'], q: 0.72 },
      { x: -9.7, z: -2.1, ry: 0, floor: 1, colors: ['#c9c6bf'], q: 0.65 },
      { x: -15.9, z: -9.9, ry: 0, colors: ['#3e9e4f'], q: 0.62 },
      { x: 19.6, z: -4.6, ry: 0, colors: ['#e8e6e0', '#c73a2a'], q: 0.76 },
      { x: 24.9, z: 6.9, ry: -Math.PI / 2, colors: ['#37b6c4'], q: 0.8 },
      { x: 19.2, z: 8.2, ry: Math.PI, colors: ['#a97b4a'], q: 0.68 },
      { x: 25.4, z: 15.1, ry: Math.PI, colors: ['#eef0f2'], q: 0.72 },
      { x: -22.5, z: -1.2, ry: Math.PI, colors: ['#c73a2a'], q: 0.74 },
      { x: -22.5, z: 6.4, ry: 0, colors: ['#8a8e94'], q: 0.7 },
      { x: -24.6, z: 13.3, ry: Math.PI, colors: ['#8b5fd9'], q: 0.78 },
      { x: -19.6, z: 13.3, ry: Math.PI, colors: ['#e0a32e'], q: 0.76 },
      { x: -8, z: 15.6, ry: Math.PI, colors: ['#7a2530'], q: 0.74 },
      { x: 7, z: 15.6, ry: Math.PI, colors: ['#3c4046'], q: 0.7 },
    ].concat(winterS ? winterS.verstecke : []),
  });
  level.kletterStopp = [
    new THREE.Box3(new THREE.Vector3(11.7, 3.3, -10.4), new THREE.Vector3(13.3, 6.2, -8.8)),
    new THREE.Box3(new THREE.Vector3(11.7, 3.3, -6.0), new THREE.Vector3(13.3, 6.2, -4.4)),
  ];
  if (winterS) winterS.abschluss(level, { glanz: 0.55 });
  return level;
}

export function buildYardMap() {
  const K = createKit();
  const F = { rosa: '#ff5d8f', orange: '#ff9a3c', gelb: '#ffd93d', mint: '#5be3a8', blau: '#4aa8ff', lila: '#9b7bff', weiss: '#f5f1e8', metall: '#c9c6bf', dunkel: '#2b2a33', holz: '#c9955a', holzDunkel: '#8f6538' };
  const REIHE = [F.rosa, F.orange, F.gelb, F.mint, F.blau, F.lila];
  const add = (m, solid) => { K.group.add(m); if (solid) K.collisionMeshes.push(m); return m; };
  const std = (opt) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, opt));

  const skyCv = document.createElement('canvas');
  skyCv.width = 4; skyCv.height = 512;
  const sc = skyCv.getContext('2d');
  const sg = sc.createLinearGradient(0, 0, 0, 512);
  sg.addColorStop(0, '#2c3f8f');
  sg.addColorStop(0.32, '#6d7fd1');
  sg.addColorStop(0.5, '#f2a56b');
  sg.addColorStop(0.58, '#ffcc8a');
  sg.addColorStop(0.66, '#f0955f');
  sg.addColorStop(1, '#c76d4b');
  sc.fillStyle = sg;
  sc.fillRect(0, 0, 4, 512);
  const skyTex = new THREE.CanvasTexture(skyCv);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  K.textures.push(skyTex);
  add(new THREE.Mesh(new THREE.SphereGeometry(70, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false })), false).renderOrder = -2;
  const sonne = add(new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff1c4' })), false);
  sonne.position.set(-26, 6.5, -58);
  const wolkeTex = K.canvasTex(256, 128, (c) => {
    c.clearRect(0, 0, 256, 128);
    for (const [x, y, r] of [[70, 80, 44], [120, 62, 52], [175, 78, 40], [100, 92, 34], [150, 96, 30]]) {
      const g = c.createRadialGradient(x, y, r * 0.2, x, y, r);
      g.addColorStop(0, 'rgba(255,240,225,0.95)');
      g.addColorStop(1, 'rgba(255,240,225,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
  });
  wolkeTex.magFilter = THREE.LinearFilter; wolkeTex.minFilter = THREE.LinearFilter;
  for (const [x, y, z, s] of [[-30, 14, -50, 22], [8, 17, -55, 26], [36, 13, -44, 18], [-46, 12, -20, 16], [44, 15, 10, 20], [-20, 16, 48, 22]]) {
    const w = add(new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: wolkeTex, transparent: true, depthWrite: false })), false);
    w.position.set(x, y, z);
    w.lookAt(0, 4, 0);
  }

  const fensterTex = K.canvasTex(64, 128, (c) => {
    c.fillStyle = '#2a2f4a';
    c.fillRect(0, 0, 64, 128);
    for (let y = 6; y < 128; y += 12) {
      for (let x = 6; x < 64; x += 14) {
        const an = ((x * 7 + y * 13) % 10) < 6;
        c.fillStyle = an ? (((x + y) % 4) ? '#ffd58a' : '#ffe9b8') : '#1b1e33';
        c.fillRect(x, y, 8, 7);
      }
    }
  }, 1, 1);
  fensterTex.wrapS = fensterTex.wrapT = THREE.RepeatWrapping;
  const verschmelzen = (teile) => {
    const pos = [], nor = [], uv = [], idx = [];
    let basis = 0;
    for (const g of teile) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u.getX(i), u.getY(i)); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + basis);
      else for (let i = 0; i < p.count; i++) idx.push(i + basis);
      basis += p.count;
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  };
  const gebaeude = (x, yMitte, z, w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) {
      const seite = (i / 4) | 0;
      const bx = seite < 2 ? d : w;
      const by = seite === 2 || seite === 3 ? d : h;
      u.setXY(i, u.getX(i) * bx / 3, u.getY(i) * by / 3);
    }
    return g.translate(x, yMitte, z);
  };
  const stadtTeile = [], kappenTeile = [], klimaTeile = [];
  const skyline = [[-24, 9, -30, 6, 7], [-16, 13, -33, 7, 6], [-7, 10, -31, 5, 5], [2, 15, -34, 8, 7], [11, 11, -30, 6, 6], [20, 8, -32, 7, 7], [27, 12, -26, 5, 5], [-30, 7, -14, 6, 8], [30, 9, 4, 6, 8], [-31, 11, 14, 7, 7], [31, 6, 20, 6, 6], [-18, 8, 34, 8, 6], [10, 12, 36, 7, 7], [24, 7, 32, 6, 6]];
  for (const [x, h, z, w, d] of skyline) {
    stadtTeile.push(gebaeude(x, (h + 32.5) / 2 - 34, z, w, h + 32.5, d));
    kappenTeile.push(new THREE.BoxGeometry(w + 0.4, 0.4, d + 0.4).translate(x, h - 1.3, z));
  }

  const niedrig = [[-19, -9, -20, 6, 6], [-9, -6, -23, 7, 5], [4, -8, -21, 6, 6], [15, -5, -22, 7, 7], [23, -10, -14, 6, 6], [-22, -7, -2, 6, 7], [22, -8, -4, 6, 6], [-21, -6, 18, 7, 6], [-6, -9, 22, 6, 6], [8, -5, 23, 7, 6], [21, -9, 19, 6, 6]];
  for (const [x, top, z, w, d] of niedrig) {
    stadtTeile.push(gebaeude(x, (top - 34) / 2, z, w, top + 34, d));
    kappenTeile.push(new THREE.BoxGeometry(w + 0.3, 0.3, d + 0.3).translate(x, top + 0.15, z));
    klimaTeile.push(new THREE.BoxGeometry(1.4, 0.9, 1.1).translate(x + w * 0.25, top + 0.75, z - d * 0.2));
  }
  add(new THREE.Mesh(verschmelzen(stadtTeile), std({ map: fensterTex, emissive: '#ffb763', emissiveMap: fensterTex, emissiveIntensity: 0.55 })), false);
  add(new THREE.Mesh(verschmelzen(kappenTeile), std({ color: '#1e2138' })), false);
  add(new THREE.Mesh(verschmelzen(klimaTeile), std({ color: '#5c5f66' })), false);
  const strassenTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#1c1a2c';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#3a3550';
    c.fillRect(0, 56, 128, 16);
    c.fillRect(56, 0, 16, 128);
    c.fillStyle = '#ffd58a';
    for (let i = 8; i < 128; i += 24) { c.fillRect(i, 62, 3, 3); c.fillRect(62, i, 3, 3); }
  }, 24, 24);
  const strasse = add(new THREE.Mesh(new THREE.PlaneGeometry(300, 300), std({ map: strassenTex, emissive: '#ffb763', emissiveMap: strassenTex, emissiveIntensity: 0.4 })), false);
  strasse.rotation.x = -Math.PI / 2;
  strasse.position.y = -34;
  const fassadeTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#8a4a3a';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < 128; y += 8) for (let x = ((y / 8) % 2) * 8; x < 128; x += 16) c.fillRect(x, y, 15, 1);
    c.fillStyle = '#2b2e3f';
    c.fillRect(24, 28, 34, 44); c.fillRect(70, 28, 34, 44);
    c.fillStyle = '#ffd58a';
    c.fillRect(27, 31, 13, 18); c.fillRect(73, 31, 13, 18); c.fillRect(88, 52, 13, 17);
    c.fillStyle = '#d9d4c8';
    c.fillRect(20, 24, 88, 4);
  }, 13, 17);
  const fassade = add(new THREE.Mesh(new THREE.BoxGeometry(26.2, 33.4, 18.2), std({ map: fassadeTex, emissive: '#ffb763', emissiveMap: fassadeTex, emissiveIntensity: 0.35 })), false);
  fassade.position.y = -17.3;
  const gesims = add(new THREE.Mesh(new THREE.BoxGeometry(26.9, 0.5, 18.9), std({ color: '#d5d0c5' })), false);
  gesims.position.y = -0.35;
  const betonTex = K.canvasTex(256, 256, (c) => {
    c.fillStyle = '#b8b3a8';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = 'rgba(0,0,0,' + (rnd() * 0.08) + ')';
      c.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 2, 2);
    }
    for (let i = 0; i < 300; i++) {
      c.fillStyle = 'rgba(255,255,255,' + (rnd() * 0.07) + ')';
      c.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 3, 1);
    }
    c.strokeStyle = 'rgba(60,55,50,0.35)';
    c.lineWidth = 3;
    c.strokeRect(1.5, 1.5, 253, 253);
    c.strokeStyle = 'rgba(60,55,50,0.18)';
    c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(128, 0); c.lineTo(128, 256); c.moveTo(0, 128); c.lineTo(256, 128); c.stroke();
  }, 13, 9);
  K.box(0, -0.05, 0, 26, 0.1, 18, K.mat({ map: betonTex }));
  const radTex = K.canvasTex(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = REIHE[i];
      c.beginPath(); c.moveTo(256, 256); c.arc(256, 256, 236, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2); c.closePath(); c.fill();
    }
    c.strokeStyle = F.weiss; c.lineWidth = 16;
    c.beginPath(); c.arc(256, 256, 236, 0, 7); c.stroke();
    c.fillStyle = F.weiss;
    c.beginPath(); c.arc(256, 256, 92, 0, 7); c.fill();
    c.fillStyle = '#d9d4c8';
    c.beginPath(); c.arc(256, 256, 60, 0, 7); c.fill();
  });
  radTex.magFilter = THREE.LinearFilter; radTex.minFilter = THREE.LinearFilter;
  K.plane(0, 0.012, 0.8, 5.4, 5.4, K.mat({ map: radTex, transparent: true, alphaTest: 0.3 }), { rx: -Math.PI / 2 });

  const brustMat = std({ color: '#a9a49a' });
  const kappeMat = std({ color: '#d5d0c5' });
  const bruestung = [];
  for (const [x, z, w, d] of [[0, -8.85, 26, 0.5], [0, 8.85, 26, 0.5], [-12.85, 0, 0.5, 18], [12.85, 0, 0.5, 18]]) {
    bruestung.push(K.box(x, 0.5, z, w, 1.0, d, brustMat));
    K.box(x, 1.05, z, w + 0.2, 0.12, d + 0.2, kappeMat, { solid: false });
  }


  const etikettTex = (col) => K.canvasTex(256, 128, (c) => {
    c.fillStyle = col;
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.fillRect(0, 0, 256, 14);
    c.fillRect(0, 114, 256, 14);
    c.fillStyle = F.weiss;
    c.beginPath();
    c.roundRect ? c.roundRect(28, 30, 108, 68, 10) : c.rect(28, 30, 108, 68);
    c.fill();
    c.fillStyle = col;
    c.fillRect(48, 44, 14, 40);
    c.fillStyle = F.holz;
    c.fillRect(66, 44, 8, 40);
    c.fillStyle = '#3a3a44';
    c.fillRect(82, 50, 40, 8);
    c.fillRect(82, 62, 40, 8);
    c.fillRect(82, 74, 26, 8);
    c.fillStyle = 'rgba(255,255,255,0.22)';
    c.fillRect(0, 0, 256, 6);
  }, 1, 1);
  const eimer = (x, z, r, h, col) => {
    const body = add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.86, h, 28), std({ map: etikettTex(col), roughness: 0.6 })), true);
    body.position.set(x, h / 2, z);
    const deckel = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 28), std({ color: F.metall, roughness: 0.4 })), true);
    deckel.position.set(x, h + 0.07, z);
    const griff = add(new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.035, 8, 24, Math.PI), std({ color: '#8e8c88', roughness: 0.4 })), false);
    griff.position.set(x, h + 0.14, z);
    griff.rotation.z = 0;
    const kranz = add(new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.05, 8, 28), std({ color: F.metall, roughness: 0.4 })), false);
    kranz.position.set(x, 0.05, z);
    kranz.rotation.x = Math.PI / 2;
    return h + 0.14;
  };
  eimer(7.6, 3.4, 0.9, 0.55, F.rosa);
  eimer(9.4, 1.7, 1.0, 1.05, F.gelb);
  eimer(8.0, -0.4, 1.0, 1.55, F.mint);
  const gross = eimer(10.0, -3.1, 1.35, 2.15, F.blau);

  const rampe = (x0, y0, z0, x1, y1, z1, w) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const stiel = add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, len + 0.6, 12), std({ color: F.holz, roughness: 0.7 })), false);
    stiel.position.set((x0 + x1) / 2, (y0 + y1) / 2 - 0.2, (z0 + z1) / 2);
    stiel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
    const brett = add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, len), std({ color: F.holzDunkel, roughness: 0.8 })), true);
    brett.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    brett.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dx, dy, dz).normalize());
    const zwinge = add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.5, 14), std({ color: F.metall, roughness: 0.4 })), true);
    zwinge.position.set(x1, y1 - 0.1, z1);
    zwinge.quaternion.copy(stiel.quaternion);
    const borsten = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.9), std({ color: F.gelb, roughness: 1 })), true);
    borsten.position.set(x1 + dx / len * 0.65, y1 - 0.12 + dy / len * 0.65, z1 + dz / len * 0.65);
    borsten.quaternion.copy(brett.quaternion);
  };
  rampe(8.9, gross, -4.3, 5.2, 2.55, -6.6, 0.6);

  const paletteTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = F.holz;
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < 12; i++) c.fillRect(0, i * 11, 128, 3);
    const kl = [F.rosa, F.orange, F.gelb, F.mint, F.blau, F.lila];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      c.fillStyle = kl[i];
      c.beginPath(); c.arc(64 + Math.cos(a) * 36, 64 + Math.sin(a) * 36, 13, 0, 7); c.fill();
    }
  }, 1, 1);
  const paletteMat = [std({ color: F.holzDunkel, roughness: 0.8 }), std({ map: paletteTex, roughness: 0.7 }), std({ color: F.holzDunkel, roughness: 0.8 })];
  const palette = (x, z, top, r) => {
    const p = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, 0.18, 26), paletteMat), true);
    p.position.set(x, top - 0.09, z);
    const loch = add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 12), std({ color: F.dunkel })), false);
    loch.position.set(x + r * 0.55, top - 0.09, z + r * 0.35);
    const fuss = add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, top - 0.18, 10), std({ color: '#6c6a70', roughness: 0.5 })), false);
    fuss.position.set(x, (top - 0.18) / 2, z);
  };
  palette(3.6, -7.0, 2.85, 0.95);
  palette(1.5, -6.2, 3.15, 0.9);
  palette(-0.8, -7.0, 3.45, 0.9);

  K.box(-3.6, 1.8, -6.9, 2.6, 3.6, 1.7, std({ color: F.orange, roughness: 0.6 }));
  K.box(-3.6, 3.65, -6.9, 2.8, 0.1, 1.9, std({ color: F.weiss }), { solid: false });
  K.cyl(-2.55, 4.5, -7.6, 0.04, 0.04, 1.6, std({ color: F.dunkel }));
  K.box(-2.2, 5.05, -7.6, 0.68, 0.4, 0.03, std({ color: F.gelb }), { solid: false });
  K.box(-2.2, 4.62, -7.6, 0.52, 0.3, 0.03, std({ color: F.mint }), { solid: false });

  const lache = (x, z, col, r) => {
    const form = new THREE.Shape();
    const n = 64;
    const ph = rnd() * 6;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (0.84 + 0.11 * Math.sin(3 * a + ph) + 0.07 * Math.sin(5 * a + ph * 1.7) + 0.04 * Math.sin(9 * a + ph * 2.3));
      if (i === 0) form.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else form.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    const teile = [new THREE.ExtrudeGeometry(form, { depth: 0.12, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(x, 0, z)];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + ph + (i % 2) * 0.3;
      const d = r * (0.82 + (i % 3) * 0.13);
      const g = r * (0.055 + ((i * 7) % 5) * 0.018);
      teile.push(new THREE.CylinderGeometry(g, g * 1.1, 0.1, 14).scale(1.5, 1, 0.85).rotateY(a).translate(x + Math.cos(a) * d, 0.05, z - Math.sin(a) * d));
    }
    add(new THREE.Mesh(verschmelzen(teile), std({ color: col, roughness: 0.25 })), true);
    return { x, z, r: r * 0.95, y: 0.12, kraft: 8.4 };
  };
  const umgekippt = (x, z, col, ry) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 1.3, 24), std({ map: etikettTex(col), roughness: 0.6 }));
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const boden = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.1, 24), std({ color: F.metall, roughness: 0.4 }));
    boden.rotation.z = Math.PI / 2;
    boden.position.x = -0.68;
    g.add(boden);
    const inhalt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 24), std({ color: col, roughness: 0.3 }));
    inhalt.rotation.z = Math.PI / 2;
    inhalt.position.x = 0.62;
    g.add(inhalt);
    g.position.set(x, 0.62, z);
    g.rotation.y = ry;
    K.group.add(g);
    const koll = K.box(x, 0.62, z, 1.4, 1.2, 1.2, std({ color: col }), { ry });
    koll.visible = false;
  };
  const pads = [lache(-6.4, -3.4, F.lila, 1.35), lache(-7.8, 4.6, F.rosa, 1.25)];
  umgekippt(-4.5, -4.8, F.lila, 0.6);
  umgekippt(-9.8, 5.9, F.rosa, -2.2);

  const kisteTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = F.holz;
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = 0; y < 128; y += 32) c.fillRect(0, y, 128, 3);
    c.fillStyle = F.holzDunkel;
    c.fillRect(0, 0, 8, 128); c.fillRect(120, 0, 8, 128); c.fillRect(0, 0, 128, 8); c.fillRect(0, 120, 128, 8);
    c.strokeStyle = F.rosa; c.lineWidth = 6;
    c.beginPath(); c.arc(64, 64, 28, 0, 7); c.stroke();
    c.fillStyle = F.rosa;
    c.fillRect(50, 58, 28, 12);
  }, 1, 1);
  const kisteMat = std({ map: kisteTex, roughness: 0.8 });
  const kiste = (x, y, z, ry) => K.box(x, y + 0.35, z, 0.7, 0.7, 0.7, kisteMat, { ry });
  K.box(-9.6, 0.07, -5.6, 2.2, 0.14, 1.6, std({ color: F.holzDunkel, roughness: 0.9 }));
  for (const dz of [-0.6, 0, 0.6]) K.box(-9.6, 0.12, -5.6 + dz, 2.2, 0.06, 0.3, std({ color: F.holz }), { solid: false });
  kiste(-10.2, 0.14, -5.5, 0.08);
  kiste(-10.2, 0.84, -5.5, -0.15);
  kiste(-9.0, 0.14, -5.75, 0.2);
  kiste(-11.4, 0, -3.8, 0.5);
  for (const [dx, dz, col] of [[-9.15, -5.95, F.gelb], [-8.8, -5.55, F.blau], [-9.3, -5.5, F.orange]]) {
    const d = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.34, 18), std({ map: etikettTex(col), roughness: 0.6 })), false);
    d.position.set(dx, 1.01, dz);
    const dd = add(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 18), std({ color: F.metall, roughness: 0.4 })), false);
    dd.position.set(dx, 1.2, dz);
  }

  const tankTex = K.canvasTex(256, 128, (c) => {
    c.fillStyle = F.weiss;
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = F.blau;
    c.fillRect(0, 44, 256, 40);
    c.fillStyle = 'rgba(0,0,0,0.1)';
    for (let x = 0; x < 256; x += 32) c.fillRect(x, 0, 2, 128);
    c.fillRect(0, 0, 256, 6);
    c.fillRect(0, 122, 256, 6);
  }, 1, 1);
  for (const [lx, lz] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]]) K.cyl(10.6 + lx, 0.75, 6.6 + lz, 0.06, 0.07, 1.5, std({ color: F.dunkel }), { solid: false });
  K.box(10.6, 0.45, 6.6, 1.5, 0.08, 0.08, std({ color: F.dunkel }), { solid: false, ry: Math.PI / 4 });
  K.box(10.6, 0.45, 6.6, 1.5, 0.08, 0.08, std({ color: F.dunkel }), { solid: false, ry: -Math.PI / 4 });
  const tank = add(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.9, 28), std({ map: tankTex, roughness: 0.7 })), true);
  tank.position.set(10.6, 2.45, 6.6);
  const tankDach = add(new THREE.Mesh(new THREE.ConeGeometry(1.08, 0.65, 28), std({ color: F.dunkel, roughness: 0.8 })), false);
  tankDach.position.set(10.6, 3.72, 6.6);
  K.cyl(10.6, 4.2, 6.6, 0.05, 0.05, 0.4, std({ color: F.metall }), { solid: false });
  const gitterTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#8d9096';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#3a3d45';
    for (let y = 10; y < 118; y += 8) c.fillRect(14, y, 100, 4);
    c.fillStyle = 'rgba(255,255,255,0.15)';
    c.fillRect(0, 0, 128, 4);
  }, 1, 1);
  K.box(-10.6, 0.5, 6.9, 1.7, 1.0, 1.3, std({ map: gitterTex, roughness: 0.6 }));
  K.box(-10.6, 1.03, 6.9, 1.6, 0.06, 1.2, std({ color: '#5c5f66' }), { solid: false });
  K.cyl(-10.6, 1.2, 6.9, 0.42, 0.42, 0.3, std({ color: '#3a3d45' }), { solid: false });
  K.cyl(-11.7, 0.5, 6.9, 0.07, 0.07, 1.0, std({ color: F.metall }), { solid: false });
  K.box(-11.7, 0.98, 7.6, 0.14, 0.14, 1.4, std({ color: F.metall }), { solid: false });
  K.plane(-3.6, 0.95, -6.03, 0.9, 1.9, std({ color: '#3a3446' }), { solid: false });
  K.box(-3.6, 1.95, -6.0, 1.2, 0.1, 0.35, std({ color: F.weiss }), { solid: false });
  K.cyl(-3.25, 0.95, -6.0, 0.03, 0.03, 0.02, std({ color: F.gelb }), { solid: false });
  const etiketten = {};
  const etikett = (col) => etiketten[col] || (etiketten[col] = etikettTex(col));
  const metallMat = std({ color: F.metall, roughness: 0.4 });
  const dose = (x, z, unten, r, h, col, deckel) => {
    const b = add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.9, h, 22), std({ map: etikett(col), roughness: 0.6 })), true);
    b.position.set(x, unten + h / 2, z);
    deckel.push(new THREE.CylinderGeometry(r, r, 0.08, 22).translate(x, unten + h + 0.04, z));
    return unten + h + 0.08;
  };
  const stapel = (x, z, n, start) => {
    const deckel = [];
    let y = 0;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + start;
      y = dose(x + Math.cos(a) * 0.04, z + Math.sin(a) * 0.04, y, 0.45, 0.6, REIHE[(start + i) % REIHE.length], deckel);
    }
    add(new THREE.Mesh(verschmelzen(deckel), metallMat), true);
    return y;
  };
  const streifenTex = K.canvasTex(64, 16, (c) => {
    c.fillStyle = F.gelb;
    c.fillRect(0, 0, 64, 16);
    c.fillStyle = '#23232a';
    for (let x = -16; x < 64; x += 32) { c.beginPath(); c.moveTo(x, 16); c.lineTo(x + 16, 0); c.lineTo(x + 32, 0); c.lineTo(x + 16, 16); c.closePath(); c.fill(); }
  }, 12, 1);
  const kranMat = std({ color: '#3b3f4a', roughness: 0.6 });
  K.box(-7.6, 0.08, -8.3, 0.9, 0.16, 0.9, kranMat);
  K.cyl(-7.6, 3.3, -8.3, 0.14, 0.16, 6.6, kranMat);
  K.box(-7.6, 6.3, -7.75, 0.18, 0.18, 1.2, kranMat, { solid: false });
  K.box(-7.6, 6.3, -7.3, 6.8, 0.2, 0.2, std({ map: streifenTex, roughness: 0.6 }), { solid: false });
  K.box(-7.6, 6.72, -8.3, 0.5, 0.64, 0.5, kranMat, { solid: false });
  const haengeDose = (x, z, top, col) => {
    const d = add(new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.47, 0.86, 22), std({ map: etikett(col), roughness: 0.6 })), true);
    d.position.set(x, top - 0.51, z);
    const deckel = add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 22), metallMat), true);
    deckel.position.set(x, top - 0.04, z);
    const griff = add(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 8, 20, Math.PI), std({ color: '#8e8c88', roughness: 0.4 })), false);
    griff.position.set(x, top, z);
    K.cyl(x, (top + 0.4 + 6.2) / 2, z, 0.02, 0.02, 6.2 - top - 0.4, std({ color: '#2a2622' }), { solid: false });
  };
  haengeDose(-6.3, -7.3, 3.9, F.rosa);
  haengeDose(-8.0, -7.3, 4.2, F.gelb);
  haengeDose(-9.7, -7.3, 4.5, F.blau);
  const regalMat = std({ color: '#5d6b7a', roughness: 0.5 });
  const brettMat = std({ color: '#9aa1a8', roughness: 0.6 });
  for (const [rx, rz] of [[-12.3, -8.4], [-10.7, -8.4], [-12.3, -6.6], [-10.7, -6.6]]) K.cyl(rx, 2.8, rz, 0.05, 0.06, 5.6, regalMat, { solid: false });
  K.box(-11.5, 2.4, -8.42, 1.7, 4.8, 0.05, std({ color: '#3a4048' }), { solid: false });
  for (const y of [0.1, 1.5, 3.1, 4.8]) K.box(-11.5, y - 0.04, -7.5, 1.7, 0.08, 1.9, brettMat);
  for (const [y, col] of [[1.5, F.mint], [3.1, F.orange]]) {
    const koerper = [], deckel = [];
    for (let i = 0; i < 3; i++) {
      const tx = -12.0 + i * 0.5, tz = -7.9 + (i % 2) * 0.35;
      koerper.push(new THREE.CylinderGeometry(0.19, 0.18, 0.34, 16).translate(tx, y + 0.17, tz));
      deckel.push(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16).translate(tx, y + 0.36, tz));
    }
    add(new THREE.Mesh(verschmelzen(koerper), std({ map: etikett(col), roughness: 0.6 })), false);
    add(new THREE.Mesh(verschmelzen(deckel), metallMat), false);
  }
  const stern = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshStandardMaterial({ color: '#fff0a0', emissive: '#ffd24a', emissiveIntensity: 1.1, roughness: 0.5 })), false);
  stern.position.set(-12.3, 5.95, -8.4);
  K.box(-12.05, 5.4, -6.6, 0.5, 0.3, 0.03, std({ color: F.rosa }), { solid: false });
  K.box(-10.95, 5.4, -6.6, 0.5, 0.3, 0.03, std({ color: F.mint }), { solid: false });
  const linealTex = K.canvasTex(64, 256, (c) => {
    c.fillStyle = F.gelb;
    c.fillRect(0, 0, 64, 256);
    c.fillStyle = '#23232a';
    for (let i = 0; i < 10; i++) {
      const y = i * 25.6;
      const w = i % 5 === 0 ? 26 : i % 2 === 0 ? 16 : 10;
      c.fillRect(0, y, w, 2);
      c.fillRect(64 - w, y, w, 2);
    }
  }, 1, 1);
  const lineal = (x0, y0, z0, x1, y1, z1) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const tex = linealTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1, len);
    K.textures.push(tex);
    const gelb = std({ color: F.gelb, roughness: 0.6 });
    const b = add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, len), [gelb, gelb, std({ map: tex, roughness: 0.6 }), gelb, gelb, gelb]), true);
    b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dx, dy, dz).normalize());
  };
  lineal(-11.5, 4.84, -7.0, -11.5, 3.44, -0.3);
  stapel(-11.5, -0.3, 5, 0);
  stapel(-11.2, 1.0, 4, 2);
  stapel(-10.2, 2.4, 3, 4);
  stapel(-11.0, 3.9, 2, 1);
  const birnen = [], kabel = [];
  const lichter = (x0, y0, z0, x1, y1, z1, n) => {
    let vorher = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = new THREE.Vector3(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 0.7, z0 + (z1 - z0) * t);
      if (vorher) kabel.push(vorher, p);
      vorher = p;
      if (i % 2 === 1) birnen.push([p.x, p.y - 0.12, p.z, REIHE[(i >> 1) % REIHE.length]]);
    }
  };
  const masten = [-12.2, -9.15, -3.05, 3.05, 9.15, 12.2];
  for (const x of masten.slice(1, -1)) K.cyl(x, 2.1, 8.3, 0.07, 0.09, 4.2, std({ color: F.dunkel }));
  for (let i = 0; i < masten.length - 1; i++) lichter(masten[i], 4.15, 8.3, masten[i + 1], 4.15, 8.3, masten[i + 1] - masten[i] > 4 ? 20 : 10);
  for (const [px, pz] of [[12.2, -8.3], [12.2, 8.3], [-12.2, 8.3]]) K.cyl(px, 2.1, pz, 0.07, 0.09, 4.2, std({ color: F.dunkel }));
  lichter(-12.3, 5.6, -6.6, -12.2, 4.15, 8.3, 26);
  lichter(12.2, 4.15, -8.3, 12.2, 4.15, 8.3, 26);
  lichter(-10.7, 5.6, -8.4, -7.6, 6.4, -8.3, 8);
  lichter(-7.6, 6.4, -8.3, 12.2, 4.15, -8.3, 36);
  const birnenMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), birnen.length);
  const m4 = new THREE.Matrix4();
  const farbe = new THREE.Color();
  const hell = new THREE.Color('#fff6dc');
  birnen.forEach(([bx, by, bz, col], i) => {
    birnenMesh.setMatrixAt(i, m4.makeTranslation(bx, by, bz));
    birnenMesh.setColorAt(i, farbe.set(col).lerp(hell, 0.3));
  });
  add(birnenMesh, false);
  add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(kabel), new THREE.LineBasicMaterial({ color: '#3a3630' })), false);

  const spritzerBilder = ['./assets/colorsplash_blue.png', './assets/colorsplash_orange.png'];
  const spritzer = (x, z, col, groesse, variante, drehung) => {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    K.textures.push(tex);
    const ziel = [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)];
    const bild = new Image();
    bild.crossOrigin = 'anonymous';
    bild.onload = () => {
      const c = cv.getContext('2d');
      c.drawImage(bild, 0, 0, 256, 256);
      let daten;
      try { daten = c.getImageData(0, 0, 256, 256); } catch (e) { tex.needsUpdate = true; return; }
      const px = daten.data;
      const helligkeiten = [];
      for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) helligkeiten.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
      helligkeiten.sort((p, q) => p - q);
      const koerper = helligkeiten[(helligkeiten.length * 0.6) | 0] || 1;
      for (let i = 0; i < px.length; i += 4) {
        if (!px[i + 3]) continue;
        const y = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        const f = Math.min(1.1, Math.max(0.55, y / koerper));
        px[i] = Math.min(255, ziel[0] * f);
        px[i + 1] = Math.min(255, ziel[1] * f);
        px[i + 2] = Math.min(255, ziel[2] * f);
      }
      c.putImageData(daten, 0, 0);
      tex.needsUpdate = true;
    };
    bild.src = spritzerBilder[variante % spritzerBilder.length];
    const m = K.plane(x, 0.014, z, groesse, groesse, K.mat({ map: tex, transparent: true, alphaTest: 0.3 }), { rx: -Math.PI / 2 });
    m.rotation.z = drehung;
  };
  for (const [sx, sz, sc, sg, sv, sd] of [[-2.4, 1.6, F.blau, 1.9, 0, 0.4], [4.6, 5.2, F.mint, 1.6, 1, 2.1], [-5.6, 0.6, F.gelb, 1.4, 0, 3.6], [2.2, -2.6, F.rosa, 1.8, 1, 1.2], [6.8, 6.6, F.lila, 1.3, 0, 5.0], [-3.2, 6.2, F.orange, 1.7, 1, 4.3]]) spritzer(sx, sz, sc, sg, sv, sd);
  const tropfen = (x, z, col, n) => {
    const teile = [];
    for (let i = 0; i < n; i++) teile.push(new THREE.CylinderGeometry(0.06 + rnd() * 0.08, 0.08 + rnd() * 0.1, 0.02, 10).translate(x + (rnd() - 0.5) * 2.4, 0.011, z + (rnd() - 0.5) * 2.4));
    add(new THREE.Mesh(verschmelzen(teile), std({ color: col, roughness: 0.3 })), false);
  };
  tropfen(-4.4, -3.6, F.lila, 9);
  tropfen(-8.6, 4.4, F.rosa, 8);
  tropfen(9.2, 0.6, F.gelb, 6);

  for (const m of K.collisionMeshes) if (!bruestung.includes(m)) m.userData.kletterfrei = true;
  const level = K.finish({
    name: 'YARD',
    bg: 0xf2a56b,
    colors: [F.rosa, F.orange, F.gelb, F.mint, F.blau, F.lila],
    playArea: { x0: -12.45, x1: 12.45, z0: -8.45, z1: 8.45 },
    spawnPoints: [
      [0, 3.6, 0], [-3.2, 2.4, 0], [3.2, 2.4, 0], [-5.6, 4.4, 0], [5.6, 4.4, 0], [-4.6, 0.6, 0], [4.6, -1.6, 0], [2.6, 6.4, 0],
    ],
    patrol: [
      [-4.4, 2.4], [0, 4.0], [4.4, 2.4], [4.6, -1.6], [-2.2, -1.4], [-4.6, 0.6], [1.8, 0.4], [-1.2, 3.2], [2.6, 6.4],
    ],
    seekerSpawn: [0, 3.6, 0],
    hideSpots: [],
  });
  level.trampoline = pads;
  return level;
}

export function buildGalleryMap() {
  const K = createKit();
  const WH = 4.6;
  const W = winterDeko();

  const deco = (c, w, h) => {
    c.strokeStyle = '#3d4a22';
    c.lineWidth = 3;
    for (let i = 0; i < 44; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 4 + rnd() * 9;
      const a = rnd() * Math.PI * 2;
      c.beginPath();
      c.arc(x, y, r, a, a + 1.1 + rnd() * 1.7);
      c.stroke();
    }
  };

  const wallTex = K.canvasTex(256, 256, (c) => {
    c.fillStyle = '#2c3018';
    c.fillRect(0, 0, 256, 170);
    deco(c, 256, 170);
    c.fillStyle = '#4a3524';
    c.fillRect(0, 0, 256, 6);
    c.fillStyle = '#7d5a35';
    c.fillRect(0, 166, 256, 10);
    c.fillStyle = '#5a3f24';
    c.fillRect(0, 176, 256, 4);
    c.fillStyle = '#4a3320';
    c.fillRect(0, 180, 256, 76);
    for (let x = 0; x < 256; x += 32) {
      c.strokeStyle = '#3a2718';
      c.lineWidth = 2;
      c.strokeRect(x + 3, 186, 26, 58);
      c.strokeStyle = '#55402a';
      c.lineWidth = 1;
      c.strokeRect(x + 6, 189, 20, 52);
    }
    c.fillStyle = '#2e1f12';
    c.fillRect(0, 248, 256, 8);
  }, 6, 1);

  const greenTex = K.canvasTex(256, 128, (c) => {
    c.fillStyle = '#2c3018';
    c.fillRect(0, 0, 256, 128);
    deco(c, 256, 128);
  }, 4, 1);

  const floorTex = K.canvasTex(256, 256, (c) => {
    const tones = ['#77572f', '#6b4d29', '#82613a', '#715230'];
    c.fillStyle = '#543d1e';
    c.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) {
      const y = r * 32;
      let x = -((r * 37) % 84);
      let k = 0;
      while (x < 256) {
        c.fillStyle = tones[(r * 3 + k) % 4];
        c.fillRect(x + 1, y + 1, 82, 30);
        c.strokeStyle = 'rgba(58,39,20,0.55)';
        c.lineWidth = 1;
        for (let g = 0; g < 3; g++) {
          const gy = y + 7 + g * 9;
          c.beginPath();
          c.moveTo(x + 6, gy);
          c.lineTo(x + 76, gy + (k % 2 ? 2 : -2));
          c.stroke();
        }
        x += 84;
        k++;
      }
    }
  }, 11, 9);

  const ceilTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#d8d2c2';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#c4bda9';
    c.lineWidth = 5;
    c.strokeRect(9, 9, 110, 110);
    c.strokeStyle = '#cbc4b1';
    c.lineWidth = 2;
    c.strokeRect(20, 20, 88, 88);
    c.fillStyle = 'rgba(150,135,105,0.25)';
    c.beginPath();
    c.arc(100, 26, 14, 0, 7);
    c.fill();
  }, 9, 8);

  const rugTex = K.canvasTex(128, 192, (c) => {
    c.fillStyle = '#6e2725';
    c.fillRect(0, 0, 128, 192);
    c.strokeStyle = '#c9a556';
    c.lineWidth = 6;
    c.strokeRect(7, 7, 114, 178);
    c.strokeStyle = '#8a3a30';
    c.lineWidth = 4;
    c.strokeRect(19, 19, 90, 154);
    c.fillStyle = '#c9a556';
    for (let i = 0; i < 3; i++) {
      const cy = 56 + i * 40;
      c.save();
      c.translate(64, cy);
      c.rotate(Math.PI / 4);
      c.fillRect(-9, -9, 18, 18);
      c.restore();
    }
  });

  const windowTex = K.canvasTex(96, 160, (c) => {
    c.fillStyle = '#3a2a1a';
    c.fillRect(0, 0, 96, 160);
    c.fillStyle = '#55606e';
    c.fillRect(10, 10, 76, 140);
    c.fillStyle = '#6a7888';
    c.fillRect(10, 10, 76, 40);
    c.fillStyle = '#3a2a1a';
    c.fillRect(44, 10, 8, 140);
    c.fillRect(10, 56, 76, 7);
    c.fillRect(10, 104, 76, 7);
    if (W) fensterWinter(c, 96, 160);
  });

  const signTex = K.canvasTex(256, 64, (c) => {
    c.fillStyle = '#2e2415';
    c.fillRect(0, 0, 256, 64);
    c.strokeStyle = '#c9a556';
    c.lineWidth = 4;
    c.strokeRect(5, 5, 246, 54);
    c.fillStyle = '#e0c37a';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('G A L L E R Y', 128, 44);
  });

  const stoneTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#5e574c';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i % 2 ? '#6e675c' : '#7d766a';
      const x = rnd() * 118;
      const y = rnd() * 118;
      c.fillRect(x, y, 14 + rnd() * 20, 10 + rnd() * 12);
    }
  });

  const crateTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#8a5a2e';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = 'rgba(58,39,24,0.25)';
    c.lineWidth = 2;
    for (const y of [46, 84]) {
      c.beginPath();
      c.moveTo(14, y);
      c.lineTo(114, y + 2);
      c.stroke();
    }
    c.fillStyle = '#6b4522';
    c.fillRect(0, 0, 128, 13);
    c.fillRect(0, 115, 128, 13);
    c.fillRect(0, 0, 13, 128);
    c.fillRect(115, 0, 13, 128);
    c.save();
    c.translate(64, 64);
    c.rotate(Math.PI / 4);
    c.fillRect(-80, -7, 160, 14);
    c.restore();
    c.fillStyle = '#3a2718';
    for (const [nx, ny] of [[6, 6], [122, 6], [6, 122], [122, 122]]) {
      c.beginPath();
      c.arc(nx, ny, 2.5, 0, 7);
      c.fill();
    }
  });

  const cardTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#b58a52';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#a37a44';
    c.fillRect(0, 0, 128, 8);
    c.fillRect(0, 120, 128, 8);
    c.strokeStyle = '#8a6538';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 64);
    c.lineTo(128, 64);
    c.stroke();
    c.fillStyle = '#c9b98a';
    c.fillRect(56, 0, 16, 128);
    c.fillStyle = '#e8e4d8';
    c.fillRect(14, 78, 34, 24);
    c.strokeStyle = '#8a8478';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(18, 86);
    c.lineTo(44, 86);
    c.moveTo(18, 92);
    c.lineTo(38, 92);
    c.stroke();
  });

  const backTex = K.canvasTex(96, 128, (c) => {
    c.fillStyle = '#8a7a5e';
    c.fillRect(0, 0, 96, 128);
    c.fillStyle = '#6b5a3e';
    c.fillRect(0, 0, 96, 10);
    c.fillRect(0, 118, 96, 10);
    c.fillRect(0, 0, 10, 128);
    c.fillRect(86, 0, 10, 128);
    c.fillRect(42, 0, 12, 128);
    c.fillRect(0, 58, 96, 12);
  });

  const easelTex = K.canvasTex(96, 128, (c) => {
    c.fillStyle = '#e8e6de';
    c.fillRect(0, 0, 96, 128);
    c.strokeStyle = '#b8b4a8';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(48, 44, 22, 0, 7);
    c.stroke();
    c.beginPath();
    c.moveTo(10, 90);
    c.lineTo(86, 82);
    c.stroke();
    c.fillStyle = '#8fb4d4';
    c.fillRect(0, 0, 52, 60);
    c.fillStyle = '#4a6a3a';
    c.fillRect(0, 60, 52, 68);
    c.fillStyle = '#e8d48a';
    c.beginPath();
    c.arc(20, 22, 9, 0, 7);
    c.fill();
  });


  const artPal = ['#c73a2a', '#2e7dd2', '#e0a32e', '#3e8a4f', '#8b5fd9', '#d2622e', '#2ea9c9'];
  const artTex = (style) => K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#8a6a2e';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#c9a556';
    c.fillRect(3, 3, 122, 122);
    c.fillStyle = '#6b511e';
    c.fillRect(8, 8, 112, 112);
    const a = 12;
    const s = 104;
    if (style >= 6) return winterBild(c, style - 6, a, s);
    if (style === 0) {
      c.fillStyle = '#9db8d4';
      c.fillRect(a, a, s, s);
      c.fillStyle = '#e8d48a';
      c.beginPath();
      c.arc(a + 76, a + 26, 12, 0, 7);
      c.fill();
      c.fillStyle = '#4a6a3a';
      c.beginPath();
      c.arc(a + 30, a + 78, 34, Math.PI, 0);
      c.fill();
      c.fillStyle = '#37522c';
      c.fillRect(a, a + 78, s, 26);
    } else if (style === 1) {
      c.fillStyle = '#e8a05a';
      c.fillRect(a, a, s, 40);
      c.fillStyle = '#c96a4a';
      c.fillRect(a, a + 40, s, 24);
      c.fillStyle = '#2e3550';
      c.fillRect(a, a + 64, s, 40);
      c.fillStyle = '#f0e0b0';
      c.beginPath();
      c.moveTo(a + 52, a + 30);
      c.lineTo(a + 52, a + 66);
      c.lineTo(a + 30, a + 66);
      c.fill();
    } else if (style === 2) {
      c.fillStyle = '#565138';
      c.fillRect(a, a, s, s);
      c.fillStyle = '#463b52';
      c.fillRect(a + 22, a + 62, 60, 42);
      c.fillStyle = '#c9a582';
      c.beginPath();
      c.ellipse(a + 52, a + 42, 17, 22, 0, 0, 7);
      c.fill();
    } else if (style === 3) {
      c.fillStyle = '#e4ded0';
      c.fillRect(a, a, s, s);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = artPal[(rnd() * artPal.length) | 0];
        if (rnd() < 0.5) c.fillRect(a + rnd() * 70, a + rnd() * 70, 16 + rnd() * 30, 16 + rnd() * 30);
        else {
          c.beginPath();
          c.arc(a + 16 + rnd() * 72, a + 16 + rnd() * 72, 8 + rnd() * 14, 0, 7);
          c.fill();
        }
      }
    } else if (style === 4) {
      c.fillStyle = '#2e2a20';
      c.fillRect(a, a, s, s);
      c.fillStyle = '#5a4328';
      c.fillRect(a, a + 70, s, 34);
      c.fillStyle = '#b06a3a';
      c.fillRect(a + 40, a + 40, 24, 32);
      c.fillStyle = '#c73a2a';
      c.beginPath();
      c.arc(a + 26, a + 66, 8, 0, 7);
      c.fill();
      c.fillStyle = '#e0a32e';
      c.beginPath();
      c.arc(a + 78, a + 64, 8, 0, 7);
      c.fill();
    } else {
      c.fillStyle = '#1e2a4a';
      c.fillRect(a, a, s, s);
      c.fillStyle = '#e8e4c8';
      c.beginPath();
      c.arc(a + 74, a + 28, 11, 0, 7);
      c.fill();
      c.fillStyle = '#f0ecd8';
      for (let i = 0; i < 14; i++) c.fillRect(a + rnd() * 100, a + rnd() * 60, 2, 2);
      c.fillStyle = '#141a2e';
      c.fillRect(a, a + 74, s, 30);
      c.fillRect(a + 14, a + 58, 14, 20);
      c.fillRect(a + 58, a + 62, 18, 16);
    }
  });

  const wallMat = K.mat({ map: wallTex });
  const greenMat = K.mat({ map: greenTex });
  const floorMat = K.mat({ map: floorTex });
  const ceilMat = K.mat({ map: ceilTex });
  const rugMat = K.mat({ map: rugTex });
  const stoneMat = K.mat({ map: stoneTex });
  const darkWood = K.mat('#3a2a1a');
  const beamMat = K.mat('#41301e');
  const brassMat = K.mat({ color: '#b89040', roughness: 0.5 });
  const marbleMat = K.mat('#d8d2c8');
  const bronzeMat = K.mat({ color: '#8a6a3a', roughness: 0.55 });
  const jadeMat = K.mat('#3e8a6a');
  const ropeMat = K.mat('#a02a2a');
  const clothMat = K.mat('#e6e3da');
  const glowMat = K.mat({ color: '#ffe9c0', emissive: 0xffd9a0, emissiveIntensity: 1.1 });

  K.box(0, -0.05, -0.5, 34.6, 0.1, 29.6, floorMat);
  K.box(0, WH + 0.05, -0.5, 34.6, 0.1, 29.6, ceilMat);

  K.box(0, WH / 2, -15.15, 34.6, WH, 0.3, wallMat);
  K.box(-7.15, WH / 2, -14.325, 0.3, WH, 1.65, wallMat);
  K.box(-7.15, WH / 2, -9.25, 0.3, WH, 4.5, wallMat);
  K.box(-7.15, 3.65, -12.5, 0.3, 1.9, 2.0, greenMat);
  K.box(7.15, WH / 2, -14.325, 0.3, WH, 1.65, wallMat);
  K.box(7.15, WH / 2, -9.25, 0.3, WH, 4.5, wallMat);
  K.box(7.15, 3.65, -12.5, 0.3, 1.9, 2.0, greenMat);
  K.box(-4.575, WH / 2, -10.15, 5.15, WH, 0.3, wallMat);
  K.box(4.575, WH / 2, -10.15, 5.15, WH, 0.3, wallMat);
  K.box(0, 3.65, -10.15, 4.0, 1.9, 0.3, greenMat);

  K.box(-2.15, WH / 2, -8.5, 0.3, WH, 3.3, wallMat);
  K.box(2.15, WH / 2, -8.5, 0.3, WH, 3.3, wallMat);

  K.box(-5.075, WH / 2, -7.15, 6.15, WH, 0.3, wallMat);
  K.box(5.075, WH / 2, -7.15, 6.15, WH, 0.3, wallMat);
  K.box(0, 3.65, -7.15, 4.0, 1.9, 0.3, greenMat);

  K.box(-8.15, WH / 2, -5.075, 0.3, WH, 4.15, wallMat);
  K.box(-8.15, WH / 2, 3.075, 0.3, WH, 4.15, wallMat);
  K.box(-8.15, 3.65, -1, 0.3, 1.9, 4.0, greenMat);

  K.box(8.15, WH / 2, -4.075, 0.3, WH, 6.15, wallMat);
  K.box(8.15, WH / 2, 4.075, 0.3, WH, 2.15, wallMat);
  K.box(8.15, 3.65, 1, 0.3, 1.9, 4.0, greenMat);

  K.box(-6.375, WH / 2, 5, 3.55, WH, 0.3, wallMat);
  K.box(0, WH / 2, 5, 6.0, WH, 0.3, wallMat);
  K.box(6.45, WH / 2, 5, 3.7, WH, 0.3, wallMat);
  K.box(-3.8, 3.55, 5, 1.6, 2.1, 0.3, greenMat);
  K.box(3.8, 3.55, 5, 1.6, 2.1, 0.3, greenMat);

  K.box(-15.325, WH / 2, -3.15, 3.65, WH, 0.3, wallMat);
  K.box(-9.75, WH / 2, -3.15, 3.5, WH, 0.3, wallMat);
  K.box(-12.5, 3.65, -3.15, 2.0, 1.9, 0.3, greenMat);
  K.box(-15.325, WH / 2, 1.15, 3.65, WH, 0.3, wallMat);
  K.box(-9.75, WH / 2, 1.15, 3.5, WH, 0.3, wallMat);
  K.box(-12.5, 3.65, 1.15, 2.0, 1.9, 0.3, greenMat);
  K.box(-17.15, WH / 2, -0.5, 0.3, WH, 29.6, wallMat);

  K.box(15.325, WH / 2, -1.15, 3.65, WH, 0.3, wallMat);
  K.box(9.75, WH / 2, -1.15, 3.5, WH, 0.3, wallMat);
  K.box(12.5, 3.65, -1.15, 2.0, 1.9, 0.3, greenMat);
  K.box(15.325, WH / 2, 3.15, 3.65, WH, 0.3, wallMat);
  K.box(9.75, WH / 2, 3.15, 3.5, WH, 0.3, wallMat);
  K.box(12.5, 3.65, 3.15, 2.0, 1.9, 0.3, greenMat);
  K.box(17.15, WH / 2, -0.5, 0.3, WH, 29.6, wallMat);

  K.box(-7.15, WH / 2, 8.125, 0.3, WH, 6.55, wallMat);
  K.box(-7.15, WH / 2, 13.775, 0.3, WH, 0.75, wallMat);
  K.box(-7.15, 3.65, 12.4, 0.3, 1.9, 2.0, greenMat);
  K.box(7.15, WH / 2, 7.425, 0.3, WH, 5.15, wallMat);
  K.box(7.15, WH / 2, 13.075, 0.3, WH, 2.15, wallMat);
  K.box(7.15, 3.65, 11, 0.3, 1.9, 2.0, greenMat);
  K.box(0, WH / 2, 14.15, 34.6, WH, 0.3, wallMat);

  for (const z of [-4, -1, 2]) K.box(0, 4.32, z, 16.0, 0.28, 0.3, beamMat, { solid: false });
  K.box(0, 4.32, -12.5, 14.0, 0.28, 0.3, beamMat, { solid: false });

  const hang = (x, z, ry, w, h, style, y = 2.35, ws) => {
    const dx = Math.sin(ry) * 0.17;
    const dz = Math.cos(ry) * 0.17;
    K.plane(x + dx, y, z + dz, w, h, K.mat({ map: artTex(W && ws !== undefined ? ws : style) }), { ry });
  };
  hang(0, -15.15, 0, 2.6, 2.0, 5, 1.45);
  hang(-7.15, -14.3, Math.PI / 2, 1.3, 1.0, 3, 2.35, 6);
  hang(7.15, -14.3, -Math.PI / 2, 1.3, 1.0, 2, 2.35, 10);
  hang(-2.15, -8.5, Math.PI / 2, 0.9, 0.8, 4, 2.35, 7);
  hang(2.15, -8.5, -Math.PI / 2, 0.9, 0.8, 3, 2.35, 11);
  hang(-5, -7.15, 0, 1.7, 1.7, 0, 1.3);
  hang(5, -7.15, 0, 1.7, 1.7, 1, 1.3);
  hang(-8.15, -5, Math.PI / 2, 1.7, 1.7, 2, 1.3);
  hang(-8.15, 3, Math.PI / 2, 1.5, 1.0, 0, 3.35);
  hang(8.15, -2.4, -Math.PI / 2, 1.7, 1.7, 4, 1.3);
  hang(0, 5, Math.PI, 2.2, 1.3, 1, 2.35, 9);
  hang(-10.5, -3.15, 0, 1.4, 1.1, 0, 2.35, 6);
  hang(-14.5, -3.15, 0, 1.4, 1.1, 3);
  hang(-15.2, 1.15, Math.PI, 1.7, 1.7, 5, 1.3);
  hang(10.5, -1.15, 0, 1.4, 1.1, 4);
  hang(14.5, -1.15, 0, 1.7, 1.7, 2, 1.3);
  hang(15.2, 3.15, Math.PI, 1.4, 1.1, 0, 2.35, 8);
  hang(-5.8, 5, 0, 1.6, 1.7, 3, 1.3);
  hang(3.5, 14.15, Math.PI, 1.6, 1.2, 5, 2.35, 9);
  hang(7.15, 8.0, -Math.PI / 2, 1.6, 1.7, 1, 1.3);

  const win = (x, z, ry) => {
    const dx = Math.sin(ry) * 0.17;
    const dz = Math.cos(ry) * 0.17;
    K.plane(x + dx, 2.5, z + dz, 1.3, 2.2, K.mat({ map: windowTex }), { ry });
  };
  win(-4.8, -15.15, 0);
  win(4.8, -15.15, 0);
  win(-17.15, -1, Math.PI / 2);
  win(17.15, 1, -Math.PI / 2);
  win(8.15, -5.2, -Math.PI / 2);

  K.plane(0, 3.85, -6.96, 2.6, 0.65, K.mat({ map: signTex }));

  const rug = (x, z, w, d) => K.plane(x, 0.012, z, w, d, rugMat, { rx: -Math.PI / 2 });
  rug(0, -1, 5.6, 4.2);
  rug(0, -12.5, 4.4, 2.4);
  rug(-12.5, -1, 7.0, 1.5);
  rug(12.5, 1, 7.0, 1.5);
  rug(3.5, 9.5, 3.4, 4.4);

  const bench = (x, z) => {
    K.box(x, 0.4, z, 1.9, 0.1, 0.6, darkWood);
    K.box(x, 0.49, z, 1.7, 0.09, 0.5, K.mat('#7a3030'), { solid: false });
    K.box(x - 0.75, 0.18, z, 0.12, 0.36, 0.5, darkWood, { solid: false });
    K.box(x + 0.75, 0.18, z, 0.12, 0.36, 0.5, darkWood, { solid: false });
  };
  bench(0, -3.6);
  bench(0, 1.6);
  bench(0, -11.2);

  const rope = (x0, z0, x1, z1) => {
    for (const [px, pz] of [[x0, z0], [x1, z1]]) {
      K.cyl(px, 0.42, pz, 0.045, 0.075, 0.84, brassMat);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), brassMat);
      knob.position.set(px, 0.88, pz);
      K.group.add(knob);
    }
    const d = Math.hypot(x1 - x0, z1 - z0);
    const m = K.cyl((x0 + x1) / 2, 0.72, (z0 + z1) / 2, 0.028, 0.028, d, ropeMat);
    if (z0 === z1) m.rotation.z = Math.PI / 2;
    else m.rotation.x = Math.PI / 2;
  };
  rope(-1.6, -14.2, 1.6, -14.2);
  rope(-6.6, 2.1, -6.6, 3.9);

  K.box(-7.7, 1.15, 3, 0.9, 2.3, 2.2, stoneMat);
  K.box(-7.6, 2.38, 3, 1.15, 0.14, 2.5, darkWood);
  K.plane(-7.23, 0.72, 3, 1.3, 1.15, K.mat('#141210'), { ry: Math.PI / 2 });
  K.plane(-7.21, 0.5, 3, 0.85, 0.55, K.mat({ color: '#ff9a3a', emissive: 0xff7a20, emissiveIntensity: 1.3 }), { ry: Math.PI / 2 });


  const pedestal = (x, z, kind) => {
    K.box(x, 0.55, z, 0.62, 1.1, 0.62, marbleMat).userData.kletterfrei = true;
    const kopf = K.box(x, 1.52, z, 0.62, 0.84, 0.62, marbleMat);
    kopf.visible = false;
    kopf.userData.kletterfrei = true;
    let g;
    if (kind === 0) g = new THREE.TorusKnotGeometry(0.2, 0.065, 48, 8);
    else if (kind === 1) g = new THREE.IcosahedronGeometry(0.3, 0);
    else g = new THREE.SphereGeometry(0.26, 10, 8);
    const s = new THREE.Mesh(g, kind === 0 ? bronzeMat : kind === 1 ? jadeMat : marbleMat);
    s.position.set(x, 1.42, z);
    K.group.add(s);
  };
  pedestal(2.2, 7, 0);
  pedestal(5, 11.5, 1);
  pedestal(2.2, 12, 2);
  pedestal(-4.5, -2.5, 1);
  pedestal(4.5, -2.5, 0);

  const crateMat = K.mat({ map: crateTex });
  const cardMat = K.mat({ map: cardTex });
  const tableMat = K.mat('#8a5a2e');
  const tableMat2 = K.mat('#6b4522');
  K.box(-5.6, 0.44, 6.8, 0.88, 0.88, 0.88, crateMat);
  K.box(-4.82, 0.37, 7.3, 0.74, 0.74, 0.74, crateMat);
  K.box(-5.6, 1.17, 6.8, 0.6, 0.58, 0.6, cardMat, { ry: 0.18 });
  K.box(-6.3, 0.31, 7.85, 0.62, 0.62, 0.62, cardMat, { ry: -0.12 });
  K.box(-6.05, 0.36, 9.2, 0.72, 0.72, 0.72, cardMat, { ry: -0.3 });

  K.cyl(-2, 0.75, 12.5, 0.42, 0.6, 1.5, clothMat, { solid: true }).userData.kletterfrei = true;
  const geistKopf = K.cyl(-2, 1.8, 12.5, 0.42, 0.42, 0.6, clothMat, { solid: true });
  geistKopf.visible = false;
  geistKopf.userData.kletterfrei = true;
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), clothMat);
  ghost.position.set(-2, 1.65, 12.5);
  K.group.add(ghost);

  for (let i = 0; i < 3; i++) {
    const lean = K.plane(-3.2 + i * 1.15, 0.6, 13.68 - i * 0.06, 0.95, 1.25, K.mat({ map: backTex }), { ry: Math.PI });
    lean.rotation.x = 0.16;
  }

  K.box(-5.4, 0.44, 11, 1.8, 0.09, 0.9, tableMat);
  K.box(-6.1, 0.2, 11, 0.1, 0.4, 0.8, tableMat2, { solid: false });
  K.box(-4.7, 0.2, 11, 0.1, 0.4, 0.8, tableMat2, { solid: false });
  for (let i = 0; i < 4; i++) K.cyl(-6 + i * 0.42, 0.56, 10.8 + (i % 2) * 0.35, 0.09, 0.09, 0.16, K.mat(artPal[i]));

  const eLegL = K.box(-3.7, 0.85, 9.1, 0.06, 1.7, 0.06, darkWood, { solid: false });
  eLegL.rotation.z = 0.14;
  const eLegR = K.box(-3.3, 0.85, 9.1, 0.06, 1.7, 0.06, darkWood, { solid: false });
  eLegR.rotation.z = -0.14;
  const eLegB = K.box(-3.5, 0.8, 9.35, 0.06, 1.6, 0.06, darkWood, { solid: false });
  eLegB.rotation.x = -0.24;
  K.box(-3.5, 0.72, 9.04, 0.62, 0.07, 0.1, darkWood, { solid: false });
  const canv = K.plane(-3.5, 1.18, 9.02, 0.82, 1.02, K.mat({ map: easelTex }), { ry: Math.PI });
  canv.rotation.x = 0.1;

  const plant = (x, z) => {
    K.cyl(x, 0.3, z, 0.26, 0.2, 0.6, K.mat('#9a5a3a'), { solid: true });
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), K.mat('#3e6a35'));
    f.position.set(x, 0.95, z);
    K.group.add(f);
    const block = K.box(x, 0.685, z, 0.8, 1.37, 0.8, K.mat('#3e6a35'));
    block.visible = false;
    block.userData.kletterfrei = true;
  };
  plant(-7.65, -6.65);
  plant(7.65, 4.5);
  plant(-16.65, 0.6);
  plant(16.65, -0.6);
  plant(6.65, 13.65);

  const sconce = (x, z, ry) => {
    const dx = Math.sin(ry) * 0.22;
    const dz = Math.cos(ry) * 0.22;
    K.box(x + dx * 0.6, 2.9, z + dz * 0.6, 0.1, 0.3, 0.1, brassMat, { solid: false });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glowMat);
    b.position.set(x + dx, 3.1, z + dz);
    K.group.add(b);
  };
  sconce(-8.9, -3.15, 0);
  sconce(-8.9, 1.15, Math.PI);
  sconce(8.9, -1.15, 0);
  sconce(8.9, 3.15, Math.PI);
  sconce(-2.15, -8.5, Math.PI / 2);
  sconce(2.15, -8.5, -Math.PI / 2);
  sconce(-7.15, 9.5, Math.PI / 2);
  sconce(7.15, 9.5, -Math.PI / 2);
  sconce(-4, -15.15, 0);
  sconce(4, -15.15, 0);

  const chandelier = (x, z, r, n) => {
    K.cyl(x, 4.05, z, 0.022, 0.022, 0.9, darkWood);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 20), brassMat);
    ring.position.set(x, 3.6, z);
    ring.rotation.x = Math.PI / 2;
    K.group.add(ring);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const cx = x + Math.cos(a) * r;
      const cz = z + Math.sin(a) * r;
      K.cyl(cx, 3.72, cz, 0.03, 0.03, 0.22, K.mat('#e8e2d0'));
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glowMat);
      fl.position.set(cx, 3.88, cz);
      K.group.add(fl);
    }
  };
  if (!W) chandelier(0, -1, 0.85, 6);
  chandelier(0, -12.5, 0.6, 5);
  chandelier(-3.5, 9.5, 0.5, 4);
  chandelier(3.5, 9.5, 0.5, 4);

  const doorPost = (x, z) => {
    K.box(x - 0.92, 1.35, z, 0.14, 2.7, 0.44, darkWood, { solid: false });
    K.box(x + 0.92, 1.35, z, 0.14, 2.7, 0.44, darkWood, { solid: false });
    K.box(x, 2.62, z, 1.98, 0.16, 0.44, darkWood, { solid: false });
  };
  doorPost(-3.8, 5);
  doorPost(3.8, 5);

  pedestal(-15.2, -12.2, 1);
  pedestal(-9.4, -12.2, 2);
  pedestal(-15.2, -5.8, 2);
  pedestal(-9.4, -5.8, 0);
  K.box(-12.2, 0.2, -9.2, 1.8, 0.4, 1.8, marbleMat);
  K.box(-12.2, 0.85, -9.2, 0.5, 0.9, 0.5, stoneMat).userData.kletterfrei = true;
  const ringSockel = K.box(-12.2, 1.95, -9.2, 1.4, 3.1, 1.4, stoneMat);
  ringSockel.visible = false;
  ringSockel.userData.kletterfrei = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 10, 28), bronzeMat);
  ring.position.set(-12.2, 2.2, -9.2);
  ring.rotation.y = 0.6;
  K.group.add(ring);
  rope(-13.7, -10.7, -10.7, -10.7);
  rope(-13.7, -7.7, -10.7, -7.7);
  bench(-12.2, -13.9);
  hang(-17.15, -6.5, Math.PI / 2, 1.4, 1.1, 4);
  hang(-17.15, -12.2, Math.PI / 2, 1.7, 1.7, 0, 1.4);
  hang(-12.2, -15.15, 0, 2.2, 1.3, 1);
  hang(-9.2, -15.15, 0, 1.3, 1.0, 3);
  win(-17.15, -9.2, Math.PI / 2);
  sconce(-17.15, -14, Math.PI / 2);
  sconce(-17.15, -4.5, Math.PI / 2);
  sconce(-15, -15.15, 0);
  chandelier(-12.2, -9.2, 0.7, 6);
  rug(-12.2, -9.2, 4.2, 4.2);
  plant(-16.65, -14.65);
  plant(-8.65, -4.0);
  const splashTex = K.canvasTex(128, 128, (c) => { c.fillStyle = '#f0ece2'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 26; i++) { c.fillStyle = artPal[i % 7]; c.beginPath(); c.arc(rnd() * 128, rnd() * 128, 5 + rnd() * 12, 0, 7); c.fill(); } });
  K.plane(12.2, 0.014, -8.2, 5, 5, K.mat({ map: splashTex }), { rx: -Math.PI / 2 });
  K.box(12.4, 0.5, -8.2, 1.0, 1.0, 1.0, K.mat(artPal[0]));
  K.box(12.85, 1.4, -7.55, 0.8, 0.8, 0.8, K.mat(artPal[1]), { ry: 0.5 });
  K.box(11.9, 2.1, -8.65, 0.6, 0.6, 0.6, K.mat(artPal[2]), { ry: -0.4 });
  hang(17.15, -8.2, -Math.PI / 2, 3.0, 2.2, 5, 2.0);
  hang(12.2, -15.15, 0, 3.0, 2.0, 1, 1.9);
  hang(9.3, -15.15, 0, 1.3, 1.0, 4, 2.35, 7);
  hang(15.3, -15.15, 0, 1.3, 1.0, 2);
  const neonTex = K.canvasTex(256, 64, (c) => { c.fillStyle = '#12101f'; c.fillRect(0, 0, 256, 64); c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ff4fa3'; c.shadowBlur = 16; c.fillStyle = '#ff4fa3'; c.fillText('MODERN', 128, 33); c.shadowBlur = 0; c.fillStyle = '#ffffff'; c.font = 'bold 38px sans-serif'; c.fillText('MODERN', 128, 33); });
  K.plane(12.2, 3.75, -14.98, 2.6, 0.65, K.mat({ map: neonTex, emissiveMap: neonTex, emissive: 0xffffff, emissiveIntensity: 0.6 }));
  for (const [bx, bz, col] of [[9.8, -5.5, artPal[3]], [11.0, -4.6, artPal[4]], [9.2, -4.2, artPal[5]]]) K.cyl(bx, 0.24, bz, 0.5, 0.42, 0.48, K.mat(col), { solid: true, seg: 12 });
  pedestal(15.5, -3.5, 1);
  pedestal(15.5, -13.0, 2);
  bench(12.2, -12.6);
  win(17.15, -12.5, -Math.PI / 2);
  win(17.15, -4.0, -Math.PI / 2);
  for (const lx of [10, 14.4]) K.plane(lx, WH - 0.02, -8.2, 0.3, 8, glowMat, { rx: Math.PI / 2, solid: false });
  K.box(-15.2, 0.5, 6, 1.2, 1.0, 5.0, darkWood);
  K.box(-15.2, 1.03, 6, 1.3, 0.06, 5.1, tableMat, { solid: false });
  K.box(-15.2, 1.3, 4.6, 0.9, 0.48, 1.3, K.mat({ color: '#cfe0ea', transparent: true, opacity: 0.3 }), { solid: false });
  for (const [cx, cz, col] of [[-15.35, 4.2, '#e8c95a'], [-15.05, 4.9, '#c73a2a'], [-15.35, 5.0, '#8a5a2e']]) K.cyl(cx, 1.15, cz, 0.16, 0.16, 0.18, K.mat(col), { solid: false, seg: 12 });
  K.box(-16.85, 1.7, 6, 0.3, 0.06, 4.0, darkWood, { solid: false });
  for (let i = 0; i < 6; i++) K.cyl(-16.85, 1.88, 4.3 + i * 0.68, 0.06, 0.06, 0.3, K.mat(artPal[i]), { solid: false, seg: 8 });
  const menuTex = K.canvasTex(128, 96, (c) => { c.fillStyle = '#141018'; c.fillRect(0, 0, 128, 96); c.fillStyle = '#e8c95a'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.fillText('MENU', 64, 20); c.font = '11px sans-serif'; c.textAlign = 'left'; c.fillStyle = '#f0f2f4'; (W ? ['COCOA   2.-', 'COOKIES 3.-', 'PUNCH   2.5', 'STOLLEN 3.-'] : ['COFFEE  2.-', 'CAKE    3.-', 'TEA     2.-', 'JUICE   2.5']).forEach((t, i) => c.fillText(t, 14, 40 + i * 14)); });
  K.plane(-16.98, 2.9, 6.3, 1.5, 1.1, K.mat({ map: menuTex }), { ry: Math.PI / 2 });
  const cafeTisch = (x, z) => {
    K.cyl(x, 0.76, z, 0.5, 0.5, 0.05, tableMat, { solid: false, seg: 14 });
    K.cyl(x, 0.38, z, 0.05, 0.05, 0.72, darkWood, { solid: false });
    K.cyl(x, 0.03, z, 0.28, 0.28, 0.06, darkWood, { solid: false, seg: 12 });
    K.box(x, 0.4, z, 1.0, 0.8, 1.0, tableMat).visible = false;
    for (const dx of [-0.68, 0.68]) {
      K.box(x + dx, 0.23, z, 0.42, 0.46, 0.42, K.mat('#7a3030'));
      K.box(x + dx + (dx < 0 ? -0.19 : 0.19), 0.7, z, 0.04, 0.5, 0.42, darkWood, { solid: false });
    }
  };
  cafeTisch(-12.4, 4.4);
  cafeTisch(-9.6, 6.6);
  cafeTisch(-12.4, 9.0);
  cafeTisch(-9.6, 11.6);
  const cafeTex = K.canvasTex(256, 64, (c) => { c.fillStyle = '#4a3320'; c.fillRect(0, 0, 256, 64); c.strokeStyle = '#b89040'; c.lineWidth = 3; c.strokeRect(4, 4, 248, 56); c.fillStyle = '#e8c95a'; c.font = 'bold 34px serif'; c.textAlign = 'center'; c.fillText('CAFÉ', 128, 45); });
  K.plane(-12.5, 3.55, 1.31, 1.8, 0.5, K.mat({ map: cafeTex }));
  hang(-17.15, 12.2, Math.PI / 2, 1.4, 1.1, 4, 2.35, 8);
  hang(-10, 14.15, Math.PI, 1.7, 1.7, 2, 1.4, 10);
  win(-17.15, 9.5, Math.PI / 2);
  chandelier(-11, 8, 0.6, 5);
  plant(-16.65, 13.65);
  plant(-8.65, 2.0);
  sconce(-17.15, 3.5, Math.PI / 2);
  sconce(-15, 14.15, Math.PI);
  const dunkelMat = K.mat('#1c1a1e');
  K.box(9.9, WH / 2, 3.36, 3.2, WH, 0.12, dunkelMat);
  K.box(15.25, WH / 2, 3.36, 3.5, WH, 0.12, dunkelMat);
  K.box(12.5, 3.65, 3.36, 2.0, 1.9, 0.12, dunkelMat);
  K.box(16.94, WH / 2, 8.65, 0.12, WH, 11.0, dunkelMat);
  K.box(12.15, WH / 2, 13.94, 9.7, WH, 0.12, dunkelMat);
  K.box(8.36, WH / 2, 4.285, 0.12, WH, 1.97, dunkelMat);
  K.box(7.86, WH / 2, 5.21, 1.12, WH, 0.12, dunkelMat);
  K.box(7.36, WH / 2, 7.575, 0.12, WH, 4.85, dunkelMat);
  K.box(7.36, WH / 2, 13.0, 0.12, WH, 2.0, dunkelMat);
  K.box(7.36, 3.65, 11, 0.12, 1.9, 2.0, dunkelMat);
  const fotoTex = (i) => K.canvasTex(96, 72, (c) => {
    c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, 96, 72); c.fillStyle = '#2a2a2e'; c.fillRect(6, 6, 84, 60);
    if (i === 0) { c.fillStyle = '#9a9a9e'; for (let b = 0; b < 7; b++) c.fillRect(8 + b * 12, 30 + (b % 3) * 8, 9, 36); c.fillStyle = '#d8d8dc'; c.beginPath(); c.arc(70, 20, 6, 0, 7); c.fill(); }
    else if (i === 1) { c.fillStyle = '#c8c8cc'; c.beginPath(); c.arc(48, 30, 13, 0, 7); c.fill(); c.fillRect(30, 44, 36, 22); c.fillStyle = '#2a2a2e'; c.fillRect(42, 24, 4, 4); c.fillRect(52, 24, 4, 4); }
    else { c.fillStyle = '#b0b0b4'; c.beginPath(); c.moveTo(6, 60); c.lineTo(30, 24); c.lineTo(48, 44); c.lineTo(66, 18); c.lineTo(90, 60); c.closePath(); c.fill(); c.fillStyle = '#e8e8ec'; c.fillRect(6, 60, 84, 6); }
  });
  const tafel = (x, z, ry, i) => {
    K.box(x, 1.4, z, 3.0, 2.8, 0.2, dunkelMat, { ry });
    for (const s of [-1, 1]) for (const o of [-0.8, 0.8]) K.plane(x + Math.cos(ry) * o + Math.sin(ry) * s * 0.11, 1.5, z - Math.sin(ry) * o + Math.cos(ry) * s * 0.11, 1.2, 0.9, K.mat({ map: fotoTex((i + (o > 0 ? 1 : 0) + (s > 0 ? 0 : 2)) % 3) }), { ry: ry + (s < 0 ? Math.PI : 0) });
    K.plane(x, WH - 0.02, z, 1.4, 0.35, glowMat, { rx: Math.PI / 2, solid: false });
  };
  tafel(10.2, 6.5, 0.3, 0);
  tafel(14.2, 8.5, -0.35, 1);
  tafel(10.8, 11.0, 0.2, 2);
  for (const [px, pz, i] of [[9.5, 3.43, 1], [15.2, 3.43, 2]]) K.plane(px, 2.0, pz, 1.6, 1.2, K.mat({ map: fotoTex(i) }));
  K.plane(16.87, 2.0, 6.5, 1.6, 1.2, K.mat({ map: fotoTex(0) }), { ry: -Math.PI / 2 });
  K.box(15.45, 0.45, 12.6, 2.9, 0.9, 0.8, darkWood);
  for (const [tx, col] of [[14.5, '#c73a2a'], [15.3, '#e8e6e0'], [16.1, '#8a94a0']]) K.box(tx, 0.93, 12.6, 0.6, 0.06, 0.45, K.mat(col), { solid: false });
  const rotlicht = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), K.mat({ color: '#ff3a2a', emissive: 0xff2a1a, emissiveIntensity: 1.4 }));
  rotlicht.position.set(15.3, 2.3, 12.6);
  K.group.add(rotlicht);
  K.cyl(15.3, 3.45, 12.6, 0.012, 0.012, 2.3, darkWood, { solid: false });
  const leine = K.cyl(12.5, 2.35, 13.86, 0.01, 0.01, 4.0, K.mat('#e8e6e0'), { solid: false });
  leine.rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) K.plane(11.2 + i * 0.85, 2.08, 13.87, 0.36, 0.48, K.mat({ map: fotoTex(i % 3) }), { ry: Math.PI });
  const fotoSchild = K.canvasTex(256, 48, (c) => { c.fillStyle = '#1c1a1e'; c.fillRect(0, 0, 256, 48); c.fillStyle = '#f0f2f4'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText('PHOTOGRAPHY', 128, 34); });
  K.plane(12.5, 3.55, 3.43, 2.6, 0.5, K.mat({ map: fotoSchild }));
  bench(15.2, 5.3);
  K.plane(15.3, WH - 0.02, 12.6, 1.2, 0.35, K.mat({ color: '#ff6a5a', emissive: 0xff3a2a, emissiveIntensity: 0.9 }), { rx: Math.PI / 2, solid: false });
  const winterS = W ? galerieWinter(K, { cafeTische: [[-12.4, 4.4], [-9.6, 6.6], [-12.4, 9.0], [-9.6, 11.6]] }) : null;
  const level = K.finish({
    name: 'GALLERY',
    farbenBuendeln: true,
    bg: 0x1f2029,
    roofY: WH,
    thumb: { pos: [6, 2.5, 3.6], look: [-4, 0.9, -6] },
    colors: ['#2c3018', '#4a3320', '#77572f', '#c73a2a', '#2e7dd2', '#e0a32e', '#d8d2c2'],
    playArea: { x0: -16.8, x1: 16.8, z0: -14.8, z1: 13.8 },
    spawnPoints: [
      [-5, -4, 0], [5, -4, 0], [-5, 2.5, 0], [5, 2.5, 0], W ? [2.6, -1.0, 0] : [0, 0, 0],
      [-4, -12.5, 0], [4, -12.5, 0], [0, -13.5, 0], [-13, -1, 0], [13, 1, 0],
      [-3.9, 8.2, 0], [-3, 12.5, 0], [4.5, 8, 0], [3, 12.5, 0],
      [-12.2, -6.8, 0], [-15.2, -9.2, 0], [-9.4, -9.2, 0], [10.6, -6.4, 0], [15, -10, 0], [9.5, -12.5, 0],
      [-11, 3, 0], [-15, 11.5, 0], [12.5, 5.5, 0], [12, 12.5, 0],
    ],
    patrol: [
      [0, -8.5], [0, -12], [-4.5, -13], [4.5, -13], [0, -8.5],
      [-4, -4], [-12, -1], [-16, -1], [-4, 3], [-3.8, 4.2], [-3.8, 6.5],
      [-4.5, 10], [-0.9, 12.6], [1.5, 12.6], [4.5, 10], [3.8, 6.5],
      [3.8, 4.2], [5, 1], [12, 1], [16, 1], W ? [-2.6, -1.0] : [0, -1],
      [-12.5, -4.5], [-12.2, -6.8], [-15, -9.2], [-12.2, -12.5], [-9.4, -10.5], [-9.4, -8], [-12.5, -12.5],
      [12.5, -2.5], [10, -6.5], [12.2, -11], [15.5, -8.2], [9.5, -12.5], [9.5, -8.6], [12.5, -11.6],
      [-12.5, 2.5], [-11, 6.5], [-14, 8], [-11, 12.5], [-8.5, 12.4],
      [12.5, 4.5], [12.5, 8], [9, 9], [15.5, 11], [8.5, 11],
    ],
    seekerSpawn: [0, -8.5, 0],
    hideSpots: [
      { x: 0.5, z: -14.55, ry: 0, colors: ['#1e2a4a', '#e8e4c8'], q: 0.85, cy: 1.0 },
      { x: -5, z: -6.8, ry: 0, colors: ['#9db8d4', '#37522c'], q: 0.8, cy: 0.85 },
      { x: 5, z: -6.8, ry: 0, colors: ['#e8a05a', '#2e3550'], q: 0.8, cy: 0.85 },
      { x: -7.8, z: -5, ry: Math.PI / 2, colors: ['#565138', '#c9a582'], q: 0.75 },
      { x: 7.8, z: -2.4, ry: -Math.PI / 2, colors: ['#2e2a20', '#5a4328'], q: 0.75 },
      { x: -15.2, z: 0.8, ry: Math.PI, colors: ['#1e2a4a', '#e8e4c8'], q: 0.78, cy: 0.85 },
      { x: 14.5, z: -0.8, ry: 0, colors: ['#565138', '#c9a582'], q: 0.75 },
      { x: -5.8, z: 5.5, ry: 0, colors: ['#e4ded0', '#c73a2a', '#2e7dd2'], q: 0.8, cy: 0.85 },
      { x: 6.85, z: 8.0, ry: -Math.PI / 2, colors: ['#e8a05a', '#2e3550'], q: 0.78, cy: 0.85 },
      { x: -7.55, z: 1.55, ry: Math.PI / 2, colors: ['#6e675c'], q: 0.75 },
      { x: 0, z: -0.9, ry: 0.4, floor: 1, colors: ['#6e2725'], q: 0.75 },
      { x: 0.5, z: -12.4, ry: 2.2, floor: 1, colors: ['#6e2725'], q: 0.72 },
      { x: 3.8, z: 9.2, ry: 0.9, floor: 1, colors: ['#6e2725'], q: 0.7 },
      { x: -3.5, z: -1.5, ry: 1.9, floor: 1, colors: ['#77572f'], q: 0.62 },
      { x: -3, z: 11.5, ry: 0.5, floor: 1, colors: ['#77572f'], q: 0.62 },
      { x: -16.75, z: -1, ry: Math.PI / 2, colors: ['#4a3320'], q: 0.7 },
      { x: 16.75, z: 1, ry: -Math.PI / 2, colors: ['#4a3320'], q: 0.7 },
      { x: -6.85, z: 7.2, ry: Math.PI / 2, colors: ['#4a3320'], q: 0.68 },
      { x: -6.9, z: -12, ry: Math.PI / 2, colors: ['#4a3320'], q: 0.65 },
      { x: 7.9, z: 3.5, ry: -Math.PI / 2, colors: ['#4a3320'], q: 0.62 },
      { x: 9.8, z: 2.85, ry: Math.PI, colors: ['#4a3320'], q: 0.62 },
      { x: -4.6, z: 13.85, ry: Math.PI, colors: ['#4a3320'], q: 0.6 },
      { x: -1.78, z: -8.6, ry: Math.PI / 2, colors: ['#4a3320'], q: 0.58 },
      { x: 6.75, z: -12, ry: -Math.PI / 2, colors: ['#4a3320'], q: 0.6 },
      { x: 2.5, z: 13.85, ry: Math.PI, colors: ['#4a3320'], q: 0.6 },
      { x: 0, z: 4.72, ry: Math.PI, colors: ['#4a3320'], q: 0.55 },
      { x: -12.2, z: -10.55, ry: 0, colors: ['#d8d2c8'], q: 0.72 },
      { x: -16.75, z: -6.5, ry: Math.PI / 2, colors: ['#2e2a20', '#5a4328'], q: 0.74 },
      { x: -12.2, z: -14.75, ry: 0, colors: ['#1e2a4a', '#e8e4c8'], q: 0.78 },
      { x: 16.75, z: -8.2, ry: -Math.PI / 2, colors: ['#e4ded0', '#c73a2a', '#2e7dd2'], q: 0.8 },
      { x: 12.2, z: -14.75, ry: 0, colors: ['#9db8d4', '#37522c'], q: 0.78 },
      { x: 12.4, z: -8.95, ry: 0, colors: ['#c73a2a'], q: 0.74 },
      { x: -14.4, z: 6.0, ry: -Math.PI / 2, colors: ['#3a2a1a'], q: 0.74 },
      { x: -16.75, z: 12.2, ry: Math.PI / 2, colors: ['#2e2a20', '#5a4328'], q: 0.72 },
      { x: 10.2, z: 6.0, ry: 0.3, colors: ['#1c1a1e'], q: 0.82 },
      { x: 14.2, z: 9.0, ry: -0.35 + Math.PI, colors: ['#1c1a1e'], q: 0.82 },
      { x: 10.8, z: 11.5, ry: 0.2 + Math.PI, colors: ['#1c1a1e'], q: 0.8 },
      { x: 15.3, z: 11.95, ry: 0, colors: ['#3a2a1a'], q: 0.72 },
      { x: 16.7, z: 10.5, ry: -Math.PI / 2, colors: ['#1c1a1e'], q: 0.78 },
    ].filter((sp) => !W || Math.hypot(sp.x, sp.z + 1) > 1.8).concat(winterS ? winterS.verstecke : []),
  });
  if (winterS) winterS.abschluss(level, { glanz: 0.85 });
  return level;
}

export function buildCinemaMap() {
  const K = createKit();
  const WH = 5.2;
  const W = winterDeko();

  const foyerCarpet = K.canvasTex(256, 256, (c) => {
    c.fillStyle = '#5a1e26';
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const cx = x * 64 + 32, cy = y * 64 + 32;
        c.strokeStyle = '#c9a04a';
        c.lineWidth = 3;
        c.save();
        c.translate(cx, cy);
        c.rotate(Math.PI / 4);
        c.strokeRect(-14, -14, 28, 28);
        c.restore();
        c.fillStyle = '#2a3352';
        c.beginPath();
        c.arc(cx, cy, 6, 0, 7);
        c.fill();
        c.fillStyle = '#c9a04a';
        for (const [ox, oy] of [[-32, 0], [0, -32]]) {
          c.beginPath();
          c.arc(cx + ox, cy + oy, 4, 0, 7);
          c.fill();
        }
      }
    }
  }, 9, 8);

  const saalCarpet = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#1e2230';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#272c3e';
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if ((x + y) % 2 === 0) c.fillRect(x * 16 + 2, y * 16 + 2, 12, 12);
      }
    }
    c.fillStyle = '#3a4058';
    for (let i = 0; i < 10; i++) {
      c.beginPath();
      c.arc((i * 47) % 128, (i * 83) % 128, 2, 0, 7);
      c.fill();
    }
  }, 10, 8);

  const foyerWall = K.canvasTex(256, 512, (c) => {
    c.fillStyle = '#e8dcc4';
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = 'rgba(180,160,120,0.25)';
    for (let x = 0; x < 256; x += 32) c.fillRect(x, 0, 3, 360);
    c.fillStyle = '#c9a04a';
    c.fillRect(0, 356, 256, 8);
    c.fillStyle = '#5a1e26';
    c.fillRect(0, 364, 256, 148);
    for (let x = 0; x < 4; x++) {
      c.strokeStyle = '#c9a04a';
      c.lineWidth = 3;
      c.strokeRect(x * 64 + 8, 376, 48, 112);
      c.strokeStyle = '#7a2e38';
      c.lineWidth = 2;
      c.strokeRect(x * 64 + 14, 382, 36, 100);
    }
    c.fillStyle = '#3a1218';
    c.fillRect(0, 504, 256, 8);
  }, 6, 1);

  const saalWall = K.canvasTex(256, 512, (c) => {
    c.fillStyle = '#26202c';
    c.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 4; x++) {
        c.fillStyle = (x + y) % 2 === 0 ? '#4a2028' : '#3a1a22';
        c.fillRect(x * 64 + 4, y * 64 + 4, 56, 56);
        c.fillStyle = 'rgba(0,0,0,0.25)';
        c.fillRect(x * 64 + 4, y * 64 + 52, 56, 8);
      }
    }
    c.fillStyle = '#141018';
    c.fillRect(0, 500, 256, 12);
  }, 5, 1);

  const foyerCeil = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#d8cfc0';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#c4b8a4';
    c.lineWidth = 4;
    c.strokeRect(6, 6, 116, 116);
    c.fillStyle = '#fff3d0';
    c.beginPath();
    c.arc(64, 64, 18, 0, 7);
    c.fill();
    c.strokeStyle = '#c9a04a';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(64, 64, 24, 0, 7);
    c.stroke();
  }, 6, 3);

  const saalCeil = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#16141c';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#fff8d8';
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.arc((i * 53 + 20) % 128, (i * 71 + 30) % 128, 1.6, 0, 7);
      c.fill();
    }
  }, 6, 4);

  const screenTex = K.canvasTex(256, 96, (c) => {
    if (W) return kinoLeinwand(c);
    const bands = ['#2a1a4a', '#4a2260', '#7a2e6a', '#b04468', '#d86a54', '#e8944a'];
    for (let i = 0; i < 6; i++) {
      c.fillStyle = bands[i];
      c.fillRect(0, i * 12, 256, 13);
    }
    c.fillStyle = '#f0ecd8';
    for (let i = 0; i < 22; i++) c.fillRect((i * 37 + 11) % 256, (i * 17) % 44, 2, 2);
    c.fillStyle = '#e8c95a';
    c.beginPath();
    c.arc(198, 26, 17, 0, 7);
    c.fill();
    c.strokeStyle = '#f0e6d2';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(198, 26, 27, 8, -0.35, 0, 7);
    c.stroke();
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
    c.fillStyle = '#f0f2f4';
    c.beginPath();
    c.moveTo(60, 64);
    c.lineTo(66, 40);
    c.lineTo(72, 64);
    c.fill();
    c.fillStyle = '#e8944a';
    c.beginPath();
    c.moveTo(62, 66);
    c.lineTo(66, 78);
    c.lineTo(70, 66);
    c.fill();
  });

  const posterTex = (i) => K.canvasTex(128, 184, (c) => {
    c.fillStyle = '#f0e6d2';
    c.fillRect(0, 0, 128, 184);
    c.strokeStyle = '#26202c';
    c.lineWidth = 3;
    c.strokeRect(3, 3, 122, 178);
    const title = (txt, bg, fg) => {
      c.fillStyle = bg;
      c.fillRect(8, 140, 112, 24);
      c.fillStyle = fg;
      c.font = 'bold 15px sans-serif';
      c.textAlign = 'center';
      c.fillText(txt, 64, 157);
      c.fillStyle = '#9a9488';
      for (let s = 0; s < 5; s++) {
        c.fillRect(12 + s * 22, 169, 14 + (s * 7) % 8, 3);
        c.fillRect(12 + s * 22, 174, 10 + (s * 5) % 8, 3);
      }
    };
    if (i >= 6) return winterPlakat(c, i - 6, title);
    if (i === 0) {
      c.fillStyle = '#0d1226';
      c.fillRect(8, 8, 112, 132);
      c.fillStyle = '#1e1a3e';
      c.fillRect(8, 80, 112, 60);
      c.fillStyle = '#f0ecd8';
      for (let s = 0; s < 30; s++) c.fillRect(11 + (s * 29) % 106, 11 + (s * 17) % 120, 2, 2);
      c.fillStyle = '#7a2e6a';
      c.beginPath();
      c.arc(100, 128, 34, 0, 7);
      c.fill();
      c.fillStyle = '#a04488';
      c.beginPath();
      c.arc(92, 118, 10, 0, 7);
      c.fill();
      c.strokeStyle = '#c73a2a';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(20, 100);
      c.lineTo(58, 60);
      c.moveTo(30, 116);
      c.lineTo(64, 80);
      c.stroke();
      for (const [rx, ry2, a] of [[44, 40, 0.4], [78, 62, -0.25]]) {
        c.save();
        c.translate(rx, ry2);
        c.rotate(a);
        c.fillStyle = '#dfe8ee';
        c.beginPath();
        c.moveTo(0, -16);
        c.lineTo(7, 6);
        c.lineTo(-7, 6);
        c.fill();
        c.fillStyle = '#2e7dd2';
        c.beginPath();
        c.arc(0, -4, 3, 0, 7);
        c.fill();
        c.fillStyle = '#e8944a';
        c.beginPath();
        c.moveTo(-5, 7);
        c.lineTo(0, 18);
        c.lineTo(5, 7);
        c.fill();
        c.restore();
      }
      title('SPACE WARS', '#141a2e', '#e8c95a');
    } else if (i === 1) {
      c.fillStyle = '#2e8a8a';
      c.fillRect(8, 8, 112, 132);
      c.fillStyle = '#1e6a6a';
      c.fillRect(8, 100, 112, 40);
      c.fillStyle = '#e05a8a';
      c.beginPath();
      c.arc(64, 74, 32, 0, 7);
      c.arc(40, 96, 18, 0, 7);
      c.arc(88, 94, 19, 0, 7);
      c.fill();
      c.fillStyle = '#f0a0c0';
      c.beginPath();
      c.arc(54, 62, 9, 0, 7);
      c.fill();
      c.fillStyle = '#141018';
      c.beginPath();
      c.arc(54, 68, 5, 0, 7);
      c.arc(76, 68, 5, 0, 7);
      c.fill();
      c.fillStyle = '#f0f2f4';
      c.beginPath();
      c.arc(55, 66, 2, 0, 7);
      c.arc(77, 66, 2, 0, 7);
      c.fill();
      c.fillStyle = '#141018';
      c.fillRect(56, 86, 18, 4);
      title('THE BLOB', '#8a1e4a', '#f0a0c0');
    } else if (i === 2) {
      c.fillStyle = '#26202c';
      c.fillRect(8, 8, 112, 132);
      const cols = ['#c73a2a', '#2e7dd2', '#e0a32e', '#3e9e4f', '#8b5fd9'];
      for (let s = 0; s < 5; s++) {
        const sx = 22 + s * 20;
        const sy = 40 + (s % 2) * 34;
        c.fillStyle = cols[s];
        c.beginPath();
        c.arc(sx, sy, 11 + (s % 3) * 3, 0, 7);
        c.fill();
        c.fillRect(sx - 2, sy, 4, 34 + (s % 2) * 16);
      }
      c.fillStyle = '#e8dcc4';
      c.fillRect(70, 96, 34, 8);
      c.fillStyle = '#8a5a2e';
      c.fillRect(102, 94, 12, 12);
      c.fillStyle = '#c73a2a';
      c.beginPath();
      c.arc(64, 122, 7, 0, 7);
      c.fill();
      title('PAINT NIGHT', '#3a1218', '#e0a32e');
    } else if (i === 3) {
      c.fillStyle = '#e8c95a';
      c.fillRect(8, 8, 112, 132);
      c.fillStyle = '#26202c';
      for (let s = 0; s < 7; s++) {
        c.save();
        c.translate(14 + s * 17, 16);
        c.rotate(0.7);
        c.fillRect(0, 0, 8, 18);
        c.restore();
      }
      c.fillStyle = '#8a94a0';
      c.fillRect(40, 40, 48, 40);
      c.fillRect(48, 84, 32, 36);
      c.fillStyle = '#6a747e';
      c.fillRect(40, 40, 48, 8);
      c.fillStyle = '#c73a2a';
      c.beginPath();
      c.arc(54, 60, 6, 0, 7);
      c.arc(74, 60, 6, 0, 7);
      c.fill();
      c.fillStyle = '#26202c';
      for (let s = 0; s < 5; s++) c.fillRect(48 + s * 7, 70, 4, 6);
      c.fillStyle = '#8a94a0';
      c.fillRect(60, 28, 8, 12);
      c.fillStyle = '#c73a2a';
      c.beginPath();
      c.arc(64, 26, 4, 0, 7);
      c.fill();
      title('R O B O', '#26202c', '#e8c95a');
    } else if (i === 4) {
      c.fillStyle = '#1e4e7a';
      c.fillRect(8, 8, 112, 132);
      c.fillStyle = '#e8944a';
      c.beginPath();
      c.arc(64, 46, 20, 0, 7);
      c.fill();
      c.fillStyle = '#63d0e8';
      c.fillRect(8, 96, 112, 44);
      c.strokeStyle = '#2e7dd2';
      c.lineWidth = 4;
      c.beginPath();
      for (let x = 8; x <= 120; x += 4) {
        const y = 100 + Math.sin(x * 0.2) * 4;
        if (x === 8) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
      c.fillStyle = '#26303a';
      c.beginPath();
      c.moveTo(44, 100);
      c.lineTo(64, 58);
      c.lineTo(76, 100);
      c.fill();
      c.fillStyle = '#141a2e';
      c.beginPath();
      c.moveTo(90, 90);
      c.lineTo(112, 84);
      c.lineTo(108, 96);
      c.fill();
      title('SHARK 3', '#0d2438', '#63d0e8');
    } else {
      c.fillStyle = '#f0f2f4';
      c.fillRect(8, 8, 112, 132);
      c.strokeStyle = '#159a4a';
      c.lineWidth = 6;
      c.strokeRect(26, 28, 76, 106);
      c.strokeStyle = '#0d6a32';
      c.lineWidth = 2;
      c.strokeRect(31, 33, 66, 96);
      c.strokeStyle = '#159a4a';
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.fillStyle = '#159a4a';
      c.beginPath();
      c.arc(74, 52, 11, 0, 7);
      c.fill();
      c.beginPath();
      c.moveTo(68, 66);
      c.lineTo(58, 92);
      c.moveTo(66, 70);
      c.lineTo(86, 82);
      c.moveTo(65, 74);
      c.lineTo(44, 68);
      c.moveTo(58, 92);
      c.lineTo(82, 110);
      c.moveTo(58, 92);
      c.lineTo(38, 116);
      c.stroke();
      c.strokeStyle = '#a8d8b8';
      c.lineWidth = 3;
      for (let s = 0; s < 3; s++) {
        c.beginPath();
        c.moveTo(16, 50 + s * 22);
        c.lineTo(34, 50 + s * 22);
        c.stroke();
      }
      title('MOTION MAN', '#159a4a', '#f0f2f4');
    }
  });

  const curtainTex = K.canvasTex(128, 256, (c) => {
    for (let x = 0; x < 128; x += 16) {
      const g = (x / 16) % 2 === 0;
      c.fillStyle = g ? '#8a1e28' : '#6a141e';
      c.fillRect(x, 0, 16, 256);
      c.fillStyle = 'rgba(255,180,180,0.12)';
      c.fillRect(x + 2, 0, 4, 256);
    }
    c.fillStyle = '#c9a04a';
    c.fillRect(0, 0, 128, 10);
  });

  const menuTex = K.canvasTex(256, 96, (c) => {
    c.fillStyle = '#141018';
    c.fillRect(0, 0, 256, 96);
    c.strokeStyle = '#c9a04a';
    c.lineWidth = 3;
    c.strokeRect(4, 4, 248, 88);
    c.fillStyle = '#e8c95a';
    c.font = 'bold 16px sans-serif';
    c.textAlign = 'left';
    c.fillText('MENU', 14, 24);
    c.font = '11px sans-serif';
    c.fillStyle = '#f0e6d2';
    const items = [['POPCORN', '4.-'], ['SODA', '3.-'], ['CANDY', '2.-'], ['COMBO', '7.-']];
    for (let i = 0; i < 4; i++) {
      c.fillText(items[i][0], 14, 44 + i * 13);
      c.fillText(items[i][1], 214, 44 + i * 13);
    }
    c.fillStyle = '#e0a32e';
    c.beginPath();
    c.arc(120, 22, 9, 0, 7);
    c.fill();
  });

  const popSignTex = K.canvasTex(128, 32, (c) => {
    c.fillStyle = '#8a1e28';
    c.fillRect(0, 0, 128, 32);
    c.strokeStyle = '#c9a04a';
    c.lineWidth = 2;
    c.strokeRect(2, 2, 124, 28);
    c.fillStyle = '#e8c95a';
    c.font = 'bold 15px sans-serif';
    c.textAlign = 'center';
    c.fillText('POPCORN', 64, 22);
  });

  const candyTex = K.canvasTex(192, 64, (c) => {
    c.fillStyle = '#3a3440';
    c.fillRect(0, 0, 192, 64);
    const cols = ['#c73a2a', '#2e7dd2', '#e0a32e', '#3e9e4f', '#8b5fd9', '#e05a8a'];
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 6; x++) {
        c.fillStyle = cols[(x + y * 3) % 6];
        c.fillRect(x * 32 + 4, y * 32 + 4, 24, 24);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(x * 32 + 6, y * 32 + 6, 20, 6);
      }
    }
  });

  const exitTex = K.canvasTex(64, 32, (c) => {
    c.fillStyle = '#0d2a14';
    c.fillRect(0, 0, 64, 32);
    c.fillStyle = '#4ade80';
    c.font = 'bold 18px sans-serif';
    c.textAlign = 'center';
    c.fillText('EXIT', 32, 23);
  });

  const nowTex = K.canvasTex(256, 48, (c) => {
    c.fillStyle = '#141018';
    c.fillRect(0, 0, 256, 48);
    c.strokeStyle = '#e8c95a';
    c.lineWidth = 3;
    c.strokeRect(3, 3, 250, 42);
    c.fillStyle = '#e8c95a';
    c.font = 'bold 22px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('NOW SHOWING', 128, 32);
  });

  const ticketTex = K.canvasTex(128, 96, (c) => {
    c.fillStyle = '#5a1e26';
    c.fillRect(0, 0, 128, 96);
    c.fillStyle = '#c9a04a';
    c.font = 'bold 14px sans-serif';
    c.textAlign = 'center';
    c.fillText('TICKETS', 64, 18);
    c.fillStyle = '#2a3340';
    c.fillRect(24, 28, 80, 50);
    c.strokeStyle = '#c9a04a';
    c.lineWidth = 3;
    c.strokeRect(24, 28, 80, 50);
    c.fillStyle = '#8a94a0';
    c.fillRect(34, 70, 60, 5);
  }, 1, 1);

  const arcadeTex = (i) => K.canvasTex(64, 96, (c) => {
    c.fillStyle = i ? '#2a1a4a' : '#14282e';
    c.fillRect(0, 0, 64, 96);
    c.fillStyle = '#0d0d12';
    c.fillRect(8, 10, 48, 40);
    if (i) {
      c.fillStyle = '#e8c95a';
      for (let r = 0; r < 3; r++) {
        for (let x = 0; x < 5; x++) c.fillRect(12 + x * 9, 16 + r * 10, 6, 6);
      }
    } else {
      c.fillStyle = '#2e7dd2';
      for (let r = 0; r < 4; r++) c.fillRect(12, 14 + r * 9, 40, 3);
      c.fillStyle = '#e0a32e';
      c.beginPath();
      c.arc(30, 32, 5, 0, 7);
      c.fill();
    }
    c.fillStyle = '#c73a2a';
    c.beginPath();
    c.arc(22, 66, 5, 0, 7);
    c.fill();
    c.fillStyle = '#3e9e4f';
    c.beginPath();
    c.arc(40, 66, 5, 0, 7);
    c.fill();
    c.fillStyle = '#3a3440';
    c.fillRect(8, 78, 48, 12);
  });

  const foyerFloorMat = K.mat({ map: foyerCarpet });
  const saalFloorMat = K.mat({ map: saalCarpet });
  const foyerWallMat = K.mat({ map: foyerWall });
  const saalWallMat = K.mat({ map: saalWall });
  const seatMat = K.mat('#b02a35');
  const seatDark = K.mat('#8a1e28');
  const armMat = K.mat('#26202c');
  const goldMat = K.mat({ color: '#c9a04a', roughness: 0.5 });
  const darkMat = K.mat('#26202c');
  const glowMat = K.mat({ color: '#ffe9c0', emissive: 0xffd9a0, emissiveIntensity: 1.1 });
  const verschmelzen = (teile) => {
    const pos = [], nor = [], uv = [], idx = [];
    let basis = 0;
    for (const g of teile) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u.getX(i), u.getY(i)); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + basis);
      else for (let i = 0; i < p.count; i++) idx.push(i + basis);
      basis += p.count;
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  };
  const addM = (geo, mat, solid) => { const m = new THREE.Mesh(geo, mat); K.group.add(m); if (solid) K.collisionMeshes.push(m); return m; };

  const fliesenTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#dfe6e8';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#b8c4c8';
    c.lineWidth = 2;
    for (let i = 0; i <= 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); }
    c.fillStyle = '#4fa3c4';
    for (let y = 0; y < 128; y += 64) for (let x = 32; x < 128; x += 64) c.fillRect(x + 2, y + 2, 28, 28);
  }, 8, 8);
  const fliesenWand = K.canvasTex(128, 256, (c) => {
    c.fillStyle = '#eef2f3';
    c.fillRect(0, 0, 128, 256);
    c.strokeStyle = '#c4ced2';
    c.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) { c.beginPath(); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); }
    for (let i = 0; i <= 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke(); }
    c.fillStyle = '#4fa3c4';
    c.fillRect(0, 128, 128, 10);
    c.fillStyle = '#9aa8ae';
    c.fillRect(0, 246, 128, 10);
  }, 6, 1);
  const fliesenMat = K.mat({ map: fliesenTex });
  const fliesenWandMat = K.mat({ map: fliesenWand });
  K.box(0, -0.05, 8.5, 34.6, 0.1, 11.6, foyerFloorMat);
  K.box(0, -0.05, -6, 34.6, 0.1, 18.3, saalFloorMat);
  K.box(-23.75, -0.05, 8.5, 12.9, 0.1, 11.6, fliesenMat);
  K.box(0, -0.05, 19.15, 60.6, 0.1, 10.3, foyerFloorMat);
  K.box(0, WH + 0.05, 8.5, 34.6, 0.1, 11.6, K.mat({ map: foyerCeil }));
  K.box(0, WH + 0.05, -6, 34.6, 0.1, 18.3, K.mat({ map: saalCeil }));
  K.box(-23.75, WH + 0.05, 8.5, 12.9, 0.1, 11.6, K.mat({ map: foyerCeil }));
  K.box(0, WH + 0.05, 19.15, 60.6, 0.1, 10.3, K.mat({ map: foyerCeil }));

  K.box(-11.65, WH / 2, 14.15, 11.3, WH, 0.3, foyerWallMat);
  K.box(11.65, WH / 2, 14.15, 11.3, WH, 0.3, foyerWallMat);
  K.box(0, 4.6, 14.15, 12.2, 1.2, 0.3, foyerWallMat);
  K.box(-17.09, WH / 2, 5.925, 0.18, WH, 6.15, foyerWallMat);
  K.box(-17.24, WH / 2, 5.925, 0.12, WH, 6.15, fliesenWandMat);
  K.box(-17.09, WH / 2, 12.65, 0.18, WH, 3.3, foyerWallMat);
  K.box(-17.24, WH / 2, 12.65, 0.12, WH, 3.3, fliesenWandMat);
  K.box(-17.09, 3.95, 10.0, 0.18, 2.5, 2.0, foyerWallMat);
  K.box(-17.24, 3.95, 10.0, 0.12, 2.5, 2.0, fliesenWandMat);
  K.box(17.15, WH / 2, 8.5, 0.3, WH, 11.3, foyerWallMat);
  K.box(-17.15, WH / 2, -6, 0.3, WH, 18.3, saalWallMat);
  K.box(17.15, WH / 2, -6, 0.3, WH, 18.3, saalWallMat);
  K.box(0, WH / 2, -15.15, 34.6, WH, 0.3, saalWallMat);
  K.box(-30.15, WH / 2, 8.5, 0.3, WH, 11.3, fliesenWandMat);
  K.box(-30.15, WH / 2, 19.225, 0.3, WH, 10.15, foyerWallMat);
  K.box(30.15, WH / 2, 19.15, 0.3, WH, 10.3, foyerWallMat);
  K.box(0, WH / 2, 24.15, 60.6, WH, 0.3, foyerWallMat);

  K.box(-13.075, WH / 2, 3, 8.15, WH, 0.3, foyerWallMat);
  K.box(0, WH / 2, 3, 14, WH, 0.3, foyerWallMat);
  K.box(13.075, WH / 2, 3, 8.15, WH, 0.3, foyerWallMat);
  K.box(-8, 3.95, 3, 2.0, 2.5, 0.3, foyerWallMat);
  K.box(8, 3.95, 3, 2.0, 2.5, 0.3, foyerWallMat);

  K.plane(-8, 3.0, 2.83, 0.9, 0.45, K.mat({ map: exitTex, emissive: 0x2ade60, emissiveIntensity: 0.5 }), { ry: Math.PI });
  K.plane(8, 3.0, 2.83, 0.9, 0.45, K.mat({ map: exitTex, emissive: 0x2ade60, emissiveIntensity: 0.5 }), { ry: Math.PI });
  K.plane(0, 4.2, 3.17, 4.6, 0.85, K.mat({ map: nowTex, emissiveMap: nowTex, emissive: 0xffffff, emissiveIntensity: 0.25 }));

  K.plane(0, 2.75, -14.96, 13, 4.5, K.mat({ map: screenTex, emissiveMap: screenTex, emissive: 0xffffff, emissiveIntensity: 0.4 }));
  K.plane(-7.6, 2.6, -14.92, 1.8, 4.9, K.mat({ map: curtainTex }));
  K.plane(7.6, 2.6, -14.92, 1.8, 4.9, K.mat({ map: curtainTex }));
  K.box(0, 0.14, -13.4, 21, 0.28, 2.2, K.mat('#2a2a34'));

  const rowXs = [-7, 7];
  for (let r = 0; r < 4; r++) {
    const pz = -10.6 + r * 2.3;
    const h = 0.12 + r * 0.22;
    K.box(0, h / 2, pz, 29, h, 2.3, saalFloorMat);
    for (const bx of rowXs) {
      K.box(bx, h + 0.17, pz - 0.15, 11, 0.34, 0.8, seatMat);
      K.box(bx, h + 0.42, pz + 0.36, 11, 0.62, 0.22, seatDark);
      const arme = [];
      for (let a = 0; a <= 8; a++) arme.push(new THREE.BoxGeometry(0.1, 0.14, 0.7).translate(bx - 5.5 + a * 1.375, h + 0.4, pz - 0.15));
      addM(verschmelzen(arme), armMat, false);
    }
    for (const lx of [-1.3, 1.3]) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.1), glowMat);
      led.position.set(lx, h + 0.03, pz - 1.0);
      K.group.add(led);
    }
  }

  for (const sx of [-13.5, 0, 13.5]) {
    const w = sx === 0 ? 2.6 : 1.8;
    K.box(sx, 0.3, -2.32, w, 0.6, 0.44, saalFloorMat);
    K.box(sx, 0.2, -1.89, w, 0.4, 0.44, saalFloorMat);
    K.box(sx, 0.1, -1.46, w, 0.2, 0.44, saalFloorMat);
  }

  for (const [sx, sz] of [[-17, -3], [-17, -9], [17, -3], [17, -9]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glowMat);
    b.position.set(sx * 0.985, 3.1, sz);
    K.group.add(b);
    K.box(sx * 0.985, 2.88, sz, 0.12, 0.3, 0.12, goldMat, { solid: false });
  }

  const projektor = K.box(0, 4.0, 2.5, 1.5, 1.0, 0.9, darkMat);
  K.cyl(0, 3.95, 1.95, 0.12, 0.12, 0.25, darkMat);

  const hang = (x, z, ry, i, y = 1.5, ws) => {
    const dx = Math.sin(ry) * 0.17;
    const dz = Math.cos(ry) * 0.17;
    K.plane(x + dx, y, z + dz, 1.7, 2.4, K.mat({ map: posterTex(W && ws !== undefined ? ws : i) }), { ry });
  };
  hang(-2.3, 3, 0, 0, 1.55);
  hang(0, 3, 0, 5, 1.55);
  hang(2.3, 3, 0, 1, 1.55, 10);
  hang(-17.15, 7, Math.PI / 2, 2);
  hang(13, 3, 0, 3, 1.5, 6);

  K.box(13, 0.55, 7.5, 1.4, 1.1, 5.5, darkMat);
  K.plane(12.28, 0.55, 7.5, 5.5, 1.05, K.mat({ map: candyTex }), { ry: -Math.PI / 2 });
  K.box(13, 1.14, 7.5, 1.5, 0.08, 5.6, K.mat('#3a3440'));
  for (let s = 0; s < 3; s++) {
    K.box(16.6, 0.62 + s * 0.55, 6.5, 0.62, 0.06, 3.2, darkMat, { solid: false });
    for (let ccx = 0; ccx < 4; ccx++) {
      K.box(16.6, 0.84 + s * 0.55, 5.4 + ccx * 0.75, 0.3, 0.34, 0.3, K.mat(['#c73a2a', '#2e7dd2', '#e0a32e', '#3e9e4f'][(s + ccx) % 4]), { solid: false });
    }
  }
  K.plane(16.98, 3.1, 7.5, 4.4, 1.5, K.mat({ map: menuTex, emissiveMap: menuTex, emissive: 0xffffff, emissiveIntensity: 0.3 }), { ry: -Math.PI / 2 });
  K.box(15.5, 0.55, 11.5, 1.35, 1.1, 1.35, K.mat('#c73a2a'));
  K.box(15.5, 0.28, 11.5, 1.42, 0.18, 1.42, K.mat('#8a1e28'), { solid: false });
  K.plane(14.8, 0.72, 11.5, 1.15, 0.5, K.mat({ map: popSignTex }), { ry: -Math.PI / 2 });
  for (const [ox, oz] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]]) {
    K.box(15.5 + ox, 1.55, 11.5 + oz, 0.09, 0.9, 0.09, goldMat, { solid: false });
  }
  const glassMat = K.mat({ color: '#cfe0ea', transparent: true, opacity: 0.22, roughness: 0.2 });
  K.plane(14.83, 1.55, 11.5, 1.24, 0.9, glassMat, { ry: Math.PI / 2 });
  K.plane(16.17, 1.55, 11.5, 1.24, 0.9, glassMat, { ry: -Math.PI / 2 });
  K.plane(15.5, 1.55, 10.83, 1.24, 0.9, glassMat);
  K.plane(15.5, 1.55, 12.17, 1.24, 0.9, glassMat, { ry: Math.PI });
  for (let i = 0; i < 7; i++) {
    const pc = new THREE.Mesh(new THREE.SphereGeometry(0.1 + (i % 3) * 0.04, 8, 6), K.mat(i % 2 ? '#e8c95a' : '#f6da7a'));
    pc.position.set(15.5 + Math.sin(i * 2.1) * 0.32, 1.2 + (i % 3) * 0.13, 11.5 + Math.cos(i * 1.7) * 0.32);
    K.group.add(pc);
  }
  const popLight = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glowMat);
  popLight.position.set(15.5, 1.9, 11.5);
  K.group.add(popLight);
  K.box(15.5, 2.06, 11.5, 1.5, 0.14, 1.5, K.mat('#c73a2a'), { solid: false });
  K.box(15.5, 2.2, 11.5, 1.1, 0.16, 1.1, K.mat('#8a1e28'), { solid: false });
  K.plane(15.5, 2.06, 10.74, 1.3, 0.26, K.mat({ map: popSignTex }));
  for (const [ox, oz] of [[-0.55, -0.72], [0.55, -0.72], [-0.55, 0.72], [0.55, 0.72]]) {
    const wheel = K.cyl(15.5 + ox, 0.14, 11.5 + oz, 0.14, 0.14, 0.06, goldMat);
    wheel.rotation.x = Math.PI / 2;
  }
  for (const [px, pz] of [[12.2, 5.6], [12.6, 9.2]]) {
    K.cyl(px, 1.22, pz, 0.09, 0.07, 0.16, K.mat('#c73a2a'));
    const pop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), K.mat('#e8c95a'));
    pop.position.set(px, 1.33, pz);
    K.group.add(pop);
  }

  K.box(-12.5, 0.9, 12.7, 2.4, 1.8, 1.4, K.mat({ map: ticketTex }));
  K.box(-12.5, 1.88, 12.7, 2.6, 0.18, 1.6, goldMat);
  const rope = (x0, z0, x1, z1) => {
    for (const [px, pz] of [[x0, z0], [x1, z1]]) {
      K.cyl(px, 0.42, pz, 0.045, 0.075, 0.84, goldMat);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), goldMat);
      knob.position.set(px, 0.88, pz);
      K.group.add(knob);
    }
    const d = Math.hypot(x1 - x0, z1 - z0);
    const m = K.cyl((x0 + x1) / 2, 0.72, (z0 + z1) / 2, 0.028, 0.028, d, K.mat('#8a1e28'));
    m.rotation.z = Math.PI / 2;
    m.rotation.y = Math.atan2(z1 - z0, x1 - x0);
  };
  rope(-11, 11.2, -8.8, 11.2);
  rope(-8.8, 11.2, -8.8, 13.2);

  K.box(-15.88, 0.95, 4.6, 0.95, 1.9, 0.95, K.mat({ map: arcadeTex(0) }));
  K.box(-14.92, 0.95, 4.6, 0.95, 1.9, 0.95, K.mat({ map: arcadeTex(1) }));

  const bench = (x, z, ry) => {
    K.box(x, 0.4, z, 1.9, 0.1, 0.6, darkMat, { ry });
    K.box(x, 0.2, z, 1.9, 0.4, 0.6, darkMat, { ry }).visible = false;
    K.box(x, 0.49, z, 1.7, 0.09, 0.5, seatMat, { ry, solid: false });
    K.box(x - 0.75, 0.18, z, 0.12, 0.36, 0.5, darkMat, { ry, solid: false });
    K.box(x + 0.75, 0.18, z, 0.12, 0.36, 0.5, darkMat, { ry, solid: false });
  };
  bench(-9, 6.5, 0.2);
  bench(4, 12.8, 0);

  for (const [bx, bz] of [[-4.6, 3.8], [16.3, 12.8]]) {
    K.cyl(bx, 0.45, bz, 0.32, 0.28, 0.9, K.mat('#3a3440'), { solid: true });
    K.cyl(bx, 0.95, bz, 0.34, 0.34, 0.1, goldMat);
  }

  const plant = (x, z) => {
    K.cyl(x, 0.3, z, 0.26, 0.2, 0.6, K.mat('#9a5a3a'), { solid: true });
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), K.mat('#3e6a35'));
    f.position.set(x, 0.95, z);
    K.group.add(f);
    const block = K.box(x, 0.685, z, 0.8, 1.37, 0.8, K.mat('#3e6a35'));
    block.visible = false;
    block.userData.kletterfrei = true;
  };
  plant(-16.3, 13.3);
  plant(9.5, 13.65);

  const neonSchild = (text, farbe) => K.canvasTex(256, 64, (c) => {
    c.fillStyle = '#12101f';
    c.fillRect(0, 0, 256, 64);
    c.font = 'bold 40px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = farbe;
    c.shadowBlur = 16;
    c.fillStyle = farbe;
    c.fillText(text, 128, 33);
    c.shadowBlur = 0;
    c.fillStyle = '#ffffff';
    c.font = 'bold 38px system-ui, sans-serif';
    c.fillText(text, 128, 33);
  }, 1, 1);
  K.box(-23.65, WH / 2, 3, 13.3, WH, 0.3, fliesenWandMat);
  K.box(-26.575, WH / 2, 14.09, 7.15, WH, 0.18, fliesenWandMat);
  K.box(-19.15, WH / 2, 14.09, 3.7, WH, 0.18, fliesenWandMat);
  K.box(-22.0, 3.95, 14.09, 2.0, 2.5, 0.18, fliesenWandMat);
  K.box(-26.575, WH / 2, 14.24, 7.15, WH, 0.12, foyerWallMat);
  K.box(-19.15, WH / 2, 14.24, 3.7, WH, 0.12, foyerWallMat);
  K.box(-22.0, 3.95, 14.24, 2.0, 2.5, 0.12, foyerWallMat);
  const wcTex = K.canvasTex(64, 64, (c) => { c.fillStyle = '#2a3340'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#f0f2f4'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('WC', 32, 43); });
  K.plane(-16.98, 3.3, 10.0, 0.7, 0.7, K.mat({ map: wcTex }), { ry: Math.PI / 2 });
  const kabinenMat = K.mat('#4fa3c4');
  for (let i = 0; i < 4; i++) {
    const kz = 4.6 + i * 2.2;
    const wand = K.box(-27.95, 1.1, kz + 1.1, 4.4, 2.2, 0.08, kabinenMat);
    wand.userData.kletterfrei = true;
    const tuer = K.box(-26.72, 1.1, kz - 1.06, 0.06, 2.0, 2.0, K.mat(i === 2 ? '#e8c95a' : '#4fa3c4'), { ry: -Math.PI / 2 });
    tuer.userData.kletterfrei = true;
    K.box(-25.72, 1.1, i === 0 ? kz - 1.25 : kz - 1.125, 0.06, 2.2, i === 0 ? 0.5 : 0.25, kabinenMat).userData.kletterfrei = true;
    K.box(-25.72, 2.1, kz, 0.06, 0.2, 2.0, kabinenMat, { solid: false });
    K.box(-28.9, 0.25, kz - 0.2, 0.7, 0.5, 0.5, K.mat('#f4f4f0'));
    K.box(-28.9, 0.57, kz - 0.2, 0.75, 0.14, 0.55, K.mat('#f4f4f0'), { solid: false });
    K.box(-29.2, 0.6, kz - 0.2, 0.4, 0.7, 0.3, K.mat('#f4f4f0'), { solid: false });
    K.box(-27.47, 1.05, kz - 1.0, 0.06, 0.04, 0.15, K.mat('#8a94a0'), { ry: -Math.PI / 2, solid: false });
  }
  K.box(-27.95, 1.1, 3.5, 4.4, 2.2, 0.08, kabinenMat).userData.kletterfrei = true;
  K.box(-18.0, 0.45, 6.0, 1.4, 0.9, 5.0, K.mat('#dfe6e8'));
  K.box(-18.0, 0.93, 6.0, 1.5, 0.08, 5.1, K.mat('#8a94a0'), { solid: false });
  for (let i = 0; i < 3; i++) {
    const sz = 4.4 + i * 1.6;
    K.cyl(-18.1, 1.0, sz, 0.3, 0.3, 0.12, K.mat('#f4f4f0'), { solid: false, seg: 14 });
    K.cyl(-17.65, 1.12, sz, 0.025, 0.025, 0.2, K.mat('#8a94a0'), { solid: false });
    K.plane(-17.31, 1.9, sz, 1.4, 1.1, K.mat({ color: '#9fb4c0', roughness: 0.05, metalness: 0.6 }), { ry: -Math.PI / 2 });
  }
  K.box(-17.42, 1.35, 12.6, 0.22, 0.35, 0.3, K.mat('#f4f4f0'), { solid: false });
  K.cyl(-21.2, 0.3, 13.2, 0.25, 0.22, 0.6, K.mat('#e0a32e'), { solid: true });
  K.cyl(-21.2, 1.0, 13.2, 0.03, 0.03, 1.3, K.mat('#8a6a3a'), { solid: false });
  K.box(-22.2, 0.05, 6.0, 1.0, 0.02, 0.8, K.mat({ color: '#4a6272', transparent: true, opacity: 0.35 }), { solid: false });
  const kinoSchild = neonSchild('CINEMA', '#e8c95a');
  K.plane(0, 4.55, 14.33, 7.0, 1.0, K.mat({ map: kinoSchild, emissiveMap: kinoSchild, emissive: 0xffffff, emissiveIntensity: 0.6 }));
  K.box(0, 0.55, 22.5, 6.4, 1.1, 1.2, K.mat('#5a1e26'));
  K.box(0, 1.14, 22.5, 6.5, 0.08, 1.3, goldMat, { solid: false });
  const kassenGlas = K.mat({ color: '#cfe0ea', transparent: true, opacity: 0.22, roughness: 0.2 });
  for (const kx of [-2.1, 0, 2.1]) {
    K.plane(kx, 2.0, 22.74, 1.6, 1.6, kassenGlas, { ry: Math.PI });
    K.box(kx, 1.18, 22.3, 0.5, 0.06, 0.3, K.mat('#3a3440'), { solid: false });
    K.box(kx, 2.9, 22.74, 1.7, 0.1, 0.04, goldMat, { solid: false });
  }
  K.plane(0, 3.7, 22.74, 2.6, 0.5, K.mat({ map: ticketTex }), { ry: Math.PI });
  for (const sx of [-1.1, 1.1]) K.cyl(sx, (3.95 + WH) / 2, 22.74, 0.02, 0.02, WH - 3.95, goldMat, { solid: false });
  for (const tx of [-4.5, -3.0, -1.5, 1.5, 3.0, 4.5]) {
    K.box(tx, 0.55, 17.4, 0.3, 1.1, 0.9, K.mat('#8a94a0'));
    K.box(tx, 1.14, 17.4, 0.34, 0.08, 0.94, K.mat('#5a626a'), { solid: false });
  }
  const drehArme = [];
  for (const tx of [-3.75, -2.25, 2.25, 3.75]) {
    for (let a = 0; a < 3; a++) drehArme.push(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8).rotateZ(Math.PI / 2).rotateY((a * 2 * Math.PI) / 3).translate(tx, 0.85, 17.4));
    K.box(tx, 0.85, 17.4, 1.2, 0.3, 0.3, K.mat('#8a94a0')).visible = false;
  }
  addM(verschmelzen(drehArme), K.mat('#c9c6bf'), false);
  K.box(0, 0.6, 17.4, 2.7, 1.2, 0.2, K.mat('#8a1e28'));
  for (let i = 0; i < 4; i++) {
    if (W && i === 1) continue;
    const rx = -6.6 + i * 4.4;
    rope(rx, 19.0, rx + 2.2, 19.0);
  }
  for (const [sx, sz] of [[-20, 19], [20, 19], [-9, 16], [9, 16]]) {
    K.cyl(sx, 1.6, sz, 0.55, 0.55, 3.2, K.mat('#5a1e26'), { solid: true, seg: 14 });
    K.cyl(sx, 3.25, sz, 0.62, 0.62, 0.12, goldMat, { solid: false, seg: 14 });
    for (let p = 0; p < 4; p++) {
      const a = (p * Math.PI) / 2;
      const plakat = new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.565, 1.3, 6, 1, true, a - 0.65, 1.3), K.mat({ map: posterTex(W ? 6 + ((((p + sx + sz) % 6) + 6) % 6) : (p + 1) % 6) }));
      plakat.position.set(sx, 1.6, sz);
      K.group.add(plakat);
    }
  }
  K.box(-24.5, 2.55, 23.97, 3.9, 1.5, 0.06, K.mat('#141018'), { solid: false });
  K.plane(-24.5, 2.55, 23.93, 3.6, 1.25, K.mat({ map: screenTex, emissiveMap: screenTex, emissive: 0xffffff, emissiveIntensity: 0.4 }), { ry: Math.PI });
  const trailerSchild = neonSchild('TRAILERS', '#39e6ff');
  K.plane(-24.5, 3.75, 23.93, 2.4, 0.6, K.mat({ map: trailerSchild, emissiveMap: trailerSchild, emissive: 0xffffff, emissiveIntensity: 0.6 }), { ry: Math.PI });
  const sofa = (x, z) => {
    K.box(x, 0.25, z, 1.9, 0.5, 0.85, seatDark);
    K.box(x, 0.62, z - 0.32, 1.9, 0.7, 0.22, seatMat);
    K.box(x - 0.85, 0.42, z, 0.2, 0.84, 0.85, seatMat, { solid: false });
    K.box(x + 0.85, 0.42, z, 0.2, 0.84, 0.85, seatMat, { solid: false });
    K.box(x, 0.53, z + 0.06, 1.5, 0.08, 0.72, seatMat, { solid: false });
  };
  sofa(-26.2, 21.4);
  sofa(-22.8, 21.4);
  K.box(-24.5, 0.2, 22.6, 1.1, 0.4, 0.6, darkMat);
  K.box(-24.5, 0.42, 22.6, 1.2, 0.04, 0.7, goldMat, { solid: false });
  K.cyl(-24.7, 0.52, 22.55, 0.09, 0.07, 0.16, K.mat('#c73a2a'));
  const loungePop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), K.mat('#e8c95a'));
  loungePop.position.set(-24.7, 0.63, 22.55);
  K.group.add(loungePop);
  K.box(25.5, 0.95, 23.55, 1.0, 1.9, 0.9, K.mat('#2e7dd2'));
  K.plane(25.5, 1.25, 23.09, 0.6, 0.5, K.mat({ color: '#141018', emissive: 0x63d0e8, emissiveIntensity: 0.4 }), { ry: Math.PI });
  K.cyl(27.5, 0.35, 23.4, 0.28, 0.25, 0.7, K.mat('#3a3440'), { solid: true });
  for (let i = 0; i < 4; i++) K.cyl(27.5 + Math.sin(i * 1.6) * 0.12, 0.85, 23.4 + Math.cos(i * 1.6) * 0.12, 0.02, 0.02, 0.9, K.mat(['#c73a2a', '#2e7dd2', '#e0a32e', '#3e9e4f'][i]), { solid: false });
  K.box(0, 2.0, 24.0, 5.0, 4.0, 0.06, K.mat({ color: '#1a2430', roughness: 0.1, metalness: 0.3 }), { solid: false });
  for (const dx of [-1.25, 1.25]) K.box(dx, 2.0, 23.97, 0.08, 3.9, 0.1, goldMat, { solid: false });
  K.box(0, 2.0, 23.97, 0.08, 3.9, 0.1, goldMat, { solid: false });
  K.plane(0, 4.6, 23.97, 4.2, 0.5, K.mat({ map: exitTex, emissive: 0x2ade60, emissiveIntensity: 0.5 }), { ry: Math.PI });
  const teppichRund = new THREE.Mesh(new THREE.CircleGeometry(3.2, 28), K.mat('#8a1e28'));
  teppichRund.rotation.x = -Math.PI / 2;
  teppichRund.position.set(0, 0.012, 20.2);
  K.group.add(teppichRund);
  const teppichRand = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.2, 28), goldMat);
  teppichRand.rotation.x = -Math.PI / 2;
  teppichRand.position.set(0, 0.014, 20.2);
  K.group.add(teppichRand);
  bench(-16, 16.5, 0.3);
  bench(16, 16.5, -0.3);
  plant(-28.6, 15.2);
  plant(28.6, 15.2);
  plant(-3.5, 23.3);
  plant(3.5, 23.3);
  K.box(23.65, WH / 2, 14.15, 13.3, WH, 0.3, foyerWallMat);
  const winterS = W ? kinoWinter(K, { aufsteller: K.canvasTex(128, 192, aufstellerMalen) }) : null;
  const level = K.finish({
    name: 'CINEMA',
    farbenBuendeln: true,
    bg: 0x14151c,
    roofY: WH,
    thumb: { pos: [8, 2.7, 1.0], look: [-2, 0.9, -12] },
    colors: ['#5a1e26', '#b02a35', '#e8c95a', '#1e2230', '#e8944a', '#26202c', '#f0e6d2'],
    playArea: { x0: -29.8, x1: 29.8, z0: -14.8, z1: 23.8 },
    spawnPoints: [
      [-14, 10, 0], [0, 11, 0], [14, 12.5, 0], [-5, 5.5, 0], [10, 5, 0],
      [-14, 0, 0], [14, 0, 0], [0, 0.5, 0], [-11, -12.5, 0], [11, -12.5, 0],
      [0, -12.2, 0], [-15.8, -5, 0], [15.8, -7.5, 0], [-14, -13, 0],
      [-23, 8, 0], [-22, 5.5, 0], [25, 18, 0],
      [-20, 22, 0], W ? [-4.2, 20.3, 0] : [0, 19.5, 0], [20, 22, 0], [-8, 20, 0], [8, 20, 0],
    ],
    patrol: [
      [0, 12.5], [8, 11], [13.5, 10.5], [15, 5], [8, 5], [0, 5], [-6, 6],
      [-11.5, 10.5], [-15.5, 6.5], [-13, 4.5], [-8, 3], [-8, 0], [-15.8, -2], [-15.8, -7],
      [-14.5, -12], [-6, -12.6], [0, -12.4], [6, -12.6], [14.5, -12], [15.8, -7], [15.8, -2],
      [8, 0], [8, 3], [0, 1],
      [-23.75, 12.5], [-19.5, 8], [-22, 6],
      [-20, 21], [-8, 21.5], W ? [4.2, 20.9] : [0, 21], [8, 21.5], [20, 21], [26.5, 16], [-22, 16],
    ],
    seekerSpawn: [0, 8, 0],
    hideSpots: [
      { x: -3.2, z: -14.4, ry: 0, cy: 1.3, colors: ['#b04468', '#2a1a4a'], q: 0.85 },
      { x: 3.6, z: -14.4, ry: 0, cy: 1.3, colors: ['#d86a54', '#1a2a3a'], q: 0.85 },
      { x: 0.4, z: -14.4, ry: 0, colors: ['#7a2e6a', '#1a2a3a'], q: 0.8 },
      { x: -7.6, z: -14.4, ry: 0, colors: ['#8a1e28'], q: 0.78 },
      { x: 7.6, z: -14.4, ry: 0, colors: ['#8a1e28'], q: 0.75 },
      { x: -6, z: -9.5, ry: Math.PI / 2, floor: 1, colors: ['#1e2230'], q: 0.8 },
      { x: 6, z: -7.2, ry: -Math.PI / 2, floor: 1, colors: ['#1e2230'], q: 0.78 },
      { x: 4, z: -13.1, ry: Math.PI / 2, floor: 1, colors: ['#2a2a34'], q: 0.7 },
      { x: -16.6, z: 7, ry: Math.PI / 2, cy: 0.9, colors: ['#26202c', '#c73a2a'], q: 0.8 },
      { x: 0, z: 3.55, ry: 0, cy: 0.9, colors: ['#f0f2f4', '#159a4a'], q: 0.82 },
      { x: -2.3, z: 3.55, ry: 0, cy: 0.9, colors: ['#0d1226', '#dfe8ee'], q: 0.78 },
      { x: -16.6, z: -4, ry: Math.PI / 2, colors: ['#4a2028'], q: 0.7 },
      { x: 16.6, z: -8, ry: -Math.PI / 2, colors: ['#4a2028'], q: 0.7 },
      { x: 15.9, z: 8.6, ry: -Math.PI / 2, colors: ['#3a3440'], q: 0.75 },
      { x: -13.9, z: 12.9, ry: Math.PI, colors: ['#5a1e26'], q: 0.72 },
      { x: -15.3, z: 5.6, ry: Math.PI / 2, colors: ['#2a1a4a'], q: 0.7 },
      { x: 0, z: 13.85, ry: Math.PI, colors: ['#e8dcc4'], q: 0.6 },
      { x: -8, z: -1.5, ry: Math.PI, floor: 1, colors: ['#1e2230'], q: 0.65 },
      { x: -26.5, z: 6.8, ry: Math.PI / 2, colors: ['#4fa3c4'], q: 0.78 },
      { x: -26.5, z: 11.2, ry: Math.PI / 2, colors: ['#4fa3c4', '#e8c95a'], q: 0.78 },
      { x: -18.9, z: 6.4, ry: -Math.PI / 2, colors: ['#dfe6e8'], q: 0.7 },
      { x: 0, z: 22.0, ry: Math.PI, colors: ['#5a1e26'], q: 0.7 },
      { x: -20, z: 18.3, ry: 0, colors: ['#5a1e26'], q: 0.68 },
      { x: -26.2, z: 20.75, ry: 0, colors: ['#b02a35', '#8a1e28'], q: 0.72 },
    ].concat(winterS ? winterS.verstecke : []),
  });
  level.kletterStopp = [new THREE.Box3().setFromObject(projektor)];
  if (winterS) winterS.abschluss(level, { glanz: 0.9 });
  return level;
}

export function buildSubwayMap() {
  const K = createKit();
  const WH = 4.4;

  const wallTex = K.canvasTex(256, 448, (c) => {
    c.fillStyle = '#c9c6bc';
    c.fillRect(0, 0, 256, 448);
    for (let y = 0; y < 14; y++) {
      for (let x = 0; x < 8; x++) {
        c.fillStyle = (x * 7 + y * 3) % 19 === 0 ? '#ddd9cc' : '#e8e4da';
        c.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
      }
    }
    c.fillStyle = '#2e8a5a';
    for (let x = 0; x < 8; x++) {
      c.fillRect(x * 32 + 1, 289, 30, 30);
      c.fillStyle = '#26744c';
      c.fillRect(x * 32 + 1, 305, 30, 2);
      c.fillStyle = '#2e8a5a';
    }
    c.fillStyle = '#1e6a40';
    c.fillRect(0, 286, 256, 3);
    c.fillRect(0, 320, 256, 3);
    c.fillStyle = '#3a3a40';
    c.fillRect(0, 416, 256, 32);
    c.fillStyle = '#44444c';
    for (let x = 0; x < 8; x++) c.fillRect(x * 32 + 1, 418, 30, 28);
  }, 5, 1);

  const pillarTex = K.canvasTex(64, 128, (c) => {
    c.fillStyle = '#1e6a40';
    c.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 4; x++) {
        c.fillStyle = (x + y) % 2 === 0 ? '#2e8a5a' : '#28794f';
        c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
      }
    }
  }, 2, 4);

  const platFloor = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#8a8a90';
    c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        c.fillStyle = (x + y) % 2 === 0 ? '#a0a0a6' : '#96969c';
        c.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
        c.fillStyle = 'rgba(0,0,0,0.08)';
        for (let d = 0; d < 6; d++) c.fillRect(x * 64 + 8 + d * 9, y * 64 + 30, 3, 3);
      }
    }
  }, 12, 5);

  const mezzFloor = K.canvasTex(128, 128, (c) => {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        c.fillStyle = (x + y) % 2 === 0 ? '#b8b4aa' : '#6a6a72';
        c.fillRect(x * 32, y * 32, 32, 32);
        c.fillStyle = 'rgba(0,0,0,0.06)';
        c.fillRect(x * 32, y * 32, 32, 3);
      }
    }
  }, 11, 6);

  const trackTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#2e2e34';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 60; i++) {
      c.fillStyle = 'rgba(255,255,255,' + rnd() * 0.06 + ')';
      c.fillRect((rnd() * 124) | 0, (rnd() * 124) | 0, 4, 3);
    }
    c.fillStyle = '#4a3a2e';
    for (let x = 8; x < 128; x += 32) c.fillRect(x, 0, 14, 128);
  }, 8, 2);

  const ceilTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#98948c';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#807c74';
    c.lineWidth = 3;
    for (let x = 0; x <= 128; x += 32) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 128);
      c.stroke();
    }
  }, 10, 8);

  const graffitiTex = K.canvasTex(320, 144, (c) => {
    c.fillStyle = 'rgba(20,20,26,0.25)';
    c.fillRect(0, 0, 320, 144);
    const cols = ['#e0435a', '#f0a03a', '#3ecf6a', '#3a9af0', '#b05ae0'];
    c.font = 'bold 62px sans-serif';
    c.textAlign = 'center';
    const word = 'PAINT!';
    for (let i = 0; i < word.length; i++) {
      const x = 40 + i * 48;
      const y = 82 + Math.sin(i * 1.4) * 10;
      c.lineWidth = 12;
      c.strokeStyle = '#141018';
      c.strokeText(word[i], x, y);
      c.fillStyle = cols[i % 5];
      c.fillText(word[i], x, y);
      c.lineWidth = 3;
      c.strokeStyle = '#f0f2f4';
      c.strokeText(word[i], x, y);
    }
    c.strokeStyle = '#3ecf6a';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(20, 120);
    c.quadraticCurveTo(80, 100, 150, 122);
    c.quadraticCurveTo(220, 140, 300, 112);
    c.stroke();
    for (const [dx, dy] of [[52, 96], [148, 100], [244, 92]]) {
      c.fillStyle = cols[(dx / 3 | 0) % 5];
      c.fillRect(dx, dy, 5, 26);
    }
    c.fillStyle = '#f0f2f4';
    c.font = 'bold 16px sans-serif';
    c.fillText('mm', 290, 132);
  });

  const adTex = (i) => K.canvasTex(112, 152, (c) => {
    c.fillStyle = '#f0f2f4';
    c.fillRect(0, 0, 112, 152);
    c.strokeStyle = '#8a94a0';
    c.lineWidth = 4;
    c.strokeRect(2, 2, 108, 148);
    c.textAlign = 'center';
    if (i === 0) {
      c.fillStyle = '#c73a2a';
      c.fillRect(6, 6, 100, 100);
      c.fillStyle = '#f0f2f4';
      c.beginPath();
      c.arc(56, 52, 30, 0, 7);
      c.fill();
      c.fillStyle = '#c73a2a';
      c.font = 'bold 20px sans-serif';
      c.fillText('KOLA', 56, 59);
      c.fillStyle = '#141018';
      c.font = 'bold 13px sans-serif';
      c.fillText('ICE COLD', 56, 130);
    } else if (i === 1) {
      c.fillStyle = '#63d0e8';
      c.fillRect(6, 6, 100, 70);
      c.fillStyle = '#e8c95a';
      c.beginPath();
      c.arc(84, 26, 13, 0, 7);
      c.fill();
      c.fillStyle = '#3e9e4f';
      c.fillRect(6, 60, 100, 16);
      c.fillStyle = '#c73a2a';
      c.beginPath();
      c.moveTo(28, 62);
      c.lineTo(44, 44);
      c.lineTo(60, 62);
      c.fill();
      c.fillStyle = '#8a5a2e';
      c.fillRect(40, 54, 8, 8);
      c.fillStyle = '#141018';
      c.font = 'bold 12px sans-serif';
      c.fillText('VISIT', 56, 98);
      c.fillText('FARM ISLAND', 56, 114);
      c.font = '9px sans-serif';
      c.fillStyle = '#6a6a72';
      c.fillText('we miss you', 56, 134);
    } else if (i === 2) {
      c.fillStyle = '#1e1a3e';
      c.fillRect(6, 6, 100, 100);
      c.fillStyle = '#3a3440';
      c.fillRect(38, 20, 36, 66);
      c.fillStyle = '#63d0e8';
      c.fillRect(42, 26, 28, 48);
      c.fillStyle = '#e8c95a';
      c.beginPath();
      c.moveTo(60, 32);
      c.lineTo(50, 50);
      c.lineTo(58, 50);
      c.lineTo(52, 68);
      c.lineTo(66, 46);
      c.lineTo(58, 46);
      c.fill();
      c.fillStyle = '#141018';
      c.font = 'bold 14px sans-serif';
      c.fillText('ZAPP 5G', 56, 128);
    } else {
      c.fillStyle = '#3e9e4f';
      c.fillRect(6, 6, 100, 100);
      c.fillStyle = '#f0f2f4';
      for (let s = 0; s < 3; s++) {
        c.save();
        c.translate(36 + s * 20, 46 + (s % 2) * 14);
        c.rotate(0.4);
        c.fillRect(-14, -8, 28, 16);
        c.restore();
      }
      c.fillStyle = '#141018';
      c.font = 'bold 13px sans-serif';
      c.fillText('MINTY GUM', 56, 128);
    }
  });

  const signTex = K.canvasTex(256, 48, (c) => {
    c.fillStyle = '#1e3a5c';
    c.fillRect(0, 0, 256, 48);
    c.strokeStyle = '#f0f2f4';
    c.lineWidth = 3;
    c.strokeRect(3, 3, 250, 42);
    c.fillStyle = '#f0f2f4';
    c.font = 'bold 24px sans-serif';
    c.textAlign = 'center';
    c.fillText('PAINTVILLE', 128, 33);
  });

  const metroMapTex = K.canvasTex(160, 128, (c) => {
    c.fillStyle = '#f0f2f4';
    c.fillRect(0, 0, 160, 128);
    c.strokeStyle = '#1e3a5c';
    c.lineWidth = 3;
    c.strokeRect(2, 2, 156, 124);
    c.fillStyle = '#1e3a5c';
    c.font = 'bold 11px sans-serif';
    c.fillText('METRO', 10, 18);
    const lines = [
      ['#c73a2a', 30, 40, 140, 56],
      ['#2e7dd2', 20, 76, 150, 60],
      ['#3e9e4f', 40, 110, 130, 34],
      ['#e0a32e', 14, 50, 146, 96],
    ];
    for (const [col, x0, y0, x1, y1] of lines) {
      c.strokeStyle = col;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo((x0 + x1) / 2 + 12, (y0 + y1) / 2 - 8);
      c.lineTo(x1, y1);
      c.stroke();
      c.fillStyle = '#f0f2f4';
      for (const t of [0.2, 0.5, 0.8]) {
        c.beginPath();
        c.arc(x0 + (x1 - x0) * t + 6, y0 + (y1 - y0) * t - 4, 3.5, 0, 7);
        c.fill();
        c.strokeStyle = '#141018';
        c.lineWidth = 1.5;
        c.stroke();
        c.strokeStyle = col;
        c.lineWidth = 4;
      }
    }
    c.fillStyle = '#c73a2a';
    c.beginPath();
    c.arc(80, 66, 5, 0, 7);
    c.fill();
  });

  const ticketTex = K.canvasTex(64, 128, (c) => {
    c.fillStyle = '#2e6a8a';
    c.fillRect(0, 0, 64, 128);
    c.fillStyle = '#141c22';
    c.fillRect(10, 12, 44, 30);
    c.fillStyle = '#63d0e8';
    c.fillRect(13, 15, 38, 24);
    c.fillStyle = '#141c22';
    c.font = '8px sans-serif';
    c.fillText('TICKETS', 18, 28);
    c.fillStyle = '#e8e4da';
    for (let b = 0; b < 6; b++) c.fillRect(12 + (b % 3) * 14, 52 + ((b / 3) | 0) * 14, 10, 10);
    c.fillStyle = '#141018';
    c.fillRect(12, 86, 40, 6);
    c.fillStyle = '#e0a32e';
    c.fillRect(12, 100, 40, 10);
  });

  const vendTex = K.canvasTex(64, 128, (c) => {
    c.fillStyle = '#c73a2a';
    c.fillRect(0, 0, 64, 128);
    c.fillStyle = '#141c22';
    c.fillRect(8, 10, 40, 84);
    const cols = ['#e0a32e', '#2e7dd2', '#3e9e4f', '#e05a8a', '#63d0e8', '#f0e6d2'];
    for (let r = 0; r < 4; r++) {
      for (let s = 0; s < 3; s++) {
        c.fillStyle = cols[(r * 3 + s) % 6];
        c.fillRect(11 + s * 12, 14 + r * 19, 9, 14);
      }
    }
    c.fillStyle = '#3a3a40';
    c.fillRect(8, 100, 40, 16);
    c.fillStyle = '#e8e4da';
    c.fillRect(52, 30, 6, 20);
  });

  const kioskTex = K.canvasTex(128, 96, (c) => {
    c.fillStyle = '#8a5a2e';
    c.fillRect(0, 0, 128, 96);
    const cols = ['#c73a2a', '#2e7dd2', '#e0a32e', '#3e9e4f', '#8b5fd9', '#e05a8a'];
    for (let r = 0; r < 3; r++) {
      for (let s = 0; s < 6; s++) {
        c.fillStyle = cols[(r + s) % 6];
        c.fillRect(6 + s * 20, 8 + r * 28, 16, 22);
        c.fillStyle = 'rgba(255,255,255,0.4)';
        c.fillRect(6 + s * 20, 8 + r * 28, 16, 6);
      }
    }
  });

  const wallMat = K.mat({ map: wallTex });
  const pillarMat = K.mat({ map: pillarTex });
  const steelMat = K.mat({ color: '#9aa4ae', roughness: 0.45 });
  const darkSteel = K.mat({ color: '#5a626a', roughness: 0.5 });
  const trainSilver = K.mat({ color: '#c8ccd2', roughness: 0.55 });
  const trainBlue = K.mat('#2e5c8a');
  const glassDark = K.mat({ color: '#1a2026', roughness: 0.25 });
  const yellowMat = K.mat('#e8c020');
  const glowMat = K.mat({ color: '#fff2cc', emissive: 0xfff2cc, emissiveIntensity: 0.9 });

  K.box(0, -0.05, 1.75, 48.0, 0.1, 26.5, K.mat({ map: platFloor }));
  K.box(0, -0.9, -13.25, 48.0, 0.1, 3.5, K.mat({ map: trackTex }));
  K.box(0, -0.475, -11.56, 48.0, 0.85, 0.12, K.mat('#6a6a72'));
  K.box(0, -0.04, 6.575, 48.0, 0.12, 17.15, K.mat({ map: mezzFloor }));

  K.box(0, WH / 2, -15.15, 48.3, WH, 0.3, wallMat);
  K.box(-13.25, WH / 2, 15.15, 21.8, WH, 0.3, wallMat);
  K.box(13.25, WH / 2, 15.15, 21.8, WH, 0.3, wallMat);
  K.box(0, 4.25, 15.15, 4.7, 0.3, 0.3, wallMat);
  K.box(0, 4.9, 15.15, 34.6, 1.0, 0.3, wallMat);
  K.box(-24.15, WH / 2 - 0.45, -13.3, 0.3, WH + 0.9, 4.0, wallMat);
  K.box(-24.15, WH / 2, 1.9, 0.3, WH, 26.5, wallMat);
  K.box(24.15, WH / 2 - 0.45, -13.3, 0.3, WH + 0.9, 4.0, wallMat);
  K.box(24.15, WH / 2, 1.9, 0.3, WH, 26.5, wallMat);
  K.box(0, WH + 0.05, 0, 48.3, 0.1, 30.6, K.mat({ map: ceilTex }));

  K.box(-22.575, WH / 2, -2, 3.15, WH, 0.3, wallMat);
  K.box(-14.25, WH / 2, -2, 9.5, WH, 0.3, wallMat);
  K.box(-20, 3.45, -2, 2.0, 1.9, 0.3, wallMat);
  K.box(-4.85, WH / 2, -2, 5.3, WH, 0.3, wallMat);
  K.box(4.85, WH / 2, -2, 5.3, WH, 0.3, wallMat);
  K.box(22.575, WH / 2, -2, 3.15, WH, 0.3, wallMat);
  K.box(14.25, WH / 2, -2, 9.5, WH, 0.3, wallMat);
  K.box(20, 3.45, -2, 2.0, 1.9, 0.3, wallMat);
  K.box(-8.35, 3.45, -2, 2.3, 1.9, 0.3, wallMat);
  K.box(8.35, 3.45, -2, 2.3, 1.9, 0.3, wallMat);
  K.box(0, 3.45, -2, 4.4, 1.9, 0.3, wallMat);

  for (const px of [-1.65, -0.55, 0.55, 1.65]) {
    K.box(px, 0.5, -2, 0.16, 1.0, 0.5, darkSteel);
    const arm = K.cyl(px + 0.28, 0.82, -1.85, 0.03, 0.03, 0.5, steelMat);
    arm.rotation.z = Math.PI / 2;
  }

  K.plane(0, 1.35, -14.98, 6.4, 2.4, K.mat({ map: graffitiTex }));
  K.plane(9.5, 1.1, -14.98, 4.4, 1.9, K.mat({ map: graffitiTex }));
  K.plane(-19.5, 1.2, -14.98, 4.4, 1.9, K.mat({ map: graffitiTex }));
  K.plane(20.5, 1.3, -14.98, 3.6, 1.6, K.mat({ map: graffitiTex }));

  const hangSign = (x, z) => {
    K.box(x, 3.35, z, 2.6, 0.55, 0.08, K.mat('#1e3a5c'), { solid: false });
    K.plane(x, 3.35, z + 0.06, 2.5, 0.5, K.mat({ map: signTex }));
    K.plane(x, 3.35, z - 0.06, 2.5, 0.5, K.mat({ map: signTex }), { ry: Math.PI });
    K.cyl(x - 1, 3.98, z, 0.03, 0.03, 0.75, darkSteel);
    K.cyl(x + 1, 3.98, z, 0.03, 0.03, 0.75, darkSteel);
  };
  hangSign(-8, -7);
  hangSign(8, -7);
  hangSign(-19, -7);
  hangSign(19, -7);

  K.plane(0, 0.021, -11.05, 47.8, 0.5, yellowMat, { rx: -Math.PI / 2 });

  for (const px of [-18, -12, -6, 0, 6, 12, 18]) {
    K.box(px, WH / 2, -6.8, 0.75, WH, 0.75, pillarMat);
  }

  for (const rz of [-13.95, -12.75]) {
  K.box(0, -0.79, rz, 47.8, 0.12, 0.12, steelMat, { solid: false });
  }

  const trainFloorTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#4a4e54';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#3e424a';
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if ((x + y) % 2 === 0) c.fillRect(x * 8 + 3, y * 8 + 3, 3, 3);
      }
    }
  }, 10, 2);
  const glassTrans = K.mat({ color: '#9fc4d8', transparent: true, opacity: 0.28, roughness: 0.15 });
  const trainDark = K.mat('#26282e');
  const seatRed = K.mat('#b03a45');
  const seatRedDark = K.mat('#8a2e38');

  const zug = (ox) => {
    const n0 = K.group.children.length;
    K.box(-7, -0.15, -13.3, 17, 0.3, 2.2, K.mat({ map: trainFloorTex }));
    K.box(-7, -0.53, -13.3, 16.4, 0.46, 1.7, trainDark);
    K.box(-7, -0.45, -13.3, 17, 0.9, 2.2, trainDark).visible = false;
    K.box(2.3, -0.45, -13.3, 1.6, 0.9, 2.3, trainDark).visible = false;
    for (const bx of [-13.6, -10.6, -3.6, -0.6]) {
      K.box(bx, -0.55, -13.3, 1.7, 0.42, 2.0, K.mat('#1c1e24'), { solid: false });
      for (const rz of [-13.95, -12.75]) {
        for (const wx of [-0.55, 0.55]) {
          const wheel = K.cyl(bx + wx, -0.56, rz, 0.28, 0.28, 0.12, darkSteel);
          wheel.rotation.x = Math.PI / 2;
          const hub = K.cyl(bx + wx, -0.56, rz + (rz < -13.3 ? -0.08 : 0.08), 0.09, 0.09, 0.03, steelMat);
          hub.rotation.x = Math.PI / 2;
        }
      }
    }
  
    const trainSeg = (x0, x1, z) => {
      const cx = (x0 + x1) / 2;
      const w = x1 - x0;
      K.box(cx, 0.425, z, w, 0.85, 0.14, trainSilver);
      K.box(cx, 1.85, z, w, 0.5, 0.14, trainSilver);
      K.plane(cx, 1.225, z, w, 0.75, glassTrans, { solid: true });
      for (let mx = x0 + 1.4; mx < x1 - 0.3; mx += 1.4) {
        K.box(mx, 1.225, z, 0.1, 0.75, 0.16, trainSilver, { solid: false });
      }
    };
    trainSeg(-15.38, -12.7, -12.25);
    trainSeg(-11.3, -5.7, -12.25);
    trainSeg(-4.3, 1.38, -12.25);
    trainSeg(-15.38, 1.38, -14.35);
    for (const px of [-12.72, -11.28, -5.72, -4.28]) {
      K.box(px, 1.05, -12.25, 0.12, 2.1, 0.18, trainDark, { solid: false });
    }
    K.box(-7, 2.21, -13.3, 17.2, 0.22, 2.5, trainSilver);
    K.box(-15.45, 1.05, -13.3, 0.14, 2.1, 2.2, trainSilver);
    K.box(1.45, 1.05, -13.3, 0.14, 2.1, 2.2, trainSilver);
    K.box(2.3, 1.05, -13.3, 1.6, 2.1, 2.3, trainBlue);
    K.plane(3.12, 1.45, -13.3, 1.9, 0.8, glassDark, { ry: -Math.PI / 2 });
    for (const hz of [-13.9, -12.7]) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glowMat);
      hl.position.set(3.15, 0.5, hz);
      K.group.add(hl);
    }
    const stripeMat = K.mat('#2e5c8a');
    K.plane(-14.04, 0.62, -12.17, 2.68, 0.34, stripeMat);
    K.plane(-8.5, 0.62, -12.17, 5.6, 0.34, stripeMat);
    K.plane(-1.46, 0.62, -12.17, 5.68, 0.34, stripeMat);
    K.plane(-7, 0.62, -14.43, 16.8, 0.34, stripeMat, { ry: Math.PI });
    for (const dx of [-12, -5]) {
      K.box(dx, -0.02, -11.85, 1.3, 0.1, 0.75, darkSteel);
    }
  
    for (const [bx, bw] of [[-10.5, 3.4], [-3, 3.4]]) {
      K.box(bx, 0.3, -14.0, bw, 0.28, 0.55, seatRed);
      K.box(bx, 0.72, -14.22, bw, 0.6, 0.12, seatRedDark, { solid: false });
    }
    for (const [bx, bw] of [[-8.5, 2.2], [-1.8, 2.2]]) {
      K.box(bx, 0.3, -12.62, bw, 0.28, 0.55, seatRed);
      K.box(bx, 0.72, -12.42, bw, 0.6, 0.12, seatRedDark, { solid: false });
    }
    for (const px of [-13.2, -7, -1]) {
      K.cyl(px, 1.05, -13.3, 0.035, 0.035, 2.1, steelMat);
    }
    const ceilRail = K.cyl(-7, 1.95, -13.3, 0.028, 0.028, 15.5, steelMat);
    ceilRail.rotation.z = Math.PI / 2;
    for (let hpos = 0; hpos < 6; hpos++) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12), K.mat('#e8e4da'));
      strap.position.set(-13 + hpos * 2.4, 1.83, -13.3);
      K.group.add(strap);
    }
    for (const lx of [-11, -3]) {
      K.plane(lx, 2.08, -13.3, 5.5, 0.3, glowMat, { rx: Math.PI / 2, solid: false });
    }
    K.plane(-9.6, 1.82, -14.27, 1.5, 0.34, K.mat({ map: adTex(0) }));
    K.plane(-3.5, 1.82, -14.27, 1.5, 0.34, K.mat({ map: adTex(2) }));
    for (let i = n0; i < K.group.children.length; i++) K.group.children[i].position.x += ox;
  };
  zug(0);
  zug(20);
  const concGray = K.mat('#6a6a72');
  for (const s of [-1, 1]) {
  K.plane(s * 23.96, 0.45, -13.3, 3.3, 2.6, K.mat('#08080c'), { ry: -s * Math.PI / 2 });
  K.box(s * 23.88, 1.85, -13.3, 0.22, 0.5, 3.7, concGray, { solid: false });
  K.box(s * 23.88, 0.35, -15.0, 0.22, 2.5, 0.35, concGray, { solid: false });
  K.box(s * 23.88, 0.35, -11.62, 0.22, 2.5, 0.35, concGray, { solid: false });
  K.box(s * 23.7, 0.1, -11.88, 0.12, 0.9, 0.12, darkSteel, { solid: false });
    const sig = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), K.mat({ color: '#e0352a', emissive: 0xe0352a, emissiveIntensity: 1.2 }));
  sig.position.set(s * 23.7, 0.62, -11.88);
    K.group.add(sig);
  }

  const pipeGray = K.mat({ color: '#7a7e86', roughness: 0.6 });
  for (const [py, pz, pr, pm] of [[4.22, -10.2, 0.09, pipeGray], [4.22, -10.48, 0.05, K.mat('#c9a04a')], [4.18, 2.2, 0.08, pipeGray]]) {
  const pipe = K.cyl(0, py, pz, pr, pr, 47.8, pm);
    pipe.rotation.z = Math.PI / 2;
  for (let bx = -21; bx <= 21; bx += 6) {
      K.box(bx, py, pz, 0.12, pr * 2 + 0.09, pr * 2 + 0.09, darkSteel, { solid: false });
    }
  }
  K.box(0, 2.75, -14.99, 47.8, 0.16, 0.1, darkSteel, { solid: false });
  K.box(-21, 1.4, -14.99, 0.12, 2.55, 0.08, darkSteel, { solid: false });
  K.box(21, 1.4, -14.99, 0.12, 2.55, 0.08, darkSteel, { solid: false });
  K.box(-14, 1.4, -14.99, 0.12, 2.55, 0.08, darkSteel, { solid: false });
  K.box(14, 1.4, -14.99, 0.12, 2.55, 0.08, darkSteel, { solid: false });

  const newsTex = K.canvasTex(48, 64, (c) => {
    c.fillStyle = '#e8e6e0';
    c.fillRect(0, 0, 48, 64);
    c.fillStyle = '#141018';
    c.fillRect(4, 4, 40, 10);
    c.fillStyle = '#8a8a88';
    for (let r = 0; r < 7; r++) c.fillRect(4, 20 + r * 6, 40 - (r % 3) * 8, 3);
  });
  const news1 = K.plane(-4.5, 0.016, -8.2, 0.34, 0.46, K.mat({ map: newsTex }), { rx: -Math.PI / 2 });
  news1.rotation.z = 0.5;
  const news2 = K.plane(5.5, -0.834, -13.1, 0.34, 0.46, K.mat({ map: newsTex }), { rx: -Math.PI / 2 });
  news2.rotation.z = -0.8;
  const cupMat = K.mat('#e8e6e0');
  K.cyl(2.2, 0.05, -3.4, 0.04, 0.048, 0.1, cupMat);
  const cup2 = K.cyl(-6.2, 0.048, -10.2, 0.04, 0.048, 0.1, cupMat);
  cup2.rotation.z = Math.PI / 2;
  const can = K.cyl(12.5, 0.04, 6.8, 0.035, 0.035, 0.1, K.mat('#c73a2a'));
  can.rotation.x = Math.PI / 2;
  for (const [wx, wy, wz] of [[-10, 0.045, 5.5], [7.8, 0.045, -5.2], [0.5, -0.81, -12.9]]) {
    const wad = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), K.mat('#d8d6d0'));
    wad.position.set(wx, wy, wz);
    K.group.add(wad);
  }

  const ad = (x, z, ry, i, y = 1.5) => {
    const dx = Math.sin(ry) * 0.17;
    const dz = Math.cos(ry) * 0.17;
    K.plane(x + dx, y, z + dz, 1.5, 2.05, K.mat({ map: adTex(i) }), { ry });
  };
  ad(-13, -2, Math.PI, 0);
  ad(13, -2, Math.PI, 1);
  ad(-17.16, 3.5, Math.PI / 2, 2);
  ad(-17.16, 10.5, Math.PI / 2, 3);
  ad(-4, -2, 0, 3);

  K.plane(4, 1.6, -1.83, 2.2, 1.76, K.mat({ map: metroMapTex }));

  for (let t = 0; t < 3; t++) {
    K.box(-14.5 + t * 1.6, 0.95, -1.4, 1.0, 1.9, 0.55, K.mat({ map: ticketTex }));
  }
  K.box(23.5, 0.95, -0.9, 1.0, 1.9, 0.75, K.mat({ map: vendTex }));
  K.box(23.5, 0.95, 0.8, 1.0, 1.9, 0.75, K.mat({ map: vendTex }));

  const awnTex = K.canvasTex(64, 32, (c) => {
    for (let x = 0; x < 64; x += 8) {
      c.fillStyle = (x / 8) % 2 === 0 ? '#c73a2a' : '#e8e4da';
      c.fillRect(x, 0, 8, 32);
    }
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(0, 28, 64, 4);
  }, 4, 1);
  K.box(11.5, 1.1, 9.5, 3.2, 2.2, 2.4, K.mat('#6a4a2e'));
  K.plane(9.88, 1.0, 9.5, 2.2, 1.5, K.mat({ map: kioskTex }), { ry: -Math.PI / 2 });
  K.box(11.5, 2.26, 9.5, 3.4, 0.12, 2.6, K.mat('#8a2e2e'));
  const awn = K.box(9.56, 1.95, 9.5, 0.05, 0.8, 2.9, K.mat({ map: awnTex }), { solid: false });
  awn.rotation.z = -0.5;
  K.box(9.95, 0.5, 10.9, 0.5, 1.0, 0.5, K.mat('#8a5a2e'));

  const bench = (x, z, ry, oy = 0) => {
    K.box(x, oy + 0.4, z, 1.9, 0.1, 0.6, darkSteel, { ry });
    K.box(x, oy + 0.2, z, 1.9, 0.4, 0.6, darkSteel, { ry }).visible = false;
    K.box(x, oy + 0.49, z, 1.7, 0.09, 0.5, K.mat('#b03a45'), { ry, solid: false });
    K.box(x - 0.75, oy + 0.18, z, 0.12, 0.36, 0.5, darkSteel, { ry, solid: false });
    K.box(x + 0.75, oy + 0.18, z, 0.12, 0.36, 0.5, darkSteel, { ry, solid: false });
  };
  bench(-9, -6.5, 0);
  bench(3, -6.5, 0);
  bench(-13, 6, 0.3);

  for (const [bx, bz] of [[-3, -3], [6.5, -1.2], [13.5, 13]]) {
    K.cyl(bx, 0.45, bz, 0.32, 0.28, 0.9, K.mat('#3a4048'), { solid: true });
    K.cyl(bx, 0.95, bz, 0.34, 0.34, 0.1, K.mat('#e0a32e'));
  }

  const stairTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#a2a2a8';
    c.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(0,0,0,' + rnd() * 0.05 + ')';
      c.fillRect((rnd() * 61) | 0, (rnd() * 61) | 0, 3, 3);
    }
  }, 2, 1);
  const stepMat = K.mat({ map: stairTex });
  for (let s = 0; s < 6; s++) {
    K.box(0, 0.125 * (s + 1), 11.1 + s * 0.62, 4.7, 0.25 * (s + 1), 0.62, stepMat);
    K.box(0, 0.25 * (s + 1) + 0.012, 10.83 + s * 0.62, 4.7, 0.025, 0.09, yellowMat, { solid: false });
  }
  K.box(0, 0.75, 14.8, 4.7, 1.5, 0.7, stepMat);
  K.box(-2.35, 1.4, 12.6, 0.3, 2.8, 5.0, wallMat);
  K.box(2.35, 1.4, 12.6, 0.3, 2.8, 5.0, wallMat);

  for (const [lx, lz, ll] of [[-8, -6.8, 14], [8, -6.8, 14], [-8, 6, 14], [8, 6, 14], [0, 11, 6], [-20.5, -6.8, 5], [20.5, -6.8, 5], [-20.5, 6, 5], [20.5, 6, 5]]) {
    K.plane(lx, WH - 0.02, lz, ll, 0.35, glowMat, { rx: Math.PI / 2, solid: false });
  }

  const clockFace = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#f0f2f4';
    c.beginPath();
    c.arc(32, 32, 28, 0, 7);
    c.fill();
    c.strokeStyle = '#141018';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(32, 32, 28, 0, 7);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(32, 32);
    c.lineTo(32, 12);
    c.moveTo(32, 32);
    c.lineTo(44, 40);
    c.stroke();
  });
  K.box(0, 3.3, -1.8, 0.5, 0.5, 0.1, darkSteel, { solid: false });
  K.plane(0, 3.3, -1.73, 0.45, 0.45, K.mat({ map: clockFace }));

  const shopTex = K.canvasTex(256, 64, (c) => { c.fillStyle = '#e0a32e'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#141018'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText('24 SHOP', 128, 44); });
  const lockerTex = K.canvasTex(256, 128, (c) => { c.fillStyle = '#2e5c8a'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#1e3a5c'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.strokeRect(i * 42 + 4, 4, 38, 56); c.strokeRect(i * 42 + 4, 66, 38, 56); c.fillStyle = '#e8e4da'; c.fillRect(i * 42 + 32, 28, 4, 8); c.fillRect(i * 42 + 32, 90, 4, 8); } }, 3, 1);
  const shelfMat = K.mat('#5a626a');
  K.box(-20.65, WH / 2, 2, 7.3, WH, 0.3, wallMat);
  K.box(-20.65, WH / 2, 12, 7.3, WH, 0.3, wallMat);
  K.box(-17.15, WH / 2, 3.5, 0.3, WH, 3.3, wallMat);
  K.box(-17.15, WH / 2, 10.5, 0.3, WH, 3.3, wallMat);
  K.box(-17.15, 3.45, 7, 0.3, 1.9, 4.0, wallMat);
  K.plane(-16.98, 3.3, 7, 3.4, 0.85, K.mat({ map: shopTex }), { ry: Math.PI / 2 });
  K.box(-23.6, 0.9, 7.5, 0.8, 1.8, 6.0, shelfMat);
  K.plane(-23.19, 0.92, 7.5, 5.9, 1.7, K.mat({ map: kioskTex }), { ry: Math.PI / 2 });
  K.box(-21, 0.9, 11.45, 4.0, 1.8, 0.8, shelfMat);
  K.plane(-21, 0.92, 11.04, 3.9, 1.7, K.mat({ map: kioskTex }), { ry: Math.PI });
  K.box(-20.3, 0.75, 7.0, 0.6, 1.5, 3.6, shelfMat);
  K.plane(-19.99, 0.78, 7.0, 3.5, 1.4, K.mat({ map: kioskTex }), { ry: Math.PI / 2 });
  K.plane(-20.61, 0.78, 7.0, 3.5, 1.4, K.mat({ map: kioskTex }), { ry: -Math.PI / 2 });
  K.box(-21.5, 0.5, 2.75, 3.0, 1.0, 1.2, K.mat('#6a4a2e'));
  K.box(-21.5, 1.03, 2.75, 3.1, 0.06, 1.3, K.mat('#8a5a2e'), { solid: false });
  K.box(-22.5, 1.2, 2.7, 0.5, 0.3, 0.5, K.mat('#3a3a40'), { solid: false });
  K.box(-20.6, 1.15, 2.75, 0.8, 0.24, 0.5, K.mat('#e0a32e'), { solid: false });
  K.box(-17.9, 1.0, 11.3, 1.1, 2.0, 1.1, K.mat('#e8e6e0'));
  K.plane(-17.9, 1.1, 10.74, 0.9, 1.6, K.mat({ color: '#63d0e8', transparent: true, opacity: 0.35 }), { ry: Math.PI });
  K.plane(-17.9, 1.95, 10.73, 0.9, 0.12, glowMat, { ry: Math.PI });
  K.plane(-20.6, WH - 0.02, 7, 5, 0.35, glowMat, { rx: Math.PI / 2, solid: false });
  K.box(23.6, 1.0, 6, 0.9, 2.0, 6.0, K.mat('#2e5c8a'));
  K.plane(23.14, 1.0, 6, 6.0, 2.0, K.mat({ map: lockerTex }), { ry: -Math.PI / 2 });
  bench(20.5, 8.5, 0);
  ad(24.15, 10, -Math.PI / 2, 2);
  ad(-24.15, -6, Math.PI / 2, 3);
  ad(24.15, -6, -Math.PI / 2, 0);
  K.box(0, 1.44, 20.15, 34.6, 0.12, 10.0, K.mat({ map: mezzFloor }));
  K.box(0, 5.45, 20.15, 34.6, 0.1, 10.3, K.mat({ map: ceilTex }));
  K.box(-17.15, 3.45, 20.15, 0.3, 3.9, 10.3, wallMat);
  K.box(17.15, 3.45, 20.15, 0.3, 3.9, 10.3, wallMat);
  K.box(0, 3.45, 25.15, 34.6, 3.9, 0.3, wallMat);
  for (const px of [-8, 8]) K.box(px, 3.45, 20, 0.75, 3.9, 0.75, pillarMat);
  for (let s = 0; s < 4; s++) {
    K.box(0, 1.5 + 0.15 * (s + 1), 22.9 + s * 0.6, 4.7, 0.3 * (s + 1), 0.6, stepMat);
    K.box(0, 1.5 + 0.3 * (s + 1) + 0.012, 22.63 + s * 0.6, 4.7, 0.025, 0.09, yellowMat, { solid: false });
  }
  K.box(-2.35, 3.0, 23.9, 0.3, 3.0, 2.5, wallMat);
  K.box(2.35, 3.0, 23.9, 0.3, 3.0, 2.5, wallMat);
  K.plane(0, 4.0, 24.98, 4.2, 2.4, K.mat({ color: '#c8d8e8', emissive: 0xa8c8e8, emissiveIntensity: 0.45 }), { ry: Math.PI });
  K.plane(0, 5.1, 24.7, 1.2, 0.5, K.mat({ map: signTex }), { ry: Math.PI });
  K.box(-8, 2.425, 24.4, 3.0, 1.85, 1.4, K.mat({ map: ticketTex }));
  K.box(-8, 3.38, 24.4, 3.1, 0.06, 1.5, K.mat('#1e3a5c'), { solid: false });
  K.plane(-8, 2.85, 23.69, 2.6, 0.9, K.mat({ color: '#9fc4d8', transparent: true, opacity: 0.3 }), { ry: Math.PI });
  K.box(-16.7, 2.425, 20, 0.9, 1.85, 5.0, K.mat('#2e5c8a'));
  K.plane(-16.24, 2.425, 20, 5.0, 1.85, K.mat({ map: lockerTex }), { ry: Math.PI / 2 });
  K.box(16.5, 2.425, 18, 1.0, 1.85, 0.75, K.mat({ map: vendTex }), { ry: Math.PI / 2 });
  K.plane(5.5, 3.2, 24.98, 3.5, 2.0, K.mat({ map: metroMapTex }), { ry: Math.PI });
  bench(-12, 18.5, 0, 1.5);
  bench(4, 18.5, 0, 1.5);
  K.cyl(14, 1.95, 23.5, 0.32, 0.28, 0.9, K.mat('#3a4048'), { solid: true });
  K.cyl(14, 2.45, 23.5, 0.34, 0.34, 0.1, K.mat('#e0a32e'));
  K.box(0, 4.75, 15.36, 0.5, 0.5, 0.1, darkSteel, { solid: false });
  K.plane(0, 4.75, 15.42, 0.45, 0.45, K.mat({ map: clockFace }));
  for (const [lx, lz] of [[-9, 20], [9, 20], [0, 23]]) K.plane(lx, 5.38, lz, 10, 0.35, glowMat, { rx: Math.PI / 2, solid: false });
  return K.finish({
    name: 'SUBWAY',
    bg: 0x101014,
    roofY: WH,
    thumb: { pos: [8.5, 2.3, -3], look: [-6, 0.4, -13] },
    colors: ['#e8e4da', '#2e8a5a', '#1e3a5c', '#c73a2a', '#e0a32e', '#3a3a40', '#c8ccd2'],
    playArea: { x0: -23.8, x1: 23.8, z0: -14.8, z1: 24.8 },
    spawnPoints: [
      [-14, 12, 0], [8, 13, 0], [-8, 7, 0], [5, 5, 0], [14, 7, 0],
      [-14, -4.5, 0], [14, -4.5, 0], [0, -5, 0], [-6, -9.5, 0], [8, -9.5, 0],
      [11.5, -13.3, 0], [8, -13.3, 0], [-8.5, -13.3, 0], [-12, -13.3, 0], [3.8, -13.3, -0.9],
      [-20, -9, 0], [20, -9, 0], [-22, 5, 0], [21, 7, 0], [21, 12.5, 0],
      [-12, 20, 1.5], [12, 19, 1.5], [0, 21, 1.5], [-5, 24, 1.5],
    ],
    patrol: [
      [0, 12], [8, 11.5], [13.5, 8], [15, 3.5], [8, 1], [8, -4.5], [3, -6.8],
      [8, -9.8], [13, -10.5], [13, -13.3], [7, -13.3], [-5, -13.3], [-12, -13.3],
      [-5, -9.8], [-9, -6.8], [-14, -4.5], [-8, -1], [-8, 1], [-13, 3.5],
      [-14, 8], [-6, 11], [0, 6], [0, -1],
      [-20, -9.8], [-20, -4.5], [-22, 6], [-18.5, 7], [-20, 13.5], [20, -9.8], [20, -4.5], [20, 7], [20, 12],
      [10, -13.3], [15, -13.3], [0, 17], [-10, 20], [10, 20], [-5, 23], [7, 23.5], [14, 18],
    ],
    seekerSpawn: [0, 2, 0],
    hideSpots: [
      { x: 0.5, z: -14.5, ry: 0, cy: 0.85, colors: ['#e0435a', '#3a9af0'], q: 0.85 },
      { x: -2, z: -14.5, ry: 0, colors: ['#f0a03a', '#3ecf6a'], q: 0.8 },
      { x: 9.5, z: -14.5, ry: 0, cy: 0.75, colors: ['#e0435a', '#b05ae0'], q: 0.82 },
      { x: 9, z: -13.35, ry: Math.PI / 2, floor: 1, colors: ['#4a4e54'], q: 0.8 },
      { x: 13.5, z: -13.35, ry: Math.PI / 2, floor: 1, colors: ['#4a4e54'], q: 0.75 },
      { x: 3.8, z: -13.3, ry: 0, colors: ['#26282e'], q: 0.8 },
      { x: 11.5, z: -13.9, ry: 0, colors: ['#c8ccd2'], q: 0.78 },
      { x: 23.5, z: -14.4, ry: -Math.PI / 2, colors: ['#08080c'], q: 0.78 },
      { x: -23.5, z: -14.4, ry: Math.PI / 2, colors: ['#08080c'], q: 0.78 },
      { x: -18, z: -6.35, ry: 0, colors: ['#2e8a5a'], q: 0.72 },
      { x: 18, z: -7.25, ry: Math.PI, colors: ['#2e8a5a'], q: 0.72 },
      { x: -8.5, z: -13.9, ry: 0, colors: ['#c8ccd2'], q: 0.8 },
      { x: -10.5, z: -12.9, ry: Math.PI / 2, floor: 1, colors: ['#4a4e54'], q: 0.78 },
      { x: -13, z: -1.65, ry: 0, cy: 0.9, colors: ['#c73a2a', '#f0f2f4'], q: 0.8 },
      { x: 13, z: -1.65, ry: 0, cy: 0.9, colors: ['#63d0e8', '#3e9e4f'], q: 0.78 },
      { x: -12, z: -6.35, ry: 0, colors: ['#2e8a5a'], q: 0.72 },
      { x: 6, z: -7.25, ry: Math.PI, colors: ['#2e8a5a'], q: 0.72 },
      { x: -16.6, z: 10.5, ry: -Math.PI / 2, cy: 0.85, colors: ['#1e1a3e', '#63d0e8'], q: 0.78 },
      { x: 13.2, z: 10.8, ry: -Math.PI / 2, colors: ['#6a4a2e'], q: 0.75 },
      { x: 23.5, z: 1.55, ry: Math.PI, colors: ['#c73a2a'], q: 0.7 },
      { x: -13.9, z: -0.9, ry: 0, colors: ['#2e6a8a'], q: 0.7 },
      { x: -3.2, z: 13.5, ry: -Math.PI / 2, colors: ['#e8e4da'], q: 0.68 },
      { x: -19.65, z: 7.0, ry: -Math.PI / 2, colors: ['#c73a2a', '#2e7dd2'], q: 0.76 },
      { x: -20.95, z: 7.0, ry: Math.PI / 2, colors: ['#e0a32e', '#3e9e4f'], q: 0.74 },
      { x: -22.85, z: 7.5, ry: -Math.PI / 2, colors: ['#c73a2a', '#e0a32e'], q: 0.74 },
      { x: -17.9, z: 10.35, ry: 0, colors: ['#e8e6e0'], q: 0.72 },
      { x: 22.75, z: 6, ry: Math.PI / 2, colors: ['#2e5c8a'], q: 0.75 },
      { x: -16.35, z: 20, ry: -Math.PI / 2, colors: ['#2e5c8a'], q: 0.74 },
      { x: -8, z: 23.3, ry: 0, colors: ['#2e6a8a'], q: 0.72 },
      { x: 5.5, z: 24.6, ry: 0, colors: ['#f0f2f4', '#1e3a5c'], q: 0.7 },
      { x: 16.0, z: 18, ry: Math.PI / 2, colors: ['#c73a2a'], q: 0.7 },
      { x: 0, z: 24.55, ry: 0, colors: ['#e8e4da'], q: 0.62 },
    ],
  });
}

export function buildBricksMap() {
  const K = createKit();
  const WH = 5.0;
  const W = winterDeko();
  const BRICK_COLS = ['#d93a2a', '#2a6bd9', '#e8c020', '#3ea83e', '#e8842a', '#f0f0ea'];

  const studPlate = (base, hi, lo) => K.canvasTex(128, 128, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const cx = x * 32 + 16;
        const cy = y * 32 + 16;
        c.fillStyle = lo;
        c.beginPath();
        c.arc(cx + 2, cy + 2, 9, 0, 7);
        c.fill();
        c.fillStyle = base;
        c.beginPath();
        c.arc(cx, cy, 9, 0, 7);
        c.fill();
        c.fillStyle = hi;
        c.beginPath();
        c.arc(cx - 2.5, cy - 2.5, 4, 0, 7);
        c.fill();
      }
    }
  }, 16, 14);

  const grassPlate = W ? studPlate('#e7edf4', '#ffffff', '#c2cedb') : studPlate('#4fae3e', '#6ec95c', '#3a8a2c');

  const roadTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#6e7076';
    c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const cx = x * 32 + 16;
        const cy = y * 32 + 16;
        c.fillStyle = '#5c5e64';
        c.beginPath();
        c.arc(cx + 2, cy + 2, 9, 0, 7);
        c.fill();
        c.fillStyle = '#6e7076';
        c.beginPath();
        c.arc(cx, cy, 9, 0, 7);
        c.fill();
        c.fillStyle = '#7e8086';
        c.beginPath();
        c.arc(cx - 2.5, cy - 2.5, 4, 0, 7);
        c.fill();
      }
    }
    c.fillStyle = '#f0f0ea';
    c.fillRect(0, 60, 36, 8);
    c.fillRect(56, 60, 36, 8);
  }, 8, 2);

  const waterTex = W ? studPlate('#9fcfe8', '#d9f0fa', '#7fb2cc') : studPlate('#3a9ad9', '#63c4f0', '#2a7ab0');

  const wallTex = K.canvasTex(256, 512, (c) => {
    const rows = ['#d93a2a', '#2a6bd9', '#e8c020', '#3ea83e', '#e8842a', '#f0f0ea', '#2a6bd9', '#d93a2a', '#3ea83e', '#e8c020'];
    for (let r = 0; r < 10; r++) {
      const y = r * 51.2;
      c.fillStyle = rows[r];
      c.fillRect(0, y, 256, 51.2);
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.fillRect(0, y + 3, 256, 7);
      c.fillStyle = 'rgba(0,0,0,0.22)';
      c.fillRect(0, y + 47, 256, 4.2);
      const off = (r % 2) * 42;
      for (let x = 0; x < 4; x++) {
        c.fillRect(((x * 85 + off) % 256), y, 4, 51.2);
      }
    }
  }, 4, 1);

  const ceilTex = K.canvasTex(256, 256, (c) => {
    if (W) return bricksHimmel(c);
    c.fillStyle = '#a8d8f0';
    c.fillRect(0, 0, 256, 256);
    const cloud = (cx, cy, s) => {
      c.fillStyle = '#dceef8';
      c.beginPath();
      c.ellipse(cx, cy + 6 * s, 34 * s, 12 * s, 0, 0, 7);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(cx - 16 * s, cy, 13 * s, 0, 7);
      c.arc(cx, cy - 7 * s, 17 * s, 0, 7);
      c.arc(cx + 17 * s, cy, 12 * s, 0, 7);
      c.fill();
    };
    cloud(60, 60, 1.1);
    cloud(180, 130, 1.4);
    cloud(100, 205, 0.9);
    c.fillStyle = '#f6e58a';
    c.beginPath();
    c.arc(228, 34, 20, 0, 7);
    c.fill();
    c.fillStyle = '#f9edaa';
    c.beginPath();
    c.arc(228, 34, 14, 0, 7);
    c.fill();
  }, 2, 2);

  const matCache = new Map();
  const matFor = (col) => {
    if (!matCache.has(col)) matCache.set(col, K.mat({ color: col, roughness: 0.55 }));
    return matCache.get(col);
  };

  const noppen = new Map();
  const noppe = (nx, ny, nz, col) => { if (!noppen.has(col)) noppen.set(col, []); noppen.get(col).push(nx, ny, nz); };
  const noppenRaster = (x, yTop, z, w, d, col) => {
    const nx = Math.max(1, Math.round(w / 0.46)), nz = Math.max(1, Math.round(d / 0.46));
    for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) noppe(x + (ix + 0.5) * (w / nx) - w / 2, yTop + 0.04, z + (iz + 0.5) * (d / nz) - d / 2, col);
  };
  const brick = (x, y, z, w, h, d, col, opts = {}) => {
    const b = K.box(x, y, z, w, h, d, matFor(col), opts);
    if (opts.studs !== false && h >= 0.28) {
      const nx = Math.max(1, Math.round(w / 0.46));
      const nz = Math.max(1, Math.round(d / 0.46));
      if (nx * nz <= 40) {
        const ry = opts.ry || 0;
        const cosR = Math.cos(ry), sinR = Math.sin(ry);
        for (let ix = 0; ix < nx; ix++) {
          for (let iz = 0; iz < nz; iz++) {
            const lx = (ix + 0.5) * (w / nx) - w / 2;
            const lz = (iz + 0.5) * (d / nz) - d / 2;
            noppe(x + lx * cosR + lz * sinR, y + h / 2 + 0.04, z - lx * sinR + lz * cosR, col);
          }
        }
      }
    }
    return b;
  };

  K.box(0, -0.05, 0, 46.0, 0.1, 36.0, K.mat({ map: grassPlate }));
  K.box(0, -0.04, -1.5, 46.0, 0.12, 3.6, K.mat({ map: roadTex }));
  K.box(3.2, -0.03, 8.9, 3.0, 0.14, 17.5, K.mat({ map: waterTex }));
  K.box(3, -0.03, 16.0, 18, 0.14, 3.2, K.mat({ map: waterTex }));

  const wallMat = K.mat({ map: wallTex });
  K.box(0, WH / 2, -18.15, 46.3, WH, 0.3, wallMat);
  K.box(0, WH / 2, 18.15, 46.3, WH, 0.3, wallMat);
  K.box(-23.15, WH / 2, 0, 0.3, WH, 36.3, wallMat);
  K.box(23.15, WH / 2, 0, 0.3, WH, 36.3, wallMat);
  K.box(0, WH + 0.05, 0, 46.3, 0.1, 36.3, K.mat({ map: ceilTex }));

  brick(-12.5, 0.75, 4.7, 5.4, 1.5, 0.5, '#e8c020', { studs: false });
  brick(-6.6, 0.75, 7.2, 0.5, 1.5, 5.5, '#e8c020', { studs: false });
  brick(-12.5, 0.75, 9.7, 5.4, 1.5, 0.5, '#e8c020', { studs: false });
  brick(-15.1, 0.75, 8.2, 0.5, 1.5, 3.5, '#e8c020', { studs: false });
  brick(-15.1, 0.75, 5.5, 0.5, 1.5, 1.2, '#e8c020', { studs: false });
  for (let zi = 0; zi < 6; zi++) {
    brick(-6.6, 1.75, 4.95 + zi * 0.92, 0.5, 0.5, 0.46, '#e8c020');
  }
  for (let xi = 0; xi < 6; xi++) {
    brick(-14.85 + xi * 0.92, 1.75, 4.7, 0.46, 0.5, 0.5, '#e8c020');
    brick(-14.85 + xi * 0.92, 1.75, 9.7, 0.46, 0.5, 0.5, '#e8c020');
  }
  brick(-9.38, 0.75, 4.7, 0.9, 1.5, 0.5, '#e8c020', { studs: false });
  brick(-15.65, 1.3, 8.4, 2.2, 2.6, 2.2, '#d93a2a', { studs: false });
  brick(-15.65, 2.75, 8.4, 2.4, 0.3, 2.4, '#f0f0ea', { studs: false });
  brick(-14.45, 0.35, 6.3, 0.9, 0.7, 0.9, '#2a6bd9');
  brick(-14.55, 0.95, 7.15, 0.9, 0.5, 0.9, '#3ea83e');
  brick(-15, 1.5, 8.0, 0.9, 0.5, 0.9, '#e8842a');
  K.cyl(-15.65, 3.6, 8.4, 0.035, 0.035, 1.4, K.mat('#8a8a90'));
  const flag = new THREE.Mesh(new THREE.BufferGeometry(), K.mat('#d93a2a'));
  flag.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.7, -0.14, 0, 0, -0.32, 0], 3));
  flag.geometry.computeVertexNormals();
  flag.material.side = THREE.DoubleSide;
  flag.position.set(-15.62, 4.25, 8.4);
  K.group.add(flag);

  brick(9.5, 1.1, -8.9, 4.6, 2.2, 0.4, '#d93a2a', { studs: false });
  brick(7.4, 1.1, -6.9, 0.4, 2.2, 4.4, '#d93a2a', { studs: false });
  brick(11.6, 1.1, -6.9, 0.4, 2.2, 4.4, '#d93a2a', { studs: false });
  brick(8.1, 1.1, -4.9, 1.8, 2.2, 0.4, '#d93a2a', { studs: false });
  brick(11.2, 1.1, -4.9, 1.2, 2.2, 0.4, '#d93a2a', { studs: false });
  brick(9.9, 2.0, -4.9, 1.6, 0.4, 0.4, '#d93a2a', { studs: false });
  const roofA = brick(9.5, 2.68, -8.05, 5.6, 0.16, 2.5, '#2a6bd9', { studs: false });
  roofA.rotation.x = -0.39;
  const roofB = brick(9.5, 2.68, -5.75, 5.6, 0.16, 2.5, '#2a6bd9', { studs: false });
  roofB.rotation.x = 0.39;
  brick(9.5, 3.12, -6.9, 5.7, 0.22, 0.28, '#1e4fa8', { studs: false, solid: false });
  for (const gx of [7.4, 11.6]) {
    brick(gx, 2.34, -6.9, 0.4, 0.28, 2.5, '#d93a2a', { studs: false });
    brick(gx, 2.62, -6.9, 0.4, 0.28, 1.2, '#d93a2a', { studs: false });
  }
  brick(8.18, 0.5, -8.65, 1.2, 1.0, 0.5, '#f0f0ea', { studs: false });
  brick(10.82, 0.5, -8.65, 1.2, 1.0, 0.5, '#f0f0ea', { studs: false });
  brick(8.6, 0.35, -6.6, 0.9, 0.7, 0.9, '#e8c020');
  brick(10.4, 0.3, -6.2, 0.7, 0.6, 0.7, '#3ea83e');

  for (const [bx, bh] of [[1.2, 0.4], [2.2, 0.8], [3.2, 1.1], [4.2, 0.8], [5.2, 0.4]]) {
    brick(bx, bh / 2, 7.0, 1.0, bh, 2.4, '#8a8a90', { studs: bh < 1.0 });
  }

  const towerCols = ['#d93a2a', '#2a6bd9', '#e8c020', '#3ea83e', '#e8842a'];
  for (let t = 0; t < 5; t++) {
    const a = t * 0.9;
    brick(11.5 + Math.cos(a) * 0.55, 0.275 + t * 0.55, 8.5 + Math.sin(a) * 0.55, 1.7, 0.55, 1.7, towerCols[t], { studs: t === 4 });
  }
  brick(13.8, 0.35, 10.2, 0.9, 0.7, 0.9, '#2a6bd9');
  brick(13.22, 0.3, 8.4, 0.7, 0.6, 0.7, '#f0f0ea');

  const crate = brick(-11.5, 1.0, -8.5, 3.4, 2.0, 2.3, '#e8c020', { studs: false, ry: 0.35, solid: false });
  crate.rotation.z = 0.12;
  K.box(-11.5, 1.0, -8.5, 3.4, 2.0, 2.3, matFor('#e8c020'), { ry: 0.35 }).visible = false;
  const spill = [
    [-9.2, 0.25, -9.6, '#d93a2a'], [-8.31, 0.225, -8.71, '#2a6bd9', 0], [-9.734, 0.225, -7.694, '#3ea83e', 0.35],
    [-7.6, 0.2, -9.9, '#e8842a'], [-8.8, 0.7, -9.2, '#f0f0ea'], [-10.4, 0.25, -10.3, '#2a6bd9', 0.35],
  ];
  for (const [sx, sy, sz, sc, sr] of spill) {
    brick(sx, sy, sz, 0.9, sy > 0.5 ? 0.5 : 0.45, 0.55, sc, { ry: sr !== undefined ? sr : (sx * 7) % 1.2 });
  }

  const letter = (ch, x, z, col) => {
    brick(x, 0.45, z, 0.9, 0.9, 0.9, col, { studs: false });
    const t = K.canvasTex(64, 64, (c) => {
      c.fillStyle = col;
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#f0f0ea';
      c.font = 'bold 44px sans-serif';
      c.textAlign = 'center';
      c.fillText(ch, 32, 48);
    });
    K.plane(x, 0.45, z + 0.46, 0.88, 0.88, K.mat({ map: t }));
    K.plane(x, 0.45, z - 0.46, 0.88, 0.88, K.mat({ map: t }), { ry: Math.PI });
  };
  letter('P', -2.2, -6.4, '#d93a2a');
  letter('T', -1.0, -6.9, '#2a6bd9');
  letter('H', 0.2, -6.3, '#3ea83e');
  brick(-1.0, 1.15, -6.9, 0.9, 0.9, 0.9, '#e8c020', { studs: true });

  brick(-8, 0.55, -1.5, 1.9, 0.6, 1.1, '#d93a2a', { studs: false });
  brick(-8.2, 1.1, -1.5, 1.0, 0.5, 1.0, '#d93a2a', { studs: true });
  K.plane(-7.68, 1.1, -1.5, 0.85, 0.4, K.mat({ color: '#bfe3f0', roughness: 0.2 }), { ry: Math.PI / 2 });
  K.plane(-8.72, 1.1, -1.5, 0.85, 0.4, K.mat({ color: '#bfe3f0', roughness: 0.2 }), { ry: -Math.PI / 2 });
  for (const [wx, wz] of [[-8.6, -0.9], [-7.4, -0.9], [-8.6, -2.1], [-7.4, -2.1]]) {
    const tire = K.cyl(wx, 0.28, wz, 0.26, 0.26, 0.18, matFor('#2a2a30'), { solid: true });
    tire.rotation.x = Math.PI / 2;
    tire.userData.kletterfrei = true;
    const rim = K.cyl(wx, 0.28, wz + (wz < -1.5 ? -0.1 : 0.1), 0.11, 0.11, 0.02, matFor('#e8c020'));
    rim.rotation.x = Math.PI / 2;
  }
  for (const hy of [-1.15, -1.85]) {
    const hl2 = K.cyl(-7.02, 0.6, hy, 0.07, 0.07, 0.06, matFor('#f6e58a'));
    hl2.rotation.z = Math.PI / 2;
  }

  for (const zx of [7.7, 8.6, 9.5, 10.4, 11.3]) {
    K.plane(zx, 0.026, -1.5, 0.5, 3.3, K.mat('#f0f0ea'), { rx: -Math.PI / 2 });
  }

  const tree = (x, z) => {
    brick(x, 0.75, z, 0.5, 1.5, 0.5, '#8a5a2e', { studs: false });
    brick(x, 1.95, z, 1.4, 1.0, 1.4, '#3ea83e', { studs: false });
    brick(x, 2.85, z, 0.9, 0.8, 0.9, W ? '#f0f0ea' : '#4fae3e');
  };
  tree(-4.2, 12.0);
  tree(15.0, 3.6);
  tree(3.5, -12.3);

  brick(-13.8, 0.3, 8.6, 1.0, 0.6, 0.72, '#6b4522', { studs: false });
  K.box(-14.45, 0.3, 8.6, 0.32, 0.6, 0.82, matFor('#6b4522')).visible = false;
  for (const bxOff of [-0.28, 0.28]) {
    brick(-13.8 + bxOff, 0.3, 8.6, 0.1, 0.64, 0.76, '#c9a04a', { studs: false, solid: false });
  }
  brick(-13.8, 0.34, 8.22, 0.14, 0.18, 0.06, '#f6c92a', { studs: false, solid: false });
  for (const [gx, gz, gr] of [[-13.95, 8.55, 0.13], [-13.62, 8.62, 0.11], [-13.8, 8.72, 0.1], [-14.02, 8.72, 0.09]]) {
    K.cyl(gx, 0.64, gz, gr, gr, 0.09, matFor('#f6c92a'));
  }
  const gold1 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), matFor('#f6c92a'));
  gold1.position.set(-13.7, 0.72, 8.5);
  K.group.add(gold1);
  const lid = brick(-13.8, 0.82, 8.98, 1.0, 0.5, 0.16, '#8a5a2e', { studs: false, solid: false });
  lid.rotation.x = 0.35;
  brick(-13.8, 0.86, 9.04, 0.1, 0.54, 0.2, '#c9a04a', { studs: false, solid: false });
  for (const [mx, mz] of [[-13.3, 8.1], [-14.2, 8.0], [-13.7, 7.8]]) {
    K.cyl(mx, 0.03, mz, 0.12, 0.12, 0.06, matFor('#f6c92a'));
  }

  const flower = (x, z) => {
    K.cyl(x, 0.3, z, 0.05, 0.05, 0.6, matFor('#3ea83e'));
    const kern = K.cyl(x, 0.5, z, 0.32, 0.32, 1.0, matFor('#3ea83e'), { solid: true });
    kern.visible = false;
    kern.userData.kletterfrei = true;
    K.cyl(x, 0.66, z, 0.12, 0.12, 0.1, matFor('#f6c92a'));
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      K.cyl(x + Math.cos(a) * 0.2, 0.64, z + Math.sin(a) * 0.2, 0.11, 0.11, 0.07, matFor('#e05a8a'));
    }
  };
  flower(7.5, 10.8);
  flower(-6.2, 12.6);

  const scatter = [
    [-3.5, 5.5, 1.8, 0.5, 0.9, '#d93a2a', 0.3], [-1.2, 9.8, 0.9, 0.5, 0.9, '#2a6bd9', 1.1],
    [7.5, 3.0, 1.8, 0.5, 0.9, '#3ea83e', 0.7], [13.5, 1.8, 0.9, 0.5, 0.9, '#e8c020', 0.2],
    [-7.5, 0.6, 0.9, 0.5, 0.9, '#e8842a', 1.4], [-13.5, -3.5, 1.8, 0.5, 0.9, '#2a6bd9', 0.9], [-9.5, -16.0, 0.9, 0.5, 0.9, '#f0f0ea', 0.8], [20.5, 15.5, 1.8, 0.5, 0.9, '#2a6bd9', 0.5],
    [1.5, -10.5, 0.9, 0.5, 0.9, '#d93a2a', 0.4], [9.5, -15.5, 1.8, 0.5, 0.9, '#f0f0ea', 1.0],
    [-12.0, 16.6, 0.9, 0.5, 0.9, '#3ea83e', 0.6], [6.3, 12.5, 1.8, 0.5, 0.9, '#e8842a', 1.2],
  ];
  for (const [sx, sz, sw, sh, sd, sc, sr] of scatter) {
    brick(sx, sh / 2, sz, sw, sh, sd, sc, { ry: sr });
  }
  brick(-3.5, 0.75, 5.5, 0.9, 0.5, 0.9, '#e8c020', { ry: 0.3 });
  brick(9.5, 0.75, -15.5, 0.9, 0.5, 0.9, '#2a6bd9', { ry: 1.0 });
  brick(6.3, 0.75, 12.5, 0.9, 0.5, 0.9, '#f0f0ea', { ry: 1.2 });

  const auto = (x, z, col) => {
    brick(x, 0.55, z, 1.9, 0.6, 1.1, col, { studs: false });
    brick(x - 0.2, 1.1, z, 1.0, 0.5, 1.0, col, { studs: true });
    K.plane(x + 0.32, 1.1, z, 0.85, 0.4, K.mat({ color: '#bfe3f0', roughness: 0.2 }), { ry: Math.PI / 2 });
    K.plane(x - 0.72, 1.1, z, 0.85, 0.4, K.mat({ color: '#bfe3f0', roughness: 0.2 }), { ry: -Math.PI / 2 });
    for (const [wx, wz] of [[x - 0.6, z + 0.6], [x + 0.6, z + 0.6], [x - 0.6, z - 0.6], [x + 0.6, z - 0.6]]) {
      const tire = K.cyl(wx, 0.28, wz, 0.26, 0.26, 0.18, matFor('#2a2a30'), { solid: true });
      tire.rotation.x = Math.PI / 2;
      tire.userData.kletterfrei = true;
    }
    for (const hy of [z + 0.35, z - 0.35]) {
      const hl2 = K.cyl(x + 0.98, 0.6, hy, 0.07, 0.07, 0.06, matFor('#f6e58a'));
      hl2.rotation.z = Math.PI / 2;
    }
  };
  K.box(17.5, -0.035, -8.4, 9.4, 0.13, 10.2, K.mat({ map: roadTex }));
  brick(17.5, 4.25, -10, 7.0, 0.3, 5.0, '#f0f0ea', { studs: false }).userData.kletterfrei = true;
  noppenRaster(17.5, 4.64, -10, 7.2, 5.2, W ? '#f0f0ea' : '#d93a2a');
  for (const lx of [16.0, 19.0]) K.plane(lx, 4.09, -10, 1.6, 0.3, K.mat({ color: '#fff6d0', emissive: 0xfff0b0, emissiveIntensity: 0.9 }), { rx: Math.PI / 2, solid: false });
  brick(17.5, 4.52, -10, 7.2, 0.24, 5.2, W ? '#f0f0ea' : '#d93a2a', { studs: false, solid: false });
  for (const [px, pz] of [[14.6, -12.0], [20.4, -12.0], [14.6, -8.0], [20.4, -8.0]]) brick(px, 2.05, pz, 0.5, 4.1, 0.5, '#d93a2a', { studs: false }).userData.kletterfrei = true;
  for (const px of [16.3, 18.7]) {
  brick(px, 0.7, -11.0, 0.8, 1.4, 0.6, '#2a6bd9', { studs: false }).userData.kletterfrei = true;
  brick(px, 1.5, -11.0, 0.8, 0.2, 0.6, '#f0f0ea', { studs: true, solid: false });
  brick(px + 0.5, 0.75, -11.0, 0.12, 0.3, 0.16, '#2a2a30', { studs: false, solid: false });
  K.cyl(px + 0.5, 1.15, -11.0, 0.025, 0.025, 0.5, matFor('#2a2a30'));
  K.plane(px, 1.2, -10.69, 0.5, 0.2, K.mat({ color: '#f0f0ea' }));
    K.plane(px, 0.95, -10.69, 0.5, 0.35, K.mat({ color: '#141c22', emissive: 0x63d0e8, emissiveIntensity: 0.35 }));
    brick(px + 0.5, 0.95, -11.0, 0.1, 0.5, 0.1, '#2a2a30', { studs: false, solid: false });
  }
  auto(17.5, -8.9, '#e8c020');
  brick(21.6, 1.0, -10, 1.4, 2.0, 3.2, '#e8c020', { studs: false }).userData.kletterfrei = true;
  brick(21.6, 2.12, -10, 1.6, 0.24, 3.4, '#2a6bd9', { studs: false, solid: false });
  noppenRaster(21.6, 2.24, -10, 1.6, 3.4, W ? '#f0f0ea' : '#2a6bd9');
  K.plane(20.89, 0.9, -8.75, 0.7, 1.8, K.mat('#6b4522'), { ry: -Math.PI / 2 });
  K.plane(20.89, 1.9, -10.2, 1.6, 0.36, K.mat({ map: (() => K.canvasTex(128, 32, (c) => { c.fillStyle = '#d93a2a'; c.fillRect(0, 0, 128, 32); c.fillStyle = '#f0f0ea'; c.font = 'bold 20px sans-serif'; c.textAlign = 'center'; c.fillText('SHOP', 64, 24); }))() }), { ry: -Math.PI / 2 });
  K.cyl(20.2, 0.4, -12.8, 0.24, 0.2, 0.8, matFor('#3ea83e'), { solid: true, seg: 12 });
  K.plane(20.89, 1.2, -10, 2.6, 1.2, K.mat({ color: '#bfe3f0', roughness: 0.2 }), { ry: -Math.PI / 2 });
  const gasTex = K.canvasTex(128, 64, (c) => { c.fillStyle = '#d93a2a'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#f0f0ea'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('GAS', 64, 47); });
  brick(14.0, 2.0, -5.2, 0.4, 4.0, 0.4, '#d93a2a', { studs: false }).userData.kletterfrei = true;
  brick(14.0, 4.2, -5.2, 1.7, 0.9, 0.36, '#e8c020', { studs: false });
  K.plane(14.0, 4.2, -5.01, 1.6, 0.8, K.mat({ map: gasTex }));
  K.plane(14.0, 4.2, -5.39, 1.6, 0.8, K.mat({ map: gasTex }), { ry: Math.PI });
  brick(20.3, 0.5, -6.6, 1.0, 1.0, 0.7, '#8a8a90', { studs: false });
  K.cyl(20.3, 1.15, -6.6, 0.22, 0.22, 0.3, matFor('#2a2a30'));
  const dirtPlate = studPlate('#a07a48', '#b98c58', '#8a6a3a');
  K.box(-18.2, -0.03, -12.5, 8.8, 0.14, 9.8, K.mat({ map: dirtPlate }));
  brick(-18.5, 1.3, -15.75, 6.0, 2.6, 0.4, '#d93a2a', { studs: false });
  for (const cx of [-21.3, -15.7]) brick(cx, 1.3, -11.05, 0.44, 2.6, 0.16, '#f0f0ea', { studs: false, solid: false });
  brick(-18.5, 2.68, -11.2, 5.6, 0.16, 0.16, '#f0f0ea', { studs: false, solid: false });
  K.plane(-18.5, 1.9, -15.53, 1.0, 0.8, K.mat('#6b4522'));
  brick(-21.3, 1.3, -13.5, 0.4, 2.6, 4.9, '#d93a2a', { studs: false });
  brick(-15.7, 1.3, -13.5, 0.4, 2.6, 4.9, '#d93a2a', { studs: false });
  brick(-18.5, 2.35, -11.25, 6.0, 0.5, 0.4, '#d93a2a', { studs: false });
  const dachL = brick(-20.19, 3.145, -13.5, 3.7, 0.16, 5.4, '#8a5a2e', { studs: false });
  dachL.rotation.z = 0.42;
  const dachR = brick(-16.81, 3.145, -13.5, 3.7, 0.16, 5.4, '#8a5a2e', { studs: false });
  dachR.rotation.z = -0.42;
  brick(-18.5, 3.93, -13.5, 0.5, 0.26, 5.5, '#6b4522', { studs: false, solid: false });
  for (const [hx, hz] of [[-20.2, -14.6], [-19.0, -14.6], [-20.2, -12.4]]) K.cyl(hx, 0.42, hz, 0.45, 0.45, 0.84, matFor('#e8c020'), { solid: true, seg: 12 });
  K.cyl(-19.7, 1.26, -14.6, 0.45, 0.45, 0.84, matFor('#e8c020'), { solid: true, seg: 12 });
  K.cyl(-13.0, 0.42, -12.6, 0.45, 0.45, 0.84, matFor('#e8c020'), { solid: true, seg: 12 });
  K.cyl(-13.4, 2.0, -15.6, 1.0, 1.0, 4.0, matFor('#8a8a90'), { solid: true, seg: 16 });
  const siloDach = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), matFor('#d93a2a'));
  siloDach.position.set(-13.4, 4.0, -15.6);
  K.group.add(siloDach);
  K.collisionMeshes.push(siloDach);
  for (let i = 0; i < 6; i++) brick(-12.36, 0.6 + i * 0.6, -15.6, 0.12, 0.06, 0.5, '#2a2a30', { studs: false, solid: false });
  for (const dz of [-0.25, 0.25]) K.cyl(-12.36, 2.0, -15.6 + dz, 0.03, 0.03, 3.8, matFor('#2a2a30'));
  const schwein = (x, z, ry) => {
    brick(x, 0.45, z, 0.9, 0.5, 0.5, '#f0a0b8', { studs: false, ry });
    brick(x + Math.cos(ry) * 0.55, 0.55, z - Math.sin(ry) * 0.55, 0.4, 0.4, 0.42, '#f0a0b8', { studs: false, solid: false, ry });
    brick(x + Math.cos(ry) * 0.78, 0.5, z - Math.sin(ry) * 0.78, 0.1, 0.16, 0.2, '#e07a98', { studs: false, solid: false, ry });
    for (const [ox, oz] of [[-0.3, -0.15], [0.3, -0.15], [-0.3, 0.15], [0.3, 0.15]]) brick(x + Math.cos(ry) * ox + Math.sin(ry) * oz, 0.1, z - Math.sin(ry) * ox + Math.cos(ry) * oz, 0.14, 0.2, 0.14, '#f0a0b8', { studs: false, solid: false });
  };
  schwein(-20.0, -9.4, 0.3);
  schwein(-18.2, -9.0, -1.2);
  brick(-16.4, 0.18, -9.9, 1.0, 0.36, 0.44, '#6b4522', { studs: false });
  K.plane(-16.4, 0.37, -9.9, 0.86, 0.3, K.mat('#63c4f0'), { rx: -Math.PI / 2 });
  brick(-17.7, 0.5, -6.0, 1.6, 0.3, 1.0, '#8a8a90', { studs: false });
  brick(-17.7, 0.3, -6.0, 1.6, 0.6, 1.0, '#8a8a90', { studs: false }).visible = false;
  for (const dz of [-0.55, 0.55]) { const rad = K.cyl(-17.7, 0.3, -6.0 + dz, 0.28, 0.28, 0.2, matFor('#2a2a30'), { solid: true }); rad.rotation.x = Math.PI / 2; rad.userData.kletterfrei = true; }
  K.cyl(-17.7, 1.05, -6.0, 0.45, 0.45, 0.8, matFor('#e8c020'), { solid: true, seg: 12 });
  brick(-16.6, 0.5, -6.0, 0.6, 0.08, 0.08, '#8a8a90', { studs: false, solid: false });
  K.box(-10.5, -0.025, -13.5, 3.2, 0.15, 2.6, K.mat({ map: dirtPlate }));
  const beet = K.box(-10.5, 0.5, -13.5, 2.9, 1.0, 2.1, matFor('#3ea83e'));
  beet.visible = false;
  beet.userData.kletterfrei = true;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { K.cyl(-11.7 + c * 0.8, 0.22, -14.3 + r * 0.8, 0.04, 0.04, 0.44, matFor('#3ea83e')); brick(-11.7 + c * 0.8, 0.48, -14.3 + r * 0.8, 0.22, 0.2, 0.22, (r + c) % 2 ? '#d93a2a' : '#3ea83e', { studs: false, solid: false }); }
  for (let i = 0; i < 7; i++) brick(-21.0 + i * 1.2, 0.45, -8.0, 0.16, 0.9, 0.16, '#f0f0ea', { studs: false });
  brick(-17.4, 0.75, -8.0, 7.4, 0.1, 0.08, '#f0f0ea', { studs: false, solid: false });
  brick(-17.4, 0.4, -8.0, 7.4, 0.1, 0.08, '#f0f0ea', { studs: false, solid: false });
  brick(-15.2, 0.6, -6.0, 1.8, 0.8, 1.0, '#3ea83e', { studs: false });
  brick(-15.7, 1.35, -6.0, 0.8, 0.7, 0.9, '#3ea83e', { studs: true });
  K.plane(-15.29, 1.35, -6.0, 0.7, 0.45, K.mat({ color: '#bfe3f0', roughness: 0.2 }), { ry: Math.PI / 2 });
  for (const wz of [-6.55, -5.45]) { const rad = K.cyl(-15.8, 0.5, wz, 0.48, 0.48, 0.3, matFor('#2a2a30'), { solid: true }); rad.rotation.x = Math.PI / 2; rad.userData.kletterfrei = true; const radK = K.cyl(-14.5, 0.3, wz, 0.28, 0.28, 0.24, matFor('#2a2a30'), { solid: true }); radK.rotation.x = Math.PI / 2; radK.userData.kletterfrei = true; }
  K.cyl(-14.7, 1.35, -6.3, 0.05, 0.05, 0.7, matFor('#8a8a90'));
  K.cyl(-8.6, 1.0, -13.5, 0.06, 0.06, 2.0, matFor('#8a5a2e'));
  brick(-8.6, 1.6, -13.5, 1.2, 0.1, 0.1, '#8a5a2e', { studs: false, solid: false });
  brick(-8.6, 2.15, -13.5, 0.4, 0.4, 0.4, '#e8c020', { studs: false, solid: false });
  brick(-8.6, 2.42, -13.5, 0.7, 0.14, 0.7, '#6b4522', { studs: false, solid: false });
  brick(-8.6, 1.3, -13.5, 0.55, 0.5, 0.35, '#2a6bd9', { studs: false, solid: false });
  brick(-20.5, 2.4, 1.3, 2.6, 0.2, 1.5, '#2a6bd9', { studs: false });
  noppenRaster(-20.5, 2.5, 1.3, 2.6, 1.5, W ? '#f0f0ea' : '#2a6bd9');
  brick(-20.5, 0.075, 0.42, 4.6, 0.15, 0.24, '#8a8a90', { studs: false });
  K.cyl(-18.0, 0.4, 1.4, 0.24, 0.2, 0.8, matFor('#3ea83e'), { solid: true, seg: 12 });
  K.plane(-18.66, 1.7, 0.9, 0.4, 0.55, K.mat({ map: K.canvasTex(32, 48, (c) => { c.fillStyle = '#f0f0ea'; c.fillRect(0, 0, 32, 48); c.fillStyle = '#2a2a30'; for (let r = 0; r < 6; r++) c.fillRect(4, 6 + r * 7, 24 - (r % 2) * 8, 3); }) }), { ry: -Math.PI / 2 });
  for (const px of [-21.65, -19.35]) brick(px, 1.15, 1.95, 0.2, 2.3, 0.2, '#8a8a90', { studs: false });
  K.plane(-20.5, 1.3, 1.99, 2.4, 1.9, K.mat({ color: '#bfe3f0', transparent: true, opacity: 0.35, roughness: 0.2 }));
  brick(-20.5, 0.22, 1.5, 2.0, 0.44, 0.5, '#8a8a90', { studs: false });
  K.cyl(-18.6, 1.4, 0.9, 0.04, 0.04, 2.8, matFor('#8a8a90'));
  const busTex = K.canvasTex(64, 64, (c) => { c.fillStyle = '#e8c020'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill(); c.fillStyle = '#3ea83e'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('H', 32, 46); });
  K.plane(-18.6, 2.55, 0.9, 0.6, 0.6, K.mat({ map: busTex }));
  K.plane(-18.6, 2.55, 0.9, 0.6, 0.6, K.mat({ map: busTex }), { ry: Math.PI });
  for (const zx of [-16.6, -15.7, -14.8, -13.9, -13.0]) K.plane(zx, 0.026, -1.5, 0.5, 3.3, K.mat('#f0f0ea'), { rx: -Math.PI / 2 });
  const zeltL = brick(-19.5, 0.7, 14.5, 1.72, 0.1, 2.0, '#e8842a', { studs: false });
  zeltL.rotation.z = 0.95;
  const zeltR = brick(-18.5, 0.7, 14.5, 1.72, 0.1, 2.0, '#e8842a', { studs: false });
  zeltR.rotation.z = -0.95;
  brick(-19.0, 1.42, 14.5, 0.2, 0.12, 2.1, '#d93a2a', { studs: false, solid: false });
  const zelt2L = brick(-21.5, 0.5, 16.4, 1.22, 0.08, 1.5, '#2a6bd9', { studs: false });
  zelt2L.rotation.z = 0.95;
  const zelt2R = brick(-20.8, 0.5, 16.4, 1.22, 0.08, 1.5, '#2a6bd9', { studs: false });
  zelt2R.rotation.z = -0.95;
  brick(-17.3, 0.25, 14.9, 0.6, 0.5, 0.42, '#2a6bd9', { studs: false });
  brick(-17.3, 0.53, 14.9, 0.64, 0.06, 0.46, '#f0f0ea', { studs: false, solid: false });
  for (const a of [0.4, 2.3, 4.2]) { const stamm = K.cyl(-15.5 + Math.cos(a) * 1.5, 0.22, 12.0 + Math.sin(a) * 1.5, 0.2, 0.2, 1.1, matFor('#8a5a2e'), { solid: true, seg: 10 }); stamm.rotation.z = Math.PI / 2; stamm.rotation.y = -a - Math.PI / 2; }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; brick(-15.5 + Math.cos(a) * 0.75, 0.15, 12.0 + Math.sin(a) * 0.75, 0.4, 0.3, 0.4, '#8a8a90', { studs: false, ry: a }); }
  brick(-15.5, 0.3, 12.0, 0.5, 0.4, 0.5, '#e8842a', { studs: false, ry: 0.4 });
  brick(-15.5, 0.6, 12.0, 0.3, 0.3, 0.3, '#d93a2a', { studs: false, solid: false, ry: 0.9 });
  const feuer = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), K.mat({ color: '#ffb040', emissive: 0xff8020, emissiveIntensity: 1.3 }));
  feuer.position.set(-15.5, 0.85, 12.0);
  K.group.add(feuer);
  K.cyl(-21.5, 0.4, 12.5, 0.04, 0.04, 0.8, matFor('#2a2a30'));
  K.cyl(-21.5, 0.9, 12.5, 0.32, 0.26, 0.24, matFor('#2a2a30'), { solid: true, seg: 12 });
  brick(18.0, 1.0, 6.5, 2.0, 0.3, 2.0, '#e8c020', { studs: false });
  for (const [lx, lz] of [[17.15, 5.65], [18.85, 5.65], [17.15, 7.35], [18.85, 7.35]]) brick(lx, 2.15, lz, 0.14, 2.0, 0.14, '#d93a2a', { studs: false, solid: false });
  brick(18.0, 3.25, 6.5, 2.4, 0.2, 2.4, '#d93a2a', { studs: false });
  noppenRaster(18.0, 3.35, 6.5, 2.4, 2.4, W ? '#f0f0ea' : '#d93a2a');
  K.cyl(15.5, 0.004, 10.5, 1.7, 1.7, 0.02, matFor('#e07a98'), { solid: false, seg: 20 });
  for (const [lx, lz] of [[17.2, 5.7], [18.8, 5.7], [17.2, 7.3], [18.8, 7.3]]) brick(lx, 0.425, lz, 0.3, 0.85, 0.3, '#2a6bd9', { studs: false });
  brick(17.2, 0.425, 5.7, 0.3, 0.85, 0.3, '#2a6bd9', { studs: false });
  brick(15.6, 0.15, 6.5, 0.8, 0.3, 1.36, '#d93a2a', { studs: false });
  brick(16.3, 0.3, 6.5, 0.6, 0.6, 1.36, '#3ea83e', { studs: false });
  brick(16.85, 0.45, 6.5, 0.5, 0.9, 1.36, '#2a6bd9', { studs: false });
  const rutsche = brick(20.25, 0.62, 6.5, 2.7, 0.12, 0.9, '#d93a2a', { studs: false });
  rutsche.rotation.z = -0.42;
  for (const dz of [-0.5, 0.5]) { const rand = brick(20.25, 0.72, 6.5 + dz, 2.7, 0.2, 0.08, '#f0f0ea', { studs: false, solid: false }); rand.rotation.z = -0.42; }
  brick(18.0, 1.55, 5.45, 2.0, 0.5, 0.1, '#f0f0ea', { studs: false, solid: false });
  brick(18.0, 1.55, 7.55, 2.0, 0.5, 0.1, '#f0f0ea', { studs: false, solid: false });
  brick(15.5, 2.5, 10.5, 0.2, 0.2, 3.2, '#2a6bd9', { studs: false, solid: false });
  for (const pz of [9.0, 12.0]) brick(15.5, 1.25, pz, 0.25, 2.5, 0.25, '#2a6bd9', { studs: false });
  for (const sz of [9.9, 11.1]) {
  brick(15.5, 0.6, sz, 0.3, 0.1, 0.6, '#d93a2a', { studs: false });
  for (const dz of [-0.25, 0.25]) K.cyl(15.5, 1.5, sz + dz, 0.015, 0.015, 1.8, matFor('#8a8a90'));
  }
  K.box(19, -0.02, 11.5, 2.4, 0.16, 2.4, matFor('#f6e58a'));
  brick(19, 0.15, 10.25, 2.8, 0.3, 0.3, '#8a5a2e', { studs: false });
  brick(19, 0.15, 12.75, 2.8, 0.3, 0.3, '#8a5a2e', { studs: false });
  brick(17.75, 0.15, 11.5, 0.3, 0.3, 2.2, '#8a5a2e', { studs: false });
  brick(20.25, 0.15, 11.5, 0.3, 0.3, 2.2, '#8a5a2e', { studs: false });
  K.cyl(19.5, 0.22, 11.9, 0.16, 0.13, 0.28, matFor('#d93a2a'), { solid: false });
  brick(18.5, 0.25, 3.5, 0.5, 0.5, 0.4, '#8a8a90', { studs: false });
  const wippe = brick(18.5, 0.55, 3.5, 3.0, 0.1, 0.4, '#e8c020', { studs: false });
  wippe.rotation.z = 0.2;
  for (const dx of [-1.25, 1.25]) brick(18.5 + dx, 0.65 + dx * 0.2, 3.5, 0.08, 0.35, 0.08, '#d93a2a', { studs: false, solid: false });
  brick(-2.0, 0.2, 15.5, 0.8, 0.1, 3.4, '#8a5a2e', { studs: false });
  brick(-2.0, 0.08, 15.5, 0.8, 0.16, 3.4, '#8a5a2e', { studs: false }).visible = false;
  for (const [px, pz] of [[-2.3, 14.0], [-1.7, 14.0], [-2.3, 17.1], [-1.7, 17.1]]) K.cyl(px, 0.2, pz, 0.06, 0.06, 0.5, matFor('#6b4522'));
  brick(5.5, 0.12, 16.2, 2.4, 0.24, 1.5, '#8a5a2e', { studs: false, ry: 0.3 }).visible = false;
  for (let i = 0; i < 6; i++) { const o = -0.6 + i * 0.24; brick(5.5 + Math.sin(0.3) * o, 0.17, 16.2 + Math.cos(0.3) * o, 2.4, 0.14, 0.2, '#8a5a2e', { studs: false, solid: false, ry: 0.3 }); }
  for (const o of [-0.9, 0.9]) brick(5.5 + Math.cos(0.3) * o, 0.05, 16.2 - Math.sin(0.3) * o, 0.2, 0.1, 1.5, '#6b4522', { studs: false, solid: false, ry: 0.3 });
  K.cyl(5.5 + Math.cos(0.3) * 0.8, 0.9, 16.2 - Math.sin(0.3) * 0.8, 0.04, 0.04, 1.5, matFor('#6b4522'));
  K.plane(5.5 + Math.cos(0.3) * 0.8 + 0.28, 1.35, 16.2 - Math.sin(0.3) * 0.8, 0.5, 0.36, matFor('#f0f0ea'), { ry: 0.3 });
  for (let i = 0; i < 5; i++) K.cyl(10.5, 0.35 + i * 0.7, 16.2, 0.6, 0.6, 0.7, matFor(i % 2 ? '#f0f0ea' : '#d93a2a'), { solid: false, seg: 14 });
  const turmKern = K.cyl(10.5, 1.75, 16.2, 0.6, 0.6, 3.5, matFor('#d93a2a'), { solid: true, seg: 14 });
  turmKern.visible = false;
  turmKern.userData.kletterfrei = true;
  K.cyl(10.5, 3.62, 16.2, 0.72, 0.72, 0.14, matFor('#2a2a30'), { solid: true, seg: 14 }).userData.kletterfrei = true;
  const gelaender = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.03, 6, 20), matFor('#2a2a30'));
  gelaender.rotation.x = Math.PI / 2;
  gelaender.position.set(10.5, 4.15, 16.2);
  K.group.add(gelaender);
  const turmTuer = new THREE.Mesh(new THREE.CylinderGeometry(0.615, 0.615, 0.9, 8, 1, true, Math.PI - 0.42, 0.84), K.mat('#6b4522'));
  turmTuer.position.set(10.5, 0.45, 16.2);
  K.group.add(turmTuer);
  for (const [rx, rz, rr] of [[9.4, 15.3, 0.4], [11.72, 15.44, 1.1], [11.3, 17.2, 0.7]]) brick(rx, 0.2, rz, 0.7, 0.4, 0.5, '#8a8a90', { studs: false, ry: rr });
  for (let i = 0; i < 7; i++) { const rx = -5.6 + i * 0.35, rz = 14.7 + (i % 3) * 0.35; K.cyl(rx, 0.5, rz, 0.025, 0.03, 1.0, matFor('#3ea83e')); K.cyl(rx, 1.05, rz, 0.04, 0.04, 0.16, matFor('#6b4522')); }
  for (const [lx, lz] of [[-3.5, 16.8], [0.8, 17.0], [2.2, 16.4], [8.6, 16.9]]) K.cyl(lx, 0.045, lz, 0.28, 0.28, 0.02, matFor('#4fae3e'), { solid: false, seg: 12 });
  brick(-8.4, 0.22, 14.9, 1.6, 0.44, 0.5, '#8a8a90', { studs: false });
  brick(-8.4, 0.5, 14.9, 1.6, 0.12, 0.5, '#8a5a2e', { studs: false, solid: false });
  K.cyl(10.5, 3.95, 16.2, 0.45, 0.45, 0.5, K.mat({ color: '#fff2b0', emissive: 0xffe08a, emissiveIntensity: 1.0 }), { solid: true, seg: 12 }).userData.kletterfrei = true;
  K.cyl(10.5, 4.3, 16.2, 0.05, 0.62, 0.22, matFor('#d93a2a'), { solid: false, seg: 12 });
  for (const [dx, dz] of [[0.5, 15.2], [1.6, 15.9], [8.2, 15.0]]) { brick(dx + 0.1, 0.25, dz, 0.7, 0.5, 0.4, '#e8c020', { studs: false }).visible = false; brick(dx, 0.1, dz, 0.5, 0.25, 0.35, '#e8c020', { studs: false, solid: false }); brick(dx + 0.2, 0.32, dz, 0.22, 0.2, 0.22, '#e8c020', { studs: false, solid: false }); brick(dx + 0.38, 0.3, dz, 0.12, 0.08, 0.1, '#e8842a', { studs: false, solid: false }); }
  flower(19.5, 2.2);
  flower(-21.5, -4.5);
  flower(14.3, 14.5);
  const winterS = W ? bricksWinter(K, { brick }) : null;
  const noppenGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10);
  const m4 = new THREE.Matrix4();
  for (const [col, arr] of noppen) {
    const im = new THREE.InstancedMesh(noppenGeo, matFor(col), arr.length / 3);
    for (let i = 0; i < arr.length / 3; i++) { m4.makeTranslation(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]); im.setMatrixAt(i, m4); }
    K.group.add(im);
  }
  const level = K.finish({
    name: 'BRICKS',
    farbenBuendeln: true,
    bg: W ? 0xc6d3e0 : 0xbfe3f0,
    roofY: WH,
    thumb: { pos: [10, 3.2, 10.5], look: [-7, 0.4, -1] },
    colors: ['#4fae3e', '#d93a2a', '#2a6bd9', '#e8c020', '#3ea83e', '#e8842a', '#f0f0ea'],
    playArea: { x0: -22.8, x1: 22.8, z0: -17.8, z1: 17.8 },
    spawnPoints: [
      [-14, -12, 0], [0, -12.5, 0], [13, -15, 0], [-16, 0, 0], [16, 0, 0],
      [-4, 1.5, 0], [8, 1.5, 0], [-10, 12.5, 0], [0, 12.5, 0], [14, 13, 0],
      [-11, 7, 0], [9.5, -6.8, 0], [-6, -3.5, 0], [12, 5, 0],
      [-19, -9.5, 0], [18, -5, 0], [-19, 12, 0], [17, 9, 0], [-8, 16, 0], [21, -15, 0], [-21, 5, 0], [9, 13.5, 0], [0, -16.5, 0], [-4, 16.5, 0],
    ],
    patrol: [
      [0, -12.5], [10, -11], [14.5, -7], [9.6, -3.5], [9.5, -6.5], [9.6, -3.5],
      [13, 0.5], [14, 6], [11.5, 11.5], [4.8, 9], [3.2, 3.5], [3.2, 0.5],
      [0, 6], [-4, 11.5], [-12.5, 12.3], [-7.8, 3.6], [-7.85, 5.8], [-11, 7.2],
      [-7.85, 5.8], [-14, 0.5], [-11.5, -5], [-7.9, -8.1], [-4, -11],
      [-19.1, -10.2], [-18.5, -13], [-13.5, -6.5], [-22.3, -16.6], [-22.3, -10.3], [0, -16.5], [11.2, -16.6], [17.5, -14.5], [17.5, -6], [21.5, -7.5],
      [21, 0], [20, 4.5], [16.5, 8.5], [19, 9], [21, 14], [13, 15.5], [9, 14], [-1, 14], [-8, 16.5],
      [-15.5, 13.5], [-19, 16], [-21, 8], [-20.5, 3], [-16, -2],
    ],
    seekerSpawn: [0, -0.5, 0],
    hideSpots: [
      { x: -12.5, z: 4.25, ry: 0, colors: ['#e8c020'], q: 0.8 },
      { x: -13.5, z: 9.25, ry: Math.PI, colors: ['#e8c020'], q: 0.78 },
      { x: -14.8, z: 6.9, ry: -Math.PI / 2, colors: ['#d93a2a'], q: 0.75 },
      { x: 9.5, z: -8.45, ry: 0, colors: ['#d93a2a'], q: 0.82 },
      { x: 7.85, z: -6.5, ry: Math.PI / 2, colors: ['#d93a2a'], q: 0.78 },
      { x: 10.5, z: -5.35, ry: Math.PI, colors: ['#d93a2a'], q: 0.75 },
      { x: 3.2, z: 4.4, ry: Math.PI, floor: 1, colors: ['#3a9ad9'], q: 0.8 },
      { x: 2.4, z: 10.5, ry: 0.4, floor: 1, colors: ['#3a9ad9'], q: 0.72 },
      { x: -5, z: -1.4, ry: Math.PI / 2, floor: 1, colors: ['#6e7076'], q: 0.75 },
      { x: 9, z: -1.6, ry: -Math.PI / 2, floor: 1, colors: ['#6e7076'], q: 0.72 },
      { x: -10.8, z: -7.3, ry: 0.35, colors: ['#e8c020'], q: 0.78 },
      { x: -8.8, z: -8.9, ry: Math.PI / 2, floor: 1, colors: ['#4fae3e'], q: 0.65 },
      { x: 11.5, z: 7.4, ry: Math.PI, colors: ['#d93a2a', '#2a6bd9'], q: 0.75 },
      { x: -1.0, z: -7.45, ry: Math.PI, colors: ['#2a6bd9'], q: 0.72 },
      { x: -8, z: -2.75, ry: Math.PI, colors: ['#d93a2a'], q: 0.78 },
      { x: -4.2, z: 11.35, ry: Math.PI, colors: ['#8a5a2e', '#3ea83e'], q: 0.7 },
      { x: 0.5, z: -17.8, ry: 0, cy: 0.85, colors: ['#3ea83e', '#e8c020'], q: 0.8 },
      { x: -8, z: 17.8, ry: Math.PI, cy: 0.85, colors: ['#d93a2a', '#2a6bd9'], q: 0.78 },
      { x: -22.8, z: -6, ry: Math.PI / 2, cy: 0.85, colors: ['#e8c020', '#3ea83e'], q: 0.78 },
      { x: 16.3, z: -11.65, ry: 0, colors: ['#2a6bd9'], q: 0.78 },
      { x: 21.6, z: -8.05, ry: 0, colors: ['#e8c020'], q: 0.76 },
      { x: 17.5, z: -9.55, ry: 0, colors: ['#e8c020'], q: 0.74 },
      { x: -18.5, z: -15.2, ry: 0, colors: ['#d93a2a'], q: 0.8 },
      { x: -19.7, z: -13.85, ry: Math.PI, colors: ['#e8c020'], q: 0.78 },
      { x: -21.0, z: -13.0, ry: -Math.PI / 2, colors: ['#d93a2a'], q: 0.76 },
      { x: -15.2, z: -7.2, ry: Math.PI, colors: ['#3ea83e'], q: 0.74 },
      { x: -19.0, z: 15.9, ry: Math.PI, colors: ['#e8842a'], q: 0.78 },
      { x: -20.5, z: 1.9, ry: Math.PI, cy: 0.85, colors: ['#bfe3f0', '#8a8a90'], q: 0.7 },
      { x: 18.0, z: 8.0, ry: Math.PI, colors: ['#2a6bd9', '#e8c020'], q: 0.72 },
      { x: 19.0, z: 13.2, ry: Math.PI, colors: ['#8a5a2e'], q: 0.68 },
      { x: 10.5, z: 15.35, ry: 0, colors: ['#d93a2a', '#f0f0ea'], q: 0.8 },
      { x: 5.5, z: 15.3, ry: 0, colors: ['#8a5a2e'], q: 0.7 },
      { x: -2.0, z: 16.5, ry: 0, floor: 1, colors: ['#8a5a2e'], q: 0.7 },
      { x: 7.5, z: 16.5, ry: 0, floor: 1, colors: ['#3a9ad9'], q: 0.72 },
      { x: 5.5, z: 6, ry: -Math.PI / 2, colors: ['#8a8a90'], q: 0.7 },
    ].concat(winterS ? winterS.verstecke : []),
  });
  if (winterS) winterS.abschluss(level, { glanz: 0.6 });
  return level;
}

export function buildPoliceMap() {
  const K = createKit();
  const WH = 3.6;
  const W = winterDeko();
  const IW = WH;
  const WALL_PALE = '#ddd8cc';
  const WALL_SOCK = '#48545f';
  const FLOOR_A = '#8d968f';
  const FLOOR_B = '#7b847e';
  const BLUE = '#1e4f8a';
  const STEEL = '#7d848c';

  const matCache = new Map();
  const matFor = (col, rough) => {
    const key = col + (rough || '');
    if (!matCache.has(key)) matCache.set(key, K.mat({ color: col, roughness: rough === undefined ? 0.85 : rough }));
    return matCache.get(key);
  };

  const floorTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = FLOOR_A;
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = FLOOR_B;
    c.fillRect(0, 0, 32, 32);
    c.fillRect(32, 32, 32, 32);
    c.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 26; i++) c.fillRect(rnd() * 64, rnd() * 64, 2, 2);
  }, 18, 15);

  const wallTex = K.canvasTex(64, 128, (c) => {
    c.fillStyle = WALL_PALE;
    c.fillRect(0, 0, 64, 128);
    c.fillStyle = WALL_SOCK;
    c.fillRect(0, 96, 64, 32);
    c.fillStyle = 'rgba(0,0,0,0.16)';
    c.fillRect(0, 92, 64, 4);
    c.fillStyle = 'rgba(255,255,255,0.14)';
    for (let i = 0; i < 12; i++) c.fillRect(rnd() * 64, rnd() * 90, 9, 2);
  }, 6, 1);

  const ceilTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#cfd3d6';
    c.fillRect(0, 0, 64, 64);
    c.strokeStyle = 'rgba(120,130,140,0.5)';
    c.lineWidth = 2;
    c.strokeRect(1, 1, 62, 62);
  }, 16, 14);

  K.box(0, -0.05, 0, 34.6, 0.1, 28.6, K.mat({ map: floorTex }));
  K.box(-22.15, -0.05, 0, 10.0, 0.1, 28.6, K.mat({ map: floorTex }));
  const betonTex = K.canvasTex(128, 128, (c) => { c.fillStyle = '#8c9096'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,' + rnd() * 0.12 + ')'; c.fillRect(rnd() * 128, rnd() * 128, 3, 2); } c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2; c.strokeRect(1, 1, 126, 126); }, 5, 14);
  K.box(22.15, -0.05, 0, 10.0, 0.1, 28.6, K.mat({ map: betonTex }));
  K.box(0, WH + 0.05, 0, 34.6, 0.1, 29.2, K.mat({ map: ceilTex }));
  K.box(-22.15, WH + 0.05, 0, 10.0, 0.1, 29.2, K.mat({ map: ceilTex }));
  K.box(22.15, WH + 0.05, 0, 10.0, 0.1, 29.2, matFor('#5f656c', 0.9)).userData.einzeln = true;

  const outer = K.mat({ map: wallTex });
  K.box(0, WH / 2, -14.45, 54.6, WH, 0.3, outer);
  K.box(0, WH / 2, 14.45, 54.6, WH, 0.3, outer);
  K.box(-27.15, WH / 2, 0, 0.3, WH, 29.2, outer);
  K.box(27.15, WH / 2, 0, 0.3, WH, 29.2, outer);
  K.box(-17.15, WH / 2, -14.225, 0.3, WH, 0.45, outer);
  K.box(-17.15, WH / 2, -9.35, 0.3, WH, 5.3, outer);
  K.box(-17.15, WH / 2, 2.9, 0.3, WH, 15.2, outer);
  K.box(-17.15, WH / 2, 13.475, 0.3, WH, 1.95, outer);
  K.box(17.15, WH / 2, -8.275, 0.3, WH, 12.35, outer);
  K.box(17.15, WH / 2, 2.85, 0.3, WH, 5.5, outer);
  K.box(17.15, WH / 2, 11.225, 0.3, WH, 6.45, outer);

  const inner = K.mat({ map: wallTex });
  const wallX = (x, z0, z1) => K.box(x, IW / 2, (z0 + z1) / 2, 0.26, IW, z1 - z0, inner);
  const wallZ = (z, x0, x1) => K.box((x0 + x1) / 2, IW / 2, z, x1 - x0, IW, 0.26, inner);

  wallZ(-3.4, -17.0, -11.4);
  wallZ(-3.4, -8.6, 3.0);
  wallZ(-3.4, 6.0, 17.0);

  wallZ(1.2, -17.0, -13.2);
  wallZ(1.2, -10.4, 1.6);
  wallZ(1.2, 4.4, 17.0);

  wallX(3.0, -14.45, -3.4);
  wallX(-6.0, 1.2, 8.6);
  wallX(-6.0, 11.4, 14.45);

  const cellBar = matFor(STEEL, 0.5);
  const CELL_Z = -6.6;
  wallX(7.7, -14.45, CELL_Z + 0.07);
  wallX(12.4, -14.45, CELL_Z + 0.07);
  for (const [x0, x1] of [[3.13, 7.7], [7.7, 12.4], [12.4, 17.02]]) {
    const tuer = (x0 + x1) / 2;
    const a = x0 === 3.13 ? 3.16 : x0 + 0.16;
    const e = x1 === 17.02 ? 16.99 : x1 - 0.16;
    const n = Math.floor((e - a) / 0.4) + 1;
    for (let b = 0; b < n; b++) {
      const gx = a + (b * (e - a)) / (n - 1);
      if (Math.abs(gx - tuer) < 1.3) continue;
      K.cyl(gx, IW / 2, CELL_Z, 0.06, 0.06, IW, cellBar, { seg: 6, solid: true });
    }
    K.box((x0 + x1) / 2, IW - 0.08, CELL_Z, x1 - x0, 0.16, 0.16, cellBar, { solid: false });
  }

  K.box(0, IW - 0.24, -3.4, 34.6, 0.3, 0.4, matFor(BLUE, 0.7), { solid: false });
  K.box(0, IW - 0.24, 1.2, 34.6, 0.3, 0.4, matFor(BLUE, 0.7), { solid: false });
  K.box(-17.0, IW - 0.24, 0, 0.4, 0.3, 29.2, matFor(BLUE, 0.7), { solid: false });
  K.box(17.0, IW - 0.24, 0, 0.4, 0.3, 29.2, matFor(BLUE, 0.7), { solid: false });
  K.box(0, IW - 0.24, -14.3, 34.6, 0.3, 0.4, matFor(BLUE, 0.7), { solid: false });
  K.box(0, IW - 0.24, 14.3, 34.6, 0.3, 0.4, matFor(BLUE, 0.7), { solid: false });

  const WOOD = '#8a6a45';
  const WOOD_D = '#6b5136';
  const METAL = '#69737e';
  const METAL_D = '#525b64';
  const PAPER = '#e6e2d8';
  const RED = '#b03030';
  const YELLOW = '#e8b820';
  const GREEN = '#3e8a4e';
  const SCREEN = '#2b3540';

  const rot = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];

  const desk = (x, z, ry) => {
    K.box(x, 0.76, z, 1.9, 0.09, 1.0, matFor(WOOD, 0.8), { ry });
    const [ax, az] = rot(x, z, ry, -0.85, 0);
    const [bx, bz] = rot(x, z, ry, 0.85, 0);
    K.box(ax, 0.37, az, 0.12, 0.74, 0.92, matFor(WOOD_D, 0.85), { ry });
    K.box(bx, 0.37, bz, 0.12, 0.74, 0.92, matFor(WOOD_D, 0.85), { ry });
    const [px, pz] = rot(x, z, ry, 0.44, 0);
    K.box(px, 0.4, pz, 0.78, 0.68, 0.8, matFor(WOOD_D, 0.85), { ry });
    const [sx, sz] = rot(x, z, ry, -0.42, -0.22);
    K.box(sx, 0.98, sz, 0.5, 0.36, 0.06, matFor(SCREEN, 0.4), { ry });
    K.box(sx, 0.78, sz, 0.16, 0.06, 0.16, matFor(METAL_D, 0.5), { ry, solid: false });
    const [kx, kz] = rot(x, z, ry, -0.42, 0.16);
    K.box(kx, 0.82, kz, 0.44, 0.03, 0.18, matFor('#3a4149', 0.7), { ry, solid: false });
    const [fx, fz] = rot(x, z, ry, 0.52, 0.2);
    K.box(fx, 0.86, fz, 0.26, 0.1, 0.34, matFor(PAPER, 0.9), { ry, solid: false });
  };

  const chair = (x, z, ry) => {
    K.box(x, 0.45, z, 0.52, 0.08, 0.52, matFor('#2f3a45', 0.8), { ry });
    const [bx, bz] = rot(x, z, ry, 0, -0.24);
    K.box(bx, 0.72, bz, 0.5, 0.46, 0.08, matFor('#2f3a45', 0.8), { ry });
    K.cyl(x, 0.21, z, 0.06, 0.06, 0.42, matFor(METAL_D, 0.5), { seg: 6 });
    K.cyl(x, 0.04, z, 0.26, 0.3, 0.08, matFor(METAL_D, 0.5), { seg: 8 });
  };

  const lockerTex = K.canvasTex(64, 128, (c) => {
    c.fillStyle = '#6d7681';
    c.fillRect(0, 0, 64, 128);
    c.fillStyle = '#59626c';
    c.fillRect(2, 3, 58, 122);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.fillRect(2, 3, 58, 3);
    c.fillStyle = '#2f3740';
    c.fillRect(6, 8, 20, 3);
    c.fillRect(6, 14, 20, 3);
    c.fillRect(6, 20, 20, 3);
    c.fillStyle = '#b9c0c6';
    c.fillRect(46, 56, 10, 5);
    c.fillStyle = '#3a424b';
    c.fillRect(0, 0, 2, 128);
    c.fillRect(62, 0, 2, 128);
  }, 1, 1);

  const lockers = (x, z, ry, n) => {
    const w = n * 0.52;
    K.box(x, 0.95, z, w, 1.9, 0.5, matFor(METAL, 0.65), { ry });
    const lt = lockerTex.clone();
    lt.needsUpdate = true;
    lt.repeat.set(n, 1);
    K.textures.push(lt);
    const [dx, dz] = rot(x, z, ry, 0, 0.256);
    K.plane(dx, 0.95, dz, w - 0.04, 1.82, K.mat({ map: lt, roughness: 0.6 }), { ry });
  };

  const cabinet = (x, z, ry, h) => {
    const hh = h || 1.3;
    K.box(x, hh / 2, z, 1.0, hh, 0.55, matFor(METAL, 0.7), { ry });
    const rows = Math.round(hh / 0.42);
    for (let i = 0; i < rows; i++) {
      const [dx, dz] = rot(x, z, ry, 0, 0.29);
      K.box(dx, 0.22 + i * (hh / rows), dz, 0.9, hh / rows - 0.06, 0.03, matFor(METAL_D, 0.6), { ry, solid: false });
    }
  };

  const fileTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#2e2416';
    c.fillRect(0, 0, 128, 128);
    const cols = ['#c8452e', YELLOW, '#2f6fb0', GREEN, '#c96a2a', PAPER, '#8e4fa0'];
    for (let s = 0; s < 4; s++) {
      const y = s * 32;
      c.fillStyle = '#4a3a24';
      c.fillRect(0, y + 30, 128, 3);
      for (let i = 0; i < 17; i++) {
        c.fillStyle = cols[(i * 3 + s * 2) % cols.length];
        c.fillRect(i * 7.5 + 1, y + 3, 6, 26);
        c.fillStyle = 'rgba(0,0,0,0.2)';
        c.fillRect(i * 7.5 + 6, y + 3, 1.5, 26);
      }
    }
  }, 1, 1);

  const shelfFiles = (x, z, ry, w) => {
    K.box(x, 1.0, z, w, 2.0, 0.42, matFor(WOOD_D, 0.85), { ry });
    const [fx, fz] = rot(x, z, ry, 0, 0.216);
    const ft = fileTex.clone();
    ft.needsUpdate = true;
    ft.repeat.set(Math.max(1, Math.round(w / 2.2)), 1);
    K.textures.push(ft);
    K.plane(fx, 1.02, fz, w - 0.12, 1.84, K.mat({ map: ft, roughness: 0.9 }), { ry });
  };

  const noteTex = K.canvasTex(128, 96, (c) => {
    c.fillStyle = '#3d3020';
    c.fillRect(0, 0, 128, 96);
    const cols = [PAPER, YELLOW, '#e8a0a0', '#a8d0e8', '#c8e8a0'];
    for (let i = 0; i < 9; i++) {
      const nx = 8 + (i % 4) * 30 + rnd() * 6;
      const ny = 8 + Math.floor(i / 4) * 30 + rnd() * 6;
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.fillRect(nx + 2, ny + 2, 22, 24);
      c.fillStyle = cols[i % cols.length];
      c.fillRect(nx, ny, 22, 24);
      c.fillStyle = 'rgba(70,70,80,0.5)';
      for (let l = 0; l < 3; l++) c.fillRect(nx + 3, ny + 6 + l * 6, 16, 2);
    }
  }, 1, 1);

  const board = (x, z, ry) => {
    K.box(x, 1.75, z, 1.7, 1.1, 0.07, matFor('#7a5f3c', 0.9), { ry, solid: false });
    const [nx, nz] = rot(x, z, ry, 0, 0.038);
    K.plane(nx, 1.75, nz, 1.56, 0.96, K.mat({ map: noteTex, roughness: 1 }), { ry });
  };

  const plant = (x, z) => {
    K.cyl(x, 0.22, z, 0.26, 0.21, 0.44, matFor('#9c5f3c', 0.9), { seg: 8 });
    K.box(x, 0.78, z, 0.5, 0.72, 0.5, matFor(GREEN, 0.95), { ry: 0.4, solid: false });
    K.box(x, 1.24, z, 0.34, 0.4, 0.34, matFor('#4fa060', 0.95), { ry: 0.9, solid: false });
    K.box(x, 0.72, z, 0.66, 1.44, 0.66, matFor(GREEN, 0.95)).visible = false;
  };

  const bench = (x, z, ry, w) => {
    K.box(x, 0.44, z, w, 0.1, 0.44, matFor(WOOD, 0.85), { ry });
    for (const off of [-w / 2 + 0.2, w / 2 - 0.2]) {
      const [lx, lz] = rot(x, z, ry, off, 0);
      K.box(lx, 0.2, lz, 0.1, 0.4, 0.4, matFor(METAL_D, 0.6), { ry, solid: false });
    }
  };

  const bunk = (x, z, ry) => {
    K.box(x, 0.42, z, 0.9, 0.14, 1.95, matFor(METAL, 0.7), { ry });
    K.box(x, 0.53, z, 0.84, 0.1, 1.85, matFor('#7f8b96', 0.95), { ry, solid: false });
    const [px, pz] = rot(x, z, ry, 0, -0.72);
    K.box(px, 0.63, pz, 0.5, 0.12, 0.3, matFor(PAPER, 1), { ry, solid: false });
    for (const off of [-0.9, 0.9]) {
      const [sx, sz] = rot(x, z, ry, 0, off);
      K.box(sx, 0.2, sz, 0.86, 0.4, 0.08, matFor(METAL_D, 0.6), { ry, solid: false });
    }
  };

  const waterCooler = (x, z) => {
    K.box(x, 0.5, z, 0.38, 1.0, 0.38, matFor('#dfe4e8', 0.6)).userData.kletterfrei = true;
    K.cyl(x, 1.28, z, 0.2, 0.16, 0.56, matFor('#9ecfe4', 0.3), { seg: 9, solid: false });
  };

  const extinguisher = (x, z, ry) => {
    K.cyl(x, 0.9, z, 0.11, 0.11, 0.5, matFor(RED, 0.5), { seg: 8, solid: false });
    K.box(x, 0.6, z, 0.26, 1.2, 0.26, matFor(RED, 0.5)).visible = false;
    K.box(x, 1.2, z, 0.08, 0.14, 0.08, matFor('#2a2f35', 0.6), { ry, solid: false });
  };

  const copier = (x, z, ry) => {
    K.box(x, 0.55, z, 0.9, 1.1, 0.7, matFor('#c8ccd0', 0.7), { ry });
    K.box(x, 1.14, z, 0.86, 0.08, 0.66, matFor('#31383f', 0.5), { ry, solid: false });
    const [tx, tz] = rot(x, z, ry, 0, 0.4);
    K.box(tx, 0.72, tz, 0.7, 0.05, 0.22, matFor(PAPER, 0.95), { ry, solid: false });
  };

  const snackTex = K.canvasTex(64, 96, (c) => {
    c.fillStyle = '#161c24';
    c.fillRect(0, 0, 64, 96);
    const cols = ['#c8452e', YELLOW, '#2f6fb0', GREEN, '#c96a2a', '#8e4fa0'];
    for (let r = 0; r < 5; r++) {
      c.fillStyle = 'rgba(255,255,255,0.10)';
      c.fillRect(2, r * 19 + 16, 60, 2);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = cols[(i + r * 2) % cols.length];
        c.fillRect(4 + i * 10, r * 19 + 4, 7, 11);
      }
    }
  }, 1, 1);

  const vending = (x, z, ry, warm) => {
    K.box(x, 0.95, z, 1.0, 1.9, 0.6, matFor(warm ? '#a83232' : '#1f4f7a', 0.6), { ry });
    const [gx, gz] = rot(x, z, ry, -0.16, 0.306);
    K.plane(gx, 1.24, gz, 0.62, 1.2, K.mat({ map: snackTex, roughness: 0.35 }), { ry });
    const [px, pz] = rot(x, z, ry, 0.31, 0.31);
    K.box(px, 1.42, pz, 0.24, 0.6, 0.04, matFor('#2a3038', 0.4), { ry, solid: false });
    const [sx, sz] = rot(x, z, ry, 0, 0.32);
    K.box(sx, 0.32, sz, 0.72, 0.3, 0.05, matFor('#12171d', 0.4), { ry, solid: false });
  };

  const ropePost = (x, z) => {
    K.cyl(x, 0.05, z, 0.17, 0.21, 0.1, matFor(METAL_D, 0.4), { seg: 10, solid: false });
    K.cyl(x, 0.5, z, 0.045, 0.045, 0.9, matFor('#b0912e', 0.35), { seg: 8, solid: true });
    K.cyl(x, 0.99, z, 0.07, 0.07, 0.1, matFor('#b0912e', 0.35), { seg: 8, solid: false });
  };

  const ropeSpan = (x0, z0, x1, z1) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    K.box((x0 + x1) / 2, 0.86, (z0 + z1) / 2, Math.hypot(dx, dz), 0.05, 0.05, matFor('#7a2222', 0.8), { ry: Math.atan2(-dz, dx), solid: false });
  };

  const clock = (x, z, ry) => {
    K.box(x, 2.42, z, 0.58, 0.58, 0.08, matFor('#2a3038', 0.5), { ry, solid: false });
    const [fx, fz] = rot(x, z, ry, 0, 0.06);
    K.box(fx, 2.42, fz, 0.46, 0.46, 0.03, matFor(PAPER, 0.5), { ry, solid: false });
    const [hx, hz] = rot(x, z, ry, 0, 0.08);
    K.box(hx, 2.49, hz, 0.04, 0.17, 0.02, matFor('#2a3038', 0.6), { ry, solid: false });
    K.box(hx, 2.42, hz, 0.19, 0.04, 0.02, matFor('#2a3038', 0.6), { ry, solid: false });
  };

  const bin = (x, z) => {
    K.cyl(x, 0.32, z, 0.25, 0.21, 0.64, matFor(METAL_D, 0.6), { seg: 10, solid: true });
    K.cyl(x, 0.67, z, 0.27, 0.27, 0.06, matFor('#2f3740', 0.5), { seg: 10, solid: false });
  };

  const table = (x, z, ry) => {
    K.box(x, 0.42, z, 1.3, 0.08, 0.8, matFor(WOOD_D, 0.8), { ry });
    for (const [ox, oz] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) {
      const [lx, lz] = rot(x, z, ry, ox, oz);
      K.box(lx, 0.19, lz, 0.08, 0.38, 0.08, matFor(METAL_D, 0.6), { ry, solid: false });
    }
    const [ax, az] = rot(x, z, ry, -0.22, 0.06);
    K.box(ax, 0.48, az, 0.36, 0.04, 0.27, matFor(PAPER, 0.95), { ry, solid: false });
    const [bx, bz] = rot(x, z, ry, 0.24, -0.08);
    K.box(bx, 0.47, bz, 0.3, 0.03, 0.23, matFor('#c8452e', 0.9), { ry, solid: false });
  };

  const wantedTex = K.canvasTex(192, 96, (c) => {
    c.fillStyle = '#403524';
    c.fillRect(0, 0, 192, 96);
    for (let i = 0; i < 6; i++) {
      const px = 6 + (i % 3) * 62 + rnd() * 4;
      const py = 5 + Math.floor(i / 3) * 46 + rnd() * 3;
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(px + 2, py + 2, 52, 40);
      c.fillStyle = '#ded6c2';
      c.fillRect(px, py, 52, 40);
      c.fillStyle = '#2b2b2b';
      c.fillRect(px + 6, py + 3, 40, 4);
      c.fillStyle = ['#6b7f8e', '#8e7f6b', '#7f6b8e'][i % 3];
      c.fillRect(px + 15, py + 10, 22, 20);
      c.fillStyle = '#3a3a3a';
      c.fillRect(px + 19, py + 12, 14, 9);
      c.fillStyle = 'rgba(60,60,60,0.7)';
      c.fillRect(px + 8, py + 33, 36, 3);
    }
  }, 1, 1);

  const wanted = (x, z, ry, w) => {
    K.box(x, 2.0, z, w, 1.5, 0.09, matFor('#5a4a30', 0.9), { ry, solid: false });
    const [fx, fz] = rot(x, z, ry, 0, 0.048);
    const wt = wantedTex.clone();
    wt.needsUpdate = true;
    wt.repeat.set(Math.max(1, Math.round(w / 3.2)), 1);
    K.textures.push(wt);
    K.plane(fx, 2.0, fz, w - 0.14, 1.36, K.mat({ map: wt, roughness: 1 }), { ry });
  };

  const flagPole = (x, z, ry) => {
    K.cyl(x, 0.07, z, 0.24, 0.3, 0.14, matFor(METAL_D, 0.5), { seg: 10, solid: false });
    K.cyl(x, 1.35, z, 0.05, 0.05, 2.7, matFor('#b8bcc0', 0.4), { seg: 8, solid: true });
    const [fx, fz] = rot(x, z, ry, 0.52, 0);
    K.box(fx, 2.0, fz, 1.0, 0.68, 0.05, matFor(BLUE, 0.85), { ry, solid: false });
    K.box(fx, 2.28, fz, 0.98, 0.1, 0.06, matFor(PAPER, 0.85), { ry, solid: false });
  };

  const cityTex = K.canvasTex(192, 112, (c) => {
    c.fillStyle = '#d8d2be';
    c.fillRect(0, 0, 192, 112);
    c.fillStyle = '#bfc9b4';
    for (let gx = 0; gx < 6; gx++) {
      for (let gz = 0; gz < 4; gz++) {
        const bw = 22 + rnd() * 6;
        const bh = 18 + rnd() * 5;
        c.fillRect(6 + gx * 31, 5 + gz * 27, bw, bh);
      }
    }
    c.fillStyle = '#8fb4d8';
    c.fillRect(0, 62, 192, 9);
    c.fillStyle = '#f2efe4';
    for (let i = 0; i < 7; i++) c.fillRect(i * 31, 0, 5, 112);
    for (let i = 0; i < 5; i++) c.fillRect(0, i * 27, 192, 4);
    c.fillStyle = '#c8452e';
    for (let i = 0; i < 5; i++) {
      const mx = 14 + rnd() * 160;
      const mz = 8 + rnd() * 92;
      c.fillRect(mx, mz, 6, 6);
    }
    c.fillStyle = '#2f6fb0';
    c.fillRect(150, 88, 34, 18);
  }, 1, 1);

  const cityMap = (x, z, ry, w) => {
    K.box(x, 2.02, z, w, 1.7, 0.09, matFor('#2f3740', 0.7), { ry, solid: false });
    const [fx, fz] = rot(x, z, ry, 0, 0.048);
    K.plane(fx, 2.02, fz, w - 0.16, 1.54, K.mat({ map: cityTex, roughness: 1 }), { ry });
    const [sx, sz] = rot(x, z, ry, 0, 0.08);
    K.box(sx, 2.94, sz, w - 0.5, 0.24, 0.05, matFor(BLUE, 0.6), { ry, solid: false });
  };

  const crestTex = K.canvasTex(96, 96, (c) => {
    c.fillStyle = YELLOW;
    c.fillRect(0, 0, 96, 96);
    c.fillStyle = BLUE;
    c.fillRect(7, 7, 82, 82);
    c.fillStyle = YELLOW;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 14 : 33;
      const px = 48 + Math.cos(a) * r;
      const py = 48 + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
    c.fillStyle = BLUE;
    c.beginPath();
    c.arc(48, 48, 9, 0, Math.PI * 2);
    c.fill();
  }, 1, 1);

  const crest = (x, z, ry) => {
    K.box(x, 2.36, z, 1.15, 1.15, 0.1, matFor(BLUE, 0.5), { ry, solid: false });
    const [ix, iz] = rot(x, z, ry, 0, 0.052);
    K.plane(ix, 2.36, iz, 0.98, 0.98, K.mat({ map: crestTex, roughness: 0.5 }), { ry });
  };

  for (let r = 0; r < 3; r++) {
    const z = -12.2 + r * 3.3;
    desk(-13.6, z, 0);
    chair(-13.6, z + 0.95, Math.PI);
    desk(-10.4, z, 0);
    chair(-10.4, z + 0.95, Math.PI);
    desk(-6.0, z, 0);
    chair(-6.0, z + 0.95, Math.PI);
  }
  shelfFiles(-16.79, -10.0, Math.PI / 2, 3.0);
  cabinet(-8.3, -14.02, 0, 1.5);
  cabinet(-7.32, -14.02, 0, 1.5);
  cabinet(-3.1, -14.02, 0, 1.3);
  board(-11.8, -14.26, 0);
  board(-4.9, -14.26, 0);
  copier(2.52, -12.6, -Math.PI / 2);
  plant(-16.72, -3.75);
  plant(2.62, -3.75);
  waterCooler(2.68, -10.2);
  cabinet(2.6, -8.0, -Math.PI / 2, 1.6);
  cabinet(2.6, -6.98, -Math.PI / 2, 1.6);

  for (const [cx, cz, l, r] of [[5.4, -10.4, -1.5, 1.75], [10.05, -10.4, -1.75, 1.8], [14.7, -10.4, -1.75, 1.5]]) {
    bunk(cx + l, cz, 0);
    bunk(cx + r, cz + 0.4, 0);
    K.box(cx + 2.08, 0.42, cz - 2.6, 0.5, 0.84, 0.42, matFor('#cfd6da', 0.5));
  }
  bench(8.0, -3.75, 0, 2.4);
  bench(14.0, -3.75, 0, 2.4);
  extinguisher(3.28, -4.4, Math.PI / 2);

  lockers(-14.2, -3.02, 0, 5);
  lockers(-1.6, -3.02, 0, 4);
  board(-5.6, -3.235, 0);
  lockers(9.2, 0.82, Math.PI, 4);
  lockers(14.4, 0.82, Math.PI, 3);
  waterCooler(-8.5, 0.88);
  board(-2.2, 1.065, Math.PI);
  extinguisher(-16.85, 0.3, -Math.PI / 2);
  extinguisher(16.85, 0.95, Math.PI / 2);
  plant(-16.72, -3.0);
  plant(16.72, -3.0);

  lockers(-16.75, 4.0, Math.PI / 2, 5);
  lockers(-16.75, 8.4, Math.PI / 2, 4);
  bench(-13.0, 5.2, 0, 3.0);
  bench(-13.0, 9.4, 0, 3.0);
  lockers(-6.38, 5.4, -Math.PI / 2, 4);
  plant(-6.9, 13.6);
  cabinet(-15.6, 14.02, Math.PI, 1.3);

  K.box(2.2, 0.55, 6.2, 7.0, 1.1, 0.7, matFor(WOOD, 0.8));
  K.box(2.2, 1.16, 6.2, 7.3, 0.12, 0.95, matFor(WOOD_D, 0.7), { solid: false });
  K.box(2.2, 0.55, 5.3, 6.6, 1.1, 1.1, matFor(WOOD_D, 0.85));
  for (const dx of [-1.6, 1.6]) {
    K.box(2.2 + dx, 1.32, 5.6, 0.5, 0.34, 0.06, matFor(SCREEN, 0.4));
    chair(2.2 + dx, 4.6, 0);
  }
  for (let i = 0; i < 3; i++) bench(9.0 + i * 0.0, 8.4 + i * 1.9, 0, 3.4);
  for (let i = 0; i < 3; i++) bench(14.4, 8.4 + i * 1.9, 0, 3.4);
  plant(6.6, 13.6);
  plant(16.72, 13.98);
  plant(6.6, 2.2);
  board(11.4, 14.26, Math.PI);
  cabinet(16.72, 4.4, -Math.PI / 2, 1.3);
  waterCooler(16.8, 9.6);
  extinguisher(16.85, 2.4, Math.PI / 2);
  copier(-5.52, 2.6, Math.PI / 2);

  vending(-5.55, 4.6, Math.PI / 2);
  vending(-5.55, 5.62, Math.PI / 2, 1);
  bin(-5.35, 7.4);
  crest(6.2, 1.42, 0);
  wanted(1.6, 14.24, Math.PI, 3.4);
  clock(5.4, 14.26, Math.PI);
  flagPole(6.3, 6.5, -Math.PI / 2);
  ropePost(-1.2, 7.4);
  ropePost(0.5, 7.4);
  ropeSpan(-1.2, 7.4, 0.5, 7.4);
  ropePost(4.0, 7.4);
  ropePost(5.7, 7.4);
  ropeSpan(4.0, 7.4, 5.7, 7.4);
  cityMap(9.8, 1.42, 0, 3.4);
  board(14.2, 1.4, 0);
  table(11.7, 13.0, 0);
  bin(5.6, 12.4);
  plant(-0.9, 13.4);

  const polizeiauto = (x, z, ry) => {
    const w = matFor('#eef0f2', 0.5), d = matFor('#1a2430', 0.35);
    K.box(x, 0.55, z, 4.0, 0.6, 1.8, w, { ry });
    K.box(x, 0.28, z, 3.6, 0.2, 1.6, matFor('#2a2f35', 0.8), { ry }).visible = false;
  const [kx, kz] = rot(x, z, ry, -0.2, 0);
  K.box(kx, 1.12, kz, 2.0, 0.55, 1.62, w, { ry });
    for (const s of [-1, 1]) { const [px, pz] = rot(x, z, ry, -0.2, s * 0.82); K.plane(px, 1.14, pz, 1.9, 0.44, d, { ry: ry + (s > 0 ? 0 : Math.PI) }); }
    for (const s of [-1, 1]) { const [px, pz] = rot(x, z, ry, 0, s * 0.905); K.box(px, 0.62, pz, 3.8, 0.22, 0.02, matFor(BLUE, 0.6), { ry, solid: false }); }
    const [fx, fz] = rot(x, z, ry, 0.82, 0); K.plane(fx, 1.14, fz, 1.5, 0.44, d, { ry: ry + Math.PI / 2 });
    const [bx, bz] = rot(x, z, ry, -1.22, 0); K.plane(bx, 1.14, bz, 1.5, 0.44, d, { ry: ry - Math.PI / 2 });
  K.box(kx, 1.46, kz, 0.24, 0.14, 0.9, matFor('#2a2f35', 0.5), { ry, solid: false });
  for (const [oz, col] of [[-0.3, '#d83030'], [0.3, '#3070e0']]) { const [lx, lz] = rot(x, z, ry, -0.2, oz); K.box(lx, 1.5, lz, 0.2, 0.16, 0.28, K.mat({ color: col, emissive: col, emissiveIntensity: 0.9 }), { ry, solid: false }); }
    for (const [ox, oz] of [[-1.3, -0.85], [1.3, -0.85], [-1.3, 0.85], [1.3, 0.85]]) { const [wx, wz] = rot(x, z, ry, ox, oz); const rad = K.cyl(wx, 0.32, wz, 0.32, 0.32, 0.26, matFor('#1c1f24', 0.8), { seg: 12 }); rad.rotation.x = Math.PI / 2; rad.rotation.z = ry; }
    for (const s of [-1, 1]) { const [hx, hz] = rot(x, z, ry, 2.01, s * 0.6); K.box(hx, 0.7, hz, 0.04, 0.14, 0.3, K.mat({ color: '#fff6c8', emissive: 0xffe9a0, emissiveIntensity: 0.8 }), { ry, solid: false }); }
    const [ex, ez] = rot(x, z, ry, 0.9, 0.92); K.plane(ex, 0.55, ez, 1.2, 0.3, K.mat({ map: K.canvasTex(96, 24, (c) => { c.fillStyle = '#eef0f2'; c.fillRect(0, 0, 96, 24); c.fillStyle = BLUE; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.fillText('POLICE', 48, 18); }) }), { ry });
    const [ex2, ez2] = rot(x, z, ry, 0.9, -0.92); K.plane(ex2, 0.55, ez2, 1.2, 0.3, K.mat({ map: K.canvasTex(96, 24, (c) => { c.fillStyle = '#eef0f2'; c.fillRect(0, 0, 96, 24); c.fillStyle = BLUE; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.fillText('POLICE', 48, 18); }) }), { ry: ry + Math.PI });
  };
  polizeiauto(22.4, -10.8, 0);
  polizeiauto(22.4, -6.2, 0);
  polizeiauto(22.4, 9.8, Math.PI);
  for (const z of [-13.0, -8.5, -4.0, 7.6, 12.0]) K.box(22.4, 0.011, z, 5.0, 0.02, 0.1, matFor(YELLOW, 0.9), { solid: false });
  const torTex = K.canvasTex(64, 128, (c) => { c.fillStyle = '#9aa0a8'; c.fillRect(0, 0, 64, 128); c.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < 128; y += 12) c.fillRect(0, y, 64, 3); }, 2, 1);
  for (const z of [-8.5, 9.8]) { K.plane(26.99, 1.6, z, 4.6, 3.1, K.mat({ map: torTex, roughness: 0.6 }), { ry: -Math.PI / 2 }); K.box(26.9, 3.3, z, 0.3, 0.3, 4.8, matFor(METAL_D, 0.6), { solid: false }); }
  for (const z of [-2.6, 5.9]) K.box(22.15, WH / 2, z, 0.5, WH, 0.5, matFor('#7d848c', 0.85));
  K.box(25.82, 0.45, 2.0, 2.4, 0.9, 0.8, matFor(WOOD_D, 0.85));
  K.box(25.82, 0.93, 2.0, 2.5, 0.06, 0.9, matFor(METAL, 0.5), { solid: false });
  for (const [tx, tz, tw, td, col] of [[25.02, 1.9, 0.3, 0.2, RED], [25.72, 2.1, 0.5, 0.12, METAL_D], [26.42, 1.85, 0.2, 0.3, YELLOW]]) K.box(tx, 1.0, tz, tw, 0.08, td, matFor(col, 0.6), { solid: false });
  K.plane(26.99, 1.9, 2.0, 2.6, 1.3, K.mat({ map: K.canvasTex(96, 48, (c) => { c.fillStyle = '#b8a070'; c.fillRect(0, 0, 96, 48); c.fillStyle = '#2a2f35'; for (let i = 0; i < 40; i++) c.fillRect(6 + (i % 10) * 9, 6 + Math.floor(i / 10) * 10, 2, 2); c.fillStyle = METAL_D; c.fillRect(10, 14, 4, 22); c.fillRect(30, 10, 14, 4); c.fillRect(60, 16, 6, 18); c.fillRect(78, 12, 3, 26); }) }), { ry: -Math.PI / 2 });
  for (let i = 0; i < 3; i++) K.cyl(25.8, 0.12 + i * 0.24, -1.0, 0.36, 0.36, 0.22, matFor('#1c1f24', 0.8), { seg: 12, solid: true });
  K.cyl(25.9, 0.45, 5.0, 0.3, 0.3, 0.9, matFor('#2f6fb0', 0.6), { seg: 12, solid: true });
  K.cyl(25.2, 0.45, 5.6, 0.3, 0.3, 0.9, matFor(RED, 0.6), { seg: 12, solid: true });
  K.box(23.9, 0.45, 4.3, 0.8, 0.9, 0.5, matFor(RED, 0.5));
  for (let i = 0; i < 4; i++) K.box(23.9, 0.18 + i * 0.2, 4.04, 0.7, 0.14, 0.02, matFor('#2a2f35', 0.5), { solid: false });
  for (const [cx, cz] of [[19.6, 2.6], [19.6, 3.6], [19.2, 0.4]]) { K.cyl(cx, 0.3, cz, 0.05, 0.2, 0.6, matFor('#e8742a', 0.8), { seg: 8, solid: true }); K.box(cx, 0.02, cz, 0.42, 0.04, 0.42, matFor('#e8742a', 0.8), { solid: false }); }
  for (const px of [19.9, 24.4]) for (const z of [-9, 0, 9]) K.plane(px, WH - 0.02, z, 0.35, 5.0, K.mat({ color: '#f4f6ff', emissive: 0xe8ecff, emissiveIntensity: 0.9 }), { rx: Math.PI / 2, solid: false });
  for (const px of [18.2, 26.1]) { const rohr = K.cyl(px, WH - 0.35, 0, 0.09, 0.09, 28.6, matFor(METAL_D, 0.5), { seg: 8 }); rohr.rotation.x = Math.PI / 2; }
  wallZ(-8.9, -27.0, -23.0);
  wallZ(-8.9, -21.0, -17.0);
  wallZ(-3.4, -27.0, -24.0);
  wallZ(-3.4, -20.0, -17.0);
  K.box(-22.0, 0.4, -3.4, 4.0, 0.8, 0.26, inner);
  K.box(-22.0, 2.9, -3.4, 4.0, 1.4, 0.26, inner);
  K.box(-22.0, 1.5, -3.4, 4.0, 1.4, 0.1, K.mat({ color: '#8fb4c8', transparent: true, opacity: 0.35, roughness: 0.1 }));
  K.plane(-22.0, 1.5, -3.46, 4.0, 1.4, K.mat({ color: '#3a4652', roughness: 0.05, metalness: 0.7 }), { ry: Math.PI });
  wallZ(1.2, -27.0, -17.0);
  const kartonTex = K.canvasTex(64, 64, (c) => { c.fillStyle = '#b8935e'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#8a6a3a'; c.fillRect(0, 30, 64, 4); c.fillStyle = PAPER; c.fillRect(8, 8, 26, 12); c.fillStyle = '#2a2f35'; c.fillRect(11, 12, 18, 2); c.fillRect(11, 16, 12, 2); }, 1, 1);
  const kartonMat = K.mat({ map: kartonTex, roughness: 0.95 });
  const asservate = (x, z, ry, w) => {
    K.box(x, 1.0, z, w, 2.0, 0.6, matFor(METAL, 0.65), { ry });
    for (let i = 0; i < 3; i++) { const [px, pz] = rot(x, z, ry, 0, 0.31); K.box(px, 0.45 + i * 0.62, pz, w - 0.08, 0.05, 0.02, matFor(METAL_D, 0.5), { ry, solid: false }); }
    for (let i = 0; i < Math.floor(w / 0.55); i++) for (let r = 0; r < 3; r++) { if ((i + r) % 4 === 1) continue; const [px, pz] = rot(x, z, ry, -w / 2 + 0.32 + i * 0.55, 0.32); K.box(px, 0.68 + r * 0.62, pz, 0.42, 0.36, 0.04, kartonMat, { ry, solid: false }); }
  };
  asservate(-25.1, -14.12, 0, 3.84);
  asservate(-20.0, -14.12, 0, 3.6);
  asservate(-22.5, -11.55, Math.PI, 5.5);
  asservate(-22.5, -10.95, 0, 5.5);
  asservate(-26.79, -9.75, Math.PI / 2, 1.5);
  shelfFiles(-25.0, -9.11, Math.PI, 3.04);
  K.box(-17.81, 0.75, -9.45, 1.0, 1.5, 0.8, matFor('#3a5a45', 0.5));
  K.box(-18.32, 0.9, -9.45, 0.04, 0.6, 0.5, matFor(METAL_D, 0.4), { solid: false });
  K.cyl(-18.34, 0.9, -9.45, 0.08, 0.08, 0.06, matFor(METAL, 0.4), { seg: 8, solid: false });
  K.box(-22.0, 0.42, -6.2, 1.8, 0.08, 0.9, matFor(METAL, 0.5));
  K.box(-22.0, 0.2, -6.2, 1.6, 0.4, 0.8, matFor(METAL, 0.5)).visible = false;
  for (const [ox, oz] of [[-0.8, -0.4], [0.8, -0.4], [-0.8, 0.4], [0.8, 0.4]]) K.box(-22.0 + ox, 0.19, -6.2 + oz, 0.06, 0.38, 0.06, matFor(METAL_D, 0.6), { solid: false });
  K.box(-21.6, 0.5, -6.3, 0.26, 0.08, 0.2, matFor('#2a2f35', 0.5), { solid: false });
  K.box(-22.4, 0.49, -6.1, 0.3, 0.02, 0.22, matFor(PAPER, 0.9), { solid: false });
  chair(-22.0, -7.2, 0);
  chair(-22.5, -5.2, Math.PI);
  chair(-21.5, -5.2, Math.PI);
  K.cyl(-22.0, 3.1, -6.2, 0.02, 0.02, 1.0, matFor('#2a2f35', 0.6), { seg: 6 });
  K.cyl(-22.0, 2.5, -6.2, 0.22, 0.32, 0.22, matFor('#2a2f35', 0.5), { seg: 10, solid: false });
  K.cyl(-22.0, 2.38, -6.2, 0.2, 0.2, 0.03, K.mat({ color: '#fff4d0', emissive: 0xffe8a0, emissiveIntensity: 1.2 }), { seg: 10, solid: false });
  const mattenMat = matFor('#2f6fb0', 0.95);
  for (const [mx, mz] of [[-24.5, 3.6], [-22.3, 3.6], [-24.5, 5.8], [-22.3, 5.8]]) K.box(mx, 0.03, mz, 2.1, 0.06, 2.1, mattenMat, { solid: false });
  for (let i = 0; i < 4; i++) K.box(-26.02, 0.08 + i * 0.16, 12.6, 2.0, 0.16, 1.2, i % 2 ? mattenMat : matFor('#c8452e', 0.95));
  K.cyl(-19.2, 1.6, 4.2, 0.26, 0.26, 1.1, matFor('#8a2424', 0.6), { seg: 12, solid: true });
  K.cyl(-19.2, 2.6, 4.2, 0.02, 0.02, 0.9, matFor(METAL_D, 0.5), { seg: 6 });
  K.box(-19.2, 0.3, 4.2, 0.6, 0.6, 0.6, matFor('#8a2424', 0.6)).visible = false;
  K.box(-19.2, 2.05, 4.2, 0.6, 0.06, 0.6, matFor(METAL_D, 0.5), { solid: false });
  K.box(-22.0, 0.42, 9.6, 0.44, 0.1, 1.3, matFor('#2a2f35', 0.7));
  K.box(-22.0, 0.18, 9.6, 0.4, 0.36, 1.2, matFor('#2a2f35', 0.7)).visible = false;
  for (const dz of [-0.5, 0.5]) K.box(-22.0, 0.18, 9.6 + dz, 0.36, 0.36, 0.08, matFor(METAL_D, 0.6), { solid: false });
  for (const ox of [-0.65, 0.65]) K.box(-22.0 + ox, 0.6, 8.85, 0.1, 1.2, 0.1, matFor(METAL_D, 0.5));
  for (const ox of [-0.65, 0.65]) K.box(-22.0 + ox, 1.18, 8.85, 0.12, 0.08, 0.2, matFor(METAL_D, 0.5), { solid: false });
  const hantel = K.cyl(-22.0, 1.25, 8.85, 0.025, 0.025, 2.2, matFor('#b8bcc0', 0.4), { seg: 8 });
  hantel.rotation.z = Math.PI / 2;
  for (const ox of [-0.92, -0.8, 0.8, 0.92]) { const sch = K.cyl(-22.0 + ox, 1.25, 8.85, 0.22, 0.22, 0.05, matFor('#2a2f35', 0.6), { seg: 12 }); sch.rotation.z = Math.PI / 2; }
  K.box(-19.5, 0.35, 12.6, 1.6, 0.7, 0.6, matFor(METAL_D, 0.6));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const hx = -20.1 + i * 0.4; const kh = K.cyl(hx, 0.75 + r * 0.0, 12.6 - 0.15 + r * 0.3, 0.02, 0.02, 0.3, matFor('#b8bcc0', 0.4), { seg: 6 }); kh.rotation.x = Math.PI / 2; for (const dz of [-0.12, 0.12]) { const kd = K.cyl(hx, 0.75, 12.6 - 0.15 + r * 0.3 + dz, 0.07 + r * 0.03, 0.07 + r * 0.03, 0.05, matFor('#2a2f35', 0.6), { seg: 10 }); kd.rotation.x = Math.PI / 2; } }
  for (const tz of [2.6, 4.2]) {
    K.box(-26.0, 0.12, tz, 1.9, 0.24, 0.8, matFor('#2f3740', 0.6));
    K.box(-26.0, 0.25, tz, 1.5, 0.03, 0.55, matFor('#1c1f24', 0.9), { solid: false });
    K.box(-25.2, 0.7, tz, 0.1, 1.2, 0.7, matFor(METAL_D, 0.5), { solid: false });
    K.box(-25.2, 1.3, tz, 0.3, 0.2, 0.7, matFor(SCREEN, 0.4), { solid: false });
  }
  K.plane(-26.99, 1.5, 8.5, 5.0, 2.2, K.mat({ color: '#9fb8c8', roughness: 0.05, metalness: 0.7 }), { ry: Math.PI / 2 });
  for (const px of [-24.4, -22.6]) K.box(px, 1.35, 13.9, 0.1, 2.7, 0.1, matFor(METAL_D, 0.5));
  const reck = K.cyl(-23.5, 2.6, 13.9, 0.025, 0.025, 1.9, matFor('#b8bcc0', 0.4), { seg: 8 });
  reck.rotation.z = Math.PI / 2;
  K.box(-17.55, 0.6, 8.0, 0.5, 1.2, 1.2, matFor(METAL, 0.65)).visible = false;
  for (const dz of [-0.57, 0.57]) K.box(-17.55, 0.6, 8.0 + dz, 0.5, 1.2, 0.06, matFor(METAL, 0.65), { solid: false });
  for (const py of [0.05, 0.62, 1.18]) K.box(-17.55, py, 8.0, 0.5, 0.05, 1.14, matFor(METAL_D, 0.6), { solid: false });
  K.box(-17.32, 0.6, 8.0, 0.04, 1.2, 1.2, matFor(METAL, 0.65), { solid: false });
  for (let i = 0; i < 4; i++) { const r = 0.16 + (i % 2) * 0.03; const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), matFor(['#c8452e', '#2f6fb0', YELLOW, GREEN][i], 0.8)); b.position.set(-17.55, [0.075, 0.645][Math.floor(i / 2)] + r, 8.0 - 0.28 + (i % 2) * 0.56); K.group.add(b); }
  waterCooler(-17.5, 13.7);
  bench(-19.0, 1.7, 0, 2.4);
  clock(-22.0, 14.26, Math.PI);
  const tische = [];
  for (let r = 0; r < 3; r++) for (const x of [-13.6, -10.4, -6.0]) tische.push([x, -12.2 + r * 3.3]);
  const winterS = W ? polizeiWinter(K, { tische, flocke: K.canvasTex(64, 64, flockeMalen), banner: K.canvasTex(256, 48, bannerMalen), zettel: K.canvasTex(64, 80, zettelMalen) }) : null;
  const level = K.finish({
    name: 'POLICE STATION',
    farbenBuendeln: true,
    bg: 0x2a3138,
    roofY: WH,
    kletterY: 3.235,
    thumb: { pos: [12, 3.6, 12], look: [-5, 0.8, -4] },
    colors: [WALL_PALE, BLUE, STEEL, FLOOR_A, '#e8b820', '#b03030', '#4a5560'],
    playArea: { x0: -26.8, x1: 26.8, z0: -14.1, z1: 14.1 },
    spawnPoints: [
      [-12, 11, 0], [-12, 4, 0], [2, 12, 0], [11.7, 11, 0], [15, 11, 0],
      [15, 4, 0], [6, 5, 0], [-2, 6, 0], [-15, -1, 0], [15, -1, 0],
      [-13, -11, 0], [-8.2, -8, 0], [0, -12, 0], [5, -10, 0],
      [-22, -12.7, 0], [-24, -6.5, 0], [-22, 7.5, 0], [-20, 11, 0], [-24.5, 5.0, 0],
      [20, -13, 0], [20, -8.5, 0], [22, 0.5, 0], [20, 6, 0], [24, 13, 0],
    ],
    patrol: [
      [-11, 12.5], [-14, 8], [-11, 3.5], [-8, 6], [-12, 12],
      [-2, 12.5], [5, 12], [12, 12.5], [15, 8], [11, 5], [3, 8.2], [-1, 3.4],
      [-15, -1], [-9, -1], [-3, -1], [3, -1], [9, -1], [15, -1],
      [-15.6, -7.5], [-15.6, -12.6], [-12, -13.3], [-8, -12], [-4, -7], [-1, -12], [1, -6],
      [5.4, -4.6], [10, -4.6], [15, -4.6],
      [5.4, -10], [10, -10], [14.7, -10],
      [-20, -12.7], [-25.5, -12.7], [-18.8, -10.0], [-22, -9.9], [-18, -6], [-25, -5],
      [-20, 3], [-24.5, 8], [-20, 10.5], [-23, 12.6], [-18, 12],
      [19.5, -12], [25, -12.5], [19.5, -8], [25, -3.5], [19.5, -1], [20, 3], [25, 3.5], [19.5, 7.5], [25, 11.5], [20, 12.5],
    ],
    seekerSpawn: [0, 12.5, 0],
    hideSpots: [
      { x: -12.0, z: -12.2, ry: 0, colors: [WOOD, WOOD_D], q: 0.8 },
      { x: -8.8, z: -8.9, ry: Math.PI, colors: [WOOD, SCREEN], q: 0.78 },
      { x: -12.0, z: -5.6, ry: 0, colors: [WOOD, WOOD_D], q: 0.76 },
      { x: -4.4, z: -8.9, ry: Math.PI, colors: [WOOD, WOOD_D], q: 0.75 },
      { x: -16.2, z: -10.0, ry: Math.PI / 2, colors: ['#c8452e', YELLOW, '#2f6fb0'], q: 0.84 },
      { x: -7.7, z: -13.4, ry: 0, colors: [METAL, METAL_D], q: 0.78 },
      { x: -3.1, z: -13.4, ry: 0, colors: [METAL, METAL_D], q: 0.74 },
      { x: 1.85, z: -12.6, ry: -Math.PI / 2, colors: ['#c8ccd0', SCREEN], q: 0.72 },
      { x: 1.95, z: -7.4, ry: -Math.PI / 2, colors: [METAL, METAL_D], q: 0.76 },
      { x: 2.4, z: -4.5, ry: 0, colors: [GREEN, '#9c5f3c'], q: 0.7 },
      { x: -15.9, z: -3.9, ry: 0, colors: [GREEN, '#9c5f3c'], q: 0.7 },

      { x: 4.0, z: -11.6, ry: Math.PI / 2, colors: [METAL, '#7f8b96'], q: 0.82 },
      { x: 6.9, z: -9.6, ry: -Math.PI / 2, colors: [METAL, '#7f8b96'], q: 0.78 },
      { x: 8.6, z: -11.6, ry: Math.PI / 2, colors: [METAL, PAPER], q: 0.8 },
      { x: 11.5, z: -9.6, ry: -Math.PI / 2, colors: [METAL, '#7f8b96'], q: 0.78 },
      { x: 13.3, z: -11.6, ry: Math.PI / 2, colors: [METAL, PAPER], q: 0.8 },
      { x: 16.2, z: -9.6, ry: -Math.PI / 2, colors: [METAL, '#7f8b96'], q: 0.76 },
      { x: 8.0, z: -4.35, ry: 0, colors: [WOOD, METAL_D], q: 0.72 },
      { x: 14.0, z: -4.35, ry: 0, colors: [WOOD, METAL_D], q: 0.72 },

      { x: -14.2, z: -2.55, ry: 0, colors: [METAL, METAL_D], q: 0.82 },
      { x: -1.6, z: -2.55, ry: 0, colors: [METAL, METAL_D], q: 0.8 },
      { x: -5.6, z: -2.8, ry: 0, colors: ['#7a5f3c', PAPER], q: 0.72 },
      { x: 9.2, z: 0.35, ry: Math.PI, colors: [METAL, METAL_D], q: 0.8 },
      { x: 14.4, z: 0.35, ry: Math.PI, colors: [METAL, METAL_D], q: 0.78 },
      { x: -11.6, z: 0.35, ry: Math.PI, colors: ['#dfe4e8', '#9ecfe4'], q: 0.68 },
      { x: -15.8, z: -2.9, ry: 0, colors: [GREEN, '#9c5f3c'], q: 0.7 },
      { x: 15.8, z: -2.9, ry: 0, colors: [GREEN, '#9c5f3c'], q: 0.7 },

      { x: -16.2, z: 4.0, ry: Math.PI / 2, colors: [METAL, METAL_D], q: 0.82 },
      { x: -16.2, z: 8.4, ry: Math.PI / 2, colors: [METAL, METAL_D], q: 0.8 },
      { x: -6.95, z: 5.4, ry: -Math.PI / 2, colors: [METAL, METAL_D], q: 0.8 },
      { x: -13.0, z: 4.6, ry: 0, colors: [WOOD, METAL_D], q: 0.72 },
      { x: -13.0, z: 8.8, ry: 0, colors: [WOOD, METAL_D], q: 0.72 },
      { x: -15.6, z: 13.4, ry: Math.PI, colors: [METAL, METAL_D], q: 0.74 },
      { x: -6.9, z: 13.0, ry: Math.PI, colors: [GREEN, '#9c5f3c'], q: 0.7 },

      { x: 2.2, z: 6.9, ry: Math.PI, colors: [WOOD, WOOD_D], q: 0.84 },
      { x: -1.8, z: 5.8, ry: -Math.PI / 2, colors: [WOOD, WOOD_D], q: 0.78 },
      { x: 6.2, z: 5.8, ry: Math.PI / 2, colors: [WOOD, WOOD_D], q: 0.78 },
      { x: 9.0, z: 7.8, ry: 0, colors: [WOOD, METAL_D], q: 0.76 },
      { x: 9.0, z: 11.6, ry: 0, colors: [WOOD, METAL_D], q: 0.74 },
      { x: 14.4, z: 7.8, ry: 0, colors: [WOOD, METAL_D], q: 0.76 },
      { x: 14.4, z: 11.6, ry: 0, colors: [WOOD, METAL_D], q: 0.74 },
      { x: 16.1, z: 4.4, ry: Math.PI / 2, colors: [METAL, METAL_D], q: 0.76 },
      { x: 6.6, z: 13.0, ry: Math.PI, colors: [GREEN, '#9c5f3c'], q: 0.7 },
      { x: 15.8, z: 13.6, ry: Math.PI, colors: [GREEN, '#9c5f3c'], q: 0.7 },
      { x: -5.0, z: 2.6, ry: 0, colors: ['#c8ccd0', SCREEN], q: 0.72 },
      { x: 16.2, z: 9.6, ry: Math.PI / 2, colors: ['#dfe4e8', '#9ecfe4'], q: 0.68 },
      { x: -4.95, z: 5.2, ry: Math.PI / 2, colors: ['#1f4f7a', YELLOW, '#a83232'], q: 0.84 },
      { x: -4.8, z: 7.4, ry: 0, colors: [METAL_D, '#2f3740'], q: 0.7 },
      { x: 9.8, z: 1.98, ry: 0, colors: ['#d8d2be', '#8fb4d8', BLUE], q: 0.8 },
      { x: 14.2, z: 1.95, ry: 0, colors: ['#7a5f3c', PAPER], q: 0.74 },
      { x: 10.6, z: 13.0, ry: 0, colors: [WOOD_D, PAPER], q: 0.72 },
      { x: 1.6, z: 13.7, ry: Math.PI, colors: ['#5a4a30', '#ded6c2'], q: 0.78 },
      { x: 6.3, z: 7.1, ry: 0, colors: [BLUE, '#b8bcc0'], q: 0.7 },
      { x: 6.15, z: 12.4, ry: 0, colors: [METAL_D, '#2f3740'], q: 0.7 },
      { x: -0.9, z: 12.72, ry: Math.PI, colors: [GREEN, '#9c5f3c'], q: 0.7 },
      { x: -25.0, z: -13.4, ry: Math.PI, colors: [METAL, '#b8935e'], q: 0.84 },
      { x: -20.0, z: -13.4, ry: Math.PI, colors: [METAL, '#b8935e'], q: 0.82 },
      { x: -22.5, z: -12.2, ry: 0, colors: [METAL, '#b8935e'], q: 0.8 },
      { x: -22.5, z: -10.3, ry: Math.PI, colors: [METAL, '#b8935e'], q: 0.78 },
      { x: -17.81, z: -10.2, ry: 0, colors: ['#3a5a45'], q: 0.74 },
      { x: -22.0, z: -7.5, ry: 0, colors: [METAL, '#2f3a45'], q: 0.7 },
      { x: -19.2, z: 4.7, ry: Math.PI, colors: ['#8a2424'], q: 0.78 },
      { x: -25.8, z: 11.9, ry: 0, colors: ['#2f6fb0', '#c8452e'], q: 0.8 },
      { x: -22.0, z: 10.6, ry: Math.PI, colors: ['#2a2f35', METAL_D], q: 0.7 },
      { x: -19.5, z: 12.15, ry: 0, colors: [METAL_D, '#b8bcc0'], q: 0.74 },
      { x: -26.0, z: 3.4, ry: Math.PI, colors: ['#2f3740'], q: 0.7 },
      { x: 22.4, z: -9.65, ry: 0, colors: ['#eef0f2', BLUE], q: 0.86 },
      { x: 22.4, z: -5.05, ry: 0, colors: ['#eef0f2', BLUE], q: 0.84 },
      { x: 22.4, z: 8.65, ry: 0, colors: ['#eef0f2', BLUE], q: 0.84 },
      { x: 25.6, z: 1.45, ry: 0, colors: [WOOD_D, METAL], q: 0.74 },
      { x: 25.6, z: -1.0, ry: -Math.PI / 2, colors: ['#1c1f24'], q: 0.76 },
      { x: 25.6, z: 5.25, ry: 0, colors: ['#2f6fb0', RED], q: 0.76 },
      { x: 23.9, z: 3.9, ry: 0, colors: [RED, '#2a2f35'], q: 0.72 },
      { x: 26.6, z: -8.5, ry: -Math.PI / 2, colors: ['#9aa0a8'], q: 0.72 },
    ].concat(winterS ? winterS.verstecke : []),
  });
  if (winterS) winterS.abschluss(level, { glanz: 0.8 });
  return level;
}

export function buildSupermarketMap() {
  const K = createKit();
  const WH = 5.0;
  const W = winterDeko();

  const matCache = new Map();
  const matFor = (col, rough) => {
    const key = col + '|' + (rough === undefined ? '' : rough);
    if (!matCache.has(key)) matCache.set(key, K.mat({ color: col, roughness: rough === undefined ? 0.85 : rough }));
    return matCache.get(key);
  };
  const unsichtbar = matFor('#000000');
  const kappe = (x, z, w, d, ry) => {
    K.box(x, 1.3, z, w - 0.02, 0.06, d - 0.02, unsichtbar, { ry }).visible = false;
  };
  const block = (x, y, z, w, h, d, ry) => {
    const m = K.box(x, y, z, w, h, d, unsichtbar, { ry });
    m.visible = false;
    if (y + h / 2 > 1.35 && y - h / 2 < 1.25) kappe(x, z, w, d, ry);
    return m;
  };
  const deko = (x, y, z, w, h, d, mat, ry) => K.box(x, y, z, w, h, d, mat, { solid: false, ry });
  const texMat = (tex, extra) => K.mat(Object.assign({ map: tex }, extra));
  const keil = (xa, ya, xb, yb, z, laenge) => {
    const g = new THREE.BoxGeometry(Math.abs(xb - xa), 1, laenge);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = ((xa + xb) / 2 + p.getX(i) - xa) / (xb - xa);
      p.setY(i, p.getY(i) > 0 ? ya + (yb - ya) * t : 0);
    }
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, unsichtbar);
    m.position.set((xa + xb) / 2, 0, z);
    m.visible = false;
    K.group.add(m);
    K.collisionMeshes.push(m);
    return m;
  };

  const bodenTex = K.canvasTex(128, 128, (c) => {
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        c.fillStyle = (x + y) % 2 === 0 ? '#ecebe6' : '#e1dfd8';
        c.fillRect(x * 64, y * 64, 64, 64);
      }
    }
    for (let i = 0; i < 160; i++) {
      c.fillStyle = 'rgba(0,0,0,' + (0.03 + rnd() * 0.05) + ')';
      c.fillRect((rnd() * 126) | 0, (rnd() * 126) | 0, 2, 2);
    }
    c.fillStyle = '#c8c4ba';
    c.fillRect(0, 0, 128, 2);
    c.fillRect(0, 64, 128, 2);
    c.fillRect(0, 0, 2, 128);
    c.fillRect(64, 0, 2, 128);
  }, 38, 27);

  const obstBodenTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#c98a5e';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#bd7f55';
    c.fillRect(0, 0, 32, 32);
    c.fillRect(32, 32, 32, 32);
    c.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 40; i++) c.fillRect(rnd() * 62, rnd() * 62, 2, 2);
    c.fillStyle = '#a86f4a';
    c.fillRect(0, 0, 64, 1);
    c.fillRect(0, 32, 64, 1);
    c.fillRect(0, 0, 1, 64);
    c.fillRect(32, 0, 1, 64);
  }, 7, 19);

  const betonTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#9a9ea3';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 300; i++) {
      c.fillStyle = 'rgba(0,0,0,' + rnd() * 0.1 + ')';
      c.fillRect(rnd() * 128, rnd() * 128, 3, 2);
    }
    c.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 80; i++) c.fillRect(rnd() * 128, rnd() * 128, 2, 2);
    c.strokeStyle = 'rgba(0,0,0,0.22)';
    c.lineWidth = 2;
    c.strokeRect(1, 1, 126, 126);
  }, 3, 3);

  const wandTex = K.canvasTex(64, 128, (c) => {
    c.fillStyle = '#e4dfd2';
    c.fillRect(0, 0, 64, 50);
    c.fillStyle = '#2f9e8f';
    c.fillRect(0, 50, 64, 12);
    c.fillStyle = '#ffffff';
    c.fillRect(0, 62, 64, 2);
    c.fillStyle = '#f3efe4';
    c.fillRect(0, 64, 64, 60);
    c.fillStyle = '#5f646b';
    c.fillRect(0, 124, 64, 4);
    c.fillStyle = 'rgba(0,0,0,0.04)';
    for (let i = 0; i < 20; i++) c.fillRect(rnd() * 64, 64 + rnd() * 58, 6, 1);
  });

  const deckeTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#dcdfe2';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(0,0,0,0.05)';
    for (let i = 0; i < 50; i++) c.fillRect(rnd() * 64, rnd() * 64, 1, 1);
    c.strokeStyle = '#b9bec4';
    c.lineWidth = 2;
    c.strokeRect(1, 1, 62, 62);
  }, 38, 27);

  const karton = (c, x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.fillRect(x + w - 2, y, 2, h);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath();
    c.ellipse(x + w / 2, y + h * 0.35, w * 0.32, h * 0.12, 0, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.15)';
    c.fillRect(x, y + h * 0.75, w, h * 0.08);
  };
  const tuete = (c, x, y, w, h, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y + 4);
    c.lineTo(x + w, y + 4);
    c.lineTo(x + w - 1, y + h);
    c.lineTo(x + 1, y + h);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(x, y + 2, w, 3);
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect(x + 2, y + 7, 2, h - 11);
    c.fillStyle = '#f7e36a';
    c.beginPath();
    c.arc(x + w / 2, y + h * 0.55, Math.min(w, h) * 0.18, 0, 7);
    c.fill();
  };
  const flasche = (c, x, y, w, h, col) => {
    const hals = Math.max(3, w * 0.35);
    c.fillStyle = col;
    c.fillRect(x + (w - hals) / 2, y, hals, h * 0.3);
    c.beginPath();
    c.moveTo(x + (w - hals) / 2, y + h * 0.28);
    c.lineTo(x, y + h * 0.42);
    c.lineTo(x, y + h);
    c.lineTo(x + w, y + h);
    c.lineTo(x + w, y + h * 0.42);
    c.lineTo(x + (w + hals) / 2, y + h * 0.28);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.fillRect(x, y + h * 0.55, w, h * 0.2);
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect(x + 1, y + h * 0.42, 2, h * 0.5);
    c.fillStyle = '#2a2a30';
    c.fillRect(x + (w - hals) / 2, y, hals, 2);
  };
  const dose = (c, x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y + 1, w, h - 2);
    c.fillStyle = '#c9ccd1';
    c.fillRect(x, y, w, 2);
    c.fillRect(x, y + h - 2, w, 2);
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.fillRect(x, y + h * 0.35, w, h * 0.3);
    c.fillStyle = col;
    c.beginPath();
    c.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.14, 0, 7);
    c.fill();
  };
  const reiniger = (c, x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y + h * 0.2, w, h * 0.8);
    c.fillRect(x + w * 0.3, y + h * 0.05, w * 0.4, h * 0.2);
    c.fillStyle = '#ffffff';
    c.fillRect(x + w * 0.3, y, w * 0.4, h * 0.08);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(x + w * 0.62, y + h * 0.26, w * 0.2, h * 0.18);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fillRect(x + 2, y + h * 0.55, w - 4, h * 0.25);
  };
  const ARTEN = {
    fruehstueck: { male: [karton], breite: [14, 22], hoehe: [30, 40], farben: ['#e8b02e', '#d8453a', '#f07f2e', '#4a7fd0', '#f2d24a', '#8a5a34', '#e85a8a'] },
    getraenke: { male: [flasche], breite: [10, 14], hoehe: [32, 40], farben: ['#3aa655', '#e8742a', '#2a7fd4', '#d8453a', '#bfe3f2', '#6a3a22'] },
    snacks: { male: [tuete], breite: [16, 24], hoehe: [26, 38], farben: ['#e0303a', '#f5c518', '#2a7fd4', '#3aa655', '#ff8a2a', '#8a3fd0'] },
    konserven: { male: [dose, dose, karton], breite: [12, 18], hoehe: [18, 30], farben: ['#c83a2e', '#f2c230', '#3f8f3a', '#2f5fb3', '#e8e2d0', '#a83a5a'] },
    haushalt: { male: [reiniger], breite: [12, 18], hoehe: [28, 40], farben: ['#ffffff', '#3aa0e0', '#f06aa0', '#8a5ad0', '#3cc48a', '#ffd84a'] },
    suesses: { male: [karton, tuete], breite: [10, 16], hoehe: [14, 26], farben: ['#f07aa8', '#8a4fd0', '#e0303a', '#f5c518', '#6b3a22', '#6fd8c0'] },
    tiere: { male: [karton, tuete], breite: [18, 26], hoehe: [28, 40], farben: ['#9a6a3e', '#e8742a', '#2f7fd0', '#48a84e', '#d8453a', '#f2d24a'] },
    weihnacht: { male: [karton, tuete, stangeMalen], breite: [12, 18], hoehe: [20, 34], farben: ['#c4232b', '#2e9e57', '#e6c35a', '#f3eee2', '#7a1a26', '#1f5a3a'] },
  };
  const regalMalen = (c, art) => {
    c.fillStyle = '#e9ebee';
    c.fillRect(0, 0, 256, 192);
    for (let r = 0; r < 4; r++) {
      const y0 = r * 48;
      c.fillStyle = '#cfd3d8';
      c.fillRect(0, y0, 256, 42);
      let x = 3;
      while (x < 250) {
        const w = art.breite[0] + rnd() * (art.breite[1] - art.breite[0]);
        const h = art.hoehe[0] + rnd() * (art.hoehe[1] - art.hoehe[0]);
        const col = art.farben[(rnd() * art.farben.length) | 0];
        const male = art.male[(rnd() * art.male.length) | 0];
        const n = 2 + ((rnd() * 4) | 0);
        for (let k = 0; k < n && x < 250; k++) {
          male(c, x, y0 + 42 - h, Math.min(w, 253 - x), h, col);
          x += w + 1;
        }
        x += 2;
      }
      c.fillStyle = '#b9bec6';
      c.fillRect(0, y0 + 42, 256, 6);
      c.fillStyle = '#f7f7f4';
      c.fillRect(0, y0 + 43, 256, 3);
      for (let t = 8; t < 256; t += 34) {
        c.fillStyle = rnd() < 0.3 ? '#f4d23a' : '#ffffff';
        c.fillRect(t, y0 + 42, 12, 5);
      }
    }
  };

  const stapelTex = K.canvasTex(64, 128, (c) => {
    c.fillStyle = '#d2d2d2';
    c.fillRect(0, 0, 64, 128);
    for (let r = 0; r < 8; r++) {
      const off = r % 2 ? 16 : 0;
      for (let x = -16; x < 64; x += 32) {
        const bx = x + off;
        c.fillStyle = '#e4e4e4';
        c.fillRect(bx + 1, r * 16 + 1, 30, 14);
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(bx + 16, r * 16 + 7, 4, 0, 7);
        c.fill();
        c.fillStyle = 'rgba(0,0,0,0.14)';
        c.fillRect(bx + 1, r * 16 + 12, 30, 3);
      }
    }
    c.fillStyle = '#8a8a8a';
    c.fillRect(0, 122, 64, 6);
  });

  const kuehlTex = K.canvasTex(256, 200, (c) => {
    c.fillStyle = '#c9ced4';
    c.fillRect(0, 0, 256, 200);
    const cols = ['#f7f7f2', '#3a7fd4', '#f08a2c', '#f4c430', '#e0433a', '#48a84e', '#f07aa8'];
    for (let t = 0; t < 3; t++) {
      const x0 = t * 85 + 4;
      c.fillStyle = '#e6f3f8';
      c.fillRect(x0, 6, 77, 186);
      for (let r = 0; r < 5; r++) {
        const y0 = 10 + r * 37;
        c.fillStyle = '#b8c2ca';
        c.fillRect(x0, y0 + 32, 77, 3);
        let x = x0 + 2;
        while (x < x0 + 72) {
          const w = 7 + ((rnd() * 6) | 0);
          const h = 18 + ((rnd() * 12) | 0);
          const col = cols[(rnd() * cols.length) | 0];
          const n = 2 + ((rnd() * 3) | 0);
          for (let k = 0; k < n && x < x0 + 72; k++) {
            c.fillStyle = col;
            c.fillRect(x, y0 + 32 - h, Math.min(w, x0 + 75 - x), h);
            c.fillStyle = 'rgba(255,255,255,0.5)';
            c.fillRect(x + 1, y0 + 34 - h, 1, h - 4);
            x += w + 1;
          }
          x += 1;
        }
      }
      c.fillStyle = 'rgba(210,235,245,0.25)';
      c.fillRect(x0, 6, 77, 186);
      c.fillStyle = '#8a929b';
      c.fillRect(x0 + 70, 70, 4, 60);
    }
  }, 14, 1);

  const truheTex = K.canvasTex(128, 32, (c) => {
    c.fillStyle = '#f4f5f6';
    c.fillRect(0, 0, 128, 32);
    c.fillStyle = '#3a7fd4';
    c.fillRect(0, 10, 128, 6);
    c.fillStyle = '#c9ced4';
    c.fillRect(0, 28, 128, 4);
  }, 3, 1);
  const eisTex = K.canvasTex(128, 48, (c) => {
    c.fillStyle = '#bcd7e3';
    c.fillRect(0, 0, 128, 48);
    const cols = ['#f7c6d6', '#bfe8d2', '#fff1c9', '#6b4128', '#bcd4f7', '#f2a0a0'];
    for (let i = 0; i < 26; i++) {
      const x = (i % 13) * 10 + 2;
      const y = i < 13 ? 4 : 26;
      c.fillStyle = cols[(rnd() * cols.length) | 0];
      c.fillRect(x, y, 8, 18);
      c.fillStyle = 'rgba(255,255,255,0.7)';
      c.fillRect(x, y, 8, 3);
    }
    c.strokeStyle = '#e6eef2';
    c.lineWidth = 2;
    c.strokeRect(1, 1, 126, 46);
    c.fillStyle = 'rgba(255,255,255,0.2)';
    c.fillRect(0, 0, 128, 48);
  });

  const haufenTex = (farben, form, extra) => K.canvasTex(128, 128, (c) => {
    c.fillStyle = farben[0];
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = 'rgba(0,0,0,0.42)';
    c.fillRect(0, 0, 128, 128);
    const schritt = form === 'blatt' ? 26 : form === 'klein' ? 9 : 16;
    const liste = [];
    let reihe = 0;
    for (let gy = 0; gy < 128; gy += schritt * 0.86, reihe++) {
      for (let gx = reihe % 2 ? schritt / 2 : 0; gx < 128; gx += schritt) {
        liste.push({
          x: gx + (rnd() - 0.5) * schritt * 0.35,
          y: gy + (rnd() - 0.5) * schritt * 0.35,
          r: schritt * (0.56 + rnd() * 0.12),
          col: farben[(rnd() * farben.length) | 0],
          w: rnd() * Math.PI * 2,
        });
      }
    }
    const male = (f) => {
      c.save();
      c.rotate(f.w);
      if (form === 'lang') c.scale(1.9, 0.5);
      else if (form === 'oval') c.scale(1.22, 0.88);
      c.fillStyle = f.col;
      c.beginPath();
      c.arc(0, 0, f.r, 0, 7);
      c.fill();
      const hell = c.createRadialGradient(-f.r * 0.38, -f.r * 0.38, 0, -f.r * 0.38, -f.r * 0.38, f.r * 1.1);
      hell.addColorStop(0, 'rgba(255,255,255,0.42)');
      hell.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = hell;
      c.fill();
      const rand = c.createRadialGradient(0, 0, f.r * 0.55, 0, 0, f.r);
      rand.addColorStop(0, 'rgba(0,0,0,0)');
      rand.addColorStop(1, 'rgba(0,0,0,0.32)');
      c.fillStyle = rand;
      c.fill();
      if (form === 'blatt') {
        c.strokeStyle = 'rgba(210,240,170,0.55)';
        c.lineWidth = 1.5;
        for (const a of [-0.6, 0, 0.6]) {
          c.beginPath();
          c.moveTo(0, f.r * 0.1);
          c.lineTo(Math.sin(a) * f.r * 0.8, -Math.cos(a) * f.r * 0.8);
          c.stroke();
        }
      }
      c.fillStyle = 'rgba(255,255,255,0.7)';
      c.beginPath();
      c.arc(-f.r * 0.35, -f.r * 0.35, Math.max(1, f.r * 0.14), 0, 7);
      c.fill();
      c.restore();
      if (extra === 'stiel') {
        c.strokeStyle = '#4a2f1a';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(0, -f.r * 0.45);
        c.lineTo(f.r * 0.12, -f.r * 0.85);
        c.stroke();
      } else if (extra === 'kelch') {
        c.strokeStyle = '#3f8a22';
        c.lineWidth = 1.8;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + f.w;
          c.beginPath();
          c.moveTo(0, -f.r * 0.25);
          c.lineTo(Math.cos(a) * f.r * 0.32, -f.r * 0.25 + Math.sin(a) * f.r * 0.32);
          c.stroke();
        }
      } else if (form === 'lang') {
        c.strokeStyle = '#4f9e2a';
        c.lineWidth = 2;
        const ex = Math.cos(f.w) * f.r * 1.9;
        const ey = Math.sin(f.w) * f.r * 1.9;
        for (const o of [-0.4, 0, 0.4]) {
          c.beginPath();
          c.moveTo(ex * 0.9, ey * 0.9);
          c.lineTo(ex * 1.15 + Math.cos(f.w + o) * 5, ey * 1.15 + Math.sin(f.w + o) * 5);
          c.stroke();
        }
      } else if (form === 'oval' && extra === 'flecken') {
        c.fillStyle = 'rgba(70,45,20,0.45)';
        for (let k = 0; k < 3; k++) {
          c.beginPath();
          c.arc(Math.cos(f.w + k * 2.1) * f.r * 0.5, Math.sin(f.w + k * 2.1) * f.r * 0.4, 1.2, 0, 7);
          c.fill();
        }
      }
    };
    for (const f of liste) {
      for (const dx of [-128, 0, 128]) {
        for (const dy of [-128, 0, 128]) {
          if (f.x + dx < -30 || f.x + dx > 158 || f.y + dy < -30 || f.y + dy > 158) continue;
          c.save();
          c.translate(f.x + dx, f.y + dy);
          male(f);
          c.restore();
        }
      }
    }
  });
  const HAUFEN = [
    haufenTex(['#c8302a', '#d83a2e', '#e85a3a', '#b8281f'], 'rund', 'stiel'),
    haufenTex(['#e8801e', '#f28c28', '#f5a03a'], 'rund'),
    haufenTex(['#e8cc28', '#f5e14a', '#f0d030'], 'oval'),
    haufenTex(['#4f9e2a', '#5fae3a', '#7cc44e', '#3f8a22'], 'blatt'),
    haufenTex(['#c82020', '#e0302a', '#f04a3a'], 'rund', 'kelch'),
    haufenTex(['#5a2a7a', '#6b3a8a', '#7d4a9a'], 'klein'),
    haufenTex(['#e86a10', '#f07a1a', '#f58a2a'], 'lang'),
    haufenTex(['#a87d4e', '#b5895a', '#c89a6a'], 'oval', 'flecken'),
    haufenTex(['#6aa83a', '#7cc44e', '#9ad04a'], 'rund', 'stiel'),
  ];
  const haufenMat = HAUFEN.map((t) => texMat(t, { roughness: 0.6 }));

  const kistenTex = K.canvasTex(64, 32, (c) => {
    c.fillStyle = '#b8864f';
    c.fillRect(0, 0, 64, 32);
    c.fillStyle = '#9c6d3b';
    for (let y = 0; y < 32; y += 8) c.fillRect(0, y, 64, 2);
    c.fillStyle = '#8a5a2e';
    c.fillRect(0, 0, 3, 32);
    c.fillRect(61, 0, 3, 32);
    c.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 20; i++) c.fillRect(rnd() * 64, rnd() * 32, 6, 1);
  }, 4, 1);
  const kisteMat = texMat(kistenTex);

  const brotTex = K.canvasTex(256, 160, (c) => {
    c.fillStyle = '#8a5a34';
    c.fillRect(0, 0, 256, 160);
    const cols = ['#c68a4a', '#a8672e', '#e2b36a', '#8a5328', '#d9a35a'];
    for (let r = 0; r < 4; r++) {
      const y0 = r * 40;
      c.fillStyle = '#efe2c6';
      c.fillRect(0, y0 + 2, 256, 32);
      c.fillStyle = '#6b4226';
      c.fillRect(0, y0 + 34, 256, 6);
      let x = 4;
      while (x < 240) {
        const w = 20 + rnd() * 16;
        const h = 12 + rnd() * 10;
        c.fillStyle = cols[(rnd() * cols.length) | 0];
        c.beginPath();
        c.ellipse(x + w / 2, y0 + 34 - h / 2, w / 2, h / 2, 0, 0, 7);
        c.fill();
        c.strokeStyle = 'rgba(255,240,210,0.6)';
        c.lineWidth = 1.5;
        for (let s = 1; s < 3; s++) {
          c.beginPath();
          c.moveTo(x + (w * s) / 3 - 3, y0 + 37 - h);
          c.lineTo(x + (w * s) / 3 + 3, y0 + 31);
          c.stroke();
        }
        x += w + 2;
      }
    }
  }, 4, 1);
  const bandTex = K.canvasTex(32, 64, (c) => {
    c.fillStyle = '#2b2d31';
    c.fillRect(0, 0, 32, 64);
    c.fillStyle = '#373a40';
    for (let y = 0; y < 64; y += 6) c.fillRect(0, y, 32, 2);
  }, 1, 3);
  const kasseTex = K.canvasTex(32, 32, (c) => {
    c.fillStyle = '#3a3d44';
    c.fillRect(0, 0, 32, 32);
    c.fillStyle = '#63d0e8';
    c.fillRect(4, 3, 24, 12);
    c.fillStyle = '#d6d9de';
    for (let r = 0; r < 3; r++) for (let s = 0; s < 4; s++) c.fillRect(4 + s * 6, 18 + r * 4, 4, 3);
  });
  const suessTex = K.canvasTex(64, 96, (c) => {
    c.fillStyle = '#2b2d31';
    c.fillRect(0, 0, 64, 96);
    const cols = ['#e0303a', '#f5c518', '#8a3fd0', '#3aa655', '#f07aa8', '#2a7fd4', '#f08a2c'];
    for (let r = 0; r < 6; r++) {
      for (let s = 0; s < 4; s++) {
        c.fillStyle = cols[(rnd() * cols.length) | 0];
        c.fillRect(3 + s * 15, 4 + r * 15, 13, 12);
        c.fillStyle = 'rgba(255,255,255,0.5)';
        c.fillRect(3 + s * 15, 4 + r * 15, 13, 3);
      }
    }
  });

  const kartonTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#b58a55';
    c.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 2; r++) {
      for (let s = 0; s < 2; s++) {
        const x = s * 32;
        const y = r * 32;
        c.fillStyle = r === s ? '#c09560' : '#aa7f4c';
        c.fillRect(x + 1, y + 1, 30, 30);
        c.fillStyle = '#d8c090';
        c.fillRect(x + 1, y + 13, 30, 5);
        c.fillStyle = 'rgba(60,40,20,0.55)';
        c.fillRect(x + 5, y + 22, 8, 2);
        c.fillRect(x + 5, y + 25, 12, 2);
      }
    }
  }, 2, 2);
  const folieTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#d9dde0';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#c3a070';
    for (let r = 0; r < 4; r++) for (let s = 0; s < 4; s++) c.fillRect(s * 16 + 2, r * 16 + 2, 12, 12);
    c.fillStyle = 'rgba(235,240,245,0.72)';
    c.fillRect(0, 0, 64, 64);
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineWidth = 2;
    for (let i = -64; i < 64; i += 12) {
      c.beginPath();
      c.moveTo(i, 64);
      c.lineTo(i + 64, 0);
      c.stroke();
    }
  }, 2, 2);
  const paletteTex = K.canvasTex(64, 16, (c) => {
    c.fillStyle = '#c9a26a';
    c.fillRect(0, 0, 64, 16);
    c.fillStyle = '#4a3522';
    c.fillRect(0, 5, 64, 6);
    c.fillStyle = '#b08a55';
    c.fillRect(0, 5, 8, 6);
    c.fillRect(28, 5, 8, 6);
    c.fillRect(56, 5, 8, 6);
  });
  const lagerRegalTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#34373c';
    c.fillRect(0, 0, 128, 128);
    const cols = ['#b58a55', '#c09560', '#d9dde0', '#3a7fd4'];
    for (let r = 0; r < 3; r++) {
      const y0 = r * 42;
      for (let s = 0; s < 3; s++) {
        c.fillStyle = cols[(rnd() * cols.length) | 0];
        c.fillRect(6 + s * 40, y0 + 8, 36, 28);
        c.fillStyle = 'rgba(0,0,0,0.15)';
        c.fillRect(6 + s * 40, y0 + 20, 36, 3);
      }
      c.fillStyle = '#f07a1a';
      c.fillRect(0, y0 + 36, 128, 6);
    }
    c.fillStyle = '#2f5fb3';
    c.fillRect(0, 0, 5, 128);
    c.fillRect(123, 0, 5, 128);
  }, 3, 1);
  const presseTex = K.canvasTex(64, 96, (c) => {
    c.fillStyle = '#8a9096';
    c.fillRect(0, 0, 64, 96);
    c.fillStyle = '#6f757b';
    c.fillRect(6, 10, 52, 40);
    c.fillStyle = '#2a2d31';
    c.fillRect(10, 14, 44, 32);
    for (let x = -8; x < 64; x += 12) {
      c.fillStyle = '#f4c430';
      c.beginPath();
      c.moveTo(x, 96);
      c.lineTo(x + 6, 96);
      c.lineTo(x + 14, 84);
      c.lineTo(x + 8, 84);
      c.fill();
    }
    c.fillStyle = '#1e1e22';
    c.fillRect(0, 84, 64, 1);
    c.fillStyle = '#e0433a';
    c.beginPath();
    c.arc(52, 62, 4, 0, 7);
    c.fill();
  });

  const aussenTex = K.canvasTex(128, 64, (c) => {
    if (W) return aussenWinter(c);
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#9fd0f0');
    g.addColorStop(0.55, '#d8eef8');
    g.addColorStop(0.56, '#8a9096');
    g.addColorStop(1, '#6f757b');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = '#5a9a4a';
    for (let x = 0; x < 128; x += 10) {
      c.beginPath();
      c.arc(x + 5, 35, 7, 0, 7);
      c.fill();
    }
    c.fillStyle = '#ffffff';
    for (let x = 6; x < 128; x += 24) c.fillRect(x, 52, 12, 2);
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = '#4a4e54';
    c.fillRect(0, 0, 128, 3);
    c.fillRect(0, 61, 128, 3);
    c.fillRect(0, 0, 3, 64);
    c.fillRect(125, 0, 3, 64);
    c.fillRect(63, 0, 2, 64);
  }, 1, 1);
  const aussenMat = texMat(aussenTex, { emissive: 0xffffff, emissiveMap: aussenTex, emissiveIntensity: 0.55 });
  const fensterTex = K.canvasTex(128, 64, (c) => {
    c.drawImage(aussenTex.image, 0, 0);
  }, 6, 1);
  const fensterMat = texMat(fensterTex, { emissive: 0xffffff, emissiveMap: fensterTex, emissiveIntensity: 0.55 });

  const pfandTex = K.canvasTex(64, 128, (c) => {
    c.fillStyle = '#c9ced4';
    c.fillRect(0, 0, 64, 128);
    c.fillStyle = '#2f9e8f';
    c.fillRect(0, 0, 64, 18);
    c.fillStyle = '#1e1e22';
    c.beginPath();
    c.arc(32, 56, 13, 0, 7);
    c.fill();
    c.fillStyle = '#63d0e8';
    c.fillRect(14, 80, 36, 16);
    c.fillStyle = '#48a84e';
    c.fillRect(26, 104, 12, 8);
  });
  const serviceTex = K.canvasTex(128, 96, (c) => {
    c.fillStyle = '#34373c';
    c.fillRect(0, 0, 128, 96);
    const cols = ['#e0433a', '#f4c430', '#3a7fd4', '#48a84e', '#f07aa8', '#ffffff'];
    for (let r = 0; r < 4; r++) {
      for (let s = 0; s < 10; s++) {
        c.fillStyle = cols[(rnd() * cols.length) | 0];
        c.fillRect(3 + s * 12.5, 4 + r * 23, 10, 18);
        c.fillStyle = 'rgba(0,0,0,0.2)';
        c.fillRect(3 + s * 12.5, 16 + r * 23, 10, 3);
      }
    }
  }, 2, 1);

  const plakatMalen = (c, i) => {
    c.fillStyle = ['#e0433a', '#f4c430', '#48a84e'][i];
    c.fillRect(0, 0, 96, 128);
    c.fillStyle = '#ffffff';
    c.fillRect(6, 6, 84, 116);
    if (i === 0) {
      c.fillStyle = '#e0433a';
      c.beginPath();
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const r = k % 2 ? 26 : 38;
        c.lineTo(48 + Math.cos(a) * r, 54 + Math.sin(a) * r);
      }
      c.fill();
      c.fillStyle = '#ffffff';
      c.font = 'bold 34px sans-serif';
      c.textAlign = 'center';
      c.fillText('%', 48, 66);
      c.fillStyle = '#f4c430';
      c.fillRect(16, 100, 64, 12);
    } else if (i === 1) {
      c.fillStyle = '#f4c430';
      c.beginPath();
      c.arc(48, 50, 34, 0, 7);
      c.fill();
      c.fillStyle = '#d83a2e';
      c.beginPath();
      c.arc(48, 54, 18, 0, 7);
      c.fill();
      c.fillStyle = '#3f8a22';
      c.fillRect(46, 30, 4, 10);
      c.fillStyle = '#48a84e';
      c.beginPath();
      c.ellipse(56, 34, 7, 3.5, -0.5, 0, 7);
      c.fill();
      c.fillStyle = '#e0433a';
      c.fillRect(16, 100, 64, 12);
    } else {
      c.fillStyle = '#48a84e';
      c.beginPath();
      c.ellipse(48, 52, 30, 20, -0.6, 0, 7);
      c.fill();
      c.fillStyle = '#f07a1a';
      c.beginPath();
      c.moveTo(34, 76);
      c.lineTo(70, 40);
      c.lineTo(76, 46);
      c.closePath();
      c.fill();
      c.fillStyle = '#3f8a22';
      c.fillRect(72, 34, 8, 4);
      c.fillStyle = '#48a84e';
      c.fillRect(16, 100, 64, 12);
    }
  };

  const piktoMalen = (c, art) => {
    c.fillStyle = '#2f9e8f';
    c.fillRect(0, 0, 96, 48);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3;
    c.strokeRect(3, 3, 90, 42);
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3;
    c.beginPath();
    if (art === 'flasche') {
      c.fillRect(44, 9, 8, 8);
      c.fillRect(39, 17, 18, 24);
    } else if (art === 'schale') {
      c.arc(48, 22, 16, 0, Math.PI);
      c.fill();
      c.fillRect(30, 20, 36, 3);
      c.fillRect(58, 8, 3, 14);
    } else if (art === 'tuete') {
      c.moveTo(36, 12);
      c.lineTo(60, 12);
      c.lineTo(58, 40);
      c.lineTo(38, 40);
      c.closePath();
      c.fill();
    } else if (art === 'dose') {
      c.fillRect(38, 12, 20, 28);
      c.fillStyle = '#2f9e8f';
      c.fillRect(38, 22, 20, 6);
    } else if (art === 'spray') {
      c.fillRect(40, 18, 16, 23);
      c.fillRect(44, 10, 10, 8);
      c.fillRect(54, 10, 8, 4);
    } else if (art === 'bonbon') {
      c.arc(48, 25, 9, 0, 7);
      c.fill();
      c.beginPath();
      c.moveTo(39, 25);
      c.lineTo(28, 17);
      c.lineTo(28, 33);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(57, 25);
      c.lineTo(68, 17);
      c.lineTo(68, 33);
      c.closePath();
      c.fill();
    } else if (art === 'pfote') {
      c.arc(48, 30, 8, 0, 7);
      c.fill();
      for (const [px, py] of [[37, 19], [44, 13], [52, 13], [59, 19]]) {
        c.beginPath();
        c.arc(px, py, 3.5, 0, 7);
        c.fill();
      }
    } else if (art === 'apfel') {
      c.arc(48, 27, 12, 0, 7);
      c.fill();
      c.fillRect(47, 9, 3, 7);
    } else if (art === 'wagen') {
      c.moveTo(32, 14);
      c.lineTo(66, 14);
      c.lineTo(61, 30);
      c.lineTo(36, 30);
      c.closePath();
      c.fill();
      c.fillRect(24, 10, 10, 3);
      for (const rx of [40, 58]) {
        c.beginPath();
        c.arc(rx, 37, 3.5, 0, 7);
        c.fill();
      }
    } else if (art === 'baum') {
      c.moveTo(48, 7);
      c.lineTo(61, 24);
      c.lineTo(55, 24);
      c.lineTo(66, 37);
      c.lineTo(30, 37);
      c.lineTo(41, 24);
      c.lineTo(35, 24);
      c.closePath();
      c.fill();
      c.fillRect(45, 37, 6, 5);
    } else {
      c.ellipse(48, 27, 20, 11, 0, 0, 7);
      c.fill();
      c.strokeStyle = '#2f9e8f';
      for (const px of [40, 48, 56]) {
        c.beginPath();
        c.moveTo(px - 3, 20);
        c.lineTo(px + 3, 33);
        c.stroke();
      }
    }
  };
  const SCHILDER = ['wagen', 'bonbon', 'schale', 'flasche', 'tuete', 'dose', 'spray', 'pfote', 'apfel', 'brot'].concat(W ? ['baum'] : []);
  const PLAKAT_Y = SCHILDER.length * 48;
  const SCHILD_H = PLAKAT_Y + 3 * 128;
  const schildAtlas = K.canvasTex(96, SCHILD_H, (c) => {
    SCHILDER.forEach((art, k) => {
      c.save();
      c.translate(0, k * 48);
      piktoMalen(c, art);
      c.restore();
    });
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(0, PLAKAT_Y + i * 128);
      plakatMalen(c, i);
      c.restore();
    }
  });
  schildAtlas.wrapT = THREE.ClampToEdgeWrapping;
  const schildMat = texMat(schildAtlas);
  const schild = (x, y, z, w, h, zelle, opts) => {
    const y0 = typeof zelle === 'number' ? PLAKAT_Y + zelle * 128 : SCHILDER.indexOf(zelle) * 48;
    const hoehe = typeof zelle === 'number' ? 128 : 48;
    const uv = K.plane(x, y, z, w, h, schildMat, opts).geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (y0 + hoehe - 0.5) / SCHILD_H + (uv.getY(i) * (hoehe - 1)) / SCHILD_H);
  };

  const wandMat = texMat(wandTex);
  const weiss = matFor('#f4f5f6', 0.6);
  const stahl = matFor('#9aa2ab', 0.45);
  const dunkelStahl = matFor('#4a4f57', 0.5);
  const sockelMat = matFor('#5a5f67', 0.7);
  const lippeMat = matFor('#f7f7f4', 0.6);
  const lichtMat = K.mat({ color: '#fffbe8', emissive: 0xfffbe8, emissiveIntensity: 0.9 });

  const WH2 = WH + 0.1;
  const sturz = 2.6 + (WH2 - 2.6) / 2;
  const wand = (x, y, z, w, h, d) => {
    const m = K.box(x, y, z, w, h, d, wandMat);
    const p = m.geometry.attributes.position;
    const n = m.geometry.attributes.normal;
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const wx = x + p.getX(i), wy = y + p.getY(i), wz = z + p.getZ(i);
      if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, (n.getX(i) > 0 ? -wz : wz) / 3.9, wy / WH2);
      else if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, (n.getZ(i) > 0 ? wx : -wx) / 3.9, wy / WH2);
      else uv.setXY(i, wx / 3.9, wz / 3.9);
    }
    return m;
  };
  K.box(0, -0.05, 0, 46.6, 0.1, 32.6, texMat(bodenTex));
  K.box(-18.75, 0.005, -3.5, 8.2, 0.01, 23.0, texMat(obstBodenTex));
  K.box(18.0, 0.005, -11.5, 9.7, 0.01, 8.7, texMat(betonTex));
  K.box(0, WH + 0.07, 0, 46.6, 0.1, 32.6, texMat(deckeTex, { emissive: 0xffffff, emissiveMap: deckeTex, emissiveIntensity: 0.35 }));

  wand(0, WH2 / 2, -16.15, 46.6, WH2, 0.3);
  wand(-23.15, WH2 / 2, 0, 0.3, WH2, 32.6);
  wand(23.15, WH2 / 2, 0, 0.3, WH2, 32.6);
  wand(-13.15, WH2 / 2, 16.15, 20.3, WH2, 0.3);
  wand(13.15, WH2 / 2, 16.15, 20.3, WH2, 0.3);
  wand(0, 2.8 + (WH2 - 2.8) / 2, 16.15, 6.0, WH2 - 2.8, 0.3);
  K.box(0, 1.4, 16.1, 6.0, 2.8, 0.1, aussenMat);
  for (const s of [-1, 1]) K.box(s * 2.94, 1.4, 16.05, 0.12, 2.8, 0.2, dunkelStahl);
  deko(0, 2.74, 16.03, 5.76, 0.12, 0.06, dunkelStahl);
  for (const x of [-2.85, -0.05, 0.05, 2.85]) deko(x, 1.36, 16.03, 0.06, 2.64, 0.04, dunkelStahl);
  for (const [x, y] of [[-1.45, 0.07], [1.45, 0.07], [-1.45, 2.66], [1.45, 2.66]]) deko(x, y, 16.03, 2.84, 0.06, 0.04, dunkelStahl);
  for (const x of [-0.22, 0.22]) deko(x, 1.05, 16.02, 0.03, 0.5, 0.03, stahl);
  deko(0, 0.006, 15.2, 5.6, 0.012, 1.4, matFor('#3a3d42', 0.95));
  deko(0, 3.35, 15.975, 1.3, 0.55, 0.05, matFor('#2f9e8f', 0.6));
  schild(0, 3.35, 15.945, 1.26, 0.52, 'wagen', { ry: Math.PI });
  for (const fx of [-12.5, 12.5]) {
    K.plane(fx, 1.9, 15.99, 15.0, 2.0, fensterMat, { ry: Math.PI });
    deko(fx, 0.87, 15.985, 15.2, 0.06, 0.03, dunkelStahl);
    deko(fx, 2.93, 15.985, 15.2, 0.06, 0.03, dunkelStahl);
    for (let k = 0; k <= 6; k++) deko(fx - 7.5 + k * 2.5, 1.9, 15.985, 0.06, 2.06, 0.03, dunkelStahl);
  }

  wand(13.0, WH2 / 2, -14.1, 0.3, WH2, 3.8);
  wand(13.0, WH2 / 2, -8.525, 0.3, WH2, 3.35);
  wand(13.0, sturz, -11.2, 0.3, WH2 - 2.6, 2.0);
  wand(15.75, WH2 / 2, -7.0, 5.5, WH2, 0.3);
  wand(21.75, WH2 / 2, -7.0, 2.5, WH2, 0.3);
  wand(19.5, sturz, -7.0, 2.0, WH2 - 2.6, 0.3);
  const tuerMat = matFor('#8a929b', 0.6);
  const zargeMat = matFor('#5a6068', 0.5);
  const bullauge = matFor('#bfe3f2', 0.2);
  for (const zz of [-12.17, -10.23]) K.box(13.0, 1.3, zz, 0.3, 2.6, 0.06, zargeMat).userData.kletterfrei = true;
  deko(13.0, 2.57, -11.2, 0.3, 0.06, 2.0, zargeMat);
  for (const xx of [18.53, 20.47]) K.box(xx, 1.3, -7.0, 0.06, 2.6, 0.3, zargeMat).userData.kletterfrei = true;
  deko(19.5, 2.57, -7.0, 2.0, 0.06, 0.3, zargeMat);
  const fluegel = (x, z, ry, fx, fz) => {
    const w = K.box(x, 1.2, z, 0.9, 2.4, 0.06, tuerMat, { ry });
    w.userData.kletterfrei = true;
    deko(x, 0.12, z, ry ? 0.07 : 0.9, 0.2, ry ? 0.9 : 0.07, zargeMat);
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), bullauge);
      f.position.set(x + fx * s * 0.032, 1.6, z + fz * s * 0.032);
      f.rotation.y = ry ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : (s > 0 ? 0 : Math.PI);
      K.group.add(f);
    }
  };
  fluegel(13.6, -12.18, 0, 0, 1);
  fluegel(13.6, -10.22, 0, 0, 1);
  fluegel(18.52, -7.6, Math.PI / 2, 1, 0);
  fluegel(20.48, -7.6, Math.PI / 2, 1, 0);

  const GONDEL_X = [-10.5, -6.5, -2.5, 1.5, 5.5, 9.5];
  const GANG = ['fruehstueck', 'getraenke', 'snacks', 'konserven', 'haushalt', W ? 'weihnacht' : 'suesses', 'tiere'];
  const ENDKAPPE = ['#e0433a', '#f4c430', '#3a7fd4', '#48a84e', '#f08a2c', '#8a55c8', '#f07aa8', '#2fb5a8', '#f2f2ee', '#9a6a3e', '#a8d04a', '#2e4a8a'];
  const aktionTex = K.canvasTex(128, 48, (c) => {
    if (W) return aktionWinter(c);
    c.fillStyle = '#f4c430';
    c.fillRect(0, 0, 128, 48);
    c.fillStyle = '#e0433a';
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
    c.fillStyle = '#e0433a';
    c.fillRect(54, 12, 60, 9);
    c.fillStyle = '#34373c';
    c.fillRect(54, 28, 44, 7);
    c.strokeStyle = '#34373c';
    c.lineWidth = 3;
    c.strokeRect(1.5, 1.5, 125, 45);
  });
  const aktionMat = texMat(aktionTex);
  const kernMat = matFor('#2f3237', 0.9);
  const REGALE = GONDEL_X.length * 2;
  const regalAtlas = K.canvasTex(256, 192 * REGALE, (c) => {
    GONDEL_X.forEach((gx, i) => {
      for (const s of [0, 1]) {
        c.save();
        c.translate(0, (i * 2 + s) * 192);
        regalMalen(c, ARTEN[GANG[i + s]]);
        c.restore();
      }
    });
  });
  regalAtlas.wrapT = THREE.ClampToEdgeWrapping;
  const regalMat = texMat(regalAtlas);
  const regalSeite = (x, zeile, ry) => {
    const uv = K.plane(x, 0.99, -2.0, 11.0, 1.74, regalMat, { ry }).geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.5, 1 - (zeile + 1) / REGALE + (0.5 + uv.getY(i) * 191) / (192 * REGALE));
  };
  GONDEL_X.forEach((gx, i) => {
    block(gx, 0.95, -2.0, 1.09, 1.9, 12.2);
    deko(gx, 0.99, -2.0, 0.98, 1.74, 11.0, kernMat);
    deko(gx, 0.06, -2.0, 1.03, 0.12, 11.0, sockelMat);
    deko(gx, 1.88, -2.0, 1.08, 0.04, 12.24, weiss);
    regalSeite(gx - 0.515, i * 2, -Math.PI / 2);
    regalSeite(gx + 0.515, i * 2 + 1, Math.PI / 2);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) deko(gx + s * 0.525, 0.147 + k * 0.435, -2.0, 0.03, 0.05, 11.0, lippeMat);
    }
    deko(gx, 0.93, 3.8, 1.03, 1.86, 0.6, texMat(stapelTex, { color: ENDKAPPE[i * 2] }));
    deko(gx, 0.93, -7.8, 1.03, 1.86, 0.6, texMat(stapelTex, { color: ENDKAPPE[i * 2 + 1] }));
    for (const sz of [4.08, -8.08]) {
      K.box(gx, 2.06, sz, 0.8, 0.3, 0.03, aktionMat);
      deko(gx, 1.94, sz, 0.03, 0.08, 0.03, dunkelStahl);
    }
  });

  const kuehlMat = texMat(kuehlTex, { emissive: 0xffffff, emissiveMap: kuehlTex, emissiveIntensity: 0.18 });
  block(-5.075, 1.2, -15.55, 36.05, 2.4, 1.1);
  block(-5.075, 2.5, -15.5, 36.05, 0.2, 1.2);
  deko(-5.05, 1.2, -15.5, 36.0, 2.4, 1.0, weiss);
  K.plane(-5.0, 1.12, -14.99, 35.7, 2.0, kuehlMat);
  deko(-5.05, 2.5, -15.45, 36.0, 0.2, 1.1, matFor('#2f9e8f', 0.6));

  const truheMat = texMat(truheTex);
  const eisMat = texMat(eisTex);
  for (const fx of [-8.5, -0.5, 7.5]) {
    K.box(fx, 0.45, -11.6, 3.4, 0.9, 1.1, truheMat);
    K.plane(fx, 0.905, -11.6, 3.3, 1.0, eisMat, { rx: -Math.PI / 2 });
  }

  const huegel = (x, y, z, laenge, breite, hoehe, neigung, mat) => {
    const g = new THREE.CylinderGeometry(breite / 2, breite / 2, laenge, 14, 1, true, 0, Math.PI);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * breite * 1.35) / 0.42, (uv.getY(i) * laenge) / 0.42);
    g.rotateX(Math.PI / 2);
    g.rotateZ(Math.PI / 2);
    g.scale(1, hoehe / (breite / 2), 1);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    m.rotation.z = neigung;
    K.group.add(m);
    return m;
  };
  const kistenBrett = matFor('#8a5a2e', 0.8);
  const schraegKiste = (x0, x1, yVorn, yHinten, z, laenge, mat) => {
    const breite = Math.abs(x1 - x0);
    const neigung = Math.atan2(yHinten - yVorn, breite) * Math.sign(x0 - x1);
    const mx = (x0 + x1) / 2;
    const my = (yVorn + yHinten) / 2;
    deko(mx, my - 0.02, z, Math.hypot(breite, yHinten - yVorn), 0.04, laenge, kistenBrett, 0).rotation.z = neigung;
    huegel(mx, my, z, laenge - 0.06, breite * 0.92, 0.1, neigung, mat);
    deko(x1, yVorn + 0.03, z, 0.03, 0.14, laenge, kistenBrett);
    for (const s of [-1, 1]) {
      const b = deko(mx, my + 0.04, z + (s * laenge) / 2, Math.hypot(breite, yHinten - yVorn), 0.16, 0.03, kistenBrett);
      b.rotation.z = neigung;
    }
  };

  const bretterTex = K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#3f6b35';
    c.fillRect(0, 0, 64, 64);
    for (let x = 0; x < 64; x += 16) {
      c.fillStyle = (x / 16) % 2 ? '#467a3b' : '#3b6532';
      c.fillRect(x + 1, 0, 14, 64);
      c.fillStyle = 'rgba(0,0,0,0.28)';
      c.fillRect(x, 0, 1, 64);
      c.fillStyle = 'rgba(255,255,255,0.07)';
      for (let i = 0; i < 4; i++) c.fillRect(x + 3 + rnd() * 9, rnd() * 60, 1, 4);
    }
  }, 30, 1);
  const obstWand = texMat(bretterTex);
  K.box(-22.94, 1.375, -3.0, 0.32, 2.75, 18.1, obstWand);
  deko(-22.915, 2.76, -3.0, 0.27, 0.02, 18.0, kistenBrett);
  deko(-22.075, 0.3, -3.0, 0.45, 0.6, 18.0, kisteMat);
  deko(-22.54, 0.52, -3.0, 0.48, 1.04, 18.0, kisteMat);
  keil(-21.85, 0.67, -22.3, 0.92, -3.0, 18.0);
  keil(-22.3, 1.11, -22.78, 1.37, -3.0, 18.0);
  for (const zEnde of [-12.0, 6.0]) deko(-22.35, 0.65, zEnde + (zEnde < 0 ? 0.015 : -0.015), 1.0, 1.3, 0.03, kistenBrett);
  for (let s = 0; s < 12; s++) {
    const z = -11.25 + s * 1.5;
    schraegKiste(-22.3, -21.85, 0.6, 0.85, z, 1.5, haufenMat[(s * 5) % 9]);
    schraegKiste(-22.78, -22.3, 1.04, 1.3, z, 1.5, haufenMat[(s * 5 + 3) % 9]);
  }
  const markisenTex = K.canvasTex(32, 64, (c) => {
    for (let y = 0; y < 64; y += 8) {
      c.fillStyle = (y / 8) % 2 === 0 ? '#3f8a3a' : '#f4f1e6';
      c.fillRect(0, y, 32, 8);
    }
  }, 1, 9);
  const volantTex = K.canvasTex(64, 32, (c) => {
    c.clearRect(0, 0, 64, 32);
    for (let x = 0; x < 64; x += 8) {
      c.fillStyle = (x / 8) % 2 === 0 ? '#3f8a3a' : '#f4f1e6';
      c.fillRect(x, 0, 8, 24);
      c.beginPath();
      c.arc(x + 4, 24, 4, 0, Math.PI);
      c.fill();
    }
  }, 9, 1);
  deko(-22.165, 2.575, -3.0, 1.3, 0.03, 18.2, texMat(markisenTex)).rotation.z = -0.277;
  deko(-21.55, 2.32, -3.0, 0.03, 0.16, 18.2, texMat(volantTex, { transparent: true, alphaTest: 0.5 }));
  const tafelMat = matFor('#1f2a24', 0.9);
  for (let s = 0; s < 6; s++) {
    const z = -10.5 + s * 3;
    deko(-21.83, 0.7, z, 0.02, 0.14, 0.22, tafelMat);
    deko(-21.82, 0.7, z, 0.005, 0.02, 0.12, lippeMat);
  }

  for (const [tz, i] of [[-8.5, 0], [-3.0, 4], [2.5, 8]]) {
    keil(-18.8, 0.69, -18.0, 0.95, tz, 3.0);
    keil(-17.2, 0.69, -18.0, 0.95, tz, 3.0);
    deko(-18.0, 0.31, tz, 1.6, 0.62, 3.0, kisteMat);
    for (const [zOff, k] of [[-0.75, 0], [0.75, 2]]) {
      schraegKiste(-18.0, -18.8, 0.62, 0.88, tz + zOff, 1.5, haufenMat[(i + k) % 9]);
      schraegKiste(-18.0, -17.2, 0.62, 0.88, tz + zOff, 1.5, haufenMat[(i + k + 1) % 9]);
    }
    deko(-18.0, 0.92, tz, 0.04, 0.12, 3.0, kistenBrett);
    for (const s of [-1, 1]) deko(-18.0, 0.77, tz + s * 1.515, 1.6, 0.3, 0.03, kistenBrett);
  }

  const meloneTex = K.canvasTex(64, 32, (c) => {
    c.fillStyle = '#2f6a2a';
    c.fillRect(0, 0, 64, 32);
    c.fillStyle = '#8fce5a';
    for (let x = 2; x < 64; x += 8) c.fillRect(x, 0, 3, 32);
    c.fillStyle = 'rgba(0,0,0,0.15)';
    c.fillRect(0, 28, 64, 4);
  });
  K.cyl(-15.6, 0.3, 6.0, 0.6, 0.6, 0.6, kisteMat, { solid: true, seg: 16 });
  K.cyl(-15.6, 0.62, 6.0, 0.6, 0.6, 0.04, kistenBrett, { seg: 16 });
  for (const [r, h] of [[0.6, 0.85], [0.33, 1.05]]) K.cyl(-15.6, h / 2, 6.0, r, r, h, unsichtbar, { solid: true, seg: 16 }).visible = false;
  const melonen = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 12, 8), texMat(meloneTex, { roughness: 0.5 }), 11);
  const mm = new THREE.Matrix4();
  const mq = new THREE.Quaternion();
  const me = new THREE.Euler();
  const nullDreh = new THREE.Quaternion();
  const kopfDreh = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0));
  const eins = new THREE.Vector3(1, 1, 1);
  const farbe = new THREE.Color();
  const mpos = [];
  for (let k = 0; k < 7; k++) mpos.push(k === 0 ? [0, 0.73, 0] : [Math.cos((k / 6) * Math.PI * 2) * 0.36, 0.73, Math.sin((k / 6) * Math.PI * 2) * 0.36]);
  for (let k = 0; k < 4; k++) mpos.push([Math.cos((k / 4) * Math.PI * 2 + 0.4) * 0.18, 0.95, Math.sin((k / 4) * Math.PI * 2 + 0.4) * 0.18]);
  mpos.forEach(([px, py, pz], k) => {
    me.set(0.3 + k * 0.7, k * 1.3, 0.2 * k);
    mq.setFromEuler(me);
    mm.compose(new THREE.Vector3(-15.6 + px, py, 6.0 + pz), mq, new THREE.Vector3(1, 0.92, 1));
    melonen.setMatrixAt(k, mm);
  });
  K.group.add(melonen);

  block(22.525, 1.0, -0.975, 1.15, 2.0, 11.95);
  deko(22.5, 1.0, -0.925, 1.1, 2.0, 11.85, matFor('#6b4226'));
  K.plane(21.945, 0.98, -0.925, 11.85, 1.9, texMat(brotTex), { ry: -Math.PI / 2 });
  const flechtTex = K.canvasTex(64, 32, (c) => {
    c.fillStyle = '#c0915a';
    c.fillRect(0, 0, 64, 32);
    c.strokeStyle = '#8a5a2e';
    c.lineWidth = 2;
    for (let y = 0; y < 32; y += 6) {
      for (let x = 0; x < 64; x += 8) {
        c.beginPath();
        c.moveTo(x, y + ((x / 8) % 2 ? 3 : 0));
        c.lineTo(x + 8, y + ((x / 8) % 2 ? 0 : 3));
        c.stroke();
      }
    }
  }, 4, 1);
  const flechtMat = texMat(flechtTex);
  const BROT = ['#c68a4a', '#a8672e', '#e2b36a', '#8a5328', '#d9a35a'];
  const laibe = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), matFor('#ffffff', 0.75), 48);
  let nl = 0;
  for (const tz of [-3.5, 1.5]) {
    block(18.0, 0.45, tz, 1.3, 0.9, 2.2);
    deko(18.0, 0.3, tz, 1.3, 0.6, 2.2, kisteMat);
    for (const [kxo, kzo] of [[-0.32, -0.54], [0.32, -0.54], [-0.32, 0.54], [0.32, 0.54]]) {
      deko(18.0 + kxo, 0.68, tz + kzo, 0.6, 0.16, 1.0, flechtMat);
      for (let j = 0; j < 6; j++) {
        const rund = (j + nl) % 3 === 0;
        mq.setFromEuler(me.set(0, (j % 2) * 0.3 - 0.15, 0));
        mm.compose(
          new THREE.Vector3(18.0 + kxo + ((j % 2) - 0.5) * 0.26, 0.79, tz + kzo + ((j >> 1) - 1) * 0.3),
          mq,
          rund ? new THREE.Vector3(0.1, 0.07, 0.1) : new THREE.Vector3(0.12, 0.06, 0.07),
        );
        laibe.setMatrixAt(nl, mm);
        laibe.setColorAt(nl, farbe.set(BROT[(nl * 3) % 5]));
        nl++;
      }
    }
  }
  K.group.add(laibe);
  block(18.0, 0.625, 6.0, 2.4, 1.25, 1.0);
  deko(18.0, 0.4, 6.0, 2.4, 0.8, 1.0, weiss);
  deko(18.0, 0.815, 6.0, 2.36, 0.03, 0.96, matFor('#e6eef2', 0.3));
  deko(18.0, 1.03, 6.0, 2.38, 0.42, 0.98, K.mat({ color: '#cfe8f2', transparent: true, opacity: 0.22, roughness: 0.1 }));
  deko(18.0, 1.26, 6.0, 2.4, 0.03, 1.0, stahl);
  const KUCHEN = ['#f2a0b8', '#faf3e8', '#5a3320', '#f2d06a', '#e05a5a', '#9ad07a'];
  const kuchen = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.15, 0.13, 16), matFor('#ffffff', 0.6), 6);
  const kirschen = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), matFor('#d8202a', 0.4), 6);
  for (let k = 0; k < 6; k++) {
    const p = new THREE.Vector3(17.05 + k * 0.38, 0.9, 6.0 + (k % 2 ? 0.18 : -0.18));
    mm.compose(p, nullDreh, eins);
    kuchen.setMatrixAt(k, mm);
    kuchen.setColorAt(k, farbe.set(KUCHEN[k]));
    mm.compose(p.setY(0.995), nullDreh, eins);
    kirschen.setMatrixAt(k, mm);
  }
  K.group.add(kuchen, kirschen);

  const kassenKorpus = matFor('#d6d9de', 0.6);
  const bandMat = texMat(bandTex);
  const kasseMat = texMat(kasseTex);
  const suessMat = texMat(suessTex);
  const hockerMat = matFor('#2f5fb3', 0.6);
  const lampeMat = K.mat({ color: '#6fe08a', emissive: 0x3fd06a, emissiveIntensity: 0.8 });
  const tuerkis = matFor('#2f9e8f', 0.6);
  for (const kx of [-11, -6.5, -2, 2.5, 7]) {
    K.box(kx, 0.45, 10.6, 0.9, 0.9, 2.8, kassenKorpus);
    K.plane(kx, 0.905, 9.95, 0.5, 1.5, bandMat, { rx: -Math.PI / 2 });
    K.box(kx + 0.12, 1.07, 11.35, 0.45, 0.34, 0.4, kasseMat);
    deko(kx, 0.04, 10.6, 0.92, 0.08, 2.82, sockelMat);
    deko(kx - 0.455, 0.72, 10.6, 0.012, 0.1, 2.8, tuerkis);
    deko(kx + 0.455, 0.72, 10.6, 0.012, 0.1, 2.8, tuerkis);
    for (const s of [-1, 1]) deko(kx + s * 0.27, 0.92, 9.95, 0.03, 0.03, 1.5, stahl);
    deko(kx, 0.93, 10.35, 0.36, 0.04, 0.05, dunkelStahl);
    K.cyl(kx, 0.905, 10.72, 0.028, 0.028, 0.5, stahl).rotation.z = Math.PI / 2;
    deko(kx - 0.36, 1.0, 11.05, 0.1, 0.13, 0.07, kasseMat);
    K.box(kx - 0.72, 0.65, 9.6, 0.5, 1.3, 0.8, suessMat);
    for (const [px, pz] of [[-0.24, -0.39], [0.24, -0.39], [-0.24, 0.39], [0.24, 0.39]]) deko(kx - 0.72 + px, 0.7, 9.6 + pz, 0.03, 1.4, 0.03, dunkelStahl);
    deko(kx - 0.72, 1.42, 9.6, 0.04, 0.24, 0.8, tuerkis);
    schild(kx - 0.745, 1.42, 9.6, 0.76, 0.22, 'bonbon', { ry: -Math.PI / 2 });
    schild(kx - 0.695, 1.42, 9.6, 0.76, 0.22, 'bonbon', { ry: Math.PI / 2 });
    K.cyl(kx + 1.0, 0.3, 11.0, 0.2, 0.22, 0.6, hockerMat, { solid: true });
    K.cyl(kx - 0.35, 1.1, 12.02, 0.035, 0.035, 2.2, stahl, { solid: true }).userData.kletterfrei = true;
    const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), lampeMat);
    lampe.position.set(kx - 0.35, 2.3, 12.02);
    K.group.add(lampe);
  }

  const promoKiste = texMat(stapelTex, { color: W ? '#c4232b' : '#6ab8e8' });
  deko(-8.5, 0.075, 6.6, 1.2, 0.15, 1.0, texMat(paletteTex));
  deko(-8.5, 0.7, 6.6, 1.1, 1.1, 0.95, promoKiste);
  block(-8.5, 0.625, 6.6, 1.2, 1.25, 1.0);
  const kugelTex = K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#f4f1e6';
    c.fillRect(0, 0, 128, 128);
    const cols = ['#e0433a', '#f4c430', '#3a7fd4', '#48a84e', '#f07aa8', '#8a55c8', '#f08a2c'];
    const liste = [];
    for (let i = 0; i < 70; i++) liste.push([rnd() * 128, rnd() * 128, cols[(rnd() * cols.length) | 0]]);
    for (const [x, y, col] of liste) {
      for (const dx of [-128, 0, 128]) {
        for (const dy of [-128, 0, 128]) {
          c.fillStyle = col;
          c.beginPath();
          c.arc(x + dx, y + dy, 8, 0, 7);
          c.fill();
          c.fillStyle = 'rgba(255,255,255,0.55)';
          c.beginPath();
          c.arc(x + dx - 3, y + dy - 3, 2.4, 0, 7);
          c.fill();
        }
      }
    }
  }, 2, 2);
  const kugelMat = texMat(kugelTex, { roughness: 0.4 });
  K.box(12.0, 0.35, 6.6, 1.4, 0.7, 0.9, texMat(suessTex));
  deko(12.0, 0.72, 6.6, 1.44, 0.04, 0.94, stahl);

  const wagenMat = matFor('#d8453a', 0.55);
  const wagenGitter = K.canvasTex(32, 32, (c) => {
    c.fillStyle = '#d8453a';
    c.fillRect(0, 0, 32, 32);
    c.fillStyle = '#b8352c';
    for (let i = 0; i < 32; i += 6) {
      c.fillRect(i, 0, 2, 32);
      c.fillRect(0, i, 32, 2);
    }
  }, 3, 2);
  const gitterMat = texMat(wagenGitter);
  const wagen = (x, z, ry) => {
    const s = Math.sin(ry);
    const co = Math.cos(ry);
    const teil = (dx, y, dz, w, h, d, mat) => deko(x + dx * co + dz * s, y, z - dx * s + dz * co, w, h, d, mat, ry);
    block(x, 0.5, z, 0.62, 1.0, 1.0, ry);
    teil(0, 0.78, 0.05, 0.6, 0.42, 0.9, gitterMat);
    teil(0, 1.02, -0.47, 0.64, 0.04, 0.04, dunkelStahl);
    teil(0, 0.16, 0, 0.5, 0.04, 0.8, stahl);
    for (const [dx, dz] of [[-0.25, -0.38], [0.25, -0.38], [-0.25, 0.38], [0.25, 0.38]]) teil(dx, 0.37, dz, 0.03, 0.4, 0.03, dunkelStahl);
    for (const [dx, dz] of [[-0.22, -0.35], [0.22, -0.35], [-0.22, 0.35], [0.22, 0.35]]) teil(dx, 0.06, dz, 0.05, 0.12, 0.12, dunkelStahl);
  };
  wagen(-4.5, 0.5, 0.2);
  wagen(7.6, -5.2, -0.35);
  wagen(-15.8, -6.2, 1.2);
  const griffMat = matFor('#d8453a', 0.5);
  block(-18.5, 0.49, 15.33, 4.0, 0.98, 1.54);
  for (const rz of [14.87, 15.49]) {
    deko(-18.5, 0.76, rz, 4.0, 0.42, 0.56, gitterMat);
    deko(-18.5, 0.16, rz, 4.0, 0.04, 0.44, stahl);
    for (let k = 0; k < 12; k++) {
      const kx = -20.35 + k * 0.33;
      for (const s of [-1, 1]) {
        deko(kx, 0.355, rz + s * 0.2, 0.03, 0.39, 0.03, dunkelStahl);
        deko(kx, 0.06, rz + s * 0.2, 0.1, 0.12, 0.05, dunkelStahl);
      }
      deko(kx - 0.14, 1.02, rz, 0.04, 0.04, 0.62, dunkelStahl);
      deko(kx - 0.14, 1.02, rz, 0.05, 0.05, 0.3, griffMat);
    }
  }

  const stufen = [[14.9, 0.3, 0.95], [15.3, 0.6, 1.25], [15.7, 0.9, 1.55]];
  for (const [sz, sh, kh] of stufen) {
    deko(14.0, sh / 2, sz, 2.2, sh, 0.4, kisteMat);
    block(14.0, kh / 2, sz, 2.2, kh, 0.4);
  }
  deko(14.0, 0.45, 15.975, 2.2, 0.9, 0.15, kisteMat);
  block(14.0, 0.775, 16.0, 2.3, 1.55, 0.2);
  const eimer = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 12), matFor('#ffffff', 0.5), 18);
  const buesche = new THREE.InstancedMesh(new THREE.ConeGeometry(0.15, 0.28, 8), matFor('#3f8a3a', 0.8), 18);
  const blueten = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), matFor('#ffffff', 0.7), 90);
  const EIMER_FARBEN = ['#9aa2ab', '#2f6a3a', '#3a7fd4'];
  const BLUETEN = ['#f07aa8', '#f4c430', '#e0433a', '#ffffff', '#8a55c8', '#f08a2c'];
  let nb = 0;
  stufen.forEach(([sz, sh], r) => {
    for (let k = 0; k < 6; k++) {
      const x = 13.08 + k * 0.37;
      const n = r * 6 + k;
      mm.compose(new THREE.Vector3(x, sh + 0.15, sz), nullDreh, eins);
      eimer.setMatrixAt(n, mm);
      eimer.setColorAt(n, farbe.set(EIMER_FARBEN[(k + r) % 3]));
      mm.compose(new THREE.Vector3(x, sh + 0.4, sz), kopfDreh, eins);
      buesche.setMatrixAt(n, mm);
      farbe.set(BLUETEN[(k * 2 + r) % 6]);
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * Math.PI * 2 + k;
        const s = 0.055 + (j % 2) * 0.015;
        const p = j === 4 ? new THREE.Vector3(x, sh + 0.6, sz) : new THREE.Vector3(x + Math.cos(a) * 0.09, sh + 0.53, sz + Math.sin(a) * 0.09);
        mm.compose(p, nullDreh, new THREE.Vector3(s, s, s));
        blueten.setMatrixAt(nb, mm);
        blueten.setColorAt(nb, farbe);
        nb++;
      }
    }
  });
  K.group.add(eimer, buesche, blueten);

  const holzMat = matFor('#8a5a2e', 0.8);
  const rotMat = matFor('#d8342a', 0.4);
  for (const gxm of [-8.4, -7.8, -7.2]) {
    K.cyl(gxm, 0.02, 15.55, 0.2, 0.22, 0.04, dunkelStahl);
    K.cyl(gxm, 0.42, 15.55, 0.07, 0.09, 0.76, rotMat);
    K.cyl(gxm, 0.9, 15.55, 0.13, 0.11, 0.2, rotMat);
    const globus = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), kugelMat);
    globus.position.set(gxm, 1.2, 15.55);
    K.group.add(globus);
    K.cyl(gxm, 1.43, 15.55, 0.08, 0.1, 0.06, rotMat);
  }
  block(-7.8, 0.73, 15.715, 1.64, 1.46, 0.77);
  deko(8.5, 0.43, 15.75, 1.8, 0.05, 0.42, holzMat);
  deko(8.5, 0.72, 15.94, 1.8, 0.3, 0.04, holzMat);
  for (const s of [-1, 1]) deko(8.5 + s * 0.8, 0.205, 15.75, 0.05, 0.41, 0.4, dunkelStahl);
  block(8.5, 0.225, 15.82, 1.8, 0.45, 0.56);

  deko(-22.6, 0.95, 10.8, 0.9, 1.9, 1.1, matFor('#c9ced4', 0.5));
  block(-22.625, 0.95, 10.8, 0.95, 1.9, 1.1);
  K.plane(-22.14, 0.95, 10.8, 1.1, 1.9, texMat(pfandTex), { ry: Math.PI / 2 });

  K.box(19.4, 0.525, 11.8, 0.8, 1.05, 3.6, matFor('#2f9e8f', 0.6));
  K.box(19.4, 1.07, 11.8, 0.8, 0.04, 3.6, matFor('#f4f5f6', 0.4));
  K.box(19.5, 1.25, 11.0, 0.4, 0.32, 0.36, kasseMat);
  deko(22.8, 1.1, 12.0, 0.5, 2.2, 4.0, matFor('#34373c'));
  block(22.825, 1.1, 12.0, 0.55, 2.2, 4.0);
  K.plane(22.545, 1.1, 12.0, 4.0, 2.2, texMat(serviceTex), { ry: -Math.PI / 2 });

  block(18.0, 1.6, -15.475, 8.6, 3.2, 1.25);
  deko(18.0, 1.6, -15.45, 8.6, 3.2, 1.2, matFor('#34373c'));
  K.plane(18.0, 1.6, -14.845, 8.6, 3.2, texMat(lagerRegalTex));
  K.plane(18.0, 0.012, -14.2, 8.6, 0.08, matFor('#f4c430'), { rx: -Math.PI / 2 });
  const palMat = texMat(paletteTex);
  const kartonMat = texMat(kartonTex);
  const folieMat = texMat(folieTex);
  for (const [px, pz, ph, mat] of [[15.5, -12.5, 1.5, kartonMat], [17.3, -12.5, 1.1, kartonMat], [15.2, -9.0, 1.7, folieMat]]) {
    deko(px, 0.075, pz, 1.2, 0.15, 1.0, palMat);
    deko(px, 0.15 + (ph - 0.15) / 2, pz, 1.14, ph - 0.15, 0.96, mat);
    block(px, ph / 2, pz, 1.2, ph, 1.0);
  }
  for (let k = 0; k < 4; k++) deko(21.8, 0.075 + k * 0.15, -9.3, 1.2, 0.15, 0.8, palMat);
  block(21.8, 0.3, -9.3, 1.2, 0.6, 0.8);
  deko(22.25, 1.2, -12.3, 1.6, 2.4, 1.2, texMat(presseTex));
  block(22.275, 1.2, -12.3, 1.65, 2.4, 1.2);
  K.box(19.6, 0.6, -13.6, 0.6, 1.2, 0.4, matFor('#3a7fd4', 0.6));
  K.box(19.2, 0.25, -9.6, 0.5, 0.5, 0.45, matFor('#f4c430', 0.55));
  deko(19.2, 0.05, -10.25, 0.5, 0.06, 0.9, dunkelStahl);
  K.cyl(19.2, 0.85, -9.4, 0.025, 0.025, 1.1, dunkelStahl);
  K.box(22.1, 0.5, -7.52, 0.55, 1.0, 0.9, matFor('#2f5fb3', 0.6));
  K.cyl(22.1, 1.1, -7.72, 0.2, 0.18, 0.25, matFor('#f4c430', 0.5), { solid: true });

  const gaenge = [[-12.8, 'schale'], [-8.5, 'flasche'], [-4.5, 'tuete'], [-0.5, 'dose'], [3.5, 'spray'], [7.5, W ? 'baum' : 'bonbon'], [12.0, 'pfote']];
  const schildTafel = matFor('#2f9e8f', 0.6);
  for (const [ax, art] of gaenge) {
    deko(ax, 3.3, -2.0, 1.3, 0.55, 0.05, schildTafel);
    schild(ax, 3.3, -1.97, 1.26, 0.52, art);
    schild(ax, 3.3, -2.03, 1.26, 0.52, art, { ry: Math.PI });
    for (const dx of [-0.5, 0.5]) K.cyl(ax + dx, 4.3, -2.0, 0.01, 0.01, 1.45, dunkelStahl);
  }
  for (const [sx, sz, art] of [[-18.3, -3.0, 'apfel'], [18.0, -0.5, 'brot']]) {
    deko(sx, 3.3, sz, 0.05, 0.55, 1.3, schildTafel);
    schild(sx + 0.03, 3.3, sz, 1.26, 0.52, art, { ry: Math.PI / 2 });
    schild(sx - 0.03, 3.3, sz, 1.26, 0.52, art, { ry: -Math.PI / 2 });
    for (const dz of [-0.5, 0.5]) K.cyl(sx, 4.3, sz + dz, 0.01, 0.01, 1.45, dunkelStahl);
  }

  schild(-22.99, 3.55, -8.0, 0.9, 1.2, 0, { ry: Math.PI / 2 });
  schild(-22.99, 3.55, 2.0, 0.9, 1.2, 1, { ry: Math.PI / 2 });
  schild(22.99, 3.55, 1.5, 0.9, 1.2, 2, { ry: -Math.PI / 2 });
  schild(-6.0, 3.55, 15.99, 0.9, 1.2, 0, { ry: Math.PI });

  const lichtFelder = [];
  for (const ax of [-12.8, -8.5, -4.5, -0.5, 3.5, 7.5, 12.0]) lichtFelder.push([ax, -2.0, 0.45, 10.5]);
  for (const lz of [-11.6, 6.8, 10.6, 14.0]) lichtFelder.push([-3.0, lz, 30.0, 0.45]);
  for (const [lx, lz, ll] of [[-18.5, -3.0, 18], [18.0, 0.0, 12], [18.0, -11.5, 7]]) lichtFelder.push([lx, lz, 0.45, ll]);
  const lp = [];
  const ln = [];
  const lu = [];
  const li = [];
  lichtFelder.forEach(([cx, cz, w, d], k) => {
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      lp.push(cx + (sx * w) / 2, 0, cz + (sz * d) / 2);
      ln.push(0, -1, 0);
      lu.push(sx > 0 ? 1 : 0, sz > 0 ? 1 : 0);
    }
    li.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  });
  const lichtGeo = new THREE.BufferGeometry();
  lichtGeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  lichtGeo.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3));
  lichtGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lu, 2));
  lichtGeo.setIndex(li);
  lichtMat.side = THREE.DoubleSide;
  const lichter = new THREE.Mesh(lichtGeo, lichtMat);
  lichter.position.y = WH + 0.01;
  K.group.add(lichter);

  const HIDE = [];
  GONDEL_X.forEach((gx, i) => {
    HIDE.push({ x: gx, z: 4.35, ry: 0, colors: [ENDKAPPE[i * 2]], q: 0.72 });
    HIDE.push({ x: gx, z: -8.35, ry: Math.PI, colors: [ENDKAPPE[i * 2 + 1]], q: 0.72 });
  });
  for (const fx of [-19, -13, -5, 3, 10]) HIDE.push({ x: fx, z: -14.75, ry: 0, colors: ['#e6f3f8', '#f7f7f2'], q: 0.7 });
  for (const fz of [-10, -5, 0, 4.5]) HIDE.push({ x: -21.6, z: fz, ry: Math.PI / 2, colors: ['#b8864f', '#5fae3a'], q: 0.76 });
  for (const bz of [-4.5, -0.5, 3.5]) HIDE.push({ x: 21.7, z: bz, ry: -Math.PI / 2, colors: ['#c68a4a', '#efe2c6'], q: 0.76 });
  HIDE.push(
    { x: 15.5, z: -14.6, ry: 0, colors: ['#b58a55', '#f07a1a'], q: 0.75 },
    { x: 18.5, z: -14.6, ry: 0, colors: ['#d9dde0', '#f07a1a'], q: 0.75 },
    { x: 21.3, z: -14.6, ry: 0, colors: ['#b58a55', '#34373c'], q: 0.72 },
    { x: 16.35, z: -12.5, ry: Math.PI / 2, colors: ['#b58a55'], q: 0.78 },
    { x: 15.5, z: -11.75, ry: 0, colors: ['#c09560'], q: 0.76 },
    { x: 15.2, z: -8.25, ry: 0, colors: ['#d9dde0'], q: 0.74 },
    { x: 21.2, z: -12.3, ry: -Math.PI / 2, colors: ['#8a9096', '#f4c430'], q: 0.72 },
    { x: 17.5, z: -13.9, ry: 0, floor: 1, colors: ['#9a9ea3'], q: 0.7 },
    { x: 20.4, z: -10.4, ry: Math.PI / 2, floor: 1, colors: ['#9a9ea3'], q: 0.66 },
    { x: -19.25, z: -8.5, ry: 0, floor: 1, colors: ['#c98a5e'], q: 0.68 },
    { x: -16.75, z: -3.0, ry: Math.PI, floor: 1, colors: ['#c98a5e'], q: 0.66 },
    { x: -19.25, z: 2.5, ry: 0, floor: 1, colors: ['#c98a5e'], q: 0.66 },
    { x: -10.3, z: 9.8, ry: Math.PI, floor: 1, colors: ['#ecebe6'], q: 0.62 },
    { x: -1.3, z: 9.8, ry: Math.PI, floor: 1, colors: ['#ecebe6'], q: 0.62 },
    { x: 7.7, z: 9.8, ry: Math.PI, floor: 1, colors: ['#ecebe6'], q: 0.62 },
    { x: -18.5, z: 14.31, ry: Math.PI, colors: ['#d8453a'], q: 0.7 },
    { x: 14.0, z: 14.45, ry: Math.PI, colors: ['#f07aa8', '#2f5a2a'], q: 0.74 },
    { x: 22.3, z: 12.0, ry: -Math.PI / 2, colors: ['#e0433a', '#f4c430'], q: 0.8 },
    { x: -21.9, z: 10.8, ry: Math.PI / 2, colors: ['#c9ced4', '#1e1e22'], q: 0.7 },
    { x: -9.0, z: 15.75, ry: Math.PI, cy: 0.9, colors: ['#f3efe4', '#9fd0f0'], q: 0.74 },
    { x: -22.75, z: 8.5, ry: Math.PI / 2, cy: 1.0, colors: ['#f3efe4', '#2f9e8f'], q: 0.72 },
    { x: 22.75, z: 7.6, ry: -Math.PI / 2, cy: 1.0, colors: ['#f3efe4', '#2f9e8f'], q: 0.72 },
    { x: 18.0, z: 6.75, ry: 0, colors: ['#f4f5f6', '#f2a0b8'], q: 0.7 },
  );
  const winterS = W ? supermarktWinter(K, { kassen: [-11, -6.5, -2, 2.5, 7] }) : null;
  if (winterS) HIDE.push(...winterS.verstecke);

  const level = K.finish({
    name: 'SUPERMARKET',
    farbenBuendeln: true,
    bg: 0xbfe0f2,
    roofY: WH + 0.1,
    thumb: { pos: [5.5, 4.3, 14.6], look: [-5, 0.3, -5] },
    colors: ['#ecebe6', '#2f9e8f', '#e0433a', '#f4c430', '#3a7fd4', '#48a84e', '#9a6a3e'],
    playArea: { x0: -22.8, x1: 22.8, z0: -15.8, z1: 15.8 },
    spawnPoints: [
      [-8.5, -6, 0], [-8.5, 2, 0], [-4.5, -4, 0], [-0.5, 0, 0], [3.5, -6, 0], [3.5, 2, 0], [7.5, -2, 0],
      [-12.8, -5, 0], [-12.8, 1, 0], [12.2, -4, 0], [12.2, 2, 0],
      [-20.0, -5.8, 0], [-20.2, 0, 0], [-15.5, -11, 0],
      [-12, -13.5, 0], [-4.5, -9.8, 0], [3.5, -13.5, 0], [11, -9.8, 0],
      [-2, 7.0, 0], [8, 7.0, 0], [16, -1, 0], [20.3, -5.5, 0], [16.5, -10.5, 0], [20.4, -11.0, 0],
    ],
    patrol: [
      [-12.8, -10], [-12.8, -5], [-12.8, 0], [-12.8, 5],
      [-8.5, -6], [-8.5, -2], [-8.5, 2],
      [-4.5, -6], [-4.5, -2], [-4.5, 2],
      [-0.5, -6], [-0.5, -2], [-0.5, 2],
      [3.5, -6], [3.5, -2], [3.5, 2],
      [7.5, -6], [7.5, -2], [7.5, 2],
      [12.2, -9.5], [12.2, -5], [12.2, 0], [12.2, 5],
      [-20, -13.5], [-12, -13.5], [-4.5, -13.5], [3.5, -13.5], [11.5, -13.5],
      [-8.5, -9.6], [-0.5, -9.6], [7.5, -9.6],
      [-20, 6.8], [-12.8, 6.8], [-4.5, 6.8], [0.5, 6.8], [7.5, 6.8], [16, 7.6],
      [-13.5, 10.6], [-9, 10.6], [-4.5, 10.6], [0, 10.6], [4.5, 10.6], [9.5, 10.6],
      W ? [-10.0, 14.6] : [-12, 14.2], [-4, 14.2], [4, 14.2], [12, 14.2],
      [-20, -5.8], [-20.2, 0], [-20, 5.5], [-15.5, -12], [-15.5, 7.8],
      [16, -5], [16, 3.5], [20.3, -1.2], [20.3, 4.2], [21.2, 11.8], [17.8, 9.4],
      [12.2, -11.2], [14.6, -11.2], [17.5, -10.6], [20.3, -10.6], [19.5, -8.2], [19.5, -6.0],
    ],
    seekerSpawn: [0, 14.2, 0],
    hideSpots: HIDE,
  });
  level.kletterStopp = [[-22.7, -22.3, 2.59], [-22.3, -21.9, 2.48], [-21.9, -21.5, 2.22]].map(
    ([x0, x1, y0]) => new THREE.Box3(new THREE.Vector3(x0, y0, -12.1), new THREE.Vector3(x1, 2.8, 6.1)),
  );
  level.kletterKante = true;
  if (winterS) winterS.abschluss(level, { glanz: 0.6 });
  return level;
}

export const MAP_BUILDERS = { harbor: buildHarborMap, yard: buildYardMap, gallery: buildGalleryMap, cinema: buildCinemaMap, subway: buildSubwayMap, bricks: buildBricksMap, police: buildPoliceMap, supermarket: buildSupermarketMap, market: buildMarketMap, theater: buildTheaterMap, lodge: buildLodgeMap, house: buildHouseMap, airport: buildAirportMap, nordpol: buildNordpolMap };
