/**
 * VexaCloud Server — Bulletproof Proxy Edition
 *
 * Anti-detection strategy (layered):
 *  1. Server-side: rewrite ALL HTML/CSS/JS text before sending to browser
 *  2. Injected shim: override window.location, document.URL, fetch, XHR,
 *     WebSocket, navigator, document.domain, history — all at page load
 *     before any page script runs
 *  3. Service worker: intercept every request the browser makes (including
 *     dynamic fetch/XHR from page JS) and route through /proxy/
 *  4. Strip all CSP / X-Frame-Options / HSTS / CORP / COEP headers
 *  5. Rewrite Set-Cookie so cookies work under the proxy origin
 */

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
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

// =============================================================================
// SESSION STORE
// =============================================================================
const sessions = new Map();
const SESSION_TIMEOUT_MS = 10 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [token, s] of sessions)
    if (now - s.lastActive > SESSION_TIMEOUT_MS) sessions.delete(token);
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

// =============================================================================
// MIME
// =============================================================================
const MIME = {
  html: "text/html; charset=UTF-8",
  js: "application/javascript; charset=UTF-8",
  mjs: "application/javascript; charset=UTF-8",
  css: "text/css; charset=UTF-8",
  json: "application/json",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
  ico: "image/x-icon", woff: "font/woff", woff2: "font/woff2",
  ttf: "font/ttf", otf: "font/otf",
  mp4: "video/mp4", webm: "video/webm",
  pdf: "application/pdf", txt: "text/plain; charset=UTF-8",
  xml: "application/xml",
};
const getMime = (p) =>
  MIME[path.extname(p).toLowerCase().slice(1)] || "application/octet-stream";

// =============================================================================
// SECURITY
// =============================================================================
const FORBIDDEN = [
  "server.js", ".env", "package.json", "package-lock.json", "yarn.lock",
  "tsconfig.json", "readme.md", "dockerfile", ".dockerignore", "storage",
  ".git", "node_modules", ".npmrc", ".yarnrc",
];

function isForbidden(assetPath) {
  const resolved = path.resolve(assetPath);
  // Block path traversal
  if (!resolved.startsWith(STATIC_ROOT + path.sep) && resolved !== STATIC_ROOT)
    return true;
  const lower = resolved.toLowerCase();
  return FORBIDDEN.some((f) => {
    const lf = f.toLowerCase();
    return lower.endsWith(path.sep + lf) ||
      lower.includes(path.sep + lf + path.sep);
  });
}

// =============================================================================
// USER / BAN
// =============================================================================
function assignUserID(req, res) {
  let uid = req.cookies.userID;
  if (!uid) {
    uid = String(100000 + Math.floor(Math.random() * 900000));
    res.cookie("userID", uid, { maxAge: 31536000, path: "/", sameSite: "lax" });
  }
  return uid;
}

async function checkBan(uid) {
  try {
    return await fs.readFile(
      path.join(STATIC_ROOT, `banned/${uid}.html`), "utf-8"
    );
  } catch { return null; }
}

// =============================================================================
// SERVICE WORKER
// Registered on every proxied page. Intercepts ALL fetch events in the browser
// and routes external requests through /proxy/ — catches dynamic JS fetch/XHR,
// CSS @import, fonts, everything the server-side rewriter might miss.
// =============================================================================
const SERVICE_WORKER_JS = `
/* VexaCloud Proxy Service Worker */
const PROXY_PREFIX = '/proxy/';
const MY_ORIGIN = self.location.origin;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Don't intercept our own auth/api/sw routes
  if (url.includes('/__auth') || url.includes('/__api') ||
      url.includes('/banned/') || url.includes('/proxy-sw.js')) return;

  // Already going through the proxy
  if (url.startsWith(MY_ORIGIN + '/proxy/')) return;

  // External request — route through proxy
  if (!url.startsWith(MY_ORIGIN)) {
    const proxied = PROXY_PREFIX + url;
    const newReq = new Request(proxied, {
      method: event.request.method,
      headers: event.request.headers,
      body: ['GET','HEAD'].includes(event.request.method) ? undefined : event.request.body,
      redirect: 'follow',
      credentials: 'include',
      mode: 'cors',
    });
    event.respondWith(fetch(newReq).catch(() => new Response('Proxy SW error', { status: 502 })));
  }
});
`;

