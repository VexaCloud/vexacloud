import * as THREE from 'three';
import { buildCharacter } from './character.js';
import { winterAbzeichenBild, streifenPinsel } from './abzeichen-winter.js';

export const BOT_NAMES = ['Blobby', 'Miss_Splat', 'Camo_Carl', 'HueMan', 'Inkognito', 'SirSneak', 'Wallflower', 'Dr_Dye', 'Pigmento', 'Sneaky_B'];

export const BOT_POSES = [0, 4, 5, 6];

export function shiftColor(hex, err) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v, d) => Math.max(0, Math.min(255, Math.round(v + d)));
  const r = ch((n >> 16) & 255, (Math.random() - 0.5) * 2 * err * 255);
  const g = ch((n >> 8) & 255, (Math.random() - 0.5) * 2 * err * 255);
  const b = ch(n & 255, (Math.random() - 0.5) * 2 * err * 255);
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

export function makeBot(level, skill, name, variante) {
  const c = buildCharacter(variante);

  c.mesh.material.dispose();
  c.mesh.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
  return {
    char: c,
    root: c.root,
    mesh: c.mesh,
    skinRT: null,
    stamps: null,
    shownStamps: 0,
    skill,
    name,
    variante: variante || 'classic',
    found: false,
    isPlayer: false,
  };
}

function abzeichenMalen(c, art, x, y) {
  const bild = winterAbzeichenBild(art);
  if (bild) {
    c.drawImage(bild, x - 16, y - 16, 32, 32);
    return;
  }
  c.save();
  c.fillStyle = '#ffd93d';
  c.strokeStyle = '#3a2a00';
  c.lineWidth = 2;
  if (art === 'stern') {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 6 : 13;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.stroke();
  } else if (art === 'pinsel') {
    c.translate(x, y);
    c.rotate(-0.7);
    c.fillStyle = '#c9955a';
    c.fillRect(-3, -15, 6, 17);
    c.strokeRect(-3, -15, 6, 17);
    c.fillStyle = '#ffd93d';
    c.fillRect(-5, 2, 10, 11);
    c.strokeRect(-5, 2, 10, 11);
  } else if (art === 'krone') {
    c.beginPath();
    c.moveTo(x - 13, y + 8);
    c.lineTo(x - 14, y - 6);
    c.lineTo(x - 6, y);
    c.lineTo(x, y - 10);
    c.lineTo(x + 6, y);
    c.lineTo(x + 14, y - 6);
    c.lineTo(x + 13, y + 8);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();
}

export function makeNameTag(name, color, stil) {
  const st = stil || {};
  const titel = st.titel || null;
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = titel ? 84 : 64;
  const c = cv.getContext('2d');
  const h = titel ? 74 : 52;
  c.fillStyle = 'rgba(16, 14, 20, 0.55)';
  c.beginPath();
  c.roundRect ? c.roundRect(28, 6, 200, h, 26) : c.rect(28, 6, 200, h);
  c.fill();
  if (st.farbe) {
    c.lineWidth = 5;
    c.strokeStyle = st.streifen ? streifenPinsel(c) : st.farbe;
    c.beginPath();
    c.roundRect ? c.roundRect(30.5, 8.5, 195, h - 5, 24) : c.rect(30.5, 8.5, 195, h - 5);
    c.stroke();
  }
  c.fillStyle = color || '#ffffff';
  c.font = 'bold 30px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const dx = st.abzeichen ? 14 : 0;
  const ny = titel ? 30 : 34;
  c.fillText(name, 128 + dx, ny);
  if (st.abzeichen) abzeichenMalen(c, st.abzeichen, 128 + dx - c.measureText(name).width / 2 - 22, ny);
  if (titel) {
    c.fillStyle = '#ffe14d';
    c.font = 'bold 18px system-ui, sans-serif';
    c.fillText(titel, 128, 61);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
  sp.renderOrder = 998;
  sp.scale.set(1.1, titel ? 0.36 : 0.28, 1);
  sp.position.y = titel ? 2.29 : 2.25;
  return sp;
}

export function disposeBot(bot) {
  if (bot.skinRT) bot.skinRT.dispose();
  bot.mesh.material.dispose();
  bot.mesh.geometry.dispose();
  if (bot.mesh.skeleton) bot.mesh.skeleton.dispose();
  if (bot.tag) {
    bot.tag.material.map.dispose();
    bot.tag.material.dispose();
  }
}
