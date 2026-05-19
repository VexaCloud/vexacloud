import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import crypto from "crypto";
import https from "https";
import http from "http";
import zlib from "zlib";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STATIC_ROOT = path.resolve(__dirname);

const app = express();
app.use(express.json());
app.use(cookieParser());

const PORT = process.env.PORT || 3000;
const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

const sessions = new Map();
const SESSION_TIMEOUT_MS = 10 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [t, s] of sessions) if (now - s.lastActive > SESSION_TIMEOUT_MS) sessions.delete(t);
}, SESSION_TIMEOUT_MS);

function getSession(req, res) {
  const token = req.cookies.session;
  if (!token) return null;
  const s = sessions.get(token);
  if (!s) return null;
  if (Date.now() - s.lastActive > SESSION_TIMEOUT_MS) {
    sessions.delete(token);
    res.clearCookie("session", { path: "/" });
    return null;
  }
  s.lastActive = Date.now();
  return s;
}

const MIME = {
  html:"text/html; charset=UTF-8", htm:"text/html; charset=UTF-8",
  js:"application/javascript; charset=UTF-8", mjs:"application/javascript; charset=UTF-8",
  css:"text/css; charset=UTF-8", json:"application/json; charset=UTF-8",
  png:"image/png", jpg:"image/jpeg", jpeg:"image/jpeg", gif:"image/gif",
  webp:"image/webp", avif:"image/avif", svg:"image/svg+xml", ico:"image/x-icon",
  woff:"font/woff", woff2:"font/woff2", ttf:"font/ttf", otf:"font/otf",
  mp4:"video/mp4", webm:"video/webm", ogg:"video/ogg",
  mp3:"audio/mpeg", wav:"audio/wav", flac:"audio/flac",
  pdf:"application/pdf", txt:"text/plain; charset=UTF-8", xml:"application/xml",
  wasm:"application/wasm", map:"application/json",
};
const getMime = (p) => MIME[path.extname(p).toLowerCase().slice(1)] || "application/octet-stream";

const FORBIDDEN_FILES = new Set(["server.js",".env","package.json","package-lock.json","yarn.lock","tsconfig.json","readme.md","dockerfile",".dockerignore",".git","node_modules",".npmrc",".yarnrc","storage"]);

function isForbidden(assetPath) {
  const resolved = path.resolve(assetPath);
  if (!resolved.startsWith(STATIC_ROOT + path.sep) && resolved !== STATIC_ROOT) return true;
  const parts = resolved.toLowerCase().split(path.sep);
  return parts.some(p => FORBIDDEN_FILES.has(p));
}

function assignUserID(req, res) {
  let uid = req.cookies.userID;
  if (!uid) {
    uid = String(100000 + Math.floor(Math.random() * 900000));
    res.cookie("userID", uid, { maxAge: 31536000, path: "/", sameSite: "lax" });
  }
  return uid;
}

async function checkBan(uid) {
  try { return await fs.readFile(path.join(STATIC_ROOT, `banned/${uid}.html`), "utf-8"); }
  catch { return null; }
}

// ==================== SERVICE WORKER ====================
const SERVICE_WORKER_JS = String.raw`
'use strict';
const PFX = '/proxy/';
const MY_ORIGIN = self.location.origin;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

function targetOriginFromReferer(referer) {
  if (!referer) return null;
  const path = referer.startsWith(MY_ORIGIN) ? referer.slice(MY_ORIGIN.length) : referer;
  if (!path.startsWith(PFX)) return null;
  try {
    const u = new URL(path.slice(PFX.length));
    return u.origin;
  } catch { return null; }
}

function resolveToProxy(url, targetOrigin) {
  const s = '' + (url || '');
  if (!s || s.startsWith(PFX) || /^(data:|blob:|javascript:|#|mailto:|tel:)/.test(s)) return s;
  if (s.startsWith('http://') || s.startsWith('https://')) return PFX + s;
  if (s.startsWith('//')) return PFX + 'https:' + s;
  if (s.startsWith('/') && targetOrigin) return PFX + targetOrigin + s;
  if (targetOrigin) try { return PFX + new URL(s, targetOrigin).href; } catch {}
  return s;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = req.url;
  if (url.includes('/__auth') || url.includes('/proxy-sw.js') || url.includes('/banned/')) return;
  if (url.startsWith(MY_ORIGIN + PFX)) return;

  const referer = req.referrer || req.headers.get('referer') || '';
  const targetOrigin = targetOriginFromReferer(referer);

  if (targetOrigin) {
    let targetUrl;
    try { targetUrl = new URL(url, targetOrigin).href; }
    catch { targetUrl = targetOrigin + (url.startsWith('/') ? '' : '/') + url; }
    const proxied = MY_ORIGIN + PFX + targetUrl;
    event.respondWith(fetch(proxied, {
      method: req.method,
      headers: req.headers,
      body: ['GET','HEAD'].includes(req.method) ? undefined : req.body,
      redirect: 'follow',
      credentials: 'include'
    }).catch(() => new Response('Proxy Error', {status: 502})));
  }
});
`;

