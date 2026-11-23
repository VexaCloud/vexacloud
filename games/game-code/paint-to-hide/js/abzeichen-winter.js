const TAU = Math.PI * 2;
const RAND = '#2a1b12';

function glanz(c, x, y, w, h) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x, y + h / 2, w / 2, h / 2, 0, 0, TAU);
  c.fill();
}

function verlauf(c, y0, y1, a, b) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

function umriss(c, lw) {
  c.lineWidth = lw || 4;
  c.strokeStyle = RAND;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.stroke();
}

const MALER = {
  schneeflocke(c) {
    c.translate(48, 48);
    for (const [farbe, breite] of [[RAND, 13], ['#9fd6ff', 9], ['#ffffff', 4]]) {
      c.strokeStyle = farbe;
      c.lineWidth = breite;
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 - Math.PI / 2;
        const ax = Math.cos(a), ay = Math.sin(a), qx = -ay, qy = ax;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(ax * 36, ay * 36);
        c.moveTo(ax * 20, ay * 20);
        c.lineTo(ax * 28 + qx * 10, ay * 28 + qy * 10);
        c.moveTo(ax * 20, ay * 20);
        c.lineTo(ax * 28 - qx * 10, ay * 28 - qy * 10);
        c.stroke();
      }
    }
    c.beginPath();
    c.arc(0, 0, 9, 0, TAU);
    c.fillStyle = '#ffffff';
    c.fill();
    umriss(c, 3);
  },
  geschenk(c) {
    c.beginPath();
    c.roundRect(14, 40, 68, 46, 7);
    c.fillStyle = verlauf(c, 40, 86, '#ff5a5a', '#c01b27');
    c.fill();
    umriss(c);
    c.beginPath();
    c.roundRect(10, 30, 76, 16, 6);
    c.fillStyle = verlauf(c, 30, 46, '#ff6b6b', '#d62b35');
    c.fill();
    umriss(c);
    c.fillStyle = verlauf(c, 30, 86, '#ffe27a', '#e0a21c');
    c.beginPath();
    c.rect(41, 30, 14, 56);
    c.fill();
    umriss(c, 3);
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(48 + s * 13, 22, 13, 9, s * 0.45, 0, TAU);
      c.fillStyle = '#f2c14e';
      c.fill();
      umriss(c, 3.5);
    }
    c.beginPath();
    c.arc(48, 28, 6, 0, TAU);
    c.fillStyle = '#ffd95a';
    c.fill();
    umriss(c, 3);
    glanz(c, 32, 44, 22, 8);
  },
  tannenbaum(c) {
    c.beginPath();
    c.rect(42, 74, 12, 14);
    c.fillStyle = '#8a5a36';
    c.fill();
    umriss(c, 3.5);
    for (const [y, w] of [[80, 38], [60, 30], [40, 22]]) {
      c.beginPath();
      c.moveTo(48, y - 30);
      c.lineTo(48 + w, y);
      c.quadraticCurveTo(48, y + 6, 48 - w, y);
      c.closePath();
      c.fillStyle = verlauf(c, y - 30, y, '#4fcf6f', '#1f8a3e');
      c.fill();
      umriss(c, 3.5);
    }
    for (const [x, y, f] of [[36, 72, '#ff4d4d'], [60, 70, '#4dc3ff'], [50, 54, '#ffd23b'], [40, 50, '#ff7ad9'], [56, 36, '#ff4d4d']]) {
      c.beginPath();
      c.arc(x, y, 4.5, 0, TAU);
      c.fillStyle = f;
      c.fill();
      umriss(c, 2);
    }
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 5 : 12, a = -Math.PI / 2 + (i * Math.PI) / 5;
      c.lineTo(48 + Math.cos(a) * r, 13 + Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = '#ffd93d';
    c.fill();
    umriss(c, 3);
  },
  zuckerstange(c) {
    const pfad = () => {
      c.beginPath();
      c.moveTo(34, 88);
      c.lineTo(34, 34);
      c.arc(52, 34, 18, Math.PI, 0);
      c.lineTo(70, 44);
    };
    pfad();
    c.lineWidth = 20;
    c.strokeStyle = RAND;
    c.lineCap = 'round';
    c.stroke();
    pfad();
    c.lineWidth = 14;
    c.strokeStyle = '#ffffff';
    c.stroke();
    c.save();
    pfad();
    c.lineWidth = 14;
    c.strokeStyle = '#e0202e';
    c.setLineDash([7, 9]);
    c.lineDashOffset = 3;
    c.stroke();
    c.restore();
    c.beginPath();
    c.moveTo(31, 80);
    c.lineTo(31, 38);
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(255,255,255,0.6)';
    c.stroke();
  },
  glocke(c) {
    c.beginPath();
    c.moveTo(48, 16);
    c.bezierCurveTo(26, 16, 26, 50, 20, 70);
    c.lineTo(76, 70);
    c.bezierCurveTo(70, 50, 70, 16, 48, 16);
    c.closePath();
    c.fillStyle = verlauf(c, 16, 70, '#ffe98a', '#d99a18');
    c.fill();
    umriss(c);
    c.beginPath();
    c.roundRect(16, 66, 64, 10, 5);
    c.fillStyle = '#e8b030';
    c.fill();
    umriss(c, 3.5);
    c.beginPath();
    c.arc(48, 82, 7, 0, TAU);
    c.fillStyle = '#b87a10';
    c.fill();
    umriss(c, 3);
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(48 + s * 11, 14, 11, 7, s * 0.4, 0, TAU);
      c.fillStyle = '#e0202e';
      c.fill();
      umriss(c, 3);
    }
    c.beginPath();
    c.arc(48, 15, 5, 0, TAU);
    c.fillStyle = '#ff4d4d';
    c.fill();
    umriss(c, 2.5);
    glanz(c, 38, 26, 10, 26);
  },
  strumpf(c) {
    c.beginPath();
    c.moveTo(30, 26);
    c.lineTo(62, 26);
    c.lineTo(62, 58);
    c.quadraticCurveTo(62, 70, 74, 72);
    c.quadraticCurveTo(86, 76, 82, 86);
    c.quadraticCurveTo(76, 92, 56, 90);
    c.quadraticCurveTo(30, 88, 30, 66);
    c.closePath();
    c.fillStyle = verlauf(c, 26, 90, '#ff5a5a', '#c01b27');
    c.fill();
    umriss(c);
    c.beginPath();
    c.moveTo(70, 72);
    c.quadraticCurveTo(84, 76, 82, 86);
    c.quadraticCurveTo(78, 90, 70, 90);
    c.quadraticCurveTo(72, 82, 70, 72);
    c.fillStyle = '#ffffff';
    c.fill();
    c.beginPath();
    c.roundRect(24, 12, 44, 18, 8);
    c.fillStyle = '#ffffff';
    c.fill();
    umriss(c);
    for (const x of [32, 42, 52, 62]) {
      c.beginPath();
      c.arc(x, 21, 3, 0, TAU);
      c.fillStyle = '#e3e8ef';
      c.fill();
    }
    glanz(c, 40, 34, 14, 22);
  },
  schneemann(c) {
    for (const [y, r] of [[68, 22], [38, 16]]) {
      c.beginPath();
      c.arc(48, y, r, 0, TAU);
      c.fillStyle = verlauf(c, y - r, y + r, '#ffffff', '#cfe3f2');
      c.fill();
      umriss(c);
    }
    c.beginPath();
    c.roundRect(28, 50, 40, 8, 4);
    c.fillStyle = '#e0202e';
    c.fill();
    umriss(c, 3);
    c.beginPath();
    c.roundRect(56, 52, 8, 20, 3);
    c.fillStyle = '#e0202e';
    c.fill();
    umriss(c, 3);
    c.beginPath();
    c.roundRect(28, 18, 40, 6, 3);
    c.fillStyle = '#1b1b1f';
    c.fill();
    umriss(c, 3);
    c.beginPath();
    c.roundRect(36, 2, 24, 18, 3);
    c.fillStyle = '#1b1b1f';
    c.fill();
    umriss(c, 3);
    for (const x of [42, 54]) {
      c.beginPath();
      c.arc(x, 36, 2.6, 0, TAU);
      c.fillStyle = '#1b1b1f';
      c.fill();
    }
    c.beginPath();
    c.moveTo(48, 40);
    c.lineTo(62, 44);
    c.lineTo(48, 45);
    c.closePath();
    c.fillStyle = '#f07b1a';
    c.fill();
    for (const y of [64, 74]) {
      c.beginPath();
      c.arc(48, y, 3, 0, TAU);
      c.fillStyle = '#1b1b1f';
      c.fill();
    }
  },
  schlitten(c) {
    c.beginPath();
    c.moveTo(14, 78);
    c.lineTo(76, 78);
    c.quadraticCurveTo(90, 78, 88, 64);
    c.lineWidth = 7;
    c.strokeStyle = RAND;
    c.lineCap = 'round';
    c.stroke();
    c.beginPath();
    c.moveTo(14, 78);
    c.lineTo(76, 78);
    c.quadraticCurveTo(90, 78, 88, 64);
    c.lineWidth = 3.5;
    c.strokeStyle = '#f2c14e';
    c.stroke();
    for (const x of [28, 60]) {
      c.beginPath();
      c.moveTo(x, 66);
      c.lineTo(x, 78);
      c.lineWidth = 4;
      c.strokeStyle = RAND;
      c.stroke();
    }
    c.beginPath();
    c.moveTo(12, 30);
    c.quadraticCurveTo(10, 66, 22, 68);
    c.lineTo(74, 68);
    c.quadraticCurveTo(84, 66, 82, 48);
    c.lineTo(56, 48);
    c.quadraticCurveTo(50, 30, 30, 34);
    c.quadraticCurveTo(22, 26, 12, 30);
    c.closePath();
    c.fillStyle = verlauf(c, 30, 68, '#ff5a5a', '#b3141f');
    c.fill();
    umriss(c);
    c.beginPath();
    c.moveTo(20, 60);
    c.lineTo(76, 60);
    c.lineWidth = 3;
    c.strokeStyle = '#f2c14e';
    c.stroke();
    glanz(c, 28, 38, 14, 10);
  },
  keks(c) {
    c.beginPath();
    c.arc(46, 52, 37, 0, TAU);
    c.fillStyle = verlauf(c, 15, 89, '#f2c372', '#b9792c');
    c.fill();
    for (const [x, y, r] of [[30, 40, 5.5], [50, 34, 4.5], [28, 62, 5], [48, 56, 5.5], [66, 68, 4.5], [42, 78, 4], [62, 46, 4]]) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fillStyle = '#5a2c10';
      c.fill();
      c.beginPath();
      c.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, TAU);
      c.fillStyle = 'rgba(255,255,255,0.25)';
      c.fill();
    }
    const biss = [[72, 23, 13], [80, 33, 12], [62, 16, 11]];
    c.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of biss) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
    c.globalCompositeOperation = 'source-atop';
    c.lineWidth = 8;
    c.strokeStyle = RAND;
    c.beginPath();
    c.arc(46, 52, 37, 0, TAU);
    c.stroke();
    for (const [x, y, r] of biss) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
    for (const [x, y, r] of [[88, 50, 3.5], [91, 41, 2.5], [84, 59, 2.5]]) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fillStyle = '#d9a04e';
      c.fill();
      umriss(c, 2);
    }
    glanz(c, 30, 24, 20, 10);
  },
  polarstern(c) {
    const g = c.createRadialGradient(48, 46, 4, 48, 46, 46);
    g.addColorStop(0, 'rgba(255,244,190,0.95)');
    g.addColorStop(1, 'rgba(255,244,190,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(48, 46, 46, 0, TAU);
    c.fill();
    const strahl = (cx, cy, oben, unten, links, rechts, farbeA, farbeB, lw) => {
      c.beginPath();
      c.moveTo(cx, cy - oben);
      c.quadraticCurveTo(cx + 4, cy - 4, cx + rechts, cy);
      c.quadraticCurveTo(cx + 4, cy + 4, cx, cy + unten);
      c.quadraticCurveTo(cx - 4, cy + 4, cx - links, cy);
      c.quadraticCurveTo(cx - 4, cy - 4, cx, cy - oben);
      c.closePath();
      c.fillStyle = verlauf(c, cy - oben, cy + unten, farbeA, farbeB);
      c.fill();
      umriss(c, lw);
    };
    c.save();
    c.translate(48, 44);
    c.rotate(Math.PI / 4);
    c.translate(-48, -44);
    strahl(48, 44, 22, 22, 22, 22, '#fffbe0', '#f4cf5a', 3);
    c.restore();
    strahl(48, 44, 38, 48, 32, 32, '#fffbe0', '#e8a91a', 3.5);
    for (const [x, y, r] of [[18, 18, 6], [80, 80, 5], [82, 16, 4]]) {
      c.beginPath();
      c.moveTo(x, y - r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.quadraticCurveTo(x, y, x, y + r);
      c.quadraticCurveTo(x, y, x - r, y);
      c.quadraticCurveTo(x, y, x, y - r);
      c.fillStyle = '#ffffff';
      c.fill();
    }
    glanz(c, 44, 14, 6, 22);
  },
};

const cache = new Map();

export function winterAbzeichenBild(name) {
  if (!MALER[name]) return null;
  if (!cache.has(name)) {
    const cv = document.createElement('canvas');
    cv.width = 96;
    cv.height = 96;
    const c = cv.getContext('2d');
    c.save();
    MALER[name](c);
    c.restore();
    cache.set(name, { cv, url: null });
  }
  return cache.get(name).cv;
}

export function winterAbzeichenUrl(name) {
  const bild = winterAbzeichenBild(name);
  if (!bild) return null;
  const e = cache.get(name);
  if (!e.url) e.url = bild.toDataURL('image/png');
  return e.url;
}

let streifenMuster = null;
export function streifenPinsel(c) {
  if (!streifenMuster) {
    const cv = document.createElement('canvas');
    cv.width = 16;
    cv.height = 16;
    const k = cv.getContext('2d');
    k.fillStyle = '#ffffff';
    k.fillRect(0, 0, 16, 16);
    k.strokeStyle = '#d71f2d';
    k.lineWidth = 5;
    for (const d of [-16, 0, 16]) {
      k.beginPath();
      k.moveTo(d, 16);
      k.lineTo(d + 16, 0);
      k.stroke();
    }
    streifenMuster = cv;
  }
  return c.createPattern(streifenMuster, 'repeat');
}
