import * as THREE from 'three';

export const ATLAS_B = 256;
export const ROHR_H = 557;
export const TANK_H = 344;
export const ATLAS_H = ROHR_H + TANK_H;

const TAU = Math.PI * 2;
const AUFRECHT = Math.PI / 2;

function zufall(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function kreis(c, x, y, r, f) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = f;
  c.fill();
}

function rundRechteck(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function stern(c, x, y, ra, ri, n, f, dreh) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ra;
    const a = (dreh === undefined ? -Math.PI / 2 : dreh) + (i * Math.PI) / n;
    if (i) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
  c.fillStyle = f;
  c.fill();
}

function funkeln(c, x, y, r, f) {
  stern(c, x, y, r, r * 0.22, 4, f, 0);
}

function flocke(c, x, y, r, f, lw) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = f;
  c.lineWidth = lw;
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -r);
    c.moveTo(0, -r * 0.55);
    c.lineTo(-r * 0.28, -r * 0.8);
    c.moveTo(0, -r * 0.55);
    c.lineTo(r * 0.28, -r * 0.8);
    c.stroke();
  }
  c.restore();
}

function glanzKugel(c, x, y, r, f) {
  kreis(c, x, y, r, f);
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.05, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,0.8)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(0,0,0,0.3)');
  kreis(c, x, y, r, g);
}

function gedreht(c, x, y, w, fn) {
  c.save();
  c.translate(x, y);
  c.rotate(w);
  fn();
  c.restore();
}

function bereiche(c, fn) {
  for (const [y0, h, teil] of [[0, ROHR_H, 'rohr'], [ROHR_H, TANK_H, 'tank']]) {
    c.save();
    c.beginPath();
    c.rect(0, y0, ATLAS_B, h);
    c.clip();
    c.translate(0, y0);
    fn(h, teil);
    c.restore();
  }
}

function flaeche(c, h, f) {
  c.fillStyle = f;
  c.fillRect(0, 0, ATLAS_B, h);
}

function farn(c, x, y, len, w, tiefe) {
  if (tiefe <= 0 || len < 3) return;
  const x2 = x + Math.cos(w) * len, y2 = y + Math.sin(w) * len;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.stroke();
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    const bx = x + (x2 - x) * t, by = y + (y2 - y) * t;
    farn(c, bx, by, len * 0.4, w - 1.05, tiefe - 1);
    farn(c, bx, by, len * 0.4, w + 1.05, tiefe - 1);
  }
}

function stechpalme(c, x, y, l, w, winkel, f, hell) {
  const P = [[0, 0], [0.2, -1], [0.36, -0.5], [0.54, -1], [0.7, -0.5], [0.86, -0.85], [1, 0], [0.86, 0.85], [0.7, 0.5], [0.54, 1], [0.36, 0.5], [0.2, 1]];
  gedreht(c, x, y, winkel, () => {
    c.beginPath();
    c.moveTo(0, 0);
    for (let i = 1; i <= P.length; i++) {
      const p = P[i % P.length], q = P[i - 1];
      c.quadraticCurveTo(((p[0] + q[0]) / 2) * l, ((p[1] + q[1]) / 2) * w * 0.45, p[0] * l, p[1] * w);
    }
    c.closePath();
    c.fillStyle = f;
    c.fill();
    c.strokeStyle = hell;
    c.lineWidth = Math.max(1.5, w * 0.12);
    c.beginPath();
    c.moveTo(l * 0.04, 0);
    c.lineTo(l * 0.9, 0);
    c.stroke();
  });
}

function beere(c, x, y, r) {
  kreis(c, x, y, r, '#c01b30');
  kreis(c, x - r * 0.12, y - r * 0.12, r * 0.82, '#e02a40');
  kreis(c, x - r * 0.35, y - r * 0.35, r * 0.28, 'rgba(255,255,255,0.8)');
}

function marshmallow(c, w, h, f) {
  c.fillStyle = 'rgba(40,18,8,0.3)';
  rundRechteck(c, -w / 2 + 3, -h / 2 + 4, w, h, w * 0.32);
  c.fill();
  c.fillStyle = f;
  rundRechteck(c, -w / 2, -h / 2, w, h, w * 0.32);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.beginPath();
  c.ellipse(-w * 0.08, -h * 0.18, w * 0.26, h * 0.15, 0, 0, TAU);
  c.fill();
}

function lebkuchenmann(c, s, koerper, guss) {
  c.lineCap = 'round';
  c.strokeStyle = koerper;
  c.lineWidth = s * 0.22;
  c.beginPath();
  c.moveTo(-s * 0.16, -s * 0.12);
  c.lineTo(-s * 0.46, s * 0.02);
  c.moveTo(s * 0.16, -s * 0.12);
  c.lineTo(s * 0.46, s * 0.02);
  c.moveTo(-s * 0.1, s * 0.2);
  c.lineTo(-s * 0.24, s * 0.46);
  c.moveTo(s * 0.1, s * 0.2);
  c.lineTo(s * 0.24, s * 0.46);
  c.stroke();
  c.beginPath();
  c.ellipse(0, s * 0.03, s * 0.22, s * 0.27, 0, 0, TAU);
  c.fillStyle = koerper;
  c.fill();
  kreis(c, 0, -s * 0.33, s * 0.19, koerper);
  c.strokeStyle = guss;
  c.lineWidth = s * 0.035;
  for (const [x1, y1, x2, y2] of [[-0.4, -0.04, -0.4, 0.08], [0.4, -0.04, 0.4, 0.08], [-0.28, 0.4, -0.18, 0.4], [0.28, 0.4, 0.18, 0.4]]) {
    c.beginPath();
    c.moveTo(x1 * s, y1 * s);
    c.lineTo(x2 * s, y2 * s);
    c.stroke();
  }
  kreis(c, -s * 0.07, -s * 0.37, s * 0.028, guss);
  kreis(c, s * 0.07, -s * 0.37, s * 0.028, guss);
  c.beginPath();
  c.arc(0, -s * 0.31, s * 0.08, 0.3, Math.PI - 0.3);
  c.stroke();
  const knoepfe = ['#e0303c', '#2e9e57', '#e0303c'];
  for (let i = 0; i < 3; i++) kreis(c, 0, -s * 0.07 + i * s * 0.11, s * 0.035, knoepfe[i]);
}