// ==================== STRONG ANTI-DETECTION ====================
function buildAntiDetectShim(targetOrigin, targetHref) {
  return `<script id="__vcproxy_shim__">(function(){
'use strict';
var _TO=${JSON.stringify(targetOrigin)}, _TH=${JSON.stringify(targetHref)}, PFX='/proxy/', _realOrigin=self.location.origin;
if('serviceWorker' in navigator) navigator.serviceWorker.register('/proxy-sw.js',{scope:'/'}).catch(()=>{});
function toProxy(u){
  if(!u||u.startsWith(PFX)||/^(data:|blob:|javascript:|#|mailto:|tel:)/.test(u)) return u;
  if(u.startsWith('http')) return PFX+u;
  if(u.startsWith('//')) return PFX+'https:'+u;
  if(u.startsWith('/')) return PFX+_TO+u;
  try{return PFX+new URL(u,_TH).href}catch{return u;}
}
// Spoof location
var _fl = {href:_TH,origin:_TO,host:new URL(_TO).host,hostname:new URL(_TO).hostname,pathname:new URL(_TH).pathname,search:new URL(_TH).search,hash:new URL(_TH).hash,protocol:new URL(_TO).protocol};
Object.defineProperty(window,'location',{get:()=>_fl,configurable:false});
// Spoof navigator
Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36'});
['webdriver','selenium','__driver_evaluate'].forEach(k=>Object.defineProperty(navigator,k,{get:()=>undefined}));
// Intercept fetch
var _fetch = window.fetch;
window.fetch = function(input,init){
  var url = typeof input==='string'?input:input.url;
  if(url && !url.startsWith(_realOrigin)) url = toProxy(url);
  return _fetch(url,init);
};
})();</script>`;
}

