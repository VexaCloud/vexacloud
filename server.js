// server.js — VexaCloud, private.profiles_sensitive for role + allowed_user_ids
import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import crypto from "crypto";
import https from "https";
import http from "http";
import zlib from "zlib";
import dotenv from "dotenv";
import fetch from "node-fetch";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cookieParser());

const PORT = process.env.PORT || 3000;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STATIC_ROOT = path.resolve(__dirname);

// ------------------------------
// SESSION MANAGEMENT
// ------------------------------
const sessions = new Map();
const SESSION_TIMEOUT_MS = 10 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [token, session] of sessions) {
    if (now - session.lastActive > SESSION_TIMEOUT_MS) {
      sessions.delete(token);
    }
  }
}, SESSION_TIMEOUT_MS);

function getSession(req, res) {
  const token = req.cookies.session;
  if (!token) return null;

  const session = sessions.get(token);
  if (!session) return null;

  if (Date.now() - session.lastActive > SESSION_TIMEOUT_MS) {
    sessions.delete(token);
    res.clearCookie("session", { path: "/" });
    return null;
  }

  session.lastActive = Date.now();
  return session;
}

// ------------------------------
// MIME + STATIC HELPERS
// ------------------------------
const MIME = {
  html: "text/html; charset=UTF-8",
  htm: "text/html; charset=UTF-8",
  js: "application/javascript; charset=UTF-8",
  mjs: "application/javascript; charset=UTF-8",
  css: "text/css; charset=UTF-8",
  json: "application/json; charset=UTF-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  mp4: "video/mp4",
  webm: "video/webm",
  ogg: "video/ogg",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  flac: "audio/flac",
  pdf: "application/pdf",
  txt: "text/plain; charset=UTF-8",
  xml: "application/xml",
  wasm: "application/wasm",
  map: "application/json"
};

function getMime(p) {
  const ext = path.extname(p).toLowerCase().slice(1);
  return MIME[ext] || "application/octet-stream";
}

const FORBIDDEN = new Set([
  "server.js",
  ".env",
  "package.json",
  "package-lock.json",
  "yarn.lock",
  "tsconfig.json",
  "readme.md",
  "dockerfile",
  ".dockerignore",
  ".git",
  "node_modules",
  ".npmrc",
  ".yarnrc",
  "storage"
]);

function isForbidden(assetPath) {
  const resolved = path.resolve(assetPath);
  if (!resolved.startsWith(STATIC_ROOT + path.sep) && resolved !== STATIC_ROOT)
    return true;
  const parts = resolved.toLowerCase().split(path.sep);
  return parts.some((p) => FORBIDDEN.has(p));
}

// ------------------------------
// USER ID + BANNED
// ------------------------------
function assignUserID(req, res) {
  let uid = req.cookies.userID;
  if (!uid) {
    uid = String(100000 + Math.floor(Math.random() * 900000));
    res.cookie("userID", uid, {
      maxAge: 31536000,
      path: "/",
      sameSite: "lax"
    });
  }
  return uid;
}

async function checkBan(uid) {
  try {
    return await fs.readFile(
      path.join(STATIC_ROOT, `banned/${uid}.html`),
      "utf-8"
    );
  } catch {
    return null;
  }
}