// =============================================================================
// ANTI-DETECT SHIM
// Injected as the very first <script> in <head> — before any page script runs.
// Spoofs: location, document.URL/baseURI/domain/referrer, navigator.webdriver,
//         fetch, XMLHttpRequest, WebSocket, window.open, history, createElement
// =============================================================================
function buildAntiDetectShim(targetOrigin, targetHref) {
  const targetHost     = new URL(targetOrigin).host;
  const targetHostname = new URL(targetOrigin).hostname;

  return `<script id="__vcproxy_shim__">
(function(){
  'use strict';
  const _TO = ${JSON.stringify(targetOrigin)};
  const _TH = ${JSON.stringify(targetHref)};
  const _HOST = ${JSON.stringify(targetHost)};
  const _HOSTNAME = ${JSON.stringify(targetHostname)};
  const PFX = '/proxy/';

  // ── Register service worker ───────────────────────────────────────────────
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/proxy-sw.js', { scope: '/' }).catch(()=>{});
  }

  // ── URL helpers ───────────────────────────────────────────────────────────
  function toProxy(url) {
    if (!url) return url;
    const s = '' + url;
    if (s.startsWith(PFX) || s.startsWith('data:') || s.startsWith('blob:') ||
        s.startsWith('javascript:') || s.startsWith('#')) return s;
    if (s.startsWith('http://') || s.startsWith('https://')) return PFX + s;
    if (s.startsWith('//')) return PFX + 'https:' + s;
    if (s.startsWith('/')) return PFX + _TO + s;
    try { return PFX + new URL(s, _TH).href; } catch { return s; }
  }

  function stripProxy(url) {
    if (!url) return url;
    const s = '' + url;
    return s.startsWith(PFX) ? s.slice(PFX.length) : s;
  }

  // ── Spoof window.location ─────────────────────────────────────────────────
  const _realLoc = window.location;
  const _fakeURL = new URL(_TH);
  const _fakeLoc = {
    get href()     { return _TH; },
    get origin()   { return _TO; },
    get host()     { return _fakeURL.host; },
    get hostname() { return _fakeURL.hostname; },
    get port()     { return _fakeURL.port; },
    get pathname() { return _fakeURL.pathname; },
    get search()   { return _fakeURL.search; },
    get hash()     { return _fakeURL.hash; },
    get protocol() { return _fakeURL.protocol; },
    assign(u)      { _realLoc.assign(toProxy(u)); },
    replace(u)     { _realLoc.replace(toProxy(u)); },
    reload()       { _realLoc.reload(); },
    toString()     { return _TH; },
  };
  try {
    Object.defineProperty(window, 'location', { get: () => _fakeLoc, configurable: false });
  } catch(e) {}

  // ── Spoof document ────────────────────────────────────────────────────────
  try {
    Object.defineProperty(document, 'URL',      { get: () => _TH,       configurable: true });
    Object.defineProperty(document, 'baseURI',  { get: () => _TH,       configurable: true });
    Object.defineProperty(document, 'domain',   { get: () => _HOSTNAME, set: ()=>{}, configurable: true });
    Object.defineProperty(document, 'referrer', { get: () => '',        configurable: true });
  } catch(e) {}

  // ── Kill webdriver flags ──────────────────────────────────────────────────
  ['webdriver','__webdriver_script_fn','__driver_evaluate','_selenium',
   'callSelenium','_WEBDRIVER_ELEM_CACHE','__fxdriver_evaluate'].forEach(k => {
    try { Object.defineProperty(navigator, k, { get: ()=>undefined, configurable: true }); } catch {}
  });

  // ── Intercept fetch ───────────────────────────────────────────────────────
  const _origFetch = window.fetch.bind(window);
  window.fetch = function(input, init) {
    let url = (input instanceof Request) ? input.url : '' + input;
    if ((url.startsWith('http://') || url.startsWith('https://')) &&
        !url.startsWith(window.location.origin)) {
      url = toProxy(url);
      input = (input instanceof Request) ? new Request(url, input) : url;
    }
    return _origFetch(input, init);
  };

  // ── Intercept XMLHttpRequest ──────────────────────────────────────────────
  const _xhrOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    if (typeof url === 'string' &&
        (url.startsWith('http://') || url.startsWith('https://')) &&
        !url.startsWith(window.location.origin)) {
      url = toProxy(url);
    }
    return _xhrOpen.call(this, method, url, ...rest);
  };

  // ── Intercept WebSocket ───────────────────────────────────────────────────
  const _origWS = window.WebSocket;
  window.WebSocket = function(url, protocols) {
    // At minimum normalize ws→wss to avoid mixed content
    const u = ('' + url).replace(/^ws:\/\//, 'wss://');
    return protocols ? new _origWS(u, protocols) : new _origWS(u);
  };
  try { Object.setPrototypeOf(window.WebSocket, _origWS); } catch {}

  // ── Intercept window.open ─────────────────────────────────────────────────
  const _origOpen = window.open.bind(window);
  window.open = function(url, ...rest) {
    return _origOpen(url ? toProxy(url) : url, ...rest);
  };

  // ── Intercept history ─────────────────────────────────────────────────────
  const _push    = history.pushState.bind(history);
  const _replace = history.replaceState.bind(history);
  history.pushState    = (s,t,u) => _push(s, t, u ? toProxy(u) : u);
  history.replaceState = (s,t,u) => _replace(s, t, u ? toProxy(u) : u);

  // ── Intercept createElement (dynamic src/href sets) ───────────────────────
  const _origCreate = document.createElement.bind(document);
  document.createElement = function(tag, ...args) {
    const el = _origCreate(tag, ...args);
    const t = ('' + tag).toLowerCase();
    const srcTags = ['script','img','iframe','audio','video','source','track','embed'];
    if (srcTags.includes(t)) {
      Object.defineProperty(el, 'src', {
        set(v) { el.setAttribute('src', (typeof v==='string'&&(v.startsWith('http')||v.startsWith('//'))) ? toProxy(v) : v); },
        get()  { return stripProxy(el.getAttribute('src') || ''); },
        configurable: true,
      });
    }
    if (t === 'link') {
      Object.defineProperty(el, 'href', {
        set(v) { el.setAttribute('href', (typeof v==='string'&&(v.startsWith('http')||v.startsWith('//'))) ? toProxy(v) : v); },
        get()  { return stripProxy(el.getAttribute('href') || ''); },
        configurable: true,
      });
    }
    return el;
  };

  // ── MutationObserver — catch late src/href mutations ─────────────────────
  function patchAttr(el, attr) {
    const v = el.getAttribute(attr);
    if (v && (v.startsWith('http://') || v.startsWith('https://') || v.startsWith('//')) && !v.startsWith(PFX)) {
      el.setAttribute(attr, toProxy(v));
    }
  }
  const _mo = new MutationObserver(mutations => {
    for (const m of mutations) {
      if (m.type === 'attributes') {
        patchAttr(m.target, m.attributeName);
      } else if (m.type === 'childList') {
        m.addedNodes.forEach(n => {
          if (n.nodeType !== 1) return;
          ['src','href','action','data','poster'].forEach(a => { if (n.hasAttribute && n.hasAttribute(a)) patchAttr(n, a); });
          n.querySelectorAll && ['src','href','action','data','poster'].forEach(a => {
            n.querySelectorAll('[' + a + ']').forEach(el => patchAttr(el, a));
          });
        });
      }
    }
  });
  function startObserver() {
    _mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['src','href','action','data','poster'],
      subtree: true,
      childList: true,
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObserver);
  else startObserver();

})();
</script>`;
}

