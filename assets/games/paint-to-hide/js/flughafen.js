import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, rnd, winterDeko } from './mapkit.js';
import { baueTannenbaum, baueKranz, baueSchneemann, baueSchneefall, baueGeschenk } from './winter.js';
import { bauHelfer } from './bauhilfen.js';

export function buildAirportMap() {
  const K = createKit();
  const W = winterDeko();
  const XA = 24.0, XI = 23.85;
  const ZNA = -16.0, ZNI = -15.85;
  const ZSA = 16.0, ZSI = 15.85;
  const DE = 7.0, OG = 3.4, DG = 3.1;
  const XG = 6.0, ZG = -7.0;
  const XB = 5.0, ZB = 5.0;
  const WD = 0.3;
  const INNEN = [0.74, 0.74, 0.77];
  const UNTER = [0.6, 0.6, 0.65];
  const AUSSEN = W ? [0.8, 0.84, 0.92] : [0.84, 0.86, 0.88];
  const PX0 = -XI, PX1 = XI, PZ0 = ZNI, PZ1 = ZSI;

  const imHaus = (x, z) => Math.abs(x) < XA && z > ZNA && z < ZSA;
  const aufGalerie = (x, z) => x > XG - 0.05 && z < ZG + 0.05 && imHaus(x, z);
  const bodenBei = (x, y, z) => (y >= OG - 0.1 && aufGalerie(x, z) ? OG : 0);
  const B = bauHelfer(K, { amb: AUSSEN, bodenBei, ambBei: (x, y, z) => (!imHaus(x, z) ? AUSSEN : x > XG && z < ZG && y < DG + 0.05 ? UNTER : INNEN) });
  const { matFor, texMat, glatt, block, rolle, deko, platz, weltUV, flach, flaeche, stoppZone, licht, glanzPunkt, ware, statisch, birne, neueWare } = B;

  const SCHEIBEN = [];
  const SCHNEE = [];
  const rgb = (r, g, b, k) => 'rgb(' + ((r * k) | 0) + ',' + ((g * k) | 0) + ',' + ((b * k) | 0) + ')';

  neueWare('blatt', new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), false);
  neueWare('rund16', new THREE.CylinderGeometry(1, 1, 1, 16), undefined, true);
  neueWare('kuppel', new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), undefined, true);
  neueWare('konus16', new THREE.CylinderGeometry(0.42, 1, 1, 16), undefined, true);
  neueWare('aq', new THREE.BoxGeometry(1, 1, 1), undefined, true);
  neueWare('flasche', new THREE.CylinderGeometry(1, 1, 1, 6), undefined, true);
  neueWare('ar', new THREE.CylinderGeometry(1, 1, 1, 16), undefined, true);
  neueWare('az', new THREE.CylinderGeometry(1, 1, 1, 8), undefined, true);
  neueWare('ak', new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), undefined, true);
  neueWare('ako', new THREE.CylinderGeometry(0.42, 1, 1, 16), undefined, true);
  neueWare('ake', new THREE.ConeGeometry(1, 1, 8), undefined, true);

  const SCHRIFT = 'px Arial, Helvetica, sans-serif';
  const passend = (c, text, x, y, maxB, gr, farbe, ausr) => {
    let g = gr;
    c.font = 'bold ' + g + SCHRIFT;
    while (g > 7 && c.measureText(text).width > maxB) {
      g -= 1;
      c.font = 'bold ' + g + SCHRIFT;
    }
    c.fillStyle = farbe;
    c.textAlign = ausr || 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y);
  };
  const pfeil = (c, x, y, s, links, farbe) => {
    const d = links ? -1 : 1;
    c.fillStyle = farbe;
    c.beginPath();
    c.moveTo(x + d * s, y);
    c.lineTo(x, y - s * 0.8);
    c.lineTo(x, y - s * 0.3);
    c.lineTo(x - d * s, y - s * 0.3);
    c.lineTo(x - d * s, y + s * 0.3);
    c.lineTo(x, y + s * 0.3);
    c.lineTo(x, y + s * 0.8);
    c.closePath();
    c.fill();
  };
  const flieger = (c, x, y, s, w, farbe) => {
    c.save();
    c.translate(x, y);
    c.rotate(w);
    c.fillStyle = farbe;
    c.beginPath();
    c.ellipse(0, 0, s, s * 0.16, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(s * 0.25, 0);
    c.lineTo(-s * 0.2, -s * 0.95);
    c.lineTo(-s * 0.42, -s * 0.95);
    c.lineTo(-s * 0.15, 0);
    c.lineTo(-s * 0.42, s * 0.95);
    c.lineTo(-s * 0.2, s * 0.95);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-s * 0.7, 0);
    c.lineTo(-s * 0.92, -s * 0.38);
    c.lineTo(-s * 1.0, -s * 0.38);
    c.lineTo(-s * 0.9, 0);
    c.lineTo(-s * 1.0, s * 0.38);
    c.lineTo(-s * 0.92, s * 0.38);
    c.closePath();
    c.fill();
    c.restore();
  };
  const symbol = (c, art, x, y, f, bg) => {
    c.fillStyle = f;
    if (art === 'l' || art === 'r') pfeil(c, x, y, 20, art === 'l', f);
    else if (art === 'f') flieger(c, x, y, 22, -0.6, f);
    else if (art === 'k') {
      c.fillRect(x - 15, y - 10, 30, 22);
      c.fillRect(x - 6, y - 17, 12, 4);
      c.fillRect(x - 6, y - 17, 3, 8);
      c.fillRect(x + 3, y - 17, 3, 8);
      c.fillStyle = bg;
      c.fillRect(x - 8, y - 8, 3, 18);
      c.fillRect(x + 5, y - 8, 3, 18);
    } else if (art === 'c') {
      c.fillRect(x - 13, y - 8, 20, 20);
      c.strokeStyle = f;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x + 9, y + 2, 6, -1.4, 1.4);
      c.stroke();
      c.fillRect(x - 17, y + 13, 28, 3);
    } else if (art === 'i') {
      c.beginPath();
      c.arc(x, y, 18, 0, Math.PI * 2);
      c.fill();
      passend(c, 'i', x, y + 1, 30, 28, bg);
    } else if (art === 's') {
      c.beginPath();
      c.moveTo(x, y - 18);
      c.lineTo(x + 15, y - 11);
      c.lineTo(x + 12, y + 8);
      c.lineTo(x, y + 18);
      c.lineTo(x - 12, y + 8);
      c.lineTo(x - 15, y - 11);
      c.closePath();
      c.fill();
    } else if (art === 'w') {
      for (const dx of [-11, 11]) {
        c.beginPath();
        c.arc(x + dx, y - 12, 5, 0, Math.PI * 2);
        c.fill();
        c.fillRect(x + dx - 6, y - 5, 12, 22);
      }
    }
  };
  const atlasUV = (g, i, fw, fh, B0, H0) => {
    const sp = B0 / fw;
    const x0 = (i % sp) * fw + 1, y0 = Math.floor(i / sp) * fh + 1;
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (x0 + uv.getX(k) * (fw - 2)) / B0, 1 - (y0 + (1 - uv.getY(k)) * (fh - 2)) / H0);
    return g;
  };

  const fliesenTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#e0dbcf';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1500; i++) {
      const r = rnd();
      c.fillStyle = r < 0.35 ? 'rgba(110,104,96,0.32)' : r < 0.7 ? 'rgba(255,255,255,0.6)' : r < 0.86 ? 'rgba(170,146,112,0.32)' : 'rgba(80,104,130,0.28)';
      c.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 1.6, 1 + rnd() * 1.6);
    }
    c.fillStyle = 'rgba(60,60,70,0.16)';
    for (const p of [0, 64]) {
      c.fillRect(0, p, 128, 1);
      c.fillRect(p, 0, 1, 128);
    }
  }));
  const teppichTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#2c6b8a';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,25,45,0.1)';
      c.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    c.fillStyle = '#4aa6bf';
    for (const [x, y, w, h] of [[8, 14, 46, 3], [52, 14, 3, 40], [20, 84, 92, 3], [86, 30, 3, 70], [14, 48, 22, 3], [100, 108, 20, 3], [64, 60, 3, 18]]) c.fillRect(x, y, w, h);
    c.fillStyle = '#f2c14e';
    for (const [x, y] of [[30, 30], [96, 52], [40, 104], [112, 18], [70, 96]]) c.fillRect(x, y, 4, 4);
    c.fillStyle = '#e8634a';
    for (const [x, y] of [[16, 70], [74, 40], [110, 88]]) c.fillRect(x, y, 3, 3);
  }));
  const dielen = (r0, g0, b0, fuge) => glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = rgb(r0, g0, b0, 0.84 + rnd() * 0.2);
      c.fillRect(0, i * 16, 128, 16);
      c.fillStyle = 'rgba(60,30,12,0.22)';
      for (let k = 0; k < 4; k++) c.fillRect(rnd() * 128, i * 16 + 3 + rnd() * 10, 18 + rnd() * 26, 1);
      c.fillStyle = fuge;
      c.fillRect(0, i * 16, 128, 1);
      c.fillRect((i * 37) % 128, i * 16, 1, 16);
    }
  }));
  const holzTex = dielen(126, 78, 46, '#4a2a14');
  const eicheTex = dielen(206, 158, 104, '#9a6a3a');
  const spielTex = glatt(K.canvasTex(64, 64, (c) => {
    const f = ['#e84a5f', '#f2c14e', '#3c86c8', '#57b26a'];
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      c.fillStyle = f[(x + y * 3) % 4];
      c.fillRect(x * 32, y * 32, 32, 32);
    }
    c.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i <= 2; i++) {
      c.fillRect(i * 32 - 1, 0, 2, 64);
      c.fillRect(0, i * 32 - 1, 64, 2);
    }
  }));
  const rauschen = (grund, hell, dunkel, n, fuge) => glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = grund;
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < n; i++) {
      c.fillStyle = rnd() < 0.5 ? hell : dunkel;
      c.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    if (fuge) {
      c.fillStyle = fuge;
      c.fillRect(0, 0, 128, 1);
      c.fillRect(0, 0, 1, 128);
    }
  }));
  const vorfeldTex = rauschen('#a7a9a6', 'rgba(255,255,255,0.07)', 'rgba(0,0,0,0.08)', 900, 'rgba(0,0,0,0.16)');
  const asphaltTex = rauschen('#5d6067', 'rgba(255,255,255,0.06)', 'rgba(0,0,0,0.1)', 1100, null);
  const gehwegTex = rauschen(W ? '#e9eef5' : '#c9c6bd', 'rgba(255,255,255,0.3)', 'rgba(0,0,0,0.06)', 700, 'rgba(0,0,0,0.1)');
  const wieseTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = W ? '#eef3f9' : '#79b552';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = W ? (rnd() < 0.5 ? 'rgba(170,190,220,0.2)' : 'rgba(255,255,255,0.7)') : (rnd() < 0.5 ? 'rgba(40,110,30,0.35)' : 'rgba(170,220,120,0.3)');
      c.fillRect(rnd() * 128, rnd() * 128, 1, 2 + rnd() * 3);
    }
  }));
  const deckeTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#dde3ea';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#c9d0d9';
    for (let i = 0; i < 4; i++) c.fillRect(0, i * 32, 128, 2);
    c.fillStyle = '#f9fcff';
    c.fillRect(8, 52, 112, 22);
    c.fillStyle = '#eef4fa';
    c.fillRect(4, 48, 120, 2);
    c.fillRect(4, 76, 120, 2);
  }));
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
      for (let k = 0; k < 6; k++) {
        c.beginPath();
        c.arc(cx + (k - 2.5) * 16, cy + (k % 2 ? -8 : 4), 16 + rnd() * 12, 0, 7);
        c.fill();
      }
    }
  });
  const fidsTex = glatt(K.canvasTex(512, 256, (c) => {
    c.fillStyle = '#101a38';
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#f2c14e';
    c.fillRect(0, 0, 512, 36);
    passend(c, 'DEPARTURES', 256, 19, 300, 24, '#101a38');
    flieger(c, 34, 18, 13, -0.5, '#101a38');
    flieger(c, 478, 18, 13, -0.5, '#101a38');
    const sx = [14, 82, 170, 346, 404];
    ['TIME', 'FLIGHT', 'DESTINATION', 'GATE', 'REMARKS'].forEach((t, i) => passend(c, t, sx[i], 50, 120, 12, '#8fa6d8', 'left'));
    const zeilen = [
      ['08:15', 'PH 204', 'LONDON', 'A1', 'BOARDING', '#57d27a'],
      ['08:40', 'PH 118', 'PARIS', 'B4', 'ON TIME', '#ffffff'],
      ['09:05', 'PH 331', 'NEW YORK', 'B6', 'DELAYED', '#ff6a5a'],
      ['09:30', 'PH 077', 'TOKYO', 'A3', 'ON TIME', '#ffffff'],
      ['09:55', 'PH 512', 'ROME', 'A2', 'GATE OPEN', '#f2c14e'],
      ['10:20', 'PH 640', 'SYDNEY', 'B8', 'ON TIME', '#ffffff'],
      W ? ['12:24', 'XM 2412', 'NORTH POLE', 'B1', 'SLEIGH READY', '#ff7a9a'] : ['10:45', 'PH 909', 'RIO', 'A5', 'ON TIME', '#ffffff'],
    ];
    zeilen.forEach((z, i) => {
      const y = 74 + i * 25;
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.09)';
      c.fillRect(6, y - 12, 500, 23);
      for (let k = 0; k < 5; k++) passend(c, z[k], sx[k], y, k === 2 ? 168 : k === 4 ? 104 : 70, 15, k === 4 ? z[5] : '#ffe9a0', 'left');
    });
  }));

  const SCHILD = [
    ['GATES A1-A6', '#f2c14e', '#1c1c20', 'l'],
    ['GATES B1-B8', '#f2c14e', '#1c1c20', 'r'],
    ['BAGGAGE CLAIM', '#f2c14e', '#1c1c20', 'k'],
    ['CHECK-IN', '#f2c14e', '#1c1c20', 'r'],
    ['SECURITY', '#1f2e4f', '#ffffff', 's'],
    ['DUTY FREE', '#5a1830', '#f6d77a', ''],
    ['SKY CAFE', '#24584a', '#ffffff', 'c'],
    ['ARRIVALS', '#1f2e4f', '#ffffff', 'f'],
    ['GATE A1', '#1c2448', '#f2c14e', ''],
    ['GATE B4', '#1c2448', '#f2c14e', ''],
    ['NOTHING TO DECLARE', '#2e8a4a', '#ffffff', ''],
    ['GOODS TO DECLARE', '#c0392b', '#ffffff', ''],
    ['BAGGAGE 1', '#1c2448', '#ffffff', 'k'],
    ['BAGGAGE 2', '#1c2448', '#ffffff', 'k'],
    ['MEETING POINT', '#e8583a', '#ffffff', ''],
    ['INFORMATION', '#2a7fd0', '#ffffff', 'i'],
    ['FOOD COURT', '#f2c14e', '#1c1c20', 'r'],
    ['KIDS ZONE', '#d15fb8', '#ffffff', ''],
    ['DEPARTURES', '#1f2e4f', '#ffffff', 'f'],
    ['EXIT', '#2e8a4a', '#ffffff', 'r'],
    ['RESTROOMS', '#f2c14e', '#1c1c20', 'w'],
    ['COFFEE', '#6b3f22', '#ffffff', 'c'],
    ['BURGERS', '#e84a3a', '#ffffff', ''],
    ['NOODLES', '#2f8f6a', '#ffffff', ''],
    ['LOST & FOUND', '#1f2e4f', '#ffffff', ''],
    ['1', '#2a3a6a', '#ffffff', ''],
    ['2', '#2a3a6a', '#ffffff', ''],
    ['3', '#2a3a6a', '#ffffff', ''],
    ['4', '#2a3a6a', '#ffffff', ''],
    ['5', '#2a3a6a', '#ffffff', ''],
    ['6', '#2a3a6a', '#ffffff', ''],
    ['GATES', '#f2c14e', '#1c1c20', 'f'],
  ];
  const schildTex = glatt(K.canvasTex(1024, 512, (c) => {
    SCHILD.forEach(([text, bg, fg, art], i) => {
      const x = (i % 4) * 256, y = Math.floor(i / 4) * 64;
      c.fillStyle = bg;
      c.fillRect(x, y, 256, 64);
      c.fillStyle = 'rgba(255,255,255,0.14)';
      c.fillRect(x, y, 256, 4);
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.fillRect(x, y + 60, 256, 4);
      if (!art) passend(c, text, x + 128, y + 33, 232, 36, fg);
      else {
        const rechts = art === 'r';
        symbol(c, art, rechts ? x + 226 : x + 30, y + 32, fg, bg);
        passend(c, text, rechts ? x + 112 : x + 144, y + 33, 184, 34, fg);
      }
    });
  }));

  const bildTex = glatt(K.canvasTex(1024, 512, (c) => {
    const feld = (i) => [(i % 8) * 128, Math.floor(i / 8) * 128];
    const verlauf = (x, y, a, b) => {
      const g = c.createLinearGradient(0, y, 0, y + 128);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      c.fillStyle = g;
      c.fillRect(x, y, 128, 128);
    };
    const band = (x, y, farbe, text) => {
      c.fillStyle = farbe;
      c.fillRect(x, y + 104, 128, 24);
      passend(c, text, x + 64, y + 117, 116, 15, '#ffffff');
    };
    const kreis = (x, y, r, f) => {
      c.fillStyle = f;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    };
    const vieleck = (pts, f) => {
      c.fillStyle = f;
      c.beginPath();
      pts.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.closePath();
      c.fill();
    };
    {
      const [x, y] = feld(0);
      verlauf(x, y, '#5ab8f0', '#bfe8ff');
      kreis(x + 96, y + 28, 13, '#ffe680');
      c.fillStyle = '#2a9fd0';
      c.fillRect(x, y + 60, 128, 22);
      c.fillStyle = '#f2d9a0';
      c.fillRect(x, y + 82, 128, 22);
      c.fillStyle = '#7a4a24';
      vieleck([[x + 28, y + 92], [x + 33, y + 92], [x + 40, y + 40], [x + 36, y + 40]], '#7a4a24');
      c.fillStyle = '#3f9a4a';
      for (const a of [-2.6, -2.0, -1.2, -0.5, 0.2]) {
        c.beginPath();
        c.ellipse(x + 38 + Math.cos(a) * 13, y + 40 + Math.sin(a) * 6, 15, 4, a, 0, 7);
        c.fill();
      }
      band(x, y, '#e8583a', 'SUNNY BEACH');
    }
    {
      const [x, y] = feld(1);
      verlauf(x, y, '#7fb0e6', '#dceaf8');
      vieleck([[x, y + 104], [x + 40, y + 34], [x + 70, y + 74], [x + 92, y + 46], [x + 128, y + 104]], '#6a7f9e');
      vieleck([[x + 40, y + 34], [x + 52, y + 54], [x + 30, y + 52]], '#ffffff');
      vieleck([[x + 92, y + 46], [x + 102, y + 60], [x + 82, y + 60]], '#ffffff');
      c.fillStyle = '#2f6b3a';
      for (let i = 0; i < 9; i++) vieleck([[x + 6 + i * 14, y + 104], [x + 12 + i * 14, y + 86], [x + 18 + i * 14, y + 104]], '#2f6b3a');
      band(x, y, '#3c86c8', 'SNOW PEAKS');
    }
    {
      const [x, y] = feld(2);
      verlauf(x, y, '#1c2448', '#5a3a7a');
      for (let i = 0; i < 18; i++) kreis(x + rnd() * 128, y + rnd() * 50, 1, '#ffffff');
      kreis(x + 100, y + 24, 9, '#fff2c0');
      for (let i = 0; i < 9; i++) {
        const h = 30 + rnd() * 50, b = 10 + rnd() * 6;
        c.fillStyle = '#0e1430';
        c.fillRect(x + i * 14, y + 104 - h, b, h);
        c.fillStyle = '#ffd86a';
        for (let k = 0; k < h / 8 - 1; k++) if (rnd() < 0.6) c.fillRect(x + i * 14 + 3, y + 104 - h + 4 + k * 8, 3, 3);
      }
      band(x, y, '#7d5bd6', 'CITY LIGHTS');
    }
    {
      const [x, y] = feld(3);
      verlauf(x, y, '#f6b04a', '#fbe0a0');
      kreis(x + 30, y + 30, 14, '#fff3c0');
      vieleck([[x + 36, y + 96], [x + 70, y + 46], [x + 104, y + 96]], '#c98a3a');
      vieleck([[x + 70, y + 46], [x + 104, y + 96], [x + 86, y + 96]], '#a86e2a');
      vieleck([[x, y + 104], [x, y + 92], [x + 64, y + 84], [x + 128, y + 94], [x + 128, y + 104]], '#e8b860');
      band(x, y, '#c0392b', 'GOLDEN DESERT');
    }
    {
      const [x, y] = feld(4);
      verlauf(x, y, '#3fc6e0', '#a8f0f0');
      c.fillStyle = '#1fa6c0';
      c.fillRect(x, y + 70, 128, 34);
      c.fillStyle = '#f2e0a8';
      c.beginPath();
      c.ellipse(x + 46, y + 76, 30, 8, 0, 0, 7);
      c.fill();
      c.fillStyle = '#3f9a4a';
      c.beginPath();
      c.ellipse(x + 46, y + 68, 18, 10, 0, Math.PI, 0);
      c.fill();
      c.beginPath();
      c.ellipse(x + 100, y + 80, 12, 4, 0, 0, 7);
      c.fill();
      band(x, y, '#2bb3a8', 'ISLAND DREAMS');
    }
    {
      const [x, y] = feld(5);
      verlauf(x, y, '#0c1a3a', '#1e3a5a');
      for (let i = 0; i < 4; i++) {
        c.strokeStyle = ['rgba(90,240,170,0.7)', 'rgba(120,200,255,0.6)', 'rgba(190,120,255,0.5)', 'rgba(90,240,170,0.5)'][i];
        c.lineWidth = 8 - i;
        c.beginPath();
        c.moveTo(x, y + 40 + i * 9);
        c.bezierCurveTo(x + 40, y + 10 + i * 9, x + 80, y + 70 + i * 6, x + 128, y + 30 + i * 9);
        c.stroke();
      }
      c.fillStyle = '#eef3f9';
      c.fillRect(x, y + 88, 128, 16);
      for (let i = 0; i < 7; i++) vieleck([[x + 4 + i * 18, y + 92], [x + 12 + i * 18, y + 66], [x + 20 + i * 18, y + 92]], '#1c3a2a');
      band(x, y, '#2a7fd0', 'NORTHERN LIGHTS');
    }
    {
      const [x, y] = feld(6);
      verlauf(x, y, '#f08a6a', '#f8d0a0');
      kreis(x + 64, y + 80, 22, '#ffe0a0');
      vieleck([[x + 54, y + 104], [x + 62, y + 30], [x + 66, y + 30], [x + 74, y + 104]], '#3a2a40');
      c.fillStyle = '#3a2a40';
      c.fillRect(x + 52, y + 70, 24, 3);
      c.fillRect(x + 56, y + 50, 16, 3);
      c.fillRect(x, y + 96, 128, 8);
      band(x, y, '#d15fb8', 'SUNSET CITY');
    }
    {
      const [x, y] = feld(7);
      verlauf(x, y, '#8fd0f5', '#e0f4ff');
      for (const [bx, by, r, f] of [[34, 40, 16, '#e84a5f'], [80, 30, 20, '#f2c14e'], [104, 62, 12, '#57b26a'], [56, 70, 11, '#3c86c8']]) {
        kreis(x + bx, y + by, r, f);
        c.fillStyle = '#7a4a24';
        c.fillRect(x + bx - 3, y + by + r + 4, 6, 5);
      }
      c.fillStyle = '#7ab55a';
      c.fillRect(x, y + 94, 128, 10);
      band(x, y, '#ff8c42', 'ADVENTURE');
    }
    const logos = [['#d63a3a', 'PAINT AIR'], ['#2f5fa8', 'HIDE JET'], ['#2e9a5a', 'SKY SPLASH'], ['#7d4ab8', 'BLUE BIRD']];
    logos.forEach(([f, name], i) => {
      const [x, y] = feld(8 + i);
      c.fillStyle = '#ffffff';
      c.fillRect(x, y, 128, 128);
      kreis(x + 64, y + 50, 34, f);
      flieger(c, x + 64, y + 50, 24, -0.6, '#ffffff');
      passend(c, name, x + 64, y + 104, 118, 20, f);
    });
    {
      const [x, y] = feld(12);
      verlauf(x, y, '#ffb8d8', '#ff8ac0');
      vieleck([[x + 50, y + 40], [x + 78, y + 40], [x + 84, y + 96], [x + 44, y + 96]], 'rgba(255,255,255,0.7)');
      c.fillStyle = '#d15fb8';
      c.fillRect(x + 50, y + 60, 28, 30);
      c.fillStyle = '#f2c14e';
      c.fillRect(x + 56, y + 26, 16, 14);
      band(x, y, '#a83a7a', 'PERFUME');
    }
    {
      const [x, y] = feld(13);
      verlauf(x, y, '#6b3f22', '#3a200e');
      for (let i = 0; i < 3; i++) {
        c.fillStyle = '#8a5226';
        c.fillRect(x + 16 + i * 34, y + 30 + i * 6, 28, 56);
        c.fillStyle = '#f2c14e';
        c.fillRect(x + 16 + i * 34, y + 52 + i * 6, 28, 10);
      }
      band(x, y, '#c9922a', 'CHOCOLATE');
    }
    const menue = (i, bg, titel, zeilen, deko) => {
      const [x, y] = feld(i);
      c.fillStyle = bg;
      c.fillRect(x, y, 128, 128);
      passend(c, titel, x + 64, y + 16, 118, 18, '#ffffff');
      deko(x, y);
      zeilen.forEach((t, k) => {
        passend(c, t[0], x + 8, y + 82 + k * 14, 80, 11, '#ffffff', 'left');
        passend(c, t[1], x + 120, y + 82 + k * 14, 40, 11, '#f2c14e', 'right');
      });
    };
    menue(14, '#c0392b', 'BURGERS', [['CLASSIC', '5.90'], ['CHEESE', '6.50'], ['FRIES', '2.90']], (x, y) => {
      c.fillStyle = '#e8a040';
      c.beginPath();
      c.ellipse(x + 64, y + 44, 30, 14, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = '#57b26a';
      c.fillRect(x + 34, y + 44, 60, 4);
      c.fillStyle = '#6b3a1e';
      c.fillRect(x + 34, y + 48, 60, 8);
      c.fillStyle = '#e8a040';
      c.fillRect(x + 36, y + 56, 56, 7);
    });
    menue(15, '#2f8f6a', 'NOODLES', [['RAMEN', '8.90'], ['UDON', '7.90'], ['TEA', '2.50']], (x, y) => {
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.ellipse(x + 64, y + 50, 32, 16, 0, 0, Math.PI);
      c.fill();
      c.strokeStyle = '#f2d080';
      c.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(x + 44 + k * 10, y + 50);
        c.quadraticCurveTo(x + 50 + k * 10, y + 30, x + 56 + k * 10, y + 50);
        c.stroke();
      }
      c.fillStyle = '#6b3a1e';
      c.fillRect(x + 80, y + 22, 3, 30);
      c.fillRect(x + 86, y + 22, 3, 30);
    });
    menue(16, '#5a341c', 'COFFEE', [['ESPRESSO', '2.20'], ['CAPPUCCINO', '3.40'], ['COCOA', '3.20']], (x, y) => {
      for (const [dx, f] of [[-26, '#ffffff'], [0, '#f2c14e'], [26, '#e84a5f']]) {
        c.fillStyle = f;
        c.fillRect(x + 56 + dx, y + 34, 18, 24);
        c.strokeStyle = f;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(x + 76 + dx, y + 44, 5, -1.4, 1.4);
        c.stroke();
      }
    });
    const bildschirm = (i, gross, zeile1, zeile2, farbe2) => {
      const [x, y] = feld(i);
      c.fillStyle = '#101a38';
      c.fillRect(x, y, 128, 128);
      c.fillStyle = '#f2c14e';
      c.fillRect(x, y, 128, 50);
      passend(c, gross, x + 64, y + 27, 116, 40, '#101a38');
      passend(c, zeile1, x + 64, y + 72, 116, 22, '#ffffff');
      passend(c, zeile2, x + 64, y + 102, 116, 18, farbe2);
    };
    bildschirm(17, 'A1', 'LONDON', 'BOARDING', '#57d27a');
    bildschirm(18, 'B4', 'PARIS', 'ON TIME', '#ffffff');
    bildschirm(19, '1', 'LONDON PH 204', 'ON BELT', '#57d27a');
    bildschirm(20, '2', 'NEW YORK PH 331', 'EXPECTED 09:40', '#f2c14e');
    {
      const [x, y] = feld(21);
      c.fillStyle = '#3c86c8';
      c.fillRect(x, y, 128, 128);
      c.fillStyle = '#7fcf6a';
      for (const [ex, ey, rx, ry] of [[26, 40, 18, 14], [34, 74, 10, 18], [66, 36, 12, 10], [70, 66, 12, 18], [96, 42, 20, 14], [104, 86, 10, 7]]) {
        c.beginPath();
        c.ellipse(x + ex, y + ey, rx, ry, 0, 0, 7);
        c.fill();
      }
      c.strokeStyle = '#ffffff';
      c.setLineDash([3, 3]);
      c.lineWidth = 1.5;
      for (const [a, b, d, e] of [[26, 40, 96, 42], [66, 36, 104, 86], [34, 74, 70, 66]]) {
        c.beginPath();
        c.moveTo(x + a, y + b);
        c.quadraticCurveTo(x + (a + d) / 2, y + Math.min(b, e) - 20, x + d, y + e);
        c.stroke();
      }
      c.setLineDash([]);
    }
    {
      const [x, y] = feld(22);
      if (W) {
        verlauf(x, y, '#c62828', '#8a1a1a');
        c.fillStyle = '#ffffff';
        for (let i = 0; i < 26; i++) kreis(x + rnd() * 128, y + rnd() * 90, 1 + rnd() * 2, '#ffffff');
        vieleck([[x + 64, y + 18], [x + 92, y + 82], [x + 36, y + 82]], '#2e7a3a');
        kreis(x + 64, y + 16, 6, '#f2c14e');
        band(x, y, '#2e7a3a', 'MERRY CHRISTMAS');
      } else {
        verlauf(x, y, '#ffd84a', '#ff9a3a');
        kreis(x + 64, y + 52, 30, '#ffffff');
        passend(c, '-30%', x + 64, y + 52, 56, 24, '#e8583a');
        band(x, y, '#e8583a', 'SUMMER SALE');
      }
    }
    {
      const [x, y] = feld(23);
      c.fillStyle = '#2a3040';
      c.fillRect(x, y, 128, 128);
      kreis(x + 64, y + 64, 56, '#ffffff');
      c.fillStyle = '#2a3040';
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        c.fillRect(x + 64 + Math.cos(a) * 46 - 2, y + 64 + Math.sin(a) * 46 - 2, 4, 4);
      }
      c.strokeStyle = '#2a3040';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(x + 64, y + 64);
      c.lineTo(x + 40, y + 50);
      c.moveTo(x + 64, y + 64);
      c.lineTo(x + 88, y + 50);
      c.stroke();
    }
    {
      const [x, y] = feld(24);
      c.fillStyle = '#ffffff';
      c.fillRect(x, y, 128, 128);
      vieleck([[x + 54, y + 22], [x + 74, y + 22], [x + 78, y + 86], [x + 50, y + 86]], '#3c86c8');
      c.strokeStyle = '#d63a3a';
      c.lineWidth = 8;
      c.beginPath();
      c.arc(x + 64, y + 54, 40, 0, 7);
      c.moveTo(x + 36, y + 26);
      c.lineTo(x + 92, y + 82);
      c.stroke();
      passend(c, 'MAX 100 ML', x + 64, y + 112, 116, 16, '#1c1c20');
    }
    {
      const [x, y] = feld(25);
      c.fillStyle = '#0a1430';
      c.fillRect(x, y, 128, 128);
      c.fillStyle = 'rgba(255,160,60,0.85)';
      c.fillRect(x + 20, y + 30, 88, 64);
      c.fillStyle = 'rgba(60,200,120,0.9)';
      c.fillRect(x + 30, y + 40, 26, 18);
      c.fillStyle = 'rgba(80,140,255,0.9)';
      c.fillRect(x + 64, y + 48, 34, 30);
      c.fillStyle = 'rgba(255,255,255,0.8)';
      c.fillRect(x + 36, y + 70, 20, 14);
    }
    {
      const [x, y] = feld(26);
      verlauf(x, y, '#9ad0f2', '#e0f2ff');
      kreis(x + 64, y + 54, 32, 'rgba(255,255,255,0.75)');
      vieleck([[x + 64, y + 32], [x + 80, y + 70], [x + 48, y + 70]], '#2e7a3a');
      c.fillStyle = '#c0392b';
      c.fillRect(x + 36, y + 84, 56, 14);
      band(x, y, '#3c86c8', 'SOUVENIRS');
    }
    {
      const [x, y] = feld(27);
      verlauf(x, y, '#ffe0b0', '#ffc080');
      kreis(x + 64, y + 66, 26, '#a8743a');
      kreis(x + 64, y + 36, 18, '#a8743a');
      kreis(x + 48, y + 22, 7, '#a8743a');
      kreis(x + 80, y + 22, 7, '#a8743a');
      kreis(x + 64, y + 40, 6, '#e8c890');
      band(x, y, '#e8583a', 'TEDDY SHOP');
    }
    menue(28, '#24584a', 'CAKES', [['CHEESECAKE', '3.90'], ['BROWNIE', '2.90'], ['MUFFIN', '2.50']], (x, y) => {
      for (const [dx, f] of [[-30, '#f6d0e0'], [0, '#8a5226'], [30, '#f2c14e']]) {
        c.fillStyle = f;
        c.beginPath();
        c.moveTo(x + 64 + dx - 12, y + 60);
        c.lineTo(x + 64 + dx + 12, y + 60);
        c.lineTo(x + 64 + dx + 12, y + 40);
        c.lineTo(x + 64 + dx - 6, y + 30);
        c.closePath();
        c.fill();
      }
    });
    {
      const [x, y] = feld(29);
      verlauf(x, y, '#8fd0f5', '#d8f0ff');
      for (const [cx, cy] of [[24, 30], [100, 24], [70, 60]]) for (let k = 0; k < 3; k++) kreis(x + cx + k * 9, y + cy + (k % 2) * 3, 9, '#ffffff');
      flieger(c, x + 60, y + 86, 30, -0.3, '#e84a5f');
      band(x, y, '#d15fb8', 'PLAY & FLY');
    }
    {
      const [x, y] = feld(30);
      c.fillStyle = '#f2c14e';
      c.fillRect(x, y, 128, 128);
      passend(c, 'TAXI', x + 64, y + 64, 116, 52, '#1c1c20');
      c.fillStyle = '#1c1c20';
      for (let k = 0; k < 8; k++) c.fillRect(x + k * 16, y + (k % 2 ? 0 : 8), 8, 8);
    }
    {
      const [x, y] = feld(31);
      verlauf(x, y, '#3c86c8', '#8fd0f5');
      flieger(c, x + 64, y + 52, 40, -0.35, '#ffffff');
      band(x, y, '#d63a3a', 'FLY HAPPY');
    }
  }));

  const wandMat = {
    weiss: matFor('#eef1f4', 0.9),
    hellblau: matFor('#d4e5f3', 0.9),
    mint: matFor('#cdeadb', 0.9),
    sand: matFor('#f0e2c2', 0.9),
    grau: matFor('#c9ccd2', 0.9),
    blau: matFor('#3b6fb6', 0.9),
    rot: matFor('#7a2a40', 0.9),
  };
  const stahl = matFor('#3b4656', 0.5);
  const chrom = matFor('#c8cfd6', 0.5);
  const rahmenDunkel = matFor('#2a3040', 0.8);
  const plattenMat = matFor('#e9edf2', 0.9);
  const deckeMat = new THREE.MeshBasicMaterial({ map: deckeTex });
  const glasMat = K.mat({ color: 0xbfe2f5, roughness: 0.1, transparent: true, opacity: 0.16, depthWrite: false });
  const fliesenMat = texMat(fliesenTex, { roughness: 0.6 });
  const teppichMat = texMat(teppichTex, { roughness: 0.95 });
  const holzMat = texMat(holzTex, { roughness: 0.7 });
  const eicheMat = texMat(eicheTex, { roughness: 0.75 });
  const spielMat = texMat(spielTex, { roughness: 0.9 });
  const vorfeldMat = texMat(vorfeldTex, { roughness: 0.95 });
  const asphaltMat = texMat(asphaltTex, { roughness: 0.95 });
  const gehwegMat = texMat(gehwegTex, { roughness: 0.95 });
  const wieseMat = texMat(wieseTex, { roughness: 0.95 });
  const bildMat = new THREE.MeshBasicMaterial({ map: bildTex });
  const schildMat = new THREE.MeshBasicMaterial({ map: schildTex });
  const fidsMat = new THREE.MeshBasicMaterial({ map: fidsTex });
  const leuchtMat = new THREE.MeshBasicMaterial({ color: 0xf6faff });

  const tafel = (mat, uvFn, x, y, z, ry, w, h, rx) => {
    const g = uvFn(new THREE.PlaneGeometry(w, h));
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, 0, 'YXZ');
    m.userData.keinProbe = true;
    K.group.add(m);
    return m;
  };
  const bild = (i, x, y, z, ry, w, h, rx) => tafel(bildMat, (g) => atlasUV(g, i, 128, 128, 1024, 512), x, y, z, ry, w, h, rx);
  const schildFlaeche = (i, x, y, z, ry, w, h) => tafel(schildMat, (g) => atlasUV(g, i, 256, 64, 1024, 512), x, y, z, ry, w, h);
  const schild = (vorn, hinten, x, y, z, ry, w, h, kabel) => {
    const T = platz(x, z, ry);
    const [vx, vz] = T(0, 0.04);
    schildFlaeche(vorn, vx, y, vz, ry, w, h);
    if (hinten !== null && hinten !== undefined) {
      const [hx, hz] = T(0, -0.04);
      schildFlaeche(hinten, hx, y, hz, ry + Math.PI, w, h);
    }
    deko(x, y, z, w + 0.08, h + 0.08, 0.07, rahmenDunkel, ry);
    if (kabel) {
      for (const s of [-1, 1]) {
        const [kx, kz] = T(s * w * 0.4, 0);
        ware('faden', kx, (y + h / 2 + kabel) / 2, kz, 0.01, kabel - y - h / 2, 0.01, '#3a4250');
      }
    }
  };
  const wandFlach = (vorn, x, y, z, ry, w, h) => {
    const T = platz(x, z, ry);
    const [rx, rz] = T(0, 0.008);
    deko(rx, y, rz, w + 0.08, h + 0.08, 0.016, rahmenDunkel, ry);
    const [vx, vz] = T(0, 0.018);
    schildFlaeche(vorn, vx, y, vz, ry, w, h);
  };
  const leuchtFlach = (i, x, y, z, ry, w, h) => {
    const T = platz(x, z, ry);
    const [rx, rz] = T(0, 0.012);
    deko(rx, y, rz, w + 0.12, h + 0.12, 0.024, rahmenDunkel, ry);
    const [vx, vz] = T(0, 0.026);
    bild(i, vx, y, vz, ry, w, h);
  };

  const boden = (x0, x1, z0, z1, y, mat, uv) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.max(1, Math.round((x1 - x0) / 0.7)), Math.max(1, Math.round((z1 - z0) / 0.7)));
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    K.group.add(m);
    weltUV(m, uv || 2);
    m.userData.boden = true;
    m.userData.einzeln = true;
    return m;
  };
  const bodenTeile = (teile, y, mat, uv) => {
    const geos = teile.map(([x0, x1, z0, z1]) => {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.max(1, Math.round((x1 - x0) / 0.7)), Math.max(1, Math.round((z1 - z0) / 0.7)));
      g.rotateX(-Math.PI / 2);
      g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
      return g;
    });
    const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
    K.group.add(m);
    weltUV(m, uv || 2);
    m.userData.boden = true;
    m.userData.einzeln = true;
    return m;
  };
  const aussenFlaeche = (teile, y, mat, uv) => {
    const geos = teile.map(([x0, x1, z0, z1]) => {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.max(1, Math.ceil((x1 - x0) / 6)), Math.max(1, Math.ceil((z1 - z0) / 6)));
      g.rotateX(-Math.PI / 2);
      g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
      return g;
    });
    const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
    K.group.add(m);
    weltUV(m, uv || 4);
    m.userData.keinProbe = true;
    m.userData.einzeln = true;
    return m;
  };
  const stueck = (x0, x1, y0, y1, z0, z1, mat) => {
    if (x1 - x0 < 0.005 || y1 - y0 < 0.005 || z1 - z0 < 0.005) return null;
    return flaeche((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, 1.0);
  };
  const wandBau = (achseX, q0, q1, f0, f1, y0, y1, oeff, matA, matB) => {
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
      const lagen = matA === matB ? [[q0, q1, matA]] : [[q0, qm, matA], [qm, q1, matB]];
      for (const [qa, qb, mat] of lagen) {
        if (achseX) stueck(fa, fb, ya, yb, qa, qb, mat);
        else stueck(qa, qb, ya, yb, fa, fb, mat);
      }
    };
    const bauen = (liste, koll) => {
      const fs = baender(liste);
      for (let i = 0; i < fs.length - 1; i++) {
        const fa = fs[i], fb = fs[i + 1], m = (fa + fb) / 2;
        const deck = liste.filter((o) => o[0] < m && m < o[1]).sort((p, q) => p[2] - q[2]);
        let y = y0;
        for (const o of deck) {
          if (o[2] > y) teil(fa, fb, y, o[2], koll);
          y = Math.max(y, o[3]);
        }
        if (y < y1) teil(fa, fb, y, y1, koll);
      }
    };
    bauen(oeff, false);
    bauen(oeff.filter((o) => o[4]), true);
  };
  const wandX = (zm, x0, x1, y0, y1, oeff, matN, matS, dicke) => {
    const d = (dicke || WD) / 2;
    wandBau(true, zm - d, zm + d, x0, x1, y0, y1, oeff || [], matN, matS);
  };
  const wandZ = (xm, z0, z1, y0, y1, oeff, matW, matO, dicke) => {
    const d = (dicke || WD) / 2;
    wandBau(false, xm - d, xm + d, z0, z1, y0, y1, oeff || [], matW, matO);
  };
  const glasfront = (achseX, m, a, b, u, o, raster, riegel) => {
    const w = b - a, h = o - u, mitte = (a + b) / 2, ym = (u + o) / 2;
    const glas = new THREE.PlaneGeometry(w, h);
    if (!achseX) glas.rotateY(Math.PI / 2);
    if (achseX) glas.translate(mitte, ym, m);
    else glas.translate(m, ym, mitte);
    SCHEIBEN.push(glas);
    const leiste = (p, y, lp, ly) => {
      if (achseX) deko(p, y, m, lp, ly, WD + 0.04, stahl);
      else deko(m, y, p, WD + 0.04, ly, lp, stahl);
    };
    const n = Math.max(1, Math.round(w / raster));
    for (let i = 0; i <= n; i++) leiste(a + (w * i) / n, ym, 0.12, h + 0.12);
    for (const y of [u, o, ...(riegel || [])]) leiste(mitte, y, w + 0.12, 0.12);
  };
  const wandTuer = (achseX, m, s, a, b, h, farbe) => {
    const v = m + s * WD / 2;
    const mitte = (a + b) / 2, w = b - a;
    const fm = matFor(farbe, 0.8);
    const kasten = (p, y, lp, ly, tiefe, mat) => {
      if (achseX) deko(p, y, v, lp, ly, tiefe, mat);
      else deko(v, y, p, tiefe, ly, lp, mat);
    };
    kasten(mitte, h / 2, w, h, 0.05, fm);
    kasten(mitte, h / 2, 0.03, h, 0.06, rahmenDunkel);
    kasten(mitte, h + 0.06, w + 0.24, 0.12, 0.07, rahmenDunkel);
    for (const p of [a - 0.06, b + 0.06]) kasten(p, h / 2, 0.12, h, 0.07, rahmenDunkel);
    for (const p of [mitte - w / 4, mitte + w / 4]) kasten(p, h * 0.62, w * 0.3, h * 0.4, 0.055, matFor('#9fc8e6', 0.5));
  };

  const grund = K.box(0, -0.1, 0, XA * 2 + 1, 0.2, ZSA - ZNA + 1, matFor('#000000'));
  grund.visible = false;
  grund.userData.grenze = true;
  grund.userData.kletterfrei = true;
  {
    const d = K.box(0, DE + 0.1, 0, XA * 2 + 0.2, 0.2, ZSA - ZNA + 0.2, deckeMat);
    weltUV(d, 4);
    d.userData.ohneSchatten = true;
    d.userData.keinProbe = true;
    d.userData.nichtBacken = true;
    d.userData.einzeln = true;
    for (let x = -16; x <= 16; x += 8) deko(x, DE - 0.22, 0, 0.3, 0.44, ZSA - ZNA, stahl);
    for (const z of [-11.5, 0, 11.5]) deko(0, DE - 0.5, z, XA * 2, 0.12, 0.12, stahl);
  }

  bodenTeile([[-XI, -4.0, ZNI, -8.6], [XG, XI, ZNI, ZG]], 0, teppichMat, 2.2);
  boden(-3.4, 4.6, ZNI, -10.6, 0, spielMat, 1.2);
  boden(-XI, -9.0, -8.6, 0.2, 0, holzMat, 1.8);
  bodenTeile([[-4.0, -3.4, ZNI, -10.6], [4.6, XG, ZNI, -10.6], [-4.0, XG, -10.6, -8.6], [-9.0, XG, -8.6, ZSI], [XG, XI, ZG, ZSI], [-XI, -9.0, 0.2, ZSI]], 0, fliesenMat, 2.4);

  const OEFF_N = [[-23.4, -15.6, 0.4, 6.5, false], [-12.4, 13.4, 0.4, 6.5, false], [16.6, 23.4, 0.4, 6.5, false]];
  const OEFF_S = [[-23.4, -15.2, 0.4, 4.4, false], [-14.6, -11.4, 0, 3.0, false], [-10.8, -1.4, 0.4, 4.4, false], [-0.6, 2.6, 0, 3.0, false], [3.2, 4.8, 0.4, 4.4, false], [5.2, 23.4, 0.4, 4.4, false]];
  const OEFF_O = [[7.95, 8.85, 0.3, 1.15, false], [12.15, 13.05, 0.3, 1.15, false]];
  wandX(ZNA, -XA, XA, 0, DE, OEFF_N, wandMat.weiss, wandMat.weiss);
  wandX(ZSA, -XA, XA, 0, DE, OEFF_S, wandMat.weiss, wandMat.weiss);
  wandZ(-XA, ZNA, ZSA, 0, DE, [], wandMat.hellblau, wandMat.hellblau);
  wandZ(XA, ZNA, ZSA, 0, DE, OEFF_O, wandMat.mint, wandMat.mint);
  for (const [a, b, u, o] of OEFF_N) glasfront(true, ZNA, a, b, u, o, 2.15, [3.25]);
  for (const [a, b, u, o] of OEFF_S) glasfront(true, ZSA, a, b, u, o, 2.0, o > 4 ? [3.0] : []);
  for (const [a, b] of [[-14.6, -11.4], [-0.6, 2.6]]) {
    const m = (a + b) / 2;
    deko(m, 1.5, ZSI - 0.012, 0.06, 3.0, 0.024, stahl);
    deko(m, 3.25, ZSI - 0.015, b - a + 0.4, 0.5, 0.03, stahl);
    deko(m, 0.02, ZSI - 0.7, b - a, 0.02, 1.4, matFor('#3a3e46', 0.9));
  }
  for (const [a, b] of [[7.95, 8.85], [12.15, 13.05]]) {
    deko(XA + 0.45, 0.72, (a + b) / 2, 0.6, 0.86, b - a, matFor('#16181c', 0.9));
    for (let i = 0; i < 6; i++) deko(XI + 0.04, 0.73, a + 0.08 + i * ((b - a - 0.16) / 5), 0.02, 0.8, 0.12, matFor('#22252c', 0.9));
  }
  deko(0, 0.15, ZNI + 0.02, 2 * XI, 0.3, 0.04, wandMat.blau);
  deko(-XI + 0.02, 0.15, 0, 0.04, 0.3, 2 * ZSI, wandMat.blau);
  deko(XI - 0.02, 0.15, 0, 0.04, 0.3, 2 * ZSI, wandMat.blau);
  for (const [a, b] of [[-XI, -14.6], [-11.4, -0.6], [2.6, XI]]) deko((a + b) / 2, 0.15, ZSI - 0.02, b - a, 0.3, 0.04, wandMat.blau);

  wandX(ZB, XB + 0.15, XA, 0, DE, [[7.0, 10.0, 0, 2.9, true], [16.4, 19.4, 0, 2.9, true]], wandMat.weiss, wandMat.mint);
  wandZ(XB, ZB - 0.15, ZSA, 0, DE, [[6.6, 9.0, 0, 2.7, true], [11.4, 13.8, 0, 2.7, true]], wandMat.weiss, wandMat.mint);
  for (const [a, b] of [[7.0, 10.0], [16.4, 19.4]]) {
    for (const s of [-1, 1]) deko((a + b) / 2, 2.96, ZB + s * 0.16, b - a + 0.2, 0.12, 0.04, stahl);
  }
  for (const [a, b] of [[6.6, 9.0], [11.4, 13.8]]) {
    for (const s of [-1, 1]) deko(XB + s * 0.16, 2.76, (a + b) / 2, 0.04, 0.12, b - a + 0.2, stahl);
  }

  wandTuer(true, ZNA, 1, -14.7, -13.3, 2.4, '#7a8494');
  wandTuer(true, ZNA, 1, 14.3, 15.7, 2.4, '#7a8494');
  wandFlach(8, -14.0, 2.95, ZNI, 0, 1.6, 0.4);
  wandFlach(9, 15.0, 2.7, ZNI, 0, 1.4, 0.35);

  const platte = (x0, x1, z0, z1) => {
    stueck(x0, x1, DG, OG - 0.012, z0, z1, plattenMat);
    boden(x0, x1, z0, z1, OG, eicheMat, 2.0);
    block((x0 + x1) / 2, (DG + OG) / 2, (z0 + z1) / 2, x1 - x0, OG - DG, z1 - z0, 0, false).userData.ohneSchatten = true;
  };
  platte(XG, XI, ZNI, ZG);
  stoppZone(XG, ZNI, 0, 0, XI - XG, 0, ZG - ZNI, DG, OG - 0.03);
  stoppZone(XG, (ZNI + ZG) / 2, 0, -0.45, -0.04, -(ZG - ZNI) / 2, (ZG - ZNI) / 2, DG, OG + 1.05);
  stoppZone(XI, ZG, 0, -(XI - 22.6), 0, 0, 0.45, DG, OG + 1.05);
  deko(XG - 0.02, (DG + OG) / 2, (ZNI + ZG) / 2, 0.04, OG - DG + 0.04, ZG - ZNI, wandMat.blau);
  for (const [a, b] of [[XG - 0.04, 8.6], [11.6, 20.65], [22.35, XI]]) deko((a + b) / 2, (DG + OG) / 2, ZG + 0.02, b - a, OG - DG + 0.04, 0.04, wandMat.blau);

  const gelaender = (x0, x1, z0, z1, y) => {
    const quer = x1 - x0 > z1 - z0;
    const len = quer ? x1 - x0 : z1 - z0;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const h = 1.0;
    deko(mx, y + h - 0.03, mz, quer ? len : 0.08, 0.06, quer ? 0.08 : len, chrom);
    deko(mx, y + 0.06, mz, quer ? len : 0.05, 0.12, quer ? 0.05 : len, chrom);
    const np = Math.max(1, Math.round(len / 1.4));
    for (let i = 0; i <= np; i++) {
      const t = -len / 2 + (len * i) / np;
      deko(quer ? mx + t : mx, y + h / 2, quer ? mz : mz + t, 0.06, h, 0.06, chrom);
    }
    const g = new THREE.PlaneGeometry(len, h - 0.22);
    if (!quer) g.rotateY(Math.PI / 2);
    g.translate(mx, y + 0.12 + (h - 0.22) / 2, mz);
    SCHEIBEN.push(g);
    block(mx, y + h / 2, mz, quer ? len : 0.1, h, quer ? 0.1 : len, 0, true);
  };
  gelaender(XG, 8.6, ZG - 0.1, ZG, OG);
  gelaender(11.6, 20.65, ZG - 0.1, ZG, OG);
  gelaender(22.35, XI, ZG - 0.1, ZG, OG);
  gelaender(XG, XG + 0.1, ZNI, ZG, OG);

  const ST = OG / 16, TD = 0.37;
  const Z_UNTEN = ZG + 16 * TD;
  const wangeForm = new THREE.Shape();
  wangeForm.moveTo(-(Z_UNTEN + 0.78), 0);
  wangeForm.lineTo(-(Z_UNTEN + 0.78), 1.0);
  wangeForm.lineTo(-Z_UNTEN, 1.0);
  wangeForm.lineTo(-ZG, OG + 1.0);
  wangeForm.lineTo(-ZG + 0.8, OG + 1.0);
  wangeForm.lineTo(-ZG + 0.8, OG);
  wangeForm.lineTo(-ZG, OG);
  wangeForm.lineTo(-ZG, 0);
  wangeForm.closePath();
  const stufen = (xa, xb, mat, kante) => {
    for (let k = 0; k < 16; k++) {
      const top = ST * (k + 1);
      const z1 = Z_UNTEN - TD * k, z0 = z1 - TD;
      deko((xa + xb) / 2, top / 2, (z0 + z1) / 2, xb - xa, top, TD, mat);
      ware('quader', (xa + xb) / 2, top + 0.004, z1 - 0.035, xb - xa - 0.04, 0.01, 0.05, kante);
      block((xa + xb) / 2, top / 2, (z0 + z1) / 2, xb - xa, top, TD, 0, false).userData.ohneSchatten = true;
    }
    deko((xa + xb) / 2, 0.006, Z_UNTEN + 0.39, xb - xa, 0.012, 0.78, chrom);
    deko((xa + xb) / 2, OG + 0.006, ZG - 0.4, xb - xa, 0.012, 0.8, chrom);
  };
  const wange = (x0, x1, mat, handlauf) => {
    const g = new THREE.ExtrudeGeometry(wangeForm, { depth: x1 - x0, bevelEnabled: false });
    g.setIndex([...Array(g.attributes.position.count).keys()]);
    const m = new THREE.Mesh(g, mat);
    m.rotation.y = Math.PI / 2;
    m.position.set(x0, 0, 0);
    K.group.add(m);
    const xm = (x0 + x1) / 2, b = x1 - x0 + 0.03;
    const lang = Math.hypot(16 * TD, OG);
    ware('quader', xm, 1.03, Z_UNTEN + 0.39, b, 0.07, 0.78, handlauf);
    ware('quader', xm, 1.03 + OG / 2, (Z_UNTEN + ZG) / 2, b, 0.07, lang, handlauf, Math.atan2(OG, 16 * TD), 0, 0);
    ware('quader', xm, OG + 1.03, ZG - 0.4, b, 0.07, 0.8, handlauf);
    block(xm, 0.5, Z_UNTEN + 0.39, x1 - x0, 1.0, 0.78, 0, true);
    for (let k = 0; k < 16; k += 2) {
      const za = Z_UNTEN - TD * k, zb = za - 2 * TD;
      const top = ST * (k + 2) + 1.0;
      block(xm, top / 2, (za + zb) / 2, x1 - x0, top, za - zb, 0, true);
    }
    block(xm, OG + 0.5, ZG - 0.4, x1 - x0, 1.0, 0.8, 0, true);
  };
  {
    const blech = matFor('#5d6570', 0.5);
    const verkleidung = matFor('#d9dee5', 0.5);
    stufen(8.75, 9.95, blech, '#f2c14e');
    stufen(10.25, 11.45, blech, '#f2c14e');
    wange(8.6, 8.75, verkleidung, '#1c1c20');
    wange(9.95, 10.25, verkleidung, '#1c1c20');
    wange(11.45, 11.6, verkleidung, '#1c1c20');
    for (const [x, f] of [[9.35, '#57d27a'], [10.85, '#e84a5f']]) {
      ware('quader', x, 1.12, Z_UNTEN + 0.75, 0.1, 0.1, 0.02, f);
      ware('quader', x, OG + 1.12, ZG - 0.75, 0.1, 0.1, 0.02, f);
    }
    const stein = matFor('#cfc9bc', 0.9);
    stufen(20.8, 22.2, stein, '#8a939e');
    wange(20.65, 20.8, wandMat.weiss, '#9aa3ad');
    wange(22.2, 22.35, wandMat.weiss, '#9aa3ad');
  }

  const saeule = (x, z, r, h, farbe) => {
    ware('rund16', x, h / 2, z, r, h, r, farbe || '#eef1f4');
    ware('rund16', x, 0.06, z, r + 0.04, 0.12, r + 0.04, '#9aa3ad');
    rolle(x, h / 2, z, r, h, false);
  };
  saeule(-4.2, -8.9, 0.45, DE);
  saeule(-4.4, 5.4, 0.45, DE);
  saeule(3.6, -1.6, 0.45, DE);
  for (const x of [8.0, 13.0, 18.0, 22.6]) saeule(x, -8.2, 0.3, DG);
  saeule(13.2, -12.0, 0.3, DG);
  saeule(17.2, -12.0, 0.3, DG);

  const sitzreihe = (x0, z, n, blick, farbe) => {
    const P = 0.58, len = n * P, xm = x0 + len / 2;
    ware('quader', xm, 0.3, z, len, 0.05, 0.08, '#8a939e');
    for (let i = 0; i <= n; i += 3) {
      const lx = x0 + Math.min(i, n) * P;
      ware('quader', lx, 0.15, z, 0.06, 0.3, 0.06, '#8a939e');
      ware('quader', lx, 0.02, z, 0.08, 0.04, 0.5, '#8a939e');
    }
    for (let i = 0; i < n; i++) {
      const sx = x0 + P * (i + 0.5);
      ware('quader', sx, 0.43, z + blick * 0.02, 0.5, 0.07, 0.46, farbe);
      ware('quader', sx, 0.7, z - blick * 0.22, 0.5, 0.46, 0.06, farbe, -blick * 0.12, 0, 0);
    }
    for (let i = 0; i <= n; i++) {
      const ax = x0 + P * i;
      if (i === 0 || i === n) {
        ware('quader', ax, 0.58, z + blick * 0.02, 0.05, 0.04, 0.42, '#5a636e');
        ware('quader', ax, 0.51, z + blick * 0.14, 0.04, 0.14, 0.04, '#5a636e');
      } else ware('quader', ax, 0.49, z + blick * 0.02, 0.04, 0.04, 0.4, '#5a636e');
    }
    return { xm, len };
  };
  const einzelreihe = (x0, z, n, blick, farbe) => {
    const { xm, len } = sitzreihe(x0, z, n, blick, farbe);
    block(xm, 0.24, z - blick * 0.005, len + 0.06, 0.48, 0.55, 0, false);
    block(xm, 0.7, z - blick * 0.22, len + 0.06, 0.5, 0.12, 0, true);
    for (const ax of [x0, x0 + len]) block(ax, 0.31, z + blick * 0.02, 0.06, 0.62, 0.46, 0, false);
  };
  const doppelreihe = (x0, zc, n, farbe) => {
    const { xm, len } = sitzreihe(x0, zc + 0.27, n, 1, farbe);
    sitzreihe(x0, zc - 0.27, n, -1, farbe);
    block(xm, 0.24, zc, len + 0.06, 0.48, 1.1, 0, false);
    block(xm, 0.7, zc, len + 0.06, 0.5, 0.24, 0, true);
    for (const ax of [x0, x0 + len]) block(ax, 0.31, zc, 0.06, 0.62, 1.04, 0, false);
  };
  const schalter = (x, z, ry, b, farbe) => {
    const T = platz(x, z, ry);
    ware('quader', x, 0.52, z, b, 1.04, 0.62, farbe, 0, ry);
    const [tx, tz] = T(0, -0.04);
    ware('quader', tx, 1.065, tz, b + 0.06, 0.05, 0.72, '#f4f1ea', 0, ry);
    const [fx, fz] = T(0, 0.315);
    ware('quader', fx, 0.62, fz, b - 0.24, 0.42, 0.02, '#ffffff', 0, ry);
    const [mx, mz] = T(-b * 0.25, -0.18);
    ware('quader', mx, 1.27, mz, 0.42, 0.28, 0.04, '#1c1c20', 0, ry);
    block(mx, 1.26, mz, 0.46, 0.34, 0.14, ry, true);
    ware('quader', mx, 1.12, mz, 0.06, 0.06, 0.06, '#5a636e', 0, ry);
    block(x, 0.545, z, b + 0.06, 1.09, 0.72, ry, false);
  };
  const pylon = (i, x, z, ry) => {
    ware('quader', x, 1.0, z, 0.14, 2.0, 0.14, '#5a636e');
    ware('quader', x, 0.04, z, 0.5, 0.08, 0.5, '#5a636e');
    ware('quader', x, 2.2, z, 0.9, 0.9, 0.1, '#1c1c20', 0, ry);
    const T = platz(x, z, ry);
    for (const s of [1, -1]) {
      const [bx, bz] = T(0, s * 0.056);
      bild(i, bx, 2.2, bz, ry + (s < 0 ? Math.PI : 0), 0.8, 0.8);
    }
    rolle(x, 1.0, z, 0.1, 2.0, true);
    block(x, 2.2, z, 0.9, 0.9, 0.1, ry, true);
  };
  const pflanze = (x, z, s, topf, bluete) => {
    const k = s || 1;
    ware('rund16', x, 0.25 * k, z, 0.32 * k, 0.5 * k, 0.32 * k, topf || '#eef1f4');
    for (let i = 0; i < 6; i++) ware('blatt', x + (rnd() - 0.5) * 0.3 * k, (0.65 + i * 0.13) * k, z + (rnd() - 0.5) * 0.3 * k, 0.22 * k, 0.18 * k, 0.22 * k, i % 2 ? '#3f8a3a' : '#57a84a', rnd(), rnd() * 3, rnd());
    if (bluete) for (let i = 0; i < 5; i++) ware('blatt', x + (rnd() - 0.5) * 0.36 * k, (0.8 + rnd() * 0.3) * k, z + (rnd() - 0.5) * 0.36 * k, 0.07 * k, 0.07 * k, 0.07 * k, bluete);
    rolle(x, 0.7 * k, z, 0.34 * k, 1.4 * k, true);
  };
  const koffer = (x, y, z, ry, gr, farbe, liegend) => {
    const [w, h, d] = gr === 2 ? [0.5, 0.68, 0.26] : gr === 1 ? [0.42, 0.56, 0.22] : [0.34, 0.44, 0.2];
    const T = platz(x, z, ry);
    if (liegend) {
      ware('quader', x, y + d / 2, z, w, d, h, farbe, 0, ry);
      ware('quader', x, y + d / 2, z, w + 0.012, 0.04, h + 0.012, '#2a2a30', 0, ry);
      const [hx, hz] = T(0, h / 2 + 0.02);
      ware('quader', hx, y + d / 2, hz, 0.16, 0.03, 0.04, '#2a2a30', 0, ry);
      return d;
    }
    ware('quader', x, y + h / 2 + 0.04, z, w, h, d, farbe, 0, ry);
    for (const s of [-1, 1]) {
      const [rx, rz] = T(s * (w / 2 - 0.05), 0);
      ware('quader', rx, y + h / 2 + 0.04, rz, 0.03, h + 0.004, d + 0.01, '#2a2a30', 0, ry);
      const [wx, wz] = T(s * (w / 2 - 0.06), -d / 2 + 0.04);
      ware('quader', wx, y + 0.02, wz, 0.04, 0.04, 0.04, '#1c1c20', 0, ry);
    }
    ware('quader', x, y + h + 0.08, z, 0.16, 0.04, 0.03, '#2a2a30', 0, ry);
    return h + 0.04;
  };
  const KOFFER = ['#e84a5f', '#3c86c8', '#f2c14e', '#57b26a', '#d15fb8', '#ff8c42', '#2a2a30', '#7d5bd6', '#2bb3a8', '#c0392b'];
  const wagen = (x, z, ry, last) => {
    const T = platz(x, z, ry);
    ware('quader', x, 0.2, z, 0.62, 0.04, 0.95, '#a9b1ba', 0, ry);
    for (const [lx, lz] of [[-0.24, -0.36], [0.24, -0.36], [-0.24, 0.36], [0.24, 0.36]]) {
      const [wx, wz] = T(lx, lz);
      ware('zylinder', wx, 0.08, wz, 0.08, 0.05, 0.08, '#2a2a30', 0, ry, Math.PI / 2);
    }
    for (const s of [-1, 1]) {
      const [px, pz] = T(s * 0.29, -0.44);
      ware('quader', px, 0.66, pz, 0.04, 0.92, 0.04, '#a9b1ba', 0, ry, s * -0.04);
    }
    const [hx, hz] = T(0, -0.47);
    ware('zylinder', hx, 1.12, hz, 0.025, 0.64, 0.025, '#d63a3a', 0, ry, Math.PI / 2);
    const [kx, kz] = T(0, -0.3);
    ware('quader', kx, 0.82, kz, 0.56, 0.3, 0.22, '#a9b1ba', 0, ry);
    block(x, 0.6, z, 0.64, 1.2, 0.98, ry, false);
    if (last) {
      let y = 0.22;
      last.forEach((f, i) => {
        const [lx, lz] = T(0, 0.08 - i * 0.04);
        y += koffer(lx, y, lz, ry + Math.PI / 2, i % 3, f, true);
      });
      if (y > 1.2) block(x, y / 2, z, 0.64, y, 0.98, ry, false);
    }
  };
  const wagenReihe = (x, z, ry, n) => {
    const T = platz(x, z, ry);
    for (let i = 0; i < n; i++) {
      const [cx, cz] = T(0, i * 0.3);
      ware('quader', cx, 0.2, cz, 0.62, 0.04, 0.95, '#a9b1ba', 0, ry);
      for (const s of [-1, 1]) {
        const [px, pz] = T(s * 0.29, i * 0.3 - 0.44);
        ware('quader', px, 0.66, pz, 0.04, 0.92, 0.04, '#a9b1ba', 0, ry);
      }
      const [hx, hz] = T(0, i * 0.3 - 0.47);
      ware('zylinder', hx, 1.12, hz, 0.025, 0.64, 0.025, '#d63a3a', 0, ry, Math.PI / 2);
    }
    const [mx, mz] = T(0, (n - 1) * 0.15);
    block(mx, 0.6, mz, 0.64, 1.2, 0.98 + (n - 1) * 0.3, ry, false);
  };
  const pfosten = (x, z) => {
    ware('zylinder', x, 0.015, z, 0.15, 0.03, 0.15, '#8a939e');
    ware('zylinder', x, 0.5, z, 0.028, 1.0, 0.028, '#c8cfd6');
    ware('zylinder', x, 1.01, z, 0.042, 0.05, 0.042, '#c8cfd6');
  };
  const gurt = (x0, z0, x1, z1, farbe) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    ware('quader', (x0 + x1) / 2, 0.96, (z0 + z1) / 2, 0.012, 0.05, len - 0.07, farbe || '#2f5fa8', 0, Math.atan2(x1 - x0, z1 - z0), 0);
  };
  const bank = (x, z, ry, len, farbe) => {
    const T = platz(x, z, ry);
    ware('quader', x, 0.44, z, len, 0.07, 0.48, farbe || '#a8743a', 0, ry);
    for (const s of [-1, 1]) {
      const [lx, lz] = T(s * (len / 2 - 0.2), 0);
      ware('quader', lx, 0.2, lz, 0.08, 0.4, 0.42, '#5a636e', 0, ry);
    }
    block(x, 0.24, z, len, 0.48, 0.48, ry, false);
  };
  const stuhl = (x, z, ry, farbe) => {
    const T = platz(x, z, ry);
    ware('quader', x, 0.45, z, 0.42, 0.05, 0.42, farbe, 0, ry);
    for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
      const [px, pz] = T(lx, lz);
      ware('quader', px, 0.22, pz, 0.04, 0.44, 0.04, '#5a636e', 0, ry);
    }
    const [bx, bz] = T(0, -0.2);
    ware('quader', bx, 0.72, bz, 0.42, 0.44, 0.04, farbe, -0.08, ry);
    block(x, 0.24, z, 0.42, 0.48, 0.42, ry, false);
    block(bx, 0.72, bz, 0.42, 0.52, 0.08, ry, true);
  };
  const anW = (f, d, s) => f + s * (d / 2 - 0.08);

  const regal = (x, z, ry, b, h, t, ebenen, farbe, fueller, doppelt) => {
    const T = platz(x, z, ry);
    const seiten = doppelt ? [1, -1] : [1];
    const [rx, rz] = T(0, doppelt ? 0 : -t / 2 + 0.02);
    ware('quader', rx, h / 2, rz, b, h, 0.04, farbe, 0, ry);
    for (const s of [-1, 1]) {
      const [sx, sz] = T(s * (b / 2 - 0.02), 0);
      ware('quader', sx, h / 2, sz, 0.04, h, t, farbe, 0, ry);
    }
    ware('quader', x, h - 0.015, z, b, 0.04, t, farbe, 0, ry);
    ware('quader', x, 0.06, z, b, 0.12, t, '#2a2a30', 0, ry);
    for (const y of ebenen) {
      ware('quader', x, y, z, b - 0.06, 0.03, t - 0.02, '#f4f1ea', 0, ry);
      for (const s of seiten) {
        const tiefe = doppelt ? t / 4 : 0.02;
        fueller(y + 0.015, (lx) => T(lx, s * tiefe), b);
      }
    }
    block(x, h / 2, z, b + 0.02, h, t, ry, false);
  };

  {
    const RX = [-18.6, -4.2];
    const zc = 10.0;
    const FARBEN = ['#d63a3a', '#2f5fa8', '#2e9a5a', '#7d4ab8', '#d63a3a', '#2f5fa8'];
    deko((RX[0] + RX[1]) / 2 - 0.2, 1.4, 8.5, RX[1] - RX[0] + 0.8, 2.8, 0.6, wandMat.weiss);
    block((RX[0] + RX[1]) / 2 - 0.2, 1.5, 8.5, RX[1] - RX[0] + 0.8, 3.0, 0.6, 0, false);
    deko((RX[0] + RX[1]) / 2 - 0.2, 2.9, 8.5, RX[1] - RX[0] + 0.84, 0.2, 0.64, wandMat.blau);
    deko((RX[0] + RX[1]) / 2 - 0.2, 0.08, 8.5, RX[1] - RX[0] + 0.84, 0.16, 0.64, rahmenDunkel);
    for (let i = 0; i < 6; i++) {
      const x0 = RX[0] + i * 2.4;
      const dx = x0 + 0.75, sx = x0 + 1.95;
      ware('quader', dx, 0.52, zc, 1.5, 1.04, 0.8, FARBEN[i]);
      ware('quader', dx, 1.065, zc - 0.02, 1.56, 0.05, 0.84, '#f4f1ea');
      ware('quader', dx, 0.62, zc + 0.405, 1.26, 0.5, 0.02, '#f4f1ea');
      ware('quader', dx - 0.3, 1.27, zc - 0.2, 0.42, 0.28, 0.04, '#1c1c20');
      block(dx - 0.3, 1.26, zc - 0.2, 0.46, 0.34, 0.14, 0, true);
      ware('quader', dx - 0.3, 1.12, zc - 0.2, 0.06, 0.06, 0.06, '#5a636e');
      ware('quader', dx + 0.42, 1.12, zc - 0.25, 0.22, 0.06, 0.16, '#d0d4da');
      block(dx, 0.545, zc, 1.56, 1.09, 0.8, 0, false);
      ware('quader', sx, 0.15, zc + 0.05, 0.9, 0.3, 0.7, '#8a939e');
      ware('quader', sx, 0.305, zc + 0.05, 0.86, 0.012, 0.66, '#2a2c30');
      ware('quader', sx, 0.21, 9.25, 0.9, 0.42, 0.9, '#8a939e');
      ware('quader', sx, 0.425, 9.25, 0.86, 0.012, 0.86, '#2a2c30');
      for (const s of [-1, 1]) ware('quader', sx + s * 0.44, 0.48, 9.25, 0.03, 0.14, 0.9, '#c8cfd6');
      block(sx, 0.15, zc + 0.05, 0.9, 0.3, 0.7, 0, false);
      block(sx, 0.225, 9.25, 0.9, 0.45, 0.9, 0, false);
      for (let k = 0; k < 6; k++) deko(sx - 0.3 + k * 0.12, 0.72, 8.81, 0.1, 0.56, 0.02, matFor('#22252c', 0.9));
      if (i % 2 === 0) {
        koffer(sx, 0.31, zc + 0.05, 0.3, 1, KOFFER[(i * 3) % 10], true);
        block(sx, 0.42, zc + 0.05, 0.9, 0.22, 0.7, 0, false);
      }
      leuchtFlach(8 + (i % 4), dx + 0.6, 1.8, 8.8, 0, 1.3, 1.3);
      wandFlach(25 + i, dx + 0.6, 2.66, 8.8, 0, 0.5, 0.18);
    }
    deko((RX[0] + RX[1]) / 2 - 0.2, 4.95, 8.5, 5.2, 2.1, 0.22, rahmenDunkel);
    for (const s of [1, -1]) tafel(fidsMat, (g) => g, (RX[0] + RX[1]) / 2 - 0.2, 4.95, 8.5 + s * 0.115, s > 0 ? 0 : Math.PI, 5.0, 1.9);
    for (const dx of [-2.2, 2.2]) ware('faden', (RX[0] + RX[1]) / 2 - 0.2 + dx, 6.45, 8.5, 0.012, 1.1, 0.012, '#3a4250');
    stoppZone((RX[0] + RX[1]) / 2 - 0.2, 8.5, 0, -8.0, 8.0, -0.6, 0.6, 3.95, 30);
    for (let r = 0; r < 3; r++) {
      const z = 11.4 + r * 1.2;
      const xs = [];
      for (let k = 0; k <= 8; k++) xs.push(-18.0 + k * 1.65);
      xs.forEach((x) => pfosten(x, z));
      for (let k = 0; k < xs.length - 1; k++) {
        if ((r % 2 === 0 && k === xs.length - 2) || (r % 2 === 1 && k === 0)) continue;
        gurt(xs[k], z, xs[k + 1], z);
      }
    }
    for (const x of [-18.0, -4.8]) {
      gurt(x, 11.4, x, 12.6);
    }
    gurt(-18.0, 12.6, -18.0, 13.8);
    schild(3, 19, -11.4, 3.9, 15.2, 0, 2.4, 0.6, DE);
    wandFlach(18, -13.0, 4.0, ZSI, Math.PI, 2.6, 0.62);
    wandFlach(7, 1.0, 4.0, ZSI, Math.PI, 2.6, 0.62);
    wagenReihe(-1.6, 15.0, -Math.PI / 2, 6);
    wagen(-7.4, 15.15, 1.7, [KOFFER[0], KOFFER[3]]);
    wagen(-16.2, 15.15, 1.4, [KOFFER[1]]);
    bank(-20.4, 15.1, Math.PI, 2.0, '#3b6fb6');
    bank(-10.0, 15.1, Math.PI, 1.8, '#3b6fb6');
    pflanze(-22.9, 14.9, 1.1, '#3b6fb6');
    pflanze(-14.0, 7.4, 1.0, '#eef1f4');
    pflanze(-4.6, 7.2, 1.0, '#eef1f4');
    koffer(-13.9, 0, 13.2, 0.5, 2, KOFFER[4]);
    block(-13.9, 0.38, 13.2, 0.52, 0.76, 0.3, 0.5, false);
    koffer(-7.3, 0, 12.0, -0.3, 1, KOFFER[1]);
    block(-7.3, 0.32, 12.0, 0.44, 0.64, 0.26, -0.3, false);
    koffer(-15.5, 0, 12.4, 1.2, 0, KOFFER[2]);
    block(-15.5, 0.26, 12.4, 0.36, 0.52, 0.22, 1.2, false);
  }
  {
    const wx0 = -XI, wx1 = -20.4, wz0 = 6.6, wz1 = 10.6, wh = 3.2;
    stueck(wx0 - 0.1, wx1, 0, wh, wz0, wz1, wandMat.sand);
    deko((wx0 + wx1) / 2 - 0.05, wh + 0.04, (wz0 + wz1) / 2, wx1 - wx0 + 0.1, 0.08, wz1 - wz0, wandMat.blau);
    block((wx0 + wx1) / 2 - 0.05, (wh + 0.08) / 2, (wz0 + wz1) / 2, wx1 - wx0 + 0.1, wh + 0.08, wz1 - wz0, 0, false);
    for (const [z, f] of [[7.5, '#3c86c8'], [9.7, '#d15fb8']]) {
      deko(wx1 + 0.01, 1.1, z, 0.02, 2.2, 1.0, matFor(f, 0.8));
      deko(wx1 + 0.012, 2.25, z, 0.024, 0.1, 1.2, rahmenDunkel);
      for (const dz of [-0.55, 0.55]) deko(wx1 + 0.012, 1.1, z + dz, 0.024, 2.2, 0.1, rahmenDunkel);
    }
    wandFlach(20, wx1, 2.75, 8.6, Math.PI / 2, 1.8, 0.45);
    deko(wx1 + 0.01, 1.4, 8.6, 0.02, 0.9, 0.5, matFor('#eef1f4', 0.8));
  }
  {
    for (const [z, f, g] of [[11.9, '#d63a3a', '#ffd0d0'], [12.8, '#2f5fa8', '#d0e4ff']]) {
      const x = anW(-XI, 0.8, 1);
      ware('quader', x, 0.95, z, 0.8, 1.9, 0.9, f);
      ware('quader', x + 0.405, 1.2, z - 0.1, 0.02, 1.0, 0.6, g);
      for (let k = 0; k < 4; k++) for (let m = 0; m < 3; m++) ware('quader', x + 0.41, 0.85 + k * 0.22, z - 0.3 + m * 0.2, 0.02, 0.12, 0.08, KOFFER[(k * 3 + m) % 10]);
      ware('quader', x + 0.41, 0.4, z, 0.02, 0.22, 0.7, '#1c1c20');
      block(x, 0.95, z, 0.8, 1.9, 0.92, 0, false);
    }
    leuchtFlach(0, -XI, 2.4, 2.4, Math.PI / 2, 1.6, 1.6);
    leuchtFlach(1, -XI, 2.4, 4.6, Math.PI / 2, 1.6, 1.6);
    leuchtFlach(31, -XI, 2.6, 14.0, Math.PI / 2, 1.6, 1.6);
  }

  {
    const LANES = [-19.4, -14.2, -9.0];
    LANES.forEach((xL, li) => {
      const xm = xL - 0.8, xr = xL - 0.8;
      ware('quader', xm, 0.74, 4.7, 0.8, 0.06, 2.0, '#8a939e');
      for (let k = 0; k < 12; k++) ware('quader', xm, 0.785, 3.8 + k * 0.17, 0.74, 0.03, 0.05, '#c8cfd6');
      for (const [dx, dz] of [[-0.35, 3.8], [0.35, 3.8], [-0.35, 5.6], [0.35, 5.6]]) ware('quader', xm + dx, 0.36, dz, 0.05, 0.72, 0.05, '#5a636e');
      block(xm, 0.475, 4.7, 0.82, 0.95, 2.0, 0, false);
      ware('quader', xr, 0.66, 2.9, 1.0, 1.32, 1.6, '#e3e7ec');
      ware('quader', xr, 1.33, 2.9, 1.04, 0.04, 1.64, '#3b6fb6');
      for (const z of [2.09, 3.71]) {
        deko(xr, 0.9, z, 0.62, 0.42, 0.02, matFor('#16181c', 0.9));
        for (let k = 0; k < 5; k++) deko(xr - 0.24 + k * 0.12, 0.9, z + (z > 3 ? 0.006 : -0.006), 0.1, 0.4, 0.012, matFor('#4a4f58', 0.9));
      }
      ware('quader', xr + 0.45, 1.5, 2.6, 0.06, 0.32, 0.42, '#1c1c20', 0, 0, 0.2);
      block(xr + 0.41, 1.5, 2.6, 0.14, 0.34, 0.44, 0, true);
      block(xr, 0.67, 2.9, 1.04, 1.34, 1.64, 0, false);
      bild(25, xr + 0.49, 1.5, 2.6, Math.PI / 2, 0.36, 0.26, -0.2);
      ware('quader', xm, 0.74, 1.6, 0.8, 0.06, 1.0, '#8a939e');
      for (let k = 0; k < 6; k++) ware('quader', xm, 0.785, 1.18 + k * 0.17, 0.74, 0.03, 0.05, '#c8cfd6');
      for (const [dx, dz] of [[-0.35, 1.2], [0.35, 1.2]]) ware('quader', xm + dx, 0.36, dz, 0.05, 0.72, 0.05, '#5a636e');
      block(xm, 0.4, 1.6, 0.82, 0.8, 1.0, 0, false);
      for (let k = 0; k < 4; k++) {
        const z = 4.0 + k * 0.5;
        ware('quader', xm, 0.83 + (k === 3 ? 0.06 : 0), z, 0.56, 0.1, 0.42, k % 2 ? '#9aa3ad' : '#5a7fa8');
        if (k === 0) ware('quader', xm, 0.9, z, 0.36, 0.05, 0.26, KOFFER[li * 2]);
        if (k === 1) ware('quader', xm + 0.1, 0.92, z, 0.14, 0.08, 0.22, '#2a2a30');
      }
      for (let k = 0; k < 4; k++) ware('quader', xm, 0.82 + k * 0.1, 5.75, 0.56, 0.09, 0.42, '#9aa3ad');
      block(xm, 0.6, 5.75, 0.82, 1.2, 0.44, 0, false);
      const ax = xL + 0.85;
      if (li === 1) {
        const scanner = matFor('#e3e7ec', 0.5, { side: THREE.DoubleSide });
        for (const s of [0, 1]) {
          const g = new THREE.CylinderGeometry(0.72, 0.72, 2.2, 12, 1, true, s ? Math.PI * 0.23 : Math.PI * 1.23, Math.PI * 0.54);
          const m = new THREE.Mesh(g, scanner);
          m.position.set(ax, 1.1, 3.0);
          K.group.add(m);
        }
        ware('rund16', ax, 0.03, 3.0, 0.78, 0.06, 0.78, '#9aa3ad');
        ware('rund16', ax, 2.24, 3.0, 0.78, 0.08, 0.78, '#3b6fb6');
        rolle(ax, 2.24, 3.0, 0.78, 0.08, false);
        stoppZone(ax, 3.0, 0, -0.8, 0.8, -0.8, 0.8, 2.18, 2.26);
        for (const s of [-1, 1]) block(ax + s * 0.58, 1.1, 3.0, 0.24, 2.2, 1.1, 0, false);
      } else {
        for (const s of [-1, 1]) {
          ware('quader', ax + s * 0.55, 1.1, 3.0, 0.16, 2.2, 0.55, '#d9dee5');
          block(ax + s * 0.55, 1.1, 3.0, 0.16, 2.2, 0.55, 0, false);
        }
        ware('quader', ax, 2.28, 3.0, 1.26, 0.18, 0.58, '#3b6fb6');
        block(ax, 2.28, 3.0, 1.26, 0.18, 0.58, 0, false);
        ware('quader', ax, 2.28, 3.3, 0.3, 0.08, 0.02, '#57d27a');
      }
      ware('quader', xL + 2.6, 0.55, 3.4, 0.06, 1.1, 4.4, '#8a939e');
      const g = new THREE.PlaneGeometry(4.2, 0.85);
      g.rotateY(Math.PI / 2);
      g.translate(xL + 2.6, 0.62, 3.4);
      SCHEIBEN.push(g);
      ware('quader', xL + 2.6, 1.1, 3.4, 0.1, 0.05, 4.4, '#c8cfd6');
      block(xL + 2.6, 0.55, 3.4, 0.1, 1.1, 4.4, 0, true);
      ware('quader', xL + 1.9, 0.55, 1.4, 0.55, 1.1, 0.45, '#3b6fb6');
      ware('quader', xL + 1.9, 1.12, 1.4, 0.6, 0.04, 0.5, '#f4f1ea');
      block(xL + 1.9, 0.57, 1.4, 0.6, 1.14, 0.5, 0, false);
    });
    schild(4, 19, -14.2, 4.3, 6.4, 0, 3.0, 0.75, DE);
    leuchtFlach(24, -XI, 2.2, 0.9, Math.PI / 2, 0.9, 0.9);
  }

  {
    const PARFUM = ['#ff8ac0', '#f2c14e', '#d15fb8', '#8fd0f0', '#e84a5f', '#ffffff', '#7d5bd6', '#57d2b0'];
    const FLASCHE = ['#2e7a3a', '#8a5226', '#3c86c8', '#c0392b', '#f2c14e', '#5a3a1e'];
    const reihe = (b, abstand) => {
      const n = Math.max(1, Math.floor((b - 0.16) / abstand));
      return [...Array(n).keys()].map((k) => -((n - 1) * abstand) / 2 + k * abstand);
    };
    const parfumFueller = (y, P, b) => {
      reihe(b, 0.28).forEach((lx, k) => {
        const [px, pz] = P(lx);
        const f = PARFUM[(k + Math.round(y * 7)) % 8];
        ware('quader', px, y + 0.07, pz, 0.08, 0.14, 0.06, f);
      });
    };
    const flaschenFueller = (y, P, b) => {
      reihe(b, 0.3).forEach((lx, k) => {
        const [px, pz] = P(lx);
        const f = FLASCHE[(k + Math.round(y * 5)) % 6];
        ware('flasche', px, y + 0.13, pz, 0.065, 0.26, 0.065, f);
        ware('quader', px, y + 0.31, pz, 0.045, 0.1, 0.045, f);
      });
    };
    const schokoFueller = (y, P, b) => {
      reihe(b, 0.4).forEach((lx, k) => {
        const [px, pz] = P(lx);
        const f = ['#7d4ab8', '#c9922a', '#c0392b', '#8a5226', '#2f5fa8'][k % 5];
        ware('quader', px, y + 0.07, pz, 0.32, 0.14, 0.18, f);
        ware('quader', px, y + 0.17, pz, 0.28, 0.06, 0.16, ['#f2c14e', '#ffffff'][k % 2]);
      });
    };
    const plueschFueller = (y, P, b) => {
      reihe(b, 0.46).forEach((lx, k) => {
        const [px, pz] = P(lx);
        const f = ['#a8743a', '#f4f1ea', '#ff9fc8', '#8fd0f0'][k % 4];
        ware('blatt', px, y + 0.12, pz, 0.13, 0.12, 0.1, f);
        ware('blatt', px, y + 0.3, pz, 0.1, 0.09, 0.09, f);
        for (const s of [-1, 1]) ware('blatt', px + s * 0.07, y + 0.38, pz, 0.035, 0.035, 0.03, f);
      });
    };
    const andenkenFueller = (y, P, b) => {
      reihe(b, 0.34).forEach((lx, k) => {
        const [px, pz] = P(lx);
        if (k % 2) {
          ware('quader', px, y + 0.04, pz, 0.14, 0.08, 0.14, '#c0392b');
          ware('blatt', px, y + 0.16, pz, 0.08, 0.08, 0.08, '#d8f0ff');
        } else ware('zylinder', px, y + 0.06, pz, 0.06, 0.12, 0.06, ['#3c86c8', '#f2c14e', '#57b26a', '#e84a5f'][k % 4]);
      });
    };
    regal(-20.3, -8.375, 0, 5.0, 2.0, 0.45, [0.3, 0.7, 1.1, 1.5], '#7a2a40', parfumFueller);
    regal(-12.9, -8.375, 0, 4.6, 2.0, 0.45, [0.3, 0.7, 1.1, 1.5], '#7a2a40', parfumFueller);
    for (const [x, b] of [[-20.3, 5.0], [-12.9, 4.6]]) {
      leuchtFlach(12, x - b / 4, 1.2, -8.6, Math.PI, 1.4, 1.4);
      leuchtFlach(x < -15 ? 13 : 27, x + b / 4, 1.2, -8.6, Math.PI, 1.4, 1.4);
    }
    regal(anW(-XI, 0.5, 1), -4.3, Math.PI / 2, 7.0, 2.2, 0.5, [0.3, 0.75, 1.2, 1.65], '#5a341c', flaschenFueller);
    regal(-20.4, -0.025, Math.PI, 4.8, 1.8, 0.45, [0.3, 0.7, 1.1], '#7a2a40', andenkenFueller);
    regal(-13.3, -0.025, Math.PI, 4.6, 1.8, 0.45, [0.3, 0.7, 1.1], '#7a2a40', schokoFueller);
    for (const [x, b] of [[-20.4, 4.8], [-13.3, 4.6]]) leuchtFlach(x < -15 ? 26 : 22, x, 1.1, 0.2, 0, 1.4, 1.4);
    regal(-20.6, -5.4, 0, 3.0, 1.4, 0.9, [0.35, 0.8], '#f4f1ea', schokoFueller, true);
    regal(-20.6, -2.8, 0, 3.0, 1.4, 0.9, [0.35, 0.8], '#f4f1ea', plueschFueller, true);
    regal(-15.6, -5.4, 0, 3.0, 1.4, 0.9, [0.35, 0.8], '#f4f1ea', andenkenFueller, true);
    regal(-15.6, -2.8, 0, 3.0, 1.4, 0.9, [0.35, 0.8], '#f4f1ea', parfumFueller, true);
    {
      const bx = -11.6, bz = -6.4;
      ware('rund16', bx, 0.15, bz, 0.75, 0.3, 0.75, '#c9922a');
      ware('blatt', bx, 0.72, bz, 0.5, 0.5, 0.42, '#a8743a');
      ware('blatt', bx, 1.32, bz, 0.36, 0.34, 0.32, '#a8743a');
      ware('blatt', bx, 1.28, bz + 0.28, 0.14, 0.11, 0.1, '#e8c890');
      for (const s of [-1, 1]) {
        ware('blatt', bx + s * 0.26, 1.62, bz, 0.12, 0.12, 0.08, '#a8743a');
        ware('blatt', bx + s * 0.46, 0.86, bz + 0.1, 0.16, 0.26, 0.14, '#a8743a');
        ware('blatt', bx + s * 0.24, 0.36, bz + 0.3, 0.17, 0.14, 0.2, '#a8743a');
        ware('blatt', bx + s * 0.12, 1.38, bz + 0.28, 0.035, 0.035, 0.02, '#1c1c20');
      }
      ware('quader', bx, 1.02, bz + 0.36, 0.5, 0.12, 0.04, '#c0392b', 0, 0, 0);
      rolle(bx, 0.15, bz, 0.75, 0.3, false);
      rolle(bx, 0.95, bz, 0.52, 1.3, true);
      stoppZone(bx, bz, 0, -0.8, 0.8, -0.8, 0.8, 1.9, 30);
    }
    {
      const px = -11.8, pz = -3.4;
      let n = 0;
      for (let ebene = 0; ebene < 4; ebene++) {
        const k = 4 - ebene;
        for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
          const f = ['#7d4ab8', '#c9922a', '#c0392b', '#2f5fa8'][(i + j + ebene) % 4];
          ware('quader', px - (k - 1) * 0.17 + i * 0.34, 0.12 + ebene * 0.24, pz - (k - 1) * 0.17 + j * 0.34, 0.32, 0.22, 0.32, f);
          n++;
        }
      }
      block(px, 0.24, pz, 1.36, 0.48, 1.36, 0, false);
      block(px, 0.6, pz, 0.68, 1.2, 0.68, 0, false);
    }
    {
      const kx = -10.2, kz = -1.2;
      ware('quader', kx, 0.5, kz, 0.6, 1.0, 2.2, '#5a1830');
      ware('quader', kx, 1.02, kz, 0.68, 0.04, 2.28, '#f4f1ea');
      ware('quader', kx - 0.05, 1.2, kz - 0.5, 0.3, 0.3, 0.04, '#1c1c20');
      block(kx - 0.05, 1.21, kz - 0.5, 0.34, 0.3, 0.14, 0, true);
      ware('quader', kx, 1.08, kz + 0.6, 0.3, 0.1, 0.3, '#2a2a30');
      for (let k = 0; k < 3; k++) ware('quader', kx, 1.12 + k * 0.02, kz + 0.1, 0.24, 0.02, 0.3, ['#c0392b', '#f2c14e', '#ffffff'][k]);
      block(kx, 0.53, kz, 0.68, 1.06, 2.28, 0, false);
    }
    for (const z of [-8.2, -0.2]) {
      ware('quader', -9.0, 1.6, z, 0.5, 3.2, 0.5, '#5a1830');
      block(-9.0, 1.6, z, 0.5, 3.2, 0.5, 0, false);
    }
    deko(-9.0, 3.45, -4.2, 0.5, 0.5, 8.5, matFor('#5a1830', 0.8));
    block(-9.0, 3.45, -4.2, 0.5, 0.5, 8.5, 0, false);
    schildFlaeche(5, -8.745, 3.45, -4.2, Math.PI / 2, 3.2, 0.42);
    schildFlaeche(5, -9.255, 3.45, -4.2, -Math.PI / 2, 3.2, 0.42);
    licht(-16.0, 3.0, -4.2, 6.0, [1.0, 0.86, 0.66], 0.32);
    licht(-21.0, 3.0, -4.2, 5.0, [1.0, 0.86, 0.66], 0.3);
    licht(-11.0, 3.0, -4.2, 5.0, [1.0, 0.86, 0.66], 0.3);
  }

  {
    if (!W) {
      ware('rund16', -1.8, 0.28, -2.6, 2.0, 0.56, 2.0, '#c9ccd2');
      ware('rund16', -1.8, 0.57, -2.6, 1.86, 0.04, 1.86, '#6b4428');
      for (const [dx, dz, s] of [[-0.6, -0.5, 1.2], [0.7, 0.2, 1.0], [-0.2, 0.8, 0.9]]) {
        ware('zylinder', -1.8 + dx, 0.6 + 1.0 * s, -2.6 + dz, 0.1 * s, 2.0 * s, 0.1 * s, '#7a4a24');
        for (const [ex, ey, ez, r] of [[0, 2.6, 0, 0.9], [0.5, 2.3, 0.2, 0.7], [-0.45, 2.35, -0.25, 0.72], [0.1, 2.95, -0.2, 0.6]]) {
          ware('blatt', -1.8 + dx + ex * s, 0.6 + ey * s, -2.6 + dz + ez * s, r * s, r * s * 0.9, r * s, '#4f9a3c', rnd() * 2, rnd() * 3, 0);
        }
      }
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        ware('blatt', -1.8 + Math.cos(a) * 1.6, 0.68, -2.6 + Math.sin(a) * 1.6, 0.14, 0.12, 0.14, ['#e84a5f', '#f2c14e', '#d15fb8', '#ffffff'][i % 4]);
      }
      rolle(-1.8, 2.5, -2.6, 2.0, 5.0, true);
      stoppZone(-1.8, -2.6, 0, -1.6, 1.6, -1.6, 1.6, 1.6, 30);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bx = -1.8 + Math.cos(a) * 3.4, bz = -2.6 + Math.sin(a) * 3.4;
      bank(bx, bz, -a + Math.PI / 2, 1.8, '#3b6fb6');
    }
    {
      const fx = 2.0, fz = 2.4;
      ware('quader', fx, 1.3, fz, 0.18, 2.6, 0.18, '#5a636e');
      ware('quader', fx, 0.04, fz, 0.6, 0.08, 0.6, '#5a636e');
      ware('quader', fx, 3.0, fz, 1.3, 0.72, 1.3, '#1c1c20');
      for (let k = 0; k < 4; k++) {
        const ry = (k * Math.PI) / 2;
        tafel(fidsMat, (g) => g, fx + Math.sin(ry) * 0.66, 3.0, fz + Math.cos(ry) * 0.66, ry, 1.2, 0.6);
      }
      rolle(fx, 1.3, fz, 0.13, 2.6, true);
      block(fx, 3.0, fz, 1.3, 0.72, 1.3, 0, true);
    }
    schild(0, 2, -3.1, 4.6, -7.6, 0, 2.6, 0.62, DE);
    schild(1, 3, -0.3, 4.6, -7.6, 0, 2.6, 0.62, DE);
    schild(16, 16, 15.4, 4.4, -1.4, 0, 2.6, 0.62, DE);
    schild(6, null, 10.1, 5.75, -6.7, 0, 2.6, 0.62, DE);
    wandFlach(2, 8.5, 3.6, ZB - 0.15, Math.PI, 2.4, 0.58);
    pflanze(-7.6, -6.6, 1.2, '#3b6fb6');
    pflanze(-3.6, 3.4, 1.2, '#3b6fb6');
    pflanze(4.2, -6.4, 1.1, '#3b6fb6', '#f2c14e');
  }

  {
    const zaun = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
      ware('quader', (x0 + x1) / 2, 0.25, (z0 + z1) / 2, 0.2, 0.5, len, '#3c86c8', 0, ry);
      ware('quader', (x0 + x1) / 2, 0.52, (z0 + z1) / 2, 0.24, 0.06, len + 0.04, '#f2c14e', 0, ry);
      block((x0 + x1) / 2, 0.275, (z0 + z1) / 2, 0.24, 0.55, len + 0.04, ry, false);
    };
    zaun(-3.4, -10.6, -0.6, -10.6);
    zaun(1.6, -10.6, 4.6, -10.6);
    zaun(-3.4, -15.95, -3.4, -13.8);
    zaun(-3.4, -12.4, -3.4, -10.6);
    zaun(4.6, -15.95, 4.6, -13.6);
    zaun(4.6, -12.2, 4.6, -10.6);
    {
      const px = 0.6, pz = -13.2;
      ware('rund16', px, 0.55, pz, 0.5, 3.2, 0.5, '#f4f6f8', 0, 0, Math.PI / 2);
      ware('kuppel', px + 1.6, 0.55, pz, 0.5, 0.7, 0.5, '#e84a5f', 0, 0, -Math.PI / 2);
      ware('konus16', px - 1.95, 0.6, pz, 0.5, 0.7, 0.5, '#f4f6f8', 0, 0, Math.PI / 2);
      ware('quader', px + 0.2, 0.42, pz, 0.9, 0.1, 3.4, '#3c86c8');
      ware('quader', px - 2.0, 1.15, pz, 0.6, 0.9, 0.1, '#e84a5f', 0, 0, 0.3);
      ware('quader', px - 2.0, 0.75, pz, 0.45, 0.06, 1.4, '#3c86c8');
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) ware('quader', px - 0.8 + k * 0.5, 0.72, pz + s * 0.49, 0.22, 0.18, 0.03, '#2a3a5a');
      ware('quader', px + 1.75, 0.82, pz, 0.24, 0.16, 0.7, '#2a3a5a', 0, 0, 0.5);
      ware('quader', px, 0.55, pz, 3.2, 0.12, 1.02, '#e84a5f');
      block(px - 0.125, 0.55, pz, 4.75, 1.1, 1.0, 0, false);
      block(px + 0.2, 0.235, pz, 0.9, 0.47, 3.4, 0, false);
      block(px - 2.0, 0.39, pz, 0.45, 0.78, 1.4, 0, false);
      block(px - 2.1, 1.0, pz, 0.8, 1.1, 0.12, 0, true);
    }
    for (const [x, z, art, f, s] of [[-2.7, -15.2, 'w', '#e84a5f', 0.5], [3.6, -15.0, 'w', '#3c86c8', 0.5], [3.7, -11.5, 'w', '#f2c14e', 0.45], [3.7, -11.5, 'w2', '#3c86c8', 0.45]]) {
      if (art === 'w') {
        ware('quader', x, s / 2, z, s, s, s, f);
        block(x, s / 2, z, s, s, s, 0, true);
      } else if (art === 'w2') {
        ware('quader', x, s * 1.5, z, s, s, s, f, 0, 0.4, 0);
        block(x, s * 1.5, z, s, s, s, 0.4, true);
      } else {
        ware('rund16', x, s / 2, z, 0.3, s, 0.3, f);
        rolle(x, s / 2, z, 0.3, s, false);
      }
    }
    schild(17, 17, 0.5, 3.0, -10.6, 0, 2.4, 0.6, DE);
  }

  {
    schalter(-14.0, -14.45, 0, 2.4, '#2f5fa8');
    pylon(17, -11.6, -14.8, 0);
    doppelreihe(-22.6, -11.6, 8, '#2f5fa8');
    doppelreihe(-10.4, -11.6, 8, '#2f5fa8');
    einzelreihe(-22.6, -13.6, 6, -1, '#2f5fa8');
    einzelreihe(-9.6, -13.6, 6, -1, '#2f5fa8');
    {
      const tx = -16.4, tz = -10.0;
      ware('quader', tx, 1.0, tz, 1.4, 0.05, 0.6, '#f4f1ea');
      ware('quader', tx, 0.5, tz, 0.12, 1.0, 0.12, '#5a636e');
      ware('quader', tx, 0.03, tz, 0.6, 0.06, 0.4, '#5a636e');
      for (let k = 0; k < 4; k++) ware('quader', tx - 0.5 + k * 0.33, 1.04, tz, 0.1, 0.03, 0.06, '#1c1c20');
      block(tx, 0.51, tz, 1.4, 1.03, 0.6, 0, false);
    }
    pflanze(-23.1, -9.3, 1.1, '#3b6fb6');
    pflanze(-23.1, -15.1, 1.1, '#3b6fb6');
    pflanze(-4.9, -15.1, 1.0, '#3b6fb6');
    leuchtFlach(23, -XI, 3.4, -12.2, Math.PI / 2, 1.0, 1.0);
  }

  {
    schalter(15.0, -14.45, 0, 2.4, '#d63a3a');
    pylon(18, 17.6, -14.8, 0);
    doppelreihe(7.6, -11.4, 7, '#d63a3a');
    doppelreihe(18.0, -11.4, 8, '#d63a3a');
    einzelreihe(7.6, -13.6, 6, -1, '#d63a3a');
    einzelreihe(19.0, -13.6, 6, -1, '#d63a3a');
    pflanze(12.4, -15.2, 1.0, '#eef1f4');
    pflanze(23.15, -9.8, 1.0, '#eef1f4');
    for (const [x, z] of [[9.2, -9.3], [15.0, -9.3], [20.8, -9.3], [9.2, -14.0], [20.8, -14.0], [15.0, -12.2]]) {
      deko(x, DG - 0.01, z, 1.6, 0.02, 0.6, leuchtMat);
      licht(x, DG - 0.3, z, 5.0, [1.0, 0.96, 0.9], 0.3);
    }
    koffer(10.6, 0, -9.6, 0.2, 2, KOFFER[9]);
    block(10.6, 0.38, -9.6, 0.52, 0.76, 0.3, 0.2, false);
  }

  {
    const y = OG;
    {
      const bz = anW(ZNI, 0.5, 1);
      ware('quader', 12.8, y + 1.03, bz, 11.6, 0.05, 0.5, '#f4f1ea');
      ware('quader', 12.8, y + 0.52, bz - 0.1, 11.6, 1.0, 0.3, '#6b4428');
      block(12.8, y + 0.53, bz, 11.6, 1.06, 0.5, 0, false);
      for (let k = 0; k < 12; k++) hockerOben(7.5 + k * 0.9, -14.92, '#d63a3a');
      for (const x of [8.4, 16.2]) {
        ware('zylinder', x, y + 1.12, bz, 0.06, 0.14, 0.06, '#5a636e');
        ware('quader', x, y + 1.24, bz + 0.02, 0.22, 0.1, 0.12, '#2a3040');
        block(x, y + 1.18, bz + 0.02, 0.26, 0.24, 0.2, 0, true);
        for (const s of [-1, 1]) ware('zylinder', x + s * 0.05, y + 1.24, bz + 0.1, 0.035, 0.08, 0.035, '#1c1c20', Math.PI / 2, 0, 0);
      }
    }
    {
      const cx = 19.95;
      ware('quader', cx, y + 0.52, -12.9, 0.7, 1.04, 4.0, '#6b4428');
      ware('quader', cx, y + 1.065, -12.9, 0.78, 0.05, 4.08, '#2a2c30');
      ware('quader', cx - 0.36, y + 0.55, -12.9, 0.02, 0.6, 3.6, '#c9922a');
      block(cx, y + 0.545, -12.9, 0.78, 1.09, 4.08, 0, false);
      {
        const vx = cx, vz = -12.2;
        for (const [dx, dy, dz, w, h, d] of [[0, 0.02, 0, 0.6, 0.04, 1.0], [0, 0.5, 0, 0.6, 0.03, 1.0], [-0.29, 0.25, 0, 0.02, 0.5, 1.0], [0.29, 0.25, 0, 0.02, 0.5, 1.0]]) ware('quader', vx + dx, y + 1.09 + dy, vz + dz, w, h, d, '#c8cfd6');
        for (let k = 0; k < 4; k++) {
          ware('rund16', vx, y + 1.17, vz - 0.36 + k * 0.24, 0.09, 0.1, 0.09, ['#f6d0e0', '#8a5226', '#f2c14e', '#ffffff'][k]);
          ware('rund16', vx, y + 1.6, vz - 0.36 + k * 0.24, 0.07, 0.08, 0.07, ['#e84a5f', '#57b26a', '#f6d0e0', '#8a5226'][k]);
        }
        for (const s of [-1, 1]) {
          const g = new THREE.PlaneGeometry(1.0, 0.5);
          g.rotateY(Math.PI / 2);
          g.translate(vx + s * 0.3, y + 1.34, vz);
          SCHEIBEN.push(g);
        }
        block(vx, y + 1.35, vz, 0.62, 0.52, 1.02, 0, true);
      }
      const hx = anW(XI, 0.62, -1);
      ware('quader', hx, y + 0.46, -12.8, 0.62, 0.92, 4.4, '#6b4428');
      ware('quader', hx, y + 0.94, -12.8, 0.66, 0.04, 4.44, '#2a2c30');
      block(hx, y + 0.48, -12.8, 0.62, 0.96, 4.44, 0, false);
      {
        const mx = hx - 0.04, mz = -13.6;
        ware('quader', mx, y + 1.22, mz, 0.5, 0.52, 0.7, '#c8cfd6');
        ware('quader', mx - 0.26, y + 1.28, mz, 0.02, 0.24, 0.5, '#1c1c20');
        ware('quader', mx - 0.2, y + 1.02, mz, 0.12, 0.1, 0.5, '#5a636e');
        for (const dz of [-0.15, 0.15]) ware('zylinder', mx - 0.22, y + 1.02, mz + dz, 0.04, 0.08, 0.04, '#f4f1ea');
        block(anW(XI, 0.66, -1), y + 1.22, mz, 0.66, 0.56, 0.72, 0, true);
        for (let k = 0; k < 6; k++) ware('zylinder', hx - 0.1, y + 1.0, -12.2 + k * 0.16, 0.05, 0.08, 0.05, ['#ffffff', '#e84a5f', '#f2c14e'][k % 3]);
      }
      bild(16, XI - 0.03, y + 2.1, -14.0, -Math.PI / 2, 1.3, 1.3);
      bild(28, XI - 0.03, y + 2.1, -12.4, -Math.PI / 2, 1.3, 1.3);
      for (const z of [-14.0, -12.4]) deko(XI - 0.01, y + 2.1, z, 0.02, 1.36, 1.36, rahmenDunkel);
      wandFlach(6, XI, y + 3.05, -13.2, -Math.PI / 2, 2.2, 0.52);
      for (const z of [-14.5, -13.5, -12.5, -11.5]) hockerOben(19.05, z, '#24584a');
    }
    tischOben(9.6, -13.0, '#f4f1ea', '#3b6fb6');
    tischOben(12.8, -11.0, '#f4f1ea', '#e84a5f');
    tischOben(15.8, -13.0, '#f4f1ea', '#57b26a');
    tischOben(16.4, -9.6, '#f4f1ea', '#f2c14e');
    {
      sofaOben(7.2, -10.0, Math.PI / 2, 2.0, '#2bb3a8');
      sofaOben(8.4, -11.4, 0, 1.0, '#d15fb8');
      ware('quader', 8.4, y + 0.36, -10.0, 0.6, 0.04, 0.9, '#f4f1ea');
      ware('quader', 8.4, y + 0.17, -10.0, 0.5, 0.34, 0.8, '#5a636e');
      block(8.4, y + 0.19, -10.0, 0.6, 0.38, 0.9, 0, false);
    }
    pflanzeOben(6.75, -14.0);
    pflanzeOben(14.0, -7.85);
    pflanzeOben(18.4, -7.85);
    licht(9.0, y + 2.8, -11.0, 6.0, [1.0, 0.94, 0.86], 0.3);
    licht(15.0, y + 2.8, -11.0, 6.0, [1.0, 0.94, 0.86], 0.3);
    licht(21.5, y + 2.8, -12.5, 5.0, [1.0, 0.9, 0.78], 0.32);
  }
  function hockerOben(x, z, f) {
    ware('zylinder', x, OG + 0.76, z, 0.18, 0.06, 0.18, f);
    ware('zylinder', x, OG + 0.38, z, 0.03, 0.76, 0.03, '#5a636e');
    ware('zylinder', x, OG + 0.02, z, 0.18, 0.04, 0.18, '#5a636e');
    rolle(x, OG + 0.395, z, 0.18, 0.79, false);
  }
  function tischOben(x, z, platteF, stuhlF) {
    const h = 0.74, r = 0.45;
    ware('rund16', x, OG + h - 0.02, z, r, 0.04, r, platteF);
    ware('zylinder', x, OG + h / 2, z, 0.05, h, 0.05, '#5a636e');
    ware('zylinder', x, OG + 0.02, z, 0.26, 0.04, 0.26, '#5a636e');
    rolle(x, OG + h / 2, z, r, h, false);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const cx = x + Math.cos(a) * (r + 0.2), cz = z + Math.sin(a) * (r + 0.2);
      const ry = Math.atan2(x - cx, z - cz);
      const T = platz(cx, cz, ry);
      ware('quader', cx, OG + 0.45, cz, 0.42, 0.05, 0.42, stuhlF, 0, ry);
      for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
        const [px, pz] = T(lx, lz);
        ware('quader', px, OG + 0.22, pz, 0.04, 0.44, 0.04, '#5a636e', 0, ry);
      }
      const [bx, bz] = T(0, -0.2);
      ware('quader', bx, OG + 0.72, bz, 0.42, 0.44, 0.04, stuhlF, -0.08, ry);
      block(cx, OG + 0.24, cz, 0.42, 0.48, 0.42, ry, false);
      block(bx, OG + 0.72, bz, 0.42, 0.52, 0.08, ry, true);
    }
  }
  function sofaOben(x, z, ry, laenge, farbe) {
    const T = platz(x, z, ry);
    ware('quader', x, OG + 0.2, z, laenge, 0.3, 0.9, '#4a4f58', 0, ry);
    const [px, pz] = T(0, 0.06);
    ware('quader', px, OG + 0.42, pz, laenge - 0.4, 0.16, 0.74, farbe, 0, ry);
    const [bx, bz] = T(0, -0.33);
    ware('quader', bx, OG + 0.66, bz, laenge, 0.62, 0.24, farbe, -0.08, ry);
    for (const s of [-1, 1]) {
      const [ax, az] = T(s * (laenge / 2 - 0.1), 0);
      ware('quader', ax, OG + 0.5, az, 0.2, 0.36, 0.9, farbe, 0, ry);
      block(ax, OG + 0.34, az, 0.2, 0.68, 0.9, ry, false);
    }
    block(x, OG + 0.25, z, laenge, 0.5, 0.9, ry, false);
    block(bx, OG + 0.55, bz, laenge, 1.1, 0.3, ry, false);
  }
  function pflanzeOben(x, z) {
    ware('rund16', x, OG + 0.25, z, 0.32, 0.5, 0.32, '#eef1f4');
    for (let i = 0; i < 6; i++) ware('blatt', x + (rnd() - 0.5) * 0.3, OG + 0.65 + i * 0.13, z + (rnd() - 0.5) * 0.3, 0.22, 0.18, 0.22, i % 2 ? '#3f8a3a' : '#57a84a', rnd(), rnd() * 3, rnd());
    rolle(x, OG + 0.7, z, 0.34, 1.4, true);
  }

  {
    for (const [x0, x1, idx, menu, farbe] of [[10.9, 15.5, 22, 14, '#c0392b'], [19.8, 23.93, 23, 15, '#2f8f6a']]) {
      const xm = (x0 + x1) / 2, b = x1 - x0, cz = anW(ZB - 0.15, 0.9, -1);
      ware('quader', xm, 0.55, cz, b, 1.1, 0.9, farbe);
      ware('quader', xm, 1.125, cz, b + 0.06, 0.05, 0.96, '#f4f1ea');
      ware('quader', xm, 0.6, cz - 0.455, b - 0.3, 0.5, 0.02, '#f4f1ea');
      block(xm, 0.575, cz, b + 0.06, 1.15, 0.96, 0, false);
      for (let k = 0; k < 3; k++) ware('quader', xm - b / 4 + k * b / 4, 1.2, cz + 0.1, 0.3, 0.1, 0.2, ['#e8a040', '#ffffff', '#f2c14e'][k]);
      for (const dx of [-b / 4, b / 4]) {
        bild(menu, xm + dx, 2.4, ZB - 0.17, Math.PI, 1.1, 1.1);
        deko(xm + dx, 2.4, ZB - 0.155, 1.16, 1.16, 0.01, rahmenDunkel);
      }
      deko(xm, 3.45, ZB - 0.45, b, 0.5, 0.6, matFor(farbe, 0.8));
      block(xm, 3.45, ZB - 0.45, b, 0.5, 0.6, 0, false);
      block(xm, 2.175, anW(ZB - 0.15, 0.12, -1), b, 2.05, 0.12, 0, true);
      wandFlach(idx, xm, 3.45, ZB - 0.75, Math.PI, 2.2, 0.42);
      stoppZone(xm, ZB - 0.45, 0, -b / 2, b / 2, -0.32, 0.3, 3.2, 3.68);
      licht(xm, 2.6, cz - 0.8, 4.0, [1.0, 0.9, 0.75], 0.3);
    }
    for (const [x, z] of [[13.4, -3.4], [17.4, -3.4], [13.4, 1.4], [17.4, 1.4]]) {
      ware('quader', x, 0.72, z, 0.9, 0.04, 0.9, '#f4f1ea');
      ware('quader', x, 0.36, z, 0.08, 0.72, 0.08, '#5a636e');
      ware('quader', x, 0.02, z, 0.5, 0.04, 0.5, '#5a636e');
      block(x, 0.37, z, 0.96, 0.74, 0.96, 0, false);
      [[0, -0.62, 0], [0, 0.62, Math.PI], [-0.62, 0, Math.PI / 2], [0.62, 0, -Math.PI / 2]].forEach(([dx, dz, ry], k) => stuhl(x + dx, z + dz, ry, ['#f2c14e', '#e84a5f', '#3c86c8', '#57b26a'][(k + Math.round(x)) % 4]));
    }
    {
      const mx = 20.6, mz = 2.6;
      for (const [dx, f] of [[-0.42, '#3c86c8'], [0, '#f2c14e'], [0.42, '#57b26a']]) {
        ware('quader', mx + dx, 0.45, mz, 0.4, 0.9, 0.5, f);
        ware('quader', mx + dx, 0.82, mz + 0.26, 0.2, 0.06, 0.02, '#1c1c20');
      }
      block(mx, 0.45, mz, 1.26, 0.9, 0.5, 0, false);
    }
    leuchtFlach(21, XI, 2.5, -2.4, -Math.PI / 2, 3.0, 2.0);
    leuchtFlach(22, 13.2, 5.2, ZB - 0.15, Math.PI, 2.6, 2.6);
    leuchtFlach(6, 21.8, 5.2, ZB - 0.15, Math.PI, 2.6, 2.6);
    leuchtFlach(31, XB - 0.15, 4.8, 10.2, -Math.PI / 2, 2.6, 2.6);
    leuchtFlach(2, -XI, 4.4, -4.3, Math.PI / 2, 2.4, 2.4);
    leuchtFlach(4, -XI, 4.4, -9.4, Math.PI / 2, 2.2, 2.2);
    pflanze(23.1, -6.2, 1.1, '#3b6fb6');
  }

  {
    const stadion = (r, l) => {
      const s = new THREE.Shape();
      s.moveTo(-l / 2, -r);
      s.lineTo(l / 2, -r);
      s.absarc(l / 2, 0, r, -Math.PI / 2, Math.PI / 2, false);
      s.lineTo(-l / 2, r);
      s.absarc(-l / 2, 0, r, Math.PI / 2, Math.PI * 1.5, false);
      return s;
    };
    const ausStadion = (r, l, y0, h, farbe, cx, cz) => {
      const g = new THREE.ExtrudeGeometry(stadion(r, l), { depth: h, bevelEnabled: false, curveSegments: 6 });
      g.rotateX(-Math.PI / 2);
      g.translate(cx, y0, cz);
      g.setIndex([...Array(g.attributes.position.count).keys()]);
      const m = new THREE.Mesh(g, matFor(farbe, 0.5));
      K.group.add(m);
      return m;
    };
    const band = (cx, cz, l, nr) => {
      const r = 1.3;
      ausStadion(r, l, 0, 0.4, '#b9c1ca', cx, cz);
      ausStadion(r - 0.03, l, 0.4, 0.035, '#2a2c30', cx, cz);
      ausStadion(0.62, l, 0.435, 0.3, '#d9dee5', cx, cz);
      ausStadion(0.66, l, 0.4, 0.04, '#8a939e', cx, cz);
      block(cx, 0.22, cz, l, 0.44, 2 * r, 0, true);
      for (const s of [-1, 1]) rolle(cx + s * l / 2, 0.22, cz, r, 0.44, true);
      block(cx, 0.58, cz, l, 0.3, 1.3, 0, true);
      for (const s of [-1, 1]) rolle(cx + s * l / 2, 0.58, cz, 0.65, 0.3, true);
      const xa = cx + l / 2 + r - 0.3;
      ware('quader', (xa + XA) / 2, 0.22, cz, XA - xa, 0.44, 0.9, '#b9c1ca');
      ware('quader', (xa + XA) / 2, 0.45, cz, XA - xa, 0.02, 0.84, '#2a2c30');
      for (const s of [-1, 1]) ware('quader', (xa + XA) / 2, 0.52, cz + s * 0.44, XA - xa, 0.16, 0.04, '#d9dee5');
      block((xa + XA) / 2, 0.3, cz, XA - xa, 0.6, 0.92, 0, false);
      const plaetze = [];
      for (let k = 0; k < 5; k++) plaetze.push([cx - l / 2 + 0.6 + k * (l - 1.2) / 4, cz - 0.95, 0]);
      for (let k = 0; k < 4; k++) plaetze.push([cx - l / 2 + 1.0 + k * (l - 2) / 3, cz + 0.95, 0]);
      plaetze.push([cx + l / 2 + 0.95, cz, Math.PI / 2], [cx - l / 2 - 0.95, cz, Math.PI / 2]);
      plaetze.forEach(([kx, kz, ry], i) => {
        if ((i + nr) % 3 === 2) return;
        const f = KOFFER[(i * 3 + nr * 5) % 10];
        const gr = (i + nr) % 3;
        const h = koffer(kx, 0.435, kz, ry + (i % 2 ? 0.3 : -0.2), gr, f, true);
        block(kx, 0.435 + h / 2, kz, 0.54, h, 0.72, ry + (i % 2 ? 0.3 : -0.2), false);
      });
      for (let k = 0; k < 2; k++) {
        const kx = xa + 1.6 + k * 2.2;
        const h = koffer(kx, 0.455, cz, Math.PI / 2 + 0.2, k, KOFFER[(k + nr * 3 + 4) % 10], true);
        block(kx, 0.455 + h / 2, cz, 0.54, h, 0.72, Math.PI / 2 + 0.2, false);
      }
      {
        const sx = cx - l / 2 - r - 0.6;
        ware('quader', sx, 1.2, cz, 0.12, 2.4, 0.12, '#5a636e');
        ware('quader', sx, 0.04, cz, 0.5, 0.08, 0.5, '#5a636e');
        ware('quader', sx, 2.5, cz, 0.1, 0.9, 0.9, '#1c1c20');
        for (const s of [1, -1]) bild(19 + nr, sx + s * 0.056, 2.5, cz, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0.8, 0.8);
        rolle(sx, 1.2, cz, 0.1, 2.4, true);
        block(sx, 2.5, cz, 0.1, 0.9, 0.9, 0, true);
      }
    };
    band(12.6, 8.4, 6.0, 0);
    band(12.6, 12.6, 6.0, 1);
    wagenReihe(5.8, 10.9, Math.PI, 5);
    wagenReihe(5.8, 15.4, Math.PI, 4);
    wagen(9.8, 15.1, 1.4, [KOFFER[2], KOFFER[6]]);
    {
      const lz = anW(ZB + 0.15, 0.7, 1);
      ware('quader', 21.6, 0.52, lz, 2.4, 1.04, 0.7, '#1f2e4f');
      ware('quader', 21.6, 1.065, lz, 2.46, 0.05, 0.76, '#f4f1ea');
      block(21.6, 0.545, lz, 2.46, 1.09, 0.76, 0, false);
      for (const [dx, f] of [[-0.8, KOFFER[1]], [0.7, KOFFER[4]]]) {
        koffer(21.6 + dx, 1.09, lz, 0.2, 0, f, true);
        block(21.6 + dx, 1.19, lz, 0.36, 0.2, 0.5, 0.2, false);
      }
      wandFlach(24, 21.6, 2.5, ZB + 0.15, 0, 2.0, 0.48);
    }
    wandFlach(10, XB + 0.15, 3.1, 7.8, Math.PI / 2, 2.2, 0.36);
    wandFlach(11, XB + 0.15, 3.1, 12.6, Math.PI / 2, 2.2, 0.36);
    schild(12, 13, 12.6, 3.6, 10.5, Math.PI, 1.8, 0.45, DE);
    leuchtFlach(4, XI, 2.6, 10.5, -Math.PI / 2, 1.8, 1.8);
    leuchtFlach(5, XI, 2.6, 14.6, -Math.PI / 2, 1.6, 1.6);
    licht(9.5, 5.0, 10.5, 7.0, [1.0, 0.98, 0.94], 0.2);
    licht(17.5, 5.0, 10.5, 7.0, [1.0, 0.98, 0.94], 0.2);
  }

  {
    const kx0 = 0.4, kx1 = 3.4, kz0 = 9.2, kz1 = 11.2, kh = 2.8;
    stueck(kx0, kx1, 0, kh, kz0, kz1, matFor('#a8743a', 0.8));
    deko((kx0 + kx1) / 2, kh + 0.05, (kz0 + kz1) / 2, kx1 - kx0 + 0.04, 0.1, kz1 - kz0 + 0.04, matFor('#6b3f22', 0.8));
    block((kx0 + kx1) / 2, kh / 2 + 0.05, (kz0 + kz1) / 2, kx1 - kx0, kh + 0.1, kz1 - kz0, 0, false);
    deko((kx0 + kx1) / 2, 1.0, kz1 + 0.2, kx1 - kx0 - 0.2, 0.06, 0.4, matFor('#f4f1ea', 0.8));
    block((kx0 + kx1) / 2, 0.52, kz1 + 0.2, kx1 - kx0 - 0.2, 1.04, 0.4, 0, false);
    deko((kx0 + kx1) / 2, 0.5, kz1 + 0.21, kx1 - kx0 - 0.3, 0.9, 0.36, matFor('#6b3f22', 0.8));
    deko((kx0 + kx1) / 2, 1.6, kz1 + 0.01, kx1 - kx0 - 0.4, 1.0, 0.02, matFor('#2a1a10', 0.9));
    for (let k = 0; k < 4; k++) ware('zylinder', kx0 + 0.6 + k * 0.6, 1.08, kz1 + 0.2, 0.05, 0.08, 0.05, ['#ffffff', '#e84a5f', '#f2c14e', '#ffffff'][k]);
    wandFlach(21, (kx0 + kx1) / 2, 2.57, kz1, 0, 1.8, 0.36);
    bild(16, kx0 - 0.02, 1.6, (kz0 + kz1) / 2, -Math.PI / 2, 1.1, 1.1);
    for (let k = 0; k < 5; k++) {
      ware('quader', kx0 + 0.3 + k * 0.6, 2.2, kz1 + 0.42, 0.6, 0.03, 0.8, k % 2 ? '#ffffff' : '#c0392b', 0.3, 0, 0);
    }
    block((kx0 + kx1) / 2, 2.2, kz1 + 0.42, kx1 - kx0, 0.3, 0.84, 0, false);
    stoppZone((kx0 + kx1) / 2, kz1 + 0.42, 0, -(kx1 - kx0) / 2, (kx1 - kx0) / 2, -0.42, 0.42, 2.05, 2.33);
    licht((kx0 + kx1) / 2, 2.2, kz1 + 1.0, 3.5, [1.0, 0.88, 0.7], 0.3);
  }
  {
    const mx = -0.6, mz = 13.6;
    ware('quader', mx, 4.2, mz, 0.9, 0.6, 0.9, '#e8583a');
    block(mx, (3.9 + DE) / 2, mz, 0.94, DE - 3.9, 0.94, 0, true);
    for (let k = 0; k < 4; k++) {
      const ry = (k * Math.PI) / 2;
      schildFlaeche(14, mx + Math.sin(ry) * 0.46, 4.2, mz + Math.cos(ry) * 0.46, ry, 0.86, 0.22);
    }
    for (const s of [-1, 1]) ware('faden', mx + s * 0.3, (4.5 + DE) / 2, mz, 0.01, DE - 4.5, 0.01, '#3a4250');
  }
  {
    const ix = -2.2, iz = 12.2;
    ware('rund16', ix, 0.52, iz, 0.9, 1.04, 0.9, '#2a7fd0');
    ware('rund16', ix, 1.065, iz, 0.96, 0.05, 0.96, '#f4f1ea');
    ware('rund16', ix, 0.52, iz, 0.4, 1.06, 0.4, '#1f5fa8');
    rolle(ix, 0.545, iz, 0.96, 1.09, false);
    ware('quader', ix, 1.25, iz - 0.3, 0.36, 0.26, 0.04, '#1c1c20');
    block(ix, 1.24, iz - 0.3, 0.4, 0.3, 0.14, 0, true);
    ware('quader', ix, 2.0, iz, 0.08, 1.9, 0.08, '#5a636e');
    block(ix, 2.13, iz, 0.12, 2.1, 0.12, 0, true);
    schild(15, 15, ix, 2.9, iz, 0, 1.8, 0.45);
  }
  {
    bank(1.8, 6.4, 0, 2.0, '#3b6fb6');
    pflanze(4.2, 5.8, 1.0, '#eef1f4');
    pflanze(-1.0, 8.2, 1.0, '#eef1f4');
  }

  {
    const lampen = [];
    for (const x of [-18, -9, 0, 9, 18]) for (const z of [-12, -4, 4, 12]) lampen.push([x, z]);
    for (const [x, z] of lampen) {
      licht(x, 5.8, z, 9.5, [1.0, 0.97, 0.92], x > XG && z < ZG ? 0.14 : 0.2);
    }
    for (let x = -21; x <= 21; x += 6) {
      licht(x, 1.8, ZNI + 0.8, 5.0, [0.86, 0.93, 1.0], 0.26);
      licht(x, 1.8, ZSI - 0.8, 4.5, [0.86, 0.93, 1.0], 0.22);
    }
    for (const z of [-12, -4, 4, 12]) {
      licht(-XI + 1.0, 3.0, z, 5.0, [1.0, 0.97, 0.92], 0.16);
      licht(XI - 1.0, 3.0, z, 5.0, [1.0, 0.97, 0.92], 0.16);
    }
  }

  const neu = (geo, mat, x, y, z, rx, ry, rz) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0, 'YXZ');
    m.userData.keinProbe = true;
    K.group.add(m);
    return m;
  };
  const prisma = (pts, dicke) => {
    const s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: dicke, bevelEnabled: false });
    g.setIndex([...Array(g.attributes.position.count).keys()]);
    return g;
  };
  const fluegel = (pts, dicke) => {
    const g = prisma(pts, dicke);
    g.rotateX(Math.PI / 2);
    g.translate(0, dicke, 0);
    return g;
  };
  const flosse = (pts, dicke) => {
    const g = prisma(pts, dicke);
    g.rotateY(-Math.PI / 2);
    g.translate(dicke / 2, 0, 0);
    return g;
  };
  const flugzeug = (px, pz, ry, s, farbe, logo, art, yo) => {
    const T = platz(px, pz, ry);
    const Y0 = yo || 0;
    const R = 1.9 * s, YM = Y0 + 3.2 * s;
    const weiss = '#f4f6f8', grau = '#c3cad3', dunkel = '#20242c';
    const teil = (a, lx, y, lz, sx, sy, sz, f, rx, rz) => {
      const [x, z] = T(lx, lz);
      ware(a, x, y, z, sx, sy, sz, f, rx || 0, ry, rz || 0);
    };
    teil('ar', 0, YM, -1 * s, R, 20 * s, R, weiss, Math.PI / 2);
    teil('ak', 0, YM, 9 * s, R, 4 * s, R, weiss, Math.PI / 2);
    teil('ako', 0, YM + 0.18 * s, -14 * s, R, 6 * s, R, weiss, -Math.PI / 2 + 0.06);
    for (const sd of [-1, 1]) teil('aq', sd * 0.985 * R, YM - 0.12 * s, -1 * s, 0.03, 0.24 * s, 19.6 * s, farbe);
    teil('aq', 0, YM + 1.42 * s, 10.75 * s, 1.5 * s, 0.42 * s, 0.9 * s, dunkel, -0.62);
    for (let lz = 7.0 * s; lz > -10.2 * s; lz -= 0.95 * s) {
      for (const sd of [-1, 1]) teil('aq', sd * 0.975 * R, YM + 0.42 * s, lz, 0.05, 0.3 * s, 0.2 * s, dunkel);
    }
    for (const sd of [-1, 1]) teil('aq', sd * 0.985 * R, YM + 0.2 * s, 7.9 * s, 0.035, 1.9 * s, 0.95 * s, grau);
    const [ox, oz] = T(0, 0);
    const mat = matFor(grau, 0.5);
    const finMat = matFor(farbe, 0.8);
    for (const sd of [-1, 1]) {
      const pts = [[sd * 0.8 * R, 1.6 * s], [sd * 14 * s, -4.4 * s], [sd * 14 * s, -6.0 * s], [sd * 0.8 * R, -4.6 * s]];
      neu(fluegel(pts, 0.32 * s), mat, ox, Y0 + 2.15 * s, oz, 0, ry, sd * 0.05);
      if (W && art !== 'modell') {
        const p2 = [[sd * 0.9 * R, 1.3 * s], [sd * 13.6 * s, -4.5 * s], [sd * 13.6 * s, -5.8 * s], [sd * 0.9 * R, -4.4 * s]];
        neu(fluegel(p2, 0.05 * s), matFor('#f4f7fd', 0.9), ox, Y0 + 2.46 * s, oz, 0, ry, sd * 0.05);
      }
      const hp = [[sd * 0.4 * R, -13.2 * s], [sd * 5.6 * s, -15.8 * s], [sd * 5.6 * s, -16.8 * s], [sd * 0.4 * R, -15.8 * s]];
      neu(fluegel(hp, 0.22 * s), mat, ox, YM + 0.45 * s, oz, 0, ry, 0);
      teil('ar', sd * 5.2 * s, Y0 + 1.25 * s, 0.9 * s, 0.8 * s, 3.6 * s, 0.8 * s, '#d9dee5', Math.PI / 2);
      teil('az', sd * 5.2 * s, Y0 + 1.25 * s, 2.72 * s, 0.64 * s, 0.05 * s, 0.64 * s, '#2a2c30', Math.PI / 2);
      teil('aq', sd * 5.2 * s, Y0 + 1.95 * s, 0.4 * s, 0.22 * s, 0.7 * s, 2.4 * s, grau);
      teil('aq', sd * 2.4 * s, Y0 + 1.2 * s, -2.6 * s, 0.2 * s, 1.6 * s, 0.2 * s, '#8a939e');
      for (const dz of [-0.55, 0.55]) teil('az', sd * 2.4 * s, Y0 + 0.55 * s, (-2.6 + dz) * s, 0.55 * s, 0.4 * s, 0.55 * s, '#1c1c20', 0, Math.PI / 2);
    }
    const fin = flosse([[-12.4 * s, YM + 0.6 * s], [-16.2 * s, YM + 6.4 * s], [-17.7 * s, YM + 6.4 * s], [-17.4 * s, YM + 0.5 * s]], 0.32 * s);
    neu(fin, finMat, ox, 0, oz, 0, ry, 0);
    for (const sd of [-1, 1]) {
      const [lx, lz] = T(sd * 0.17 * s, -16.1 * s);
      bild(logo, lx, YM + 3.4 * s, lz, ry + sd * Math.PI / 2, 1.9 * s, 1.9 * s);
    }
    teil('az', 0, Y0 + 1.25 * s, 10.2 * s, 0.1 * s, 1.5 * s, 0.1 * s, '#8a939e');
    for (const sd of [-1, 1]) teil('az', sd * 0.2 * s, Y0 + 0.42 * s, 10.2 * s, 0.42 * s, 0.24 * s, 0.42 * s, '#1c1c20', 0, Math.PI / 2);
    if (W && art === 'kranz') {
      const kr = baueKranz({ radius: 0.24, grob: true });
      const [kx, kz] = T(0, 13.08 * s);
      flach(kr, kx, YM, kz, ry, 3.6 * s);
    }
    if (W && art === 'nase') {
      const [nx, nz] = T(0, 13.0 * s);
      ware('kugel', nx, YM - 0.1 * s, nz, 0.42 * s, 0.42 * s, 0.42 * s, '#e8302a');
      glanzPunkt(nx, YM - 0.1 * s, nz, 0xff4a3a);
    }
    return { door: T(R + 0.15, 7.9 * s), sill: YM - 0.75 * s };
  };
  const bruecke = (gx, ziel, sill) => {
    const rz = ZNA - 2.4;
    const hell = '#c9cfd6', dunkelF = '#3b4656';
    ware('ar', gx, sill + 1.4, rz, 1.6, 2.8, 1.6, hell);
    ware('ar', gx, sill + 2.86, rz, 1.7, 0.14, 1.7, '#8a939e');
    ware('ar', gx, sill / 2, rz, 0.45, sill, 0.45, '#9aa3ad');
    ware('aq', gx, sill + 1.3, (ZNA - 0.15 + rz) / 2, 2.2, 2.6, ZNA - 0.15 - rz, hell);
    const [dx, dz] = ziel;
    const ex = dx + 1.5, ez = dz;
    const vx = ex - gx, vz = ez - rz, len = Math.hypot(vx, vz), w = Math.atan2(vx, vz);
    const mx = (gx + ex) / 2, mz = (rz + ez) / 2;
    ware('aq', mx, sill + 1.35, mz, 2.5, 2.7, len - 1.4, hell, 0, w, 0);
    ware('aq', mx, sill + 1.75, mz, 2.54, 0.5, len - 1.8, dunkelF, 0, w, 0);
    ware('aq', mx, sill + 2.75, mz, 2.6, 0.12, len - 1.2, '#8a939e', 0, w, 0);
    ware('aq', ex, sill + 1.4, ez, 3.0, 2.9, 2.6, hell);
    ware('aq', dx + 0.06, sill + 1.3, ez, 0.3, 2.5, 2.2, '#2a2c30');
    const T = platz(mx, mz, w);
    const [lx, lz] = T(0, len * 0.28);
    for (const sd of [-1, 1]) {
      const [px, pz] = platz(lx, lz, w)(sd * 0.9, 0);
      ware('aq', px, sill / 2, pz, 0.3, sill, 0.3, '#8a939e');
      ware('az', px, 0.35, pz, 0.35, 0.3, 0.35, '#1c1c20', 0, w, Math.PI / 2);
    }
    ware('aq', lx, 0.9, lz, 2.0, 0.5, 0.6, '#f2c14e', 0, w, 0);
  };
  {
    const A = flugzeug(-14.0, -33.0, 0, 1.0, '#2f5fa8', 9, 'kranz');
    bruecke(-14.0, A.door, A.sill);
    const Bp = flugzeug(15.0, -31.7, 0, 0.9, '#d63a3a', 8, 'nase');
    bruecke(15.0, Bp.door, Bp.sill);
    flugzeug(42.0, -57.0, -Math.PI / 2, 1.0, '#2e9a5a', 10, '');
  }
  {
    const mx = 5.6, mz = 2.6;
    ware('rund16', mx, 0.57, mz, 0.42, 1.14, 0.42, '#3b6fb6');
    ware('rund16', mx, 0.03, mz, 0.7, 0.06, 0.7, '#5a636e');
    ware('rund16', mx, 1.13, mz, 0.62, 0.04, 0.62, '#c8cfd6');
    flugzeug(mx, mz, -2.3, 0.085, '#e84a5f', 8, 'modell', 1.15);
    rolle(mx, 0.57, mz, 0.42, 1.14, true);
    rolle(mx, 1.6, mz, 1.3, 0.9, true);
    licht(mx, 2.6, mz, 3.0, [1.0, 0.95, 0.85], 0.25);
  }
  {
    aussenFlaeche([[-85, 85, -54, -16.15]], 0, vorfeldMat, 6);
    aussenFlaeche([[-85, 85, -60, -54], [-85, 85, -73, -63]], 0, asphaltMat, 5);
    aussenFlaeche([[-85, 85, -63, -60], [-85, 85, -95, -73], [-95, -85, -95, 95], [85, 95, -95, 95], [-85, -24.15, -16.15, 16.15], [24.15, 85, -16.15, 16.15]], 0, wieseMat, 4);
    const linie = (x0, z0, x1, z1, b, farbe) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b, len), matFor(farbe, 0.9));
      m.rotation.set(-Math.PI / 2, 0, 0);
      m.rotation.z = Math.atan2(x1 - x0, z1 - z0);
      m.position.set((x0 + x1) / 2, 0.012, (z0 + z1) / 2);
      m.userData.keinProbe = true;
      K.group.add(m);
    };
    linie(-14, -17.5, -14, -53, 0.25, '#f2c14e');
    linie(15, -17.5, 15, -53, 0.25, '#f2c14e');
    linie(-85, -57, 85, -57, 0.3, '#f2c14e');
    for (const x of [-14, 15]) linie(x - 2.5, -19.0, x + 2.5, -19.0, 0.3, '#f2c14e');
    linie(-85, -63.6, 85, -63.6, 0.3, '#ffffff');
    linie(-85, -72.4, 85, -72.4, 0.3, '#ffffff');
    for (let x = -80; x <= 80; x += 8) linie(x - 2.2, -68, x + 2.2, -68, 0.35, '#ffffff');
    for (let x = -80; x <= 80; x += 7) {
      birne(x, 0.25, -63.3, 0xfff2c0, 6);
      birne(x + 3.5, 0.25, -72.7, 0xfff2c0, 6);
    }
    for (let x = -80; x <= 80; x += 10) birne(x, 0.2, -56.6, 0x7fd0ff, 4);
    ware('ar', 52, 13, -50, 2.2, 26, 2.2, '#e3e7ec');
    ware('ar', 52, 27.6, -50, 4.4, 3.2, 4.4, '#e3e7ec');
    ware('ar', 52, 27.7, -50, 4.46, 1.6, 4.46, '#2a3a4a');
    ware('ar', 52, 29.35, -50, 4.8, 0.3, 4.8, '#8a939e');
    ware('az', 52, 31.0, -50, 0.08, 3.0, 0.08, '#8a939e');
    birne(52, 32.6, -50, 0xff3a3a, 8);
    for (const [hz, b] of [[-26, 20], [-48, 18]]) {
      const hx = -60;
      ware('aq', hx, 5, hz, 14, 10, b, '#d0d5dc');
      ware('ar', hx, 10, hz, 7.0, b, 3.0, '#aab3be', Math.PI / 2, 0, 0);
      ware('aq', hx + 7.02, 4.2, hz, 0.05, 8.2, b * 0.8, '#7d8794');
      for (let k = 1; k < 6; k++) ware('aq', hx + 7.06, 4.2, hz - b * 0.4 + k * b * 0.8 / 6, 0.05, 8.2, 0.08, '#5a636e');
      if (W) ware('ar', hx, 10.15, hz, 6.2, b + 0.1, 2.9, '#f4f7fd', Math.PI / 2, 0, 0);
    }
    for (const [x, z] of [[-34, -40], [0, -46], [34, -40]]) {
      ware('az', x, 9, z, 0.25, 18, 0.25, '#9aa3ad');
      ware('aq', x, 18.2, z, 2.6, 0.5, 0.8, '#5a636e');
      for (let k = 0; k < 3; k++) birne(x - 0.8 + k * 0.8, 17.9, z + 0.42, 0xfff6de, 5);
    }
    const fahrzeug = (x, z, ry, l, b, h, farbe, aufbau) => {
      const T = platz(x, z, ry);
      ware('aq', x, 0.35 + h / 2, z, b, h, l, farbe, 0, ry);
      for (const lz of [-l / 2 + 0.6, l / 2 - 0.6]) for (const sd of [-1, 1]) {
        const [wx, wz] = T(sd * (b / 2), lz);
        ware('az', wx, 0.35, wz, 0.35, 0.25, 0.35, '#1c1c20', 0, ry, Math.PI / 2);
      }
      if (aufbau) aufbau(T);
    };
    fahrzeug(-1.0, -27.0, Math.PI / 2, 2.4, 1.4, 0.8, '#f2c14e', (T) => {
      const [cx, cz] = T(0, -0.5);
      ware('aq', cx, 1.55, cz, 1.3, 0.8, 1.0, '#2a3a4a', 0, Math.PI / 2);
    });
    for (let k = 0; k < 2; k++) {
      const x = 2.4 + k * 3.4;
      fahrzeug(x, -27.0, Math.PI / 2, 2.8, 1.5, 0.15, '#8a939e', (T) => {
        for (let i = 0; i < 4; i++) {
          const [kx, kz] = T(0, -0.9 + i * 0.6);
          koffer(kx, 0.5, kz, Math.PI / 2 + (i % 2 ? 0.2 : -0.1), i % 3, KOFFER[(i + k * 4) % 10], true);
        }
      });
    }
    fahrzeug(-19.0, -27.5, 0.0, 5.0, 2.0, 0.9, '#f2c14e', (T) => {
      const [cx, cz] = T(0, -1.7);
      ware('aq', cx, 1.8, cz, 1.8, 1.0, 1.4, '#2a3a4a', 0, 0);
    });
    ware('aq', -17.3, 1.6, -27.6, 2.9, 0.12, 0.9, '#3a3e46', 0, 0, 0.38);
    for (const dz of [-0.4, 0.4]) ware('aq', -17.3, 1.75, -27.6 + dz, 2.9, 0.18, 0.04, '#f2c14e', 0, 0, 0.38);
    fahrzeug(-5.0, -36.0, Math.PI / 2, 7.0, 2.4, 1.0, '#f4f6f8', (T) => {
      const [tx, tz] = T(0, 0.6);
      ware('ar', tx, 2.1, tz, 1.1, 5.0, 1.1, '#d9dee5', Math.PI / 2, Math.PI / 2, 0);
      const [cx, cz] = T(0, -2.8);
      ware('aq', cx, 1.8, cz, 2.2, 1.4, 1.4, '#d63a3a', 0, Math.PI / 2);
    });
    fahrzeug(11.5, -42.0, 0, 5.5, 2.3, 0.9, '#f4f6f8', (T) => {
      const [cx, cz] = T(0, -2.2);
      ware('aq', cx, 1.8, cz, 2.2, 1.2, 1.2, '#2a3a4a', 0, 0);
      const [bx, bz] = T(0, 0.5);
      ware('aq', bx, 3.4, bz, 2.3, 2.2, 3.8, '#e3e7ec', 0, 0);
      for (const sd of [-1, 1]) ware('aq', bx, 2.0, bz + sd * 0.8, 1.8, 1.4, 0.08, '#8a939e', 0.5 * sd, 0, 0);
    });
    ware('aq', 15.0, 0.6, -17.4, 2.2, 0.8, 3.0, '#f2c14e');
    ware('aq', -15.6, 0.55, -18.8, 1.2, 1.1, 0.9, '#57b26a');
    for (const [x, z] of [[-28.6, -38.4], [0.6, -38.4], [-14, -19.6], [27.8, -36.8], [2.6, -36.8], [15, -19.6], [-22, -46], [-6, -46]]) {
      ware('ake', x, 0.3, z, 0.18, 0.6, 0.18, '#ff7a1a');
      ware('aq', x, 0.02, z, 0.36, 0.04, 0.36, '#ff7a1a');
    }
    if (W) {
      fahrzeug(30.0, -33.0, Math.PI, 6.0, 2.4, 1.0, '#ff8c1a', (T) => {
        const [cx, cz] = T(0, 2.3);
        ware('aq', cx, 1.8, cz, 2.2, 1.2, 1.2, '#2a3a4a', 0, Math.PI);
        const [ax, az] = T(0, -0.6);
        ware('aq', ax, 3.4, az, 0.35, 0.35, 5.0, '#f2c14e', 0.55, Math.PI, 0);
        const [kx, kz] = T(0, -2.8);
        ware('aq', kx, 5.0, kz, 1.2, 0.9, 1.0, '#f2c14e', 0, Math.PI);
      });
      for (const [x, z, s] of [[-40, -20, 2.2], [-34, -24, 1.4], [40, -22, 2.0], [-60, -40, 2.6], [60, -44, 2.4], [-22, -52, 1.6], [28, -52, 1.8], [-48, -30, 1.8], [52, -30, 1.6], [-8, -52, 1.3]]) {
        ware('blatt', x, s * 0.3, z, s * 1.4, s * 0.55, s, '#f4f7fd', 0, rnd() * 3, 0);
      }
      const schnee = baueSchneefall({ anzahl: 1300, min: new THREE.Vector3(-34, 0, -44), max: new THREE.Vector3(34, 13, ZNA - 0.4), groesse: 0.08, deckkraft: 0.9, samen: 5 });
      K.group.add(schnee);
      SCHNEE.push(schnee);
    }
  }
  {
    aussenFlaeche([[-85, 85, 16.15, 20.6], [-85, 85, 31.0, 34.0]], 0, gehwegMat, 3);
    aussenFlaeche([[-85, 85, 20.6, 31.0]], 0, asphaltMat, 5);
    aussenFlaeche([[-85, -42, 34.0, 95], [-42, 32, 58, 95], [32, 85, 34.0, 95]], 0, wieseMat, 4);
    aussenFlaeche([[-42, 32, 34.0, 58]], 0, gehwegMat, 3);
    ware('aq', 0, 0.07, 20.7, 170, 0.14, 0.2, '#b9bdc4');
    for (let x = -80; x <= 80; x += 6) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.2), matFor('#f4f4f0', 0.9));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.012, 25.8);
      m.userData.keinProbe = true;
      K.group.add(m);
    }
    ware('aq', -5, 6.5, 47, 74, 13, 22, '#c9ccd2');
    for (let k = 0; k < 4; k++) ware('aq', -5, 1.6 + k * 3.1, 35.95, 72, 1.5, 0.1, '#3a3e46');
    for (let k = 0; k < 9; k++) ware('aq', -40 + k * 8.75, 6.5, 35.9, 0.6, 13, 0.2, '#e3e7ec');
    ware('aq', -5, 13.2, 35.9, 20, 1.4, 0.2, '#2f5fa8');
    deko(0, 4.75, 18.4, 60, 0.3, 4.6, matFor('#e3e7ec', 0.8));
    if (W) deko(0, 4.95, 18.4, 60.2, 0.1, 4.7, matFor('#f4f7fd', 0.9));
    for (let x = -28; x <= 28; x += 8) {
      ware('ar', x, 2.3, 20.3, 0.16, 4.6, 0.16, '#9aa3ad');
    }
    for (let x = -30; x <= 30; x += 2.5) {
      if (Math.abs(x + 13) < 2 || Math.abs(x - 1) < 2) continue;
      ware('az', x, 0.45, 20.25, 0.1, 0.9, 0.1, '#5a636e');
    }
    const auto = (x, z, ry, l, farbe, dach, bus) => {
      const T = platz(x, z, ry);
      const h = bus ? 2.6 : 0.8;
      ware('aq', x, 0.35 + h / 2, z, bus ? 2.5 : 1.8, h, l, farbe, 0, ry);
      if (!bus) {
        const [cx, cz] = T(0, -0.2);
        ware('aq', cx, 1.4, cz, 1.6, 0.6, l * 0.5, '#2a3a4a', 0, ry);
        ware('aq', cx, 1.72, cz, 1.64, 0.06, l * 0.52, farbe, 0, ry);
        if (dach) {
          ware('aq', cx, 1.86, cz, 0.6, 0.22, 0.3, '#f2c14e', 0, ry);
        }
      } else {
        for (const sd of [-1, 1]) {
          const [wx, wz] = T(sd * 1.26, 0);
          ware('aq', wx, 2.0, wz, 0.02, 0.9, l - 1.2, '#2a3a4a', 0, ry);
        }
      }
      for (const lz of [-l / 2 + 0.7, l / 2 - 0.7]) for (const sd of [-1, 1]) {
        const [wx, wz] = T(sd * ((bus ? 2.5 : 1.8) / 2), lz);
        ware('az', wx, 0.35, wz, 0.35, 0.22, 0.35, '#1c1c20', 0, ry, Math.PI / 2);
      }
    };
    auto(-10.0, 22.6, Math.PI / 2, 4.2, '#f2c14e', true);
    auto(-3.0, 22.8, Math.PI / 2, 4.0, '#3c86c8', false);
    auto(12.0, 27.6, -Math.PI / 2, 11.0, '#f4f6f8', false, true);
    auto(26.0, 22.7, Math.PI / 2, 4.2, '#f2c14e', true);
    ware('aq', -14.6, 1.2, 19.4, 0.1, 2.4, 0.1, '#5a636e');
    bild(30, -14.6, 2.6, 19.46, 0, 0.8, 0.8);
    bild(30, -14.6, 2.6, 19.34, Math.PI, 0.8, 0.8);
    for (const [x, f] of [[-21, '#d63a3a'], [-18, '#2f5fa8'], [-15.5, '#2e9a5a']]) {
      ware('az', x, 4.5, 18.0, 0.06, 9, 0.06, '#c8cfd6');
      ware('aq', x + 0.9, 8.2, 18.0, 1.8, 1.1, 0.03, f);
    }
    const baum = (x, z, s) => {
      ware('az', x, 1.1 * s, z, 0.22 * s, 2.2 * s, 0.22 * s, '#7a4a24');
      for (const [dx, dy, dz, r] of [[0, 3.0, 0, 1.5], [0.9, 2.6, 0.3, 1.1], [-0.8, 2.7, -0.4, 1.15], [0.2, 3.7, -0.3, 1.0]]) {
        ware('blatt', x + dx * s, dy * s, z + dz * s, r * s, r * s * 0.9, r * s, W ? '#e8eef6' : '#4f9a3c', rnd() * 2, rnd() * 3, 0);
      }
    };
    for (const [x, z, s] of [[-32, 32.6, 1.2], [-20, 32.6, 1.0], [24, 32.6, 1.1], [36, 32.6, 1.2], [44, 18.6, 1.0], [-44, 18.6, 1.1]]) baum(x, z, s);
    if (W) {
      const sm = baueSchneemann({ groesse: 1.6, grob: true });
      flach(sm, -6.0, 0, 18.2, Math.PI);
      const sm2 = baueSchneemann({ groesse: 1.3, grob: true });
      flach(sm2, 7.5, 0, 18.4, Math.PI + 0.3);
      for (const [x, s] of [[-40, 1.6], [-26, 1.2], [18, 1.4], [32, 1.8]]) ware('blatt', x, s * 0.3, 33.0, s * 1.4, s * 0.5, s, '#f4f7fd', 0, rnd() * 3, 0);
      const schnee = baueSchneefall({ anzahl: 700, min: new THREE.Vector3(-30, 0, ZSA + 0.4), max: new THREE.Vector3(30, 11, 30), groesse: 0.08, deckkraft: 0.9, samen: 6 });
      K.group.add(schnee);
      SCHNEE.push(schnee);
    }
  }
  {
    const himmel = new THREE.Mesh(new THREE.SphereGeometry(92, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshBasicMaterial({ map: himmelTex, side: THREE.BackSide }));
    himmel.position.set(0, -8, -4);
    himmel.renderOrder = 1;
    himmel.userData.nichtBacken = true;
    himmel.userData.keinProbe = true;
    himmel.userData.einzeln = true;
    K.group.add(himmel);
  }

  if (W) {
    const tx = -1.8, tz = -2.6;
    const baum = baueTannenbaum({ hoehe: 5.4, topf: false, grob: true, leucht: 2.0, lichtAnzahl: 90, sternLeucht: 1.4, lichtFarben: [0xffe2a0, 0xffd27a, 0xff8a6a, 0x9fd0ff, 0xd8a0ff], kugelFarben: [0xd62b2b, 0xf2b632, 0x2f6fd6, 0xe88ac0, 0x57b26a] });
    const fb = flach(baum, tx, 0, tz, 0.3);
    fb.liste.forEach((p, i) => glanzPunkt(p.x, p.y, p.z, fb.farben[i]));
    ware('rund16', tx, 0.15, tz, 2.2, 0.3, 2.2, '#c62828');
    ware('rund16', tx, 0.31, tz, 2.21, 0.02, 2.21, '#f2c14e');
    rolle(tx, 3.0, tz, 2.22, 6.0, true);
    stoppZone(tx, tz, 0, -2.2, 2.2, -2.2, 2.2, 2.4, 30);
    licht(tx, 1.6, tz, 5.0, [1.0, 0.8, 0.5], 0.35);
    for (const [a, b, h, f, bnd] of [[0.4, 0.55, 0.42, '#2f6fd6', '#f2c14e'], [1.5, 0.45, 0.34, '#d62b2b', '#f4efe4'], [2.6, 0.5, 0.4, '#f2c14e', '#d62b2b'], [3.7, 0.42, 0.3, '#57b26a', '#f2c14e'], [4.6, 0.6, 0.46, '#e88ac0', '#ffffff'], [5.6, 0.4, 0.32, '#7d5bd6', '#f2c14e']]) {
      const x = tx + Math.cos(a) * 1.6, z = tz + Math.sin(a) * 1.6;
      ware('quader', x, 0.32 + h / 2, z, b, h, b, f, 0, a);
      ware('quader', x, 0.32 + h / 2, z, b + 0.01, h + 0.01, b * 0.16, bnd, 0, a);
      ware('quader', x, 0.32 + h / 2, z, b * 0.16, h + 0.01, b + 0.01, bnd, 0, a);
    }
    const kette = (x0, z0, x1, z1, y, n) => {
      const farben = [0xff6a6a, 0xffd27a, 0x7fd0ff, 0x9fe08a];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        const yy = y - Math.sin(((i % 6) / 6) * Math.PI) * 0.18;
        birne(x, yy, z, farben[i % 4], 1.3);
      }
    };
    kette(XG + 0.2, ZG + 0.06, 8.5, ZG + 0.06, OG + 0.92, 5);
    kette(11.7, ZG + 0.06, 20.5, ZG + 0.06, OG + 0.92, 18);
    kette(XG + 0.06, ZNI + 0.3, XG + 0.06, ZG - 0.2, OG + 0.92, 16);
    kette(-23.2, ZNI + 0.05, 23.2, ZNI + 0.05, 6.52, 80);
    kette(-23.2, ZSI - 0.05, 23.2, ZSI - 0.05, 4.6, 70);
    for (let i = 0; i < 18; i++) {
      const x = -20 + (i % 6) * 8 + (i % 2) * 2, z = -12 + Math.floor(i / 6) * 9;
      if (x > XG - 1 && z < ZG + 1) continue;
      if (Math.hypot(x - tx, z - tz) < 2.8) continue;
      const y = 5.2 + (i % 3) * 0.4;
      ware('faden', x, (y + DE) / 2, z, 0.008, DE - y, 0.008, '#c8cfd6');
      ware('kugel', x, y, z, 0.22, 0.22, 0.22, ['#d62b2b', '#f2b632', '#2f6fd6', '#f4f7fd'][i % 4]);
      glanzPunkt(x, y, z, [0xff6a6a, 0xffd27a, 0x7fd0ff, 0xffffff][i % 4]);
    }
  }

  {
    const glas = new THREE.Mesh(mergeGeometries(SCHEIBEN, false), glasMat);
    glas.userData.nichtBacken = true;
    glas.userData.keinProbe = true;
    K.group.add(glas);
  }

  const spawnPoints = [
    [-20.0, -14.6, 0], [-16.4, -12.8, 0], [-8.0, -10.2, 0], [-22.0, -10.0, 0], [-6.2, -14.8, 0],
    [-1.4, -14.4, 0], [10.0, -14.4, 0], [16.6, -10.0, 0], [21.6, -14.6, 0], [9.6, -9.0, 0],
    [-18.2, -4.2, 0], [-13.0, -1.8, 0], [-22.4, -1.6, 0], [-5.6, -4.6, 0], [2.0, 0.9, 0],
    [14.6, -5.4, 0], [19.0, -0.6, 0], [-17.4, 3.4, 0], [-12.15, 4.6, 0], [-21.6, 11.6, 0],
    [-9.0, 13.0, 0], [-1.0, 10.4, 0], [8.0, 6.4, 0], [19.6, 10.6, 0], [17.0, 15.0, 0],
  ];
  const patrol = [
    [-21.6, -15.2], [-16.8, -15.2], [-11.2, -15.3], [-6.4, -15.2],
    [-8.0, -12.75], [-15.0, -12.6], [-20.2, -12.75],
    [-20.0, -9.4], [-15.0, -9.4], [-8.4, -9.4], [-4.4, -12.0],
    [-3.4, -13.1], [-2.2, -12.2], [-2.0, -14.4], [0.8, -15.4], [2.4, -14.8], [3.4, -13.4], [4.6, -12.9], [0.8, -11.1],
    [5.3, -15.0], [5.3, -12.6], [5.3, -9.6], [0.5, -9.6], [-1.8, -7.4],
    [9.6, -14.8], [14.0, -13.2], [17.6, -12.9], [21.6, -14.8], [22.0, -9.0], [16.0, -9.8], [12.4, -9.8], [10.6, -7.6], [20.4, -7.6],
    [7.4, -5.6], [15.4, -5.4], [19.4, -5.4], [23.0, 0.6], [19.0, 0.8], [15.4, -1.0], [15.6, 3.4], [11.8, 3.2], [10.1, 0.4], [7.4, 1.2], [6.8, -2.4],
    [3.0, -2.6], [-1.8, 2.2], [-6.6, -2.6],
    [-10.0, -4.4], [-12.6, -7.4], [-19.0, -7.0], [-22.6, -4.1], [-18.1, -4.1], [-13.2, -4.1], [-13.4, -1.4], [-18.0, -1.4],
    [-22.2, 0.65], [-18.55, 0.65], [-17.4, 0.65], [-16.1, 0.65], [-13.35, 0.65], [-12.15, 0.65], [-10.9, 0.65], [-8.15, 0.65], [-7.0, 0.65], [-5.2, 0.65],
    [-5.2, 3.4], [-7.0, 3.4], [-8.15, 3.0], [-10.9, 3.4], [-12.15, 3.4], [-13.35, 3.0], [-16.1, 3.4], [-17.4, 3.4], [-18.55, 3.0], [-22.2, 3.4],
    [-22.2, 6.3], [-18.55, 6.4], [-17.4, 6.4], [-16.1, 6.4], [-13.35, 6.4], [-12.15, 6.4], [-10.9, 6.4], [-8.15, 6.4], [-7.0, 6.4], [-5.2, 6.4],
    [-3.4, 8.5], [-19.8, 8.5], [-22.8, 11.2], [-19.2, 11.0], [-12.2, 11.0], [-3.8, 11.0], [-19.0, 14.2], [-12.0, 14.2], [-3.8, 14.0],
    [-2.6, 9.0], [-0.6, 7.4], [1.0, 12.4], [3.9, 9.0], [3.6, 14.8],
    [7.4, 6.4], [12.6, 6.3], [19.0, 6.4], [22.4, 6.6], [22.8, 10.5], [17.6, 10.5], [12.6, 10.5], [6.9, 10.5], [6.9, 7.8], [6.9, 14.4], [12.6, 14.4], [18.0, 14.6], [22.8, 14.6],
  ];

  const lvl = B.abschluss({
    name: 'AIRPORT',
    bg: W ? 0xc9dcf0 : 0x8cc8f5,
    roofY: 6.4,
    thumb: { pos: [-20.0, 4.2, 14.0], look: [-4.0, 1.0, -2.0] },
    colors: ['#e0dbcf', '#2c6b8a', '#eef1f4', '#3b6fb6', '#f2c14e', '#d63a3a', '#7a4c2c', '#3b4656'],
    playArea: { x0: PX0 + 0.2, x1: PX1 - 0.2, z0: PZ0 + 0.2, z1: PZ1 - 0.2 },
    spawnPoints,
    patrol,
    seekerSpawn: [1.0, -6.6, 0],
    glanzGroesse: 0.3,
    ohneProbe: ['birne', 'faden', 'ring', 'aq', 'ar', 'az', 'ak', 'ako', 'ake'],
    tick: (dt) => {
      for (const s of SCHNEE) s.userData.tick(dt);
    },
  });
  lvl.navBreit = true;
  return lvl;
}
