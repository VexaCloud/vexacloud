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
// Handles fetch events for cross-origin requests made from proxied pages
const SERVICE_WORKER_JS = `
'use strict';
var PFX = '/proxy/';
var MY_ORIGIN = self.location.origin;

self.addEventListener('install', function() { self.skipWaiting(); });
self.addEventListener('activate', function(e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function(event) {
  var req = event.request;
  var url = req.url;

  if (url.includes('/__auth') || url.includes('/proxy-sw.js') || url.includes('/banned/')) return;

  // A cross-origin request from a proxied page — route through our proxy
  if (!url.startsWith(MY_ORIGIN)) {
    event.respondWith(
      fetch(MY_ORIGIN + PFX + url, {
        method: req.method,
        headers: req.headers,
        body: ['GET','HEAD'].includes(req.method) ? undefined : req.body,
        redirect: 'follow',
        credentials: 'include'
      }).catch(function() { return new Response('proxy error', {status:502}); })
    );
    return;
  }

  // A same-origin relative URL requested from inside a proxied page
  var ref = req.referrer || '';
  if (ref.startsWith(MY_ORIGIN + PFX)) {
    var targetBase = ref.slice(MY_ORIGIN.length + PFX.length);
    try {
      var targetOrigin = new URL(targetBase).origin;
      if (!url.startsWith(MY_ORIGIN + PFX)) {
        var relPath = url.slice(MY_ORIGIN.length);
        var resolved = MY_ORIGIN + PFX + targetOrigin + relPath;
        event.respondWith(
          fetch(resolved, {
            method: req.method,
            headers: req.headers,
            body: ['GET','HEAD'].includes(req.method) ? undefined : req.body,
            redirect: 'follow',
            credentials: 'include'
          }).catch(function() { return new Response('proxy error', {status:502}); })
        );
      }
    } catch(e) {}
  }
});
`;

