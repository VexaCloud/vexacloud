export const net = {
  ws: null,
  online: false,
  myId: -1,
  hostId: -1,
  isPrivate: false,
};

export function netIsHost() {
  return net.online && net.myId === net.hostId && net.myId >= 0;
}

function serverUrl(room) {
  if (new URLSearchParams(location.search).get('local') === '1') return 'ws://localhost:2568';
  const base = 'wss://pth.motionmangames.com';
  const inst = room != null ? Math.floor(Number(room) / 100000) : 0;
  return inst >= 1 ? base + '/?i=' + inst : base;
}

export function netConnect(name, room, onMsg, onFail, priv, extra) {
  let settled = false;
  const fail = (reason) => {
    if (settled) return;
    settled = true;
    if (net.ws) { try { net.ws.close(); } catch (e) {} }
    net.ws = null;
    net.online = false;
    onFail(reason);
  };
  const timeout = setTimeout(fail, 6000);
  let sock;
  try { sock = new WebSocket(serverUrl(room)); }
  catch (e) { clearTimeout(timeout); fail(); return; }
  net.ws = sock;

  sock.onopen = () => sock.send(JSON.stringify(Object.assign({ t: 'join', name, room, priv: priv ? 1 : 0, f: 2 }, extra)));
  sock.onmessage = (ev) => {
    let m;
    try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.t === 'welcome') {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      net.online = true;
      net.myId = m.id;
      net.hostId = m.host;
      net.isPrivate = !!m.priv;
    } else if (m.t === 'joinfail' || m.t === 'full') {
      clearTimeout(timeout);
      fail(m.reason || 'full');
      return;
    } else if (m.t === 'host') {
      net.hostId = m.id;
    }
    if (net.online) onMsg(m);
  };
  sock.onerror = () => { if (!settled) fail(); };
  sock.onclose = () => {
    const wasOnline = net.online;
    net.online = false;
    net.ws = null;
    if (!settled) fail();
    else if (wasOnline) onMsg({ t: 'dropped' });
  };
}

export async function serverZeit() {
  const basis = serverUrl(null).replace(/^ws/, 'http').replace(/\/\?.*$/, '').replace(/\/$/, '');
  const ab = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = setTimeout(() => { if (ab) ab.abort(); }, 4000);
  try {
    const r = await fetch(basis + '/stats?raw=1', ab ? { signal: ab.signal, cache: 'no-store' } : { cache: 'no-store' });
    const j = await r.json();
    return Number.isFinite(j.now) ? j.now : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export function netSend(obj) {
  if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(obj));
}

export function netDisconnect() {
  net.online = false;
  net.myId = -1;
  net.hostId = -1;
  if (net.ws) {
    const s = net.ws;
    net.ws = null;
    s.onclose = null;
    try { s.close(); } catch (e) {}
  }
}