function birne(c, x, y, r, f, winkel, glow) {
  gedreht(c, x, y, winkel, () => {
    if (glow) {
      const g = c.createRadialGradient(0, r * 0.2, 0, 0, r * 0.2, r * 2.8);
      g.addColorStop(0, f);
      g.addColorStop(0.35, f + '99');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      kreis(c, 0, r * 0.2, r * 2.8, g);
    }
    c.beginPath();
    c.ellipse(0, r * 0.3, r * 0.68, r, 0, 0, TAU);
    c.fillStyle = f;
    c.fill();
    if (!glow) {
      c.fillStyle = '#1c3a24';
      rundRechteck(c, -r * 0.38, -r * 0.95, r * 0.76, r * 0.55, 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.65)';
      c.beginPath();
      c.ellipse(-r * 0.22, r * 0.05, r * 0.16, r * 0.38, 0, 0, TAU);
      c.fill();
    }
  });
}

function goldBand(c, y, dicke) {
  const g = c.createLinearGradient(0, y - dicke / 2, 0, y + dicke / 2);
  g.addColorStop(0, '#8a6412');
  g.addColorStop(0.5, '#f7d56a');
  g.addColorStop(1, '#8a6412');
  c.fillStyle = g;
  c.fillRect(0, y - dicke / 2, ATLAS_B, dicke);
}

function fell(c, x, y, w, h, r) {
  c.fillStyle = '#f4f4f1';
  c.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 30; i++) kreis(c, x + r() * w, y + r() * h, 2 + r() * 3, r() < 0.5 ? '#ffffff' : '#e3e3de');
}

function schnalle(c, x, y, w, h) {
  c.fillStyle = '#b8871d';
  rundRechteck(c, x - w / 2, y - h / 2, w, h, 6);
  c.fill();
  c.fillStyle = '#f2c94c';
  rundRechteck(c, x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, 5);
  c.fill();
  c.fillStyle = '#141416';
  rundRechteck(c, x - w / 2 + 11, y - h / 2 + 11, w - 22, h - 22, 3);
  c.fill();
  c.fillStyle = '#e0b43c';
  c.fillRect(x - 3, y - h / 2 + 8, 6, h - 16);
}

function kohle(c, x, y, r) {
  kreis(c, x, y, r, '#1c1c20');
  kreis(c, x - r * 0.3, y - r * 0.3, r * 0.3, 'rgba(255,255,255,0.3)');
}

function glocke(c, x, y, r) {
  kreis(c, x, y, r, '#b8871d');
  kreis(c, x - r * 0.1, y - r * 0.1, r * 0.85, '#f2c94c');
  c.strokeStyle = '#6b4a0c';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x - r * 0.5, y + r * 0.25);
  c.lineTo(x + r * 0.5, y + r * 0.25);
  c.stroke();
  kreis(c, x, y + r * 0.45, r * 0.18, '#6b4a0c');
  kreis(c, x - r * 0.35, y - r * 0.35, r * 0.25, 'rgba(255,255,255,0.75)');
}

function band(c, laengs, pos, w, h) {
  c.fillStyle = '#c21d33';
  if (laengs) c.fillRect(pos - w / 2, 0, w, h);
  else c.fillRect(0, pos - w / 2, ATLAS_B, w);
  c.fillStyle = '#e9384f';
  if (laengs) c.fillRect(pos - w / 2 + 4, 0, w - 8, h);
  else c.fillRect(0, pos - w / 2 + 4, ATLAS_B, w - 8);
  c.fillStyle = 'rgba(255,255,255,0.3)';
  if (laengs) c.fillRect(pos - 2, 0, 4, h);
  else c.fillRect(0, pos - 2, ATLAS_B, 4);
}

function masche(c, x, y, f) {
  c.fillStyle = f;
  c.fillRect(x, y, 8, 8);
  c.strokeStyle = 'rgba(0,0,0,0.22)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(x + 0.6, y + 0.8);
  c.lineTo(x + 4, y + 7.2);
  c.lineTo(x + 7.4, y + 0.8);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.16)';
  c.beginPath();
  c.moveTo(x + 1.8, y + 0.8);
  c.lineTo(x + 4, y + 5.2);
  c.lineTo(x + 6.2, y + 0.8);
  c.stroke();
}

const PULLI_FARBEN = { R: '#c2182a', G: '#1f7a45', W: '#f4efe6', Y: '#f2c14e', B: '#6b4226' };
const PULLI_FLOCKE = ['W..W..W', '.W.W.W.', '..WWW..', 'WWW.WWW', '..WWW..', '.W.W.W.', 'W..W..W'];
const PULLI_BAUM = ['...Y...', '...G...', '..GGG..', '.GGGGG.', '..GGG..', '.GGGGG.', 'GGGGGGG', '...B...'];

function pulliBand(c, y0, zeilen, grund, motiv, abstand, versatz) {
  for (let r = 0; r < zeilen; r++) for (let s = 0; s < ATLAS_B / 8; s++) masche(c, s * 8, (y0 + r) * 8, PULLI_FARBEN[grund]);
  if (!motiv) return;
  const hoch = motiv.length, breit = motiv[0].length;
  for (let s0 = versatz; s0 < ATLAS_B / 8; s0 += abstand) {
    for (let my = 0; my < hoch; my++) {
      for (let mx = 0; mx < breit; mx++) {
        const z = motiv[my][mx];
        if (z === '.') continue;
        const sx = s0 + (hoch - 1 - my), sy = y0 + Math.floor((zeilen - breit) / 2) + mx;
        masche(c, sx * 8, sy * 8, PULLI_FARBEN[z]);
      }
    }
  }
}

function minze(c, x, y, r, dreh) {
  kreis(c, x, y, r + 2.5, '#9e0f1b');
  for (let i = 0; i < 8; i++) {
    const a0 = dreh + (i * TAU) / 8, a1 = a0 + TAU / 8;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a0 + 0.7) * r * 0.55, y + Math.sin(a0 + 0.7) * r * 0.55, x + Math.cos(a0) * r, y + Math.sin(a0) * r);
    c.arc(x, y, r, a0, a1);
    c.quadraticCurveTo(x + Math.cos(a1 + 0.7) * r * 0.55, y + Math.sin(a1 + 0.7) * r * 0.55, x, y);
    c.closePath();
    c.fillStyle = i % 2 ? '#ffffff' : '#e0202f';
    c.fill();
  }
  kreis(c, x, y, r * 0.2, '#ffffff');
  kreis(c, x - r * 0.38, y - r * 0.42, r * 0.17, 'rgba(255,255,255,0.75)');
}

function pulliZacken(c, y0, grund, zacke) {
  for (let r = 0; r < 2; r++) {
    for (let s = 0; s < ATLAS_B / 8; s++) masche(c, s * 8, (y0 + r) * 8, PULLI_FARBEN[(s + r) % 2 ? grund : zacke]);
  }
}