// ==================== CLIENT SHIM ====================
// Injected into every proxied HTML page.
// Key design: toProxy() always converts any URL to /proxy/absolute-url
// navigate() does a REAL browser navigation (not pushState) so page loads work
function buildShim(targetOrigin, targetHref) {
  // We write this as a plain string — no template expressions inside the script body
  // to avoid any octal/escape issues. Only the two JSON values are interpolated.
  const TO = JSON.stringify(targetOrigin);
  const TH = JSON.stringify(targetHref);

  return `<script id="__vcp__">(function(){
var PFX='/proxy/';
var TO=${TO};
var TH=${TH};
// Capture the real browser location object IMMEDIATELY before anything else
var RL=window.location;
var RLH=RL.href;
var MYORIGIN=RL.origin;

if('serviceWorker'in navigator)
  navigator.serviceWorker.register('/proxy-sw.js',{scope:'/'}).catch(function(){});

// ---- Core URL helper ----
function skip(s){
  if(!s)return true;
  return s.startsWith(PFX)||s.startsWith('data:')||s.startsWith('blob:')||
    s.startsWith('javascript:')||s.startsWith('#')||s.startsWith('mailto:')||s.startsWith('tel:');
}
function toProxy(u){
  if(!u)return u;
  var s=''+u;
  if(skip(s))return s;
  // Already a full proxied URL
  if(s.startsWith(MYORIGIN+PFX))return s.slice(MYORIGIN.length);
  if(s.startsWith('http://')||s.startsWith('https://'))return PFX+s;
  if(s.startsWith('//'))return PFX+'https:'+s;
  if(s.startsWith('/'))return PFX+TO+s;
  try{return PFX+new URL(s,TH).href;}catch(e){return s;}
}

// ---- Real navigation — always a full page load so SPAs and auth flows work ----
function navTo(u,replace){
  var p=toProxy(u);
  // Make it absolute so RL.assign/replace works
  var abs=p.startsWith('http')?p:MYORIGIN+p;
  if(replace)RL.replace(abs);else RL.assign(abs);
}

// ---- Spoof window.location ----
// Sites read these properties to build URLs (e.g. auth returnUrl params)
// We must return the TARGET site's values, not our proxy's values
var parsed;
try{parsed=new URL(TH);}catch(e){parsed={href:TH,origin:TO,protocol:'https:',host:'',hostname:'',port:'',pathname:'/',search:'',hash:''};}
var locSpoof={
  get href(){return TH;},
  get origin(){return TO;},
  get protocol(){return parsed.protocol;},
  get host(){return parsed.host;},
  get hostname(){return parsed.hostname;},
  get port(){return parsed.port;},
  get pathname(){return parsed.pathname;},
  get search(){return parsed.search;},
  get hash(){return parsed.hash;},
  assign:function(u){navTo(u,false);},
  replace:function(u){navTo(u,true);},
  reload:function(){RL.reload();},
  toString:function(){return TH;}
};
try{
  Object.defineProperty(window,'location',{
    get:function(){return locSpoof;},
    set:function(v){navTo(''+v,false);},
    configurable:true
  });
}catch(e){}
try{
  Object.defineProperty(document,'location',{
    get:function(){return locSpoof;},
    configurable:true
  });
}catch(e){}
try{
  Object.defineProperty(document,'domain',{
    get:function(){return parsed.hostname||'';},
    configurable:true
  });
}catch(e){}
try{
  Object.defineProperty(document,'referrer',{get:function(){return '';},configurable:true});
}catch(e){}

// ---- History — wrap pushState/replaceState to keep URLs proxied ----
var origPush=history.pushState.bind(history);
var origReplace=history.replaceState.bind(history);
history.pushState=function(st,ti,url){
  if(url)url=toProxy(url);
  return origPush(st,ti,url);
};
history.replaceState=function(st,ti,url){
  if(url)url=toProxy(url);
  return origReplace(st,ti,url);
};

// ---- Fetch ----
var origFetch=window.fetch;
window.fetch=function(input,init){
  try{
    if(input instanceof Request){
      var u=input.url;
      if(u&&!skip(u)&&!u.startsWith(MYORIGIN))
        input=new Request(MYORIGIN+toProxy(u),init||{method:input.method,headers:input.headers,body:input.body,mode:'cors',credentials:input.credentials});
    }else if(typeof input==='string'&&input&&!skip(input)&&!input.startsWith(MYORIGIN)){
      input=MYORIGIN+toProxy(input);
    }
  }catch(e){}
  return origFetch.call(window,input,init);
};

// ---- XHR ----
var origOpen=XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open=function(){
  var args=Array.prototype.slice.call(arguments);
  var u=args[1];
  if(u&&typeof u==='string'&&!skip(u)&&!u.startsWith(MYORIGIN))
    args[1]=MYORIGIN+toProxy(u);
  return origOpen.apply(this,args);
};

// ---- Click: intercept ALL link navigations ----
document.addEventListener('click',function(e){
  var t=e.target;
  var a=t&&t.closest?t.closest('a'):null;
  if(!a)return;
  var href=a.getAttribute('href');
  if(!href||skip(href))return;
  // Build the resolved absolute target URL
  var abs;
  try{abs=new URL(href,TH).href;}catch(ex){return;}
  // Now proxy it
  var proxied=toProxy(abs);
  if(proxied===href)return; // nothing to do
  e.preventDefault();
  e.stopPropagation();
  var dest=MYORIGIN+proxied;
  if(a.target==='_blank'){window.open(dest,'_blank');}
  else{RL.assign(dest);}
},true);

// ---- Form submit ----
document.addEventListener('submit',function(e){
  var f=e.target;
  if(!f||!f.action)return;
  try{
    var abs=new URL(f.action,TH).href;
    f.action=MYORIGIN+toProxy(abs);
  }catch(ex){}
},true);

// ---- window.open ----
var origOpen2=window.open.bind(window);
window.open=function(url,target,feat){
  if(url&&!skip(''+url))url=MYORIGIN+toProxy(url);
  return origOpen2(url,target,feat);
};

// ---- MutationObserver: rewrite dynamic content ----
var URLATTRS=['src','href','action','data','poster','formaction','data-src','data-original','data-lazy','data-bg'];
function rewriteEl(el){
  if(!el||el.nodeType!==1)return;
  URLATTRS.forEach(function(a){
    var v=el.getAttribute&&el.getAttribute(a);
    if(v&&!skip(v)){var p=toProxy(v);if(p!==v)el.setAttribute(a,p);}
  });
  var ss=el.getAttribute&&el.getAttribute('srcset');
  if(ss){
    var rw=ss.split(',').map(function(p){
      var pts=p.trim().split(/\\s+/);
      if(pts[0]&&!skip(pts[0]))pts[0]=toProxy(pts[0]);
      return pts.join(' ');
    }).join(', ');
    if(rw!==ss)el.setAttribute('srcset',rw);
  }
  var st=el.getAttribute&&el.getAttribute('style');
  if(st&&st.indexOf('url(')!==-1){
    var rws=st.replace(/url\\(([^)]+)\\)/gi,function(m,u){
      u=u.replace(/^['"]|['"]$/g,'');
      if(skip(u))return m;
      return 'url('+toProxy(u)+')';
    });
    if(rws!==st)el.setAttribute('style',rws);
  }
}
new MutationObserver(function(muts){
  muts.forEach(function(m){
    if(m.type==='attributes'){rewriteEl(m.target);return;}
    m.addedNodes&&m.addedNodes.forEach(function(n){
      rewriteEl(n);
      if(n.querySelectorAll)n.querySelectorAll('*').forEach(rewriteEl);
    });
  });
}).observe(document.documentElement,{
  childList:true,subtree:true,attributes:true,
  attributeFilter:['src','href','srcset','data-src','data-original','data-lazy','data-bg','style','action','formaction','poster']
});

// ---- navigator spoof ----
try{Object.defineProperty(navigator,'webdriver',{get:function(){return undefined;},configurable:true});}catch(e){}

})();<\/script>`;
}

