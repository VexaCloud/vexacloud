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
const SERVICE_WORKER_JS = String.raw`
'use strict';
const PFX = '/proxy/';
const MY_ORIGIN = self.location.origin;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

function toProxyUrl(url, referrer) {
  if (!url) return url;
  const s = '' + url;
  if (s.startsWith(PFX) || s.startsWith('data:') || s.startsWith('blob:') || s.startsWith('javascript:') || s.startsWith('#') || s.startsWith('mailto:') || s.startsWith('tel:')) return s;
  if (s.startsWith('http://') || s.startsWith('https://')) return PFX + s;
  if (s.startsWith('//')) return PFX + 'https:' + s;
  // relative URL — resolve against referrer's proxied target
  if (referrer && referrer.startsWith(MY_ORIGIN + PFX)) {
    const base = referrer.slice(MY_ORIGIN.length + PFX.length);
    try { return PFX + new URL(s, base).href; } catch {}
  }
  return s;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = req.url;

  // Never intercept our own auth/api/sw endpoints
  if (url.includes('/__auth') || url.includes('/__api') || url.includes('/proxy-sw.js') || url.includes('/banned/')) return;

  // Already proxied
  if (url.startsWith(MY_ORIGIN + PFX)) return;

  // Cross-origin request from a proxied page
  if (!url.startsWith(MY_ORIGIN)) {
    event.respondWith(fetch(MY_ORIGIN + PFX + url, {
      method: req.method,
      headers: req.headers,
      body: ['GET','HEAD'].includes(req.method) ? undefined : req.body,
      redirect: 'follow',
      credentials: 'include'
    }).catch(() => new Response('SW error', {status: 502})));
    return;
  }

  // Same-origin relative request made from inside a proxied page
  const ref = req.referrer || '';
  if (ref.startsWith(MY_ORIGIN + PFX)) {
    const proxied = toProxyUrl(url, ref);
    if (proxied !== url) {
      event.respondWith(fetch(proxied, {
        method: req.method,
        headers: req.headers,
        body: ['GET','HEAD'].includes(req.method) ? undefined : req.body,
        redirect: 'follow',
        credentials: 'include'
      }).catch(() => new Response('SW error', {status: 502})));
    }
  }
});
`;

