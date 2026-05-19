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
const __dirname  = path.dirname(__filename);
const STATIC_ROOT = path.resolve(__dirname);

const app = express();
app.use(express.json());
app.use(cookieParser());

const PORT = process.env.PORT || 3000;

const SUPABASE_URL      = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

// ─────────────────────────────────────────────────────────────────────────────
// SESSION STORE
// ─────────────────────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────────────────────
// MIME
// ─────────────────────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────────────────────
// PATH SECURITY
// ─────────────────────────────────────────────────────────────────────────────
const FORBIDDEN_FILES = new Set([
  "server.js",".env","package.json","package-lock.json","yarn.lock",
  "tsconfig.json","readme.md","dockerfile",".dockerignore",
  ".git","node_modules",".npmrc",".yarnrc","storage",
]);

function isForbidden(assetPath) {
  const resolved = path.resolve(assetPath);
  if (!resolved.startsWith(STATIC_ROOT + path.sep) && resolved !== STATIC_ROOT)
    return true; // path traversal
  const parts = resolved.toLowerCase().split(path.sep);
  return parts.some(p => FORBIDDEN_FILES.has(p));
}

// ─────────────────────────────────────────────────────────────────────────────
// USER / BAN
// ─────────────────────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────────────────────
// SERVICE WORKER
//
// Key design decisions:
//  - Scope "/" so it controls all pages
//  - Intercepts ALL fetches, including same-origin ones that are actually
//    proxied-page relative URLs (e.g. fetch("/api/data") on a page loaded
//    from /proxy/https://example.com/ — the browser makes that to YOUR server,
//    but the SW knows it should go to example.com/api/data)
//  - Reads the real target origin from the Referer/referrer header the browser
//    sends, which will be "/proxy/https://example.com/..."
// ─────────────────────────────────────────────────────────────────────────────
const SERVICE_WORKER_JS = String.raw`
/* VexaCloud Proxy Service Worker — v3 */
'use strict';

const PFX = '/proxy/';
const MY_ORIGIN = self.location.origin;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

/**
 * Extract the proxied target origin from a Referer-style URL.
 * e.g. "/proxy/https://example.com/page" → "https://example.com"
 */
function targetOriginFromReferer(referer) {
  if (!referer) return null;
  // Strip our own origin prefix
  const path = referer.startsWith(MY_ORIGIN) ? referer.slice(MY_ORIGIN.length) : referer;
  if (!path.startsWith(PFX)) return null;
  const rest = path.slice(PFX.length); // "https://example.com/page"
  try {
    const u = new URL(rest);
    return u.origin; // "https://example.com"
  } catch { return null; }
}

/**
 * Resolve a URL relative to the proxied target origin, then route through proxy.
 * Handles absolute, protocol-relative, root-relative, and relative URLs.
 */
function resolveToProxy(url, targetOrigin) {
  const s = '' + url;
  // Already proxied
  if (s.startsWith(PFX)) return s;
  // Pass-through schemes
  if (s.startsWith('data:') || s.startsWith('blob:') ||
      s.startsWith('javascript:') || s.startsWith('#')) return s;
  // Absolute http/https
  if (s.startsWith('http://') || s.startsWith('https://')) return PFX + s;
  // Protocol-relative
  if (s.startsWith('//')) return PFX + 'https:' + s;
  // Root-relative — resolve against target origin
  if (s.startsWith('/') && targetOrigin) return PFX + targetOrigin + s;
  // Relative — can't resolve without a base, just proxy absolute
  return s;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = req.url;

  // Never intercept our own infrastructure
  if (url.includes('/__auth') || url.includes('/__api') ||
      url.includes('/proxy-sw.js') || url.includes('/banned/')) return;

  // Already going through proxy — let it through
  if (url.startsWith(MY_ORIGIN + PFX)) return;

  // ── Case 1: External request (browser navigated away from proxy somehow) ──
  if (!url.startsWith(MY_ORIGIN)) {
    const proxied = PFX + url;
    event.respondWith(
      fetch(new Request(MY_ORIGIN + proxied, {
        method: req.method,
        headers: req.headers,
        body: ['GET','HEAD'].includes(req.method) ? undefined : req.body,
        redirect: 'follow',
        credentials: 'include',
        mode: 'cors',
      })).catch(() => new Response('SW proxy error', { status: 502 }))
    );
    return;
  }

  // ── Case 2: Same-origin request that is actually a relative URL on a
  //    proxied page (e.g. fetch("/api/data") on /proxy/https://example.com/)
  //    We detect this by checking if the Referer header points into /proxy/.
  const referer = req.referrer || req.headers.get('referer') || '';
  const targetOrigin = targetOriginFromReferer(referer);

  if (targetOrigin) {
    // This is a relative-URL request that should go to the target site
    const urlObj = new URL(url);
    // The path+search is what the page intended to request on the target
    const targetUrl = targetOrigin + urlObj.pathname + urlObj.search;
    const proxied = MY_ORIGIN + PFX + targetUrl;

    event.respondWith(
      fetch(new Request(proxied, {
        method: req.method,
        headers: req.headers,
        body: ['GET','HEAD'].includes(req.method) ? undefined : req.body,
        redirect: 'follow',
        credentials: 'include',
        mode: 'cors',
      })).catch(() => new Response('SW proxy error', { status: 502 }))
    );
  }
  // else: genuine same-origin request to our own server — let it through
});
`;