// ---- Server-side URL helpers ----
function resolveAndProxy(rawUrl, base) {
  const s = (rawUrl || "").trim();
  if (!s || s.startsWith("data:") || s.startsWith("blob:") || s.startsWith("javascript:") || s.startsWith("#") || s.startsWith("mailto:") || s.startsWith("tel:") || s.startsWith("/proxy/")) return rawUrl;
  try { return "/proxy/" + new URL(s, base).href; }
  catch { return rawUrl; }
}

function rewriteCSS(css, base) {
  return css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (_, q, u) => `url(${q}${resolveAndProxy(u, base)}${q})`);
}

function rewriteHTML(html, targetHref) {
  const base = new URL(targetHref);

  // Remove security/framing headers
  html = html.replace(/<meta\b[^>]*?http-equiv\s*=\s*['"]?(?:content-security-policy|x-frame-options|x-content-type-options|referrer-policy|cross-origin[^'"]*?)['"]?[^>]*?\/?>/gi, "");
  html = html.replace(/<base\b[^>]*?\/?>/gi, "");

  // Rewrite URL attributes in tags
  html = html.replace(/(<(?:a|link|script|img|iframe|audio|video|source|track|embed|object|form|button|input|area|image|use)\b[^>]*?\s)((?:src|href|action|data|poster|formaction|data-src|data-original|data-url|data-bg|data-lazy|xlink:href)\s*=\s*)(['"]?)([^'"\s>][^'"\s>]*)\3/gi,
    (m, pre, attrEq, quote, url) => `${pre}${attrEq}${quote}${resolveAndProxy(url, base)}${quote}`);

  // Rewrite srcset
  html = html.replace(/(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi, (_, eq, q, srcset) => {
    const rw = srcset.split(",").map(p => {
      const [u, ...rest] = p.trim().split(/\s+/);
      return [resolveAndProxy(u, base), ...rest].join(" ");
    }).join(", ");
    return `${eq}${q}${rw}${q}`;
  });

  // Rewrite <style> blocks
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, o, css, c) => `${o}${rewriteCSS(css, base.href)}${c}`);

  // Rewrite inline style= attributes
  html = html.replace(/(\sstyle\s*=\s*)(['"])([^'"]*url\([^'"]*)\2/gi, (_, eq, q, sv) => `${eq}${q}${rewriteCSS(sv, base.href)}${q}`);

  // Inject shim + base tag
  const injection = buildShim(base.origin, targetHref) + `\n<base href="/proxy/${base.origin}/">`;
  if (/<head\b/i.test(html)) return html.replace(/(<head\b[^>]*>)/i, `$1\n${injection}`);
  if (/<html\b/i.test(html)) return html.replace(/(<html\b[^>]*>)/i, `$1\n<head>\n${injection}\n</head>`);
  return injection + "\n" + html;
}

