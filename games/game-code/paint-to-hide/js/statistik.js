import { net, netSend } from './net.js';

const z = { zaehler: {}, gesendet: 0 };

export const statPlay = (Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6)).replace(/[^a-z0-9]/g, '');

export function statZaehle(k, n = 1) {
  z.zaehler[k] = (z.zaehler[k] || 0) + n;
}

export function statNehmen() {
  const alt = z.zaehler;
  z.zaehler = {};
  return Object.keys(alt).length ? alt : undefined;
}

export function statSenden(extra, sofort) {
  if (!net.online) return;
  const jetzt = Date.now();
  if (jetzt - z.gesendet < (sofort ? 2500 : 12000)) return;
  const m = Object.assign({ t: 'stat' }, extra || {});
  const zz = statNehmen();
  if (zz) m.z = zz;
  z.gesendet = jetzt;
  netSend(m);
}

export function statGeraet(touch) {
  if (!touch) return 'pc';
  return Math.min(screen.width || 0, screen.height || 0) >= 700 ? 'tablet' : 'mobil';
}