const MALER = {
  splatter(c) {
    const r = zufall(7);
    const farben = ['#4aa8ff', '#ffd93d', '#5be3a8', '#9b7bff', '#ff9a3c', '#f5f1e8'];
    c.fillStyle = '#ff5d8f';
    c.fillRect(0, 0, ATLAS_B, ATLAS_H);
    for (let i = 0; i < 100; i++) {
      const x = r() * ATLAS_B, y = r() * ATLAS_H, rad = 7 + r() * 14;
      const f = farben[i % farben.length];
      kreis(c, x, y, rad, f);
      for (let k = 0; k < 5; k++) {
        const a = r() * TAU, d = rad * (0.9 + r() * 0.8);
        kreis(c, x + Math.cos(a) * d, y + Math.sin(a) * d, rad * 0.22, f);
      }
    }
  },

  frost(c, glow) {
    const rs = zufall(11), rf = zufall(12), rk = zufall(13);
    bereiche(c, (h) => {
      if (glow) flaeche(c, h, '#000000');
      else {
        const g = c.createLinearGradient(0, 0, ATLAS_B, 0);
        g.addColorStop(0, '#8fcdee');
        g.addColorStop(0.55, '#c6eafa');
        g.addColorStop(1, '#f2fbff');
        flaeche(c, h, g);
      }
      for (let i = 0; i < h / 5; i++) {
        const x = rs() * ATLAS_B, y = rs() * h, w = 1 + rs() * 2, l = 10 + rs() * 34, a = 0.08 + rs() * 0.14;
        if (!glow) {
          c.fillStyle = 'rgba(255,255,255,' + a + ')';
          c.fillRect(x, y, w, l);
        }
      }
      c.strokeStyle = glow ? '#aee9ff' : 'rgba(255,255,255,0.95)';
      c.lineCap = 'round';
      c.lineWidth = 2.2;
      for (let i = 0; i < Math.round(h / 70); i++) farn(c, rf() * ATLAS_B, rf() * h, 34 + rf() * 30, rf() * TAU, 3);
      for (let i = 0; i < Math.round(h / 18); i++) funkeln(c, rk() * ATLAS_B, rk() * h, 4 + rk() * 6, '#ffffff');
    });
  },

  ornament(c) {
    bereiche(c, (h, teil) => {
      flaeche(c, h, '#b10f1f');
      if (teil === 'rohr') {
        for (const y of [64, h - 84]) goldBand(c, y, 18);
        for (const y of [130, 300, 460]) for (let x = 10; x < ATLAS_B; x += 30) kreis(c, x, y, 5, '#fff2dc');
        for (const y of [215, 385]) for (let x = 32; x < ATLAS_B; x += 64) stern(c, x, y, 15, 6, 5, '#f2c14e');
        for (const y of [215, 385]) for (let x = 0; x < ATLAS_B; x += 64) flocke(c, x, y, 11, 'rgba(255,255,255,0.9)', 2.4);
      } else {
        goldBand(c, h * 0.5, 22);
        for (const y of [h * 0.5 - 30, h * 0.5 + 30]) for (let x = 12; x < ATLAS_B; x += 30) kreis(c, x, y, 4.5, '#fff2dc');
        for (const y of [h * 0.18, h * 0.82]) {
          stern(c, 128, y, 20, 8, 5, '#f2c14e');
          flocke(c, 40, y, 14, 'rgba(255,255,255,0.9)', 2.6);
          flocke(c, 216, y, 14, 'rgba(255,255,255,0.9)', 2.6);
        }
      }
    });
  },

  holly(c) {
    const rl = zufall(31), rw = zufall(32);
    bereiche(c, (h) => {
      flaeche(c, h, '#19482b');
      c.strokeStyle = 'rgba(0,0,0,0.14)';
      c.lineWidth = 3;
      for (let k = -h; k < ATLAS_B + h; k += 14) {
        c.beginPath();
        c.moveTo(k, 0);
        c.lineTo(k + h * 0.6, h);
        c.stroke();
      }
      for (let i = 0; i < h * 0.6; i++) kreis(c, rw() * ATLAS_B, rw() * h, 1 + rw() * 1.5, 'rgba(255,255,255,0.05)');
      const n = Math.round(h / 80);
      for (let i = 0; i < n; i++) {
        const x = 34 + rl() * (ATLAS_B - 68), y = 40 + rl() * (h - 80), w = rl() * TAU;
        stechpalme(c, x, y, 60, 22, w, '#2f8a4a', '#5cc077');
        stechpalme(c, x, y, 56, 20, w + 2.3, '#24783d', '#4fae66');
        for (let k = 0; k < 3; k++) {
          const a = w + 1.15 + k * 0.95;
          beere(c, x + Math.cos(a) * 9, y + Math.sin(a) * 9, 8);
        }
      }
    });
  },

  hotcocoa(c) {
    const rs = zufall(41), rm = zufall(42), rp = zufall(43);
    bereiche(c, (h) => {
      flaeche(c, h, '#5a321e');
      c.lineCap = 'round';
      for (let i = 0; i < Math.round(h / 34); i++) {
        c.strokeStyle = rs() < 0.5 ? 'rgba(140,88,54,0.55)' : 'rgba(58,28,14,0.5)';
        c.lineWidth = 4 + rs() * 7;
        const x = rs() * ATLAS_B - 40, y = rs() * h;
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x + 40, y - 34 + rs() * 20, x + 90, y + 34, x + 140, y + rs() * 24 - 12);
        c.stroke();
      }
      for (let i = 0; i < h * 1.3; i++) {
        c.fillStyle = 'rgba(36,16,6,0.35)';
        c.fillRect(rp() * ATLAS_B, rp() * h, 2, 2);
      }
      const n = Math.round(h / 60);
      for (let i = 0; i < n; i++) {
        const x = 22 + rm() * (ATLAS_B - 44), y = 26 + rm() * (h - 52), w = rm() * 0.9 - 0.45, rosa = rm() < 0.3;
        gedreht(c, x, y, w, () => marshmallow(c, 36, 32, rosa ? '#ffd0dc' : '#fff7ee'));
      }
    });
  },

  gingerbread(c) {
    const rk = zufall(51), rg = zufall(52);
    bereiche(c, (h, teil) => {
      flaeche(c, h, '#b5652c');
      for (let i = 0; i < h * 1.6; i++) kreis(c, rk() * ATLAS_B, rk() * h, 1 + rk() * 2.5, rk() < 0.5 ? 'rgba(115,55,18,0.35)' : 'rgba(235,170,105,0.25)');
      c.strokeStyle = '#fffaf2';
      c.lineJoin = 'round';
      c.lineCap = 'round';
      if (teil === 'rohr') {
        c.lineWidth = 7;
        for (const y of [60, 200, 340, 480]) {
          c.beginPath();
          for (let x = -8, k = 0; x <= ATLAS_B + 8; x += 16, k++) {
            const yy = y + (k % 2 ? 9 : -9);
            if (k) c.lineTo(x, yy);
            else c.moveTo(x, yy);
          }
          c.stroke();
        }
        for (const y of [130, 270, 410]) for (let x = 16; x < ATLAS_B; x += 32) kreis(c, x, y, 4.5, '#fffaf2');
        for (let i = 0; i < 8; i++) {
          const x = rg() * ATLAS_B, y = 90 + rg() * (h - 180), f = rg() < 0.5 ? '#e0303c' : '#2e9e57';
          kreis(c, x, y, 8, f);
          kreis(c, x - 2.5, y - 2.5, 2.5, 'rgba(255,255,255,0.7)');
        }
      } else {
        c.lineWidth = 6;
        for (const y of [18, h - 18]) {
          c.beginPath();
          for (let x = -8, k = 0; x <= ATLAS_B + 8; x += 14, k++) {
            const yy = y + (k % 2 ? 7 : -7);
            if (k) c.lineTo(x, yy);
            else c.moveTo(x, yy);
          }
          c.stroke();
        }
        for (const y of [h * 0.3, h * 0.72]) gedreht(c, 128, y, AUFRECHT, () => lebkuchenmann(c, 118, '#8f4a1d', '#fffaf2'));
      }
    });
  },

  snowglobe(c) {
    const rf = zufall(61), rd = zufall(62);
    bereiche(c, (h) => {
      const g = c.createLinearGradient(0, 0, ATLAS_B, 0);
      g.addColorStop(0, '#10265a');
      g.addColorStop(1, '#3d74c6');
      flaeche(c, h, g);
      for (let i = 0; i < h * 0.9; i++) kreis(c, rd() * ATLAS_B, rd() * h, 0.8 + rd() * 2.2, 'rgba(255,255,255,' + (0.45 + rd() * 0.55) + ')');
      for (let i = 0; i < Math.round(h / 50); i++) flocke(c, rf() * ATLAS_B, rf() * h, 9 + rf() * 13, 'rgba(255,255,255,0.95)', 2.4);
    });
  },

  tinsel(c, glow) {
    const rs = zufall(71), rg = zufall(72), rk = zufall(73);
    const bunt = ['#ff5fb8', '#5ee7ff', '#ffd95e', '#b48cff', '#7dff9a', '#ffffff'];
    bereiche(c, (h) => {
      flaeche(c, h, glow ? '#000000' : '#b3bac7');
      for (let i = 0; i < 240; i++) {
        const x = rs() * ATLAS_B, y = rs() * h, w = 1 + rs() * 1.5, l = 20 + rs() * 60, hell = rs() < 0.5;
        if (!glow) {
          c.fillStyle = hell ? 'rgba(255,255,255,0.35)' : 'rgba(80,86,100,0.3)';
          c.fillRect(x, y, w, l);
        }
      }
      for (let i = 0; i < h * 2.4; i++) {
        const f = bunt[(rg() * bunt.length) | 0], x = rg() * ATLAS_B, y = rg() * h, r = 0.8 + rg() * 1.9;
        kreis(c, x, y, r, f);
      }
      for (let i = 0; i < Math.round(h / 20); i++) funkeln(c, rk() * ATLAS_B, rk() * h, 4 + rk() * 7, '#ffffff');
    });
  },

  aurora(c, glow) {
    const rst = zufall(81), rb = zufall(82);
    bereiche(c, (h) => {
      flaeche(c, h, glow ? '#000000' : '#090e2a');
      for (let i = 0; i < h * 0.45; i++) kreis(c, rst() * ATLAS_B, rst() * h, 0.6 + rst() * 1.3, glow ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.85)');
      c.globalCompositeOperation = 'lighter';
      for (const [xb, f] of [[0.28, '#2dffa8'], [0.52, '#28d5ff'], [0.78, '#a66bff']]) {
        const phase = rb() * TAU, amp = 16 + rb() * 18;
        for (let y = 0; y < h; y += 3) {
          const x0 = xb * ATLAS_B + Math.sin(y * 0.03 + phase) * amp;
          const len = 44 + Math.sin(y * 0.07 + phase * 2) * 18;
          const g = c.createLinearGradient(x0 - len * 0.2, 0, x0 + len, 0);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(0.25, f + 'aa');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = g;
          c.fillRect(x0 - len * 0.2, y, len * 1.2, 3);
        }
      }
      c.globalCompositeOperation = 'source-over';
    });
  },

  candycane(c) {
    bereiche(c, (h) => {
      flaeche(c, h, '#fbfaf6');
      const s = 0.9;
      const streifen = (x0, w, f) => {
        c.beginPath();
        c.moveTo(x0, 0);
        c.lineTo(x0 + w, 0);
        c.lineTo(x0 + w + s * h, h);
        c.lineTo(x0 + s * h, h);
        c.closePath();
        c.fillStyle = f;
        c.fill();
      };
      for (let k = -8; k <= 4; k++) {
        const x0 = k * 128;
        streifen(x0, 46, '#d71f2d');
        streifen(x0 + 58, 8, '#23984f');
        streifen(x0 + 72, 8, '#23984f');
      }
    });
  },

  peppermint(c) {
    bereiche(c, (h) => {
      const g = c.createLinearGradient(0, 0, ATLAS_B, 0);
      g.addColorStop(0, '#fde9ee');
      g.addColorStop(0.5, '#ffffff');
      g.addColorStop(1, '#fde9ee');
      flaeche(c, h, g);
      const rs = zufall(61);
      for (let i = 0; i < h / 3; i++) kreis(c, rs() * ATLAS_B, rs() * h, 0.8 + rs() * 1.4, 'rgba(255,170,190,0.25)');
      for (let reihe = 0; reihe * 64 < h + 64; reihe++) {
        const y = reihe * 64 + 30;
        for (let s = -1; s <= 4; s++) minze(c, s * 64 + (reihe % 2 ? 32 : 0) + 32, y, 23, reihe * 0.7 + s);
      }
    });
  },

  santa(c) {
    const rn = zufall(91), rf = zufall(92);
    bereiche(c, (h, teil) => {
      flaeche(c, h, '#c1121f');
      for (let i = 0; i < h * 3; i++) kreis(c, rn() * ATLAS_B, rn() * h, 0.8 + rn(), rn() < 0.5 ? 'rgba(90,0,10,0.25)' : 'rgba(255,120,120,0.12)');
      if (teil === 'rohr') {
        fell(c, ATLAS_B - 36, 0, 36, h, rf);
        for (const y of [150, 290, 430]) {
          kreis(c, ATLAS_B - 62, y, 9, '#141416');
          kreis(c, ATLAS_B - 65, y - 3, 3, 'rgba(255,255,255,0.4)');
        }
      } else {
        fell(c, 0, 0, ATLAS_B, 26, rf);
        fell(c, 0, h - 26, ATLAS_B, 26, rf);
        c.fillStyle = '#141416';
        c.fillRect(0, h * 0.5 - 32, ATLAS_B, 64);
        c.fillStyle = 'rgba(255,255,255,0.12)';
        c.fillRect(0, h * 0.5 - 26, ATLAS_B, 3);
        schnalle(c, 128, h * 0.5, 74, 60);
      }
    });
  },

  snowman(c) {
    const rn = zufall(101);
    bereiche(c, (h, teil) => {
      flaeche(c, h, '#f4f8fb');
      for (let i = 0; i < h * 2; i++) kreis(c, rn() * ATLAS_B, rn() * h, 1 + rn() * 3, rn() < 0.5 ? 'rgba(160,188,215,0.18)' : 'rgba(255,255,255,0.7)');
      if (teil === 'rohr') {
        for (const y of [120, 240, 360]) kohle(c, ATLAS_B - 4, y, 14);
        const y0 = h - 110;
        const farben = ['#d62b2b', '#f4f1ea', '#2e8b4f', '#f4f1ea'];
        for (let i = 0; i < 8; i++) {
          c.fillStyle = farben[i % 4];
          c.fillRect(0, y0 + i * 11, ATLAS_B, 11);
        }
        c.strokeStyle = 'rgba(0,0,0,0.12)';
        c.lineWidth = 1.5;
        for (let x = 0; x < ATLAS_B; x += 8) {
          for (let i = 0; i < 8; i++) {
            c.beginPath();
            c.moveTo(x, y0 + i * 11 + 2);
            c.lineTo(x + 4, y0 + i * 11 + 8);
            c.lineTo(x + 8, y0 + i * 11 + 2);
            c.stroke();
          }
        }
      } else {
        for (const y of [h * 0.22, h * 0.5, h * 0.78]) kohle(c, 128, y, 15);
      }
    });
  },

  giftwrap(c) {
    const rs = zufall(111);
    bereiche(c, (h) => {
      flaeche(c, h, '#1f4fbf');
      for (let i = 0; i < Math.round(h / 12); i++) {
        const x = rs() * ATLAS_B, y = rs() * h, art = rs();
        if (art < 0.5) flocke(c, x, y, 8, 'rgba(255,255,255,0.9)', 2);
        else stern(c, x, y, 7, 3, 5, '#f2c14e');
      }
      band(c, true, 128, 32, h);
      band(c, false, h * 0.5, 32, h);
    });
  },

  lights(c, glow) {
    const farben = ['#ff3b3b', '#ffd23b', '#3bb4ff', '#4dff7a', '#ff6bd6', '#ff9a2b'];
    const rn = zufall(121);
    bereiche(c, (h, teil) => {
      flaeche(c, h, glow ? '#000000' : '#10261a');
      for (let i = 0; i < h * 2; i++) {
        const x = rn() * ATLAS_B, y = rn() * h, a = rn() * TAU, dunkel = rn() < 0.5;
        if (!glow) {
          c.strokeStyle = dunkel ? 'rgba(0,0,0,0.25)' : 'rgba(80,140,95,0.2)';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
          c.stroke();
        }
      }
      const reihen = teil === 'rohr' ? 5 : 3;
      let k = 0;
      for (let ri = 0; ri < reihen; ri++) {
        const y0 = ((ri + 0.5) * h) / reihen;
        const welle = (x) => y0 + Math.sin(x * 0.05 + ri * 1.7) * 12;
        if (!glow) {
          c.strokeStyle = '#0a3319';
          c.lineWidth = 3;
          c.beginPath();
          for (let x = 0; x <= ATLAS_B; x += 4) {
            if (x) c.lineTo(x, welle(x));
            else c.moveTo(x, welle(x));
          }
          c.stroke();
        }
        for (let x = 16; x < ATLAS_B; x += 32, k++) {
          const auf = k % 2 ? 1 : -1;
          birne(c, x, welle(x) + auf * 15, 9, farben[k % farben.length], auf > 0 ? 0 : Math.PI, glow);
        }
      }
    });
  },

  rudolph(c) {
    const rf = zufall(131);
    bereiche(c, (h, teil) => {
      flaeche(c, h, '#8a5a36');
      for (let i = 0; i < h * 3; i++) {
        const x = rf() * ATLAS_B, y = rf() * h, a = rf() * 0.6 - 0.3, dunkel = rf() < 0.5;
        c.strokeStyle = dunkel ? 'rgba(60,35,18,0.35)' : 'rgba(195,145,98,0.3)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.sin(a) * 6, y + 7);
        c.stroke();
      }
      const g = c.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0, '#f1dfc2');
      g.addColorStop(0.65, 'rgba(241,223,194,0.9)');
      g.addColorStop(1, 'rgba(241,223,194,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, h);
      const gurt = (y) => {
        c.fillStyle = '#8f1a24';
        c.fillRect(0, y - 12, ATLAS_B, 24);
        c.fillStyle = '#d4a93c';
        c.fillRect(0, y - 12, ATLAS_B, 3);
        c.fillRect(0, y + 9, ATLAS_B, 3);
        for (let x = 21; x < ATLAS_B; x += 42) glocke(c, x, y, 10);
      };
      if (teil === 'rohr') gurt(150);
      else gurt(h * 0.5);
    });
  },

  sweater(c) {
    bereiche(c, (h, teil) => {
      const n = Math.ceil(h / 8);
      if (teil === 'rohr') {
        pulliBand(c, 0, 3, 'G', null);
        pulliZacken(c, 3, 'G', 'W');
        pulliBand(c, 5, 9, 'R', PULLI_FLOCKE, 16, 4);
        pulliZacken(c, 14, 'R', 'W');
        pulliBand(c, 16, 10, 'W', PULLI_BAUM, 16, 12);
        pulliZacken(c, 26, 'W', 'G');
        pulliBand(c, 28, 9, 'R', PULLI_FLOCKE, 16, 12);
        pulliZacken(c, 37, 'R', 'W');
        pulliBand(c, 39, 10, 'G', PULLI_BAUM.map((z) => z.replace(/G/g, 'W')), 16, 4);
        pulliZacken(c, 49, 'G', 'R');
        pulliBand(c, 51, 9, 'R', PULLI_FLOCKE, 16, 4);
        pulliZacken(c, 60, 'R', 'W');
        pulliBand(c, 62, n - 62, 'G', null);
      } else {
        pulliBand(c, 0, 3, 'G', null);
        pulliZacken(c, 3, 'G', 'W');
        pulliBand(c, 5, 10, 'R', PULLI_BAUM, 16, 4);
        pulliZacken(c, 15, 'R', 'W');
        pulliBand(c, 17, 9, 'W', PULLI_FLOCKE.map((z) => z.replace(/W/g, 'R')), 16, 12);
        pulliZacken(c, 26, 'W', 'R');
        pulliBand(c, 28, 10, 'R', PULLI_BAUM, 16, 12);
        pulliZacken(c, 38, 'R', 'W');
        pulliBand(c, 40, n - 40, 'G', null);
      }
    });
  },

  tree(c, glow) {
    const rn = zufall(141), rk = zufall(142), rl = zufall(143);
    const kugeln = ['#d62b2b', '#f2c14e', '#2f6fd6', '#d9dde6', '#b84ad6'];
    bereiche(c, (h) => {
      flaeche(c, h, glow ? '#000000' : '#1d6536');
      for (let i = 0; i < h * 4; i++) {
        const x = rn() * ATLAS_B, y = rn() * h, a = rn() * TAU, hell = rn() < 0.5;
        if (!glow) {
          c.strokeStyle = hell ? 'rgba(90,170,100,0.35)' : 'rgba(5,40,18,0.4)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
          c.stroke();
        }
      }
      if (!glow) {
        c.strokeStyle = '#e8c252';
        c.lineWidth = 5;
        for (let y0 = 50; y0 < h; y0 += 125) {
          c.beginPath();
          for (let x = 0; x <= ATLAS_B; x += 4) {
            const y = y0 + Math.sin(x * 0.045) * 18;
            if (x) c.lineTo(x, y);
            else c.moveTo(x, y);
          }
          c.stroke();
        }
      }
      for (let i = 0; i < Math.round(h / 36); i++) {
        const x = 14 + rk() * (ATLAS_B - 28), y = 14 + rk() * (h - 28), r = 10 + rk() * 5, f = kugeln[(rk() * kugeln.length) | 0];
        if (!glow) glanzKugel(c, x, y, r, f);
      }
      for (let i = 0; i < Math.round(h / 10); i++) {
        const x = rl() * ATLAS_B, y = rl() * h;
        if (glow) {
          const g = c.createRadialGradient(x, y, 0, x, y, 9);
          g.addColorStop(0, '#fff3c0');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          kreis(c, x, y, 9, g);
        } else kreis(c, x, y, 2.6, '#fff3c0');
      }
    });
  },
};

