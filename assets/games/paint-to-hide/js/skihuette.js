import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit, rnd } from './mapkit.js';
import { baueTannenbaum, baueKranz, baueSchneemann, baueSchneefall } from './winter.js';
import { bauHelfer } from './bauhilfen.js';

export function buildLodgeMap() {
  const K = createKit();
  const XA = 13.0, XI = 12.7;
  const ZNA = -9.0, ZNI = -8.7;
  const ZSA = 5.0, ZSI = 4.7;
  const OG = 3.4, DG = 3.1, DE = 6.4;
  const XH = 5.0;
  const ZG1 = -5.6, ZG2 = 2.4;
  const ZK = -1.6;
  const TX0 = -12.6, TX1 = 2.6, TZ1 = 9.6, TY = 0.3;
  const PX0 = -16.2, PX1 = 18.8, PZ0 = -9.0, PZ1 = 17.2;
  const INNEN = [0.17, 0.12, 0.09];
  const AUSSEN = [0.12, 0.15, 0.31];

  const imHaus = (x, z) => Math.abs(x) < XA && z > ZNA && z < ZSA;
  const halle = (x, z) => Math.abs(x) < XH && z > ZG1 && z < ZG2;
  const bodenBei = (x, y, z) => {
    if (y >= OG - 0.1 && imHaus(x, z) && !halle(x, z)) return OG;
    if (x > TX0 && x < TX1 && z > ZSA && z < TZ1) return TY;
    if (x > 14 && x < 18.4 && z > 0.5 && z < 9.5) return 0.4;
    return 0;
  };
  const B = bauHelfer(K, { amb: AUSSEN, bodenBei, ambBei: (x, y, z) => (imHaus(x, z) ? INNEN : AUSSEN) });
  const { hex, matFor, texMat, glatt, block, rolle, deko, platz, weltUV, flach, flaeche, stoppZone, licht, glanzPunkt, ware, statisch, birne, spot, neueWare } = B;

  const FEUER = [];
  const SCHNEE = [];
  const SCHEIBEN = [];
  neueWare('tanneLodge', new THREE.ConeGeometry(1, 1, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), false);
  neueWare('fels', new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), false);
  {
    const f = new THREE.Shape();
    f.moveTo(-0.5, 0);
    f.lineTo(0.5, 0);
    f.lineTo(0, 0.6);
    f.closePath();
    const g = new THREE.ExtrudeGeometry(f, { depth: 1, bevelEnabled: false });
    g.translate(0, 0, -0.5);
    neueWare('prismaLodge', g, undefined, true);
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.42 : 1;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i) st.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else st.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    st.closePath();
    const sg = new THREE.ExtrudeGeometry(st, { depth: 1, bevelEnabled: false });
    sg.translate(0, 0, -0.5);
    neueWare('sternLodge', sg, undefined, true);
  }
  const WARM = [1.0, 0.64, 0.26];
  const KAMIN = [1.0, 0.5, 0.18];
  const LAMPE = [1.0, 0.78, 0.5];
  const KALT = [0.78, 0.86, 1.0];

  const rr = (c, x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  };
  const rgb = (r, g, b, k) => 'rgb(' + ((r * k) | 0) + ',' + ((g * k) | 0) + ',' + ((b * k) | 0) + ')';

  const holzBodenTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 8; i++) {
      const g = 0.86 + rnd() * 0.22;
      c.fillStyle = rgb(170, 112, 62, g);
      c.fillRect(0, i * 16, 128, 16);
      c.fillStyle = 'rgba(90,48,18,0.25)';
      for (let k = 0; k < 5; k++) c.fillRect(rnd() * 128, i * 16 + 3 + rnd() * 10, 20 + rnd() * 30, 1);
      c.fillStyle = '#4a2a12';
      c.fillRect(0, i * 16, 128, 1);
      c.fillRect((i % 2) * 64 + 28 + rnd() * 12, i * 16, 1, 16);
    }
  }));
  const balkenTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 4; i++) {
      const y = i * 32;
      const t = 0.9 + rnd() * 0.14;
      const g = c.createLinearGradient(0, y, 0, y + 32);
      g.addColorStop(0, rgb(104, 62, 32, t * 0.72));
      g.addColorStop(0.3, rgb(152, 96, 52, t));
      g.addColorStop(0.7, rgb(140, 86, 46, t));
      g.addColorStop(1, rgb(92, 54, 26, t * 0.66));
      c.fillStyle = g;
      c.fillRect(0, y, 128, 32);
      c.fillStyle = 'rgba(62,32,14,0.3)';
      for (let k = 0; k < 6; k++) c.fillRect(rnd() * 128, y + 6 + rnd() * 20, 14 + rnd() * 30, 1);
      c.fillStyle = 'rgba(62,32,14,0.45)';
      c.beginPath();
      c.arc(20 + rnd() * 90, y + 10 + rnd() * 12, 2 + rnd() * 2, 0, 7);
      c.fill();
      c.fillStyle = '#e6d9bd';
      c.fillRect(0, y + 29, 128, 3);
    }
  }));
  const steinTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#33302d';
    c.fillRect(0, 0, 128, 128);
    for (let row = 0; row < 6; row++) {
      let x = -rnd() * 18;
      const y = row * 21.4;
      while (x < 128) {
        const w = 18 + rnd() * 22;
        const g = 96 + rnd() * 64;
        c.fillStyle = 'rgb(' + (g | 0) + ',' + ((g * 0.96) | 0) + ',' + ((g * 0.9) | 0) + ')';
        rr(c, x + 2, y + 2, w - 3, 18, 6);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.12)';
        c.fillRect(x + 6, y + 4, w * 0.45, 2);
        c.fillStyle = 'rgba(0,0,0,0.14)';
        c.fillRect(x + 4, y + 16, w - 8, 2);
        x += w;
      }
    }
  }));
  const fliesenTex = glatt(K.canvasTex(64, 64, (c) => {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const deko2 = (x + y * 3) % 5 === 0;
        c.fillStyle = deko2 ? '#f1e9d8' : '#efe6d2';
        c.fillRect(x * 16, y * 16, 16, 16);
        if (deko2) {
          c.strokeStyle = '#3d6fa8';
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(x * 16 + 8, y * 16 + 8, 4.5, 0, 7);
          c.stroke();
          c.fillStyle = '#3d6fa8';
          c.fillRect(x * 16 + 7, y * 16 + 3, 2, 10);
          c.fillRect(x * 16 + 3, y * 16 + 7, 10, 2);
        }
      }
    }
    c.fillStyle = '#b9ad94';
    for (let i = 0; i <= 4; i++) {
      c.fillRect(i * 16 - 0.5, 0, 1, 64);
      c.fillRect(0, i * 16 - 0.5, 64, 1);
    }
  }));
  const schieferTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const g = 0.78 + rnd() * 0.3;
        c.fillStyle = rgb(86, 92, 104, g);
        c.fillRect(x * 32, y * 32, 32, 32);
        c.fillStyle = 'rgba(255,255,255,0.05)';
        c.fillRect(x * 32 + 4, y * 32 + 6, 18, 2);
      }
    }
    c.fillStyle = '#2b2d33';
    for (let i = 0; i <= 4; i++) {
      c.fillRect(i * 32 - 1, 0, 2, 128);
      c.fillRect(0, i * 32 - 1, 128, 2);
    }
  }));
  const kuechenBodenTex = glatt(K.canvasTex(64, 64, (c) => {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        c.fillStyle = (x + y) % 2 ? '#b8452f' : '#e9dcc0';
        c.fillRect(x * 16, y * 16, 16, 16);
      }
    }
    c.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i <= 4; i++) {
      c.fillRect(i * 16, 0, 1, 64);
      c.fillRect(0, i * 16, 64, 1);
    }
  }));
  const deckenTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = rgb(196, 146, 92, 0.86 + rnd() * 0.18);
      c.fillRect(i * 16, 0, 16, 128);
      c.fillStyle = 'rgba(110,62,28,0.22)';
      for (let k = 0; k < 4; k++) c.fillRect(i * 16 + 3 + rnd() * 10, rnd() * 128, 1, 20 + rnd() * 30);
      c.fillStyle = '#6a3e1c';
      c.fillRect(i * 16, 0, 1, 128);
    }
  }));
  const terrasseTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = rgb(122, 98, 78, 0.85 + rnd() * 0.2);
      c.fillRect(i * 16, 0, 15, 128);
      c.fillStyle = '#2e241d';
      c.fillRect(i * 16 + 15, 0, 1, 128);
      c.fillStyle = 'rgba(240,244,250,0.5)';
      for (let k = 0; k < 3; k++) c.fillRect(i * 16 + rnd() * 10, rnd() * 128, 4 + rnd() * 4, 2);
    }
  }));
  const schneeTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#eef2f8';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = rnd() < 0.5 ? 'rgba(170,190,220,0.18)' : 'rgba(255,255,255,0.7)';
      c.fillRect(rnd() * 128, rnd() * 128, 2 + rnd() * 3, 1 + rnd() * 2);
    }
  }));
  const teppichTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#8e1c22';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#e8d6a8';
    c.lineWidth = 4;
    c.strokeRect(6, 6, 116, 116);
    c.strokeStyle = '#1f4a33';
    c.lineWidth = 3;
    c.strokeRect(14, 14, 100, 100);
    c.fillStyle = '#e8d6a8';
    for (const [x, y] of [[64, 34], [34, 64], [94, 64], [64, 94]]) {
      c.beginPath();
      c.moveTo(x, y - 9);
      c.lineTo(x + 9, y);
      c.lineTo(x, y + 9);
      c.lineTo(x - 9, y);
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#1f4a33';
    c.beginPath();
    c.moveTo(64, 50);
    c.lineTo(78, 64);
    c.lineTo(64, 78);
    c.lineTo(50, 64);
    c.closePath();
    c.fill();
  }));
  const himmelTex = K.canvasTex(1024, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, '#03061a');
    g.addColorStop(0.45, '#0a1236');
    g.addColorStop(0.72, '#1b2a5c');
    g.addColorStop(0.84, '#2c3f78');
    g.addColorStop(0.93, '#1a2550');
    g.addColorStop(1, '#0f1636');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 384);
    for (let i = 0; i < 560; i++) {
      const x = rnd() * 1024, y = Math.pow(rnd(), 1.5) * 270, h = rnd();
      c.fillStyle = h > 0.92 ? '#fff4c8' : h > 0.55 ? '#e4ecff' : 'rgba(210,222,255,0.5)';
      const s = h > 0.96 ? 2 : 1;
      c.fillRect(x | 0, y | 0, s, s);
    }
    c.globalCompositeOperation = 'lighter';
    for (const [x0, breite, yMitte, farbe] of [[80, 420, 120, [60, 255, 170]], [380, 520, 95, [70, 230, 200]], [700, 300, 135, [120, 255, 160]]]) {
      for (let s = 0; s < 160; s++) {
        const t = s / 160;
        const x = x0 + t * breite;
        const y = yMitte + Math.sin(t * 7 + x0) * 26 + Math.sin(t * 17) * 8;
        const h = 60 + Math.sin(t * 9 + 1) * 25;
        const a = Math.sin(t * Math.PI) * 0.12;
        const gr = c.createLinearGradient(0, y - h, 0, y + 10);
        gr.addColorStop(0, 'rgba(' + farbe[0] + ',' + farbe[1] + ',' + farbe[2] + ',0)');
        gr.addColorStop(0.75, 'rgba(' + farbe[0] + ',' + farbe[1] + ',' + farbe[2] + ',' + a + ')');
        gr.addColorStop(1, 'rgba(' + farbe[0] + ',' + farbe[1] + ',' + farbe[2] + ',0)');
        c.fillStyle = gr;
        c.fillRect(x, y - h, breite / 160 + 3, h + 10);
      }
    }
    c.globalCompositeOperation = 'source-over';
    const mx = 820, my = 70;
    const halo = c.createRadialGradient(mx, my, 8, mx, my, 60);
    halo.addColorStop(0, 'rgba(225,232,255,0.4)');
    halo.addColorStop(1, 'rgba(225,232,255,0)');
    c.fillStyle = halo;
    c.fillRect(mx - 60, my - 60, 120, 120);
    c.fillStyle = '#f4f1e2';
    c.beginPath();
    c.arc(mx, my, 12, 0, 7);
    c.fill();
  });
  himmelTex.magFilter = THREE.LinearFilter;
  himmelTex.minFilter = THREE.LinearFilter;

  const SCHILDER = ['SKI LODGE', 'LIFT', 'PISTE', 'RENTAL', 'SKI RENTAL', 'HOT COCOA', 'WELCOME', 'BUNK ROOM'];
  const schildTex = glatt(K.canvasTex(1024, 512, (c) => {
    c.fillStyle = '#2a1a10';
    c.fillRect(0, 0, 1024, 512);
    SCHILDER.forEach((t, i) => {
      const x = (i % 2) * 512, y = Math.floor(i / 2) * 64;
      const gr = c.createLinearGradient(0, y, 0, y + 64);
      gr.addColorStop(0, '#6b4224');
      gr.addColorStop(1, '#4a2c16');
      c.fillStyle = gr;
      c.fillRect(x + 3, y + 3, 506, 58);
      c.fillStyle = 'rgba(30,16,6,0.35)';
      for (let k = 0; k < 7; k++) c.fillRect(x + 6, y + 8 + k * 7 + rnd() * 3, 500, 1);
      c.strokeStyle = '#2a1a10';
      c.lineWidth = 3;
      c.strokeRect(x + 6, y + 6, 500, 52);
      c.font = 'bold 38px Trebuchet MS, Verdana, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#1c0f06';
      c.fillText(t, x + 258, y + 35);
      c.fillStyle = i === 0 ? '#ffe2a0' : '#f4ead2';
      c.fillText(t, x + 256, y + 33);
    });
    const kx = 0, ky = 256;
    const hg = c.createLinearGradient(0, ky, 0, ky + 256);
    hg.addColorStop(0, '#9fc4ec');
    hg.addColorStop(1, '#e8f1fb');
    c.fillStyle = hg;
    c.fillRect(kx, ky, 512, 256);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(kx, ky + 230);
    c.lineTo(kx + 90, ky + 110);
    c.lineTo(kx + 150, ky + 150);
    c.lineTo(kx + 250, ky + 40);
    c.lineTo(kx + 340, ky + 120);
    c.lineTo(kx + 410, ky + 70);
    c.lineTo(kx + 512, ky + 170);
    c.lineTo(kx + 512, ky + 256);
    c.lineTo(kx, ky + 256);
    c.closePath();
    c.fill();
    c.fillStyle = '#8fa6c4';
    c.beginPath();
    c.moveTo(kx + 250, ky + 40);
    c.lineTo(kx + 268, ky + 70);
    c.lineTo(kx + 240, ky + 90);
    c.lineTo(kx + 226, ky + 66);
    c.closePath();
    c.fill();
    c.lineWidth = 5;
    c.lineCap = 'round';
    for (const [farbe, pts] of [
      ['#2e9e57', [[90, 120], [110, 170], [80, 205], [120, 240]]],
      ['#2f6fd6', [[250, 50], [215, 110], [255, 160], [210, 230]]],
      ['#d7262e', [[250, 50], [300, 115], [280, 175], [330, 238]]],
      ['#1b1b22', [[410, 75], [440, 130], [400, 180], [450, 240]]],
    ]) {
      c.strokeStyle = farbe;
      c.beginPath();
      c.moveTo(kx + pts[0][0], ky + pts[0][1]);
      c.bezierCurveTo(kx + pts[1][0], ky + pts[1][1], kx + pts[2][0], ky + pts[2][1], kx + pts[3][0], ky + pts[3][1]);
      c.stroke();
    }
    c.setLineDash([6, 6]);
    c.strokeStyle = '#333333';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(kx + 300, ky + 245);
    c.lineTo(kx + 250, ky + 48);
    c.stroke();
    c.beginPath();
    c.moveTo(kx + 170, ky + 245);
    c.lineTo(kx + 92, ky + 118);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#6b4224';
    c.fillRect(kx + 286, ky + 232, 30, 18);
    c.fillStyle = '#d7262e';
    c.beginPath();
    c.moveTo(kx + 282, ky + 234);
    c.lineTo(kx + 301, ky + 220);
    c.lineTo(kx + 320, ky + 234);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(40,24,12,0.9)';
    c.fillRect(kx, ky, 512, 34);
    c.font = 'bold 26px Trebuchet MS, Verdana, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#f4ead2';
    c.fillText('PISTE MAP', kx + 256, ky + 18);
    const tx = 512, ty = 256;
    c.fillStyle = '#20262c';
    c.fillRect(tx, ty, 256, 256);
    c.strokeStyle = '#8a5a30';
    c.lineWidth = 10;
    c.strokeRect(tx + 5, ty + 5, 246, 246);
    c.font = 'bold 30px Trebuchet MS, Verdana, sans-serif';
    c.fillStyle = '#f4f1e6';
    c.textAlign = 'center';
    c.fillText('HOT COCOA', tx + 128, ty + 50);
    c.font = '22px Trebuchet MS, Verdana, sans-serif';
    c.textAlign = 'left';
    const zeilen = [['COCOA', '3.50'], ['COOKIES', '2.00'], ['STRUDEL', '4.50'], ['TEA', '2.50']];
    zeilen.forEach(([a, b], k) => {
      c.fillStyle = '#f4f1e6';
      c.fillText(a, tx + 24, ty + 100 + k * 34);
      c.fillStyle = '#ffd36a';
      c.fillText(b, tx + 170, ty + 100 + k * 34);
    });
    c.fillStyle = '#f06a9a';
    c.beginPath();
    c.arc(tx + 215, ty + 220, 10, 0, 7);
    c.fill();
    const bx = 768, by = 256;
    c.fillStyle = '#efe6d2';
    c.fillRect(bx, by, 256, 256);
    c.strokeStyle = '#6b4224';
    c.lineWidth = 12;
    c.strokeRect(bx + 6, by + 6, 244, 244);
    const bg = c.createLinearGradient(0, by + 20, 0, by + 236);
    bg.addColorStop(0, '#2a3f78');
    bg.addColorStop(1, '#b7c9e6');
    c.fillStyle = bg;
    c.fillRect(bx + 14, by + 14, 228, 228);
    c.fillStyle = '#f4f7fd';
    c.beginPath();
    c.moveTo(bx + 14, by + 200);
    c.lineTo(bx + 80, by + 90);
    c.lineTo(bx + 120, by + 130);
    c.lineTo(bx + 170, by + 60);
    c.lineTo(bx + 242, by + 170);
    c.lineTo(bx + 242, by + 242);
    c.lineTo(bx + 14, by + 242);
    c.closePath();
    c.fill();
    c.fillStyle = '#1d4a33';
    for (const [x, y, s] of [[50, 215, 26], [80, 222, 20], [190, 214, 28], [215, 224, 18]]) {
      c.beginPath();
      c.moveTo(bx + x, by + y - s * 1.6);
      c.lineTo(bx + x + s * 0.6, by + y);
      c.lineTo(bx + x - s * 0.6, by + y);
      c.closePath();
      c.fill();
    }
  }));
  const schildMat = texMat(schildTex, { emissive: 0xffffff, emissiveMap: schildTex, emissiveIntensity: 0.1 });
  const atlasUV = (g, x0, y0, w, h) => {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * w) / 1024, 1 - (y0 + (1 - uv.getY(i)) * h) / 512);
    return g;
  };
  const schild = (x, y, z, ry, w, h, i) => {
    const m = new THREE.Mesh(atlasUV(new THREE.PlaneGeometry(w, h), (i % 2) * 512, Math.floor(i / 2) * 64, 512, 64), schildMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    K.group.add(m);
    return m;
  };
  const bildPlatte = (x, y, z, ry, w, h, x0, y0, bw, bh) => {
    const m = new THREE.Mesh(atlasUV(new THREE.PlaneGeometry(w, h), x0, y0, bw, bh), schildMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    K.group.add(m);
    return m;
  };

  const holzBodenMat = texMat(holzBodenTex, { roughness: 0.8 });
  const balkenMat = texMat(balkenTex, { roughness: 0.9 });
  const steinMat = texMat(steinTex, { roughness: 0.95 });
  const fliesenMat = texMat(fliesenTex, { roughness: 0.5 });
  const schieferMat = texMat(schieferTex, { roughness: 0.9 });
  const kuechenBodenMat = texMat(kuechenBodenTex, { roughness: 0.7 });
  const deckenMat = texMat(deckenTex, { roughness: 0.9 });
  const terrasseMat = texMat(terrasseTex, { roughness: 0.95 });
  const schneeMat = texMat(schneeTex, { roughness: 0.95 });
  const teppichMat = texMat(teppichTex, { roughness: 0.95 });
  const holzMat = matFor('#7a4c2a', 0.8);
  const holzDunkelMat = matFor('#4a2c18', 0.8);
  const holzHellMat = matFor('#b07a46', 0.8);
  const rahmenMat = matFor('#3f2514', 0.8);
  const schneeFlach = matFor('#f2f5fa', 0.9);
  const eisenMat = matFor('#2c2c30', 0.5, { metalness: 0.3 });
  const rotMat = matFor('#c62828', 0.8);
  const glasMat = K.mat({ color: 0xa8c8e8, roughness: 0.1, transparent: true, opacity: 0.2, depthWrite: false });
  const lampenGlas = new THREE.MeshBasicMaterial({ color: 0xffd58a });

  const boden = (x0, x1, z0, z1, y, mat, uv, dicke) => {
    const d = dicke || 0.04;
    const m = flaeche((x0 + x1) / 2, y - d / 2, (z0 + z1) / 2, x1 - x0, d, z1 - z0, mat, 0.6);
    weltUV(m, uv || 2);
    m.userData.boden = true;
    m.userData.einzeln = true;
    return m;
  };
  const stueck = (x0, x1, y0, y1, z0, z1, mat, uv, zelle) => {
    if (x1 - x0 < 0.005 || y1 - y0 < 0.005 || z1 - z0 < 0.005) return null;
    const m = flaeche((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, zelle || 0.75);
    weltUV(m, uv || 1.5);
    return m;
  };
  const wandBau = (achseX, q0, q1, f0, f1, y0, y1, oeff, mat, uv, ohneKoll) => {
    const klemme = (v) => Math.max(f0, Math.min(f1, v));
    const baender = (liste) => {
      const g = [f0, f1];
      for (const o of liste) g.push(klemme(o[0]), klemme(o[1]));
      return [...new Set(g.map((v) => Math.round(v * 1000) / 1000))].sort((p, q) => p - q);
    };
    const teil = (fa, fb, ya, yb, koll) => {
      if (fb - fa < 0.005 || yb - ya < 0.005) return;
      if (koll) {
        if (achseX) block((fa + fb) / 2, (ya + yb) / 2, (q0 + q1) / 2, fb - fa, yb - ya, q1 - q0, 0, false);
        else block((q0 + q1) / 2, (ya + yb) / 2, (fa + fb) / 2, q1 - q0, yb - ya, fb - fa, 0, false);
      } else if (achseX) stueck(fa, fb, ya, yb, q0, q1, mat, uv);
      else stueck(q0, q1, ya, yb, fa, fb, mat, uv);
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
    if (!ohneKoll) bauen(oeff.filter((o) => o[4]), true);
  };
  const wandX = (za, zb, x0, x1, y0, y1, oeff, mat, uv, ohneKoll) => wandBau(true, za, zb, x0, x1, y0, y1, oeff || [], mat, uv, ohneKoll);
  const wandZ = (xa, xb, z0, z1, y0, y1, oeff, mat, uv, ohneKoll) => wandBau(false, xa, xb, z0, z1, y0, y1, oeff || [], mat, uv, ohneKoll);
  const fensterRahmen = (achseX, m, wd, a, b, u, o, aussenSeite, schneeSims) => {
    const w = b - a, h = o - u, mitte = (a + b) / 2, ym = (u + o) / 2;
    const glas = new THREE.PlaneGeometry(w, h);
    if (!achseX) glas.rotateY(Math.PI / 2);
    if (achseX) glas.translate(mitte, ym, m);
    else glas.translate(m, ym, mitte);
    SCHEIBEN.push(glas);
    for (const s of [-1, 1]) {
      const v = m + s * (wd / 2 + 0.02);
      const leiste = (p, y, lp, ly, tiefe) => {
        if (achseX) deko(p, y, v, lp, ly, tiefe, rahmenMat);
        else deko(v, y, p, tiefe, ly, lp, rahmenMat);
      };
      leiste(mitte, o + 0.05, w + 0.22, 0.1, 0.05);
      leiste(mitte, u - 0.05, w + 0.26, 0.1, 0.1);
      leiste(a - 0.05, ym, 0.1, h + 0.2, 0.05);
      leiste(b + 0.05, ym, 0.1, h + 0.2, 0.05);
      leiste(mitte, ym, 0.06, h, 0.04);
      leiste(mitte, u + h * 0.58, w, 0.05, 0.04);
      if (s === aussenSeite && schneeSims) {
        const v2 = m + s * (wd / 2 + 0.07);
        if (achseX) deko(mitte, u + 0.01, v2, w + 0.2, 0.06, 0.1, schneeFlach);
        else deko(v2, u + 0.01, mitte, 0.1, 0.06, w + 0.2, schneeFlach);
      }
    }
  };
  const tuerRahmen = (achseX, m, wd, a, b, h, y0) => {
    const mitte = (a + b) / 2, u = y0 || 0, hoch = h - u;
    for (const s of [-1, 1]) {
      const v = m + s * (wd / 2 + 0.02);
      if (achseX) {
        deko(mitte, h + 0.07, v, b - a + 0.28, 0.14, 0.06, rahmenMat);
        for (const x of [a - 0.07, b + 0.07]) deko(x, u + hoch / 2, v, 0.14, hoch, 0.06, rahmenMat);
      } else {
        deko(v, h + 0.07, mitte, 0.06, 0.14, b - a + 0.28, rahmenMat);
        for (const z of [a - 0.07, b + 0.07]) deko(v, u + hoch / 2, z, 0.06, hoch, 0.14, rahmenMat);
      }
    }
  };
  const tuerFluegel = (x, z, ry, w, h, farbe) => {
    const T = platz(x, z, ry);
    const [cx, cz] = T(w / 2, 0);
    deko(cx, h / 2 + 0.02, cz, w, h, 0.06, matFor(farbe || '#6b3f1f', 0.8), ry);
    const [bx, bz] = T(w / 2 - 0.05, 0);
    block(bx, h / 2 + 0.02, bz, w + 0.1, h, 0.08, ry, true);
    const [kx, kz] = T(w - 0.12, 0.05);
    ware('kugel', kx, 1.0, kz, 0.04, 0.04, 0.04, '#d4a93c');
    for (const yy of [0.5, 1.3]) {
      const [px, pz] = T(w / 2, 0.035);
      deko(px, yy + (h - 2.1) / 2 + 0.4, pz, w - 0.16, 0.6, 0.02, matFor('#5a3418', 0.8), ry);
    }
  };
  const gelaender = (x0, x1, z0, z1, y, h, frei, farbe) => {
    const hoch = h || 1.0;
    const quer = x1 - x0 > z1 - z0;
    const len = quer ? x1 - x0 : z1 - z0;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const f = farbe || '#5d3a1e';
    deko(mx, y + hoch - 0.045, mz, quer ? len : 0.12, 0.09, quer ? 0.12 : len, holzDunkelMat);
    deko(mx, y + 0.1, mz, quer ? len : 0.09, 0.07, quer ? 0.09 : len, holzDunkelMat);
    const n = Math.max(2, Math.round(len / 0.17));
    for (let i = 1; i < n; i++) {
      const t = -len / 2 + (len * i) / n;
      ware('quader', quer ? mx + t : mx, y + hoch / 2 + 0.03, quer ? mz : mz + t, 0.05, hoch - 0.14, 0.05, f);
    }
    const np = Math.max(1, Math.round(len / 1.7));
    for (let i = 0; i <= np; i++) {
      const t = -len / 2 + (len * i) / np;
      deko(quer ? mx + t : mx, y + hoch / 2 + 0.03, quer ? mz : mz + t, 0.13, hoch + 0.06, 0.13, holzDunkelMat);
    }
    block(mx, y + hoch / 2, mz, quer ? len : 0.13, hoch, quer ? 0.13 : len, 0, frei);
  };
  const treppe = (x0, x1, zUnten, n, y0, hoehe, laenge, seiteX) => {
    const tiefe = laenge / n, stufe = hoehe / n;
    for (let k = 0; k < n; k++) {
      const top = y0 + stufe * (k + 1);
      const z1 = zUnten - tiefe * k, z0 = z1 - tiefe;
      deko((x0 + x1) / 2, top / 2, (z0 + z1) / 2, x1 - x0, top, tiefe, holzMat);
      const wange = seiteX > (x0 + x1) / 2 ? x1 + 0.03 : x0 - 0.03;
      deko(wange, top - 0.16, (z0 + z1) / 2, 0.06, 0.34, tiefe + 0.02, holzDunkelMat);
      if (top > 0.9) for (const t of [0.3, 0.7]) deko(wange, (top - 0.33) * t, (z0 + z1) / 2, 0.065, 0.04, tiefe + 0.02, holzDunkelMat);
      weltUV(flaeche((x0 + x1) / 2, top, (z0 + z1) / 2, x1 - x0, 0.024, z1 - z0, holzBodenMat, 0.6), 1.4);
      deko((x0 + x1) / 2, top - 0.02, z1 - 0.01, x1 - x0 + 0.02, 0.05, 0.05, rahmenMat);
      block((x0 + x1) / 2, top / 2, (z0 + z1) / 2, x1 - x0, top, tiefe, 0, false).userData.ohneSchatten = true;
      block(seiteX, top + 0.5, (z0 + z1) / 2, 0.1, 1.0, tiefe, 0, true);
    }
    const kurve = new THREE.LineCurve3(new THREE.Vector3(seiteX, y0 + 0.95, zUnten), new THREE.Vector3(seiteX, y0 + hoehe + 0.95, zUnten - laenge));
    K.group.add(new THREE.Mesh(new THREE.TubeGeometry(kurve, 1, 0.05, 6, false), holzDunkelMat));
    for (let k = 0; k < n; k += 2) {
      const z = zUnten - tiefe * k - tiefe / 2;
      const top = y0 + stufe * Math.min(n, k + 1);
      deko(seiteX, top + 0.47, z, 0.05, 0.94, 0.05, holzDunkelMat);
    }
  };
  const lauf = (xUnten, richtung, z0, z1, n, stufe, tiefe) => {
    for (let k = 0; k < n; k++) {
      const top = stufe * (k + 1);
      const xa = xUnten + richtung * tiefe * k, xm = xa + richtung * tiefe / 2;
      deko(xm, top / 2, (z0 + z1) / 2, tiefe, top, z1 - z0, holzMat);
      weltUV(flaeche(xm, top, (z0 + z1) / 2, tiefe, 0.024, z1 - z0, holzBodenMat, 0.6), 1.4);
      deko(xa + richtung * 0.01, top - 0.02, (z0 + z1) / 2, 0.05, 0.05, z1 - z0 + 0.02, rahmenMat);
      block(xm, top / 2, (z0 + z1) / 2, tiefe, top, z1 - z0, 0, false).userData.ohneSchatten = true;
    }
  };
  const podest = (x0, x1, z0, z1, h) => {
    deko((x0 + x1) / 2, h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, holzMat);
    weltUV(flaeche((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0, 0.024, z1 - z0, holzBodenMat, 0.6), 1.4);
    block((x0 + x1) / 2, h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, 0, false).userData.ohneSchatten = true;
  };

  const grund = K.box((PX0 + PX1) / 2, -0.1, (PZ0 + PZ1) / 2, PX1 - PX0 + 2, 0.2, PZ1 - PZ0 + 2, matFor('#000000'));
  grund.visible = false;
  grund.userData.grenze = true;
  grund.userData.kletterfrei = true;
  {
    const g = new THREE.PlaneGeometry(PX1 - PX0 + 6, PZ1 - PZ0 + 6, 74, 62);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, schneeMat);
    m.position.set((PX0 + PX1) / 2, -0.006, (PZ0 + PZ1) / 2);
    weltUV(m, 3);
    m.userData.boden = true;
    m.userData.einzeln = true;
    K.group.add(m);
    const teile = [];
    for (const [x0, x1, z0, z1] of [[-60, 19, -60, PZ0 - 3], [-60, PX0 - 3, PZ0 - 3, PZ1 + 3]]) {
      const tg = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.ceil((x1 - x0) / 4), Math.ceil((z1 - z0) / 4));
      tg.rotateX(-Math.PI / 2);
      tg.translate((x0 + x1) / 2, -0.006, (z0 + z1) / 2);
      teile.push(tg);
    }
    const aussen = new THREE.Mesh(mergeGeometries(teile, false), schneeMat);
    weltUV(aussen, 3);
    aussen.userData.boden = true;
    aussen.userData.einzeln = true;
    aussen.userData.keinProbe = true;
    K.group.add(aussen);
  }
  for (const [x, z, w, d] of [[(PX0 + PX1) / 2, PZ0 - 0.2, PX1 - PX0 + 2, 0.4], [(PX0 + PX1) / 2, PZ1 + 0.2, PX1 - PX0 + 2, 0.4], [PX0 - 0.2, (PZ0 + PZ1) / 2, 0.4, PZ1 - PZ0 + 2], [PX1 + 0.2, (PZ0 + PZ1) / 2, 0.4, PZ1 - PZ0 + 2]]) {
    const m = block(x, 4, z, w, 8, d, 0, true);
    m.userData.grenze = true;
    m.userData.keinVersteck = true;
  }

  boden(-XI, -XH, ZK, ZSI, 0.02, holzBodenMat, 2);
  boden(-XH, XH, ZNI, ZSI, 0.02, holzBodenMat, 2);
  boden(-XI, -XH, ZNI, ZK, 0.02, kuechenBodenMat, 1.6);
  boden(XH, XI, ZNI, ZSI, 0.02, schieferMat, 2.2);

  const OEFF_N = [];
  const OEFF_S = [[-1.0, 1.0, 0, 2.5, true], [7.0, 8.6, 0, 2.3, true], [-0.7, 0.7, OG, OG + 2.3, true], [-11.0, -9.2, 1.0, 2.5], [-8.4, -6.6, 1.0, 2.5], [-4.2, -2.2, 0.9, 2.6], [2.2, 4.2, 0.9, 2.6], [9.4, 10.5, 1.1, 2.4],
    [-11.2, -9.2, 4.1, 5.6], [-8.2, -6.2, 4.1, 5.6], [-3.8, -1.4, 4.0, 5.8], [1.4, 3.8, 4.0, 5.8], [6.2, 8.4, 4.1, 5.6], [11.3, 12.4, 3.8, 5.4]];
  const OEFF_W = [[-6.6, -4.6, 1.2, 2.4], [-7.2, -5.2, 4.1, 5.6], [1.0, 3.0, 4.1, 5.6]];
  const OEFF_O = [[-6.0, -4.6, 0, 2.3, true], [-3.2, -2.0, 1.4, 2.6], [-7.6, -5.6, 4.1, 5.6], [-3.6, -1.6, 4.1, 5.6]];
  wandX(ZNA, ZNI, -XA, XA, 0, DE, OEFF_N, balkenMat, 1.2);
  wandX(ZSI, ZSA, -XA, XA, 0, DE, OEFF_S, balkenMat, 1.2);
  wandZ(-XA, -XI, ZNI, ZSI, 0, DE, OEFF_W, balkenMat, 1.2);
  wandZ(XI, XA, ZNI, ZSI, 0, DE, OEFF_O, balkenMat, 1.2);
  const sockelOeff = (liste) => liste.filter((o) => o[4]).map(([a, b]) => [a, b, 0, 1.0, true]);
  wandX(ZNA - 0.07, ZNA, -XA - 0.07, XA + 0.07, 0, 0.9, [], steinMat, 1.1);
  wandX(ZSA, ZSA + 0.07, -XA - 0.07, XA + 0.07, 0, 0.9, sockelOeff(OEFF_S), steinMat, 1.1);
  wandZ(-XA - 0.07, -XA, ZNA, ZSA, 0, 0.9, [], steinMat, 1.1);
  wandZ(XA, XA + 0.07, ZNA, ZSA, 0, 0.9, sockelOeff(OEFF_O), steinMat, 1.1);
  for (const [za, zb] of [[ZNA - 0.1, ZNA], [ZSA, ZSA + 0.1]]) deko(0, 3.25, (za + zb) / 2, 2 * XA + 0.2, 0.22, zb - za, holzDunkelMat);
  for (const [xa, xb] of [[-XA - 0.1, -XA], [XA, XA + 0.1]]) deko((xa + xb) / 2, 3.25, (ZNA + ZSA) / 2, xb - xa, 0.22, ZSA - ZNA + 0.2, holzDunkelMat);
  for (const [a, b, u, o, tuer] of OEFF_N) if (!tuer) fensterRahmen(true, (ZNA + ZNI) / 2, 0.3, a, b, u, o, -1, true);
  for (const [a, b, u, o, tuer] of OEFF_S) {
    if (tuer) tuerRahmen(true, (ZSA + ZSI) / 2, 0.3, a, b, o, u);
    else fensterRahmen(true, (ZSA + ZSI) / 2, 0.3, a, b, u, o, 1, true);
  }
  for (const [a, b, u, o] of OEFF_W) fensterRahmen(false, (-XA - XI) / 2, 0.3, a, b, u, o, -1, true);
  for (const [a, b, u, o, tuer] of OEFF_O) {
    if (tuer) tuerRahmen(false, (XA + XI) / 2, 0.3, a, b, o, u);
    else fensterRahmen(false, (XA + XI) / 2, 0.3, a, b, u, o, 1, true);
  }
  tuerFluegel(-0.96, ZSI - 0.04, Math.PI / 2, 0.96, 2.42, '#7a3a1c');
  tuerFluegel(0.96, ZSI - 0.04, Math.PI / 2, 0.96, 2.42, '#7a3a1c');
  tuerFluegel(7.04, ZSI - 0.04, Math.PI / 2, 1.5, 2.22, '#5a3418');
  tuerFluegel(XI - 0.04, -5.96, Math.PI, 1.36, 2.22, '#5a3418');

  wandZ(-XH - 0.1, -XH + 0.1, ZNI, ZK, 0, DG, [[-5.0, -3.6, 0, 2.3, true]], balkenMat, 1.2);
  wandX(ZK - 0.1, ZK + 0.1, -XI, -XH - 0.1, 0, DG, [[-9.4, -7.0, 1.1, 2.2], [-6.6, -5.4, 0, 2.3, true]], balkenMat, 1.2);
  wandZ(XH - 0.1, XH + 0.1, ZNI, ZK, 0, DG, [[-5.0, -3.4, 0, 2.3, true]], balkenMat, 1.2);
  wandX(ZK - 0.1, ZK + 0.1, XH + 0.1, XI, 0, DG, [[6.0, 7.6, 0, 2.3, true]], balkenMat, 1.2);
  tuerRahmen(false, -XH, 0.2, -5.0, -3.6, 2.3);
  tuerRahmen(true, ZK, 0.2, -6.6, -5.4, 2.3);
  tuerRahmen(false, XH, 0.2, -5.0, -3.4, 2.3);
  tuerRahmen(true, ZK, 0.2, 6.0, 7.6, 2.3);
  for (const s of [-1, 1]) {
    deko(s * XH, DG - 0.16, (ZK + ZSI) / 2, 0.3, 0.32, ZSI - ZK, holzDunkelMat);
    deko(s * XH, DG / 2, 1.6, 0.28, DG, 0.28, holzDunkelMat);
    block(s * XH, DG / 2, 1.6, 0.28, DG, 0.28, 0, false);
  }

  const platte = (x0, x1, z0, z1) => {
    const m = flaeche((x0 + x1) / 2, (DG + OG) / 2, (z0 + z1) / 2, x1 - x0, OG - DG, z1 - z0, deckenMat, 0.8);
    weltUV(m, 1.6);
    boden(x0, x1, z0, z1, OG + 0.02, holzBodenMat, 2);
    block((x0 + x1) / 2, (DG + OG) / 2, (z0 + z1) / 2, x1 - x0, OG - DG, z1 - z0, 0, false).userData.ohneSchatten = true;
  };
  platte(-11.3, -XH, ZNI, ZSI);
  platte(-XI, -11.3, ZNI, -0.4);
  platte(-XI, -11.3, 4.4, ZSI);
  platte(-XH, XH, ZNI, ZG1);
  platte(-XH, XH, ZG2, ZSI);
  platte(XH, 11.0, ZNI, ZSI);
  platte(11.0, XI, ZNI, -0.5);
  for (const x of [-10.6, -8.4, -6.2, 6.2, 8.4, 10.6]) deko(x, DG - 0.12, (ZNI + ZSI) / 2, 0.22, 0.24, ZSI - ZNI, holzDunkelMat);

  wandZ(-XH - 0.1, -XH + 0.1, ZNI, ZSI, OG, DE, [[-7.5, -6.1, OG, OG + 2.3, true], [-4.6, -1.8, OG + 0.9, OG + 2.1], [-1.2, 1.4, OG + 0.9, OG + 2.1], [2.9, 4.3, OG, OG + 2.3, true]], balkenMat, 1.2);
  tuerRahmen(false, -XH, 0.2, -7.5, -6.1, OG + 2.3, OG);
  tuerRahmen(false, -XH, 0.2, 2.9, 4.3, OG + 2.3, OG);
  for (const [a, b] of [[-4.6, -1.8], [-1.2, 1.4]]) fensterRahmen(false, -XH, 0.2, a, b, OG + 0.9, OG + 2.1, 1, false);

  gelaender(-XH + 0.1, XH, ZG1 - 0.065, ZG1 + 0.065, OG);
  gelaender(-XH + 0.1, -0.6, ZG2 - 0.065, ZG2 + 0.065, OG);
  gelaender(-0.6, XH, ZG2 - 0.065, ZG2 + 0.065, OG, 1.0, true);
  gelaender(XH - 0.065, XH + 0.065, ZG1, -0.6, OG);
  gelaender(XH - 0.065, XH + 0.065, -0.6, ZG2, OG, 1.0, true);
  gelaender(11.0 - 0.065, 11.0 + 0.065, -0.5, ZSI, OG);
  gelaender(-11.3 - 0.065, -11.3 + 0.065, -0.4, 4.4, OG);
  gelaender(-XI, -11.3, 4.4 - 0.065, 4.4 + 0.065, OG);

  {
    const st = OG / 16, pod = st * 4;
    treppe(11.0, XI, 3.1, 12, pod, OG - pod, 3.6, 11.0);
    podest(10.7, XI, 3.1, ZSI, pod);
    lauf(9.8, 1, 3.1, ZSI, 3, st, 0.3);
    treppe(-XI, -11.3, 3.0, 12, pod, OG - pod, 3.4, -11.3);
    podest(-XI, -10.7, 3.0, ZSI, pod);
    lauf(-9.8, -1, 3.0, ZSI, 3, st, 0.3);
  }

  {
    const m = flaeche(0, DE + 0.1, (ZNA + ZSA) / 2, 2 * XA, 0.2, ZSA - ZNA, deckenMat, 1.6);
    weltUV(m, 1.6);
    block(0, DE + 0.1, (ZNA + ZSA) / 2, 2 * XA, 0.2, ZSA - ZNA, 0, false).userData.ohneSchatten = true;
    for (let x = -11.5; x <= 11.6; x += 2.3) deko(x, DE - 0.15, (ZNI + ZSI) / 2, 0.24, 0.3, ZSI - ZNI, holzDunkelMat);
    for (const z of [ZG1 + 0.4, ZG2 - 0.4]) deko(0, DE - 0.35, z, 2 * XI, 0.26, 0.26, holzDunkelMat);
  }

  const DACH_U = 0.8;
  const firstY = DE + 3.2, firstZ = (ZNA + ZSA) / 2;
  const traufeZS = ZSA + DACH_U, traufeZN = ZNA - DACH_U;
  const neigung = Math.atan2(firstY - DE, traufeZS - firstZ);
  const dachLaenge = Math.hypot(firstY - DE, traufeZS - firstZ);
  for (const s of [-1, 1]) {
    const zm = (firstZ + (s > 0 ? traufeZS : traufeZN)) / 2;
    const ym = (firstY + DE) / 2;
    const holz = new THREE.Mesh(new THREE.BoxGeometry(2 * XA + 2 * DACH_U, 0.26, dachLaenge + 0.1), holzDunkelMat);
    holz.position.set(0, ym + 0.05, zm);
    holz.rotation.x = s * neigung;
    K.group.add(holz);
    const schnee = new THREE.Mesh(new THREE.BoxGeometry(2 * XA + 2 * DACH_U - 0.1, 0.22, dachLaenge), schneeFlach);
    schnee.position.set(0, ym + 0.26, zm + s * 0.08);
    schnee.rotation.x = s * neigung;
    K.group.add(schnee);
  }
  deko(0, firstY + 0.32, firstZ, 2 * XA + 2 * DACH_U, 0.26, 0.5, schneeFlach);
  {
    const form = new THREE.Shape();
    form.moveTo(ZNA, DE);
    form.lineTo(ZSA, DE);
    form.lineTo(firstZ, firstY - 0.05);
    form.closePath();
    const geo = new THREE.ExtrudeGeometry(form, { depth: 0.3, bevelEnabled: false });
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(geo, balkenMat);
      m.rotation.y = -Math.PI / 2;
      m.position.set(s > 0 ? XA : -XA + 0.3, 0, 0);
      K.group.add(m);
    }
  }
  for (let x = -XA - 0.5; x <= XA + 0.5; x += 0.42) {
    const t = rnd();
    birne(x, DE - 0.12, traufeZS - 0.1, [0xffd27a, 0xff8a5a, 0x9fd0ff, 0xffe9a8, 0x8fe39a][(t * 5) | 0], 0.9);
    if (rnd() < 0.55) ware('kegel', x + 0.2, DE - 0.32 - rnd() * 0.12, traufeZS - 0.05, 0.05, 0.3 + rnd() * 0.3, 0.05, '#dcecff', Math.PI, 0, 0);
  }
  for (let x = -XA - 0.5; x <= XA + 0.5; x += 0.6) if (rnd() < 0.5) ware('kegel', x, DE - 0.32 - rnd() * 0.12, traufeZN + 0.05, 0.05, 0.3 + rnd() * 0.3, 0.05, '#dcecff', Math.PI, 0, 0);

  const KX0 = -1.7, KX1 = 1.7, KZ = -7.6, KN = -8.1;
  stueck(KX0, -0.8, 0, DE, ZNI - 0.02, KZ, steinMat, 1.1, 0.6);
  stueck(0.8, KX1, 0, DE, ZNI - 0.02, KZ, steinMat, 1.1, 0.6);
  stueck(-0.8, 0.8, 1.24, DE, ZNI - 0.02, KZ, steinMat, 1.1, 0.6);
  stueck(-0.8, 0.8, 0, 1.24, ZNI - 0.02, KN, steinMat, 1.1, 0.6);
  stueck(-0.8, 0.8, 0, 0.12, KN, KZ, steinMat, 1.1, 0.6);
  block(0, DE / 2, (ZNI + KZ) / 2, KX1 - KX0, DE, KZ - ZNI + 0.02, 0, false);
  {
    const kamin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.6, 1.3), steinMat);
    kamin.position.set(0, DE + 2.6, -8.3);
    weltUV(kamin, 1.1);
    K.group.add(kamin);
    deko(0, DE + 4.95, -8.3, 1.7, 0.16, 1.6, holzDunkelMat);
    deko(0, DE + 5.08, -8.3, 1.6, 0.1, 1.5, schneeFlach);
  }
  {
    const fx = 0, fz = KZ - 0.15;
    deko(fx, 0.68, KN + 0.02, 1.58, 1.1, 0.04, matFor('#120d0b', 0.9));
    stueck(-2.2, 2.2, 0, 0.22, KZ, KZ + 0.7, steinMat, 1.1, 0.5);
    block(0, 0.11, KZ + 0.35, 4.4, 0.22, 0.7, 0, false).userData.ohneSchatten = true;
    deko(0, 1.48, KZ + 0.14, 3.7, 0.2, 0.36, holzDunkelMat);
    block(0, 1.48, KZ + 0.14, 3.7, 0.2, 0.36, 0, false);
    for (let i = 0; i < 4; i++) ware('zylinder', -0.3 + i * 0.2, 0.32, fz - 0.15, 0.07, 0.6, 0.07, '#5e3b25', 0, 0, Math.PI / 2 + (i % 2 ? 0.2 : -0.2));
    const flammen = [];
    const fc = new THREE.Color();
    for (const [r, h, farbe, dx, dz] of [[0.3, 0.75, 0xff5a12, 0, 0], [0.22, 0.6, 0xff8a24, 0.22, 0.02], [0.2, 0.55, 0xff7a1c, -0.24, -0.02], [0.16, 0.5, 0xffb040, 0.1, 0.06], [0.1, 0.36, 0xfff0b0, 0, 0.04]]) {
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
    const fm = new THREE.Mesh(mergeGeometries(flammen, false), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    fm.position.set(fx, 0.34, fz - 0.15);
    fm.userData.nichtBacken = true;
    K.group.add(fm);
    FEUER.push(fm);
    for (const [dx, dy] of [[0, 0.5], [0.25, 0.42], [-0.25, 0.45]]) glanzPunkt(fx + dx, dy, fz - 0.1, 0xff8a2a);
    licht(fx, 0.9, fz + 0.9, 7.5, KAMIN, 1.6);
    const krz = baueKranz({ radius: 0.62, grob: true });
    flach(krz, 0, 2.55, KZ + 0.1, 0);
    block(0, 2.49, KZ + 0.14, 1.7, 1.82, 0.32, 0, true);
    licht(0, 2.6, KZ + 0.8, 2.6, WARM, 0.35);
  }

  const quiltTex = glatt(K.canvasTex(64, 64, (c) => {
    const farben = ['#b8322c', '#e8d9b8', '#2e6b3a', '#d98c3a', '#7a2c24', '#f2e6cc', '#3a5a8c', '#c9a04a'];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      c.fillStyle = farben[(x * 3 + y * 5) % farben.length];
      c.fillRect(x * 16, y * 16, 16, 16);
      c.fillStyle = 'rgba(255,255,255,0.18)';
      if ((x + y) % 2) c.fillRect(x * 16 + 4, y * 16 + 4, 8, 8);
    }
    c.fillStyle = 'rgba(40,20,10,0.35)';
    for (let i = 0; i <= 4; i++) { c.fillRect(i * 16, 0, 1, 64); c.fillRect(0, i * 16, 64, 1); }
  }));
  const quiltMat = texMat(quiltTex, { roughness: 0.95 });
  const karoTex = glatt(K.canvasTex(32, 32, (c) => {
    c.fillStyle = '#2f5a3a';
    c.fillRect(0, 0, 32, 32);
    c.fillStyle = 'rgba(180,40,40,0.55)';
    c.fillRect(0, 12, 32, 8);
    c.fillRect(12, 0, 8, 32);
    c.fillStyle = 'rgba(240,220,160,0.4)';
    c.fillRect(0, 15, 32, 2);
    c.fillRect(15, 0, 2, 32);
  }));
  const karoMat = texMat(karoTex, { roughness: 0.95 });

  const lampe = (x, y, z, k, r) => {
    const decke = y < OG ? DG : DE;
    ware('faden', x, (y + 0.24 + decke) / 2, z, 0.012, decke - y - 0.24, 0.012, '#2a2a2e');
    ware('kegel', x, y + 0.14, z, 0.26, 0.22, 0.26, '#3a2a1e');
    birne(x, y, z, 0xffd27a, 1.3);
    licht(x, y - 0.3, z, r || 5.5, LAMPE, k || 0.8);
  };
  const stehlampe = (x, z, y0) => {
    const y = y0 || 0;
    ware('zylinder', x, y + 0.03, z, 0.18, 0.06, 0.18, '#2a2a2e');
    ware('zylinder', x, y + 0.75, z, 0.025, 1.45, 0.025, '#2a2a2e');
    ware('kegel', x, y + 1.55, z, 0.24, 0.3, 0.24, '#e8d6a8');
    birne(x, y + 1.45, z, 0xffd27a, 1.0);
    licht(x, y + 1.3, z, 3.2, LAMPE, 0.55);
    rolle(x, y + 0.8, z, 0.2, 1.6, true);
  };

  {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5.0), teppichMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.026, -3.9);
    m.userData.boden = true;
    m.userData.einzeln = true;
    K.group.add(m);
  }
  const sofa = (x, z, ry, laenge, farbe, kissen) => {
    const T = platz(x, z, ry);
    const [cx, cz] = T(0, 0);
    ware('quader', cx, 0.21, cz, laenge, 0.34, 0.9, '#3a2214', 0, ry);
    const n = Math.max(1, Math.round(laenge / 1.1));
    for (let i = 0; i < n; i++) {
      const [px, pz] = T(-laenge / 2 + 0.17 + (laenge - 0.34) * (i + 0.5) / n, 0.08);
      ware('quader', px, 0.47, pz, (laenge - 0.34) / n - 0.03, 0.17, 0.66, farbe, 0, ry);
      const [bx, bz] = T(-laenge / 2 + 0.17 + (laenge - 0.34) * (i + 0.5) / n, -0.33);
      ware('quader', bx, 0.82, bz, (laenge - 0.34) / n - 0.03, 0.5, 0.2, farbe, -0.1, ry);
    }
    for (const s of [-1, 1]) {
      const [ax, az] = T(s * (laenge / 2 - 0.1), 0);
      ware('quader', ax, 0.5, az, 0.22, 0.38, 0.9, farbe, 0, ry);
    }
    const [hx, hz] = T(0, -0.4);
    ware('quader', hx, 0.66, hz, laenge, 0.62, 0.14, farbe, 0, ry);
    (kissen || []).forEach((f, i) => {
      const [kx, kz] = T(-laenge / 2 + 0.45 + i * (laenge - 0.9) / Math.max(1, kissen.length - 1), -0.18);
      ware('quader', kx, 0.72, kz, 0.38, 0.36, 0.12, f, -0.25, ry, (i % 2 ? 0.12 : -0.12));
    });
    block(cx, 0.28, cz, laenge, 0.56, 0.9, ry, false);
    block(hx, 0.65, hz, laenge, 1.3, 0.18, ry, false);
  };
  const sessel = (x, z, ry, mat) => {
    const T = platz(x, z, ry);
    const [cx, cz] = T(0, 0);
    ware('quader', cx, 0.2, cz, 0.92, 0.3, 0.86, '#3a2214', 0, ry);
    const g = new THREE.Group();
    const teil = (sx, sy, sz, lx, ly, lz, rx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      m.position.set(lx, ly, lz);
      if (rx) m.rotation.x = rx;
      g.add(m);
    };
    teil(0.62, 0.16, 0.62, 0, 0.43, 0.06);
    teil(0.62, 0.62, 0.18, 0, 0.78, -0.34, -0.08);
    for (const s of [-1, 1]) teil(0.16, 0.36, 0.84, s * 0.38, 0.52, 0);
    flach(g, x, 0, z, ry);
    block(cx, 0.3, cz, 0.92, 0.6, 0.86, ry, false);
    const [bx, bz] = T(0, -0.34);
    block(bx, 0.6, bz, 0.92, 1.2, 0.2, ry, false);
  };
  sofa(0, -1.95, Math.PI, 3.4, '#7a2c24', ['#2e6b3a', '#e8d9b8', '#c9a04a']);
  sessel(-2.9, -4.7, Math.PI / 2 + 0.55, karoMat);
  sessel(2.9, -4.7, -Math.PI / 2 - 0.55, karoMat);
  {
    deko(0, 0.43, -4.1, 1.5, 0.08, 0.8, holzMat);
    for (const [dx, dz] of [[-0.66, -0.32], [0.66, -0.32], [-0.66, 0.32], [0.66, 0.32]]) ware('quader', dx, 0.2, -4.1 + dz, 0.08, 0.4, 0.08, '#4a2c18');
    block(0, 0.235, -4.1, 1.5, 0.47, 0.8, 0, false);
    for (const [dx, dz, f] of [[-0.45, -0.1, '#c62828'], [-0.25, 0.15, '#f2e6cc']]) {
      ware('zylinder', dx, 0.53, -4.1 + dz, 0.05, 0.1, 0.05, f);
      ware('zylinder', dx, 0.585, -4.1 + dz, 0.042, 0.01, 0.042, '#4a2a14');
    }
    ware('zylinder', 0.2, 0.48, -4.15, 0.2, 0.02, 0.2, '#f4f1ea');
    for (let i = 0; i < 6; i++) ware('zylinder', 0.2 + Math.cos(i) * 0.1, 0.5, -4.15 + Math.sin(i) * 0.1, 0.045, 0.02, 0.045, i % 2 ? '#c98a4a' : '#8a5226');
    ware('quader', 0.48, 0.5, -3.9, 0.36, 0.06, 0.26, '#2f6fd6', 0, 0.3);
    ware('zylinder', 0, 0.03, -6.55, 0.7, 0.04, 0.55, '#f4f1ea');
  }
  {
    ware('zylinder', 2.4, 0.25, -7.3, 0.32, 0.5, 0.32, '#8a5a30');
    for (let i = 0; i < 5; i++) ware('zylinder', 2.4 + (i % 3 - 1) * 0.14, 0.55 + Math.floor(i / 3) * 0.12, -7.3 + (i % 2 ? 0.08 : -0.08), 0.06, 0.5, 0.06, '#6b4426', Math.PI / 2, i, 0);
    rolle(2.4, 0.4, -7.3, 0.34, 0.8, false);
    for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) ware('zylinder', -4.6 + i * 0.27 + (r % 2) * 0.13, 0.13 + r * 0.22, -8.42, 0.115, 0.55, 0.115, ['#7a4c2a', '#8a5a32', '#6b4224'][(i + r) % 3], Math.PI / 2, 0, 0);
    block(-3.55, 0.68, -8.45, 2.8, 1.36, 0.6, 0, false);
  }
  stehlampe(-4.3, -2.3);
  stehlampe(4.35, -7.9);
  {
    const baum = baueTannenbaum({ hoehe: 4.4, topf: false, grob: true, leucht: 2.0, lichtAnzahl: 70, sternLeucht: 1.3, lichtFarben: [0xffe2a0, 0xffd27a, 0xffe9c0, 0xff8a6a, 0x9fd0ff], kugelFarben: [0xd62b2b, 0xf2b632, 0xe9e2d0, 0x2f6fd6, 0xd62b2b] });
    const fb = flach(baum, 3.0, 0, 0.7, 0.4);
    fb.liste.forEach((p, i) => glanzPunkt(p.x, p.y, p.z, fb.farben[i]));
    rolle(3.0, 2.3, 0.7, 1.5, 4.6, true);
    stoppZone(3.0, 0.7, 0, -1.6, 1.6, -1.6, 1.5, 4.0, 30);
    licht(3.0, 1.9, 0.7, 4.5, WARM, 0.6);
  }
  const geschenk = (x, y, z, b, h, t, ry, farbe, band, fest) => {
    const k = Math.min(b, t);
    if (fest) block(x, y + h / 2, z, b, h, t, ry, false);
    ware('quader', x, y + h / 2, z, b, h, t, farbe, 0, ry);
    ware('quader', x, y + h / 2, z, b + 0.012, h + 0.012, k * 0.16, band, 0, ry);
    ware('quader', x, y + h / 2, z, k * 0.16, h + 0.012, t + 0.012, band, 0, ry);
    const T = platz(x, z, ry);
    for (const s of [-1, 1]) {
      const [bx, bz] = T(s * k * 0.13, 0);
      ware('ring', bx, y + h + k * 0.1, bz, k * 0.14, k * 0.12, k * 0.14, band, 0, ry, s * 0.75);
    }
  };
  for (const [x, z, b, h, ry, f, bd] of [[2.01, 0.34, 0.5, 0.36, 0.3, '#2f6fd6', '#f2c14e'], [2.26, 1.44, 0.4, 0.3, -0.4, '#d62b2b', '#f4efe4'], [3.53, 1.61, 0.55, 0.42, 0.6, '#f2c14e', '#d62b2b'], [3.8, 0.03, 0.45, 0.5, -0.2, '#2e7d3c', '#f2c14e'], [2.64, -0.29, 0.38, 0.28, 0.9, '#8a3ffc', '#f4efe4']]) geschenk(x, 0, z, b, h, b, ry, f, bd, true);
  {
    const x0 = -3.9, x1 = -2.9, tx = -3.4;
    deko(tx, 0.74, 1.1, 1.0, 0.06, 3.0, holzMat);
    for (const [dx, dz] of [[-0.42, -1.38], [0.42, -1.38], [-0.42, 1.38], [0.42, 1.38]]) ware('quader', tx + dx, 0.36, 1.1 + dz, 0.07, 0.72, 0.07, '#4a2c18');
    block(tx, 0.385, 1.1, 1.0, 0.77, 3.0, 0, false);
    for (const x of [x0 - 0.42, x1 + 0.42]) {
      deko(x, 0.43, 1.1, 0.34, 0.06, 2.8, holzMat);
      for (const dz of [-1.25, 1.25]) ware('quader', x, 0.2, 1.1 + dz, 0.3, 0.4, 0.06, '#4a2c18');
      const innen = x < tx ? x0 + 0.02 : x1 - 0.02;
      const aussen = x < tx ? x - 0.17 : x + 0.17;
      block((innen + aussen) / 2, 0.23, 1.1, Math.abs(innen - aussen), 0.46, 2.8, 0, false);
    }
    for (let i = 0; i < 4; i++) {
      const z = 0.0 + i * 0.75;
      ware('zylinder', tx, 0.78, z, 0.17, 0.015, 0.17, '#f4f1ea');
      for (let k = 0; k < 4; k++) ware('zylinder', tx + Math.cos(k * 1.6) * 0.08, 0.795, z + Math.sin(k * 1.6) * 0.08, 0.04, 0.012, 0.04, ['#c98a4a', '#f4efe4', '#d62b2b', '#2e7d3c'][(k + i) % 4]);
    }
    for (let i = 0; i < 3; i++) ware('zylinder', tx - 0.25 + i * 0.25, 0.83, 2.35, 0.03, 0.16, 0.03, ['#d62b2b', '#2e7d3c', '#f4efe4'][i], 0, 0, 1.2);
    ware('quader', tx, 0.86, 2.3, 0.3, 0.18, 0.26, '#a0612f');
    ware('prismaLodge', tx, 0.95, 2.3, 0.34, 0.16, 0.3, '#f4efe4');
    block(tx, 0.89, 2.3, 0.34, 0.24, 0.3, 0, false);
  }
  {
    const tx = -1.74;
    deko(tx, 1.62, ZSI - 0.03, 0.8, 0.08, 0.06, holzDunkelMat);
    const jacken = ['#c62828', '#2f6fd6', '#2e6b3a'];
    jacken.forEach((f, i) => {
      ware('quader', tx - 0.25 + i * 0.25, 1.2, ZSI - 0.16, 0.2, 0.75, 0.22, f, 0, 0, (i - 1) * 0.06);
      ware('kugel', tx - 0.25 + i * 0.25, 1.58, ZSI - 0.12, 0.08, 0.06, 0.08, f);
    });
    ware('quader', tx, 0.03, ZSI - 0.25, 0.8, 0.04, 0.4, '#2a2a2e');
    for (const [dx, f] of [[-0.24, '#4a2c18'], [-0.08, '#4a2c18'], [0.12, '#c62828'], [0.28, '#c62828']]) ware('quader', tx + dx, 0.14, ZSI - 0.25, 0.12, 0.2, 0.3, f);
    block(tx, 0.85, ZSI - 0.2, 0.82, 1.7, 0.5, 0, false);
    ware('quader', 0, 0.03, ZSI - 0.5, 1.6, 0.012, 0.8, '#7a5a3a');
  }
  {
    const g = new THREE.Group();
    const rad = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.08, 6, 24), holzDunkelMat);
    rad.rotation.x = Math.PI / 2;
    g.add(rad);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.06, 0.08), holzDunkelMat);
      sp.rotation.y = (i / 6) * Math.PI;
      g.add(sp);
    }
    const nabe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 10), holzDunkelMat);
    g.add(nabe);
    flach(g, 0, 4.6, -2.0, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      ware('faden', Math.cos(a) * 0.9, 5.5, -2.0 + Math.sin(a) * 0.9, 0.012, 1.8, 0.012, '#2a2a2e', 0, 0, 0);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const px = Math.cos(a) * 1.25, pz = -2.0 + Math.sin(a) * 1.25;
      ware('zylinder', px, 4.75, pz, 0.035, 0.18, 0.035, '#f4ecd8');
      birne(px, 4.9, pz, 0xffcf7a, 1.1);
    }
    licht(0, 4.4, -2.0, 9.5, WARM, 0.95);
  }
  licht(0, 2.4, 2.8, 5.5, LAMPE, 0.5);
  {
    const bx = 768, by = 256;
    deko(-XH + 0.12, 2.0, -6.9, 0.05, 1.3, 1.5, holzDunkelMat);
    bildPlatte(-XH + 0.15, 2.0, -6.9, Math.PI / 2, 1.3, 1.1, bx + 10, by + 10, 236, 236);
  }

  {
    deko(-8.85, 0.54, -1.15, 4.1, 1.08, 0.7, holzMat);
    deko(-8.85, 1.1, -1.17, 4.25, 0.06, 0.84, holzDunkelMat);
    for (let i = 0; i < 6; i++) deko(-10.6 + i * 0.7, 0.54, -0.79, 0.05, 0.95, 0.02, holzDunkelMat);
    block(-8.85, 0.565, -1.17, 4.25, 1.13, 0.86, 0, false);
    ware('quader', -10.45, 1.42, -1.25, 0.5, 0.58, 0.42, '#b8babf');
    block(-10.45, 1.42, -1.275, 0.5, 0.58, 0.47, 0, true);
    ware('quader', -10.45, 1.42, -1.04, 0.42, 0.3, 0.02, '#2a2a2e');
    for (const dx of [-0.1, 0.1]) ware('zylinder', -10.45 + dx, 1.2, -1.02, 0.025, 0.08, 0.025, '#2a2a2e');
    ware('zylinder', -8.2, 1.16, -1.2, 0.3, 0.04, 0.3, '#f4f1ea');
    ware('halbkugel', -8.2, 1.18, -1.2, 0.27, 0.32, 0.27, '#cfe2f2');
    block(-8.2, 1.34, -1.215, 0.56, 0.32, 0.59, 0, true);
    ware('zylinder', -8.2, 1.25, -1.2, 0.18, 0.12, 0.18, '#6b3a1e');
    for (let i = 0; i < 5; i++) {
      ware('zylinder', -9.6 + i * 0.16, 1.2, -1.42, 0.05, 0.12, 0.05, ['#c62828', '#f4efe4', '#2e6b3a'][i % 3]);
    }
    ware('zylinder', -7.2, 1.25, -1.25, 0.12, 0.24, 0.12, '#cfe2f2');
    for (let i = 0; i < 6; i++) ware('zylinder', -7.2 + (i % 3 - 1) * 0.05, 1.19 + Math.floor(i / 3) * 0.05, -1.25 + (i % 2 ? 0.03 : -0.03), 0.03, 0.01, 0.03, '#a0612f');
    for (const x of [-10.2, -9.3, -8.4, -7.5]) {
      ware('zylinder', x, 0.74, -0.25, 0.19, 0.06, 0.19, '#7a2c24');
      ware('zylinder', x, 0.37, -0.25, 0.03, 0.72, 0.03, '#2a2a2e');
      ware('zylinder', x, 0.02, -0.25, 0.16, 0.04, 0.16, '#2a2a2e');
      rolle(x, 0.39, -0.25, 0.2, 0.78, false);
    }
    for (const x of [-10.0, -8.6, -7.2]) {
      ware('faden', x, 2.75, -0.9, 0.01, 0.7, 0.01, '#2a2a2e');
      ware('kegel', x, 2.32, -0.9, 0.2, 0.18, 0.2, '#c62828');
      birne(x, 2.22, -0.9, 0xffd27a, 1.0);
    }
    licht(-8.6, 2.2, -0.6, 5.0, LAMPE, 0.8);
    schild(-8.2, 2.6, ZK + 0.115, 0, 2.0, 0.26, 5);
    deko(-8.2, 2.6, ZK + 0.105, 2.1, 0.32, 0.02, holzDunkelMat);
    bildPlatte(-10.35, 1.95, ZK + 0.115, 0, 0.8, 0.8, 512, 256, 256, 256);
    deko(-10.35, 1.95, ZK + 0.105, 0.86, 0.86, 0.02, holzDunkelMat);
  }
  const tisch = (x, z, stuehle) => {
    ware('zylinder', x, 0.74, z, 0.46, 0.05, 0.46, '#8a5a32');
    ware('zylinder', x, 0.37, z, 0.06, 0.72, 0.06, '#3a2214');
    ware('zylinder', x, 0.03, z, 0.28, 0.05, 0.28, '#3a2214');
    rolle(x, 0.385, z, 0.48, 0.77, false);
    ware('zylinder', x, 0.82, z, 0.05, 0.12, 0.05, '#f4efe4');
    birne(x, 0.92, z, 0xffc873, 0.8);
    for (const a of stuehle) {
      const cx = x + Math.cos(a) * 0.6, cz = z + Math.sin(a) * 0.6;
      const ry = -a + Math.PI / 2;
      ware('quader', cx, 0.45, cz, 0.42, 0.05, 0.42, '#7a4c2a', 0, ry);
      const T = platz(cx, cz, ry);
      const [bx, bz] = T(0, 0.2);
      ware('quader', bx, 0.72, bz, 0.42, 0.5, 0.05, '#7a4c2a', 0, ry);
      for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
        const [px, pz] = T(lx, lz);
        ware('quader', px, 0.22, pz, 0.04, 0.44, 0.04, '#4a2c18', 0, ry);
      }
      block(cx, 0.24, cz, 0.44, 0.48, 0.44, ry, false);
      block(bx, 0.5, bz, 0.44, 1.0, 0.08, ry, false);
    }
  };
  tisch(-9.7, 1.5, [0, Math.PI]);
  tisch(-7.0, 1.2, [0.3, Math.PI + 0.2]);
  tisch(-8.4, 3.4, [Math.PI, -0.1]);
  {
    deko(-7.95, 0.22, ZSI - 0.2, 3.0, 0.44, 0.5, holzMat);
    deko(-7.95, 0.49, ZSI - 0.22, 2.9, 0.1, 0.46, matFor('#a03a30', 0.9));
    block(-7.95, 0.27, ZSI - 0.2, 3.0, 0.54, 0.5, 0, false);
    for (let i = 0; i < 3; i++) ware('quader', -9.05 + i * 1.1, 0.72, ZSI - 0.12, 0.42, 0.36, 0.12, ['#2e6b3a', '#e8d9b8', '#c9a04a'][i], -0.2, 0, 0);
  }
  licht(-9.0, 2.6, 2.2, 6.0, LAMPE, 0.75);

  {
    deko(-9.4, 0.46, -8.4, 6.4, 0.92, 0.66, matFor('#e9e1cc', 0.8));
    deko(-9.4, 0.94, -8.4, 6.5, 0.05, 0.72, matFor('#d8d2c4', 0.5));
    for (let i = 0; i < 9; i++) {
      deko(-12.3 + i * 0.72, 0.5, -8.06, 0.66, 0.8, 0.02, matFor('#efe8d6', 0.8));
      ware('quader', -12.3 + i * 0.72 + 0.22, 0.78, -8.04, 0.12, 0.025, 0.02, '#8a8c92');
    }
    block(-9.45, 0.485, -8.42, 6.6, 0.97, 0.72, 0, false);
    stueck(-12.6, -6.2, 0.97, 1.62, ZNI, ZNI + 0.04, fliesenMat, 0.6, 0.5);
    ware('quader', -9.1, 0.97, -8.4, 0.9, 0.03, 0.55, '#1d1d22');
    for (const [dx, dz] of [[-0.22, -0.13], [0.22, -0.13], [-0.22, 0.13], [0.22, 0.13]]) ware('ring', -9.1 + dx, 0.995, -8.4 + dz, 0.09, 0.09, 0.09, '#3a3a40', Math.PI / 2, 0, 0);
    ware('zylinder', -9.32, 1.07, -8.53, 0.15, 0.17, 0.15, '#c62828');
    ware('zylinder', -8.88, 1.06, -8.27, 0.13, 0.13, 0.13, '#b8babf');
    deko(-9.1, 0.45, -8.06, 0.82, 0.55, 0.03, matFor('#1d1d22', 0.4));
    deko(-9.1, 0.45, -8.04, 0.6, 0.32, 0.02, new THREE.MeshBasicMaterial({ color: 0xff8a3a }));
    licht(-9.1, 0.5, -7.6, 2.4, KAMIN, 0.55);
    ware('quader', -9.1, 2.1, -8.45, 0.95, 0.4, 0.5, '#8a8c92');
    ware('kegel', -9.1, 1.85, -8.4, 0.62, 0.22, 0.42, '#8a8c92');
    block(-9.1, (0.97 + 2.3) / 2, -8.34, 1.24, 2.3 - 0.97, 0.72, 0, true);
    ware('quader', -11.0, 0.95, -8.4, 0.75, 0.04, 0.48, '#b8babf');
    ware('zylinder', -11.0, 1.12, -8.6, 0.025, 0.3, 0.025, '#b8babf');
    ware('zylinder', -11.0, 1.26, -8.5, 0.022, 0.2, 0.022, '#b8babf', Math.PI / 2, 0, 0);
    for (let i = 0; i < 5; i++) ware('zylinder', -7.6 + i * 0.14, 1.0, -8.25, 0.05, 0.02, 0.05, '#c98a4a');
    ware('quader', -7.0, 1.04, -8.35, 0.5, 0.08, 0.36, '#9a6236');
  }
  {
    deko(-12.4, 1.0, -2.9, 0.7, 2.0, 0.78, matFor('#f2f2f4', 0.4));
    ware('quader', -12.03, 1.35, -3.05, 0.02, 0.5, 0.04, '#b8babf');
    ware('quader', -12.03, 0.55, -3.05, 0.02, 0.4, 0.04, '#b8babf');
    for (const [y, f] of [[1.5, '#c62828'], [1.4, '#2f6fd6'], [1.62, '#f2c14e']]) ware('quader', -12.02, y, -2.75 + (y - 1.4) * 0.6, 0.01, 0.06, 0.06, f);
    block(-12.4, 1.0, -2.9, 0.75, 2.0, 0.8, 0, false);
    for (const y of [0.05, 0.75, 1.45, 2.05]) deko(-12.48, y, -7.45, 0.5, 0.05, 1.1, holzMat);
    deko(-12.48, 1.05, -8.02, 0.5, 2.1, 0.05, holzDunkelMat);
    deko(-12.48, 1.05, -6.88, 0.5, 2.1, 0.05, holzDunkelMat);
    block(-12.49, 1.05, -7.49, 0.55, 2.1, 1.22, 0, false);
    for (let i = 0; i < 3; i++) ware('kugel', -12.48, 0.32, -7.72 + i * 0.32, 0.17, 0.24, 0.15, '#e8dcc0');
    for (let i = 0; i < 5; i++) ware('zylinder', -12.48, 0.92, -7.75 + i * 0.18, 0.06, 0.18, 0.06, ['#c62828', '#f2c14e', '#2e6b3a', '#d98c3a', '#f4efe4'][i]);
    ware('quader', -12.48, 1.62, -7.4, 0.42, 0.3, 0.8, '#9a6236');
    for (let i = 0; i < 6; i++) ware('kugel', -12.48 + (i % 2 - 0.5) * 0.15, 1.82, -7.65 + Math.floor(i / 2) * 0.25, 0.06, 0.06, 0.06, i % 3 ? '#c62828' : '#7cb342');
  }
  {
    const ix = -8.7, iz = -4.7;
    deko(ix, 0.86, iz, 2.4, 0.08, 1.15, matFor('#c99c62', 0.8));
    for (const [dx, dz] of [[-1.1, -0.48], [1.1, -0.48], [-1.1, 0.48], [1.1, 0.48]]) ware('quader', ix + dx, 0.41, iz + dz, 0.09, 0.82, 0.09, '#6b4224');
    deko(ix, 0.2, iz, 2.2, 0.04, 0.95, holzMat);
    block(ix, 0.45, iz, 2.4, 0.9, 1.15, 0, false);
    ware('quader', ix - 0.3, 0.905, iz, 0.9, 0.006, 0.6, '#f4f1ea', 0, 0.2);
    ware('zylinder', ix - 0.25, 0.93, iz + 0.05, 0.035, 0.42, 0.035, '#c99c62', 0, 0.4, Math.PI / 2);
    ware('zylinder', ix - 0.6, 0.915, iz - 0.1, 0.22, 0.02, 0.16, '#e8d2a0');
    for (const [tx, tz] of [[0.35, -0.25], [0.75, 0.2]]) {
      ware('quader', ix + tx, 0.91, iz + tz, 0.5, 0.02, 0.36, '#3a3a40');
      for (let k = 0; k < 6; k++) ware('sternLodge', ix + tx - 0.16 + (k % 3) * 0.16, 0.93, iz + tz - 0.08 + Math.floor(k / 3) * 0.16, 0.06, 0.06, 0.02, k % 2 ? '#c98a4a' : '#f4efe4', -Math.PI / 2, 0, 0);
    }
    ware('halbkugel', ix + 0.9, 0.9, iz - 0.3, 0.2, 0.14, 0.2, '#f4f1ea', Math.PI, 0, 0);
    ware('zylinder', ix - 0.95, 0.98, iz - 0.25, 0.07, 0.2, 0.07, '#f4f1ea');
    for (const s of [-1, 1]) {
      ware('zylinder', ix + s * 0.7, 0.33, iz + 0.6, 0.18, 0.04, 0.18, '#7a4c2a');
      ware('zylinder', ix + s * 0.7, 0.16, iz + 0.6, 0.03, 0.32, 0.03, '#3a2214');
      rolle(ix + s * 0.7, 0.18, iz + 0.6, 0.19, 0.36, false);
    }
    lampe(ix, 2.55, iz, 0.95, 6.5);
  }

  {
    const farben = ['#c62828', '#2f6fd6', '#f2c14e', '#2e9e57', '#8a3ffc', '#f06a9a', '#1d1d22', '#f4efe4', '#ff7a1c'];
    let ski = 0;
    for (const [a, b] of [[5.4, 7.2], [9.6, 11.6]]) {
      deko((a + b) / 2, 1.62, -8.55, b - a, 0.07, 0.24, holzDunkelMat);
      deko((a + b) / 2, 0.08, -8.42, b - a, 0.1, 0.5, holzDunkelMat);
      for (let x = a + 0.25; x < b - 0.1; x += 0.34) {
        const f = farben[(ski++ * 5) % farben.length];
        for (const dx of [-0.045, 0.045]) ware('quader', x + dx, 0.9, -8.45 + Math.abs(dx), 0.07, 1.72, 0.02, f, -0.08, 0, 0);
      }
      block((a + b) / 2, 0.9, -8.5, b - a + 0.1, 1.8, 0.5, 0, false);
    }
    deko(12.48, 1.6, -7.9, 0.5, 0.06, 1.0, holzDunkelMat);
    for (let i = 0; i < 4; i++) {
      const z = -8.3 + i * 0.28;
      ware('quader', 12.52, 0.8, z, 0.03, 1.5, 0.26, farben[(i * 3 + 1) % farben.length], 0, 0, -0.08);
      ware('quader', 12.5, 0.8, z, 0.035, 0.2, 0.2, '#1d1d22', 0, 0, -0.08);
    }
    block(12.47, 0.8, -7.95, 0.56, 1.6, 1.6, 0, false);
    for (const y of [0.45, 1.05, 1.65]) deko(5.38, y, -6.9, 0.5, 0.05, 3.0, holzMat);
    for (let i = 0; i < 6; i++) {
      ware('halbkugel', 5.38, 1.11, -8.15 + i * 0.5, 0.15, 0.17, 0.15, farben[(i * 2) % farben.length]);
      ware('halbkugel', 5.38, 1.71, -8.15 + i * 0.5, 0.15, 0.17, 0.15, farben[(i * 2 + 3) % farben.length]);
      for (const dz of [-0.08, 0.08]) ware('quader', 5.38, 0.6, -8.15 + i * 0.5 + dz, 0.3, 0.26, 0.13, farben[(i + 2) % farben.length]);
    }
    block(5.36, 0.9, -7.06, 0.6, 1.8, 3.38, 0, false);
    deko(9.9, 0.52, -2.05, 3.4, 1.04, 0.8, holzMat);
    deko(9.9, 1.07, -2.07, 3.5, 0.06, 0.9, holzDunkelMat);
    block(9.9, 0.55, -2.07, 3.5, 1.1, 0.9, 0, false);
    schild(9.9, 2.45, ZK - 0.115, Math.PI, 2.4, 0.3, 4);
    deko(9.9, 2.45, ZK - 0.105, 2.5, 0.36, 0.02, holzDunkelMat);
    ware('quader', 10.9, 1.2, -2.1, 0.4, 0.22, 0.3, '#2a2a2e');
    for (let i = 0; i < 4; i++) ware('quader', 8.8 + i * 0.22, 1.14, -2.15, 0.18, 0.08, 0.06, farben[i + 2]);
    for (const z of [-6.6, -3.3]) {
      deko(8.6, 0.43, z, 3.2, 0.06, 0.4, holzMat);
      for (const dx of [-1.4, 1.4]) ware('quader', 8.6 + dx, 0.2, z, 0.08, 0.4, 0.34, '#4a2c18');
      block(8.6, 0.23, z, 3.2, 0.46, 0.4, 0, false);
    }
    for (const [x, f] of [[7.6, '#c62828'], [8.2, '#2f6fd6'], [9.4, '#1d1d22']]) {
      ware('quader', x, 0.52, -6.6, 0.12, 0.16, 0.3, f);
      ware('quader', x + 0.14, 0.52, -6.6, 0.12, 0.16, 0.3, f);
    }
    lampe(8.8, 2.6, -5.2, 0.95, 6.5);
  }
  {
    deko(9.3, 1.62, ZK + 0.13, 2.8, 0.08, 0.06, holzDunkelMat);
    ['#2e6b3a', '#f2c14e', '#c62828', '#2f6fd6', '#8a3ffc', '#f4efe4'].forEach((f, i) => {
      ware('quader', 8.15 + i * 0.46, 1.2, ZK + 0.28, 0.24, 0.78, 0.24, f, 0, 0, (i % 2 ? 0.05 : -0.05));
      ware('kugel', 8.15 + i * 0.46, 1.6, ZK + 0.24, 0.09, 0.06, 0.09, f);
    });
    block(9.3, 1.15, ZK + 0.3, 2.9, 1.1, 0.44, 0, false);
    deko(9.3, 0.42, ZK + 0.33, 2.8, 0.06, 0.42, holzMat);
    for (const dx of [-1.3, 1.3]) ware('quader', 9.3 + dx, 0.2, ZK + 0.33, 0.07, 0.4, 0.38, '#4a2c18');
    block(9.3, 0.22, ZK + 0.3, 2.8, 0.44, 0.5, 0, false);
    deko(5.95, 0.25, ZSI - 0.22, 1.4, 0.5, 0.44, holzMat);
    block(5.95, 0.25, ZSI - 0.2, 1.4, 0.5, 0.5, 0, false);
    for (const [dx, f] of [[-0.45, '#4a2c18'], [-0.3, '#4a2c18'], [0.05, '#2f6fd6'], [0.2, '#2f6fd6'], [0.42, '#c62828']]) ware('quader', 5.95 + dx, 0.6, ZSI - 0.22, 0.12, 0.2, 0.3, f);
    lampe(8.6, 2.6, 1.6, 0.85, 6.0);
  }

  const etagenbett = (x, z, ry) => {
    const T = platz(x, z, ry);
    const y0 = OG;
    for (const [lx, lz] of [[-0.98, -0.42], [0.98, -0.42], [-0.98, 0.42], [0.98, 0.42]]) {
      const [px, pz] = T(lx, lz);
      ware('quader', px, y0 + 0.98, pz, 0.08, 1.96, 0.08, '#6b4224', 0, ry);
    }
    for (const hy of [0.32, 1.42]) {
      const [cx, cz] = T(0, 0);
      ware('quader', cx, y0 + hy, cz, 2.0, 0.08, 0.86, '#7a4c2a', 0, ry);
      ware('quader', cx, y0 + hy + 0.1, cz, 1.9, 0.12, 0.8, '#f2e6cc', 0, ry);
      const [qx, qz] = T(0.22, 0);
      const q = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.84), quiltMat);
      q.position.set(qx, y0 + hy + 0.18, qz);
      q.rotation.y = ry;
      K.group.add(q);
      const [kx, kz] = T(-0.72, 0);
      ware('quader', kx, y0 + hy + 0.22, kz, 0.38, 0.12, 0.6, '#f4f1ea', 0, ry);
    }
    const [rx, rz] = T(0.2, 0.42);
    ware('quader', rx, y0 + 1.68, rz, 1.4, 0.06, 0.05, '#6b4224', 0, ry);
    for (let k = 0; k < 4; k++) {
      const [lx, lz] = T(1.03, 0);
      ware('quader', lx, y0 + 0.5 + k * 0.32, lz, 0.04, 0.04, 0.7, '#6b4224', 0, ry);
    }
    const [bx, bz] = T(0, 0);
    block(bx, y0 + 0.79, bz, 2.04, 1.58, 0.9, ry, false);
    for (const [lx, lz] of [[-0.98, -0.42], [0.98, -0.42], [-0.98, 0.42], [0.98, 0.42]]) {
      const [px, pz] = T(lx, lz);
      block(px, y0 + 0.98, pz, 0.09, 1.96, 0.09, ry, false);
    }
  };
  etagenbett(-11.7, -8.28, 0);
  etagenbett(-8.9, -8.28, 0);
  etagenbett(-12.28, -5.6, Math.PI / 2);
  {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6), teppichMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(-8.6, OG + 0.026, -4.6);
    m.userData.boden = true;
    m.userData.einzeln = true;
    K.group.add(m);
    deko(-5.68, OG + 0.45, -8.42, 1.2, 0.9, 0.58, holzMat);
    for (const y of [0.2, 0.5, 0.78]) ware('quader', -5.68, OG + y, -8.12, 1.1, 0.02, 0.02, '#4a2c18');
    block(-5.68, OG + 0.45, -8.43, 1.2, 0.9, 0.6, 0, false);
    stehlampe(-6.7, -7.4, OG);
    const baum = baueTannenbaum({ hoehe: 1.7, topf: true, grob: true, leucht: 1.6, lichtAnzahl: 22, sternLeucht: 1.1, kugelFarben: [0xd62b2b, 0xf2b632, 0x2f6fd6] });
    const fb = flach(baum, -6.0, OG, 1.7, 0.2);
    fb.liste.forEach((p, i) => glanzPunkt(p.x, p.y, p.z, fb.farben[i]));
    rolle(-6.0, OG + 0.6, 1.7, 0.55, 1.2, true);
    geschenk(-6.5, OG, 2.2, 0.3, 0.22, 0.3, 0.3, '#c62828', '#f2c14e', true);
    stoppZone(-5.6, 1.7, 0, -1.0, 0.6, -0.8, 0.8, OG + 0.9, 30);
    const g = new THREE.Group();
    const sm = matFor('#7a4c2a', 0.8);
    const sitz = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), sm);
    sitz.position.y = 0.45;
    g.add(sitz);
    const lehne = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.05), sm);
    lehne.position.set(0, 0.8, -0.24);
    lehne.rotation.x = -0.15;
    g.add(lehne);
    for (const s of [-1, 1]) {
      const kufe = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.025, 4, 12, 1.2), sm);
      kufe.rotation.set(0, Math.PI / 2, -Math.PI / 2 - 0.6);
      kufe.position.set(s * 0.22, 0.62, 0.0);
      g.add(kufe);
      for (const z of [-0.18, 0.18]) {
        const bein = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), sm);
        bein.position.set(s * 0.22, 0.24, z);
        g.add(bein);
      }
    }
    const decke2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.4), quiltMat);
    decke2.position.set(0, 0.5, 0.02);
    g.add(decke2);
    flach(g, -7.6, OG, 3.6, Math.PI + 0.3);
    block(-7.6, OG + 0.6, 3.6, 0.6, 1.2, 0.7, Math.PI + 0.3, false);
    lampe(-8.8, 5.75, -4.4, 0.75, 6.5);
    lampe(-8.8, 5.75, 1.8, 0.65, 5.5);
    schild(-4.88, OG + 2.48, -6.8, Math.PI / 2, 1.2, 0.15, 7);
    for (let i = 0; i < 18; i++) birne(-12.6 + i * 0.42, DE - 0.35 - Math.sin(i * 0.9) * 0.08, ZNI + 0.05, [0xffd27a, 0xff8a5a, 0x9fd0ff, 0x8fe39a][i % 4], 0.8);
  }
  {
    deko(-3.4, OG + 0.24, -8.45, 2.4, 0.48, 0.5, holzMat);
    deko(-3.4, OG + 0.5, -8.47, 2.3, 0.08, 0.46, matFor('#a03a30', 0.9));
    block(-3.4, OG + 0.27, -8.45, 2.4, 0.54, 0.55, 0, false);
    lampe(0, 5.8, -6.9, 0.5, 4.5);
    deko(-2.6, OG + 0.24, ZSI - 0.25, 2.6, 0.48, 0.5, holzMat);
    deko(-2.6, OG + 0.5, ZSI - 0.27, 2.5, 0.08, 0.46, matFor('#2e6b3a', 0.9));
    block(-2.6, OG + 0.27, ZSI - 0.25, 2.6, 0.54, 0.55, 0, false);
    for (const x of [4.3]) {
      ware('zylinder', x, OG + 0.2, 3.95, 0.22, 0.4, 0.22, '#8a5a30');
      ware('kegel', x, OG + 0.95, 3.95, 0.36, 1.1, 0.36, '#2d6b3a');
      rolle(x, OG + 0.6, 3.95, 0.38, 1.2, true);
    }
    lampe(0, 5.8, 3.6, 0.5, 4.5);
  }
  {
    const px = 8.3, pz = -6.0;
    deko(px, OG + 0.73, pz, 2.74, 0.05, 1.52, matFor('#1f6b4a', 0.6));
    ware('quader', px, OG + 0.757, pz, 2.74, 0.004, 0.03, '#f4f4f4');
    ware('quader', px, OG + 0.757, pz, 0.03, 0.004, 1.52, '#f4f4f4');
    ware('quader', px, OG + 0.83, pz, 0.02, 0.15, 1.6, '#f4f4f4');
    for (const [dx, dz] of [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]]) ware('quader', px + dx, OG + 0.36, pz + dz, 0.07, 0.72, 0.07, '#2a2a2e');
    block(px, OG + 0.38, pz, 2.74, 0.76, 1.52, 0, false);
    for (const [dx, f] of [[-0.9, '#c62828'], [0.95, '#1d1d22']]) {
      ware('zylinder', px + dx, OG + 0.77, pz + 0.3, 0.08, 0.015, 0.08, f);
      ware('quader', px + dx + 0.1, OG + 0.77, pz + 0.3, 0.12, 0.015, 0.03, '#a0703e');
    }
    ware('kugel', px + 0.4, OG + 0.78, pz - 0.2, 0.02, 0.02, 0.02, '#ff8a2a');
    for (const [x, z, f] of [[6.1, 0.6, '#c62828'], [7.0, 1.7, '#2f6fd6'], [6.0, 1.9, '#f2c14e']]) {
      ware('kugel', x, OG + 0.24, z, 0.42, 0.26, 0.42, f);
      rolle(x, OG + 0.22, z, 0.42, 0.44, false);
    }
    stehlampe(12.3, -3.2, OG);
    ware('zylinder', 12.1, OG + 0.6, -6.6, 0.02, 1.2, 0.02, '#2a2a2e', 0.2, 0, 0);
    ware('zylinder', 12.1, OG + 0.6, -6.6, 0.02, 1.2, 0.02, '#2a2a2e', -0.2, 0, 0.2);
    ware('zylinder', 12.1, OG + 0.6, -6.6, 0.02, 1.2, 0.02, '#2a2a2e', 0, 0, -0.2);
    ware('zylinder', 12.2, OG + 1.25, -6.6, 0.07, 0.9, 0.07, '#c9a04a', 0, 0, -1.1);
    rolle(12.1, OG + 0.65, -6.6, 0.25, 1.3, false);
    for (const [x, z, h, f] of [[6.2, -8.1, 0.5, '#c9a04a'], [6.75, -8.15, 0.4, '#b88a52'], [6.4, -7.6, 0.45, '#c9a04a'], [6.3, -8.1, 0.36, '#d6ad6a']]) {
      ware('quader', x, OG + (z === -8.1 && h === 0.36 ? 0.5 + h / 2 : h / 2), z, 0.55, h, 0.45, f, 0, (x * 7) % 0.3);
    }
    block(6.45, OG + 0.43, -8.1, 1.2, 0.86, 1.25, 0, false);
    lampe(8.3, 5.8, -5.6, 0.85, 6.5);
    lampe(8.0, 5.8, 1.2, 0.65, 5.5);
    licht(11.8, 5.3, 2.0, 4.0, LAMPE, 0.45);
  }

  {
    const dm = flaeche((TX0 + TX1) / 2, TY / 2, (ZSA + TZ1) / 2, TX1 - TX0, TY, TZ1 - ZSA, terrasseMat, 0.7);
    weltUV(dm, 1.6);
    dm.userData.boden = true;
    block((TX0 + TX1) / 2, TY / 2, (ZSA + TZ1) / 2, TX1 - TX0, TY, TZ1 - ZSA, 0, false).userData.ohneSchatten = true;
    deko((TX0 + TX1) / 2, TY / 2, TZ1 + 0.03, TX1 - TX0 + 0.06, TY + 0.02, 0.06, holzDunkelMat);
    gelaender(TX0, -5.6, TZ1 - 0.13, TZ1, TY, 1.0);
    gelaender(-3.8, TX1, TZ1 - 0.13, TZ1, TY, 1.0);
    deko(TX1 + 0.2, 0.075, (ZSA + TZ1) / 2, 0.4, 0.15, TZ1 - ZSA, holzMat);
    block(TX1 + 0.2, 0.075, (ZSA + TZ1) / 2, 0.4, 0.15, TZ1 - ZSA, 0, false).userData.ohneSchatten = true;
    deko(0, 0.08, (ZSI + ZSA) / 2, 2.0, 0.16, ZSA - ZSI + 0.04, holzDunkelMat);
    block(0, 0.08, (ZSI + ZSA) / 2, 2.0, 0.16, ZSA - ZSI + 0.04, 0, false).userData.ohneSchatten = true;
    gelaender(TX0, TX0 + 0.13, ZSA, TZ1, TY, 1.0);
    deko(-4.7, 0.075, TZ1 + 0.2, 1.8, 0.15, 0.4, holzMat);
    block(-4.7, 0.075, TZ1 + 0.2, 1.8, 0.15, 0.4, 0, false).userData.ohneSchatten = true;
    const schirm = (x, z, farbe) => {
      ware('zylinder', x, TY + 0.73, z, 0.42, 0.04, 0.42, '#5d3a1e');
      ware('zylinder', x, TY + 0.37, z, 0.05, 0.7, 0.05, '#2a2a2e');
      ware('zylinder', x, TY + 1.3, z, 0.035, 2.0, 0.035, '#d8d2c4');
      rolle(x, TY + 1.6, z, 0.06, 1.6, false);
      ware('kegel', x, TY + 2.38, z, 1.35, 0.42, 1.35, farbe);
      rolle(x, TY + 0.385, z, 0.44, 0.77, false);
      const k = rolle(x, TY + 2.45, z, 1.3, 0.5, false);
      k.userData.ohneSchatten = true;
    };
    schirm(-10.3, 7.4, '#c62828');
    schirm(-7.2, 7.6, '#c62828');
    schirm(-2.6, 8.2, '#c62828');
    schirm(1.0, 8.3, '#c62828');
    for (const x of [-11.8, 2.0]) {
      ware('zylinder', x, TY + 0.06, 5.75, 0.24, 0.12, 0.24, '#2a2a2e');
      ware('zylinder', x, TY + 1.0, 5.75, 0.04, 1.9, 0.04, '#3a3a40');
      ware('kegel', x, TY + 2.05, 5.75, 0.42, 0.2, 0.42, '#3a3a40', Math.PI, 0, 0);
      birne(x, TY + 1.85, 5.75, 0xff7a2a, 1.6);
      licht(x, TY + 1.7, 6.1, 4.0, KAMIN, 0.65);
      rolle(x, TY + 1.0, 5.75, 0.25, 2.0, true);
    }
  }
  {
    const BX = 4.0, BZ = 6.5;
    const bm = flaeche(0, OG - 0.125, (ZSA + BZ) / 2, 2 * BX, 0.25, BZ - ZSA, terrasseMat, 0.7);
    weltUV(bm, 1.6);
    bm.userData.boden = true;
    block(0, OG - 0.125, (ZSA - 0.02 + BZ) / 2, 2 * BX, 0.25, BZ - ZSA + 0.02, 0, false).userData.ohneSchatten = true;
    deko(0, OG - 0.2, BZ + 0.03, 2 * BX + 0.06, 0.3, 0.06, holzDunkelMat);
    gelaender(-BX, BX, BZ - 0.13, BZ, OG);
    gelaender(-BX, -BX + 0.13, ZSA, BZ - 0.13, OG);
    gelaender(BX - 0.13, BX, ZSA, BZ - 0.13, OG);
    deko(0, OG + 1.03, BZ - 0.065, 2 * BX, 0.06, 0.16, schneeFlach);
    for (const x of [-3.85, -1.3, 1.3, 3.85]) {
      const y0 = x < TX1 ? TY : 0;
      ware('quader', x, (y0 + OG - 0.25) / 2, BZ - 0.15, 0.2, OG - 0.25 - y0, 0.2, '#4a2c18');
      block(x, (y0 + OG - 0.25) / 2, BZ - 0.15, 0.22, OG - 0.25 - y0, 0.22, 0, false);
    }
    for (let x = -BX + 0.3; x < BX; x += 0.45) birne(x, OG + 1.12, BZ - 0.05, [0xffd27a, 0xff8a5a, 0x9fd0ff, 0x8fe39a][Math.round(x * 7) & 3], 0.9);
    for (const x of [-BX + 0.07, BX - 0.07]) {
      ware('quader', x, OG + 1.2, BZ - 0.07, 0.18, 0.26, 0.18, '#2a2a2e');
      birne(x, OG + 1.2, BZ - 0.07, 0xffc873, 1.2);
      block(x, OG + 1.2, BZ - 0.07, 0.2, 0.3, 0.2, 0, true);
    }
    licht(0, OG + 1.4, BZ - 0.5, 4.5, WARM, 0.55);
    for (const x of [-1.45, 1.45]) {
      deko(x, 2.3, ZSA + 0.1, 0.18, 0.3, 0.12, eisenMat);
      deko(x, 2.15, ZSA + 0.13, 0.13, 0.2, 0.1, lampenGlas);
      glanzPunkt(x, 2.15, ZSA + 0.2, 0xffc873);
    }
    licht(0, 2.6, ZSA + 1.2, 4.6, WARM, 0.85);
    const GX = 4.6, GH = 2.6;
    const form = new THREE.Shape();
    form.moveTo(-GX, DE);
    form.lineTo(GX, DE);
    form.lineTo(0, DE + GH);
    form.closePath();
    const gg = new THREE.ExtrudeGeometry(form, { depth: 0.3, bevelEnabled: false });
    gg.translate(0, 0, ZSI);
    const giebel = new THREE.Mesh(gg, balkenMat);
    K.group.add(giebel);
    weltUV(giebel, 1.2);
    const GZ0 = -1.2, GZ1 = ZSA + 1.0;
    const gl = Math.hypot(GX + 0.5, GH + 0.25);
    const gn = Math.atan2(GH + 0.25, GX + 0.5);
    for (const sx of [-1, 1]) {
      const holz = new THREE.Mesh(new THREE.BoxGeometry(gl, 0.24, GZ1 - GZ0), holzDunkelMat);
      holz.position.set(sx * (GX + 0.5) / 2, DE + (GH + 0.25) / 2, (GZ0 + GZ1) / 2);
      holz.rotation.z = -sx * gn;
      K.group.add(holz);
      const sn = new THREE.Mesh(new THREE.BoxGeometry(gl - 0.1, 0.18, GZ1 - GZ0 - 0.1), schneeFlach);
      sn.position.set(sx * (GX + 0.5) / 2 - sx * 0.07, DE + (GH + 0.25) / 2 + 0.19, (GZ0 + GZ1) / 2);
      sn.rotation.z = -sx * gn;
      K.group.add(sn);
      for (let t = 0.04; t < 1; t += 0.075) birne(sx * (GX + 0.4) * (1 - t), DE + 0.05 + (GH + 0.15) * t, GZ1 - 0.06, [0xffd27a, 0xff8a5a, 0x9fd0ff, 0xffe9a8, 0x8fe39a][Math.round(t * 40) % 5], 0.9);
    }
    deko(0, DE + GH + 0.42, (GZ0 + GZ1) / 2, 0.5, 0.2, GZ1 - GZ0, schneeFlach);
    deko(0, DE + 0.55, ZSA + 0.06, 3.8, 0.58, 0.05, holzDunkelMat);
    schild(0, DE + 0.55, ZSA + 0.1, 0, 3.6, 0.45, 0);
    const krz = baueKranz({ radius: 0.5, grob: true });
    flach(krz, 0, DE + 1.6, ZSA + 0.08, 0);
    licht(0, DE + 1.2, ZSA + 1.5, 4.0, WARM, 0.45);
  }
  const skiStaender = (x0, x1) => {
    const farben = ['#c62828', '#2f6fd6', '#f2c14e', '#2e9e57', '#8a3ffc', '#f06a9a', '#1d1d22', '#ff7a1c'];
    const mx = (x0 + x1) / 2;
    deko(mx, 1.25, ZSA + 0.19, x1 - x0, 0.08, 0.1, holzDunkelMat);
    deko(mx, 0.15, ZSA + 0.5, x1 - x0, 0.12, 0.2, holzDunkelMat);
    for (const x of [x0 + 0.05, x1 - 0.05]) deko(x, 0.65, ZSA + 0.3, 0.1, 1.3, 0.5, holzDunkelMat);
    const n = Math.floor((x1 - x0 - 0.2) / 0.26);
    for (let i = 0; i < n; i++) {
      const x = x0 + 0.2 + i * 0.26;
      const f = farben[(i * 3 + Math.round(x0)) % farben.length];
      if (i % 4 === 3) {
        ware('quader', x, 0.85, ZSA + 0.3, 0.26, 1.55, 0.03, f, -0.18, 0, 0);
        continue;
      }
      for (const dx of [-0.04, 0.04]) ware('quader', x + dx, 0.95, ZSA + 0.3, 0.07, 1.75, 0.02, f, -0.2, 0, 0);
    }
    block(mx, 0.75, ZSA + 0.28, x1 - x0, 1.5, 0.65, 0, false);
  };
  skiStaender(9.0, 12.4);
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
    const glut = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), new THREE.MeshBasicMaterial({ color: 0xff5a10 }));
    glut.rotation.x = -Math.PI / 2;
    glut.position.set(cx, 0.12, cz);
    K.group.add(glut);
    const flammen = [];
    const fc = new THREE.Color();
    for (const [r, h, farbe, dx, dz] of [[0.34, 0.95, 0xff5a12, 0, 0], [0.26, 0.75, 0xff8a24, 0.12, -0.08], [0.24, 0.7, 0xff7a1c, -0.14, 0.1], [0.2, 0.62, 0xff9a30, 0.05, 0.16], [0.16, 0.6, 0xffd060, 0.02, 0.02], [0.1, 0.42, 0xfff0b0, 0, 0]]) {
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
    const fm = new THREE.Mesh(mergeGeometries(flammen, false), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    fm.position.set(cx, 0.1, cz);
    fm.userData.nichtBacken = true;
    K.group.add(fm);
    FEUER.push(fm);
    glanzPunkt(cx, 0.35, cz, 0xff8a2a);
    glanzPunkt(cx, 0.6, cz, 0xffa040);
    licht(cx, 0.8, cz, 8.2, KAMIN, 1.7);
    rolle(cx, 0.5, cz, 1.02, 1.0, true);
  };
  feuerstelle(-6.0, 13.3);
  {
    const sx = -11.0, sz = 12.8;
    ware('zylinder', sx, 1.35, sz, 0.08, 2.7, 0.08, '#5d3a1e');
    rolle(sx, 1.35, sz, 0.1, 2.7, false);
    for (const [y, ry, i, schnee] of [[2.25, -0.2, 1, true], [1.85, 0.5, 2, true], [1.45, Math.PI - 0.1, 3, true]]) {
      const T = platz(sx, sz, ry);
      const [px, pz] = T(0.55, 0.05);
      deko(px, y, pz, 1.05, 0.28, 0.06, holzDunkelMat, ry);
      const [qx, qz] = T(0.55, 0.085);
      schild(qx, y, qz, ry, 0.98, 0.22, i);
      const [rx, rz] = T(0.55, -0.085);
      schild(rx, y, rz, ry + Math.PI, 0.98, 0.22, i);
      if (schnee) deko(px, y + 0.16, pz, 1.0, 0.05, 0.08, schneeFlach, ry);
    }
    ware('quader', sx, 2.78, sz, 0.2, 0.26, 0.2, '#2a2a2e');
    birne(sx, 2.74, sz, 0xffc873, 1.3);
    licht(sx, 2.6, sz + 0.4, 4.5, WARM, 0.7);
  }
  {
    const bx = 5.4, bz = 14.8;
    for (const dx of [-1.25, 1.25]) {
      ware('zylinder', bx + dx, 1.3, bz, 0.08, 2.6, 0.08, '#4a2c18');
      ware('quader', bx + dx, 0.03, bz, 0.3, 0.06, 0.3, '#3a2214');
    }
    deko(bx, 1.55, bz, 2.6, 1.45, 0.08, holzDunkelMat);
    bildPlatte(bx, 1.55, bz - 0.045, Math.PI, 2.36, 1.2, 0, 256, 512, 256);
    deko(bx, 2.42, bz - 0.15, 2.9, 0.08, 0.6, holzDunkelMat, 0);
    deko(bx, 2.5, bz - 0.15, 2.8, 0.08, 0.56, schneeFlach, 0);
    block(bx, 1.3, bz, 2.7, 2.6, 0.22, 0, false);
    for (const dx of [-1.25, 1.25]) {
      ware('quader', bx + dx, 2.3, bz - 0.12, 0.14, 0.2, 0.14, '#2a2a2e');
      birne(bx + dx, 2.24, bz - 0.12, 0xffc873, 1.1);
    }
    licht(bx, 2.2, bz - 1.0, 4.5, WARM, 0.75);
    for (const z of [12.9]) {
      deko(bx, 0.42, z, 2.2, 0.08, 0.42, holzMat);
      for (const dx of [-0.9, 0.9]) ware('quader', bx + dx, 0.2, z, 0.08, 0.4, 0.36, '#4a2c18');
      deko(bx, 0.48, z, 2.1, 0.05, 0.36, schneeFlach);
      block(bx, 0.24, z, 2.2, 0.48, 0.42, 0, false);
    }
  }

  {
    const LX0 = 14.0, LX1 = 18.4, LZ0 = 0.5, LZ1 = 9.5, LY = 0.4;
    const bm = flaeche((LX0 + LX1) / 2, LY / 2, (LZ0 + LZ1) / 2, LX1 - LX0, LY, LZ1 - LZ0, matFor('#7d8088', 0.9), 0.8);
    weltUV(bm, 2);
    bm.userData.boden = true;
    block((LX0 + LX1) / 2, LY / 2, (LZ0 + LZ1) / 2, LX1 - LX0, LY, LZ1 - LZ0, 0, false).userData.ohneSchatten = true;
    deko(LX0 - 0.2, 0.1, (LZ0 + LZ1) / 2, 0.4, 0.2, 2.0, matFor('#7d8088', 0.9));
    block(LX0 - 0.2, 0.1, (LZ0 + LZ1) / 2, 0.4, 0.2, 2.0, 0, false).userData.ohneSchatten = true;
    for (const [x, z] of [[LX0 + 0.3, LZ0 + 0.3], [LX1 - 0.3, LZ0 + 0.3], [LX0 + 0.3, LZ1 - 0.3], [LX1 - 0.3, LZ1 - 0.3]]) {
      ware('quader', x, LY + 2.1, z, 0.3, 4.2, 0.3, '#2c2f36');
      block(x, LY + 2.1, z, 0.32, 4.2, 0.32, 0, true);
    }
    gelaender(LX1 - 0.14, LX1, LZ0, LZ1, LY, 1.0, true);
    const sperre = block((LX1 - 0.15 + PX1) / 2, 1.6, (LZ0 + LZ1) / 2, PX1 - LX1 + 0.15, 3.2, LZ1 - LZ0, 0, true);
    sperre.userData.keinVersteck = true;
    deko((LX0 + LX1) / 2, LY + 4.35, (LZ0 + LZ1) / 2, LX1 - LX0 + 0.6, 0.3, LZ1 - LZ0 + 0.6, matFor('#2c2f36', 0.8));
    deko((LX0 + LX1) / 2, LY + 4.22, (LZ0 + LZ1) / 2, LX1 - LX0 + 0.66, 0.24, LZ1 - LZ0 + 0.66, rotMat);
    deko((LX0 + LX1) / 2, LY + 4.58, (LZ0 + LZ1) / 2, LX1 - LX0 + 0.5, 0.16, LZ1 - LZ0 + 0.5, schneeFlach);
    block((LX0 + LX1) / 2, LY + 4.43, (LZ0 + LZ1) / 2, LX1 - LX0 + 0.6, 0.46, LZ1 - LZ0 + 0.6, 0, false);
    const dachSperre = block((LX0 + LX1) / 2, LY + 6.0, (LZ0 + LZ1) / 2, LX1 - LX0 + 0.6, 3.0, LZ1 - LZ0 + 0.6, 0, true);
    dachSperre.userData.keinVersteck = true;
    schild(LX0 - 0.35, LY + 4.22, (LZ0 + LZ1) / 2, -Math.PI / 2, 2.4, 0.3, 1);
    const rad = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.1, 6, 28), matFor('#d4a93c', 0.4, { metalness: 0.3 }));
    rad.rotation.x = Math.PI / 2;
    rad.position.set(16.4, LY + 3.4, 5.0);
    K.group.add(rad);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.1), eisenMat);
      sp.rotation.y = (i / 6) * Math.PI;
      sp.position.set(16.4, LY + 3.4, 5.0);
      K.group.add(sp);
    }
    ware('zylinder', 16.4, LY + 3.85, 5.0, 0.5, 0.8, 0.5, '#2c2f36');
    ware('quader', 16.4, LY + 3.9, 5.0, 1.4, 0.5, 1.0, '#c62828');
    const seil = (x0, y0, z0, x1, y1, z1) => {
      const d = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, d, 4, 1, true), eisenMat);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0).normalize());
      m.userData.keinProbe = true;
      K.group.add(m);
    };
    const ende = [62, 30];
    for (const dz of [-1.7, 1.7]) seil(16.4, LY + 3.4, 5.0 + dz, ende[0], ende[1], 5.0 + dz);
    const steigung = (ende[1] - LY - 3.4) / (ende[0] - 16.4);
    for (const px of [26, 38, 50]) {
      const py = LY + 3.4 + (px - 16.4) * steigung;
      const gy = (px - 19) * 0.5;
      ware('quader', px, (gy + py) / 2, 5.0, 0.6, py - gy + 0.6, 0.6, '#5b616c');
      ware('quader', px, py + 0.35, 5.0, 0.3, 0.3, 4.2, '#5b616c');
    }
    const kabine = (x, y, z, farbe, offen) => {
      const g = new THREE.Group();
      const km = matFor(farbe, 0.6);
      const dm2 = matFor('#2c2f36', 0.6);
      const teil = (sx, sy, sz, lx, ly, lz, mat) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
        m.position.set(lx, ly, lz);
        g.add(m);
      };
      teil(1.5, 0.12, 1.3, 0, 0.06, 0, km);
      teil(1.56, 0.16, 1.36, 0, 2.02, 0, km);
      teil(1.5, 0.75, 0.08, 0, 0.45, -0.61, km);
      for (const s of [-1, 1]) {
        teil(0.08, 0.75, 1.3, s * 0.71, 0.45, 0, km);
        teil(0.08, 1.2, 0.08, s * 0.71, 1.42, -0.61, dm2);
        teil(0.08, 1.2, 0.08, s * 0.71, 1.42, 0.61, dm2);
      }
      if (!offen) teil(1.5, 0.75, 0.08, 0, 0.45, 0.61, km);
      teil(0.12, 0.6, 0.12, 0, 2.4, 0, dm2);
      teil(0.5, 0.12, 0.12, 0, 2.72, 0, dm2);
      flach(g, x, y, z, 0);
      if (offen) {
        block(x, y + 2.45, z, 0.14, 0.7, 0.14, 0, true);
        block(x, y + 0.45, z - 0.61, 1.5, 0.9, 0.1, 0, false);
        for (const s of [-1, 1]) block(x + s * 0.71, y + 1.0, z, 0.1, 2.0, 1.3, 0, false);
        block(x, y + 2.02, z, 1.56, 0.16, 1.36, 0, false);
      }
    };
    kabine(15.2, LY, 7.9, '#c62828', true);
    for (let i = 0; i < 6; i++) {
      const t = 0.18 + i * 0.14;
      const x = 16.4 + (ende[0] - 16.4) * t, y = LY + 3.4 + (ende[1] - LY - 3.4) * t - 2.75;
      kabine(x, y, 5.0 + (i % 2 ? 1.7 : -1.7), ['#c62828', '#f2c14e', '#2f6fd6'][i % 3], false);
    }
    deko(17.6, LY + 1.2, 1.5, 1.4, 2.4, 1.6, matFor('#3a2a22', 0.9));
    deko(17.6, LY + 2.5, 1.5, 1.6, 0.2, 1.8, schneeFlach);
    deko(16.88, LY + 1.5, 1.5, 0.04, 0.8, 1.1, lampenGlas);
    block(17.6, LY + 1.25, 1.5, 1.42, 2.5, 1.62, 0, false);
    licht(16.4, LY + 3.0, 5.0, 8.0, KALT, 0.75);
    licht(16.4, LY + 1.4, 1.6, 3.0, WARM, 0.6);
  }
  {
    const sm = baueSchneemann({ groesse: 1.6, grob: true });
    flach(sm, 10.8, 0, 15.2, -2.6);
    rolle(10.8, 0.75, 15.2, 0.5, 1.5, false);
  }
  const laterne = (x, z) => {
    ware('zylinder', x, 1.2, z, 0.06, 2.4, 0.06, '#2a2a2e');
    ware('zylinder', x, 0.05, z, 0.16, 0.1, 0.16, '#2a2a2e');
    ware('quader', x, 2.5, z, 0.24, 0.32, 0.24, '#2a2a2e');
    ware('kegel', x, 2.74, z, 0.2, 0.16, 0.2, '#2a2a2e');
    ware('kegel', x, 2.8, z, 0.17, 0.08, 0.17, '#f2f5fa');
    birne(x, 2.5, z, 0xffc873, 1.6);
    licht(x, 2.2, z, 5.5, WARM, 0.85);
    rolle(x, 1.2, z, 0.1, 2.4, false);
  };
  for (const [x, z] of [[-1.8, 11.3], [3.0, 10.8], [12.4, 11.0], [-15.2, 10.6], [-15.2, -2.2], [14.4, -4.0], [14.2, 12.8]]) laterne(x, z);
  {
    const g = new THREE.Group();
    const rm = matFor('#c62828', 0.5);
    const sm = matFor('#1d1d22', 0.6);
    const teil = (geo, mat, x, y, z, rx) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      g.add(m);
    };
    teil(new THREE.BoxGeometry(0.9, 0.5, 2.0), rm, 0, 0.55, 0);
    teil(new THREE.BoxGeometry(0.7, 0.18, 0.9), sm, 0, 0.88, -0.25);
    teil(new THREE.BoxGeometry(0.8, 0.35, 0.5), rm, 0, 0.75, 0.75, -0.4);
    teil(new THREE.BoxGeometry(0.85, 0.05, 0.3), matFor('#9fc4e8', 0.2), 0, 1.0, 0.62, -0.7);
    teil(new THREE.BoxGeometry(0.8, 0.04, 0.04), sm, 0, 0.98, 0.42);
    for (const s of [-1, 1]) {
      teil(new THREE.BoxGeometry(0.12, 0.06, 1.0), sm, s * 0.4, 0.12, 0.95);
      teil(new THREE.BoxGeometry(0.06, 0.3, 0.06), sm, s * 0.4, 0.27, 0.85);
    }
    teil(new THREE.BoxGeometry(0.75, 0.3, 1.3), sm, 0, 0.22, -0.4);
    flach(g, 16.2, 0, -6.4, 0.3);
    const [mx2, mz2] = platz(16.2, -6.4, 0.3)(0, 0.25);
    block(mx2, 0.55, mz2, 1.0, 1.1, 2.9, 0.3, false);
  }
  {
    for (let x = PX0 + 0.6; x < PX1 - 0.4; x += 1.8) {
      ware('quader', x, 0.55, PZ1 - 0.07, 0.12, 1.1, 0.12, '#5d3a1e');
      ware('kegel', x, 1.16, PZ1 - 0.07, 0.1, 0.1, 0.1, '#f2f5fa');
    }
    deko((PX0 + PX1) / 2, 0.85, PZ1 - 0.07, PX1 - PX0 - 0.8, 0.08, 0.08, holzDunkelMat);
    deko((PX0 + PX1) / 2, 0.45, PZ1 - 0.07, PX1 - PX0 - 0.8, 0.08, 0.08, holzDunkelMat);
    deko((PX0 + PX1) / 2, 0.9, PZ1 - 0.07, PX1 - PX0 - 0.8, 0.05, 0.12, schneeFlach);
    for (let z = PZ0 + 0.5; z < PZ1 - 0.5; z += 1.6) {
      ware('zylinder', PX1 - 0.1, 0.7, z, 0.04, 1.4, 0.04, '#2a2a2e');
      ware('quader', PX1 - 0.1, 0.75, z + 0.8, 0.02, 0.9, 1.56, '#d62828');
    }
    for (let i = 0; i < 20; i++) {
      const t = i / 20;
      const r = 0.6 + rnd() * 0.9;
      ware('kugel', PX0 - 0.35 - r, 0, PZ0 + t * (PZ1 - PZ0), r, r * 0.45, r * 0.8, '#eef2f8', 0, rnd() * 3, 0);
    }
    for (const [x0, x1] of [[PX0 - 1.5, -XA - 0.4], [XA + 0.4, PX1 + 0.5]]) {
      for (let x = x0 + 0.5; x < x1; x += 1.1) {
        const r = 0.6 + rnd() * 0.6;
        ware('kugel', x, 0, PZ0 - 0.4 - r * 0.8, r, r * 0.45, r * 0.8, '#eef2f8', 0, rnd() * 3, 0);
      }
    }
  }

  {
    const kuppel = new THREE.Mesh(new THREE.SphereGeometry(72, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshBasicMaterial({ map: himmelTex, side: THREE.BackSide }));
    kuppel.position.set(0, -6, 0);
    kuppel.renderOrder = 1;
    kuppel.userData.nichtBacken = true;
    kuppel.userData.keinProbe = true;
    kuppel.userData.einzeln = true;
    K.group.add(kuppel);
    const bergMat = K.mat({ color: 0x5d6b88, roughness: 0.95, flatShading: true });
    const kappeMat = K.mat({ color: 0xe8eef8, roughness: 0.9, flatShading: true });
    for (const [x, z, r, h] of [[-52, -40, 24, 34], [-18, -56, 28, 40], [22, -54, 26, 36], [52, -34, 22, 30], [58, 6, 18, 24], [-58, 2, 20, 26], [-38, 48, 18, 16], [40, 46, 16, 14]]) {
      const berg = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), bergMat);
      berg.position.set(x, h / 2 - 6, z);
      berg.rotation.y = x * 0.37;
      berg.userData.keinProbe = true;
      K.group.add(berg);
      const kp = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, h * 0.42, 7, 1), kappeMat);
      kp.position.set(x, h - 6 - h * 0.21 + 0.3, z);
      kp.rotation.y = x * 0.37;
      kp.userData.keinProbe = true;
      K.group.add(kp);
    }
    const hang = new THREE.Mesh(new THREE.PlaneGeometry(50, 76, 10, 10), schneeMat);
    hang.rotation.x = -Math.PI / 2;
    hang.rotation.z = 0;
    hang.position.set(19 + 25, 0, -6);
    const p = hang.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      p.setZ(i, (lx + 25) * 0.5 + (rnd() - 0.5) * 0.4);
    }
    hang.geometry.computeVertexNormals();
    hang.userData.keinProbe = true;
    K.group.add(hang);
    const waldTanne = (x, z, h) => {
      const y0 = x > 19 ? (x - 19) * 0.5 : 0;
      ware('zylinder', x, y0 + h * 0.07, z, h * 0.045, h * 0.14, h * 0.045, '#3e2a1c');
      for (let k = 0; k < 3; k++) {
        const hb = h * (0.46 - k * 0.08), r = h * (0.29 - k * 0.07), yb = y0 + h * (0.12 + k * 0.25);
        ware('tanneLodge', x, yb + hb / 2, z, r, hb, r, ['#1f4a2e', '#24553a', '#1b4028'][(k + (x | 0)) % 3], 0, rnd() * 6);
        if (rnd() < 0.85) ware('tanneLodge', x, yb + hb * 0.7, z, r * 0.64, hb * 0.4, r * 0.64, '#eef2f8', 0, rnd() * 6);
      }
    };
    for (let x = -40; x <= 44; x += 3.4) {
      for (let z = -42; z <= 30; z += 3.4) {
        const px = x + (rnd() - 0.5) * 2.6, pz = z + (rnd() - 0.5) * 2.6;
        const h = 4 + rnd() * 5, r = h * 0.29 + 0.4;
        if (px > PX0 - r && px < PX1 + r && pz > PZ0 - r && pz < PZ1 + 3) continue;
        if (pz > PZ1 + 1) continue;
        if (pz < ZNA - 0.5) continue;
        if (px < PX0 && px > PX0 - r - 6.8) continue;
        if (px > 19 && pz > -5 && pz < 15) continue;
        if (rnd() < 0.15) continue;
        if (Math.hypot(px, pz) > 46) continue;
        waldTanne(px, pz, h);
      }
    }
    for (const [x, z, h] of [[-16.9, -11.0, 5.8], [-15.2, -10.9, 6.0], [-13.6, -10.9, 5.0], [14.4, -10.9, 5.6], [16.3, -11.1, 6.2], [18.2, -10.9, 5.6]]) waldTanne(x, z, h);
    const kante = new THREE.Mesh(new THREE.BoxGeometry(120, 40, 2), matFor('#3b3f48', 0.95));
    kante.position.set(0, -20.2, PZ1 + 3.6);
    kante.userData.keinProbe = true;
    K.group.add(kante);
    for (let i = 0; i < 26; i++) {
      const x = -40 + i * 3.2 + (rnd() - 0.5) * 2;
      const s = 0.8 + rnd() * 1.6;
      ware('fels', x, -0.4 - rnd() * 1.5, PZ1 + 2.6 + rnd(), s, s * 0.8, s, '#4a4f5a', rnd() * 3, rnd() * 3, rnd() * 3);
      ware('fels', x, -0.1, PZ1 + 2.4, s * 0.7, s * 0.25, s * 0.6, '#eef2f8', rnd() * 3, rnd() * 3, rnd() * 3);
    }
    const tal = new THREE.Mesh(new THREE.PlaneGeometry(160, 60), matFor('#26304a', 0.95));
    tal.rotation.x = -Math.PI / 2;
    tal.position.set(0, -36, PZ1 + 34);
    tal.userData.keinProbe = true;
    K.group.add(tal);
    for (let i = 0; i < 40; i++) birne(-50 + rnd() * 100, -35.5, PZ1 + 15 + rnd() * 40, [0xffc873, 0xffe0a0, 0xff9a4a][i % 3], 4.0);
    const schnee = baueSchneefall({ anzahl: 900, min: new THREE.Vector3(PX0, 0, ZSA + 0.3), max: new THREE.Vector3(PX1, 9, PZ1), groesse: 0.06, deckkraft: 0.85, samen: 7 });
    K.group.add(schnee);
    SCHNEE.push(schnee);
    const schnee2 = baueSchneefall({ anzahl: 380, min: new THREE.Vector3(XA + 0.3, 0, PZ0), max: new THREE.Vector3(PX1, 9, ZSA + 0.3), groesse: 0.06, deckkraft: 0.85, samen: 9 });
    K.group.add(schnee2);
    SCHNEE.push(schnee2);
    const schnee3 = baueSchneefall({ anzahl: 380, min: new THREE.Vector3(PX0, 0, PZ0), max: new THREE.Vector3(-XA - 0.3, 9, ZSA + 0.3), groesse: 0.06, deckkraft: 0.85, samen: 11 });
    K.group.add(schnee3);
    SCHNEE.push(schnee3);
  }

  for (const [a, b, u, o, tuer] of OEFF_S) {
    if (tuer || o > OG) continue;
    licht((a + b) / 2, (u + o) / 2, ZSA + 1.1, 3.4, WARM, 0.5);
  }
  licht(7.8, 2.4, ZSA + 1.0, 3.6, WARM, 0.55);
  licht(XA + 1.0, 2.2, -5.3, 3.6, WARM, 0.55);

  {
    const glas = new THREE.Mesh(mergeGeometries(SCHEIBEN, false), glasMat);
    glas.userData.nichtBacken = true;
    K.group.add(glas);
  }

  const spawnPoints = [
    [0, 3.4, 0], [-1.6, 0.6, 0], [2.8, -3.8, 0], [-7.8, 2.2, 0], [-10.8, -3.4, 0], [8.6, -4.8, 0], [8.4, 2.6, 0],
    [-4.6, 11.2, 0], [1.8, 12.4, 0], [10.2, 12.6, 0], [15.6, 12.8, 0], [-14.2, 0.2, 0], [15.4, -5.6, 0],
    [-14.6, 13.6, 0], [-9.6, 6.8, 0.3],
  ];
  const patrol = [
    [0, 3.6], [0, 0.6], [-3.8, -1.0], [3.6, -3.4], [-3.9, -6.6], [3.6, -6.4], [-4.3, -4.3], [-6.9, -4.3], [-9.6, -3.0], [-10.6, -6.6],
    [-6.0, -0.9], [-6.0, -2.4], [-8.0, 0.45], [-6.3, 0.3], [-10.2, 2.3], [4.4, -4.2], [7.0, -4.2], [10.6, -5.3], [12.2, -5.3], [6.8, -0.8], [6.8, -2.4], [6.8, 1.6], [8.4, 3.8], [7.8, 5.6],
    [13.8, -5.3], [-13.8, -3.6], [-13.8, 3.4], [-13.8, 10.6], [-12.4, 15.9],
    [-9.4, 10.6], [-4.7, 10.6], [-4.7, 8.4], [-9.2, 6.2], [-0.2, 6.6], [2.2, 6.9], [3.4, 7.2], [0.6, 11.4], [-1.0, 15.9], [6.2, 11.2], [8.2, 7.4], [12.6, 8.4], [13.4, 11.6], [13.6, 1.8], [16.6, 15.6], [9.6, 16.0],
  ];

  const lvl = B.abschluss({
    name: 'SKI LODGE',
    bg: 0x070a1a,
    roofY: DE,
    kletterY: 6.125,
    thumb: { pos: [-13, 9.5, 22], look: [1, 3.2, 0] },
    colors: ['#9a6236', '#5d3a1a', '#7d7a74', '#c62828', '#eef2f8', '#2e6b3a', '#e8d9b8'],
    playArea: { x0: PX0 + 0.2, x1: PX1 - 0.2, z0: PZ0 + 0.2, z1: PZ1 - 0.2 },
    spawnPoints,
    patrol,
    seekerSpawn: [0, -6.3, 0],
    glanzGroesse: 0.36,
    ohneProbe: ['birne', 'faden', 'ring'],
    tick: (dt, zeit) => {
      for (const s of SCHNEE) s.userData.tick(dt);
      for (const m of FEUER) {
        m.scale.y = 0.84 + 0.14 * Math.sin(zeit * 9) + 0.07 * Math.sin(zeit * 23);
        m.scale.x = m.scale.z = 1 + 0.05 * Math.sin(zeit * 13 + 1);
      }
    },
  });
  lvl.navBreit = true;
  return lvl;
}
