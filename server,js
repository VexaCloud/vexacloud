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
// SERVICE WORKER
// Intercepts cross-origin and relative requests from proxied pages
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

  // Never intercept our own infrastructure
  if (url.includes('/__auth') || url.includes('/proxy-sw.js') || url.includes('/banned/')) return;
  // Never intercept already-proxied requests (avoid double-wrap)
  if (url.startsWith(MY + PFX)) return;

  var isGet = req.method === 'GET' || req.method === 'HEAD';

  // Cross-origin request from a proxied page
  if (!url.startsWith(MY)) {
    event.respondWith(fetch(MY + PFX + url, {
      method: req.method, headers: req.headers,
      body: isGet ? undefined : req.body,
      redirect: 'follow', credentials: 'include'
    }).catch(function(){ return new Response('proxy sw error', {status:502}); }));
    return;
  }

  // Same-origin relative request made from inside a proxied page
  // e.g. page at /proxy/https://xbox.com/en-US/ fetches /api/data
  // --> should go to https://xbox.com/api/data
  var ref = req.referrer || '';
  if (ref.startsWith(MY + PFX)) {
    var base = ref.slice((MY + PFX).length);
    try {
      var targetOrigin = new URL(base).origin;
      var relPath = url.slice(MY.length); // e.g. /api/data
      // Only intercept if not already under /proxy/
      if (!relPath.startsWith(PFX)) {
        var resolved = MY + PFX + targetOrigin + relPath;
        event.respondWith(fetch(resolved, {
          method: req.method, headers: req.headers,
          body: isGet ? undefined : req.body,
          redirect: 'follow', credentials: 'include'
        }).catch(function(){ return new Response('proxy sw error', {status:502}); }));
      }
    } catch(e){}
  }
});
`;

// =====================================================================
// CLIENT SHIM
// Injected as first script in every proxied HTML page.
// Spoofs browser APIs so the site thinks it's running on its own origin.
// Forces ALL navigations through /proxy/.
// =====================================================================
function buildShim(targetOrigin, targetHref) {
  const TO = JSON.stringify(targetOrigin);   // e.g. "https://www.xbox.com"
  const TH = JSON.stringify(targetHref);     // e.g. "https://www.xbox.com/en-US/"

  // Written as a concatenated string to avoid ANY template-literal escape issues.
  // Only TO and TH are interpolated (both are JSON.stringify output = safe).
  return '<script id="__vcp__">(function(){\n'
  + '"use strict";\n'
  + 'var PFX="/proxy/";\n'
  + 'var TO=' + TO + ';\n'
  + 'var TH=' + TH + ';\n'

  // Save the REAL location object before we override anything
  + 'var RL=window.location;\n'
  + 'var MYORIGIN=RL.origin;\n'

  // Register service worker for fetch interception
  + 'if("serviceWorker"in navigator)'
  + '  navigator.serviceWorker.register("/proxy-sw.js",{scope:"/"}).catch(function(){});\n'

  // ---- URL classification ----
  + 'function skip(s){\n'
  + '  if(!s||s==="")return true;\n'
  + '  var p=s.startsWith.bind(s);\n'
  + '  return p(PFX)||p("data:")||p("blob:")||p("javascript:")||p("mailto:")||p("tel:")||p("#");\n'
  + '}\n'

  // ---- Core URL rewriter ----
  // ALWAYS uses new URL() for resolution so paths are normalized (prevents traversal)
  + 'function toProxy(u){\n'
  + '  if(!u)return u;\n'
  + '  var s=""+u;\n'
  + '  if(skip(s))return s;\n'
  + '  // Strip our own origin prefix if present (prevent double-wrap)\n'
  + '  if(s.startsWith(MYORIGIN+PFX))return s.slice(MYORIGIN.length);\n'
  + '  if(s.startsWith(MYORIGIN+"/")){\n'
  + '    // Same-origin relative request — resolve against target\n'
  + '    s=s.slice(MYORIGIN.length);\n'
  + '  }\n'
  + '  try{\n'
  + '    var abs;\n'
  + '    if(s.startsWith("http://")||s.startsWith("https://"))abs=s;\n'
  + '    else if(s.startsWith("//"))abs="https:"+s;\n'
  + '    else abs=new URL(s,TH).href; // normalizes ../ traversal\n'
  + '    // Validate: must be http/https after resolution\n'
  + '    var parsed=new URL(abs);\n'
  + '    if(parsed.protocol!=="http:"&&parsed.protocol!=="https:")return s;\n'
  + '    return PFX+abs;\n'
  + '  }catch(e){return s;}\n'
  + '}\n'

  // ---- Navigate: always a real page load (not pushState) ----
  // This is critical. SPAs call pushState for internal routing,
  // but external navigations must trigger real loads so the server
  // fetches the new page. We use the saved real RL object.
  + 'function navTo(u,replace){\n'
  + '  var p=toProxy(u);\n'
  + '  var abs=p.startsWith("http")?p:MYORIGIN+p;\n'
  + '  try{if(replace)RL.replace(abs);else RL.assign(abs);}catch(e){}\n'
  + '}\n'

  // ---- Spoof window.location ----
  + 'var _parsed;\n'
  + 'try{_parsed=new URL(TH);}catch(e){_parsed={href:TH,origin:TO,protocol:"https:",host:"",hostname:"",port:"",pathname:"/",search:"",hash:""};}\n'
  + 'var _loc={\n'
  + '  get href(){return TH;},\n'
  + '  get origin(){return TO;},\n'
  + '  get protocol(){return _parsed.protocol;},\n'
  + '  get host(){return _parsed.host;},\n'
  + '  get hostname(){return _parsed.hostname;},\n'
  + '  get port(){return _parsed.port;},\n'
  + '  get pathname(){return _parsed.pathname;},\n'
  + '  get search(){return _parsed.search;},\n'
  + '  get hash(){return _parsed.hash;},\n'
  + '  assign:function(u){navTo(u,false);},\n'
  + '  replace:function(u){navTo(u,true);},\n'
  + '  reload:function(){RL.reload();},\n'
  + '  toString:function(){return TH;}\n'
  + '};\n'
  + 'try{Object.defineProperty(window,"location",{get:function(){return _loc;},set:function(v){navTo(""+v,false);},configurable:true});}catch(e){}\n'
  + 'try{Object.defineProperty(document,"location",{get:function(){return _loc;},configurable:true});}catch(e){}\n'
  // document.URL — Xbox reads this for returnUrl
  + 'try{Object.defineProperty(document,"URL",{get:function(){return TH;},configurable:true});}catch(e){}\n'
  + 'try{Object.defineProperty(document,"domain",{get:function(){return _parsed.hostname||"";},configurable:true});}catch(e){}\n'
  + 'try{Object.defineProperty(document,"referrer",{get:function(){return "";},configurable:true});}catch(e){}\n'

  // ---- History API ----
  // For pushState: let SPAs manage their own URL bar for same-origin paths.
  // For cross-origin absolute URLs in pushState: do a full page load instead.
  + 'var _oPush=history.pushState.bind(history);\n'
  + 'var _oRepl=history.replaceState.bind(history);\n'
  + 'history.pushState=function(st,ti,url){\n'
  + '  if(url){\n'
  + '    var s=""+url;\n'
  + '    // Cross-origin absolute URL in pushState → real navigation\n'
  + '    if((s.startsWith("http://")||s.startsWith("https://"))&&!s.startsWith(TO)){\n'
  + '      RL.assign(MYORIGIN+toProxy(s));return;\n'
  + '    }\n'
  + '  }\n'
  + '  return _oPush(st,ti,url);\n'
  + '};\n'
  + 'history.replaceState=function(st,ti,url){\n'
  + '  if(url){\n'
  + '    var s=""+url;\n'
  + '    if((s.startsWith("http://")||s.startsWith("https://"))&&!s.startsWith(TO)){\n'
  + '      RL.replace(MYORIGIN+toProxy(s));return;\n'
  + '    }\n'
  + '  }\n'
  + '  return _oRepl(st,ti,url);\n'
  + '};\n'

  // ---- fetch() ----
  + 'var _oFetch=window.fetch;\n'
  + 'window.fetch=function(input,init){\n'
  + '  try{\n'
  + '    if(input instanceof Request){\n'
  + '      var u=input.url;\n'
  + '      if(u&&!skip(u)&&!u.startsWith(MYORIGIN))\n'
  + '        input=new Request(MYORIGIN+toProxy(u),{method:input.method,headers:input.headers,body:input.body,credentials:input.credentials,mode:"cors"});\n'
  + '    }else if(typeof input==="string"&&input&&!skip(input)&&!input.startsWith(MYORIGIN)){\n'
  + '      input=MYORIGIN+toProxy(input);\n'
  + '    }\n'
  + '  }catch(e){}\n'
  + '  return _oFetch.call(window,input,init);\n'
  + '};\n'

  // ---- XMLHttpRequest ----
  + 'var _oXHR=XMLHttpRequest.prototype.open;\n'
  + 'XMLHttpRequest.prototype.open=function(){\n'
  + '  var a=Array.prototype.slice.call(arguments);\n'
  + '  if(a[1]&&typeof a[1]==="string"&&!skip(a[1])&&!a[1].startsWith(MYORIGIN))\n'
  + '    a[1]=MYORIGIN+toProxy(a[1]);\n'
  + '  return _oXHR.apply(this,a);\n'
  + '};\n'

  // ---- WebSocket ----
  + 'if(window.WebSocket){\n'
  + '  var _oWS=window.WebSocket;\n'
  + '  window.WebSocket=function(url,protos){\n'
  + '    try{\n'
  + '      var wsProxy=MYORIGIN.replace(/^http/,"ws")+PFX+url;\n'
  + '      return protos?new _oWS(wsProxy,protos):new _oWS(wsProxy);\n'
  + '    }catch(e){return protos?new _oWS(url,protos):new _oWS(url);}\n'
  + '  };\n'
  + '  window.WebSocket.prototype=_oWS.prototype;\n'
  + '}\n'

  // ---- Click intercept ----
  // Catches ALL link navigations and forces full page load through /proxy/
  + 'document.addEventListener("click",function(e){\n'
  + '  var a=e.target&&e.target.closest?e.target.closest("a"):null;\n'
  + '  if(!a)return;\n'
  + '  var href=a.getAttribute("href");\n'
  + '  if(!href)return;\n'
  + '  if(href.startsWith("#")||href.startsWith("javascript:")||href.startsWith("mailto:")||href.startsWith("tel:"))return;\n'
  + '  // Resolve the href to an absolute URL against the TARGET site\n'
  + '  var abs;\n'
  + '  try{abs=new URL(href,TH).href;}catch(ex){return;}\n'
  + '  // Validate it resolved to http/https\n'
  + '  try{var pp=new URL(abs);if(pp.protocol!=="http:"&&pp.protocol!=="https:")return;}catch(ex){return;}\n'
  + '  var proxied=MYORIGIN+toProxy(abs);\n'
  + '  e.preventDefault();\n'
  + '  e.stopPropagation();\n'
  + '  if(a.target==="_blank"){window.open(proxied,"_blank");}else{RL.assign(proxied);}\n'
  + '},true);\n'

  // ---- Form submit ----
  + 'document.addEventListener("submit",function(e){\n'
  + '  var f=e.target;\n'
  + '  if(!f||!f.action)return;\n'
  + '  try{\n'
  + '    var abs=new URL(f.action,TH).href;\n'
  + '    var pp=new URL(abs);\n'
  + '    if(pp.protocol==="http:"||pp.protocol==="https:")f.action=MYORIGIN+toProxy(abs);\n'
  + '  }catch(ex){}\n'
  + '},true);\n'

  // ---- window.open ----
  + 'var _oOpen=window.open.bind(window);\n'
  + 'window.open=function(url,target,feat){\n'
  + '  if(url&&!skip(""+url))url=MYORIGIN+toProxy(""+url);\n'
  + '  return _oOpen(url,target,feat);\n'
  + '};\n'

  // ---- MutationObserver: rewrite lazy-loaded / JS-injected content ----
  + 'var _ATTRS=["src","href","action","data","poster","formaction","data-src","data-original","data-lazy","data-bg"];\n'
  + 'function _rw(el){\n'
  + '  if(!el||el.nodeType!==1)return;\n'
  + '  _ATTRS.forEach(function(a){\n'
  + '    var v=el.getAttribute&&el.getAttribute(a);\n'
  + '    if(v&&!skip(v)){var p=toProxy(v);if(p!==v)el.setAttribute(a,p);}\n'
  + '  });\n'
  + '  var ss=el.getAttribute&&el.getAttribute("srcset");\n'
  + '  if(ss){var rw=ss.split(",").map(function(p){var pts=p.trim().split(/\\s+/);if(pts[0]&&!skip(pts[0]))pts[0]=toProxy(pts[0]);return pts.join(" ");}).join(", ");if(rw!==ss)el.setAttribute("srcset",rw);}\n'
  + '  var st=el.getAttribute&&el.getAttribute("style");\n'
  + '  if(st&&st.indexOf("url(")!==-1){var rws=st.replace(/url\\(([^)]+)\\)/gi,function(m,u){u=u.replace(/^["\']|["\']$/g,"");return skip(u)?m:"url("+toProxy(u)+")";});if(rws!==st)el.setAttribute("style",rws);}\n'
  + '}\n'
  + 'new MutationObserver(function(muts){\n'
  + '  muts.forEach(function(m){\n'
  + '    if(m.type==="attributes"){_rw(m.target);return;}\n'
  + '    m.addedNodes&&m.addedNodes.forEach(function(n){_rw(n);if(n.querySelectorAll)n.querySelectorAll("*").forEach(_rw);});\n'
  + '  });\n'
  + '}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,\n'
  + '  attributeFilter:["src","href","srcset","data-src","data-original","data-lazy","data-bg","style","action","formaction","poster"]});\n'

  // ---- Anti-detection ----
  + 'try{Object.defineProperty(navigator,"webdriver",{get:function(){return undefined;},configurable:true});}catch(e){}\n'

  + '})();</script>';
}

// =====================================================================
// SERVER-SIDE URL HELPERS
// =====================================================================

// Resolves rawUrl against base and wraps in /proxy/
// Uses URL API so paths are normalized (prevents traversal)
function resolveAndProxy(rawUrl, base) {
  const s = (rawUrl || "").trim();
  if (!s) return rawUrl;
  // Pass-through schemes
  if (s.startsWith("data:") || s.startsWith("blob:") || s.startsWith("javascript:") ||
      s.startsWith("mailto:") || s.startsWith("tel:") || s.startsWith("#")) return rawUrl;
  // Already proxied
  if (s.startsWith("/proxy/")) return rawUrl;
  try {
    const resolved = new URL(s, base);
    // Only proxy http/https
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return rawUrl;
    return "/proxy/" + resolved.href;
  } catch { return rawUrl; }
}

function rewriteCSS(css, base) {
  return css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (_, q, u) =>
    `url(${q}${resolveAndProxy(u, base)}${q})`);
}

// Clean proxy host leakage from query parameter values.
// e.g. returnUrl=https://proxy.host/proxy/https://xbox.com/path
//   → returnUrl=https://xbox.com/path
// Works on any URL string (Location headers, request URLs, etc.)
function cleanProxyLeakage(urlStr, proxyOrigin) {
  try {
    const u = new URL(urlStr);
    let changed = false;
    u.searchParams.forEach((val, key) => {
      // Try both raw and decoded forms
      for (const candidate of [val, (() => { try { return decodeURIComponent(val); } catch { return val; } })()] ) {
        // Match https://proxyhost/proxy/https://... or /proxy/https://...
        const patterns = [proxyOrigin + "/proxy/", "/proxy/"];
        for (const pat of patterns) {
          const idx = candidate.indexOf(pat);
          if (idx !== -1) {
            const inner = candidate.slice(idx + pat.length);
            // Validate the inner URL is legit
            try {
              const iu = new URL(inner);
              if (iu.protocol === "http:" || iu.protocol === "https:") {
                u.searchParams.set(key, inner);
                changed = true;
              }
            } catch {}
            break;
          }
        }
        if (changed) break;
      }
    });
    return changed ? u.href : urlStr;
  } catch { return urlStr; }
}

function rewriteHTML(html, targetHref, proxyOrigin) {
  const base = new URL(targetHref);

  // Strip CSP, framing, and other security headers that block our proxy
  html = html.replace(/<meta\b[^>]*?http-equiv\s*=\s*['"]?(?:content-security-policy|x-frame-options|x-content-type-options|referrer-policy|cross-origin[^'"]*?)['"]?[^>]*?\/?>/gi, "");
  html = html.replace(/<base\b[^>]*?\/?>/gi, "");

  // Rewrite all URL-bearing attributes
  html = html.replace(
    /(<(?:a|link|script|img|iframe|audio|video|source|track|embed|object|form|button|input|area|image|use)\b[^>]*?\s)((?:src|href|action|data|poster|formaction|data-src|data-original|data-url|data-bg|data-lazy|xlink:href)\s*=\s*)(['"]?)([^'"\s>][^'"\s>]*)\3/gi,
    (m, pre, attrEq, q, url) => `${pre}${attrEq}${q}${resolveAndProxy(url, base)}${q}`
  );

  // Rewrite srcset
  html = html.replace(/(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi, (_, eq, q, srcset) => {
    const rw = srcset.split(",").map(p => {
      const [u, ...rest] = p.trim().split(/\s+/);
      return [resolveAndProxy(u, base), ...rest].join(" ");
    }).join(", ");
    return `${eq}${q}${rw}${q}`;
  });

  // Rewrite <style> blocks
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_, o, css, c) => `${o}${rewriteCSS(css, base.href)}${c}`);

  // Rewrite inline style= attributes
  html = html.replace(/(\sstyle\s*=\s*)(['"])([^'"]*url\([^'"]*)\2/gi,
    (_, eq, q, sv) => `${eq}${q}${rewriteCSS(sv, base.href)}${q}`);

  // Inject shim and base tag as very first thing in <head>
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
    if (l === "origin")  { out.origin = targetOrigin; continue; }
    if (l === "referer") {
      try {
        const i = String(v).indexOf("/proxy/");
        if (i !== -1) out.referer = String(v).slice(i + 7);
      } catch {}
      continue;
    }
    out[k] = v;
  }
  out.host                = targetHost;
  out["user-agent"]       = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";
  out["accept-language"]  = "en-US,en;q=0.9";
  out["sec-fetch-site"]   = "same-origin";
  out["sec-fetch-mode"]   = "navigate";
  out["sec-fetch-dest"]   = "document";
  out["sec-ch-ua"]        = '"Chromium";v="134", "Google Chrome";v="134", "Not-A.Brand";v="99"';
  out["sec-ch-ua-mobile"] = "?0";
  out["sec-ch-ua-platform"]= '"Windows"';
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
        // Step 1: resolve to absolute URL against the target origin
        const abs = new URL(v, targetOrigin).href;
        // Step 2: clean any proxy host leakage from query params
        const cleaned = cleanProxyLeakage(abs, proxyOrigin);
        // Step 3: wrap in /proxy/
        out[k] = "/proxy/" + cleaned;
      } catch { out[k] = "/proxy/" + v; }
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

async function decompress(pres) {
  return new Promise((resolve, reject) => {
    const enc = (pres.headers["content-encoding"] || "").toLowerCase();
    let stream;
    if (enc === "gzip")    stream = pres.pipe(zlib.createGunzip());
    else if (enc === "deflate") stream = pres.pipe(zlib.createInflate());
    else if (enc === "br") stream = pres.pipe(zlib.createBrotliDecompress());
    else stream = pres;
    const chunks = [];
    stream.on("data", c => chunks.push(c));
    stream.on("end",  () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

async function proxyRequest(req, res, targetHref) {
  const proxyOrigin = `https://${req.headers.host || "localhost"}`;

  // Clean any proxy host leakage in query params of the request URL itself
  targetHref = cleanProxyLeakage(targetHref, proxyOrigin);

  let targetUrl;
  try { targetUrl = new URL(targetHref); }
  catch { return res.status(400).send("Bad target URL"); }

  // Security: only allow http and https targets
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
    res.writeHead(204, { "access-control-allow-origin":"*", "access-control-allow-methods":"GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD", "access-control-allow-headers":"*", "access-control-max-age":"86400" });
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

      // Handle HTTP redirects — Location header already rewritten by buildResHeaders
      if ([301,302,303,307,308].includes(status) && pres.headers.location) {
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

    preq.on("error",   () => { if (!res.headersSent) res.status(502).send("Proxy error"); resolve(); });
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

  // Normalize: ensure it's always a full http/https URL
  if (!raw.startsWith("http://") && !raw.startsWith("https://"))
    raw = "https://" + raw.replace(/^\/+/, "");

  // Security: validate the URL before proxying
  let targetUrl;
  try { targetUrl = new URL(raw); } catch { return res.status(400).send("Invalid URL"); }
  if (targetUrl.protocol !== "http:" && targetUrl.protocol !== "https:")
    return res.status(400).send("Forbidden protocol");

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