function resolveAndProxy(rawUrl, base) {
  const s = (rawUrl || "").trim();
  if (!s || /^(data:|blob:|javascript:|#|mailto:|tel:)/.test(s) || s.startsWith("/proxy/")) return rawUrl;
  try { return "/proxy/" + new URL(s, base).href; } catch { return rawUrl; }
}

function rewriteCSS(css, base) {
  return css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (_, q, u) => `url(${q}${resolveAndProxy(u.trim(), base)}${q})`);
}

function rewriteHTML(html, targetHref) {
  const base = new URL(targetHref);
  html = html.replace(/<meta\b[^>]*?http-equiv\s*=\s*['"]?(content-security-policy|x-frame-options|referrer-policy)[\s\S]*?>/gi, "");
  html = html.replace(/<base\b[^>]*>/gi, "");

  html = html.replace(/(src|href|action|data|poster)=(["'])([^"']*?)\2/gi, (_, attr, q, val) => `${attr}=${q}${resolveAndProxy(val, base)}${q}`);

  html = html.replace(/srcset=["']([^"']*)["']/gi, (_, srcset) => {
    const parts = srcset.split(',').map(p => {
      const [url, ...desc] = p.trim().split(/\s+/);
      return [resolveAndProxy(url, base), ...desc].join(' ');
    });
    return `srcset="${parts.join(', ')}"`;
  });

  const injection = buildAntiDetectShim(base.origin, targetHref) + `\n<base href="/proxy/${base.origin}/">`;
  if (/<head/i.test(html)) html = html.replace(/(<head[^>]*>)/i, `$1\n${injection}`);
  else html = `<head>${injection}</head>` + html;
  return html;
}

async function decompress(proxyRes) {
  const enc = (proxyRes.headers["content-encoding"] || "").toLowerCase();
  let stream = proxyRes;
  if (enc === "gzip") stream = proxyRes.pipe(zlib.createGunzip());
  else if (enc === "deflate") stream = proxyRes.pipe(zlib.createInflate());
  else if (enc === "br") stream = proxyRes.pipe(zlib.createBrotliDecompress());
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on("data", c => chunks.push(c));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

// ==================== PROXY REQUEST ====================
async function proxyRequest(req, res, targetHref) {
  let target;
  try { target = new URL(targetHref); } catch { return res.status(400).send("Bad URL"); }

  const isHTTPS = target.protocol === "https:";
  const protocol = isHTTPS ? https : http;

  const headers = {
    host: target.host,
    "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36",
    accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "accept-language": "en-US,en;q=0.9",
    "accept-encoding": "gzip, deflate, br",
    "sec-fetch-mode": "navigate",
    "sec-fetch-site": "none",
    "upgrade-insecure-requests": "1"
  };

  const options = {
    hostname: target.hostname,
    port: target.port || (isHTTPS ? 443 : 80),
    path: target.pathname + target.search,
    method: req.method,
    headers: headers,
    timeout: 30000,
    rejectUnauthorized: false
  };

  return new Promise(resolve => {
    const proxyReq = protocol.request(options, async (proxyRes) => {
      const status = proxyRes.statusCode;
      if ([301,302,303,307,308].includes(status) && proxyRes.headers.location) {
        let loc = proxyRes.headers.location;
        try { loc = new URL(loc, target).href; } catch {}
        res.redirect("/proxy/" + loc);
        return resolve();
      }

      const ct = (proxyRes.headers["content-type"] || "").toLowerCase();
      const isHTML = ct.includes("text/html");
      const isText = isHTML || ct.includes("css") || ct.includes("javascript") || ct.includes("json") || ct.includes("svg");

      if (isText) {
        let buf = await decompress(proxyRes).catch(() => Buffer.from(""));
        let text = buf.toString("utf-8");
        if (isHTML) text = rewriteHTML(text, targetHref);
        else if (ct.includes("css")) text = rewriteCSS(text, target);
        res.writeHead(status, {"content-type": ct || "text/html; charset=utf-8"});
        res.end(text);
      } else {
        res.writeHead(status, proxyRes.headers);
        proxyRes.pipe(res);
      }
      resolve();
    });

    proxyReq.on('error', () => { if (!res.headersSent) res.status(502).send("Upstream Error"); resolve(); });
    proxyReq.on('timeout', () => { proxyReq.destroy(); if (!res.headersSent) res.status(504).send("Timeout"); resolve(); });

    req.pipe(proxyReq);
  });
}

// ==================== AUTH ====================
async function handleSignup(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "Username and password required." });
  const email = `${username}@local.user`;
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ email, password }),
  });
  if (!authRes.ok) return res.status(400).json({ error: "Signup failed." });
  res.json({ ok: true });
}

async function handleLogin(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "Username and password required." });

  const userId = req.cookies.userID;
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ email: `${username}@local.user`, password }),
  });
  if (!authRes.ok) return res.status(401).json({ error: "Invalid credentials." });

  const { user: authUser } = await authRes.json();
  const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${authUser?.id}&select=role,allowed_user_ids`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  });
  const [profile] = await profileRes.json();

  if (!profile || profile.role !== "admin") return res.status(403).json({ error: "Access denied." });

  const allowed = profile.allowed_user_ids;
  if (allowed?.length && !allowed.map(String).includes(String(userId)))
    return res.status(403).json({ error: "Different Device Detected." });

  const token = crypto.randomUUID();
  sessions.set(token, { userUUID: authUser.id, userId, lastActive: Date.now() });
  res.cookie("session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", path: "/", sameSite: "lax" });
  res.json({ ok: true });
}

// ==================== LOGIN PAGE ====================
function loginPage() {
  return `<!DOCTYPE html>
