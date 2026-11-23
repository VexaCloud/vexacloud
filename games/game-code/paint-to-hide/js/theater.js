import * as THREE from 'three';
import { createKit, rnd } from './mapkit.js';
import { baueTannenbaum, baueKranz } from './winter.js';
import { bauHelfer } from './bauhilfen.js';

export function buildTheaterMap() {
  const K = createKit();
  const XW = 14;
  const ZHB = -20.5;
  const ZBH = -14.5;
  const ZPV = -4.6;
  const ZPH = -4.0;
  const ZAP = -3.2;
  const ZFV = 11.0;
  const ZFH = 11.4;
  const ZS = 18.5;
  const BY = 1.1;
  const RY = 3.4;
  const OY = 6.5;
  const DS = 10;
  const DB = 11.5;
  const DF = 7.0;
  const XB = 11.5;
  const XL = 10.6;
  const PX = 8;
  const PY = 7.4;
  const ZL0 = -3.6;
  const ZL1 = 6.0;
  const ZO1 = 8.0;

  const bodenBei = (x, y, z) => {
    const ax = Math.abs(x);
    if (y >= OY - 0.1 && ((ax > XL && z > ZL0 && z < ZFV) || (z > ZO1 && z < ZFV))) return OY;
    if (y >= RY - 0.1 && ((ax > XL && z > ZL0 && z < ZFV) || (z > ZL1 && z < 13.0))) return RY;
    if (y >= BY - 0.1 && z < ZAP && z > ZBH && ax < XB) return BY;
    return 0;
  };
  const B = bauHelfer(K, { amb: [0.2, 0.13, 0.11], bodenBei });
  const { hex, matFor, texMat, glatt, block, rolle, deko, platz, weltUV, flach, flaeche, stoppZone, licht, glanzPunkt, ware, statisch, birne, spot, neueWare } = B;

  const WARM = [1.0, 0.64, 0.26];
  const KERZE = [1.0, 0.56, 0.2];
  const BUEHNE = [1.0, 0.82, 0.58];
  const MOND = [0.5, 0.64, 1.0];
  const ARBEIT = [0.85, 0.82, 0.74];

  const tapeteTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#5a1219';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#6f1c24';
    c.lineWidth = 3;
    for (const [ox, oy] of [[0, 0], [64, 64]]) {
      for (const [dx, dy] of [[0, 0], [128, 0], [0, 128], [128, 128], [-128, 0], [0, -128]]) {
        const x = ox + dx, y = oy + dy;
        c.beginPath();
        c.moveTo(x, y - 30);
        c.bezierCurveTo(x + 18, y - 18, x + 18, y + 6, x, y + 30);
        c.bezierCurveTo(x - 18, y + 6, x - 18, y - 18, x, y - 30);
        c.stroke();
        c.fillStyle = '#74212a';
        c.beginPath();
        c.arc(x, y, 6, 0, 7);
        c.fill();
        c.beginPath();
        c.moveTo(x - 12, y - 6);
        c.quadraticCurveTo(x, y - 20, x + 12, y - 6);
        c.stroke();
      }
    }
    c.fillStyle = 'rgba(0,0,0,0.12)';
    for (let x = 0; x < 128; x += 32) c.fillRect(x, 0, 1, 128);
  }));
  const vertafelungTex = glatt(K.canvasTex(128, 64, (c) => {
    c.fillStyle = '#3b2314';
    c.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 2; i++) {
      c.fillStyle = '#4a2d1a';
      c.fillRect(i * 64 + 7, 9, 50, 46);
      c.strokeStyle = '#27160c';
      c.lineWidth = 2;
      c.strokeRect(i * 64 + 7, 9, 50, 46);
      c.strokeStyle = 'rgba(214,170,80,0.5)';
      c.lineWidth = 1;
      c.strokeRect(i * 64 + 11, 13, 42, 38);
    }
    c.fillStyle = '#c9a04a';
    c.fillRect(0, 0, 128, 3);
  }));
  const holzTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 8; i++) {
      const g = 0.86 + rnd() * 0.2;
      c.fillStyle = 'rgb(' + ((112 * g) | 0) + ',' + ((70 * g) | 0) + ',' + ((42 * g) | 0) + ')';
      c.fillRect(0, i * 16, 128, 16);
      c.fillStyle = 'rgba(40,22,10,0.22)';
      for (let k = 0; k < 6; k++) c.fillRect(rnd() * 128, i * 16 + 3 + rnd() * 10, 18 + rnd() * 34, 1);
      c.fillStyle = '#2a170b';
      c.fillRect(0, i * 16, 128, 1);
      const fuge = (i % 2) * 64 + 30 + rnd() * 10;
      c.fillRect(fuge, i * 16, 1, 16);
    }
  }));
  const buehnenHolzTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 8; i++) {
      const g = 0.8 + rnd() * 0.3;
      c.fillStyle = 'rgb(' + ((58 * g) | 0) + ',' + ((42 * g) | 0) + ',' + ((34 * g) | 0) + ')';
      c.fillRect(i * 16, 0, 16, 128);
      c.fillStyle = '#17110d';
      c.fillRect(i * 16, 0, 1, 128);
    }
    c.fillStyle = 'rgba(214,190,70,0.55)';
    c.fillRect(15, 40, 10, 2);
    c.fillRect(19, 36, 2, 10);
  }));
  const marmorTex = glatt(K.canvasTex(128, 128, (c) => {
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        const hell = (x + y) % 2 === 0;
        c.fillStyle = hell ? '#e5dccb' : '#262121';
        c.fillRect(x * 64, y * 64, 64, 64);
        c.strokeStyle = hell ? 'rgba(150,135,120,0.35)' : 'rgba(120,110,105,0.35)';
        c.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          c.beginPath();
          c.moveTo(x * 64 + rnd() * 64, y * 64);
          c.quadraticCurveTo(x * 64 + rnd() * 64, y * 64 + 32, x * 64 + rnd() * 64, y * 64 + 64);
          c.stroke();
        }
      }
    }
    c.fillStyle = '#b89a5a';
    c.fillRect(0, 0, 128, 1);
    c.fillRect(0, 64, 128, 1);
    c.fillRect(0, 0, 1, 128);
    c.fillRect(64, 0, 1, 128);
  }));
  const teppichTex = glatt(K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#86141f';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#c9a04a';
    c.fillRect(3, 0, 3, 64);
    c.fillRect(58, 0, 3, 64);
    c.fillStyle = '#6d0f18';
    for (let y = 8; y < 64; y += 16) {
      c.beginPath();
      c.moveTo(32, y - 5);
      c.lineTo(38, y);
      c.lineTo(32, y + 5);
      c.lineTo(26, y);
      c.closePath();
      c.fill();
    }
  }));
  const vorhangTex = glatt(K.canvasTex(64, 8, (c) => {
    const g = c.createLinearGradient(0, 0, 64, 0);
    for (let i = 0; i <= 8; i++) {
      g.addColorStop(i / 8, i % 2 ? '#a51c28' : '#5e0c13');
    }
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 8);
  }));
  const deckeTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#c9b48c';
    c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        c.fillStyle = '#4a1a1f';
        c.fillRect(x * 64 + 8, y * 64 + 8, 48, 48);
        c.strokeStyle = '#d9b75c';
        c.lineWidth = 2;
        c.strokeRect(x * 64 + 12, y * 64 + 12, 40, 40);
        c.fillStyle = '#d9b75c';
        c.beginPath();
        c.arc(x * 64 + 32, y * 64 + 32, 7, 0, 7);
        c.fill();
      }
    }
  }));
  const cremeWandTex = glatt(K.canvasTex(64, 64, (c) => {
    c.fillStyle = '#e4d6b8';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(160,130,80,0.18)';
    c.fillRect(0, 0, 2, 64);
    c.fillRect(32, 0, 2, 64);
  }));
  const betonTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#4b4845';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 400; i++) {
      c.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)';
      c.fillRect(rnd() * 128, rnd() * 128, 2, 2);
    }
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(0, 0, 128, 1);
    c.fillRect(0, 0, 1, 128);
  }));
  const nachtTex = K.canvasTex(64, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#0b1433');
    g.addColorStop(1, '#27406f');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 128);
    c.fillStyle = '#dfe8f5';
    c.fillRect(0, 108, 64, 20);
    c.fillStyle = '#ffd98a';
    c.fillRect(14, 96, 3, 3);
    c.fillRect(44, 92, 4, 4);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i++) c.fillRect(rnd() * 64, rnd() * 104, 1.5, 1.5);
  });

  const SCHILDER = ['THE NUTCRACKER', 'COAT CHECK', 'BOX OFFICE', 'HOT COCOA', 'STAGE DOOR', 'QUIET PLEASE', 'CAST', 'EXIT'];
  const schildTex = K.canvasTex(1024, 512, (c) => {
    c.fillStyle = '#20150f';
    c.fillRect(0, 0, 1024, 512);
    SCHILDER.forEach((t, i) => {
      const x = (i % 2) * 512, y = Math.floor(i / 2) * 64;
      c.fillStyle = i === 0 ? '#6e0f18' : i === 7 ? '#1c5a2e' : '#2a1b12';
      c.fillRect(x + 4, y + 4, 504, 56);
      c.strokeStyle = '#d9b75c';
      c.lineWidth = 3;
      c.strokeRect(x + 8, y + 8, 496, 48);
      c.fillStyle = '#f2dfa8';
      c.font = 'bold 34px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t, x + 256, y + 33);
    });
    const plakat = (x0, grund, titel, farbe) => {
      c.fillStyle = grund;
      c.fillRect(x0, 256, 256, 256);
      c.strokeStyle = '#d9b75c';
      c.lineWidth = 6;
      c.strokeRect(x0 + 8, 264, 240, 240);
      c.fillStyle = farbe;
      c.font = 'bold 26px Georgia, serif';
      c.textAlign = 'center';
      c.fillText(titel, x0 + 128, 300);
      c.font = '16px Georgia, serif';
      c.fillText('A CHRISTMAS BALLET', x0 + 128, 490);
    };
    plakat(0, '#7a1019', 'THE NUTCRACKER', '#f2dfa8');
    c.fillStyle = '#1e1e28';
    c.fillRect(104, 332, 48, 110);
    c.fillStyle = '#c0392b';
    c.fillRect(100, 360, 56, 50);
    c.fillStyle = '#111';
    c.fillRect(106, 318, 44, 26);
    c.fillStyle = '#f1c9a5';
    c.fillRect(110, 344, 36, 18);
    c.fillStyle = '#fff';
    c.fillRect(110, 356, 36, 8);
    plakat(256, '#16274f', 'CHRISTMAS GALA', '#f2dfa8');
    c.fillStyle = '#f4c9d8';
    c.beginPath();
    c.arc(384, 350, 12, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(344, 420);
    c.lineTo(424, 420);
    c.lineTo(384, 372);
    c.closePath();
    c.fill();
    c.fillRect(380, 420, 3, 50);
    c.fillRect(388, 420, 3, 50);
    plakat(512, '#1f3d2a', 'SUGAR PLUM FAIRY', '#f2dfa8');
    c.fillStyle = '#b86ad0';
    c.beginPath();
    c.arc(640, 390, 46, 0, 7);
    c.fill();
    plakat(768, '#3b2a4a', 'LAND OF SWEETS', '#f2dfa8');
    for (let i = 0; i < 5; i++) {
      c.fillStyle = ['#f06a9a', '#7ad3c2', '#f2c14e', '#e94f4f', '#b9a4ff'][i];
      c.beginPath();
      c.arc(820 + i * 38, 400 - (i % 2) * 30, 16, 0, 7);
      c.fill();
    }
  });
  glatt(schildTex);
  const schildMat = texMat(schildTex, { emissive: 0xffffff, emissiveMap: schildTex, emissiveIntensity: 0.18 });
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
  const plakat = (x, y, z, ry, i) => {
    deko(x, y, z, 1.25, 1.25, 0.04, matFor('#c9a04a', 0.4), ry);
    const [px, pz] = platz(x, z, ry)(0, 0.025);
    const m = new THREE.Mesh(atlasUV(new THREE.PlaneGeometry(1.1, 1.1), i * 256, 256, 256, 256), schildMat);
    m.position.set(px, y, pz);
    m.rotation.y = ry;
    K.group.add(m);
  };

  const buehnenbildTex = glatt(K.canvasTex(1024, 448, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 448);
    g.addColorStop(0, '#0c1646');
    g.addColorStop(0.65, '#3453a6');
    g.addColorStop(1, '#8aa6dc');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 448);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) c.fillRect(rnd() * 1024, rnd() * 260, 2, 2);
    const stern = (x, y, r) => {
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = i % 2 ? r * 0.3 : r;
        c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      c.closePath();
      c.fill();
    };
    c.fillStyle = '#fff6d6';
    stern(512, 48, 22);
    stern(210, 90, 9);
    stern(820, 70, 11);
    c.fillStyle = 'rgba(255,245,210,0.9)';
    c.beginPath();
    c.arc(860, 150, 38, 0, 7);
    c.fill();
    c.fillStyle = '#9fb6e8';
    for (const [x, w, h] of [[360, 70, 210], [440, 60, 250], [505, 90, 300], [600, 60, 250], [668, 70, 200]]) {
      c.fillRect(x, 448 - h, w, h);
    }
    const kuppel = (x, y, r, f) => {
      c.fillStyle = f;
      c.beginPath();
      c.arc(x, y, r, Math.PI, 0);
      c.fill();
      c.fillRect(x - 2, y - r - 18, 4, 18);
    };
    kuppel(395, 238, 36, '#f06a9a');
    kuppel(470, 198, 32, '#7ad3c2');
    kuppel(550, 148, 46, '#f2c14e');
    kuppel(630, 198, 32, '#b9a4ff');
    kuppel(703, 248, 36, '#f06a9a');
    c.fillStyle = '#ffe28a';
    for (let i = 0; i < 26; i++) c.fillRect(368 + (i % 13) * 28, 300 + Math.floor(i / 13) * 50, 8, 14);
    c.fillStyle = '#eef3fb';
    c.beginPath();
    c.moveTo(0, 448);
    c.quadraticCurveTo(200, 360, 420, 410);
    c.quadraticCurveTo(700, 450, 1024, 380);
    c.lineTo(1024, 448);
    c.closePath();
    c.fill();
    const tanne = (x, y, s) => {
      c.fillStyle = '#1d4a33';
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.moveTo(x, y - s * (1.0 - k * 0.28));
        c.lineTo(x + s * (0.42 - k * 0.08), y - s * (0.45 - k * 0.28));
        c.lineTo(x - s * (0.42 - k * 0.08), y - s * (0.45 - k * 0.28));
        c.closePath();
        c.fill();
      }
      c.fillStyle = '#f4f7fd';
      c.fillRect(x - s * 0.12, y - s * 0.95, s * 0.24, s * 0.05);
    };
    tanne(80, 440, 240);
    tanne(200, 430, 170);
    tanne(950, 440, 250);
    tanne(840, 440, 160);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      c.beginPath();
      c.arc(rnd() * 1024, rnd() * 448, 1.5 + rnd() * 2, 0, 7);
      c.fill();
    }
  }));

  const tapeteMat = texMat(tapeteTex, { roughness: 0.9 });
  const vertafelungMat = texMat(vertafelungTex, { roughness: 0.8 });
  const bodenMat = texMat(holzTex, { roughness: 0.8 });
  const buehneMat = texMat(buehnenHolzTex, { roughness: 0.9 });
  const marmorMat = texMat(marmorTex, { roughness: 0.5 });
  const teppichMat = texMat(teppichTex, { roughness: 0.95 });
  const vorhangMat = texMat(vorhangTex, { roughness: 0.95 });
  const deckeMat = texMat(deckeTex, { roughness: 0.9 });
  const cremeWandMat = texMat(cremeWandTex, { roughness: 0.9 });
  const betonMat = texMat(betonTex, { roughness: 0.95 });
  const nachtMat = new THREE.MeshBasicMaterial({ map: nachtTex });
  const cremeMat = matFor('#e6d7b6', 0.8);
  const goldMat = matFor('#d4a93c', 0.35, { metalness: 0.4 });
  const samtMat = matFor('#8e1520', 0.9);
  const samtDunkelMat = matFor('#6a0f18', 0.9);
  const holzDunkelMat = matFor('#3a2215', 0.8);
  const holzMat = matFor('#6b4226', 0.8);
  const schwarzMat = matFor('#1d1b20', 0.9);
  const hinterMat = matFor('#34313a', 0.9);
  const eisenMat = matFor('#2a2a2e', 0.5, { metalness: 0.4 });
  const gruenMat = matFor('#1f5a33', 0.9);
  const lampenGlas = new THREE.MeshBasicMaterial({ color: 0xffd58a });

  const boden = (x0, x1, z0, z1, y, mat, uv, dicke) => {
    const d = dicke || 0.2;
    const m = flaeche((x0 + x1) / 2, y - d / 2, (z0 + z1) / 2, x1 - x0, d, z1 - z0, mat, 0.6);
    weltUV(m, uv || 2);
    m.userData.boden = true;
    m.userData.einzeln = true;
    return m;
  };
  const wand = (x0, x1, z0, z1, y0, y1, mat, uv, frei, zelle) => {
    const m = flaeche((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, zelle || 0.75);
    weltUV(m, uv || 1.5);
    const b = block((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, 0, frei);
    return { m, b };
  };
  const haut = (x0, x1, z0, z1, y0, y1, mat, uv) => {
    const m = flaeche((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, 0.75);
    weltUV(m, uv || 1.5);
    return m;
  };
  const saalWand = (x0, x1, z0, z1, y0, y1) => {
    const nx = x1 - x0 < z1 - z0;
    const unten = Math.min(y1, y0 + 1.2);
    wand(x0, x1, z0, z1, y0, y1, tapeteMat, 1.2);
    if (unten > y0) {
      if (nx) haut(x0 - 0.03, x1 + 0.03, z0, z1, y0, unten, vertafelungMat, 1.2);
      else haut(x0, x1, z0 - 0.03, z1 + 0.03, y0, unten, vertafelungMat, 1.2);
    }
  };
  const decke = (x0, x1, z0, z1, y, mat, uv) => {
    const m = flaeche((x0 + x1) / 2, y + 0.1, (z0 + z1) / 2, x1 - x0, 0.2, z1 - z0, mat, 2.0);
    weltUV(m, uv || 1.6);
    return m;
  };
  const platte = (x0, x1, z0, z1, yOben, mat, dicke) => {
    const d = dicke || 0.3;
    const m = flaeche((x0 + x1) / 2, yOben - d / 2, (z0 + z1) / 2, x1 - x0, d, z1 - z0, cremeMat, 0.8);
    weltUV(m, 1.5);
    boden(x0, x1, z0, z1, yOben + 0.02, mat, 1.5, 0.04);
    block((x0 + x1) / 2, yOben - d / 2, (z0 + z1) / 2, x1 - x0, d, z1 - z0, 0, false).userData.ohneSchatten = true;
  };

  const grund = K.box(0, -0.1, (ZHB + ZS) / 2, 2 * XW + 1, 0.2, ZS - ZHB + 1, matFor('#000000'));
  grund.visible = false;
  grund.userData.grenze = true;
  grund.userData.kletterfrei = true;
  boden(-XW, XW, ZPH, ZFV, 0, bodenMat, 2);
  boden(-XW, XW, ZFH, ZS, 0, marmorMat, 1.6);
  boden(-XW, XW, ZFV, ZFH, 0, bodenMat, 2);
  for (const s of [-1, 1]) boden(s > 0 ? XB : -XW, s > 0 ? XW : -XB, ZBH, ZPV, 0, bodenMat, 2);
  boden(-XW, XW, ZHB, ZBH, 0, betonMat, 2.5);
  for (const s of [-1, 1]) boden(s > 0 ? PX : -XW, s > 0 ? XW : -PX, ZPV, ZPH, 0, bodenMat, 2);

  boden(-XB, XB, ZBH, ZPV, BY, buehneMat, 4);
  boden(-PX - 0.5, PX + 0.5, ZPV, ZAP, BY, buehneMat, 4);
  block(0, BY / 2, (ZBH + ZPV) / 2, 2 * XB, BY, ZPV - ZBH, 0, false);
  block(0, BY / 2, (ZPV - 0.05 + ZAP) / 2, 2 * PX + 1, BY, ZAP - ZPV + 0.05, 0, false);
  haut(-PX - 0.5, PX + 0.5, ZAP - 0.05, ZAP, 0, BY, holzDunkelMat, 1.2);
  deko(0, BY - 0.04, ZAP + 0.01, 2 * PX + 1.02, 0.08, 0.08, goldMat);
  for (const s of [-1, 1]) {
    haut(s > 0 ? XB - 0.05 : -XB, s > 0 ? XB : -XB + 0.05, ZBH, ZPV, 0, BY, schwarzMat, 1.2);
    boden(s > 0 ? PX + 0.5 : -10.2, s > 0 ? 10.2 : -PX - 0.5, ZPH, ZAP, BY, buehneMat, 2.5);
    block(s * 9.325, BY / 2, (ZPH + ZAP) / 2, 1.75, BY, ZAP - ZPH, 0, false);
    haut(s > 0 ? PX + 0.5 : -10.2, s > 0 ? 10.2 : -PX - 0.5, ZAP - 0.05, ZAP, 0, BY, holzDunkelMat, 1.2);
    haut(s > 0 ? 10.15 : -10.2, s > 0 ? 10.2 : -10.15, ZPH, ZAP, 0, BY, holzDunkelMat, 1.2);
    for (let k = 0; k < 3; k++) {
      const top = 0.275 * (3 - k);
      const z0 = ZAP + k * 0.55;
      const x0 = s > 0 ? 8.5 : -10.2;
      deko(x0 + 0.85, top / 2, z0 + 0.275, 1.7, top, 0.55, holzDunkelMat);
      boden(x0, x0 + 1.7, z0, z0 + 0.55, top + 0.01, teppichMat, 1.2, 0.02);
      block(x0 + 0.85, top / 2, z0 + 0.275, 1.7, top, 0.55, 0, false).userData.ohneSchatten = true;
    }
  }
  haut(-XB, XB, ZBH - 0.05, ZBH, 0, BY, schwarzMat, 1.2);
  for (let k = 0; k < 3; k++) {
    const top = 0.275 * (3 - k);
    const z1 = ZBH - k * 0.55;
    deko(-10.55, top / 2, z1 - 0.275, 1.5, top, 0.55, schwarzMat);
    block(-10.55, top / 2, z1 - 0.275, 1.5, top, 0.55, 0, false).userData.ohneSchatten = true;
  }

  for (const s of [-1, 1]) {
    const xa = s > 0 ? XW : -XW - 0.4, xb = s > 0 ? XW + 0.4 : -XW;
    wand(xa, xb, ZHB, ZPV, 0, DB, hinterMat, 2, false, 1.4);
    saalWand(xa, xb, ZPV, ZFV, 0, DS);
    wand(xa, xb, ZFV, ZS, 0, DF, cremeWandMat, 1.5);
    haut(s > 0 ? XW - 0.03 : -XW, s > 0 ? XW : -XW + 0.03, ZFH, ZS, 0, 1.2, vertafelungMat, 1.2);
  }
  wand(-XW - 0.4, XW + 0.4, ZHB - 0.4, ZHB, 0, DB, hinterMat, 2, false, 1.4);
  wand(-XW - 0.4, XW + 0.4, ZS, ZS + 0.4, 0, DF, cremeWandMat, 1.5);
  haut(-XW, XW, ZS - 0.03, ZS, 0, 1.2, vertafelungMat, 1.2);

  for (const s of [-1, 1]) {
    const aus = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    const [a0, a1] = aus(13.6, XW);
    const [b0, b1] = aus(11.8, 13.6);
    const [c0, c1] = aus(PX, 11.8);
    wand(a0, a1, ZPV, ZPH, 0, DB, schwarzMat, 2);
    wand(b0, b1, ZPV, ZPH, 2.5, DB, schwarzMat, 2);
    wand(c0, c1, ZPV, ZPH, 0, DB, schwarzMat, 2);
    for (const [x0, x1] of [aus(13.74, XW), aus(PX, 11.66)]) {
      haut(x0, x1, ZPH, ZPH + 0.04, 0, DS, tapeteMat, 1.2);
      haut(x0, x1, ZPH, ZPH + 0.07, 0, 1.2, vertafelungMat, 1.2);
    }
    const [e0, e1] = aus(11.66, 13.74);
    haut(e0, e1, ZPH, ZPH + 0.04, 2.66, DS, tapeteMat, 1.2);
    deko((b0 + b1) / 2, 2.58, ZPH + 0.04, b1 - b0 + 0.28, 0.16, 0.08, goldMat);
    for (const x of [b0 - 0.07, b1 + 0.07]) deko(x, 1.25, ZPH + 0.04, 0.14, 2.5, 0.08, goldMat);
    deko((b0 + b1) / 2, 2.57, ZPV - 0.025, b1 - b0 + 0.2, 0.14, 0.05, holzDunkelMat);
    for (const x of [b0 - 0.05, b1 + 0.05]) deko(x, 1.25, ZPV - 0.025, 0.1, 2.5, 0.05, holzDunkelMat);
    schild((b0 + b1) / 2, 2.95, ZPH + 0.08, 0, 1.6, 0.2, s > 0 ? 4 : 5);
  }
  wand(-PX, PX, ZPV, ZPH, PY, DB, schwarzMat, 2);
  haut(-PX, PX, ZPH, ZPH + 0.04, PY, DS, tapeteMat, 1.2);

  const saalHaelfte = (x0, x1, y0, y1) => {
    wand(x0, x1, ZFV, ZFH, y0, y1, tapeteMat, 1.2);
    haut(x0, x1, ZFH, ZFH + 0.03, y0, Math.min(y1, DF), cremeWandMat, 1.5);
  };
  for (const s of [-1, 1]) {
    const aus = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    let [a, b] = aus(1.4, 9.2);
    saalHaelfte(a, b, 0, RY - 0.3);
    [a, b] = aus(11.2, XW);
    saalHaelfte(a, b, 0, RY - 0.3);
    [a, b] = aus(9.2, 11.2);
    saalHaelfte(a, b, 2.6, RY - 0.3);
    [a, b] = aus(0, 5);
    saalHaelfte(a, b, RY, OY - 0.3);
    [a, b] = aus(7, XW);
    saalHaelfte(a, b, RY, OY - 0.3);
    [a, b] = aus(5, 7);
    saalHaelfte(a, b, 5.8, OY - 0.3);
  }
  saalHaelfte(-1.4, 1.4, 2.8, RY - 0.3);
  wand(-XW, XW, ZFV, ZFH, OY - 0.3, DS, tapeteMat, 1.2);

  decke(-XW, XW, ZPH, ZFV, DS, deckeMat, 1.6);
  decke(-XW, XW, ZHB, ZPV, DB, schwarzMat, 2);
  decke(-XW, XW, ZFH, ZS, DF, deckeMat, 1.6);

  platte(-XW, XW, ZL1, ZFH, RY, teppichMat);
  platte(-XW, XW, ZFH, 13.0, RY, teppichMat);
  for (const s of [-1, 1]) platte(s > 0 ? XL : -XW, s > 0 ? XW : -XL, ZL0, ZL1, RY, teppichMat);
  platte(-XW, XW, ZO1, ZFV, OY, teppichMat);
  for (const s of [-1, 1]) platte(s > 0 ? XL : -XW, s > 0 ? XW : -XL, ZL0, ZO1, OY, teppichMat);

  const bruestung = (x0, x1, z0, z1, y, h) => {
    const hoch = h || 1.0;
    const m = flaeche((x0 + x1) / 2, y + hoch / 2, (z0 + z1) / 2, x1 - x0, hoch, z1 - z0, cremeMat, 1.0);
    weltUV(m, 1.2);
    const lang = Math.max(x1 - x0, z1 - z0);
    const quer = x1 - x0 > z1 - z0;
    deko((x0 + x1) / 2, y + hoch + 0.04, (z0 + z1) / 2, quer ? lang + 0.04 : x1 - x0 + 0.08, 0.08, quer ? z1 - z0 + 0.08 : lang + 0.04, samtMat);
    deko((x0 + x1) / 2, y + hoch * 0.55, (z0 + z1) / 2, quer ? lang : x1 - x0 + 0.03, 0.05, quer ? z1 - z0 + 0.03 : lang, goldMat);
    deko((x0 + x1) / 2, y + 0.06, (z0 + z1) / 2, quer ? lang : x1 - x0 + 0.03, 0.05, quer ? z1 - z0 + 0.03 : lang, goldMat);
    block((x0 + x1) / 2, y + hoch / 2, (z0 + z1) / 2, x1 - x0, hoch, z1 - z0, 0, false);
  };
  bruestung(-XL, XL, ZL1, ZL1 + 0.2, RY);
  bruestung(-XL, XL, ZO1, ZO1 + 0.2, OY, 0.9);
  bruestung(-12.3, 12.3, 12.8, 13.0, RY);
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? XL : -XL - 0.2, x1 = x0 + 0.2;
    bruestung(x0, x1, ZL0, ZL1 + 0.2, RY);
    bruestung(x0, x1, ZL0, ZO1 + 0.2, OY, 0.9);
    wand(s > 0 ? XL : -XW, s > 0 ? XW : -XL, ZPH, ZL0, RY, DS, tapeteMat, 1.2);
    for (const zs of [ZPH + 0.5, -0.4, 2.8, ZL1]) {
      K.cyl(s * 10.72, (RY - 0.3) / 2, zs, 0.17, 0.2, RY - 0.3, cremeMat, { seg: 12 });
      K.cyl(s * 10.72, RY - 0.42, zs, 0.26, 0.2, 0.24, goldMat, { seg: 12 });
      K.cyl(s * 10.72, 0.08, zs, 0.25, 0.25, 0.16, goldMat, { seg: 12 });
      rolle(s * 10.72, (RY - 0.3) / 2, zs, 0.2, RY - 0.3, true);
    }
  }

  const stufen = 14;
  const TZ0 = 13.0, TZ1 = 14.6, TX0 = 9.2, TS = (XW - 9.2) / 14;
  for (const s of [-1, 1]) {
    for (let k = 0; k < stufen; k++) {
      const top = (RY / stufen) * (k + 1);
      const xa = TX0 + TS * k, xb = xa + TS;
      const x0 = s > 0 ? xa : -xb, x1 = s > 0 ? xb : -xa;
      deko((x0 + x1) / 2, top / 2, (TZ0 + TZ1) / 2, x1 - x0, top, TZ1 - TZ0, holzDunkelMat);
      boden(x0, x1, TZ0, TZ1, top + 0.01, teppichMat, 1.2, 0.02);
      block((x0 + x1) / 2, top / 2, (TZ0 + TZ1) / 2, x1 - x0, top, TZ1 - TZ0, 0, false).userData.ohneSchatten = true;
    }
    const kurve = new THREE.LineCurve3(new THREE.Vector3(s * TX0, 1.0, TZ1), new THREE.Vector3(s * XW, RY + 1.0, TZ1));
    K.group.add(new THREE.Mesh(new THREE.TubeGeometry(kurve, 1, 0.05, 6, false), goldMat));
    for (let k = 0; k < stufen; k += 2) {
      const x = s * (TX0 + TS * k + TS / 2);
      const top = (RY / stufen) * (k + 1);
      deko(x, top + 0.5, TZ1, 0.04, 1.0, 0.04, goldMat);
    }
    for (let k = 0; k < stufen; k++) {
      const top = (RY / stufen) * (k + 1);
      block(s * (TX0 + TS * k + TS / 2), top + 0.525, TZ1, TS, 1.05, 0.1, 0, true);
    }
  }

  const TRAG_Z = [ZL0, -0.4, 2.8, ZL1];
  const vorhangPlatte = (x, y, z, w, h, ry, raff) => {
    const g = new THREE.PlaneGeometry(w, h, raff || 6, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + 0.5;
      p.setZ(i, Math.sin(u * Math.PI * 8) * 0.06);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, vorhangMat);
    m.material.side = THREE.DoubleSide;
    m.position.set(x, y, z);
    m.rotation.y = ry;
    K.group.add(m);
    return m;
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const za = TRAG_Z[i] + 0.12, zb = TRAG_Z[i + 1] - 0.12;
      for (const [z, w] of [[za + 0.25, 0.5], [zb - 0.25, 0.5]]) vorhangPlatte(s * (XL + 0.1), RY + 2.3, z, w, 1.6, s > 0 ? -Math.PI / 2 : Math.PI / 2, 4);
      vorhangPlatte(s * (XL + 0.1), OY - 0.45, (za + zb) / 2, zb - za, 0.35, s > 0 ? -Math.PI / 2 : Math.PI / 2, 10);
      deko(s * (XL + 0.12), OY - 0.26, (za + zb) / 2, 0.06, 0.06, zb - za, goldMat);
    }
  }

  deko(0, PY + 0.4, ZPH + 0.12, 2 * PX + 1.6, 0.8, 0.24, cremeMat);
  deko(0, PY + 0.06, ZPH + 0.25, 2 * PX + 1.6, 0.08, 0.06, goldMat);
  deko(0, PY + 0.78, ZPH + 0.25, 2 * PX + 1.6, 0.08, 0.06, goldMat);
  for (const s of [-1, 1]) {
    deko(s * (PX + 0.35), (BY + PY) / 2, ZPH + 0.12, 0.7, PY - BY, 0.24, cremeMat);
    deko(s * (PX + 0.35), PY - 0.12, ZPH + 0.16, 0.86, 0.24, 0.3, goldMat);
    deko(s * (PX + 0.35), BY + 0.12, ZPH + 0.16, 0.86, 0.24, 0.3, goldMat);
    for (let k = 0; k < 4; k++) deko(s * (PX + 0.35) + (k - 1.5) * 0.14, (BY + PY) / 2, ZPH + 0.25, 0.04, PY - BY - 0.6, 0.02, goldMat);
    block(s * (PX + 0.35), (BY + PY) / 2, ZPH + 0.12, 0.7, PY - BY, 0.24, 0, true);
  }
  const krone = new THREE.Group();
  const kronenGold = goldMat;
  const scheibe = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 20), samtMat);
  scheibe.rotation.x = Math.PI / 2;
  krone.add(scheibe);
  const rand = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 20), kronenGold);
  krone.add(rand);
  const kronenForm = new THREE.Shape();
  kronenForm.moveTo(-0.34, -0.18);
  kronenForm.lineTo(0.34, -0.18);
  kronenForm.lineTo(0.4, 0.2);
  kronenForm.lineTo(0.2, 0.02);
  kronenForm.lineTo(0, 0.3);
  kronenForm.lineTo(-0.2, 0.02);
  kronenForm.lineTo(-0.4, 0.2);
  kronenForm.closePath();
  const kronenGeo = new THREE.ExtrudeGeometry(kronenForm, { depth: 0.08, bevelEnabled: false });
  const kr = new THREE.Mesh(kronenGeo, kronenGold);
  kr.position.z = 0.04;
  krone.add(kr);
  flach(krone, 0, PY + 1.35, ZPH + 0.3, 0);

  const vorhang = (x0, x1) => {
    const w = Math.abs(x1 - x0);
    const g = new THREE.BoxGeometry(w, PY - BY, 0.36, 8, 1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + 0.5;
      const v = p.getY(i) / (PY - BY) + 0.5;
      const zug = 1 - Math.pow(Math.max(0, 0.42 - Math.abs(v - 0.42)) / 0.42, 2) * 0.45;
      p.setX(i, p.getX(i) * zug);
      p.setZ(i, p.getZ(i) + Math.sin(u * Math.PI * 6) * 0.05);
    }
    g.computeVertexNormals();
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i));
    const m = new THREE.Mesh(g, vorhangMat);
    m.position.set((x0 + x1) / 2, (BY + PY) / 2, ZPV + 0.1);
    K.group.add(m);
    block((x0 + x1) / 2, (BY + PY) / 2, ZPV + 0.1, w, PY - BY, 0.4, 0, true);
    const kx = (x0 + x1) / 2;
    ware('zylinder', kx, BY + 2.4, ZPV + 0.34, 0.05, w * 0.55, 0.05, '#d4a93c', 0, 0, Math.PI / 2);
    ware('kugel', kx + (x0 < 0 ? 0.35 : -0.35), BY + 2.3, ZPV + 0.34, 0.1, 0.14, 0.1, '#d4a93c');
    ware('kegel', kx + (x0 < 0 ? 0.35 : -0.35), BY + 2.05, ZPV + 0.34, 0.12, 0.3, 0.12, '#d4a93c');
  };
  vorhang(-PX, -PX + 1.7);
  vorhang(PX - 1.7, PX);
  const volant = (() => {
    const w = 2 * PX, h = 0.85;
    const g = new THREE.PlaneGeometry(w, h, 32, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + 0.5;
      if (p.getY(i) < 0) p.setY(i, p.getY(i) + 0.22 * (1 - Math.abs(Math.sin(u * Math.PI * 8))));
      p.setZ(i, Math.sin(u * Math.PI * 16) * 0.04);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, vorhangMat);
    m.position.set(0, PY - h / 2 + 0.05, ZPV + 0.3);
    K.group.add(m);
    return m;
  })();
  volant.userData.keinProbe = false;
  deko(0, PY - 0.02, ZPV + 0.34, 2 * PX, 0.06, 0.06, goldMat);

  const buehnenbild = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 6.35, 48, 18), texMat(buehnenbildTex));
  buehnenbild.position.set(0, BY + 3.18, ZBH + 0.32);
  K.group.add(buehnenbild);
  deko(0, BY + 3.18, ZBH + 0.2, 16.4, 6.45, 0.1, holzMat);
  block(0, BY + 3.18, ZBH + 0.26, 16.4, 6.45, 0.12, 0, false);

  const girlande = (ax, ay, az, bx, by, bz, durchhang, schleifen) => {
    const n = Math.max(6, Math.round(Math.hypot(bx - ax, bz - az) / 0.3));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push(new THREE.Vector3(ax + (bx - ax) * t, ay + (by - ay) * t - durchhang * Math.sin(Math.PI * t), az + (bz - az) * t));
    }
    const kurve = new THREE.CatmullRomCurve3(pts);
    K.group.add(new THREE.Mesh(new THREE.TubeGeometry(kurve, n, 0.085, 4, false), gruenMat));
    if (schleifen !== false) {
      for (const t of [0, 1]) {
        const p = kurve.getPoint(t);
        ware('quader', p.x, p.y + 0.02, p.z, 0.16, 0.1, 0.06, '#c0232f', 0, Math.atan2(bx - ax, bz - az) + Math.PI / 2, 0.5);
        ware('quader', p.x, p.y + 0.02, p.z, 0.16, 0.1, 0.06, '#c0232f', 0, Math.atan2(bx - ax, bz - az) + Math.PI / 2, -0.5);
        ware('kegel', p.x, p.y - 0.13, p.z, 0.05, 0.18, 0.03, '#c0232f', 0, Math.atan2(bx - ax, bz - az) + Math.PI / 2, 0);
      }
      const m = kurve.getPoint(0.5);
      ware('kugel', m.x, m.y - 0.1, m.z, 0.07, 0.07, 0.07, '#d4a93c');
    }
  };
  const girlandenReihe = (ax, az, bx, bz, y, feld) => {
    const l = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(l / (feld || 1.6)));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      girlande(ax + (bx - ax) * t0, y, az + (bz - az) * t0, ax + (bx - ax) * t1, y, az + (bz - az) * t1, 0.22, true);
    }
  };
  girlandenReihe(-XL, ZL1 - 0.03, XL, ZL1 - 0.03, RY + 0.95);
  girlandenReihe(-XL, ZO1 - 0.03, XL, ZO1 - 0.03, OY + 0.85);
  girlandenReihe(-12.3, 13.03, 12.3, 13.03, RY + 0.95);
  for (const s of [-1, 1]) {
    girlandenReihe(s * (XL - 0.03), ZL0, s * (XL - 0.03), ZL1, RY + 0.95);
    girlandenReihe(s * (XL - 0.03), ZL0, s * (XL - 0.03), ZO1, OY + 0.85);
  }
  girlandenReihe(-PX - 0.7, ZPH + 0.3, PX + 0.7, ZPH + 0.3, PY + 0.85, 2.1);

  const sitzTex = glatt(K.canvasTex(64, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, '#4a0a10');
    g.addColorStop(0.1, '#8e1520');
    g.addColorStop(0.5, '#9c1a26');
    g.addColorStop(0.9, '#8e1520');
    g.addColorStop(1, '#4a0a10');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#241008';
    c.fillRect(0, 0, 2, 64);
    c.fillRect(62, 0, 2, 64);
    c.fillStyle = 'rgba(0,0,0,0.16)';
    for (const x of [20, 32, 44]) c.fillRect(x, 10, 1, 44);
  }));
  const sitzMat = texMat(sitzTex, { roughness: 0.9 });
  const leiste = (x0, x1, y, z, h, d, mat, n) => {
    const g = new THREE.BoxGeometry(x1 - x0, h, d, n, 1, 1);
    const uv = g.attributes.uv;
    const nrm = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) if (Math.abs(nrm.getX(i)) < 0.5) uv.setX(i, uv.getX(i) * n);
    const m = new THREE.Mesh(g, mat);
    m.position.set((x0 + x1) / 2, y, z);
    K.group.add(m);
    return m;
  };
  const sitzReihe = (x0, x1, z, y) => {
    const n = Math.round((x1 - x0) / 0.6);
    leiste(x0 + 0.04, x1 - 0.04, y + 0.2, z - 0.02, 0.4, 0.42, holzDunkelMat, n);
    leiste(x0 + 0.02, x1 - 0.02, y + 0.45, z - 0.04, 0.12, 0.48, sitzMat, n);
    leiste(x0, x1, y + 0.8, z + 0.23, 0.66, 0.1, sitzMat, n);
    for (let i = 0; i <= n; i++) deko(x0 + i * 0.6, y + 0.6, z - 0.02, 0.07, 0.08, 0.5, holzDunkelMat);
    block((x0 + x1) / 2, y + 0.255, z - 0.03, x1 - x0, 0.51, 0.5, 0, false);
    block((x0 + x1) / 2, y + 0.585, z + 0.23, x1 - x0, 1.17, 0.12, 0, false);
  };
  for (let r = 8; r >= 0; r--) {
    const z = 0.5 + r;
    sitzReihe(-8.2, -1.0, z, 0);
    sitzReihe(1.0, 8.2, z, 0);
  }
  for (let r = 2; r >= 0; r--) {
    const z = 7.0 + r * 1.2;
    sitzReihe(-9.4, -1.0, z, RY);
    sitzReihe(1.0, 9.4, z, RY);
  }
  for (const [x0, x1, z0, z1, h] of [[-1.0, 1.0, ZAP, 9.5, 0.012], [-XW, XW, 9.5, ZFV, 0.014]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), teppichMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, h, (z0 + z1) / 2);
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, (x1 - x0) / 2), uv.getY(i) * (z1 - z0) / 2);
    m.userData.boden = true;
    m.userData.einzeln = true;
    K.group.add(m);
  }

  const leuchter = (x, y, z, ry, k) => {
    const T = platz(x, z, ry);
    deko(x, y, z, 0.2, 0.34, 0.04, goldMat, ry);
    for (const lx of [-0.16, 0.16]) {
      const [ax, az] = T(lx, 0.14);
      ware('zylinder', ax, y + 0.02, az, 0.035, 0.08, 0.035, '#d4a93c');
      ware('zylinder', ax, y + 0.12, az, 0.028, 0.14, 0.028, '#f4ecd8');
      birne(ax, y + 0.23, az, 0xffc873, 0.9);
    }
    const [lx, lz] = T(0, 0.35);
    licht(lx, y + 0.1, lz, k || 3.6, KERZE, 0.8);
  };
  for (const s of [-1, 1]) {
    for (const z of [-2.0, 1.2, 4.4, 7.6]) leuchter(s * (XW - 0.03), 2.2, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 3.8);
    for (const z of [-2.0, 1.2, 4.4]) leuchter(s * (XW - 0.03), RY + 1.9, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 3.2);
    for (const x of [3.2, 8.8]) leuchter(s * x, RY + 1.9, ZFV - 0.03, Math.PI, 3.0);
    for (const z of [ZPH + 0.05]) leuchter(s * 10.9, 2.3, z, 0, 3.4);
  }

  const kerzenPfosten = (x, z) => {
    K.cyl(x, 0.65, z, 0.06, 0.08, 1.3, holzDunkelMat, { seg: 8 });
    deko(x, 1.36, z, 0.2, 0.06, 0.2, goldMat);
    deko(x, 1.52, z, 0.16, 0.26, 0.16, lampenGlas);
    deko(x, 1.68, z, 0.22, 0.06, 0.22, goldMat);
    ware('kegel', x, 1.78, z, 0.13, 0.14, 0.13, '#d4a93c');
    glanzPunkt(x, 1.52, z, 0xffc873);
    licht(x, 1.55, z, 3.0, KERZE, 0.7);
    rolle(x, 0.9, z, 0.12, 1.8, true);
  };
  for (const s of [-1, 1]) {
    for (const z of [0.2, 3.3, 6.4]) kerzenPfosten(s * 8.9, z);
  }

  const kronleuchter = (x, y, z, r, n) => {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 6, 28), goldMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(r * 0.55, 0.04, 6, 20), goldMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.55;
    g.add(ring2);
    const stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, DS - y, 6), goldMat);
    stiel.position.y = (DS - y) / 2;
    g.add(stiel);
    const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), goldMat);
    kugel.position.y = -0.25;
    g.add(kugel);
    flach(g, x, y, z, 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      ware('zylinder', px, y + 0.1, pz, 0.035, 0.18, 0.035, '#f4ecd8');
      birne(px, y + 0.24, pz, 0xffcf7a, 1.1);
      ware('kugel', px, y - 0.16, pz, 0.04, 0.07, 0.04, '#f2f4ff');
    }
    for (let i = 0; i < Math.round(n / 2); i++) {
      const a = (i / Math.round(n / 2)) * Math.PI * 2 + 0.3;
      const px = x + Math.cos(a) * r * 0.55, pz = z + Math.sin(a) * r * 0.55;
      ware('zylinder', px, y + 0.65, pz, 0.03, 0.16, 0.03, '#f4ecd8');
      birne(px, y + 0.78, pz, 0xffcf7a, 1.0);
    }
  };
  kronleuchter(0, 7.1, 3.2, 1.45, 18);
  licht(0, 6.8, 3.2, 12.5, WARM, 1.05);
  for (const x of [-6.5, 6.5]) {
    kronleuchter(x, 5.6, 15.4, 0.9, 10);
    licht(x, 5.3, 15.4, 8, WARM, 0.95);
  }

  for (let i = -3; i <= 3; i++) {
    const x = i * 2.3;
    ware('zylinder', x, BY + 0.06, ZAP - 0.15, 0.09, 0.12, 0.09, '#2a2a2e');
    birne(x, BY + 0.16, ZAP - 0.15, 0xffe2a8, 1.0);
  }
  for (const x of [-5, 0, 5]) licht(x, BY + 0.5, ZAP - 0.4, 4.5, BUEHNE, 0.7);
  licht(0, 7.5, -9.0, 10.5, BUEHNE, 0.95);
  licht(-4.5, 5.5, -7.0, 6.5, BUEHNE, 0.45);
  licht(4.5, 5.5, -7.0, 6.5, BUEHNE, 0.45);

  const buehnenBaum = baueTannenbaum({ hoehe: 5.0, topf: false, grob: true, leucht: 2.0, lichtAnzahl: 70, sternLeucht: 1.3, lichtFarben: [0xffe2a0, 0xffd27a, 0xffe9c0], kugelFarben: [0xd62b2b, 0xf2b632, 0xe9e2d0, 0x2f6fd6, 0xd62b2b] });
  const bb = flach(buehnenBaum, 4.4, BY, -10.4, 0.4);
  bb.liste.forEach((p, i) => glanzPunkt(p.x, p.y, p.z, bb.farben[i]));
  rolle(4.4, BY + 1.5, -10.4, 2.0, 3.0, true);
  licht(4.4, BY + 2.2, -10.4, 4.5, WARM, 0.55);

  for (const s of [-1, 1]) {
    for (const z of [-1.8, 4.4]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.4), nachtMat);
      m.position.set(s * (XW - 0.02), 8.35, z);
      m.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      K.group.add(m);
      deko(s * (XW - 0.05), 8.35, z, 0.06, 2.5, 0.08, holzDunkelMat);
      deko(s * (XW - 0.05), 8.35, z, 0.06, 0.08, 1.6, holzDunkelMat);
      deko(s * (XW - 0.08), 7.12, z, 0.14, 0.06, 1.7, cremeMat);
      licht(s * (XW - 1.5), 7.8, z, 4.0, MOND, 0.3);
    }
  }

  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const ZYL = new THREE.CylinderGeometry(1, 1, 1, 8);
  const KUG = new THREE.SphereGeometry(1, 8, 6);
  const KEG = new THREE.ConeGeometry(1, 1, 8);
  const teil = (g, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    g.add(m);
    return m;
  };
  const hautMat = matFor('#f1c9a5', 0.8);
  const weissMat = matFor('#f4f1ea', 0.9);
  const rotMat = matFor('#b3202a', 0.8);
  const blauMat = matFor('#22306b', 0.8);
  const schwarzGlanz = matFor('#151517', 0.5);
  const grauMat = matFor('#7a7c84', 0.9);
  const hellgrauMat = matFor('#b7b9c0', 0.9);
  const rosaMat = matFor('#e89aa8', 0.8);
  const silberMat = matFor('#c9ccd3', 0.35, { metalness: 0.4 });
  const kupferMat = matFor('#b8693a', 0.35, { metalness: 0.4 });

  const soldat = (x, y, z, ry, h, rock, hose, huete) => {
    const g = new THREE.Group();
    const k = h / 2.8;
    const R = matFor(rock, 0.8), H = matFor(hose, 0.8);
    for (const s of [-1, 1]) {
      teil(g, BOX, schwarzGlanz, s * 0.16, 0.14, 0.03, 0.2, 0.28, 0.34);
      teil(g, ZYL, H, s * 0.15, 0.59, 0, 0.09, 0.62, 0.09);
      teil(g, ZYL, goldMat, s * 0.33, 1.72, 0, 0.11, 0.06, 0.11);
      teil(g, ZYL, R, s * 0.37, 1.42, 0, 0.07, 0.56, 0.07, 0, 0, s * 0.12);
      teil(g, KUG, weissMat, s * 0.41, 1.12, 0.02, 0.08, 0.08, 0.08);
      teil(g, BOX, matFor('#111111'), s * 0.09, 2.03, 0.185, 0.05, 0.05, 0.02);
      teil(g, BOX, matFor('#111111'), s * 0.09, 2.1, 0.185, 0.1, 0.025, 0.02);
      teil(g, ZYL, matFor('#e0707a', 0.8), s * 0.13, 1.95, 0.18, 0.05, 0.01, 0.05, Math.PI / 2, 0, 0);
      teil(g, BOX, weissMat, s * 0.22, 1.98, -0.02, 0.06, 0.34, 0.34);
      for (const b of [1.28, 1.42, 1.56]) teil(g, BOX, goldMat, s * 0.1, b, 0.195, 0.05, 0.05, 0.02);
    }
    teil(g, BOX, R, 0, 1.0, 0, 0.62, 0.26, 0.42);
    teil(g, BOX, R, 0, 1.42, 0, 0.56, 0.6, 0.38);
    teil(g, BOX, matFor('#111111'), 0, 1.14, 0, 0.58, 0.07, 0.4);
    teil(g, BOX, goldMat, 0, 1.14, 0.205, 0.1, 0.07, 0.02);
    for (const s of [-1, 1]) teil(g, BOX, weissMat, 0, 1.42, 0.195, 0.07, 0.72, 0.02, 0, 0, s * 0.55);
    teil(g, BOX, goldMat, 0, 1.72, 0, 0.3, 0.06, 0.26);
    teil(g, BOX, hautMat, 0, 1.96, 0, 0.4, 0.42, 0.36);
    teil(g, BOX, weissMat, 0, 1.8, 0.17, 0.38, 0.2, 0.08);
    teil(g, BOX, weissMat, 0, 1.9, 0.2, 0.26, 0.06, 0.05);
    teil(g, BOX, matFor('#111111'), 0, 1.84, 0.215, 0.18, 0.04, 0.02);
    teil(g, BOX, hautMat, 0, 1.97, 0.2, 0.07, 0.08, 0.05);
    teil(g, ZYL, schwarzGlanz, 0, 2.42, 0, 0.24, 0.46, 0.24);
    teil(g, ZYL, goldMat, 0, 2.22, 0, 0.245, 0.06, 0.245);
    teil(g, BOX, goldMat, 0, 2.4, 0.24, 0.14, 0.14, 0.02, 0, 0, Math.PI / 4);
    if (huete) teil(g, KEG, matFor(huete, 0.8), 0, 2.74, 0, 0.08, 0.26, 0.08);
    g.scale.setScalar(k);
    flach(g, x, y, z, ry);
    const T = platz(x, z, ry);
    const [bx, bz] = T(0, 0);
    block(bx, y + h * 0.48, bz, 0.72 * k * 1.1, h * 0.96, 0.5 * k * 1.1, ry, false);
  };
  soldat(-1.6, BY, -8.4, 0.25, 2.8, '#b3202a', '#22306b', '#d62b2b');
  soldat(-3.6, BY, -12.7, 0.1, 1.7, '#b3202a', '#22306b', null);
  soldat(-2.4, BY, -12.7, 0, 1.7, '#2a4ea3', '#b3202a', null);
  soldat(-1.2, BY, -12.7, -0.1, 1.7, '#1f6b3a', '#f4f1ea', null);

  const maeusekoenig = (x, y, z, ry) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      teil(g, KUG, grauMat, s * 0.16, 0.08, 0.08, 0.12, 0.08, 0.2);
      teil(g, ZYL, grauMat, s * 0.15, 0.32, 0, 0.08, 0.44, 0.08);
      teil(g, KUG, grauMat, s * 0.26, 1.98, 0, 0.2, 0.2, 0.06);
      teil(g, KUG, rosaMat, s * 0.26, 1.98, 0.035, 0.13, 0.13, 0.04);
      teil(g, KUG, matFor('#d0202a', 0.5), s * 0.1, 1.78, 0.25, 0.04, 0.04, 0.04);
      teil(g, ZYL, grauMat, s * 0.38, 1.18, 0.05, 0.07, 0.5, 0.07, 0.3, 0, s * 0.35);
      for (const w of [-1, 1]) teil(g, BOX, matFor('#222222'), s * 0.14, 1.66 + w * 0.02, 0.42, 0.22, 0.01, 0.01, 0, 0, w * s * 0.15);
    }
    teil(g, ZYL, grauMat, 0, 0.88, 0, 0.34, 0.72, 0.34);
    teil(g, KUG, grauMat, 0, 1.24, 0, 0.35, 0.3, 0.33);
    teil(g, KUG, hellgrauMat, 0, 0.95, 0.2, 0.24, 0.32, 0.18);
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.6, 1.3, 14, 1, true, Math.PI * 0.5, Math.PI), matFor('#8a1622', 0.9));
    cape.material.side = THREE.DoubleSide;
    cape.position.set(0, 0.92, -0.04);
    g.add(cape);
    teil(g, new THREE.TorusGeometry(0.32, 0.08, 6, 16), weissMat, 0, 1.45, 0, 1, 1, 1, Math.PI / 2, 0, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      teil(g, BOX, matFor('#111111'), Math.cos(a) * 0.33, 1.47, Math.sin(a) * 0.33, 0.03, 0.04, 0.03);
    }
    teil(g, KUG, grauMat, 0, 1.72, 0, 0.3, 0.28, 0.3);
    teil(g, KEG, grauMat, 0, 1.68, 0.36, 0.14, 0.34, 0.14, Math.PI / 2, 0, 0);
    teil(g, KUG, rosaMat, 0, 1.68, 0.54, 0.05, 0.05, 0.05);
    teil(g, new THREE.CylinderGeometry(0.2, 0.2, 0.16, 12, 1, true), goldMat, 0, 2.02, 0, 1, 1, 1);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      teil(g, KEG, goldMat, Math.cos(a) * 0.19, 2.16, Math.sin(a) * 0.19, 0.04, 0.12, 0.04);
    }
    teil(g, BOX, silberMat, 0.5, 1.5, 0.3, 0.04, 1.0, 0.02, 0.2, 0, -0.5);
    teil(g, BOX, goldMat, 0.4, 1.12, 0.2, 0.2, 0.05, 0.05, 0.2, 0, -0.5);
    const schwanz = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.5, -0.3), new THREE.Vector3(0.1, 0.15, -0.7), new THREE.Vector3(-0.3, 0.1, -1.0), new THREE.Vector3(-0.5, 0.35, -1.2)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(schwanz, 10, 0.035, 5, false), rosaMat));
    g.scale.setScalar(1.08);
    flach(g, x, y, z, ry);
    block(x, y + 1.1, z, 0.9, 2.2, 0.8, ry, false);
  };
  maeusekoenig(-5.0, BY, -9.9, 0.5);

  const standuhr = (x, y, z, ry) => {
    const g = new THREE.Group();
    const dunkel = matFor('#3b2416', 0.8);
    teil(g, BOX, dunkel, 0, 0.25, 0, 0.8, 0.5, 0.52);
    teil(g, BOX, dunkel, 0, 1.25, 0, 0.62, 1.5, 0.42);
    teil(g, BOX, matFor('#1a1512', 0.5), 0, 1.25, 0.215, 0.34, 1.0, 0.02);
    teil(g, ZYL, goldMat, 0, 1.0, 0.23, 0.12, 0.02, 0.12, Math.PI / 2, 0, 0);
    teil(g, BOX, goldMat, 0, 1.4, 0.23, 0.02, 0.6, 0.02);
    teil(g, BOX, dunkel, 0, 2.4, 0, 0.8, 0.8, 0.52);
    teil(g, ZYL, matFor('#efe6cf', 0.8), 0, 2.4, 0.27, 0.28, 0.02, 0.28, Math.PI / 2, 0, 0);
    teil(g, new THREE.TorusGeometry(0.28, 0.03, 6, 20), goldMat, 0, 2.4, 0.28, 1, 1, 1);
    teil(g, BOX, matFor('#111111'), 0.06, 2.46, 0.29, 0.03, 0.16, 0.01, 0, 0, -0.6);
    teil(g, BOX, matFor('#111111'), -0.04, 2.36, 0.29, 0.03, 0.12, 0.01, 0, 0, 1.9);
    teil(g, BOX, dunkel, 0, 2.9, 0, 0.9, 0.2, 0.58);
    for (const s of [-1, 1]) teil(g, KUG, goldMat, s * 0.38, 3.05, 0, 0.06, 0.06, 0.06);
    teil(g, KUG, matFor('#7a5230', 0.9), 0, 3.18, 0, 0.17, 0.2, 0.15);
    teil(g, KUG, matFor('#7a5230', 0.9), 0, 3.42, 0.02, 0.14, 0.13, 0.13);
    for (const s of [-1, 1]) {
      teil(g, KUG, matFor('#f2c14e', 0.5), s * 0.06, 3.44, 0.13, 0.045, 0.045, 0.02);
      teil(g, KEG, matFor('#7a5230', 0.9), s * 0.09, 3.56, 0, 0.03, 0.1, 0.03);
    }
    flach(g, x, y, z, ry);
    block(x, y + 1.5, z, 0.9, 3.0, 0.6, ry, true);
  };
  standuhr(-8.6, BY, -12.2, 0.35);

  const geschenk = (x, y, z, b, h, t, ry, farbe, band, fest) => {
    const k = Math.min(b, t);
    ware('quader', x, y + h / 2, z, b, h, t, farbe, 0, ry);
    ware('quader', x, y + h / 2, z, b + 0.012, h + 0.012, k * 0.16, band, 0, ry);
    ware('quader', x, y + h / 2, z, k * 0.16, h + 0.012, t + 0.012, band, 0, ry);
    const T = platz(x, z, ry);
    for (const s of [-1, 1]) {
      const [bx, bz] = T(s * k * 0.13, 0);
      ware('ring', bx, y + h + k * 0.1, bz, k * 0.14, k * 0.12, k * 0.14, band, 0, ry, s * 0.75);
    }
    if (fest) block(x, y + h / 2, z, b, h, t, ry, h > 0.6);
  };
  for (const [x, z, b, h, ry, f, bd] of [[3.6, -9.4, 0.7, 0.55, 0.3, '#2f6fd6', '#f2c14e'], [4.8, -9.0, 0.5, 0.4, -0.4, '#d62b2b', '#f4efe4'], [5.7, -9.6, 0.6, 0.5, 0.6, '#f2c14e', '#d62b2b'], [5.6, -11.3, 0.6, 0.7, -0.2, '#2e7d3c', '#f2c14e'], [3.2, -11.0, 0.5, 0.35, 0.9, '#8a3ffc', '#f4efe4']]) {
    geschenk(x, BY, z, b, h, b, ry, f, bd, false);
  }
  geschenk(3.6, BY + 0.55, -9.4, 0.34, 0.28, 0.34, 0.2, '#f4efe4', '#d62b2b', false);

  const trommel = (x, y, z) => {
    K.cyl(x, y + 0.3, z, 0.46, 0.46, 0.5, matFor('#c0232f', 0.6), { seg: 16 });
    for (const h of [0.06, 0.54]) K.cyl(x, y + h, z, 0.48, 0.48, 0.08, goldMat, { seg: 16 });
    K.cyl(x, y + 0.585, z, 0.44, 0.44, 0.01, weissMat, { seg: 16 });
    for (const s of [-1, 1]) ware('zylinder', x + s * 0.1, y + 0.64, z, 0.02, 0.7, 0.02, '#e8d9b8', Math.PI / 2, s * 0.5, 0);
    rolle(x, y + 0.3, z, 0.48, 0.6, false);
  };
  trommel(-3.3, BY, -6.6);

  const tanneForm = new THREE.Shape();
  tanneForm.moveTo(0, 3.6);
  tanneForm.lineTo(0.7, 2.5);
  tanneForm.lineTo(0.35, 2.5);
  tanneForm.lineTo(1.0, 1.4);
  tanneForm.lineTo(0.5, 1.4);
  tanneForm.lineTo(1.25, 0.3);
  tanneForm.lineTo(0.12, 0.3);
  tanneForm.lineTo(0.12, 0);
  tanneForm.lineTo(-0.12, 0);
  tanneForm.lineTo(-0.12, 0.3);
  tanneForm.lineTo(-1.25, 0.3);
  tanneForm.lineTo(-0.5, 1.4);
  tanneForm.lineTo(-1.0, 1.4);
  tanneForm.lineTo(-0.35, 2.5);
  tanneForm.lineTo(-0.7, 2.5);
  tanneForm.closePath();
  const tanneGeo = new THREE.ExtrudeGeometry(tanneForm, { depth: 0.06, bevelEnabled: false });
  for (const s of [-1, 1]) {
    for (const [z, sk] of s < 0 ? [[-6.2, 1.0], [-9.0, 0.9], [-12.2, 1.05]] : [[-6.2, 1.0], [-13.2, 1.05]]) {
      const x = s * 7.0;
      const dr = s > 0 ? -0.61 : 0.61;
      statisch(tanneGeo, x, BY, z, sk, sk, sk, matFor('#1d4a33', 0.9), 0, dr, 0);
      for (const [yy, w] of [[2.5, 0.9], [1.4, 1.3], [0.3, 1.6]]) {
        ware('quader', x, BY + yy * sk + 0.02, z, w * sk, 0.05, 0.08, '#eef3fb', 0, dr);
      }
      block(x, BY + 1.8 * sk, z, 2.2 * sk, 3.6 * sk, 0.14, dr, true);
    }
  }

  for (const x of [-6, -2, 2, 6]) {
    ware('zylinder', x, PY + 0.25, ZPV + 0.6, 0.14, 0.3, 0.14, '#1d1b20', 0.6, 0, 0);
    birne(x, PY + 0.12, ZPV + 0.72, 0xfff0c8, 1.4);
  }
  licht(0, 6.2, -8.0, 12.5, BUEHNE, 1.1);
  licht(-5.2, 3.8, -8.5, 6.0, BUEHNE, 0.55);
  licht(0, 3.2, -12.6, 7.0, [0.55, 0.66, 1.0], 0.4);

  {
    const tb = 2.2, th = 2.9, zt = ZS - 0.035;
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? 0 : -tb / 2, x1 = s > 0 ? tb / 2 : 0;
      const mx = (x0 + x1) / 2, bw = x1 - x0;
      const glas = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.28, 1.6), nachtMat);
      glas.position.set(mx, 1.92, ZS - 0.045);
      glas.rotation.y = Math.PI;
      K.group.add(glas);
      deko(mx, 0.575, zt, bw, 1.15, 0.05, holzDunkelMat);
      deko(mx, 2.8, zt, bw, 0.2, 0.05, holzDunkelMat);
      for (const x of [x0 + 0.075, x1 - 0.075]) deko(x, 1.925, zt, 0.15, 1.55, 0.05, holzDunkelMat);
      deko(mx, 1.95, zt + 0.005, bw - 0.28, 0.04, 0.03, holzDunkelMat);
      for (const y of [0.24, 0.96]) deko(mx, y, zt - 0.03, bw - 0.4, 0.03, 0.01, goldMat);
      for (const x of [x0 + 0.2, x1 - 0.2]) deko(x, 0.6, zt - 0.03, 0.03, 0.75, 0.01, goldMat);
      deko(mx, 0.07, zt - 0.03, bw - 0.12, 0.12, 0.01, goldMat);
      deko(s > 0 ? x0 + 0.11 : x1 - 0.11, 1.3, zt - 0.06, 0.04, 0.5, 0.04, goldMat);
    }
    deko(0, th / 2, zt - 0.005, 0.03, th, 0.06, holzDunkelMat);
    for (const s of [-1, 1]) deko(s * (tb / 2 + 0.08), (th + 0.16) / 2, ZS - 0.05, 0.16, th + 0.16, 0.1, goldMat);
    deko(0, th + 0.08, ZS - 0.05, tb + 0.32, 0.16, 0.1, goldMat);
    deko(0, th + 0.26, ZS - 0.07, tb + 0.6, 0.12, 0.14, cremeMat);
  }
  for (const x of [-5.9, 5.9]) plakat(x, 2.2, ZS - 0.04, Math.PI, x < 0 ? 0 : 1);
  for (const x of [-5.3, 5.3]) plakat(x, 1.8, ZFH + 0.06, 0, x < 0 ? 2 : 3);
  {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, ZS - ZFH), teppichMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.012, (ZS + ZFH) / 2);
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * (ZS - ZFH) / 2);
    m.userData.boden = true;
    m.userData.einzeln = true;
    K.group.add(m);
  }
  const theke = (x0, x1, z) => {
    const m = flaeche((x0 + x1) / 2, 0.52, z, x1 - x0, 1.04, 0.6, holzDunkelMat, 0.6);
    weltUV(m, 1.2);
    deko((x0 + x1) / 2, 1.08, z, x1 - x0 + 0.1, 0.06, 0.7, cremeMat);
    deko((x0 + x1) / 2, 0.95, z - 0.31, x1 - x0, 0.04, 0.02, goldMat);
    deko((x0 + x1) / 2, 0.1, z - 0.31, x1 - x0, 0.04, 0.02, goldMat);
    block((x0 + x1) / 2, 0.555, z, x1 - x0, 1.11, 0.6, 0, false);
  };
  const TK = 16.8;
  theke(-11.6, -6.6, TK);
  theke(6.6, 11.6, TK);
  for (const [x, i, w] of [[-9.1, 1, 2.2], [7.85, 2, 2.0], [10.35, 3, 2.0]]) {
    schild(x, 2.95, ZS - 0.04, Math.PI, w, 0.26, i);
    deko(x, 2.95, ZS - 0.02, w + 0.1, 0.34, 0.03, goldMat);
  }
  const MANTEL = ['#2b3a67', '#6b1d24', '#3b5a3a', '#c8a66b', '#4a4a4f', '#d9d2c4', '#a53b2a', '#1f2a44', '#7a5a8a', '#2e6f6a'];
  for (const [z, n0] of [[18.2, 0]]) {
    ware('zylinder', -9.1, 1.85, z, 0.025, 4.8, 0.025, '#d4a93c', 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) ware('zylinder', -9.1 + s * 2.4, 0.93, z, 0.03, 1.86, 0.03, '#d4a93c');
    for (let i = 0; i < 11; i++) {
      const x = -11.3 + i * 0.44 + (rnd() - 0.5) * 0.08;
      const f = MANTEL[(i + n0) % MANTEL.length];
      const lang = 0.9 + rnd() * 0.35;
      ware('quader', x, 1.8 - lang / 2, z, 0.14, lang, 0.46, f, 0, rnd() * 0.2 - 0.1);
      ware('quader', x, 1.7, z, 0.16, 0.1, 0.4, f, 0, 0);
    }
    block(-9.1, 0.95, (z - 0.26 + ZS) / 2, 4.9, 1.9, ZS - z + 0.26, 0, true);
  }
  for (let i = 0; i < 6; i++) {
    const x = -11.2 + i * 0.85;
    ware('zylinder', x, 2.25, 18.3, 0.16, 0.12, 0.16, MANTEL[(i * 3) % MANTEL.length]);
    ware('zylinder', x, 2.2, 18.3, 0.24, 0.02, 0.24, MANTEL[(i * 3) % MANTEL.length]);
  }
  deko(-9.1, 2.15, 18.3, 5.2, 0.05, 0.36, holzDunkelMat);
  for (let i = 0; i < 9; i++) {
    const x = 7.1 + i * 0.52;
    const f = ['#f06a9a', '#7ad3c2', '#f2c14e', '#e94f4f', '#b9a4ff'][i % 5];
    ware('zylinder', x, 1.33, 18.3, 0.14, 0.3, 0.14, '#dfe8f0');
    ware('kugel', x, 1.28, 18.3, 0.1, 0.12, 0.1, f);
    ware('zylinder', x, 1.52, 18.3, 0.09, 0.06, 0.09, '#d4a93c');
    ware('zylinder', x, 1.93, 18.3, 0.14, 0.3, 0.14, '#dfe8f0');
    ware('kugel', x, 1.88, 18.3, 0.1, 0.12, 0.1, ['#e94f4f', '#f2c14e', '#7ad3c2', '#f06a9a', '#b9a4ff'][i % 5]);
  }
  for (const y of [1.15, 1.75]) deko(9.25, y, 18.3, 5.0, 0.04, 0.4, holzDunkelMat);
  block(9.25, 1.1, 18.3, 5.0, 2.2, 0.4, 0, false);
  K.cyl(10.8, 1.3, TK - 0.05, 0.18, 0.2, 0.44, kupferMat, { seg: 12 });
  rolle(10.8, 1.32, TK - 0.05, 0.21, 0.46, true);
  ware('kugel', 10.8, 1.54, TK - 0.05, 0.1, 0.06, 0.1, '#d4a93c');
  for (let i = 0; i < 6; i++) ware('zylinder', 7.2 + i * 0.3, 1.16, TK - 0.1, 0.05, 0.1, 0.05, ['#c0392b', '#f4efe4', '#2e7d3c'][i % 3]);
  ware('quader', 8.3, 1.22, TK - 0.05, 0.5, 0.22, 0.34, '#2a2a2e');
  for (let i = 0; i < 4; i++) {
    ware('zylinder', 9.3 + i * 0.28, 1.13, TK, 0.1, 0.03, 0.1, '#f4efe4');
    ware('quader', 9.3 + i * 0.28, 1.16, TK, 0.12, 0.02, 0.07, '#8a5226', 0, i);
  }

  for (const x of [-3.7, 3.7]) {
    const baum = baueTannenbaum({ hoehe: 3.4, topf: true, grob: true, leucht: 1.8, lichtAnzahl: 36, sternLeucht: 1.2, kugelFarben: [0xd62b2b, 0xf2b632, 0xe9e2d0] });
    const fb = flach(baum, x, 0, 14.4, x * 0.3);
    fb.liste.forEach((p, i) => glanzPunkt(p.x, p.y, p.z, fb.farben[i]));
    rolle(x, 1.0, 14.4, 1.25, 2.0, true);
    licht(x, 1.6, 14.4, 3.4, WARM, 0.55);
    geschenk(x + 0.55, 0, 14.75, 0.42, 0.34, 0.42, 0.4, '#d62b2b', '#f2c14e', false);
    geschenk(x - 0.5, 0, 14.1, 0.36, 0.28, 0.36, -0.3, '#2f6fd6', '#f4efe4', false);
  }
  for (const s of [-1, 1]) {
    soldat(s * 5.6, 0, 17.6, Math.PI, 1.9, '#b3202a', '#22306b', '#d62b2b');
    const kx = s * 5.0;
    for (const z of [16.8, 15.6, 14.4]) {
      ware('zylinder', kx, 0.48, z, 0.05, 0.95, 0.05, '#d4a93c');
      ware('kugel', kx, 0.98, z, 0.07, 0.07, 0.07, '#d4a93c');
      ware('zylinder', kx, 0.03, z, 0.18, 0.06, 0.18, '#d4a93c');
    }
    for (const [za, zb] of [[16.8, 15.6], [15.6, 14.4]]) {
      const kurve = new THREE.CatmullRomCurve3([new THREE.Vector3(kx, 0.9, za), new THREE.Vector3(kx, 0.72, (za + zb) / 2), new THREE.Vector3(kx, 0.9, zb)]);
      K.group.add(new THREE.Mesh(new THREE.TubeGeometry(kurve, 6, 0.03, 5, false), samtMat));
    }
  }
  const weihnachtsstern = (x, z) => {
    K.cyl(x, 0.2, z, 0.2, 0.16, 0.4, matFor('#c9a04a', 0.5), { seg: 10 });
    ware('kugel', x, 0.52, z, 0.26, 0.2, 0.26, '#1f5a33');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ware('quader', x + Math.cos(a) * 0.17, 0.66, z + Math.sin(a) * 0.17, 0.2, 0.03, 0.09, '#c8202c', 0.2, -a, 0);
    }
    ware('kugel', x, 0.7, z, 0.04, 0.04, 0.04, '#f2c14e');
    rolle(x, 0.35, z, 0.26, 0.7, false);
  };
  for (const [x, z] of [[-5.95, 14.9], [5.95, 14.9], [-11.9, 12.0], [11.9, 12.0], [-1.9, 12.0], [1.9, 12.0]]) weihnachtsstern(x, z);
  for (const s of [-1, 1]) {
    for (const z of [14.2, 16.6]) leuchter(s * (XW - 0.03), 4.6, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 3.4);
  }
  for (const x of [-5.9, 5.9]) leuchter(x, 3.4, ZS - 0.03, Math.PI, 3.0);
  const pilaster = (x, z, ry, h) => {
    deko(x, h / 2, z, 0.5, h, 0.12, cremeMat, ry);
    block(x, h / 2, z, 0.62, h, 0.18, ry, true);
    deko(x, 0.15, z, 0.62, 0.3, 0.18, goldMat, ry);
    deko(x, h - 0.12, z, 0.64, 0.24, 0.18, goldMat, ry);
    for (const dx of [-0.12, 0, 0.12]) {
      const [px, pz] = platz(x, z, ry)(dx, 0.065);
      deko(px, h / 2, pz, 0.04, h - 0.7, 0.02, matFor('#d8c9a4', 0.8), ry);
    }
  };
  for (const x of [-12.6, -4.5, 4.5, 12.6]) pilaster(x, ZS - 0.06, Math.PI, DF);
  for (const [x0, x1, z, ry] of [[-XW, XW, ZS - 0.05, 0]]) deko((x0 + x1) / 2, 5.0, z, x1 - x0, 0.14, 0.06, goldMat, ry);
  for (const s of [-1, 1]) deko(s * (XW - 0.05), 5.0, (ZFH + ZS) / 2, 0.06, 0.14, ZS - ZFH, goldMat);
  const kranz = baueKranz({ radius: 0.75, grob: true });
  flach(kranz, 0, 4.3, ZS - 0.12, Math.PI);
  ware('quader', 0, 3.62, ZS - 0.2, 0.36, 0.2, 0.08, '#c0232f', 0, 0, 0.5);
  ware('quader', 0, 3.62, ZS - 0.2, 0.36, 0.2, 0.08, '#c0232f', 0, 0, -0.5);
  licht(0, 4.2, ZS - 1.0, 3.0, WARM, 0.5);
  stoppZone(0, ZS - 0.35, 0, -1.05, 1.05, -0.35, 0.35, 3.45, 30);

  for (const s of [-1, 1]) {
    const xw = s * (XW - 0.03);
    for (const z of [-6.4, -9.6, -12.8]) {
      const [lx, lz] = [s * (XW - 0.2), z];
      deko(xw, 2.3, z, 0.04, 0.2, 0.2, eisenMat, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      ware('zylinder', lx, 2.36, lz, 0.1, 0.12, 0.1, '#2a2a2e');
      birne(lx, 2.24, lz, 0xffe0a0, 1.5);
      licht(s * (XW - 1.6), 2.0, z, 5.5, WARM, 0.9);
    }
    schild(s * (XW - 0.03), 1.7, -12.9, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1.1, 0.14, 6);
    deko(s * (XW - 0.04), 1.2, -12.9, 0.04, 0.8, 1.1, matFor('#e8e2d0', 0.9), s > 0 ? 0 : 0);
    for (let i = 0; i < 6; i++) ware('quader', s * (XW - 0.07), 1.45 - i * 0.1, -12.9, 0.01, 0.03, 0.8 - (i % 3) * 0.2, '#333333');
    ware('zylinder', s * (XW - 0.25), 1.2, -5.15, 0.16, 0.26, 0.16, '#c0232f');
    ware('quader', s * (XW - 0.1), 1.35, -5.15, 0.05, 0.04, 0.3, '#2a2a2e');
  }

  deko(0, 5.15, (ZHB + ZHB + 1.2) / 2, 25.6, 0.1, 1.2, eisenMat);
  block(0, 5.15, ZHB + 0.6, 25.6, 0.1, 1.2, 0, false).userData.ohneSchatten = true;
  deko(0, 5.7, ZHB + 1.18, 25.6, 0.05, 0.05, eisenMat);
  deko(0, 6.15, ZHB + 1.18, 25.6, 0.05, 0.05, eisenMat);
  for (let x = -12.6; x <= 12.7; x += 1.4) ware('quader', x, 5.65, ZHB + 1.18, 0.04, 1.0, 0.04, '#2a2a2e');
  block(0, 5.7, ZHB + 1.18, 25.6, 1.0, 0.06, 0, true);
  for (const s of [-1, 1]) {
    const x = s * 13.3;
    for (const dx of [-0.24, 0.24]) ware('quader', x + dx, 2.6, ZHB + 0.15, 0.05, 5.2, 0.05, '#3a3a3e');
    for (let y = 0.3; y < 5.2; y += 0.35) ware('quader', x, y, ZHB + 0.15, 0.48, 0.035, 0.035, '#3a3a3e');
    block(x, 2.6, ZHB + 0.07, 0.6, 5.2, 0.14, 0, false);
    deko(s * 13.0, 5.15, ZHB + 0.6, 0.6, 0.1, 1.2, eisenMat);
    block(s * 13.0, 5.15, ZHB + 0.6, 0.6, 0.1, 1.2, 0, false).userData.ohneSchatten = true;
  }
  for (const x of [-8, 0, 8]) {
    ware('faden', x, 7.0, -17.5, 0.01, 5.0, 0.01, '#2a2a2e');
    ware('kegel', x, 4.45, -17.5, 0.35, 0.3, 0.35, '#2a2a2e', Math.PI, 0, 0);
    birne(x, 4.25, -17.5, 0xfff2d8, 1.8);
    licht(x, 4.0, -17.5, 9.5, ARBEIT, 1.35);
  }
  licht(0, 6.2, -19.6, 9.0, ARBEIT, 0.6);
  const kostuemStange = (x, z, farben) => {
    ware('zylinder', x, 1.85, z, 0.025, 1.7, 0.025, '#9a9aa2', 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      ware('zylinder', x + s * 0.85, 0.95, z, 0.025, 1.8, 0.025, '#9a9aa2');
      ware('quader', x + s * 0.85, 0.05, z, 0.1, 0.06, 0.5, '#2a2a2e');
    }
    farben.forEach((f, i) => {
      const cx = x - 0.72 + i * (1.44 / (farben.length - 1));
      if (f[0] === 't') {
        ware('quader', cx, 1.55, z, 0.1, 0.4, 0.3, f.slice(1), 0, 0.1);
        ware('kegel', cx, 1.28, z, 0.34, 0.2, 0.34, f.slice(1), Math.PI, 0, 0);
      } else if (f[0] === 'm') {
        ware('quader', cx, 1.3, z, 0.18, 1.0, 0.42, '#8a8c92', 0, 0);
        ware('kugel', cx, 1.72, z, 0.12, 0.1, 0.12, '#8a8c92');
        for (const e of [-1, 1]) ware('kugel', cx, 1.8, z + e * 0.1, 0.03, 0.08, 0.06, '#e89aa8');
      } else {
        ware('quader', cx, 1.45, z, 0.14, 0.7, 0.44, f, 0, 0);
        ware('quader', cx, 1.62, z + 0.23, 0.02, 0.3, 0.02, '#d4a93c', 0, 0);
      }
    });
    block(x, 1.0, z, 1.8, 2.0, 0.55, 0, false);
  };
  kostuemStange(-4.6, -18.7, ['t#f4c9d8', 't#ffffff', 't#c9b3e8', 't#a8e0d0', 't#f4c9d8', 't#ffffff']);
  kostuemStange(-7.9, -18.7, ['#b3202a', '#2a4ea3', '#b3202a', '#1f6b3a', '#b3202a', '#2a4ea3']);
  kostuemStange(4.6, -18.7, ['m', 'm', 'm', 'm', 't#b86ad0', 't#b86ad0']);
  kostuemStange(1.0, -16.6, ['t#ffffff', 't#dfe8f5', 't#ffffff', '#f2c14e', 't#dfe8f5', 't#ffffff']);
  for (const x of [9.6, 11.6]) {
    ware('quader', x, 0.74, ZHB + 0.3, 1.4, 0.06, 0.6, '#5e3b25');
    for (const dx of [-0.65, 0.65]) ware('quader', x + dx, 0.37, ZHB + 0.3, 0.06, 0.74, 0.56, '#4a2d1a');
    ware('quader', x, 1.45, ZHB + 0.02, 1.0, 0.8, 0.04, '#d4a93c');
    ware('quader', x, 1.45, ZHB + 0.045, 0.86, 0.66, 0.02, '#9fb6d6');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      birne(x + Math.cos(a) * 0.48, 1.45 + Math.sin(a) * 0.38, ZHB + 0.07, 0xfff0c8, 0.9);
    }
    for (let i = 0; i < 5; i++) ware('zylinder', x - 0.4 + i * 0.2, 0.83, ZHB + 0.55, 0.03, 0.12, 0.03, ['#f06a9a', '#2a2a2e', '#f2c14e', '#c0232f', '#7ad3c2'][i]);
    licht(x, 1.4, ZHB + 1.0, 2.8, KERZE, 0.8);
    block(x, 0.39, ZHB + 0.3, 1.4, 0.78, 0.6, 0, false);
    ware('quader', x, 0.46, ZHB + 1.1, 0.42, 0.05, 0.42, '#8e1520');
    for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) ware('zylinder', x + dx, 0.22, ZHB + 1.1 + dz, 0.02, 0.44, 0.02, '#d4a93c');
  }
  {
    const sx = -12.2, sz0 = -20.35;
    for (const y of [0.05, 0.75, 1.45, 2.15]) ware('quader', sx + 1.8, y, sz0 + 0.1, 3.6, 0.05, 0.5, '#6b4226');
    for (const dx of [0, 1.8, 3.6]) ware('quader', sx + dx, 1.1, sz0 + 0.1, 0.06, 2.2, 0.5, '#4a2d1a');
    const kisten = [['#c0232f', 0.4], ['#2a4ea3', 0.3], ['#f2c14e', 0.35], ['#6b4226', 0.45], ['#1f6b3a', 0.3], ['#e8d9b8', 0.4]];
    kisten.forEach(([f, s], i) => ware('quader', sx + 0.4 + (i % 3) * 1.2, 0.08 + s / 2 + Math.floor(i / 3) * 0.7, sz0 + 0.1, s * 1.3, s, s, f, 0, i * 0.3));
    ware('kugel', sx + 2.6, 1.72, sz0 + 0.1, 0.25, 0.22, 0.25, '#8a5a36');
    ware('zylinder', sx + 1.0, 2.42, sz0 + 0.1, 0.22, 0.12, 0.22, '#d4a93c');
    for (let i = 0; i < 5; i++) ware('kegel', sx + 0.7 + i * 0.07, 2.52, sz0 + 0.1, 0.04, 0.1, 0.04, '#d4a93c');
    block(sx + 1.8, 1.1, ZHB + 0.25, 3.7, 2.2, 0.5, 0, false);
  }
  {
    const x = -5.6, z = -16.6, ry = 0.25;
    const g = new THREE.Group();
    const rot = matFor('#b3202a', 0.6);
    teil(g, BOX, rot, 0, 0.62, 0, 1.0, 0.6, 1.6);
    teil(g, BOX, rot, 0, 0.98, -0.62, 1.0, 0.5, 0.36);
    teil(g, new THREE.TorusGeometry(0.34, 0.1, 6, 12, Math.PI), rot, 0, 0.92, 0.8, 1, 1, 1, 0, Math.PI / 2, 0);
    teil(g, BOX, samtDunkelMat, 0, 0.94, 0.1, 0.9, 0.08, 0.9);
    for (const s of [-1, 1]) {
      teil(g, BOX, goldMat, s * 0.45, 0.12, 0, 0.06, 0.06, 2.0);
      teil(g, new THREE.TorusGeometry(0.2, 0.03, 4, 10, Math.PI), goldMat, s * 0.45, 0.32, 1.0, 1, 1, 1, 0, Math.PI / 2, 0);
      for (const dz of [-0.6, 0.5]) teil(g, BOX, goldMat, s * 0.45, 0.24, dz, 0.04, 0.26, 0.04);
      teil(g, BOX, goldMat, s * 0.505, 0.72, 0, 0.02, 0.06, 1.5);
    }
    flach(g, x, 0, z, ry);
    block(x, 0.62, z, 1.1, 1.24, 2.1, ry, false);
  }
  {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), matFor('#f2d27a', 0.9));
    m.position.set(0.6, 1.25, ZHB + 0.12);
    m.rotation.set(-0.12, 0, 0);
    K.group.add(m);
    ware('kugel', 0.95, 1.4, ZHB + 0.1, 0.9, 0.9, 0.05, '#1d1b20');
    block(0.6, 1.2, ZHB + 0.1, 2.4, 2.4, 0.2, 0, true);
  }
  {
    const px = 5.6, pz = ZHB + 0.3;
    ware('quader', px, 0.66, pz, 1.5, 1.32, 0.6, '#4a2412');
    ware('quader', px, 0.82, pz + 0.36, 1.4, 0.06, 0.24, '#f4f1ea');
    ware('quader', px, 1.35, pz + 0.05, 1.54, 0.05, 0.66, '#3a1c0e');
    ware('quader', px, 0.46, pz + 0.9, 0.9, 0.08, 0.36, '#3a1c0e');
    block(px, 0.68, pz, 1.5, 1.36, 0.6, 0, false);
  }
  for (const [x, z, ry, n] of [[-8.2, -16.4, 0.1, 2], [10.2, -15.6, -0.2, 3], [2.8, -19.0, 0.3, 2]]) {
    for (let i = 0; i < n; i++) {
      ware('quader', x, 0.3 + i * 0.6, z, 1.0, 0.58, 0.6, '#1a1a1e', 0, ry + i * 0.05);
      for (const s of [-1, 1]) ware('quader', x, 0.3 + i * 0.6 + s * 0.27, z, 1.02, 0.03, 0.62, '#8a8c92', 0, ry + i * 0.05);
    }
    block(x, 0.3 * n, z, 1.02, 0.6 * n, 0.62, ry, false);
  }
  for (let i = 0; i < 9; i++) {
    const z = -19.8 + i * 0.6;
    ware('faden', -13.75, 5.5, z, 0.012, 9.0, 0.012, '#c9b48a');
    ware('quader', -13.75, 1.1 + (i % 4) * 0.9, z, 0.18, 0.34, 0.18, '#7a5a3a');
  }
  deko(-13.8, 1.2, -17.4, 0.15, 0.12, 5.2, holzMat);
  for (const s of [-1, 1]) {
    ware('quader', s * 10.0, BY + 0.5, -5.8, 0.9, 1.0, 0.6, '#2a2a2e', 0, 0);
    ware('quader', s * 10.0, BY + 1.03, -5.8, 0.4, 0.04, 0.3, '#f2ecdc', 0, 0.3);
    ware('kegel', s * 10.2, BY + 1.25, -5.9, 0.08, 0.14, 0.08, '#2a4ea3');
    birne(s * 10.2, BY + 1.18, -5.9, 0x9fc4ff, 0.8);
    block(s * 10.0, BY + 0.5, -5.8, 0.9, 1.0, 0.6, 0, false);
  }

  const spawnPoints = [
    [-7.5, 13.9, 0], [8, 15.6, 0], [-4.5, 12.4, 0], [4.5, 12.4, 0],
    [0, 9.9, 0], [0, 4.6, 0], [-9.4, 1.8, 0], [9.4, 1.8, 0], [-9.4, 7.8, 0], [9.4, 7.8, 0],
    [-12.3, -2.2, 0], [12.3, 4.2, 0], [-1.6, -2.0, 0], [2.8, -2.0, 0],
    [-12.7, -8.0, 0], [12.7, -12.0, 0], [-3.4, -17.4, 0], [6, -17.2, 0], [0, -19.4, 0],
  ];
  const patrol = [
    [0, 17.2], [-6, 17.2], [6, 17.2], [0, 14.0], [-6, 13.6], [6, 13.6], [-10.2, 12.4], [10.2, 12.4],
    [0, 11.2], [-10.2, 11.2], [10.2, 11.2],
    [0, 9.8], [0, 5.0], [0, 0.3], [-9.4, 9.8], [9.4, 9.8], [-9.4, 5.0], [9.4, 5.0], [-9.4, 0.0], [9.4, 0.0],
    [-12.3, 8.0], [12.3, 8.0], [-12.3, 4.4], [12.3, 4.4], [-12.3, 1.2], [12.3, 1.2], [-12.3, -2.1], [12.3, -2.1],
    [0, -2.0], [-5.8, -1.5], [5, -2.0], [-9.4, -1.0], [9.4, -1.0],
    [-12.7, -5.4], [12.7, -5.4], [-12.7, -9.5], [12.7, -9.5], [-12.7, -13.6], [12.7, -13.6],
    [-12.7, -16.8], [12.7, -16.8], [-9.6, -19.4], [9.5, -17.4], [0, -17.4], [-4.5, -19.6], [4.5, -19.6],
  ];

  return B.abschluss({
    name: 'NUTCRACKER THEATER',
    bg: 0x07060a,
    roofY: 6.5,
    thumb: { pos: [6.5, 5.9, 9.6], look: [0, 2.6, -8] },
    colors: ['#8e1520', '#3a2215', '#d4a93c', '#e6d7b6', '#5a1219', '#1d1b20', '#2f6fd6'],
    playArea: { x0: -XW + 0.2, x1: XW - 0.2, z0: ZHB + 0.2, z1: ZS - 0.2 },
    spawnPoints,
    patrol,
    seekerSpawn: [0, 17.3, 0],
    glanzGroesse: 0.36,
    ohneProbe: ['birne', 'faden', 'ring'],
  });
}