// ---- Strip proxy host from query param values before forwarding ----
// Handles the Xbox auth case: returnUrl=https://proxy.host/proxy/https://xbox.com/path
//   -> returnUrl=https://xbox.com/path
function cleanQueryParams(targetHref, proxyOrigin) {
  try {
    const u = new URL(targetHref);
    let dirty = false;
    u.searchParams.forEach((val, key) => {
      // Try to decode; handle double-encoded values
      let v = val;
      try { v = decodeURIComponent(val); } catch {}
      // Strip proxy prefix: https://proxy.host/proxy/https://...  or  /proxy/https://...
      const markers = [proxyOrigin + "/proxy/", "/proxy/"];
      for (const m of markers) {
        if (v.startsWith(m)) {
          u.searchParams.set(key, v.slice(m.length));
          dirty = true;
          break;
        }
      }
    });
    return dirty ? u.href : targetHref;
  } catch { return targetHref; }
}

const HOP_BY_HOP = new Set(["connection","keep-alive","proxy-authenticate","proxy-authorization","te","trailers","transfer-encoding","upgrade","content-encoding","content-length"]);
const STRIP_RES  = new Set(["content-security-policy","content-security-policy-report-only","x-frame-options","strict-transport-security","x-content-type-options","permissions-policy","cross-origin-opener-policy","cross-origin-embedder-policy","cross-origin-resource-policy","expect-ct","referrer-policy"]);

function buildReqHeaders(incoming, targetHost, targetOrigin) {
  const out = {};
  for (const [k, v] of Object.entries(incoming)) {
    const l = k.toLowerCase();
    if (HOP_BY_HOP.has(l) || l === "host" || l === "x-forwarded-for" || l === "x-forwarded-host" || l === "via" || l === "forwarded") continue;
    if (l === "origin")  { out.origin  = targetOrigin; continue; }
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
  out["user-agent"]        = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";
  out["accept-language"]   = "en-US,en;q=0.9";
  out["sec-fetch-site"]    = "same-origin";
  out["sec-fetch-mode"]    = "navigate";
  out["sec-fetch-dest"]    = "document";
  out["sec-ch-ua"]         = '"Chromium";v="134", "Google Chrome";v="134", "Not-A.Brand";v="99"';
  out["sec-ch-ua-mobile"]  = "?0";
  out["sec-ch-ua-platform"]= '"Windows"';
  return out;
}

function buildResHeaders(incoming, targetOrigin) {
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
      try { out[k] = "/proxy/" + new URL(v, targetOrigin).href; }
      catch { out[k] = "/proxy/" + v; }
      continue;
    }
    out[k] = v;
  }
  out["access-control-allow-origin"]      = "*";
  out["access-control-allow-credentials"] = "true";
  out["access-control-allow-methods"]     = "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD";
  out["access-control-allow-headers"]     = "*";
  return out;
}