function forbiddenPage() {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>403</title></head><body style="font-family:sans-serif;text-align:center;padding:80px"><h1 style="font-size:80px;color:#d93025">403</h1><p>Access Denied</p><a href="/">Return to Homepage</a></body></html>`;
}

// ------------------------------
// SUPABASE HELPERS
// ------------------------------
async function sb(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

// READ role + allowed_user_ids + username from private.profiles_sensitive
// REST path: /rest/v1/private_profiles_sensitive
async function fetchRoleAndAllowed(userId) {
  try {
    const { status, data } = await sb(
      `${SUPABASE_URL}/rest/v1/private_profiles_sensitive?id=eq.${userId}&select=id,role,allowed_user_ids,username`,
      {
        headers: {
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
        }
      }
    );

    if (status !== 200 || !Array.isArray(data) || !data[0]) {
      console.error("private_profiles_sensitive fetch empty/failed:", status, data);
      return { role: "user", allowed_user_ids: null, username: null };
    }

    const row = data[0];
    return {
      role: row.role || "user",
      allowed_user_ids: row.allowed_user_ids ?? null,
      username: row.username ?? null
    };
  } catch (e) {
    console.error("ROLE/ALLOWED FETCH ERROR:", e);
    return { role: "user", allowed_user_ids: null, username: null };
  }
}

// ------------------------------
// PROXY CORE
// ------------------------------
function cleanProxyLeakage(urlStr, proxyOrigin) {
  if (!urlStr || typeof urlStr !== "string") return urlStr;
  try {
    const u = new URL(urlStr);
    let changed = false;
    const critical = [
      "returnUrl",
      "ru",
      "redirect_uri",
      "redirectUrl",
      "return_url",
      "callback",
      "next",
      "redir"
    ];
    u.searchParams.forEach((val, key) => {
      let value = val;
      try {
        value = decodeURIComponent(val);
      } catch {}
      if (critical.some((c) => key.toLowerCase().includes(c))) {
        while (value.includes("/proxy/")) {
          const idx = value.lastIndexOf("/proxy/");
          const after = value.slice(idx + 7);
          try {
            const clean = new URL(
              after.startsWith("http") ? after : "https://" + after
            );
            value = clean.href;
            changed = true;
          } catch {
            break;
          }
        }
        u.searchParams.set(key, value);
      } else if (value.includes("/proxy/")) {
        const idx = value.lastIndexOf("/proxy/");
        if (idx !== -1) {
          const after = value.slice(idx + 7);
          try {
            const clean = new URL(
              after.startsWith("http") ? after : "https://" + after
            );
            u.searchParams.set(key, clean.href);
            changed = true;
          } catch {}
        }
      }
    });
    if (u.pathname.includes("/proxy/")) {
      const parts = u.pathname.split("/proxy/");
      if (parts.length > 1) {
        try {
          const last = parts[parts.length - 1];
          const clean = new URL(
            last.startsWith("http") ? last : "https://" + last
          );
          u.pathname = clean.pathname;
          u.search = clean.search;
          u.hash = clean.hash;
        } catch {}
      }
    }
    return changed ? u.toString() : urlStr;
  } catch {
    return urlStr;
  }
}

const SERVICE_WORKER_JS = `
'use strict';
var PFX = '/proxy/';
var MY = self.location.origin;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const url = event.request.url;
  if (url.includes('/__auth') || url.includes('/banned/')) return;
  if (url.startsWith(MY + PFX)) return;
  if (!url.startsWith(MY)) {
    event.respondWith(fetch(MY + PFX + url, {
      method: event.request.method,
      headers: event.request.headers,
      body: ['GET','HEAD'].includes(event.request.method) ? undefined : event.request.body,
      redirect: 'follow', credentials: 'include'
    }).catch(() => new Response('SW Error', {status:502})));
  }
});
`;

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
if("serviceWorker"in navigator) navigator.serviceWorker.register("/proxy-sw.js",{scope:"/"}).catch(()=>{});
function skip(s){if(!s||s==="")return true;var p=s.startsWith.bind(s);return p(PFX)||p("data:")||p("blob:")||p("javascript:")||p("mailto:")||p("tel:")||p("#");}
function toProxy(u){
  if(!u)return u; var s=""+u; if(skip(s))return s;
  if(s.startsWith(MYORIGIN+PFX))return s.slice(MYORIGIN.length);
  if(s.startsWith(MYORIGIN+"/"))s=s.slice(MYORIGIN.length);
  try{
    var abs=(s.startsWith("http"))?s:(s.startsWith("//")?"https:"+s:new URL(s,TH).href);
    var parsed=new URL(abs);
    if(parsed.protocol!=="http:"&&parsed.protocol!=="https:")return s;
    return PFX+abs;
  }catch(e){return s;}
}
function navTo(u,replace){var p=toProxy(u);var abs=p.startsWith("http")?p:MYORIGIN+p;try{replace?RL.replace(abs):RL.assign(abs);}catch(e){}}
var _parsed;try{_parsed=new URL(TH);}catch(e){_parsed={href:TH,origin:TO,protocol:"https:",host:"",hostname:"",port:"",pathname:"/",search:"",hash:""}};
var _loc={get href(){return TH;},get origin(){return TO;},get protocol(){return _parsed.protocol;},get host(){return _parsed.host;},get hostname(){return _parsed.hostname;},get port(){return _parsed.port;},get pathname(){return _parsed.pathname;},get search(){return _parsed.search;},get hash(){return _parsed.hash;},assign(u){navTo(u,false);},replace(u){navTo(u,true);},reload(){RL.reload();},toString(){return TH;}};
try{Object.defineProperty(window,"location",{get:()=>_loc,set:v=>navTo(""+v,false),configurable:true});}catch(e){}
try{Object.defineProperty(document,"URL",{get:()=>TH,configurable:true});}catch(e){}
try{Object.defineProperty(document,"referrer",{get:()=>TO,configurable:true});}catch(e){}
var _oPush=history.pushState.bind(history);var _oRepl=history.replaceState.bind(history);
history.pushState=function(st,ti,url){if(url&&(url.startsWith("http"))&&!url.startsWith(TO)){RL.assign(MYORIGIN+toProxy(url));return;}return _oPush(st,ti,url);};
history.replaceState=function(st,ti,url){if(url&&(url.startsWith("http"))&&!url.startsWith(TO)){RL.replace(MYORIGIN+toProxy(url));return;}return _oRepl(st,ti,url);};
var _oFetch=window.fetch;window.fetch=function(i,init){try{if(typeof i==="string"&&!skip(i)&&!i.startsWith(MYORIGIN))i=MYORIGIN+toProxy(i);}catch(e){}return _oFetch.call(this,i,init);};
var _oXHR=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){var a=Array.prototype.slice.call(arguments);if(a[1]&&typeof a[1]==="string"&&!skip(a[1])&&!a[1].startsWith(MYORIGIN))a[1]=MYORIGIN+toProxy(a[1]);return _oXHR.apply(this,a);};
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a");if(a&&a.href&&!a.href.startsWith("#")&&!a.href.startsWith("javascript:")){try{e.preventDefault();e.stopImmediatePropagation();RL.assign(MYORIGIN+toProxy(new URL(a.href,TH).href));}catch(ex){}}},true);
document.addEventListener("submit",function(e){var f=e.target;if(f&&f.action){try{f.action=MYORIGIN+toProxy(new URL(f.action,TH).href);}catch(ex){}}},true);
new MutationObserver(m=>m.forEach(mut=>{if(mut.addedNodes)mut.addedNodes.forEach(n=>{if(n.nodeType===1){["src","href","action","data"].forEach(a=>{var v=n.getAttribute(a);if(v&&!skip(v))n.setAttribute(a,toProxy(v));});}})})).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["src","href","action","data"]});
})();</script>`;
}