const ABZEICHEN = {
  flocke(c) {
    kreis(c, 64, 64, 64, '#ffffff');
    flocke(c, 64, 64, 44, '#2f7fd6', 8);
  },
  stern(c) {
    kreis(c, 64, 64, 64, '#b10f1f');
    stern(c, 64, 68, 50, 21, 5, '#f2c14e');
  },
  stechpalme(c) {
    kreis(c, 64, 64, 64, '#ffffff');
    stechpalme(c, 60, 66, 52, 20, -2.5, '#2f8a4a', '#5cc077');
    stechpalme(c, 68, 66, 52, 20, -0.6, '#24783d', '#4fae66');
    for (const [x, y] of [[56, 66], [70, 64], [63, 76]]) beere(c, x, y, 10);
  },
  tasse(c) {
    kreis(c, 64, 64, 64, '#ffffff');
    c.strokeStyle = '#c21d33';
    c.lineWidth = 9;
    c.beginPath();
    c.arc(88, 72, 14, -1.3, 1.3);
    c.stroke();
    c.fillStyle = '#c21d33';
    rundRechteck(c, 32, 50, 58, 50, 10);
    c.fill();
    c.fillStyle = '#6b3a1e';
    c.beginPath();
    c.ellipse(61, 52, 27, 7, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(150,150,160,0.8)';
    c.lineWidth = 5;
    c.lineCap = 'round';
    for (const x of [50, 66]) {
      c.beginPath();
      c.moveTo(x, 42);
      c.bezierCurveTo(x - 8, 34, x + 8, 28, x, 18);
      c.stroke();
    }
  },
  lebkuchen(c) {
    kreis(c, 64, 64, 64, '#fff2de');
    gedreht(c, 64, 68, 0, () => lebkuchenmann(c, 100, '#a8592a', '#fffaf2'));
  },
  kugel(c) {
    kreis(c, 64, 64, 64, '#12306a');
    kreis(c, 64, 60, 38, '#cfe8fb');
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(64, 84, 34, 12, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#2e8b4f';
    c.beginPath();
    c.moveTo(64, 40);
    c.lineTo(80, 80);
    c.lineTo(48, 80);
    c.closePath();
    c.fill();
    c.fillStyle = '#b8871d';
    rundRechteck(c, 36, 96, 56, 14, 4);
    c.fill();
    for (const [x, y] of [[48, 52], [80, 48], [74, 66], [52, 70]]) kreis(c, x, y, 3, '#ffffff');
  },
  funkeln(c) {
    kreis(c, 64, 64, 64, '#c3c9d4');
    funkeln(c, 64, 64, 48, '#ffffff');
    for (const [x, y, f] of [[30, 34, '#ff5fb8'], [96, 38, '#5ee7ff'], [94, 92, '#ffd95e'], [34, 94, '#b48cff']]) funkeln(c, x, y, 14, f);
  },
  mond(c) {
    kreis(c, 64, 64, 64, '#141a44');
    kreis(c, 58, 64, 34, '#ffe27a');
    kreis(c, 74, 56, 30, '#141a44');
    stern(c, 92, 36, 10, 4, 5, '#ffffff');
    stern(c, 96, 84, 7, 3, 5, '#ffffff');
  },
  pfefferminz(c) {
    for (let i = 0; i < 12; i++) {
      c.beginPath();
      c.moveTo(64, 64);
      c.arc(64, 64, 64, (i * TAU) / 12, ((i + 1) * TAU) / 12);
      c.closePath();
      c.fillStyle = i % 2 ? '#ffffff' : '#d71f2d';
      c.fill();
    }
    kreis(c, 64, 64, 14, '#ffffff');
  },
  muetze(c) {
    kreis(c, 64, 64, 64, '#ffffff');
    c.fillStyle = '#c1121f';
    c.beginPath();
    c.moveTo(28, 86);
    c.quadraticCurveTo(48, 20, 96, 30);
    c.lineTo(100, 86);
    c.closePath();
    c.fill();
    c.fillStyle = '#e8e8e4';
    rundRechteck(c, 22, 80, 84, 20, 10);
    c.fill();
    kreis(c, 98, 30, 12, '#e8e8e4');
  },
  schneemann(c) {
    kreis(c, 64, 64, 64, '#bfe3f7');
    kreis(c, 64, 64, 44, '#ffffff');
    kohle(c, 50, 54, 6);
    kohle(c, 78, 54, 6);
    c.fillStyle = '#f07b1a';
    c.beginPath();
    c.moveTo(62, 62);
    c.lineTo(96, 70);
    c.lineTo(62, 72);
    c.closePath();
    c.fill();
    for (let i = 0; i < 5; i++) kohle(c, 46 + i * 9, 86 + Math.sin((i / 4) * Math.PI) * 5, 3.5);
  },
  geschenk(c) {
    kreis(c, 64, 64, 64, '#1f4fbf');
    c.fillStyle = '#d62839';
    c.fillRect(34, 54, 60, 44);
    c.fillStyle = '#b81f30';
    c.fillRect(30, 46, 68, 14);
    c.fillStyle = '#f2c14e';
    c.fillRect(58, 46, 12, 52);
    c.strokeStyle = '#f2c14e';
    c.lineWidth = 7;
    c.beginPath();
    c.ellipse(52, 38, 12, 8, -0.4, 0, TAU);
    c.moveTo(88, 38);
    c.ellipse(76, 38, 12, 8, 0.4, 0, TAU);
    c.stroke();
  },
  schnalle(c) {
    kreis(c, 64, 64, 64, '#141416');
    schnalle(c, 64, 64, 84, 70);
  },
  pulli(c) {
    kreis(c, 64, 64, 64, '#ffffff');
    c.fillStyle = '#c2182a';
    c.beginPath();
    c.moveTo(40, 34);
    c.lineTo(88, 34);
    c.lineTo(108, 58);
    c.lineTo(96, 68);
    c.lineTo(88, 60);
    c.lineTo(88, 98);
    c.lineTo(40, 98);
    c.lineTo(40, 60);
    c.lineTo(32, 68);
    c.lineTo(20, 58);
    c.closePath();
    c.fill();
    c.fillStyle = '#1f7a45';
    c.fillRect(40, 90, 48, 8);
    c.fillRect(54, 34, 20, 6);
    c.strokeStyle = '#f4efe6';
    c.lineWidth = 5;
    c.beginPath();
    for (let i = 0; i <= 6; i++) {
      const x = 42 + i * 7.3, y = i % 2 ? 72 : 64;
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
    flocke(c, 64, 50, 7, '#f4efe6', 2.5);
  },
  birne(c) {
    kreis(c, 64, 64, 64, '#10261a');
    const g = c.createRadialGradient(64, 72, 4, 64, 72, 56);
    g.addColorStop(0, 'rgba(255,220,90,0.9)');
    g.addColorStop(1, 'rgba(255,220,90,0)');
    kreis(c, 64, 72, 56, g);
    birne(c, 64, 64, 26, '#ffd23b', 0, false);
  },
  rentier(c) {
    kreis(c, 64, 64, 64, '#fff2de');
    c.strokeStyle = '#8a6a44';
    c.lineWidth = 6;
    c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(64 + s * 16, 44);
      c.lineTo(64 + s * 34, 16);
      c.moveTo(64 + s * 26, 30);
      c.lineTo(64 + s * 42, 30);
      c.moveTo(64 + s * 30, 22);
      c.lineTo(64 + s * 24, 10);
      c.stroke();
    }
    c.fillStyle = '#8a5a36';
    c.beginPath();
    c.ellipse(64, 70, 26, 32, 0, 0, TAU);
    c.fill();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(64 + s * 30, 54, 12, 6, s * 0.5, 0, TAU);
      c.fill();
    }
    kohle(c, 54, 62, 5);
    kohle(c, 74, 62, 5);
    kreis(c, 64, 92, 12, '#e3122b');
    kreis(c, 60, 88, 4, 'rgba(255,255,255,0.7)');
  },
  baum(c) {
    kreis(c, 64, 64, 64, '#ffffff');
    c.fillStyle = '#6b4226';
    c.fillRect(58, 92, 12, 16);
    c.fillStyle = '#2e8b4f';
    for (const [y, w] of [[96, 36], [74, 28], [52, 20]]) {
      c.beginPath();
      c.moveTo(64, y - 34);
      c.lineTo(64 + w, y);
      c.lineTo(64 - w, y);
      c.closePath();
      c.fill();
    }
    stern(c, 64, 22, 12, 5, 5, '#f2c14e');
    for (const [x, y, f] of [[54, 86, '#d62b2b'], [76, 80, '#2f6fd6'], [62, 64, '#f2c14e'], [70, 48, '#d62b2b']]) kreis(c, x, y, 4.5, f);
  },
};

const MUNITION = {
  pfefferminz(c) {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#d71f2d';
      c.fillRect(i * 16, 0, 16, 64);
    }
  },
};

