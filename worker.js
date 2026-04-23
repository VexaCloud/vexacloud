import manifestJSON from "__STATIC_CONTENT_MANIFEST";

const assetManifest = JSON.parse(manifestJSON);
const COOKIE_NAME = "login_id_su5278ahjk27shi88";
const COOKIE_VALUE = "true";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

function parseCookies(header = "") {
  const cookies = {};
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k) cookies[decodeURIComponent(k.trim())] = decodeURIComponent(v.join("=").trim());
  }
  return cookies;
}

function isAuthenticated(request) {
  const cookies = parseCookies(request.headers.get("Cookie") || "");
  return cookies[COOKIE_NAME] === COOKIE_VALUE;
}

function getMimeType(path) {
  const ext = path.split('.').pop().toLowerCase();
  const types = {
    html: "text/html",
    js: "application/javascript",
    css: "text/css",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    svg: "image/svg+xml",
    json: "application/json",
    woff2: "font/woff2"
  };
  return types[ext] || "application/octet-stream";
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/__auth/set-cookie" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return new Response("Bad request", { status: 400 }); }
      
      if (env.AUTH_INTERNAL_TOKEN && body.token !== env.AUTH_INTERNAL_TOKEN) {
        return new Response("Forbidden", { status: 403 });
      }
      if (body.grant !== COOKIE_VALUE) {
        return new Response("Forbidden", { status: 403 });
      }

      const headers = new Headers({ "Content-Type": "application/json" });
      headers.append(
        "Set-Cookie",
        `${COOKIE_NAME}=${COOKIE_VALUE}; Max-Age=${COOKIE_MAX_AGE}; Path=/; HttpOnly; SameSite=Strict; Secure`
      );
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }

    if (url.pathname === "/__auth/logout") {
      const headers = new Headers({ Location: "/" });
      headers.append(
        "Set-Cookie",
        `${COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict; Secure`
      );
      return new Response(null, { status: 302, headers });
    }

    if (!isAuthenticated(request)) {
      return serveLoginPage();
    }

    let path = url.pathname;
    if (path.endsWith("/")) {
      path += "index.html";
    }
    const assetKey = path.startsWith("/") ? path.substring(1) : path;

    try {
      const asset = await env.__STATIC_CONTENT.get(assetKey, { type: "stream" });

      if (asset === null) {
        const indexFallback = await env.__STATIC_CONTENT.get("index.html", { type: "stream" });
        if (indexFallback) {
          return new Response(indexFallback, { headers: { "Content-Type": "text/html" } });
        }
        return new Response("Not found", { status: 404 });
      }

      return new Response(asset, {
        headers: { "Content-Type": getMimeType(assetKey) },
      });
    } catch (e) {
      return new Response("Internal Server Error", { status: 500 });
    }
  },
};