function resolveAndProxy(rawUrl, base) {
  const s = (rawUrl || "").trim();
  if (
    !s ||
    s.startsWith("/proxy/") ||
    s.startsWith("data:") ||
    s.startsWith("blob:") ||
    s.startsWith("javascript:")
  )
    return rawUrl;
  try {
    const resolved = new URL(s, base);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:")
      return rawUrl;
    return "/proxy/" + resolved.href;
  } catch {
    return rawUrl;
  }
}

function rewriteCSS(css, base) {
  return css.replace(
    /url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,
    (_, q, u) => `url(${q}${resolveAndProxy(u, base)}${q})`
  );
}

function rewriteHTML(html, targetHref, proxyOrigin) {
  const base = new URL(targetHref);
  html = html.replace(
    /<meta\b[^>]*?http-equiv\s*=\s*['"]?(?:content-security-policy|x-frame-options|x-content-type-options|referrer-policy|cross-origin[^'"]*?)['"]?[^>]*?\/?>/gi,
    ""
  );
  html = html.replace(/<base\b[^>]*?\/?>/gi, "");
  html = html.replace(
    /((?:src|href|action|data|poster|formaction|data-src|data-original|data-lazy)\s*=\s*)(['"])([^'"\s>][^'"\s>]*)\2/gi,
    (_, eq, q, url) => `${eq}${q}${resolveAndProxy(url, base)}${q}`
  );
  html = html.replace(
    /(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi,
    (_, eq, q, srcset) => {
      const rw = srcset
        .split(",")
        .map((p) => {
          const parts = p.trim().split(/\s+/);
          const u = parts[0];
          const rest = parts.slice(1);
          return [resolveAndProxy(u, base), ...rest].join(" ");
        })
        .join(", ");
      return `${eq}${q}${rw}${q}`;
    }
  );
  html = html.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_, o, css, c) => `${o}${rewriteCSS(css, base.href)}${c}`
  );
  const shim = buildShim(base.origin, targetHref);
  const baseTag = `<base href="/proxy/${base.origin}/">`;
  const injection = shim + "\n" + baseTag;
  if (/<head\b/i.test(html))
    return html.replace(/(<head\b[^>]*>)/i, `$1\n${injection}`);
  if (/<html\b/i.test(html))
    return html.replace(
      /(<html\b[^>]*>)/i,
      `$1\n<head>\n${injection}\n</head>`
    );
  return injection + "\n" + html;
}

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-encoding",
  "content-length"
]);
const STRIP_RES = new Set([
  "content-security-policy",
  "content-security-policy-report-only",
  "x-frame-options",
  "strict-transport-security",
  "x-content-type-options",
  "permissions-policy",
  "cross-origin-opener-policy",
  "cross-origin-embedder-policy",
  "cross-origin-resource-policy",
  "expect-ct",
  "referrer-policy"
]);