// ==================== ANTI-DETECTION SHIM ====================
function buildAntiDetectShim(targetOrigin, targetHref) {
  return `<script id="__vcproxy_shim__">(function(){
'use strict';
const PFX = '/proxy/';
const _TO = ${JSON.stringify(targetOrigin)};
const _TH = ${JSON.stringify(targetHref)};
const _MY = (function(){ try { return _realLocation.origin; } catch(e){ return ''; } })();

// Save real location/history BEFORE any overrides
const _realLocation = Object.getOwnPropertyDescriptor(window, 'location')
  ? Object.getOwnPropertyDescriptor(window, 'location').get.call(window)
  : window.location;
const _rPush = history.pushState.bind(history);
const _rReplace = history.replaceState.bind(history);

// ---- Register Service Worker ----
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/proxy-sw.js', {scope:'/'}).catch(function(){});
}

// ---- URL helpers ----
function isSkip(s) {
  if (!s) return true;
  return s.startsWith(PFX) || s.startsWith('data:') || s.startsWith('blob:')
    || s.startsWith('javascript:') || s.startsWith('#')
    || s.startsWith('mailto:') || s.startsWith('tel:');
}

function toProxy(u) {
  if (!u) return u;
  var s = '' + u;
  if (isSkip(s)) return s;
  if (s.startsWith('http://') || s.startsWith('https://')) return PFX + s;
  if (s.startsWith('//')) return PFX + 'https:' + s;
  if (s.startsWith('/')) return PFX + _TO + s;
  try { return PFX + new URL(s, _TH).href; } catch(e) { return s; }
}

// Un-proxy a URL that may have accidentally gotten our proxy host embedded
// e.g. returnUrl=https%3A%2F%2Fproxy.host%2Fproxy%2Fhttps%3A%2F%2Fxbox.com
function unproxy(s) {
  if (!s) return s;
  // Decode then strip leading proxy host + /proxy/
  try {
    var decoded = decodeURIComponent(s);
    var pfxFull = _MY + '/' + PFX; // e.g. https://host.com/proxy/
    if (decoded.startsWith(pfxFull)) return decoded.slice(pfxFull.length);
    var pfxShort = '/' + PFX;      // /proxy/
    if (decoded.startsWith(pfxShort)) return decoded.slice(pfxShort.length);
  } catch(e) {}
  return s;
}

// Rewrite query params that contain encoded proxy-origin URLs back to target-origin
function fixQueryParams(url) {
  try {
    var u = new URL(url, _TH);
    var changed = false;
    u.searchParams.forEach(function(val, key) {
      var clean = unproxy(val);
      if (clean !== val) { u.searchParams.set(key, clean); changed = true; }
    });
    return changed ? u.href : url;
  } catch(e) { return url; }
}

// Navigate within the proxy
function navigate(url, replace) {
  var proxied = toProxy(url);
  if (replace) {
    _rReplace(null, '', proxied);
    // Force real navigation for non-SPA pages
    _realLocation.replace(proxied);
  } else {
    _rPush(null, '', proxied);
    _realLocation.assign(proxied);
  }
}

// ---- Spoof window.location ----
// We inherit from the real Location prototype so instanceof checks pass
var _parsedTH = (function() {
  try { return new URL(_TH); } catch(e) { return {}; }
})();

var _locSpoof = Object.create(
  Object.getPrototypeOf(_realLocation)
);
['href','origin','protocol','host','hostname','port','pathname','search','hash'].forEach(function(k) {
  Object.defineProperty(_locSpoof, k, {
    get: function() { return _parsedTH[k] || ''; },
    configurable: true, enumerable: true
  });
});
_locSpoof.assign  = function(u) { navigate(u, false); };
_locSpoof.replace = function(u) { navigate(u, true); };
_locSpoof.reload  = function() { _realLocation.reload(); };
_locSpoof.toString = function() { return _TH; };

try {
  Object.defineProperty(window, 'location', {
    get: function() { return _locSpoof; },
    set: function(v) { navigate(String(v), false); },
    configurable: true,
  });
} catch(e) {}

try {
  Object.defineProperty(document, 'location', {
    get: function() { return _locSpoof; },
    configurable: true,
  });
} catch(e) {}

// ---- Spoof document.domain / referrer ----
try {
  Object.defineProperty(document, 'domain', {
    get: function() { return _parsedTH.hostname || ''; },
    configurable: true,
  });
} catch(e) {}
try {
  Object.defineProperty(document, 'referrer', {
    get: function() { return ''; },
    configurable: true,
  });
} catch(e) {}

// ---- History API ----
history.pushState = function(a, b, u) {
  return _rPush(a, b, u ? toProxy(u) : u);
};
history.replaceState = function(a, b, u) {
  return _rReplace(a, b, u ? toProxy(u) : u);
};

// ---- Fetch — rewrite URLs AND scrub proxy-host from query params ----
var _rFetch = window.fetch.bind(window);
window.fetch = function(input, init) {
  try {
    if (input instanceof Request) {
      var u = input.url;
      if (u && !u.startsWith(_MY) && !isSkip(u)) {
        input = new Request(toProxy(fixQueryParams(u)), init || input);
      }
    } else if (typeof input === 'string' && input && !input.startsWith(_MY) && !isSkip(input)) {
      input = toProxy(fixQueryParams(input));
    }
  } catch(e) {}
  return _rFetch(input, init);
};

// ---- XHR ----
var _rXHROpen = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function(method, url) {
  var args = Array.prototype.slice.call(arguments);
  if (url && typeof url === 'string' && !url.startsWith(_MY) && !isSkip(url)) {
    args[1] = toProxy(fixQueryParams(url));
  }
  return _rXHROpen.apply(this, args);
};

// ---- WebSocket ----
var _rWS = window.WebSocket;
if (_rWS) {
  window.WebSocket = function(url, protocols) {
    if (url && typeof url === 'string') {
      url = url.replace(/^wss?:\/\//, function(m) {
        return (_MY.replace('https://','wss://').replace('http://','ws://')) + '/proxy/' + m;
      });
    }
    return protocols ? new _rWS(url, protocols) : new _rWS(url);
  };
  window.WebSocket.prototype = _rWS.prototype;
}

// ---- Click intercept: keep ALL navigations inside proxy ----
document.addEventListener('click', function(e) {
  var el = e.target;
  var a = el && el.closest ? el.closest('a') : null;
  if (!a) return;
  var href = a.getAttribute('href');
  if (!href || isSkip(href)) return;
  var proxied = toProxy(href);
  if (proxied === href) return; // already proxied or same-page
  e.preventDefault();
  e.stopPropagation();
  if (a.target === '_blank') {
    window.open(proxied, '_blank');
  } else {
    navigate(href, false);
  }
}, true);

// ---- Form submit ----
document.addEventListener('submit', function(e) {
  var f = e.target;
  if (f && f.action) {
    try { f.action = toProxy(f.action); } catch(ex) {}
  }
}, true);

// ---- createElement intercept ----
var _rCreate = document.createElement.bind(document);
var _URL_ATTRS = ['src','href','action','data','poster','formaction'];
var _PATCH_TAGS = {a:1,link:1,img:1,script:1,iframe:1,video:1,audio:1,source:1,embed:1,object:1,form:1,input:1,button:1,area:1,track:1};
document.createElement = function(tag, opts) {
  var el = _rCreate(tag, opts);
  var t = ('' + tag).toLowerCase();
  if (_PATCH_TAGS[t]) {
    _URL_ATTRS.forEach(function(attr) {
      var proto = Object.getPrototypeOf(el);
      var desc = Object.getOwnPropertyDescriptor(el, attr) || Object.getOwnPropertyDescriptor(proto, attr) || {};
      var origSet = desc.set;
      Object.defineProperty(el, attr, {
        set: function(v) {
          var pv = toProxy(v);
          if (origSet) origSet.call(this, pv);
          else this.setAttribute(attr, pv);
        },
        get: function() { return this.getAttribute(attr) || ''; },
        configurable: true,
      });
    });
    // srcset
    var proto2 = Object.getPrototypeOf(el);
    var ssDesc = Object.getOwnPropertyDescriptor(el, 'srcset') || Object.getOwnPropertyDescriptor(proto2, 'srcset') || {};
    var origSS = ssDesc.set;
    Object.defineProperty(el, 'srcset', {
      set: function(v) {
        var rw = String(v).split(',').map(function(p) {
          var parts = p.trim().split(/\s+/);
          parts[0] = toProxy(parts[0]);
          return parts.join(' ');
        }).join(', ');
        if (origSS) origSS.call(this, rw);
        else this.setAttribute('srcset', rw);
      },
      get: function() { return this.getAttribute('srcset') || ''; },
      configurable: true,
    });
  }
  return el;
};

// ---- MutationObserver: fix lazy-loaded / JS-injected content ----
var _urlReRe = new RegExp('url\\\\(\\\\s*(["\' ]?)([^)"\']+)\\\\1\\\\s*\\\\)', 'gi');
function rewriteNode(node) {
  if (!node || node.nodeType !== 1) return;
  _URL_ATTRS.forEach(function(attr) {
    var v = node.getAttribute && node.getAttribute(attr);
    if (v && !isSkip(v)) {
      var p = toProxy(v);
      if (p !== v) node.setAttribute(attr, p);
    }
  });
  // srcset
  var ss = node.getAttribute && node.getAttribute('srcset');
  if (ss) {
    var rwSS = ss.split(',').map(function(p) {
      var parts = p.trim().split(/\s+/);
      parts[0] = toProxy(parts[0]);
      return parts.join(' ');
    }).join(', ');
    if (rwSS !== ss) node.setAttribute('srcset', rwSS);
  }
  // data-src (lazy images)
  ['data-src','data-original','data-lazy','data-bg'].forEach(function(a) {
    var v = node.getAttribute && node.getAttribute(a);
    if (v && !isSkip(v)) {
      var p = toProxy(v);
      if (p !== v) node.setAttribute(a, p);
    }
  });
  // inline style url()
  var style = node.getAttribute && node.getAttribute('style');
  if (style && style.indexOf('url(') !== -1) {
    var rwStyle = style.replace(new RegExp('url\\(\\s*(["\']?)([^)"\']+)\\1\\s*\\)', 'gi'), function(_, q, u) {
      return 'url(' + q + toProxy(u) + q + ')';
    });
    if (rwStyle !== style) node.setAttribute('style', rwStyle);
  }
}

new MutationObserver(function(muts) {
  muts.forEach(function(mut) {
    if (mut.addedNodes) mut.addedNodes.forEach(function(n) {
      rewriteNode(n);
      if (n.querySelectorAll) {
        n.querySelectorAll('[src],[href],[srcset],[data-src],[data-original],[data-lazy],[style],[action]').forEach(rewriteNode);
      }
    });
    if (mut.type === 'attributes') rewriteNode(mut.target);
  });
}).observe(document.documentElement, {
  childList: true, subtree: true, attributes: true,
  attributeFilter: ['src','href','srcset','data-src','data-original','data-lazy','data-bg','style','action','formaction','poster']
});

// ---- window.open ----
var _rOpen = window.open.bind(window);
window.open = function(url, target, features) {
  return _rOpen(url ? toProxy(url) : url, target, features);
};

// ---- Spoof navigator.webdriver ----
try {
  Object.defineProperty(navigator, 'webdriver', { get: function(){ return undefined; }, configurable: true });
} catch(e) {}

})();</script>`;
}