async function decompress(proxyRes) {
  return new Promise((resolve, reject) => {
    const enc = (proxyRes.headers["content-encoding"] || "").toLowerCase();
    let stream;
    if (enc === "gzip")    stream = proxyRes.pipe(zlib.createGunzip());
    else if (enc === "deflate") stream = proxyRes.pipe(zlib.createInflate());
    else if (enc === "br") stream = proxyRes.pipe(zlib.createBrotliDecompress());
    else stream = proxyRes;
    const chunks = [];
    stream.on("data", c => chunks.push(c));
    stream.on("end",  () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

async function proxyRequest(req, res, targetHref) {
  // Determine proxy's own origin so we can strip it from query params
  const proxyOrigin = `https://${req.headers.host || "localhost"}`;
  targetHref = cleanQueryParams(targetHref, proxyOrigin);

  let targetUrl;
  try { targetUrl = new URL(targetHref); }
  catch { return res.status(400).send("Bad target URL"); }

  const proto = targetUrl.protocol === "https:" ? https : http;
  const reqHeaders = buildReqHeaders(req.headers, targetUrl.host, targetUrl.origin);

  // Buffer request body
  const chunks = [];
  req.on("data", c => chunks.push(c));
  await new Promise(r => req.on("end", r));
  const body = chunks.length ? Buffer.concat(chunks) : null;
  if (body) {
    reqHeaders["content-length"] = String(body.length);
    if (!reqHeaders["content-type"]) reqHeaders["content-type"] = "application/octet-stream";
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204, { "access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD","access-control-allow-headers":"*","access-control-max-age":"86400" });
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
      const resHeaders = buildResHeaders(pres.headers, targetUrl.origin);

      // Handle redirects
      if ([301,302,303,307,308].includes(status) && pres.headers.location) {
        let loc = pres.headers.location;
        try { loc = new URL(loc, targetUrl).href; } catch {}
        resHeaders.location = "/proxy/" + loc;
        res.writeHead(status, resHeaders);
        res.end();
        pres.resume();
        return resolve();
      }

      const ct = (pres.headers["content-type"] || "").toLowerCase();
      const isHTML = ct.includes("text/html");
      const isCSS  = ct.includes("text/css");
      const isText = isHTML || isCSS || ct.includes("javascript") || ct.includes("json") || ct.includes("xml") || ct.includes("svg");

      if (isText) {
        let buf;
        try { buf = await decompress(pres); } catch { return res.status(502).send("Decompression error"); }
        let text = buf.toString("utf-8");
        if (isHTML) text = rewriteHTML(text, targetUrl.href);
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

    preq.on("error",   () => { if (!res.headersSent) res.status(502).send("Proxy error"); resolve(); });
    preq.on("timeout", () => { preq.destroy(); if (!res.headersSent) res.status(504).send("Gateway timeout"); resolve(); });
    if (body) preq.write(body);
    preq.end();
  });
}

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

// ====================== ROUTES ======================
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

app.use("/proxy/*", async (req, res) => {
  const session = getSession(req, res);
  if (!session) return res.status(401).send(loginPage());
  let raw = decodeURIComponent(req.originalUrl.slice("/proxy/".length));
  if (!raw.startsWith("http://") && !raw.startsWith("https://"))
    raw = "https://" + raw.replace(/^\/+/, "");
  await proxyRequest(req, res, raw);
});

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
    if (mime.startsWith("text/html") || mime.startsWith("text/css")) {
      const content = await fs.readFile(assetPath, "utf-8");
      res.set("Content-Type", mime);
      return res.send(content);
    }
    res.set("Content-Type", mime);
    return res.sendFile(assetPath);
  } catch {
    try {
      const ui = path.join(STATIC_ROOT, `${userId}/index.html`);
      let content;
      try { await fs.access(ui); content = await fs.readFile(ui, "utf-8"); }
      catch { content = await fs.readFile(path.join(STATIC_ROOT, "index.html"), "utf-8"); }
      res.set("Content-Type", "text/html; charset=UTF-8");
      return res.send(content);
    } catch { return res.status(404).send("Not found"); }
  }
});

app.listen(PORT, () => console.log(`VexaCloud running on http://localhost:${PORT}`));
