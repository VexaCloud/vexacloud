import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, rnd, winterDeko } from './mapkit.js';
import { baueTannenbaum, baueKranz, baueSchneemann, baueSchneefall } from './winter.js';
import { bauHelfer } from './bauhilfen.js';

export function buildHouseMap() {
  const K = createKit();
  const W = winterDeko();
  const XA = 17.0, XI = 16.85;
  const ZNA = -13.0, ZNI = -12.85;
  const ZSA = 13.0, ZSI = 12.85;
  const H = 3.4;
  const WD = 0.2;
  const ZF1 = -1.6, ZF2 = 1.6;
  const XL = -4.6, XD = 0.4, XK = 10.0;
  const XM = -8.5, XB = -3.5, XC = 3.0;
  const ZBK = -8.0, ZKW = 4.5;
  const AUSSEN = W ? [0.62, 0.66, 0.74] : [0.66, 0.68, 0.7];
  const INNEN = [0.7, 0.66, 0.68];
  const PX0 = -XI, PX1 = XI, PZ0 = ZNI, PZ1 = ZSI;

  const imHaus = (x, z) => Math.abs(x) < XA && z > ZNA && z < ZSA;
  const bodenBei = () => 0;
  const B = bauHelfer(K, { amb: AUSSEN, bodenBei, ambBei: (x, y, z) => (imHaus(x, z) ? INNEN : AUSSEN) });
  const { matFor, texMat, glatt, block, rolle, deko, platz, weltUV, flach, flaeche, stoppZone, licht, glanzPunkt, ware, birne, neueWare } = B;

  const SCHEIBEN = [];
  const SCHNEE = [];
  const rgb = (r, g, b, k) => 'rgb(' + ((r * k) | 0) + ',' + ((g * k) | 0) + ',' + ((b * k) | 0) + ')';

  neueWare('blatt', new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), false);

  const teppichTex = (grund, punkte) => glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = grund;
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = punkte[i % punkte.length];
      c.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  }));
  const tuerkisTex = teppichTex('#5db5a8', ['rgba(255,255,255,0.08)', 'rgba(0,40,40,0.09)']);
  const lilaTex = teppichTex('#8c80bf', ['rgba(255,255,255,0.08)', 'rgba(20,0,40,0.1)']);
  const blauTex = teppichTex('#78afe0', ['rgba(255,255,255,0.09)', 'rgba(0,20,60,0.09)']);
  const minzTex = teppichTex('#9fd8bb', ['rgba(255,255,255,0.1)', 'rgba(0,50,30,0.08)']);
  const dieleTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = rgb(196, 118, 62, 0.88 + rnd() * 0.16);
      c.fillRect(0, i * 16, 128, 16);
      c.fillStyle = 'rgba(120,60,24,0.25)';
      for (let k = 0; k < 4; k++) c.fillRect(rnd() * 128, i * 16 + 3 + rnd() * 10, 18 + rnd() * 26, 1);
      c.fillStyle = '#8a4a20';
      c.fillRect(0, i * 16, 128, 1);
      c.fillRect(((i * 37) % 128), i * 16, 1, 16);
    }
  }));
  const karoTex = glatt(K.canvasTex(64, 64, (c) => {
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        c.fillStyle = (x + y) % 2 ? '#a3aec8' : '#efe6c8';
        c.fillRect(x * 32, y * 32, 32, 32);
      }
    }
    c.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i <= 2; i++) {
      c.fillRect(i * 32, 0, 1, 64);
      c.fillRect(0, i * 32, 64, 1);
    }
  }));
  const fliesenTex = glatt(K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#e9f6f6';
    c.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        c.fillStyle = (x + y) % 2 ? '#8fd0d6' : '#e9f6f6';
        c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
      }
    }
  }));
  const waschTex = glatt(K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#d7e8d2';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#7fb48a';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) c.fillRect(x * 16, y * 16, 16, 16);
  }));
  const betonTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#9b9a95';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
      c.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.fillRect(0, 63, 128, 1);
    c.fillRect(63, 0, 1, 128);
  }));
  const rasenTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = W ? '#eef3f9' : '#6fb54e';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = W ? (rnd() < 0.5 ? 'rgba(170,190,220,0.2)' : 'rgba(255,255,255,0.7)') : (rnd() < 0.5 ? 'rgba(40,110,30,0.35)' : 'rgba(170,220,120,0.3)');
      c.fillRect(rnd() * 128, rnd() * 128, 1, 2 + rnd() * 3);
    }
  }));
  const regenbogenTex = glatt(K.canvasTex(128, 96, (c) => {
    const ringe = ['#f08dc0', '#d15fb8', '#5d9fe0', '#f3a24a'];
    c.fillStyle = '#f2a7cf';
    c.fillRect(0, 0, 128, 96);
    ringe.forEach((f, i) => {
      c.fillStyle = f;
      const r = 40 - i * 9;
      const x0 = 10 + i * 10, y0 = 8 + i * 9;
      c.beginPath();
      c.moveTo(x0 + r, y0);
      c.lineTo(128 - x0 - r, y0);
      c.arcTo(128 - x0, y0, 128 - x0, y0 + r, Math.min(r, 20));
      c.lineTo(128 - x0, 96 - y0 - r);
      c.arcTo(128 - x0, 96 - y0, 128 - x0 - r, 96 - y0, Math.min(r, 20));
      c.lineTo(x0 + r, 96 - y0);
      c.arcTo(x0, 96 - y0, x0, 96 - y0 - r, Math.min(r, 20));
      c.lineTo(x0, y0 + r);
      c.arcTo(x0, y0, x0 + r, y0, Math.min(r, 20));
      c.fill();
    });
  }));
  const laeuferTex = glatt(K.canvasTex(32, 128, (c) => {
    c.fillStyle = '#6cc26a';
    c.fillRect(0, 0, 32, 128);
    c.fillStyle = '#4e9f4f';
    c.fillRect(0, 0, 32, 4);
    c.fillRect(0, 124, 32, 4);
    c.fillRect(0, 0, 3, 128);
    c.fillRect(29, 0, 3, 128);
  }));
  const rotTeppichTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#b8282e';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#e9c46a';
    c.lineWidth = 3;
    c.strokeRect(7, 7, 114, 114);
    c.strokeStyle = '#7e1a20';
    c.lineWidth = 6;
    c.strokeRect(16, 16, 96, 96);
  }));
  const rennbahnTex = glatt(K.canvasTex(128, 96, (c) => {
    c.fillStyle = '#5ab85a';
    c.fillRect(0, 0, 128, 96);
    c.strokeStyle = '#555a60';
    c.lineWidth = 16;
    c.beginPath();
    c.ellipse(64, 48, 46, 30, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.setLineDash([5, 5]);
    c.beginPath();
    c.ellipse(64, 48, 46, 30, 0, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#f2d24a';
    c.fillRect(20, 40, 18, 16);
    c.fillStyle = '#e05050';
    c.fillRect(84, 38, 22, 20);
  }));

  const ATLAS_B = 1024, ATLAS_H = 512;
  const atlasTex = glatt(K.canvasTex(ATLAS_B, ATLAS_H, (c) => {
    const feld = (i) => [(i % 8) * 128, Math.floor(i / 8) * 128];
    const rahmen = (i, innen) => {
      const [x, y] = feld(i);
      c.fillStyle = innen;
      c.fillRect(x, y, 128, 128);
    };
    {
      const [x, y] = feld(0);
      rahmen(0, '#8fd0f0');
      c.fillStyle = '#ffffff';
      for (const [cx, cy, r] of [[30, 30, 12], [44, 26, 14], [58, 32, 10], [92, 22, 10], [104, 26, 12]]) { c.beginPath(); c.arc(x + cx, y + cy, r, 0, 7); c.fill(); }
      c.fillStyle = '#3c86c8';
      c.fillRect(x, y + 84, 128, 44);
      c.fillStyle = '#7a4a24';
      c.beginPath(); c.moveTo(x + 34, y + 84); c.lineTo(x + 94, y + 84); c.lineTo(x + 84, y + 96); c.lineTo(x + 44, y + 96); c.fill();
      c.fillStyle = '#f4f1ea';
      c.beginPath(); c.moveTo(x + 64, y + 30); c.lineTo(x + 64, y + 82); c.lineTo(x + 30, y + 82); c.fill();
      c.beginPath(); c.moveTo(x + 66, y + 38); c.lineTo(x + 66, y + 82); c.lineTo(x + 88, y + 82); c.fill();
    }
    {
      const [x, y] = feld(1);
      const g = c.createLinearGradient(0, y, 0, y + 128);
      g.addColorStop(0, '#f5a050');
      g.addColorStop(0.6, '#f7d07a');
      c.fillStyle = g;
      c.fillRect(x, y, 128, 128);
      c.fillStyle = '#f9e9a0';
      c.beginPath(); c.arc(x + 64, y + 74, 22, 0, 7); c.fill();
      c.fillStyle = '#7d4a8c';
      c.beginPath(); c.moveTo(x, y + 128); c.lineTo(x, y + 84); c.quadraticCurveTo(x + 40, y + 62, x + 72, y + 90); c.quadraticCurveTo(x + 100, y + 72, x + 128, y + 86); c.lineTo(x + 128, y + 128); c.fill();
      c.fillStyle = '#5a3468';
      c.fillRect(x, y + 110, 128, 18);
    }
    {
      const [x, y] = feld(2);
      rahmen(2, '#f3e3b8');
      c.fillStyle = '#5a8ad0';
      c.fillRect(x + 50, y + 74, 28, 40);
      c.fillStyle = '#3f8a3f';
      for (const [dx, dy] of [[64, 66], [50, 54], [78, 54], [64, 44]]) { c.fillRect(x + dx - 2, y + dy, 4, 74 - dy); }
      for (const [dx, dy, f] of [[64, 40, '#e84a5f'], [46, 50, '#f2c14e'], [82, 50, '#d15fb8'], [64, 58, '#ff8c42']]) { c.fillStyle = f; c.beginPath(); c.arc(x + dx, y + dy, 9, 0, 7); c.fill(); }
    }
    {
      const [x, y] = feld(3);
      rahmen(3, '#b9e0a8');
      c.fillStyle = '#c98a4a';
      c.beginPath(); c.ellipse(x + 64, y + 76, 30, 26, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(x + 64, y + 46, 20, 0, 7); c.fill();
      c.fillStyle = '#8a5226';
      c.beginPath(); c.ellipse(x + 46, y + 44, 7, 14, 0.3, 0, 7); c.fill();
      c.beginPath(); c.ellipse(x + 82, y + 44, 7, 14, -0.3, 0, 7); c.fill();
      c.fillStyle = '#222';
      c.fillRect(x + 56, y + 42, 4, 4);
      c.fillRect(x + 68, y + 42, 4, 4);
      c.beginPath(); c.arc(x + 64, y + 52, 3, 0, 7); c.fill();
    }
    {
      const [x, y] = feld(4);
      rahmen(4, '#fbe7ef');
      for (const [dx, dy, w, h, f] of [[14, 18, 40, 52, '#e84a5f'], [62, 26, 48, 28, '#3c86c8'], [30, 76, 30, 34, '#f2c14e'], [70, 64, 40, 46, '#57b26a']]) { c.fillStyle = f; c.fillRect(x + dx, y + dy, w, h); }
    }
    {
      const [x, y] = feld(5);
      rahmen(5, '#9ad0f2');
      c.fillStyle = '#4a8a4a';
      c.fillRect(x, y + 98, 128, 30);
      c.fillStyle = '#f4f1ea';
      c.fillRect(x + 54, y + 30, 20, 68);
      c.fillStyle = '#e84a5f';
      for (let k = 0; k < 3; k++) c.fillRect(x + 54, y + 40 + k * 20, 20, 8);
      c.fillStyle = '#2b2b2b';
      c.fillRect(x + 50, y + 22, 28, 10);
      c.fillStyle = '#ffe680';
      c.fillRect(x + 56, y + 14, 16, 8);
    }
    {
      const [x, y] = feld(6);
      rahmen(6, '#c8b6e6');
      c.fillStyle = '#5a5a62';
      c.beginPath(); c.ellipse(x + 64, y + 78, 30, 24, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(x + 64, y + 48, 18, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x + 48, y + 40); c.lineTo(x + 52, y + 22); c.lineTo(x + 60, y + 34); c.fill();
      c.beginPath(); c.moveTo(x + 80, y + 40); c.lineTo(x + 76, y + 22); c.lineTo(x + 68, y + 34); c.fill();
      c.fillStyle = '#9fe08a';
      c.fillRect(x + 56, y + 44, 5, 5);
      c.fillRect(x + 67, y + 44, 5, 5);
    }
    {
      const [x, y] = feld(7);
      rahmen(7, '#f2f2f2');
      c.fillStyle = '#e84a5f';
      c.beginPath(); c.moveTo(x + 64, y + 18); c.lineTo(x + 104, y + 54); c.lineTo(x + 24, y + 54); c.fill();
      c.fillStyle = '#f2c14e';
      c.fillRect(x + 32, y + 54, 64, 50);
      c.fillStyle = '#3c86c8';
      c.fillRect(x + 56, y + 76, 16, 28);
      c.fillStyle = '#8fd0f0';
      c.fillRect(x + 38, y + 62, 12, 12);
      c.fillRect(x + 78, y + 62, 12, 12);
    }
    {
      const [x, y] = feld(8);
      rahmen(8, '#1c2448');
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 30; i++) c.fillRect(x + rnd() * 128, y + rnd() * 128, 2, 2);
      c.fillStyle = '#d8d8e0';
      c.beginPath(); c.moveTo(x + 64, y + 20); c.lineTo(x + 78, y + 60); c.lineTo(x + 78, y + 96); c.lineTo(x + 50, y + 96); c.lineTo(x + 50, y + 60); c.fill();
      c.fillStyle = '#e84a5f';
      c.beginPath(); c.moveTo(x + 50, y + 80); c.lineTo(x + 38, y + 100); c.lineTo(x + 50, y + 96); c.fill();
      c.beginPath(); c.moveTo(x + 78, y + 80); c.lineTo(x + 90, y + 100); c.lineTo(x + 78, y + 96); c.fill();
      c.fillStyle = '#f2a43a';
      c.beginPath(); c.moveTo(x + 54, y + 96); c.lineTo(x + 64, y + 120); c.lineTo(x + 74, y + 96); c.fill();
      c.fillStyle = '#3c86c8';
      c.beginPath(); c.arc(x + 64, y + 54, 7, 0, 7); c.fill();
    }
    {
      const [x, y] = feld(9);
      rahmen(9, '#f6d860');
      c.fillStyle = '#4cae5a';
      c.beginPath(); c.ellipse(x + 64, y + 74, 34, 22, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x + 86, y + 66); c.quadraticCurveTo(x + 108, y + 40, x + 100, y + 22); c.lineTo(x + 92, y + 26); c.quadraticCurveTo(x + 96, y + 46, x + 80, y + 62); c.fill();
      c.fillRect(x + 40, y + 88, 10, 22);
      c.fillRect(x + 74, y + 88, 10, 22);
      c.fillStyle = '#222';
      c.beginPath(); c.arc(x + 98, y + 26, 2.5, 0, 7); c.fill();
    }
    {
      const [x, y] = feld(10);
      rahmen(10, '#ffb3d1');
      c.fillStyle = '#ffffff';
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 18 : 42;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        c.lineTo(x + 64 + Math.cos(a) * r, y + 64 + Math.sin(a) * r);
      }
      c.fill();
      c.fillStyle = '#ff6fa8';
      c.beginPath(); c.arc(x + 64, y + 64, 10, 0, 7); c.fill();
    }
    {
      const [x, y] = feld(11);
      rahmen(11, '#7fc4f0');
      c.fillStyle = '#2b2b2b';
      c.fillRect(x + 34, y + 30, 8, 72);
      c.fillStyle = '#c0392b';
      c.beginPath(); c.ellipse(x + 62, y + 84, 22, 18, 0, 0, 7); c.fill();
      c.beginPath(); c.ellipse(x + 62, y + 58, 15, 13, 0, 0, 7); c.fill();
      c.fillStyle = '#2b2b2b';
      c.beginPath(); c.arc(x + 62, y + 76, 7, 0, 7); c.fill();
      c.fillRect(x + 58, y + 10, 8, 50);
    }
    {
      const [x, y] = feld(12);
      rahmen(12, '#f4f1ea');
      c.fillStyle = '#d8d0c0';
      for (let i = 0; i < 7; i++) c.fillRect(x + 10, y + 14 + i * 15, 108, 1);
      c.fillStyle = '#2b2b2b';
      c.font = 'bold 22px sans-serif';
      c.fillText('A B C', x + 22, y + 48);
      c.fillText('1 2 3', x + 26, y + 90);
    }
    {
      const [x, y] = feld(13);
      rahmen(13, '#ff9f45');
      c.fillStyle = '#ffd8a8';
      c.beginPath(); c.arc(x + 64, y + 64, 40, 0, 7); c.fill();
      c.fillStyle = '#e84a5f';
      for (let i = 0; i < 6; i++) { const a = i * 1.05; c.beginPath(); c.arc(x + 64 + Math.cos(a) * 24, y + 64 + Math.sin(a) * 24, 6, 0, 7); c.fill(); }
    }
    {
      const [x, y] = feld(14);
      rahmen(14, '#a8d8b9');
      c.fillStyle = '#ffffff';
      c.fillRect(x + 14, y + 14, 100, 100);
      c.fillStyle = '#e84a5f';
      c.fillRect(x + 24, y + 30, 22, 22);
      c.fillStyle = '#3c86c8';
      c.fillRect(x + 54, y + 30, 22, 22);
      c.fillStyle = '#f2c14e';
      c.fillRect(x + 84, y + 30, 22, 22);
      c.fillStyle = '#57b26a';
      c.fillRect(x + 24, y + 62, 82, 34);
    }
    {
      const [x, y] = feld(15);
      rahmen(15, '#d8ecf8');
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(x + rnd() * 128, y + rnd() * 128, 1 + rnd() * 2, 0, 7); c.fill(); }
      c.fillStyle = '#3f8a4a';
      c.beginPath(); c.moveTo(x + 64, y + 20); c.lineTo(x + 96, y + 100); c.lineTo(x + 32, y + 100); c.fill();
      c.fillStyle = '#7a4a24';
      c.fillRect(x + 58, y + 100, 12, 14);
      c.fillStyle = '#f2c14e';
      c.beginPath(); c.arc(x + 64, y + 20, 6, 0, 7); c.fill();
    }
    for (let i = 16; i < 32; i++) {
      const [x, y] = feld(i);
      const farben = ['#e84a5f', '#3c86c8', '#f2c14e', '#57b26a', '#d15fb8', '#ff8c42', '#7d5bd6', '#2bb3a8'];
      c.fillStyle = '#f4ead8';
      c.fillRect(x, y, 128, 128);
      for (let k = 0; k < 8; k++) {
        c.fillStyle = farben[(i * 3 + k) % 8];
        const h = 90 + rnd() * 30;
        c.fillRect(x + k * 16, y + 128 - h, 15, h);
        c.fillStyle = 'rgba(255,255,255,0.5)';
        c.fillRect(x + k * 16 + 3, y + 128 - h + 10, 9, 2);
      }
    }
  }));
  const atlasMat = texMat(atlasTex, { roughness: 0.8 });
  const atlasUV = (g, i) => {
    const x0 = (i % 8) * 128, y0 = Math.floor(i / 8) * 128;
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (x0 + uv.getX(k) * 128) / ATLAS_B, 1 - (y0 + (1 - uv.getY(k)) * 128) / ATLAS_H);
    return g;
  };
  const himmelTex = K.canvasTex(1024, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    if (W) {
      g.addColorStop(0, '#7fa6d6');
      g.addColorStop(0.7, '#c9dcf0');
      g.addColorStop(1, '#eef3f9');
    } else {
      g.addColorStop(0, '#4f9be8');
      g.addColorStop(0.7, '#8cc8f5');
      g.addColorStop(1, '#bfe2fb');
    }
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 256);
    c.fillStyle = W ? 'rgba(255,255,255,0.85)' : '#ffffff';
    for (let i = 0; i < 16; i++) {
      const cx = rnd() * 1024, cy = 40 + rnd() * 120;
      for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(cx + (k - 2.5) * 16, cy + (k % 2 ? -8 : 4), 16 + rnd() * 12, 0, 7); c.fill(); }
    }
  });

  const wandMat = {
    rosa: matFor('#e6a2b8', 0.9),
    lavendel: matFor('#b6a0d8', 0.9),
    lila: matFor('#a597d4', 0.9),
    blau: matFor('#8bb7e6', 0.9),
    gelb: matFor('#f2dc8a', 0.9),
    minz: matFor('#a8dcc3', 0.9),
    senf: matFor('#e6c26e', 0.9),
    weiss: matFor('#eef2f2', 0.9),
    grau: matFor('#c7c6c0', 0.9),
    bad: matFor('#9fd8de', 0.9),
    aussen: matFor(W ? '#e9b9a3' : '#f0b49a', 0.9),
  };
  const deckeMat = new THREE.MeshBasicMaterial({ color: 0x9f86a8 });
  const tuerkisMat = texMat(tuerkisTex, { roughness: 0.95 });
  const lilaBodenMat = texMat(lilaTex, { roughness: 0.95 });
  const blauBodenMat = texMat(blauTex, { roughness: 0.95 });
  const minzBodenMat = texMat(minzTex, { roughness: 0.95 });
  const dieleMat = texMat(dieleTex, { roughness: 0.8 });
  const karoMat = texMat(karoTex, { roughness: 0.6 });
  const fliesenMat = texMat(fliesenTex, { roughness: 0.5 });
  const waschMat = texMat(waschTex, { roughness: 0.6 });
  const betonMat = texMat(betonTex, { roughness: 0.95 });
  const rasenMat = texMat(rasenTex, { roughness: 0.95 });
  const rahmenMat = matFor('#7d5bb8', 0.8);
  const weissRahmen = matFor('#f3f1ea', 0.8);
  const glasMat = K.mat({ color: 0xbfe2f5, roughness: 0.1, transparent: true, opacity: 0.18, depthWrite: false });

  const boden = (x0, x1, z0, z1, mat, uv) => {
    const m = flaeche((x0 + x1) / 2, -0.02, (z0 + z1) / 2, x1 - x0, 0.04, z1 - z0, mat, 0.6);
    weltUV(m, uv || 2);
    m.userData.boden = true;
    m.userData.einzeln = true;
    return m;
  };
  const stueck = (x0, x1, y0, y1, z0, z1, mat) => {
    if (x1 - x0 < 0.005 || y1 - y0 < 0.005 || z1 - z0 < 0.005) return null;
    return flaeche((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, 0.75);
  };
  const bogenStueck = (achseX, q0, q1, a, b, yo, hb, mat) => {
    const w = b - a;
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(-w / 2, hb);
    s.lineTo(w / 2, hb);
    s.lineTo(w / 2, 0);
    s.absellipse(0, 0, w / 2, hb - 0.03, 0, Math.PI, false);
    const g = new THREE.ExtrudeGeometry(s, { depth: q1 - q0, bevelEnabled: false, curveSegments: 12 });
    const m = new THREE.Mesh(g, mat);
    if (achseX) m.position.set((a + b) / 2, yo - hb, q0);
    else {
      m.rotation.y = Math.PI / 2;
      m.position.set(q1, yo - hb, (a + b) / 2);
    }
    K.group.add(m);
    return m;
  };
  const wandBau = (achseX, q0, q1, f0, f1, oeff, matA, matB, ohneKoll) => {
    const qm = (q0 + q1) / 2;
    const klemme = (v) => Math.max(f0, Math.min(f1, v));
    const baender = (liste) => {
      const g = [f0, f1];
      for (const o of liste) g.push(klemme(o[0]), klemme(o[1]));
      return [...new Set(g.map((v) => Math.round(v * 1000) / 1000))].sort((p, q) => p - q);
    };
    const teil = (fa, fb, ya, yb, koll) => {
      if (fb - fa < 0.005 || yb - ya < 0.005) return;
      if (koll) {
        if (achseX) block((fa + fb) / 2, (ya + yb) / 2, qm, fb - fa, yb - ya, q1 - q0, 0, false);
        else block(qm, (ya + yb) / 2, (fa + fb) / 2, q1 - q0, yb - ya, fb - fa, 0, false);
        return;
      }
      for (const [qa, qb, mat] of [[q0, qm, matA], [qm, q1, matB]]) {
        if (achseX) stueck(fa, fb, ya, yb, qa, qb, mat);
        else stueck(qa, qb, ya, yb, fa, fb, mat);
      }
    };
    const bauen = (liste, koll) => {
      const fs = baender(liste);
      for (let i = 0; i < fs.length - 1; i++) {
        const fa = fs[i], fb = fs[i + 1], m = (fa + fb) / 2;
        const deck = liste.filter((o) => o[0] < m && m < o[1]).sort((p, q) => p[2] - q[2]);
        let y = 0;
        for (const o of deck) {
          if (o[2] > y) teil(fa, fb, y, o[2], koll);
          y = Math.max(y, o[3]);
        }
        if (y < H) teil(fa, fb, y, H, koll);
      }
    };
    bauen(oeff, false);
    if (!ohneKoll) bauen(oeff.filter((o) => o[4]), true);
    for (const o of oeff) {
      if (typeof o[5] !== 'number') continue;
      bogenStueck(achseX, q0, qm, o[0], o[1], o[3], o[5], matA);
      bogenStueck(achseX, qm, q1, o[0], o[1], o[3], o[5], matB);
    }
  };
  const wandX = (zm, x0, x1, oeff, matNord, matSued, dicke) => {
    const d = (dicke || WD) / 2;
    wandBau(true, zm - d, zm + d, x0, x1, oeff || [], matNord, matSued);
  };
  const wandZ = (xm, z0, z1, oeff, matWest, matOst, dicke) => {
    const d = (dicke || WD) / 2;
    wandBau(false, xm - d, xm + d, z0, z1, oeff || [], matWest, matOst);
  };
  const fenster = (achseX, m, wd, a, b, u, o, sprossen, farbe) => {
    const w = b - a, h = o - u, mitte = (a + b) / 2, ym = (u + o) / 2;
    const glas = new THREE.PlaneGeometry(w, h);
    if (!achseX) glas.rotateY(Math.PI / 2);
    if (achseX) glas.translate(mitte, ym, m);
    else glas.translate(m, ym, mitte);
    SCHEIBEN.push(glas);
    const rm = farbe || rahmenMat;
    for (const s of [-1, 1]) {
      const v = m + s * (wd / 2 + 0.015);
      const leiste = (p, y, lp, ly, tiefe) => {
        if (achseX) deko(p, y, v, lp, ly, tiefe, rm);
        else deko(v, y, p, tiefe, ly, lp, rm);
      };
      leiste(mitte, o + 0.04, w + 0.16, 0.08, 0.04);
      leiste(mitte, u - 0.04, w + 0.2, 0.08, 0.09);
      leiste(a - 0.04, ym, 0.08, h + 0.16, 0.04);
      leiste(b + 0.04, ym, 0.08, h + 0.16, 0.04);
      const nx = sprossen === undefined ? Math.max(1, Math.round(w / 0.7)) : sprossen;
      for (let i = 1; i < nx; i++) leiste(a + (w * i) / nx, ym, 0.04, h, 0.03);
      leiste(mitte, u + h * 0.55, w, 0.04, 0.03);
    }
  };
  const tuerRahmen = (achseX, m, wd, a, b, h, mat) => {
    const mitte = (a + b) / 2;
    const rm = mat || weissRahmen;
    for (const s of [-1, 1]) {
      const v = m + s * (wd / 2 + 0.015);
      if (achseX) {
        deko(mitte, h + 0.05, v, b - a + 0.2, 0.1, 0.04, rm);
        for (const x of [a - 0.05, b + 0.05]) deko(x, h / 2, v, 0.1, h, 0.04, rm);
      } else {
        deko(v, h + 0.05, mitte, 0.04, 0.1, b - a + 0.2, rm);
        for (const z of [a - 0.05, b + 0.05]) deko(v, h / 2, z, 0.04, h, 0.1, rm);
      }
    }
  };
  const tuerBlatt = (x, z, ry, w, h, farbe) => {
    const T = platz(x, z, ry);
    const [cx, cz] = T(w / 2, 0);
    deko(cx, h / 2 + 0.01, cz, w, h, 0.05, matFor(farbe, 0.8), ry);
    const [kx, kz] = T(w - 0.1, 0.05);
    ware('kugel', kx, 1.0, kz, 0.035, 0.035, 0.035, '#f2c14e');
    block(cx, h / 2, cz, w, h, 0.08, ry, true);
  };

  boden(-XI, XL - 0.1, ZF2 + 0.1, ZSI, tuerkisMat);
  boden(XL - 0.1, XD + 0.1, ZF2 + 0.1, ZSI, dieleMat, 1.6);
  boden(XD + 0.1, XK - 0.1, ZF2 + 0.1, ZSI, tuerkisMat);
  boden(XK - 0.1, XI, ZKW + 0.1, ZSI, karoMat, 1.2);
  boden(XK - 0.1, XI, ZF2 - 0.1, ZKW + 0.1, waschMat, 1.0);
  boden(XK - 0.1, XI, ZNI, ZF2 - 0.1, betonMat, 4);
  boden(-XI, XK - 0.1, ZF1 - 0.1, ZF2 + 0.1, tuerkisMat);
  boden(-XI, XM + 0.1, ZNI, ZF1 - 0.1, lilaBodenMat);
  boden(XM + 0.1, XB - 0.1, ZNI, ZBK + 0.1, dieleMat, 1.6);
  boden(XM + 0.1, XB - 0.1, ZBK + 0.1, ZF1 - 0.1, fliesenMat, 0.8);
  boden(XB - 0.1, XC + 0.1, ZNI, ZF1 - 0.1, blauBodenMat);
  boden(XC + 0.1, XK - 0.1, ZNI, ZF1 - 0.1, minzBodenMat);
  {
    const grund = K.box(0, -0.1, 0, XA * 2 + 1, 0.2, ZSA - ZNA + 1, matFor('#000000'));
    grund.visible = false;
    grund.userData.grenze = true;
    grund.userData.kletterfrei = true;
  }
  {
    const d = K.box(0, H + 0.1, 0, XA * 2 + 0.2, 0.2, (ZSA - ZNA) + 0.2, deckeMat);
    d.userData.ohneSchatten = true;
    d.userData.keinProbe = true;
    d.userData.nichtBacken = true;
    d.userData.einzeln = true;
  }

  const TUER_H = 2.35;
  const BOGEN_H = 2.6;
  const OEFF_S = [
    [-14.6, -12.4, 0.75, 2.45, false],
    [-10.6, -8.4, 0.75, 2.45, false],
    [-2.8, -1.4, 0, TUER_H, false, 'tuer'],
    [3.6, 6.8, 0.75, 2.45, false],
    [12.6, 15.0, 1.05, 2.25, false],
  ];
  const OEFF_N = [
    [-13.4, -11.2, 0.95, 2.35, false],
    [-1.6, 0.8, 0.95, 2.35, false],
    [5.2, 7.6, 0.95, 2.35, false],
    [12.8, 14.8, 1.4, 2.4, false],
  ];
  const OEFF_W = [
    [6.0, 9.8, 0.75, 2.45, false],
  ];
  const OEFF_O = [
    [7.6, 10.4, 1.05, 2.25, false],
    [2.6, 3.6, 1.3, 2.2, false],
    [-9.4, -4.0, 0, 2.5, false],
  ];
  const seg = (liste, a, b) => liste.filter((o) => o[1] > a && o[0] < b);
  for (const [a, b, m] of [[-XA, XL, wandMat.rosa], [XL, XD, wandMat.lavendel], [XD, XK, wandMat.rosa], [XK, XA, wandMat.lavendel]]) wandX(ZSA, a, b, seg(OEFF_S, a, b), m, wandMat.aussen, 0.3);
  for (const [a, b, m] of [[-XA, XM, wandMat.lila], [XM, XB, wandMat.senf], [XB, XC, wandMat.blau], [XC, XK, wandMat.gelb], [XK, XA, wandMat.grau]]) wandX(ZNA, a, b, seg(OEFF_N, a, b), wandMat.aussen, m, 0.3);
  for (const [a, b, m] of [[ZNA, ZF1, wandMat.lila], [ZF1, ZF2, wandMat.lavendel], [ZF2, ZSA, wandMat.rosa]]) wandZ(-XA, a, b, seg(OEFF_W, a, b), wandMat.aussen, m, 0.3);
  for (const [a, b, m] of [[ZNA, ZF2, wandMat.grau], [ZF2, ZKW, wandMat.weiss], [ZKW, ZSA, wandMat.lavendel]]) wandZ(XA, a, b, seg(OEFF_O, a, b), m, wandMat.aussen, 0.3);
  for (const [a, b, u, o, , art] of OEFF_S) if (art !== 'tuer') fenster(true, ZSA, 0.3, a, b, u, o);
  for (const [a, b, u, o] of OEFF_N) fenster(true, ZNA, 0.3, a, b, u, o);
  for (const [a, b, u, o] of OEFF_W) fenster(false, -XA, 0.3, a, b, u, o);
  for (const [a, b, u, o] of OEFF_O.slice(0, 2)) fenster(false, XA, 0.3, a, b, u, o);

  wandZ(XL, ZF2, ZSA - 0.15, [[5.4, 8.8, 0, BOGEN_H, true, 0.7]], wandMat.rosa, wandMat.lavendel);
  wandZ(XD, ZF2, ZSA - 0.15, [[5.4, 8.8, 0, BOGEN_H, true, 0.7]], wandMat.lavendel, wandMat.rosa);
  wandZ(XK, ZNA + 0.15, ZF1, [], wandMat.gelb, wandMat.grau);
  wandZ(XK, ZF1, ZF2, [[-0.75, 0.75, 0, TUER_H, true]], wandMat.lavendel, wandMat.grau);
  wandZ(XK, ZF2, ZKW, [], wandMat.rosa, wandMat.weiss);
  wandZ(XK, ZKW, ZSA - 0.15, [[6.6, 10.0, 0, BOGEN_H, true, 0.7]], wandMat.rosa, wandMat.lavendel);
  wandX(ZF2, -XA + 0.15, XL, [[-11.8, -10.2, 0, BOGEN_H, true, 0.55]], wandMat.lavendel, wandMat.rosa);
  wandX(ZF2, XL, XD, [[-3.6, -0.6, 0, BOGEN_H, true, 0.7]], wandMat.lavendel, wandMat.lavendel);
  wandX(ZF2, XD, XK, [], wandMat.lavendel, wandMat.rosa);
  wandX(ZF2, XK, XA - 0.15, [[14.6, 15.9, 0, TUER_H, true]], wandMat.grau, wandMat.weiss);
  wandX(ZKW, XK, XA - 0.15, [[11.2, 12.6, 0, TUER_H, true]], wandMat.weiss, wandMat.lavendel);
  wandX(ZF1, -XA + 0.15, XM, [[-13.4, -12.0, 0, TUER_H, true]], wandMat.lila, wandMat.lavendel);
  wandX(ZF1, XM, XB, [[-6.7, -5.5, 0, TUER_H, true]], wandMat.bad, wandMat.lavendel);
  wandX(ZF1, XB, XC, [[-0.9, 0.5, 0, TUER_H, true]], wandMat.blau, wandMat.lavendel);
  wandX(ZF1, XC, XK - 0.1, [[5.8, 7.2, 0, TUER_H, true]], wandMat.gelb, wandMat.lavendel);
  wandZ(XM, ZNA + 0.15, ZBK - 0.1, [[-11.4, -10.0, 0, TUER_H, true]], wandMat.lila, wandMat.senf);
  wandZ(XM, ZBK - 0.1, ZF1 - 0.1, [], wandMat.lila, wandMat.bad);
  wandZ(XB, ZNA + 0.15, ZBK - 0.1, [], wandMat.senf, wandMat.blau);
  wandZ(XB, ZBK - 0.1, ZF1 - 0.1, [], wandMat.bad, wandMat.blau);
  wandZ(XC, ZNA + 0.15, ZF1 - 0.1, [], wandMat.blau, wandMat.gelb);
  wandX(ZBK, XM, XB, [], wandMat.senf, wandMat.bad);

  tuerRahmen(true, ZF1, WD, -13.4, -12.0, TUER_H);
  tuerRahmen(true, ZF1, WD, -6.7, -5.5, TUER_H);
  tuerRahmen(true, ZF1, WD, -0.9, 0.5, TUER_H);
  tuerRahmen(true, ZF1, WD, 5.8, 7.2, TUER_H);
  tuerRahmen(false, XM, WD, -11.4, -10.0, TUER_H);
  tuerRahmen(false, XK, WD, -0.75, 0.75, TUER_H);
  tuerRahmen(true, ZF2, WD, 14.6, 15.9, TUER_H);
  tuerRahmen(true, ZKW, WD, 11.2, 12.6, TUER_H);
  tuerBlatt(-13.4, ZF1, Math.PI / 2, 1.3, TUER_H - 0.05, '#e0884f');
  tuerBlatt(-6.7, ZF1, Math.PI / 2, 1.1, TUER_H - 0.05, '#e0884f');
  tuerBlatt(0.5, ZF1, Math.PI / 2, 1.3, TUER_H - 0.05, '#e0884f');
  tuerBlatt(7.2, ZF1, Math.PI / 2, 1.3, TUER_H - 0.05, '#e0884f');

  {
    deko(-2.1, TUER_H / 2, ZSI - 0.02, 1.4, TUER_H, 0.06, matFor('#e0884f', 0.8));
    ware('zylinder', -2.1, 1.75, ZSI - 0.07, 0.17, 0.02, 0.17, '#7d5bb8', Math.PI / 2, 0, 0);
    ware('zylinder', -2.1, 1.75, ZSI - 0.08, 0.13, 0.02, 0.13, '#bfe2f5', Math.PI / 2, 0, 0);
    ware('kugel', -1.55, 1.0, ZSI - 0.09, 0.04, 0.04, 0.04, '#f2c14e');
    tuerRahmen(true, ZSA, 0.3, -2.8, -1.4, TUER_H, rahmenMat);
  }
  {
    const tor = matFor('#ece6dc', 0.8);
    deko(XI + 0.02, 1.25, -6.7, 0.06, 2.5, 5.4, tor);
    for (let i = 1; i < 5; i++) deko(XI - 0.02, i * 0.5, -6.7, 0.03, 0.04, 5.4, matFor('#d6cfc2', 0.8));
    for (let i = 0; i < 6; i++) {
      const z = -9.0 + 0.45 + i * 0.86;
      const glas = new THREE.PlaneGeometry(0.62, 0.32);
      glas.rotateY(Math.PI / 2);
      glas.translate(XI - 0.01, 1.98, z);
      SCHEIBEN.push(glas);
    }
    tuerRahmen(false, XA, 0.3, -9.4, -4.0, 2.5, weissRahmen);
  }

  {
    const himmel = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshBasicMaterial({ map: himmelTex, side: THREE.BackSide }));
    himmel.position.set(0, -8, 0);
    himmel.renderOrder = 1;
    himmel.userData.nichtBacken = true;
    himmel.userData.keinProbe = true;
    himmel.userData.einzeln = true;
    K.group.add(himmel);
    const rasen = new THREE.Mesh(new THREE.PlaneGeometry(160, 160, 8, 8), rasenMat);
    rasen.rotation.x = -Math.PI / 2;
    rasen.position.y = -0.03;
    weltUV(rasen, 4);
    rasen.userData.keinProbe = true;
    K.group.add(rasen);
    const zaun = W ? '#f4f6fa' : '#f3efe6';
    for (const [x0, z0, x1, z1] of [[-28, -24, 28, -24], [-28, -24, -28, 24], [28, -24, 28, 24]]) {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 0.5);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        ware('quader', x0 + (x1 - x0) * t, 0.6, z0 + (z1 - z0) * t, 0.12, 1.2, 0.12, zaun);
      }
      ware('quader', (x0 + x1) / 2, 0.85, (z0 + z1) / 2, x0 === x1 ? 0.06 : len, 0.08, x0 === x1 ? len : 0.06, zaun);
      ware('quader', (x0 + x1) / 2, 0.35, (z0 + z1) / 2, x0 === x1 ? 0.06 : len, 0.08, x0 === x1 ? len : 0.06, zaun);
    }
    const strasse = new THREE.Mesh(new THREE.PlaneGeometry(160, 10), matFor('#6b6e75', 0.95));
    strasse.rotation.x = -Math.PI / 2;
    strasse.position.set(0, -0.02, 30);
    strasse.userData.keinProbe = true;
    K.group.add(strasse);
    const gehweg = new THREE.Mesh(new THREE.PlaneGeometry(160, 2.4), matFor(W ? '#e9eef5' : '#cfc9bd', 0.95));
    gehweg.rotation.x = -Math.PI / 2;
    gehweg.position.set(0, -0.01, 23.8);
    gehweg.userData.keinProbe = true;
    K.group.add(gehweg);
    const weg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 10.6), matFor(W ? '#e9eef5' : '#d8cdb8', 0.95));
    weg.rotation.x = -Math.PI / 2;
    weg.position.set(-2.1, -0.005, 18.3);
    weg.userData.keinProbe = true;
    K.group.add(weg);
    const einfahrt = new THREE.Mesh(new THREE.PlaneGeometry(9, 6.4), matFor(W ? '#e9eef5' : '#a9a8a2', 0.95));
    einfahrt.rotation.x = -Math.PI / 2;
    einfahrt.position.set(21.5, -0.005, -6.7);
    einfahrt.userData.keinProbe = true;
    K.group.add(einfahrt);
    const baum = (x, z, s) => {
      ware('zylinder', x, 1.1 * s, z, 0.22 * s, 2.2 * s, 0.22 * s, '#7a4a24');
      for (const [dx, dy, dz, r] of [[0, 3.0, 0, 1.5], [0.9, 2.6, 0.3, 1.1], [-0.8, 2.7, -0.4, 1.15], [0.2, 3.7, -0.3, 1.0]]) {
        ware('blatt', x + dx * s, dy * s, z + dz * s, r * s, r * s * 0.9, r * s, W ? '#e8eef6' : '#4f9a3c', rnd() * 2, rnd() * 3, 0);
      }
    };
    for (const [x, z, s] of [[-24, -18, 1.3], [-22, 4, 1.1], [-23, 17, 1.2], [23, -18, 1.25], [24, 12, 1.1], [10, -20, 1.0], [-9, -21, 1.15], [8, 19, 0.95], [-14, 19.5, 1.0]]) baum(x, z, s);
    const busch = (x, z, r) => ware('blatt', x, r * 0.6, z, r, r * 0.75, r, W ? '#e3ebf4' : '#3f8a3a', 0, rnd() * 3, 0);
    for (let x = -16; x <= -4; x += 1.4) busch(x, ZSA + 0.9, 0.6);
    for (let x = 2; x <= 16; x += 1.4) busch(x, ZSA + 0.9, 0.6);
    for (let z = -11; z <= 11; z += 1.5) busch(-XA - 0.9, z, 0.62);
    for (let x = -15; x <= 15; x += 1.5) busch(x, ZNA - 0.9, 0.62);
    const nachbar = (x, z, b, t, wand, dach, ry) => {
      const T = platz(x, z, ry);
      ware('quader', x, 2.2, z, b, 4.4, t, wand, 0, ry);
      const [dx, dz] = T(0, 0);
      ware('quader', dx, 4.9, dz, b + 0.6, 1.0, t + 0.6, dach, 0, ry);
      for (let i = 0; i < 3; i++) {
        const [fx, fz] = T(-b / 2 + b * (i + 0.5) / 3, t / 2 + 0.02);
        ware('quader', fx, 2.6, fz, 1.2, 1.1, 0.05, W ? '#ffe9a8' : '#8fd0f0', 0, ry);
      }
    };
    nachbar(-20, 38, 12, 9, '#9fd4a8', '#6d5a8f', Math.PI);
    nachbar(0, 40, 13, 9, '#f2d27a', '#8a4a3a', Math.PI);
    nachbar(20, 38, 12, 9, '#a9c8f0', '#5a4a6e', Math.PI);
    nachbar(-40, 0, 10, 12, '#f0b8d0', '#5f6a8a', Math.PI / 2);
    nachbar(40, 2, 10, 12, '#c8e6a0', '#7a5040', -Math.PI / 2);
    nachbar(-6, -40, 14, 9, '#f6c8a0', '#6a4a6a', 0);
    nachbar(16, -38, 11, 9, '#b8e0e8', '#4a5a7a', 0);
    if (W) {
      const sm = baueSchneemann({ groesse: 1.7, grob: true });
      flach(sm, -11.2, 0, 17.6, Math.PI);
      const sm2 = baueSchneemann({ groesse: 1.3, grob: true });
      flach(sm2, 7.5, 0, 17.2, Math.PI + 0.3);
      const schnee = baueSchneefall({ anzahl: 1100, min: new THREE.Vector3(-28, 0, ZSA + 0.4), max: new THREE.Vector3(28, 9, 24), groesse: 0.07, deckkraft: 0.9, samen: 5 });
      K.group.add(schnee);
      SCHNEE.push(schnee);
      const schnee2 = baueSchneefall({ anzahl: 700, min: new THREE.Vector3(-28, 0, -24), max: new THREE.Vector3(28, 9, ZNA - 0.4), groesse: 0.07, deckkraft: 0.9, samen: 6 });
      K.group.add(schnee2);
      SCHNEE.push(schnee2);
      for (const [x0, x1, z] of [[-16, -4, ZSA + 0.2], [2, 16, ZSA + 0.2]]) deko((x0 + x1) / 2, 0.04, z + 0.4, x1 - x0, 0.08, 1.2, matFor('#f4f7fd', 0.95));
    }
  }

  const lampe = (x, z, art, k) => {
    if (art === 'kron') {
      ware('faden', x, H - 0.25, z, 0.012, 0.5, 0.012, '#5a3f8c');
      ware('zylinder', x, H - 0.5, z, 0.05, 0.12, 0.05, '#7d5bd6');
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const lx = x + Math.cos(a) * 0.32, lz = z + Math.sin(a) * 0.32;
        ware('quader', x + Math.cos(a) * 0.16, H - 0.55, z + Math.sin(a) * 0.16, 0.32, 0.04, 0.04, '#7d5bd6', 0, -a, 0);
        ware('kugel', lx, H - 0.5, lz, 0.1, 0.1, 0.1, '#fff6de');
        glanzPunkt(lx, H - 0.5, lz, 0xfff0c8);
      }
    } else {
      ware('faden', x, H - 0.3, z, 0.012, 0.6, 0.012, '#5a5a62');
      ware('halbkugel', x, H - 0.75, z, 0.3, 0.18, 0.3, '#e6e8ec', Math.PI, 0, 0);
      birne(x, H - 0.8, z, 0xfff0c8, 1.2);
    }
    licht(x, H - 0.8, z, 6.5, [1.0, 0.92, 0.8], k || 0.35);
  };
  const bild = (x, y, z, ry, w, h, i, rahmen) => {
    const T = platz(x, z, ry);
    const g = atlasUV(new THREE.PlaneGeometry(w, h), i);
    const m = new THREE.Mesh(g, atlasMat);
    const [px, pz] = T(0, 0.03);
    m.position.set(px, y, pz);
    m.rotation.y = ry;
    K.group.add(m);
    const rf = rahmen || '#a8743a';
    deko(x, y, z, w + 0.1, h + 0.1, 0.04, matFor(rf, 0.8), ry);
  };
  const teppich = (x, z, w, d, mat, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ry || 0;
    m.position.set(x, 0.012, z);
    m.userData.boden = true;
    m.userData.einzeln = true;
    K.group.add(m);
  };
  const regenbogenMat = texMat(regenbogenTex, { roughness: 0.95 });
  const laeuferMat = texMat(laeuferTex, { roughness: 0.95 });
  const rotTeppichMat = texMat(rotTeppichTex, { roughness: 0.95 });
  const rennbahnMat = texMat(rennbahnTex, { roughness: 0.95 });
  const pflanze = (x, z, s, topf, bluete) => {
    const k = s || 1;
    ware('zylinder', x, 0.2 * k, z, 0.2 * k, 0.4 * k, 0.2 * k, topf || '#f2c14e');
    if (bluete) {
      for (let i = 0; i < 7; i++) ware('kugel', x + (rnd() - 0.5) * 0.24 * k, (0.5 + rnd() * 0.25) * k, z + (rnd() - 0.5) * 0.24 * k, 0.1 * k, 0.1 * k, 0.1 * k, bluete);
      ware('blatt', x, 0.48 * k, z, 0.22 * k, 0.12 * k, 0.22 * k, '#3f8a3a');
      rolle(x, 0.43 * k, z, 0.25 * k, 0.86 * k, true);
    } else {
      for (let i = 0; i < 6; i++) ware('blatt', x + (rnd() - 0.5) * 0.2 * k, (0.55 + i * 0.12) * k, z + (rnd() - 0.5) * 0.2 * k, 0.18 * k, 0.15 * k, 0.18 * k, i % 2 ? '#3f8a3a' : '#57a84a', rnd(), rnd() * 3, rnd());
      rolle(x, 0.67 * k, z, 0.3 * k, 1.34 * k, true);
    }
  };
  const sofa = (x, z, ry, laenge, farbe, kissen) => {
    const T = platz(x, z, ry);
    const [cx, cz] = T(0, 0);
    const dunkel = '#7a4422';
    ware('quader', cx, 0.17, cz, laenge, 0.26, 0.95, dunkel, 0, ry);
    const n = Math.max(1, Math.round(laenge / 0.85));
    for (let i = 0; i < n; i++) {
      const lx = -laenge / 2 + 0.22 + (laenge - 0.44) * (i + 0.5) / n;
      const [px, pz] = T(lx, 0.08);
      ware('quader', px, 0.4, pz, (laenge - 0.44) / n - 0.03, 0.2, 0.72, farbe, 0, ry);
      const [bx, bz] = T(lx, -0.34);
      ware('quader', bx, 0.78, bz, (laenge - 0.44) / n - 0.03, 0.56, 0.24, farbe, -0.12, ry);
    }
    for (const s of [-1, 1]) {
      const [ax, az] = T(s * (laenge / 2 - 0.11), 0);
      ware('quader', ax, 0.48, az, 0.24, 0.42, 0.95, farbe, 0, ry);
      ware('zylinder', ax, 0.69, az, 0.12, 0.95, 0.12, farbe, Math.PI / 2, ry, 0);
    }
    (kissen || []).forEach((f, i) => {
      const [kx, kz] = T(-laenge / 2 + 0.55 + i * (laenge - 1.1) / Math.max(1, kissen.length - 1), -0.16);
      ware('quader', kx, 0.64, kz, 0.36, 0.34, 0.12, f, -0.3, ry, i % 2 ? 0.12 : -0.12);
    });
    block(cx, 0.25, cz, laenge, 0.5, 0.95, ry, false);
    const [hx, hz] = T(0, -0.3);
    block(hx, 0.55, hz, laenge, 1.1, 0.36, ry, false);
    for (const s of [-1, 1]) {
      const [ax, az] = T(s * (laenge / 2 - 0.12), 0);
      block(ax, 0.41, az, 0.24, 0.82, 0.95, ry, false);
    }
  };
  const ohrensessel = (x, z, ry, farbe) => {
    const T = platz(x, z, ry);
    const [cx, cz] = T(0, 0);
    ware('quader', cx, 0.2, cz, 1.0, 0.36, 0.95, farbe, 0, ry);
    ware('quader', cx, 0.42, cz, 0.7, 0.12, 0.7, farbe, 0, ry);
    const [bx, bz] = T(0, -0.38);
    ware('quader', bx, 0.85, bz, 0.95, 0.95, 0.24, farbe, -0.08, ry);
    ware('zylinder', bx, 1.32, bz, 0.47, 0.24, 0.47, farbe, Math.PI / 2, ry, 0);
    for (const s of [-1, 1]) {
      const [ax, az] = T(s * 0.42, 0.02);
      ware('quader', ax, 0.52, az, 0.2, 0.36, 0.9, farbe, 0, ry);
      ware('zylinder', ax, 0.7, az, 0.12, 0.9, 0.12, farbe, Math.PI / 2, ry, 0);
    }
    block(cx, 0.24, cz, 1.0, 0.48, 0.95, ry, false);
    block(bx, 0.9, bz, 1.0, 1.8, 0.26, ry, false);
    for (const s2 of [-1, 1]) {
      const [ax, az] = T(s2 * 0.42, 0.02);
      block(ax, 0.41, az, 0.24, 0.82, 0.95, ry, false);
    }
  };
  const beistelltisch = (x, z, f, mitLampe, lampenFarbe) => {
    ware('quader', x, 0.28, z, 0.5, 0.56, 0.5, f || '#b39ad6');
    ware('quader', x, 0.58, z, 0.56, 0.04, 0.56, f || '#9f86c8');
    block(x, 0.3, z, 0.56, 0.6, 0.56, 0, false);
    if (mitLampe) {
      ware('zylinder', x, 0.66, z, 0.1, 0.12, 0.1, '#7fd6e6');
      ware('zylinder', x, 0.8, z, 0.02, 0.2, 0.02, '#5a5a62');
      ware('kegel', x, 0.98, z, 0.22, 0.26, 0.22, lampenFarbe || '#f29a4a');
      licht(x, 1.0, z, 2.6, [1.0, 0.85, 0.6], 0.25);
    }
  };
  const stehlampe = (x, z, farbe) => {
    ware('zylinder', x, 0.03, z, 0.18, 0.06, 0.18, '#5a3f8c');
    ware('zylinder', x, 0.8, z, 0.025, 1.55, 0.025, '#d15fb8');
    ware('kegel', x, 1.62, z, 0.24, 0.3, 0.24, farbe || '#f29a4a');
    licht(x, 1.45, z, 3.0, [1.0, 0.85, 0.6], 0.3);
    rolle(x, 0.85, z, 0.18, 1.7, true);
  };
  const rundTisch = (x, z, r, decke, beine) => {
    ware('zylinder', x, 0.74, z, r, 0.05, r, decke);
    ware('zylinder', x, 0.695, z, r + 0.02, 0.15, r + 0.02, decke);
    ware('zylinder', x, 0.36, z, 0.08, 0.72, 0.08, beine || '#2f3f8a');
    ware('zylinder', x, 0.03, z, 0.3, 0.06, 0.3, beine || '#2f3f8a');
    rolle(x, 0.385, z, r, 0.77, false);
  };
  const stuhl = (x, z, ry, farbe, verziert) => {
    const T = platz(x, z, ry);
    const [cx, cz] = T(0, 0);
    ware('quader', cx, 0.45, cz, 0.44, 0.06, 0.42, farbe, 0, ry);
    for (const [lx, lz] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) {
      const [px, pz] = T(lx, lz);
      ware('quader', px, 0.21, pz, 0.05, 0.42, 0.05, farbe, 0, ry);
    }
    const [bx, bz] = T(0, -0.2);
    if (verziert) {
      for (const s of [-1, 1]) {
        const [sx, sz] = T(s * 0.19, -0.2);
        ware('quader', sx, 0.78, sz, 0.05, 0.62, 0.05, farbe, 0, ry);
      }
      ware('ring', bx, 1.08, bz, 0.2, 0.2, 0.2, farbe, 0, ry, 0);
      ware('quader', bx, 0.8, bz, 0.05, 0.42, 0.04, farbe, 0, ry);
      block(bx, 0.88, bz, 0.44, 0.8, 0.08, ry, true);
    } else {
      ware('quader', bx, 0.82, bz, 0.42, 0.42, 0.05, farbe, -0.08, ry);
      block(bx, 0.77, bz, 0.44, 0.58, 0.08, ry, true);
    }
    block(cx, 0.24, cz, 0.44, 0.48, 0.42, ry, false);
  };
  const kasten = (x, z, ry, b, h, t, korpus, front, knopf, frei) => {
    const T = platz(x, z, ry);
    ware('quader', x, h / 2, z, b, h, t, korpus, 0, ry);
    const n = Math.max(1, Math.round(b / 0.55));
    for (let i = 0; i < n; i++) {
      const lx = -b / 2 + (b * (i + 0.5)) / n;
      const [fx, fz] = T(lx, t / 2 + 0.01);
      ware('quader', fx, h / 2 + 0.02, fz, b / n - 0.06, h - 0.16, 0.02, front, 0, ry);
      const [kx, kz] = T(lx + (i % 2 ? -1 : 1) * (b / n / 2 - 0.1), t / 2 + 0.03);
      ware('kugel', kx, h * 0.62, kz, 0.03, 0.03, 0.03, knopf || '#3c86c8');
    }
    block(x, h / 2, z, b + 0.04, h, t, ry, !!frei);
  };
  const regalBoden = (x, z, ry, b, hoehen, t, farbe) => {
    const T = platz(x, z, ry);
    for (const y of hoehen) ware('quader', x, y, z, b, 0.04, t, farbe, 0, ry);
    for (const s of [-1, 1]) {
      const [sx, sz] = T(s * (b / 2 - 0.02), 0);
      ware('quader', sx, hoehen[hoehen.length - 1] / 2, sz, 0.04, hoehen[hoehen.length - 1], t, farbe, 0, ry);
    }
    const [rx, rz] = T(0, -t / 2 + 0.01);
    ware('quader', rx, hoehen[hoehen.length - 1] / 2, rz, b, hoehen[hoehen.length - 1], 0.02, farbe, 0, ry);
    block(x, hoehen[hoehen.length - 1] / 2, z, b, hoehen[hoehen.length - 1] + 0.02, t, ry, false);
  };
  const buecher = (x, y, z, ry, b, farben) => {
    const T = platz(x, z, ry);
    let lx = -b / 2 + 0.03;
    let i = 0;
    while (lx < b / 2 - 0.05) {
      const d = 0.04 + rnd() * 0.035;
      const h = 0.2 + rnd() * 0.1;
      const [px, pz] = T(lx + d / 2, 0);
      ware('quader', px, y + h / 2, pz, d, h, 0.2, farben[i % farben.length], 0, ry, rnd() < 0.08 ? 0.25 : 0);
      lx += d + 0.006;
      i++;
    }
  };
  const BUCH = ['#e84a5f', '#3c86c8', '#f2c14e', '#57b26a', '#d15fb8', '#ff8c42', '#7d5bd6', '#2bb3a8', '#f4f1ea'];

  const anW = (f, d, s) => f + s * (d / 2 - 0.08);
  const W_LI = -XI, W_RE = XI, W_NO = ZNI, W_SU = ZSI;

  {
    lampe(-10.6, 6.6, 'kron', 0.4);
    teppich(-9.4, 5.4, 3.6, 2.6, regenbogenMat);
    sofa(-9.4, 8.0, Math.PI, 2.7, '#d9894a', ['#f2c14e', '#e84a5f']);
    ohrensessel(-13.0, 4.8, Math.PI / 2 + 0.6, '#4cae5a');
    beistelltisch(-11.4, 8.3, '#b39ad6', true, '#d15fb8');
    beistelltisch(-7.4, 8.3, '#b39ad6', true, '#f29a4a');
    stehlampe(-14.4, 8.6, '#f29a4a');
    {
      const tx = -9.0, tz = anW(ZF2 + WD / 2, 0.62, 1);
      ware('quader', tx, 0.32, tz, 1.3, 0.64, 0.6, '#b39ad6');
      ware('quader', tx, 0.32, tz + 0.31, 1.2, 0.5, 0.02, '#9f86c8');
      ware('quader', tx, 0.98, tz + 0.02, 0.86, 0.66, 0.6, '#a597d4');
      ware('quader', tx - 0.06, 0.98, tz + 0.33, 0.6, 0.48, 0.02, '#4a5058');
      ware('quader', tx + 0.34, 1.0, tz + 0.33, 0.1, 0.4, 0.02, '#8a7fc0');
      ware('zylinder', tx, 1.33, tz, 0.08, 0.04, 0.08, '#5a5a62');
      for (const s of [-1, 1]) ware('faden', tx + s * 0.17, 1.55, tz, 0.008, 0.48, 0.008, '#8a8f98', 0, 0, s * 0.55);
      block(tx, 0.66, tz, 1.3, 1.32, 0.62, 0, false);
      bild(tx, 2.25, ZF2 + WD / 2 + 0.01, 0, 1.2, 0.8, 0, '#a8743a');
    }
    {
      const sx = -14.4, sz = anW(ZF2 + WD / 2, 0.42, 1);
      regalBoden(sx, sz, 0, 1.3, [0.05, 0.42, 0.82], 0.42, '#7d5bd6');
      for (const s of [-1, 1]) {
        const lz = anW(ZF2 + WD / 2, 0.36, 1);
        ware('quader', sx + s * 0.86, 0.42, lz, 0.42, 0.84, 0.36, '#7d5bd6');
        ware('zylinder', sx + s * 0.86, 0.58, lz + 0.19, 0.11, 0.02, 0.11, '#2a2a30', Math.PI / 2, 0, 0);
        ware('zylinder', sx + s * 0.86, 0.28, lz + 0.19, 0.08, 0.02, 0.08, '#2a2a30', Math.PI / 2, 0, 0);
        block(sx + s * 0.86, 0.42, lz, 0.42, 0.84, 0.36, 0, false);
      }
      buecher(sx, 0.44, sz, 0, 1.2, ['#e84a5f', '#2a2a30', '#f2c14e', '#3c86c8']);
      ware('quader', sx, 0.12, sz, 1.1, 0.12, 0.3, '#2a2a30');
      ware('zylinder', sx - 0.2, 0.86, sz, 0.16, 0.02, 0.16, '#1c1c20');
    }
    {
      const kz = 3.95, kx = anW(W_LI, 0.76, 1);
      ware('quader', kx, 1.7, kz, 0.76, 3.4, 2.1, '#b5583a');
      for (let r = 0; r < 18; r++) for (let i = 0; i < 6; i++) {
        if ((r % 2 ? i : i + 0.5) > 5.8) continue;
        ware('quader', kx + 0.39, 0.1 + r * 0.19, kz - 0.9 + (i + (r % 2) * 0.5) * 0.34, 0.02, 0.15, 0.3, r % 3 ? '#c8673f' : '#a84a30');
      }
      ware('quader', kx + 0.4, 0.42, kz, 0.04, 0.84, 1.1, '#2b2220');
      ware('quader', kx + 0.48, 1.18, kz, 0.24, 0.12, 2.3, '#f2d24a');
      ware('quader', kx + 0.44, 0.03, kz, 0.4, 0.06, 2.3, '#8a3a2a');
      for (const dz of [-0.2, 0.15]) ware('zylinder', kx + 0.28, 0.12, kz + dz, 0.06, 0.6, 0.06, '#6a3a1e', Math.PI / 2, 0.6, 0);
      ware('kegel', kx + 0.28, 0.28, kz, 0.18, 0.32, 0.18, '#ff8c2a');
      ware('kegel', kx + 0.28, 0.24, kz, 0.1, 0.24, 0.1, '#ffd24a');
      glanzPunkt(kx + 0.28, 0.25, kz, 0xffa040);
      licht(kx + 0.7, 0.4, kz, 2.4, [1.0, 0.6, 0.25], 0.35);
      block(kx, 1.7, kz, 0.76, 3.4, 2.1, 0, true);
      block(kx + 0.48, 1.18, kz, 0.24, 0.12, 2.3, 0, true);
      bild(kx + 0.39, 2.0, kz, Math.PI / 2, 0.9, 0.7, 1, '#a8743a');
      for (const [dz, f] of [[-0.8, '#f2c14e'], [0.8, '#57b26a']]) ware('zylinder', kx + 0.48, 1.32, kz + dz, 0.06, 0.16, 0.06, f);
    }
    {
      const px = -15.3, pz = anW(W_SU, 0.55, -1);
      ware('quader', px, 0.62, pz, 1.5, 1.24, 0.55, '#6a4ab8');
      ware('quader', px, 0.82, pz - 0.3, 1.4, 0.05, 0.12, '#f4f1ea');
      for (let i = 0; i < 9; i++) ware('quader', px - 0.62 + i * 0.155, 0.85, pz - 0.27, 0.06, 0.03, 0.09, '#1c1c20');
      ware('quader', px, 0.24, pz - 0.62, 0.9, 0.06, 0.36, '#e88ac0');
      for (const s of [-1, 1]) ware('quader', px + s * 0.4, 0.12, pz - 0.62, 0.05, 0.24, 0.05, '#e88ac0');
      block(px, 0.62, pz, 1.5, 1.24, 0.55, 0, false);
      block(px, 0.135, pz - 0.62, 0.9, 0.27, 0.36, 0, false);
      bild(px, 2.0, W_SU - 0.02, Math.PI, 0.8, 0.6, 2, '#a8743a');
    }
    {
      const bx = anW(XL - WD / 2, 0.36, -1), bz = 10.6;
      regalBoden(bx, bz, -Math.PI / 2, 1.6, [0.05, 0.5, 0.95, 1.4, 1.85], 0.36, '#e09a4a');
      for (const y of [0.07, 0.52, 0.97, 1.42]) buecher(bx, y, bz, -Math.PI / 2, 1.5, BUCH);
      ware('kugel', bx, 2.0, bz - 0.4, 0.12, 0.12, 0.12, '#3c86c8');
      ware('zylinder', bx, 1.96, bz + 0.4, 0.07, 0.18, 0.07, '#f2c14e');
    }
    for (const [a, b] of [[-14.6, -12.4], [-10.6, -8.4]]) {
      for (const s of [-1, 1]) deko((s < 0 ? a - 0.18 : b + 0.18), 1.55, W_SU - 0.05, 0.32, 2.0, 0.05, matFor('#e9d45c', 0.9));
      deko((a + b) / 2, 2.62, W_SU - 0.05, b - a + 0.8, 0.05, 0.05, matFor('#7d5bb8', 0.6));
    }
    for (const s of [-1, 1]) deko(W_LI + 0.05, 1.55, s < 0 ? 5.82 : 9.98, 0.05, 2.0, 0.32, matFor('#e9d45c', 0.9));
    deko(W_LI + 0.05, 2.62, 7.9, 0.05, 0.05, 4.8, matFor('#7d5bb8', 0.6));
    bild(XL - WD / 2 - 0.01, 1.9, 3.2, -Math.PI / 2, 0.7, 0.9, 3, '#a8743a');
    pflanze(-16.1, 2.3, 1.0, '#e84a5f');
    {
      const cx = -9.4, cz = 6.3;
      ware('quader', cx, 0.4, cz, 1.2, 0.05, 0.6, '#c98648');
      for (const [dx, dz] of [[-0.52, -0.24], [0.52, -0.24], [-0.52, 0.24], [0.52, 0.24]]) ware('quader', cx + dx, 0.19, cz + dz, 0.06, 0.38, 0.06, '#8a5226');
      ware('quader', cx - 0.2, 0.45, cz, 0.3, 0.04, 0.22, '#e84a5f', 0, 0.3, 0);
      ware('zylinder', cx + 0.3, 0.47, cz + 0.05, 0.06, 0.08, 0.06, '#f4f1ea');
      block(cx, 0.21, cz, 1.2, 0.42, 0.6, 0, false);
    }
    {
      const hx = -15.3, hz = 6.9;
      ware('zylinder', hx, 0.12, hz, 0.48, 0.24, 0.48, '#c62828');
      ware('zylinder', hx, 0.2, hz, 0.38, 0.1, 0.38, '#f2c14e');
      ware('kugel', hx + 0.15, 0.3, hz - 0.1, 0.08, 0.08, 0.08, '#57b26a');
      rolle(hx, 0.13, hz, 0.48, 0.26, false);
    }
    pflanze(-5.6, 3.0, 1.0, '#3c86c8', '#f2c14e');
    if (!W) pflanze(-6.4, 11.9, 1.6, '#e84a5f');
    {
      ware('quader', -12.6, 0.2, 10.9, 0.6, 0.4, 0.45, '#e84a3a');
      ware('quader', -12.6, 0.42, 10.9, 0.64, 0.05, 0.49, '#f2c14e');
      ware('kugel', -11.9, 0.15, 11.7, 0.15, 0.15, 0.15, '#3c86c8');
      rolle(-11.9, 0.15, 11.7, 0.15, 0.3, false);
      block(-12.6, 0.22, 10.9, 0.64, 0.44, 0.49, 0, false);
    }
  }

  {
    lampe(-2.1, 7.0, 'kron', 0.35);
    teppich(-2.1, 7.2, 1.4, 9.6, laeuferMat);
    teppich(-2.1, 12.2, 1.3, 0.8, matFor('#58b05a', 0.95));
    {
      const sx = anW(XD - WD / 2, 0.5, -1), sz = 10.6;
      kasten(sx, sz, -Math.PI / 2, 1.5, 0.82, 0.5, '#e09a4a', '#3c86c8', '#f2c14e');
      ware('zylinder', sx, 0.9, sz - 0.4, 0.2, 0.08, 0.2, '#f4f1ea');
      for (const [dx, dz, f] of [[0.05, -0.4, '#e84a5f'], [-0.05, -0.48, '#f2c14e'], [0, -0.3, '#57b26a']]) ware('kugel', sx + dx, 0.97, sz + dz, 0.07, 0.07, 0.07, f);
      ware('zylinder', sx, 0.98, sz + 0.4, 0.11, 0.16, 0.11, '#f2c14e');
      for (let i = 0; i < 6; i++) ware('kugel', sx + (rnd() - 0.5) * 0.18, 1.12 + rnd() * 0.1, sz + 0.4 + (rnd() - 0.5) * 0.18, 0.06, 0.06, 0.06, '#e84a3a');
      bild(XD - WD / 2 - 0.01, 1.95, sz, -Math.PI / 2, 0.8, 0.6, 5, '#7d5bb8');
    }
    {
      const x = -3.9, z = 12.15;
      ware('zylinder', x, 0.03, z, 0.22, 0.06, 0.22, '#3a3a40');
      ware('zylinder', x, 0.95, z, 0.03, 1.9, 0.03, '#3a3a40');
      for (let i = 0; i < 4; i++) ware('zylinder', x + Math.cos(i * 1.57) * 0.12, 1.78, z + Math.sin(i * 1.57) * 0.12, 0.015, 0.3, 0.015, '#3a3a40', 0, i * 1.57, 0.7);
      ware('quader', x + 0.08, 1.45, z - 0.06, 0.26, 0.6, 0.1, '#e84a5f', -0.1, 0, 0);
      ware('quader', x - 0.08, 1.55, z + 0.05, 0.22, 0.4, 0.08, '#3c86c8', 0.1, 0, 0);
      rolle(x, 0.95, z, 0.2, 1.9, true);
    }
    {
      const bx = anW(XL + WD / 2, 0.4, 1), bz = 10.4;
      kasten(bx, bz, Math.PI / 2, 1.2, 0.5, 0.4, '#b39ad6', '#c9b6e6', '#7d5bd6');
      for (const [dz, f] of [[-0.35, '#e84a5f'], [-0.05, '#2a2a30'], [0.3, '#3c86c8']]) ware('quader', bx + 0.05, 0.56, bz + dz, 0.22, 0.1, 0.12, f);
      bild(XL + WD / 2 + 0.01, 1.85, bz, Math.PI / 2, 0.55, 0.7, 6, '#7d5bb8');
    }
    {
      const ux = -0.2, uz = 12.3;
      ware('zylinder', ux, 0.3, uz, 0.15, 0.6, 0.15, '#3c86c8');
      for (const [dx, dz, f] of [[0.04, 0.02, '#e84a5f'], [-0.05, -0.03, '#f2c14e']]) ware('zylinder', ux + dx, 0.75, uz + dz, 0.02, 0.9, 0.02, f, 0.06, 0, 0.05);
      rolle(ux, 0.6, uz, 0.15, 1.2, false);
    }
    {
      const gx = anW(XL + WD / 2, 0.6, 1), gz = 3.2;
      kasten(gx, gz, Math.PI / 2, 1.6, 2.1, 0.6, '#e09a4a', '#f0b26a', '#7d5bd6');
    }
    {
      const tx = anW(XD - WD / 2, 0.4, -1), tz = 3.0;
      ware('quader', tx, 0.72, tz, 0.4, 0.04, 0.8, '#a8743a');
      for (const [dx, dz] of [[-0.15, -0.34], [0.15, -0.34], [-0.15, 0.34], [0.15, 0.34]]) ware('quader', tx + dx, 0.36, tz + dz, 0.04, 0.72, 0.04, '#8a5226');
      ware('quader', tx, 0.8, tz - 0.1, 0.22, 0.1, 0.3, '#e84a3a');
      ware('quader', tx, 0.865, tz - 0.1, 0.08, 0.04, 0.32, '#c62828');
      ware('quader', tx, 0.78, tz + 0.2, 0.2, 0.04, 0.26, '#f4f1ea');
      block(tx, 0.38, tz, 0.4, 0.76, 0.8, 0, false);
      bild(XD - WD / 2 - 0.01, 1.9, tz, -Math.PI / 2, 0.55, 0.7, 9, '#7d5bb8');
    }
    pflanze(-0.35, 4.7, 1.2, '#f2c14e', '#e84a3a');
  }

  {
    const MX = 5.2;
    lampe(MX, 7.4, 'kron', 0.4);
    teppich(MX, 7.4, 3.8, 3.0, rotTeppichMat);
    deko(MX, 0.745, 7.4, 2.2, 0.05, 1.2, matFor('#a8743a', 0.8));
    deko(MX, 0.68, 7.4, 2.3, 0.14, 1.3, matFor('#f3e3b8', 0.95));
    for (const [dx, dz] of [[-0.95, -0.45], [0.95, -0.45], [-0.95, 0.45], [0.95, 0.45]]) ware('quader', MX + dx, 0.36, 7.4 + dz, 0.08, 0.72, 0.08, '#8a5226');
    block(MX, 0.385, 7.4, 2.32, 0.77, 1.32, 0, false);
    for (const dx of [-0.6, 0.6]) {
      stuhl(MX + dx, 6.68, 0, '#c62828', true);
      stuhl(MX + dx, 8.12, Math.PI, '#c62828', true);
    }
    stuhl(MX - 1.24, 7.4, Math.PI / 2, '#c62828', true);
    stuhl(MX + 1.24, 7.4, -Math.PI / 2, '#c62828', true);
    for (let i = 0; i < 3; i++) ware('zylinder', MX - 0.6 + i * 0.6, 0.8, 7.4, 0.12, 0.02, 0.12, '#f4f1ea');
    ware('zylinder', MX, 0.86, 7.4, 0.16, 0.14, 0.16, '#3c86c8');
    for (let i = 0; i < 5; i++) ware('kugel', MX + (rnd() - 0.5) * 0.2, 0.98, 7.4 + (rnd() - 0.5) * 0.2, 0.06, 0.06, 0.06, '#f2c14e');
    block(MX, 0.92, 7.4, 0.36, 0.3, 0.36, 0, true);
    {
      const sz = anW(ZF2 + WD / 2, 0.5, 1);
      kasten(MX, sz, 0, 2.4, 0.9, 0.5, '#3c6fc8', '#5a90e0', '#f4f1ea');
      ware('quader', MX, 0.92, sz, 2.5, 0.05, 0.56, '#7d5bd6');
      ware('zylinder', MX - 0.8, 0.97, sz, 0.2, 0.06, 0.2, '#f4f1ea');
      for (const [dx, dz, f] of [[-0.05, 0.03, '#e84a5f'], [0.06, -0.02, '#f2c14e'], [0.0, -0.06, '#57b26a']]) ware('kugel', MX - 0.8 + dx, 0.99, sz + dz, 0.06, 0.025, 0.06, f);
      ware('zylinder', MX + 0.8, 0.95, sz, 0.12, 0.02, 0.12, '#e88ac0');
      bild(MX, 1.95, ZF2 + WD / 2 + 0.01, 0, 1.3, 0.75, 1, '#a8743a');
    }
    {
      const x = anW(XK - WD / 2, 0.55, -1), z = 3.6;
      ware('quader', x, 1.0, z, 0.55, 2.0, 1.2, '#a8743a');
      ware('quader', x - 0.28, 0.4, z, 0.02, 0.6, 1.05, '#c98648');
      ware('quader', x - 0.285, 1.42, z, 0.02, 1.05, 1.05, '#d8eef8');
      for (const y of [1.0, 1.4, 1.8]) {
        ware('quader', x - 0.05, y, z, 0.45, 0.03, 1.1, '#8a5a30');
        for (let i = 0; i < 4; i++) ware('zylinder', x - 0.1, y + 0.11, z - 0.4 + i * 0.27, 0.1, 0.02, 0.1, ['#f4f1ea', '#3c86c8', '#f4f1ea', '#e84a5f'][i], 0, 0, Math.PI / 2);
      }
      block(x, 1.0, z, 0.55, 2.0, 1.2, 0, false);
    }
    {
      const bx = 8.5, bz = 5.4;
      ware('quader', bx, 0.42, bz, 0.8, 0.04, 0.45, '#c8ccd2');
      ware('quader', bx, 0.82, bz, 0.8, 0.04, 0.45, '#c8ccd2');
      for (const [dx, dz] of [[-0.38, -0.2], [0.38, -0.2], [-0.38, 0.2], [0.38, 0.2]]) ware('quader', bx + dx, 0.45, bz + dz, 0.03, 0.9, 0.03, '#a8acb2');
      for (const [dx, f] of [[-0.25, '#57b26a'], [-0.05, '#c62828'], [0.15, '#f2c14e']]) ware('zylinder', bx + dx, 0.98, bz, 0.05, 0.28, 0.05, f);
      block(bx, 0.45, bz, 0.8, 0.9, 0.45, 0, false);
    }
    {
      const wz = anW(W_SU, 0.5, -1);
      ware('quader', MX, 0.23, wz, 2.6, 0.46, 0.5, '#7d5bd6');
      ware('quader', MX, 0.5, wz - 0.02, 2.6, 0.08, 0.52, '#f2c14e');
      block(MX, 0.27, wz, 2.6, 0.54, 0.5, 0, false);
    }
    pflanze(1.15, 12.15, 1.1, '#e84a5f');
    {
      const ax = anW(XD + WD / 2, 0.5, 1), az = 10.4;
      kasten(ax, az, Math.PI / 2, 1.3, 0.75, 0.5, '#3c6fc8', '#5a90e0', '#f4f1ea');
      ware('quader', ax, 1.12, az, 0.46, 0.7, 1.24, '#8fd8f0');
      ware('quader', ax, 0.8, az, 0.47, 0.06, 1.26, '#2a2a30');
      ware('quader', ax, 1.49, az, 0.47, 0.05, 1.26, '#2a2a30');
      ware('quader', ax, 0.86, az, 0.4, 0.06, 1.18, '#f2d78a');
      for (const [dy, dz, f] of [[1.05, -0.3, '#ff8c42'], [1.2, 0.1, '#f2c14e'], [0.98, 0.35, '#e84a5f'], [1.3, -0.1, '#d15fb8']]) ware('kugel', ax, dy, az + dz, 0.05, 0.035, 0.07, f);
      for (const dz of [-0.4, 0.45]) ware('kegel', ax, 0.98, az + dz, 0.05, 0.25, 0.05, '#3f8a3a');
      block(ax, 0.78, az, 0.5, 1.56, 1.34, 0, false);
    }
    {
      const ux = 1.5, uz = anW(ZF2 + WD / 2, 0.45, 1);
      ware('quader', ux, 1.05, uz, 0.6, 2.1, 0.45, '#8a5226');
      ware('quader', ux, 2.25, uz, 0.66, 0.3, 0.5, '#a8743a');
      ware('zylinder', ux, 1.7, uz + 0.235, 0.2, 0.02, 0.2, '#f4f1ea', Math.PI / 2, 0, 0);
      ware('quader', ux, 1.7, uz + 0.25, 0.02, 0.15, 0.01, '#2a2a30');
      ware('quader', ux, 0.9, uz + 0.235, 0.04, 0.6, 0.02, '#f2c14e');
      ware('zylinder', ux, 0.62, uz + 0.235, 0.1, 0.02, 0.1, '#f2c14e', Math.PI / 2, 0, 0);
      block(ux, 1.2, uz, 0.66, 2.4, 0.5, 0, false);
    }
    {
      ohrensessel(8.2, 10.6, -Math.PI * 0.8, '#d9894a');
      beistelltisch(8.9, 11.9, '#b39ad6', true, '#f29a4a');
    }
  }

  {
    lampe(13.4, 8.6, 'haenge', 0.4);
    const unten = '#ec9ac0', oben = '#b39ad6';
    const ox = anW(W_RE, 0.6, -1);
    {
      const fz = anW(ZKW + WD / 2, 0.8, 1), fx = anW(W_RE, 0.72, -1);
      ware('quader', fx, 0.95, fz, 0.72, 1.9, 0.8, '#5fb85a');
      ware('quader', fx - 0.37, 1.25, fz, 0.02, 0.02, 0.76, '#3f8a3a');
      ware('quader', fx - 0.38, 1.5, fz + 0.3, 0.04, 0.5, 0.04, '#e8eef2');
      ware('quader', fx - 0.38, 0.7, fz + 0.3, 0.04, 0.4, 0.04, '#e8eef2');
      for (let i = 0; i < 6; i++) ware('quader', fx - 0.375, 1.4 + Math.floor(i / 3) * 0.3, fz - 0.2 + (i % 3) * 0.16, 0.02, 0.1, 0.1, ['#e84a5f', '#f2c14e', '#3c86c8', '#f4f1ea', '#d15fb8', '#ff8c42'][i]);
      block(fx, 0.95, fz, 0.72, 1.9, 0.8, 0, false);
    }
    const OST = [[5.75, 'schrank', true], [6.65, 'herd'], [7.55, 'schrank'], [8.45, 'schrank'], [9.35, 'schrank'], [10.25, 'schrank'], [11.15, 'schrank', true], [12.05, 'schrank', true]];
    for (const [z, art, hoch] of OST) {
      if (art === 'herd') {
        ware('quader', ox, 0.45, z, 0.6, 0.9, 0.86, '#7ccf6a');
        ware('quader', ox - 0.31, 0.4, z, 0.02, 0.5, 0.62, '#4a4f58');
        ware('quader', ox, 0.92, z, 0.6, 0.04, 0.86, '#3a3a40');
        for (const [dx, dz] of [[-0.12, -0.18], [0.12, -0.18], [-0.12, 0.18], [0.12, 0.18]]) ware('zylinder', ox + dx, 0.95, z + dz, 0.09, 0.02, 0.09, '#1c1c20');
        ware('quader', W_RE - 0.07, 1.1, z, 0.14, 0.3, 0.86, '#7ccf6a');
        block(anW(W_RE, 0.22, -1), 1.3875, z, 0.22, 0.975, 0.86, 0, true);
        ware('quader', W_RE - 0.2, 2.0, z, 0.4, 0.25, 0.9, '#c8ccd2');
        ware('quader', W_RE - 0.1, 2.75, z, 0.2, 1.3, 0.3, '#c8ccd2');
        block(ox, 0.45, z, 0.6, 0.9, 0.92, 0, false);
        block(anW(W_RE, 0.48, -1), 2.0, z, 0.48, 0.25, 0.9, 0, true);
        block(anW(W_RE, 0.28, -1), 2.75, z, 0.28, 1.3, 0.3, 0, true);
      } else {
        kasten(ox, z, -Math.PI / 2, 0.88, 0.86, 0.6, unten, '#f6b2d2', '#3c86c8');
        if (hoch) {
          ware('quader', W_RE - 0.18, 2.25, z, 0.36, 0.7, 0.86, oben);
          ware('quader', W_RE - 0.37, 2.25, z, 0.02, 0.6, 0.76, '#c9b6e6');
          ware('kugel', W_RE - 0.39, 2.0, z + 0.3, 0.03, 0.03, 0.03, '#3c86c8');
          block(anW(W_RE, 0.36, -1), 2.25, z, 0.36, 0.7, 0.86, 0, true);
        }
      }
    }
    deko(ox - 0.02, 0.9, 9.125, 0.68, 0.06, 7.61, matFor('#9fc0e0', 0.6));
    block(ox - 0.02, 0.9, 9.125, 0.68, 0.06, 7.61, 0, false);
    block(anW(W_RE, 0.12, -1), 2.125, 8.765, 0.12, 2.55, 8.33, 0, true);
    for (const s2 of [-1, 1]) deko(W_RE - 0.05, 1.8, 9.0 + s2 * 1.62, 0.05, 1.3, 0.34, matFor('#f2e27a', 0.9));
    {
      const sz = anW(W_SU, 0.6, -1);
      for (const x of [11.4, 12.3, 13.2, 14.1, 15.0]) kasten(x, sz, Math.PI, 0.88, 0.86, 0.6, unten, '#f6b2d2', '#3c86c8');
      kasten(15.92, sz, Math.PI, 0.84, 0.86, 0.6, unten, '#f6b2d2', '#3c86c8');
      deko(13.585, 0.9, sz - 0.02, 5.37, 0.06, 0.68, matFor('#9fc0e0', 0.6));
      block(13.585, 0.9, sz - 0.02, 5.37, 0.06, 0.68, 0, false);
      block(16.6, 0.45, 12.68, 0.6, 0.9, 0.42, 0, false);
      block(13.895, 2.125, anW(W_SU, 0.12, -1), 5.91, 2.55, 0.12, 0, true);
      ware('quader', 13.8, 0.9, sz - 0.05, 0.9, 0.06, 0.5, '#c8ccd2');
      ware('quader', 13.8, 0.88, sz - 0.05, 0.8, 0.1, 0.4, '#9aa2ac');
      ware('zylinder', 13.8, 1.15, W_SU - 0.15, 0.025, 0.4, 0.025, '#c8ccd2');
      ware('quader', 13.8, 1.32, W_SU - 0.22, 0.03, 0.03, 0.18, '#c8ccd2');
      block(13.8, 1.15, anW(W_SU, 0.4, -1), 0.1, 0.45, 0.4, 0, true);
      const mz = W_SU - 0.18;
      ware('quader', 11.6, 1.08, mz, 0.5, 0.3, 0.35, '#f4f1ea');
      ware('quader', 11.6, 1.08, mz - 0.18, 0.32, 0.2, 0.02, '#2a2a30');
      block(11.6, 1.08, anW(W_SU, 0.45, -1), 0.5, 0.3, 0.45, 0, true);
      ware('quader', 12.4, 1.02, W_SU - 0.09, 0.26, 0.18, 0.16, '#c8ccd2');
      block(12.4, 1.02, anW(W_SU, 0.26, -1), 0.26, 0.18, 0.26, 0, true);
      ware('zylinder', 15.1, 1.03, W_SU - 0.09, 0.08, 0.2, 0.08, '#3c86c8');
      for (let i = 0; i < 3; i++) ware('zylinder', 14.45 + i * 0.18, 0.93 + (0.16 - i * 0.03) / 2, W_SU - 0.09, 0.07, 0.16 - i * 0.03, 0.07, '#e88ac0');
      block(14.78, 1.03, anW(W_SU, 0.26, -1), 0.8, 0.2, 0.26, 0, true);
      for (const s of [-1, 1]) deko(13.8 + s * 1.62, 1.8, W_SU - 0.05, 0.34, 1.3, 0.05, matFor('#f2e27a', 0.9));
    }
    {
      const px = anW(XK + WD / 2, 0.55, 1), pz = 11.6;
      ware('quader', px, 1.05, pz, 0.55, 2.1, 1.2, oben);
      for (const s of [-1, 1]) {
        ware('quader', px + 0.28, 1.05, pz + s * 0.3, 0.02, 1.95, 0.56, '#c9b6e6');
        ware('kugel', px + 0.3, 1.05, pz + s * 0.06, 0.03, 0.03, 0.03, '#3c86c8');
      }
      block(px, 1.05, pz, 0.55, 2.1, 1.2, 0, false);
    }
    {
      ware('quader', XK + WD / 2 + 0.06, 1.55, 5.4, 0.1, 0.3, 0.18, '#f08a3a');
      ware('quader', XK + WD / 2 + 0.12, 1.6, 5.4, 0.06, 0.08, 0.22, '#f08a3a');
      ware('faden', XK + WD / 2 + 0.09, 1.25, 5.48, 0.006, 0.4, 0.006, '#2a2a30');
      bild(XK + WD / 2 + 0.01, 1.85, 10.7, Math.PI / 2, 0.6, 0.6, 13, '#7d5bb8');
      ware('quader', XK + WD / 2 + 0.02, 1.75, 6.1, 0.03, 0.6, 0.8, '#c49a62');
      for (let i = 0; i < 5; i++) ware('quader', XK + WD / 2 + 0.04, 1.6 + (i % 2) * 0.22, 5.85 + i * 0.12, 0.02, 0.14, 0.1, ['#f4f1ea', '#f2c14e', '#8fd0f0', '#ff9fc8', '#f4f1ea'][i]);
    }
    rundTisch(13.0, 8.8, 0.75, '#4f6fc8', '#2f3f8a');
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      stuhl(13.0 + Math.cos(a) * 0.9, 8.8 + Math.sin(a) * 0.9, -a - Math.PI / 2, '#f08a3a', false);
    }
    {
      ware('zylinder', 10.6, 0.3, 5.2, 0.18, 0.6, 0.18, '#57b26a');
      ware('zylinder', 10.6, 0.62, 5.2, 0.19, 0.04, 0.19, '#3f8a3a');
      rolle(10.6, 0.32, 5.2, 0.19, 0.64, false);
    }
  }

  {
    lampe(13.4, 3.0, 'haenge', 0.3);
    const wx = anW(W_RE, 0.7, -1);
    for (const [z, f] of [[1.97, '#f4f1ea'], [2.65, '#e8eef2']]) {
      ware('quader', wx, 0.45, z, 0.7, 0.9, 0.7, f);
      ware('zylinder', wx - 0.36, 0.48, z, 0.2, 0.02, 0.2, '#9fc0e0', 0, 0, Math.PI / 2);
      ware('zylinder', wx - 0.37, 0.48, z, 0.15, 0.02, 0.15, '#4a5058', 0, 0, Math.PI / 2);
      ware('quader', wx - 0.2, 0.86, z, 0.25, 0.06, 0.5, '#c8ccd2');
      block(wx, 0.55, z, 0.7, 1.1, 0.7, 0, false);
    }
    ware('quader', wx, 1.0, 2.31, 0.66, 0.2, 1.4, '#f4f1ea');
    {
      const rx = anW(XK + WD / 2, 0.35, 1), rz = 3.0;
      regalBoden(rx, rz, Math.PI / 2, 1.6, [0.05, 0.6, 1.15, 1.7], 0.35, '#f4f1ea');
      for (const y of [0.62, 1.17]) for (let i = 0; i < 5; i++) ware('zylinder', rx, y + 0.12, rz - 0.6 + i * 0.3, 0.07, 0.24, 0.07, BUCH[(i + (y > 1 ? 4 : 0)) % 9]);
      for (let i = 0; i < 3; i++) ware('quader', rx, 0.2, rz - 0.5 + i * 0.5, 0.3, 0.3, 0.4, ['#3c86c8', '#f2c14e', '#e84a5f'][i]);
    }
    {
      ware('zylinder', 13.2, 0.22, 2.6, 0.3, 0.44, 0.3, '#f2c14e');
      for (let i = 0; i < 5; i++) ware('quader', 13.2 + (rnd() - 0.5) * 0.3, 0.46, 2.6 + (rnd() - 0.5) * 0.3, 0.3, 0.06, 0.24, BUCH[i], 0, rnd() * 3, 0.2);
      rolle(13.2, 0.22, 2.6, 0.3, 0.44, false);
    }
  }

  {
    lampe(13.4, -3.5, 'haenge', 0.35);
    lampe(13.4, -9.5, 'haenge', 0.35);
    {
      const ax = 13.3, az = -6.7;
      const lack = '#4f9fc8';
      ware('quader', ax, 0.45, az, 4.3, 0.55, 1.75, lack);
      ware('quader', ax - 0.2, 0.95, az, 2.2, 0.5, 1.6, lack);
      ware('quader', ax - 0.2, 0.98, az, 2.0, 0.42, 1.62, '#bfe2f5');
      ware('quader', ax - 0.2, 1.22, az, 2.1, 0.06, 1.5, lack);
      for (const [dx, dz] of [[-1.35, -0.85], [1.35, -0.85], [-1.35, 0.85], [1.35, 0.85]]) ware('zylinder', ax + dx, 0.32, az + dz, 0.32, 0.22, 0.32, '#22242a', Math.PI / 2, 0, 0);
      for (const s of [-1, 1]) ware('quader', ax + 2.16, 0.55, az + s * 0.6, 0.03, 0.14, 0.32, '#fff2b0');
      ware('quader', ax + 2.18, 0.4, az, 0.04, 0.12, 1.5, '#c8ccd2');
      ware('quader', ax - 2.18, 0.4, az, 0.04, 0.12, 1.5, '#c8ccd2');
      block(ax, 0.48, az, 4.3, 0.96, 1.95, 0, false);
      block(ax - 0.2, 1.08, az, 2.2, 0.3, 1.6, 0, false);
    }
    {
      const bx = anW(XK + WD / 2, 0.66, 1), bz = -11.0;
      ware('quader', bx, 0.85, bz, 0.66, 0.08, 2.4, '#b07a46');
      for (const dz of [-1.1, 1.1]) ware('quader', bx, 0.42, bz + dz, 0.6, 0.84, 0.08, '#8a5a30');
      ware('quader', XK + WD / 2 + 0.02, 1.75, bz, 0.04, 1.2, 2.3, '#c9a06a');
      for (let i = 0; i < 9; i++) ware('quader', XK + WD / 2 + 0.07, 1.4 + (i % 3) * 0.35, bz - 0.9 + Math.floor(i / 3) * 0.8 + (i % 2) * 0.2, 0.05, 0.22, 0.05, ['#e84a5f', '#3c86c8', '#f2c14e', '#57b26a'][i % 4]);
      ware('quader', bx, 0.95, bz + 0.5, 0.3, 0.14, 0.2, '#e84a5f');
      block(bx, 0.45, bz, 0.66, 0.9, 2.4, 0, false);
    }
    {
      const rz = anW(W_NO, 0.5, 1);
      regalBoden(14.4, rz, 0, 1.9, [0.05, 0.65, 1.25], 0.5, '#9a9aa0');
      const FARBEN = ['#e84a5f', '#3c86c8', '#f2c14e', '#57b26a', '#d15fb8', '#ff8c42', '#7d5bd6', '#2bb3a8', '#f4f1ea'];
      let n = 0;
      for (const y of [0.07, 0.67]) {
        for (let i = 0; i < 5; i++) {
          const x = 13.68 + i * 0.36;
          const f = FARBEN[(n++ * 5) % 9];
          ware('zylinder', x, y + 0.14, rz + 0.05, 0.13, 0.26, 0.13, '#d0d4da');
          ware('zylinder', x, y + 0.2, rz + 0.05, 0.135, 0.1, 0.135, f);
          ware('zylinder', x, y + 0.285, rz + 0.05, 0.13, 0.015, 0.13, f);
        }
      }
      for (let i = 0; i < 2; i++) ware('quader', 13.95 + i * 0.9, 1.38, rz + 0.04, 0.75, 0.24, 0.4, '#c49a62');
      block(14.4, 1.38, rz, 1.65, 0.24, 0.5, 0, false);
    }
    {
      ware('quader', 15.9, 0.35, -10.8, 0.6, 0.12, 1.0, '#e84a5f');
      ware('zylinder', 15.9, 0.25, -10.6, 0.2, 0.3, 0.2, '#3a3a40');
      ware('quader', 15.9, 0.75, -11.3, 0.04, 0.9, 0.04, '#3a3a40', -0.4, 0, 0);
      for (const dz of [-0.4, 0.4]) ware('zylinder', 15.9 + 0.2, 0.1, -10.8 + dz, 0.1, 0.06, 0.1, '#1c1c20', 0, 0, Math.PI / 2);
      block(15.9, 0.35, -10.8, 0.6, 0.7, 1.0, 0, false);
    }
    {
      const fx = anW(W_RE, 0.6, -1), fz = anW(W_NO, 0.6, 1);
      for (const dz of [0, 0.56]) {
        ware('zylinder', fx, 0.5, fz + dz, 0.3, 1.0, 0.3, dz ? '#3c86c8' : '#3f8a3a');
        ware('zylinder', fx, 1.02, fz + dz, 0.31, 0.05, 0.31, dz ? '#2f6fb0' : '#2f7030');
      }
      block(fx, 0.52, fz + 0.28, 0.6, 1.04, 1.16, 0, false);
    }
    {
      const sx = anW(XK + WD / 2, 0.5, 1), sz = -3.6;
      regalBoden(sx, sz, Math.PI / 2, 1.6, [0.05, 0.6, 1.15, 1.7], 0.5, '#9a9aa0');
      for (const y of [0.07, 0.62, 1.17]) for (let i = 0; i < 3; i++) ware('quader', sx, y + 0.17, sz - 0.5 + i * 0.5, 0.42, 0.34, 0.44, ['#c49a62', '#d8b27a', '#b58650'][(i + (y * 10 | 0)) % 3]);
    }
    {
      const bx = anW(XK + WD / 2, 0.5, 1), bz = -7.6;
      for (const [dz, f] of [[-0.35, '#e84a5f'], [0.35, '#3c86c8']]) {
        for (const dzz of [-0.55, 0.55]) ware('ring', bx + 0.05, 0.36, bz + dz * 0 + dzz, 0.3, 0.3, 0.3, '#2a2a30', 0, Math.PI / 2, 0);
        ware('quader', bx + 0.05 + dz * 0.4, 0.62, bz, 0.04, 0.05, 1.1, f);
        ware('quader', bx + 0.05 + dz * 0.4, 0.9, bz - 0.4, 0.04, 0.5, 0.04, f, 0.3, 0, 0);
      }
      block(bx, 0.55, bz, 0.5, 1.1, 1.7, 0, false);
    }
    {
      ware('zylinder', 12.4, 0.14, -0.6, 0.36, 0.14, 0.36, '#1c1c20');
      for (let i = 1; i < 4; i++) ware('zylinder', 12.4, 0.14 + i * 0.17, -0.6, 0.36, 0.14, 0.36, '#22242a');
      for (let i = 0; i < 4; i++) ware('zylinder', 12.4, 0.07 + i * 0.17 + 0.08, -0.6, 0.2, 0.02, 0.2, '#6a6e75');
      rolle(12.4, 0.33, -0.6, 0.36, 0.66, false);
    }
    {
      ware('quader', 14.4, 0.45, -2.6, 1.3, 0.9, 0.7, '#f4f1ea');
      ware('quader', 14.4, 0.92, -2.6, 1.32, 0.05, 0.72, '#dfe4ea');
      ware('quader', 14.4, 0.6, -2.96, 0.3, 0.06, 0.02, '#9aa2ac');
      block(14.4, 0.47, -2.6, 1.32, 0.94, 0.72, 0, false);
    }
    {
      for (let i = 0; i < 3; i++) ware('quader', 15.9, 0.25 + i * 0.5, -1.0, 0.7, 0.48, 0.6, '#c49a62', 0, 0.1 * i);
      block(15.9, 0.75, -1.0, 0.72, 1.5, 0.62, 0, false);
    }
  }

  {
    lampe(-4.0, 0, 'haenge', 0.3);
    lampe(4.0, 0, 'haenge', 0.3);
    lampe(-12.0, 0, 'haenge', 0.3);
    teppich(-3.6, 0, 22, 1.3, laeuferMat);
    bild(-14.5, 1.9, ZF1 + WD / 2 + 0.01, 0, 0.8, 0.6, 5, '#7d5bb8');
    bild(-7.6, 1.9, ZF2 - WD / 2 - 0.01, Math.PI, 0.7, 0.55, 3, '#7d5bb8');
    bild(3.0, 1.9, ZF1 + WD / 2 + 0.01, 0, 0.7, 0.55, 15, '#7d5bb8');
    bild(8.6, 1.9, ZF2 - WD / 2 - 0.01, Math.PI, 0.6, 0.6, 14, '#7d5bb8');
    {
      const x = 3.6, z = anW(ZF2 - WD / 2, 0.42, -1);
      ware('quader', x, 0.78, z, 1.2, 0.05, 0.42, '#c98648');
      for (const dx of [-0.52, 0.52]) ware('quader', x + dx, 0.39, z, 0.05, 0.78, 0.36, '#a8743a');
      ware('zylinder', x - 0.3, 0.92, z, 0.08, 0.24, 0.08, '#3c86c8');
      ware('quader', x + 0.25, 0.85, z, 0.24, 0.1, 0.18, '#f08a3a');
      block(x, 0.4, z, 1.2, 0.8, 0.42, 0, false);
    }
    {
      const x = -6.4, z = anW(ZF2 - WD / 2, 0.4, -1);
      ware('quader', x, 0.23, z, 1.4, 0.46, 0.4, '#7d5bd6');
      for (const [dx, f] of [[-0.45, '#e84a5f'], [0, '#f2c14e'], [0.45, '#3c86c8']]) ware('quader', x + dx, 0.5, z, 0.3, 0.06, 0.3, f);
      block(x, 0.23, z, 1.4, 0.46, 0.4, 0, false);
    }
    pflanze(-16.25, -0.85, 1.0, '#3c86c8');
    pflanze(8.4, -0.95, 0.9, '#e84a5f', '#f2c14e');
    {
      ware('quader', -9.8, 0.06, 0.6, 0.5, 0.12, 0.25, '#e84a3a', 0, 0.4);
      for (const [dx, dz] of [[-0.18, 0.08], [0.18, 0.08], [-0.18, -0.08], [0.18, -0.08]]) ware('zylinder', -9.8 + dx * 0.9 + dz * 0.4, 0.05, 0.6 + dz * 0.9 - dx * 0.4, 0.05, 0.05, 0.05, '#1c1c20', Math.PI / 2, 0.4, 0);
    }
  }

  {
    lampe(-12.6, -7.0, 'kron', 0.35);
    const bz = -7.2;
    const bx = anW(W_LI, 2.3, 1);
    ware('quader', bx, 0.25, bz, 2.3, 0.36, 2.0, '#7a4a24');
    ware('quader', bx + 0.05, 0.55, bz, 2.2, 0.24, 1.9, '#f4f1ea');
    ware('quader', bx + 0.35, 0.69, bz, 1.6, 0.06, 1.95, '#7d5bd6');
    for (const s of [-1, 1]) ware('quader', bx - 0.85, 0.74, bz + s * 0.45, 0.4, 0.16, 0.7, '#f4f1ea', 0, 0, 0.3);
    const kx = anW(W_LI, 0.14, 1);
    ware('quader', kx, 1.0, bz, 0.14, 1.5, 2.1, '#7a4a24');
    block(bx, 0.36, bz, 2.3, 0.72, 2.0, 0, false);
    block(kx, 0.75, bz, 0.14, 1.5, 2.1, 0, false);
    for (const s of [-1, 1]) beistelltisch(anW(W_LI, 0.56, 1), bz + s * 1.26, '#a8743a', true, '#d15fb8');
    bild(W_LI + 0.02, 2.2, bz, Math.PI / 2, 1.2, 0.7, 1, '#7d5bb8');
    {
      const tx = bx + 1.15 + 0.25 - 0.02;
      ware('quader', tx, 0.25, bz, 0.5, 0.5, 1.4, '#e09a4a');
      ware('quader', tx, 0.51, bz, 0.52, 0.04, 1.42, '#c98648');
      block(tx, 0.26, bz, 0.5, 0.52, 1.4, 0, false);
    }
    kasten(anW(XM - WD / 2, 0.6, -1), -5.0, -Math.PI / 2, 2.0, 2.1, 0.6, '#b39ad6', '#c9b6e6', '#7d5bd6');
    {
      const tvx = anW(XM - WD / 2, 0.45, -1), tvz = -7.0;
      kasten(tvx, tvz, -Math.PI / 2, 1.2, 0.6, 0.45, '#a8743a', '#c98648', '#f2c14e');
      ware('quader', tvx - 0.02, 0.9, tvz, 0.45, 0.55, 0.65, '#a597d4');
      ware('quader', tvx - 0.25, 0.9, tvz, 0.02, 0.42, 0.5, '#4a5058');
      block(tvx - 0.02, 0.9, tvz, 0.45, 0.6, 0.65, 0, false);
    }
    {
      const dx = -15.0, dz = anW(W_NO, 0.5, 1);
      kasten(dx, dz, 0, 1.6, 0.85, 0.5, '#a8743a', '#c98648', '#f2c14e');
      ware('quader', dx, 1.6, W_NO + 0.03, 0.8, 1.0, 0.02, '#d8eef8');
      ware('quader', dx, 1.6, W_NO + 0.015, 0.9, 1.1, 0.03, '#a8743a');
      block(dx, 1.5, anW(W_NO, 0.14, 1), 0.92, 1.32, 0.14, 0, true);
      ware('zylinder', dx - 0.5, 0.875, dz, 0.08, 0.05, 0.08, '#e88ac0');
      ware('zylinder', dx + 0.45, 0.875, dz, 0.1, 0.05, 0.1, '#f2c14e');
    }
    {
      const vx = -9.8, vz = anW(W_NO, 0.45, 1);
      ware('quader', vx, 0.74, vz, 1.1, 0.05, 0.45, '#f4f1ea');
      for (const s of [-1, 1]) ware('quader', vx + s * 0.4, 0.37, vz, 0.3, 0.74, 0.42, '#e88ac0');
      ware('zylinder', vx, 1.45, W_NO + 0.012, 0.44, 0.02, 0.44, '#f2c14e', Math.PI / 2, 0, 0);
      ware('zylinder', vx, 1.45, W_NO + 0.025, 0.37, 0.01, 0.37, '#d8eef8', Math.PI / 2, 0, 0);
      block(vx, 1.45, anW(W_NO, 0.12, 1), 1.1, 1.4, 0.12, 0, true);
      for (const [ddx, f] of [[-0.3, '#d15fb8'], [0.25, '#3c86c8'], [0.05, '#f2c14e']]) ware('zylinder', vx + ddx, 0.82, vz, 0.04, 0.12, 0.04, f);
      block(vx, 0.38, vz, 1.1, 0.77, 0.45, 0, false);
      ware('zylinder', vx, 0.24, vz + 0.4, 0.2, 0.48, 0.2, '#d15fb8');
      block(vx, 0.24, vz + 0.36, 0.4, 0.48, 0.4, 0, false);
    }
    ohrensessel(-10.6, -3.4, Math.atan2(-5.2, -3.8), '#d15fb8');
    {
      ware('zylinder', -14.0, 0.25, -10.8, 0.25, 0.5, 0.25, '#f2c14e');
      for (let i = 0; i < 4; i++) ware('quader', -14.0 + (rnd() - 0.5) * 0.2, 0.52, -10.8 + (rnd() - 0.5) * 0.2, 0.3, 0.08, 0.2, BUCH[i], 0, rnd() * 3, 0.3);
      rolle(-14.0, 0.25, -10.8, 0.25, 0.5, false);
    }
    teppich(-13.0, -7.2, 3.4, 2.4, matFor('#c9b6e6', 0.95));
    {
      const ex = -11.2, ez = -9.4;
      ware('quader', ex, 0.05, ez, 0.3, 0.1, 1.0, '#3a3a40');
      ware('quader', ex, 0.45, ez - 0.3, 0.06, 0.8, 0.06, '#3a3a40', -0.2, 0, 0);
      ware('quader', ex, 0.75, ez + 0.3, 0.06, 0.7, 0.06, '#3a3a40', 0.3, 0, 0);
      ware('quader', ex, 0.78, ez - 0.32, 0.3, 0.06, 0.22, '#e84a5f');
      ware('quader', ex, 1.15, ez + 0.42, 0.5, 0.04, 0.06, '#3a3a40');
      ware('zylinder', ex, 0.35, ez + 0.1, 0.22, 0.06, 0.22, '#e84a5f', 0, 0, Math.PI / 2);
      block(ex, 0.55, ez, 0.4, 1.1, 1.1, 0, false);
    }
    {
      const sx = XM - WD / 2 - 0.06, sz = -9.5;
      ware('quader', sx - 0.01, 0.95, sz, 0.04, 1.8, 0.6, '#d8eef8', 0, 0, -0.08);
      ware('quader', sx + 0.01, 0.95, sz, 0.04, 1.9, 0.7, '#f2c14e', 0, 0, -0.08);
      block(anW(XM - WD / 2, 0.26, -1), 0.95, sz, 0.26, 1.9, 0.72, 0, true);
    }
    pflanze(-9.2, -2.45, 1.0, '#f4f1ea');
    pflanze(-16.0, -2.55, 1.3, '#57b26a');
  }

  {
    lampe(-6.0, -10.5, 'haenge', 0.3);
    const kleid = ['#e84a5f', '#3c86c8', '#f2c14e', '#57b26a', '#d15fb8', '#ff8c42', '#7d5bd6', '#f4f1ea', '#2a2a30'];
    {
      const rx = anW(XB - WD / 2, 0.5, -1);
      ware('zylinder', rx, 1.8, -10.4, 0.02, 3.6, 0.02, '#c8ccd2', Math.PI / 2, 0, 0);
      for (const z of [-12.2, -8.6]) ware('quader', rx, 0.9, z, 0.04, 1.8, 0.04, '#c8ccd2');
      for (let i = 0; i < 10; i++) {
        const z = -12.0 + i * 0.36;
        const lang = i % 3 === 0;
        ware('quader', rx, lang ? 1.2 : 1.45, z, 0.42, lang ? 1.1 : 0.62, 0.06, kleid[i % 9]);
        ware('faden', rx, 1.75, z, 0.006, 0.1, 0.006, '#8a8f98');
      }
      block(rx, 0.95, -10.4, 0.5, 1.9, 3.7, 0, false);
    }
    {
      const rz = anW(W_NO, 0.4, 1);
      regalBoden(-6.6, rz, 0, 3.0, [0.05, 0.45, 0.85, 1.25, 1.65, 2.05], 0.4, '#f4f1ea');
      for (const y of [0.07, 0.47]) for (let i = 0; i < 6; i++) ware('quader', -7.85 + i * 0.5, y + 0.07, rz, 0.3, 0.13, 0.18, kleid[(i + (y * 10 | 0)) % 9]);
      for (const y of [0.87, 1.27, 1.67]) for (let i = 0; i < 5; i++) ware('quader', -7.8 + i * 0.6, y + 0.12, rz, 0.5, 0.22, 0.3, kleid[(i * 2 + (y * 3 | 0)) % 9]);
    }
    {
      const bz = anW(ZBK - WD / 2, 0.6, -1);
      for (let i = 0; i < 4; i++) ware('quader', -5.6, 0.2 + i * 0.4, bz + (i % 2) * 0.05, 0.6, 0.38, 0.6, ['#c49a62', '#e84a5f', '#3c86c8', '#c49a62'][i]);
      block(-5.6, 0.8, bz, 0.62, 1.6, 0.7, 0, false);
      ware('quader', -7.2, 1.2, ZBK - WD / 2 - 0.03, 0.6, 1.5, 0.04, '#d8eef8');
      ware('quader', -7.2, 1.2, ZBK - WD / 2 - 0.02, 0.7, 1.6, 0.03, '#f2c14e');
      block(-7.2, 1.0, anW(ZBK - WD / 2, 0.14, -1), 0.72, 2.0, 0.14, 0, true);
    }
    {
      ware('quader', -6.6, 0.15, -9.6, 1.0, 0.3, 0.35, '#7d5bd6');
      for (let i = 0; i < 4; i++) ware('quader', -6.95 + i * 0.23, 0.33, -9.6, 0.18, 0.06, 0.28, kleid[i + 2]);
      block(-6.6, 0.16, -9.6, 1.0, 0.32, 0.35, 0, false);
    }
  }

  {
    lampe(-6.0, -4.8, 'haenge', 0.35);
    {
      const wz = anW(ZBK + WD / 2, 0.85, 1), wx = -6.0;
      ware('quader', wx, 0.32, wz, 2.0, 0.64, 0.85, '#f4f1ea');
      ware('quader', wx, 0.58, wz, 1.8, 0.04, 0.68, '#8fd0f0');
      ware('zylinder', wx + 0.75, 0.75, wz - 0.3, 0.03, 0.22, 0.03, '#c8ccd2');
      block(wx, 0.32, wz, 2.0, 0.64, 0.85, 0, false);
      ware('zylinder', wx, 2.25, wz + 0.42, 0.02, 2.0, 0.02, '#c8ccd2', 0, 0, Math.PI / 2);
      for (let i = 0; i < 9; i++) ware('quader', wx - 0.9 + i * 0.225, 1.55, wz + 0.42 + (i % 2) * 0.04, 0.22, 1.35, 0.02, i % 2 ? '#ffd1e6' : '#ffb8d8');
    }
    {
      const tz = -4.0;
      const tank = anW(XB - WD / 2, 0.18, -1);
      ware('quader', tank - 0.2, 0.22, tz, 0.5, 0.44, 0.38, '#f4f1ea');
      ware('zylinder', tank - 0.25, 0.42, tz, 0.22, 0.06, 0.2, '#f4f1ea');
      ware('quader', tank, 0.7, tz, 0.18, 0.5, 0.42, '#f4f1ea');
      block(tank - 0.2, 0.24, tz, 0.5, 0.48, 0.42, 0, false);
      block(tank, 0.55, tz, 0.18, 0.5, 0.42, 0, false);
    }
    {
      const sx = anW(XM + WD / 2, 0.5, 1), sz = -4.6;
      ware('quader', sx, 0.42, sz, 0.5, 0.84, 0.8, '#ec9ac0');
      ware('quader', sx, 0.88, sz, 0.56, 0.06, 0.86, '#f4f1ea');
      ware('zylinder', sx, 0.92, sz, 0.18, 0.03, 0.24, '#bfe2f5');
      ware('quader', XM + WD / 2 + 0.03, 1.65, sz, 0.04, 0.7, 0.6, '#d8eef8');
      ware('quader', XM + WD / 2 + 0.02, 1.65, sz, 0.03, 0.78, 0.68, '#7d5bd6');
      block(anW(XM + WD / 2, 0.14, 1), 1.5, sz, 0.14, 1.2, 0.7, 0, true);
      block(sx, 0.45, sz, 0.5, 0.9, 0.8, 0, false);
    }
    ware('quader', -6.0, 0.012, -4.8, 0.9, 0.02, 0.6, '#7fd6e6');
    {
      const hx = XM + WD / 2 + 0.06;
      ware('zylinder', hx, 1.3, -2.8, 0.015, 0.7, 0.015, '#c8ccd2', Math.PI / 2, 0, 0);
      for (const [dz, f] of [[-0.15, '#f2c14e'], [0.15, '#57b26a']]) ware('quader', hx + 0.02, 1.05, -2.8 + dz, 0.04, 0.5, 0.26, f);
    }
    {
      ware('zylinder', -4.3, 0.25, -6.6, 0.22, 0.5, 0.22, '#7fd6e6');
      ware('zylinder', -4.3, 0.52, -6.6, 0.23, 0.04, 0.23, '#4fb6c6');
      rolle(-4.3, 0.26, -6.6, 0.22, 0.52, false);
    }
  }

  {
    lampe(-0.2, -7.0, 'haenge', 0.35);
    {
      const ex = anW(XB + WD / 2, 0.95, 1), ez = -9.6;
      ware('quader', ex, 0.18, ez, 0.95, 0.06, 2.1, '#e84a3a');
      ware('quader', ex, 1.55, ez, 0.95, 0.06, 2.1, '#e84a3a');
      ware('quader', ex, 0.3, ez, 0.85, 0.16, 1.95, '#3c86c8');
      ware('quader', ex, 1.67, ez, 0.85, 0.16, 1.95, '#f2c14e');
      for (const [dx, dz] of [[-0.45, -1.02], [0.45, -1.02], [-0.45, 1.02], [0.45, 1.02]]) ware('quader', ex + dx, 1.05, ez + dz, 0.07, 2.1, 0.07, '#e84a3a');
      for (let i = 0; i < 5; i++) ware('quader', ex + 0.48, 0.5 + i * 0.28, ez + 0.82, 0.05, 0.04, 0.32, '#f4f1ea');
      ware('quader', ex - 0.2, 1.82, ez - 0.7, 0.35, 0.12, 0.25, '#f4f1ea');
      block(ex, 0.25, ez, 0.95, 0.5, 2.1, 0, false);
      block(ex, 1.55, ez, 0.95, 0.14, 2.1, 0, false);
      for (const [dx, dz] of [[-0.45, -1.02], [0.45, -1.02], [-0.45, 1.02], [0.45, 1.02]]) block(ex + dx, 1.05, ez + dz, 0.08, 2.1, 0.08, 0, true);
    }
    {
      const dx = -0.3, dz = anW(W_NO, 0.75, 1);
      ware('quader', dx, 0.74, dz, 1.6, 0.05, 0.75, '#f08a3a');
      for (const s of [-1, 1]) ware('quader', dx + s * 0.7, 0.37, dz, 0.08, 0.74, 0.7, '#e06a2a');
      ware('quader', dx - 0.3, 0.785, dz, 0.42, 0.03, 0.28, '#3a3a40');
      ware('quader', dx + 0.35, 0.79, dz + 0.1, 0.3, 0.04, 0.22, '#3c86c8');
      block(dx, 0.385, dz, 1.6, 0.77, 0.75, 0, false);
      stuhl(dx, dz + 0.55, Math.PI, '#3c86c8', false);
    }
    {
      const kx = anW(XC - WD / 2, 0.94, -1), kz = -11.4;
      ware('quader', kx, 0.3, kz, 0.9, 0.6, 0.6, '#e84a3a');
      ware('quader', kx, 0.62, kz, 0.94, 0.05, 0.64, '#f2c14e');
      for (const [ddx, ddz, f] of [[-0.2, 0, '#3c86c8'], [0.15, 0.1, '#57b26a']]) ware('quader', kx + ddx, 0.695, kz + ddz, 0.12, 0.1, 0.12, f);
      block(kx, 0.32, kz, 0.94, 0.64, 0.64, 0, false);
    }
    teppich(-0.2, -6.2, 3.2, 2.4, rennbahnMat);
    {
      ware('quader', 0.9, 0.08, -4.4, 0.8, 0.04, 0.22, '#e84a5f', 0, 0.3);
      for (const [ddx, ddz] of [[-0.3, -0.08], [0.3, -0.08], [-0.3, 0.08], [0.3, 0.08]]) ware('zylinder', 0.9 + ddx * 0.95 - ddz * 0.3, 0.04, -4.4 + ddz * 0.95 + ddx * 0.3, 0.035, 0.03, 0.035, '#f4f1ea', Math.PI / 2, 0.3, 0);
    }
    {
      ware('kugel', 1.7, 0.45, -3.3, 0.62, 0.45, 0.62, '#ff8c42');
      rolle(1.7, 0.4, -3.3, 0.55, 0.8, false);
    }
    {
      const tx = -1.9, tz = -5.4;
      ware('kegel', tx, 0.9, tz, 0.85, 1.8, 0.85, '#f2c14e');
      ware('kegel', tx, 1.65, tz, 0.3, 0.5, 0.3, '#e84a5f');
      for (let i = 0; i < 3; i++) ware('zylinder', tx + (i - 1) * 0.1, 1.95, tz, 0.02, 0.5, 0.02, '#8a5226', 0, 0, (i - 1) * 0.3);
      rolle(tx, 0.325, tz, 0.8, 0.65, true);
      rolle(tx, 0.95, tz, 0.45, 0.6, true);
    }
    for (const [x, z, f] of [[-0.9, -8.6, '#e84a5f'], [-0.6, -8.4, '#3c86c8'], [-0.75, -8.75, '#f2c14e'], [-0.7, -8.55, '#57b26a']]) ware('quader', x, 0.05, z, 0.1, 0.1, 0.1, f, 0, rnd() * 3, 0);
    ware('kugel', -1.4, 0.15, -4.0, 0.15, 0.15, 0.15, '#f2c14e');
    rolle(-1.4, 0.15, -4.0, 0.15, 0.3, false);
    {
      const tx = 0.9, tz = -8.2;
      ware('quader', tx, 0.5, tz, 0.9, 0.05, 0.6, '#f2c14e');
      for (const [dx, dz] of [[-0.38, -0.24], [0.38, -0.24], [-0.38, 0.24], [0.38, 0.24]]) ware('quader', tx + dx, 0.25, tz + dz, 0.05, 0.5, 0.05, '#3c86c8');
      for (const [dx, dz, f] of [[-0.2, 0, '#e84a5f'], [0.1, 0.1, '#57b26a'], [0.25, -0.12, '#3c86c8']]) ware('quader', tx + dx, 0.56, tz + dz, 0.12, 0.08, 0.12, f);
      block(tx, 0.26, tz, 0.9, 0.52, 0.6, 0, false);
      for (const s of [-1, 1]) {
        ware('zylinder', tx, 0.15, tz + s * 0.5, 0.17, 0.3, 0.17, s < 0 ? '#e84a5f' : '#57b26a');
        block(tx, 0.15, tz + s * 0.47, 0.34, 0.3, 0.34, 0, false);
      }
    }
    {
      const px = 2.0, pz = -9.6;
      ware('quader', px, 0.08, pz, 0.12, 0.08, 1.0, '#c62828', 0.1, 0, 0);
      ware('quader', px, 0.45, pz, 0.32, 0.36, 0.7, '#f4f1ea');
      ware('quader', px, 0.72, pz - 0.38, 0.26, 0.42, 0.26, '#f4f1ea', -0.4, 0, 0);
      ware('quader', px, 0.66, pz, 0.36, 0.08, 0.3, '#e84a5f');
      for (const s of [-1, 1]) ware('quader', px + s * 0.12, 0.25, pz + s * 0.0, 0.05, 0.3, 0.6, '#f4f1ea');
      block(px, 0.45, pz, 0.4, 0.9, 1.0, 0, false);
    }
    bild(XB + WD / 2 + 0.01, 1.9, -5.5, Math.PI / 2, 0.75, 1.0, 8, '#3c86c8');
    bild(XC - WD / 2 - 0.01, 1.9, -7.5, -Math.PI / 2, 0.9, 0.7, 9, '#3c86c8');
    {
      ware('quader', XC - WD / 2 - 0.03, 2.45, -9.4, 0.04, 0.6, 0.8, '#f4f1ea');
      ware('ring', XC - WD / 2 - 0.25, 2.2, -9.4, 0.2, 0.2, 0.2, '#ff6a2a', Math.PI / 2, 0, 0);
      block(anW(XC - WD / 2, 0.14, -1), 2.3, -9.4, 0.14, 1.2, 1.0, 0, true);
    }
    {
      const rx = anW(XC - WD / 2, 0.32, -1), rz = -4.2;
      regalBoden(rx, rz, -Math.PI / 2, 1.4, [0.05, 0.5, 0.95, 1.4], 0.32, '#f4f1ea');
      for (const y of [0.52, 0.97]) for (let i = 0; i < 4; i++) ware('quader', rx, y + 0.1, rz - 0.5 + i * 0.32, 0.18, 0.18, 0.18, BUCH[i + (y > 0.6 ? 4 : 0)]);
    }
  }

  {
    lampe(6.5, -7.0, 'haenge', 0.35);
    {
      const bx = anW(XK - WD / 2, 2.0, -1), bz = -8.6;
      ware('quader', bx, 0.25, bz, 2.0, 0.34, 1.0, '#f4f1ea');
      ware('quader', bx, 0.5, bz, 1.95, 0.16, 0.98, '#ff9fc8');
      ware('quader', bx + 0.7, 0.62, bz, 0.4, 0.12, 0.7, '#f4f1ea');
      const kx = anW(XK - WD / 2, 0.12, -1);
      ware('quader', kx, 0.85, bz, 0.12, 1.1, 1.05, '#f4f1ea');
      block(bx, 0.29, bz, 2.0, 0.58, 1.0, 0, false);
      block(kx, 0.6, bz, 0.12, 1.2, 1.05, 0, false);
    }
    {
      const rx = anW(XC + WD / 2, 0.34, 1);
      for (const z of [-11.6, -10.22]) {
        regalBoden(rx, z, Math.PI / 2, 1.4, [0.05, 0.45, 0.85, 1.25, 1.65, 2.05], 0.34, '#f4f1ea');
        for (const y of [0.07, 0.47, 0.87, 1.27, 1.67]) buecher(rx, y, z, Math.PI / 2, 1.3, BUCH);
      }
    }
    {
      const kx = 6.2, kz = anW(W_NO, 0.4, 1);
      ware('quader', kx, 0.78, kz, 1.4, 0.1, 0.36, '#2a2a30');
      ware('quader', kx, 0.84, kz + 0.04, 1.3, 0.02, 0.18, '#f4f1ea');
      for (let i = 0; i < 14; i++) ware('quader', kx - 0.58 + i * 0.09, 0.86, kz + 0.06, 0.04, 0.02, 0.1, '#1c1c20');
      for (const s of [-1, 1]) ware('quader', kx + s * 0.6, 0.38, kz, 0.05, 0.76, 0.05, '#2a2a30', 0, 0, s * 0.3);
      block(kx, 0.42, kz, 1.4, 0.84, 0.4, 0, false);
    }
    {
      const px = anW(XC + WD / 2, 1.15, 1), pz = -4.2;
      ware('quader', px, 0.5, pz, 1.15, 1.0, 0.75, '#f6b2d2');
      ware('quader', px, 1.25, pz, 1.2, 0.5, 0.8, '#e84a5f');
      for (let i = 0; i < 4; i++) ware('quader', px - 0.35 + (i % 2) * 0.7, 0.35 + Math.floor(i / 2) * 0.45, pz + 0.38, 0.25, 0.2, 0.02, '#8fd0f0');
      block(px, 0.75, pz, 1.15, 1.5, 0.75, 0, false);
    }
    {
      const ex = 8.0, ez = -2.5;
      for (const s of [-1, 1]) ware('quader', ex + s * 0.22, 0.76, ez - 0.02, 0.05, 1.56, 0.05, '#a8743a', 0.12, 0, s * 0.06);
      ware('quader', ex, 0.725, ez + 0.24, 0.05, 1.494, 0.05, '#a8743a', -0.244, 0, 0);
      ware('quader', ex, 0.86, ez - 0.08, 0.6, 0.04, 0.12, '#a8743a');
      ware('quader', ex, 1.13, ez - 0.02, 0.62, 0.5, 0.03, '#f4f1ea', -0.12, Math.PI, 0);
      const leinwand = new THREE.Mesh(atlasUV(new THREE.PlaneGeometry(0.56, 0.44), 7), atlasMat);
      leinwand.position.set(ex, 1.13, ez - 0.045);
      leinwand.rotation.set(-0.12, Math.PI, 0, 'YXZ');
      K.group.add(leinwand);
      rolle(ex, 0.75, ez + 0.08, 0.38, 1.5, true);
    }
    {
      const tx = 5.6, tz = -6.8;
      ware('zylinder', tx, 0.48, tz, 0.42, 0.04, 0.42, '#f4f1ea');
      ware('zylinder', tx, 0.24, tz, 0.05, 0.48, 0.05, '#e88ac0');
      for (let i = 0; i < 3; i++) ware('zylinder', tx + Math.cos(i * 2.1) * 0.2, 0.53, tz + Math.sin(i * 2.1) * 0.2, 0.06, 0.05, 0.06, '#ff9fc8');
      rolle(tx, 0.25, tz, 0.42, 0.5, false);
      for (const [a, f] of [[0.3, '#d15fb8'], [3.5, '#8fd0f0']]) {
        const cx = tx + Math.cos(a) * 0.55, cz = tz + Math.sin(a) * 0.55;
        ware('quader', cx, 0.26, cz, 0.3, 0.04, 0.3, f);
        for (const [lx, lz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) ware('quader', cx + lx, 0.12, cz + lz, 0.03, 0.24, 0.03, f);
        ware('quader', cx + Math.cos(a) * 0.14, 0.45, cz + Math.sin(a) * 0.14, 0.04, 0.36, 0.3, f, 0, -a, 0);
        block(cx, 0.15, cz, 0.3, 0.3, 0.3, 0, false);
      }
    }
    teppich(6.4, -7.0, 2.8, 2.2, matFor('#f6b2d2', 0.95));
    for (const [x, z, f] of [[7.4, -5.2, '#c98a4a'], [8.4, -6.9, '#f4f1ea'], [4.4, -9.0, '#d15fb8']]) {
      ware('kugel', x, 0.2, z, 0.2, 0.2, 0.2, f);
      ware('kugel', x, 0.46, z, 0.14, 0.14, 0.14, f);
      rolle(x, 0.3, z, 0.2, 0.6, false);
    }
    bild(XC + WD / 2 + 0.01, 1.9, -6.6, Math.PI / 2, 0.8, 0.8, 10, '#d15fb8');
    {
      const sx = anW(XK - WD / 2, 0.6, -1), sz = -5.0;
      kasten(sx, sz, -Math.PI / 2, 1.4, 1.9, 0.6, '#f6b2d2', '#ffd1e6', '#d15fb8');
      bild(XK - WD / 2 - 0.01, 2.45, sz, -Math.PI / 2, 0.6, 0.5, 11, '#d15fb8');
    }
  }

  if (W) {
    const baum = baueTannenbaum({ hoehe: 2.9, topf: false, grob: true, leucht: 2.0, lichtAnzahl: 60, sternLeucht: 1.3, lichtFarben: [0xffe2a0, 0xffd27a, 0xff8a6a, 0x9fd0ff, 0xd8a0ff], kugelFarben: [0xd62b2b, 0xf2b632, 0x2f6fd6, 0xe88ac0, 0x57b26a] });
    const fb = flach(baum, -6.7, 0, 11.3, 0.4);
    fb.liste.forEach((p, i) => glanzPunkt(p.x, p.y, p.z, fb.farben[i]));
    rolle(-6.7, 1.45, 11.3, 1.05, 2.9, true);
    stoppZone(-6.7, 11.3, 0, -1.2, 1.2, -1.2, 1.2, 2.6, 30);
    licht(-6.7, 1.4, 11.3, 3.5, [1.0, 0.8, 0.5], 0.4);
    for (const [a, b, h, f, band] of [[0.4, 0.45, 0.35, '#2f6fd6', '#f2c14e'], [2.2, 0.4, 0.3, '#d62b2b', '#f4efe4'], [3.6, 0.42, 0.36, '#f2c14e', '#d62b2b'], [5.1, 0.35, 0.28, '#57b26a', '#f2c14e']]) {
      const x = -6.7 + Math.cos(a) * 0.62, z = 11.3 + Math.sin(a) * 0.62;
      ware('quader', x, h / 2, z, b, h, b, f, 0, 0);
      ware('quader', x, h / 2, z, b + 0.01, h + 0.01, b * 0.16, band, 0, 0);
    }
    const kx = anW(W_LI, 0.76, 1) + 0.42;
    for (let i = 0; i < 4; i++) {
      const z = 3.95 - 0.75 + i * 0.5;
      ware('quader', kx, 0.98, z, 0.06, 0.28, 0.16, ['#d62b2b', '#2f6fd6', '#57b26a', '#d62b2b'][i]);
      ware('quader', kx, 0.86, z + 0.05, 0.06, 0.08, 0.24, '#f4efe4');
    }
    const kranz = baueKranz({ radius: 0.24, grob: true });
    flach(kranz, -2.1, 1.75, W_SU - 0.12, Math.PI);
    for (let i = 0; i < 14; i++) {
      const x = -16.2 + i * 0.75;
      const y = 3.15 - Math.sin((i % 7) / 7 * Math.PI) * 0.2;
      ware('kugel', x, y, W_SU - 0.15, 0.05, 0.07, 0.05, ['#ff6a6a', '#ffd27a', '#7fd0ff', '#9fe08a'][i % 4]);
      glanzPunkt(x, y, W_SU - 0.15, [0xff6a6a, 0xffd27a, 0x7fd0ff, 0x9fe08a][i % 4]);
    }
    for (const x of [4.6, 5.8]) {
      ware('zylinder', x, 0.95, 7.4, 0.03, 0.26, 0.03, '#f4efe4');
      birne(x, 1.11, 7.4, 0xffc870, 0.8);
      block(x, 0.92, 7.4, 0.08, 0.3, 0.08, 0, true);
    }
  }

  licht(-11.5, 1.6, ZSI - 0.6, 4.0, [0.85, 0.92, 1.0], 0.35);
  licht(-XI + 0.6, 1.6, 7.9, 3.5, [0.85, 0.92, 1.0], 0.3);
  licht(5.2, 1.6, ZSI - 0.6, 3.5, [0.85, 0.92, 1.0], 0.3);
  licht(13.8, 1.6, ZSI - 0.6, 3.0, [0.85, 0.92, 1.0], 0.25);
  licht(XI - 0.6, 1.6, 9.0, 3.5, [0.85, 0.92, 1.0], 0.3);
  licht(-12.3, 1.6, ZNI + 0.6, 3.5, [0.85, 0.92, 1.0], 0.3);
  licht(-0.4, 1.6, ZNI + 0.6, 3.5, [0.85, 0.92, 1.0], 0.3);
  licht(6.4, 1.6, ZNI + 0.6, 3.5, [0.85, 0.92, 1.0], 0.3);

  {
    const glas = new THREE.Mesh(mergeGeometries(SCHEIBEN, false), glasMat);
    glas.userData.nichtBacken = true;
    glas.userData.keinProbe = true;
    K.group.add(glas);
  }

  const spawnPoints = [
    [-9.4, 4.0, 0], [-13.4, 7.0, 0], [-8.0, 10.6, 0], [-10.2, 11.0, 0], [-2.1, 5.0, 0], [-2.1, 9.6, 0], [2.6, 4.6, 0], [7.0, 9.4, 0],
    [14.6, 10.8, 0], [12.0, 6.2, 0], [12.0, 2.4, 0], [13.0, -9.6, 0], [12.6, -3.6, 0], [-14.0, 0, 0], [5.0, 0, 0],
    [-12.0, -6.0, 0], [-13.0, -11.0, 0], [-6.0, -11.2, 0], [-5.6, -4.4, 0], [0.6, -5.8, 0], [-1.0, -9.0, 0], [6.6, -9.6, 0], [7.6, -4.6, 0],
  ];
  const patrol = [
    [-11.0, 2.6], [-9.4, 4.6], [-13.8, 6.6], [-5.6, 7.1], [-12.2, 10.2], [-8.2, 10.4], [-15.2, 10.0], [-5.8, 10.0],
    [-2.1, 2.6], [-2.1, 7.0], [-2.1, 11.4], [-3.8, 7.1], [-0.4, 7.1],
    [1.4, 7.1], [5.2, 4.2], [5.2, 10.4], [2.4, 10.4], [7.0, 10.9], [8.6, 7.6], [2.2, 3.6], [7.6, 3.4],
    [11.2, 8.3], [13.0, 6.4], [14.8, 8.8], [13.0, 11.0], [11.9, 5.5], [15.0, 6.0],
    [11.9, 3.2], [14.6, 3.0], [15.25, 2.3],
    [11.0, 0.0], [11.4, -2.0], [15.25, 0.8], [13.0, -4.4], [11.6, -9.2], [13.2, -10.6], [15.0, -9.0], [16.0, -4.4], [16.1, -6.7],
    [-15.6, 0], [-12.7, 0], [-11.0, 0], [-9.0, 0], [-6.1, 0], [-2.1, 0], [-0.2, 0], [3.0, -0.1], [6.5, 0], [9.2, 0],
    [-12.7, -2.6], [-12.4, -5.0], [-12.4, -9.4], [-15.4, -10.4], [-11.0, -11.4], [-9.4, -10.7], [-10.6, -6.6], [-15.4, -4.4],
    [-7.6, -10.7], [-5.0, -10.4],
    [-6.1, -2.6], [-6.0, -5.4],
    [-0.2, -2.6], [-0.2, -6.4], [0.6, -10.4], [-1.2, -10.6], [2.0, -6.6],
    [6.5, -2.6], [6.4, -5.0], [5.0, -9.6], [7.6, -10.8], [8.6, -6.2], [4.6, -7.8],
  ];

  return B.abschluss({
    name: 'HOUSE',
    bg: W ? 0xc9dcf0 : 0x8cc8f5,
    roofY: H,
    thumb: { pos: [-15.2, 2.7, 12.2], look: [-6.5, 0.8, 4.0] },
    colors: ['#e6a2b8', '#b6a0d8', '#5db5a8', '#d9894a', '#4cae5a', '#3c86c8', '#f2c14e', '#c62828'],
    playArea: { x0: PX0 + 0.2, x1: PX1 - 0.2, z0: PZ0 + 0.2, z1: PZ1 - 0.2 },
    spawnPoints,
    patrol,
    seekerSpawn: [-2.1, 11.2, 0],
    glanzGroesse: 0.3,
    ohneProbe: ['birne', 'faden', 'ring'],
    tick: (dt) => {
      for (const s of SCHNEE) s.userData.tick(dt);
    },
  });
}
