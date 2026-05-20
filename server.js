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
  for (const [t, s] of sessions)
    if (now - s.lastActive > SESSION_TIMEOUT_MS) sessions.delete(t);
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

const FORBIDDEN = new Set(["server.js",".env","package.json","package-lock.json","yarn.lock",
  "tsconfig.json","readme.md","dockerfile",".dockerignore",".git","node_modules",
  ".npmrc",".yarnrc","storage"]);

function isForbidden(assetPath) {
  const resolved = path.resolve(assetPath);
  if (!resolved.startsWith(STATIC_ROOT + path.sep) && resolved !== STATIC_ROOT) return true;
  return resolved.toLowerCase().split(path.sep).some(p => FORBIDDEN.has(p));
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

// =====================================================================
// IMPROVED PROXY LEAKAGE CLEANER
// =====================================================================
function cleanProxyLeakage(urlStr, proxyOrigin) {
  if (!urlStr || typeof urlStr !== "string") return urlStr;
  try {
    const u = new URL(urlStr);
    let changed = false;

    u.searchParams.forEach((val, key) => {
      const candidates = [val];
      try { candidates.push(decodeURIComponent(val)); } catch {}
      
      for (const candidate of candidates) {
        const patterns = [
          proxyOrigin + "/proxy/",
          "/proxy/https://",
          "/proxy/http://",
          "/proxy/"
        ];

        for (const pat of patterns) {
          const idx = candidate.indexOf(pat);
          if (idx === -1) continue;

          let after = candidate.slice(idx + pat.length);
          try {
            let innerUrl;
            if (after.startsWith("http://") || after.startsWith("https://")) {
              innerUrl = new URL(after);
            } else {
              innerUrl = new URL("https://" + after);
            }
            u.searchParams.set(key, innerUrl.href);
            changed = true;
            break;
          } catch {}
        }
        if (changed) break;
      }
    });

    // Clean wrapped pathname
    if (u.pathname.includes("/proxy/")) {
      const parts = u.pathname.split("/proxy/");
      if (parts.length > 1) {
        try {
          let last = parts[parts.length - 1];
          if (last.startsWith("https://") || last.startsWith("http://")) {
            const cleanUrl = new URL(last);
            u.pathname = cleanUrl.pathname;
            u.search = cleanUrl.search;
            u.hash = cleanUrl.hash;
          }
        } catch {}
      }
    }

    return changed ? u.toString() : urlStr;
  } catch {
    return urlStr;
  }
}

// =====================================================================
// SERVICE WORKER
// =====================================================================
const SERVICE_WORKER_JS = `
'use strict';
var PFX = '/proxy/';
var MY = self.location.origin;
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function(event){
  var req = event.request;
  var url = req.url;
  if (url.includes('/__auth') || url.includes('/proxy-sw.js') || url.includes('/banned/')) return;
  if (url.startsWith(MY + PFX)) return;

  var isGet = req.method === 'GET' || req.method === 'HEAD';
  if (!url.startsWith(MY)) {
    event.respondWith(fetch(MY + PFX + url, {
      method: req.method, headers: req.headers,
      body: isGet ? undefined : req.body,
      redirect: 'follow', credentials: 'include'
    }).catch(function(){ return new Response('proxy sw error', {status:502}); }));
    return;
  }
});
`;

// =====================================================================
// CLIENT SHIM
// =====================================================================
function buildShim(targetOrigin, targetHref) {
  const TO = JSON.stringify(targetOrigin);
  const TH = JSON.stringify(targetHref);

  return `<script id="__vcp__">(function(){
"use strict";
var PFX="/proxy/";
var TO=${TO};
var TH=${TH};
var RL=window.location;
var MYORIGIN=RL.origin;

if("serviceWorker"in navigator) navigator.serviceWorker.register("/proxy-sw.js",{scope:"/"}).catch(function(){});

function skip(s){
  if(!s||s==="")return true;
  var p=s.startsWith.bind(s);
  return p(PFX)||p("data:")||p("blob:")||p("javascript:")||p("mailto:")||p("tel:")||p("#");
}

function toProxy(u){
  if(!u)return u;
  var s=""+u;
  if(skip(s))return s;
  if(s.startsWith(MYORIGIN+PFX))return s.slice(MYORIGIN.length);
  if(s.startsWith(MYORIGIN+"/")) s=s.slice(MYORIGIN.length);
  try{
    var abs;
    if(s.startsWith("http://")||s.startsWith("https://"))abs=s;
    else if(s.startsWith("//"))abs="https:"+s;
    else abs=new URL(s,TH).href;
    var parsed=new URL(abs);
    if(parsed.protocol!=="http:"&&parsed.protocol!=="https:")return s;
    return PFX+abs;
  }catch(e){return s;}
}

function navTo(u,replace){
  var p=toProxy(u);
  var abs=p.startsWith("http")?p:MYORIGIN+p;
  try{if(replace)RL.replace(abs);else RL.assign(abs);}catch(e){}
}

var _parsed;
try{_parsed=new URL(TH);}catch(e){_parsed={href:TH,origin:TO,protocol:"https:",host:"",hostname:"",port:"",pathname:"/",search:"",hash:""};}

var _loc={
  get href(){return TH;},
  get origin(){return TO;},
  get protocol(){return _parsed.protocol;},
  get host(){return _parsed.host;},
  get hostname(){return _parsed.hostname;},
  get port(){return _parsed.port;},
  get pathname(){return _parsed.pathname;},
  get search(){return _parsed.search;},
  get hash(){return _parsed.hash;},
  assign:function(u){navTo(u,false);},
  replace:function(u){navTo(u,true);},
  reload:function(){RL.reload();},
  toString:function(){return TH;}
};

try{Object.defineProperty(window,"location",{get:function(){return _loc;},set:function(v){navTo(""+v,false);},configurable:true});}catch(e){}
try{Object.defineProperty(document,"location",{get:function(){return _loc;},configurable:true});}catch(e){}
try{Object.defineProperty(document,"URL",{get:function(){return TH;},configurable:true});}catch(e){}
try{Object.defineProperty(document,"domain",{get:function(){return _parsed.hostname||"";},configurable:true});}catch(e){}
try{Object.defineProperty(document,"referrer",{get:function(){return TO;},configurable:true});}catch(e){}

var _oPush=history.pushState.bind(history);
var _oRepl=history.replaceState.bind(history);
history.pushState=function(st,ti,url){
  if(url&&(url.startsWith("http://")||url.startsWith("https://"))&&!url.startsWith(TO)){
    RL.assign(MYORIGIN+toProxy(url));return;
  }
  return _oPush(st,ti,url);
};
history.replaceState=function(st,ti,url){
  if(url&&(url.startsWith("http://")||url.startsWith("https://"))&&!url.startsWith(TO)){
    RL.replace(MYORIGIN+toProxy(url));return;
  }
  return _oRepl(st,ti,url);
};

var _oFetch=window.fetch;
window.fetch=function(input,init){
  try{
    if(input instanceof Request){
      var u=input.url;
      if(u&&!skip(u)&&!u.startsWith(MYORIGIN)) input=new Request(MYORIGIN+toProxy(u),init||{});
    }else if(typeof input==="string"&&input&&!skip(input)&&!input.startsWith(MYORIGIN)){
      input=MYORIGIN+toProxy(input);
    }
  }catch(e){}
  return _oFetch.call(window,input,init);
};

var _oXHR=XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open=function(){
  var a=Array.prototype.slice.call(arguments);
  if(a[1]&&typeof a[1]==="string"&&!skip(a[1])&&!a[1].startsWith(MYORIGIN))
    a[1]=MYORIGIN+toProxy(a[1]);
  return _oXHR.apply(this,a);
};

document.addEventListener("click",function(e){
  var a=e.target&&e.target.closest?e.target.closest("a"):null;
  if(!a||!a.href)return;
  if(a.href.startsWith("#")||a.href.startsWith("javascript:"))return;
  try{
    var abs=new URL(a.href,TH).href;
    var proxied=MYORIGIN+toProxy(abs);
    e.preventDefault();e.stopImmediatePropagation();
    if(a.target==="_blank") window.open(proxied,"_blank");
    else RL.assign(proxied);
  }catch(ex){}
},true);

document.addEventListener("submit",function(e){
  var f=e.target;
  if(!f||!f.action)return;
  try{
    var abs=new URL(f.action,TH).href;
    f.action=MYORIGIN+toProxy(abs);
  }catch(ex){}
},true);

var _oOpen=window.open.bind(window);
window.open=function(url,target,feat){
  if(url&&!skip(""+url)) url=MYORIGIN+toProxy(""+url);
  return _oOpen(url,target,feat);
};

var _ATTRS=["src","href","action","data","poster","formaction","data-src","data-original","data-lazy","data-bg"];
function _rw(el){
  if(!el||el.nodeType!==1)return;
  _ATTRS.forEach(function(a){
    var v=el.getAttribute(a);
    if(v&&!skip(v)){var p=toProxy(v);if(p!==v)el.setAttribute(a,p);}
  });
}
new MutationObserver(function(muts){
  muts.forEach(function(m){
    if(m.addedNodes) m.addedNodes.forEach(function(n){
      _rw(n);
      if(n.querySelectorAll) n.querySelectorAll("*").forEach(_rw);
    });
  });
}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:_ATTRS});
})();</script>`;
}

// =====================================================================
// SERVER HELPERS
// =====================================================================
function resolveAndProxy(rawUrl, base) {
  const s = (rawUrl || "").trim();
  if (!s) return rawUrl;
  if (s.startsWith("data:") || s.startsWith("blob:") || s.startsWith("javascript:") ||
      s.startsWith("mailto:") || s.startsWith("tel:") || s.startsWith("#")) return rawUrl;
  if (s.startsWith("/proxy/")) return rawUrl;
  try {
    const resolved = new URL(s, base);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return rawUrl;
    return "/proxy/" + resolved.href;
  } catch { return rawUrl; }
}

function rewriteCSS(css, base) {
  return css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (_, q, u) =>
    `url(${q}${resolveAndProxy(u, base)}${q})`);
}

