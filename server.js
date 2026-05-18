import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import crypto from "crypto";
import https from "https";
import http from "http";
import zlib from "zlib";
import { Readable } from "stream";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const SUPABASE_URL = "https://vyrjjrgykqftryrisdbl.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5cmpqcmd5a3FmdHJ5cmlzZGJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3ODMwMDYsImV4cCI6MjA5MjM1OTAwNn0.CIrB6yOqHvldW05jNEcCdlHklMcRBKVQKUpt8BGSFvI";

// ====================== SESSION STORE ======================
const sessions = new Map();
const SESSION_TIMEOUT_MS = 10 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [token, s] of sessions) {
    if (now - s.lastActive > SESSION_TIMEOUT_MS) sessions.delete(token);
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

// ====================== MIME TYPES ======================
const MIME_MAP = {
  html: "text/html; charset=UTF-8",
  js: "application/javascript; charset=UTF-8",
  mjs: "application/javascript; charset=UTF-8",
  css: "text/css; charset=UTF-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  json: "application/json",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  ico: "image/x-icon",
  mp4: "video/mp4",
  webm: "video/webm",
  pdf: "application/pdf",
  txt: "text/plain; charset=UTF-8",
  xml: "application/xml",
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase().slice(1);
  return MIME_MAP[ext] || "application/octet-stream";
}

// ====================== SECURITY HELPERS ======================
const FORBIDDEN_PATTERNS = [
  "server.js",
  ".env",
  "package.json",
  "package-lock.json",
  "yarn.lock",
  "tsconfig.json",
  "readme.md",
  "dockerfile",
  ".dockerignore",
  "storage",
  ".git",
  "node_modules",
  ".npmrc",
  ".yarnrc",
];

function isForbiddenFile(assetPath) {
  // Resolve to absolute and ensure it stays under STATIC_ROOT
  const resolved = path.resolve(assetPath);
  const root = path.resolve(__dirname);
  if (!resolved.startsWith(root + path.sep) && resolved !== root) return true;

  const lower = resolved.toLowerCase();
  return FORBIDDEN_PATTERNS.some((f) => {
    const lf = f.toLowerCase();
    return (
      lower === path.join(root, lf) ||
      lower.includes(path.sep + lf + path.sep) ||
      lower.endsWith(path.sep + lf)
    );
  });
}

// ====================== BAN / USER ID ======================
function assignUserID(req, res) {
  let userId = req.cookies.userID;
  if (!userId) {
    userId = String(100000 + Math.floor(Math.random() * 900000));
    res.cookie("userID", userId, {
      maxAge: 31536000,
      path: "/",
      sameSite: "lax",
    });
  }
  return userId;
}

async function checkBan(userId) {
  try {
    return await fs.readFile(
      path.join(__dirname, `banned/${userId}.html`),
      "utf-8"
    );
  } catch {
    return null;
  }
}

// ====================== PROXY URL BUILDER ======================
/**
 * Build the proxy path for a given absolute URL.
 * All external traffic goes through /proxy/<full-url>
 */
function proxyUrl(absoluteUrl) {
  return `/proxy/${absoluteUrl}`;
}

/**
 * Resolve a potentially relative URL against a base origin+path,
 * then wrap it in our proxy route.
 *
 * @param {string} rawUrl   - The raw URL found in HTML/CSS
 * @param {URL}    base     - The URL of the page being proxied
 * @returns {string}        - Proxy-wrapped path
 */
function resolveAndProxy(rawUrl, base) {
  // Skip things we should not rewrite
  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("javascript:") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:")
  ) {
    return rawUrl;
  }

  // Already proxied
  if (trimmed.startsWith("/proxy/")) return rawUrl;

  try {
    const resolved = new URL(trimmed, base);
    return proxyUrl(resolved.href);
  } catch {
    return rawUrl;
  }
}

// ====================== HTML REWRITER ======================
/**
 * Rewrite all URLs in HTML so they route through /proxy/.
 * Handles:
 *  - src, href, action, data, srcset, poster, formaction attributes
 *  - <meta http-equiv="refresh"> content URLs
 *  - CSS url() inside style attributes and <style> blocks
 *  - <script> src attributes
 *  - Inline JS fetch / XMLHttpRequest / location / window.open (best-effort)
 *  - Strips CSP, X-Frame-Options meta tags
 */