function buildReqHeaders(incoming, targetHost, targetOrigin) {
  const out = {};
  for (const [k, v] of Object.entries(incoming)) {
    const l = k.toLowerCase();
    if (
      HOP_BY_HOP.has(l) ||
      ["host", "x-forwarded-for", "x-forwarded-host", "via", "forwarded"].includes(
        l
      )
    )
      continue;
    if (l === "origin") {
      out.origin = targetOrigin;
      continue;
    }
    if (l === "referer") {
      try {
        const sv = String(v);
        const i = sv.indexOf("/proxy/");
        if (i !== -1) out.referer = sv.slice(i + 7);
      } catch {}
      continue;
    }
    out[k] = v;
  }
  out.host = targetHost;
  out["user-agent"] =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";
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
      out["set-cookie"] = arr.map((c) =>
        c
          .replace(/;\s*domain=[^;]+/gi, "")
          .replace(/;\s*samesite=[^;]+/gi, "; SameSite=Lax")
          .replace(
            /;\s*path=([^;]*)/gi,
            (_, p) =>
              `; Path=/proxy/${targetOrigin}${p === "/" ? "" : p}`
          )
      );
      continue;
    }
    if (l === "location") {
      try {
        const abs = new URL(v, targetOrigin).href;
        const cleaned = cleanProxyLeakage(abs, proxyOrigin);
        out[k] = "/proxy/" + cleaned;
      } catch {
        out[k] = "/proxy/" + v;
      }
      continue;
    }
    out[k] = v;
  }
  out["access-control-allow-origin"] = "*";
  out["access-control-allow-credentials"] = "true";
  out["access-control-allow-methods"] =
    "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD";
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
    stream.on("data", (c) => chunks.push(c));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

