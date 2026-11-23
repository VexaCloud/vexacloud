import * as THREE from 'three';
import { createKit, rnd } from './mapkit.js';
import { baueTannenbaum, baueSchneemann, baueKranz, baueSchneefall } from './winter.js';
import { bauHelfer } from './bauhilfen.js';

export function buildNordpolMap() {
  const K = createKit();
  const XW = 15.2, ZN = -13.7, ZS = 12.7;
  const EB = 3.0;
  const B = bauHelfer(K, { amb: [0.88, 0.8, 0.92] });
  const { matFor, texMat, glatt, block, rolle, deko, weltUV, flach, stoppZone, licht, glanzPunkt, ware, birne, neueWare, unsichtbar } = B;
  const WARM = [1.0, 0.66, 0.3];
  const LAMPE = [1.0, 0.82, 0.55];
  const SCHNEE = '#f7f2f8';
  const BUNT = [0xffd27a, 0xff6a8a, 0x8fd0ff, 0xffe9a8, 0x8fe3a6, 0xc59bff];
  const GRIFF = ['#ff4b4b', '#ffd34d', '#4fd6a8', '#4fa8ff', '#a98bff', '#ff7ab8', '#ff9a3c'];
  const TAKT = [];

  neueWare('tanneDorf', new THREE.ConeGeometry(1, 1, 7), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), false);
  neueWare('felsDorf', new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), false);
  neueWare('griff', new THREE.IcosahedronGeometry(1, 0), null, true);
  neueWare('wulst', new THREE.TorusGeometry(1, 0.1, 5, 20), null, true);
  neueWare('klumpen', new THREE.SphereGeometry(1, 8, 4), null, true);

  const rgb = (r, g, b, k) => 'rgb(' + ((r * k) | 0) + ',' + ((g * k) | 0) + ',' + ((b * k) | 0) + ')';
  const wiederholen = (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  const himmelTex = K.canvasTex(1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#5d62b6');
    g.addColorStop(0.2, '#7c78cf');
    g.addColorStop(0.4, '#ad92dc');
    g.addColorStop(0.54, '#dc9fd2');
    g.addColorStop(0.64, '#f9aec0');
    g.addColorStop(0.71, '#ffc3ac');
    g.addColorStop(0.76, '#ffd6b2');
    g.addColorStop(0.82, '#f0bfcc');
    g.addColorStop(1, '#a89ccc');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 240; i++) {
      const x = rnd() * 1024, y = Math.pow(rnd(), 1.5) * 190, h = rnd();
      const a = Math.max(0, 1 - y / 190) * (0.35 + h * 0.6);
      c.fillStyle = 'rgba(255,250,240,' + a.toFixed(2) + ')';
      const s = h > 0.95 ? 2 : 1;
      c.fillRect(x | 0, y | 0, s, s);
    }
    c.save();
    c.translate(650, 350);
    c.scale(0.62, 1);
    const halo = c.createRadialGradient(0, 0, 6, 0, 0, 260);
    halo.addColorStop(0, 'rgba(255,250,225,0.95)');
    halo.addColorStop(0.07, 'rgba(255,238,200,0.75)');
    halo.addColorStop(0.3, 'rgba(255,205,175,0.3)');
    halo.addColorStop(1, 'rgba(255,190,175,0)');
    c.fillStyle = halo;
    c.fillRect(-260, -260, 520, 520);
    c.fillStyle = '#fff8e2';
    c.beginPath();
    c.arc(0, 0, 17, 0, Math.PI * 2);
    c.fill();
    c.restore();
    const wolke = (x, y, breite, hoehe, oben, unten) => {
      c.save();
      c.translate(x, y);
      c.scale(0.62, 1);
      const gr = c.createLinearGradient(0, -hoehe, 0, hoehe * 0.4);
      gr.addColorStop(0, oben);
      gr.addColorStop(1, unten);
      c.fillStyle = gr;
      const n = 6 + ((rnd() * 4) | 0);
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1) - 0.5;
        const r = hoehe * (0.45 + 0.55 * Math.cos(t * Math.PI)) * (0.8 + rnd() * 0.35);
        c.beginPath();
        c.arc(t * breite, -r * 0.35 + (rnd() - 0.5) * hoehe * 0.15, r, 0, Math.PI * 2);
        c.fill();
      }
      c.fillRect(-breite / 2, -hoehe * 0.2, breite, hoehe * 0.6);
      c.restore();
    };
    for (const [x, y, b, h] of [[90, 300, 260, 34], [300, 318, 300, 30], [470, 286, 220, 26], [800, 300, 280, 36], [930, 322, 220, 26], [560, 330, 200, 22], [700, 270, 160, 20], [180, 250, 180, 20]]) {
      wolke(x, y, b, h, '#fff2f8', '#efb2d0');
    }
    for (const [x, y, b, h] of [[380, 190, 180, 16], [860, 200, 220, 18], [40, 180, 160, 15], [640, 170, 150, 14]]) {
      wolke(x, y, b, h, '#f4d8f2', '#c9a2dc');
    }
  });
  himmelTex.magFilter = THREE.LinearFilter;
  himmelTex.minFilter = THREE.LinearFilter;

  const schneeTex = wiederholen(glatt(K.canvasTex(256, 256, (c) => {
    c.fillStyle = '#f8f3f9';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = 'rgba(150,130,190,' + (rnd() * 0.06).toFixed(3) + ')';
      c.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 2 + ((rnd() * 5) | 0), 2);
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = 'rgba(255,255,255,' + (0.5 + rnd() * 0.5).toFixed(2) + ')';
      c.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 1, 1);
    }
  })));
  const balkenTex = wiederholen(glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 4; i++) {
      const y = i * 32;
      const t = 0.92 + rnd() * 0.12;
      const g = c.createLinearGradient(0, y, 0, y + 32);
      g.addColorStop(0, rgb(120, 72, 36, t * 0.8));
      g.addColorStop(0.3, rgb(196, 132, 70, t));
      g.addColorStop(0.7, rgb(182, 120, 62, t));
      g.addColorStop(1, rgb(110, 66, 32, t * 0.75));
      c.fillStyle = g;
      c.fillRect(0, y, 128, 32);
      c.fillStyle = 'rgba(70,36,14,0.3)';
      for (let k = 0; k < 6; k++) c.fillRect(rnd() * 128, y + 6 + rnd() * 20, 14 + rnd() * 30, 1);
      c.fillStyle = '#f2e4c8';
      c.fillRect(0, y + 29, 128, 3);
    }
  })));
  const brettTex = wiederholen(glatt(K.canvasTex(128, 128, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = rgb(206, 150, 92, 0.86 + rnd() * 0.18);
      c.fillRect(i * 16, 0, 16, 128);
      c.fillStyle = 'rgba(90,50,20,0.22)';
      for (let k = 0; k < 4; k++) c.fillRect(i * 16 + 3 + rnd() * 10, rnd() * 128, 1, 18 + rnd() * 30);
      c.fillStyle = '#7a4a24';
      c.fillRect(i * 16, 0, 2, 128);
    }
  })));
  const zuckerTex = wiederholen(glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#f8f4f0';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#e0323a';
    for (let i = -128; i < 256; i += 32) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 14, 0);
      c.lineTo(i + 14 + 128, 128);
      c.lineTo(i + 128, 128);
      c.closePath();
      c.fill();
    }
  })));
  const lebkuchenTex = wiederholen(glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#b8743c';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = rnd() < 0.5 ? 'rgba(120,64,24,0.35)' : 'rgba(232,170,110,0.35)';
      c.beginPath();
      c.arc(rnd() * 128, rnd() * 128, 0.8 + rnd() * 1.8, 0, Math.PI * 2);
      c.fill();
    }
  })));
  const felsTex = wiederholen(glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#928cb2';
    c.fillRect(0, 0, 128, 128);
    const farben = ['#9d97bf', '#8781a8', '#a9a3c9', '#7d779d', '#958fb6', '#b1acce', '#8c86ad'];
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 128, y = rnd() * 128, r = 7 + rnd() * 16;
      const n = 3 + ((rnd() * 3) | 0);
      const pkt = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd() * 0.8, rr = r * (0.6 + rnd() * 0.5);
        pkt.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.75]);
      }
      c.fillStyle = farben[(rnd() * farben.length) | 0];
      for (const dx of [-128, 0, 128]) {
        for (const dy of [-128, 0, 128]) {
          c.beginPath();
          pkt.forEach(([px, py], k) => (k ? c.lineTo(x + dx + px, y + dy + py) : c.moveTo(x + dx + px, y + dy + py)));
          c.closePath();
          c.fill();
        }
      }
    }
    c.strokeStyle = 'rgba(70,64,96,0.4)';
    c.lineWidth = 1.2;
    for (let i = 0; i < 10; i++) {
      let x = rnd() * 128, y = rnd() * 128;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (rnd() - 0.5) * 26;
        y += rnd() * 20;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  })));
  const ziegelTex = wiederholen(glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#d8cfc4';
    c.fillRect(0, 0, 128, 128);
    for (let row = 0; row < 8; row++) {
      const off = (row % 2) * 16;
      for (let x = -16; x < 128; x += 32) {
        c.fillStyle = rgb(170, 70, 50, 0.8 + rnd() * 0.3);
        c.fillRect(x + off + 1, row * 16 + 1, 30, 14);
      }
    }
  })));
  const fensterTex = glatt(K.canvasTex(64, 96, (c) => {
    const g = c.createRadialGradient(32, 48, 4, 32, 48, 56);
    g.addColorStop(0, '#ffe7a8');
    g.addColorStop(0.6, '#ffb85c');
    g.addColorStop(1, '#d9772f');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 96);
    c.fillStyle = '#3a2412';
    c.fillRect(0, 0, 64, 5);
    c.fillRect(0, 91, 64, 5);
    c.fillRect(0, 0, 5, 96);
    c.fillRect(59, 0, 5, 96);
    c.fillRect(30, 0, 4, 96);
    c.fillRect(0, 46, 64, 4);
  }));
  const trampolinTex = glatt(K.canvasTex(128, 128, (c) => {
    c.fillStyle = '#1e2c66';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#f4f6ff';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.translate(64, 64);
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -40);
      c.moveTo(0, -24);
      c.lineTo(-10, -34);
      c.moveTo(0, -24);
      c.lineTo(10, -34);
      c.stroke();
    }
  }));
  const markiseTex = wiederholen(glatt(K.canvasTex(128, 32, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#f8f4f0' : '#e0323a';
      c.fillRect(i * 16, 0, 16, 32);
    }
  })));
  const ATLAS = {
    werkstatt: [0, 0, 1024, 160],
    nordpol: [0, 160, 512, 288],
    kakao: [512, 160, 1024, 288],
    klettern: [0, 288, 512, 400],
    huepfen: [512, 288, 1024, 400],
    spass: [0, 400, 512, 512],
    leer: [512, 400, 1024, 512],
  };
  const atlasTex = glatt(K.canvasTex(1024, 512, (c) => {
    c.clearRect(0, 0, 1024, 512);
    const schrift = (px) => '900 ' + px + 'px Montserrat, "Arial Black", Arial, sans-serif';
    const rund = (x, y, w, h, r) => {
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    };
    const brett = (x, y, w, h, farbe, rand, text, tf, px) => {
      rund(x + 6, y + 6, w - 12, h - 12, 20);
      c.fillStyle = farbe;
      c.fill();
      c.lineWidth = 10;
      c.strokeStyle = rand;
      c.stroke();
      c.fillStyle = tf;
      c.font = schrift(px);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, x + w / 2, y + h / 2 + 4, w - 70);
    };
    brett(0, 0, 1024, 160, '#c8262c', '#f2c14e', "SANTA'S WORKSHOP", '#fff6e6', 90);
    brett(0, 160, 512, 128, '#fbf6ee', '#d8262c', 'NORTH POLE', '#d01f2a', 64);
    brett(512, 160, 512, 128, '#6b3a1e', '#f4dcb0', 'HOT COCOA', '#fff1d8', 64);
    const pfeil = (x, y, w, h, links, farbe, text) => {
      const m = y + h / 2, sp = 52;
      c.beginPath();
      if (links) {
        c.moveTo(x + 8, m);
        c.lineTo(x + sp, y + 8);
        c.lineTo(x + w - 8, y + 8);
        c.lineTo(x + w - 8, y + h - 8);
        c.lineTo(x + sp, y + h - 8);
      } else {
        c.moveTo(x + w - 8, m);
        c.lineTo(x + w - sp, y + 8);
        c.lineTo(x + 8, y + 8);
        c.lineTo(x + 8, y + h - 8);
        c.lineTo(x + w - sp, y + h - 8);
      }
      c.closePath();
      c.fillStyle = farbe;
      c.fill();
      c.lineWidth = 8;
      c.strokeStyle = '#f8efe0';
      c.stroke();
      if (!text) return;
      c.fillStyle = '#fff6e6';
      c.font = schrift(54);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, x + w / 2 + (links ? 18 : -18), m + 3, w - 120);
    };
    pfeil(0, 288, 512, 112, true, '#8a5a32', 'CLIMB');
    pfeil(512, 288, 512, 112, true, '#2f8a4a', 'BOUNCE');
    pfeil(0, 400, 512, 112, false, '#c8262c', 'HAVE FUN!');
    pfeil(512, 400, 512, 112, true, '#8a5a32', '');
  }));

  const schneeMat = new THREE.MeshLambertMaterial({ color: SCHNEE });
  const holzMat = texMat(balkenTex, { roughness: 0.9 });
  const brettMat = texMat(brettTex, { roughness: 0.9 });
  const zuckerMat = texMat(zuckerTex, { roughness: 0.5 });
  const lebkuchenMat = texMat(lebkuchenTex, { roughness: 0.9 });
  const felsMat = new THREE.MeshLambertMaterial({ map: felsTex });
  const ziegelMat = texMat(ziegelTex, { roughness: 0.9 });
  const trampolinMat = texMat(trampolinTex, { roughness: 0.6 });
  const markiseMat = texMat(markiseTex, { roughness: 0.8 });
  const fensterMat = texMat(fensterTex, { emissive: 0xffb060, emissiveMap: fensterTex, emissiveIntensity: 0.9 });
  const schildMat = new THREE.MeshBasicMaterial({ map: atlasTex, alphaTest: 0.5, color: 0xf0e8e8 });
  const glasurMat = matFor('#fbf6f0', 0.9);
  const rotMat = matFor('#d8343a', 0.9);
  const gruenMat = matFor('#2f9a54', 0.9);
  const minzMat = matFor('#4fd6a8', 0.9);
  const steinMat = matFor('#bdb5d0', 0.9);
  const dunkelHolz = matFor('#5a3820', 0.9);
  const lampenGlas = K.mat({ color: 0xffe2a0, emissive: 0xffb050, emissiveIntensity: 1.2 });
  const sternMat = K.mat({ color: 0xf7c843, emissive: 0xf2a91e, emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.3 });

  const klotz = (x0, x1, y0, y1, z0, z1, mat, uv) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    K.group.add(m);
    if (uv) weltUV(m, uv);
    return m;
  };
  const kollKlotz = (x0, x1, y0, y1, z0, z1, frei) => block((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, 0, frei);
  const leiste = (x, y, z, w, h, d) => weltUV(deko(x, y, z, w, h, d, zuckerMat), 0.6);
  const dachFlaeche = (xm, w, za, ya, zb, yb, t, mat) => {
    const dz = zb - za, dy = yb - ya, L = Math.hypot(dz, dy);
    const s = dz >= 0 ? 1 : -1;
    const th = Math.atan2(-dy * s, dz * s);
    const ny = Math.cos(th), nz = Math.sin(th);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, t, L), mat || unsichtbar);
    m.position.set(xm, (ya + yb) / 2 - ny * t / 2, (za + zb) / 2 - nz * t / 2);
    m.rotation.x = th;
    K.group.add(m);
    if (!mat) {
      m.visible = false;
      m.userData.ohneSchatten = true;
      m.userData.kletterfrei = true;
      K.collisionMeshes.push(m);
    }
    return m;
  };
  const dachFlaecheX = (zm, d, xa, ya, xb, yb, t, mat) => {
    const dx = xb - xa, dy = yb - ya, L = Math.hypot(dx, dy);
    const s = dx >= 0 ? 1 : -1;
    const ph = Math.atan2(dy * s, dx * s);
    const nx = -Math.sin(ph), ny = Math.cos(ph);
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, t, d), mat);
    m.position.set((xa + xb) / 2 - nx * t / 2, (ya + yb) / 2 - ny * t / 2, zm);
    m.rotation.z = ph;
    K.group.add(m);
    return m;
  };
  const giebel = (breite, hoehe, tiefe, mat) => {
    const f = new THREE.Shape();
    f.moveTo(-breite / 2, 0);
    f.lineTo(breite / 2, 0);
    f.lineTo(0, hoehe);
    f.closePath();
    const g = new THREE.ExtrudeGeometry(f, { depth: tiefe, bevelEnabled: false });
    g.setIndex([...Array(g.attributes.position.count).keys()]);
    return new THREE.Mesh(g, mat);
  };
  const keilZ = (x0, x1, za, ya, zb, yb, mat) => {
    const g = new THREE.BoxGeometry(x1 - x0, 1, Math.abs(zb - za));
    const p = g.attributes.position;
    const zm = (za + zb) / 2;
    for (let i = 0; i < p.count; i++) {
      const t = (zm + p.getZ(i) - za) / (zb - za);
      p.setY(i, p.getY(i) > 0 ? ya + (yb - ya) * t : 0);
    }
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat || unsichtbar);
    m.position.set((x0 + x1) / 2, 0, zm);
    K.group.add(m);
    if (!mat) {
      m.visible = false;
      m.userData.ohneSchatten = true;
      K.collisionMeshes.push(m);
    }
    return m;
  };
  const schild = (region, x, y, z, w, h, ry, spiegeln) => {
    const [x0, y0, x1, y1] = ATLAS[region];
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = spiegeln ? 1 - uv.getX(i) : uv.getX(i);
      uv.setXY(i, (u ? x1 : x0) / 1024, 1 - (uv.getY(i) ? y0 : y1) / 512);
    }
    const m = new THREE.Mesh(g, schildMat);
    m.position.set(x, y, z);
    m.rotation.y = ry || 0;
    m.userData.keinProbe = true;
    K.group.add(m);
    return m;
  };
  const paket = (x, y, z, w, h, d, farbe, band, ry = 0, fest = true, schleife = true) => {
    if (fest) block(x, y + h / 2, z, w, h, d, ry, false);
    ware('quader', x, y + h / 2, z, w, h, d, farbe, 0, ry);
    const k = Math.min(w, d);
    ware('quader', x, y + h / 2, z, w + 0.014, h + 0.014, k * 0.16, band, 0, ry);
    ware('quader', x, y + h / 2, z, k * 0.16, h + 0.014, d + 0.014, band, 0, ry);
    if (!schleife) return;
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const seite of [-1, 1]) ware('ring', x + c * seite * k * 0.13, y + h + k * 0.09, z - s * seite * k * 0.13, k * 0.14, k * 0.11, k * 0.14, band, 0, ry, seite * 0.75);
  };
  const schneeKappe = (x, y, z, w, d, ry = 0) => {
    deko(x, y + 0.04, z, w + 0.06, 0.08, d + 0.06, schneeMat, ry);
  };
  const kette = (punkte, durchhang, farben, abstand, s) => {
    const p = new THREE.Vector3();
    const kp = [];
    for (let i = 0; i < punkte.length - 1; i++) {
      const a = punkte[i], b = punkte[i + 1];
      for (let k = i ? 1 : 0; k <= 12; k++) {
        const t = k / 12;
        kp.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * durchhang, a[2] + (b[2] - a[2]) * t));
      }
    }
    const kurve = new THREE.CatmullRomCurve3(kp);
    const laenge = kurve.getLength();
    const draht = new THREE.Mesh(new THREE.TubeGeometry(kurve, Math.max(8, Math.round(laenge * 4)), 0.012, 3, false), matFor('#23301f', 0.9));
    draht.userData.keinProbe = true;
    K.group.add(draht);
    const n = Math.max(2, Math.round(laenge / (abstand || 0.4)));
    for (let i = 0; i < n; i++) {
      kurve.getPointAt((i + 0.5) / n, p);
      birne(p.x, p.y - 0.05, p.z, farben[i % farben.length], s || 1);
    }
  };
  const laterne = (x, z, y0 = 0, hoch = 2.4, fest = true) => {
    K.cyl(x, y0 + hoch / 2, z, 0.06, 0.08, hoch, matFor('#2a2a30', 0.5), { solid: false, seg: 8 });
    if (fest) rolle(x, y0 + hoch / 2, z, 0.14, hoch, true);
    ware('quader', x, y0 + hoch + 0.15, z, 0.34, 0.42, 0.34, '#2a2a30');
    const glas = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.28), lampenGlas);
    glas.position.set(x, y0 + hoch + 0.15, z);
    glas.userData.nichtBacken = true;
    glas.userData.keinProbe = true;
    K.group.add(glas);
    ware('kegel', x, y0 + hoch + 0.46, z, 0.3, 0.2, 0.3, '#2a2a30');
    schneeKappe(x, y0 + hoch + 0.52, z, 0.16, 0.16);
    glanzPunkt(x, y0 + hoch + 0.15, z, 0xffc070);
    licht(x, y0 + hoch, z, 4.6, LAMPE, 0.6);
  };
  const zuckerstange = (x, z, y0, hoehe, r, ry, haken, frei = true, fest = true) => {
    const g = new THREE.CylinderGeometry(r, r, hoehe, 10);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * hoehe / (Math.PI * 2 * r));
    const st = new THREE.Mesh(g, zuckerMat);
    st.position.set(x, y0 + hoehe / 2, z);
    K.group.add(st);
    if (haken) {
      const R = r * 2.4;
      const h = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 12, Math.PI), zuckerMat);
      h.position.set(x + Math.cos(ry) * R, y0 + hoehe, z - Math.sin(ry) * R);
      h.rotation.y = ry;
      K.group.add(h);
      const ende = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.2, 10), zuckerMat);
      ende.position.set(x + Math.cos(ry) * R * 2, y0 + hoehe - 0.1, z - Math.sin(ry) * R * 2);
      K.group.add(ende);
    }
    if (fest) rolle(x, y0 + hoehe / 2, z, r + 0.04, hoehe, frei);
  };
  const griffe = (achse, fest, a0, a1, y0, y1, aussen) => {
    for (let y = y0; y <= y1; y += 0.42) {
      for (let a = a0; a <= a1; a += 0.46) {
        if (rnd() < 0.2) continue;
        const ja = a + (rnd() - 0.5) * 0.22, jy = y + (rnd() - 0.5) * 0.2;
        const f = GRIFF[(rnd() * GRIFF.length) | 0];
        const s = 0.06 + rnd() * 0.04;
        if (achse === 'x') ware('griff', fest + aussen * 0.015, jy, ja, s * 0.6, s, s * 1.2, f, 0, 0, rnd() * 3);
        else ware('griff', ja, jy, fest + aussen * 0.015, s * 1.2, s, s * 0.6, f, 0, 0, rnd() * 3);
      }
    }
  };
  const stab = (ax, ay, az, bx, by, bz, r, farbe) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
    ware('zylinder', (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r, L, r, farbe, Math.acos(dy / L), Math.atan2(dx, dz), 0);
  };
  const sternGeo = (() => {
    const f = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.2 : 0.48;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i) f.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else f.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    f.closePath();
    const g = new THREE.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: false });
    g.translate(0, 0, -0.06);
    g.setIndex([...Array(g.attributes.position.count).keys()]);
    return g;
  })();
  const stern = (x, y, z, s, ry) => {
    const m = new THREE.Mesh(sternGeo, sternMat);
    m.position.set(x, y, z);
    m.rotation.y = ry || 0;
    m.scale.setScalar(s);
    K.group.add(m);
    glanzPunkt(x, y, z, 0xffd060);
    return m;
  };
  const waldTanne = (x, z, h, y0 = 0) => {
    ware('quader', x, y0 + h * 0.07, z, h * 0.07, h * 0.14, h * 0.07, '#4a3222');
    for (let k = 0; k < 3; k++) {
      const hb = h * (0.46 - k * 0.08), r = h * (0.29 - k * 0.07), yb = y0 + h * (0.12 + k * 0.25);
      ware('tanneDorf', x, yb + hb / 2, z, r, hb, r, ['#2f6e4a', '#378055', '#2a6244'][(k + (Math.abs(x) | 0)) % 3], 0, rnd() * 6);
      if (rnd() < 0.9) ware('tanneDorf', x, yb + hb * 0.7, z, r * 0.66, hb * 0.42, r * 0.66, '#f6f1fa', 0, rnd() * 6);
    }
  };
  const tanne = (x, z, h, y0 = 0) => {
    waldTanne(x, z, h, y0);
    rolle(x, y0 + h * 0.4, z, h * 0.2, h * 0.8, true);
  };

  {
    const kuppel = new THREE.Mesh(new THREE.SphereGeometry(72, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshBasicMaterial({ map: himmelTex, side: THREE.BackSide, fog: false }));
    kuppel.position.set(0, -6, 0);
    kuppel.renderOrder = 1;
    kuppel.userData.nichtBacken = true;
    kuppel.userData.keinProbe = true;
    kuppel.userData.einzeln = true;
    K.group.add(kuppel);
    const bergMat = new THREE.MeshLambertMaterial({ color: 0x9a94c4, flatShading: true });
    const kappeMat = new THREE.MeshLambertMaterial({ color: 0xf8f2fb, flatShading: true });
    for (const [x, z, r, h] of [[-52, -46, 24, 32], [-18, -62, 30, 44], [22, -58, 26, 38], [54, -34, 20, 28], [62, 10, 18, 22], [-62, 2, 20, 26], [-42, 46, 18, 16], [38, 48, 16, 14], [4, 64, 20, 18], [-2, -70, 22, 30]]) {
      const berg = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), bergMat);
      berg.position.set(x, h / 2 - 6, z);
      berg.rotation.y = x * 0.37;
      berg.userData.keinProbe = true;
      K.group.add(berg);
      const kp = new THREE.Mesh(new THREE.ConeGeometry(r * 0.46, h * 0.46, 7, 1), kappeMat);
      kp.position.set(x, h - 6 - h * 0.23 + 0.3, z);
      kp.rotation.y = x * 0.37;
      kp.userData.keinProbe = true;
      K.group.add(kp);
    }
    const aussenMat = new THREE.MeshLambertMaterial({ color: SCHNEE });
    for (const [ax, az, aw, ad] of [[0, -55.25, 180, 69.5], [0, 54.75, 180, 70.5], [-55.6, -0.5, 68.8, 40], [55.6, -0.5, 68.8, 40]]) {
      const aussen = new THREE.Mesh(new THREE.PlaneGeometry(aw, ad), aussenMat);
      aussen.rotation.x = -Math.PI / 2;
      aussen.position.set(ax, -0.02, az);
      aussen.userData.keinProbe = true;
      K.group.add(aussen);
    }
    for (let x = -42; x <= 42; x += 3.6) {
      for (let z = -42; z <= 38; z += 3.6) {
        const px = x + (rnd() - 0.5) * 2.6, pz = z + (rnd() - 0.5) * 2.6;
        const h = 4 + rnd() * 4.5, r = h * 0.29 + 0.5;
        if (px > -XW - 8.5 - r && px < XW + 8.5 + r && pz > ZN - 13 - r && pz < ZS + 3 + r) continue;
        if (rnd() < 0.2) continue;
        if (Math.hypot(px, pz) > 42) continue;
        if (Math.abs(px) > 23.5 && pz < 2) continue;
        if (pz < -27 && rnd() < 0.45) continue;
        waldTanne(px, pz, h);
      }
    }
    for (const [x, z, h] of [[-12.6, 14.0, 4.4], [-6.2, 15.4, 3.8], [5.8, 15.6, 4.2], [12.2, 13.8, 4.6]]) waldTanne(x, z, h);
    const felsBlock = (x0, x1, z0, z1, h, innen) => {
      klotz(x0, x1, 0, h, z0, z1, felsMat, 2.0);
      klotz(x0 - 0.08, x1 + 0.08, h, h + 0.14, z0 - 0.08, z1 + 0.08, schneeMat);
      for (let i = 0; i < 3; i++) {
        const s = 0.5 + rnd() * 0.6;
        ware('klumpen', x0 + rnd() * (x1 - x0), h + 0.1, z0 + rnd() * (z1 - z0), s * 1.4, s * 0.35, s, SCHNEE);
      }
      for (let i = 0; i < 4; i++) {
        const seite = (rnd() * 4) | 0, s = 0.5 + rnd() * 0.7, y = rnd() * h * 0.8;
        if (seite === innen) continue;
        const px = seite === 0 ? x0 : seite === 1 ? x1 : x0 + rnd() * (x1 - x0);
        const pz = seite === 2 ? z0 : seite === 3 ? z1 : z0 + rnd() * (z1 - z0);
        ware('felsDorf', px, y, pz, s * 1.2, s, s, ['#8f89b0', '#9a94bc', '#837da4'][i % 3], 0, rnd() * 6);
      }
    };
    const felsRand = (x0, x1, z0, z1, h0, h1, laengsX, tannen, innen) => {
      const L = laengsX ? x1 - x0 : z1 - z0;
      const n = Math.max(1, Math.round(L / 3.4));
      for (let i = 0; i < n; i++) {
        const a = x0 + (laengsX ? L * i / n : 0), b = laengsX ? x0 + L * (i + 1) / n + 0.02 : x1;
        const c = z0 + (laengsX ? 0 : L * i / n), d = laengsX ? z1 : z0 + L * (i + 1) / n + 0.02;
        const v = (rnd() - 0.5) * 1.2;
        const h = h0 + rnd() * (h1 - h0);
        if (laengsX) felsBlock(a, b, c + Math.max(0, v), d + Math.min(0, v), h, innen);
        else felsBlock(a + Math.max(0, v), b + Math.min(0, v), c, d, h, innen);
        if (tannen && rnd() < 0.7) waldTanne((a + b) / 2 + (rnd() - 0.5) * 1.5, (c + d) / 2 + (rnd() - 0.5) * 1.5, 3.2 + rnd() * 2.2, h + 0.1);
      }
    };
    felsRand(-23, -15.5, -15, 1.6, 5.4, 7.6, false, true, 1);
    felsRand(-22, -15.6, 1.6, 9.0, 3.0, 4.4, false, true, 1);
    felsRand(15.5, 23, -15, -1.2, 5.4, 7.6, false, true, 0);
    felsRand(15.6, 22, -1.2, 8.0, 3.0, 4.4, false, true, 0);
    felsRand(-23, 23, -26, -14.0, 4.5, 4.7, true, false, 3);
    for (const [x, z, sx, sy, sz] of [[-15.6, 11.6, 2.4, 1.8, 2.0], [-11.0, 13.4, 2.2, 1.4, 1.6], [10.6, 13.2, 2.4, 1.6, 1.8], [15.4, 10.4, 2.6, 2.0, 2.0], [-3.6, 14.4, 1.4, 0.8, 1.0], [3.8, 14.2, 1.6, 0.9, 1.1]]) {
      ware('felsDorf', x, sy * 0.3, z, sx, sy, sz, '#958fb6', 0, rnd() * 6);
      ware('felsDorf', x, sy * 0.3 + sy * 0.6, z, sx * 0.72, sy * 0.3, sz * 0.72, '#f6f1fa', 0, rnd() * 6);
    }
    const fernHaus = (x, z, ry, s, wand, y0) => {
      const c = Math.cos(ry), sn = Math.sin(ry);
      const haus = new THREE.Mesh(new THREE.BoxGeometry(4 * s, 2.6 * s, 3 * s), new THREE.MeshLambertMaterial({ color: wand }));
      haus.position.set(x, y0 + 1.3 * s, z);
      haus.rotation.y = ry;
      haus.userData.keinProbe = true;
      K.group.add(haus);
      const dach = new THREE.Mesh(new THREE.ConeGeometry(3.2 * s, 1.8 * s, 4, 1), schneeMat);
      dach.position.set(x, y0 + 2.6 * s + 0.9 * s, z);
      dach.rotation.y = ry + Math.PI / 4;
      dach.scale.set(1, 1, 0.78);
      dach.userData.keinProbe = true;
      K.group.add(dach);
      for (const lx of [-0.9, 0.9]) {
        const f = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * s, 0.8 * s), fensterMat);
        f.position.set(x + (lx * s) * c + (1.51 * s) * sn, y0 + 1.3 * s, z - (lx * s) * sn + (1.51 * s) * c);
        f.rotation.y = ry;
        f.userData.keinProbe = true;
        f.userData.nichtBacken = true;
        K.group.add(f);
      }
    };
    for (const [x, z, ry, s, wand] of [[-12.0, -18.0, 0.15, 1.0, '#c8423c'], [-4.6, -19.6, -0.05, 1.1, '#4a74c8'], [4.6, -19.0, 0.1, 1.0, '#3f9a64'], [12.0, -17.8, -0.2, 0.95, '#d86fa0'], [-19.0, -17.4, 0.4, 0.9, '#e6b84a'], [19.2, -17.2, -0.4, 0.9, '#7a5ac8'], [0.6, -23.6, 0, 1.15, '#c8423c']]) {
      fernHaus(x, z, ry, s, wand, 4.6);
    }
    for (const [x, z, h] of [[-8.4, -21.5, 4.0], [8.6, -21.8, 4.4], [-16.0, -22.0, 3.6], [16.4, -22.2, 3.8], [-1.2, -17.0, 3.0]]) waldTanne(x, z, h, 4.7);
  }

  {
    const g = new THREE.PlaneGeometry(2 * XW + 12, 40, 54, 50);
    g.rotateX(-Math.PI / 2);
    const boden = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: schneeTex }));
    boden.position.set(0, 0, -0.5);
    K.group.add(boden);
    weltUV(boden, 4);
    boden.userData.boden = true;
    const fest = block(0, -0.05, -0.5, 2 * XW + 12, 0.1, 40, 0, true);
    fest.userData.ohneSchatten = true;
    const grenze = (x, z, w, d) => {
      const m = block(x, 6, z, w, 12, d, 0, true);
      m.userData.grenze = true;
      m.userData.keinVersteck = true;
    };
    grenze(-XW - 0.2, -0.5, 0.4, ZS - ZN + 1);
    grenze(XW + 0.2, -0.5, 0.4, ZS - ZN + 1);
    grenze(0, ZS + 0.2, 2 * XW + 1, 0.4);
    grenze(0, ZN - 0.2, 2 * XW + 1, 0.4);
  }

  {
    const x0 = -XW, x1 = -8.2, z0 = ZN, z1 = -4.4;
    klotz(x0, x1, 0, EB - 0.06, z0, z1, brettMat, 1.6);
    klotz(x0, x1 + 0.05, EB - 0.06, EB, z0, z1 + 0.05, schneeMat);
    kollKlotz(x0, x1, 0, EB, z0, z1, false);
    leiste(x1 + 0.03, EB - 0.2, -5.5, 0.07, 0.2, 2.2);
    leiste(-9.05, EB - 0.2, z1 + 0.03, 1.7, 0.2, 0.07);
    griffe('x', x1, -6.4, -4.6, 0.35, 2.55, 1);
    griffe('z', z1, -9.7, -8.4, 0.35, 2.55, 1);
    for (const x of [-12.6, -14.4]) ware('klumpen', x, EB, z1 + 0.02, 0.5, 0.08, 0.2, SCHNEE);

    const tx0 = -13.4, tx1 = -11.0, tz0 = -12.2, tz1 = -9.8, oben = 6.4;
    klotz(tx0, tx1, EB, oben - 0.06, tz0, tz1, brettMat, 1.6);
    klotz(tx0 - 0.05, tx1 + 0.05, oben - 0.06, oben, tz0 - 0.05, tz1 + 0.05, schneeMat);
    kollKlotz(tx0, tx1, EB, oben, tz0, tz1, false);
    for (const y of [EB + 0.1, oben - 0.2]) {
      leiste((tx0 + tx1) / 2, y, tz1 + 0.03, tx1 - tx0 + 0.06, 0.2, 0.06);
      leiste(tx1 + 0.03, y, (tz0 + tz1) / 2, 0.06, 0.2, tz1 - tz0 + 0.06);
      leiste(tx0 - 0.03, y, (tz0 + tz1) / 2, 0.06, 0.2, tz1 - tz0 + 0.06);
      leiste((tx0 + tx1) / 2, y, tz0 - 0.03, tx1 - tx0 + 0.06, 0.2, 0.06);
    }
    griffe('x', tx1, tz0 + 0.25, tz1 - 0.25, EB + 0.4, oben - 0.45, 1);
    griffe('z', tz1, tx0 + 0.25, tx1 - 0.25, EB + 0.4, oben - 0.45, 1);
    const gx = (tx0 + tx1) / 2, gz = (tz0 + tz1) / 2;
    zuckerstange(gx, gz, oben, 1.4, 0.07, 0, false);
    stern(gx, oben + 1.72, gz, 0.9, 0);
    const fahne = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0, -0.25, 0), new THREE.Vector3(0.62, 0, 0)]), matFor('#d8262c', 0.9));
    fahne.geometry.setIndex([0, 1, 2]);
    fahne.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0.5], 2));
    fahne.geometry.computeVertexNormals();
    fahne.material = matFor('#d8262c', 0.9, { side: THREE.DoubleSide });
    fahne.position.set(gx + 0.08, oben + 1.12, gz);
    K.group.add(fahne);
    licht(gx, oben + 1.4, gz + 1.2, 3.2, [1.0, 0.85, 0.4], 0.5);
    zuckerstange(-8.65, -4.85, EB, 1.75, 0.08, 0, true);
    laterne(-8.9, -9.6, EB);
    for (const [x, z, h] of [[-14.0, -7.4, 3.4], [-12.4, -5.5, 2.4], [-14.5, -13.0, 3.0], [-14.6, -5.3, 2.0]]) tanne(x, z, h, EB);
  }

  {
    const x0 = -XW, x1 = -10.2, z0 = -4.4, z1 = 0.8, wand = 2.9, first = 5.2;
    const zm = (z0 + z1) / 2;
    const steig = (first - wand) / ((z1 - z0) / 2);
    const ueberS = 0.12, ueberO = 0.3;
    const ySued = wand - ueberS * steig;
    klotz(x0, x1, 0, wand, z0, z1, lebkuchenMat, 1.4);
    kollKlotz(x0, x1, 0, wand, z0, z1, true);
    for (const gx of [x1 - 0.2, x0]) {
      const gm = giebel(z1 - z0, first - wand, 0.2, lebkuchenMat);
      gm.rotation.y = Math.PI / 2;
      gm.position.set(gx, wand, zm);
      K.group.add(gm);
      weltUV(gm, 1.4);
    }
    const dx0 = x0, dx1 = x1 + ueberO, dxm = (dx0 + dx1) / 2, db = dx1 - dx0;
    dachFlaeche(dxm, db, z1 + ueberS, ySued, zm, first, 0.2, glasurMat);
    dachFlaeche(dxm, db, zm, first, z0, wand, 0.2, glasurMat);
    dachFlaeche(dxm, db, z1 + ueberS, ySued, zm, first, 0.3);
    dachFlaeche(dxm, db, zm, first, z0, wand, 0.3);
    ware('zylinder', dxm, first + 0.03, zm, 0.11, db, 0.11, '#fbf6f0', 0, 0, Math.PI / 2);
    const kante = (za, ya, zb, yb) => stab(dx1 - 0.03, ya + 0.07, za, dx1 - 0.03, yb + 0.07, zb, 0.075, '#fbf6f0');
    kante(z1 + ueberS, ySued, zm, first);
    kante(zm, first, z0, wand);
    for (let x = dx0 + 0.2; x <= dx1 - 0.1; x += 0.3) ware('klumpen', x, ySued - 0.1 - rnd() * 0.04, z1 + ueberS - 0.03, 0.07, 0.11 + rnd() * 0.07, 0.06, '#fbf6f0');
    const a = Math.atan(steig);
    for (let i = 0; i < 16; i++) {
      const u = 0.12 + rnd() * 0.76, x = dx0 + 0.5 + rnd() * (db - 1.0);
      ware('halbkugel', x, ySued + (first - ySued) * u, z1 + ueberS + (zm - z1 - ueberS) * u, 0.12, 0.09, 0.12, GRIFF[i % GRIFF.length], a, 0, 0);
    }
    for (let i = 0; i < 12; i++) {
      const u = 0.12 + rnd() * 0.76, x = dx0 + 0.5 + rnd() * (db - 1.0);
      ware('halbkugel', x, first + (wand - first) * u, zm + (z0 - zm) * u, 0.12, 0.09, 0.12, GRIFF[(i + 3) % GRIFF.length], -a, 0, 0);
    }
    deko(x1 + 0.04, 1.05, zm, 0.08, 2.1, 1.2, minzMat);
    deko(x1 + 0.06, 2.16, zm, 0.08, 0.14, 1.46, glasurMat);
    for (const s of [-1, 1]) deko(x1 + 0.06, 1.05, zm + s * 0.66, 0.08, 2.1, 0.14, glasurMat);
    ware('klumpen', x1 + 0.1, 1.0, zm - 0.38, 0.05, 0.05, 0.05, '#f2c14e');
    for (const z of [-3.45, -0.15]) {
      deko(x1 + 0.03, 1.65, z, 0.06, 1.02, 1.02, glasurMat);
      K.plane(x1 + 0.07, 1.65, z, 0.82, 0.82, fensterMat, { ry: Math.PI / 2, solid: false });
      for (const s of [-1, 1]) weltUV(deko(x1 + 0.05, 1.65, z + s * 0.64, 0.06, 0.98, 0.22, zuckerMat), 0.6);
    }
    const mx = x1 + 0.13, my = wand + 1.0, mzz = zm;
    const teig = '#a8642e', weiss = '#fbf6f0';
    ware('zylinder', mx, my + 0.62, mzz, 0.3, 0.07, 0.3, teig, 0, 0, Math.PI / 2);
    ware('zylinder', mx, my + 0.05, mzz, 0.42, 0.07, 0.32, teig, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      ware('zylinder', mx, my + 0.24, mzz + s * 0.38, 0.12, 0.07, 0.3, teig, s * 0.45, 0, Math.PI / 2);
      ware('zylinder', mx, my - 0.42, mzz + s * 0.17, 0.32, 0.07, 0.13, teig, -s * 0.28, 0, Math.PI / 2);
      ware('quader', mx + 0.04, my + 0.31, mzz + s * 0.56, 0.02, 0.16, 0.035, weiss, s * 0.45, 0, 0);
      ware('quader', mx + 0.04, my - 0.6, mzz + s * 0.24, 0.02, 0.035, 0.18, weiss, -s * 0.28, 0, 0);
      ware('klumpen', mx + 0.05, my + 0.7, mzz + s * 0.1, 0.035, 0.035, 0.03, '#2a1a14');
    }
    for (let i = 0; i < 5; i++) {
      const t = (i - 2) * 0.32;
      ware('klumpen', mx + 0.05, my + 0.53 - Math.cos(t) * 0.04 + 0.04, mzz + Math.sin(t) * 0.14, 0.022, 0.022, 0.022, '#2a1a14');
    }
    for (const [dy, f] of [[0.2, '#e23b3b'], [0.02, '#2f9a54'], [-0.16, '#4fa8ff']]) ware('klumpen', mx + 0.05, my + dy, mzz, 0.05, 0.05, 0.04, f);
    zuckerstange(x1 + 0.12, z1 - 0.12, 0, 2.7, 0.1, 0, true, true, false);
    kollKlotz(x1, x1 + 0.24, 0, 2.7, z1 - 0.24, z1, true);
    for (let i = 0, x = dx0 + 0.15; x <= dx1 - 0.05; x += 0.38, i++) birne(x, ySued - 0.04, z1 + ueberS + 0.04, BUNT[i % BUNT.length], 0.9);
    kette([[dx1 + 0.02, ySued + 0.05, z1 + ueberS], [dx1 + 0.02, first + 0.16, zm], [dx1 + 0.02, wand + 0.05, z0]], 0, BUNT, 0.36, 0.9);
    licht(x1 + 1.5, 1.7, zm, 4.4, WARM, 0.6);
    licht(x1 + 1.2, 1.6, -3.45, 2.8, WARM, 0.4);
    licht(x1 + 1.2, 1.6, -0.15, 2.8, WARM, 0.4);

    for (const [x, w, top, f, b] of [[-10.6, 0.8, 0.5, '#ff6fae', '#fff6ee'], [-11.4, 0.8, 1.0, '#4fd6a8', '#e23b3b'], [-12.2, 0.8, 1.5, '#9a6bff', '#f2c14e'], [-13.0, 0.8, 2.0, '#f2c14e', '#e23b3b'], [-13.8, 0.8, 2.5, '#3f8ee8', '#fff6ee'], [-14.7, 1.0, 2.5, '#e23b3b', '#f2c14e']]) {
      paket(x, 0, 1.55, w, top, 1.5, f, b, 0, true, false);
    }
  }

  {
    const x0 = -8.2, x1 = 5.0, z0 = ZN, z1 = -8.4, wand = 5.4;
    const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
    klotz(x0, x1, 0, wand, z0, z1, holzMat, 2.2);
    kollKlotz(x0, x1, 0, wand, z0, z1, true);
    deko(xm, wand - 0.08, z1 + 0.04, x1 - x0 + 0.08, 0.16, 0.08, rotMat);
    for (const x of [x0 + 0.06, x1 - 0.06]) deko(x, wand / 2, z1 + 0.04, 0.16, wand, 0.08, rotMat);
    klotz(x0, x1, 0, 0.5, z1, -6.6, brettMat, 1.2);
    kollKlotz(x0, x1, 0, 0.5, z1, -6.6, false);
    klotz(x0, x1, 0, 0.25, -6.6, -6.2, steinMat);
    kollKlotz(x0, x1, 0, 0.25, -6.6, -6.2, false);
    for (const px of [-7.55, -5.2, -2.85, -0.35, 2.3, 4.4]) zuckerstange(px, -6.78, 0.5, 2.25, 0.1, 0, false);
    const balkon = (bx0, bx1) => {
      klotz(bx0, bx1, EB - 0.25, EB, z1, -6.6, brettMat, 1.2);
      kollKlotz(bx0, bx1, EB - 0.25, EB, z1, -6.6, true);
      for (let x = bx0 + 0.12; x <= bx1 - 0.08; x += 0.95) ware('quader', x, EB + 0.42, -6.7, 0.08, 0.84, 0.08, '#5a3820');
      weltUV(deko((bx0 + bx1) / 2, EB + 0.86, -6.7, bx1 - bx0, 0.1, 0.12, zuckerMat), 0.6);
      deko((bx0 + bx1) / 2, EB + 0.42, -6.7, bx1 - bx0, 0.06, 0.06, dunkelHolz);
      kollKlotz(bx0, bx1, EB, EB + 0.92, -6.76, -6.64, true);
      for (let i = 0, x = bx0 + 0.15; x <= bx1 - 0.1; x += 0.36, i++) birne(x, EB + 0.8, -6.6, BUNT[i % BUNT.length], 0.9);
    };
    balkon(x0, -2.6);
    balkon(-0.6, x1);
    weltUV(klotz(-2.6, -0.6, EB - 0.22, EB, -7.75, -7.25, zuckerMat), 0.6);
    kollKlotz(-2.6, -0.6, EB - 0.22, EB, -7.75, -7.25, false);
    const fenster = (x, y) => {
      deko(x, y, z1 + 0.03, 1.18, 1.18, 0.06, glasurMat);
      K.plane(x, y, z1 + 0.07, 1.0, 1.0, fensterMat, { solid: false });
      for (const s of [-1, 1]) deko(x + s * 0.74, y, z1 + 0.05, 0.28, 1.18, 0.06, gruenMat);
      deko(x, y - 0.64, z1 + 0.12, 1.3, 0.1, 0.24, glasurMat);
    };
    for (const x of [-6.6, -4.4, 1.2, 3.4]) {
      fenster(x, 1.7);
      fenster(x, 4.15);
      licht(x, 1.8, z1 + 1.3, 3.6, WARM, 0.5);
      licht(x, 4.2, z1 + 1.3, 3.0, WARM, 0.35);
    }
    deko(-1.6, 1.55, z1 + 0.04, 2.0, 2.1, 0.08, gruenMat);
    deko(-1.6, 1.55, z1 + 0.09, 0.04, 2.1, 0.02, dunkelHolz);
    for (const s of [-1, 1]) ware('klumpen', -1.6 + s * 0.18, 1.5, z1 + 0.12, 0.05, 0.05, 0.05, '#f2c14e');
    weltUV(deko(-1.6, 2.67, z1 + 0.06, 2.3, 0.12, 0.1, zuckerMat), 0.6);
    for (const s of [-1, 1]) weltUV(deko(-1.6 + s * 1.09, 1.55, z1 + 0.06, 0.12, 2.1, 0.1, zuckerMat), 0.6);
    flach(baueKranz({ radius: 0.3, grob: true, samen: 7 }), -1.6, 1.95, z1 + 0.16, 0);
    for (const s of [-1, 1]) {
      ware('quader', -1.6 + s * 1.45, 2.0, z1 + 0.14, 0.2, 0.28, 0.2, '#2a2a30');
      const wl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.15), lampenGlas);
      wl.position.set(-1.6 + s * 1.45, 2.0, z1 + 0.18);
      wl.userData.nichtBacken = true;
      K.group.add(wl);
      glanzPunkt(-1.6 + s * 1.45, 2.0, z1 + 0.2, 0xffc070);
    }
    licht(-1.6, 2.1, -6.9, 5.0, WARM, 0.65);
    schild('werkstatt', -1.6, 4.3, z1 + 0.08, 3.6, 0.5625, 0);
    {
      const hx = -3.22, hy = 4.56, hz = z1 + 0.16;
      ware('kegel', hx, hy + 0.27, hz, 0.24, 0.56, 0.24, '#d8262c', 0, 0, -0.55);
      ware('zylinder', hx, hy, hz, 0.27, 0.12, 0.27, '#fbf6f0', 0, 0, -0.2);
      ware('klumpen', hx + 0.3, hy + 0.5, hz, 0.1, 0.1, 0.1, '#fbf6f0');
    }
    for (const [px, py, pz, w, h, f, b] of [[-7.6, 0.5, -8.15, 0.5, 0.42, '#ff6fae', '#fff6ee'], [-7.15, 0.5, -8.2, 0.4, 0.34, '#4fd6a8', '#e23b3b'], [-7.6, 0.92, -8.15, 0.36, 0.3, '#f2c14e', '#e23b3b'], [4.75, 0.5, -8.15, 0.5, 0.44, '#9a6bff', '#f2c14e'], [4.3, 0.5, -8.2, 0.4, 0.32, '#e23b3b', '#fff6ee'], [4.75, 0.94, -8.15, 0.34, 0.28, '#3f8ee8', '#f2c14e']]) {
      paket(px, py, pz, w, h, w, f, b, 0, true);
    }

    const neig = Math.tan((40 * Math.PI) / 180);
    const ueber = 0.5;
    const yTrauf = wand - ueber * neig;
    const yFirst = wand + ((z1 - z0) / 2) * neig;
    const dx0 = x0 - 0.45, dx1 = x1 + 0.45;
    dachFlaeche((dx0 + dx1) / 2, dx1 - dx0, z1 + ueber, yTrauf, zm, yFirst, 0.32, schneeMat);
    dachFlaeche((dx0 + dx1) / 2, dx1 - dx0, zm, yFirst, z0 - ueber, yTrauf, 0.32, schneeMat);
    for (const gx of [x0, x1 - 0.2]) {
      const gm = giebel(z1 - z0, yFirst - wand, 0.2, holzMat);
      gm.rotation.y = Math.PI / 2;
      gm.position.set(gx, wand, zm);
      K.group.add(gm);
      weltUV(gm, 2.2);
    }
    const gx0 = -4.6, gx1 = 1.4, gxm = -1.6;
    const gSpitze = wand + ((gx1 - gx0) / 2) * neig;
    const dg = giebel(gx1 - gx0, gSpitze - wand, 0.2, rotMat);
    dg.position.set(gxm, wand, z1 - 0.2);
    K.group.add(dg);
    dachFlaecheX(-9.15, 2.5, gx0 - 0.42, wand - 0.42 * neig, gxm, gSpitze + 0.02, 0.3, schneeMat);
    dachFlaecheX(-9.15, 2.5, gxm, gSpitze + 0.02, gx1 + 0.42, wand - 0.42 * neig, 0.3, schneeMat);
    {
      const rundGlas = K.mat({ color: 0xffd9a0, emissive: 0xffb050, emissiveIntensity: 1.0 });
      const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), rundGlas);
      rf.rotation.x = Math.PI / 2;
      rf.position.set(gxm, 6.3, z1 + 0.02);
      rf.userData.nichtBacken = true;
      K.group.add(rf);
      ware('wulst', gxm, 6.3, z1 + 0.04, 0.46, 0.46, 0.5, '#fbf6f0');
      ware('quader', gxm, 6.3, z1 + 0.05, 0.05, 0.84, 0.03, '#5a3820');
      ware('quader', gxm, 6.3, z1 + 0.05, 0.84, 0.05, 0.03, '#5a3820');
      stern(gxm, 7.2, z1 + 0.08, 0.7, 0);
      licht(gxm, 6.3, z1 + 1.2, 2.6, WARM, 0.4);
    }
    {
      const kx = -6.0, kz = -11.4;
      klotz(kx - 0.45, kx + 0.45, 6.2, 9.2, kz - 0.45, kz + 0.45, ziegelMat, 1.2);
      deko(kx, 9.26, kz, 1.06, 0.12, 1.06, matFor('#5a5a66', 0.9));
      schneeKappe(kx, 9.3, kz, 1.0, 1.0);
      const puffs = [];
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xf2eef6, transparent: true, opacity: 0.4, depthWrite: false }));
        m.userData.nichtBacken = true;
        m.userData.keinProbe = true;
        m.userData.einzeln = true;
        K.group.add(m);
        puffs.push(m);
      }
      const rauch = (zeit) => {
        puffs.forEach((m, i) => {
          const ph = (zeit * 0.18 + i / puffs.length) % 1;
          m.position.set(kx + Math.sin(zeit * 0.7 + i) * 0.15 + ph * 0.6, 9.6 + ph * 2.6, kz + ph * 0.3);
          m.scale.setScalar(0.32 + ph * 0.75);
          m.material.opacity = 0.55 * (1 - ph) * Math.min(1, ph * 6);
        });
      };
      rauch(0);
      TAKT.push((dt, zeit) => rauch(zeit));
    }
    for (let x = dx0 + 0.3; x <= dx1 - 0.3; x += 0.5) {
      const h = 0.28 + rnd() * 0.28;
      ware('kegel', x + (rnd() - 0.5) * 0.1, yTrauf - 0.42 - h / 2, z1 + ueber - 0.06, 0.05, h, 0.05, '#dcecff', Math.PI, 0, 0);
    }
    for (let i = 0, x = dx0 + 0.2; x <= dx1 - 0.2; x += 0.42, i++) birne(x, yTrauf - 0.36, z1 + ueber + 0.02, BUNT[i % BUNT.length], 1);
    kette([[gx0 - 0.4, wand - 0.3, z1 + ueber + 0.03], [gxm, gSpitze + 0.08, z1 + ueber + 0.03], [gx1 + 0.4, wand - 0.3, z1 + ueber + 0.03]], 0, BUNT, 0.4, 1);
  }

  {
    const x0 = 5.0, x1 = XW, z0 = ZN, z1 = -5.4;
    klotz(x0, x1, 0, EB - 0.08, z0, z1, felsMat, 2.0);
    klotz(x0, x1, EB - 0.08, EB, z0, z1 + 0.08, schneeMat);
    kollKlotz(x0, x1, 0, EB, z0, z1, false);
    for (let x = 5.25; x <= 6.0; x += 0.45) ware('felsDorf', x, 0.6 + rnd() * 1.8, z1 - 0.18, 0.28, 0.24, 0.24, '#8f89aa', 0, rnd() * 6);
    for (let x = 5.2; x <= x1 - 0.2; x += 0.6) ware('klumpen', x, EB, z1 + 0.03, 0.42, 0.09, 0.22, SCHNEE);
    for (let z = -8.2; z <= -5.6; z += 0.6) ware('klumpen', x0 + 0.03, EB, z, 0.2, 0.09, 0.4, SCHNEE);
    klotz(8.0, x1, EB, EB + 0.25, -11.4, -6.4, brettMat, 1.2);
    kollKlotz(8.0, x1, EB, EB + 0.25, -11.4, -6.4, false);
    leiste((8.0 + x1) / 2, EB + 0.13, -6.4 + 0.03, x1 - 8.0, 0.16, 0.06);
    leiste(8.0 - 0.03, EB + 0.13, -8.9, 0.06, 0.16, 5.0);
    for (let i = 0, x = 8.15; x <= x1 - 0.15; x += 0.4, i++) birne(x, EB + 0.3, -6.36, BUNT[i % BUNT.length], 0.9);
    for (const [x, z, h] of [[6.6, -12.7, 3.0], [9.8, -12.9, 3.4], [13.6, -12.7, 3.2], [7.0, -10.4, 2.2]]) tanne(x, z, h, EB);
    laterne(5.6, -6.05, EB);
    laterne(14.6, -5.95, EB);
    zuckerstange(7.9, -5.95, EB, 1.75, 0.08, Math.PI, true);
    licht(11.2, EB + 1.6, -6.6, 5.6, LAMPE, 0.5);

    const S0 = EB + 0.25, sz = -8.9;
    const sx0 = 8.5, sx1 = 10.7;
    for (const dz of [-0.55, 0.55]) {
      ware('quader', (sx0 + sx1 + 0.4) / 2, S0 + 0.05, sz + dz, sx1 - sx0 + 0.6, 0.07, 0.08, '#f2c14e');
      ware('wulst', sx1 + 0.42, S0 + 0.3, sz + dz, 0.26, 0.26, 0.4, '#f2c14e');
      for (const x of [sx0 + 0.3, (sx0 + sx1) / 2, sx1 - 0.3]) ware('quader', x, S0 + 0.17, sz + dz, 0.07, 0.24, 0.07, '#f2c14e');
    }
    ware('quader', (sx0 + sx1) / 2, S0 + 0.4, sz, sx1 - sx0, 0.3, 1.24, '#d8262c');
    for (const dz of [-0.58, 0.58]) {
      ware('quader', (sx0 + sx1) / 2, S0 + 0.67, sz + dz, sx1 - sx0 - 0.2, 0.24, 0.08, '#d8262c');
      ware('quader', (sx0 + sx1) / 2, S0 + 0.8, sz + dz, sx1 - sx0 - 0.2, 0.04, 0.1, '#f2c14e');
      ware('quader', (sx0 + sx1) / 2, S0 + 0.3, sz + dz * 1.075, sx1 - sx0, 0.05, 0.02, '#f2c14e');
      ware('wulst', (sx0 + sx1) / 2 + 0.2, S0 + 0.42, sz + dz * 1.08, 0.13, 0.13, 0.3, '#f2c14e');
    }
    ware('quader', sx0 + 0.09, S0 + 0.8, sz, 0.18, 1.1, 1.24, '#d8262c');
    ware('wulst', sx0 + 0.09, S0 + 1.38, sz, 0.2, 0.2, 0.5, '#f2c14e', 0, Math.PI / 2, 0);
    ware('quader', sx1 - 0.05, S0 + 0.68, sz, 0.4, 0.86, 1.24, '#d8262c');
    ware('wulst', sx1 + 0.12, S0 + 1.12, sz, 0.24, 0.24, 1.0, '#d8262c', 0, 0, 0);
    ware('quader', sx1 + 0.12, S0 + 1.12, sz, 0.05, 0.05, 1.26, '#f2c14e');
    ware('kugel', sx0 + 0.55, S0 + 0.9, sz, 0.38, 0.42, 0.42, '#a8743c');
    ware('kugel', sx0 + 0.55, S0 + 1.3, sz, 0.12, 0.08, 0.12, '#7a4a24');
    paket(sx0 + 0.5, S0 + 1.1, sz - 0.15, 0.24, 0.22, 0.24, '#3f8ee8', '#fff6ee', 0.4, false);
    paket(sx0 + 0.62, S0 + 1.14, sz + 0.16, 0.2, 0.2, 0.2, '#ff6fae', '#f2c14e', -0.3, false);
    kollKlotz(sx0, sx1 + 0.15, S0, S0 + 0.55, sz - 0.62, sz + 0.62, false);
    kollKlotz(sx0, sx0 + 0.18, S0 + 0.55, S0 + 1.35, sz - 0.62, sz + 0.62, true);
    rolle(sx0 + 0.55, S0 + 0.95, sz, 0.42, 0.8, true);
    kollKlotz(sx1 - 0.25, sx1 + 0.3, S0 + 0.55, S0 + 1.3, sz - 0.62, sz + 0.62, true);
    paket(9.75, S0, sz + 0.88, 0.62, 0.25, 0.5, '#f2c14e', '#e23b3b', 0, true, false);

    const rentier = (x, z, rudolph) => {
      const fell = '#b47a44', hell = '#ecd2a8', dunkel = '#5a3820';
      ware('kugel', x, S0 + 0.95, z, 0.6, 0.3, 0.26, fell);
      ware('kugel', x + 0.05, S0 + 0.84, z, 0.48, 0.2, 0.21, hell);
      stab(x + 0.42, S0 + 1.05, z, x + 0.66, S0 + 1.5, z, 0.11, fell);
      ware('kugel', x + 0.74, S0 + 1.56, z, 0.22, 0.15, 0.15, fell);
      ware('kugel', x + 0.93, S0 + 1.51, z, 0.13, 0.1, 0.11, hell);
      ware('klumpen', x + 1.05, S0 + 1.53, z, 0.055, 0.055, 0.055, rudolph ? '#ff2a2a' : '#2a1a14');
      if (rudolph) glanzPunkt(x + 1.08, S0 + 1.53, z, 0xff4040);
      for (const s of [-1, 1]) {
        ware('klumpen', x + 0.84, S0 + 1.62, z + s * 0.09, 0.025, 0.03, 0.025, '#111111');
        ware('kegel', x + 0.64, S0 + 1.68, z + s * 0.14, 0.04, 0.13, 0.03, fell, s * 0.9, 0, 0);
        stab(x + 0.68, S0 + 1.66, z + s * 0.07, x + 0.52, S0 + 2.1, z + s * 0.3, 0.022, dunkel);
        stab(x + 0.6, S0 + 1.86, z + s * 0.18, x + 0.76, S0 + 2.04, z + s * 0.26, 0.018, dunkel);
        stab(x + 0.55, S0 + 1.98, z + s * 0.25, x + 0.64, S0 + 2.18, z + s * 0.38, 0.018, dunkel);
      }
      for (const lx of [-0.38, 0.36]) {
        for (const s of [-1, 1]) {
          ware('zylinder', x + lx, S0 + 0.4, z + s * 0.12, 0.05, 0.72, 0.05, fell);
          ware('zylinder', x + lx, S0 + 0.04, z + s * 0.12, 0.056, 0.08, 0.056, '#3a2416');
        }
      }
      ware('klumpen', x - 0.6, S0 + 1.07, z, 0.07, 0.08, 0.07, '#f6f0e8');
      ware('wulst', x + 0.25, S0 + 0.96, z, 0.27, 0.31, 0.3, '#d8262c', 0, Math.PI / 2, 0);
      ware('klumpen', x + 0.25, S0 + 0.64, z, 0.05, 0.05, 0.05, '#f2c14e');
    };
    for (const x of [11.5, 12.85]) {
      rentier(x, -9.35, false);
      rentier(x, -8.45, false);
      kollKlotz(x - 0.65, x + 1.08, S0, S0 + 1.3, -9.65, -8.15, true);
    }
    rentier(13.95, -8.9, true);
    kollKlotz(13.3, 15.05, S0, S0 + 1.3, -9.2, -8.6, true);
    for (const s of [-1, 1]) stab(sx1 + 0.25, S0 + 1.0, sz + s * 0.3, 11.75, S0 + 0.98, sz + s * 0.45, 0.012, '#5a3820');
  }

  {
    const x0 = 6.2, x1 = 7.6, zo = -5.4, zu = 0.6;
    keilZ(x0, x1, zo, EB, zu, 0);
    weltUV(keilZ(x0 + 0.04, x1 - 0.04, zo, EB - 0.05, zu, 0, brettMat), 1.2);
    dachFlaeche((x0 + x1) / 2, x1 - x0 - 0.02, zo, EB, zu, 0, 0.06, rotMat);
    for (const x of [x0 + 0.05, x1 - 0.05]) {
      dachFlaeche(x, 0.09, zo, EB + 0.28, zu, 0.28, 0.09, rotMat);
      for (let i = 0; i <= 5; i++) {
        const t = i / 5;
        ware('quader', x, EB * (1 - t) + 0.14, zo + (zu - zo) * t, 0.06, 0.28, 0.06, '#f8f4f0');
      }
    }
  }

  {
    const x0 = 7.6, x1 = 12.8, zb = -5.4, zi = -3.15, zv = -2.4;
    const xm = (x0 + x1) / 2;
    klotz(x0, x1, 0, 2.9, zb, zi, holzMat, 2.0);
    klotz(x0, x1, 2.9, 2.96, zb, zi, schneeMat);
    kollKlotz(x0, x1 + 0.3, 0, 2.96, zb, zi, true);
    for (const y of [1.6, 2.1]) deko(xm, y, zi + 0.12, x1 - x0 - 0.2, 0.05, 0.24, dunkelHolz);
    for (let i = 0; i < 11; i++) {
      const x = x0 + 0.4 + i * 0.44, y = i % 2 ? 1.72 : 2.22;
      ware('zylinder', x, y, zi + 0.12, 0.07, 0.18, 0.07, GRIFF[i % GRIFF.length]);
    }
    klotz(x0, x1, 0, 1.1, zi, zv, brettMat, 1.2);
    kollKlotz(x0, x1 + 0.3, 0, 1.1, zi, zv, true);
    deko(xm, 1.13, (zi + zv) / 2, x1 - x0 + 0.1, 0.06, zv - zi + 0.1, dunkelHolz);
    weltUV(deko(xm, 0.55, zv + 0.03, x1 - x0 - 0.2, 0.8, 0.04, zuckerMat), 0.6);
    for (let i = 0; i < 9; i++) {
      const x = x0 + 0.45 + i * 0.54, z = zv - 0.25 - (i % 2) * 0.18;
      ware('zylinder', x, 1.25, z, 0.08, 0.17, 0.08, ['#fbf6f0', '#d8262c', '#2f9a54'][i % 3]);
      ware('zylinder', x, 1.34, z, 0.07, 0.02, 0.07, '#6b3a1e');
      ware('quader', x + 0.02, 1.37, z, 0.04, 0.04, 0.04, '#fbf6f0');
    }
    ware('zylinder', x0 + 0.5, 1.33, zi + 0.35, 0.22, 0.34, 0.22, '#3a3a44');
    ware('zylinder', x0 + 0.5, 1.51, zi + 0.35, 0.2, 0.03, 0.2, '#6b3a1e');
    for (const x of [x0 + 0.1, x1 - 0.1, xm]) ware('quader', x, 1.8, zv - 0.08, 0.08, 1.4, 0.08, '#f8f4f0');
    weltUV(dachFlaeche(xm, x1 - x0 + 0.3, zi, 2.82, zv + 0.45, 2.48, 0.06, markiseMat), 4);
    dachFlaeche(xm - 0.07, x1 - x0 + 0.14, zi, 2.82, zv + 0.45, 2.48, 0.15);
    for (let i = 0, x = x0 - 0.05; x <= x1 + 0.05; x += 0.3, i++) {
      ware('zylinder', x, 2.42, zv + 0.47, 0.14, 0.03, 0.14, i % 2 ? '#f8f4f0' : '#e0323a', Math.PI / 2, 0, 0);
      birne(x + 0.15, 2.3, zv + 0.5, BUNT[i % BUNT.length], 0.9);
    }
    schild('kakao', xm, 3.25, zi + 0.06, 2.4, 0.6, 0);
    deko(xm, 3.25, zi - 0.01, 2.5, 0.68, 0.08, dunkelHolz);
    kollKlotz(xm - 1.25, xm + 1.25, 2.96, 3.6, zi - 0.06, zi + 0.06, true);
    licht(xm, 1.9, zv + 1.3, 5.0, WARM, 0.7);
    licht(xm, 2.0, zi + 0.4, 3.0, WARM, 0.4);
  }

  {
    const x0 = 12.78, x1 = XW, zu = -0.9, n = 12, lauf = 0.375, hub = 0.25;
    for (let k = 0; k < n; k++) {
      const za = zu - lauf * k, zb = zu - lauf * (k + 1), top = hub * (k + 1);
      klotz(x0, x1, 0, top, zb, za, brettMat, 1.0);
      kollKlotz(x0, x1, 0, top, zb, za, false);
      ware('quader', (x0 + x1) / 2, top + 0.005, za - 0.04, x1 - x0, 0.02, 0.08, '#f6f1fa');
    }
    dachFlaeche(x0 + 0.05, 0.08, zu, hub + 0.9, zu - lauf * n, EB + 0.9, 0.08, zuckerMat);
    for (let k = 0; k <= n; k += 3) {
      const z = zu - lauf * k - 0.15, top = hub * Math.max(1, k);
      ware('quader', x0 + 0.05, top + 0.45, z, 0.07, 0.9, 0.07, '#5a3820');
    }
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      birne(x0 + 0.05, hub + 0.85 + (EB - hub) * t, zu + (-lauf * n) * t, BUNT[i % BUNT.length], 0.9);
    }
  }

  const T = { x: 1.6, z: -1.6 };
  {
    const R0 = 3.6, H0 = 0.22;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0 + 0.04, H0, 44), steinMat);
    pod.position.set(T.x, H0 / 2, T.z);
    K.group.add(pod);
    const deckel = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.02, R0 + 0.02, 0.04, 44), schneeMat);
    deckel.position.set(T.x, H0 - 0.01, T.z);
    K.group.add(deckel);
    const kp = K.cyl(T.x, H0 / 2, T.z, R0, R0, H0, unsichtbar, { solid: true, seg: 44 });
    kp.visible = false;
    const RZ = 3.05;
    const oeff = [100, 215, 330].map((d) => (d * Math.PI) / 180);
    const offen = (a) => oeff.some((o) => Math.abs(((a - o + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.36);
    const n = 30;
    const P = (a) => [T.x + Math.cos(a) * RZ, T.z + Math.sin(a) * RZ];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2;
      if (offen(am)) continue;
      const [ax, az] = P(a0), [bx, bz] = P(a1);
      const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      for (const [px, pz] of [[ax, az], [bx, bz]]) {
        ware('zylinder', px, H0 + 0.31, pz, 0.05, 0.62, 0.05, '#8a5a32');
        ware('klumpen', px, H0 + 0.64, pz, 0.065, 0.045, 0.065, SCHNEE);
      }
      for (const y of [0.24, 0.5]) ware('quader', mx, H0 + y, mz, L + 0.02, 0.07, 0.05, '#9a6a3c', 0, ry);
      block(mx, H0 + 0.31, mz, L, 0.62, 0.1, ry, true);
    }
    for (const d of [30, 160, 270]) {
      const a = (d * Math.PI) / 180;
      laterne(T.x + Math.cos(a) * RZ, T.z + Math.sin(a) * RZ, H0, 2.0, false);
    }
    for (const [d, schal] of [[60, 0x2f6fd6], [250, 0x3a9a52]]) {
      const a = (d * Math.PI) / 180, x = T.x + Math.cos(a) * 4.05, z = T.z + Math.sin(a) * 4.05;
      const g = baueSchneemann({ groesse: 0.8, schal, grob: true });
      flach(g, x, 0, z, Math.atan2(x - T.x, z - T.z));
      rolle(x, 0.45, z, 0.24, 0.9, true);
    }
    const baum = baueTannenbaum({ hoehe: 6.8, topf: false, grob: true, leucht: 2.0, lichtAnzahl: 130, lichtGroesse: 0.55, sternLeucht: 1.5, lichtFarben: [0xffe2a0, 0xffd27a, 0xfff0c8, 0xffb070], kugelFarben: [0xff5fa8, 0xe23b3b, 0xf2b632, 0x3f8ee8, 0x9a6bff, 0xe23b3b] });
    const fb = flach(baum, T.x, H0, T.z, 0.3);
    fb.liste.forEach((p, i) => glanzPunkt(p.x, p.y, p.z, fb.farben[i]));
    {
      const s = 6.8 / 1.8;
      const stufen = [[0.3, 0.64, 0.72], [0.64, 0.51, 0.62], [0.97, 0.39, 0.54], [1.26, 0.27, 0.48]];
      const radiusBei = (y) => {
        let best = 0;
        for (const [b, rad, h] of stufen) if (y >= b * s && y <= (b + h) * s) best = Math.max(best, rad * s * (1 - (y - b * s) / (h * s)));
        return best;
      };
      const pkt = [];
      for (let i = 0; i <= 150; i++) {
        const t = i / 150;
        const y = 0.5 * s + t * 1.05 * s;
        const r = radiusBei(y) + 0.1;
        const a = t * Math.PI * 2 * 2.6 + 0.8;
        pkt.push(new THREE.Vector3(T.x + Math.cos(a) * r, H0 + y, T.z + Math.sin(a) * r));
      }
      const girlande = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt), 220, 0.035, 4, false), matFor('#f2c14e', 0.5, { metalness: 0.3 }));
      girlande.userData.keinProbe = true;
      K.group.add(girlande);
    }
    const R = 0.64 * (6.8 / 1.8);
    rolle(T.x, H0 + 2.6, T.z, R * 0.78, 5.2, true).userData.keinVersteck = true;
    rolle(T.x, H0 + 1.0, T.z, R + 0.05, 2.0, true).userData.keinVersteck = true;
    stoppZone(T.x, T.z, 0, -R, R, -R, R, H0 + 0.5, 30);
    licht(T.x, 2.4, T.z + 1.8, 6.2, WARM, 0.5);
    licht(T.x, 2.4, T.z - 1.8, 5.0, WARM, 0.4);
    const ring = R * 0.78;
    for (const [a, w, h, d, f, b] of [[0.3, 0.7, 0.5, 0.7, '#e23b3b', '#f2c14e'], [1.0, 0.55, 0.42, 0.55, '#3f8ee8', '#fff6ee'], [1.7, 0.8, 0.6, 0.6, '#4fd6a8', '#e23b3b'], [2.4, 0.6, 0.45, 0.6, '#f2c14e', '#e23b3b'], [3.1, 0.7, 0.55, 0.7, '#9a6bff', '#f2c14e'], [3.8, 0.55, 0.42, 0.55, '#ff6fae', '#fff6ee'], [4.5, 0.75, 0.5, 0.6, '#2f9a54', '#f2c14e'], [5.2, 0.6, 0.45, 0.6, '#7cc8ff', '#ff6fae'], [5.85, 0.5, 0.36, 0.5, '#e23b3b', '#fff6ee']]) {
      const nx = Math.cos(a), nz = Math.sin(a);
      const r = ring + d / 2 - 0.06;
      paket(T.x + nx * r, H0, T.z + nz * r, w, h, d, f, b, Math.PI / 2 - a, false);
    }
  }

  const pads = [];
  {
    const trampolin = (x, z) => {
      const h = 0.28;
      rolle(x, h / 2, z, 1.05, h, false);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ware('zylinder', x + Math.cos(a) * 0.86, 0.06, z + Math.sin(a) * 0.86, 0.05, 0.12, 0.05, '#2a2a3a');
      }
      ware('zylinder', x, 0.19, z, 1.0, 0.16, 1.0, '#3f6fd6');
      const matte = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.04, 28), trampolinMat);
      matte.position.set(x, h - 0.02, z);
      K.group.add(matte);
      ware('wulst', x, h + 0.02, z, 0.98, 0.98, 1.0, '#e23b3b', Math.PI / 2, 0, 0);
      pads.push({ x, z, r: 0.95, y: h, kraft: 9.2 });
    };
    trampolin(-4.2, 2.4);
    trampolin(-6.4, -4.0);
  }

  {
    const zaun = (pts) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
        const n = Math.ceil(L / 1.3);
        for (let k = 0; k <= n; k++) {
          if (k === n && i < pts.length - 2) continue;
          const t = k / n, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
          ware('quader', px, 0.55, pz, 0.12, 1.1, 0.12, '#8a5a32', 0, ry);
          ware('klumpen', px, 1.12, pz, 0.1, 0.06, 0.1, SCHNEE);
        }
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        for (const y of [0.45, 0.85]) ware('quader', mx, y, mz, L, 0.1, 0.06, '#9a6a3c', 0, ry);
        ware('quader', mx, 0.92, mz, L, 0.04, 0.08, SCHNEE, 0, ry);
        block(mx, 0.55, mz, L, 1.1, 0.16, ry, true);
        if (L > 3) {
          let nx = -(bz - az) / L, nz = (bx - ax) / L;
          if (nx * (0 - mx) + nz * (3 - mz) < 0) {
            nx = -nx;
            nz = -nz;
          }
          flach(baueKranz({ radius: 0.24, grob: true, samen: (i * 13 + (ax | 0)) | 0 }), mx + nx * 0.06, 0.66, mz + nz * 0.06, Math.atan2(nx, nz));
        }
      }
    };
    zaun([[-XW, 3.6], [-14.2, 3.6], [-13.6, 5.6], [-12.6, 7.8], [-8.8, 9.8], [-1.7, 10.6]]);
    zaun([[1.7, 10.6], [8.8, 9.8], [12.6, 7.8], [13.8, 5.0], [14.2, 0.6], [XW, 0.6]]);
    const L = [[-13.0, 5.0], [-12.0, 7.3], [-2.3, 10.0], [2.3, 10.0], [12.0, 7.3], [13.0, 4.6]];
    for (const [x, z] of L) laterne(x, z);
    for (let i = 0; i < L.length - 1; i++) {
      if (i === 2) continue;
      if (Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]) < 6) kette([[L[i][0], 2.62, L[i][1]], [L[i + 1][0], 2.62, L[i + 1][1]]], 0.32, BUNT, 0.4);
    }
    for (let z = 10.2; z <= 15.6; z += 0.36) ware('quader', 0, 0.03, z, 3.0, 0.06, 0.3, ['#9a6a3c', '#8a5a32', '#a8743c'][(z * 10) % 3 | 0]);
    for (const x of [-1.55, 1.55]) ware('quader', x, 0.05, 12.9, 0.12, 0.1, 5.6, '#5a3820');
    for (const [x, z, seed] of [[-10.4, 7.0, 21], [10.4, 7.0, 37]]) {
      const b = baueTannenbaum({ hoehe: 2.3, topf: false, grob: true, samen: seed, schnee: true, leucht: 1.8, lichtAnzahl: 34, lichtGroesse: 0.9, sternLeucht: 1.2, lichtFarben: [0xffe2a0, 0xff8aa8, 0x8fd0ff, 0x9fe8a8], kugelFarben: [0xe23b3b, 0xf2b632, 0xff5fa8, 0x3f8ee8] });
      const f = flach(b, x, 0, z, seed);
      f.liste.forEach((p, i) => glanzPunkt(p.x, p.y, p.z, f.farben[i]));
      rolle(x, 0.9, z, 0.62, 1.8, true);
      for (const [dx, dz, w, h, fa, ba, ry] of [[0.85, 0.45, 0.42, 0.34, '#ff6fae', '#fff6ee', 0.4], [-0.75, 0.6, 0.36, 0.28, '#4fd6a8', '#e23b3b', -0.3], [0.2, 0.95, 0.46, 0.3, '#f2c14e', '#e23b3b', 0.1]]) {
        paket(x + dx, 0, z + dz, w, h, w, fa, ba, ry, true);
      }
      licht(x, 1.6, z + 1.0, 3.0, WARM, 0.35);
    }
  }

  {
    const px = -8.4, pz = 3.2;
    zuckerstange(px, pz, 0, 3.0, 0.13, 0, false);
    ware('kugel', px, 3.12, pz, 0.24, 0.24, 0.24, '#f2c14e');
    glanzPunkt(px, 3.12, pz, 0xffd27a);
    const ry = Math.atan2(0 - px, 6.8 - pz);
    const nx = Math.sin(ry), nz = Math.cos(ry);
    schild('nordpol', px + nx * 0.2, 2.35, pz + nz * 0.2, 1.8, 0.45, ry);
    ware('quader', px + nx * 0.15, 2.35, pz + nz * 0.15, 1.88, 0.52, 0.06, '#5a3820', 0, ry);
    licht(px + nx * 1.0, 2.2, pz + nz * 1.0, 3.4, LAMPE, 0.4);
  }

  {
    const px = 7.4, pz = 5.0;
    ware('zylinder', px, 1.4, pz, 0.08, 2.8, 0.08, '#6b4426');
    rolle(px, 1.4, pz, 0.12, 2.8, true);
    ware('kegel', px, 2.88, pz, 0.12, 0.16, 0.12, '#6b4426');
    schneeKappe(px, 2.92, pz, 0.12, 0.12);
    const ry = Math.atan2(0 - px, 6.8 - pz);
    const nx = Math.sin(ry), nz = Math.cos(ry), lx = Math.cos(ry), lz = -Math.sin(ry);
    for (const [region, y, links] of [['klettern', 2.45, true], ['huepfen', 2.0, true], ['spass', 1.55, false]]) {
      const v = links ? -0.5 : 0.5;
      schild(region, px + lx * v + nx * 0.1, y, pz + lz * v + nz * 0.1, 1.5, 0.33, ry);
      schild('leer', px + lx * v - nx * 0.1, y, pz + lz * v - nz * 0.1, 1.5, 0.33, ry + Math.PI, links);
    }
  }

  {
    const x = 11.4, z = 0.8, s = 2.4;
    ware('zylinder', x, 0.175, z, 1.2, 0.35, 1.2, SCHNEE);
    ware('zylinder', x, 0.06, z, 1.32, 0.12, 1.32, SCHNEE);
    rolle(x, 0.175, z, 1.2, 0.35, false);
    const g = baueSchneemann({ groesse: s, schal: 0xd63a3a, grob: true });
    flach(g, x, 0.35, z, Math.atan2(0 - x, 6.8 - z));
    rolle(x, 0.35 + 0.62 * s, z, 0.3 * s, 1.24 * s, true);
    licht(x - 1.2, 1.8, z + 1.4, 3.2, LAMPE, 0.3);
  }

  {
    const x = 12.8, z = 3.4;
    const ry = Math.atan2(0 - x, 6.8 - z);
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    ware('zylinder', x, 0.25, z, 0.6, 0.5, 0.6, '#d8262c');
    ware('zylinder', x, 0.52, z, 0.64, 0.06, 0.64, '#f2c14e');
    ware('zylinder', x, 0.03, z, 0.66, 0.06, 0.66, '#f2c14e');
    const y0 = 0.55;
    for (const sx of [-0.12, 0.12]) {
      const [bx, bz] = P(sx, 0.03);
      ware('quader', bx, y0 + 0.13, bz, 0.15, 0.26, 0.26, '#1e1e26', 0, ry);
      const [lx2, lz2] = P(sx, 0);
      ware('zylinder', lx2, y0 + 0.5, lz2, 0.075, 0.5, 0.075, '#f4f0e8');
    }
    ware('zylinder', x, y0 + 1.06, z, 0.25, 0.62, 0.2, '#d8262c', 0, ry);
    ware('kegel', x, y0 + 0.78, z, 0.3, 0.3, 0.25, '#d8262c', 0, ry, 0);
    ware('zylinder', x, y0 + 0.86, z, 0.26, 0.07, 0.21, '#1e1e26', 0, ry);
    {
      const [bx, bz] = P(0, 0.2);
      ware('quader', bx, y0 + 0.86, bz, 0.1, 0.08, 0.03, '#f2c14e', 0, ry);
    }
    for (const dy of [1.0, 1.12, 1.24]) {
      const [bx, bz] = P(0, 0.2);
      ware('klumpen', bx, y0 + dy, bz, 0.03, 0.03, 0.03, '#f2c14e');
    }
    for (const sx of [-1, 1]) {
      const [ex, ez] = P(sx * 0.27, 0);
      ware('zylinder', ex, y0 + 1.34, ez, 0.09, 0.05, 0.09, '#f2c14e');
      const [ax, az] = P(sx * 0.31, 0.02);
      ware('zylinder', ax, y0 + 1.07, az, 0.07, 0.5, 0.07, '#d8262c', 0, ry, -sx * 0.12);
      const [hx, hz] = P(sx * 0.34, 0.04);
      ware('klumpen', hx, y0 + 0.8, hz, 0.075, 0.075, 0.075, '#fbf6f0');
    }
    ware('kugel', x, y0 + 1.58, z, 0.17, 0.2, 0.17, '#f2c8a0');
    {
      const [bx, bz] = P(0, 0.12);
      ware('quader', bx, y0 + 1.47, bz, 0.26, 0.14, 0.1, '#fbf6f0', 0, ry);
      const [mx2, mz2] = P(0, 0.16);
      ware('quader', mx2, y0 + 1.55, mz2, 0.2, 0.04, 0.04, '#fbf6f0', 0, ry);
      for (const sx of [-0.07, 0.07]) {
        const [ex, ez] = P(sx, 0.15);
        ware('klumpen', ex, y0 + 1.66, ez, 0.025, 0.025, 0.02, '#1e1e26');
        const [kx, kz] = P(sx * 1.5, 0.13);
        ware('klumpen', kx, y0 + 1.58, kz, 0.03, 0.025, 0.015, '#ff8aa8');
      }
    }
    ware('zylinder', x, y0 + 1.97, z, 0.18, 0.44, 0.18, '#1e1e26');
    ware('zylinder', x, y0 + 1.8, z, 0.185, 0.06, 0.185, '#f2c14e');
    {
      const [ex, ez] = P(0, 0.17);
      ware('klumpen', ex, y0 + 2.0, ez, 0.06, 0.06, 0.02, '#f2c14e');
    }
    ware('kegel', x, y0 + 2.3, z, 0.06, 0.26, 0.06, '#d8262c');
    rolle(x, 1.4, z, 0.66, 2.8, true);
  }

  {
    kette([[-8.65, 4.72, -4.85], [-12.2, 7.75, -11.0]], 0.5, BUNT, 0.42);
    kette([[-8.65, 4.72, -4.85], [-8.6, 4.98, -7.88]], 0.25, BUNT, 0.4);
    kette([[7.9, 4.72, -5.95], [5.42, 4.98, -7.88]], 0.25, BUNT, 0.4);
    kette([[7.9, 4.72, -5.95], [14.6, 5.4, -5.95]], 0.45, BUNT, 0.42);
  }

  {
    const schnee = baueSchneefall({ anzahl: 900, min: new THREE.Vector3(-XW - 4, 0, ZN - 4), max: new THREE.Vector3(XW + 4, 11, ZS + 4), groesse: 0.06, deckkraft: 0.85, samen: 17 });
    schnee.userData.nichtBacken = true;
    schnee.userData.keinProbe = true;
    K.group.add(schnee);
    TAKT.push((dt) => schnee.userData.tick(dt));
  }

  const spawnPoints = [
    [0, 6.8, 0], [-2.4, 6.0, 0], [2.4, 6.0, 0], [-4.8, 5.2, 0], [4.8, 5.2, 0], [-1.4, 4.0, 0], [1.4, 4.0, 0], [0, 3.0, 0],
  ];
  const patrol = [
    [-6.2, 7.2], [-2.8, 8.0], [2.8, 8.0], [6.2, 7.2], [-8.6, 5.0], [8.8, 5.6], [-1.8, 4.6], [1.8, 4.6], [-7.6, 2.0], [5.8, 2.4],
    [8.8, 1.6], [-3.0, -1.4], [-4.6, -5.6], [3.0, -5.8], [-7.0, -1.6], [5.4, -4.2],
  ];

  const lvl = B.abschluss({
    name: 'NORTH POLE',
    bg: 0xb49ad6,
    colors: ['#e23b3b', '#2e9d4f', '#f6f2ee', '#f2c14e', '#ff7ab8', '#5bb8ff'],
    playArea: { x0: -XW + 0.2, x1: XW - 0.2, z0: ZN + 0.2, z1: ZS - 0.2 },
    spawnPoints,
    patrol,
    seekerSpawn: [0, 6.8, 0],
    glanzGroesse: 0.36,
    ohneProbe: ['birne', 'faden', 'ring', 'griff', 'wulst'],
    tick: (dt, zeit) => {
      for (const f of TAKT) f(dt, zeit);
    },
  });
  lvl.trampoline = pads;
  return lvl;
}