<html><head>
  <title>VexaCloud | Login</title>
  <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <script>(function(){
    function sc(n,v,d){var e=new Date();e.setTime(e.getTime()+d*864e5);document.cookie=n+'='+v+'; expires='+e.toUTCString()+'; path=/; SameSite=Lax';}
    function gc(n){var m=document.cookie.match(new RegExp('(^| )'+n+'=([^;]+)'));return m?m[2]:null;}
    var uid=gc('userID');
    if(!uid){uid=String(100000+Math.floor(Math.random()*900000));sc('userID',uid,365);}
    var desired='/'+uid+'/';
    fetch('/banned/'+uid+'.html',{method:'HEAD',cache:'no-store',redirect:'manual'})
      .then(function(r){if(r.ok&&r.type==='basic'&&!r.redirected)window.location.replace('/banned/'+uid+'.html');
        else if(window.location.pathname!==desired)history.replaceState(null,'',desired);})
      .catch(function(){if(window.location.pathname!==desired)history.replaceState(null,'',desired);});
  })();</script>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    #ov{position:fixed;inset:0;background:#0b1020;z-index:2147483647;display:flex;justify-content:center;align-items:center;font-family:Arial,sans-serif;color:#f5f5f5;overflow:auto}
    #ld{display:flex;flex-direction:column;align-items:center;gap:20px}
    .lt{font-size:24px;font-weight:700;color:#4f8cff;letter-spacing:2px;text-transform:uppercase}
    .sp{width:44px;height:44px;border:4px solid #1e2a45;border-top-color:#4f8cff;border-radius:50%;animation:spin .8s linear infinite}
    .ls{font-size:14px;color:#556;letter-spacing:1px}
    #bx{display:none;width:100%}
    .co{background:#151a2b;padding:24px;border-radius:8px;width:100%;max-width:420px;box-shadow:0 0 20px rgba(0,0,0,.4);margin:20px auto}
    h1{text-align:center;margin-bottom:16px;font-size:20px}
    .tabs{display:flex;margin-bottom:16px;border-bottom:1px solid #333}
    .tab{flex:1;text-align:center;padding:8px 0;cursor:pointer;border-bottom:2px solid transparent;color:#aaa;user-select:none}
    .tab.active{border-bottom-color:#4f8cff;color:#fff;font-weight:700}
    .tc{display:none}.tc.active{display:block}
    label{display:block;margin:10px 0 4px;font-size:14px}
    input{width:100%;padding:8px;border-radius:4px;border:1px solid #333;background:#0f1422;color:#f5f5f5;font-size:14px}
    button{margin-top:16px;width:100%;padding:10px;border:none;border-radius:4px;background:#4f8cff;color:#fff;font-size:15px;cursor:pointer}
    button:hover{background:#3a6fd1}
    .msg{margin-top:10px;font-size:14px;min-height:18px}
    .err{color:#ff6b6b}.ok{color:#4cd964}
    @keyframes spin{to{transform:rotate(360deg)}}
  </style>
</head><body>
<div id="ov">
  <div id="ld"><div class="lt">VexaCloud</div><div class="sp"></div><div class="ls">Loading secure session…</div></div>
  <div id="bx"><div class="co">
    <h1>VexaCloud | User</h1>
    <div class="tabs">
      <div class="tab" data-tab="su">Create Account</div>
      <div class="tab active" data-tab="li">Log In</div>
    </div>
    <div id="su" class="tc">
      <label>Username</label><input type="text" id="su-u" autocomplete="username">
      <label>Password</label><input type="password" id="su-p" autocomplete="new-password">
      <button id="su-b">Create Account</button><div id="su-m" class="msg"></div>
    </div>
    <div id="li" class="tc active">
      <label>Username</label><input type="text" id="li-u" autocomplete="username">
      <label>Password</label><input type="password" id="li-p" autocomplete="current-password">
      <button id="li-b">Log In</button><div id="li-m" class="msg"></div>
    </div>
  </div></div>
</div>
<script>
  document.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){
    document.querySelectorAll('.tab,.tc').forEach(function(e){e.classList.remove('active');});
    t.classList.add('active');document.getElementById(t.dataset.tab).classList.add('active');
  });});
  async function post(url,body,m){
    m.textContent='';
    var r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    var d=await r.json();
    if(!r.ok){m.textContent=d.error||'Failed.';m.className='msg err';return null;}
    return d;
  }
  document.getElementById('su-b').onclick=async function(){
    var m=document.getElementById('su-m');
    var d=await post('/__auth/signup',{username:document.getElementById('su-u').value.trim(),password:document.getElementById('su-p').value},m);
    if(d){m.textContent='Account pending approval.';m.className='msg ok';}
  };
  document.getElementById('li-b').onclick=async function(){
    var m=document.getElementById('li-m');
    var d=await post('/__auth/login',{username:document.getElementById('li-u').value.trim(),password:document.getElementById('li-p').value},m);
    if(d){m.textContent='Welcome – Loading…';m.className='msg ok';setTimeout(function(){location.reload();},800);}
  };
  window.addEventListener('load',function(){
    document.getElementById('ld').style.display='none';
    document.getElementById('bx').style.display='block';
  });
</script></body></html>`;
}

function forbiddenPage() {
  return `<!DOCTYPE html><html lang="en"><head>
  <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
  <meta charset="UTF-8"><title>403 Forbidden</title>
  <style>body{font-family:system-ui,sans-serif;background:#f8f9fa;text-align:center;padding:120px 20px}h1{font-size:120px;margin:0;color:#d93025;font-weight:300}p{font-size:24px;margin:16px 0 32px}.btn{display:inline-block;padding:14px 28px;background:#1a73e8;color:#fff;text-decoration:none;border-radius:8px;font-size:16px}</style>
</head><body><h1>403</h1><p><strong>Access Denied</strong></p><a href="/" class="btn">Return to Homepage</a></body></html>`;
}

// ==================== ROUTES ====================
app.get("/proxy-sw.js", (_, res) => {
  res.set("Content-Type", "application/javascript; charset=UTF-8");
  res.set("Service-Worker-Allowed", "/");
  res.set("Cache-Control", "no-store");
  res.send(SERVICE_WORKER_JS);
});

app.post("/__auth/signup", handleSignup);
app.post("/__auth/login", handleLogin);

app.get("/banned/:uid.html", async (req, res) => {
  const c = await checkBan(req.params.uid);
  if (!c) return res.status(404).send("Not found");
  res.send(c);
});

app.use("/proxy/:target(*)", async (req, res) => {
  const session = getSession(req, res);
  if (!session) return res.status(401).send(loginPage());

  let rawTarget = decodeURIComponent(req.params.target);
  if (!rawTarget.startsWith("http://") && !rawTarget.startsWith("https://")) {
    rawTarget = "https://" + rawTarget.replace(/^\/+/, "");
  }
  await proxyRequest(req, res, rawTarget);
});

// Static Site Handler - Fixed for root
app.use(async (req, res) => {
  if (req.path.startsWith("/proxy/")) return res.status(404).send("Not found");

  const userId = assignUserID(req, res);
  const ban = await checkBan(userId);
  if (ban) return res.send(ban);

  const session = getSession(req, res);
  if (!session) return res.send(loginPage());

  let assetKey = (req.path === "/" || req.path === "") ? `${userId}/index.html` : req.path.slice(1);
  if (assetKey.endsWith("/")) assetKey += "index.html";

  const assetPath = path.resolve(STATIC_ROOT, assetKey);

  if (isForbidden(assetPath)) return res.status(403).send(forbiddenPage());

  try {
    await fs.access(assetPath);
    const mime = getMime(assetKey);
    let content = await fs.readFile(assetPath, mime.startsWith("text/") ? "utf-8" : null);

    if (mime.startsWith("text/html")) content = rewriteHTML(content, `http://localhost${req.path}`);
    else if (mime.startsWith("text/css")) content = rewriteCSS(content, `http://localhost`);

    res.set("Content-Type", mime);
    res.send(content);
  } catch {
    res.status(404).send("Not found");
  }
});

app.listen(PORT, () => console.log(`VexaCloud running → http://localhost:${PORT}`));