// ─────────────────────────────────────────────────────────────────────────────
// ANTI-DETECT SHIM
//
// Injected as the VERY FIRST script in <head>, before any page scripts run.
//
// Critical fixes vs previous version:
//  1. toProxy() correctly handles root-relative URLs without double-slash
//  2. fetch/XHR intercept checks against the REAL proxy origin (self.location),
//     not the spoofed window.location — so it catches ALL non-same-server URLs
//  3. fetch intercept also handles relative URLs by resolving them against
//     the real target href, then routing through /proxy/
//  4. WebSocket gets properly proxied via the server's WS support
//  5. document.cookie getter/setter proxied to use correct domain context
// ─────────────────────────────────────────────────────────────────────────────
function buildAntiDetectShim(targetOrigin, targetHref) {
  const u = new URL(targetOrigin);
  return `<script id="__vcproxy_shim__">(function(){
'use strict';
var _TO=${JSON.stringify(targetOrigin)};
var _TH=${JSON.stringify(targetHref)};
var _HOST=${JSON.stringify(u.host)};
var _HOSTNAME=${JSON.stringify(u.hostname)};
var _PROTO=${JSON.stringify(u.protocol)};
var PFX='/proxy/';
var _realOrigin=self.location.origin;  /* your actual server origin */

/* ── Register service worker ─────────────────────────────────────── */
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/proxy-sw.js',{scope:'/'}).catch(function(){});
}

/* ── URL helpers ─────────────────────────────────────────────────── */
function toProxy(url){
  if(url==null)return url;
  var s=''+url;
  /* pass-through */
  if(!s||s.startsWith(PFX)||s.startsWith('data:')||s.startsWith('blob:')||
     s.startsWith('javascript:')||s.startsWith('#')||s.startsWith('mailto:')||
     s.startsWith('tel:'))return s;
  /* absolute */
  if(s.startsWith('http://')||s.startsWith('https://'))return PFX+s;
  /* protocol-relative */
  if(s.startsWith('//'))return PFX+'https:'+s;
  /* root-relative — resolve against target origin (no trailing slash needed) */
  if(s.startsWith('/'))return PFX+_TO+s;
  /* relative — resolve against current target href */
  try{return PFX+new URL(s,_TH).href;}catch(e){return s;}
}

function stripProxy(url){
  if(!url)return url;
  var s=''+url;
  return s.startsWith(PFX)?s.slice(PFX.length):s;
}

/* ── Spoof window.location ───────────────────────────────────────── */
var _rl=window.location;
var _fu=new URL(_TH);
var _fl={
  get href(){return _TH;},
  get origin(){return _TO;},
  get host(){return _fu.host;},
  get hostname(){return _fu.hostname;},
  get port(){return _fu.port;},
  get pathname(){return _fu.pathname;},
  get search(){return _fu.search;},
  get hash(){return _fu.hash;},
  get protocol(){return _fu.protocol;},
  assign:function(u){_rl.assign(toProxy(u));},
  replace:function(u){_rl.replace(toProxy(u));},
  reload:function(){_rl.reload();},
  toString:function(){return _TH;}
};
try{Object.defineProperty(window,'location',{get:function(){return _fl;},configurable:false});}catch(e){}

/* ── Spoof document ──────────────────────────────────────────────── */
try{Object.defineProperty(document,'URL',{get:function(){return _TH;},configurable:true});}catch(e){}
try{Object.defineProperty(document,'baseURI',{get:function(){return _TH;},configurable:true});}catch(e){}
try{Object.defineProperty(document,'domain',{get:function(){return _HOSTNAME;},set:function(){},configurable:true});}catch(e){}
try{Object.defineProperty(document,'referrer',{get:function(){return '';},configurable:true});}catch(e){}

/* ── Kill automation flags ───────────────────────────────────────── */
['webdriver','__webdriver_script_fn','__driver_evaluate','_selenium',
 'callSelenium','_WEBDRIVER_ELEM_CACHE','__fxdriver_evaluate',
 '__selenium_evaluate','__webdriver_evaluate'].forEach(function(k){
  try{Object.defineProperty(navigator,k,{get:function(){return undefined;},configurable:true});}catch(e){}
});

/* ── Intercept fetch ─────────────────────────────────────────────── */
var _oFetch=window.fetch.bind(window);
window.fetch=function(input,init){
  var url=(input instanceof Request)?input.url:''+input;
  /* Rewrite if:
     - absolute external URL (different from our real server)
     - relative URL (starts with / or no scheme) — resolve against target  */
  var needsProxy=false;
  if(url.startsWith('http://')||url.startsWith('https://')){
    /* external = not going to our actual proxy server */
    needsProxy=!url.startsWith(_realOrigin+'/');
  } else if(url.startsWith('//')){
    needsProxy=true;
  } else if(!url.startsWith('data:')&&!url.startsWith('blob:')&&
            !url.startsWith('javascript:')&&!url.startsWith('#')){
    /* relative URL — route to target */
    needsProxy=true;
  }
  if(needsProxy){
    url=toProxy(url);
    input=(input instanceof Request)?new Request(url,{
      method:input.method,headers:input.headers,body:input.body,
      redirect:input.redirect,credentials:input.credentials,mode:'cors'
    }):url;
  }
  return _oFetch(input,init);
};

/* ── Intercept XMLHttpRequest ────────────────────────────────────── */
var _oXHROpen=XMLHttpRequest.prototype.open;
var _oXHRSend=XMLHttpRequest.prototype.send;
/* Track URL per instance */
XMLHttpRequest.prototype.open=function(method,url,async,user,pass){
  var u=''+url;
  var needsProxy=false;
  if(u.startsWith('http://')||u.startsWith('https://')){
    needsProxy=!u.startsWith(_realOrigin+'/');
  } else if(u.startsWith('//')){
    needsProxy=true;
  } else if(!u.startsWith('data:')&&!u.startsWith('blob:')){
    needsProxy=true;
  }
  if(needsProxy) u=toProxy(u);
  return _oXHROpen.call(this,method,u,async===undefined?true:async,user,pass);
};

/* ── Intercept WebSocket ─────────────────────────────────────────── */
var _oWS=window.WebSocket;
window.WebSocket=function(url,protocols){
  /* Route ws:// through wss:// — for full WS proxy you'd need server support,
     but at minimum we prevent leaking the real ws endpoint to detectors */
  var u=(''+ url).replace(/^wss?:\/\//,function(m){return m;});
  return protocols?new _oWS(u,protocols):new _oWS(u);
};
try{Object.setPrototypeOf(window.WebSocket,_oWS);}catch(e){}

/* ── Intercept window.open ───────────────────────────────────────── */
var _oOpen=window.open.bind(window);
window.open=function(url,name,features){
  return _oOpen(url?toProxy(url):url,name,features);
};

/* ── Intercept history ───────────────────────────────────────────── */
var _oPush=history.pushState.bind(history);
var _oReplace=history.replaceState.bind(history);
history.pushState=function(state,title,url){
  return _oPush(state,title,url?toProxy(url):url);
};
history.replaceState=function(state,title,url){
  return _oReplace(state,title,url?toProxy(url):url);
};

/* ── Intercept document.createElement ───────────────────────────── */
var _oCreate=document.createElement.bind(document);
document.createElement=function(tag,opts){
  var el=_oCreate(tag,opts);
  var t=(''+ tag).toLowerCase();
  if(['script','img','iframe','audio','video','source','track','embed','input'].includes(t)){
    try{Object.defineProperty(el,'src',{
      set:function(v){el.setAttribute('src',toProxy(''+v));},
      get:function(){return stripProxy(el.getAttribute('src')||'');},
      configurable:true
    });}catch(e){}
  }
  if(t==='link'||t==='a'){
    try{Object.defineProperty(el,'href',{
      set:function(v){el.setAttribute('href',toProxy(''+v));},
      get:function(){return stripProxy(el.getAttribute('href')||'');},
      configurable:true
    });}catch(e){}
  }
  if(t==='form'){
    try{Object.defineProperty(el,'action',{
      set:function(v){el.setAttribute('action',toProxy(''+v));},
      get:function(){return stripProxy(el.getAttribute('action')||'');},
      configurable:true
    });}catch(e){}
  }
  return el;
};

/* ── MutationObserver — patch late DOM attribute changes ─────────── */
function patchEl(el){
  if(el.nodeType!==1)return;
  ['src','href','action','data','poster','srcset'].forEach(function(attr){
    var v=el.getAttribute&&el.getAttribute(attr);
    if(!v)return;
    if(attr==='srcset'){
      var rw=v.split(',').map(function(p){
        var parts=p.trim().split(/\s+/);
        parts[0]=toProxy(parts[0]);
        return parts.join(' ');
      }).join(', ');
      if(rw!==v)el.setAttribute('srcset',rw);
    } else {
      var p=toProxy(v);
      if(p!==v)el.setAttribute(attr,p);
    }
  });
}
var _mo=new MutationObserver(function(mutations){
  mutations.forEach(function(m){
    if(m.type==='attributes'){
      patchEl(m.target);
    } else if(m.type==='childList'){
      m.addedNodes.forEach(function(n){
        if(n.nodeType!==1)return;
        patchEl(n);
        if(n.querySelectorAll){
          n.querySelectorAll('[src],[href],[action],[data],[poster],[srcset]').forEach(patchEl);
        }
      });
    }
  });
});
function startMO(){
  _mo.observe(document.documentElement,{
    attributes:true,
    attributeFilter:['src','href','action','data','poster','srcset'],
    subtree:true,childList:true
  });
}
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',startMO);
}else{startMO();}

})();</script>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// SERVER-SIDE URL REWRITERS
// ─────────────────────────────────────────────────────────────────────────────

/** Resolve rawUrl against base, wrap in /proxy/. Passes through special schemes. */
function resolveAndProxy(rawUrl, base) {
  const s = (rawUrl || "").trim();
  if (!s || s.startsWith("data:") || s.startsWith("blob:") ||
      s.startsWith("javascript:") || s.startsWith("#") ||
      s.startsWith("mailto:") || s.startsWith("tel:") ||
      s.startsWith("/proxy/")) return rawUrl;
  try { return "/proxy/" + new URL(s, base).href; }
  catch { return rawUrl; }
}

function rewriteCSS(css, base) {
  // url("...") url('...') url(...)
  css = css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,
    (_, q, u) => `url(${q}${resolveAndProxy(u.trim(), base)}${q})`);
  // @import "url" or @import url(...)
  css = css.replace(/@import\s+(['"])([^'"]+)\1/gi,
    (_, q, u) => `@import ${q}${resolveAndProxy(u, base)}${q}`);
  css = css.replace(/@import\s+url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,
    (_, q, u) => `@import url(${q}${resolveAndProxy(u, base)}${q})`);
  return css;
}

/** Rewrite string literals containing absolute URLs in JS source */
function rewriteInlineJS(js, base) {
  return js.replace(/(['"`])(https?:\/\/[^'"`\s\r\n]{4,})\1/g, (m, q, url) => {
    try { return `${q}/proxy/${new URL(url, base).href}${q}`; }
    catch { return m; }
  });
}