async function proxyRequest(req, res, targetHref) {
  const proxyOrigin = `https://${req.headers.host || "localhost"}`;
  targetHref = cleanProxyLeakage(targetHref, proxyOrigin);

  try {
    const reqUrl = new URL(req.url, proxyOrigin);
    let changed = false;
    reqUrl.searchParams.forEach((v, k) => {
      const cleaned = cleanProxyLeakage(v, proxyOrigin);
      if (cleaned !== v) {
        reqUrl.searchParams.set(k, cleaned);
        changed = true;
      }
    });
    if (changed) targetHref = targetHref.split("?")[0] + reqUrl.search;
  } catch {}

  let targetUrl;
  try {
    targetUrl = new URL(targetHref);
  } catch {
    return res.status(400).send("Bad target URL");
  }

  if (targetUrl.protocol !== "http:" && targetUrl.protocol !== "https:")
    return res.status(400).send("Forbidden protocol");

  const proto = targetUrl.protocol === "https:" ? https : http;
  const reqHeaders = buildReqHeaders(
    req.headers,
    targetUrl.host,
    targetUrl.origin
  );

  const bodyChunks = [];
  req.on("data", (c) => bodyChunks.push(c));
  await new Promise((r) => req.on("end", r));
  const body = bodyChunks.length ? Buffer.concat(bodyChunks) : null;
  if (body) reqHeaders["content-length"] = String(body.length);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "*",
      "access-control-allow-headers": "*"
    });
    return res.end();
  }

  return new Promise((resolve) => {
    const opts = {
      hostname: targetUrl.hostname,
      port:
        targetUrl.port || (targetUrl.protocol === "https:" ? 443 : 80),
      path: targetUrl.pathname + targetUrl.search + targetUrl.hash,
      method: req.method,
      headers: reqHeaders,
      timeout: 30000,
      rejectUnauthorized: false
    };

    const preq = proto.request(opts, async (pres) => {
      const status = pres.statusCode;
      const resHeaders = buildResHeaders(
        pres.headers,
        targetUrl.origin,
        proxyOrigin
      );

      if (
        [301, 302, 303, 307, 308].includes(status) &&
        pres.headers.location
      ) {
        res.writeHead(status, resHeaders);
        res.end();
        pres.resume();
        return resolve();
      }

      const ct = (pres.headers["content-type"] || "").toLowerCase();
      const isHTML = ct.includes("text/html");
      const isCSS = ct.includes("text/css");
      const isText =
        isHTML ||
        isCSS ||
        ct.includes("javascript") ||
        ct.includes("json") ||
        ct.includes("xml") ||
        ct.includes("svg");

      if (isText) {
        const buf = await decompress(pres);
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

    preq.on("error", () => {
      if (!res.headersSent) res.status(502).send("Proxy error");
      resolve();
    });
    preq.on("timeout", () => {
      preq.destroy();
      if (!res.headersSent) res.status(504).send("Gateway timeout");
      resolve();
    });
    if (body) preq.write(body);
    preq.end();
  });
}

// ------------------------------
// HTML PAGES
// ------------------------------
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
    .aux-actions{margin-top:16px;display:flex;flex-direction:column;gap:8px}
    .aux-actions a{display:block;text-align:center;padding:8px 10px;border-radius:4px;font-size:14px;text-decoration:none}
    .aux-primary{background:#222a3f;color:#fff;border:1px solid #3a6fd1}
    .aux-primary:hover{background:#1b2235}
    .aux-secondary{background:transparent;color:#9aa0b5;border:1px solid #444}
    .aux-secondary:hover{background:#111522}
    @keyframes spin{to{transform:rotate(360deg)}}
  </style>
</head><body>
<div id="ov">
  <div id="ld"><div class="lt">VexaCloud</div><div class="sp"></div><div class="ls">Loading secure session…</div></div>
  <div id="bx"><div class="co">
    <h1>VexaCloud Login</h1>
    <div class="tabs">
      <div class="tab" data-tab="su">Create Account</div>
      <div class="tab active" data-tab="li">Sign In</div>
    </div>
    <div id="su" class="tc">
      <label>Username</label><input type="text" id="su-u" autocomplete="username">
      <label>Password</label><input type="password" id="su-p" autocomplete="new-password">
      <button id="su-b">Create Account</button><div id="su-m" class="msg"></div>
    </div>
    <div id="li" class="tc active">
      <label>Username</label><input type="text" id="li-u" autocomplete="username">
      <label>Password</label><input type="password" id="li-p" autocomplete="current-password">
      <button id="li-b">Sign In</button><div id="li-m" class="msg"></div>
      <div class="aux-actions">
        <a class="aux-primary" href="/auth/change-device">Request Device Change</a>
        <a class="aux-secondary" href="/auth/change-password">Change Password</a>
      </div>
    </div>
  </div></div>
</div>
<script>
  document.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){
    document.querySelectorAll('.tab,.tc').forEach(function(e){e.classList.remove('active');});
    t.classList.add('active');document.getElementById(t.dataset.tab).classList.add('active');
  });});
  async function post(url,body,m){
    m.textContent='';m.className='msg';
    try{
      var r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      var d=await r.json();
      if(!r.ok){m.textContent=d.error||'Request failed.';m.className='msg err';return null;}
      return d;
    }catch(e){
      m.textContent='Network error. Please try again.';m.className='msg err';return null;
    }
  }
  document.getElementById('su-b').onclick=async function(){
    var m=document.getElementById('su-m');
    var u=document.getElementById('su-u').value.trim();
    var p=document.getElementById('su-p').value;
    if(!u||!p){m.textContent='Please enter a username and password.';m.className='msg err';return;}
    var d=await post('/__auth/signup',{username:u,password:p},m);
    if(d){m.textContent=d.message||'Account created.';m.className='msg ok';}
  };
  document.getElementById('li-b').onclick=async function(){
    var m=document.getElementById('li-m');
    var u=document.getElementById('li-u').value.trim();
    var p=document.getElementById('li-p').value;
    if(!u||!p){m.textContent='Please enter a username and password.';m.className='msg err';return;}
    var d=await post('/__auth/login',{username:u,password:p},m);
    if(d){
      m.textContent='Signing you in…';m.className='msg ok';
      if(d.redirect){window.location = d.redirect;}
      else{setTimeout(function(){location.reload();},500);}
    }
  };
  window.addEventListener('load',function(){
    document.getElementById('ld').style.display='none';
    document.getElementById('bx').style.display='block';
  });
<\/script></body></html>`;
}

function changeDevicePage() {
  return `<!DOCTYPE html>
<html><head>
  <title>VexaCloud | Request Device Change</title>
  <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>
    body{margin:0;font-family:Arial,sans-serif;background:#0b1020;color:#f5f5f5;display:flex;justify-content:center;align-items:center;min-height:100vh}
    .card{background:#151a2b;padding:24px;border-radius:8px;width:100%;max-width:420px;box-shadow:0 0 20px rgba(0,0,0,.4)}
    h1{font-size:20px;margin-bottom:8px}
    p{font-size:14px;color:#9aa0b5;margin-bottom:16px}
    label{display:block;margin:10px 0 4px;font-size:14px}
    input{width:100%;padding:8px;border-radius:4px;border:1px solid #333;background:#0f1422;color:#f5f5f5;font-size:14px}
    button{margin-top:16px;width:100%;padding:10px;border:none;border-radius:4px;background:#4f8cff;color:#fff;font-size:15px;cursor:pointer}
    button:hover{background:#3a6fd1}
    .msg{margin-top:10px;font-size:14px;min-height:18px}
    .err{color:#ff6b6b}.ok{color:#4cd964}
    a.back{display:inline-block;margin-top:12px;font-size:13px;color:#9aa0b5;text-decoration:none}
    a.back:hover{color:#fff}
  </style>
</head><body>
  <div class="card">
    <h1>Request Device Change</h1>
    <p>This will submit your current device (your userID) for approval.</p>
    <label>Username</label>
    <input type="text" id="cd-u" autocomplete="username">
    <button id="cd-b">Submit Device Change Request</button>
    <div id="cd-m" class="msg"></div>
    <a class="back" href="/">← Back to login</a>
  </div>
<script>
  async function post(url,body,m){
    m.textContent='';m.className='msg';
    try{
      var r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      var d=await r.json();
      if(!r.ok){m.textContent=d.error||'Request failed.';m.className='msg err';return null;}
      return d;
    }catch(e){
      m.textContent='Network error. Please try again.';m.className='msg err';return null;
    }
  }
  document.getElementById('cd-b').onclick=async function(){
    var m=document.getElementById('cd-m');
    var u=document.getElementById('cd-u').value.trim();
    if(!u){m.textContent='Please enter your username.';m.className='msg err';return;}
    var d=await post('/__auth/change-device',{username:u},m);
    if(d){m.textContent=d.message||'Your request has been submitted.';m.className='msg ok';}
  };
<\/script>
</body></html>`;
}

function changePasswordPage() {
  return `<!DOCTYPE html>
<html><head>
  <title>VexaCloud | Change Password</title>
  <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>
    body{margin:0;font-family:Arial,sans-serif;background:#0b1020;color:#f5f5f5;display:flex;justify-content:center;align-items:center;min-height:100vh}
    .card{background:#151a2b;padding:24px;border-radius:8px;width:100%;max-width:420px;box-shadow:0 0 20px rgba(0,0,0,.4)}
    h1{font-size:20px;margin-bottom:8px}
    p{font-size:14px;color:#9aa0b5;margin-bottom:16px}
    label{display:block;margin:10px 0 4px;font-size:14px}
    input{width:100%;padding:8px;border-radius:4px;border:1px solid #333;background:#0f1422;color:#f5f5f5;font-size:14px}
    button{margin-top:16px;width:100%;padding:10px;border:none;border-radius:4px;background:#4f8cff;color:#fff;font-size:15px;cursor:pointer}
    button:hover{background:#3a6fd1}
    .msg{margin-top:10px;font-size:14px;min-height:18px}
    .err{color:#ff6b6b}.ok{color:#4cd964}
    a.back{display:inline-block;margin-top:12px;font-size:13px;color:#9aa0b5;text-decoration:none}
    a.back:hover{color:#fff}
  </style>
</head><body>
  <div class="card">
    <h1>Change Password</h1>
    <p>Enter your username, current password, and new password to update your account.</p>
    <label>Username</label>
    <input type="text" id="cp-u" autocomplete="username">
    <label>Current Password</label>
    <input type="password" id="cp-c" autocomplete="current-password">
    <label>New Password</label>
    <input type="password" id="cp-n" autocomplete="new-password">
    <button id="cp-b">Update Password</button>
    <div id="cp-m" class="msg"></div>
    <a class="back" href="/">← Back to login</a>
  </div>
<script>
  async function post(url,body,m){
    m.textContent='';m.className='msg';
    try{
      var r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      var d=await r.json();
      if(!r.ok){m.textContent=d.error||'Request failed.';m.className='msg err';return null;}
      return d;
    }catch(e){
      m.textContent='Network error. Please try again.';m.className='msg err';return null;
    }
  }
  document.getElementById('cp-b').onclick=async function(){
    var m=document.getElementById('cp-m');
    var u=document.getElementById('cp-u').value.trim();
    var c=document.getElementById('cp-c').value;
    var n=document.getElementById('cp-n').value;
    if(!u||!c||!n){m.textContent='Please fill in all fields.';m.className='msg err';return;}
    var d=await post('/__auth/change-password',{username:u,currentPassword:c,newPassword:n},m);
    if(d){m.textContent=d.message||'Your password has been updated.';m.className='msg ok';}
  };
<\/script>
</body></html>`;
}

// ------------------------------
// AUTH ROUTES (NO CUSTOM TRIGGERS)
// ------------------------------

// SIGNUP — Auth creates user; DB trigger inserts row into private.profiles_sensitive;
// we PATCH that row with username, role, allowed_user_ids.
app.post("/__auth/signup", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password)
      return res.status(400).json({ error: "Missing username or password." });

    const email = `${username}@vexacloud.dev`;
    const deviceId = String(assignUserID(req, res));

    // 1. Create auth user
    const { status: sStatus, data: sData } = await sb(
      `${SUPABASE_URL}/auth/v1/signup`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ email, password })
      }
    );

    if (sStatus !== 200) {
      const msg =
        sData?.msg ||
        sData?.error_description ||
        sData?.message ||
        sData?.error ||
        "Signup failed.";
      return res.status(400).json({ error: msg });
    }

    const userId = sData.user.id;

    // 2. Insert into public.profiles (basic public info)
    await sb(`${SUPABASE_URL}/rest/v1/profiles`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        Prefer: "return=representation"
      },
      body: JSON.stringify({
        id: userId,
        username
      })
    });

    // 3. PATCH private.profiles_sensitive row created by trigger
    await sb(
      `${SUPABASE_URL}/rest/v1/private_profiles_sensitive?id=eq.${userId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          username,
          role: "user",
          allowed_user_ids: [deviceId]
        })
      }
    );

    return res.json({
      ok: true,
      message: "Account created. An admin must approve your account."
    });
  } catch (err) {
    console.error("SIGNUP ERROR:", err);
    return res.status(500).json({ error: "Unexpected signup error." });
  }
});

// LOGIN — check role + allowed_user_ids (null = allow all devices)
app.post("/__auth/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password)
      return res.status(400).json({ error: "Username and password required." });

    const email = `${username}@vexacloud.dev`;
    const deviceId = String(assignUserID(req, res));

    // 1. Login via Supabase Auth
    const { status: lStatus, data: lData } = await sb(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ email, password })
      }
    );

    if (lStatus !== 200) {
      const msg =
        lData?.msg ||
        lData?.error_description ||
        lData?.message ||
        lData?.error ||
        "Incorrect username or password.";
      return res.status(401).json({ error: msg });
    }

    const userId = lData.user.id;
    const accessToken = lData.access_token;

    // 2. Fetch role + allowed_user_ids from private table
    const { role, allowed_user_ids } = await fetchRoleAndAllowed(userId);

    // Only admin/superadmin allowed
    if (role !== "admin" && role !== "superadmin") {
      return res.status(403).json({ error: "Your account is not approved yet." });
    }

    // 3. Device approval
    let deviceAllowed = true;

    // If allowed_user_ids is null → allow all devices
    if (allowed_user_ids !== null) {
      if (Array.isArray(allowed_user_ids)) {
        deviceAllowed = allowed_user_ids.map(String).includes(deviceId);
      } else {
        deviceAllowed = false;
      }
    }

    if (!deviceAllowed) {
      return res.status(403).json({
        error: "This device is not approved. Please request a device change."
      });
    }

    // 4. Create session
    const token = crypto.randomUUID();
    sessions.set(token, {
      userUUID: userId,
      accessToken,
      role,
      lastActive: Date.now()
    });

    res.cookie("session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/"
    });

    if (role === "superadmin") {
      return res.json({ ok: true, redirect: "/admin/" });
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return res.status(500).json({ error: "Unexpected login error." });
  }
});

// CHANGE DEVICE — update allowed_user_ids in private table
app.post("/__auth/change-device", async (req, res) => {
  try {
    const { username } = req.body || {};
    if (!username)
      return res.status(400).json({ error: "Username required." });

    const deviceId = String(assignUserID(req, res));

    // 1. Lookup userId from public.profiles by username
    const { status: pStatus, data: pData } = await sb(
      `${SUPABASE_URL}/rest/v1/profiles?username=eq.${encodeURIComponent(
        username
      )}&select=id&limit=1`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        }
      }
    );

    if (pStatus !== 200 || !Array.isArray(pData) || !pData[0])
      return res.status(404).json({ error: "User not found." });

    const userId = pData[0].id;

    // 2. Fetch existing role + allowed_user_ids from private
    const { role, allowed_user_ids } = await fetchRoleAndAllowed(userId);

    if (role !== "admin" && role !== "superadmin") {
      return res.status(403).json({
        error: "Your account is not approved yet."
      });
    }

    let newAllowed;
    if (allowed_user_ids === null) {
      // null → previously “all devices”; now explicitly add this one
      newAllowed = [deviceId];
    } else if (Array.isArray(allowed_user_ids)) {
      const set = new Set(allowed_user_ids.map(String));
      set.add(deviceId);
      newAllowed = Array.from(set);
    } else {
      newAllowed = [deviceId];
    }

    // 3. Update private table
    const { status: uStatus } = await sb(
      `${SUPABASE_URL}/rest/v1/private_profiles_sensitive?id=eq.${userId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          Prefer: "return=minimal"
        },
        body: JSON.stringify({ allowed_user_ids: newAllowed })
      }
    );

    if (uStatus < 200 || uStatus >= 300)
      return res.status(400).json({
        error: "Could not update allowed devices. Please try again later."
      });

    return res.json({
      ok: true,
      message: "Your device has been added to the allowed list."
    });
  } catch (err) {
    console.error("DEVICE REQUEST ERROR:", err);
    return res.status(500).json({
      error: "Unexpected error while requesting device change."
    });
  }
});

// CHANGE PASSWORD
app.post("/__auth/change-password", async (req, res) => {
  try {
    const { username, currentPassword, newPassword } = req.body || {};
    if (!username || !currentPassword || !newPassword)
      return res.status(400).json({
        error: "Username, current password, and new password are required."
      });

    const email = `${username}@vexacloud.dev`;

    const { status: lStatus, data: lData } = await sb(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ email, password: currentPassword })
      }
    );

    if (lStatus !== 200) {
      const msg =
        lData?.msg ||
        lData?.error_description ||
        lData?.message ||
        lData?.error ||
        "Incorrect username or password.";
      return res.status(401).json({ error: msg });
    }

    const accessToken = lData.access_token;

    const { status: uStatus, data: uData } = await sb(
      `${SUPABASE_URL}/auth/v1/user`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({ password: newPassword })
      }
    );

    if (uStatus !== 200) {
      const msg =
        uData?.msg ||
        uData?.error_description ||
        uData?.message ||
        uData?.error ||
        "Password update failed.";
      return res.status(400).json({ error: msg });
    }

    return res.json({
      ok: true,
      message: "Password updated successfully."
    });
  } catch (err) {
    console.error("PASSWORD ERROR:", err);
    return res.status(500).json({ error: "Unexpected password error." });
  }
});

// ------------------------------
// SW + AUTH PAGES
// ------------------------------
app.get("/proxy-sw.js", (req, res) => {
  const session = getSession(req, res);
  if (!session) return res.status(401).send(loginPage());
  res.set("Content-Type", "application/javascript; charset=UTF-8");
  res.set("Service-Worker-Allowed", "/");
  res.set("Cache-Control", "no-store");
  res.send(SERVICE_WORKER_JS);
});

app.get("/auth/change-device", (req, res) => {
  res.set("Content-Type", "text/html; charset=UTF-8");
  res.send(changeDevicePage());
});

app.get("/auth/change-password", (req, res) => {
  res.set("Content-Type", "text/html; charset=UTF-8");
  res.send(changePasswordPage());
});

app.get("/banned/:uid.html", async (req, res) => {
  const c = await checkBan(req.params.uid);
  if (!c) return res.status(404).send("Not found");
  res.send(c);
});

// ------------------------------
// ADMIN GUARD (role from private)
// ------------------------------
app.use("/admin", async (req, res, next) => {
  const session = getSession(req, res);
  if (!session) return res.status(401).send(loginPage());

  const userId = session.userUUID;
  const { role } = await fetchRoleAndAllowed(userId);

  if (role !== "superadmin") {
    return res.status(403).send(forbiddenPage());
  }

  next();
});

// ------------------------------
// PROXY ROUTE (requires login)
// ------------------------------
app.use("/proxy/*", async (req, res) => {
  const session = getSession(req, res);
  if (!session) return res.status(401).send(loginPage());

  let raw = decodeURIComponent(req.originalUrl.slice("/proxy/".length));
  if (!raw.startsWith("http://") && !raw.startsWith("https://"))
    raw = "https://" + raw.replace(/^\/+/, "");

  await proxyRequest(req, res, raw);
});

// ------------------------------
// STATIC / WORKSPACE ROUTER
// ------------------------------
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
      try {
        content = await fs.readFile(ui, "utf-8");
      } catch {
        content = await fs.readFile(
          path.join(STATIC_ROOT, "index.html"),
          "utf-8"
        );
      }
      res.set("Content-Type", "text/html; charset=UTF-8");
      res.send(content);
    } catch {
      return res.status(404).send("Not found");
    }
  }
});

// ------------------------------
app.listen(PORT, () =>
  console.log(`VexaCloud server running on http://localhost:${PORT}`)
);