function serveLoginPage() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>VexaCloud | Secure Access</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Syne:wght@400;700;800&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #07090f;
      --surface: #0d1117;
      --border: #1c2333;
      --accent: #4f8cff;
      --accent-dim: #2a4a8a;
      --text: #e2e8f0;
      --muted: #4a5568;
      --error: #fc8181;
      --success: #68d391;
      --mono: 'Share Tech Mono', monospace;
      --sans: 'Syne', sans-serif;
    }
    html, body {
      height: 100%;
      background: var(--bg);
      color: var(--text);
      font-family: var(--sans);
      overflow: hidden;
    }
    body::before {
      content: '';
      position: fixed;
      inset: 0;
      background-image:
        linear-gradient(rgba(79,140,255,.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(79,140,255,.04) 1px, transparent 1px);
      background-size: 40px 40px;
      animation: gridPan 30s linear infinite;
      pointer-events: none;
      z-index: 0;
    }
    body::after {
      content: '';
      position: fixed;
      width: 600px;
      height: 600px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(79,140,255,.12) 0%, transparent 70%);
      top: 50%;
      left: 50%;
      transform: translate(-50%, -60%);
      pointer-events: none;
      z-index: 0;
      animation: orbPulse 6s ease-in-out infinite;
    }
    @keyframes gridPan {
      from { background-position: 0 0; }
      to { background-position: 40px 40px; }
    }
    @keyframes orbPulse {
      0%, 100% { opacity: .7; transform: translate(-50%, -60%) scale(1); }
      50% { opacity: 1; transform: translate(-50%, -60%) scale(1.08); }
    }
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    #root {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100dvh;
      padding: 24px 16px;
      gap: 32px;
    }
    .wordmark {
      font-family: var(--sans);
      font-weight: 800;
      font-size: 13px;
      letter-spacing: .35em;
      text-transform: uppercase;
      color: var(--muted);
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .wordmark .dot {
      width: 6px; height: 6px;
      border-radius: 50%;
      background: var(--accent);
      animation: orbPulse 2s ease-in-out infinite;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      width: 100%;
      max-width: 400px;
      padding: 36px 32px;
      animation: fadeUp .45s ease both;
      box-shadow:
        0 0 0 1px rgba(79,140,255,.06),
        0 24px 60px rgba(0,0,0,.5);
    }
    .card-title {
      font-size: 22px;
      font-weight: 700;
      margin-bottom: 4px;
      letter-spacing: -.02em;
    }
    .card-sub {
      font-size: 12px;
      font-family: var(--mono);
      color: var(--muted);
      margin-bottom: 28px;
      letter-spacing: .05em;
    }
    .tabs {
      display: flex;
      gap: 4px;
      margin-bottom: 28px;
      background: var(--bg);
      border-radius: 8px;
      padding: 4px;
    }
    .tab {
      flex: 1;
      text-align: center;
      padding: 8px 0;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: .03em;
      color: var(--muted);
      transition: background .2s, color .2s;
      user-select: none;
    }
    .tab.active {
      background: var(--border);
      color: var(--text);
    }
    .field { margin-bottom: 16px; }
    label {
      display: block;
      font-size: 11px;
      font-family: var(--mono);
      letter-spacing: .1em;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 6px;
    }
    input[type="text"],
    input[type="password"] {
      width: 100%;
      padding: 10px 12px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-family: var(--mono);
      font-size: 14px;
      outline: none;
      transition: border-color .2s, box-shadow .2s;
    }
    input:focus {
      border-color: var(--accent-dim);
      box-shadow: 0 0 0 3px rgba(79,140,255,.12);
    }
    button.primary {
      margin-top: 8px;
      width: 100%;
      padding: 12px;
      border: none;
      border-radius: 6px;
      background: var(--accent);
      color: #fff;
      font-family: var(--sans);
      font-size: 14px;
      font-weight: 700;
      letter-spacing: .05em;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background .2s, transform .1s;
    }
    button.primary:hover { background: #3a6fd1; }
    button.primary:active { transform: scale(.98); }
    button.primary:disabled { opacity: .5; cursor: not-allowed; }
    .spinner-btn {
      width: 16px; height: 16px;
      border: 2px solid rgba(255,255,255,.3);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin .7s linear infinite;
      display: none;
    }
    button.primary.loading .spinner-btn { display: block; }
    .msg {
      margin-top: 12px;
      font-size: 12px;
      font-family: var(--mono);
      min-height: 16px;
      letter-spacing: .03em;
    }
    .msg.error { color: var(--error); }
    .msg.success { color: var(--success); }
    #loading-screen {
      position: fixed; inset: 0;
      z-index: 99;
      background: var(--bg);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 20px;
      transition: opacity .4s;
    }
    #loading-screen .ld-logo {
      font-family: var(--sans);
      font-weight: 800;
      font-size: 20px;
      letter-spacing: .3em;
      text-transform: uppercase;
      color: var(--accent);
    }
    #loading-screen .ld-spinner {
      width: 36px; height: 36px;
      border: 3px solid var(--border);
      border-top-color: var(--accent);
      border-radius: 50%;
      animation: spin .8s linear infinite;
    }
    #loading-screen .ld-sub {
      font-family: var(--mono);
      font-size: 12px;
      color: var(--muted);
      letter-spacing: .08em;
    }
    .tab-content { display: none; }
    .tab-content.active { display: block; }
    footer {
      font-family: var(--mono);
      font-size: 10px;
      color: var(--muted);
      letter-spacing: .08em;
      opacity: .5;
    }
  </style>