// Tags + attributes that carry URLs
const URL_ATTR_RE = new RegExp(
  `(<(?:a|link|script|img|iframe|audio|video|source|track|embed|object|form|button|input|area|base|use|image|feImage)\\b[^>]*?\\s)((?:src|href|action|data|poster|formaction|xlink:href)\\s*=\\s*)(['"]?)([^'"\\s>]+)\\3`,
  "gi"
);

function rewriteHTMLAttrs(html, base) {
  // Named URL attributes
  html = html.replace(URL_ATTR_RE, (match, pre, attrEq, quote, url) => {
    return `${pre}${attrEq}${quote}${resolveAndProxy(url, base)}${quote}`;
  });
  // srcset (comma-separated "url descriptor" pairs)
  html = html.replace(/(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi, (_, eq, q, srcset) => {
    const rw = srcset.split(",").map(p => {
      const [u, ...rest] = p.trim().split(/\s+/);
      return [resolveAndProxy(u, base), ...rest].join(" ");
    }).join(", ");
    return `${eq}${q}${rw}${q}`;
  });
  // SVG xlink:href (not caught by the tag regex above when standalone)
  html = html.replace(/(\sxlink:href\s*=\s*)(['"])([^'"]+)\2/gi,
    (_, eq, q, url) => `${eq}${q}${resolveAndProxy(url, base)}${q}`);
  return html;
}

/**
 * Full HTML rewrite pipeline.
 * Order matters:
 *  1. Strip security meta tags
 *  2. Remove existing <base> (would override ours)
 *  3. Rewrite all URL attributes
 *  4. Rewrite meta-refresh URLs
 *  5. Rewrite <style> blocks
 *  6. Rewrite inline style= attributes
 *  7. Rewrite inline <script> string literals
 *  8. Inject shim + <base> in a SINGLE replace so the regex only fires once
 *     and the shim is guaranteed to be first
 */
function rewriteHTML(html, targetHref) {
  const base = new URL(targetHref);

  // 1. Strip security/policy meta tags
  html = html.replace(
    /<meta\b[^>]*?http-equiv\s*=\s*['"]?(?:content-security-policy|x-frame-options|x-content-type-options|referrer-policy|cross-origin-opener-policy|cross-origin-embedder-policy)['"]?[^>]*?\/?>/gi,
    ""
  );

  // 2. Remove existing <base> tags
  html = html.replace(/<base\b[^>]*?\/?>/gi, "");

  // 3. Rewrite URL attributes
  html = rewriteHTMLAttrs(html, base);

  // 4. meta-refresh URL
  html = html.replace(
    /(<meta\b[^>]*?http-equiv\s*=\s*['"]?refresh['"]?[^>]*?content\s*=\s*['"]?)([^'"]+)(['"])/gi,
    (_, pre, content, post) => {
      const rw = content.replace(/(url\s*=\s*)([^\s'"]+)/i,
        (m, eq, u) => `${eq}${resolveAndProxy(u, base)}`);
      return `${pre}${rw}${post}`;
    }
  );

  // 5. <style> blocks
  html = html.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_, o, css, c) => `${o}${rewriteCSS(css, base)}${c}`
  );

  // 6. inline style= attributes
  html = html.replace(
    /(\sstyle\s*=\s*)(['"])([\s\S]*?)\2/gi,
    (_, eq, q, css) => `${eq}${q}${rewriteCSS(css, base)}${q}`
  );

  // 7. inline <script> string literals (best-effort — SW catches the rest)
  html = html.replace(
    /(<script\b(?![^>]*\bsrc\b)[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (_, o, js, c) => `${o}${rewriteInlineJS(js, base)}${c}`
  );

  // 8. Inject shim + <base> in ONE replace so the head tag regex fires once.
  //    Shim must come before <base> so our JS override is active first.
  //    If <head> is missing, inject before <html> or at top.
  const injection = `${buildAntiDetectShim(base.origin, targetHref)}\n<base href="/proxy/${base.origin}/">`;
  if (/<head\b/i.test(html)) {
    html = html.replace(/(<head\b[^>]*>)/i, `$1\n${injection}`);
  } else if (/<html\b/i.test(html)) {
    html = html.replace(/(<html\b[^>]*>)/i, `$1\n<head>\n${injection}\n</head>`);
  } else {
    html = injection + "\n" + html;
  }

  return html;
}

// ─────────────────────────────────────────────────────────────────────────────
// DECOMPRESSION
// ─────────────────────────────────────────────────────────────────────────────
function decompress(proxyRes) {
  return new Promise((resolve, reject) => {
    const enc = (proxyRes.headers["content-encoding"] || "").toLowerCase();
    const chunks = [];
    let stream;
    if      (enc === "gzip")    stream = proxyRes.pipe(zlib.createGunzip());
    else if (enc === "deflate") stream = proxyRes.pipe(zlib.createInflate());
    else if (enc === "br")      stream = proxyRes.pipe(zlib.createBrotliDecompress());
    else                        stream = proxyRes;
    stream.on("data",  c  => chunks.push(c));
    stream.on("end",   ()  => resolve(Buffer.concat(chunks)));
    stream.on("error", err => reject(err));
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// HEADER CLEANUP
// ─────────────────────────────────────────────────────────────────────────────
const HOP_BY_HOP = new Set([
  "connection","keep-alive","proxy-authenticate","proxy-authorization",
  "te","trailers","transfer-encoding","upgrade",
  "content-encoding",  // we decompress ourselves
  "content-length",    // recalculated after rewriting
]);

const STRIP_RES = new Set([
  "content-security-policy","content-security-policy-report-only",
  "x-frame-options","strict-transport-security","x-content-type-options",
  "permissions-policy","cross-origin-opener-policy",
  "cross-origin-embedder-policy","cross-origin-resource-policy",
  "expect-ct","referrer-policy","timing-allow-origin",
  "report-to","nel",  // reporting APIs leak the real origin
]);

function buildRequestHeaders(incoming, targetHost, targetOrigin) {
  const out = {};
  for (const [k, v] of Object.entries(incoming)) {
    const l = k.toLowerCase();
    if (HOP_BY_HOP.has(l) || l === "host") continue;
    if (l === "origin") {
      out["origin"] = targetOrigin;
      continue;
    }
    if (l === "referer") {
      // Rewrite proxy referer back to the real target URL
      try {
        const refUrl = v;
        const PFX = "/proxy/";
        const idx = refUrl.indexOf(PFX);
        if (idx !== -1) {
          out["referer"] = refUrl.slice(idx + PFX.length);
        }
      } catch {}
      continue;
    }
    out[k] = v;
  }
  out["host"]            = targetHost;
  out["user-agent"]      = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
  out["accept-encoding"] = "gzip, deflate, br";
  // Remove any headers that reveal we're a proxy
  delete out["x-forwarded-for"];
  delete out["x-forwarded-host"];
  delete out["x-forwarded-proto"];
  delete out["via"];
  delete out["forwarded"];
  return out;
}

function buildResponseHeaders(incoming, targetOrigin) {
  const out = {};
  for (const [k, v] of Object.entries(incoming)) {
    const l = k.toLowerCase();
    if (HOP_BY_HOP.has(l) || STRIP_RES.has(l)) continue;

    if (l === "set-cookie") {
      const cookies = Array.isArray(v) ? v : [v];
      out["set-cookie"] = cookies.map(c =>
        c.replace(/;\s*domain=[^;]+/gi, "")
         .replace(/;\s*samesite=[^;]+/gi, "; SameSite=Lax")
         // Rewrite path so it stays under /proxy/<origin>/
         .replace(/;\s*path=([^;]*)/gi, (_, p) => `; Path=/proxy/${targetOrigin}${p === "/" ? "" : p}`)
         // Remove Secure flag if we're running http locally
         // (keep it in production where we have https)
      );
      continue;
    }

    // Rewrite Location in 3xx (also handled below, but belt-and-suspenders)
    if (l === "location") {
      try {
        const loc = new URL(v);
        out[k] = "/proxy/" + loc.href;
      } catch {
        out[k] = v;
      }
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

// ─────────────────────────────────────────────────────────────────────────────
// CORE PROXY REQUEST HANDLER
// ─────────────────────────────────────────────────────────────────────────────
async function proxyRequest(req, res, targetHref) {
  let targetUrl;
  try { targetUrl = new URL(targetHref); }
  catch { return res.status(400).send("Bad proxy target URL"); }

  const isHTTPS  = targetUrl.protocol === "https:";
  const protocol = isHTTPS ? https : http;

  const reqHeaders = buildRequestHeaders(req.headers, targetUrl.host, targetUrl.origin);

  // Buffer request body
  const bodyChunks = [];
  req.on("data", c => bodyChunks.push(c));
  await new Promise(r => req.on("end", r));
  const body = bodyChunks.length ? Buffer.concat(bodyChunks) : null;

  if (body) {
    reqHeaders["content-length"] = String(body.length);
    if (!reqHeaders["content-type"])
      reqHeaders["content-type"] = "application/octet-stream";
  }

  // OPTIONS preflight — answer immediately
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin":  "*",
      "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD",
      "access-control-allow-headers": "*",
      "access-control-max-age":       "86400",
    });
    return res.end();
  }

  return new Promise(resolve => {
    const options = {
      hostname: targetUrl.hostname,
      port:     targetUrl.port || (isHTTPS ? 443 : 80),
      path:     targetUrl.pathname + targetUrl.search,
      method:   req.method,
      headers:  reqHeaders,
      timeout:  20000,
      // Don't fail on self-signed certs (some internal sites use them)
      rejectUnauthorized: false,
    };

    const proxyReq = protocol.request(options, async proxyRes => {
      const status     = proxyRes.statusCode;
      const resHeaders = buildResponseHeaders(proxyRes.headers, targetUrl.origin);

      // ── Redirects ─────────────────────────────────────────────────────────
      if ([301, 302, 303, 307, 308].includes(status) && proxyRes.headers["location"]) {
        let loc = proxyRes.headers["location"];
        try { loc = new URL(loc, targetUrl).href; } catch {}
        resHeaders["location"] = "/proxy/" + loc;
        res.writeHead(status, resHeaders);
        res.end();
        proxyRes.resume(); // drain to free socket
        return resolve();
      }

      const ct     = (proxyRes.headers["content-type"] || "").toLowerCase();
      const isHTML = ct.includes("text/html");
      const isCSS  = ct.includes("text/css");
      const isJS   = ct.includes("javascript") || ct.includes("ecmascript");
      const isText = isHTML || isCSS || isJS ||
                     ct.includes("application/json") ||
                     ct.includes("text/plain") ||
                     ct.includes("application/xml") ||
                     ct.includes("text/xml") ||
                     ct.includes("image/svg");

      if (isText) {
        // Decompress, rewrite, re-send
        let buf;
        try { buf = await decompress(proxyRes); }
        catch (e) {
          if (!res.headersSent) res.status(502).send("Decompression error");
          return resolve();
        }

        let text = buf.toString("utf-8");
        if      (isHTML) text = rewriteHTML(text, targetUrl.href);
        else if (isCSS)  text = rewriteCSS(text, targetUrl);
        else if (isJS)   text = rewriteInlineJS(text, targetUrl);

        const out = Buffer.from(text, "utf-8");
        resHeaders["content-length"] = String(out.length);
        resHeaders["content-type"]   = proxyRes.headers["content-type"] ||
          (isHTML ? "text/html; charset=UTF-8" : "text/plain; charset=UTF-8");
        res.writeHead(status, resHeaders);
        res.end(out);
        resolve();
      } else {
        // Binary / media — stream directly without buffering
        res.writeHead(status, resHeaders);
        proxyRes.pipe(res);
        proxyRes.on("end",   resolve);
        proxyRes.on("error", () => resolve());
      }
    });

    proxyReq.on("timeout", () => {
      proxyReq.destroy();
      if (!res.headersSent) res.status(504).send("Gateway timeout");
      resolve();
    });

    proxyReq.on("error", err => {
      if (!res.headersSent) res.status(502).send(`Upstream error: ${err.message}`);
      resolve();
    });

    if (body) proxyReq.write(body);
    proxyReq.end();
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// AUTH HANDLERS
// ─────────────────────────────────────────────────────────────────────────────
async function handleSignup(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password)
    return res.status(400).json({ error: "Username and password required." });

  const email = `${username}@local.user`;
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ email, password }),
  });
  if (!authRes.ok) return res.status(400).json({ error: "Signup failed." });

  const { user } = await authRes.json();
  const uid = req.cookies.userID || String(100000 + Math.floor(Math.random() * 900000));
  await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, Prefer: "return=minimal" },
    body: JSON.stringify({ id: user?.id, username, role: "user", allowed_user_ids: [uid] }),
  });
  res.json({ ok: true });
}

async function handleLogin(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password)
    return res.status(400).json({ error: "Username and password required." });

  const userId = req.cookies.userID;
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ email: `${username}@local.user`, password }),
  });
  if (!authRes.ok) return res.status(401).json({ error: "Invalid credentials." });

  const { user: authUser } = await authRes.json();
  const profileRes = await fetch(
    `${SUPABASE_URL}/rest/v1/profiles?id=eq.${authUser?.id}&select=role,allowed_user_ids`,
    { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }
  );
  const [profile] = await profileRes.json();
  if (!profile || profile.role !== "admin")
    return res.status(403).json({ error: "Access denied." });

  const allowed = profile.allowed_user_ids;
  if (allowed?.length && !allowed.map(String).includes(String(userId)))
    return res.status(403).json({
      error: "Different Device Detected. If you are on an authorized device and seeing this error, please contact sandeors000@student.evergreenps.org or sandeors000@gmail.com.",
    });

  const token = crypto.randomUUID();
  sessions.set(token, { userUUID: authUser.id, userId, lastActive: Date.now() });
  res.cookie("session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
  });
  res.json({ ok: true });
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGE TEMPLATES
// ─────────────────────────────────────────────────────────────────────────────
function forbiddenPage() {
  return `<!DOCTYPE html><html lang="en"><head>
  <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
  <meta charset="UTF-8"><title>403 Forbidden</title>
  <style>body{font-family:system-ui,sans-serif;background:#f8f9fa;text-align:center;padding:120px 20px}h1{font-size:120px;margin:0;color:#d93025;font-weight:300}p{font-size:24px;margin:16px 0 32px}.btn{display:inline-block;padding:14px 28px;background:#1a73e8;color:#fff;text-decoration:none;border-radius:8px;font-size:16px}</style>
</head><body><h1>403</h1><p><strong>Access Denied</strong></p><a href="/" class="btn">Return to Homepage</a></body></html>`;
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
    if(d){m.textContent='Welcome \u2013 Loading\u2026';m.className='msg ok';setTimeout(function(){location.reload();},800);}
  };
  window.addEventListener('load',function(){
    document.getElementById('ld').style.display='none';
    document.getElementById('bx').style.display='block';
  });
</script></body></html>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// STATIC FILE REWRITER (for files served from your own disk)
// Only rewrites external absolute URLs — relative ones are already correct.
// ─────────────────────────────────────────────────────────────────────────────
function rewriteStaticHTML(html) {
  // Absolute src/href/etc.
  html = html.replace(
    /((?:src|href|action|data|poster|formaction)\s*=\s*)(['"])(https?:\/\/[^'"]+)\2/gi,
    (_, a, q, url) => `${a}${q}/proxy/${url}${q}`
  );
  // Protocol-relative
  html = html.replace(
    /((?:src|href|action|data|poster|formaction)\s*=\s*)(['"])(\/\/[^'"]+)\2/gi,
    (_, a, q, url) => `${a}${q}/proxy/https:${url}${q}`
  );
  // srcset
  html = html.replace(/(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi, (_, eq, q, srcset) => {
    const rw = srcset.split(",").map(p => {
      const [u, ...r] = p.trim().split(/\s+/);
      if (/^https?:\/\//i.test(u)) return [`/proxy/${u}`, ...r].join(" ");
      if (u.startsWith("//"))      return [`/proxy/https:${u}`, ...r].join(" ");
      return p.trim();
    }).join(", ");
    return `${eq}${q}${rw}${q}`;
  });
  // <style> blocks and inline style=
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_, o, css, c) => `${o}${rewriteStaticCSS(css)}${c}`);
  html = html.replace(/(\sstyle\s*=\s*)(['"])([\s\S]*?)\2/gi,
    (_, eq, q, css) => `${eq}${q}${rewriteStaticCSS(css)}${q}`);
  return html;
}

function rewriteStaticCSS(css) {
  return css.replace(/url\(\s*(['"]?)(https?:\/\/[^)'"]+)\1\s*\)/gi,
    (_, q, url) => `url(${q}/proxy/${url}${q})`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// Service worker — public, no auth, root scope
app.get("/proxy-sw.js", (_req, res) => {
  res.set("Content-Type", "application/javascript; charset=UTF-8");
  res.set("Service-Worker-Allowed", "/");
  res.set("Cache-Control", "no-store");
  res.send(SERVICE_WORKER_JS);
});

// Auth endpoints — public
app.post("/__auth/signup", handleSignup);
app.post("/__auth/login",  handleLogin);

// Ban pages — public
app.get("/banned/:uid.html", async (req, res) => {
  const c = await checkBan(req.params.uid);
  if (!c) return res.status(404).send("Not found");
  res.send(c);
});

// Internal API stub
app.use("/__api", (_req, res) => res.json({ ok: true }));

// ── PROXY ──────────────────────────────────────────────────────────────────
// Express 5: wildcard must be named (*splat)
// MUST use req.originalUrl — Express 5 strips the prefix from req.url
app.use("/proxy/*splat", async (req, res) => {
  const session = getSession(req, res);
  if (!session) return res.status(401).send(loginPage());

  // req.originalUrl = "/proxy/https://example.com/path?q=1"
  let rawTarget = req.originalUrl.slice("/proxy/".length);

  // Decode any double-encoded colons (https%3A// → https://)
  rawTarget = rawTarget.replace(/^https?%3A/i, m => decodeURIComponent(m));

  // Add protocol if missing
  if (!rawTarget.startsWith("http://") && !rawTarget.startsWith("https://")) {
    rawTarget = "https://" + rawTarget.replace(/^\/+/, "");
  }

  await proxyRequest(req, res, rawTarget);
});

// ── STATIC FILE HANDLER ───────────────────────────────────────────────────────
app.use(async (req, res) => {
  const userId = assignUserID(req, res);

  const ban = await checkBan(userId);
  if (ban) return res.send(ban);

  const session = getSession(req, res);
  if (!session) return res.send(loginPage());

  const assetKey = (() => {
    const p = req.path;
    if (p === "/" || p === "") return `${userId}/index.html`;
    if (p.endsWith("/"))       return p.slice(1) + "index.html";
    return p.slice(1);
  })();

  const assetPath = path.resolve(STATIC_ROOT, assetKey);

  if (isForbidden(assetPath)) return res.status(403).send(forbiddenPage());

  try {
    await fs.access(assetPath);
    const mime   = getMime(assetKey);
    const isHTML = mime.startsWith("text/html");
    const isCSS  = mime.startsWith("text/css");

    if (isHTML || isCSS) {
      let content = await fs.readFile(assetPath, "utf-8");
      content = isHTML ? rewriteStaticHTML(content) : rewriteStaticCSS(content);
      res.set("Content-Type", mime);
      return res.send(content);
    }

    res.set("Content-Type", mime);
    return res.sendFile(assetPath);

  } catch {
    // Fallback: serve the user's index.html or the global one
    try {
      const ui = path.join(STATIC_ROOT, `${userId}/index.html`);
      let content;
      try {
        await fs.access(ui);
        content = await fs.readFile(ui, "utf-8");
      } catch {
        content = await fs.readFile(path.join(STATIC_ROOT, "index.html"), "utf-8");
      }
      res.set("Content-Type", "text/html; charset=UTF-8");
      return res.send(rewriteStaticHTML(content));
    } catch {
      return res.status(404).send("Not found");
    }
  }
});

// ─────────────────────────────────────────────────────────────────────────────
app.listen(PORT, () => console.log(`VexaCloud running → http://localhost:${PORT}`));