const texturCache = new Map();

function leinwand(b, h, maler, glow) {
  const cv = document.createElement('canvas');
  cv.width = b;
  cv.height = h;
  maler(cv.getContext('2d'), glow);
  return cv;
}

function alsTextur(cv, wiederholen) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = wiederholen ? THREE.RepeatWrapping : THREE.MirroredRepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  return t;
}

const WIEDERHOLEN = new Set(['candycane']);

export function atlasTextur(name, glow) {
  const key = 'atlas:' + name + (glow ? ':glow' : '');
  if (!texturCache.has(key)) {
    const maler = MALER[name] || MALER.splatter;
    texturCache.set(key, alsTextur(leinwand(ATLAS_B, ATLAS_H, maler, !!glow), WIEDERHOLEN.has(name)));
  }
  return texturCache.get(key);
}

export function abzeichenTextur(name) {
  const key = 'abz:' + name;
  if (!texturCache.has(key)) {
    const t = new THREE.CanvasTexture(leinwand(128, 128, ABZEICHEN[name] || ABZEICHEN.stern));
    t.colorSpace = THREE.SRGBColorSpace;
    texturCache.set(key, t);
  }
  return texturCache.get(key);
}

export function munitionTextur(name) {
  const key = 'mun:' + name;
  if (!texturCache.has(key)) {
    const t = new THREE.CanvasTexture(leinwand(128, 64, MUNITION[name] || MUNITION.pfefferminz));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    texturCache.set(key, t);
  }
  return texturCache.get(key);
}