function resolveAndProxy(rawUrl, base) {
  const s = (rawUrl || "").trim();
  if (!s || s.startsWith("data:") || s.startsWith("blob:") || s.startsWith("javascript:") || s.startsWith("#") || s.startsWith("mailto:") || s.startsWith("tel:") || s.startsWith("/proxy/")) return rawUrl;
  try { return "/proxy/" + new URL(s, base).href; }
  catch { return rawUrl; }
}

function rewriteCSS(css, base) {
  // Rewrite url() in CSS
  return css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (_, q, u) => {
    return `url(${q}${resolveAndProxy(u, base)}${q})`;
  });
}

function rewriteHTML(html, targetHref) {
  const base = new URL(targetHref);

  // Strip security headers and base tags
  html = html.replace(/<meta\b[^>]*?http-equiv\s*=\s*['"]?(?:content-security-policy|x-frame-options|x-content-type-options|referrer-policy|cross-origin[^'"]*)['"]?[^>]*?\/?>/gi, "");
  html = html.replace(/<base\b[^>]*?\/?>/gi, "");

  // Rewrite standard URL attributes
  html = html.replace(/(<(?:a|link|script|img|iframe|audio|video|source|track|embed|object|form|button|input|area|image|use)\b[^>]*?\s)((?:src|href|action|data|poster|formaction|data-src|data-original|data-url|data-bg|data-lazy|xlink:href)\s*=\s*)(['"]?)([^'"\s>][^'"\s>]*)\3/gi,
    (match, pre, attrEq, quote, url) => {
      const proxied = resolveAndProxy(url, base);
      return `${pre}${attrEq}${quote}${proxied}${quote}`;
    });

  // Rewrite srcset
  html = html.replace(/(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi, (_, eq, q, srcset) => {
    const rw = srcset.split(",").map(p => {
      const [u, ...rest] = p.trim().split(/\s+/);
      return [resolveAndProxy(u, base), ...rest].join(" ");
    }).join(", ");
    return `${eq}${q}${rw}${q}`;
  });

  // Rewrite inline <style> blocks
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, o, css, c) => {
    return `${o}${rewriteCSS(css, base.href)}${c}`;
  });

  // Rewrite inline style attributes
  html = html.replace(/(\sstyle\s*=\s*)(['"])([^'"]*url\([^'"]*)\2/gi, (match, eq, q, styleVal) => {
    return `${eq}${q}${rewriteCSS(styleVal, base.href)}${q}`;
  });

  // Rewrite JS strings containing absolute URLs (best-effort, catches common patterns)
  // e.g. "https://example.com/path" inside <script> blocks
  html = html.replace(/(<script\b(?![^>]*\bsrc\b)[^>]*>)([\s\S]*?)(<\/script>)/gi, (_, open, js, close) => {
    // Rewrite absolute https?:// URLs in JS strings — only if they look like content URLs (images, api, etc.)
    // We avoid rewriting things that look like they'd break code
    const rw = js.replace(/(["'`])(https?:\/\/[a-zA-Z0-9._\-]+(?:\/[^"'`\s]*)?)\1/g, (m, q, url) => {
      // Don't double-proxy
      if (url.includes('/proxy/')) return m;
      // Only proxy same-origin or known-external content URLs
      try {
        const u = new URL(url);
        if (u.origin !== base.origin) return m; // Leave third-party JS URLs alone to avoid breaking things
        return `${q}/proxy/${url}${q}`;
      } catch { return m; }
    });
    return `${open}${rw}${close}`;
  });

  const injection = buildAntiDetectShim(base.origin, targetHref) +
    `\n<base href="/proxy/${base.origin}/">`;

  if (/<head\b/i.test(html)) {
    html = html.replace(/(<head\b[^>]*>)/i, `$1\n${injection}`);
  } else if (/<html\b/i.test(html)) {
    html = html.replace(/(<html\b[^>]*>)/i, `$1\n<head>\n${injection}\n</head>`);
  } else {
    html = injection + "\n" + html;
  }
  return html;
}