function rewriteHTML(html, baseUrl) {
  const base = new URL(baseUrl);

  // ---- Attribute rewrites ----
  // Standard URL attributes
  html = html.replace(
    /(<(?:a|link|script|img|iframe|audio|video|source|track|embed|object|form|button|input|area|base)\b[^>]*?\s)((?:src|href|action|data|poster|formaction)\s*=\s*)(['"]?)([^'">\s]+)\3/gi,
    (match, pre, attrEq, quote, url) => {
      const rewritten = resolveAndProxy(url, base);
      return `${pre}${attrEq}${quote}${rewritten}${quote}`;
    }
  );

  // srcset attribute (comma-separated list of "url [descriptor]")
  html = html.replace(
    /(\ssrcset\s*=\s*)(['"]?)([^'"]+)\2/gi,
    (match, attrEq, quote, srcset) => {
      const rewritten = srcset
        .split(",")
        .map((part) => {
          const [url, ...rest] = part.trim().split(/\s+/);
          const rewrittenUrl = resolveAndProxy(url, base);
          return [rewrittenUrl, ...rest].join(" ");
        })
        .join(", ");
      return `${attrEq}${quote}${rewritten}${quote}`;
    }
  );

  // <meta http-equiv="refresh" content="N; url=...">
  html = html.replace(
    /(<meta\b[^>]*?http-equiv\s*=\s*['"]?refresh['"]?[^>]*?content\s*=\s*['"]?)([^'"]+)(['"])/gi,
    (match, pre, content, post) => {
      const rewritten = content.replace(
        /(url\s*=\s*)([^\s'"]+)/i,
        (m, urlEq, url) => `${urlEq}${resolveAndProxy(url, base)}`
      );
      return `${pre}${rewritten}${post}`;
    }
  );

  // Remove CSP and X-Frame-Options meta tags
  html = html.replace(
    /<meta\b[^>]*?(?:http-equiv\s*=\s*['"]?(?:content-security-policy|x-frame-options)['"]?)[^>]*?\/?>/gi,
    ""
  );

  // Inject a <base> tag override so relative URLs in the page
  // don't accidentally bypass the proxy in the browser.
  // We remove existing <base> tags first.
  html = html.replace(/<base\b[^>]*?\/?>/gi, "");
  // Add our own base pointing to the proxy origin of this page
  html = html.replace(
    /(<head\b[^>]*>)/i,
    `$1<base href="/proxy/${base.origin}/">`
  );

  // ---- <style> block rewrites ----
  html = html.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (match, open, css, close) => `${open}${rewriteCSS(css, base)}${close}`
  );

  // ---- inline style= attribute rewrites ----
  html = html.replace(
    /(\sstyle\s*=\s*)(['"])([\s\S]*?)\2/gi,
    (match, attrEq, quote, css) => `${attrEq}${quote}${rewriteCSS(css, base)}${quote}`
  );

  // ---- Inline <script> rewrites (best-effort fetch/XHR/location) ----
  html = html.replace(
    /(<script\b(?![^>]*\bsrc\b)[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (match, open, js, close) => `${open}${rewriteInlineJS(js, base)}${close}`
  );

  return html;
}

// ====================== CSS REWRITER ======================
function rewriteCSS(css, base) {
  // url("...") / url('...') / url(...)
  return css.replace(
    /url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,
    (match, quote, url) => {
      const rewritten = resolveAndProxy(url.trim(), base);
      return `url(${quote}${rewritten}${quote})`;
    }
  );
}

// ====================== INLINE JS REWRITER (best-effort) ======================
/**
 * Rewrites string literals that look like absolute URLs in common JS patterns.
 * This is a best-effort heuristic — full JS AST parsing would be needed for
 * 100% coverage, but this handles the most common cases.
 */
function rewriteInlineJS(js, base) {
  // fetch("https://...") / fetch('https://...')
  // XMLHttpRequest .open("GET", "https://...")
  // window.location = "https://..."
  // window.open("https://...")
  return js.replace(
    /(['"])(https?:\/\/[^'"]+)\1/g,
    (match, quote, url) => {
      try {
        const resolved = new URL(url, base);
        return `${quote}/proxy/${resolved.href}${quote}`;
      } catch {
        return match;
      }
    }
  );
}

// ====================== DECOMPRESSION ======================
/**
 * Decompress a response stream based on Content-Encoding.
 * Returns a promise resolving to a Buffer.
 */
function decompressResponse(proxyRes) {
  return new Promise((resolve, reject) => {
    const encoding = (proxyRes.headers["content-encoding"] || "").toLowerCase();
    const chunks = [];

    let stream;
    if (encoding === "gzip") {
      stream = proxyRes.pipe(zlib.createGunzip());
    } else if (encoding === "deflate") {
      stream = proxyRes.pipe(zlib.createInflate());
    } else if (encoding === "br") {
      stream = proxyRes.pipe(zlib.createBrotliDecompress());
    } else {
      stream = proxyRes;
    }

    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

// ====================== PROXY HEADERS CLEANUP ======================
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-encoding", // we decompress, so strip this
  "content-length",   // will be recalculated after rewrite
]);

function cleanRequestHeaders(headers, targetHost) {
  const out = {};
  for (const [k, v] of Object.entries(headers)) {
    const lower = k.toLowerCase();
    if (HOP_BY_HOP.has(lower)) continue;
    if (lower === "host") continue; // we set this ourselves
    if (lower === "origin") { out[k] = `https://${targetHost}`; continue; }
    if (lower === "referer") {
      try {
        const ref = new URL(v);
        out[k] = ref.href;
      } catch { /* skip malformed referer */ }
      continue;
    }
    out[k] = v;
  }
  out["host"] = targetHost;
  out["user-agent"] =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
  return out;
}

function cleanResponseHeaders(headers) {
  const out = {};
  for (const [k, v] of Object.entries(headers)) {
    const lower = k.toLowerCase();
    if (HOP_BY_HOP.has(lower)) continue;
    // Strip security headers that would break framing / CSP
    if (
      [
        "content-security-policy",
        "content-security-policy-report-only",
        "x-frame-options",
        "strict-transport-security",
        "x-content-type-options",
        "permissions-policy",
        "cross-origin-opener-policy",
        "cross-origin-embedder-policy",
        "cross-origin-resource-policy",
        "access-control-allow-origin",
        "access-control-allow-credentials",
      ].includes(lower)
    )
      continue;
    out[k] = v;
  }
  // Allow embedding from anywhere
  out["access-control-allow-origin"] = "*";
  return out;
}

// ====================== CORE PROXY HANDLER ======================
async function handleProxy(req, res, targetHref) {
  let targetUrl;
  try {
    targetUrl = new URL(targetHref);
  } catch {
    return res.status(400).send("Bad proxy target URL");
  }

  const protocol = targetUrl.protocol === "https:" ? https : http;
  const requestHeaders = cleanRequestHeaders(req.headers, targetUrl.host);

  // Collect request body for POST/PUT/PATCH
  const bodyChunks = [];
  req.on("data", (c) => bodyChunks.push(c));
  await new Promise((r) => req.on("end", r));
  const bodyBuffer = bodyChunks.length ? Buffer.concat(bodyChunks) : null;

  if (bodyBuffer) {
    requestHeaders["content-length"] = String(bodyBuffer.length);
    if (!requestHeaders["content-type"])
      requestHeaders["content-type"] = "application/octet-stream";
  }

  return new Promise((resolve) => {
    const options = {
      hostname: targetUrl.hostname,
      port: targetUrl.port || (targetUrl.protocol === "https:" ? 443 : 80),
      path: targetUrl.pathname + targetUrl.search,
      method: req.method,
      headers: requestHeaders,
      timeout: 15000,
    };

    const proxyReq = protocol.request(options, async (proxyRes) => {
      const status = proxyRes.statusCode;

      // Handle redirects — rewrite Location header through our proxy
      if (
        [301, 302, 303, 307, 308].includes(status) &&
        proxyRes.headers["location"]
      ) {
        const loc = proxyRes.headers["location"];
        let redirectTarget;
        try {
          redirectTarget = new URL(loc, targetUrl).href;
        } catch {
          redirectTarget = loc;
        }
        const cleanHeaders = cleanResponseHeaders(proxyRes.headers);
        cleanHeaders["location"] = proxyUrl(redirectTarget);
        res.writeHead(status, cleanHeaders);
        res.end();
        proxyRes.resume(); // drain
        resolve();
        return;
      }

      const contentType = (proxyRes.headers["content-type"] || "").toLowerCase();
      const isHTML = contentType.includes("text/html");
      const isCSS = contentType.includes("text/css");
      const isJS =
        contentType.includes("javascript") || contentType.includes("ecmascript");

      const cleanHeaders = cleanResponseHeaders(proxyRes.headers);

      // Rewrite Set-Cookie paths / domains so they're scoped to our proxy
      if (proxyRes.headers["set-cookie"]) {
        const cookies = Array.isArray(proxyRes.headers["set-cookie"])
          ? proxyRes.headers["set-cookie"]
          : [proxyRes.headers["set-cookie"]];
        cleanHeaders["set-cookie"] = cookies.map((c) =>
          c
            .replace(/;\s*domain=[^;]+/gi, "")
            .replace(/;\s*path=[^;]*/gi, `; Path=/proxy/${targetUrl.origin}`)
        );
      }

      if (isHTML || isCSS || isJS) {
        // Decompress, rewrite, re-send
        let bodyBuf;
        try {
          bodyBuf = await decompressResponse(proxyRes);
        } catch (e) {
          res.status(502).send("Proxy decompression error");
          resolve();
          return;
        }

        let text = bodyBuf.toString("utf-8");

        if (isHTML) text = rewriteHTML(text, targetUrl.href);
        else if (isCSS) text = rewriteCSS(text, targetUrl);

        const rewritten = Buffer.from(text, "utf-8");
        cleanHeaders["content-length"] = String(rewritten.length);
        cleanHeaders["content-type"] = proxyRes.headers["content-type"] || "text/html; charset=UTF-8";

        res.writeHead(status, cleanHeaders);
        res.end(rewritten);
      } else {
        // Binary or other — stream directly
        res.writeHead(status, cleanHeaders);
        proxyRes.pipe(res);
        proxyRes.on("end", resolve);
        proxyRes.on("error", () => resolve());
        return;
      }

      resolve();
    });

    proxyReq.on("timeout", () => {
      proxyReq.destroy();
      res.status(504).send("Proxy timeout");
      resolve();
    });

    proxyReq.on("error", (err) => {
      if (!res.headersSent)
        res.status(502).send(`Proxy connection error: ${err.message}`);
      resolve();
    });

    if (bodyBuffer) proxyReq.write(bodyBuffer);
    proxyReq.end();
  });
}

// ====================== STATIC FILE HELPERS ======================
const STATIC_ROOT = path.resolve(__dirname);

function resolveAssetPath(pathname, userId) {
  if (pathname === "/" || pathname === "") return `${userId}/index.html`;
  if (pathname.endsWith("/")) return pathname.slice(1) + "index.html";
  return pathname.slice(1);
}

async function serveUserIndex(userId) {
  const userIndex = path.join(STATIC_ROOT, `${userId}/index.html`);
  const fallback = path.join(STATIC_ROOT, "index.html");
  try {
    await fs.access(userIndex);
    return await fs.readFile(userIndex, "utf-8");
  } catch {
    return await fs.readFile(fallback, "utf-8");
  }
}

// ====================== AUTH HANDLERS ======================
async function handleSignup(req, res) {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: "Username and password required." });

  const email = `${username}@local.user`;
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({ email, password }),
  });
  if (!authRes.ok) return res.status(400).json({ error: "Signup failed." });

  const authJson = await authRes.json();
  const userUUID = authJson.user?.id;
  const userIdFromCookie =
    req.cookies.userID || String(100000 + Math.floor(Math.random() * 900000));

  await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      id: userUUID,
      username,
      role: "user",
      allowed_user_ids: [userIdFromCookie],
    }),
  });
  res.json({ ok: true });
}

async function handleLogin(req, res) {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: "Username and password required." });

  const email = `${username}@local.user`;
  const userId = req.cookies.userID;

  const authRes = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ email, password }),
    }
  );
  if (!authRes.ok) return res.status(401).json({ error: "Invalid credentials." });

  const authJson = await authRes.json();
  const userUUID = authJson.user?.id;

  const profileRes = await fetch(
    `${SUPABASE_URL}/rest/v1/profiles?id=eq.${userUUID}&select=role,allowed_user_ids`,
    {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
    }
  );
  const profiles = await profileRes.json();
  const profile = profiles[0];

  if (!profile || profile.role !== "admin")
    return res.status(403).json({ error: "Access denied." });

  const allowed = profile.allowed_user_ids;
  if (allowed && allowed.length > 0) {
    if (!allowed.map(String).includes(String(userId))) {
      return res.status(403).json({
        error:
          "Different Device Detected. If you are on an authorized device and seeing this error, please contact sandeors000@student.evergreenps.org or sandeors000@gmail.com.",
      });
    }
  }

  const token = crypto.randomUUID();
  sessions.set(token, { userUUID, userId, lastActive: Date.now() });
  res.cookie("session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
  });
  res.json({ ok: true });
}

// ====================== PAGE TEMPLATES ======================
function forbiddenPageHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>403 - Access Denied</title>
  <style>
    body { font-family: system-ui, sans-serif; background:#f8f9fa; color:#202124; text-align:center; padding:120px 20px; }
    h1 { font-size:120px; margin:0; color:#d93025; font-weight:300; }
    p { font-size:24px; margin:16px 0 32px; }
    .btn { display:inline-block; padding:14px 28px; background:#1a73e8; color:white; text-decoration:none; border-radius:8px; font-size:16px; }
    .btn:hover { background:#1557b0; }
  </style>
</head>
<body>
  <h1>403</h1>
  <p><strong>Access Denied</strong></p>
  <p>You don't have permission to view this page.</p>
  <a href="/" class="btn">Return to Homepage</a>
</body>
</html>`;
}

function loginPageHTML() {
  return `<!DOCTYPE html>
<html>
<head>
  <title>VexaCloud | Login</title>
  <link rel="icon" href="https://vexacloud-assets.github.io/images/favicon.png">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script>
  function setCookie(name,value,days){const d=new Date();d.setTime(d.getTime()+days*24*60*60*1000);document.cookie=name+"="+value+"; expires="+d.toUTCString()+"; path=/; SameSite=Lax";}
  function getCookie(name){const m=document.cookie.match(new RegExp("(^| )"+name+"=([^;]+)"));return m?m[2]:null;}
  function generateID(){return String(100000+Math.floor(Math.random()*900000));}
  function loadCronitor(){const s=document.createElement("script");s.async=true;s.src="https://rum.cronitor.io/script.js";document.head.appendChild(s);window.cronitor=window.cronitor||function(){(window.cronitor.q=window.cronitor.q||[]).push(arguments);};cronitor("config",{clientKey:"c983eb319c32e403949792590d38aae0"});}
  function setup(){
    let uid=getCookie("userID");
    if(!uid){uid=generateID();setCookie("userID",uid,365);}
    const desired="/"+uid+"/";
    fetch("/banned/"+uid+".html",{method:"HEAD",cache:"no-store",redirect:"manual"})
    .then(r=>{if(r.ok&&r.type==="basic"&&!r.redirected){window.location.replace("/banned/"+uid+".html");return;}
    if(window.location.pathname!==desired)history.replaceState(null,"",desired+window.location.search+window.location.hash);
    loadCronitor();cronitor("ping",{monitor:"user-id-"+uid,message:"User ID: "+uid,url:desired});})
    .catch(()=>{if(window.location.pathname!==desired)history.replaceState(null,"",desired+window.location.search+window.location.hash);loadCronitor();cronitor("ping",{monitor:"user-id-"+uid,message:"User ID: "+uid,url:desired});});
  }
  if(document.readyState==="complete")setup();else window.addEventListener("load",setup);
  </script>
  <style>
  #auth-overlay{position:fixed;top:0;left:0;width:100%;height:100%;min-height:100dvh;background:#0b1020;z-index:2147483647;display:flex;justify-content:center;align-items:center;overflow:auto;font-family:Arial,sans-serif;color:#f5f5f5;}
  #auth-loading{display:flex;flex-direction:column;align-items:center;gap:20px;}
  #auth-loading .loading-title{font-size:24px;font-weight:bold;color:#4f8cff;letter-spacing:2px;text-transform:uppercase;}
  #auth-loading .loading-sub{font-size:14px;color:#556;letter-spacing:1px;}
  #auth-loading .spinner{width:44px;height:44px;border:4px solid #1e2a45;border-top-color:#4f8cff;border-radius:50%;animation:spin 0.8s linear infinite;}
  #auth-box{display:none;width:100%;}
  #auth-box .container{background:#151a2b;padding:20px 24px;border-radius:8px;width:100%;max-width:420px;box-shadow:0 0 20px rgba(0,0,0,.4);margin:20px auto;}
  #auth-overlay h1{text-align:center;margin-bottom:16px;font-size:20px;}
  #auth-overlay .tabs{display:flex;margin-bottom:16px;border-bottom:1px solid #333;}
  #auth-overlay .tab{flex:1;text-align:center;padding:8px 0;cursor:pointer;border-bottom:2px solid transparent;color:#aaa;user-select:none;}
  #auth-overlay .tab.active{border-bottom-color:#4f8cff;color:#fff;font-weight:bold;}
  #auth-overlay .tab-content{display:none;}
  #auth-overlay .tab-content.active{display:block;}
  #auth-overlay label{display:block;margin-top:10px;margin-bottom:4px;font-size:14px;}
  #auth-overlay input{width:100%;padding:8px;border-radius:4px;border:1px solid #333;background:#0f1422;color:#f5f5f5;box-sizing:border-box;font-size:14px;}
  #auth-overlay button{margin-top:16px;width:100%;padding:10px;border:none;border-radius:4px;background:#4f8cff;color:#fff;font-size:15px;cursor:pointer;}
  #auth-overlay button:hover{background:#3a6fd1;}
  #auth-overlay .message{margin-top:10px;font-size:14px;min-height:18px;}
  #auth-overlay .error{color:#ff6b6b;}
  #auth-overlay .success{color:#4cd964;}
  @keyframes spin{to{transform:rotate(360deg);}}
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
      <label for="signup-username">Username</label>
      <input type="text" id="signup-username" autocomplete="username"/>
      <label for="signup-password">Password</label>
      <input type="password" id="signup-password" autocomplete="new-password"/>
      <button id="signup-button">Create Account</button>
      <div id="signup-message" class="message"></div>
    </div>
    <div id="login" class="tab-content active">
      <label for="login-username">Username</label>
      <input type="text" id="login-username" autocomplete="username"/>
      <label for="login-password">Password</label>
      <input type="password" id="login-password" autocomplete="current-password"/>
      <button id="login-button">Log In</button>
      <div id="login-message" class="message"></div>
    </div>
  </div>
</div>
</div>
<script>
document.querySelectorAll(".tab").forEach(tab=>{
  tab.addEventListener("click",()=>{
    document.querySelectorAll(".tab").forEach(t=>t.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(c=>c.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.tab).classList.add("active");
  });
});
document.getElementById("signup-button").addEventListener("click",async()=>{
  const username=document.getElementById("signup-username").value.trim();
  const password=document.getElementById("signup-password").value;
  const msg=document.getElementById("signup-message");
  msg.textContent="";
  if(!username||!password){msg.textContent="Enter username and password.";msg.className="message error";return;}
  const res=await fetch("/__auth/signup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});
  const data=await res.json();
  if(!res.ok){msg.textContent=data.error||"Signup failed.";msg.className="message error";return;}
  msg.textContent="Signup request submitted. Your account is pending approval.";
  msg.className="message success";
});
document.getElementById("login-button").addEventListener("click",async()=>{
  const username=document.getElementById("login-username").value.trim();
  const password=document.getElementById("login-password").value;
  const msg=document.getElementById("login-message");
  msg.textContent="";
  if(!username||!password){msg.textContent="Enter username and password.";msg.className="message error";return;}
  const res=await fetch("/__auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});
  const data=await res.json();
  if(!res.ok){msg.textContent=data.error||"Login failed.";msg.className="message error";return;}
  msg.textContent="Welcome – Loading…";
  msg.className="message success";
  setTimeout(()=>location.reload(),800);
});
window.addEventListener("load",()=>{
  document.getElementById("auth-loading").style.display="none";
  document.getElementById("auth-box").style.display="block";
});
</script>
</body>
</html>`;
}

// ====================== ROUTES ======================

app.use(express.json());
app.use(cookieParser());

// Auth endpoints — no session required
app.post("/__auth/signup", handleSignup);
app.post("/__auth/login", handleLogin);

// Ban page — public
app.get("/banned/:userId.html", async (req, res) => {
  const content = await checkBan(req.params.userId);
  if (!content) return res.status(404).send("Not found");
  res.send(content);
});

app.use("/__api", (req, res) => res.json({ ok: true }));

app.use("/proxy/*", async (req, res) => {
  const session = getSession(req, res);
  if (!session) return res.status(401).send(loginPageHTML());

  let rawTarget = req.params[0] || "";

  const qs = req.originalUrl.split("?").slice(1).join("?");
  if (qs) rawTarget += "?" + qs;

  if (!rawTarget.startsWith("http://") && !rawTarget.startsWith("https://")) {
    rawTarget = "https://" + rawTarget.replace(/^\/+/, "");
  }

  await handleProxy(req, res, rawTarget);
});
app.use(async (req, res) => {
  const userId = assignUserID(req, res);

  const banContent = await checkBan(userId);
  if (banContent) return res.send(banContent);

  const session = getSession(req, res);
  if (!session) return res.send(loginPageHTML());

  const pathname = req.path;
  const assetKey = resolveAssetPath(pathname, userId);
  const assetPath = path.resolve(STATIC_ROOT, assetKey);

  // Security: path traversal + forbidden file check
  if (isForbiddenFile(assetPath)) {
    return res.status(403).send(forbiddenPageHTML());
  }

  try {
    await fs.access(assetPath);
    const mime = getMimeType(assetKey);
    const isHTML = mime.startsWith("text/html");
    const isCSS = mime.startsWith("text/css");

    if (isHTML || isCSS) {
      let content = await fs.readFile(assetPath, "utf-8");
      // Rewrite external URLs to go through /proxy/
      if (isHTML) {
        content = rewriteStaticHTML(content);
      } else {
        content = rewriteStaticCSS(content);
      }
      res.set("Content-Type", mime);
      return res.send(content);
    } else {
      res.set("Content-Type", mime);
      return res.sendFile(assetPath);
    }
  } catch {
    let content = await serveUserIndex(userId);
    content = rewriteStaticHTML(content);
    res.set("Content-Type", "text/html; charset=UTF-8");
    return res.send(content);
  }
});

function rewriteStaticHTML(html) {
  html = html.replace(
    /((?:src|href|action|data|poster|formaction)\s*=\s*)(['"])(https?:\/\/[^'"]+)\2/gi,
    (match, attrEq, quote, url) => `${attrEq}${quote}/proxy/${url}${quote}`
  );
  html = html.replace(
    /((?:src|href|action|data|poster|formaction)\s*=\s*)(['"])(\/\/[^'"]+)\2/gi,
    (match, attrEq, quote, url) =>
      `${attrEq}${quote}/proxy/https:${url}${quote}`
  );
  html = html.replace(
    /(\ssrcset\s*=\s*)(['"])([^'"]+)\2/gi,
    (match, attrEq, quote, srcset) => {
      const rewritten = srcset
        .split(",")
        .map((part) => {
          const [url, ...rest] = part.trim().split(/\s+/);
          if (/^https?:\/\//i.test(url))
            return [`/proxy/${url}`, ...rest].join(" ");
          if (url.startsWith("//"))
            return [`/proxy/https:${url}`, ...rest].join(" ");
          return part.trim();
        })
        .join(", ");
      return `${attrEq}${quote}${rewritten}${quote}`;
    }
  );
  html = html.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (m, open, css, close) => `${open}${rewriteStaticCSS(css)}${close}`
  );
  html = html.replace(
    /(\sstyle\s*=\s*)(['"])([\s\S]*?)\2/gi,
    (m, attrEq, quote, css) =>
      `${attrEq}${quote}${rewriteStaticCSS(css)}${quote}`
  );
  return html;
}

function rewriteStaticCSS(css) {
  return css.replace(
    /url\(\s*(['"]?)(https?:\/\/[^)'"]+)\1\s*\)/gi,
    (m, quote, url) => `url(${quote}/proxy/${url}${quote})`
  );
}

app.listen(PORT, () => {
  console.log(`VexaCloud server running on http://localhost:${PORT}`);
});
