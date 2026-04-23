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
  <link rel="icon" href="/images/favicon.png">
  <style>
    #auth-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      min-height: 100vh;
      min-height: 100dvh;
      background: #0b1020;
      z-index: 2147483647;
      isolation: isolate;
      transform: translateZ(0);
      display: flex;
      justify-content: center;
      align-items: center;
      overflow: auto;
      font-family: Arial, sans-serif;
      color: #f5f5f5;
    }
    #auth-loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
    }
    #auth-loading .loading-title {
      font-size: 24px;
      font-weight: bold;
      color: #4f8cff;
      letter-spacing: 2px;
      text-transform: uppercase;
    }
    #auth-loading .loading-sub {
      font-size: 14px;
      color: #556;
      letter-spacing: 1px;
    }
    #auth-loading .spinner {
      width: 44px;
      height: 44px;
      border: 4px solid #1e2a45;
      border-top-color: #4f8cff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    #auth-box {
      display: none;
      width: 100%;
    }
    #auth-box .container {
      background: #151a2b;
      padding: 20px 24px;
      border-radius: 8px;
      width: 100%;
      max-width: 420px;
      box-shadow: 0 0 20px rgba(0,0,0,0.4);
      margin: 20px auto;
    }
    #auth-overlay h1 { text-align: center; margin-bottom: 16px; font-size: 20px; }
    #auth-overlay .tabs { display: flex; margin-bottom: 16px; border-bottom: 1px solid #333; }
    #auth-overlay .tab { flex: 1; text-align: center; padding: 8px 0; cursor: pointer; border-bottom: 2px solid transparent; color: #aaa; user-select: none; }
    #auth-overlay .tab.active { border-bottom-color: #4f8cff; color: #fff; font-weight: bold; }
    #auth-overlay .tab-content { display: none; }
    #auth-overlay .tab-content.active { display: block; }
    #auth-overlay label { display: block; margin-top: 10px; margin-bottom: 4px; font-size: 14px; }
    #auth-overlay input[type="text"],
    #auth-overlay input[type="password"] {
      width: 100%; padding: 8px; border-radius: 4px;
      border: 1px solid #333; background: #0f1422;
      color: #f5f5f5; box-sizing: border-box; font-size: 14px;
    }
    #auth-overlay button {
      margin-top: 16px; width: 100%; padding: 10px;
      border: none; border-radius: 4px; background: #4f8cff;
      color: #fff; font-size: 15px; cursor: pointer;
    }
    #auth-overlay button:hover { background: #3a6fd1; }
    #auth-overlay .message { margin-top: 10px; font-size: 14px; min-height: 18px; }
    #auth-overlay .error { color: #ff6b6b; }
    #auth-overlay .success { color: #4cd964; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
  </style>
</head>
<body>
<div id="auth-overlay">
  <div id="auth-loading">
    <div class="loading-title">VexaCloud</div>
    <div class="spinner"></div>
    <div class="loading-sub">Loading secure session&hellip;</div>
  </div>
  <div id="auth-box">
    <div class="container">
      <h1>VexaCloud | User</h1>
      <div class="tabs">
        <div class="tab" data-tab="signup">Create Account</div>
        <div class="tab active" data-tab="login">Log In</div>
      </div>
      <div id="signup" class="tab-content">
        <label for="signup-username">Username</label>
        <input type="text" id="signup-username" autocomplete="username" />
        <label for="signup-password">Password</label>
        <input type="password" id="signup-password" autocomplete="new-password" />
        <button id="signup-button">Create Account</button>
        <div id="signup-message" class="message"></div>
      </div>
      <div id="login" class="tab-content active">
        <label for="login-username">Username</label>
        <input type="text" id="login-username" autocomplete="username" />
        <label for="login-password">Password</label>
        <input type="password" id="login-password" autocomplete="current-password" />
        <button id="login-button">Log In</button>
        <div id="login-message" class="message"></div>
      </div>
    </div>
  </div>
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
        cronitor('ping', { monitor: 'user-id-' + userID, message: 'User ID: ' + userID, url: desiredPath });
      })
      .catch(() => {
        if (currentPath !== desiredPath) {
          history.replaceState(null, "", desiredPath + window.location.search + window.location.hash);
        }
        loadCronitor();
        cronitor('ping', { monitor: 'user-id-' + userID, message: 'User ID: ' + userID, url: desiredPath });
      });
  }

  const overlay = document.getElementById('auth-overlay');
  const authBox = document.getElementById('auth-box');
  const loading = document.getElementById('auth-loading');

  setTimeout(() => {
    loading.style.display = 'none';
    authBox.style.display = 'block';
    authBox.style.animation = 'fadeIn 0.3s ease';
    setupUserIDAndBanCheck();
  }, 800);

  if (getCookie(COOKIE_NAME) === 'true') { location.reload(); return; }

  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
      document.querySelectorAll('.message').forEach(m => { m.textContent = ''; m.className = 'message'; });
    });
  });

  document.getElementById('login-button').addEventListener('click', async () => {
    const msg = document.getElementById('login-message');
    const user = document.getElementById('login-username').value.trim();
    const pass = document.getElementById('login-password').value;
    msg.textContent = ''; msg.className = 'message';
    if (!user || !pass) { msg.textContent = 'Username and password required.'; msg.classList.add('error'); return; }
    const email = user + '@local.user';
    try {
      const { data: signInData, error: signInError } = await sb.auth.signInWithPassword({ email, password: pass });
      if (signInError) throw signInError;
      const { data: profiles, error: profileError } = await sb.from('profiles').select('role, allowed_user_ids').eq('username', user).limit(1);
      if (profileError || !profiles?.length) throw new Error('Profile error.');
      const role = profiles[0].role || 'user';
      const allowedIds = profiles[0].allowed_user_ids || [];
      const currentID = getCookie('userID');
      if (role === 'admin' && allowedIds.includes(currentID)) {
        const cookieRes = await fetch('/__auth/set-cookie', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ grant: 'true' }),
        });
        if (!cookieRes.ok) throw new Error('Handshake failed.');
        msg.textContent = 'Authenticated. Loading...';
        msg.classList.add('success');
        setTimeout(() => location.reload(), 600);
      } else {
        throw new Error('Access denied.');
      }
    } catch (err) {
      msg.textContent = err.message; msg.classList.add('error');
    }
  });

  document.getElementById('signup-button').addEventListener('click', async () => {
    const msg = document.getElementById('signup-message');
    const user = document.getElementById('signup-username').value.trim();
    const pass = document.getElementById('signup-password').value;
    msg.textContent = ''; msg.className = 'message';
    if (!user || !pass) { msg.textContent = 'Username and password required.'; msg.classList.add('error'); return; }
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
      msg.textContent = 'Request submitted.'; msg.classList.add('success');
    } catch (err) {
      msg.textContent = err.message; msg.classList.add('error');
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
      "Content-Security-Policy": "default-src 'self'; script-src 'self' https://unpkg.com 'unsafe-inline' https://rum.cronitor.io; style-src 'self' 'unsafe-inline'; connect-src https://vyrjjrgykqftryrisdbl.supabase.co https://rum.cronitor.io; img-src 'self' data:; frame-ancestors 'none';",
    },
  });
}