const HOP_BY_HOP = new Set(["connection","keep-alive","proxy-authenticate","proxy-authorization","te","trailers","transfer-encoding","upgrade","content-encoding","content-length"]);
const STRIP_RES = new Set(["content-security-policy","content-security-policy-report-only","x-frame-options","strict-transport-security","x-content-type-options","permissions-policy","cross-origin-opener-policy","cross-origin-embedder-policy","cross-origin-resource-policy","expect-ct","referrer-policy"]);

function buildRequestHeaders(incoming, targetHost, targetOrigin) {
  const out = {};
  for (const [k, v] of Object.entries(incoming)) {
    const l = k.toLowerCase();
    if (HOP_BY_HOP.has(l) || l === "host") continue;
    if (l === "origin") { out.origin = targetOrigin; continue; }
    if (l === "referer") {
      try {
        const idx = String(v).indexOf('/proxy/');
        if (idx !== -1) out.referer = String(v).slice(idx + 7);
      } catch {}
      continue;
    }
    // Strip proxy-awareness headers
    if (l === "x-forwarded-for" || l === "x-forwarded-host" || l === "via" || l === "forwarded") continue;
    out[k] = v;
  }
  out.host = targetHost;
  out["user-agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";
  out["accept-language"] = "en-US,en;q=0.9";
  out["sec-fetch-site"] = "same-origin";
  out["sec-fetch-mode"] = "navigate";
  out["sec-fetch-dest"] = "document";
  out["sec-ch-ua"] = '"Chromium";v="134", "Google Chrome";v="134", "Not-A.Brand";v="99"';
  out["sec-ch-ua-mobile"] = "?0";
  out["sec-ch-ua-platform"] = '"Windows"';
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
         .replace(/;\s*path=([^;]*)/gi, (_, p) => `; Path=/proxy/${targetOrigin}${p === "/" ? "" : p}`)
      );
      continue;
    }

    if (l === "location") {
      try {
        const loc = new URL(v, targetOrigin).href;
        out[k] = "/proxy/" + loc;
      } catch {
        out[k] = "/proxy/" + v;
      }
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

async function decompress(proxyRes) {
  return new Promise((resolve, reject) => {
    const enc = (proxyRes.headers["content-encoding"] || "").toLowerCase();
    const chunks = [];
    let stream;
    if (enc === "gzip") stream = proxyRes.pipe(zlib.createGunzip());
    else if (enc === "deflate") stream = proxyRes.pipe(zlib.createInflate());
    else if (enc === "br") stream = proxyRes.pipe(zlib.createBrotliDecompress());
    else stream = proxyRes;

    stream.on("data", c => chunks.push(c));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", err => reject(err));
  });
}

// Strip any accidentally-embedded proxy host from query parameter values.
// e.g. returnUrl=https%3A%2F%2Fproxy.host%2Fproxy%2Fhttps%3A%2F%2Fxbox.com%2Fpath
//   -> returnUrl=https%3A%2F%2Fxbox.com%2Fpath
function scrubProxyFromParams(url, proxyOrigin) {
  try {
    const u = new URL(url);
    let changed = false;
    const pfxFull = proxyOrigin + "/proxy/";
    u.searchParams.forEach((val, key) => {
      let decoded;
      try { decoded = decodeURIComponent(val); } catch { decoded = val; }
      if (decoded.startsWith(pfxFull)) {
        u.searchParams.set(key, decoded.slice(pfxFull.length));
        changed = true;
      } else if (decoded.startsWith("/proxy/")) {
        u.searchParams.set(key, decoded.slice("/proxy/".length));
        changed = true;
      }
    });
    return changed ? u.href : url;
  } catch { return url; }
}

async function proxyRequest(req, res, targetHref) {
  // Determine the proxy's own origin from the incoming Host header
  const proxyOrigin = "https://" + (req.headers.host || "localhost");

  // Clean proxy host out of query params before forwarding to the real site
  targetHref = scrubProxyFromParams(targetHref, proxyOrigin);

  let targetUrl;
  try { targetUrl = new URL(targetHref); }
  catch { return res.status(400).send("Bad proxy target URL"); }

  const isHTTPS = targetUrl.protocol === "https:";
  const protocol = isHTTPS ? https : http;

  const reqHeaders = buildRequestHeaders(req.headers, targetUrl.host, targetUrl.origin);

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
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD",
      "access-control-allow-headers": "*",
      "access-control-max-age": "86400"
    });
    return res.end();
  }

  return new Promise(resolve => {
    const options = {
      hostname: targetUrl.hostname,
      port: targetUrl.port || (isHTTPS ? 443 : 80),
      path: targetUrl.pathname + targetUrl.search + targetUrl.hash,
      method: req.method,
      headers: reqHeaders,
      timeout: 30000,
      rejectUnauthorized: false,
    };

    const proxyReq = protocol.request(options, async proxyRes => {
      const status = proxyRes.statusCode;
      const resHeaders = buildResponseHeaders(proxyRes.headers, targetUrl.origin);

      if ([301,302,303,307,308].includes(status) && proxyRes.headers.location) {
        let loc = proxyRes.headers.location;
        try { loc = new URL(loc, targetUrl).href; } catch {}
        resHeaders.location = "/proxy/" + loc;
        res.writeHead(status, resHeaders);
        res.end();
        proxyRes.resume();
        return resolve();
      }

      const ct = (proxyRes.headers["content-type"] || "").toLowerCase();
      const isHTML = ct.includes("text/html");
      const isCSS = ct.includes("text/css");
      const isText = isHTML || isCSS || ct.includes("javascript") || ct.includes("json") || ct.includes("xml") || ct.includes("svg");

      if (isText) {
        let buf;
        try { buf = await decompress(proxyRes); }
        catch { return res.status(502).send("Decompression error"); }

        let text = buf.toString("utf-8");
        if (isHTML) text = rewriteHTML(text, targetUrl.href);
        else if (isCSS) text = rewriteCSS(text, targetUrl.href);

        const out = Buffer.from(text, "utf-8");
        resHeaders["content-length"] = String(out.length);
        res.writeHead(status, resHeaders);
        res.end(out);
      } else {
        res.writeHead(status, resHeaders);
        proxyRes.pipe(res);
      }
      resolve();
    });

    proxyReq.on("error", () => { if (!res.headersSent) res.status(502).send("Proxy error"); resolve(); });
    proxyReq.on("timeout", () => { proxyReq.destroy(); if (!res.headersSent) res.status(504).send("Gateway timeout"); resolve(); });

    if (body) proxyReq.write(body);
    proxyReq.end();
  });
}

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
  if (!username || !password) return res.status(400).json({ error: "Username and password required." });
  const userId = req.cookies.userID;
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ email: `${username}@local.user`, password }),
  });
  if (!authRes.ok) return res.status(401).json({ error: "Invalid credentials." });
  const { user: authUser } = await authRes.json();
  const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${authUser?.id}&select=role,allowed_user_ids`, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
  const [profile] = await profileRes.json();
  if (!profile || profile.role !== "admin") return res.status(403).json({ error: "Access denied." });
  const allowed = profile.allowed_user_ids;
  if (allowed?.length && !allowed.map(String).includes(String(userId)))
    return res.status(403).json({ error: "Different Device Detected. If you are on an authorized device and seeing this error, please contact sandeors000@student.evergreenps.org or sandeors000@gmail.com." });
  const token = crypto.randomUUID();
  sessions.set(token, { userUUID: authUser.id, userId, lastActive: Date.now() });
  res.cookie("session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", path: "/", sameSite: "lax" });
  res.json({ ok: true });
}

function forbiddenPage() {
  return `<!DOCTYPE html><html lang="en"><head><link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png"><meta charset="UTF-8"><title>403 Forbidden</title><style>body{font-family:system-ui,sans-serif;background:#f8f9fa;text-align:center;padding:120px 20px}h1{font-size:120px;margin:0;color:#d93025;font-weight:300}p{font-size:24px;margin:16px 0 32px}.btn{display:inline-block;padding:14px 28px;background:#1a73e8;color:#fff;text-decoration:none;border-radius:8px;font-size:16px}</style></head><body><h1>403</h1><p><strong>Access Denied</strong></p><a href="/" class="btn">Return to Homepage</a></body></html>`;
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
    if(d){m.textContent='Welcome – Loading…';m.className='msg ok';setTimeout(function(){location.reload();},800);}
  };
  window.addEventListener('load',function(){
    document.getElementById('ld').style.display='none';
    document.getElementById('bx').style.display='block';
  });
</script></body></html>`;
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

  let rawTarget = decodeURIComponent(req.originalUrl.slice("/proxy/".length));
  if (!rawTarget.startsWith("http://") && !rawTarget.startsWith("https://")) {
    rawTarget = "https://" + rawTarget.replace(/^\/+/, "");
  }
  await proxyRequest(req, res, rawTarget);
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
    const isHTML = mime.startsWith("text/html");
    const isCSS = mime.startsWith("text/css");
    if (isHTML || isCSS) {
      let content = await fs.readFile(assetPath, "utf-8");
      res.set("Content-Type", mime);
      return res.send(content);
    }
    res.set("Content-Type", mime);
    return res.sendFile(assetPath);
  } catch {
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
      return res.send(content);
    } catch {
      return res.status(404).send("Not found");
    }
  }
});

app.listen(PORT, () => console.log(`VexaCloud running → http://localhost:${PORT}`));