</head>
<body>
<div id="loading-screen">
  <div class="ld-logo">VexaCloud</div>
  <div class="ld-spinner"></div>
  <div class="ld-sub">Establishing secure session&hellip;</div>
</div>
<div id="root">
  <div class="wordmark"><span class="dot"></span> VEXACLOUD SECURE ACCESS</div>
  <div class="card">
    <div class="card-title">Authentication</div>
    <div class="card-sub">restricted zone</div>
    <div class="tabs">
      <div class="tab" data-tab="signup">Create Account</div>
      <div class="tab active" data-tab="login">Log In</div>
    </div>
    <div id="login" class="tab-content active">
      <div class="field">
        <label for="login-username">Username</label>
        <input type="text" id="login-username" autocomplete="username" placeholder="username" />
      </div>
      <div class="field">
        <label for="login-password">Password</label>
        <input type="password" id="login-password" autocomplete="current-password" placeholder="••••••••" />
      </div>
      <button class="primary" id="login-btn">
        <span class="spinner-btn"></span>
        <span class="btn-label">Log In</span>
      </button>
      <div id="login-msg" class="msg"></div>
    </div>
    <div id="signup" class="tab-content">
      <div class="field">
        <label for="signup-username">Username</label>
        <input type="text" id="signup-username" autocomplete="username" placeholder="choose a username" />
      </div>
      <div class="field">
        <label for="signup-password">Password</label>
        <input type="password" id="signup-password" autocomplete="new-password" placeholder="••••••••" />
      </div>
      <button class="primary" id="signup-btn">
        <span class="spinner-btn"></span>
        <span class="btn-label">Request Access</span>
      </button>
      <div id="signup-msg" class="msg"></div>
    </div>
  </div>
  <footer>protected by vexacloud worker</footer>