// =============================================================================
// URL REWRITERS
// =============================================================================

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
  // url(...)
  css = css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,
    (_, q, u) => `url(${q}${resolveAndProxy(u.trim(), base)}${q})`);
  // @import "..." / @import '...'
  css = css.replace(/@import\s+(['"])([^'"]+)\1/gi,
    (_, q, u) => `@import ${q}${resolveAndProxy(u, base)}${q}`);
  return css;
}

// Attributes that carry URLs
const URL_ATTRS = "src|href|action|data|poster|formaction";
const ATTR_TAG_RE = new RegExp(
  `(<(?:a|link|script|img|iframe|audio|video|source|track|embed|object|form|button|input|area|base|use)\\b[^>]*?\\s)((?:${URL_ATTRS})\\s*=\\s*)(['"]?)([^'"\\s>]+)\\3`,
  "gi"
);

function rewriteHTMLAttrs(html, base) {
  // Standard URL attributes
  html = html.replace(ATTR_TAG_RE, (match, pre, attrEq, quote, url) => {
    const attr = attrEq.trim().toLowerCase().replace(/\s*=\s*$/, "");
    if (attr === "srcset") {
      const rw = url.split(",").map(p => {
        const [u, ...r] = p.trim().split(/\s+/);
        return [resolveAndProxy(u, base), ...r].join(" ");
      }).join(", ");
      return `${pre}${attrEq}${quote}${rw}${quote}`;
    }
    return `${pre}${attrEq}${quote}${resolveAndProxy(url, base)}${quote}`;
  });

  // Standalone srcset= (e.g. on <img> not caught above)
  html = html.replace(/(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi, (_, eq, q, srcset) => {
    const rw = srcset.split(",").map(p => {
      const [u, ...r] = p.trim().split(/\s+/);
      return [resolveAndProxy(u, base), ...r].join(" ");
    }).join(", ");
    return `${eq}${q}${rw}${q}`;
  });

  return html;
}

function rewriteInlineJS(js, base) {
  // Rewrite string literals that are absolute URLs
  return js.replace(/(['"`])(https?:\/\/[^'"`\s\r\n]{4,})\1/g, (match, q, url) => {
    try { return `${q}/proxy/${new URL(url, base).href}${q}`; }
    catch { return match; }
  });
}

function rewriteHTML(html, targetHref) {
  const base = new URL(targetHref);

  // Remove CSP / XFO meta tags
  html = html.replace(
    /<meta\b[^>]*?http-equiv\s*=\s*['"]?(?:content-security-policy|x-frame-options|x-content-type-options|referrer-policy)['"]?[^>]*?\/?>/gi,
    ""
  );

  // Remove existing <base> tags
  html = html.replace(/<base\b[^>]*?\/?>/gi, "");

  // Rewrite all URL attributes
  html = rewriteHTMLAttrs(html, base);

  // <meta http-equiv="refresh"> content URL
  html = html.replace(
    /(<meta\b[^>]*?http-equiv\s*=\s*['"]?refresh['"]?[^>]*?content\s*=\s*['"]?)([^'"]+)(['"])/gi,
    (_, pre, content, post) => {
      const rw = content.replace(/(url\s*=\s*)([^\s'"]+)/i,
        (m, eq, u) => `${eq}${resolveAndProxy(u, base)}`);
      return `${pre}${rw}${post}`;
    }
  );

  // Rewrite <style> blocks
  html = html.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_, o, css, c) => `${o}${rewriteCSS(css, base)}${c}`
  );

  // Rewrite inline style= attributes
  html = html.replace(
    /(\sstyle\s*=\s*)(['"])([\s\S]*?)\2/gi,
    (_, eq, q, css) => `${eq}${q}${rewriteCSS(css, base)}${q}`
  );

  // Rewrite inline <script> blocks (best-effort for string literal URLs)
  html = html.replace(
    /(<script\b(?![^>]*\bsrc\b)[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (_, o, js, c) => `${o}${rewriteInlineJS(js, base)}${c}`
  );

  // Inject our proxy <base> so the browser resolves any missed relative URLs correctly
  html = html.replace(
    /(<head\b[^>]*>)/i,
    `$1\n<base href="/proxy/${base.origin}/">`
  );

  // Inject anti-detect shim as very first thing in <head> (before page scripts)
  html = html.replace(
    /(<head\b[^>]*>)/i,
    `$1\n${buildAntiDetectShim(base.origin, targetHref)}`
  );

  return html;
}

// =============================================================================
// DECOMPRESSION
// =============================================================================
function decompress(proxyRes) {
  return new Promise((resolve, reject) => {
    const enc = (proxyRes.headers["content-encoding"] || "").toLowerCase();
    const chunks = [];
    let stream;
    if (enc === "gzip")         stream = proxyRes.pipe(zlib.createGunzip());
    else if (enc === "deflate") stream = proxyRes.pipe(zlib.createInflate());
    else if (enc === "br")      stream = proxyRes.pipe(zlib.createBrotliDecompress());
    else                        stream = proxyRes;
    stream.on("data", c => chunks.push(c));
    stream.on("end",  () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

// =============================================================================
// HEADER CLEANUP
// =============================================================================
const HOP_BY_HOP = new Set([
  "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
  "te", "trailers", "transfer-encoding", "upgrade",
  "content-encoding", // we decompress
  "content-length",   // recalculated
]);

const STRIP_RESPONSE_HEADERS = new Set([
  "content-security-policy", "content-security-policy-report-only",
  "x-frame-options", "strict-transport-security", "x-content-type-options",
  "permissions-policy", "cross-origin-opener-policy",
  "cross-origin-embedder-policy", "cross-origin-resource-policy",
  "expect-ct", "referrer-policy",
]);

function buildRequestHeaders(reqHeaders, targetHost) {
  const out = {};
  for (const [k, v] of Object.entries(reqHeaders)) {
    const l = k.toLowerCase();
    if (HOP_BY_HOP.has(l) || l === "host") continue;
    if (l === "origin")  { out["origin"]  = `https://${targetHost}`; continue; }
    if (l === "referer") {
      try { out["referer"] = new URL(v).href; } catch {}
      continue;
    }
    out[k] = v;
  }
  out["host"] = targetHost;
  out["user-agent"] =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
  out["accept-encoding"] = "gzip, deflate, br";
  return out;
}

function buildResponseHeaders(headers, targetOrigin) {
  const out = {};
  for (const [k, v] of Object.entries(headers)) {
    const l = k.toLowerCase();
    if (HOP_BY_HOP.has(l) || STRIP_RESPONSE_HEADERS.has(l)) continue;

    if (l === "set-cookie") {
      const cookies = Array.isArray(v) ? v : [v];
      out["set-cookie"] = cookies.map(c =>
        c.replace(/;\s*domain=[^;]+/gi, "")
         .replace(/;\s*samesite=[^;]+/gi, "; SameSite=Lax")
         .replace(/;\s*path=([^;]*)/gi, (_, p) => `; Path=/proxy/${targetOrigin}${p}`)
      );
      continue;
    }

    out[k] = v;
  }
  out["access-control-allow-origin"] = "*";
  out["access-control-allow-credentials"] = "true";
  return out;
}

// =============================================================================
// CORE PROXY HANDLER
// =============================================================================
async function proxyRequest(req, res, targetHref) {
  let targetUrl;
  try { targetUrl = new URL(targetHref); }
  catch { return res.status(400).send("Invalid proxy target URL"); }

  const isHTTPS  = targetUrl.protocol === "https:";
  const protocol = isHTTPS ? https : http;
  const reqHeaders = buildRequestHeaders(req.headers, targetUrl.host);

  // Buffer request body (for POST/PUT/PATCH etc.)
  const bodyChunks = [];
  req.on("data", c => bodyChunks.push(c));
  await new Promise(r => req.on("end", r));
  const body = bodyChunks.length ? Buffer.concat(bodyChunks) : null;

  if (body) {
    reqHeaders["content-length"] = String(body.length);
    if (!reqHeaders["content-type"])
      reqHeaders["content-type"] = "application/octet-stream";
  }

  return new Promise(resolve => {
    const options = {
      hostname: targetUrl.hostname,
      port:     targetUrl.port || (isHTTPS ? 443 : 80),
      path:     targetUrl.pathname + targetUrl.search,
      method:   req.method,
      headers:  reqHeaders,
      timeout:  20000,
    };

    const proxyReq = protocol.request(options, async proxyRes => {
      const status = proxyRes.statusCode;
      const resHeaders = buildResponseHeaders(proxyRes.headers, targetUrl.origin);

      // Handle redirects
      if ([301,302,303,307,308].includes(status) && proxyRes.headers["location"]) {
        try {
          resHeaders["location"] = "/proxy/" +
            new URL(proxyRes.headers["location"], targetUrl).href;
        } catch {
          resHeaders["location"] = proxyRes.headers["location"];
        }
        res.writeHead(status, resHeaders);
        res.end();
        proxyRes.resume();
        return resolve();
      }

      const ct     = (proxyRes.headers["content-type"] || "").toLowerCase();
      const isHTML = ct.includes("text/html");
      const isCSS  = ct.includes("text/css");
      const isJS   = ct.includes("javascript") || ct.includes("ecmascript");

      if (isHTML || isCSS || isJS) {
        let buf;
        try { buf = await decompress(proxyRes); }
        catch { res.status(502).send("Proxy decompression error"); return resolve(); }

        let text = buf.toString("utf-8");
        if (isHTML)      text = rewriteHTML(text, targetUrl.href);
        else if (isCSS)  text = rewriteCSS(text, targetUrl);
        else if (isJS)   text = rewriteInlineJS(text, targetUrl);

        const out = Buffer.from(text, "utf-8");
        resHeaders["content-length"] = String(out.length);
        resHeaders["content-type"]   =
          proxyRes.headers["content-type"] || "text/html; charset=UTF-8";
        res.writeHead(status, resHeaders);
        res.end(out);
      } else {
        // Binary / media — stream directly
        res.writeHead(status, resHeaders);
        proxyRes.pipe(res);
        proxyRes.on("end",   resolve);
        proxyRes.on("error", () => resolve());
        return;
      }

      resolve();
    });

    proxyReq.on("timeout", () => {
      proxyReq.destroy();
      if (!res.headersSent) res.status(504).send("Proxy timeout");
      resolve();
    });

    proxyReq.on("error", err => {
      if (!res.headersSent) res.status(502).send(`Proxy error: ${err.message}`);
      resolve();
    });

    if (body) proxyReq.write(body);
    proxyReq.end();
  });
}

// =============================================================================
// AUTH HANDLERS
// =============================================================================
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
  const uid = req.cookies.userID ||
    String(100000 + Math.floor(Math.random() * 900000));

  await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`, Prefer: "return=minimal",
    },
    body: JSON.stringify({ id: user?.id, username, role: "user", allowed_user_ids: [uid] }),
  });

  res.json({ ok: true });
}

async function handleLogin(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password)
    return res.status(400).json({ error: "Username and password required." });

  const email  = `${username}@local.user`;
  const userId = req.cookies.userID;

  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ email, password }),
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

// =============================================================================
// PAGE TEMPLATES
// =============================================================================
function forbiddenPage() {
  return `<!DOCTYPE html><html lang="en"><head>
  <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
  <meta charset="UTF-8"><title>403</title>
  <style>body{font-family:system-ui,sans-serif;background:#f8f9fa;text-align:center;padding:120px 20px}h1{font-size:120px;margin:0;color:#d93025;font-weight:300}p{font-size:24px;margin:16px 0 32px}.btn{display:inline-block;padding:14px 28px;background:#1a73e8;color:#fff;text-decoration:none;border-radius:8px;font-size:16px}</style>
</head><body>
  <h1>403</h1><p><strong>Access Denied</strong></p><p>You don't have permission to view this page.</p>
  <a href="/" class="btn">Return to Homepage</a>
</body></html>`;
}

function loginPage() {
  return `<!DOCTYPE html>
<html>
<head>
  <title>VexaCloud | Login</title>
  <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <script>
  (function(){
    function setCookie(n,v,d){const e=new Date();e.setTime(e.getTime()+d*864e5);document.cookie=n+"="+v+"; expires="+e.toUTCString()+"; path=/; SameSite=Lax";}
    function getCookie(n){const m=document.cookie.match(new RegExp("(^| )"+n+"=([^;]+)"));return m?m[2]:null;}
    let uid=getCookie("userID");
    if(!uid){uid=String(100000+Math.floor(Math.random()*900000));setCookie("userID",uid,365);}
    const desired="/"+uid+"/";
    fetch("/banned/"+uid+".html",{method:"HEAD",cache:"no-store",redirect:"manual"})
      .then(r=>{if(r.ok&&r.type==="basic"&&!r.redirected)window.location.replace("/banned/"+uid+".html");
        else if(window.location.pathname!==desired)history.replaceState(null,"",desired);})
      .catch(()=>{if(window.location.pathname!==desired)history.replaceState(null,"",desired);});
  })();
  </script>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    #auth-overlay{position:fixed;inset:0;background:#0b1020;z-index:2147483647;display:flex;justify-content:center;align-items:center;font-family:Arial,sans-serif;color:#f5f5f5;overflow:auto}
    #auth-loading{display:flex;flex-direction:column;align-items:center;gap:20px}
    .loading-title{font-size:24px;font-weight:700;color:#4f8cff;letter-spacing:2px;text-transform:uppercase}
    .spinner{width:44px;height:44px;border:4px solid #1e2a45;border-top-color:#4f8cff;border-radius:50%;animation:spin .8s linear infinite}
    .loading-sub{font-size:14px;color:#556;letter-spacing:1px}
    #auth-box{display:none;width:100%}
    .container{background:#151a2b;padding:24px;border-radius:8px;width:100%;max-width:420px;box-shadow:0 0 20px rgba(0,0,0,.4);margin:20px auto}
    h1{text-align:center;margin-bottom:16px;font-size:20px}
    .tabs{display:flex;margin-bottom:16px;border-bottom:1px solid #333}
    .tab{flex:1;text-align:center;padding:8px 0;cursor:pointer;border-bottom:2px solid transparent;color:#aaa;user-select:none}
    .tab.active{border-bottom-color:#4f8cff;color:#fff;font-weight:700}
    .tab-content{display:none}.tab-content.active{display:block}
    label{display:block;margin:10px 0 4px;font-size:14px}
    input{width:100%;padding:8px;border-radius:4px;border:1px solid #333;background:#0f1422;color:#f5f5f5;font-size:14px}
    button{margin-top:16px;width:100%;padding:10px;border:none;border-radius:4px;background:#4f8cff;color:#fff;font-size:15px;cursor:pointer}
    button:hover{background:#3a6fd1}
    .message{margin-top:10px;font-size:14px;min-height:18px}
    .error{color:#ff6b6b}.success{color:#4cd964}
    @keyframes spin{to{transform:rotate(360deg)}}
  </style>
</head>
<body>
<div id="auth-overlay">
  <div id="auth-loading">
    <div class="loading-title">VexaCloud</div>
    <div class="spinner"></div>
    <div class="loading-sub">Loading secure session…</div>
  </div>
  <div id="auth-box">
    <div class="container">
      <h1>VexaCloud | User</h1>
      <div class="tabs">
        <div class="tab" data-tab="signup">Create Account</div>
        <div class="tab active" data-tab="login">Log In</div>
      </div>
      <div id="signup" class="tab-content">
        <label>Username</label><input type="text" id="su-user" autocomplete="username">
        <label>Password</label><input type="password" id="su-pass" autocomplete="new-password">
        <button id="su-btn">Create Account</button>
        <div id="su-msg" class="message"></div>
      </div>
      <div id="login" class="tab-content active">
        <label>Username</label><input type="text" id="li-user" autocomplete="username">
        <label>Password</label><input type="password" id="li-pass" autocomplete="current-password">
        <button id="li-btn">Log In</button>
        <div id="li-msg" class="message"></div>
      </div>
    </div>
  </div>
</div>
<script>
  document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>{
    document.querySelectorAll(".tab,.tab-content").forEach(e=>e.classList.remove("active"));
    t.classList.add("active");document.getElementById(t.dataset.tab).classList.add("active");
  }));
  async function authPost(url,body,msgEl){
    msgEl.textContent="";
    const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const d=await r.json();
    if(!r.ok){msgEl.textContent=d.error||"Failed.";msgEl.className="message error";return false;}
    return d;
  }
  document.getElementById("su-btn").onclick=async()=>{
    const d=await authPost("/__auth/signup",
      {username:document.getElementById("su-user").value.trim(),password:document.getElementById("su-pass").value},
      document.getElementById("su-msg"));
    if(d){const m=document.getElementById("su-msg");m.textContent="Account pending approval.";m.className="message success";}
  };
  document.getElementById("li-btn").onclick=async()=>{
    const msg=document.getElementById("li-msg");
    const d=await authPost("/__auth/login",
      {username:document.getElementById("li-user").value.trim(),password:document.getElementById("li-pass").value},msg);
    if(d){msg.textContent="Welcome – Loading…";msg.className="message success";setTimeout(()=>location.reload(),800);}
  };
  window.addEventListener("load",()=>{
    document.getElementById("auth-loading").style.display="none";
    document.getElementById("auth-box").style.display="block";
  });
</script>
</body></html>`;
}

// =============================================================================
// STATIC FILE REWRITER (locally-served HTML/CSS — only rewrites external URLs)
// =============================================================================
function rewriteStaticHTML(html) {
  html = html.replace(
    /((?:src|href|action|data|poster|formaction)\s*=\s*)(['"])(https?:\/\/[^'"]+)\2/gi,
    (_, a, q, url) => `${a}${q}/proxy/${url}${q}`
  );
  html = html.replace(
    /((?:src|href|action|data|poster|formaction)\s*=\s*)(['"])(\/\/[^'"]+)\2/gi,
    (_, a, q, url) => `${a}${q}/proxy/https:${url}${q}`
  );
  html = html.replace(/(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi, (_, eq, q, srcset) => {
    const rw = srcset.split(",").map(p => {
      const [u, ...r] = p.trim().split(/\s+/);
      if (/^https?:\/\//i.test(u)) return [`/proxy/${u}`, ...r].join(" ");
      if (u.startsWith("//")) return [`/proxy/https:${u}`, ...r].join(" ");
      return p.trim();
    }).join(", ");
    return `${eq}${q}${rw}${q}`;
  });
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

// =============================================================================
// ROUTES
// =============================================================================

// Service worker — must be served at root scope, publicly
app.get("/proxy-sw.js", (req, res) => {
  res.set("Content-Type", "application/javascript; charset=UTF-8");
  res.set("Service-Worker-Allowed", "/");
  res.set("Cache-Control", "no-cache");
  res.send(SERVICE_WORKER_JS);
});

// Auth (public)
app.post("/__auth/signup", handleSignup);
app.post("/__auth/login",  handleLogin);

// Ban pages (public)
app.get("/banned/:uid.html", async (req, res) => {
  const c = await checkBan(req.params.uid);
  if (!c) return res.status(404).send("Not found");
  res.send(c);
});

// Internal API stub
app.use("/__api", (req, res) => res.json({ ok: true }));

// ── PROXY ──────────────────────────────────────────────────────────────────
// /proxy/<full-url>  (any method)
//
// IMPORTANT: Express 5 changed wildcard syntax from * to *splat, AND it
// rewrites req.url to strip the matched prefix — so req.url is useless here.
// req.originalUrl is the only reliable source of the full path + query string.
app.use("/proxy/*splat", async (req, res) => {
  const session = getSession(req, res);
  if (!session) return res.status(401).send(loginPage());

  // req.originalUrl = "/proxy/https://example.com/path?q=1"
  let rawTarget = req.originalUrl.slice("/proxy/".length);

  // Normalize missing protocol
  if (!rawTarget.startsWith("http://") && !rawTarget.startsWith("https://")) {
    rawTarget = "https://" + rawTarget.replace(/^\/+/, "");
  }

  await proxyRequest(req, res, rawTarget);
});

// ── STATIC FILE HANDLER ────────────────────────────────────────────────────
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
    // Serve user's index or global fallback
    try {
      const ui = path.join(STATIC_ROOT, `${userId}/index.html`);
      let content;
      try { await fs.access(ui); content = await fs.readFile(ui, "utf-8"); }
      catch { content = await fs.readFile(path.join(STATIC_ROOT, "index.html"), "utf-8"); }
      content = rewriteStaticHTML(content);
      res.set("Content-Type", "text/html; charset=UTF-8");
      return res.send(content);
    } catch {
      return res.status(404).send("Not found");
    }
  }
});

// =============================================================================
app.listen(PORT, () => console.log(`VexaCloud running on http://localhost:${PORT}`));