function rewriteHTML(html, targetHref, proxyOrigin) {
  const base = new URL(targetHref);
  html = html.replace(/<meta\b[^>]*?http-equiv\s*=\s*['"]?(?:content-security-policy|x-frame-options|x-content-type-options|referrer-policy|cross-origin[^'"]*?)['"]?[^>]*?\/?>/gi, "");
  html = html.replace(/<base\b[^>]*?\/?>/gi, "");

  html = html.replace(
    /(<(?:a|link|script|img|iframe|audio|video|source|track|embed|object|form|button|input|area|image|use)\b[^>]*?\s)((?:src|href|action|data|poster|formaction|data-src|data-original|data-url|data-bg|data-lazy|xlink:href)\s*=\s*)(['"]?)([^'"\s>][^'"\s>]*)\3/gi,
    (m, pre, attrEq, q, url) => `${pre}${attrEq}${q}${resolveAndProxy(url, base)}${q}`
  );

  html = html.replace(/(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi, (_, eq, q, srcset) => {
    const rw = srcset.split(",").map(p => {
      const [u, ...rest] = p.trim().split(/\s+/);
      return [resolveAndProxy(u, base), ...rest].join(" ");
    }).join(", ");
    return `${eq}${q}${rw}${q}`;
  });

  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_, o, css, c) => `${o}${rewriteCSS(css, base.href)}${c}`);

  html = html.replace(/(\sstyle\s*=\s*)(['"])([^'"]*url\([^'"]*)\2/gi,
    (_, eq, q, sv) => `${eq}${q}${rewriteCSS(sv, base.href)}${q}`);

  const shim = buildShim(base.origin, targetHref);
  const baseTag = `<base href="/proxy/${base.origin}/">`;
  const injection = shim + "\n" + baseTag;

  if (/<head\b/i.test(html)) return html.replace(/(<head\b[^>]*>)/i, `$1\n${injection}`);
  if (/<html\b/i.test(html)) return html.replace(/(<html\b[^>]*>)/i, `$1\n<head>\n${injection}\n</head>`);
  return injection + "\n" + html;
}