export const WINTER_SKINS = [
  { id: 'frost', name: 'Frost', kalender: true, ersatz: 0xbfe8fa, color: 0xffffff, muster: 'frost', leucht: 0.55, metal: 0.1, rough: 0.2, abzeichen: 'flocke', aufsatz: ['eiszapfen'], teile: { ringe: { farbe: 0xf2fbff, rough: 0.2 }, gestell: { farbe: 0x7fb0d4, rough: 0.35, metal: 0.2 }, baelle: { farbe: 0xdcf5ff, leucht: 0.35, rough: 0.15 } } },
  { id: 'ornament', name: 'Ornament', pass: 2, ersatz: 0xc1121f, color: 0xffffff, muster: 'ornament', metal: 0.3, rough: 0.14, abzeichen: 'stern', teile: { ringe: { farbe: 0xe6b422, metal: 0.7, rough: 0.2 }, gestell: { farbe: 0x7a0c16, metal: 0.3, rough: 0.3 }, baelle: { farbe: 0xf2c14e, metal: 0.65, rough: 0.2 } } },
  { id: 'holly', name: 'Holly', pass: 2, ersatz: 0x1d5a32, color: 0xffffff, muster: 'holly', rough: 0.55, abzeichen: 'stechpalme', aufsatz: ['stechpalme'], teile: { ringe: { farbe: 0x8e1520, rough: 0.4 }, gestell: { farbe: 0x123a22 } } },
  { id: 'cocoa', name: 'Hot Cocoa', pass: 2, ersatz: 0x6b3d22, color: 0xffffff, muster: 'hotcocoa', rough: 0.5, abzeichen: 'tasse', teile: { ringe: { farbe: 0xf5e6d0, rough: 0.6 }, gestell: { farbe: 0x3a1f12 }, baelle: { farbe: 0xfff6ea, rough: 0.95 } } },
  { id: 'gingerbread', name: 'Gingerbread', pass: 2, ersatz: 0xb8672e, color: 0xffffff, muster: 'gingerbread', rough: 0.85, abzeichen: 'lebkuchen', teile: { ringe: { farbe: 0xfffaf2, rough: 0.6 }, gestell: { farbe: 0x5a2e12 }, baelle: { farbe: 0xe0303c, rough: 0.25 } } },
  { id: 'snowglobe', name: 'Snow Globe', pass: 2, ersatz: 0x1f3f86, color: 0xffffff, muster: 'snowglobe', metal: 0.15, rough: 0.1, abzeichen: 'kugel', aufsatz: ['glaskuppel'], teile: { ringe: { farbe: 0xd9b24c, metal: 0.6, rough: 0.25 }, gestell: { farbe: 0x6b3f22 }, baelle: { aus: true } } },
  { id: 'tinsel', name: 'Tinsel', kalender: true, ersatz: 0xc9ced8, color: 0xffffff, muster: 'tinsel', leucht: 0.6, metal: 0.55, rough: 0.28, abzeichen: 'funkeln', teile: { ringe: { farbe: 0xff3d9a, metal: 0.5, rough: 0.25 }, gestell: { farbe: 0x6a6f7c, metal: 0.5, rough: 0.3 }, baelle: { farbe: 0xe6e9ef, metal: 0.6, rough: 0.2 } } },
  { id: 'aurora', name: 'Aurora', kalender: true, ersatz: 0x2dd4a8, color: 0xffffff, muster: 'aurora', leucht: 0.9, rough: 0.4, abzeichen: 'mond', teile: { ringe: { farbe: 0x1c2450 }, gestell: { farbe: 0x141a3c }, baelle: { farbe: 0xd9fff2, leucht: 0.25 } } },
  { id: 'candycane', name: 'Candy Cane', pass: 2, ersatz: 0xd71f2d, color: 0xffffff, muster: 'candycane', rough: 0.22, abzeichen: 'pfefferminz', teile: { ringe: { farbe: 0xffffff, rough: 0.2 }, gestell: { farbe: 0xd71f2d, rough: 0.25 }, baelle: { muster: 'pfefferminz', farbe: 0xffffff, rough: 0.2 } } },
  { id: 'santa', name: 'Santa', pass: 2, ersatz: 0xc1121f, color: 0xffffff, muster: 'santa', rough: 0.75, abzeichen: 'schnalle', aufsatz: ['weihnachtsmuetze'], teile: { abzeichenRing: { farbe: 0x141416, rough: 0.5 }, ringe: { farbe: 0xfbfbfb, rough: 1 }, gestell: { farbe: 0x1b1b1f, rough: 0.5 }, baelle: { aus: true } } },
  { id: 'snowman', name: 'Snowman', pass: 2, ersatz: 0xf4f8fb, color: 0xffffff, muster: 'snowman', rough: 0.9, abzeichen: 'schneemann', aufsatz: ['zylinderhut', 'karotte'], teile: { ringe: { farbe: 0x1b1b1f }, gestell: { farbe: 0x1b1b1f }, baelle: { aus: true } } },
  { id: 'giftwrap', name: 'Gift Wrap', pass: 2, ersatz: 0x1f4fbf, color: 0xffffff, muster: 'giftwrap', rough: 0.45, abzeichen: 'geschenk', aufsatz: ['schleife'], teile: { ringe: { farbe: 0xd62839, rough: 0.35 }, gestell: { farbe: 0xd4a93c, metal: 0.4, rough: 0.35 } } },
  { id: 'lights', name: 'Christmas Lights', kalender: true, ersatz: 0x10261a, color: 0xffffff, muster: 'lights', leucht: 1.1, rough: 0.6, abzeichen: 'birne', teile: { ringe: { farbe: 0x0c1f14 }, gestell: { farbe: 0x0c1f14 }, baelle: { farbe: 0xfff1c9, leucht: 0.7 } } },
  { id: 'rudolph', name: 'Rudolph', pass: 2, ersatz: 0x8a5a36, color: 0xffffff, muster: 'rudolph', rough: 0.95, abzeichen: 'rentier', aufsatz: ['geweih', 'nase'], teile: { ringe: { farbe: 0x4a2e1a, rough: 0.6 }, gestell: { farbe: 0x3b2414 } } },
  { id: 'tree', name: 'Christmas Tree', pass: 2, ersatz: 0x1d6536, color: 0xffffff, muster: 'tree', leucht: 0.6, rough: 0.8, abzeichen: 'baum', aufsatz: ['stern'], teile: { ringe: { farbe: 0xd4a93c, metal: 0.5, rough: 0.3 }, gestell: { farbe: 0x5a3a1e } } },
  { id: 'sweater', name: 'Ugly Sweater', kalender: true, ersatz: 0xc2182a, color: 0xffffff, muster: 'sweater', rough: 0.95, abzeichen: 'pulli', teile: { ringe: { farbe: 0x1f7a45, rough: 0.95 }, gestell: { farbe: 0x8e1520, rough: 0.9 }, abzeichenRing: { farbe: 0xf4efe6, rough: 0.9 } } },
  { id: 'peppermint', name: 'Peppermint', kalender: true, ersatz: 0xf7f1f2, color: 0xffffff, muster: 'peppermint', rough: 0.18, abzeichen: 'pfefferminz', teile: { ringe: { farbe: 0x3fbf8a, rough: 0.25 }, gestell: { farbe: 0xc8202c, rough: 0.25 }, baelle: { muster: 'pfefferminz', farbe: 0xffffff, rough: 0.2 } } },
];