</div>
<script src="https://unpkg.com/@supabase/supabase-js@2"></script>
<script>
(function () {
  'use strict';
  const SUPABASE_URL = "${SUPABASE_URL}";
  const SUPABASE_ANON_KEY = "${SUPABASE_ANON_KEY}";
  const COOKIE_NAME = "${COOKIE_NAME}";
  const { createClient } = window.supabase;
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  function setCookie(name, value, days) {
    const d = new Date();
    d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = name + "=" + value + "; expires=" + d.toUTCString() + "; path=/; SameSite=Lax";
  }

  function getCookie(name) {
    const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
    return match ? match[2] : null;
  }

  function generateID() {
    return String(100000 + Math.floor(Math.random() * 900000));
  }

  function loadCronitor() {
    const s = document.createElement('script');
    s.async = true;
    s.src = "https://rum.cronitor.io/script.js";
    document.head.appendChild(s);
    window.cronitor = window.cronitor || function() {
      (window.cronitor.q = window.cronitor.q || []).push(arguments);
    };
    cronitor('config', { clientKey: 'c983eb319c32e403949792590d38aae0' });
  }

  function setupUserIDAndBanCheck() {
    let userID = getCookie("userID");
    if (!userID) {
      userID = generateID();
      setCookie("userID", userID, 365);
    }
    const currentPath = window.location.pathname;
    const desiredPath = "/" + userID + "/";
    const banFile = "/banned/" + userID + ".html";

    fetch(banFile, { method: "HEAD", cache: "no-store" })
      .then(response => {
        if (response.ok) {
          window.location.replace(banFile);
          return;
        }
        if (currentPath !== desiredPath) {
          history.replaceState(null, "", desiredPath + window.location.search + window.location.hash);
        }
        loadCronitor();
        cronitor('ping', {
          monitor: 'user-id-' + userID,
          message: 'User ID: ' + userID,
          url: desiredPath
        });
      })
      .catch(() => {
        if (currentPath !== desiredPath) {
          history.replaceState(null, "", desiredPath + window.location.search + window.location.hash);
        }
        loadCronitor();
        cronitor('ping', {
          monitor: 'user-id-' + userID,
          message: 'User ID: ' + userID,
          url: desiredPath
        });
      });
  }

  const loadingScreen = document.getElementById('loading-screen');
  loadingScreen.style.opacity = '0';
  setTimeout(() => {
    loadingScreen.style.display = 'none';
    setupUserIDAndBanCheck();
  }, 400);

  if (getCookie(COOKIE_NAME) === 'true') { location.reload(); return; }

  function setMsg(el, text, type) {
    el.textContent = text;
    el.className = 'msg ' + (type || '');
  }
  function setLoading(btn, loading) {
    btn.disabled = loading;
    btn.classList.toggle('loading', loading);
  }

  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
      document.querySelectorAll('.msg').forEach(m => { m.textContent = ''; m.className = 'msg'; });
    });
  });

  document.getElementById('login-btn').addEventListener('click', async () => {
    const btn = document.getElementById('login-btn');
    const msg = document.getElementById('login-msg');
    const user = document.getElementById('login-username').value.trim();
    const pass = document.getElementById('login-password').value;
    setMsg(msg, '', '');
    if (!user || !pass) { setMsg(msg, 'Required fields missing.', 'error'); return; }
    setLoading(btn, true);
    const email = user + '@local.user';
    try {
      const { data: signInData, error: signInError } = await sb.auth.signInWithPassword({ email, password: pass });
      if (signInError) throw signInError;
      const { data: profiles, error: profileError } = await sb.from('profiles').select('role, allowed_user_ids').eq('username', user).limit(1);
      if (profileError || !profiles?.length) throw new Error('Profile error.');
      const role = profiles[0].role || 'user';
      const allowedIds = profiles[0].allowed_user_ids || [];
      const currentID = getCookie('userID');
      if (role !== 'admin' || !allowedIds.includes(currentID)) {
        throw new Error('Access denied.');
      }
      const cookieRes = await fetch('/__auth/set-cookie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grant: 'true' }),
      });
      if (!cookieRes.ok) throw new Error('Handshake failed.');
      setMsg(msg, 'Authenticated.', 'success');
      setTimeout(() => location.reload(), 600);
    } catch (err) {
      setMsg(msg, err.message, 'error');
    } finally {
      setLoading(btn, false);
    }
  });

  document.getElementById('signup-btn').addEventListener('click', async () => {
    const btn = document.getElementById('signup-btn');
    const msg = document.getElementById('signup-msg');
    const user = document.getElementById('signup-username').value.trim();
    const pass = document.getElementById('signup-password').value;
    setMsg(msg, '', '');
    if (!user || !pass) { setMsg(msg, 'Required fields missing.', 'error'); return; }
    setLoading(btn, true);
    const email = user + '@local.user';
    const currentID = getCookie('userID');
    try {
      const { data: signUpData, error: signUpError } = await sb.auth.signUp({ email, password: pass });
      if (signUpError) throw signUpError;
      const supaUser = signUpData.user;
      const { error: profileError } = await sb.from('profiles').insert({
        id: supaUser.id,
        username: user,
        role: 'user',
        allowed_user_ids: currentID ? [currentID] : [],
      });
      if (profileError) throw profileError;
      setMsg(msg, 'Request submitted.', 'success');
    } catch (err) {
      setMsg(msg, err.message, 'error');
    } finally {
      setLoading(btn, false);
    }
  });
})();
</script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'self'; script-src 'self' https://unpkg.com 'unsafe-inline' https://rum.cronitor.io; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src https://fonts.gstatic.com; connect-src https://vyrjjrgykqftryrisdbl.supabase.co https://rum.cronitor.io; img-src 'self' data:; frame-ancestors 'none';",
    },
  });
}