const HOP_BY_HOP = new Set(["connection","keep-alive","proxy-authenticate","proxy-authorization",
  "te","trailers","transfer-encoding","upgrade","content-encoding","content-length"]);

const STRIP_RES = new Set(["content-security-policy","content-security-policy-report-only",
  "x-frame-options","strict-transport-security","x-content-type-options","permissions-policy",
  "cross-origin-opener-policy","cross-origin-embedder-policy","cross-origin-resource-policy",
  "expect-ct","referrer-policy"]);

function buildReqHeaders(incoming, targetHost, targetOrigin) {
  const out = {};
  for (const [k, v] of Object.entries(incoming)) {
    const l = k.toLowerCase();
    if (HOP_BY_HOP.has(l) || ["host","x-forwarded-for","x-forwarded-host","via","forwarded"].includes(l)) continue;
    if (l === "origin") { out.origin = targetOrigin; continue; }
    if (l === "referer") {
      try {
        const i = String(v).indexOf("/proxy/");
        if (i !== -1) out.referer = String(v).slice(i + 7);
      } catch {}
      continue;
    }
    out[k] = v;
  }
  out.host = targetHost;
  out["user-agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";
  out["accept-language"] = "en-US,en;q=0.9";
  return out;
}

function buildResHeaders(incoming, targetOrigin, proxyOrigin) {
  const out = {};
  for (const [k, v] of Object.entries(incoming)) {
    const l = k.toLowerCase();
    if (HOP_BY_HOP.has(l) || STRIP_RES.has(l)) continue;
    if (l === "set-cookie") {
      const arr = Array.isArray(v) ? v : [v];
      out["set-cookie"] = arr.map(c =>
        c.replace(/;\s*domain=[^;]+/gi, "")
         .replace(/;\s*samesite=[^;]+/gi, "; SameSite=Lax")
         .replace(/;\s*path=([^;]*)/gi, (_, p) => `; Path=/proxy/${targetOrigin}${p === "/" ? "" : p}`)
      );
      continue;
    }
    if (l === "location") {
      try {
        const abs = new URL(v, targetOrigin).href;
        const cleaned = cleanProxyLeakage(abs, proxyOrigin);
        out[k] = "/proxy/" + cleaned;
      } catch { out[k] = "/proxy/" + v; }
      continue;
    }
    out[k] = v;
  }
  out["access-control-allow-origin"] = "*";
  out["access-control-allow-credentials"] = "true";
  out["access-control-allow-methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD";
  out["access-control-allow-headers"] = "*";
  return out;
}

async function decompress(pres) {
  return new Promise((resolve, reject) => {
    const enc = (pres.headers["content-encoding"] || "").toLowerCase();
    let stream = pres;
    if (enc === "gzip") stream = pres.pipe(zlib.createGunzip());
    else if (enc === "deflate") stream = pres.pipe(zlib.createInflate());
    else if (enc === "br") stream = pres.pipe(zlib.createBrotliDecompress());

    const chunks = [];
    stream.on("data", c => chunks.push(c));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

async function proxyRequest(req, res, targetHref) {
  const proxyOrigin = `https://${req.headers.host || "localhost"}`;
  targetHref = cleanProxyLeakage(targetHref, proxyOrigin);

  // Extra cleaning on request query parameters
  try {
    const fullReqUrl = new URL(req.url, proxyOrigin);
    let reqChanged = false;
    fullReqUrl.searchParams.forEach((v, k) => {
      const cleaned = cleanProxyLeakage(v, proxyOrigin);
      if (cleaned !== v) {
        fullReqUrl.searchParams.set(k, cleaned);
        reqChanged = true;
      }
    });
    if (reqChanged) {
      targetHref = targetHref.split('?')[0] + fullReqUrl.search + fullReqUrl.hash;
    }
  } catch (e) {}

  let targetUrl;
  try { targetUrl = new URL(targetHref); }
  catch { return res.status(400).send("Bad target URL"); }

  if (targetUrl.protocol !== "http:" && targetUrl.protocol !== "https:") {
    return res.status(400).send("Forbidden protocol");
  }

  const proto = targetUrl.protocol === "https:" ? https : http;
  const reqHeaders = buildReqHeaders(req.headers, targetUrl.host, targetUrl.origin);

  const bodyChunks = [];
  req.on("data", c => bodyChunks.push(c));
  await new Promise(r => req.on("end", r));
  const body = bodyChunks.length ? Buffer.concat(bodyChunks) : null;
  if (body) {
    reqHeaders["content-length"] = String(body.length);
    if (!reqHeaders["content-type"]) reqHeaders["content-type"] = "application/octet-stream";
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin":"*",
      "access-control-allow-methods":"GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD",
      "access-control-allow-headers":"*",
      "access-control-max-age":"86400"
    });
    return res.end();
  }

  return new Promise(resolve => {
    const opts = {
      hostname: targetUrl.hostname,
      port: targetUrl.port || (targetUrl.protocol === "https:" ? 443 : 80),
      path: targetUrl.pathname + targetUrl.search + targetUrl.hash,
      method: req.method,
      headers: reqHeaders,
      timeout: 30000,
      rejectUnauthorized: false,
    };

    const preq = proto.request(opts, async pres => {
      const status = pres.statusCode;
      const resHeaders = buildResHeaders(pres.headers, targetUrl.origin, proxyOrigin);

      if ([301,302,303,307,308].includes(status) && pres.headers.location) {
        res.writeHead(status, resHeaders);
        res.end();
        pres.resume();
        return resolve();
      }

      const ct = (pres.headers["content-type"] || "").toLowerCase();
      const isHTML = ct.includes("text/html");
      const isCSS = ct.includes("text/css");
      const isText = isHTML || isCSS || ct.includes("javascript") || ct.includes("json") || ct.includes("xml") || ct.includes("svg");

      if (isText) {
        let buf = await decompress(pres);
        let text = buf.toString("utf-8");
        if (isHTML) text = rewriteHTML(text, targetUrl.href, proxyOrigin);
        else if (isCSS) text = rewriteCSS(text, targetUrl.href);

        const out = Buffer.from(text, "utf-8");
        resHeaders["content-length"] = String(out.length);
        res.writeHead(status, resHeaders);
        res.end(out);
      } else {
        res.writeHead(status, resHeaders);
        pres.pipe(res);
      }
      resolve();
    });

    preq.on("error", () => { if (!res.headersSent) res.status(502).send("Proxy error"); resolve(); });
    preq.on("timeout", () => { preq.destroy(); if (!res.headersSent) res.status(504).send("Gateway timeout"); resolve(); });
    if (body) preq.write(body);
    preq.end();
  });
}

// =====================================================================
// AUTH
// =====================================================================
async function handleSignup(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "Username and password required." });
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: { "Content-Type":"application/json", apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ email:`${username}@local.user`, password }),
  });
  if (!authRes.ok) return res.status(400).json({ error: "Signup failed." });
  const { user } = await authRes.json();
  const uid = req.cookies.userID || String(100000 + Math.floor(Math.random() * 900000));
  await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: "POST",
    headers: { "Content-Type":"application/json", apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${SUPABASE_ANON_KEY}`, Prefer:"return=minimal" },
    body: JSON.stringify({ id:user?.id, username, role:"user", allowed_user_ids:[uid] }),
  });
  res.json({ ok: true });
}

async function handleLogin(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "Username and password required." });
  const userId = req.cookies.userID;
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type":"application/json", apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ email:`${username}@local.user`, password }),
  });
  if (!authRes.ok) return res.status(401).json({ error: "Invalid credentials." });
  const { user: authUser } = await authRes.json();
  const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${authUser?.id}&select=role,allowed_user_ids`, {
    headers: { apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${SUPABASE_ANON_KEY}` }
  });
  const [profile] = await profileRes.json();
  if (!profile || profile.role !== "admin") return res.status(403).json({ error: "Access denied." });
  const allowed = profile.allowed_user_ids;
  if (allowed?.length && !allowed.map(String).includes(String(userId)))
    return res.status(403).json({ error: "Different Device Detected. Contact sandeors000@student.evergreenps.org or sandeors000@gmail.com." });
  const token = crypto.randomUUID();
  sessions.set(token, { userUUID: authUser.id, userId, lastActive: Date.now() });
  res.cookie("session", token, { httpOnly:true, secure:process.env.NODE_ENV==="production", path:"/", sameSite:"lax" });
  res.json({ ok: true });
}

function forbiddenPage() {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>403</title></head><body style="font-family:sans-serif;text-align:center;padding:80px"><h1 style="font-size:80px;color:#d93025">403</h1><p>Access Denied</p><a href="/">Return to Homepage</a></body></html>`;
}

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
  })();<\/script>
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
<\/script></body></html>`;
}

// =====================================================================
// ROUTES
// =====================================================================
app.get("/proxy-sw.js", (_req, res) => {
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

app.use("/__api", (_req, res) => res.json({ ok: true }));

// Main proxy route
app.use("/proxy/*", async (req, res) => {
  const session = getSession(req, res);
  if (!session) return res.status(401).send(loginPage());

  let raw = decodeURIComponent(req.originalUrl.slice("/proxy/".length));
  if (!raw.startsWith("http://") && !raw.startsWith("https://"))
    raw = "https://" + raw.replace(/^\/+/, "");

  let targetUrl;
  try { targetUrl = new URL(raw); } catch { return res.status(400).send("Invalid URL"); }

  await proxyRequest(req, res, raw);
});

// Static file serving
app.use(async (req, res) => {
  const userId = assignUserID(req, res);
  const ban = await checkBan(userId);
  if (ban) return res.send(ban);

  const session = getSession(req, res);
  if (!session) return res.send(loginPage());

  const assetKey = (() => {
    const p = req.path;
    if (p === "/" || p === "") return `${userId}/index.html`;
    if (p.endsWith("/")) return p.slice(1) + "index.html";
    return p.slice(1);
  })();

  const assetPath = path.resolve(STATIC_ROOT, assetKey);
  if (isForbidden(assetPath)) return res.status(403).send(forbiddenPage());

  try {
    await fs.access(assetPath);
    const mime = getMime(assetKey);
    res.set("Content-Type", mime);
    if (mime.startsWith("text/html") || mime.startsWith("text/css")) {
      const content = await fs.readFile(assetPath, "utf-8");
      res.send(content);
    } else {
      res.sendFile(assetPath);
    }
  } catch {
    try {
      const ui = path.join(STATIC_ROOT, `${userId}/index.html`);
      let content;
      try { content = await fs.readFile(ui, "utf-8"); }
      catch { content = await fs.readFile(path.join(STATIC_ROOT, "index.html"), "utf-8"); }
      res.set("Content-Type", "text/html; charset=UTF-8");
      return res.send(content);
    } catch { return res.status(404).send("Not found"); }
  }
});

app.listen(PORT, () => console.log(`VexaCloud running on http://localhost:${PORT}`));
